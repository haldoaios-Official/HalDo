import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.webp':'image/webp',
  '.glb':'model/gltf-binary'
};
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const routePath = pathname.startsWith('/apps/') ? '/HalDo' + pathname : pathname;
    const file = path.resolve(ROOT, '.' + routePath);
    if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':MIME[path.extname(file).toLowerCase()] || 'application/octet-stream','Cache-Control':'no-store'});
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});

let browser;
const errors = [];
const consoleErrors = [];
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  await page.goto('http://127.0.0.1:' + address.port + '/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.Anatomy3D &&
    typeof window.HalDo.Anatomy3D.open3D === 'function' &&
    typeof window.HalDo.Launch === 'function'), null, {timeout:30000});
  await page.evaluate(() => {
    window.__haldoWindowTrace = [];
    window.__haldoFullscreenEvents = [];
    window.__haldoLastPointer = null;
    document.addEventListener('pointerdown',event=>{
      const target=event.target;
      window.__haldoLastPointer={tag:target?.tagName||'',id:target?.id||'',className:String(target?.className||''),button:target?.closest?.('button')?.outerHTML?.slice(0,240)||''};
    },true);
    document.addEventListener('fullscreenchange',()=>{
      window.__haldoFullscreenEvents.push({
        active:!!document.fullscreenElement,
        tag:document.fullscreenElement?.tagName||'',
        id:document.fullscreenElement?.id||'',
        className:String(document.fullscreenElement?.className||''),
        lastPointer:window.__haldoLastPointer
      });
    });
    const originalOpen = window.HalDo.Win.open;
    window.HalDo.Win.open = function(title, ...args) {
      window.__haldoWindowTrace.push({
        title:String(title),
        stack:(new Error('HalDo.Win.open trace')).stack
      });
      return originalOpen.call(this,title,...args);
    };
  });

  // The global welcome is scheduled 260 ms after load. Wait for it explicitly;
  // checking count() immediately can miss it and race with the app-specific welcome.
  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  await welcome.waitFor({state:'visible',timeout:5000});
  await welcome.click();
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});

  await page.evaluate(() => window.HalDo.Launch({id:'anatomy',n:'HalDo 3D Anatomie Pro Max',i:'🦴'}));
  const appWelcome = page.locator('#haldo-v161-welcome .h161-button');
  await appWelcome.waitFor({state:'visible',timeout:10000});
  await appWelcome.click();
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  const root = page.locator('.hdx-root').last();
  try {
    await root.waitFor({state:'visible',timeout:15000});
  } catch (error) {
    const diagnostics = await page.evaluate(() => ({
      registryEntry:window.HalDo.Registry.featured.some((entry) => entry.id === 'anatomy'),
      anatomyOpen:typeof window.HalDo.Anatomy3D?.open3D,
      winOpen:typeof window.HalDo.Win?.open,
      welcomeVisible:!!document.querySelector('#haldo-v161-welcome'),
      appWindows:[...document.querySelectorAll('.window')].map((node) => ({title:node.querySelector('.win-title')?.textContent || '',text:node.innerText.slice(0,180),zIndex:getComputedStyle(node).zIndex,rect:(()=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};})()})),
      windowTrace:window.__haldoWindowTrace,
      launchHead:String(window.HalDo.Launch).slice(0,260)
    }));
    console.log('DEBUG Anatomy launch failure: ' + JSON.stringify(diagnostics));
    if (consoleErrors.length) console.log('DEBUG browser console errors: ' + JSON.stringify(consoleErrors.slice(-12)));
    throw error;
  }
  await root.locator('.hdx-banner strong').filter({hasText:'HalDo 3D Anatomie Pro Max'}).waitFor({state:'visible',timeout:10000});
  assert.equal(await page.locator('.window .win-title').filter({hasText:'HalDo AI'}).count(), 0,
    'Opening the Anatomy app must not open a background Cosmos chat window over the viewer');
  const inventoryBadge = root.locator('.hdx-banner .hdx-status').first();
  assert.match(await inventoryBadge.innerText(), /Teilansicht · 35 Knochenmodelle/,
    'The app must disclose that its current catalog is only a partial bone-model selection');

  const anatomyTab = root.locator('[data-arzt-tab="anatomy"]');
  const systemsTab = root.locator('[data-arzt-tab="systems"]');
  await anatomyTab.waitFor({state:'visible',timeout:10000});
  assert.match(await anatomyTab.getAttribute('class') || '', /active/, 'Dedicated app must open with the 3D Anatomy tab active');
  await systemsTab.click();
  const systemsText = await root.locator('[data-arzt-panel]').innerText();
  assert.match(systemsText, /Lerntexte, keine 3D-Organmodelle/,
    'Organ cards must be labelled as learning text, not 3D organ models');
  assert.match(systemsText, /Weichteilanatomie ist noch nicht integriert/,
    'The current lack of full-body coverage must be visible to users');
  await anatomyTab.click();

  const selector = root.locator('[data-model-select]');
  await selector.waitFor({state:'visible',timeout:10000});
  assert.equal(await selector.locator('option').count(),35,'The selector must expose all 35 existing skull, female-bone and male spine GLB paths.');
  const status = root.locator('[data-anatomy-status]');
  await status.waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /3D-Modell sichtbar: Schädel|Modell konnte nicht geladen werden|Three\\.js wurde nicht geladen|Zeitüberschreitung/.test(el.textContent || '');
  }, null, {timeout:60000});
  const statusText = await status.innerText();
  assert.match(statusText, /3D-Modell sichtbar: Schädel/, 'The local skull GLB must load and render. Viewer status: ' + statusText);
  assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1, 'A WebGL canvas must be present in the 3D viewer');
  const geometryCounts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(geometryCounts.meshes > 0, 'Loaded skull must contain at least one actual Three.js mesh');
  assert.ok(geometryCounts.vertices > 0, 'Loaded skull mesh must contain position vertices');
  assert.ok(geometryCounts.triangles > 0, 'Loaded skull mesh must contain triangle geometry');

  const firstModelPath = await selector.inputValue();
  assert.match(firstModelPath, /adult_female\/skull\.glb$/,
    'The first local model must be the repository-backed skull GLB');
  const canvas = root.locator('[data-anatomy-view] canvas').first();
  const clickCanvasIfHit = async (targetCanvas,x,y,referenceRect) => {
    if(!referenceRect||!referenceRect.width||!referenceRect.height)return false;
    const fractionX=(x-referenceRect.x)/referenceRect.width;
    const fractionY=(y-referenceRect.y)/referenceRect.height;
    if(fractionX<=0||fractionX>=1||fractionY<=0||fractionY>=1)return false;
    if(await page.evaluate(()=>!!document.fullscreenElement)){
      const trace=await page.evaluate(()=>({events:window.__haldoFullscreenEvents||[],lastPointer:window.__haldoLastPointer}));
      throw new Error('Viewer entered fullscreen before the next mesh-pick probe: '+JSON.stringify(trace));
    }
    const rect=await targetCanvas.boundingBox();
    if(!rect)return false;
    const localX=rect.width*fractionX,localY=rect.height*fractionY;
    const screenX=rect.x+localX,screenY=rect.y+localY;
    const isCanvasHit=await targetCanvas.evaluate((el,point)=>{
      const top=document.elementFromPoint(point.x,point.y);
      return top===el||el.contains(top);
    },{x:screenX,y:screenY});
    if(!isCanvasHit)return false;
    // Use viewport coordinates after the hit-test. Locator.click() may auto-scroll
    // a nested window between measuring the canvas and dispatching the click.
    await page.mouse.click(screenX,screenY);
    const pointerTarget=await page.evaluate(()=>window.__haldoLastPointer);
    assert.equal(pointerTarget?.tag,'CANVAS',
      'Mesh-picking must dispatch its pointer event to the WebGL canvas, not an overlapping toolbar control.');
    await page.waitForTimeout(80);
    const fullscreenTrace=await page.evaluate(()=>({
      active:!!document.fullscreenElement,
      element:{tag:document.fullscreenElement?.tagName||'',id:document.fullscreenElement?.id||'',className:String(document.fullscreenElement?.className||'')},
      events:window.__haldoFullscreenEvents||[],
      lastPointer:window.__haldoLastPointer
    }));
    assert.equal(fullscreenTrace.active,false,
      'A mesh-picking click inside the WebGL canvas must never activate fullscreen. Trace: '+JSON.stringify(fullscreenTrace));
    return true;
  };
  const clickResetButton = async () => {
    const button=root.locator('[data-model-reset]').first();
    const rect=await button.boundingBox();
    assert.ok(rect,'Reset-view button must have a measurable hit area');
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    const hit=await page.evaluate(({x,y})=>{
      const element=document.elementFromPoint(x,y);
      return {tag:element?.tagName||'',button:element?.closest?.('button')?.outerHTML||''};
    },{x,y});
    assert.match(hit.button,/data-model-reset/,
      'Reset-view button center must hit the reset button itself, not another toolbar control. Actual hit: '+JSON.stringify(hit));
    await page.mouse.click(x,y);
    const pointer=await page.evaluate(()=>window.__haldoLastPointer);
    assert.match(pointer?.button||'',/data-model-reset/,
      'The reset pointer event must originate from the reset button. Actual target: '+JSON.stringify(pointer));
    assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false,
      'Reset-view click must never activate fullscreen.');
  };
  const canvasBox = await canvas.boundingBox();
  assert.ok(canvasBox, 'The rendered WebGL canvas must have a measurable hit area');
  let pickedAt = null;
  // A skull is not a rectangular solid. Probe the viewport until the raycaster
  // confirms an intersection with an actual loaded Three.js mesh.
  for (let row=1; row<=9 && !pickedAt; row++) {
    for (let col=1; col<=9 && !pickedAt; col++) {
      const x=canvasBox.x+(canvasBox.width*col/10);
      const y=canvasBox.y+(canvasBox.height*row/10);
      await clickCanvasIfHit(canvas,x,y,canvasBox);
      if (/Ausgewählt:/.test(await status.innerText())) pickedAt={x,y};
    }
  }
  if (!pickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      openWindowTrace:window.__haldoWindowTrace,
      windows:[...document.querySelectorAll('.window')].map(node=>({title:node.querySelector('.win-title')?.textContent||'',zIndex:getComputedStyle(node).zIndex,active:node.classList.contains('active'),rect:(()=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};})()})),
      pointElementChain:(()=>{const r=el.getBoundingClientRect();let n=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),a=[];while(n&&a.length<8){const r=n.getBoundingClientRect();a.push({tag:n.tagName,id:n.id,cls:String(n.className||''),z:getComputedStyle(n).zIndex,rect:{x:r.x,y:r.y,w:r.width,h:r.height}});n=n.parentElement;}return a;})(),
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastPointerDown:el.dataset.lastPointerDown || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      rect:(() => { const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })(),
      pointerEvents:getComputedStyle(el).pointerEvents,
      centerElement:(() => { const r=el.getBoundingClientRect(); const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return e?.tagName+'.'+(e?.className || ''); })()
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-pick-failure.png'),fullPage:true});
    console.log('ANATOMY PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(pickedAt, 'A real on-screen click must intersect and select a loaded anatomy mesh.');
  console.log('PASS Raycaster click selects a real visible skull mesh.');
  assert.match(await root.locator('[data-model-info]').innerText(), /Vertices.*Dreiecke/,
    'The selected mesh inspector must report geometry counts');
  const secondModelPath = 'models/adult_male/c1_atlas.glb';
  assert.equal(await selector.locator('option[value="' + secondModelPath + '"]').count(), 1,
    'The selector must expose the original local Atlas (C1) GLB');
  assert.match(await selector.locator('option[value="' + secondModelPath + '"]').innerText(), /Atlas \(C1\)/,
    'The Atlas model must have a human-readable anatomical label');
  await selector.selectOption(secondModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && /3D-Modell sichtbar: Atlas \(C1\)/.test(state.textContent || '');
  }, secondModelPath, {timeout:30000});
  const atlasCounts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(atlasCounts.meshes > 0 && atlasCounts.vertices === 1011 && atlasCounts.triangles === 1434,
    'Atlas (C1) must load its real mesh with 1,011 vertices and 1,434 triangles');
  let atlasPickedAt = null;
  const atlasBox = await canvas.boundingBox();
  assert.ok(atlasBox, 'Atlas WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !atlasPickedAt; row++) {
    for (let col=1; col<=9 && !atlasPickedAt; col++) {
      const x=atlasBox.x+(atlasBox.width*col/10);
      const y=atlasBox.y+(atlasBox.height*row/10);
      await clickCanvasIfHit(canvas,x,y,atlasBox);
      if (/Ausgewählt: Atlas \(C1\)/.test(await status.innerText())) atlasPickedAt={x,y};
    }
  }
  if (!atlasPickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing',
      rect:(()=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};})()
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-atlas-pick-failure.png'),fullPage:true});
    console.log('ATLAS PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(atlasPickedAt, 'A real on-screen click must select the Atlas (C1) mesh.');
  console.log('PASS Atlas (C1) loads with 1,011 vertices / 1,434 triangles and is selected by Raycaster.');

  const thirdModelPath = 'models/adult_male/c2.glb';
  assert.equal(await selector.locator('option[value="' + thirdModelPath + '"]').count(), 1,
    'The selector must expose the original local Axis (C2) GLB');
  assert.ok((await selector.locator('option[value="' + thirdModelPath + '"]').innerText()).includes('Axis (C2)'),
    'The Axis model must have a human-readable anatomical label');
  await selector.selectOption(thirdModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: Axis (C2)');
  }, thirdModelPath, {timeout:30000});
  const axisCounts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(axisCounts.meshes > 0 && axisCounts.vertices === 1793 && axisCounts.triangles === 2754,
    'Axis (C2) must load its real mesh with 1,793 vertices and 2,754 triangles');
  let axisPickedAt = null;
  const axisBox = await canvas.boundingBox();
  assert.ok(axisBox, 'Axis WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !axisPickedAt; row++) {
    for (let col=1; col<=9 && !axisPickedAt; col++) {
      const x=axisBox.x+(axisBox.width*col/10);
      const y=axisBox.y+(axisBox.height*row/10);
      await clickCanvasIfHit(canvas,x,y,axisBox);
      if ((await status.innerText()).includes('Ausgewählt: Axis (C2)')) axisPickedAt={x,y};
    }
  }
  if (!axisPickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-c2-pick-failure.png'),fullPage:true});
    console.log('AXIS PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(axisPickedAt, 'A real on-screen click must select the Axis (C2) mesh.');
  console.log('PASS Axis (C2) loads with 1,793 vertices / 2,754 triangles and is selected by Raycaster.');
  await clickResetButton();

  const fourthModelPath = 'models/adult_male/c3.glb';
  assert.equal(await selector.locator('option[value="' + fourthModelPath + '"]').count(), 1,
    'The selector must expose the original local C3 GLB');
  assert.ok((await selector.locator('option[value="' + fourthModelPath + '"]').innerText()).includes('C3'),
    'C3 must have a human-readable anatomical label');
  await selector.selectOption(fourthModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: C3');
  }, fourthModelPath, {timeout:30000});
  const c3Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(c3Counts.meshes > 0 && c3Counts.vertices === 1589 && c3Counts.triangles === 2382,
    'C3 must load its real mesh with 1,589 vertices and 2,382 triangles');
  let c3PickedAt = null;
  const c3Box = await canvas.boundingBox();
  assert.ok(c3Box, 'C3 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !c3PickedAt; row++) {
    for (let col=1; col<=9 && !c3PickedAt; col++) {
      const x=c3Box.x+(c3Box.width*col/10);
      const y=c3Box.y+(c3Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,c3Box);
      if ((await status.innerText()).includes('Ausgewählt: Cervical vertebrae (C3)')) c3PickedAt={x,y};
    }
  }
  if (!c3PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-c3-pick-failure.png'),fullPage:true});
    console.log('C3 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(c3PickedAt, 'A real on-screen click must select the C3 mesh.');
  console.log('PASS C3 loads with 1,589 vertices / 2,382 triangles and is selected by Raycaster.');
  await clickResetButton();

  const fifthModelPath = 'models/adult_male/c4.glb';
  assert.equal(await selector.locator('option[value="' + fifthModelPath + '"]').count(), 1,
    'The selector must expose the original local C4 GLB');
  assert.ok((await selector.locator('option[value="' + fifthModelPath + '"]').innerText()).includes('C4'),
    'C4 must have a human-readable anatomical label');
  await selector.selectOption(fifthModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: C4');
  }, fifthModelPath, {timeout:30000});
  const c4Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(c4Counts.meshes > 0 && c4Counts.vertices === 1708 && c4Counts.triangles === 2474,
    'C4 must load its real mesh with 1,708 vertices and 2,474 triangles');
  let c4PickedAt = null;
  const c4Box = await canvas.boundingBox();
  assert.ok(c4Box, 'C4 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !c4PickedAt; row++) {
    for (let col=1; col<=9 && !c4PickedAt; col++) {
      const x=c4Box.x+(c4Box.width*col/10);
      const y=c4Box.y+(c4Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,c4Box);
      if ((await status.innerText()).includes('Ausgewählt: Cervical vertebrae (C4)')) c4PickedAt={x,y};
    }
  }
  if (!c4PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-c4-pick-failure.png'),fullPage:true});
    console.log('C4 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(c4PickedAt, 'A real on-screen click must select the C4 mesh.');
  console.log('PASS C4 loads with 1,708 vertices / 2,474 triangles and is selected by Raycaster.');
  await clickResetButton();

  const sixthModelPath = 'models/adult_male/c5.glb';
  assert.equal(await selector.locator('option[value="' + sixthModelPath + '"]').count(), 1,
    'The selector must expose the original local C5 GLB');
  assert.ok((await selector.locator('option[value="' + sixthModelPath + '"]').innerText()).includes('C5'),
    'C5 must have a human-readable anatomical label');
  await selector.selectOption(sixthModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: C5');
  }, sixthModelPath, {timeout:30000});
  const c5Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(c5Counts.meshes > 0 && c5Counts.vertices === 1603 && c5Counts.triangles === 2402,
    'C5 must load its real mesh with 1,603 vertices and 2,402 triangles');
  let c5PickedAt = null;
  const c5Box = await canvas.boundingBox();
  assert.ok(c5Box, 'C5 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !c5PickedAt; row++) {
    for (let col=1; col<=9 && !c5PickedAt; col++) {
      const x=c5Box.x+(c5Box.width*col/10);
      const y=c5Box.y+(c5Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,c5Box);
      if ((await status.innerText()).includes('Ausgewählt: Cervical vertebrae (C5)')) c5PickedAt={x,y};
    }
  }
  if (!c5PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-c5-pick-failure.png'),fullPage:true});
    console.log('C5 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(c5PickedAt, 'A real on-screen click must select the C5 mesh.');
  console.log('PASS C5 loads with 1,603 vertices / 2,402 triangles and is selected by Raycaster.');
  await clickResetButton();

  const seventhModelPath = 'models/adult_male/c6.glb';
  assert.equal(await selector.locator('option[value="' + seventhModelPath + '"]').count(), 1,
    'The selector must expose the original local C6 GLB');
  assert.ok((await selector.locator('option[value="' + seventhModelPath + '"]').innerText()).includes('C6'),
    'C6 must have a human-readable anatomical label');
  await selector.selectOption(seventhModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: C6');
  }, seventhModelPath, {timeout:30000});
  const c6Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(c6Counts.meshes > 0 && c6Counts.vertices === 1449 && c6Counts.triangles === 2196,
    'C6 must load its real mesh with 1,449 vertices and 2,196 triangles');
  let c6PickedAt = null;
  const c6Box = await canvas.boundingBox();
  assert.ok(c6Box, 'C6 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !c6PickedAt; row++) {
    for (let col=1; col<=9 && !c6PickedAt; col++) {
      const x=c6Box.x+(c6Box.width*col/10);
      const y=c6Box.y+(c6Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,c6Box);
      if ((await status.innerText()).includes('Ausgewählt: Cervical vertebrae (C6)')) c6PickedAt={x,y};
    }
  }
  if (!c6PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-c6-pick-failure.png'),fullPage:true});
    console.log('C6 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(c6PickedAt, 'A real on-screen click must select the C6 mesh.');
  console.log('PASS C6 loads with 1,449 vertices / 2,196 triangles and is selected by Raycaster.');
  await clickResetButton();

  const eighthModelPath = 'models/adult_male/c7.glb';
  assert.equal(await selector.locator('option[value="' + eighthModelPath + '"]').count(), 1,
    'The selector must expose the original local C7 GLB');
  assert.ok((await selector.locator('option[value="' + eighthModelPath + '"]').innerText()).includes('C7'),
    'C7 must have a human-readable anatomical label');
  await selector.selectOption(eighthModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: C7');
  }, eighthModelPath, {timeout:30000});
  const c7Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(c7Counts.meshes > 0 && c7Counts.vertices === 1268 && c7Counts.triangles === 1904,
    'C7 must load its real mesh with 1,268 vertices and 1,904 triangles');
  let c7PickedAt = null;
  const c7Box = await canvas.boundingBox();
  assert.ok(c7Box, 'C7 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !c7PickedAt; row++) {
    for (let col=1; col<=9 && !c7PickedAt; col++) {
      const x=c7Box.x+(c7Box.width*col/10);
      const y=c7Box.y+(c7Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,c7Box);
      if ((await status.innerText()).includes('Ausgewählt: Cervical vertebrae (C7)')) c7PickedAt={x,y};
    }
  }
  if (!c7PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-c7-pick-failure.png'),fullPage:true});
    console.log('C7 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(c7PickedAt, 'A real on-screen click must select the C7 mesh.');
  console.log('PASS C7 loads with 1,268 vertices / 1,904 triangles and is selected by Raycaster.');
  await clickResetButton();

  const ninthModelPath = 'models/adult_male/t1.glb';
  assert.equal(await selector.locator('option[value="' + ninthModelPath + '"]').count(), 1,
    'The selector must expose the original local T1 GLB');
  assert.ok((await selector.locator('option[value="' + ninthModelPath + '"]').innerText()).includes('T1'),
    'T1 must have a human-readable anatomical label');
  await selector.selectOption(ninthModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: T1');
  }, ninthModelPath, {timeout:30000});
  const t1Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(t1Counts.meshes > 0 && t1Counts.vertices === 1104 && t1Counts.triangles === 1670,
    'T1 must load its real mesh with 1,104 vertices and 1,670 triangles');
  let t1PickedAt = null;
  const t1Box = await canvas.boundingBox();
  assert.ok(t1Box, 'T1 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !t1PickedAt; row++) {
    for (let col=1; col<=9 && !t1PickedAt; col++) {
      const x=t1Box.x+(t1Box.width*col/10);
      const y=t1Box.y+(t1Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,t1Box);
      if ((await status.innerText()).includes('Ausgewählt: Thoracic vertebrae (T1)')) t1PickedAt={x,y};
    }
  }
  if (!t1PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-t1-pick-failure.png'),fullPage:true});
    console.log('T1 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(t1PickedAt, 'A real on-screen click must select the T1 mesh.');
  console.log('PASS T1 loads with 1,104 vertices / 1,670 triangles and is selected by Raycaster.');
  await clickResetButton();

  const tenthModelPath = 'models/adult_male/t2.glb';
  assert.equal(await selector.locator('option[value="' + tenthModelPath + '"]').count(), 1,
    'The selector must expose the original local T2 GLB');
  assert.ok((await selector.locator('option[value="' + tenthModelPath + '"]').innerText()).includes('T2'),
    'T2 must have a human-readable anatomical label');
  await selector.selectOption(tenthModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: T2');
  }, tenthModelPath, {timeout:30000});
  const t2Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(t2Counts.meshes > 0 && t2Counts.vertices === 1279 && t2Counts.triangles === 1946,
    'T2 must load its real mesh with 1,279 vertices and 1,946 triangles');
  let t2PickedAt = null;
  const t2Box = await canvas.boundingBox();
  assert.ok(t2Box, 'T2 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !t2PickedAt; row++) {
    for (let col=1; col<=9 && !t2PickedAt; col++) {
      const x=t2Box.x+(t2Box.width*col/10);
      const y=t2Box.y+(t2Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,t2Box);
      if ((await status.innerText()).includes('Ausgewählt: Thoracic vertebrae (T2)')) t2PickedAt={x,y};
    }
  }
  if (!t2PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-t2-pick-failure.png'),fullPage:true});
    console.log('T2 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(t2PickedAt, 'A real on-screen click must select the T2 mesh.');
  console.log('PASS T2 loads with 1,279 vertices / 1,946 triangles and is selected by Raycaster.');
  await clickResetButton();

  const eleventhModelPath = 'models/adult_male/t3.glb';
  assert.equal(await selector.locator('option[value="' + eleventhModelPath + '"]').count(), 1,
    'The selector must expose the original local T3 GLB');
  assert.ok((await selector.locator('option[value="' + eleventhModelPath + '"]').innerText()).includes('T3'),
    'T3 must have a human-readable anatomical label');
  await selector.selectOption(eleventhModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && (state.textContent || '').includes('3D-Modell sichtbar: T3');
  }, eleventhModelPath, {timeout:30000});
  const t3Counts = await root.locator('[data-model-info]').evaluate((el) => ({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount)
  }));
  assert.ok(t3Counts.meshes > 0 && t3Counts.vertices === 1301 && t3Counts.triangles === 1964,
    'T3 must load its real mesh with 1,301 vertices and 1,964 triangles');
  let t3PickedAt = null;
  const t3Box = await canvas.boundingBox();
  assert.ok(t3Box, 'T3 WebGL canvas must have a measurable hit area');
  for (let row=1; row<=9 && !t3PickedAt; row++) {
    for (let col=1; col<=9 && !t3PickedAt; col++) {
      const x=t3Box.x+(t3Box.width*col/10);
      const y=t3Box.y+(t3Box.height*row/10);
      await clickCanvasIfHit(canvas,x,y,t3Box);
      if ((await status.innerText()).includes('Ausgewählt: Thoracic vertebrae (T3)')) t3PickedAt={x,y};
    }
  }
  if (!t3PickedAt) {
    const diagnostics = await canvas.evaluate((el) => ({
      status:document.querySelector('.hdx-root [data-anatomy-status]')?.textContent || '',
      pickAttempts:el.dataset.pickAttempts || 'missing',
      lastRayHitCount:el.dataset.lastRayHitCount || 'missing',
      modelMeshNames:el.dataset.modelMeshNames || 'missing',
      modelBounds:el.dataset.modelBounds || 'missing'
    }));
    await page.screenshot({path:path.join(ROOT,'anatomy-t3-pick-failure.png'),fullPage:true});
    console.log('T3 PICK DIAGNOSTICS: '+JSON.stringify(diagnostics));
  }
  assert.ok(t3PickedAt, 'A real on-screen click must select the T3 mesh.');
  console.log('PASS T3 loads with 1,301 vertices / 1,964 triangles and is selected by Raycaster.');
  await clickResetButton();

  const additionalVertebrae=[
    {path:'models/adult_male/t4.glb',label:'Thoracic vertebrae (T4)',status:'T4 · 4. Brustwirbel',vertices:1307,triangles:1942},
    {path:'models/adult_male/l1.glb',label:'Lumbar vertebrae (L1)',status:'L1 · 1. Lendenwirbel',vertices:1381,triangles:2116},
    {path:'models/adult_male/sacrum.glb',label:'Sacrum',status:'Kreuzbein (Sacrum)',vertices:2899,triangles:4346},
    {path:'models/adult_male/coccyx.glb',label:'Coccyx',status:'Steißbein (Coccyx)',vertices:395,triangles:628}
  ];
  for(const item of additionalVertebrae){
    const option=selector.locator('option[value="'+item.path+'"]');
    assert.equal(await option.count(),1,item.path+' must be offered as a real local selector entry');
    await selector.selectOption(item.path);
    await page.waitForFunction(({path,label})=>{
      const info=document.querySelector('.hdx-root [data-model-info]');
      const state=document.querySelector('.hdx-root [data-anatomy-status]');
      return info&&info.textContent.includes('Geladen: '+path)&&state&&state.textContent.includes('3D-Modell sichtbar: '+label);
    },{path:item.path,label:item.status},{timeout:30000});
    const counts=await root.locator('[data-model-info]').evaluate(el=>({
      meshes:Number(el.dataset.meshCount),vertices:Number(el.dataset.vertexCount),triangles:Number(el.dataset.triangleCount)
    }));
    assert.deepEqual(counts,{meshes:1,vertices:item.vertices,triangles:item.triangles},
      item.label+' must render its exact original geometry');
    let picked=false;
    const box=await canvas.boundingBox();
    assert.ok(box,item.label+' canvas must have a measurable hit area');
    for(let row=1;row<=9&&!picked;row++){
      for(let col=1;col<=9&&!picked;col++){
        await clickCanvasIfHit(canvas,box.x+(box.width*col/10),box.y+(box.height*row/10),box);
        picked=(await status.innerText()).includes('Ausgewählt: '+item.label);
      }
    }
    assert.ok(picked,item.label+' must be selectable through a real Raycaster click');
    console.log('PASS '+item.label+' loads '+item.vertices.toLocaleString('de-DE')+' vertices / '+item.triangles.toLocaleString('de-DE')+' triangles and is selected by Raycaster.');
    await clickResetButton();
  }

  await clickResetButton();
  const spineButtonHit=await page.evaluate(()=>{
    const button=document.querySelector('.hdx-root [data-spine-segment-load]');
    if(!button)return false;
    const rect=button.getBoundingClientRect();
    const top=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
    return top===button||button.contains(top);
  });
  if(!spineButtonHit){
    const diagnostics=await page.evaluate(()=>{
      const root=[...document.querySelectorAll('.hdx-root')].at(-1);
      const button=root?.querySelector('[data-spine-segment-load]');
      const toolbar=root?.querySelector('.hdx-anatomy-toolbar');
      const host=root?.querySelector('[data-anatomy-view]');
      const canvas=host?.querySelector('canvas');
      const rect=element=>{if(!element)return null;const r=element.getBoundingClientRect();const c=getComputedStyle(element);return{x:r.x,y:r.y,width:r.width,height:r.height,position:c.position,zIndex:c.zIndex,display:c.display,pointerEvents:c.pointerEvents,transform:c.transform};};
      const b=button?.getBoundingClientRect();
      const top=b?document.elementFromPoint(b.left+b.width/2,b.top+b.height/2):null;
      const chain=[];let node=top;while(node&&chain.length<8){chain.push({tag:node.tagName,id:node.id,className:String(node.className||''),rect:rect(node)});node=node.parentElement;}
      return{scroll:{x:window.scrollX,y:window.scrollY},fullscreenElement:{tag:document.fullscreenElement?.tagName||'',id:document.fullscreenElement?.id||'',className:String(document.fullscreenElement?.className||'')},fullscreenEvents:window.__haldoFullscreenEvents,lastPointer:window.__haldoLastPointer,button:rect(button),toolbar:rect(toolbar),host:rect(host),canvas:rect(canvas),topElement:chain};
    });
    console.log('ANATOMY SPINE TOOLBAR HIT DIAGNOSTICS: '+JSON.stringify(diagnostics));
    await page.screenshot({path:path.join(ROOT,'anatomy-toolbar-hit-failure.png'),fullPage:true});
  }
  assert.equal(spineButtonHit,true,'Spine assembly toolbar button must receive pointer events above the WebGL canvas.');
  await root.locator('[data-spine-segment-load]').click();
  await page.waitForFunction(() => {
    const status=document.querySelector('.hdx-root [data-anatomy-status]');
    return status && /Wirbelsäule C1–Coccyx sichtbar: 26 originale Knochen-Meshes/.test(status.textContent || '');
  }, null, {timeout:60000});
  const segmentCounts=await root.locator('[data-model-info]').evaluate(el=>({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount),
    bones:Number(el.dataset.boneCount)
  }));
  assert.deepEqual(segmentCounts,{meshes:26,vertices:37269,triangles:56396,bones:26},
    'Source-space assembly must preserve all 26 original GLB meshes and their actual geometry');
  const loadedBoneIds=JSON.parse(await canvas.evaluate(el=>el.dataset.loadedBoneIds || '[]'));
  assert.deepEqual(loadedBoneIds,['c1_atlas','c2','c3','c4','c5','c6','c7','t1','t2','t3','t4','t5','t6','t7','t8','t9','t10','t11','t12','l1','l2','l3','l4','l5','sacrum','coccyx'],
    'The combined bony spine must contain C1-C7, T1-T12, L1-L5, sacrum and coccyx exactly once in anatomical order');
  const segmentBounds=JSON.parse(await canvas.evaluate(el=>el.dataset.modelBounds || '{}'));
  assert.ok(segmentBounds.size?.length===3 && segmentBounds.size.every(value=>Number.isFinite(value)&&value>0),
    'The combined source-space segment must have non-degenerate rendered bounds');
  assert.ok(segmentBounds.size[1]>segmentBounds.size[0] && segmentBounds.size[1]>segmentBounds.size[2],
    'The source-space segment must remain vertically arranged after one global fit operation');
  let segmentPickedAt=null;
  const segmentBox=await canvas.boundingBox();
  assert.ok(segmentBox,'Combined C1-Coccyx canvas must have a measurable hit area');
  for(let row=1;row<=11&&!segmentPickedAt;row++){
    for(let col=1;col<=11&&!segmentPickedAt;col++){
      const x=segmentBox.x+(segmentBox.width*col/12);
      const y=segmentBox.y+(segmentBox.height*row/12);
      await clickCanvasIfHit(canvas,x,y,segmentBox);
      const picked=await status.innerText();
      if(/Ausgewählt:/.test(picked) && /Atlas|Axis|C[3-7]|T(?:[1-9]|1[0-2])|L[1-5]|Sacrum|Coccyx/.test(picked))segmentPickedAt={x,y,picked};
    }
  }
  assert.ok(segmentPickedAt,'A real on-screen click must select an actual mesh inside the combined C1-Coccyx spine.');
  let lowerSpinePicked=false;
  for(let row=1;row<=31&&!lowerSpinePicked;row++){
    for(const column of [4,5,6]){
      const x=segmentBox.x+(segmentBox.width*column/10);
      const y=segmentBox.y+segmentBox.height*(.55+(.40*row/32));
      await clickCanvasIfHit(canvas,x,y,segmentBox);
      if(/Ausgewählt: (Lumbar vertebrae \(L[1-5]\)|Sacrum|Coccyx)/.test(await status.innerText())){lowerSpinePicked=true;break;}
    }
  }
  assert.ok(lowerSpinePicked,'Raycaster must select a lower-spine mesh (lumbar vertebra, sacrum or coccyx) from the combined 26-mesh group.');
  await page.screenshot({path:path.join(ROOT,'anatomy-spine-c1-coccyx.png'),fullPage:true});
  console.log('PASS C1-Coccyx source-space assembly loads all 26 original meshes (37,269 vertices / 56,396 triangles).');
  console.log('PASS Combined full bony spine preserves source-space order and supports Raycaster selection in cervical, thoracic, lumbar and sacral/coccygeal regions.');

  const thoraxButtonHit=await page.evaluate(()=>{
    const button=document.querySelector('.hdx-root [data-thorax-load]');
    if(!button)return false;
    const rect=button.getBoundingClientRect();
    const top=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
    return top===button||button.contains(top);
  });
  assert.equal(thoraxButtonHit,true,'Thorax assembly toolbar button must receive pointer events above the WebGL canvas.');
  await root.locator('[data-thorax-load]').click();
  await page.waitForFunction(() => {
    const status=document.querySelector('.hdx-root [data-anatomy-status]');
    return status && /Brustkorb sichtbar: 24 originale Rippen \+ Brustbein/.test(status.textContent || '');
  }, null, {timeout:60000});
  const thoraxCounts=await root.locator('[data-model-info]').evaluate(el=>({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount),
    files:Number(el.dataset.fileCount)
  }));
  assert.deepEqual(thoraxCounts,{meshes:26,vertices:9768,triangles:15130,files:25},
    'Thorax must preserve 24 rib meshes plus two sternum meshes from 25 original GLBs');
  const thoraxBoneIds=JSON.parse(await canvas.evaluate(el=>el.dataset.loadedBoneIds || '[]'));
  const expectedThoraxIds=[];
  for(let n=1;n<=12;n++){expectedThoraxIds.push('right_rib_'+n,'left_rib_'+n);}
  expectedThoraxIds.push('sternum');
  assert.deepEqual(thoraxBoneIds,expectedThoraxIds,'All 12 rib pairs and sternum must be present exactly once in order');
  const thoraxMeshNames=JSON.parse(await canvas.evaluate(el=>el.dataset.modelMeshNames || '[]'));
  assert.equal(thoraxMeshNames.length,26,'The rendered thorax must retain all 26 selectable mesh nodes');
  assert.ok(thoraxMeshNames.includes('Brustbein – Körper')&&thoraxMeshNames.includes('Brustbein – Handgriff'),
    'Sternum body and manubrium must remain two separate mesh parts');
  const mirrorAudit=JSON.parse(await canvas.evaluate(el=>el.dataset.leftRibMirrorScales || '[]'));
  assert.equal(mirrorAudit.length,12,'Every left rib must retain its GLB mirror transform');
  for(const entry of mirrorAudit)assert.deepEqual(entry.scale,[-1,1,1],entry.id+' must retain its native X mirror scale');
  const thoraxBounds=JSON.parse(await canvas.evaluate(el=>el.dataset.modelBounds || '{}'));
  assert.ok(thoraxBounds.size?.length===3&&thoraxBounds.size.every(v=>Number.isFinite(v)&&v>0),
    'The complete thorax must have non-degenerate source-space bounds');
  let foundLeft=false,foundRight=false,foundSternum=false;
  const thoraxBox=await canvas.boundingBox();
  assert.ok(thoraxBox,'Thorax canvas must have a measurable hit area');
  for(let row=1;row<=17&&!(foundLeft&&foundRight&&foundSternum);row++){
    for(let col=1;col<=17&&!(foundLeft&&foundRight&&foundSternum);col++){
      const x=thoraxBox.x+thoraxBox.width*col/18;
      const y=thoraxBox.y+thoraxBox.height*row/18;
      await clickCanvasIfHit(canvas,x,y,thoraxBox);
      const picked=await status.innerText();
      if(/Ausgewählt: Rippe links /.test(picked))foundLeft=true;
      if(/Ausgewählt: Rippe rechts /.test(picked))foundRight=true;
      if(/Ausgewählt: Brustbein – (Körper|Handgriff)/.test(picked))foundSternum=true;
    }
  }
  assert.ok(foundLeft,'A real Raycaster click must select a left rib after its original X mirror transform.');
  assert.ok(foundRight,'A real Raycaster click must select a right rib without a local mirror transform.');
  assert.ok(foundSternum,'A real Raycaster click must select one of the sternum mesh parts.');
  await page.screenshot({path:path.join(ROOT,'anatomy-thorax-ribcage.png'),fullPage:true});
  console.log('PASS Thorax loads 24 ribs + two sternum meshes (9,768 vertices / 15,130 triangles).');
  console.log('PASS All 12 native left X-mirror transforms are preserved; right rib meshes remain unmirrored.');
  console.log('PASS Raycaster selects left ribs, right ribs and the sternum as separate meshes.');
  console.log('PASS Cross-source thoracic vertebra/rib registration contract is exercised by the combined assembly.');

  const torsoButtonHit=await page.evaluate(()=>{
    const button=document.querySelector('.hdx-root [data-torso-skeleton-load]');
    if(!button)return false;
    const rect=button.getBoundingClientRect();
    const top=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
    return top===button||button.contains(top);
  });
  assert.equal(torsoButtonHit,true,'Combined torso assembly button must receive pointer events without toolbar overlap.');
  await root.locator('[data-torso-skeleton-load]').click();
  await page.waitForFunction(()=>{
    const status=document.querySelector('.hdx-root [data-anatomy-status]');
    return status&&(status.textContent||'').includes('Oberkörper-Knochengerüst sichtbar: Wirbelsäule C1–Coccyx + 24 Rippen + Brustbein');
  },null,{timeout:60000});
  const torsoCounts=await root.locator('[data-model-info]').evaluate(el=>({
    meshes:Number(el.dataset.meshCount),
    vertices:Number(el.dataset.vertexCount),
    triangles:Number(el.dataset.triangleCount),
    files:Number(el.dataset.fileCount),
    bones:Number(el.dataset.boneCount)
  }));
  assert.deepEqual(torsoCounts,{meshes:52,vertices:47037,triangles:71526,files:51,bones:51},
    'Combined torso must retain 26 spine and 26 thorax meshes from 51 original files');
  const torsoIds=JSON.parse(await canvas.evaluate(el=>el.dataset.loadedBoneIds||'[]'));
  assert.equal(torsoIds.length,51,'Combined torso must retain 51 original source identities');
  assert.equal(new Set(torsoIds).size,51,'Combined torso must not duplicate or collapse source identities');
  assert.deepEqual(torsoIds.slice(0,26),[
    'c1_atlas','c2','c3','c4','c5','c6','c7',
    't1','t2','t3','t4','t5','t6','t7','t8','t9','t10','t11','t12',
    'l1','l2','l3','l4','l5','sacrum','coccyx'
  ],'Combined torso must preserve the complete C1-Coccyx sequence exactly once');
  const expectedTorsoThoraxIds=[];
  for(let n=1;n<=12;n++)expectedTorsoThoraxIds.push('right_rib_'+n,'left_rib_'+n);
  expectedTorsoThoraxIds.push('sternum');
  assert.deepEqual(torsoIds.slice(26),expectedTorsoThoraxIds,
    'Combined torso must append all original rib pairs and sternum exactly once');
  const torsoMeshNames=JSON.parse(await canvas.evaluate(el=>el.dataset.modelMeshNames||'[]'));
  assert.equal(torsoMeshNames.length,52,'Combined torso must expose 52 actual individually named mesh nodes');
  assert.ok(torsoMeshNames.includes('Atlas (C1)')&&torsoMeshNames.includes('Rippe links 1')&&torsoMeshNames.includes('Rippe rechts 1'),
    'Combined torso must retain visible labels for spine and both rib sides');
  assert.ok(torsoMeshNames.includes('Brustbein – Körper')&&torsoMeshNames.includes('Brustbein – Handgriff'),
    'Combined torso must keep both sternum mesh parts separate');
  const torsoMirrorScales=JSON.parse(await canvas.evaluate(el=>el.dataset.leftRibMirrorScales||'[]'));
  assert.equal(torsoMirrorScales.length,12,'All 12 left-rib mirror transforms must survive combined assembly');
  for(const entry of torsoMirrorScales)assert.deepEqual(entry.scale,[-1,1,1],entry.id+' must retain native X mirror in combined torso');
  const torsoBounds=JSON.parse(await canvas.evaluate(el=>el.dataset.modelBounds||'{}'));
  assert.ok(torsoBounds.size?.length===3&&torsoBounds.size.every(v=>Number.isFinite(v)&&v>0),
    'Combined torso must produce non-degenerate world bounds');
  let torsoPickedAt=null;
  const torsoBox=await canvas.boundingBox();
  assert.ok(torsoBox,'Combined torso canvas must have a measurable hit area');
  for(let row=1;row<=11&&!torsoPickedAt;row++){
    for(let col=1;col<=11&&!torsoPickedAt;col++){
      const x=torsoBox.x+torsoBox.width*col/12;
      const y=torsoBox.y+torsoBox.height*row/12;
      await clickCanvasIfHit(canvas,x,y,torsoBox);
      if((await status.innerText()).includes('Ausgewählt:'))torsoPickedAt={x,y};
    }
  }
  assert.ok(torsoPickedAt,'A real on-screen Raycaster click must select an actual mesh in the combined torso group.');
  await page.screenshot({path:path.join(ROOT,'anatomy-torso-skeleton.png'),fullPage:true});
  console.log('PASS Combined torso source-space assembly loads 51 original GLB files as 52 selectable meshes (47,037 vertices / 71,526 triangles).');
  console.log('PASS Spine order, all 24 ribs, both sternum meshes and all 12 native left X-mirror transforms are preserved.');
  console.log('PASS Raycaster selects a real mesh within the combined spine-and-thorax assembly.');
  assert.match(await root.locator('[data-model-info]').innerText(),/Der Schädel bleibt vorerst separat/,
    'The viewer must disclose that the skull remains separate pending its own source-frame registration.');

  await root.locator('[data-model-file]').setInputFiles({
    name:'invalid-test-model.glb',
    mimeType:'model/gltf-binary',
    buffer:Buffer.from('This is deliberately not a valid binary glTF file')
  });
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Modell konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:20000});
  assert.match(await status.innerText(), /Modell konnte nicht geladen werden/,
    'Invalid local GLB input must produce a visible error instead of a success state');

  await selector.selectOption(firstModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && /3D-Modell sichtbar: Schädel/.test(state.textContent || '');
  }, firstModelPath, {timeout:30000});
  assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1,
    'The viewer canvas must remain available after error recovery');
  assert.deepEqual(errors, [], 'Browser page errors: ' + errors.join(' | '));
  console.log('PASS App launcher opens HalDo 3D Anatomie Pro Max directly.');
  console.log('PASS App discloses partial model coverage and text-only organ cards.');
  console.log('PASS First local GLB loads and renders in WebGL.');
  console.log('PASS Selecting a second local GLB replaces the active model.');
  console.log('PASS Invalid local GLB is rejected visibly; valid GLB reload recovers the viewer.');
  console.log('PASS No uncaught browser page errors.');
  console.log('HalDo 3D Anatomy browser: all anatomy rendering, selection, recovery and segment assertions passed.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

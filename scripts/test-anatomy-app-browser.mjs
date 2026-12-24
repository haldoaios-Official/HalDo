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
  '.glb':'model/gltf-binary',
  '.bin':'application/octet-stream'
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
const requestFailures = [];
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('requestfailed', (request) => requestFailures.push({
    url: request.url(),
    error: request.failure()?.errorText || 'unknown request failure'
  }));
  await page.goto('http://127.0.0.1:' + address.port + '/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.Anatomy3D &&
    typeof window.HalDo.Anatomy3D.open3D === 'function' &&
    typeof window.HalDo.Launch === 'function'), null, {timeout:30000});

  // The global welcome is scheduled 260 ms after load. Wait for it explicitly;
  // checking count() immediately can miss it and race with the app-specific welcome.
  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  await welcome.waitFor({state:'visible',timeout:5000});
  await welcome.click();
  // Wait for the shared welcome wrapper to finish its real close lifecycle.
  // Other HalDo browser regressions use the same detached-state contract;
  // an exact computed opacity string can be animation/browser dependent.
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});

  await page.evaluate(() => {
    const app = window.HalDo.Registry.featured.find((entry) => entry.id === 'anatomy');
    if (!app) throw new Error('The canonical Anatomy registry entry is missing.');
    window.HalDo.Launch(app);
  });
  const appWelcomePolicy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(appWelcomePolicy!=='os-startup-only'){
    await page.waitForFunction(() => {
      const overlay=document.getElementById('haldo-v161-welcome');
      return !!overlay&&overlay.dataset.haldoAppWelcome==='true'&&overlay.dataset.haldoWelcomeAppId==='anatomy';
    },null,{timeout:10000});
    assert.equal(await page.locator('.hsa-root').count(),0,
      'The legacy app Welcome must keep Anatomy closed until explicitly confirmed.');
    await page.locator('#haldo-v161-welcome .h161-button').click();
  }else{
    assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
      'After OS startup, Anatomy must open directly without another full-screen Welcome.');
  }

  // Capture the real DOM state before the assembled-viewer contract so failures
  // distinguish a missing mount from a selector or visibility regression.
  await page.waitForTimeout(150);
  const anatomyRootDiagnostic=await page.locator('.hsa-root').evaluateAll(roots=>roots.map(root=>({
    id:root.id,
    text:(root.textContent||'').trim().slice(0,260),
    html:root.innerHTML.slice(0,900),
    parentClass:root.parentElement?.className||'',
    connected:root.isConnected
  })));
  console.log('ANATOMY_ROOT_DIAGNOSTIC '+JSON.stringify(anatomyRootDiagnostic));
  if(errors.length||consoleErrors.length)console.log('ANATOMY_BROWSER_DIAGNOSTIC '+JSON.stringify({errors,consoleErrors,requestFailures:requestFailures.slice(-8)}));

  // The canonical app route now opens the assembled source-space skeleton.
  // Its root is intentionally distinct from the legacy single-model viewer.
  const assembledRoot = page.locator('.hsa-root').last();
  await assembledRoot.waitFor({state:'visible',timeout:20000});
  const assembledRootId = await assembledRoot.getAttribute('id');
  assert.ok(assembledRootId,'The canonical assembled skeleton viewer must expose a stable root ID for scoped browser assertions.');
  await assembledRoot.locator('.hsa-hero strong').filter({
    hasText:'Farbige Anatomie Pro Max Professionell'
  }).waitFor({state:'visible',timeout:10000});
  const anatomyPortrait=assembledRoot.locator('[data-hsa-persona-portrait]');
  await anatomyPortrait.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(() => {
    const image=Array.from(document.querySelectorAll('.hsa-root')).pop()?.querySelector('[data-hsa-persona-portrait]');
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth>0 && image.naturalHeight>0;
  },null,{timeout:10000});
  const anatomyPortraitEvidence=await anatomyPortrait.evaluate(image=>({
    src:image.getAttribute('src'),alt:image.alt,width:image.naturalWidth,height:image.naturalHeight
  }));
  assert.equal(anatomyPortraitEvidence.src,'assets/avatars/personal/haldo-portrait.webp',
    'The male Anatomy profile must use the documented, approved PersonalPhotoLibrary portrait.');
  assert.ok(await anatomyPortrait.getAttribute('data-personal-photo')!==null,
    'The Anatomy portrait must remain connected to the shared PersonalPhotoLibrary.');
  assert.match(anatomyPortraitEvidence.alt,/Originalporträt.*2D/i,
    'The personal portrait must be clearly labelled as a 2D image, not a 3D face model.');
  assert.ok(anatomyPortraitEvidence.width>0&&anatomyPortraitEvidence.height>0,
    'The approved personal portrait must load as a real image, not an empty image element.');
  console.log('PASS Approved PersonalPhotoLibrary portrait loaded in Chromium: '+anatomyPortraitEvidence.width+'×'+anatomyPortraitEvidence.height+'.');
  // Both legacy .window and Pro .win-pro instances must share one stack.
  // Simulate an older high-z legacy window, focus it, then bring Anatomy above it.
  const windowStackProbe = await page.evaluate(() => {
    const anatomy = document.querySelector('.hsa-root')?.closest('.win-pro');
    const layer = document.getElementById('winLayer');
    if (!anatomy || !layer || typeof window.HalDo?.Win?.focus !== 'function') {
      throw new Error('The shared HalDo window focus API or Anatomy owner window is missing.');
    }
    const legacy = document.createElement('div');
    legacy.className = 'window';
    legacy.style.position = 'fixed';
    legacy.style.zIndex = '100000';
    layer.appendChild(legacy);
    const focusLegacy = window.HalDo.Win.focus(legacy);
    const legacyZIndex = Number.parseInt(getComputedStyle(legacy).zIndex,10)||0;
    const focusAnatomy = window.HalDo.Win.focus(anatomy);
    const anatomyZIndex = Number.parseInt(getComputedStyle(anatomy).zIndex,10)||0;
    const activeCount = document.querySelectorAll('.window.active,.win-pro.active').length;
    legacy.remove();
    window.HalDo.Win.focus(anatomy);
    return {focusLegacy,focusAnatomy,legacyZIndex,anatomyZIndex,activeCount};
  });
  assert.equal(windowStackProbe.focusLegacy,true,
    'The shared manager must focus a legacy .window instance.');
  assert.equal(windowStackProbe.focusAnatomy,true,
    'The shared manager must then focus the Anatomy .win-pro instance.');
  assert.ok(windowStackProbe.anatomyZIndex>windowStackProbe.legacyZIndex,
    'The Anatomy window must rise above a legacy window with a higher pre-existing z-index: '+JSON.stringify(windowStackProbe));
  assert.equal(windowStackProbe.activeCount,1,
    'Only one legacy or Pro window may be active after the cross-manager focus test.');

  // The canonical anatomy window must reserve the center for the 3D body and
  // dock controls/information to the sides rather than consuming a top toolbar.
  const workspace = assembledRoot.locator('.hsa-layout').first();
  await workspace.waitFor({state:'visible',timeout:10000});
  // The shared Pro window opens with a 280 ms scale(.9) entrance animation.
  // getBoundingClientRect() includes that temporary transform, so measuring
  // immediately would report exactly 90% of the correct workspace dimensions.
  // Wait for the owner's CSS animation to finish before asserting usable area.
  await page.waitForFunction(() => {
    const owner=Array.from(document.querySelectorAll('.hsa-root')).pop()?.closest('.win-pro');
    if(!owner)return false;
    return owner.getAnimations().every(animation=>
      animation.playState==='finished'||animation.playState==='idle');
  },null,{timeout:5000});
  await page.evaluate(() => new Promise(resolve=>
    requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const workspaceGeometry = await workspace.evaluate(element => {
    const stage = element.querySelector('[data-hsa-stage]');
    const tools = element.querySelector('.hsa-side');
    const info = element.querySelector('.hsa-inspector');
    const rect = node => {
      const box = node.getBoundingClientRect();
      return {x:box.x,y:box.y,width:box.width,height:box.height};
    };
    return {
      display:getComputedStyle(element).display,
      columns:getComputedStyle(element).gridTemplateColumns,
      stage:rect(stage),
      tools:rect(tools),
      info:rect(info),
      windowWidth:element.closest('.win-pro,.window')?.getBoundingClientRect().width || 0,
      windowHeight:element.closest('.win-pro,.window')?.getBoundingClientRect().height || 0,
      screenWidth:window.innerWidth,
      screenHeight:window.innerHeight,
      // Compare against the actual HalDo window workspace, not the complete
      // browser viewport: the persistent desktop sidebar is intentionally
      // kept reachable and is excluded by the shared Experience window fitter.
      shellRect:(() => {
        const node=document.getElementById('winLayer');
        const rect=node?.getBoundingClientRect();
        return rect ? {left:rect.left,top:rect.top,width:rect.width,height:rect.height,bottom:rect.bottom} : null;
      })(),
      availableWorkspace:(() => {
        const layer=document.getElementById('winLayer');
        const bounds=layer?.getBoundingClientRect();
        if(!bounds)return {width:window.innerWidth,height:window.innerHeight};
        const sidebar=document.getElementById('sidebar');
        let workLeft=0;
        if(sidebar&&bounds.width>=680){
          const sideRect=sidebar.getBoundingClientRect();
          const style=getComputedStyle(sidebar);
          if(style.display!=='none'&&style.visibility!=='hidden'&&sideRect.right>bounds.left+1){
            workLeft=Math.min(bounds.width,Math.max(0,sideRect.right-bounds.left)+6);
          }
        }
        const topbar=document.getElementById('topbar')?.getBoundingClientRect();
        const bottombar=document.getElementById('bottombar')?.getBoundingClientRect();
        const workTop=topbar?Math.max(0,topbar.bottom-bounds.top)+6:58;
        const workBottom=bottombar?Math.max(0,bounds.bottom-bottombar.top)+6:64;
        return {
          width:Math.max(1,bounds.width-workLeft),
          height:Math.max(220,bounds.height-workTop-workBottom)
        };
      })()
    };
  });
  assert.equal(workspaceGeometry.display,'grid',
    'The anatomy workspace must use a responsive grid.');
  assert.ok(workspaceGeometry.windowWidth > 900 && workspaceGeometry.windowHeight > 600,
    'The Anatomy app must open as a large workspace on a laptop/desktop viewport: '+JSON.stringify(workspaceGeometry));
  assert.ok(workspaceGeometry.windowWidth >= workspaceGeometry.availableWorkspace.width-48 &&
            workspaceGeometry.windowHeight >= workspaceGeometry.availableWorkspace.height-48,
    'The Anatomy app window must use nearly all available HalDo workspace area after the persistent desktop navigation and system bars: '+JSON.stringify(workspaceGeometry));
  assert.ok(workspaceGeometry.stage.width > 600,
    'The central 3D stage must receive a wide canvas on a laptop/desktop viewport: '+JSON.stringify(workspaceGeometry));
  assert.ok(workspaceGeometry.tools.width >= 190 && workspaceGeometry.info.width >= 205,
    'The anatomy controls and information must be docked in usable side rails: '+JSON.stringify(workspaceGeometry));
  assert.ok(workspaceGeometry.stage.height >= 300,
    'The 3D stage must retain enough vertical space for the full-body camera view: '+JSON.stringify(workspaceGeometry));

  // Repeat the workspace geometry contract at real laptop and desktop sizes.
  // This catches narrow canvases and controls that drift back into the top edge.
  const responsiveSizes = [
    {width:1366,height:768,label:'standard laptop'},
    {width:1024,height:768,label:'compact laptop'},
    {width:1920,height:1080,label:'large desktop'}
  ];
  for (const size of responsiveSizes) {
    await page.setViewportSize({width:size.width,height:size.height});
    // The shared Experience window manager debounces viewport reflow by 50 ms.
    // Wait for the app window to fill the newly computed workspace before measuring
    // the canvas; otherwise a stale 1024px window can be mistaken for the 1920px case.
    await page.waitForFunction((expectedSize) => {
      const owner = Array.from(document.querySelectorAll('.hsa-root')).pop()?.closest('.win-pro');
      const layer = document.getElementById('winLayer');
      if (!owner || !layer) return false;
      const bounds = layer.getBoundingClientRect();
      let workLeft = 0;
      const sidebar = document.getElementById('sidebar');
      if (sidebar && bounds.width >= 680) {
        const sideRect = sidebar.getBoundingClientRect();
        const style = getComputedStyle(sidebar);
        if (style.display !== 'none' && style.visibility !== 'hidden' && sideRect.right > bounds.left + 1) {
          workLeft = Math.min(bounds.width, Math.max(0, sideRect.right - bounds.left) + 6);
        }
      }
      const topRect = document.getElementById('topbar')?.getBoundingClientRect();
      const bottomRect = document.getElementById('bottombar')?.getBoundingClientRect();
      const workTop = topRect ? Math.max(0, topRect.bottom - bounds.top) + 6 : 58;
      const workBottom = bottomRect ? Math.max(0, bounds.bottom - bottomRect.top) + 6 : 64;
      const expectedWidth = Math.max(280, bounds.width - workLeft - 16);
      const expectedHeight = Math.max(220, bounds.height - workTop - workBottom);
      const box = owner.getBoundingClientRect();
      return Math.abs(box.width - expectedWidth) < 48 &&
        Math.abs(box.height - expectedHeight) < 48;
    }, size, {timeout:10000});
    await page.waitForFunction(() => {
      const stage = document.querySelector('.hsa-root [data-hsa-stage]');
      const canvas = stage?.querySelector('canvas');
      if (!stage || !canvas) return false;
      const stageBox = stage.getBoundingClientRect();
      const canvasBox = canvas.getBoundingClientRect();
      return stageBox.width > 0 && stageBox.height > 0 &&
        Math.abs(stageBox.width - canvasBox.width) < 3 &&
        Math.abs(stageBox.height - canvasBox.height) < 3;
    }, null, {timeout:10000});
    const responsiveGeometry = await workspace.evaluate(element => {
      const stage = element.querySelector('[data-hsa-stage]');
      const tools = element.querySelector('.hsa-side');
      const info = element.querySelector('.hsa-inspector');
      const canvas = stage?.querySelector('canvas');
      const rect = node => {
        const box = node.getBoundingClientRect();
        return {x:box.x,y:box.y,width:box.width,height:box.height,right:box.right,bottom:box.bottom};
      };
      return {
        stage:rect(stage),tools:rect(tools),info:rect(info),canvas:rect(canvas),
        window:rect(element.closest('.win-pro') || element.closest('.window') || element)
      };
    });
    assert.ok(responsiveGeometry.stage.width > 540,
      size.label+' must retain a wide central 3D canvas: '+JSON.stringify(responsiveGeometry));
    assert.ok(responsiveGeometry.stage.height >= 300,
      size.label+' must retain enough vertical space for a full-body view: '+JSON.stringify(responsiveGeometry));
    assert.ok(responsiveGeometry.canvas.width > 0 && responsiveGeometry.canvas.height > 0,
      size.label+' must keep the actual WebGL canvas visible: '+JSON.stringify(responsiveGeometry));
    assert.ok(responsiveGeometry.stage.x >= responsiveGeometry.window.x - 1 &&
      responsiveGeometry.stage.right <= responsiveGeometry.window.right + 1,
      size.label+' canvas must remain inside its app window: '+JSON.stringify(responsiveGeometry));
    assert.ok(responsiveGeometry.stage.bottom <= responsiveGeometry.window.bottom + 1,
      size.label+' canvas must not extend below its app window: '+JSON.stringify(responsiveGeometry));
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.waitForFunction(() => {
    const stage = document.querySelector('.hsa-root [data-hsa-stage]');
    const canvas = stage?.querySelector('canvas');
    if (!stage || !canvas) return false;
    const a=stage.getBoundingClientRect(),b=canvas.getBoundingClientRect();
    return Math.abs(a.width-b.width)<3 && Math.abs(a.height-b.height)<3;
  }, null, {timeout:10000});
  console.log('PASS Responsive anatomy workspace at 1366×768, 1024×768 and 1920×1080 with a correctly resized central WebGL canvas.');
  assert.equal(await assembledRoot.locator('.hsa-inspector [data-hsa-selected]').count(),1,
    'The selected-structure information must live in the right information rail.');
  await assembledRoot.locator('[data-hsa-swap-panels]').click();
  assert.match(await workspace.getAttribute('class') || '',/hsa-panels-swapped/,
    'The two side panels must be swappable.');
  await assembledRoot.locator('[data-hsa-swap-panels]').click();
  await assembledRoot.locator('[data-hsa-toggle-tools]').click();
  assert.match(await workspace.getAttribute('class') || '',/hsa-tools-collapsed/,
    'The tool rail must collapse independently of the 3D stage.');
  await assembledRoot.locator('[data-hsa-toggle-tools]').click();
  await assembledRoot.locator('[data-hsa-toggle-info]').click();
  assert.match(await workspace.getAttribute('class') || '',/hsa-info-collapsed/,
    'The information rail must collapse independently of the 3D stage.');
  await assembledRoot.locator('[data-hsa-toggle-info]').click();
  console.log('PASS Responsive anatomy workspace: wide center canvas, side-docked tools/info, swappable and independently collapsible rails.');

  // The Anatomy assistant must call the shared HalDo Voice Hub and attach
  // selected-structure context; use a deterministic fake response, not a live
  // backend or network request, for this browser contract.
  await page.evaluate(() => {
    const hub = window.HalDo && window.HalDo.VoiceHub;
    if (!hub || typeof hub.process !== 'function') {
      throw new Error('The shared HalDo Voice Hub is not available in the main shell.');
    }
    window.__haldoOriginalVoiceProcess = hub.process;
    window.__haldoAnatomyVoiceProbe = [];
    hub.process = async prompt => {
      window.__haldoAnatomyVoiceProbe.push(String(prompt));
      return 'Chromium-Testantwort: Anatomie-Assistent verbunden.';
    };
  });
  const aiInput = assembledRoot.locator('[data-hsa-ai-input]');
  await aiInput.fill('Erkläre die ausgewählte Struktur.');
  await assembledRoot.locator('[data-hsa-ai-send]').click();
  await assembledRoot.locator('.hsa-ai-log').getByText(
    'Chromium-Testantwort: Anatomie-Assistent verbunden.'
  ).waitFor({state:'visible',timeout:10000});
  const aiProbe = await page.evaluate(() => ({
    calls:window.__haldoAnatomyVoiceProbe || [],
    status:document.querySelector('.hsa-ai-status')?.textContent || ''
  }));
  assert.equal(aiProbe.calls.length,1,'The Anatomy assistant must submit one request through the shared Voice Hub.');
  assert.match(aiProbe.calls[0],/HalDo AI Anatomie-Assistent/);
  assert.match(aiProbe.calls[0],/Aktiver Anatomie-Kontext:/);
  assert.match(aiProbe.calls[0],/Neue Nutzerfrage: Erkläre die ausgewählte Struktur\./);
  await page.evaluate(() => {
    if (window.HalDo?.VoiceHub && window.__haldoOriginalVoiceProcess) {
      window.HalDo.VoiceHub.process = window.__haldoOriginalVoiceProcess;
    }
    delete window.__haldoOriginalVoiceProcess;
  });
  console.log('PASS Anatomy assistant sends selected-structure context through the shared HalDo Voice Hub.');



  const coverageNotice = await assembledRoot.locator('.hsa-disclaimer').innerText();
  assert.match(coverageNotice, /keine vollständige Haut-, Muskel-, Organ-/,
    'The assembled skeleton must disclose the anatomy systems it does not contain.');

  // The boundary-loop overlay is accepted only after the SHA-pinned evidence
  // has been matched against the actual loaded GLB POSITION attributes and the
  // composed viewer transforms. Exercise that runtime gate in Chromium.
  await page.waitForFunction(() => {
    const root = document.querySelector('.hsa-root');
    return root &&
      root.dataset.hsaBoundaryComponentVerifiedCount === '4' &&
      root.dataset.hsaBoundaryComponentVerifiedVertices === '123' &&
      root.dataset.hsaBoundaryComponentVerifiedEdges === '123' &&
      root.dataset.hsaBoundaryComponentRuntimeFailure === '';
  }, null, {timeout:60000});
  const boundaryToggle = assembledRoot.locator('[data-hsa-boundary-components]');
  await boundaryToggle.waitFor({state:'visible',timeout:10000});
  assert.equal(await boundaryToggle.isDisabled(), false,
    'Boundary overlay must remain disabled unless all four source components pass runtime verification.');
  await boundaryToggle.click();
  await page.waitForFunction(() => {
    const root = document.querySelector('.hsa-root');
    if (!root || root.dataset.hsaBoundaryComponentVisible !== 'true' ||
        root.dataset.hsaBoundaryComponentRenderedCount !== '4') return false;
    try {
      return JSON.parse(root.dataset.hsaBoundaryComponentRenderedIds || '[]').length === 4;
    } catch { return false; }
  }, null, {timeout:10000});
  assert.match(await assembledRoot.locator('[data-hsa-progress]').innerText(),
    /123 POSITION-Punkte und 123 Kanten.*keine bestätigten Gelenkflächen/,
    'The visible overlay must disclose its source-coordinate checks and non-anatomical classification.');
  await boundaryToggle.click();
  await page.waitForFunction(() => {
    const root = document.querySelector('.hsa-root');
    return root && root.dataset.hsaBoundaryComponentVisible === 'false' &&
      root.dataset.hsaBoundaryComponentRenderedCount === '0';
  }, null, {timeout:10000});
  console.log('PASS Four boundary components are SHA-pinned, runtime-coordinate verified against 123 source vertices/edges, visibly toggleable, and correctly hidden on disable.');

  // Region palettes are applied to cloned display materials only. The original
  // glTF source materials remain recoverable when returning to source mode.
  const palettePicker = assembledRoot.locator('[data-hsa-color-palette]');
  await palettePicker.selectOption('pastel');
  await page.waitForFunction((id) => {
    const root = document.getElementById(id);
    return root && root.dataset.hsaColorPalette === 'pastel' &&
      Number(root.dataset.hsaPaletteMeshCount) > 0 &&
      Number(root.dataset.hsaPaletteDistinctColorCount) >= 5;
  }, assembledRootId, {timeout:10000});
  const pastelMeshCount = Number(await assembledRoot.getAttribute('data-hsa-palette-mesh-count'));
  assert.ok(pastelMeshCount > 0,'Pastel palette must tint actual loaded source meshes.');
  const pastelDistinctColors=Number(await assembledRoot.getAttribute('data-hsa-palette-distinct-color-count'));
  assert.ok(pastelDistinctColors>=5,'Pastel palette must render at least five distinct colors on real loaded mesh materials: '+pastelDistinctColors);
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_anatomy_color_palette_v2')),'pastel',
    'The selected anatomy palette must be persisted for the next viewer session.');
  await palettePicker.selectOption('source');
  await page.waitForFunction((id) => {
    const root = document.getElementById(id);
    return root && root.dataset.hsaColorPalette === 'source' &&
      root.dataset.hsaPaletteMeshCount === '0';
  }, assembledRootId, {timeout:10000});
  await palettePicker.selectOption('region');
  await page.waitForFunction((id) => {
    const root = document.getElementById(id);
    return root && root.dataset.hsaColorPalette === 'region' &&
      Number(root.dataset.hsaPaletteMeshCount) > 0 &&
      Number(root.dataset.hsaPaletteDistinctColorCount) >= 5;
  }, assembledRootId, {timeout:10000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_anatomy_color_palette_v2')),'region',
    'The final selected region palette must replace the saved preference.');
  console.log('PASS Source-preserving bone palettes: pastel, source-original and colored-region modes tint real meshes.');
  console.log('PASS The selected 3D anatomy color palette is saved in browser storage for the next viewer session.');


  // The separate single-model viewer remains available for individually loaded
  // GLBs and Human-Atlas structures; test it through its explicit public API.
  const openedSingleModel = await page.evaluate(() => {
    const api = window.HalDo.Anatomy3D;
    if (typeof api?.openSingleModel !== 'function') {
      throw new Error('The Anatomy single-model viewer API is not registered.');
    }
    api.openSingleModel('anatomy');
    return true;
  });
  assert.equal(openedSingleModel, true, 'The single-model viewer must remain explicitly reachable.');
  const root = page.locator('.hdx-root').last();
  await root.waitFor({state:'visible',timeout:15000});
  const anatomyWorkspace=root.locator('.hdx-workspace-layout').first();
  await anatomyWorkspace.waitFor({state:'visible',timeout:10000});
  const workspaceTitleRail=root.locator('.hdx-workspace-tools > .hdx-workspace-bar').first();
  await workspaceTitleRail.waitFor({state:'visible',timeout:10000});
  assert.equal(await root.locator('.hdx-workspace > .hdx-workspace-bar').count(),0,
    'The Human-Atlas workspace must not reserve a separate horizontal title strip above its side-rail layout.');
  assert.equal(await root.locator('.hdx-workspace > .hdx-workspace-layout').count(),1,
    'The full-height workspace must consist of the three-column side-rail layout.');
  assert.ok((await workspaceTitleRail.boundingBox())?.width<=265,
    'The workspace title and actions must stay inside the left tool rail.');
  const assistantPanel=root.locator('[data-hdx-assistant-panel]');
  await assistantPanel.waitFor({state:'visible',timeout:10000});
  assert.equal(await assistantPanel.locator('[data-hdx-assistant-persona]').count(),4,
    'The Anatomy viewer must expose the shared AI, KI, Cyborg and Jarvis identity routes.');
  const assistantBridgeProbe=await page.evaluate(()=>{
    const core=window.HalDo.AssistantCore;
    if(!core||typeof core.process!=='function'||typeof core.openPersona!=='function'||typeof core.openJarvis!=='function'){
      throw new Error('The shared HalDo AssistantCore is not loaded before the Anatomy viewer.');
    }
    const original={process:core.process,openPersona:core.openPersona,openJarvis:core.openJarvis,listen:core.listen,voiceStop:window.HalDo.VoiceHub?.stop};
    window.__anatomyAssistantBridgeProbe={persona:'',jarvis:false,question:'',listening:false,stopped:false,original};
    core.openPersona=persona=>{window.__anatomyAssistantBridgeProbe.persona=persona;return true;};
    core.openJarvis=()=>{window.__anatomyAssistantBridgeProbe.jarvis=true;return true;};
    core.listen=()=>{window.__anatomyAssistantBridgeProbe.listening=true;return true;};
    if(window.HalDo.VoiceHub)window.HalDo.VoiceHub.stop=()=>{window.__anatomyAssistantBridgeProbe.stopped=true;return true;};
    core.process=question=>{window.__anatomyAssistantBridgeProbe.question=question;return Promise.resolve('AssistantCore-Testantwort');};
    return true;
  });
  assert.equal(assistantBridgeProbe,true,'The shared AssistantCore contract must be available to the Anatomy adapter.');
  await assistantPanel.locator('[data-hdx-assistant-persona="cyborg"]').click();
  assert.match(await assistantPanel.locator('[data-hdx-assistant-status]').innerText(),/cyborg/,
    'The Cyborg identity button must route through the shared persona API.');
  await assistantPanel.locator('[data-hdx-assistant-open-jarvis]').click();
  assert.match(await assistantPanel.locator('[data-hdx-assistant-status]').innerText(),/Jarvis-Fenster/,
    'The Jarvis shortcut must route through the shared Jarvis API.');
  await assistantPanel.locator('[data-hdx-assistant-listen]').click();
  assert.match(await assistantPanel.locator('[data-hdx-assistant-status]').innerText(),/Sprachsteuerung angefordert/,
    'The Anatomy voice control must route through the shared Voice Hub.');
  await assistantPanel.locator('[data-hdx-assistant-stop]').click();
  assert.match(await assistantPanel.locator('[data-hdx-assistant-status]').innerText(),/Sprachsteuerung gestoppt/,
    'The Anatomy stop control must stop the shared Voice Hub.');
  await assistantPanel.locator('[data-hdx-assistant-question]').fill('Erkläre mir die Anatomie.');
  await assistantPanel.locator('[data-hdx-assistant-ask]').click();
  await page.waitForFunction(()=>document.querySelector('.hdx-root [data-hdx-assistant-status]')?.textContent==='AssistantCore-Testantwort',
    null,{timeout:5000});
  const assistantQuestion=await page.evaluate(()=>window.__anatomyAssistantBridgeProbe.question);
  assert.match(assistantQuestion,/Erkläre mir die Anatomie/,'The Anatomy question must be forwarded to the shared AssistantCore.');
  assert.match(assistantQuestion,/Anatomiekontext/,'The shared assistant request must include the current viewer context.');
  await page.evaluate(()=>{
    const probe=window.__anatomyAssistantBridgeProbe;
    if(!probe)return;
    Object.assign(window.HalDo.AssistantCore,{process:probe.original.process,openPersona:probe.original.openPersona,openJarvis:probe.original.openJarvis,listen:probe.original.listen});
    if(window.HalDo.VoiceHub&&probe.original.voiceStop)window.HalDo.VoiceHub.stop=probe.original.voiceStop;
    delete window.__anatomyAssistantBridgeProbe;
  });
  console.log('PASS 3D Anatomy routes questions, AI/KI/Cyborg/Jarvis identities and Jarvis opening through the shared HalDo AssistantCore.');

  const anatomyStage=root.locator('.hdx-workspace-stage').first();
  await root.locator('.hdx-workspace-stage [data-anatomy-view] canvas').waitFor({state:'visible',timeout:15000});
  const workspaceBounds=await anatomyStage.boundingBox();
  assert.ok(workspaceBounds&&workspaceBounds.width>500&&workspaceBounds.height>280,
    'The single-model Anatomy viewer must reserve a wide, usable central 3D workspace: '+JSON.stringify(workspaceBounds));
  assert.equal(await root.locator('.hdx-workspace-tools').count(),1,
    'The Anatomy viewer must dock tools into its own left rail.');
  assert.equal(await root.locator('.hdx-workspace-info').count(),1,
    'The Anatomy viewer must dock source, selection and layer information into its own right rail.');
  await root.locator('[data-hdx-toggle-tools]').click();
  assert.match(await anatomyWorkspace.getAttribute('class')||'',/tools-collapsed/,
    'The Anatomy tools rail must collapse independently.');
  await root.locator('[data-hdx-toggle-tools]').click();
  await root.locator('[data-hdx-toggle-info]').click();
  assert.match(await anatomyWorkspace.getAttribute('class')||'',/info-collapsed/,
    'The Anatomy information rail must collapse independently.');
  await root.locator('[data-hdx-toggle-info]').click();
  await root.locator('[data-hdx-swap-panels]').click();
  assert.match(await anatomyWorkspace.getAttribute('class')||'',/panels-swapped/,
    'The Anatomy side rails must be swappable.');
  await root.locator('[data-hdx-swap-panels]').click();
  const anatomyPalette=root.locator('[data-hdx-anatomy-palette]');
  assert.equal(await anatomyPalette.locator('option').count(),4,
    'Human-Atlas layers must expose system, pastel, contrast and neutral display palettes.');
  assert.equal(await root.locator('[data-human-atlas-load-pregnancy]').count(),1,
    'The separate optional pregnancy source-group action must remain visible.');
  const fetalAtlasLink=root.locator('[data-fetal-atlas-link]');
  assert.equal(await fetalAtlasLink.count(),1,'The pregnancy workspace must show the external HDBR fetal-learning reference.');
  assert.equal(await fetalAtlasLink.getAttribute('href'),'https://hdbratlas.org/fetal-stages.html');
  assert.equal(await fetalAtlasLink.getAttribute('target'),'_blank');
  assert.match(await fetalAtlasLink.getAttribute('rel')||'',/noopener/);
  assert.match(await fetalAtlasLink.getAttribute('rel')||'',/noreferrer/);
  const pregnancyBoundary=root.locator('[data-pregnancy-source-boundary]');
  assert.match(await pregnancyBoundary.innerText(),/HDBR-Fetalstadien.*CC BY-NC-SA 4\.0.*Kein vollständiges schwangeres Körpermodell.*keine integrierte Fetus-Geometrie/s);
  const nciManualLink=root.locator('[data-nci-pregnant-phantom-link]');
  const nciPortalLink=root.locator('[data-nci-pregnant-portal-link]');
  assert.equal(await nciManualLink.count(),1,'The pregnancy workspace must disclose the NCI pregnant reference library.');
  assert.equal(await nciManualLink.getAttribute('href'),'https://ncidose.github.io/manuals/phantom/');
  assert.equal(await nciPortalLink.count(),1,'The approved NCI download portal must be linked separately.');
  assert.equal(await nciPortalLink.getAttribute('href'),'https://portal.ncidosetools.com/#/portal/downloads?tool=PHANTOM');
  for(const link of [nciManualLink,nciPortalLink]){
    assert.equal(await link.getAttribute('target'),'_blank');
    assert.match(await link.getAttribute('rel')||'',/noopener/);
    assert.match(await link.getAttribute('rel')||'',/noreferrer/);
  }
  const nciBoundary=root.locator('[data-nci-pregnant-source-boundary]');
  const nciBoundaryText=await nciBoundary.innerText();
  for(const phrase of ['Schwangerschafts-Referenzaltern','vollständige mütterliche NIfTI-Labelmaps','Fetus-Fineboxes','64 Dateien','STA','keine GLBs']){
    assert.ok(nciBoundaryText.includes(phrase),'The NCI PHANTOM disclosure must retain the source fact: '+phrase);
  }
  assert.ok(/(?:acht|8) Schwangerschafts-Referenzaltern/i.test(nciBoundaryText),'The NCI PHANTOM disclosure must retain the eight reference-pregnancy ages.');
  console.log('PASS Pregnancy sources disclose HDBR fetal learning plus NCI PHANTOM eight maternal/fetal reference profiles, approved access, STA/license limits and non-integrated NIfTI format.');
  const coverageButton=root.locator('[data-human-atlas-coverage]');
  assert.equal(await coverageButton.count(),1,
    'The Human-Atlas workspace must expose a source-backed system-coverage inspection.');
  await coverageButton.click();
  await page.waitForFunction(()=>document.querySelectorAll('.hdx-root [data-atlas-coverage-row]').length===15,
    null,{timeout:30000});
  const maleCoverageRows=root.locator('[data-atlas-coverage-row]');
  assert.equal(await maleCoverageRows.count(),15,
    'The male source coverage must list all 15 manifest systems.');
  const maleCoverageSummary=await root.locator('[data-atlas-coverage-summary]').innerText();
  assert.match(maleCoverageSummary,/2\.234 Quell-Meshes/);
  const maleSkeletalCoverage=root.locator('[data-atlas-coverage-row][data-atlas-coverage-system="skeletal"]');
  assert.equal(await maleSkeletalCoverage.count(),1);
  assert.equal(await maleSkeletalCoverage.getAttribute('data-source-count'),'296');
  assert.equal(await maleSkeletalCoverage.getAttribute('data-state'),'manifest',
    'Manifest membership must not be reported as loaded geometry before the 3D system is built.');
  const maleLymphaticRow=root.locator('[data-atlas-coverage-row][data-atlas-coverage-system="lymphatic"]');
  assert.equal(await maleLymphaticRow.getAttribute('data-source-count'),'3');
  await maleLymphaticRow.locator('[data-atlas-coverage-load]').click();
  await page.waitForFunction(()=>{
    const row=document.querySelector('.hdx-root [data-atlas-coverage-row][data-atlas-coverage-system="lymphatic"]');
    return row?.dataset.state==='loaded'&&row.dataset.loadedCount==='3';
  },null,{timeout:30000});
  console.log('PASS Coverage matrix row loads the selected lymphatic source system through the existing SHA-256-verified 3D loader and refreshes the loaded status.');
  await root.locator('[data-human-atlas-edition]').selectOption('female');
  await coverageButton.click();
  await page.waitForFunction(()=>document.querySelectorAll('.hdx-root [data-atlas-coverage-row]').length===18,
    null,{timeout:30000});
  const femaleCoverageRows=root.locator('[data-atlas-coverage-row]');
  assert.equal(await femaleCoverageRows.count(),18,
    'The female source coverage must include all 18 provenance-separated groups.');
  const femaleCoverageSummary=await root.locator('[data-atlas-coverage-summary]').innerText();
  assert.match(femaleCoverageSummary,/1\.220 Quell-Meshes/);
  const pregnancyCoverage=root.locator('[data-atlas-coverage-row][data-atlas-coverage-system="pregnancy"]');
  assert.equal(await pregnancyCoverage.count(),1);
  assert.equal(await pregnancyCoverage.getAttribute('data-source-count'),'8');
  assert.equal(await pregnancyCoverage.getAttribute('data-state'),'manifest',
    'The optional pregnancy source group must be identified as manifest-only until separately loaded.');
  console.log('PASS Source coverage matrix: all 15 male systems / 2,234 parts and 18 female provenance groups / 1,220 parts; manifest-only status is not misreported as loaded geometry.');

  const pediatricLayerCountBeforePreview=await root.getAttribute('data-atlas-layer-count');
  const pediatricCoverageCard=root.locator('.hdx-profile-availability [data-pediatric-asset-provenance]');
  assert.equal(await pediatricCoverageCard.count(),1,
    'The visible Anatomy coverage card must disclose the completed 178-file pediatric asset audit.');
  const pediatricCoverageText=await pediatricCoverageCard.innerText();
  assert.match(pediatricCoverageText,/178\/178 Einzeldateien/);
  assert.match(pediatricCoverageText,/POSITION-Punktwolke.*Dreiecksflächen-Signatur/s);
  assert.match(pediatricCoverageText,/adult_male/);
  assert.match(pediatricCoverageText,/178\/178 Welt-Geometrien/);
  assert.match(pediatricCoverageText,/not_age_verified/);

  const pediatricProfiles=['neonate','infant','toddler','child'];
  for(const profile of pediatricProfiles){
    const button=root.locator('[data-human-atlas-profile-preview="'+profile+'"]');
    assert.equal(await button.count(),1,'Every pediatric age group must have a visible access control: '+profile);
    assert.equal(await button.isDisabled(),false,'Pediatric learning access must not be locked: '+profile);
    await button.click();
    assert.match(await root.locator('[data-pediatric-learning-card]').innerText(),/Lernmodus geöffnet/);
    assert.equal(await root.getAttribute('data-atlas-layer-count'),pediatricLayerCountBeforePreview,
      'Pediatric learning previews must not load or swap adult-derived or unvalidated GLB geometry.');
    if(profile==='neonate'){
      const neonateProvenance=root.locator('[data-pediatric-learning-card] [data-pediatric-asset-provenance]');
      assert.equal(await neonateProvenance.count(),1);
      const neonateProvenanceText=await neonateProvenance.innerText();
      assert.match(neonateProvenanceText,/178 Einzeldateien/);
      assert.match(neonateProvenanceText,/178\/178.*POSITION-Punktwolke.*Dreiecksflächen-Signatur/s);
      assert.match(neonateProvenanceText,/adult_male/);
      assert.match(neonateProvenanceText,/not_age_verified/);
      assert.match(neonateProvenanceText,/kein Ganzkörper-GLB/);
    }
    const sourcePanel=root.locator('[data-pediatric-source-candidates]');
    assert.match(await sourcePanel.innerText(),/Externe Forschungsquellen · nicht in HalDo geladen/);
    const expectedSources={
      neonate:/Duke XCAT.*Neugeborenen.*Newborn Brain 3D.*40-Wochen-Neugeborenen-Gehirnatlas/s,
      infant:/THALIA.*10 Monate.*442/s,
      toddler:/MARTIN.*29 Monate.*ATHENA.*3,5 Jahre/s,
      child:/Duke XCAT.*5-.*10-.*15-jährige.*TotalSegmentator CT v3.*291.*TotalSegmentator MRT v3.*249/s
    };
    assert.match(await sourcePanel.innerText(),expectedSources[profile], 'The age card must show the matching, source-backed pediatric candidate: '+profile);
    const sourceLinks=sourcePanel.locator('a[data-pediatric-source-link]');
    assert.ok(await sourceLinks.count()>=1,'Every pediatric access card must expose at least one source link: '+profile);
    const expectedLinkCounts={neonate:2,infant:1,toddler:2,child:3};
    assert.equal(await sourceLinks.count(),expectedLinkCounts[profile], 'The age card must show every verified candidate link for its profile: '+profile);
    if(profile==='neonate')assert.match(await sourcePanel.innerText(),/CC BY-SA 4\.0.*dHCP-Volumen CC BY 4\.0.*Gehirn-only/s);
    if(profile==='child')assert.match(await sourcePanel.innerText(),/CC BY 4\.0.*37,4 GB NIfTI.*CC BY 4\.0.*15,2 GB NIfTI/s);
    for(let i=0;i<await sourceLinks.count();i++){
      assert.equal(await sourceLinks.nth(i).getAttribute('target'),'_blank');
      assert.match(await sourceLinks.nth(i).getAttribute('rel')||'',/noopener/);
      assert.match(await sourceLinks.nth(i).getAttribute('rel')||'',/noreferrer/);
    }
    assert.match(await root.locator('[data-anatomy-status]').innerText(),/Lernzugriff ist geöffnet/);
  }
  const pediatricCoverage=await root.locator('.hdx-profile-availability').innerText();
  assert.match(pediatricCoverage,/Neugeborene, Babys, Kleinkinder und Kinder/);
  assert.match(pediatricCoverage,/Erwachsenenmodelle werden nicht als Kinderkörper ausgegeben/);
  await root.locator('.hdx-banner strong').filter({hasText:'Farbige Anatomie Pro Max Professionell'}).waitFor({state:'visible',timeout:10000});
  const inventoryBadge = root.locator('.hdx-banner .hdx-status').first();
  assert.match(await inventoryBadge.innerText(), /Quellviewer · Einzelmodelle & Human-Atlas/,
    'The app must disclose that the viewer can show local single models and separate Human-Atlas source systems.');

  const anatomyTab = root.locator('[data-arzt-tab="anatomy"]');
  const systemsTab = root.locator('[data-arzt-tab="systems"]');
  await anatomyTab.waitFor({state:'visible',timeout:10000});
  assert.match(await anatomyTab.getAttribute('class') || '', /active/, 'Dedicated app must open with the 3D Anatomy tab active');
  const singleViewerStack = await page.evaluate(() => {
    const tab = document.querySelectorAll('.hdx-root')[document.querySelectorAll('.hdx-root').length-1]
      ?.querySelector('[data-arzt-tab="systems"]');
    const win = tab?.closest('.win-pro,.window');
    if (!tab || !win) throw new Error('The active single-model Anatomy tab or owning window is missing.');
    const rect = tab.getBoundingClientRect();
    const point = {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
    const hit = document.elementFromPoint(point.x,point.y);
    const peers = Array.from(document.querySelectorAll('.window,.win-pro'))
      .filter(item=>item!==win&&item.isConnected)
      .map(item=>Number.parseInt(getComputedStyle(item).zIndex,10)||0);
    return {
      ownZIndex:Number.parseInt(getComputedStyle(win).zIndex,10)||0,
      highestPeerZIndex:Math.max(0,...peers),
      hitIsSystemsTab:hit===tab||tab.contains(hit),
      hitTag:hit?.tagName||null,
      hitClass:typeof hit?.className==='string'?hit.className:''
    };
  });
  assert.ok(singleViewerStack.ownZIndex>singleViewerStack.highestPeerZIndex,
    'The newly opened single-model viewer must be above the previous assembled skeleton window: '+JSON.stringify(singleViewerStack));
  assert.equal(singleViewerStack.hitIsSystemsTab,true,
    'The Organsysteme tab must receive real pointer hits, not the previous anatomy canvas: '+JSON.stringify(singleViewerStack));
  await systemsTab.click();
  const systemsText = await root.locator('[data-arzt-panel]').innerText();
  assert.match(systemsText, /Lerntexte und keine einzelnen 3D-Organmodelle/,
    'Organ cards must be labelled as learning text, not 3D organ models');
  assert.match(systemsText, /Ganzkörper- und Weichteilanatomie ist noch nicht vollständig integriert/,
    'The current lack of full-body coverage must be visible to users');
  const cardEditionSelect = root.locator('[data-human-atlas-edition]');
  const cardSystemSelect = root.locator('[data-human-atlas-system]');
  const organCardMappings = [
    ['Gehirn','female','brain'],
    ['Herz','male','cardiac'],
    ['Lunge','male','respiratory'],
    ['Leber','male','digestive'],
    ['Niere','female','urinary'],
    ['Magen und Darm','male','digestive'],
    ['Skelett','male','skeletal'],
    ['Muskulatur','male','muscular']
  ];
  for (const [label,edition,system] of organCardMappings) {
    await systemsTab.click();
    const card = root.locator('[data-atlas-open-system][data-edition="'+edition+'"][data-system="'+system+'"]').locator('..').filter({hasText:label});
    await card.waitFor({state:'visible',timeout:10000});
    await card.locator('[data-atlas-open-system]').click();
    await cardEditionSelect.waitFor({state:'visible',timeout:10000});
    await cardSystemSelect.locator('option[value="'+system+'"]').waitFor({state:'attached',timeout:15000});
    assert.equal(await cardEditionSelect.inputValue(),edition,
      'The '+label+' learning card must select its mapped '+edition+' source edition.');
    assert.equal(await cardSystemSelect.inputValue(),system,
      'The '+label+' learning card must preselect its mapped '+system+' source system.');
  }
  await systemsTab.click();
  const organConceptMappings = [
    ['Gehirn','female','HRA:brain'],
    ['Herz','male','FMA7088'],
    ['Lunge','male','FMA7309,FMA7310'],
    ['Leber','male','FMA7197'],
    ['Niere','female','HRA:kidney'],
    ['Magen und Darm','male','FMA7148,FMA7200,FMA7201']
  ];
  for (const [label,edition,conceptIds] of organConceptMappings) {
    const conceptButton = root.locator('[data-atlas-open-concept][data-edition="'+edition+'"][data-concept-ids="'+conceptIds+'"]');
    const card = conceptButton.locator('..').filter({hasText:label});
    await card.waitFor({state:'visible',timeout:10000});
    assert.equal(await conceptButton.getAttribute('data-organ-label'),label);
  }
  await anatomyTab.click();

  const selector = root.locator('[data-model-select]');
  await selector.waitFor({state:'visible',timeout:10000});
  assert.ok(await selector.locator('option').count() >= 8, 'The model selector should expose the local anatomy model catalog');
  assert.equal(await selector.inputValue(),'models/adult_male/c1_atlas.glb',
    'The single-model viewer must default to the male reference rather than a male-derived female-named copy.');
  const femaleAdaptedOptions=await selector.locator('option[value*="adult_female"]').allTextContents();
  assert.equal(femaleAdaptedOptions.length,8,
    'The selector must list the eight female-named local single-bone GLBs.');
  assert.ok(femaleAdaptedOptions.every(label=>
    /visuell aus adult_male adaptiert/.test(label)&&/nicht unabhängig validiert/.test(label)),
    'Every female-named local bone option must disclose male-derived visual adaptation and non-validation.');
  const maleReferenceOptions=await selector.locator('option[value*="models/adult_male/"]:not([value*="adult_female"])').allTextContents();
  assert.equal(maleReferenceOptions.length,3,
    'The selector must keep the three male reference single-bone GLBs separately addressable.');
  assert.ok(maleReferenceOptions.every(label=>/männliches Referenz-Knochen-GLB/.test(label)),
    'Male local single-bone options must retain explicit male-reference labels.');
  const femaleModelRigOption=selector.locator('option[value="female-base-mesh-base_female.glb"]');
  assert.match(await femaleModelRigOption.textContent()||'',/separate Referenz; nicht mit den Einzelknochen registriert/,
    'The separate female body/skin rig must remain explicitly unregistered to the local bone parts.');

  const status = root.locator('[data-anatomy-status]');
  await status.waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /3D-Modell sichtbar und interaktiv geladen|Modell konnte nicht geladen werden|Three\.js wurde nicht geladen|Zeitüberschreitung/.test(el.textContent || '');
  }, null, {timeout:60000});
  const statusText = await status.innerText();
  assert.match(statusText, /3D-Modell sichtbar und interaktiv geladen/, 'The local GLB model must load and render. Viewer status: ' + statusText);
  assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1, 'A WebGL canvas must be present in the 3D viewer');

  // Load the source-backed atlas C1 mesh through the new adapter into the same
  // Simulate GitHub Pages' repository subpath. Adapter imports must resolve below /HalDo/ rather than /HalDo/HalDo/.
  const pagesAssetResponses = [];
  page.on('response', response => {
    const url = response.url();
    if (url.includes('/HalDo/apps/anatomy/human-atlas-adapter.js') ||
        url.includes('/HalDo/apps/anatomy/models/human-atlas/atlas.json') ||
        url.includes('/HalDo/models/human-atlas/source-chunk-sha256.json')) {
      pagesAssetResponses.push({url,status:response.status()});
    }
  });
  await page.evaluate(() => {
    const base = document.createElement('base');
    base.href = window.location.origin + '/HalDo/';
    base.dataset.haldoTestPagesBase = 'true';
    document.head.prepend(base);
  });
  // A prior dynamic import may already be cached by the browser module loader.
  // Probe the same script-relative URL directly with no-store so the Pages-path
  // assertion proves the adapter is fetchable even when import() emits no
  // second network response for a cached module.
  const adapterPathProbe = await page.evaluate(async () => {
    const script = document.getElementById('haldo-v151-stabilization-runtime');
    const scriptPath = script?.getAttribute('src');
    if (!scriptPath) throw new Error('The active HalDo anatomy runtime script URL is missing.');
    // Use the immutable markup attribute against the page URL as it was loaded.
    // HTMLScriptElement.src is re-resolved against the injected <base> element.
    const scriptUrl = new URL(scriptPath, window.location.href);
    const directory = new URL('.', scriptUrl);
    const url = new URL('human-atlas-adapter.js', directory).href;
    const response = await fetch(url, {cache:'no-store'});
    return {url, status:response.status};
  });
  pagesAssetResponses.push(adapterPathProbe);
  const integrityPathProbe = await page.evaluate(async () => {
    const script = document.getElementById('haldo-v151-stabilization-runtime');
    const scriptPath = script?.getAttribute('src');
    if (!scriptPath) throw new Error('The active HalDo anatomy runtime script URL is missing.');
    // Use the immutable markup attribute against the page URL as it was loaded.
    // HTMLScriptElement.src is re-resolved against the injected <base> element.
    const scriptUrl = new URL(scriptPath, window.location.href);
    const directory = new URL('.', scriptUrl);
    const url = new URL('../../models/human-atlas/source-chunk-sha256.json', directory).href;
    const response = await fetch(url, {cache:'no-store'});
    return {url, status:response.status};
  });
  pagesAssetResponses.push(integrityPathProbe);

  // existing HalDo Three.js viewer. This is intentionally a single structure,
  // not a full-body model.
  await root.locator('[data-human-atlas-sample]').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Human-Atlas-Einzelstruktur sichtbar und interaktiv geladen|Human-Atlas-Struktur konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:30000});
  const atlasStatus = await status.innerText();
  assert.ok(pagesAssetResponses.some(item => item.status === 200 && item.url.endsWith('/HalDo/apps/anatomy/human-atlas-adapter.js')),
    'The adapter module must resolve from the GitHub Pages /HalDo/ base path: ' + JSON.stringify(pagesAssetResponses));
  assert.ok(pagesAssetResponses.some(item => item.status === 200 && item.url.endsWith('/HalDo/apps/anatomy/models/human-atlas/atlas.json')),
    'The local C1 fixture manifest must resolve from the GitHub Pages /HalDo/ base path: ' + JSON.stringify(pagesAssetResponses));
  assert.match(atlasStatus, /Human-Atlas-Einzelstruktur sichtbar und interaktiv geladen/,
    'The real Human-Atlas C1 mesh must load through the adapter. Viewer status: ' + atlasStatus);
  const atlasInfo = await root.locator('[data-model-info]').innerText();
  assert.match(atlasInfo, /FJ3176/);
  assert.match(atlasInfo, /FMA12519/);
  assert.match(atlasInfo, /1\.114 Vertices/);
  assert.match(atlasInfo, /1\.514 Dreiecke/);
  assert.match(atlasInfo, /Einzelstruktur, kein Ganzkörper/);
  assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1,
    'The Human-Atlas structure must render in the existing WebGL canvas');
  await anatomyPalette.selectOption('pastel');
  assert.equal(await root.getAttribute('data-hdx-anatomy-palette'),'pastel',
    'The selected Human-Atlas display palette must be applied to the live anatomy view.');
  assert.match(await root.getAttribute('data-hdx-palette-systems')||'',/skeletal/,
    'The real C1 source mesh must receive the skeletal display palette.');

  // Load a complete source-backed organ system (not just the isolated C1 fixture)
  // through the same viewer and verify the edition-specific system selector.
  const editionSelect = root.locator('[data-human-atlas-edition]');
  const systemSelect = root.locator('[data-human-atlas-system]');
  await editionSelect.waitFor({state:'visible',timeout:10000});
  await systemSelect.locator('option[value="urinary"]').waitFor({state:'attached',timeout:15000});
  await editionSelect.selectOption('male');
  await systemSelect.selectOption('urinary');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:90000});
  const systemStatus = await status.innerText();
  assert.match(systemStatus, /Human-Atlas-System sichtbar und interaktiv geladen/,
    'A complete source-backed Human-Atlas system must load through the existing viewer. Status: ' + systemStatus);
  assert.ok(pagesAssetResponses.some(item => item.status === 200 && item.url.endsWith('/HalDo/models/human-atlas/source-chunk-sha256.json')),
    'The local SHA-256 integrity manifest must resolve from the GitHub Pages /HalDo/ base path: ' + JSON.stringify(pagesAssetResponses));
  const systemInfo = await root.locator('[data-model-info]').innerText();
  assert.match(systemInfo, /Human-Atlas male · urinary/);
  assert.match(systemInfo, /6 Strukturen/);
  assert.match(systemInfo, /1 geprüfte Chunks/);
  assert.match(systemInfo, /SHA-256 verifiziert/);
  assert.match(systemInfo, /1 System-Layer im gemeinsamen Körper/);
  assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1,
    'The complete system must render in the existing WebGL canvas');

  // A second source system from the same edition must be added to the same
  // source-space assembly, not replace or independently re-scale the first.
  const layerPanel = root.locator('[data-atlas-layer-panel]');
  await layerPanel.waitFor({state:'visible',timeout:10000});
  assert.equal(await root.getAttribute('data-atlas-layer-count'),'1');
  const urinaryLayer = root.locator('[data-atlas-layer-toggle="urinary"]');
  assert.equal(await urinaryLayer.isChecked(),true);
  await systemSelect.selectOption('respiratory');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:120000});
  assert.match(await status.innerText(),/Human-Atlas-System sichtbar und interaktiv geladen/);
  assert.match(await root.locator('[data-model-info]').innerText(),/Human-Atlas male · respiratory/);
  assert.equal(await root.getAttribute('data-atlas-layer-count'),'2',
    'Urinary and respiratory systems must coexist as two independent 3D layers.');
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'2');
  await anatomyPalette.selectOption('contrast');
  assert.equal(await root.getAttribute('data-hdx-anatomy-palette'),'contrast');
  const coloredSourceSystems=await root.getAttribute('data-hdx-palette-systems')||'';
  assert.match(coloredSourceSystems,/urinary/);
  assert.match(coloredSourceSystems,/respiratory/);
  assert.equal(await root.locator('.hdx-system-color-dot').count(),2,
    'Every visible loaded source layer must have its matching color swatch in the information rail.');
  assert.equal(await urinaryLayer.isChecked(),true,
    'Loading a second system must retain the first system layer as visible.');
  const respiratoryLayer = root.locator('[data-atlas-layer-toggle="respiratory"]');
  assert.equal(await respiratoryLayer.isChecked(),true);
  await urinaryLayer.uncheck();
  await page.waitForFunction(() => {
    const roots=document.querySelectorAll('.hdx-root');
    return roots.length>0&&roots[roots.length-1].dataset.atlasLayerVisibleCount==='1';
  },null,{timeout:5000});
  assert.equal(await urinaryLayer.isChecked(),false,
    'A source system can be hidden without disposing the other layer.');
  await urinaryLayer.check();
  await page.waitForFunction(() => {
    const roots=document.querySelectorAll('.hdx-root');
    return roots.length>0&&roots[roots.length-1].dataset.atlasLayerVisibleCount==='2';
  },null,{timeout:5000});
  const urinaryOpacity=root.locator('[data-atlas-layer-opacity="urinary"]');
  assert.equal(await urinaryOpacity.count(),1,'Every loaded Human-Atlas layer must expose its own transparency control.');
  await urinaryOpacity.evaluate(el=>{el.value='0.35';el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.waitForFunction(() => {
    const roots=document.querySelectorAll('.hdx-root');
    const el=roots[roots.length-1];
    const values=JSON.parse(el?.dataset.atlasLayerOpacityState||'{}');
    const audit=JSON.parse(el?.dataset.atlasLayerOpacityAudit||'{}');
    return values.urinary===0.35&&audit.system==='urinary'&&audit.materialCount>0&&
      audit.minMaterialOpacity===0.35&&audit.maxMaterialOpacity===0.35;
  },null,{timeout:5000});
  assert.equal(await root.locator('[data-atlas-layer-opacity-value="urinary"]').innerText(),'35%',
    'The layer transparency readout must reflect the selected opacity.');
  await urinaryOpacity.evaluate(el=>{el.value='1';el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.waitForFunction(() => {
    const roots=document.querySelectorAll('.hdx-root');
    const el=roots[roots.length-1];
    const values=JSON.parse(el?.dataset.atlasLayerOpacityState||'{}');
    const audit=JSON.parse(el?.dataset.atlasLayerOpacityAudit||'{}');
    return values.urinary===1&&audit.materialCount>0&&
      audit.minMaterialOpacity===1&&audit.maxMaterialOpacity===1;
  },null,{timeout:5000});
  const allLayerOpacity=root.locator('[data-atlas-all-layer-opacity]');
  assert.equal(await allLayerOpacity.count(),1,'The Human-Atlas panel must expose one shared opacity control for every loaded layer.');
  await allLayerOpacity.evaluate(el=>{el.value='0.6';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(() => {
    const roots=document.querySelectorAll('.hdx-root');
    const el=roots[roots.length-1];
    const values=JSON.parse(el?.dataset.atlasLayerOpacityState||'{}');
    return values.urinary===0.6&&values.respiratory===0.6&&
      el.querySelector('[data-atlas-all-layer-opacity-value]')?.textContent==='60%';
  },null,{timeout:5000});
  await urinaryOpacity.evaluate(el=>{el.value='0.4';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(() => {
    const roots=document.querySelectorAll('.hdx-root');
    const el=roots[roots.length-1];
    return el.querySelector('[data-atlas-all-layer-opacity-value]')?.textContent==='Gemischt';
  },null,{timeout:5000});
  await allLayerOpacity.evaluate(el=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(() => {
    const roots=document.querySelectorAll('.hdx-root');
    const el=roots[roots.length-1];
    const values=JSON.parse(el?.dataset.atlasLayerOpacityState||'{}');
    return values.urinary===1&&values.respiratory===1&&
      el.querySelector('[data-atlas-all-layer-opacity-value]')?.textContent==='100%';
  },null,{timeout:5000});
  console.log('PASS Human-Atlas layers support live per-layer transparency, a shared all-layer opacity control, mixed-state reporting, and full-opacity restoration.');

  // Extend real viewer coverage beyond urinary/skeletal: these organ systems
  // must load their complete pinned source parts and verify every fetched chunk.
  const additionalMaleSystems = [
    ['nervous', 139],
    ['digestive', 97],
    ['respiratory', 119],
    ['cardiac', 23],
    ['sensory', 45]
  ];
  for (const [systemId, expectedParts] of additionalMaleSystems) {
    await systemSelect.selectOption(systemId);
    await root.locator('[data-human-atlas-system-load]').click();
    await page.waitForFunction(() => {
      const el = document.querySelector('.hdx-root [data-anatomy-status]');
      return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
    }, null, {timeout:120000});
    const additionalStatus = await status.innerText();
    assert.match(additionalStatus, /Human-Atlas-System sichtbar und interaktiv geladen/,
      'The complete male ' + systemId + ' system must load through the existing viewer. Status: ' + additionalStatus);
    const additionalInfo = await root.locator('[data-model-info]').innerText();
    assert.match(additionalInfo, new RegExp('Human-Atlas male · ' + systemId));
    assert.match(additionalInfo, new RegExp(expectedParts + ' Strukturen'));
    assert.match(additionalInfo, /[1-9][0-9]* geprüfte Chunks/);
    assert.match(additionalInfo, /SHA-256 verifiziert/);
    assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1,
      'The male ' + systemId + ' system must remain rendered in the existing WebGL canvas');
    if (systemId === 'nervous') {
      // Verify real source-backed individual structures while the 139-part
      // nervous system is already loaded. Do not fetch the same four chunks
      // again after the later female organ-concept tests.
      const structureTools = root.locator('[data-atlas-structure-tools]');
      await structureTools.waitFor({state:'visible',timeout:15000});
      const fullStructureCount = Number((await root.locator('[data-atlas-structure-count]').innerText())
        .match(/(\d+) Treffer von \1 Strukturen/)?.[1] || 0);
      assert.equal(fullStructureCount, 139,
        'The pinned male nervous-system manifest must expose all 139 source structures.')
      const firstPartId = await root.locator('[data-atlas-part-select]').first().getAttribute('data-atlas-part-select');
      assert.ok(firstPartId, 'Loaded source structures must expose their original part IDs.');
      await root.locator('[data-atlas-structure-search]').fill(firstPartId);
      assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
        new RegExp('1 Treffer von ' + fullStructureCount + ' Strukturen'));
      assert.equal(await root.locator('[data-atlas-part-select]').count(), 1,
        'Search by exact source ID must return the matching individual structure.');
      await root.locator('[data-atlas-part-isolate]').click();
      const selectedDetails = await root.locator('[data-atlas-selected-structure]').innerText();
      assert.match(selectedDetails, new RegExp('Isoliert: .*' + firstPartId));
      assert.match(selectedDetails, /Quellkonzept-ID: [^ ]+ · Konzept: .+ · Meshes im Konzept: [1-9]\d*/,
        'Selected structure details must expose the source FMA concept and its manifest-backed mesh membership.');
      const conceptName = selectedDetails.match(/ · Konzept: (.+) · Meshes im Konzept:/)?.[1];
      const conceptMeshCount = Number(selectedDetails.match(/ · Meshes im Konzept: ([1-9]\d*)/)?.[1]);
      assert.ok(conceptName && conceptMeshCount > 0, 'The selected source concept must have a name and a positive manifest membership count.');
      const conceptPanel = root.locator('[data-atlas-concept-members]');
      await conceptPanel.waitFor({state:'visible',timeout:5000});
      assert.match(await root.locator('[data-atlas-concept-title]').innerText(), new RegExp('Quellkonzept-ID: .*' + conceptMeshCount + ' Meshes im Quellkonzept'));
      const conceptMembers = root.locator('[data-atlas-concept-member]');
      assert.equal(await conceptMembers.count(), conceptMeshCount,
        'The concept detail must list every manifest-linked source mesh, not only a count.');
      const conceptMemberIds = await conceptMembers.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-atlas-concept-member')));
      assert.ok(conceptMemberIds.includes(firstPartId), 'The selected source mesh must appear in its FMA concept membership list.');
      assert.ok((await conceptPanel.innerText()).includes('Im aktuellen 3D-Ladeverbund geladen'),
        'Concept membership must distinguish meshes present in the currently loaded system.');
      await root.locator('[data-atlas-structure-search]').fill(conceptName);
      assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
        new RegExp(conceptMeshCount + ' Treffer von ' + fullStructureCount + ' Strukturen'),
        'Searching by a source concept name must return exactly the meshes linked to that concept.');
      await root.locator('[data-atlas-show-all]').click();
      assert.equal(await root.locator('[data-atlas-structure-search]').inputValue(), '',
        'Restoring all structures must also clear the active search filter.');
      assert.match(await root.locator('[data-atlas-selected-structure]').innerText(),
        new RegExp('Alle ' + fullStructureCount + ' Strukturen sind wieder eingeblendet'));
      assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
        new RegExp(fullStructureCount + ' Treffer von ' + fullStructureCount + ' Strukturen'));
      assert.equal(await root.locator('[data-atlas-part-select]').count(), 100,
        'The restored unfiltered list must render its documented first 100 entries.');
    }
  }

  // Complete the male edition through the real one-click profile builder.
  // Six systems were loaded earlier by focused viewer tests; the builder must
  // validate those same-frame layers and load every missing system itself.
  const profileBuildButton = root.locator('[data-human-atlas-build-male]');
  const femaleProfileButton = root.locator('[data-human-atlas-build-female]');
  // The left tool rail is independently scrollable. Earlier source-coverage interactions
  // can leave it scrolled; reset it before measuring the initially visible profile controls.
  await root.locator('.hdx-workspace-tools').evaluate(rail=>{rail.scrollTop=0;});
  const profileButtonGeometry=await root.evaluate(element=>{
    const male=element.querySelector('[data-human-atlas-build-male]');
    const female=element.querySelector('[data-human-atlas-build-female]');
    if(!male||!female)throw new Error('Both source-edition profile buttons must exist.');
    const a=male.getBoundingClientRect(),b=female.getBoundingClientRect();
    const centerHit=(button,rect)=>{
      const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
      return hit===button||button.contains(hit);
    };
    return {
      male:{left:a.left,right:a.right,top:a.top,bottom:a.bottom},
      female:{left:b.left,right:b.right,top:b.top,bottom:b.bottom},
      maleCenterOwnsHit:centerHit(male,a),
      femaleCenterOwnsHit:centerHit(female,b)
    };
  });
  const profileButtonsSeparated=
    profileButtonGeometry.male.right<=profileButtonGeometry.female.left||
    profileButtonGeometry.female.right<=profileButtonGeometry.male.left||
    profileButtonGeometry.male.bottom<=profileButtonGeometry.female.top||
    profileButtonGeometry.female.bottom<=profileButtonGeometry.male.top;
  assert.ok(profileButtonsSeparated,
    'Male and female profile controls must not overlap: '+JSON.stringify(profileButtonGeometry));
  assert.equal(profileButtonGeometry.maleCenterOwnsHit,true,
    'The male profile button must own its pointer hit target: '+JSON.stringify(profileButtonGeometry));
  assert.equal(profileButtonGeometry.femaleCenterOwnsHit,true,
    'The female profile button must own its pointer hit target: '+JSON.stringify(profileButtonGeometry));
  console.log('START Human-Atlas male profile build: 15 pinned systems / 2,234 meshes.');
  const profileRootHandle = await root.elementHandle();
  if (!profileRootHandle) throw new Error('The active Human-Atlas profile root is missing before the male build.');
  await profileBuildButton.click();
  try {
    await page.waitForFunction(rootElement => {
      const el = rootElement?.querySelector('[data-atlas-profile-status]');
      return el && ['complete','failed','cancelled'].includes(el.dataset.state || '');
    }, profileRootHandle, {timeout:420000});
  } catch (error) {
    const diagnostics = await root.evaluate(el => {
      const status = el.querySelector('[data-atlas-profile-status]');
      const progress = el.querySelector('[data-atlas-profile-progress]');
      return {
        state:status?.dataset.state || null,
        statusText:(status?.textContent || '').trim().slice(0,800),
        progressValue:progress?.value ?? null,
        progressMax:progress?.max ?? null,
        layerCount:el.dataset.atlasLayerCount || null,
        visibleLayerCount:el.dataset.atlasLayerVisibleCount || null,
        sourceFrameKey:el.dataset.atlasSourceFrameKey || null
      };
    });
    throw new Error('Human-Atlas male profile build did not reach a terminal state within 420 seconds. Diagnostics: ' +
      JSON.stringify({...diagnostics,requestFailures:requestFailures.slice(-10),pageErrors:errors.slice(-10),consoleErrors:consoleErrors.slice(-10)}) +
      '; ' + (error?.message || error));
  }
  const profileStatus = root.locator('[data-atlas-profile-status]');
  assert.equal(await profileStatus.getAttribute('data-state'),'complete',
    'The one-click male profile builder must finish with an explicit complete state: ' + await profileStatus.innerText());
  assert.match(await profileStatus.innerText(),/15\/15 Systeme/);
  console.log('PASS Human-Atlas male profile build: all 15 pinned source systems reached complete.');
  assert.equal(await root.locator('[data-atlas-profile-progress]').evaluate(el=>el.value),15,
    'The profile progress bar must finish at all 15 source systems.');
  assert.equal(await profileBuildButton.isDisabled(),false,
    'The male builder control must be available again after completion.');
  assert.equal(await femaleProfileButton.isDisabled(),false,
    'The female builder control must be available again after male completion.');
  assert.match(await root.locator('[data-model-info]').innerText(),/15 von 15 Quellsysteme/);
  // Acceptance gate for one assembled male body: skin, skeleton, muscle and
  // organ systems must coexist in the same pinned source edition, with no
  // per-layer translation, rotation or scaling. This remains a geometric
  // source-frame audit, not a medical/anatomical expert sign-off.
  assert.equal(await root.getAttribute('data-atlas-layer-count'),'15',
    'All 15 male source-system layers must coexist in one Human-Atlas body assembly.');
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'15',
    'All loaded male body-system layers must initially be visible together.');
  const maleLayerSystems=(await root.getAttribute('data-atlas-layer-systems')||'').split(',');
  for(const systemId of ['integumentary','skeletal','muscular','cardiac','digestive','respiratory','urinary','nervous','arterial','venous']) {
    assert.ok(maleLayerSystems.includes(systemId),
      'The assembled male body must retain its '+systemId+' source layer.');
    assert.equal(await root.locator('[data-atlas-layer-toggle="'+systemId+'"]').isChecked(),true,
      'The '+systemId+' layer must be visible in the assembled body.');
  }
  const maleSourceFrameKey=await root.getAttribute('data-atlas-source-frame-key');
  assert.ok(maleSourceFrameKey?.startsWith('male|5bb5713aab18d7fe9380c3339eb09f173491ea06|'),
    'Every male layer must share the same edition and pinned Human-Atlas source revision.');
  assert.ok(maleSourceFrameKey.endsWith('/atlas.json'),
    'The complete male assembly must be loaded from one pinned male source manifest.');
  const maleLayerGeometry=await root.evaluate(element=>
    JSON.parse(element.dataset.atlasLayerGeometryAudit||'{}'));
  const expectedMalePartCounts={
    arterial:639,cardiac:23,connective:40,digestive:97,endocrine:4,
    integumentary:5,lymphatic:3,muscular:402,nervous:139,
    reproductive:12,respiratory:119,sensory:45,skeletal:296,
    urinary:6,venous:404
  };
  assert.deepEqual(Object.keys(maleLayerGeometry).sort(),Object.keys(expectedMalePartCounts).sort(),
    'The assembled male reference must contain exactly the 15 pinned source-system layers.');
  for(const [systemId,expectedParts] of Object.entries(expectedMalePartCounts)) {
    assert.equal(maleLayerGeometry[systemId]?.partCount,expectedParts,
      'The assembled '+systemId+' layer must contain its exact manifest-backed source mesh count.');
    const transform=maleLayerGeometry[systemId]?.transform;
    assert.deepEqual(transform?.position,[0,0,0],
      'The '+systemId+' source layer must retain its unshifted source origin.');
    assert.deepEqual(transform?.rotation,[0,0,0],
      'The '+systemId+' source layer must not receive an independent rotation.');
    assert.deepEqual(transform?.scale,[1,1,1],
      'The '+systemId+' source layer must not receive an independent scale.');
  }
  const bodyBounds=Object.fromEntries(['integumentary','skeletal','muscular','cardiac']
    .map(systemId=>[systemId,maleLayerGeometry[systemId].bounds]));
  const extentY=box=>box.max[1]-box.min[1];
  assert.ok(extentY(bodyBounds.integumentary)>1.72&&extentY(bodyBounds.integumentary)<1.74,
    'The loaded male skin mesh must have the verified whole-body height bounds.');
  assert.ok(extentY(bodyBounds.skeletal)>1.70&&extentY(bodyBounds.skeletal)<1.72,
    'The loaded male skeleton must span the body height in the same source frame.');
  assert.ok(extentY(bodyBounds.muscular)>1.60&&extentY(bodyBounds.muscular)<1.62,
    'The loaded male muscle layer must retain its source-frame body extent.');
  assert.ok(extentY(bodyBounds.cardiac)>.40&&extentY(bodyBounds.cardiac)<.42,
    'The cardiac source layer must retain its local thoracic extent.');
  for(const container of [bodyBounds.integumentary,bodyBounds.skeletal]) {
    for(let axis=0;axis<3;axis++) {
      assert.ok(bodyBounds.cardiac.min[axis]>=container.min[axis]-1e-5&&
        bodyBounds.cardiac.max[axis]<=container.max[axis]+1e-5,
        'Cardiac bounds must remain inside both the skin and skeleton source-frame envelopes.');
    }
  }
  await root.locator('[data-atlas-structure-search]').fill('FJ2810');
  assert.match(await root.locator('[data-atlas-structure-count]').innerText(),/1 Treffer von 5 Strukturen/);
  const fullBodySkinPart=root.locator('[data-atlas-part-isolate="FJ2810"]');
  assert.equal(await fullBodySkinPart.count(),1,
    'The real full-body skin source mesh FJ2810 must be independently isolatable inside the assembled profile.');
  await fullBodySkinPart.click();
  assert.match(await root.locator('[data-atlas-selected-structure]').innerText(),
    /Isoliert: Skin · Quell-ID: FJ2810/);
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1',
    'Isolating the male full-body skin must leave only its source layer visible.');
  await root.locator('[data-atlas-show-all]').click();
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'15',
    'Restoring the male full-body skin must re-show all 15 system layers.');

  // The male profile builder leaves integumentary as the active structure list.
  // Switch the active list to the already loaded connective group before
  // searching its two tensor-fasciae-latae-related source meshes.
  await systemSelect.selectOption('connective');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el=document.querySelector('.hdx-root [data-anatomy-status]');
    return el&&/Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent||'');
  },null,{timeout:120000});
  assert.match(await status.innerText(),/Human-Atlas-System sichtbar und interaktiv geladen/);
  assert.match(await root.locator('[data-model-info]').innerText(),/Human-Atlas male · connective/);
  // These are two named muscle-related parts in the connective source group,
  // not a claim that they form a body-wide fascial sheet.
  for (const [partId, conceptId, expectedMatches] of [['FJ1438','FMA22425',2],['FJ1438M','FMA22426',1]]) {
    await root.locator('[data-atlas-structure-search]').fill(partId);
    assert.equal(await root.locator('[data-atlas-structure-count]').innerText(),
      expectedMatches+' Treffer von 40 Strukturen',
      'The male fascia-related prefix search must report the exact expected number of candidates.');
    const fasciaRelatedPart=root.locator('[data-atlas-part-isolate="'+partId+'"]');
    assert.equal(await fasciaRelatedPart.count(),1,
      'The exact original male source mesh '+partId+' must remain isolatable.');
    await fasciaRelatedPart.click();
    const selected=await root.locator('[data-atlas-selected-structure]').innerText();
    assert.match(selected,new RegExp('Isoliert: .*Quell-ID: '+partId));
    assert.match(selected,new RegExp('Quellkonzept-ID: '+conceptId));
    assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1',
      'Isolating '+partId+' must leave only its active connective layer visible.');
  }
  await root.locator('[data-atlas-show-all]').click();
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'15',
    'Restoring the male fascia-related parts must re-show all 15 system layers.');
  // Explicit cartilage IDs are distributed across two real source systems.
  // Load each group as the active list, then prove every cartilage mesh can be
  // found by original ID, isolated in its source layer, and restored safely.
  const maleCartilageGroups=[
    ['skeletal',296,[
      ['FJ2440','FMA9615'],['FJ2554','FMA59505'],['FJ2555','FMA59506'],
      ['FJ2769','FMA9615'],['FJ2773','FMA55118'],['FJ2775','FMA55114'],
      ['FJ2776','FMA55116'],['FJ2792','FMA55113'],['FJ2793','FMA55115'],
      ['FJ2795','FMA55117'],['FJ2808','FMA55099'],['FJ3239','FMA8005'],
      ['FJ3242','FMA8031'],['FJ3245','FMA8058'],['FJ3248','FMA8167'],
      ['FJ3251','FMA8112'],['FJ3254','FMA8221'],['FJ3255','FMA8275'],
      ['FJ3333','FMA7875'],['FJ3335','FMA7886'],['FJ3337','FMA7913'],
      ['FJ3339','FMA7976'],['FJ3341','FMA8070'],['FJ3343','FMA8194'],
      ['FJ3345','FMA8248']
    ]],
    ['respiratory',119,[
      ['FJ2556','FMA59513'],['FJ2557','FMA59503'],['FJ2558','FMA59512']
    ]]
  ];
  for(const [systemId,expectedCount,parts] of maleCartilageGroups){
    await systemSelect.selectOption(systemId);
    await root.locator('[data-human-atlas-system-load]').click();
    await page.waitForFunction(() => {
      const el=document.querySelector('.hdx-root [data-anatomy-status]');
      return el&&/Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent||'');
    },null,{timeout:120000});
    assert.match(await status.innerText(),/Human-Atlas-System sichtbar und interaktiv geladen/);
    assert.match(await root.locator('[data-model-info]').innerText(),new RegExp('Human-Atlas male · '+systemId));
    for(const [partId,conceptId] of parts){
      await root.locator('[data-atlas-structure-search]').fill(partId);
      assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
        new RegExp('1 Treffer von '+expectedCount+' Strukturen'));
      const part=root.locator('[data-atlas-part-isolate="'+partId+'"]');
      assert.equal(await part.count(),1,
        'Exact male cartilage source mesh '+partId+' must be independently isolatable.');
      await part.click();
      const selected=await root.locator('[data-atlas-selected-structure]').innerText();
      assert.match(selected,new RegExp('Isoliert: .*Quell-ID: '+partId));
      assert.ok(selected.includes('Quellkonzept-ID: '+conceptId),
        'Male cartilage '+partId+' must retain exact concept ID '+conceptId+'.');
      assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1');
    }
    await root.locator('[data-atlas-show-all]').click();
    assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'15',
      'Restoring the '+systemId+' cartilage group must re-show all 15 male layers.');
  }
  assert.equal(await root.getAttribute('data-atlas-layer-count'),'15',
    'Cartilage isolation and restoration must retain all 15 male system layers.');
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'15',
    'All male layers must be visible after cartilage source checks.');
  console.log('PASS Male cartilage inventory: all 28 manifest IDs across skeletal and respiratory layers can be searched, isolated and restored.');

  assert.equal(await root.getAttribute('data-atlas-layer-count'),'15',
    'Restoring the selected skin layer must not remove any of the other body systems.');
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'15',
    'Show-all must restore every layer after the skin inspection.');
  console.log('PASS One assembled male body: all 15 pinned systems coexist; skin, connective fascia-related parts, cartilage, skeleton, muscles and organs retain identity layer transforms and source bounds.');

  // The source manifest does not supply a formal depth-layer taxonomy. This
  // conservative set contains 61 named deep/intrinsic muscle candidates only.
  // Search and isolate each immutable source ID inside the loaded male
  // muscular group, but do not claim that these 61 entries are all deep muscles.
  await systemSelect.selectOption('muscular');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el=document.querySelector('.hdx-root [data-anatomy-status]');
    return el&&/Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent||'');
  },null,{timeout:120000});
  assert.match(await status.innerText(),/Human-Atlas-System sichtbar und interaktiv geladen/);
  assert.match(await root.locator('[data-model-info]').innerText(),/Human-Atlas male · muscular/);
  const maleMuscleCountLabel=await root.locator('[data-atlas-structure-count]').innerText();
  assert.ok(maleMuscleCountLabel.startsWith('402 Treffer von 402 Strukturen'),
    'The male muscle system must expose all 402 pinned source parts, even when the visible list is paginated.');
  const maleDeepMuscleCandidates=[
    ["FJ1538","FMA22876","deep posterior neck/back"],
    ["FJ1538M","FMA22877","deep posterior neck/back"],
    ["FJ1539","FMA22874","deep posterior neck/back"],
    ["FJ1539M","FMA22875","deep posterior neck/back"],
    ["FJ1540","FMA22872","deep posterior neck/back"],
    ["FJ1540M","FMA22873","deep posterior neck/back"],
    ["FJ1549","FMA71442","deep posterior neck/back"],
    ["FJ1549M","FMA71442","deep posterior neck/back"],
    ["FJ1550","FMA71307","deep posterior neck/back"],
    ["FJ1550M","FMA71307","deep posterior neck/back"],
    ["FJ1552","FMA71309","deep posterior neck/back"],
    ["FJ1552M","FMA71309","deep posterior neck/back"],
    ["FJ1553","FMA71443","deep posterior neck/back"],
    ["FJ1553M","FMA71443","deep posterior neck/back"],
    ["FJ1497","FMA38479","deep forearm"],
    ["FJ1497M","FMA38480","deep forearm"],
    ["FJ1503","FMA38454","deep forearm"],
    ["FJ1503M","FMA38455","deep forearm"],
    ["FJ1505","FMA38513","deep forearm"],
    ["FJ1505M","FMA38514","deep forearm"],
    ["FJ1416","FMA22336","deep hip/pelvis"],
    ["FJ1416M","FMA22337","deep hip/pelvis"],
    ["FJ1417","FMA22334","deep hip/pelvis"],
    ["FJ1417M","FMA22335","deep hip/pelvis"],
    ["FJ1426","FMA22324","deep hip/pelvis"],
    ["FJ1426M","FMA22325","deep hip/pelvis"],
    ["FJ1432","FMA22338","deep hip/pelvis"],
    ["FJ1432M","FMA22339","deep hip/pelvis"],
    ["FJ1453M","FMA45859","deep hip/pelvis"],
    ["FJ1457M","FMA45855","deep hip/pelvis"],
    ["FJ1458M","FMA45857","deep hip/pelvis"],
    ["FJ2544","FMA45859","deep hip/pelvis"],
    ["FJ2545","FMA45855","deep hip/pelvis"],
    ["FJ2546","FMA45857","deep hip/pelvis"],
    ["FJ2549","FMA45858","deep hip/pelvis"],
    ["FJ2550","FMA45854","deep hip/pelvis"],
    ["FJ2551","FMA45856","deep hip/pelvis"],
    ["FJ1415","FMA65014","deep leg"],
    ["FJ1415M","FMA65015","deep leg"],
    ["FJ1430","FMA22591","deep leg"],
    ["FJ1430M","FMA22592","deep leg"],
    ["FJ1383","FMA37717","intrinsic foot"],
    ["FJ1383M","FMA37718","intrinsic foot"],
    ["FJ1384","FMA37745","intrinsic foot"],
    ["FJ1384M","FMA37746","intrinsic foot"],
    ["FJ1385","FMA37719","intrinsic foot"],
    ["FJ1385M","FMA37720","intrinsic foot"],
    ["FJ1386","FMA37743","intrinsic foot"],
    ["FJ1386M","FMA37744","intrinsic foot"],
    ["FJ1387","FMA37485","intrinsic foot"],
    ["FJ1387M","FMA37486","intrinsic foot"],
    ["FJ1388","FMA37741","intrinsic foot"],
    ["FJ1388M","FMA37742","intrinsic foot"],
    ["FJ1389","FMA37483","intrinsic foot"],
    ["FJ1389M","FMA37484","intrinsic foot"],
    ["FJ1454","FMA9758","deep thoracic"],
    ["FJ1454M","FMA9758","deep thoracic"],
    ["FJ1461","FMA9761","deep thoracic"],
    ["FJ1461M","FMA9762","deep thoracic"],
    ["FJ1510","FMA42398","intrinsic hand"],
    ["FJ1510M","FMA42399","intrinsic hand"]
  ];
  assert.equal(maleDeepMuscleCandidates.length,61,
    'The source-backed deep/intrinsic candidate set must contain all 61 reviewed IDs.');
  const testedDeepMuscleRegions=new Set();
  for(const [partId,conceptId,region] of maleDeepMuscleCandidates){
    await root.locator('[data-atlas-structure-search]').fill(partId);
    assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
      /Treffer von 402 Strukturen/,
      'Search for '+partId+' must execute against the complete male muscular source group.');
    const part=root.locator('[data-atlas-part-isolate="'+partId+'"]');
    assert.equal(await part.count(),1,
      'The exact original deep/intrinsic muscle source ID '+partId+' must be independently isolatable.');
    await part.click();
    const selected=await root.locator('[data-atlas-selected-structure]').innerText();
    assert.ok(selected.includes('Quell-ID: '+partId),
      'Isolation must preserve exact original source ID '+partId+'.');
    assert.ok(selected.includes('Quellkonzept-ID: '+conceptId),
      'Isolation must preserve exact source concept ID '+conceptId+'.');
    assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1',
      'Isolating '+partId+' must leave only its active muscle layer visible.');
    testedDeepMuscleRegions.add(region);
  }
  assert.equal(testedDeepMuscleRegions.size,7,
    'The 61 candidate IDs must cover all seven recorded regional groups.');
  await root.locator('[data-atlas-show-all]').click();
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'15',
    'Restoring the 61 muscle candidates must re-show all 15 male body systems.');
  assert.equal(await root.getAttribute('data-atlas-layer-count'),'15');
  console.log('PASS Male deep/intrinsic muscle candidate inventory: all 61 exact source IDs across seven regional groups can be searched and isolated individually; all 15 male system layers restore. LIMIT: source naming is not a validated muscle-depth taxonomy.');

  await editionSelect.selectOption('female');
  await systemSelect.locator('option[value="borrowed"]').waitFor({state:'attached',timeout:15000});
  await systemSelect.locator('option[value="donor-muscle"]').waitFor({state:'attached',timeout:15000});
  await systemSelect.locator('option[value="pregnancy"]').waitFor({state:'attached',timeout:15000});

  await systemSelect.selectOption('skeletal');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:90000});
  assert.match(await status.innerText(), /Human-Atlas-System sichtbar und interaktiv geladen/,
    'The female reference skeletal system must load through the same viewer.');
  const femaleSkeletalInfo = await root.locator('[data-model-info]').innerText();
  assert.match(femaleSkeletalInfo, /Human-Atlas female · skeletal/);
  assert.match(femaleSkeletalInfo, /65 Strukturen/);
  assert.match(femaleSkeletalInfo, /2 geprüfte Chunks/);
  assert.match(femaleSkeletalInfo, /SHA-256 verifiziert/);

  await systemSelect.selectOption('donor-muscle');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:90000});
  assert.match(await status.innerText(), /Human-Atlas-System sichtbar und interaktiv geladen/,
    'Female donor-muscle structures must remain a separately loadable group.');
  const donorMuscleInfo = await root.locator('[data-model-info]').innerText();
  assert.match(donorMuscleInfo, /Human-Atlas female · donor-muscle/);
  assert.match(donorMuscleInfo, /76 Strukturen/);
  assert.match(donorMuscleInfo, /2 geprüfte Chunks/);

  await systemSelect.selectOption('borrowed');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:90000});
  assert.match(await status.innerText(), /Human-Atlas-System sichtbar und interaktiv geladen/,
    'Female borrowed bones must remain a separately loadable group.');
  const borrowedInfo = await root.locator('[data-model-info]').innerText();
  assert.match(borrowedInfo, /Human-Atlas female · borrowed/);
  assert.match(borrowedInfo, /180 Strukturen/);
  assert.match(borrowedInfo, /1 geprüfte Chunks/);

  // The pregnancy taxonomy was previously only checked for availability in
  // the selector. Load it through the real viewer so it is not mistaken for
  // a validated system merely because the option exists.
  await systemSelect.selectOption('pregnancy');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:90000});
  assert.match(await status.innerText(), /Human-Atlas-System sichtbar und interaktiv geladen/,
    'The female pregnancy reference group must load through the existing viewer.');
  const pregnancyInfo = await root.locator('[data-model-info]').innerText();
  assert.match(pregnancyInfo, /Human-Atlas female · pregnancy/);
  assert.match(pregnancyInfo, /[1-9][0-9]* Strukturen/);
  assert.match(pregnancyInfo, /SHA-256 verifiziert/);

  // Cover every remaining female reference taxonomy group independently.
  // Counts are pinned to atlas-female.json at the same source revision; these
  // remain reference groups and are not merged into the male edition.
  const remainingFemaleSystems = [
    ['arterial', 53], ['brain', 283], ['cardiac', 14],
    ['connective', 76], ['digestive', 84], ['integumentary', 20],
    ['lymphatic', 14], ['muscular', 16], ['nervous', 33],
    ['reproductive', 38], ['respiratory', 70], ['sensory', 46],
    ['urinary', 87], ['venous', 57]
  ];
  for (const [systemId, expectedParts] of remainingFemaleSystems) {
    await systemSelect.selectOption(systemId);
    await root.locator('[data-human-atlas-system-load]').click();
    await page.waitForFunction(() => {
      const el = document.querySelector('.hdx-root [data-anatomy-status]');
      return el && /Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent || '');
    }, null, {timeout:120000});
    const femaleStatus = await status.innerText();
    assert.match(femaleStatus, /Human-Atlas-System sichtbar und interaktiv geladen/,
      'The female reference ' + systemId + ' group must load independently. Status: ' + femaleStatus);
    const femaleInfo = await root.locator('[data-model-info]').innerText();
    assert.match(femaleInfo, new RegExp('Human-Atlas female · ' + systemId));
    assert.match(femaleInfo, new RegExp(expectedParts + ' Strukturen'));
    assert.match(femaleInfo, /[1-9][0-9]* geprüfte Chunks/);
    assert.match(femaleInfo, /SHA-256 verifiziert/);
    assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1);
  }

  // Female base profile: keep the borrowed skeletal additions and the separate
  // donor-muscle source as distinct layers; pregnancy remains separately
  // loadable but is not part of the default 17-group reference profile.
  const femaleBuildButton=root.locator('[data-human-atlas-build-female]');
  await femaleBuildButton.click();
  await page.waitForFunction(rootElement => {
    const el=rootElement?.querySelector('[data-atlas-profile-status]');
    return el&&['complete','failed','cancelled'].includes(el.dataset.state||'');
  },profileRootHandle,{timeout:120000});
  const femaleProfileStatus=root.locator('[data-atlas-profile-status]');
  assert.equal(await femaleProfileStatus.getAttribute('data-state'),'complete',
    'The female reference base profile must complete without merging provenance groups: '+await femaleProfileStatus.innerText());
  assert.match(await femaleProfileStatus.innerText(),/17\/17 Basisgruppen/);
  assert.match(await femaleProfileStatus.innerText(),/pregnancy remains|Schwangerschaft/i);
  assert.equal(await root.locator('[data-atlas-profile-progress]').evaluate(el=>el.value),17);
  assert.equal(await root.getAttribute('data-atlas-layer-count'),'17');
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'17');
  const femaleProfileSystems=(await root.getAttribute('data-atlas-layer-systems')||'').split(',');
  assert.ok(femaleProfileSystems.includes('borrowed'));
  assert.ok(femaleProfileSystems.includes('donor-muscle'));
  assert.ok(femaleProfileSystems.includes('integumentary'));
  assert.equal(femaleProfileSystems.includes('pregnancy'),false,
    'The optional pregnancy reference must not be silently merged into the female base profile.');
  assert.match(await root.locator('[data-atlas-layer-provenance="borrowed"]').innerText(),
    /Männliche BodyParts3D-Ergänzung.*kein weiblicher Originalknochen/,
    'The borrowed female-profile layer must visibly disclose that its bones are male-derived.');
  assert.match(await root.locator('[data-atlas-layer-provenance="donor-muscle"]').innerText(),
    /Weibliche Visible-Human-Spenderquelle.*separate Person/,
    'The female donor-muscle layer must visibly disclose its separate donor source.');
  assert.match(await root.locator('[data-atlas-layer-provenance="integumentary"]').innerText(),
    /Weibliche HRA-Referenz.*Körperoberfläche/,
    'The female body-surface layer must retain its HRA provenance label.');
  assert.match(await root.locator('[data-atlas-layer-provenance="skeletal"]').innerText(),
    /Weibliche Human-Reference-Atlas-Quelle/,
    'The female HRA skeletal layer must remain distinguished from the male-derived supplement.');
  const femaleLayerGeometry=await root.evaluate(element=>
    JSON.parse(element.dataset.atlasLayerGeometryAudit||'{}'));
  const femaleExpectedParts={
    arterial:53,borrowed:180,brain:283,cardiac:14,connective:76,
    digestive:84,'donor-muscle':76,integumentary:20,lymphatic:14,
    muscular:16,nervous:33,reproductive:38,respiratory:70,
    sensory:46,skeletal:65,urinary:87,venous:57
  };
  assert.deepEqual(Object.keys(femaleLayerGeometry).sort(),Object.keys(femaleExpectedParts).sort(),
    'Female base profile must contain its 17 pinned reference/provenance groups and exclude pregnancy.');
  for(const [systemId,expectedParts] of Object.entries(femaleExpectedParts)){
    assert.equal(femaleLayerGeometry[systemId]?.partCount,expectedParts,
      'Female base profile group '+systemId+' must retain every manifest-linked mesh.');
    assert.deepEqual(femaleLayerGeometry[systemId]?.transform?.position,[0,0,0]);
    assert.deepEqual(femaleLayerGeometry[systemId]?.transform?.rotation,[0,0,0]);
    assert.deepEqual(femaleLayerGeometry[systemId]?.transform?.scale,[1,1,1]);
  }
  assert.equal(Object.values(femaleLayerGeometry).reduce((sum,layer)=>sum+layer.partCount,0),1212,
    'The female 17-group reference must contain exactly 1,212 non-pregnancy meshes.');
  const femaleSourceFrameKey=await root.getAttribute('data-atlas-source-frame-key');
  assert.ok(femaleSourceFrameKey?.startsWith('female|5bb5713aab18d7fe9380c3339eb09f173491ea06|'));
  assert.ok(femaleSourceFrameKey.endsWith('/atlas-female.json'));
  assert.match(await root.locator('[data-model-info]').innerText(),/Weibliches Referenz-Basisprofil/);
  assert.match(await root.locator('[data-model-info]').innerText(),/männlich abgeleitete Knochen/);
  assert.match(await root.locator('[data-model-info]').innerText(),/weibliche Spender-Meshes/);
  const femaleExtentY=box=>box.max[1]-box.min[1];
  assert.ok(femaleExtentY(femaleLayerGeometry.integumentary?.bounds)>1.65&&
    femaleExtentY(femaleLayerGeometry.integumentary?.bounds)<1.67,
    'Female HRA full-body skin must retain its approximately 1.658 m source-frame extent inside the 17-group profile.');
  await root.locator('[data-atlas-structure-search]').fill('HRAF0003');
  const femaleSkinPart=root.locator('[data-atlas-part-isolate="HRAF0003"]');
  assert.equal(await femaleSkinPart.count(),1,
    'The female full-body skin mesh HRAF0003 must remain independently isolatable.');
  await femaleSkinPart.click();
  assert.match(await root.locator('[data-atlas-selected-structure]').innerText(),/Isoliert: .*HRAF0003/);
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1',
    'Isolating the female full-body skin must leave only its source layer visible.');
  await root.locator('[data-atlas-show-all]').click();
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'17',
    'Restoring the female full-body skin must re-show all 17 base profile layers.');

  // Three HRA subcutaneous adipose meshes are regional abdominal samples,
  // not a continuous whole-body hypodermis. Prove each real ID is selectable
  // inside the assembled female profile without merging source provenance.
  const femaleSubcutisParts=[
    ['HRAF0000','HRA:subcutaneous_abdominal_adipose_tissue_umbilicus_area'],
    ['HRAF0001','HRA:subcutaneous_abdominal_adipose_tissue_RUQ_area'],
    ['HRAF0002','HRA:subcutaneous_abdominal_adipose_tissue_LUQ_area']
  ];
  for(const [partId,conceptId] of femaleSubcutisParts){
    await root.locator('[data-atlas-structure-search]').fill(partId);
    assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
      /1 Treffer von 20 Strukturen/);
    const subcutisPart=root.locator('[data-atlas-part-isolate="'+partId+'"]');
    assert.equal(await subcutisPart.count(),1,
      'The real regional subcutaneous source mesh '+partId+' must remain isolatable.');
    await subcutisPart.click();
    const selected=await root.locator('[data-atlas-selected-structure]').innerText();
    assert.match(selected,new RegExp('Isoliert: .*Quell-ID: '+partId));
    assert.ok(selected.includes('Quellkonzept-ID: '+conceptId),
      'Subcutaneous source mesh '+partId+' must retain its exact HRA concept ID.');
    assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1',
      'Isolating '+partId+' must leave only the integumentary layer visible.');
  }
  await root.locator('[data-atlas-show-all]').click();
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'17',
    'Restoring the three regional subcutis parts must re-show all 17 female base layers.');

  // Activate the separate donor-muscle group before searching its TFL entries.
  // They are donor-derived lower-limb muscles, not an HRA whole-body fascia layer.
  await systemSelect.selectOption('donor-muscle');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el=document.querySelector('.hdx-root [data-anatomy-status]');
    return el&&/Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent||'');
  },null,{timeout:120000});
  assert.match(await status.innerText(),/Human-Atlas-System sichtbar und interaktiv geladen/);
  assert.match(await root.locator('[data-model-info]').innerText(),/Human-Atlas female · donor-muscle/);
  for(const [partId,conceptId] of [['VHF0037','VHF:left-TensorFasciaeLatae'],['VHF0075','VHF:right-TensorFasciaeLatae']]){
    await root.locator('[data-atlas-structure-search]').fill(partId);
    assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
      /1 Treffer von 76 Strukturen/);
    const donorPart=root.locator('[data-atlas-part-isolate="'+partId+'"]');
    assert.equal(await donorPart.count(),1,
      'The separate female donor-muscle mesh '+partId+' must remain isolatable.');
    await donorPart.click();
    const selected=await root.locator('[data-atlas-selected-structure]').innerText();
    assert.match(selected,new RegExp('Isoliert: .*Quell-ID: '+partId));
    assert.ok(selected.includes('Quellkonzept-ID: '+conceptId));
    assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1',
      'Isolating '+partId+' must leave only the donor-muscle layer visible.');
  }
  await root.locator('[data-atlas-show-all]').click();
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'17',
    'Restoring both donor tensor-fasciae-latae parts must re-show all 17 female base layers.');
  // The female HRA connective group contains 28 explicitly named knee
  // structures. Search, isolate and restore each original source ID independently.
  await systemSelect.selectOption('connective');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(() => {
    const el=document.querySelector('.hdx-root [data-anatomy-status]');
    return el&&/Human-Atlas-System sichtbar und interaktiv geladen|Human-Atlas-System konnte nicht geladen werden/.test(el.textContent||'');
  },null,{timeout:120000});
  assert.match(await status.innerText(),/Human-Atlas-System sichtbar und interaktiv geladen/);
  assert.match(await root.locator('[data-model-info]').innerText(),/Human-Atlas female · connective/);
  const femaleKneeParts=[
    ['HRAF0904','HRA:right_tibial_collateral_ligament'],
    ['HRAF0905','HRA:anterior_cruciate_ligament_of_knee_R'],
    ['HRAF0906','HRA:posterior_cruciate_ligament_of_knee_R'],
    ['HRAF0907','HRA:anterolateral_ligament_of_knee_R'],
    ['HRAF0908','HRA:fibular_collateral_ligament_R'],
    ['HRAF0909','HRA:patellar_ligament_R'],
    ['HRAF0910','HRA:meniscus_R'],
    ['HRAF0913','HRA:medial_perichondular_surface_R'],
    ['HRAF0914','HRA:articular_cartilage_of_knee_R'],
    ['HRAF0922','HRA:posterior_cruciate_enthesis_R'],
    ['HRAF0923','HRA:anterior_cruciate_enthesis_R'],
    ['HRAF0924','HRA:lateral_perichondular_surface_R'],
    ['HRAF0925','HRA:lateral_epicondylar_enthesis_R'],
    ['HRAF0926','HRA:medial_epicondylar_enthesis_R'],
    ['HRAF0930','HRA:anterolateral_ligament_of_knee_L'],
    ['HRAF0931','HRA:fibular_collateral_ligament_L'],
    ['HRAF0932','HRA:patellar_ligament_L'],
    ['HRAF0933','HRA:left_tibial_collateral_ligament'],
    ['HRAF0934','HRA:anterior_cruciate_ligament_of_knee_L'],
    ['HRAF0935','HRA:posterior_cruciate_ligament_of_knee_L'],
    ['HRAF0936','HRA:meniscus_L'],
    ['HRAF0939','HRA:anterior_cruciate_enthesis_L'],
    ['HRAF0940','HRA:posterior_cruciate_enthesis_L'],
    ['HRAF0941','HRA:lateral_perichondular_surface_L'],
    ['HRAF0942','HRA:lateral_epicondylar_enthesis_L'],
    ['HRAF0943','HRA:medial_epicondylar_enthesis_L'],
    ['HRAF0945','HRA:medial_perichondular_surface_L'],
    ['HRAF0946','HRA:articular_cartilage_of_knee_L']
  ];
  for(const [partId,conceptId] of femaleKneeParts){
    await root.locator('[data-atlas-structure-search]').fill(partId);
    assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
      /1 Treffer von 76 Strukturen/);
    const part=root.locator('[data-atlas-part-isolate="'+partId+'"]');
    assert.equal(await part.count(),1,
      'Exact female knee source mesh '+partId+' must be independently isolatable.');
    await part.click();
    const selected=await root.locator('[data-atlas-selected-structure]').innerText();
    assert.match(selected,new RegExp('Isoliert: .*Quell-ID: '+partId));
    assert.ok(selected.includes('Quellkonzept-ID: '+conceptId),
      'Female knee mesh '+partId+' must retain exact HRA concept ID '+conceptId+'.');
    assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'1',
      'Isolating '+partId+' must leave only its active female connective layer visible.');
  }
  await root.locator('[data-atlas-show-all]').click();
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'17',
    'Restoring all 28 knee structures must restore all 17 female base layers.');
  assert.equal(await root.getAttribute('data-atlas-layer-count'),'17');
  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'17');
  console.log('PASS Female knee inventory: all 28 right/left ligament, meniscus, enthesis, perichondral and articular-cartilage source IDs can be searched, isolated and restored.');

  assert.equal(await root.getAttribute('data-atlas-layer-visible-count'),'17');
  console.log('PASS Female reference base profile: 17/17 provenance-separated groups and 1,212 meshes; HRAF0003 skin, regional HRAF0000-0002 subcutis, donor TFL and all 28 knee structures are selectable/isolatable; pregnancy stays optional.');

  // Load a real FMA organ concept whose source meshes span several taxonomy
  // systems. The heart must load all 83 member meshes from cardiac, muscular,
  // arterial and venous groups, while fetching only its two referenced chunks.
  await systemsTab.click();
  const heartConceptButton = root.locator('[data-atlas-open-concept][data-edition="male"][data-concept-ids="FMA7088"]');
  await heartConceptButton.locator('..').filter({hasText:'Herz'}).waitFor({state:'visible',timeout:10000});
  await heartConceptButton.click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen|Organ-Quellkonzept konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:120000});
  const heartStatus = await status.innerText();
  assert.match(heartStatus,/Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen/,
    'The real multi-system heart concept must load through the existing Three.js viewer: '+heartStatus);
  const heartInfo = await root.locator('[data-model-info]').innerText();
  assert.match(heartInfo,/Herz/);
  assert.match(heartInfo,/heart \(FMA7088\)/);
  assert.match(heartInfo,/83 eindeutige Quell-Meshes/);
  assert.match(heartInfo,/55\.930 Dreiecke/);
  for(const systemId of ['cardiac','muscular','arterial','venous']) {
    assert.ok(heartInfo.includes(systemId),'The heart concept must report source system '+systemId);
  }
  assert.match(heartInfo,/2 SHA-256-geprüfte Chunks/);
  assert.match(await root.locator('[data-atlas-structure-count]').innerText(),/83 Treffer von 83 Strukturen/);
  await root.locator('[data-atlas-structure-search]').fill('FJ2417');
  assert.match(await root.locator('[data-atlas-structure-count]').innerText(),/1 Treffer von 83 Strukturen/);
  await root.locator('[data-atlas-part-isolate]').click();
  assert.match(await root.locator('[data-atlas-selected-structure]').innerText(),/Isoliert: .*FJ2417/);
  await root.locator('[data-atlas-show-all]').click();
  assert.match(await root.locator('[data-atlas-selected-structure]').innerText(),/Alle 83 Strukturen sind wieder eingeblendet/);
  assert.ok(await root.locator('[data-anatomy-view] canvas').count()>=1);

  // Load both real lung parent concepts together. This must compose 280 unique
  // meshes from four independently integrity-checked chunks across three systems.
  await systemsTab.click();
  const lungsConceptButton = root.locator('[data-atlas-open-concept][data-edition="male"][data-concept-ids="FMA7309,FMA7310"]');
  await lungsConceptButton.locator('..').filter({hasText:'Lunge'}).waitFor({state:'visible',timeout:10000});
  await lungsConceptButton.click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen|Organ-Quellkonzept konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:120000});
  const lungsStatus = await status.innerText();
  assert.match(lungsStatus,/Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen/,
    'Both pinned lung concepts must load through the existing viewer: '+lungsStatus);
  const lungsInfo = await root.locator('[data-model-info]').innerText();
  assert.ok(lungsInfo.includes('right lung (FMA7309)'));
  assert.ok(lungsInfo.includes('left lung (FMA7310)'));
  assert.match(lungsInfo,/280 eindeutige Quell-Meshes/);
  assert.ok(lungsInfo.includes('67.914 Dreiecke'));
  for(const systemId of ['arterial','respiratory','venous']) {
    assert.ok(lungsInfo.includes(systemId),'The lung concepts must report source system '+systemId);
  }
  assert.match(lungsInfo,/4 SHA-256-geprüfte Chunks/);
  assert.match(await root.locator('[data-atlas-structure-count]').innerText(),/280 Treffer von 280 Strukturen/);
  await root.locator('[data-atlas-structure-search]').fill('FJ2449');
  assert.match(await root.locator('[data-atlas-structure-count]').innerText(),/1 Treffer von 280 Strukturen/);
  await root.locator('[data-atlas-part-isolate]').click();
  assert.match(await root.locator('[data-atlas-selected-structure]').innerText(),/Isoliert: .*FJ2449/);
  await root.locator('[data-atlas-show-all]').click();
  assert.match(await root.locator('[data-atlas-selected-structure]').innerText(),/Alle 280 Strukturen sind wieder eingeblendet/);

  // The stomach/small-intestine/large-intestine parent concepts share one
  // source mesh (FJ2599). Verify that it is decoded and rendered only once.
  await systemsTab.click();
  const digestiveConceptButton = root.locator('[data-atlas-open-concept][data-edition="male"][data-concept-ids="FMA7148,FMA7200,FMA7201"]');
  await digestiveConceptButton.locator('..').filter({hasText:'Magen und Darm'}).waitFor({state:'visible',timeout:10000});
  await digestiveConceptButton.click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen|Organ-Quellkonzept konnte nicht geladen werden/.test(el.textContent || '');
  }, null, {timeout:120000});
  const digestiveStatus = await status.innerText();
  assert.match(digestiveStatus,/Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen/,
    'The digestive parent concepts must load through the existing viewer: '+digestiveStatus);
  const digestiveInfo = await root.locator('[data-model-info]').innerText();
  assert.match(digestiveInfo,/64 eindeutige Quell-Meshes/);
  assert.ok(digestiveInfo.includes('40.124 Dreiecke'));
  assert.match(digestiveInfo,/1 SHA-256-geprüfte Chunks/);
  assert.ok(digestiveInfo.includes('1 überlappende Konzeptreferenz(en) dedupliziert'));
  assert.match(await root.locator('[data-atlas-structure-count]').innerText(),/64 Treffer von 64 Strukturen/);

  // Exercise the remaining three explicitly mapped organ concepts through the
  // real viewer. Presence in the card is not enough: each must resolve all
  // manifest-linked meshes, preserve source edition/system provenance, and render.
  const remainingOrganConcepts = [
    {label:'Leber',edition:'male',id:'FMA7197',parts:60,triangles:'59.642',chunks:3,systems:['digestive','venous','arterial']},
    {label:'Gehirn',edition:'female',id:'HRA:brain',parts:283,triangles:'478.235',chunks:3,systems:['brain']},
    {label:'Niere',edition:'female',id:'HRA:kidney',parts:50,triangles:'63.388',chunks:1,systems:['urinary']}
  ];
  for (const organ of remainingOrganConcepts) {
    await systemsTab.click();
    const conceptButton = root.locator('[data-atlas-open-concept][data-edition="'+organ.edition+'"][data-concept-ids="'+organ.id+'"]');
    await conceptButton.locator('..').filter({hasText:organ.label}).waitFor({state:'visible',timeout:10000});
    await conceptButton.click();
    await page.waitForFunction(() => {
      const el = document.querySelector('.hdx-root [data-anatomy-status]');
      return el && /Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen|Organ-Quellkonzept konnte nicht geladen werden/.test(el.textContent || '');
    }, null, {timeout:120000});
    const organStatus = await status.innerText();
    assert.match(organStatus,/Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen/,
      'The '+organ.label+' source concept must load through the existing Three.js viewer: '+organStatus);
    const organInfo = await root.locator('[data-model-info]').innerText();
    assert.ok(organInfo.includes(organ.label),'The viewer must identify the selected '+organ.label+' concept.');
    assert.ok(organInfo.includes(organ.id),'The viewer must retain the exact source concept ID '+organ.id+'.');
    assert.match(organInfo,new RegExp(organ.parts+' eindeutige Quell-Meshes'));
    assert.ok(organInfo.includes(organ.triangles+' Dreiecke'),
      'The '+organ.label+' concept must report the pinned source triangle total.');
    assert.match(organInfo,new RegExp(organ.chunks+' SHA-256-geprüfte Chunks'));
    for (const systemId of organ.systems) {
      assert.ok(organInfo.includes(systemId),'The '+organ.label+' concept must report source system '+systemId+'.');
    }
    assert.match(await root.locator('[data-atlas-structure-count]').innerText(),
      new RegExp(organ.parts+' Treffer von '+organ.parts+' Strukturen'));
    assert.ok(await root.locator('[data-anatomy-view] canvas').count()>=1,
      'The '+organ.label+' concept must render in the existing WebGL canvas.');
  }

  // Simulate a genuine upstream outage after a successful source-backed concept
  // is already visible. The viewer must reject the new load and keep its last
  // completed mesh/list instead of clearing it or reporting partial success.
  const preOfflineStructureCount=await root.locator('[data-atlas-structure-count]').innerText();
  const preOfflineSelection=await root.locator('[data-atlas-selected-structure]').innerText();
  const offlineAtlasRoute='https://raw.githubusercontent.com/slorksmo/Human-Atlas/**';
  await page.route(offlineAtlasRoute,route=>route.abort('internetdisconnected'));
  await editionSelect.selectOption('male');
  await page.waitForFunction(()=>document.querySelectorAll('.hdx-root [data-human-atlas-system] option').length===15,null,{timeout:15000});
  await systemSelect.locator('option[value="urinary"]').waitFor({state:'attached',timeout:15000});
  await systemSelect.selectOption('urinary');
  await root.locator('[data-human-atlas-system-load]').click();
  await page.waitForFunction(()=>{
    const el=document.querySelector('.hdx-root [data-anatomy-status]');
    return el&&/Human-Atlas-System konnte nicht geladen werden/.test(el.textContent||'');
  },null,{timeout:15000});
  const offlineStatus=await status.innerText();
  assert.match(offlineStatus,/Human-Atlas-System konnte nicht geladen werden/,
    'An upstream network outage must be surfaced as a visible Human-Atlas load failure.');
  assert.match(await root.locator('[data-model-info]').innerText(),/Die bisherige GLB-Auswahl bleibt verfügbar/,
    'The viewer must explicitly retain the last successfully loaded mesh after a network failure.');
  assert.equal(await root.locator('[data-atlas-structure-count]').innerText(),preOfflineStructureCount,
    'An offline load attempt must not replace the previous successful structure list with a partial or empty result.');
  assert.equal(await root.locator('[data-atlas-selected-structure]').innerText(),preOfflineSelection,
    'An offline load attempt must preserve the previous structure selection and list state.');
  assert.ok(await root.locator('[data-anatomy-view] canvas').count()>=1,
    'The existing viewer canvas must remain mounted after the offline failure.');
  await page.unroute(offlineAtlasRoute);
  console.log('PASS Upstream offline failure is visible, does not report success, and preserves the previously loaded Human-Atlas viewer selection.');

  // The /HalDo/ base override is only needed for the Atlas path checks above.
  // Restore the original root-relative test environment before the pre-existing
  // local GLB replacement and error-recovery checks.
  await page.evaluate(() => {
    document.querySelector('base[data-haldo-test-pages-base]')?.remove();
  });

  const firstModelPath = await selector.inputValue();
  const secondModelPath = await selector.locator('option').nth(1).getAttribute('value');
  assert.ok(secondModelPath && secondModelPath !== firstModelPath, 'The catalog must expose a second distinct local model');
  await selector.selectOption(secondModelPath);
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    return info && info.textContent.includes('Geladen: ' + expectedPath);
  }, secondModelPath, {timeout:30000});
  assert.match(await status.innerText(), /3D-Modell sichtbar und interaktiv geladen/,
    'Selecting another local GLB must replace the active model');
  await root.locator('[data-model-reset]').click();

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
      state && /3D-Modell sichtbar und interaktiv geladen/.test(state.textContent || '');
  }, firstModelPath, {timeout:30000});
  assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1,
    'The viewer canvas must remain available after error recovery');

  // The female rigged body is offered as a real standalone skin/body reference
  // in this same viewer. It must load as a skinned mesh, without claiming that
  // its joints are registered to the separate female bone GLBs.
  const femaleRigPath='female-base-mesh-base_female.glb';
  const femaleRigOption=selector.locator('option[value="'+femaleRigPath+'"]');
  assert.equal(await femaleRigOption.count(),1,
    'The local female full-body skin/rig reference must be selectable in the existing viewer.');
  assert.match(await femaleRigOption.innerText(),/Weiblicher Körper · Haut & Rig \(separate Referenz; nicht mit den Einzelknochen registriert\)/);
  await selector.selectOption(femaleRigPath);
  await page.waitForFunction((expectedPath) => {
    const roots=document.querySelectorAll('.hdx-root');
    const activeRoot=roots[roots.length-1];
    const host=activeRoot?.querySelector('[data-anatomy-view]');
    return host?.dataset.haldoModelLoadState==='loaded'&&
      host.dataset.haldoModelSource===expectedPath;
  },femaleRigPath,{timeout:45000});
  const femaleRigEvidence=await root.locator('[data-anatomy-view]').evaluate(host=>({
    meshes:Number(host.dataset.haldoModelMeshCount),
    skinnedMeshes:Number(host.dataset.haldoModelSkinnedMeshCount),
    joints:Number(host.dataset.haldoModelSkinJointCount)
  }));
  assert.equal(femaleRigEvidence.meshes,7,
    'The female rig preview must render both source meshes: '+JSON.stringify(femaleRigEvidence));
  assert.ok(femaleRigEvidence.skinnedMeshes>=1,
    'The female body reference must retain at least one real skinned mesh: '+JSON.stringify(femaleRigEvidence));
  assert.equal(femaleRigEvidence.joints,163,
    'The female rig preview must expose the 163 source skin joints: '+JSON.stringify(femaleRigEvidence));
  const femaleRigInfo=await root.locator('[data-model-info]').innerText();
  assert.match(femaleRigInfo,/Innerscene Corp · CC0 1\.0.*nicht mit den 179 weiblich bezeichneten Knochen-GLBs registriert/s);
  assert.match(await status.innerText(),/3D-Modell sichtbar und interaktiv geladen/);
  console.log('PASS Female body/skin reference loads in the existing viewer: 7 rendered mesh nodes, skinned geometry and 163 rig joints; no registration to separate bone GLBs is claimed.');

  // Release the first WebGL renderer before the cold-start profile build.
  await page.close();

  // Cold-start acceptance: a new browser context has no Human-Atlas viewer state
  // or HTTP cache. First cancel an in-flight manifest request, then retry from
  // zero and build all 15 male systems in the same one-click profile workflow.
  const coldContext = await browser.newContext({viewport:{width:1440,height:1000}});
  const coldPage = await coldContext.newPage();
  coldPage.on('pageerror', error => errors.push('cold-start: '+error.message));
  coldPage.on('console', message => {
    if(message.type()==='error')consoleErrors.push('cold-start: '+message.text());
  });
  coldPage.on('requestfailed', request => requestFailures.push({
    url:request.url(),
    error:request.failure()?.errorText||'unknown cold-start request failure'
  }));
  // Force the cold browser context through the shared CDN fallback path:
  // block the shell's first-choice core and extension URLs, then require the
  // Anatomy runtime to restore the complete pinned r128 API from alternatives.
  const rejectedThreeSources=[];
  const fallbackThreeResponses=[];
  await coldPage.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',async route=>{
    rejectedThreeSources.push(route.request().url());
    await route.abort();
  });
  for(const url of [
    'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js',
    'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',
    'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js'
  ]){
    await coldPage.route(url,async route=>{
      rejectedThreeSources.push(route.request().url());
      await route.abort();
    });
  }
  coldPage.on('response',response=>{
    const url=response.url();
    if(url.includes('/build/three.min.js')||
       (url.startsWith('https://unpkg.com/three@0.128.0/examples/js/')&&
        /OrbitControls|GLTFLoader|DRACOLoader/.test(url))){
      fallbackThreeResponses.push({url,status:response.status()});
    }
  });
  await coldPage.goto('http://127.0.0.1:' + address.port + '/index.html', {waitUntil:'domcontentloaded'});
  await coldPage.waitForFunction(() => !!(window.HalDo && window.HalDo.Anatomy3D &&
    typeof window.HalDo.Anatomy3D.openSingleModel === 'function' &&
    typeof window.HalDo.Launch === 'function'), null, {timeout:30000});
  const coldWelcome = coldPage.locator('#haldo-v161-welcome .h161-button');
  await coldWelcome.waitFor({state:'visible',timeout:10000});
  await coldWelcome.click();
  await coldPage.waitForFunction(() => {
    const overlay=document.getElementById('haldo-v161-welcome');
    return !overlay || getComputedStyle(overlay).opacity==='0';
  },null,{timeout:10000});
  await coldPage.evaluate(() => {
    const app=window.HalDo.Registry.featured.find(entry=>entry.id==='anatomy');
    if(!app)throw new Error('The Anatomy registry entry is missing during cold-start test.');
    window.HalDo.Launch(app);
  });
  const coldAppWelcomePolicy=await coldPage.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(coldAppWelcomePolicy!=='os-startup-only'){
    await coldPage.waitForFunction(()=>{
      const overlay=document.getElementById('haldo-v161-welcome');
      return !!overlay&&overlay.dataset.haldoAppWelcome==='true'&&
        overlay.dataset.haldoWelcomeAppId==='anatomy';
    },null,{timeout:10000});
    assert.equal(await coldPage.locator('.hsa-root').count(),0,
      'The legacy cold-start app Welcome must keep Anatomy closed until confirmed.');
    await coldPage.locator('#haldo-v161-welcome .h161-button').click();
  }else{
    assert.equal(await coldPage.locator('#haldo-v161-welcome').count(),0,
      'Cold-start Anatomy must open directly after the single OS Welcome.');
  }
  const coldSkeletonRoot=coldPage.locator('.hsa-root').last();
  await coldSkeletonRoot.waitFor({state:'visible',timeout:20000});
  await coldPage.waitForFunction(() => {
    const roots=Array.from(document.querySelectorAll('.hsa-root'));
    const active=roots[roots.length-1];
    const stage=active?.querySelector('.hsa-stage');
    const status=active?.querySelector('[data-hsa-status]');
    return !!(stage?.isConnected && (stage.querySelector('canvas') ||
      /Three\.js nicht verfügbar|3D-Viewer-Initialisierung fehlgeschlagen|Katalogfehler/.test(status?.textContent||'')));
  },null,{timeout:90000});
  const coldRendererDiagnostics=await coldSkeletonRoot.evaluate(root=>{
    const stage=root.querySelector('.hsa-stage');
    const status=root.querySelector('[data-hsa-status]');
    const progress=root.querySelector('[data-hsa-progress]');
    const rect=stage?.getBoundingClientRect();
    return {
      canvasCount:stage?.querySelectorAll('canvas').length||0,
      stageConnected:!!stage?.isConnected,
      stageSize:rect?{width:rect.width,height:rect.height}:null,
      status:status?.textContent||null,
      progress:progress?.textContent||null,
      threeRevision:window.THREE?.REVISION||null,
      hasWebGLRenderer:typeof window.THREE?.WebGLRenderer==='function',
      hasOrbitControls:typeof window.THREE?.OrbitControls==='function',
      hasGLTFLoader:typeof window.THREE?.GLTFLoader==='function',
      hasDRACOLoader:typeof window.THREE?.DRACOLoader==='function'
    };
  });
  assert.ok(coldRendererDiagnostics.canvasCount>=1,
    'Cold-start skeleton viewer must mount its WebGL canvas. Diagnostics: '+
    JSON.stringify({...coldRendererDiagnostics,consoleErrors,requestFailures:requestFailures.slice(-12)}));
  await coldPage.waitForFunction(()=>!!(window.THREE&&String(window.THREE.REVISION)==='128'&&
    window.THREE.WebGLRenderer&&window.THREE.OrbitControls&&window.THREE.GLTFLoader&&window.THREE.DRACOLoader),
    null,{timeout:30000});
  assert.ok(rejectedThreeSources.length>=4,
    'The cold browser must prove the four first-choice Three.js URLs were unavailable before fallback.');
  assert.ok(fallbackThreeResponses.some(item=>item.status===200&&item.url.includes('/build/three.min.js')),
    'The shared runtime must recover Three.js r128 from its secondary core source: '+JSON.stringify(fallbackThreeResponses));
  for(const extension of ['OrbitControls','GLTFLoader','DRACOLoader']){
    assert.ok(fallbackThreeResponses.some(item=>item.status===200&&item.url.includes('/'+extension+'.js')),
      'The shared runtime must recover '+extension+' from its alternate CDN: '+JSON.stringify(fallbackThreeResponses));
  }
  console.log('PASS Cold-browser runtime recovers Three.js r128, OrbitControls, GLTFLoader and DRACOLoader after all first-choice script URLs are blocked.');
  await coldPage.waitForFunction(() => {
    const overlay=document.getElementById('loader');
    return !overlay || getComputedStyle(overlay).pointerEvents==='none';
  },null,{timeout:10000});
  assert.equal(await coldPage.evaluate(() => window.HalDo.Cosmos.isInitialized()),true,
    'The OS must recover its Cosmos scene after the shared Three.js fallback succeeds.');
  console.log('PASS Cold-start OS recovery: Cosmos resumes and its boot overlay no longer blocks application controls.');
  await coldPage.evaluate(() => window.HalDo.Anatomy3D.openSingleModel('anatomy'));
  const coldWindow=coldPage.locator('.win-pro').filter({hasText:'Farbige Anatomie Pro Max Professionell'}).last();
  await coldWindow.waitFor({state:'visible',timeout:20000});
  const coldRoot=coldWindow.locator('.hdx-root').last();
  await coldRoot.waitFor({state:'visible',timeout:20000});
  const initialColdRootHandle=await coldRoot.elementHandle();
  if(!initialColdRootHandle)throw new Error('The initial cold-start Anatomy profile root is missing.');
  await coldRoot.locator('[data-human-atlas-build-male]').waitFor({state:'visible',timeout:10000});
  try{
    // Wait on the actual mounted DOM subtree. Chromium can report the renderer canvas
  // through querySelector before Playwright's nested locator resolves it in this
  // multi-window cold-start state; the direct DOM predicate is the same user-visible
  // mount condition and avoids a false timeout after successful WebGL initialization.
  await coldPage.waitForFunction(() => {
    const roots = Array.from(document.querySelectorAll('.hdx-root'));
    const activeRoot = roots.filter(root => root.querySelector('[data-human-atlas-build-male]')).pop();
    const host = activeRoot && activeRoot.querySelector('[data-anatomy-view]');
    return !!(activeRoot && activeRoot.isConnected && host && host.isConnected && host.querySelector('canvas'));
  }, null, {timeout:30000});
  assert.ok(await coldRoot.evaluate(root => !!root.querySelector('[data-anatomy-view] canvas')),
    'The cold-start single-model viewer must mount its WebGL canvas inside the visible app root.');
  }catch(error){
    const diagnostics=await coldRoot.evaluate(root=>{
      const host=root.querySelector('[data-anatomy-view]');
      const status=host?.querySelector('[data-anatomy-status]');
      const rect=host?.getBoundingClientRect();
      return {
        canvasCount:host?.querySelectorAll('canvas').length??0,
        hostConnected:!!host?.isConnected,
        hostWidth:rect?.width??null,
        hostHeight:rect?.height??null,
        statusText:status?.textContent??null,
        statusClass:status?.className??null,
        threeRevision:window.THREE?.REVISION??null,
        hasWebGLRenderer:typeof window.THREE?.WebGLRenderer==='function',
        hasOrbitControls:typeof window.THREE?.OrbitControls==='function',
        hasGLTFLoader:typeof window.THREE?.GLTFLoader==='function',
        hasDRACOLoader:typeof window.THREE?.DRACOLoader==='function',
        rootCount:document.querySelectorAll('.hdx-root').length
      };
    });
    throw new Error('Cold-start single-model viewer canvas was not mounted: '+JSON.stringify(diagnostics)+'; '+(error?.message||error));
  }
  assert.equal(await coldRoot.locator('[data-atlas-layer-panel]').isVisible(),false,
    'A fresh viewer must start without any already assembled Human-Atlas system layers.');
  assert.equal(await coldRoot.locator('[data-atlas-profile-status]').getAttribute('data-state'),'idle',
    'A fresh viewer must not report a previous profile build.');

  const heldAtlasPattern='https://raw.githubusercontent.com/slorksmo/Human-Atlas/**';
  let interceptedAtlasRequest=false;
  let releaseHeldRoute;
  const heldRouteDone=new Promise(resolve=>{releaseHeldRoute=resolve;});
  await coldPage.route(heldAtlasPattern,async route=>{
    interceptedAtlasRequest=true;
    try{
      await new Promise(resolve=>setTimeout(resolve,1800));
      await route.continue();
    }catch(_){
      // The browser AbortController is expected to cancel this held request.
    }finally{
      releaseHeldRoute();
    }
  });
  await coldRoot.locator('[data-human-atlas-build-male]').click();
  await coldPage.waitForFunction(rootElement => {
    const status=rootElement?.querySelector('[data-atlas-profile-status]');
    return status?.dataset.state==='running';
  },initialColdRootHandle,{timeout:10000});
  const cancelDeadline=Date.now()+15000;
  while(!interceptedAtlasRequest&&Date.now()<cancelDeadline){
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(interceptedAtlasRequest,true,
    'The cold-start build must reach an actual pinned upstream request before cancellation is tested.');
  const cancelProfileButton=coldRoot.locator('[data-human-atlas-cancel-profile]');
  await cancelProfileButton.waitFor({state:'visible',timeout:5000});
  await cancelProfileButton.click();
  await coldPage.waitForFunction(rootElement => {
    const status=rootElement?.querySelector('[data-atlas-profile-status]');
    return status?.dataset.state==='cancelled';
  },initialColdRootHandle,{timeout:15000});
  const cancelledProfileMessage=await coldRoot.locator('[data-atlas-profile-status]').innerText();
  assert.match(cancelledProfileMessage,/Profilaufbau abgebrochen/);
  assert.doesNotMatch(cancelledProfileMessage,/15\/15 Systeme/,
    'A cancelled cold-start must never report the complete profile.');
  assert.equal(await coldRoot.locator('[data-human-atlas-build-male]').isDisabled(),false,
    'The profile builder must become available again after cancellation.');
  await coldPage.unroute(heldAtlasPattern);
  await heldRouteDone;

  // Disposing the viewer by changing tabs must also invalidate the active
  // builder and abort its pending source request; reopening starts from zero.
  let tabSwitchIntercepted=false;
  let releaseTabRoute;
  const tabRouteDone=new Promise(resolve=>{releaseTabRoute=resolve;});
  await coldPage.route(heldAtlasPattern,async route=>{
    tabSwitchIntercepted=true;
    try{
      await new Promise(resolve=>setTimeout(resolve,1800));
      await route.continue();
    }catch(_){
      // cleanupViewer must abort the outstanding source fetch on tab switch.
    }finally{
      releaseTabRoute();
    }
  });
  await coldRoot.locator('[data-human-atlas-build-male]').click();
  const tabSwitchDeadline=Date.now()+15000;
  while(!tabSwitchIntercepted&&Date.now()<tabSwitchDeadline){
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(tabSwitchIntercepted,true,
    'The viewer-disposal test must start during a real in-flight pinned source request.');
  // The same data attribute is also used by the in-content "open Anatomy"
  // action. Restrict tab switching to the actual tab-strip buttons so the
  // locator remains unique and exercises the intended UI control.
  await coldRoot.locator('button.hdx-tab[data-arzt-tab="overview"]').click();
  const colorfulOverviewCard=coldRoot.locator('.hdx-card').filter({hasText:'Farbige Anatomie'}).last();
  await colorfulOverviewCard.waitFor({state:'visible',timeout:10000});
  const colorfulOverviewText=await colorfulOverviewCard.innerText();
  assert.match(colorfulOverviewText,/Persönliches 2D-Porträt/);
  assert.match(colorfulOverviewText,/getrennten Körper- und Human-Atlas-Quelllayern/);
  const colorfulLaunchButton=coldRoot.locator('button.hdx-btn[data-arzt-tab="anatomy"]');
  assert.equal((await colorfulLaunchButton.innerText()).trim(),'🎨 Farbige Anatomie öffnen');
  await coldRoot.locator('button.hdx-tab[data-arzt-tab="anatomy"]').click();
  await coldRoot.locator('[data-human-atlas-build-male]').waitFor({state:'visible',timeout:15000});
  await coldPage.unroute(heldAtlasPattern);
  await tabRouteDone;
  const reopenedRoot=coldRoot;
  assert.equal(await reopenedRoot.locator('[data-atlas-layer-panel]').isVisible(),false,
    'Reopening after viewer disposal must not retain an incomplete previous assembly.');
  assert.equal(await reopenedRoot.locator('[data-atlas-profile-status]').getAttribute('data-state'),'idle',
    'Reopened viewer must initialize a clean profile-build state.');

  // Wait on the exact reopened app root's mounted canvas. Chromium may
  // expose the canvas in the live DOM before a nested Playwright locator
  // resolves it in this multi-window cold-start sequence.
  const reopenedRootHandle=await reopenedRoot.elementHandle();
  if(!reopenedRootHandle)throw new Error('The reopened Anatomy app root is missing.');
  const coldRootHandle=reopenedRootHandle;
  await coldPage.waitForFunction(root=>{
    const host=root&&root.querySelector('[data-anatomy-view]');
    return !!(root&&root.isConnected&&host&&host.isConnected&&host.querySelector('canvas'));
  },reopenedRootHandle,{timeout:30000});
  assert.equal(await reopenedRoot.evaluate(root=>!!root.querySelector('[data-anatomy-view] canvas')),true,
    'The reopened Anatomy viewer must contain its WebGL canvas before retrying the profile build.');
  console.log('START cold-start Human-Atlas retry: 15 pinned systems / 2,234 meshes.');
  await reopenedRoot.locator('[data-human-atlas-build-male]').click();
  try {
    await coldPage.waitForFunction(rootElement => {
      const status=rootElement?.querySelector('[data-atlas-profile-status]');
      return status && ['complete','failed','cancelled'].includes(status.dataset.state||'');
    },reopenedRootHandle,{timeout:420000});
  } catch(error) {
    const diagnostics=await coldRoot.evaluate(root=>{
      const status=root.querySelector('[data-atlas-profile-status]');
      const progress=root.querySelector('[data-atlas-profile-progress]');
      return {
        state:status?.dataset.state||null,
        statusText:(status?.textContent||'').trim().slice(0,800),
        progressValue:progress?.value??null,
        progressMax:progress?.max??null,
        layerCount:root.dataset.atlasLayerCount||null,
        visibleLayerCount:root.dataset.atlasLayerVisibleCount||null,
        sourceFrameKey:root.dataset.atlasSourceFrameKey||null
      };
    });
    throw new Error('Cold-start Human-Atlas profile retry did not reach a terminal state within 420 seconds. Diagnostics: '+
      JSON.stringify({...diagnostics,requestFailures:requestFailures.slice(-10),pageErrors:errors.slice(-10),consoleErrors:consoleErrors.slice(-10)})+
      '; '+(error?.message||error));
  }
  const coldProfileStatus=coldRoot.locator('[data-atlas-profile-status]');
  assert.equal(await coldProfileStatus.getAttribute('data-state'),'complete',
    'A cold-start retry must load all 15 male systems: '+await coldProfileStatus.innerText());
  assert.match(await coldProfileStatus.innerText(),/15\/15 Systeme/);
  console.log('PASS cold-start Human-Atlas retry: all 15 pinned source systems reached complete.');
  assert.equal(await coldRoot.locator('[data-atlas-profile-progress]').evaluate(el=>el.value),15);
  assert.equal(await coldRoot.getAttribute('data-atlas-layer-count'),'15',
    'The cold-start profile must assemble all 15 source-system layers.');
  assert.equal(await coldRoot.getAttribute('data-atlas-layer-visible-count'),'15',
    'Every cold-start source-system layer must be visible after successful assembly.');
  assert.ok((await coldRoot.getAttribute('data-atlas-source-frame-key'))?.startsWith(
    'male|5bb5713aab18d7fe9380c3339eb09f173491ea06|'),
    'The cold-start profile must retain the exact pinned male source revision.');
  const coldLayerGeometry=await coldRoot.evaluate(element=>
    JSON.parse(element.dataset.atlasLayerGeometryAudit||'{}'));
  const coldExpectedParts={
    arterial:639,cardiac:23,connective:40,digestive:97,endocrine:4,
    integumentary:5,lymphatic:3,muscular:402,nervous:139,
    reproductive:12,respiratory:119,sensory:45,skeletal:296,
    urinary:6,venous:404
  };
  assert.deepEqual(Object.keys(coldLayerGeometry).sort(),Object.keys(coldExpectedParts).sort(),
    'Cold-start must assemble exactly the 15 pinned male manifest systems.');
  for(const [systemId,expectedParts] of Object.entries(coldExpectedParts)){
    assert.equal(coldLayerGeometry[systemId]?.partCount,expectedParts,
      'Cold-start system '+systemId+' must contain every pinned source mesh.');
    assert.deepEqual(coldLayerGeometry[systemId]?.transform?.position,[0,0,0]);
    assert.deepEqual(coldLayerGeometry[systemId]?.transform?.rotation,[0,0,0]);
    assert.deepEqual(coldLayerGeometry[systemId]?.transform?.scale,[1,1,1]);
  }
  assert.equal(Object.values(coldLayerGeometry).reduce((sum,layer)=>sum+layer.partCount,0),2234,
    'Cold-start must include all 2,234 manifest-listed male meshes exactly once.');
  assert.equal(Object.values(coldLayerGeometry).reduce((sum,layer)=>sum+layer.triangleCount,0),2288268,
    'Cold-start layer geometry must preserve the exact 2,288,268 source triangles.');
  assert.ok(Object.values(coldLayerGeometry).reduce((sum,layer)=>sum+layer.vertexCount,0)>1000000,
    'Cold-start layer geometry must expose the decoded source vertex population.');
  // The cold page can contain more than one .hdx-root: the Anatomy launcher
  // window and the dedicated single-model viewer are separate UI instances.
  // Read renderer workload from the exact viewer that received this profile,
  // not document.querySelector()'s first match.
  if(!coldRootHandle)throw new Error('The active cold-start Anatomy viewer root is missing.');
  try{
    await coldPage.waitForFunction(root=>{
      return !!root&&root.isConnected&&Number(root.dataset.atlasRenderCalls)>=2000&&
        Number(root.dataset.atlasRenderTriangles)>=2200000&&
        Number(root.dataset.atlasGpuGeometries)>=2200;
    },coldRootHandle,{timeout:30000});
  }catch(error){
    const diagnostics=await coldRoot.evaluate(root=>({
      connected:root.isConnected,
      renderCalls:root.dataset.atlasRenderCalls??null,
      renderTriangles:root.dataset.atlasRenderTriangles??null,
      gpuGeometries:root.dataset.atlasGpuGeometries??null,
      layerCount:root.dataset.atlasLayerCount??null,
      rootCount:document.querySelectorAll('.hdx-root').length
    }));
    throw new Error('Renderer workload did not reach the verified full-body thresholds on the active viewer: '+JSON.stringify(diagnostics)+'; '+(error?.message||error));
  }
  const renderWorkload=await coldRoot.evaluate(element=>({
    calls:Number(element.dataset.atlasRenderCalls),
    triangles:Number(element.dataset.atlasRenderTriangles),
    geometries:Number(element.dataset.atlasGpuGeometries)
  }));
  assert.ok(renderWorkload.calls>=2000,
    'The browser must actually issue draw calls for the assembled source meshes.');
  assert.ok(renderWorkload.triangles>=2200000,
    'The browser must render the source triangle workload, not only retain metadata.');
  assert.ok(renderWorkload.geometries>=2200,
    'Three.js must retain the assembled source geometries for the live viewer.');
  await coldRoot.locator('[data-atlas-structure-search]').fill('FJ2810');
  assert.equal(await coldRoot.locator('[data-atlas-part-select="FJ2810"]').count(),1,
    'Cold-start assembly must expose the full-body skin source mesh FJ2810.');

  // Switch the same renderer from a completed Human-Atlas assembly to the
  // separate, unregistered four-GLB pelvic source-space inspection mode.
  const pelvicAssetResponses=[];
  coldPage.on('response',response=>{
    const url=response.url();
    if(/\/models\/adult_male\/(left_coxal|right_coxal|sacrum|coccyx)\.glb(?:$|\?)/.test(url)){
      pelvicAssetResponses.push({url,status:response.status()});
    }
  });
  await coldRoot.locator('[data-source-region="adult_male_pelvis"]').click();
  await coldPage.waitForFunction(root=>{
    const text=root?.querySelector('[data-anatomy-status]')?.textContent||'';
    return /Quellraum-Vorschau geladen: 4 originale GLB-Dateien|Quellraum-Prüfung unvollständig/.test(text);
  },coldRootHandle,{timeout:90000});
  const pelvicStatus=await coldRoot.locator('[data-anatomy-status]').innerText();
  assert.match(pelvicStatus,/Quellraum-Vorschau geladen: 4 originale GLB-Dateien/,
    'All four original pelvis GLBs must be loaded together in source coordinates. Status: '+pelvicStatus);
  assert.match(pelvicStatus,/NICHT REGISTRIERT · KEINE ANATOMISCHE FREIGABE/,
    'The visible result must explicitly deny registration and anatomical approval.');
  const pelvicBefore=await coldRoot.evaluate(root=>{
    const host=root.querySelector('[data-anatomy-view]');
    return {
      mode:host?.dataset.haldoSourceMode||null,
      count:host?.dataset.haldoSourcePartCount||null,
      view:host?.dataset.haldoSourceView||null,
      cameraOnly:host?.dataset.haldoCameraOnly||null,
      registration:host?.dataset.haldoSourceRegistrationStatus||null,
      approval:host?.dataset.haldoSourceAnatomicalApproval||null,
      markers:host?.dataset.haldoAnnotationMarkerCount||null,
      transformSnapshot:host?.dataset.haldoSourceTransformSnapshot||'[]',
      atlasLayerHidden:root.querySelector('[data-atlas-layer-panel]')?.hidden??null,
      atlasLayerCount:root.dataset.atlasLayerCount||null
    };
  });
  assert.equal(pelvicBefore.mode,'source-space-region');
  assert.equal(pelvicBefore.count,'4');
  assert.equal(pelvicBefore.view,'camera-fit');
  assert.equal(pelvicBefore.cameraOnly,'true');
  assert.equal(pelvicBefore.registration,'not-registered');
  assert.equal(pelvicBefore.approval,'false');
  assert.equal(pelvicBefore.markers,'0');
  assert.equal(pelvicBefore.atlasLayerHidden,true,
    'The previous Human-Atlas layers must not remain mixed into the separate pelvis source view.');
  assert.equal(pelvicBefore.atlasLayerCount,'0');
  const sourceTransforms=JSON.parse(pelvicBefore.transformSnapshot);
  assert.deepEqual(sourceTransforms.map(item=>item.id),['left_coxal','right_coxal','sacrum','coccyx']);
  const leftCoxal=sourceTransforms.find(item=>item.id==='left_coxal');
  console.log('Pelvis left-coxal loaded source node transforms:',JSON.stringify(leftCoxal?.nodeTransforms||[]));
  assert.ok(leftCoxal?.nodeTransforms?.some(node=>node.sourceNodeIndex===1&&node.sourceNodeName==='Hip bone.r'&&
    node.scale?.[0]===-1&&node.scale?.[1]===1&&node.scale?.[2]===1),
    'The glTF source node index 1 (Hip bone.r) must retain its original mirrored scale in the loaded scene. Observed: '+JSON.stringify(leftCoxal?.nodeTransforms||[]));
  await coldRoot.locator('[data-source-axis="+X"]').click();
  assert.equal(await coldRoot.locator('[data-anatomy-view]').getAttribute('data-haldo-source-view'),'+X');
  assert.equal(await coldRoot.locator('[data-anatomy-view]').getAttribute('data-haldo-camera-only'),'true');
  assert.equal(await coldRoot.locator('[data-anatomy-view]').getAttribute('data-haldo-source-transform-snapshot'),pelvicBefore.transformSnapshot,
    'Changing source-axis camera views must not change any original GLB node transforms.');
  await coldRoot.locator('[data-source-axis="-Z"]').click();
  assert.equal(await coldRoot.locator('[data-anatomy-view]').getAttribute('data-haldo-source-view'),'-Z');
  assert.equal(await coldRoot.locator('[data-anatomy-view]').getAttribute('data-haldo-source-transform-snapshot'),pelvicBefore.transformSnapshot);

  // Save a real isolated source-space preview and machine-readable provenance.
  const previewDirectory=path.join(ROOT,'artifacts','haldo-pelvis-source-preview');
  await fs.mkdir(previewDirectory,{recursive:true});
  const previewImagePath=path.join(previewDirectory,'pelvis-source-space.png');
  const previewEvidencePath=path.join(previewDirectory,'pelvis-source-space-evidence.json');
  await coldRoot.locator('[data-anatomy-view]').screenshot({
    path:previewImagePath,
    animations:'disabled'
  });
  const previewImage=await fs.readFile(previewImagePath);
  assert.deepEqual([...previewImage.subarray(0,8)],[137,80,78,71,13,10,26,10],
    'The isolated pelvis source-space preview must be a real PNG image.');
  const previewEvidence={
    schemaVersion:1,
    title:'HalDo – isolated pelvis GLB source-space preview',
    status:pelvicStatus,
    sourceMode:pelvicBefore.mode,
    sourcePartCount:Number(pelvicBefore.count),
    sourceView:'-Z',
    cameraOnly:true,
    registration:pelvicBefore.registration,
    anatomicalApproval:pelvicBefore.approval==='true',
    annotationMarkerCount:0,
    sourceTransforms:sourceTransforms,
    assets:pelvicAssetResponses.map(response=>({
      path:new URL(response.url).pathname,
      httpStatus:response.status
    }))
  };
  await fs.writeFile(previewEvidencePath,JSON.stringify(previewEvidence,null,2)+'\n','utf8');
  const previewEvidenceStat=await fs.stat(previewEvidencePath);
  assert.ok(previewEvidenceStat.size>0,
    'The isolated pelvis preview JSON evidence must be non-empty before artifact upload.');
  console.log('PASS Isolated pelvis source-space PNG and JSON evidence saved: '+
    previewImage.length+' PNG bytes / '+previewEvidenceStat.size+' JSON bytes.');

  await coldRoot.locator('[data-landmark-toggle]').click();
  await coldRoot.locator('[data-landmark-panel]').waitFor({state:'visible',timeout:10000});
  const enabledLandmarks=await coldRoot.locator('[data-landmark-select] option:not([disabled])').evaluateAll(options=>options.map(option=>option.value));
  assert.deepEqual(enabledLandmarks,['left_asis'],
    'Only the documented left ASIS point may be capture-enabled; all other points/regions stay locked.');
  await coldRoot.locator('[data-landmark-arm]').click();
  const pelvicCanvas=await coldRoot.locator('[data-anatomy-view] canvas').boundingBox();
  assert.ok(pelvicCanvas,'The pelvis inspection must use the existing Anatomy WebGL canvas.');
  // Dispatch a browser MouseEvent on the exact WebGL canvas. The pointer uses
  // the same real viewport coordinates as the canvas hit-test, but avoids
  // unrelated OS-window overlays intercepting a physical page-level click.
  await coldRoot.locator('[data-anatomy-view] canvas').evaluate(canvas=>{
    const rect=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent('click',{
      bubbles:true,cancelable:true,view:window,
      clientX:rect.left+2,clientY:rect.top+2
    }));
  });
  await coldPage.waitForFunction(root=>{
    const message=root?.querySelector('[data-landmark-status]')?.textContent||'';
    return /Kein Mesh an dieser Stelle|Falsches Quell-Mesh/.test(message);
  },coldRootHandle,{timeout:10000});
  assert.equal(await coldRoot.locator('[data-landmark-summary]').innerText(),'0 ungeprüfte Landmarken',
    'A background or wrong-mesh ray must not create a landmark draft.');
  assert.equal(await coldRoot.locator('[data-landmark-export]').isDisabled(),true,
    'A JSON draft export must remain disabled until a real, source-matched ray hit exists.');
  assert.equal(await coldRoot.locator('[data-anatomy-view]').getAttribute('data-haldo-annotation-marker-count'),'0');
  assert.equal(pelvicAssetResponses.length,4,
    'The viewer must request the four root-repository GLB files through the corrected GitHub Pages path resolver: '+JSON.stringify(pelvicAssetResponses));
  assert.ok(pelvicAssetResponses.every(response=>response.status===200),
    'Every pelvis GLB must return HTTP 200: '+JSON.stringify(pelvicAssetResponses));
  console.log('PASS Pelvic source-space browser regression: 4 pinned GLBs load in one identity group; source node transforms survive camera-only axis changes; only left ASIS is armed; background/wrong-mesh raycasts create no points.');

  await coldContext.close();
  console.log('PASS Cold-start one-click profile: cancellation is fail-closed; retry assembles all 15 pinned systems / 2,234 meshes in one fresh browser context.');

  const legacyPage = await browser.newPage({viewport:{width:1440,height:1000}});
  const legacyPageErrors = [];
  legacyPage.on('pageerror', error => legacyPageErrors.push(error.message));
  await legacyPage.goto('http://127.0.0.1:' + address.port + '/anatomie.html', {waitUntil:'domcontentloaded'});
  await legacyPage.waitForFunction(() => location.pathname.endsWith('/index.html') &&
    !!(window.HalDo && window.HalDo.Anatomy3D && typeof window.HalDo.Anatomy3D.open3D === 'function') &&
    !new URLSearchParams(location.search).has('haldoLaunch') &&
    !!document.querySelector('.hsa-root'), null, {timeout:45000});
  const legacyRouteEvidence = await legacyPage.evaluate(() => ({
    pathname:location.pathname,
    legacyViewportCount:document.querySelectorAll('#viewport').length,
    canonicalViewerCount:document.querySelectorAll('.hsa-root').length,
    pelvisSourceControlCount:document.querySelectorAll('.hsa-root [data-hsa-local-pelvis]').length,
    launchParameterConsumed:!new URLSearchParams(location.search).has('haldoLaunch')
  }));
  assert.equal(legacyRouteEvidence.pathname.endsWith('/index.html'),true,
    'The old anatomy URL must resolve into the HalDo main shell: '+JSON.stringify(legacyRouteEvidence));
  assert.equal(legacyRouteEvidence.legacyViewportCount,0,
    'The legacy page must not recreate its retired standalone 3D viewport.');
  assert.ok(legacyRouteEvidence.canonicalViewerCount>0,
    'The compatibility route must open the single canonical Anatomy workspace.');
  assert.equal(legacyRouteEvidence.pelvisSourceControlCount,1,
    'The redirected viewer must expose the current canonical source-space skeleton controls.');
  assert.equal(legacyRouteEvidence.launchParameterConsumed,true,
    'The one-time launch query must be removed after the registered Anatomy app starts.');
  assert.deepEqual(legacyPageErrors,[],'Legacy anatomy route browser errors: '+legacyPageErrors.join(' | '));
  await legacyPage.close();
  console.log('PASS Legacy anatomie.html URL redirects into the one canonical Anatomy workspace; no second viewer is created.');

  assert.deepEqual(errors, [], 'Browser page errors: ' + errors.join(' | '));
  console.log('PASS Canonical app launcher opens the assembled skeleton viewer; the separate single-model viewer remains reachable.');
  console.log('PASS Learning cards remain clearly labelled and link to their mapped Human-Atlas source system.');
  console.log('PASS First local GLB loads and renders in WebGL.');
  console.log('PASS Real Human-Atlas C1 part FJ3176 loads through the adapter into the existing viewer.');
  console.log('PASS Complete male urinary system loads with chunk SHA-256 verification.');
  console.log('PASS Complete male nervous, digestive, respiratory, cardiac and sensory systems load with SHA-256 verification.');
  console.log('PASS Complete male skeletal system loads: 296 structures / 9 verified chunks.');
  console.log('PASS Female-only borrowed, donor-muscle and pregnancy groups remain independently selectable.');
  console.log('PASS Female skeletal system loads: 65 structures / 2 verified chunks.');
  console.log('PASS Female donor-muscle loads separately: 76 structures / 2 verified chunks.');
  console.log('PASS Female borrowed bones load separately: 180 structures / 1 verified chunk.');
  console.log('PASS All 15 male source systems load independently with pinned manifest counts and SHA-256 verification.');
  console.log('PASS All 18 female reference groups load independently with pinned manifest counts and SHA-256 verification.');
  console.log('PASS Human-Atlas structures can be searched by source ID, selected, isolated and restored.');
  console.log('PASS FMA concept detail lists every manifest-linked mesh, identifies loaded-system membership and supports concept-name search.');
  console.log('PASS Organ cards map to pinned FMA/HRA concepts; the real 83-mesh heart loads across four source systems.');
  console.log('PASS Both lungs load 280 unique meshes across three source systems and four SHA-256-verified chunks.');
  console.log('PASS Stomach/small/large intestine load 64 unique meshes; shared FJ2599 is deduplicated and rendered once.');
  console.log('PASS Brain, liver and kidney concepts load source-backed meshes with edition provenance, SHA-256 verification and interaction checks.');
  console.log('PASS Female pregnancy reference group loads with SHA-256 verification.');
  console.log('PASS Selecting a second local GLB replaces the active model.');
  console.log('PASS Invalid local GLB is rejected visibly; valid GLB reload recovers the viewer.');
  console.log('PASS No uncaught browser page errors.');
  console.log('HalDo 3D Anatomy browser: 34/34 checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

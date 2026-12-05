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
const PREVIEW_DIR = path.join(ROOT,'artifacts','haldo-pelvis-source-preview');
const previewScreenshots = [];
await fs.mkdir(PREVIEW_DIR,{recursive:true});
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
      appWindows:[...document.querySelectorAll('.window')].map((node) => ({title:node.querySelector('.win-title')?.textContent || '',text:node.innerText.slice(0,180)})),
      launchHead:String(window.HalDo.Launch).slice(0,260)
    }));
    console.log('DEBUG Anatomy launch failure: ' + JSON.stringify(diagnostics));
    if (consoleErrors.length) console.log('DEBUG browser console errors: ' + JSON.stringify(consoleErrors.slice(-12)));
    throw error;
  }
  await root.locator('.hdx-banner strong').filter({hasText:'HalDo 3D Anatomie Pro Max'}).waitFor({state:'visible',timeout:10000});
  const inventoryBadge = root.locator('.hdx-banner .hdx-status').first();
  assert.match(await inventoryBadge.innerText(), /Teilansicht · 11 Knochenmodelle/,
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
  assert.ok(await selector.locator('option').count() >= 8, 'The model selector should expose the local anatomy model catalog');
  const status = root.locator('[data-anatomy-status]');
  await status.waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /3D-Modell sichtbar und interaktiv geladen|Modell konnte nicht geladen werden|Three\.js wurde nicht geladen|Zeitüberschreitung/.test(el.textContent || '');
  }, null, {timeout:60000});
  const statusText = await status.innerText();
  assert.match(statusText, /3D-Modell sichtbar und interaktiv geladen/, 'The local GLB model must load and render. Viewer status: ' + statusText);
  assert.ok(await root.locator('[data-anatomy-view] canvas').count() >= 1, 'A WebGL canvas must be present in the 3D viewer');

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

  // Inspect the four actual adult-male pelvis GLBs together without altering their source transforms.
  const sourceRegionButton = root.locator('[data-source-region="adult_male_pelvis"]');
  await sourceRegionButton.waitFor({state:'visible',timeout:10000});
  await sourceRegionButton.click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.hdx-root [data-anatomy-status]');
    return el && /Quellraum-Vorschau geladen: 4 originale GLB-Dateien/.test(el.textContent || '');
  }, null, {timeout:60000});
  const regionStatus = await status.innerText();
  assert.match(regionStatus, /NICHT REGISTRIERT · KEINE ANATOMISCHE FREIGABE/,
    'The source-space view must never imply anatomical registration or approval');
  const anatomyHost = root.locator('[data-anatomy-view]');
  assert.equal(await anatomyHost.getAttribute('data-haldo-source-mode'),'source-space-region',
    'The viewer must identify the source-space inspection mode');
  assert.equal(await anatomyHost.getAttribute('data-haldo-source-part-count'),'4',
    'The source-space inspection must load exactly four declared source files');
  assert.match(await root.locator('[data-model-info]').innerText(), /Landmarken, Gelenkflächen und Artikulation sind noch nicht geprüft/,
    'The inspection must disclose the outstanding anatomical checks');
  const sourceAxisButtons=root.locator('[data-source-axis]');
  assert.equal(await sourceAxisButtons.count(),6,'Exactly six mathematical source-axis views must be available');

  // Suppress only transient DOM notifications/status labels in these screenshots.
  // This is a test-page stylesheet; it does not alter the HalDo app source or GLB scene.
  await page.addStyleTag({content:'#toasts,.hdx-anatomy-status{visibility:hidden!important;}'});

  // Capture an isolated, downloadable visual preview from the actual loaded GLB meshes.
  // This is a browser screenshot only: no landmark is clicked and no coordinates are created.
  const sourceViewEvidence = async (label,expectedAxis) => {
    const sourceView = await anatomyHost.getAttribute('data-haldo-source-view');
    const cameraOnly = await anatomyHost.getAttribute('data-haldo-camera-only');
    const partCount = await anatomyHost.getAttribute('data-haldo-source-part-count');
    const markerCount = await anatomyHost.getAttribute('data-haldo-annotation-marker-count');
    assert.equal(sourceView,expectedAxis,'Preview screenshot must match the selected source view');
    assert.equal(cameraOnly,'true','Preview screenshot must be a camera-only view');
    assert.equal(partCount,'4','Preview screenshot must show all four original GLB sources');
    assert.equal(markerCount,'0','Preview screenshots must not contain a prefilled landmark marker');
    const fileName='pelvis-source-'+label+'.png';
    await page.waitForTimeout(180);
    await anatomyHost.locator('canvas').screenshot({path:path.join(PREVIEW_DIR,fileName),timeout:20000});
    previewScreenshots.push({
      file:fileName,
      sourceView,
      cameraOnly:true,
      sourcePartCount:Number(partCount),
      annotationMarkerCount:Number(markerCount)
    });
  };

  await sourceViewEvidence('camera-fit','camera-fit');
  for(const axis of ['+X','-X','+Y','-Y','+Z','-Z']){
    const axisButton=root.locator('[data-source-axis="'+axis+'"]');
    assert.equal(await axisButton.isEnabled(),true,'Source-axis view '+axis+' must be enabled after source meshes load');
    await axisButton.click();
    assert.equal(await anatomyHost.getAttribute('data-haldo-source-view'),axis,
      'The selected source-axis view must be recorded as '+axis);
    assert.equal(await anatomyHost.getAttribute('data-haldo-camera-only'),'true',
      'A source-axis view must disclose camera-only operation');
    assert.ok((await status.textContent()).includes('Quellachse '+axis),
      'The status must identify the active mathematical source axis');
    await page.waitForTimeout(150);
    const safeAxisName=axis.replace('+','plus').replace('-','minus').toLowerCase();
    await sourceViewEvidence('axis-'+safeAxisName,axis);
  }
  assert.equal(await anatomyHost.getAttribute('data-haldo-annotation-marker-count'),'0',
    'No annotation marker or landmark point may be prefilled by the viewer');

  const previewManifest={
    schemaVersion:1,
    previewOnly:true,
    generatedAt:new Date().toISOString(),
    repository:'haldoaios-Official/HalDo',
    branch:process.env.GITHUB_REF_NAME||'anatomy/pelvis-source-space-inspector',
    commit:process.env.GITHUB_SHA||null,
    profileId:'adult_male',
    regionId:'adult_male_pelvis',
    loadedOriginalSourceCount:Number(await anatomyHost.getAttribute('data-haldo-source-part-count')),
    cameraOnly:true,
    annotationMarkerCount:Number(await anatomyHost.getAttribute('data-haldo-annotation-marker-count')),
    noLandmarkClickPerformed:true,
    noCoordinatesCreated:true,
    transientUiOverlaysHiddenForPreview:true,
    registrationStatus:'not-registered',
    anatomicalApproval:false,
    screenshots:previewScreenshots
  };
  assert.equal(previewManifest.screenshots.length,7,
    'The preview artifact must contain the overall view and all six source-axis views');
  await fs.writeFile(path.join(PREVIEW_DIR,'preview-manifest.json'),
    JSON.stringify(previewManifest,null,2)+'\n',{flag:'w'});
  assert.equal(previewManifest.noCoordinatesCreated,true,
    'The isolated preview must never create synthetic coordinates');

  const axisLabels={
    'camera-fit':'Gesamte Quellraumansicht',
    '+X':'Quellachse +X',
    '-X':'Quellachse -X',
    '+Y':'Quellachse +Y',
    '-Y':'Quellachse -Y',
    '+Z':'Quellachse +Z',
    '-Z':'Quellachse -Z'
  };
  const galleryCards=previewScreenshots.map(item=>{
    const label=axisLabels[item.sourceView]||item.sourceView;
    return '<figure><img src="'+item.file+'" alt="'+label+' – vier originale Becken-GLBs"><figcaption><strong>'+label+'</strong><span>4 Original-GLBs · Kameraansicht · 0 Landmarkenmarker</span></figcaption></figure>';
  }).join('\\n');
  const galleryHtml='<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HalDo · Becken-Quellraum-Vorschau</title><style>:root{color-scheme:dark;font-family:system-ui,sans-serif;background:#10131a;color:#f4f6fb}*{box-sizing:border-box}body{margin:0;padding:28px;max-width:1600px;margin-inline:auto}header{margin-bottom:24px}h1{font-size:clamp(24px,4vw,36px);margin:0 0 8px}p{color:#b8c2d4;line-height:1.55}.warning{border:1px solid #986d36;border-radius:12px;padding:14px 16px;background:#2a2117;margin:18px 0 26px}.warning strong{color:#ffcf83}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:18px}figure{margin:0;border:1px solid #30394a;border-radius:14px;overflow:hidden;background:#171c26}figure img{display:block;width:100%;height:auto;background:#0b0e13}figcaption{padding:12px 14px;display:grid;gap:4px}figcaption span{font-size:13px;color:#b8c2d4}code{color:#e3c18e}</style></head><body><header><h1>HalDo · Becken-Quellraum-Vorschau</h1><p>Isolierte Browser-Screenshots aus dem Draft-Zweig. Vier lokale Original-GLB-Dateien werden gemeinsam angezeigt; die Vorschau verändert nur die Kameraansicht.</p></header><section class="warning"><strong>Prüfgrenze:</strong> Kein Landmarken-Klick, keine erzeugten Koordinaten, keine Registrierung und keine anatomische Freigabe. Die Datei <code>left_coxal.glb</code> ist spiegelbildlich vom rechten Hüftbein abgeleitet und kein unabhängig beobachtetes linkes Präparat. Die Achsenbezeichnungen sind mathematische GLB-Quellachsen, keine anatomischen Richtungsangaben.</section><main class="grid">'+galleryCards+'</main><p>Technische Metadaten: <code>preview-manifest.json</code>. Diese Galerie ist eine Sichtprüfungshilfe und kein anatomischer Befund.</p></body></html>';
  await fs.writeFile(path.join(PREVIEW_DIR,'index.html'),galleryHtml,{flag:'w'});
  await root.locator('[data-model-reset]').click();
  assert.equal(await anatomyHost.getAttribute('data-haldo-source-view'),'camera-fit',
    'Camera reset must restore the camera-only overall source view');

  // The tool may prepare an unreviewed candidate capture, but it must not invent points.
  await root.locator('[data-landmark-toggle]').click();
  const landmarkPanel = root.locator('[data-landmark-panel]');
  await landmarkPanel.waitFor({state:'visible',timeout:10000});
  const landmarkSelect = root.locator('[data-landmark-select]');
  assert.equal(await landmarkSelect.locator('option').count(),10,
    'All declared point and region candidates must remain visible for planning');
  assert.equal(await landmarkSelect.locator('option:disabled').count(),9,
    'Only the left ASIS is enabled; right ASIS, PSIS and surface regions remain queued');
  assert.equal(await landmarkSelect.locator('option:not(:disabled)').count(),1,
    'The active work step must expose only the left ASIS for manual capture');
  await landmarkSelect.selectOption('left_asis');
  assert.match(await root.locator('[data-landmark-definition]').innerText(),/FAA AM-82-09.*vorderen Rand des Darmbeinkamms.*vertikale Messplatte/,
    'The active left ASIS must display the human osteometric definition');
  assert.match(await root.locator('[data-landmark-source-warning]').innerText(),/spiegelbildlich vom rechten Hüftbein abgeleitet/,
    'The mirror-derived left-source limitation must be visible to the operator');
  await root.locator('[data-landmark-arm]').click();
  assert.match(await root.locator('[data-landmark-status]').innerText(), /Erfassung scharfgestellt/,
    'A manual source-mesh capture must require an explicit arm action');
  assert.equal(await root.locator('[data-landmark-export]').isDisabled(),true,
    'No landmark draft may be exported before a real surface point has been captured');
  assert.match(await root.locator('[data-landmark-summary]').innerText(), /0 ungeprüfte Landmarken/,
    'No synthetic or pre-filled landmark coordinates may appear');

  assert.equal(await anatomyHost.getAttribute('data-haldo-source-mode'),'source-space-region',
    'Camera reset must not switch the source-space view into a per-model transform path');

  // Returning to a single GLB uses the existing preview path only.
  await root.locator('[data-model-load]').click();
  await page.waitForFunction((expectedPath) => {
    const info = document.querySelector('.hdx-root [data-model-info]');
    const state = document.querySelector('.hdx-root [data-anatomy-status]');
    return info && info.textContent.includes('Geladen: ' + expectedPath) &&
      state && /3D-Modell sichtbar und interaktiv geladen/.test(state.textContent || '');
  }, firstModelPath, {timeout:30000});
  assert.equal(await anatomyHost.getAttribute('data-haldo-source-mode'),'single-model',
    'Selecting a single model must return to the explicitly separate single-model preview mode');
  assert.deepEqual(errors, [], 'Browser page errors: ' + errors.join(' | '));
  console.log('PASS App launcher opens HalDo 3D Anatomie Pro Max directly.');
  console.log('PASS App discloses partial model coverage and text-only organ cards.');
  console.log('PASS First local GLB loads and renders in WebGL.');
  console.log('PASS Selecting a second local GLB replaces the active model.');
  console.log('PASS Invalid local GLB is rejected visibly; valid GLB reload recovers the viewer.');
  console.log('PASS No uncaught browser page errors.');
  console.log('HalDo 3D Anatomy browser: 8/8 checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

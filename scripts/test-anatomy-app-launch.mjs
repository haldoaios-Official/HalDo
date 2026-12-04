import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const anatomyRuntime = read('HalDo/apps/anatomy/haldo-anatomy.js');
assert.ok(html.includes('<meta name="mobile-web-app-capable" content="yes">'), 'Modern mobile web app capability meta must be present');

const runtimeScript = '<script id="haldo-v151-stabilization-runtime" src="./HalDo/apps/anatomy/haldo-anatomy.js"></script>';
assert.equal(html.split(runtimeScript).length - 1, 1, 'The main shell must load the canonical anatomy runtime exactly once');
assert.ok(!html.includes('H.Anatomy3D=(function(){'), 'The main shell must not retain an inline second Anatomy3D implementation');
assert.equal((anatomyRuntime.match(/H\.Anatomy3D\s*=/g) || []).length, 1, 'Only one canonical Anatomy3D implementation may be assigned');
assert.equal((anatomyRuntime.match(/H\.Anatomy3D\s*=\s*\(function\s*\(/g) || []).length, 1, 'The extracted Anatomy3D module must remain unique');
const legacyOpen = "H.ArztbuchLegacyOpen = H.Arztbuch && typeof H.Arztbuch.open === 'function'";
assert.ok(html.includes(legacyOpen), 'The legacy Arztbuch handoff remains in the preceding main-shell runtime');
assert.ok(html.indexOf(legacyOpen) < html.indexOf(runtimeScript), 'The legacy Arztbuch handoff must be established before the external anatomy runtime loads');
assert.ok(anatomyRuntime.includes("if(b.hasAttribute('data-legacy-arztbuch')&&H.ArztbuchLegacyOpen)"), 'The anatomy runtime must preserve the existing legacy Arztbuch action hook');
assert.ok(!html.includes('type="module" src="./HalDo/apps/anatomy/haldo-anatomy.js"'), 'The shared runtime must remain a parser-ordered classic script');
const moduleStart = anatomyRuntime.indexOf('H.Anatomy3D=(function(){');
assert.ok(moduleStart >= 0, 'Stabilized Anatomy3D module must exist in its canonical app file');
const moduleEnd = anatomyRuntime.indexOf('})();', moduleStart);
assert.ok(moduleEnd > moduleStart, 'Anatomy3D module must close');
const anatomy = anatomyRuntime.slice(moduleStart, moduleEnd);

assert.ok(anatomy.includes("function open(initialTab='overview')"), 'Existing Arztbuch open() must keep its overview default');
assert.ok(anatomy.includes("function open3D(){open('anatomy');}"), 'Dedicated app entry must open the 3D tab directly');
assert.ok(anatomy.includes("const appTitle=tab==='anatomy'?'HalDo 3D Anatomie Pro Max':'HalDo Arztbuch Pro Max';"), 'Viewer banner must use the dedicated anatomy product identity when launched as the app');
assert.ok(anatomy.includes('Teilansicht · ${modelPaths.length} Knochenmodelle'), 'The app must disclose the limited current model selection instead of claiming full readiness');
assert.ok(anatomy.includes('Ausgewählte Einzelmodelle aus Schädel und Wirbelsäule. Keine vollständige Ganzkörper-, Organ- oder Weichteilanatomie.'), 'The current anatomy content boundary must be visible in the model view');
assert.ok(anatomy.includes('Lerntexte, keine 3D-Organmodelle.'), 'Organ learning cards must not be presented as 3D models');
assert.ok(anatomy.includes("let tab=initialTab==='anatomy'?'anatomy':'overview',viewer=null;"), 'Initial tab must be applied before first render');
assert.ok(anatomy.includes('return {open,open3D,modelPaths};'), 'Both Arztbuch and dedicated app entry points must be exported');
assert.ok(anatomyRuntime.includes('H.Arztbuch.open=H.Anatomy3D.open;'), 'Existing Arztbuch compatibility entry point must remain intact in the extracted runtime');
assert.ok(html.includes("['3D Anatomie Pro Max','🦴']"), 'App tile must use the requested product name');
assert.ok(html.includes("{id:'anatomy', n:'HalDo 3D Anatomie Pro Max', i:'🦴'}"), 'Dedicated 3D Anatomy must be registered as a live app');
assert.ok(html.includes("'anatomy': () => (HalDo.Anatomy3D && typeof HalDo.Anatomy3D.open3D === 'function' ? HalDo.Anatomy3D.open3D() : HalDo.Anatomy.open()),"), 'App launcher must prefer the dedicated 3D viewer and retain legacy fallback');
assert.ok(html.includes("'anatomy': () => HalDo.Anatomy3D.open3D()"), 'The v135 dispatcher must prefer the real 3D viewer over the generic factory fallback');
assert.ok(html.includes('haldo-anatomy-final-launch-route'), 'Final app dispatcher must protect the Anatomy route from later generic launch wrappers');
assert.ok(anatomyRuntime.includes('data-torso-skeleton-load'), 'The dedicated anatomy app must expose the combined spine-plus-thorax assembly action');
assert.ok(anatomyRuntime.includes('async function loadTorsoSkeleton()'), 'The combined torso assembly must have a real GLB-loading implementation');
assert.ok(anatomyRuntime.includes("if(b.hasAttribute('data-torso-skeleton-load')){loadTorsoSkeleton();return;}"), 'The combined torso action must be wired to the real loader');
assert.ok(anatomyRuntime.includes('geometryStats.meshCount!==52||geometryStats.vertexCount!==47037||geometryStats.triangleCount!==71526'), 'The combined torso loader must reject missing or extra mesh geometry instead of claiming success');
assert.ok(anatomyRuntime.includes("const specs=[...spineSegmentModels,...thoraxModels]"), 'The combined torso must use the canonical spine and thorax source catalogs');
assert.ok(anatomyRuntime.includes('Der Schädel bleibt vorerst separat'), 'The separate skull coordinate frame must be disclosed rather than joined with an invented offset');
assert.ok(html.includes("renderer.domElement.addEventListener('pointerdown', e => {"), 'Cosmos sun interaction must be scoped to its own canvas, never to global window pointer events');
assert.ok(!html.includes("window.addEventListener('pointerdown', e => {\n      const r = renderer.domElement.getBoundingClientRect();"), 'Clicks inside other apps must not open the Cosmos sun chat');

const modelPaths = [...anatomy.matchAll(/'(models\/[^']+\.glb)'/g)].map((match) => match[1]);
assert.ok(modelPaths.length >= 8, 'Anatomy model catalog must not silently disappear');
for (const path of modelPaths) {
  assert.ok(existsSync(new URL(path, root)), 'Missing local anatomy model: ' + path);
}

const legacyAnatomy = read('anatomie.html');
assert.ok(legacyAnatomy.includes('MODEL_URL'), 'Standalone anatomy page remains present; this launcher fix must not delete it');
assert.ok(legacyAnatomy.includes('<title>HalDo 3D Anatomie Pro Max – HalDo AI OS</title>'), 'Standalone page title must use the product name');

console.log('HalDo dedicated 3D Anatomy launcher contract: PASS (' + modelPaths.length + ' local GLB paths)');

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const manifest = JSON.parse(read('visual-assets.json'));
const html = read('index.html');

assert.equal(manifest.product, 'HalDo AI OS Pro Max Professional');
assert.equal(manifest.policy.preserveOriginalPortrait, true);
assert.equal(manifest.policy.portraitAsset, 'logo.png');
assert.equal(manifest.policy.neverReplacePortraitWithGeneratedAvatar, true);

for (const asset of manifest.assets) {
  assert.ok(existsSync(new URL(asset.path, root)), `Missing tracked visual asset: ${asset.path}`);
  assert.equal(asset.status, 'verified-in-repository');
  assert.ok(asset.alt && asset.alt.trim(), `Missing alt text: ${asset.id}`);
}

const portrait = manifest.assets.find((asset) => asset.id === 'haldo-brand-portrait');
assert.ok(portrait, 'Original HalDo brand portrait must be catalogued');
assert.equal(portrait.path, 'logo.png');
assert.equal(portrait.preserveOriginal, true);
assert.match(html, /logo\.png/, 'Main experience must continue referencing the original portrait');

assert.ok(manifest.assets.some((asset) => asset.id === 'haldo-cyborg-visual'));
assert.ok(manifest.assets.some((asset) => asset.id === 'haldo-earth-visual'));
assert.equal(manifest.motionDesign.reducedMotionRequired, true);

for (const path of [
  'js/haldo-welcome-motion.js',
  'js/haldo-angel-emblem.js'
]) {
  assert.ok(existsSync(new URL(path, root)), `Missing motion module: ${path}`);
}


const visualModule = read('js/haldo-visual-experience.js');
assert.ok(html.includes('js/haldo-visual-experience.js'));
assert.ok(visualModule.includes("querySelector('#logo-btn')"));
assert.ok(visualModule.includes("img.src = 'logo.png'"));
assert.ok(visualModule.includes('data-visual-choice'));
assert.ok(visualModule.includes('visual-experience'));
assert.ok(visualModule.includes('cyborg.png'));
assert.ok(visualModule.includes('earth.png'));
assert.ok(visualModule.includes('prefers-reduced-motion'));
new Script(visualModule, { filename: 'js/haldo-visual-experience.js' });


const browserStart = html.lastIndexOf('HalDo.AppBrowser = (() => {');
const browserEnd = html.indexOf('return { open, openCategory };', browserStart);
assert.ok(browserStart >= 0 && browserEnd > browserStart, 'Active App Browser block must be found');
const activeBrowser = html.slice(browserStart, browserEnd);
assert.ok(activeBrowser.includes('featured.map(a =>'), 'App Browser must render every registered app');
assert.ok(!activeBrowser.includes('featured.slice(0, 20)'), 'App Browser must not silently hide apps after the first 20');
assert.ok(activeBrowser.includes('Alle registrierten Apps (${featured.length})'), 'App Browser must show the live registered-app count');


const categoryStart = activeBrowser.indexOf('const openCategory = (key, cat) => {');
const categoryEnd = activeBrowser.indexOf('const open = () => {', categoryStart);
assert.ok(categoryStart >= 0 && categoryEnd > categoryStart, 'A–Z category renderer must be found');
const categoryRenderer = activeBrowser.slice(categoryStart, categoryEnd);
assert.ok(categoryRenderer.includes('HalDo.Master.getCategoryApps(key)'), 'A–Z categories must use the live registry mapping');
assert.ok(categoryRenderer.includes('HalDo.Launch(app)'), 'Registered category apps must use the real app launcher');
assert.ok(categoryRenderer.includes('plannedSlots'), 'Unregistered planned slots must be identified separately');
assert.ok(!activeBrowser.includes('CAT_APPS'), 'Static sample category catalog must not override the live registry');
assert.ok(!categoryRenderer.includes('data-open-app'), 'Category examples must not open fake generic splash cards');
assert.ok(categoryRenderer.includes("role=\"button\" tabindex=\"0\""), 'Category app tiles must support keyboard navigation');


const anatomyLauncher = read('js/haldo-anatomy-integration.js');
const anatomyPage = read('anatomie.html');
assert.ok(html.includes("id:'anatomy', n:'HalDo 3D Anatomie Pro Max'"), '3D anatomy must have a named registry entry');
assert.ok(html.includes('js/haldo-anatomy-integration.js'), '3D anatomy launcher must load in the OS');
assert.ok(anatomyLauncher.includes('H.Anatomy3D = app'));
assert.ok(anatomyLauncher.includes("entry.id === 'anatomy'"));
assert.ok(anatomyLauncher.includes('src="anatomie.html"'));
assert.ok(anatomyLauncher.includes('H.Win.open'));
new Script(anatomyLauncher, { filename: 'js/haldo-anatomy-integration.js' });
assert.ok(anatomyPage.includes('id="load-retry"'), '3D viewer must expose a retry control');
assert.ok(anatomyPage.includes('function loadModel()'));
assert.ok(anatomyPage.includes('retryButton.addEventListener'), 'Retry control must be connected');
assert.ok(anatomyPage.includes('gltfLoader.load('), 'Viewer must retain its GLTF model loader');
assert.ok(anatomyPage.includes('MODEL_URL'), 'Viewer model source must remain explicit');


const systemCenter = read('js/haldo-system-center.js');
assert.ok(html.includes("id:'system-center', n:'HalDo System Center Pro'"), 'System Center must be named in the main registry');
assert.ok(html.includes("S:['settings','app-registry','system-center'"), 'System Center must be assigned to the System A–Z category');
assert.ok(html.includes('js/haldo-system-center.js'), 'System Center module must load in the main OS');
assert.ok(html.includes("if (key === 'system') return HalDo.SystemCenter && HalDo.SystemCenter.open ? HalDo.SystemCenter.open() : HalDo.Settings.open();"), 'Sidebar System entry must open System Center');
assert.ok(systemCenter.includes('H.SystemCenter = app'));
assert.ok(systemCenter.includes('H.Registry.getFeatured()'));
assert.ok(systemCenter.includes('H.Master.getCategoryApps(key)'));
assert.ok(systemCenter.includes('getDiagnostics'));
assert.ok(systemCenter.includes('Generische Basis-App'));
assert.ok(systemCenter.includes('Prüfung offen'));
assert.ok(!systemCenter.includes('HalDo.Runtime'), 'New System Center must not depend on the legacy Runtime contract');
new Script(systemCenter, { filename: 'js/haldo-system-center.js' });

console.log('HalDo system and visual integration contract: PASS');

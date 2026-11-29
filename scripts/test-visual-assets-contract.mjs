import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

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

console.log('HalDo visual asset integrity contract: PASS');

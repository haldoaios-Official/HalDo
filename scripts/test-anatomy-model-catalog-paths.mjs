import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const exists = (path) => existsSync(new URL(path, root));
const files = (path) => readdirSync(new URL(path, root));
const stat = (path) => statSync(new URL(path, root));

const canonicalModules = [
  'models/base-bones.js',
  'models/catalog.js',
  'models/custom-loader.js',
  'models/extended-bones.js',
  'models/loader.js',
  'models/package.js',
  'models/procedural.js'
];
for (const path of canonicalModules) {
  assert.ok(exists(path), 'Canonical anatomy module must exist: ' + path);
}

const removedRootMirrors = [
  'base-bones.js',
  'catalog.js',
  'custom-loader.js',
  'extended-bones.js',
  'loader.js',
  'package.js',
  'procedural.js'
];
for (const path of removedRootMirrors) {
  assert.ok(!exists(path), 'Duplicate root anatomy module must not return: ' + path);
}

const catalog = read('models/catalog.js');
assert.ok(catalog.includes("adult_male: { label: 'Erwachsener Mann', root: './models/adult_male'"),
  'Male profile must point to the existing male asset folder');
assert.ok(catalog.includes("adult_female: { label: 'Erwachsene Frau', root: './models/adult_male/adult_female'"),
  'Female profile must point to the verified nested folder');
assert.ok(catalog.includes("infant: { label: 'Säugling', root: './models/infant', status: 'schematic'"),
  'Infant profile must remain explicitly schematic');
assert.ok(catalog.includes("neonate: { label: 'Neugeborenes', root: './models/neonate', status: 'schematic'"),
  'Neonate profile must remain explicitly schematic');

const loader = read('models/loader.js');
assert.ok(loader.includes("import { validateModelManifest, validateModelSourceRegistry } from './package.js';"),
  'Canonical loader must use the model package contract');
assert.ok(loader.includes("import { modelPath } from './catalog.js';"),
  'Canonical loader must use the single model catalog');
assert.ok(loader.includes('options.url || modelPath(profileId, boneId)'),
  'Profile URLs must be resolved from the catalog');
assert.ok(!loader.includes('`./models/${profileId}/${boneId}.glb`'),
  'Duplicate URL construction must be removed');

const viewerModelPaths = [
  'models/adult_male/adult_female/skull.glb',
  'models/adult_male/adult_female/c1_atlas.glb',
  'models/adult_male/adult_female/c2.glb',
  'models/adult_male/adult_female/c3.glb',
  'models/adult_male/adult_female/c4.glb',
  'models/adult_male/adult_female/c5.glb',
  'models/adult_male/adult_female/c6.glb',
  'models/adult_male/adult_female/c7.glb',
  'models/adult_male/adult_female/coccyx.glb',
  'models/adult_male/c1_atlas.glb',
  'models/adult_male/c2.glb',
  'models/adult_male/c3.glb',
  'models/adult_male/c4.glb',
  'models/adult_male/c5.glb',
  'models/adult_male/c6.glb',
  'models/adult_male/c7.glb',
  'models/adult_male/t1.glb',
  'models/adult_male/t2.glb',
  'models/adult_male/t3.glb',
  'models/adult_male/t4.glb',
  'models/adult_male/t5.glb',
  'models/adult_male/t6.glb',
  'models/adult_male/t7.glb',
  'models/adult_male/t8.glb',
  'models/adult_male/t9.glb',
  'models/adult_male/t10.glb',
  'models/adult_male/t11.glb',
  'models/adult_male/t12.glb',
  'models/adult_male/l1.glb',
  'models/adult_male/l2.glb',
  'models/adult_male/l3.glb',
  'models/adult_male/l4.glb',
  'models/adult_male/l5.glb',
  'models/adult_male/sacrum.glb',
  'models/adult_male/coccyx.glb'
];
for (const path of viewerModelPaths) {
  assert.ok(exists(path), 'Every model shown in the viewer selector must exist locally: ' + path);
}

assert.ok(exists('models/adult_male/c1_atlas.glb'), 'Male atlas vertebra model must exist');
assert.ok(exists('models/adult_male/adult_female/c1_atlas.glb'), 'Female atlas vertebra model must exist');
assert.ok(!exists('models/adult_female'), 'There must not be a fabricated top-level female folder');
assert.ok(!exists('models/infant'), 'No infant model directory may be invented');
assert.ok(!exists('models/neonate'), 'No neonatal model directory may be invented');
assert.ok(stat('models/adult_male/adult_female/baby.glb').isDirectory(),
  'baby.glb is currently a directory of separate bone parts, not a single infant body GLB');
assert.ok(exists('models/adult_male/adult_female/baby.glb/skull.glb'),
  'The nested baby bone set must remain addressable as a folder of parts');

for (const profile of ['models/adult_male', 'models/adult_male/adult_female']) {
  const count = files(profile).filter(name => name.toLowerCase().endsWith('.glb')).length;
  assert.ok(count >= 179, profile + ': expected individual bone set should remain present');
}

const indexHtml = read('index.html');
const anatomyRuntime = read('HalDo/apps/anatomy/haldo-anatomy.js');
const runtimeScript = '<script id="haldo-v151-stabilization-runtime" src="./HalDo/apps/anatomy/haldo-anatomy.js"></script>';
assert.equal(indexHtml.split(runtimeScript).length - 1, 1, 'The main shell must load the extracted Anatomy runtime exactly once');
assert.ok(!indexHtml.includes('H.Anatomy3D=(function(){'), 'The main shell must not contain a second inline Anatomy implementation');
assert.equal((anatomyRuntime.match(/H\.Anatomy3D\s*=\s*\(function\s*\(/g) || []).length, 1, 'The extracted app file must contain the single canonical Anatomy implementation');
assert.ok(anatomyRuntime.includes('H.Arztbuch.open=H.Anatomy3D.open;'), 'The Arztbuch compatibility entry point must remain preserved in the shared runtime');
assert.ok(!indexHtml.includes('models/loader.js'), 'The dormant package loader must not be presented as an active main-shell integration');
assert.ok(!exists('models/manifest.json') && !exists('models/sources.json'),
  'Model package readiness must remain unclaimed until manifest and source registry are both supplied');

console.log('HalDo anatomy model path contract: PASS');
console.log('One canonical helper set remains under models/. The loader is not yet a complete main-shell integration: manifest/source registry are still absent.');
console.log('Existing male and female files remain individual GLB parts; no full-body, soft-tissue, organ, infant or neonatal coverage is certified.');

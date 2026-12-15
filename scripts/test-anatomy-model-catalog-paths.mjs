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
assert.ok(catalog.includes("adult_male: Object.freeze({"),
  'Male bone reference profile must remain explicit and immutable');
assert.ok(catalog.includes("adult_female: Object.freeze({"),
  'Female-adapted bone profile must remain explicit and immutable');
assert.ok(catalog.includes("label: 'Weiblich bezeichnetes, visuell aus adult_male adaptiertes Knochenprofil (nicht unabhängig validiert)'"),
  'The nested female asset folder must expose its male-derived visual-adaptation provenance and must not be marketed as independently validated');
assert.ok(catalog.includes('59/179 Welt-Geometrien identisch und 120/179 durch gespeicherte Node-Transformationen verändert'),
  'The female profile must disclose the decoded cross-profile world-geometry comparison.');
assert.ok(catalog.includes('für 178/178 Dateien dieselbe lokale Vertex-Punktwolke'),
  'The unavailable neonatal profile must disclose the adult-male-derived local geometry result.');
assert.ok(catalog.includes('separate weibliche Rig-Körper bleibt unregistriert'),
  'The separate female body rig must not be presented as registered to the local bone parts.');
assert.ok(catalog.includes("root: null") && catalog.includes("status: 'not_provided'") && catalog.includes("available: false"),
  'Infant and neonatal profiles must not point at non-existing directories or appear available');
assert.ok(catalog.includes('Unbekanntes HalDo-Anatomieprofil'),
  'Unknown profile IDs must fail instead of silently falling back to the male profile');
assert.ok(catalog.includes('besitzt keine verfügbaren lokalen GLB-Assets'),
  'Unavailable age profiles must fail closed in modelPath');

const loader = read('models/loader.js');
assert.ok(loader.includes("import { validateModelManifest, validateModelSourceRegistry } from './package.js';"),
  'Canonical loader must use the model package contract');
assert.ok(loader.includes("import { modelPath } from './catalog.js';"),
  'Canonical loader must use the single model catalog');
assert.ok(loader.includes('options.url || modelPath(profileId, boneId)'),
  'Profile URLs must be resolved from the catalog');
assert.ok(!loader.includes('`./models/${profileId}/${boneId}.glb`'),
  'Duplicate URL construction must be removed');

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
assert.match(anatomyRuntime,/const modelPaths=\[\s*'models\/adult_male\/c1_atlas\.glb'/,
  'The single-model viewer must start from the male reference bone, not an adapted female-named copy.');
assert.ok(anatomyRuntime.includes("weiblich benanntes Einzelknochen-GLB · visuell aus adult_male adaptiert · nicht unabhängig validiert"),
  'Female-named local bone options must disclose their male-derived visual-adaptation provenance.');
assert.ok(anatomyRuntime.includes('Die Human-Atlas-Frauenreferenz ist davon getrennt.'),
  'The separate Human Reference Atlas female edition must not be conflated with local adapted bones.');
assert.ok(anatomyRuntime.includes('Weiblicher Körper · Haut & Rig (separate Referenz; nicht mit den Einzelknochen registriert)'),
  'The separate female body rig must remain clearly labelled as unregistered.');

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

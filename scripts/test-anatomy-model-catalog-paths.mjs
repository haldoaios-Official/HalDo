import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const exists = (path) => existsSync(new URL(path, root));
const files = (path) => readdirSync(new URL(path, root));
const stat = (path) => statSync(new URL(path, root));

const catalogPaths = ['catalog.js', 'models/catalog.js'];
for (const path of catalogPaths) {
  const catalog = read(path);
  assert.ok(catalog.includes("adult_male: { label: 'Erwachsener Mann', root: './models/adult_male'"),
    path + ': male profile must point to the existing male asset folder');
  assert.ok(catalog.includes("adult_female: { label: 'Erwachsene Frau', root: './models/adult_male/adult_female'"),
    path + ': female profile must point to the verified nested folder');
  assert.ok(catalog.includes("infant: { label: 'Säugling', root: './models/infant', status: 'schematic'"),
    path + ': infant profile must remain explicitly schematic');
  assert.ok(catalog.includes("neonate: { label: 'Neugeborenes', root: './models/neonate', status: 'schematic'"),
    path + ': neonate profile must remain explicitly schematic');
}

assert.ok(exists('models/adult_male/c1_atlas.glb'), 'Male atlas vertebra model must exist');
assert.ok(exists('models/adult_male/adult_female/c1_atlas.glb'), 'Female atlas vertebra model must exist');
assert.ok(!exists('models/adult_female'), 'There must not be a fabricated top-level female folder');
assert.ok(stat('models/adult_male/adult_female/baby.glb').isDirectory(),
  'baby.glb is currently a directory of separate bone parts, not a single infant body GLB');
assert.ok(exists('models/adult_male/adult_female/baby.glb/skull.glb'),
  'The nested baby bone set must remain addressable as a folder of parts');

for (const path of ['loader.js', 'models/loader.js']) {
  const loader = read(path);
  assert.ok(loader.includes("import { modelPath } from './catalog.js';"),
    path + ': the loader must use the shared catalog');
  assert.ok(loader.includes('options.url || modelPath(profileId, boneId)'),
    path + ': profile URLs must be resolved from the catalog');
  assert.ok(!loader.includes('`./models/${profileId}/${boneId}.glb`'),
    path + ': duplicate URL construction must be removed');
}

for (const profile of ['models/adult_male', 'models/adult_male/adult_female']) {
  const count = files(profile).filter(name => name.toLowerCase().endsWith('.glb')).length;
  assert.ok(count >= 179, profile + ': expected individual bone set should remain present');
}

console.log('HalDo anatomy model path contract: PASS');
console.log('Existing male and female files remain individual GLB parts; this does not certify full-body, soft-tissue, organ, infant or neonatal coverage.');

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, posix } from 'node:path';

const inventory = JSON.parse(readFileSync('models/asset-inventory.json', 'utf8'));
const skeleton = JSON.parse(readFileSync('models/skeleton-catalog.json', 'utf8'));
const expectedCommit = 'a7f41879d0ac1695e8a7b0e33f188d41275ce27b';
const expectedTreeSha = '282a09909fe659e6768ff2ad0388fdf8604f8c8f';
const files = inventory.entries;

assert.equal(inventory.schemaVersion, 1);
assert.equal(inventory.sourceSnapshot.commit, expectedCommit);
assert.equal(inventory.sourceSnapshot.gitTreeSha, expectedTreeSha);
assert.equal(inventory.sourceSnapshot.recursiveTreeTruncated, false);
assert.equal(files.length, 537);
assert.equal(inventory.summary.totalGlbFiles, 537);
assert.equal(inventory.summary.modelDirectoryGlbFiles, 536);

const byClass = (name) => files.filter(entry => entry.classification === name);
const male = byClass('adult_male_reference_bone_part');
const femaleNamed = byClass('adult_female_named_folder_glb_part_not_independently_validated');
const babyNamed = byClass('baby_named_directory_glb_part_age_unverified');
const femaleRig = byClass('female_rigged_body_reference_asset');

assert.equal(male.length, 179);
assert.equal(femaleNamed.length, 179);
assert.equal(babyNamed.length, 178);
assert.equal(femaleRig.length, 1);
assert.equal(femaleRig[0].path, 'female-base-mesh-base_female.glb');
assert.equal(files.filter(entry => entry.classification === 'unclassified_glb_asset').length, 0);

const seenPaths = new Set();
for (const entry of files) {
  assert.ok(entry.path && !entry.path.startsWith('/') && !entry.path.split('/').includes('..'),
    'Asset path must be a safe repository-relative path.');
  assert.ok(entry.path.toLowerCase().endsWith('.glb'));
  assert.ok(!seenPaths.has(entry.path), 'Duplicate GLB path: ' + entry.path);
  seenPaths.add(entry.path);
  assert.match(entry.gitBlobSha, /^[a-f0-9]{40}$/i, 'Missing Git blob SHA: ' + entry.path);
  assert.ok(Number.isInteger(entry.bytes) && entry.bytes > 0, 'Invalid byte size: ' + entry.path);
  assert.ok(existsSync(entry.path), 'Inventory asset is missing from checkout: ' + entry.path);
  assert.equal(statSync(entry.path).size, entry.bytes, 'File size mismatch: ' + entry.path);
  const gitSha = execFileSync('git', ['rev-parse', 'HEAD:' + entry.path], { encoding: 'utf8' }).trim();
  assert.equal(gitSha, entry.gitBlobSha, 'Git blob SHA mismatch: ' + entry.path);
}
assert.equal(seenPaths.size, 537);

const skeletonByPath = new Map(skeleton.entries.map(entry => [entry.path.replace(/^\.\//, ''), entry]));
assert.equal(skeletonByPath.size, 179);
for (const entry of male) {
  const part = skeletonByPath.get(entry.path);
  assert.ok(part, 'Male bone is missing from the skeleton catalogue: ' + entry.path);
  assert.equal(entry.gitBlobSha, part.fileSha, 'Male bone Git blob SHA differs from skeleton catalogue: ' + entry.path);
  assert.equal(entry.bytes, part.bytes, 'Male bone size differs from skeleton catalogue: ' + entry.path);
  assert.equal(entry.region, part.region, 'Male bone region differs from skeleton catalogue: ' + entry.path);
  assert.equal(entry.side, part.side, 'Male bone side differs from skeleton catalogue: ' + entry.path);
}
assert.deepEqual(
  [...skeletonByPath.keys()].sort(),
  male.map(entry => entry.path).sort(),
  'The 179 male skeleton-catalogue paths must match the verified male GLB file set exactly.'
);

const maleNames = new Set(male.map(entry => entry.fileStem));
assert.deepEqual(
  femaleNamed.map(entry => entry.fileStem).sort(),
  [...maleNames].sort(),
  'Matching female-named filenames are an inventory fact, not proof of independent specimens.'
);

assert.ok(femaleNamed.every(entry => entry.provenanceId === 'female_named_folder' && entry.region === null && entry.side === null));
assert.ok(babyNamed.every(entry => entry.provenanceId === 'baby_named_directory' && entry.ageStatus === 'not_age_verified'));
assert.ok(inventory.provenanceEvidence.female_named_folder.reviewedExampleFinding.includes('This finding applies only to the inspected sample'));
assert.ok(inventory.provenanceEvidence.baby_named_directory.finding.includes('not proof of infant age'));
assert.equal(inventory.provenanceEvidence.male_reference.licenseClaim, 'CC BY-SA 4.0');
assert.equal(inventory.provenanceEvidence.female_rigged_body.licenseClaim, 'CC0 1.0');
assert.ok(inventory.limitations.some(note => note.includes('does not decode GLB geometry')));
assert.ok(inventory.limitations.some(note => note.includes('models/manifest.json')));

console.log('HalDo GLB asset inventory: PASS');
console.log('537 GLB paths, sizes and Git blob SHAs match the checked-out repository.');
console.log('Male skeleton catalogue: 179/179 exact paths, sizes, SHAs, region and side entries match.');
console.log('Female-named folder: 179 files inventoried; no independent-specimen claim.');
console.log('baby.glb directory: 178 files inventoried; no infant-age claim.');
console.log('Female rigged body: one separate reference asset, not auto-registered to the bone parts.');
console.log('No geometry, anatomy, coordinate unit or model-release claim is inferred by this inventory.');

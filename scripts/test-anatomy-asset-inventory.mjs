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

 
function readGlbJson(path) {
  const bytes = readFileSync(path);
  assert.equal(bytes.toString('utf8', 0, 4), 'glTF', 'GLB magic mismatch: ' + path);
  assert.equal(bytes.readUInt32LE(4), 2, 'Only GLB 2.0 is expected in this provenance sample: ' + path);
  assert.equal(bytes.readUInt32LE(8), bytes.length, 'Declared GLB length mismatch: ' + path);
  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON', 'First GLB chunk is not JSON: ' + path);
  return JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
}
const sampleAudit = inventory.embeddedMetadataAudit;
assert.equal(sampleAudit.scope, 'sample_only');
assert.equal(sampleAudit.summary.maleReferenceFilesInspected, 1);
assert.equal(sampleAudit.summary.femaleNamedFolderFilesInspected, 3);
assert.equal(sampleAudit.summary.babyNamedDirectoryFilesInspected, 2);
assert.equal(sampleAudit.samples.length, 6);
const inventoryByPath = new Map(files.map(entry => [entry.path, entry]));
for (const sample of sampleAudit.samples) {
  const entry = inventoryByPath.get(sample.path);
  assert.ok(entry, 'Metadata sample must exist in the full asset inventory: ' + sample.path);
  assert.equal(entry.gitBlobSha, sample.gitBlobSha, 'Sample blob SHA mismatch: ' + sample.path);
  assert.equal(entry.bytes, sample.bytes, 'Sample byte size mismatch: ' + sample.path);
  const gltf = readGlbJson(sample.path);
  assert.equal(gltf.asset?.version, '2.0');
  assert.equal(gltf.asset?.generator, sample.generator, 'Embedded generator mismatch: ' + sample.path);
  for (const expectedNode of sample.nodeEvidence || []) {
    const node = (gltf.nodes || []).find(item => item.name === expectedNode.name);
    assert.ok(node, 'Expected metadata-bearing node not found: ' + sample.path + ' · ' + expectedNode.name);
    if (expectedNode.extras) assert.deepEqual(node.extras, expectedNode.extras, 'Node extras mismatch: ' + sample.path);
    if (expectedNode.scale) assert.deepEqual(node.scale, expectedNode.scale, 'Node scale metadata mismatch: ' + sample.path);
    if (expectedNode.rotation) assert.deepEqual(node.rotation, expectedNode.rotation, 'Node rotation metadata mismatch: ' + sample.path);
    if (expectedNode.mesh !== undefined) assert.equal(node.mesh, expectedNode.mesh, 'Node mesh index mismatch: ' + sample.path);
  }
  if (sample.embeddedProfileId) assert.ok((gltf.nodes || []).some(node => node.extras?.profileId === sample.embeddedProfileId));
  if (sample.adaptedFrom) assert.ok((gltf.nodes || []).some(node => node.extras?.adapted_from === sample.adaptedFrom));
  if (sample.adaptation) assert.ok((gltf.nodes || []).some(node => node.extras?.adaptation === sample.adaptation));
  if (sample.assetExtras) assert.deepEqual(gltf.extras, sample.assetExtras, 'Asset-level extras mismatch: ' + sample.path);
}
const maleCoxal = readGlbJson('models/adult_male/left_coxal.glb');
assert.equal(maleCoxal.asset?.generator, 'Osteo3D Open3Dmodel extractor');
assert.equal(maleCoxal.extras?.license, 'CC BY-SA 4.0');
assert.equal(maleCoxal.extras?.source_commit, 'e6570d72bc74f044439798e8503d02e91b87b1ea');
assert.equal(maleCoxal.extras?.source_sha256, '253c47077e4ae11421c8ff3eae68c9414335ee2f0ad911eddf8ea0ea7dc0a6ce');
assert.equal(maleCoxal.extras?.modifications, 'Malla separada por Bone_ID, texturas normales retiradas y lado izquierdo generado por espejo cuando corresponde.');
assert.deepEqual(maleCoxal.nodes?.find(n => n.name === 'Hip bone.r')?.scale, [-1, 1, 1]);
assert.equal(maleCoxal.nodes?.find(n => n.name === 'left_coxal')?.extras?.mirrored_from_right, true);
// Inspect every GLB JSON chunk in the age-unverified baby.glb directory. This is a
// container/metadata audit only: node extras and profile labels do not establish age,
// anatomical validity, body completeness or permission to publish the model.
const babyDirectoryMetadata = babyNamed.map(entry => {
  const gltf = readGlbJson(entry.path);
  assert.equal(gltf.asset?.version, '2.0', 'Baby-directory asset must be glTF 2.0: ' + entry.path);
  const nodeExtras = (gltf.nodes || []).map(node => node.extras || {});
  const distinct = (key) => [...new Set(nodeExtras.map(extra => extra[key]).filter(value =>
    typeof value === 'string' && value.length > 0
  ))].sort();
  return {
    path: entry.path,
    generator: gltf.asset?.generator || null,
    meshCount: (gltf.meshes || []).length,
    nodeCount: (gltf.nodes || []).length,
    profileIds: distinct('profileId'),
    adaptedFrom: distinct('adapted_from'),
    adaptations: distinct('adaptation')
  };
});
assert.equal(babyDirectoryMetadata.length, 178);
assert.ok(babyDirectoryMetadata.every(item => Number.isInteger(item.meshCount) && item.meshCount >= 0));
assert.ok(babyNamed.every(entry => entry.ageStatus === 'not_age_verified'),
  'A GLB metadata label must never promote an age-unverified asset into a released infant profile.');
const babyMetadataSummary = babyDirectoryMetadata.reduce((summary, item) => {
  summary.meshCount += item.meshCount;
  summary.nodeCount += item.nodeCount;
  for (const value of item.profileIds) summary.profileIds[value] = (summary.profileIds[value] || 0) + 1;
  for (const value of item.adaptedFrom) summary.adaptedFrom[value] = (summary.adaptedFrom[value] || 0) + 1;
  for (const value of item.adaptations) summary.adaptations[value] = (summary.adaptations[value] || 0) + 1;
  summary.missingGenerator += item.generator ? 0 : 1;
  return summary;
}, { files: babyDirectoryMetadata.length, meshCount: 0, nodeCount: 0, profileIds: {}, adaptedFrom: {}, adaptations: {}, missingGenerator: 0 });
console.log('Complete baby.glb directory metadata scan: 178/178 GLB 2.0 JSON chunks parsed; ' +
  babyMetadataSummary.meshCount + ' mesh definitions; ' + babyMetadataSummary.nodeCount + ' nodes.');
console.log('Embedded labels (descriptive, not age validation): ' + JSON.stringify({
  profileIds: babyMetadataSummary.profileIds,
  adaptedFrom: babyMetadataSummary.adaptedFrom,
  adaptations: babyMetadataSummary.adaptations,
  missingGenerator: babyMetadataSummary.missingGenerator
}));
console.log('Release boundary: all 178 entries remain age-unverified; no infant/neonatal profile is enabled by metadata alone.');

const babyC2 = readGlbJson('models/adult_male/adult_female/baby.glb/c2.glb');
assert.equal(babyC2.nodes?.find(n => n.name === 'c2')?.extras?.profileId, 'neonate');
assert.equal(babyC2.nodes?.find(n => n.name === 'c2')?.extras?.adapted_from, 'adult_male');
assert.ok(sampleAudit.limitations.some(note => note.includes('other 531 assets')));
console.log('Embedded GLB provenance samples: PASS (6/6 exact JSON metadata samples).');
console.log('Female-named samples: Blender visual adaptations from adult_male; no independent female specimen claim.');
console.log('Neonate-tagged samples: profileId neonate coexists with adapted_from adult_male; no neonatal validation claim.');
console.log('Male left coxal: mirrored_from_right metadata and embedded source/license recorded; no geometry payload decoded.');

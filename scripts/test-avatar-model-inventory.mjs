import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const root = process.cwd();
const manifestPath = path.join(root, 'assets/avatars/models/manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

assert.equal(manifest.schemaVersion, 1, 'Avatar model manifest schema must be version 1.');

const human = manifest.primaryHuman;
assert.ok(human, 'A primary human model record must exist.');
const human3dEnginePath = path.join(root, 'js/haldo-human-3d-engine.js');
const human3dEngine = readFileSync(human3dEnginePath, 'utf8');
const avatarWorkflow = readFileSync(path.join(root, '.github/workflows/test-avatar-model-inventory.yml'), 'utf8');
function configuredWorkflowPathCount(block) {
  return block.split(/\r?\n/).filter(line =>
    line.trim() === "- 'js/haldo-human-3d-engine.js'"
  ).length;
}
const pushPaths = avatarWorkflow.match(/push:\s*\n\s+branches:\s*\[main\]\s*\n\s+paths:\s*\n([\s\S]*?)(?=\n  pull_request:)/)?.[1] || '';
const pullRequestPaths = avatarWorkflow.match(/pull_request:\s*\n\s+branches:\s*\[main\]\s*\n\s+paths:\s*\n([\s\S]*?)(?=\n\npermissions:)/)?.[1] || '';
assert.equal(configuredWorkflowPathCount(pushPaths), 1,
  'Human3D engine must trigger avatar validation exactly once on main pushes.');
assert.equal(configuredWorkflowPathCount(pullRequestPaths), 1,
  'Human3D engine must trigger avatar validation exactly once on PRs.');
assert.match(avatarWorkflow, /node --check js\/haldo-human-3d-engine\.js/,
  'Avatar workflow must syntax-check the Human3D engine.');
function configuredModelPath(key) {
  const block = human3dEngine.match(new RegExp('(?:^|\\n)\\s*' + key + '\\s*:\\s*\\{([^}]*)\\}'));
  assert.ok(block, 'Human3D engine must declare the canonical model slot: ' + key);
  const modelPath = block[1].match(/path\s*:\s*["']([^"']+)["']/);
  assert.ok(modelPath, 'Human3D model slot needs a concrete path: ' + key);
  return modelPath[1];
}
assert.equal(configuredModelPath('human'), human.targetPath,
  'Human3D must use the exact male source target path recorded in the canonical manifest.');
for (const variant of ['cyborg', 'android', 'robot']) {
  assert.equal(configuredModelPath(variant), manifest.variants[variant].targetPath,
    'Human3D ' + variant + ' path must match the canonical manifest target.');
}
assert.equal(human.status, 'source-and-license-verified-download-pending',
  'The male source must remain explicitly pending until its GLB bytes are present.');
assert.equal(human.license.identifier, 'CC0-1.0');
assert.match(human.source.page, /^https:\/\/www\.innerscene\.com\//);
assert.match(human.source.download, /^https:\/\/www\.innerscene\.com\/api\/library\//);
assert.equal(human.expectedStructure.format, 'GLB');
assert.equal(human.expectedStructure.skeletonJoints, 163);
assert.equal(human.expectedStructure.animations, 0);
assert.ok(!existsSync(path.join(root, human.targetPath)),
  'A not-yet-downloaded male GLB must not be silently represented by a placeholder file.');

const reference = manifest.existingReferenceOnly;
const referencePath = path.join(root, reference.repositoryPath);
assert.ok(existsSync(referencePath), 'The recorded female reference GLB must exist at its exact repository path.');

const bytes = readFileSync(referencePath);
assert.equal(bytes.length, reference.byteLength, 'Female reference GLB byte length must match the inspected file.');
const gitBlobSha1 = createHash('sha1')
  .update(Buffer.from('blob ' + bytes.length + '\0'))
  .update(bytes)
  .digest('hex');
assert.equal(gitBlobSha1, reference.gitBlobSha1, 'Female reference GLB bytes changed; re-audit source and metadata.');

assert.equal(bytes.subarray(0, 4).toString('ascii'), 'glTF', 'Female reference file must have a GLB magic header.');
assert.equal(bytes.readUInt32LE(4), 2, 'Female reference must be glTF version 2.');
assert.equal(bytes.readUInt32LE(8), bytes.length, 'GLB declared file length must match its actual byte length.');

const jsonChunkLength = bytes.readUInt32LE(12);
const jsonChunkType = bytes.readUInt32LE(16);
assert.equal(jsonChunkType, 0x4e4f534a, 'First GLB chunk must be JSON.');
const json = JSON.parse(bytes.subarray(20, 20 + jsonChunkLength).toString('utf8'));
assert.equal(json.asset?.version, '2.0');
assert.match(json.asset?.copyright || '', /Innerscene Corp[\s\S]*CC0 1\.0 Universal/,
  'Embedded source/licence metadata must remain present.');
assert.equal((json.meshes || []).length, 2, 'The inspected reference should retain both base and high-poly meshes.');
assert.equal((json.skins || []).length, 1, 'The inspected reference should contain one skin.');
assert.equal(json.skins[0].joints.length, 163, 'The inspected reference skeleton should contain 163 joints.');
assert.equal((json.animations || []).length, 0, 'This reference has no animation clips; do not claim otherwise.');

const skinnedPrimitives = (json.meshes || []).flatMap(mesh => mesh.primitives || []);
assert.ok(skinnedPrimitives.some(primitive =>
  primitive.attributes?.JOINTS_0 !== undefined &&
  primitive.attributes?.WEIGHTS_0 !== undefined
), 'The reference must contain actual skin joint and weight attributes.');

for (const variant of ['cyborg', 'android', 'robot']) {
  assert.equal(manifest.variants[variant].status, 'not-created',
    variant + ' must not be presented as an existing model.');
  assert.ok(!existsSync(path.join(root, manifest.variants[variant].targetPath)),
    variant + ' target file must remain absent until a real derived model is created.');
}

const indexHtml = readFileSync(path.join(root, 'index.html'), 'utf8');
assert.doesNotMatch(indexHtml, /<script[^>]+src=["']\.\/js\/haldo-human-3d-engine\.js/i,
  'Human3D must not be loaded into the main shell before the real male model is available and tested.');

console.log('PASS avatar manifest records a source- and licence-checked male GLB with an explicit pending download.');
console.log('PASS existing female reference GLB header, SHA-1, source metadata, skin weights and 163-joint rig verified.');
console.log('PASS no placeholder male, Cyborg, Android or Robot GLB is counted as present.');
console.log('PASS main shell does not load the Human3D engine prematurely.');

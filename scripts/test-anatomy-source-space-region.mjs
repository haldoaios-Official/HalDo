import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const exists = (path) => existsSync(new URL(path, root));

const runtime = read('HalDo/apps/anatomy/haldo-anatomy.js');
const audit = read('models/GLB_SOURCE_SPACE_AUDIT_2026-12-05.md');

const expectedParts = [
  ['left_coxal', 'models/adult_male/left_coxal.glb', '6174d3c4ecab542eb42f4e592d0b3f787cc853c5'],
  ['right_coxal', 'models/adult_male/right_coxal.glb', '09f98d17cda56e589b6bc0af65699cb15f7d1b4e'],
  ['sacrum', 'models/adult_male/sacrum.glb', '9ecb33dffcfb2f22234db1350ac7a9ca5f4f932f'],
  ['coccyx', 'models/adult_male/coccyx.glb', '33f39f67b3b465d124801123fbe77dd6490797c0']
];

assert.ok(runtime.includes('const sourceSpaceRegions={'), 'A distinct source-space region catalogue must exist');
assert.ok(runtime.includes('registrationStatus:\'not-registered\''), 'The catalogue must explicitly keep registration open');
for (const [id, path, gitBlobSha] of expectedParts) {
  assert.ok(exists(path), 'Missing actual source GLB: ' + path);
  assert.ok(runtime.includes("id:'" + id + "'"), 'Missing source part id: ' + id);
  assert.ok(runtime.includes("path:'" + path + "'"), 'Missing source path: ' + path);
  assert.ok(runtime.includes("gitBlobSha:'" + gitBlobSha + "'"), 'Missing pinned Git blob identifier: ' + id);
}

const regionStart = runtime.indexOf('async function loadSourceSpaceRegion(regionId)');
const regionEnd = runtime.indexOf("root.addEventListener('click',e=>{", regionStart);
assert.ok(regionStart >= 0 && regionEnd > regionStart, 'Source-space loader must be present in the canonical runtime');
const regionLoader = runtime.slice(regionStart, regionEnd);
assert.ok(regionLoader.includes('group.add(object)'), 'Original imported scenes must be added to one identity group');
assert.ok(regionLoader.includes('fitCameraOnly(group)'), 'Only the camera-fit path may be used for the multi-part preview');
assert.ok(regionLoader.includes('registrationStatus:region.registrationStatus'), 'Unregistered state must travel with the loaded group');
assert.ok(!regionLoader.includes('fitModel('), 'The per-model centering/scaling path must never be used for a multi-part source region');
assert.ok(!/\b(?:object|group)\.(?:position|rotation|scale)\s*(?:\.|=)/.test(regionLoader),
  'The region loader must not write mesh or group position, rotation, or scale');

const cameraStart = runtime.indexOf('function fitCameraOnly(object)');
const cameraEnd = runtime.indexOf('function beginModelLoad(v)', cameraStart);
assert.ok(cameraStart >= 0 && cameraEnd > cameraStart, 'Camera-only fit helper must exist');
const cameraFit = runtime.slice(cameraStart, cameraEnd);
assert.ok(cameraFit.includes('new THREE.Box3().setFromObject(object)'), 'Camera framing must derive from the actual group bounds');
assert.ok(cameraFit.includes('v.camera.position.set('), 'Camera position must be adjusted to frame the source geometry');
assert.ok(!/\bobject\.(?:position|rotation|scale)\s*(?:\.|=)/.test(cameraFit),
  'Camera framing must not translate, rotate, or scale the source geometry');

assert.ok(runtime.includes('NICHT REGISTRIERT · KEINE ANATOMISCHE FREIGABE'),
  'The visible status must explicitly deny registration and anatomical approval');
assert.ok(audit.includes('Status: source-space investigation recorded; anatomical registration NOT certified; runtime integration NOT released.'),
  'The source-space audit must remain the authoritative non-release boundary');

console.log('HalDo pelvis source-space contract: PASS');
console.log('Four real adult-male GLB sources are pinned and required to exist.');
console.log('Multi-part inspection preserves source transforms and adjusts only the camera.');
console.log('Registration and anatomical approval remain explicitly open.');

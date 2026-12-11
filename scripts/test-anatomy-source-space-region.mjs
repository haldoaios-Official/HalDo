import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const exists = (path) => existsSync(new URL(path, root));

const runtime = read('HalDo/apps/anatomy/haldo-anatomy.js');
const audit = read('models/GLB_SOURCE_SPACE_AUDIT_2026-12-05.md');
const landmarkProtocol = read('models/PELVIS_LANDMARK_PROTOCOL_2026-12-05.md');
const landmarkReviewProtocol = read('models/PELVIS_LANDMARK_REVIEW_PROTOCOL_2026-12-05.md');
const landmarkReviewValidator = read('scripts/validate-anatomy-landmark-review.mjs');
const landmarkReviewTests = read('scripts/test-anatomy-landmark-review-validator.mjs');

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
  const bytes = readFileSync(new URL(path, root));
  const actualGitBlobSha = createHash('sha1')
    .update(Buffer.from('blob ' + bytes.length + String.fromCharCode(0)))
    .update(bytes)
    .digest('hex');
  assert.equal(actualGitBlobSha, gitBlobSha, 'Pinned Git blob must match the actual GLB bytes: ' + path);
  if (id === 'left_coxal') {
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', 'Left coxal source must be a binary GLB');
    assert.equal(bytes.readUInt32LE(4), 2, 'Left coxal source must be glTF 2.0');
    assert.equal(bytes.readUInt32LE(8), bytes.length, 'Left coxal declared GLB length must match the binary');
    const jsonChunkLength = bytes.readUInt32LE(12);
    const jsonChunkType = bytes.readUInt32LE(16);
    assert.equal(jsonChunkType, 0x4E4F534A, 'Left coxal first GLB chunk must be JSON');
    const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonChunkLength).trim());
    assert.equal(gltf.nodes?.[0]?.extras?.bone_id, 'left_coxal', 'Left coxal GLB root must identify its bone id');
    assert.equal(gltf.nodes?.[0]?.extras?.mirrored_from_right, true, 'Left coxal GLB must disclose mirrored_from_right=true');
    const childIndex = gltf.nodes?.[0]?.children?.[0];
    assert.equal(gltf.nodes?.[childIndex]?.name, 'Hip bone.r', 'Mirrored source child node identity must be preserved');
    assert.deepEqual(gltf.nodes?.[childIndex]?.scale, [-1, 1, 1], 'The original mirror scale must remain in the source GLB hierarchy');
  }
  assert.ok(runtime.includes("id:'" + id + "'"), 'Missing source part id: ' + id);
  assert.ok(runtime.includes("path:'" + path + "'"), 'Missing source path: ' + path);
  assert.ok(runtime.includes("gitBlobSha:'" + gitBlobSha + "'"), 'Missing pinned Git blob identifier: ' + id);
}

const regionStart = runtime.indexOf('async function loadSourceSpaceRegion(regionId)');
const regionEnd = runtime.indexOf("root.addEventListener('click',e=>{", regionStart);
assert.ok(regionStart >= 0 && regionEnd > regionStart, 'Source-space loader must be present in the canonical runtime');
const regionLoader = runtime.slice(regionStart, regionEnd);
assert.ok(runtime.includes("new URL('../../../'+path,anatomyRuntimeDirectory)"),
  'Root repository GLBs must use a distinct script-relative URL resolver from nested Human-Atlas assets');
assert.ok(regionLoader.includes('anatomyRootAssetUrl(part.path)'),
  'The pelvis loader must resolve each root models/adult_male GLB through the repository-root URL helper');
assert.ok(regionLoader.includes('haldoSourceTransformSnapshot') || runtime.includes('haldoSourceTransformSnapshot'),
  'The unchanged source-node transforms must be exposed as read-only diagnostic evidence');
assert.ok(regionLoader.includes('group.add(object)'), 'Original imported scenes must be added to one identity group');
assert.ok(regionLoader.includes('fitCameraOnly(group)'), 'Only the camera-fit path may be used for the multi-part preview');
assert.ok(regionLoader.includes('registrationStatus:region.registrationStatus'), 'Unregistered state must travel with the loaded group');
assert.ok(!regionLoader.includes('fitModel('), 'The per-model centering/scaling path must never be used for a multi-part source region');
assert.ok(!/\b(?:object|group)\.(?:position|rotation|scale)\s*(?:\.|=)/.test(regionLoader),
  'The region loader must not write mesh or group position, rotation, or scale');

assert.ok(runtime.includes("const views={") && runtime.includes("'+X':{direction:[1,0,0]") &&
  runtime.includes("'-X':{direction:[-1,0,0]") && runtime.includes("'+Y':{direction:[0,1,0]") &&
  runtime.includes("'-Y':{direction:[0,-1,0]") && runtime.includes("'+Z':{direction:[0,0,1]") &&
  runtime.includes("'-Z':{direction:[0,0,-1]"),
  'Six mathematical source-axis camera directions must be available');
const axisStart=runtime.indexOf('function viewSourceAxis(axis)');
const axisEnd=runtime.indexOf('function beginModelLoad(v)',axisStart);
assert.ok(axisStart>=0&&axisEnd>axisStart,'Source-axis view function must exist');
const axisView=runtime.slice(axisStart,axisEnd);
assert.ok(axisView.includes('v.camera.position.copy(') && axisView.includes('v.camera.lookAt(center)'),
  'Source-axis controls must operate on camera position and orientation');
assert.ok(!/\b(?:v\.currentObject|object|group)\.(?:position|rotation|scale)\s*(?:\.|=)/.test(axisView),
  'Source-axis controls must not transform model objects');
assert.ok(runtime.includes('function addLandmarkMarker(v,record)') &&
  runtime.includes('marker.position.fromArray(record.sourcePosition)'),
  'A visual marker must be placed at the exact captured source position');
assert.ok(runtime.includes('marker.userData.haldoAnnotationOnly=true'),
  'A point marker must be identified as a separate annotation overlay');
assert.ok(runtime.includes('clearLandmarkMarkers(v)'),
  'Annotation overlays must be cleaned up on model changes and viewer disposal');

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

const expectedLandmarks = [
  ['left_asis','left_coxal'],['right_asis','right_coxal'],
  ['left_psis','left_coxal'],['right_psis','right_coxal'],
  ['left_pubis_symphyseal','left_coxal'],['right_pubis_symphyseal','right_coxal'],
  ['left_iliac_auricular','left_coxal'],['right_iliac_auricular','right_coxal'],
  ['left_sacral_auricular','sacrum'],['right_sacral_auricular','sacrum']
];
assert.ok(runtime.includes('const landmarkCandidates=['), 'Manual landmark candidates must be declared separately from registrations');
assert.ok(landmarkProtocol.includes('haldo-pelvis-point-protocol-2026-12-05-v1'),
  'A versioned anatomical point-selection protocol must exist');
assert.ok(landmarkProtocol.includes('Left Iliospinale, Summum 201–203'),
  'The protocol must use the human FAA point definition for the left ASIS');
assert.ok(landmarkProtocol.includes('spiegelbildlich aus dem rechten Hüftbein abgeleitet'),
  'The protocol must disclose the left asset mirror provenance');
assert.ok(landmarkProtocol.includes('kein unabhängig beobachtetes linkes Präparat'),
  'The protocol must not present the mirrored left asset as an independent specimen');
assert.ok(landmarkProtocol.includes('keine Registrierung') && landmarkProtocol.includes('keine anatomische Freigabe'),
  'The protocol must preserve the no-registration and no-approval boundary');
assert.ok(runtime.includes("mirroredFrom:'right_coxal'") && runtime.includes("sourceNodeScale:[-1,1,1]"),
  'The left coxal source provenance must disclose its in-file mirror transform');
assert.ok(runtime.includes("independentLeftSpecimen:false"),
  'The left coxal mesh must not be presented as an independent left specimen');
assert.ok(runtime.includes("candidateType:'point',captureEnabled:true,definitionId:'FAA-AM-82-09-LEFT-ILIOSPINALE-SUMMUM'"),
  'Only the current left ASIS task may be capture-enabled');
assert.ok(runtime.includes('triangleVertexPositionsLocal') && runtime.includes('triangleBarycentric') && runtime.includes('pickEvidence'),
  'A capture must retain real triangle and camera/ray evidence');
const pointCaptureStart=runtime.indexOf('function captureLandmarkFromCanvas(event,v)');
const pointCaptureEnd=runtime.indexOf('function exportLandmarkDrafts(v)',pointCaptureStart);
const pointCapture=runtime.slice(pointCaptureStart,pointCaptureEnd);
assert.ok(pointCapture.includes('const edgeAB=vb.clone().sub(va)') && pointCapture.includes('const edgeAC=vc.clone().sub(va)'),
  'Barycentric coefficients must follow stored triangle vertex order [a,b,c]');
assert.ok(pointCapture.includes('const triangleBarycentric=[1-baryB-baryC,baryB,baryC]'),
  'Barycentric reconstruction must match triangleVertexPositionsLocal [a,b,c] exactly');
assert.ok(runtime.includes("const landmarkProtocolId='haldo-pelvis-point-protocol-2026-12-05-v1'"),
  'The candidate definitions must be tied to a versioned landmark protocol');
assert.ok(runtime.includes("captureEnabled:false,definitionId:'FAA-AM-82-09-RIGHT-ILIOSPINALE-SUMMUM'"),
  'The right ASIS must remain queued until the left ASIS is reviewed');
assert.ok(runtime.includes("captureEnabled:false,definitionId:'FAA-AM-82-09-ILIOCRISTALE-POSTERIOR'"),
  'Both PSIS points must remain queued until the ASIS step is completed');
assert.ok(runtime.includes("candidateType:'surface-region',captureEnabled:false"),
  'Surface regions must be blocked from single-point capture');
assert.ok(runtime.includes('if(!candidate.captureEnabled)'),
  'Both arming and raycast capture must reject non-point region candidates');
for (const [id, sourcePartId] of expectedLandmarks) {
  assert.ok(runtime.includes("id:'" + id + "'"), 'Missing manual landmark candidate: ' + id);
  assert.ok(runtime.includes("sourcePartId:'" + sourcePartId + "'"), 'Missing expected source mesh for candidate: ' + id);
}
const pickerStart = runtime.indexOf('function captureLandmarkFromCanvas(event,v)');
const pickerEnd = runtime.indexOf('function exportLandmarkDrafts(v)', pickerStart);
assert.ok(pickerStart >= 0 && pickerEnd > pickerStart, 'Manual mesh intersection capture must exist');
const picker = runtime.slice(pickerStart,pickerEnd);
assert.ok(picker.includes('raycaster.intersectObject(v.currentObject,true)'), 'Landmark coordinates must come from actual mesh ray intersections');
assert.ok(picker.includes('sourcePartId!==candidate.sourcePartId'), 'A candidate must be rejected when clicked on the wrong source GLB');
assert.ok(picker.includes('sourcePosition'), 'The original source-space intersection coordinate must be retained');
assert.ok(picker.includes('meshLocalPosition'), 'The local mesh-space coordinate must be retained for provenance');
assert.ok(picker.includes("reviewStatus:'unreviewed'"), 'Captured coordinates must remain unreviewed');
assert.ok(picker.includes('anatomicalConfirmation:false'), 'Captured coordinates must not imply anatomical confirmation');
const exportStart = runtime.indexOf('function exportLandmarkDrafts(v)');
const exportEnd = runtime.indexOf("root.addEventListener('click',e=>{", exportStart);
assert.ok(exportStart >= 0 && exportEnd > exportStart, 'Unreviewed landmark JSON export must exist');
const exportCode = runtime.slice(exportStart,exportEnd);
assert.ok(exportCode.includes("registrationStatus:'not-registered'"), 'Export must record not-registered state');
assert.ok(exportCode.includes('transformComputed:false'), 'Export must explicitly state that no transform was computed');
assert.ok(!exportCode.includes('matrixWorld.decompose'), 'Export must not synthesize a transform from landmark points');

assert.ok(landmarkReviewProtocol.includes('haldo-pelvis-landmark-review-2026-12-05-v1'),
  'A separately versioned expert-review protocol must exist');
assert.ok(landmarkReviewProtocol.includes('SHA-256') && landmarkReviewProtocol.includes('Mindestens drei echte'),
  'The review protocol must bind the capture export and require genuine multi-view evidence');
assert.ok(landmarkReviewValidator.includes('createHash(\'sha256\')') &&
  landmarkReviewValidator.includes('validateLandmarkExport(capturePayload'),
  'The review validator must be cryptographically bound to a validated capture export');
assert.ok(landmarkReviewValidator.includes('realpathSync') &&
  landmarkReviewValidator.includes('symbolische Links'),
  'Screenshot evidence paths must not escape the evidence directory through symlinks');
assert.ok(landmarkReviewValidator.includes('nextLandmarkUnlocked') &&
  landmarkReviewValidator.includes('anatomicalApproval'),
  'The review gate must keep subsequent landmarks locked and global approval false');
assert.ok(landmarkReviewValidator.includes('mirrorDerivedSourceAcceptedForLimitedReview') &&
  landmarkReviewValidator.includes('attestsMirrorOriginConsidered'),
  'The reviewer must explicitly consider the mirrored-left source limitation');
assert.ok(landmarkReviewTests.includes('No capture coordinates, synthetic mesh points, or screenshot fixtures were created.'),
  'Review tests must not fabricate coordinates or screenshot evidence');

console.log('HalDo pelvis source-space contract: PASS');
console.log('Four real adult-male GLB sources are pinned and required to exist.');
console.log('Multi-part inspection preserves source transforms and adjusts only the camera.');
console.log('Ten candidates are declared; only left ASIS is capture-enabled and its raycast is constrained to its source mesh.');
console.log('Captured coordinates remain unreviewed and explicitly unregistered.');

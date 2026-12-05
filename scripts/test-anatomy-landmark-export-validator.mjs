import assert from 'node:assert/strict';
import { validateLandmarkExport } from './validate-anatomy-landmark-export.mjs';

const base = () => ({
  schemaVersion: 1,
  landmarkProtocolId: 'haldo-pelvis-point-protocol-2026-12-05-v1',
  createdAt: '2026-12-05T00:00:00.000Z',
  profileId: 'adult_male',
  regionId: 'adult_male_pelvis',
  coordinateFrame: 'adult_male_glb_source_space_after_original_node_hierarchy',
  registrationStatus: 'not-registered',
  anatomicalApproval: false,
  transformComputed: false,
  reviewStatus: 'unreviewed',
  sources: [
    { id: 'left_coxal', path: 'models/adult_male/left_coxal.glb', gitBlobSha: '6174d3c4ecab542eb42f4e592d0b3f787cc853c5', provenance: { status: 'mirrored-from-right', mirroredFrom: 'right_coxal', assetExtraMirroredFromRight: true, sourceChildNodeName: 'Hip bone.r', sourceNodeScale: [-1, 1, 1], independentLeftSpecimen: false } },
    { id: 'right_coxal', path: 'models/adult_male/right_coxal.glb', gitBlobSha: '09f98d17cda56e589b6bc0af65699cb15f7d1b4e' },
    { id: 'sacrum', path: 'models/adult_male/sacrum.glb', gitBlobSha: '9ecb33dffcfb2f22234db1350ac7a9ca5f4f932f' },
    { id: 'coccyx', path: 'models/adult_male/coccyx.glb', gitBlobSha: '33f39f67b3b465d124801123fbe77dd6490797c0' }
  ],
  points: []
});

const hasError = (payload, fragment) =>
  validateLandmarkExport(payload).errors.some(message => message.includes(fragment));

assert.equal(validateLandmarkExport(null).valid, false, 'JSON root must be an object');

const empty = base();
assert.ok(hasError(empty, 'Mindestens ein tatsächlich erfasster Mesh-Treffer'),
  'An empty export must fail; tests must not fabricate coordinates');

const prematurelyRegistered = base();
prematurelyRegistered.registrationStatus = 'registered';
assert.ok(hasError(prematurelyRegistered, 'Registrierung muss ausdrücklich offen bleiben'),
  'A registered state must be rejected');

const approved = base();
approved.anatomicalApproval = true;
assert.ok(hasError(approved, 'Anatomische Freigabe muss false sein'),
  'Anatomical approval must remain false');

const transformed = base();
transformed.transformComputed = true;
assert.ok(hasError(transformed, 'Transformationsberechnung darf nicht behauptet werden'),
  'A computed transform must be rejected');

const unknownCandidate = base();
unknownCandidate.points = [{ landmarkId: 'made_up_landmark' }];
assert.ok(hasError(unknownCandidate, 'Unbekannter oder gesperrter Kandidat'),
  'Unlisted candidate IDs must be rejected');

const wrongMesh = base();
wrongMesh.points = [{ landmarkId: 'left_asis', sourcePartId: 'right_coxal' }];
assert.ok(hasError(wrongMesh, 'Kandidat darf nur dem vorgesehenen Original-Mesh zugeordnet sein'),
  'A candidate assigned to the wrong original mesh must be rejected');

const rightAsisPremature = base();
rightAsisPremature.points = [{ landmarkId: 'right_asis' }];
assert.ok(hasError(rightAsisPremature, 'im aktuellen Arbeitsschritt ist ausschließlich die linke ASIS freigegeben'),
  'The next-step workflow must not allow capturing the right ASIS prematurely');

const blockedRegion = base();
blockedRegion.points = [{ landmarkId: 'left_iliac_auricular', sourcePartId: 'left_coxal' }];
assert.ok(hasError(blockedRegion, 'Unbekannter oder gesperrter Kandidat'),
  'A surface-region candidate must not be accepted as a single point');

const wrongProtocol = base();
wrongProtocol.landmarkProtocolId = 'unversioned';
assert.ok(hasError(wrongProtocol, 'versionierte Punktdefinition fehlt'),
  'Exports must retain the exact operational-definition protocol version');

const missingCoordinates = base();
missingCoordinates.points = [{ landmarkId: 'left_asis', sourcePartId: 'left_coxal' }];
assert.ok(hasError(missingCoordinates, 'Muss aus genau drei endlichen Zahlen'),
  'A point without captured coordinates must be rejected');

const confirmedPoint = base();
confirmedPoint.points = [{ landmarkId: 'left_asis', sourcePartId: 'left_coxal', anatomicalConfirmation: true }];
assert.ok(hasError(confirmedPoint, 'Anatomische Bestätigung muss ausdrücklich false sein'),
  'A manually captured point may not self-certify its anatomy');

const missingRayDistance = base();
missingRayDistance.points = [{ landmarkId: 'left_asis', sourcePartId: 'left_coxal', definitionId: 'FAA-AM-82-09-LEFT-ILIOSPINALE-SUMMUM', landmarkProtocolId: 'haldo-pelvis-point-protocol-2026-12-05-v1', candidateType: 'point', pickEvidence: { rayOriginWorld: [0,0,0], rayDirectionWorld: [0,0,-1] } }];
assert.ok(hasError(missingRayDistance, 'hitDistance'),
  'A real ray-hit point must include the finite hit distance');

const missingTriangleEvidence = base();
missingTriangleEvidence.points = [{ landmarkId: 'left_asis', sourcePartId: 'left_coxal', definitionId: 'FAA-AM-82-09-LEFT-ILIOSPINALE-SUMMUM', landmarkProtocolId: 'haldo-pelvis-point-protocol-2026-12-05-v1', candidateType: 'point' }];
assert.ok(hasError(missingTriangleEvidence, 'triangleVertexPositionsLocal'),
  'A click record without its actual triangle vertices must be rejected');
assert.ok(hasError(missingTriangleEvidence, 'pickEvidence'),
  'A click record without camera/ray provenance must be rejected');

const wrongMirrorProvenance = base();
wrongMirrorProvenance.sources[0].provenance.assetExtraMirroredFromRight = false;
wrongMirrorProvenance.points = [{ landmarkId: 'left_asis', sourcePartId: 'left_coxal' }];
assert.ok(hasError(wrongMirrorProvenance, 'Spiegelableitung'),
  'The left source must remain disclosed as a mirror-derived asset');

const missingDefinition = base();
missingDefinition.points = [{ landmarkId: 'left_asis', sourcePartId: 'left_coxal', landmarkProtocolId: 'haldo-pelvis-point-protocol-2026-12-05-v1' }];
assert.ok(hasError(missingDefinition, 'Punktdefinition stimmt nicht'),
  'A point without the versioned geometric definition must be rejected');

console.log('HalDo landmark-export validator negative-contract tests: PASS');
console.log('No coordinate fixtures or synthetic landmark positions were created.');

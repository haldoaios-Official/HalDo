import assert from 'node:assert/strict';
import fs from 'node:fs';
import { solveRigidRegistration } from './solve-anatomy-landmark-registration.mjs';

const template = JSON.parse(fs.readFileSync(
  new URL('../models/registration/skull-c1-landmark-annotations.template.json', import.meta.url),
  'utf8'
));

assert.equal(template.templateStatus, 'awaiting_manual_mesh_annotation');
assert.equal(template.source.units, 'm');
assert.equal(template.target.units, 'm');
assert.ok(template.source.unitEvidence.includes('Khronos glTF 2.0 Specification §3.4'));
assert.equal(template.source.unitEvidence, template.target.unitEvidence);
assert.equal(template.landmarks.length, 3);
assert.ok(template.landmarks.every(item => item.sourceCoordinate === null));
assert.ok(template.landmarks.every(item => item.targetCoordinate === null));
assert.equal(template.application.allowed, false);
assert.throws(() => solveRigidRegistration(template), /annotation[.]status/);

function syntheticDocument() {
  const source = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 2, 0],
    [0, 0, 3]
  ];
  const target = [
    [10, -3, 2],
    [10, -2, 2],
    [8, -3, 2],
    [10, -3, 5]
  ];

  return {
    schemaVersion: 1,
    registrationId: 'synthetic-ci-rigid-fit-only',
    source: {
      assetPath: 'synthetic/source.glb',
      gitBlobSha: 'a'.repeat(40),
      coordinateFrame: 'synthetic-source',
      units: 'm',
      unitEvidence: 'Synthetic CI fixture; not a HalDo model unit claim.'
    },
    target: {
      assetPath: 'synthetic/target.glb',
      gitBlobSha: 'b'.repeat(40),
      coordinateFrame: 'synthetic-target',
      units: 'm',
      unitEvidence: 'Synthetic CI fixture; not a HalDo model unit claim.'
    },
    landmarks: source.map((point, index) => ({
      id: 'synthetic-' + index,
      sourceCoordinate: point,
      sourceMethod: 'synthetic-fixture',
      sourceMeasurementType: 'expert_derived_landmark_coordinate',
      sourceEvidence: 'synthetic test point ' + index,
      targetLandmarkId: 'target-synthetic-' + index,
      targetCoordinate: target[index],
      targetMethod: 'synthetic-fixture',
      targetMeasurementType: 'expert_derived_landmark_coordinate',
      targetEvidence: 'synthetic test point ' + index,
      correspondenceStatus: 'expert_confirmed',
      correspondenceReviewedBy: 'Synthetic CI fixture reviewer'
    })),
    annotation: {
      status: 'manually_annotated',
      annotator: 'Synthetic CI fixture',
      annotatedAt: '2026-12-06T00:00:00Z'
    },
    review: {
      status: 'pending',
      independentReviewer: null
    },
    application: {
      allowed: false
    }
  };
}

const candidate = solveRigidRegistration(syntheticDocument());
assert.equal(candidate.status, 'candidate_only_pending_independent_review');
assert.equal(candidate.correspondenceCount, 4);
assert.equal(candidate.releaseGate.accepted, false);
assert.equal(candidate.releaseGate.independentReviewRequired, true);
assert.equal(candidate.releaseGate.scaleApplied, false);
assert.equal(candidate.releaseGate.reflectionApplied, false);
assert.equal(candidate.releaseGate.sourceAssetsModified, false);
assert.equal(candidate.releaseGate.viewerTransformApplied, false);
assert.equal(candidate.diagnostics.rotationDeterminant > 0.999999, true);
assert.equal(candidate.diagnostics.rotationDeterminant < 1.000001, true);
assert.equal(candidate.diagnostics.rotationOrthogonalityMaxError < 1e-10, true);
assert.equal(candidate.diagnostics.rootMeanSquareResidual < 1e-10, true);
assert.equal(candidate.diagnostics.maximumResidual < 1e-10, true);
assert.ok(Math.abs(candidate.translation[0] - 10) < 1e-10);
assert.ok(Math.abs(candidate.translation[1] + 3) < 1e-10);
assert.ok(Math.abs(candidate.translation[2] - 2) < 1e-10);
assert.ok(Math.abs(candidate.rotationMatrix3x3[0][1] + 1) < 1e-10);
assert.ok(Math.abs(candidate.rotationMatrix3x3[1][0] - 1) < 1e-10);
assert.deepEqual(candidate.matrix4x4RowMajor.slice(12), [0, 0, 0, 1]);

const mismatchedUnits = syntheticDocument();
mismatchedUnits.target.units = 'mm';
assert.throws(() => solveRigidRegistration(mismatchedUnits), /units differ/);

const missingSurfaceSemantics = syntheticDocument();
missingSurfaceSemantics.landmarks[0].sourceMeasurementType = null;
assert.throws(() => solveRigidRegistration(missingSurfaceSemantics), /raw single surface hits are not accepted/);

const rawSurfaceHitOnly = syntheticDocument();
rawSurfaceHitOnly.landmarks[0].sourceCoordinate = null;
rawSurfaceHitOnly.landmarks[0].sourceMeasurementType = null;
rawSurfaceHitOnly.landmarks[0].sourceSurfaceHitCoordinate = [1, 2, 3];
rawSurfaceHitOnly.landmarks[0].sourceSurfaceHitType = 'single_surface_hit_not_center_or_centroid';
assert.throws(() => solveRigidRegistration(rawSurfaceHitOnly), /must contain exactly three finite numeric coordinates/);

const unconfirmed = syntheticDocument();
unconfirmed.landmarks[0].correspondenceStatus = 'pending_expert_confirmation';
assert.throws(() => solveRigidRegistration(unconfirmed), /expert-confirmed/);

const collinear = syntheticDocument();
collinear.landmarks = collinear.landmarks.slice(0, 3).map((item, index) => ({
  ...item,
  sourceCoordinate: [index, 0, 0],
  targetCoordinate: [index + 2, 1, 0]
}));
assert.throws(() => solveRigidRegistration(collinear), /collinear/);

const tooFew = syntheticDocument();
tooFew.landmarks = tooFew.landmarks.slice(0, 2);
assert.throws(() => solveRigidRegistration(tooFew), /At least three/);

const duplicateTargets = syntheticDocument();
duplicateTargets.landmarks[1].targetLandmarkId = duplicateTargets.landmarks[0].targetLandmarkId;
assert.throws(() => solveRigidRegistration(duplicateTargets), /targetLandmarkId.*unique/);

const scaleClaim = syntheticDocument();
scaleClaim.application.allowed = true;
assert.throws(() => solveRigidRegistration(scaleClaim), /cannot approve or apply/);

console.log('PASS template records spec-defined meters while real landmark annotations remain empty and solver-blocked.');
console.log('PASS synthetic rigid fit recovers a known rotation and translation without scale.');
console.log('PASS unit mismatch, missing surface-hit semantics, unreviewed correspondences, collinearity and duplicate targets fail closed.');
console.log('PASS every result remains a candidate; no source asset or viewer transform is applied.');

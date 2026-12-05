import assert from 'node:assert/strict';
import { validateLandmarkReview, REVIEW_PROTOCOL_ID, REQUIRED_ASSESSMENTS } from './validate-anatomy-landmark-review.mjs';

const malformed = validateLandmarkReview({}, {}, 'not-a-sha256', { verifySourceFiles: false });
assert.equal(malformed.valid, false, 'An empty review must never pass');
assert.ok(malformed.errors.some(message => message.includes('Review-Schema-Version')),
  'The review protocol schema must be versioned');
assert.ok(malformed.errors.some(message => message.includes('SHA-256')),
  'The source capture must be bound by a real SHA-256 digest');

const premature = {
  schemaVersion: 1,
  reviewProtocolId: REVIEW_PROTOCOL_ID,
  reviewedAt: '2026-12-05T00:00:00.000Z',
  capture: { fileName: 'capture.json', sha256: '0'.repeat(64), landmarkId: 'left_asis' },
  reviewer: { name: 'Test', qualification: 'Test', attestsIndependentAssessment: true, attestsMirrorOriginConsidered: true },
  decision: 'candidate-supported',
  assessment: Object.fromEntries(REQUIRED_ASSESSMENTS.map(key => [key, true])),
  evidenceImages: [],
  rationale: 'This intentionally incomplete test report is not based on a real capture or a real review.',
  limitations: {
    independentLeftSpecimen: false,
    anatomicalApproval: false,
    registrationStatus: 'not-registered',
    transformComputed: false,
    nextLandmarkUnlocked: false
  }
};
const noEvidence = validateLandmarkReview(premature, {}, '0'.repeat(64), { verifySourceFiles: false });
assert.equal(noEvidence.valid, false, 'A favourable text decision without actual evidence images must fail');
assert.ok(noEvidence.errors.some(message => message.includes('Mindestens drei echte Screenshots')),
  'A review must include three real screenshots from different source axes');
assert.ok(noEvidence.errors.some(message => message.includes('genau ein real erfasster Punkt')),
  'A review cannot be accepted without one actual captured mesh point');

const unlocked = structuredClone(premature);
unlocked.limitations.nextLandmarkUnlocked = true;
const unlockedResult = validateLandmarkReview(unlocked, {}, '0'.repeat(64), { verifySourceFiles: false });
assert.ok(unlockedResult.errors.some(message => message.includes('bleiben gesperrt')),
  'A review report must never unlock the next landmark');

const approved = structuredClone(premature);
approved.limitations.anatomicalApproval = true;
const approvedResult = validateLandmarkReview(approved, {}, '0'.repeat(64), { verifySourceFiles: false });
assert.ok(approvedResult.errors.some(message => message.includes('keine globale anatomische Freigabe')),
  'A candidate review cannot become global anatomical approval');

const wrongDecision = structuredClone(premature);
wrongDecision.decision = 'approved';
const wrongDecisionResult = validateLandmarkReview(wrongDecision, {}, '0'.repeat(64), { verifySourceFiles: false });
assert.ok(wrongDecisionResult.errors.some(message => message.includes('candidate-supported')),
  'The review gate must reject generic approval states');

const unsupported = structuredClone(premature);
unsupported.assessment.faaAsisOperationalDefinitionMatches = false;
const unsupportedResult = validateLandmarkReview(unsupported, {}, '0'.repeat(64), { verifySourceFiles: false });
assert.ok(unsupportedResult.errors.some(message => message.includes('positive Bewertung aller sechs Prüffragen')),
  'A candidate-supported decision must fail when even one assessment answer is negative');

const pathTraversal = structuredClone(premature);
pathTraversal.evidenceImages = [
  { sourceAxis: '+X', path: '../outside.png', sha256: '0'.repeat(64) },
  { sourceAxis: '-X', path: 'missing-one.png', sha256: '0'.repeat(64) },
  { sourceAxis: '+Y', path: 'missing-two.png', sha256: '0'.repeat(64) }
];
const traversalResult = validateLandmarkReview(pathTraversal, {}, '0'.repeat(64), {
  verifySourceFiles: false,
  evidenceRoot: process.cwd()
});
assert.ok(traversalResult.errors.some(message => message.includes('darf das Evidence-Verzeichnis nicht verlassen')),
  'Screenshot evidence paths must reject directory traversal');

const mirrorUnacknowledged = structuredClone(premature);
mirrorUnacknowledged.reviewer.attestsMirrorOriginConsidered = false;
const mirrorResult = validateLandmarkReview(mirrorUnacknowledged, {}, '0'.repeat(64), { verifySourceFiles: false });
assert.ok(mirrorResult.errors.some(message => message.includes('spiegelbildliche Herkunft des linken GLB')),
  'A reviewer must explicitly acknowledge the mirrored-left source limitation');

console.log('HalDo landmark-review negative-contract tests: PASS');
console.log('No capture coordinates, synthetic mesh points, or screenshot fixtures were created.');

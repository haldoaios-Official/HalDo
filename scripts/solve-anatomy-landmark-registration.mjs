#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SHA1 = /^[a-f0-9]{40}$/i;
const NON_EMPTY = value => typeof value === 'string' && value.trim().length > 0;

function fail(message) {
  throw new Error(message);
}

function vector3(value, label) {
  if (!Array.isArray(value) || value.length !== 3 ||
      value.some(component => typeof component !== 'number' || !Number.isFinite(component))) {
    fail(label + ' must contain exactly three finite numeric coordinates.');
  }
  return value.slice();
}

function subtract(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale(v, factor) {
  return [v[0] * factor, v[1] * factor, v[2] * factor];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function length(v) {
  return Math.sqrt(dot(v, v));
}

function centroid(points) {
  return scale(points.reduce((sum, point) => add(sum, point), [0, 0, 0]), 1 / points.length);
}

function assertNonCollinear(points, label) {
  const origin = points[0];
  let maxDistanceSquared = 0;
  let maxArea = 0;

  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const delta = subtract(points[i], points[j]);
      maxDistanceSquared = Math.max(maxDistanceSquared, dot(delta, delta));
    }
  }

  for (let i = 1; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      maxArea = Math.max(
        maxArea,
        length(cross(subtract(points[i], origin), subtract(points[j], origin)))
      );
    }
  }

  if (!(maxDistanceSquared > 0)) {
    fail(label + ' landmarks are coincident and cannot define a rigid registration.');
  }
  if (!(maxArea / maxDistanceSquared > 1e-8)) {
    fail(label + ' landmarks are collinear or numerically near-collinear.');
  }
}

function jacobiLargestEigenvector(input) {
  const n = input.length;
  const a = input.map(row => row.slice());
  const v = Array.from({ length: n }, (_, row) =>
    Array.from({ length: n }, (_, column) => row === column ? 1 : 0)
  );

  for (let iteration = 0; iteration < 100; iteration += 1) {
    let p = 0;
    let q = 1;
    let maxOffDiagonal = 0;
    let maxDiagonal = 1;

    for (let row = 0; row < n; row += 1) {
      maxDiagonal = Math.max(maxDiagonal, Math.abs(a[row][row]));
      for (let column = row + 1; column < n; column += 1) {
        const magnitude = Math.abs(a[row][column]);
        if (magnitude > maxOffDiagonal) {
          maxOffDiagonal = magnitude;
          p = row;
          q = column;
        }
      }
    }

    if (maxOffDiagonal <= 1e-14 * maxDiagonal) break;

    const app = a[p][p];
    const aqq = a[q][q];
    const apq = a[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.hypot(1, tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    a[p][p] = app - t * apq;
    a[q][q] = aqq + t * apq;
    a[p][q] = 0;
    a[q][p] = 0;

    for (let k = 0; k < n; k += 1) {
      if (k === p || k === q) continue;
      const akp = a[k][p];
      const akq = a[k][q];
      const newKp = c * akp - s * akq;
      const newKq = s * akp + c * akq;
      a[k][p] = newKp;
      a[p][k] = newKp;
      a[k][q] = newKq;
      a[q][k] = newKq;
    }

    for (let k = 0; k < n; k += 1) {
      const vkp = v[k][p];
      const vkq = v[k][q];
      v[k][p] = c * vkp - s * vkq;
      v[k][q] = s * vkp + c * vkq;
    }
  }

  let bestIndex = 0;
  for (let i = 1; i < n; i += 1) {
    if (a[i][i] > a[bestIndex][bestIndex]) bestIndex = i;
  }

  return v.map(row => row[bestIndex]);
}

function quaternionToRotation([w, x, y, z]) {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]
  ];
}

function multiplyMatrixVector(matrix, vector) {
  return matrix.map(row => dot(row, vector));
}

function determinant3(m) {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function orthogonalityError(rotation) {
  let maximum = 0;
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      let value = 0;
      for (let k = 0; k < 3; k += 1) value += rotation[k][row] * rotation[k][column];
      const expected = row === column ? 1 : 0;
      maximum = Math.max(maximum, Math.abs(value - expected));
    }
  }
  return maximum;
}

function validateDocument(document) {
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    fail('The input must be a JSON object.');
  }
  if (document.schemaVersion !== 1) fail('schemaVersion must be 1.');
  if (!NON_EMPTY(document.registrationId)) fail('registrationId is required.');

  for (const role of ['source', 'target']) {
    const asset = document[role];
    if (!asset || typeof asset !== 'object') fail(role + ' asset metadata is required.');
    if (!NON_EMPTY(asset.assetPath)) fail(role + '.assetPath is required.');
    if (!SHA1.test(asset.gitBlobSha || '')) fail(role + '.gitBlobSha must be a 40-character Git blob SHA.');
    if (!NON_EMPTY(asset.coordinateFrame)) fail(role + '.coordinateFrame is required.');
    if (!NON_EMPTY(asset.units)) fail(role + '.units must be explicitly established; unknown units are not accepted.');
    if (!NON_EMPTY(asset.unitEvidence)) fail(role + '.unitEvidence must document the unit source.');
  }

  if (document.source.units !== document.target.units) {
    fail('Source and target units differ. No unit conversion is performed by this solver.');
  }

  if (!document.annotation || document.annotation.status !== 'manually_annotated') {
    fail('annotation.status must be manually_annotated; placeholder coordinates are not accepted.');
  }
  if (!NON_EMPTY(document.annotation.annotator) || !NON_EMPTY(document.annotation.annotatedAt)) {
    fail('The annotator and annotation date/time must be recorded.');
  }
  if (document.application && document.application.allowed === true) {
    fail('This tool cannot approve or apply transformations.');
  }

  if (!Array.isArray(document.landmarks) || document.landmarks.length < 3) {
    fail('At least three manually annotated landmark correspondences are required.');
  }

  const ids = new Set();
  const targetIds = new Set();
  const pairs = document.landmarks.map((landmark, index) => {
    const prefix = 'landmarks[' + index + ']';
    if (!landmark || typeof landmark !== 'object') fail(prefix + ' must be an object.');
    if (!NON_EMPTY(landmark.id) || ids.has(landmark.id)) fail(prefix + '.id must be present and unique.');
    if (!NON_EMPTY(landmark.targetLandmarkId) || targetIds.has(landmark.targetLandmarkId)) {
      fail(prefix + '.targetLandmarkId must be present and unique.');
    }
    ids.add(landmark.id);
    targetIds.add(landmark.targetLandmarkId);

    if (landmark.correspondenceStatus !== 'expert_confirmed' ||
        !NON_EMPTY(landmark.correspondenceReviewedBy)) {
      fail(prefix + ' correspondence must be expert-confirmed and attributed to a reviewer.');
    }
    for (const field of ['sourceMethod', 'sourceEvidence', 'targetMethod', 'targetEvidence']) {
      if (!NON_EMPTY(landmark[field])) fail(prefix + '.' + field + ' is required for traceability.');
    }
    const supportedMeasurementType = 'single_surface_hit_not_center_or_centroid';
    if (landmark.sourceMeasurementType !== supportedMeasurementType ||
        landmark.targetMeasurementType !== supportedMeasurementType) {
      fail(prefix + ' must explicitly identify both measurements as single mesh surface hits, not computed centers or centroids.');
    }

    return {
      id: landmark.id,
      targetLandmarkId: landmark.targetLandmarkId,
      source: vector3(landmark.sourceCoordinate, prefix + '.sourceCoordinate'),
      target: vector3(landmark.targetCoordinate, prefix + '.targetCoordinate'),
      correspondenceReviewedBy: landmark.correspondenceReviewedBy,
      sourceMeasurementType: landmark.sourceMeasurementType,
      targetMeasurementType: landmark.targetMeasurementType
    };
  });

  assertNonCollinear(pairs.map(pair => pair.source), 'Source');
  assertNonCollinear(pairs.map(pair => pair.target), 'Target');

  return pairs;
}

export function solveRigidRegistration(document) {
  const pairs = validateDocument(document);
  const sourcePoints = pairs.map(pair => pair.source);
  const targetPoints = pairs.map(pair => pair.target);
  const sourceCenter = centroid(sourcePoints);
  const targetCenter = centroid(targetPoints);
  const covariance = Array.from({ length: 3 }, () => [0, 0, 0]);

  for (let i = 0; i < pairs.length; i += 1) {
    const source = subtract(sourcePoints[i], sourceCenter);
    const target = subtract(targetPoints[i], targetCenter);
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        covariance[row][column] += source[row] * target[column];
      }
    }
  }

  const s = covariance;
  const xx = s[0][0], xy = s[0][1], xz = s[0][2];
  const yx = s[1][0], yy = s[1][1], yz = s[1][2];
  const zx = s[2][0], zy = s[2][1], zz = s[2][2];

  const horn = [
    [xx + yy + zz, yz - zy, zx - xz, xy - yx],
    [yz - zy, xx - yy - zz, xy + yx, zx + xz],
    [zx - xz, xy + yx, -xx + yy - zz, yz + zy],
    [xy - yx, zx + xz, yz + zy, -xx - yy + zz]
  ];

  let quaternion = jacobiLargestEigenvector(horn);
  const quaternionLength = Math.hypot(...quaternion);
  if (!(quaternionLength > 0)) fail('Rigid-fit solver could not determine a rotation.');
  quaternion = quaternion.map(value => value / quaternionLength);
  if (quaternion[0] < 0) quaternion = quaternion.map(value => -value);

  const rotation = quaternionToRotation(quaternion);
  const determinant = determinant3(rotation);
  const orthogonality = orthogonalityError(rotation);
  if (!Number.isFinite(determinant) || determinant < 0.999999 || determinant > 1.000001) {
    fail('The computed rotation is not a proper right-handed rotation.');
  }
  if (orthogonality > 1e-8) {
    fail('The computed rotation failed the orthogonality check.');
  }

  const translation = subtract(targetCenter, multiplyMatrixVector(rotation, sourceCenter));
  const residuals = pairs.map(pair => {
    const transformed = add(multiplyMatrixVector(rotation, pair.source), translation);
    const residual = length(subtract(transformed, pair.target));
    return {
      id: pair.id,
      targetLandmarkId: pair.targetLandmarkId,
      residual: residual
    };
  });
  const sumSquared = residuals.reduce((sum, item) => sum + item.residual * item.residual, 0);
  const rms = Math.sqrt(sumSquared / residuals.length);
  const maximum = Math.max(...residuals.map(item => item.residual));

  return {
    schemaVersion: 1,
    registrationId: document.registrationId,
    status: 'candidate_only_pending_independent_review',
    method: 'Horn quaternion least-squares rigid fit',
    convention: 'target = rotation * source + translation; homogeneous matrix is row-major',
    coordinateUnits: document.source.units,
    source: {
      assetPath: document.source.assetPath,
      gitBlobSha: document.source.gitBlobSha,
      coordinateFrame: document.source.coordinateFrame
    },
    target: {
      assetPath: document.target.assetPath,
      gitBlobSha: document.target.gitBlobSha,
      coordinateFrame: document.target.coordinateFrame
    },
    correspondenceCount: pairs.length,
    correspondenceReviewerIds: pairs.map(pair => ({
      landmarkId: pair.id,
      targetLandmarkId: pair.targetLandmarkId,
      correspondenceReviewedBy: pair.correspondenceReviewedBy,
      sourceMeasurementType: pair.sourceMeasurementType,
      targetMeasurementType: pair.targetMeasurementType
    })),
    quaternionWXYZ: quaternion,
    rotationMatrix3x3: rotation,
    translation,
    matrix4x4RowMajor: [
      rotation[0][0], rotation[0][1], rotation[0][2], translation[0],
      rotation[1][0], rotation[1][1], rotation[1][2], translation[1],
      rotation[2][0], rotation[2][1], rotation[2][2], translation[2],
      0, 0, 0, 1
    ],
    diagnostics: {
      rotationDeterminant: determinant,
      rotationOrthogonalityMaxError: orthogonality,
      rootMeanSquareResidual: rms,
      maximumResidual: maximum,
      residuals
    },
    releaseGate: {
      accepted: false,
      independentReviewRequired: true,
      clinicalReviewRequired: true,
      scaleApplied: false,
      reflectionApplied: false,
      sourceAssetsModified: false,
      viewerTransformApplied: false,
      automaticAcceptance: false
    }
  };
}

function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node scripts/solve-anatomy-landmark-registration.mjs <annotation.json>');
    process.exitCode = 2;
    return;
  }

  const document = JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'));
  const candidate = solveRigidRegistration(document);
  process.stdout.write(JSON.stringify(candidate, null, 2) + '\n');
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (invokedPath === import.meta.url) {
  try {
    main();
  } catch (error) {
    console.error('[HalDo Landmark Registration] ' + (error && error.message ? error.message : String(error)));
    process.exitCode = 1;
  }
}

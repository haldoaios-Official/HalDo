import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const EXPECTED_SOURCES = Object.freeze([
  Object.freeze({ id: 'left_coxal', path: 'models/adult_male/left_coxal.glb', gitBlobSha: '6174d3c4ecab542eb42f4e592d0b3f787cc853c5' }),
  Object.freeze({ id: 'right_coxal', path: 'models/adult_male/right_coxal.glb', gitBlobSha: '09f98d17cda56e589b6bc0af65699cb15f7d1b4e' }),
  Object.freeze({ id: 'sacrum', path: 'models/adult_male/sacrum.glb', gitBlobSha: '9ecb33dffcfb2f22234db1350ac7a9ca5f4f932f' }),
  Object.freeze({ id: 'coccyx', path: 'models/adult_male/coccyx.glb', gitBlobSha: '33f39f67b3b465d124801123fbe77dd6490797c0' })
]);

export const LANDMARK_PROTOCOL_ID = 'haldo-pelvis-point-protocol-2026-12-05-v1';

export const LANDMARK_CANDIDATES = Object.freeze({
  left_asis: Object.freeze({ sourcePartId: 'left_coxal', definitionId: 'ASIS-ANT-01' }),
  right_asis: Object.freeze({ sourcePartId: 'right_coxal', definitionId: 'ASIS-ANT-01' }),
  left_psis: Object.freeze({ sourcePartId: 'left_coxal', definitionId: 'PSIS-POST-01' }),
  right_psis: Object.freeze({ sourcePartId: 'right_coxal', definitionId: 'PSIS-POST-01' })
});

const EXPECTED_FRAME = 'adult_male_glb_source_space_after_original_node_hierarchy';
const NUMERIC_CONSISTENCY_TOLERANCE = 1e-5;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isFiniteVector3 = value =>
  Array.isArray(value) && value.length === 3 && value.every(component => Number.isFinite(component));
const isFiniteMatrix4 = value =>
  Array.isArray(value) && value.length === 16 && value.every(component => Number.isFinite(component));

function addError(errors, path, message) {
  errors.push(path + ': ' + message);
}

function gitBlobSha(bytes) {
  return createHash('sha1')
    .update(Buffer.from('blob ' + bytes.length + String.fromCharCode(0)))
    .update(bytes)
    .digest('hex');
}

function checkSourceFiles(errors, repositoryRoot) {
  for (const source of EXPECTED_SOURCES) {
    const filePath = join(repositoryRoot, ...source.path.split('/'));
    let bytes;
    try {
      bytes = readFileSync(filePath);
    } catch (error) {
      addError(errors, source.path, 'Original-GLB fehlt oder ist nicht lesbar: ' + error.message);
      continue;
    }
    const actual = gitBlobSha(bytes);
    if (actual !== source.gitBlobSha) {
      addError(errors, source.path, 'Git-Blob-SHA stimmt nicht: erwartet ' + source.gitBlobSha + ', gefunden ' + actual);
    }
  }
}

/**
 * Validates evidence already captured from a real mesh click.
 * This function never creates coordinates or computes a registration transform.
 */
export function validateLandmarkExport(payload, options = {}) {
  const errors = [];
  if (!isRecord(payload)) {
    return { valid: false, errors: ['JSON-Wurzel muss ein Objekt sein.'] };
  }

  if (payload.schemaVersion !== 1) addError(errors, 'schemaVersion', 'Nur Schema-Version 1 ist freigegeben.');
  if (payload.landmarkProtocolId !== LANDMARK_PROTOCOL_ID) addError(errors, 'landmarkProtocolId', 'Die versionierte Punktdefinition fehlt oder ist falsch.');
  if (payload.profileId !== 'adult_male') addError(errors, 'profileId', 'Erwartet wird ausschließlich adult_male.');
  if (payload.regionId !== 'adult_male_pelvis') addError(errors, 'regionId', 'Erwartet wird adult_male_pelvis.');
  if (payload.coordinateFrame !== EXPECTED_FRAME) addError(errors, 'coordinateFrame', 'Quellkoordinatenrahmen fehlt oder ist falsch.');
  if (payload.registrationStatus !== 'not-registered') addError(errors, 'registrationStatus', 'Registrierung muss ausdrücklich offen bleiben.');
  if (payload.anatomicalApproval !== false) addError(errors, 'anatomicalApproval', 'Anatomische Freigabe muss false sein.');
  if (payload.transformComputed !== false) addError(errors, 'transformComputed', 'Eine Transformationsberechnung darf nicht behauptet werden.');
  if (payload.reviewStatus !== 'unreviewed') addError(errors, 'reviewStatus', 'Export muss ungeprüft bleiben.');
  if (typeof payload.createdAt !== 'string' || Number.isNaN(Date.parse(payload.createdAt))) {
    addError(errors, 'createdAt', 'Ein gültiger Erstellungszeitpunkt fehlt.');
  }
  for (const forbidden of ['registrationMatrix', 'alignmentMatrix', 'computedTransform', 'anatomicalTransform']) {
    if (Object.hasOwn(payload, forbidden)) addError(errors, forbidden, 'Registrierungs-/Transformationsdaten sind in diesem Entwurf unzulässig.');
  }

  if (!Array.isArray(payload.sources)) {
    addError(errors, 'sources', 'Quellmanifest muss eine Liste sein.');
  } else {
    if (payload.sources.length !== EXPECTED_SOURCES.length) {
      addError(errors, 'sources', 'Es müssen genau die vier gepinnten Originalquellen enthalten sein.');
    }
    const seen = new Set();
    for (const [index, source] of payload.sources.entries()) {
      if (!isRecord(source)) {
        addError(errors, 'sources[' + index + ']', 'Quelleneintrag muss ein Objekt sein.');
        continue;
      }
      const expected = EXPECTED_SOURCES.find(item => item.id === source.id);
      if (!expected) {
        addError(errors, 'sources[' + index + '].id', 'Unbekannte Quelle.');
        continue;
      }
      if (seen.has(source.id)) addError(errors, 'sources[' + index + '].id', 'Doppelte Quelle.');
      seen.add(source.id);
      if (source.path !== expected.path) addError(errors, 'sources[' + index + '].path', 'Quellpfad stimmt nicht mit der gepinnten GLB-Datei überein.');
      if (source.gitBlobSha !== expected.gitBlobSha) addError(errors, 'sources[' + index + '].gitBlobSha', 'Git-Blob-ID stimmt nicht mit der gepinnten GLB-Datei überein.');
    }
  }

  if (!Array.isArray(payload.points) || payload.points.length === 0) {
    addError(errors, 'points', 'Mindestens ein tatsächlich erfasster Mesh-Treffer ist erforderlich; leere oder erfundene Datensätze werden nicht akzeptiert.');
  } else {
    const seenLandmarks = new Set();
    for (const [index, point] of payload.points.entries()) {
      const prefix = 'points[' + index + ']';
      if (!isRecord(point)) {
        addError(errors, prefix, 'Landmarken-Datensatz muss ein Objekt sein.');
        continue;
      }

      const expected = LANDMARK_CANDIDATES[point.landmarkId];
      if (!expected) {
        addError(errors, prefix + '.landmarkId', 'Unbekannter oder gesperrter Kandidat; nur die vier definierten ASIS-/PSIS-Punkte dürfen erfasst werden.');
      } else {
        if (seenLandmarks.has(point.landmarkId)) addError(errors, prefix + '.landmarkId', 'Derselbe Kandidat darf im Export nur einmal vorkommen.');
        seenLandmarks.add(point.landmarkId);
        if (point.sourcePartId !== expected.sourcePartId) {
          addError(errors, prefix + '.sourcePartId', 'Kandidat darf nur dem vorgesehenen Original-Mesh zugeordnet sein (' + expected.sourcePartId + ').');
        }
        if (point.definitionId !== expected.definitionId) {
          addError(errors, prefix + '.definitionId', 'Die Punktdefinition stimmt nicht mit dem versionierten Landmarken-Protokoll überein.');
        }
        if (point.landmarkProtocolId !== LANDMARK_PROTOCOL_ID) {
          addError(errors, prefix + '.landmarkProtocolId', 'Die verwendete Landmarken-Protokollversion fehlt oder ist falsch.');
        }
        if (point.candidateType !== 'point') {
          addError(errors, prefix + '.candidateType', 'Nur ausdrücklich definierte Einzelpunkte dürfen exportiert werden.');
        }
      }

      const source = EXPECTED_SOURCES.find(item => item.id === point.sourcePartId);
      if (!source) {
        addError(errors, prefix + '.sourcePartId', 'Unbekannte Quell-Mesh-ID.');
      } else {
        if (point.sourcePath !== source.path) addError(errors, prefix + '.sourcePath', 'Pfad stimmt nicht mit der tatsächlichen Quell-Mesh-ID überein.');
        if (point.gitBlobSha !== source.gitBlobSha) addError(errors, prefix + '.gitBlobSha', 'Blob-ID stimmt nicht mit der tatsächlichen Quell-Mesh-ID überein.');
      }

      if (point.coordinateFrame !== EXPECTED_FRAME) addError(errors, prefix + '.coordinateFrame', 'Koordinatenrahmen stimmt nicht.');
      if (!isFiniteVector3(point.sourcePosition)) addError(errors, prefix + '.sourcePosition', 'Muss aus genau drei endlichen Zahlen des echten Raycast-Treffers bestehen.');
      if (!isFiniteVector3(point.meshLocalPosition)) addError(errors, prefix + '.meshLocalPosition', 'Muss aus genau drei endlichen Zahlen bestehen.');
      if (!isFiniteMatrix4(point.meshMatrixWorld)) addError(errors, prefix + '.meshMatrixWorld', 'Muss die 16 endlichen Werte der tatsächlichen Mesh-Weltmatrix enthalten.');

      if (isFiniteVector3(point.sourcePosition) &&
          isFiniteVector3(point.meshLocalPosition) &&
          isFiniteMatrix4(point.meshMatrixWorld)) {
        const m = point.meshMatrixWorld;
        const p = point.meshLocalPosition;
        const projected = [
          m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
          m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
          m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
        ];
        for (let axis = 0; axis < 3; axis += 1) {
          const actual = point.sourcePosition[axis];
          const tolerance = NUMERIC_CONSISTENCY_TOLERANCE * Math.max(1, Math.abs(actual), Math.abs(projected[axis]));
          if (Math.abs(actual - projected[axis]) > tolerance) {
            addError(errors, prefix + '.sourcePosition', 'Stimmt numerisch nicht mit meshMatrixWorld × meshLocalPosition überein (Achse ' + axis + ').');
            break;
          }
        }
      }

      if (!Number.isInteger(point.triangleIndex) || point.triangleIndex < 0) {
        addError(errors, prefix + '.triangleIndex', 'Ein nicht-negativer Dreiecksindex aus dem tatsächlichen Raycast ist erforderlich.');
      }
      if (!Array.isArray(point.triangleVertexIndices) ||
          point.triangleVertexIndices.length !== 3 ||
          !point.triangleVertexIndices.every(value => Number.isInteger(value) && value >= 0)) {
        addError(errors, prefix + '.triangleVertexIndices', 'Drei nicht-negative Vertex-Indizes des getroffenen Dreiecks sind erforderlich.');
      }
      if (!isFiniteVector3(point.surfaceNormalSource)) {
        addError(errors, prefix + '.surfaceNormalSource', 'Die Oberflächennormale muss ein endlicher 3D-Vektor sein.');
      } else {
        const length = Math.hypot(...point.surfaceNormalSource);
        if (length < 0.99 || length > 1.01) addError(errors, prefix + '.surfaceNormalSource', 'Die gespeicherte Oberflächennormale ist nicht annähernd normiert.');
      }
      if (typeof point.meshName !== 'string' || point.meshName.trim() === '') {
        addError(errors, prefix + '.meshName', 'Mesh-Name fehlt.');
      }
      if (typeof point.capturedAt !== 'string' || Number.isNaN(Date.parse(point.capturedAt))) {
        addError(errors, prefix + '.capturedAt', 'Zeitpunkt der tatsächlichen Erfassung fehlt.');
      }
      if (point.reviewStatus !== 'unreviewed') addError(errors, prefix + '.reviewStatus', 'Jeder Punkt muss ungeprüft bleiben.');
      if (point.anatomicalConfirmation !== false) addError(errors, prefix + '.anatomicalConfirmation', 'Anatomische Bestätigung muss ausdrücklich false sein.');
    }
  }

  if (options.verifySourceFiles) {
    const repositoryRoot = resolve(options.repositoryRoot || fileURLToPath(new URL('../', import.meta.url)));
    checkSourceFiles(errors, repositoryRoot);
  }

  return { valid: errors.length === 0, errors };
}

function printUsage() {
  console.log('Verwendung: node scripts/validate-anatomy-landmark-export.mjs <echter-landmarken-export.json>');
  console.log('Prüft Quell-Hashes, Mesh-Zuordnung, Raycast-Metadaten und numerische Matrixkonsistenz.');
  console.log('Berechnet keine Koordinaten, keine Transformation und keine anatomische Bestätigung.');
}

async function runCli() {
  const input = process.argv[2];
  if (!input || input === '--help') {
    printUsage();
    process.exitCode = input === '--help' ? 0 : 2;
    return;
  }

  let payload;
  try {
    payload = JSON.parse(readFileSync(resolve(input), 'utf8'));
  } catch (error) {
    console.error('❌ Exportdatei konnte nicht gelesen/geparst werden: ' + error.message);
    process.exitCode = 2;
    return;
  }

  const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
  const result = validateLandmarkExport(payload, { verifySourceFiles: true, repositoryRoot });
  if (!result.valid) {
    console.error('❌ Landmarken-Nachweis NICHT BESTANDEN:');
    for (const error of result.errors) console.error(' - ' + error);
    process.exitCode = 1;
    return;
  }

  console.log('✅ Datenstruktur und Quellnachweis bestanden.');
  console.log('Erfasste Punkte: ' + payload.points.length);
  console.log('Alle Koordinaten stammen laut Export aus Raycast-Treffern und sind matrix-konsistent.');
  console.log('Status bleibt: UNGEPRÜFT · NICHT REGISTRIERT · KEINE ANATOMISCHE FREIGABE.');
  console.log('Dieser Validator bestätigt keine anatomische Identität oder fachliche Richtigkeit.');
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  await runCli();
}

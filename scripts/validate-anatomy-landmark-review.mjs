import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { basename, isAbsolute, relative, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateLandmarkExport } from './validate-anatomy-landmark-export.mjs';

export const REVIEW_PROTOCOL_ID = 'haldo-pelvis-landmark-review-2026-12-05-v1';
export const REQUIRED_ASSESSMENTS = Object.freeze([
  'leftCoxalMeshIdentity',
  'intendedBoneSurfaceVisible',
  'faaAsisOperationalDefinitionMatches',
  'mirrorDerivedSourceAcceptedForLimitedReview',
  'multiViewInspectionConsistent',
  'sourceHierarchyPreserved'
]);
export const SOURCE_AXES = Object.freeze(['+X', '-X', '+Y', '-Y', '+Z', '-Z']);

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isSha256 = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const addError = (errors, path, message) => errors.push(path + ': ' + message);

function isImageBytes(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return true;
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  return bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP';
}

function resolveEvidenceFile(root, relativePath, errors, label) {
  if (typeof relativePath !== 'string' || relativePath.trim() === '' || relativePath.includes('\0') || isAbsolute(relativePath)) {
    addError(errors, label, 'Ein relativer Screenshot-Pfad innerhalb des Evidence-Verzeichnisses ist erforderlich.');
    return null;
  }
  const normalizedRoot = resolve(root);
  const absolutePath = resolve(normalizedRoot, relativePath);
  const rel = relative(normalizedRoot, absolutePath);
  if (!rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) {
    addError(errors, label, 'Der Evidence-Pfad darf das Evidence-Verzeichnis nicht verlassen.');
    return null;
  }
  try {
    const realRoot = realpathSync(normalizedRoot);
    const realFile = realpathSync(absolutePath);
    const realRel = relative(realRoot, realFile);
    if (!realRel || realRel === '..' || realRel.startsWith('..' + sep) || isAbsolute(realRel)) {
      addError(errors, label, 'Auch symbolische Links dürfen das Evidence-Verzeichnis nicht verlassen.');
      return null;
    }
    return realFile;
  } catch (error) {
    addError(errors, label, 'Screenshot-Datei fehlt oder ihr realer Pfad ist nicht lesbar: ' + error.message);
    return null;
  }
}

/**
 * Validates a separate expert-review report against an actual, already validated
 * landmark-export JSON file. It never edits the capture and never unlocks another
 * landmark or computes a registration.
 */
export function validateLandmarkReview(review, capturePayload, captureSha256, options = {}) {
  const errors = [];
  if (!isRecord(review)) {
    return { valid: false, errors: ['Review-Wurzel muss ein JSON-Objekt sein.'] };
  }

  if (review.schemaVersion !== 1) addError(errors, 'schemaVersion', 'Nur Review-Schema-Version 1 ist zulässig.');
  if (review.reviewProtocolId !== REVIEW_PROTOCOL_ID) addError(errors, 'reviewProtocolId', 'Die versionierte Review-Protokoll-ID fehlt oder ist falsch.');
  if (typeof review.reviewedAt !== 'string' || Number.isNaN(Date.parse(review.reviewedAt))) {
    addError(errors, 'reviewedAt', 'Ein gültiger Prüfzeitpunkt fehlt.');
  }

  const captureResult = validateLandmarkExport(capturePayload, {
    verifySourceFiles: options.verifySourceFiles === true,
    repositoryRoot: options.repositoryRoot
  });
  for (const error of captureResult.errors) addError(errors, 'captureExport', error);

  const point = isRecord(capturePayload) && Array.isArray(capturePayload.points) && capturePayload.points.length === 1
    ? capturePayload.points[0]
    : null;
  if (isRecord(capturePayload) && (!Array.isArray(capturePayload.points) || capturePayload.points.length !== 1)) {
    addError(errors, 'captureExport.points', 'Für diesen Review-Schritt muss genau ein real erfasster Punkt vorliegen.');
  }
  if (point && point.landmarkId !== 'left_asis') {
    addError(errors, 'captureExport.points[0].landmarkId', 'Dieser Review-Schritt ist ausschließlich für left_asis.');
  }

  if (!isSha256(captureSha256)) addError(errors, 'captureSha256', 'Der SHA-256-Hash der unveränderten Exportdatei fehlt.');
  if (!isRecord(review.capture)) {
    addError(errors, 'capture', 'Die Bindung an den tatsächlichen Erfassungsexport fehlt.');
  } else {
    const capture = review.capture;
    if (capture.sha256 !== captureSha256 || !isSha256(capture.sha256)) {
      addError(errors, 'capture.sha256', 'Der Review muss exakt an den SHA-256-Hash der übergebenen Exportdatei gebunden sein.');
    }
    const expectedFileName = options.captureFileName ? basename(options.captureFileName) : null;
    if (typeof capture.fileName !== 'string' || capture.fileName.trim() === '' ||
        (expectedFileName && capture.fileName !== expectedFileName)) {
      addError(errors, 'capture.fileName', 'Der Name muss zur tatsächlich geprüften Exportdatei passen.');
    }
    if (point) {
      if (capture.landmarkId !== point.landmarkId) addError(errors, 'capture.landmarkId', 'Landmarken-ID stimmt nicht mit dem Erfassungsexport überein.');
      if (capture.capturedAt !== point.capturedAt) addError(errors, 'capture.capturedAt', 'Erfassungszeitpunkt stimmt nicht mit dem Erfassungsexport überein.');
      if (capture.sourcePartId !== point.sourcePartId) addError(errors, 'capture.sourcePartId', 'Quell-Mesh-ID stimmt nicht mit dem Erfassungsexport überein.');
      if (capture.sourcePath !== point.sourcePath) addError(errors, 'capture.sourcePath', 'Quellpfad stimmt nicht mit dem Erfassungsexport überein.');
      if (capture.sourceGitBlobSha !== point.gitBlobSha) addError(errors, 'capture.sourceGitBlobSha', 'Quell-Blob-ID stimmt nicht mit dem Erfassungsexport überein.');
    }
  }

  if (!isRecord(review.reviewer)) {
    addError(errors, 'reviewer', 'Prüferangaben fehlen.');
  } else {
    const reviewer = review.reviewer;
    if (typeof reviewer.name !== 'string' || reviewer.name.trim().length < 2) {
      addError(errors, 'reviewer.name', 'Name der fachlich prüfenden Person fehlt.');
    }
    if (typeof reviewer.qualification !== 'string' || reviewer.qualification.trim().length < 4) {
      addError(errors, 'reviewer.qualification', 'Fachqualifikation muss angegeben werden.');
    }
    if (reviewer.attestsIndependentAssessment !== true) {
      addError(errors, 'reviewer.attestsIndependentAssessment', 'Die prüfende Person muss die eigenständige fachliche Prüfung ausdrücklich bestätigen.');
    }
    if (reviewer.attestsMirrorOriginConsidered !== true) {
      addError(errors, 'reviewer.attestsMirrorOriginConsidered', 'Die spiegelbildliche Herkunft des linken GLB muss ausdrücklich berücksichtigt werden.');
    }
  }

  const allowedDecisions = ['candidate-supported', 'candidate-rejected', 'deferred'];
  if (!allowedDecisions.includes(review.decision)) {
    addError(errors, 'decision', 'Zulässig sind ausschließlich candidate-supported, candidate-rejected oder deferred.');
  }

  if (!isRecord(review.assessment)) {
    addError(errors, 'assessment', 'Die vollständige fachliche Prüfliste fehlt.');
  } else {
    for (const key of REQUIRED_ASSESSMENTS) {
      if (typeof review.assessment[key] !== 'boolean') {
        addError(errors, 'assessment.' + key, 'Jede Prüffrage muss ausdrücklich mit true oder false bewertet werden.');
      }
    }
    if (review.decision === 'candidate-supported' &&
        REQUIRED_ASSESSMENTS.some(key => review.assessment[key] !== true)) {
      addError(errors, 'assessment', 'Ein unterstützter Kandidat erfordert eine positive Bewertung aller sechs Prüffragen.');
    }
  }

  if (!Array.isArray(review.evidenceImages)) {
    addError(errors, 'evidenceImages', 'Mehransichten-Screenshot-Nachweise müssen als Liste vorliegen.');
  } else {
    if (review.evidenceImages.length < 3) {
      addError(errors, 'evidenceImages', 'Mindestens drei echte Screenshots aus unterschiedlichen Quellachsen sind erforderlich.');
    }
    const seenViews = new Set();
    const seenPaths = new Set();
    const evidenceRoot = options.evidenceRoot || process.cwd();
    review.evidenceImages.forEach((item, index) => {
      const prefix = 'evidenceImages[' + index + ']';
      if (!isRecord(item)) {
        addError(errors, prefix, 'Screenshot-Eintrag muss ein Objekt sein.');
        return;
      }
      if (!SOURCE_AXES.includes(item.sourceAxis)) {
        addError(errors, prefix + '.sourceAxis', 'Quellachse muss eine der sechs mathematischen Ansichten sein.');
      } else if (seenViews.has(item.sourceAxis)) {
        addError(errors, prefix + '.sourceAxis', 'Jede Screenshot-Ansicht muss eine andere Quellachse dokumentieren.');
      } else {
        seenViews.add(item.sourceAxis);
      }
      if (typeof item.path !== 'string' || seenPaths.has(item.path)) {
        addError(errors, prefix + '.path', 'Ein eindeutiger relativer Screenshot-Pfad ist erforderlich.');
      } else {
        seenPaths.add(item.path);
      }
      if (!isSha256(item.sha256)) addError(errors, prefix + '.sha256', 'Der SHA-256-Hash des Screenshots fehlt.');
      const imagePath = resolveEvidenceFile(evidenceRoot, item.path, errors, prefix + '.path');
      if (imagePath && isSha256(item.sha256)) {
        try {
          const bytes = readFileSync(imagePath);
          const actualHash = createHash('sha256').update(bytes).digest('hex');
          if (actualHash !== item.sha256) addError(errors, prefix + '.sha256', 'Screenshot-Hash stimmt nicht mit der tatsächlichen Datei überein.');
          if (!isImageBytes(bytes)) addError(errors, prefix + '.path', 'Die referenzierte Datei ist kein unterstütztes PNG-, JPEG- oder WebP-Bild.');
        } catch (error) {
          addError(errors, prefix + '.path', 'Screenshot-Datei fehlt oder ist nicht lesbar: ' + error.message);
        }
      }
    });
    if (seenViews.size < 3) addError(errors, 'evidenceImages', 'Mindestens drei verschiedene mathematische Quellachsen müssen belegt sein.');
  }

  if (typeof review.rationale !== 'string' || review.rationale.trim().length < 80) {
    addError(errors, 'rationale', 'Eine nachvollziehbare fachliche Begründung mit mindestens 80 Zeichen ist erforderlich.');
  }

  if (!isRecord(review.limitations)) {
    addError(errors, 'limitations', 'Die nicht freigegebenen Systemgrenzen fehlen.');
  } else {
    const limits = review.limitations;
    if (limits.independentLeftSpecimen !== false) addError(errors, 'limitations.independentLeftSpecimen', 'Die linke Quelle bleibt ausdrücklich kein unabhängig beobachtetes Präparat.');
    if (limits.anatomicalApproval !== false) addError(errors, 'limitations.anatomicalApproval', 'Der Review-Bericht darf keine globale anatomische Freigabe erteilen.');
    if (limits.registrationStatus !== 'not-registered') addError(errors, 'limitations.registrationStatus', 'Registrierung muss not-registered bleiben.');
    if (limits.transformComputed !== false) addError(errors, 'limitations.transformComputed', 'Es darf keine Transformation berechnet oder behauptet werden.');
    if (limits.nextLandmarkUnlocked !== false) addError(errors, 'limitations.nextLandmarkUnlocked', 'Die rechte ASIS und weitere Landmarken bleiben gesperrt.');
  }

  return { valid: errors.length === 0, errors };
}

export function createLandmarkReviewTemplate(capturePayload, captureBytes, captureFileName) {
  const captureCheck = validateLandmarkExport(capturePayload, { verifySourceFiles: false });
  if (!captureCheck.valid) {
    throw new Error('Review-Vorlage verweigert: Erfassungsexport ist nicht gültig: ' + captureCheck.errors.join(' | '));
  }
  if (capturePayload.points.length !== 1 || capturePayload.points[0].landmarkId !== 'left_asis') {
    throw new Error('Review-Vorlage wird ausschließlich für genau einen echten left_asis-Erfassungspunkt erstellt.');
  }
  const point = capturePayload.points[0];
  return {
    schemaVersion: 1,
    reviewProtocolId: REVIEW_PROTOCOL_ID,
    createdAt: new Date().toISOString(),
    reviewedAt: '',
    capture: {
      fileName: basename(captureFileName),
      sha256: createHash('sha256').update(captureBytes).digest('hex'),
      landmarkId: point.landmarkId,
      capturedAt: point.capturedAt,
      sourcePartId: point.sourcePartId,
      sourcePath: point.sourcePath,
      sourceGitBlobSha: point.gitBlobSha
    },
    reviewer: {
      name: '',
      qualification: '',
      organization: '',
      attestsIndependentAssessment: false,
      attestsMirrorOriginConsidered: false
    },
    decision: 'deferred',
    assessment: Object.fromEntries(REQUIRED_ASSESSMENTS.map(key => [key, null])),
    evidenceImages: [],
    rationale: '',
    limitations: {
      independentLeftSpecimen: false,
      anatomicalApproval: false,
      registrationStatus: 'not-registered',
      transformComputed: false,
      nextLandmarkUnlocked: false
    }
  };
}

function readCaptureFile(path) {
  const bytes = readFileSync(resolve(path));
  let payload;
  try {
    payload = JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    throw new Error('Erfassungsexport ist kein lesbares JSON: ' + error.message);
  }
  const result = validateLandmarkExport(payload, { verifySourceFiles: true });
  if (!result.valid) throw new Error('Erfassungsexport nicht bestanden: ' + result.errors.join(' | '));
  if (payload.points.length !== 1 || payload.points[0].landmarkId !== 'left_asis') {
    throw new Error('Erwartet wird genau ein real erfasster left_asis-Punkt.');
  }
  return { bytes, payload };
}

function printUsage() {
  console.log('Review-Vorlage an einen echten Export binden:');
  console.log('  node scripts/validate-anatomy-landmark-review.mjs --template <echter-export.json> <review-vorlage.json>');
  console.log('Fachprüfung gegen Export und Screenshot-Dateien validieren:');
  console.log('  node scripts/validate-anatomy-landmark-review.mjs <echter-export.json> <review.json> <evidence-verzeichnis>');
  console.log('Der Validator ändert nie den Erfassungsexport, erzeugt keine Koordinaten und gibt keine weiteren Landmarken frei.');
}

async function runCli() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === '--help') {
    printUsage();
    process.exitCode = args[0] === '--help' ? 0 : 2;
    return;
  }
  if (args[0] === '--template') {
    if (args.length !== 3) {
      printUsage();
      process.exitCode = 2;
      return;
    }
    try {
      const capturePath = resolve(args[1]);
      const { bytes, payload } = readCaptureFile(capturePath);
      const template = createLandmarkReviewTemplate(payload, bytes, capturePath);
      const outputPath = resolve(args[2]);
      writeFileSync(outputPath, JSON.stringify(template, null, 2) + '\n', { flag: 'wx' });
      console.log('Review-Vorlage an echten Export gebunden: ' + outputPath);
      console.log('Die Vorlage ist absichtlich unvollständig (deferred, keine Freigabe, keine Freischaltung).');
    } catch (error) {
      console.error('Review-Vorlage nicht erstellt: ' + error.message);
      process.exitCode = 1;
    }
    return;
  }
  if (args.length !== 3) {
    printUsage();
    process.exitCode = 2;
    return;
  }
  try {
    const capturePath = resolve(args[0]);
    const reviewPath = resolve(args[1]);
    const evidenceRoot = resolve(args[2]);
    const { bytes, payload } = readCaptureFile(capturePath);
    const review = JSON.parse(readFileSync(reviewPath, 'utf8'));
    const digest = createHash('sha256').update(bytes).digest('hex');
    const result = validateLandmarkReview(review, payload, digest, {
      verifySourceFiles: true,
      captureFileName: capturePath,
      evidenceRoot,
      repositoryRoot: fileURLToPath(new URL('../', import.meta.url))
    });
    if (!result.valid) {
      console.error('Fachprüfung NICHT BESTANDEN:');
      for (const error of result.errors) console.error(' - ' + error);
      process.exitCode = 1;
      return;
    }
    console.log('Review-Daten und Screenshot-Hashes bestanden.');
    console.log('Entscheidung: ' + review.decision);
    console.log('Der Erfassungsexport bleibt unverändert; dies ist keine globale anatomische Freigabe.');
    console.log('Die linke Quelle bleibt spiegelbildlich abgeleitet; rechte ASIS, PSIS und Registrierung bleiben gesperrt.');
    console.log('Hinweis: Prüferidentität, Qualifikation und inhaltliche Wahrheit der Bildbeurteilung werden nicht technisch verifiziert.');
  } catch (error) {
    console.error('Fachprüfung konnte nicht validiert werden: ' + error.message);
    process.exitCode = 1;
  }
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) await runCli();

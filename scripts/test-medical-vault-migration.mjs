import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const moduleSource = await readFile(
  new URL('../js/haldo-v183-medical-vault-migration.js', import.meta.url),
  'utf8'
);

const clone = (value) => JSON.parse(JSON.stringify(value));
const sourceRows = {
  'laborwerte-pro': [
    {
      id: 'h167-lab-001',
      name: 'Hb',
      value: '13.2',
      unit: 'g/dL',
      date: '2026-11-20',
      createdAt: '2026-11-20T10:00:00.000Z'
    },
    {
      id: 'h167-lab-002',
      name: 'CRP',
      value: '4.1',
      unit: 'mg/L',
      date: '2026-11-21'
    }
  ],
  'medikamentenplan-pro': [
    {
      id: 'h167-med-001',
      medication: 'Beispielpräparat',
      dose: 'laut Verordnung',
      times: '08:00',
      start: '2026-11-01'
    }
  ]
};
const originalSources = clone(sourceRows);
const requiredPassphrases = {
  'laborwerte-pro': 'Test-Passphrase-Labor-2026',
  'medikamentenplan-pro': 'Test-Passphrase-Med-2026'
};
const targetRecords = new Map();
let targetUnlocked = true;
let nextId = 1;
let exportCalls = 0;
let failNextReadBack = false;
let failReadBackFor = null;
const categoryRegistrations = [];

const existingSourceRecord = sourceRows['laborwerte-pro'][0];
targetRecords.set('target-existing-001', {
  type: 'haldo-medical-record',
  version: 1,
  title: 'HalDo Laborwerte Pro — Hb',
  body: 'Datum: 2026-11-20 · Wert: 13.2 · Einheit: g/dL',
  migration: {
    format: 'haldo-medical-vault-migration-v1',
    sourceAppId: 'laborwerte-pro',
    sourceRecordId: existingSourceRecord.id,
    sourceCreatedAt: existingSourceRecord.createdAt,
    sourceUpdatedAt: ''
  },
  record: clone(existingSourceRecord)
});

const H = {
  Win: { open: () => 'test-window' },
  Registry: {
    featured: [],
    registerCategoryApp: (letter, id) => categoryRegistrations.push({ letter, id })
  },
  Master: { getCategoryApps: () => [] },
  MedicalVault: {
    exportForMigration: async (id, passphrase) => {
      exportCalls += 1;
      const rows = sourceRows[id];
      if (!rows || rows.length === 0) return [];
      if (passphrase !== requiredPassphrases[id]) throw new Error('Quell-Passphrase falsch.');
      return clone(rows);
    }
  },
  DataVault: {
    limits: { maxRecordBytes: 2 * 1024 * 1024, maxRecords: 5000 },
    isUnlocked: () => targetUnlocked,
    getStatus: async () => ({
      vaultExists: true,
      unlocked: targetUnlocked,
      recordCount: targetRecords.size
    }),
    list: async () => Array.from(targetRecords.keys()).map((id) => ({ id })),
    get: async (id) => {
      if (failReadBackFor === id) {
        failReadBackFor = null;
        throw new Error('Simulierter DataVault-Rücklesefehler.');
      }
      return targetRecords.has(id) ? clone(targetRecords.get(id)) : null;
    },
    put: async (payload) => {
      const id = 'target-new-' + String(nextId++).padStart(3, '0');
      targetRecords.set(id, clone(payload));
      if (failNextReadBack) {
        failNextReadBack = false;
        failReadBackFor = id;
      }
      return id;
    }
  }
};

const window = { HalDo: H, crypto: webcrypto, setTimeout: () => 0, confirm: () => true };
vm.runInNewContext(moduleSource, {
  window,
  document: {},
  TextEncoder,
  console: { info() {}, warn() {}, error() {} },
  setTimeout: () => 0
}, { filename: 'js/haldo-v183-medical-vault-migration.js' });

const api = H.MedicalVaultMigration;
assert.ok(api, 'Migration API must be registered.');
assert.equal(api.version, '183.0.0');
assert.equal(H['medical-vault-migration-pro'].implementationKind, 'module');
assert.ok(H.Registry.featured.some((app) => app.id === 'medical-vault-migration-pro'));
assert.deepEqual(categoryRegistrations, [{ letter: 'M', id: 'medical-vault-migration-pro' }]);
assert.equal(
  H.Master.getCategoryApps('M').filter((app) => app.id === 'medical-vault-migration-pro').length,
  1,
  'Migration app must appear exactly once in the dynamic M category.'
);
assert.equal(
  H.Master.getCategoryApps('A').some((app) => app.id === 'medical-vault-migration-pro'),
  false,
  'Migration app must not leak into unrelated A-Z categories.'
);

// The target vault is mandatory and must already be unlocked.
targetUnlocked = false;
const callsBeforeLockedCheck = exportCalls;
await assert.rejects(
  () => api.inspect(requiredPassphrases),
  /DataVault Pro öffnen und entsperren/
);
assert.equal(exportCalls, callsBeforeLockedCheck, 'Locked target must stop before source decryption.');
targetUnlocked = true;

// Preview identifies exact duplicates and does not expose medical field values.
const preview = await api.inspect(requiredPassphrases);
assert.equal(preview.totalRecords, 3);
assert.equal(preview.targetRecords, 1);
assert.equal(preview.alreadyImported, 1);
assert.equal(preview.newRecords, 2);
assert.equal(preview.conflicts, 0);
assert.equal(preview.capacityAvailable, true);
assert.equal(preview.canMigrate, true);
assert.equal(JSON.stringify(preview).includes('13.2'), false, 'Preview must not expose record contents.');
assert.equal(JSON.stringify(preview).includes('Beispielpräparat'), false, 'Preview must not expose medication names.');

// A source edit with unchanged row counts must invalidate the count-only preview.
const beforeStalePreviewAttempt = targetRecords.size;
sourceRows['laborwerte-pro'][1].value = 'changed-after-preview';
await assert.rejects(
  () => api.migrate(requiredPassphrases, preview),
  /Bestand hat sich seit der Prüfung geändert/
);
assert.equal(targetRecords.size, beforeStalePreviewAttempt, 'Changed source contents must stop before any destination write.');
sourceRows['laborwerte-pro'][1].value = originalSources['laborwerte-pro'][1].value;

// A read-back failure is counted accurately, preserves the just-written target
// record, and allows a later idempotent retry to continue with the remaining source.
failNextReadBack = true;
await assert.rejects(
  () => api.migrate(requiredPassphrases, preview),
  (error) => {
    assert.equal(error.migrationReport.imported, 1);
    assert.equal(error.migrationReport.verified, 0);
    assert.equal(error.migrationReport.failed, 1);
    assert.equal(error.migrationReport.sourcePreserved, true);
    return /nicht erfolgreich zurückgelesen und verifiziert/.test(error.message);
  }
);
assert.equal(targetRecords.size, 2, 'The successfully written target copy remains available for safe retry.');

const resumePreview = await api.inspect(requiredPassphrases);
assert.equal(resumePreview.alreadyImported, 2);
assert.equal(resumePreview.newRecords, 1);
assert.equal(resumePreview.canMigrate, true);

const migrated = await api.migrate(requiredPassphrases, resumePreview);
assert.equal(migrated.imported, 1);
assert.equal(migrated.verified, 1);
assert.equal(migrated.failed, 0);
assert.equal(targetRecords.size, 3);
assert.deepEqual(sourceRows, originalSources, 'Source records must remain unchanged.');

const afterMigration = await api.inspect(requiredPassphrases);
assert.equal(afterMigration.totalRecords, 3);
assert.equal(afterMigration.alreadyImported, 3);
assert.equal(afterMigration.newRecords, 0);
assert.equal(afterMigration.conflicts, 0);
assert.equal(afterMigration.canMigrate, false);

// A changed source record under an already migrated source ID is a conflict,
// never an overwrite of the existing DataVault record.
sourceRows['laborwerte-pro'][0].value = 'changed-after-import';
const conflictReport = await api.inspect(requiredPassphrases);
assert.equal(conflictReport.conflicts, 1);
assert.equal(conflictReport.canMigrate, false);
const countBeforeConflict = targetRecords.size;
await assert.rejects(() => api.migrate(requiredPassphrases, conflictReport), /Konflikte/);
assert.equal(targetRecords.size, countBeforeConflict, 'Conflict must stop before writing.');

// Duplicate source IDs stop the process before any destination write.
sourceRows['laborwerte-pro'].push(clone(sourceRows['laborwerte-pro'][0]));
await assert.rejects(() => api.inspect(requiredPassphrases), /Doppelte Quell-Datensatz-ID/);
sourceRows['laborwerte-pro'].pop();

// Capacity is checked before any destination write.
sourceRows['laborwerte-pro'][0].id = 'h167-lab-new-id';
sourceRows['laborwerte-pro'][0].value = '13.2';
H.DataVault.limits.maxRecords = targetRecords.size;
const capacityReport = await api.inspect(requiredPassphrases);
assert.equal(capacityReport.capacityAvailable, false);
assert.equal(capacityReport.canMigrate, false);
const countBeforeCapacity = targetRecords.size;
await assert.rejects(() => api.migrate(requiredPassphrases, capacityReport), /Kapazität/);
assert.equal(targetRecords.size, countBeforeCapacity);

// Per-record target size limit is checked before any write.
H.DataVault.limits.maxRecords = 5000;
H.DataVault.limits.maxRecordBytes = 256;
sourceRows['laborwerte-pro'][0].largeNote = 'x'.repeat(1000);
await assert.rejects(() => api.inspect(requiredPassphrases), /Größenlimit/);
delete sourceRows['laborwerte-pro'][0].largeNote;
sourceRows['laborwerte-pro'][0].id = originalSources['laborwerte-pro'][0].id;

assert.deepEqual(sourceRows, originalSources, 'No test path may mutate source records.');
console.log('PASS  v183 Medical Vault migration contract: registration, unlock gate, preview privacy, SHA-256 source snapshot, accurate write/read-back failure reporting, partial-import resume, idempotency, conflict stop, duplicate IDs, capacity and size limits.');

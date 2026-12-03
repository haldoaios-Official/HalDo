import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const html = read('index.html');
const center = read('js/haldo-system-center.js');
const manifest = JSON.parse(read('app-acceptance-evidence.json'));
const workflow = read('.github/workflows/validate-app-inventory-audit.yml');
const arztbuchWorkflow = read('.github/workflows/validate-arztbuch-vault.yml');
const auditDoc = read('docs/HALDO_APP_INVENTORY_AUDIT.md');
const gateDoc = read('docs/HALDO_APP_ACCEPTANCE_GATE.md');

function sourceBlock(source, start, end, label) {
  const a = source.indexOf(start);
  assert.notEqual(a, -1, 'Missing ' + label + ' start');
  const b = source.indexOf(end, a);
  assert.notEqual(b, -1, 'Missing ' + label + ' end');
  return source.slice(a, b);
}

assert.equal(manifest.schemaVersion, 1);
assert.equal(manifest.product, 'HalDo AI OS Pro Max Professional');
assert.equal(manifest.snapshot.sourceCommit, '68331bd3841fd0d0dc4d87573b1b67de54085a28');
assert.ok(/^[0-9a-f]{40}$/.test(manifest.snapshot.testedCommit));
assert.ok(/^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(manifest.snapshot.lastSuccessfulRunUrl));
assert.equal(manifest.policy.defaultStatus, 'unverified');
assert.equal(manifest.policy.technicalPresenceIsAcceptance, false);

const gates = manifest.policy.requiredReleaseGates;
assert.equal(gates.length, 9);
assert.equal(new Set(gates.map((gate) => gate.id)).size, gates.length);
for (const gate of gates) assert.ok(gate.id && gate.label);

const registryBlock = sourceBlock(html, 'const featured = [', '\n  ];', 'base Registry');
const baseIds = [...registryBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((m) => m[1]);
assert.equal(baseIds.length, 72);
assert.equal(new Set(baseIds).size, 72);

const dynamicRegistryIds = [
  'chat-pro','documents','update-center','backup-recovery','language-voice','ai-voice-core',
  'system-diagnostics','bibliothek','inventar','mindmap','haushalt','keyboard-pro','datei-konverter','jarvis',
  'laborwerte-pro','medikamentenplan-pro','pflegeprotokoll-pro','arzttermine-pro',
  'krankheitslexikon-pro','medikamentenlexikon-pro','pdf-center','document-scanner',
  'privacy-center','data-vault'
];
assert.ok(center.includes("id: 'system-center'"));
const registryIds = [...baseIds, ...dynamicRegistryIds, 'system-center'];
assert.equal(registryIds.length, 97);
assert.equal(new Set(registryIds).size, 97);

const categoryBlock = sourceBlock(html, 'const categoryApps = {', '\n  };', 'A-Z map');
const categoryEntries = [...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26);
const categoryMap = Object.fromEntries(categoryEntries.map((m) => [
  m[1], [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1])
]));
const staticIds = Object.values(categoryMap).flat();
const uniqueStaticIds = [...new Set(staticIds)];
assert.equal(staticIds.length, 123);
assert.equal(uniqueStaticIds.length, 123);

const moduleCategoryAdditions = {
  A:['jarvis'], B:['bibliothek'], I:['inventar'], M:['mindmap','medikamentenplan-pro','medikamentenlexikon-pro'],
  G:['haushalt'], K:['keyboard-pro','krankheitslexikon-pro'], X:['datei-konverter'],
  D:['pflegeprotokoll-pro','arzttermine-pro','document-scanner','data-vault'],
  L:['laborwerte-pro'], P:['privacy-center'], S:['system-center','pdf-center']
};
assert.ok(html.includes("var letter={bibliothek:'B',inventar:'I',mindmap:'M'}"));
assert.ok(html.includes("letters={haushalt:'G','keyboard-pro':'K','datei-konverter':'X'}"));
const moduleCategoryIds = Object.values(moduleCategoryAdditions).flat();
for (const id of moduleCategoryIds) {
  assert.ok(registryIds.includes(id), 'Module-owned category entry is not registered: ' + id);
  assert.ok(!uniqueStaticIds.includes(id), 'Module-owned category entry is duplicated in the static map: ' + id);
}

const configuredIds = [...uniqueStaticIds, ...moduleCategoryIds];
assert.equal(configuredIds.length, 141);
assert.equal(new Set(configuredIds).size, 141);
const registrySet = new Set(registryIds);
const missingRegistryRefs = configuredIds.filter((id) => !registrySet.has(id));
const registryWithoutCategory = registryIds.filter((id) => !configuredIds.includes(id));
assert.equal(missingRegistryRefs.length, 44);
assert.equal(registryWithoutCategory.length, 0);

const renderedByCategory = Object.fromEntries(Object.keys(categoryMap).map((key) => [
  key,
  [...new Set(categoryMap[key].filter((id) => registrySet.has(id)))].concat(moduleCategoryAdditions[key] || [])
]));
const renderedPlacements = Object.values(renderedByCategory).flat();
const renderedUniqueApps = [...new Set(renderedPlacements)];
assert.equal(renderedPlacements.length, 97);
assert.equal(renderedUniqueApps.length, 97);

// This is the last fully accepted main-branch snapshot before the v167-v182 candidate.
// Candidate counts below are asserted independently; historical evidence is not rewritten.
assert.deepEqual(manifest.snapshot.runtimeCategorySnapshot, {
  categories:26,
  configuredPlacements:131,
  configuredUniqueIds:131,
  renderedPlacements:87,
  renderedUniqueAppIds:87,
  unresolvedCategoryReferences:44,
  registryAppsWithoutCategory:0
});

const evidence = manifest.evidence;
const evidenceIds = evidence.map((entry) => entry.appId);
assert.equal(new Set(evidenceIds).size, evidenceIds.length);
assert.deepEqual([...evidenceIds].sort(), ['anatomy','arztbuch','system-center']);
assert.ok(!evidenceIds.includes('jarvis'), 'Jarvis must remain unverified until its own release evidence is complete.');

function isAccepted(record) {
  if (!record || record.maturity !== 'accepted') return false;
  const completeGates = gates.every((gate) => {
    const result = record.gateResults && record.gateResults[gate.id];
    return result && (result.status === 'passed' ||
      (result.status === 'not-applicable' && typeof result.reason === 'string' && result.reason.trim()));
  });
  const completeTests = Array.isArray(record.testSuites) && record.testSuites.length > 0 &&
    record.testSuites.every((suite) => suite.passedChecks > 0 &&
      suite.passedChecks === suite.totalChecks &&
      suite.lastSuccessfulCommit === manifest.snapshot.testedCommit);
  return completeGates && completeTests && Array.isArray(record.openGates) && record.openGates.length === 0;
}
function hasPassingSuite(record) {
  return Array.isArray(record.testSuites) && record.testSuites.some((suite) =>
    suite.passedChecks > 0 && suite.passedChecks === suite.totalChecks);
}
for (const record of evidence) {
  assert.ok(registrySet.has(record.appId), 'Evidence references unknown app: ' + record.appId);
  assert.equal(record.maturity, 'partial');
  assert.equal(record.openGates.length, gates.length);
  assert.ok(hasPassingSuite(record));
  for (const suite of record.testSuites) {
    assert.ok(existsSync(new URL('../' + suite.testFile, import.meta.url)), 'Missing test: ' + suite.testFile);
    assert.ok(existsSync(new URL('../' + suite.workflowFile, import.meta.url)), 'Missing workflow: ' + suite.workflowFile);
    const suiteWorkflow = suite.workflowFile === '.github/workflows/validate-arztbuch-vault.yml'
      ? arztbuchWorkflow : workflow;
    assert.ok(suiteWorkflow.includes('node ' + suite.testFile),
      'CI workflow ' + suite.workflowFile + ' does not run ' + suite.testFile);
    assert.equal(suite.passedChecks, suite.totalChecks);
    assert.equal(suite.lastSuccessfulCommit, manifest.snapshot.testedCommit);
    assert.ok(/^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(suite.lastSuccessfulRunUrl));
  }
}
assert.equal(evidence.filter(isAccepted).length, 0);
const partial = evidence.filter((entry) => !isAccepted(entry) && hasPassingSuite(entry)).length;
assert.equal(partial, 3);
assert.equal(registryIds.length - partial, 94);

assert.ok(center.includes("['acceptance','Qualitätsfreigabe']"));
assert.ok(center.includes('function hasCompleteReleaseGates(record, manifest)'));
assert.ok(center.includes('function renderAcceptance(apps, categories)'));
assert.ok(center.includes("window.fetch('app-acceptance-evidence.json'"));
assert.ok(center.includes('record.openGates.length !== 0'));
assert.ok(center.includes('suite.lastSuccessfulCommit === (manifest.snapshot && manifest.snapshot.testedCommit)'));
assert.ok(center.includes('runtimeCategorySnapshot'));
assert.ok(gateDoc.includes('87 Platzierungen (87 unterschiedliche Apps)'));
assert.ok(gateDoc.includes('| Registry-Apps ohne A–Z-Zuordnung | 0 |'));
assert.ok(auditDoc.includes('**87**'));

console.log('HalDo app acceptance gate: PASS');
console.log('Candidate Registry: 97 apps; A-Z: 26 categories; configured: 141/141; visible: 97/97.');
console.log('Unresolved A-Z plan references: 44; Registry apps without category: 0.');
console.log('Acceptance: 0 fully accepted; 3 previously partially documented; 94 with app-specific acceptance still open. New v167-v182 modules remain unverified until individual acceptance evidence is added.');
console.log('Evidence test files, CI workflow paths, commit identities and all nine release gates verified.');

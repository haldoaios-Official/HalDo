import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const systemCenter = read('js/haldo-system-center.js');
const manifest = JSON.parse(read('app-acceptance-evidence.json'));
const workflow = read('.github/workflows/validate-app-inventory-audit.yml');

function sourceBlock(source, startMarker, endMarker, label) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'Missing ' + label + ' start marker');
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'Missing ' + label + ' end marker');
  return source.slice(start, end);
}

assert.equal(manifest.schemaVersion, 1, 'Acceptance evidence schema must be version 1');
assert.equal(manifest.product, 'HalDo AI OS Pro Max Professional');
assert.equal(manifest.snapshot.sourceCommit, '68331bd3841fd0d0dc4d87573b1b67de54085a28');
assert.ok(/^[0-9a-f]{40}$/.test(manifest.snapshot.testedCommit), 'Evidence must identify the tested commit');
assert.ok(/^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(manifest.snapshot.lastSuccessfulRunUrl));
assert.equal(manifest.policy.technicalPresenceIsAcceptance, false);
assert.equal(manifest.policy.defaultStatus, 'unverified');

const requiredGates = manifest.policy.requiredReleaseGates;
assert.ok(Array.isArray(requiredGates) && requiredGates.length >= 8, 'At least eight release gates must be defined');
assert.equal(new Set(requiredGates.map((gate) => gate.id)).size, requiredGates.length, 'Release gate IDs must be unique');
for (const gate of requiredGates) assert.ok(gate.id && gate.label, 'Each release gate needs a stable ID and readable label');

const registryBlock = sourceBlock(html, 'const featured = [', '\n  ];', 'base Registry');
const baseIds = [...registryBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((match) => match[1]);
const dynamicIds = [
  'chat-pro', 'documents', 'update-center', 'backup-recovery',
  'language-voice', 'ai-voice-core', 'system-diagnostics',
  'bibliothek', 'inventar', 'mindmap', 'haushalt',
  'keyboard-pro', 'datei-konverter'
];
assert.equal(baseIds.length, 72);
assert.equal(new Set(baseIds).size, baseIds.length);
assert.ok(systemCenter.includes("id: 'system-center'"), 'System Center must register its own Registry entry');
const registryIds = [...baseIds, ...dynamicIds, 'system-center'];
assert.equal(registryIds.length, 86);
assert.equal(new Set(registryIds).size, 86, 'The live Registry must contain unique stable IDs');

const categoryBlock = sourceBlock(html, 'const categoryApps = {', '\n  };', 'A-Z category map');
const categoryEntries = [...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26);
const categoryIds = categoryEntries.flatMap((match) => [...match[2].matchAll(/'([^']+)'/g)].map((item) => item[1]));
const uniqueCategoryIds = [...new Set(categoryIds)];
const dynamicCategoryIds = ['bibliothek','inventar','mindmap','haushalt','keyboard-pro','datei-konverter'];
assert.ok(html.includes("var letter={bibliothek:'B',inventar:'I',mindmap:'M'}"));
assert.ok(html.includes("letters={haushalt:'G','keyboard-pro':'K','datei-konverter':'X'}"));
const configuredCategoryIds = [...uniqueCategoryIds, ...dynamicCategoryIds, 'system-center'];
const missingRegistry = uniqueCategoryIds.filter((id) => !registryIds.includes(id));
const unassignedRegistry = registryIds.filter((id) => !configuredCategoryIds.includes(id));
assert.equal(categoryIds.length, 140);
assert.equal(uniqueCategoryIds.length, 107);
assert.equal(categoryIds.length + dynamicCategoryIds.length + 1, 147);
assert.equal(new Set(configuredCategoryIds).size, 114);
assert.equal(missingRegistry.length, 44);
assert.equal(unassignedRegistry.length, 16);
const categoryMap = Object.fromEntries(categoryEntries.map((match) => [
  match[1], [...match[2].matchAll(/'([^']+)'/g)].map((item) => item[1])
]));
const registrySet = new Set(registryIds);
const runtimeCategoryAdditions = {
  B:['bibliothek'], I:['inventar'], M:['mindmap'],
  G:['haushalt'], K:['keyboard-pro'], X:['datei-konverter'], S:['system-center']
};
const renderedCategoryMap = Object.fromEntries(Object.keys(categoryMap).map((key) => [
  key,
  [...new Set(categoryMap[key].filter((id) => registrySet.has(id)))].concat(runtimeCategoryAdditions[key] || [])
]));
const renderedPlacements = Object.values(renderedCategoryMap).flat();
const renderedUniqueApps = [...new Set(renderedPlacements)];
assert.equal(renderedPlacements.length, 103);
assert.equal(renderedUniqueApps.length, 70);
assert.deepEqual(manifest.snapshot.runtimeCategorySnapshot, {
  categories:26,
  configuredPlacements:147,
  configuredUniqueIds:114,
  renderedPlacements:103,
  renderedUniqueAppIds:70,
  unresolvedCategoryReferences:44,
  registryAppsWithoutCategory:16
});

assert.ok(Array.isArray(manifest.evidence), 'Evidence must be an array');
const evidenceIds = manifest.evidence.map((entry) => entry.appId);
assert.equal(new Set(evidenceIds).size, evidenceIds.length, 'An app may have only one consolidated evidence record');
for (const entry of manifest.evidence) {
  assert.ok(registryIds.includes(entry.appId), 'Evidence references an unknown app: ' + entry.appId);
  assert.ok(entry.maturity === 'partial' || entry.maturity === 'accepted');
  assert.ok(Array.isArray(entry.testSuites) && entry.testSuites.length > 0);
  assert.ok(Array.isArray(entry.openGates));
  for (const gate of entry.openGates) assert.ok(requiredGates.some((item) => item.id === gate));
  for (const suite of entry.testSuites) {
    assert.ok(existsSync(new URL('../' + suite.testFile, import.meta.url)), 'Missing test file: ' + suite.testFile);
    assert.ok(existsSync(new URL('../' + suite.workflowFile, import.meta.url)), 'Missing workflow file: ' + suite.workflowFile);
    assert.ok(workflow.includes('node ' + suite.testFile), 'CI workflow does not execute ' + suite.testFile);
    assert.ok(Number.isInteger(suite.passedChecks) && Number.isInteger(suite.totalChecks));
    assert.ok(suite.passedChecks > 0 && suite.passedChecks <= suite.totalChecks);
    assert.ok(/^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(suite.lastSuccessfulRunUrl));
    assert.ok(/^[0-9a-f]{40}$/.test(suite.lastSuccessfulCommit));
    const testSource = read(suite.testFile);
    if (suite.id === 'system-center-main-browser') {
      assert.equal([...testSource.matchAll(/\bpass\('/g)].length, suite.totalChecks);
    } else if (suite.id === 'anatomy-main-browser') {
      assert.equal([...testSource.matchAll(/console\.log\('PASS /g)].length, suite.totalChecks);
    }
  }

  if (entry.maturity === 'partial') {
    assert.ok(entry.testSuites.some((suite) => suite.passedChecks > 0 && suite.passedChecks === suite.totalChecks),
      'Partial status requires at least one passing app-specific suite: ' + entry.appId);
    assert.ok(entry.openGates.length > 0, 'Partial status must retain open gates: ' + entry.appId);
  }
  if (entry.maturity === 'accepted') {
    const gateResults = entry.gateResults || {};
    for (const gate of requiredGates) {
      const result = gateResults[gate.id];
      assert.ok(result && (
        result.status === 'passed' ||
        (result.status === 'not-applicable' && typeof result.reason === 'string' && result.reason.trim().length > 0)
      ), 'Accepted app ' + entry.appId + ' is missing a passed or justified gate: ' + gate.id);
    }
    assert.equal(entry.openGates.length, 0);
    assert.ok(entry.testSuites.every((suite) => suite.passedChecks === suite.totalChecks));
    assert.ok(entry.testSuites.every((suite) => suite.lastSuccessfulCommit === manifest.snapshot.testedCommit),
      'Accepted app test evidence must match the manifest tested commit: ' + entry.appId);
  }
}

assert.ok(evidenceIds.includes('anatomy'), 'Anatomy must retain its checked-in browser evidence record');
assert.ok(evidenceIds.includes('system-center'), 'System Center must retain its checked-in browser evidence record');
function isAcceptedEvidence(record) {
  if (!record || record.maturity !== 'accepted') return false;
  const gatesComplete = requiredGates.length > 0 && requiredGates.every((gate) => {
    const result = record.gateResults && record.gateResults[gate.id];
    return result && (result.status === 'passed' ||
      (result.status === 'not-applicable' && typeof result.reason === 'string' && result.reason.trim().length > 0));
  });
  const testsComplete = record.testSuites.every((suite) => suite.passedChecks > 0 && suite.passedChecks === suite.totalChecks);
  return !!(gatesComplete && testsComplete);
}
function hasPassingSuite(record) {
  return Array.isArray(record.testSuites) && record.testSuites.some((suite) => suite.passedChecks > 0 && suite.passedChecks === suite.totalChecks);
}
const acceptedCount = manifest.evidence.filter(isAcceptedEvidence).length;
const partialCount = manifest.evidence.filter((entry) => !isAcceptedEvidence(entry) && hasPassingSuite(entry)).length;
const unverifiedCount = registryIds.length - acceptedCount - partialCount;

assert.ok(systemCenter.includes("['acceptance','Qualitätsfreigabe']"));
assert.ok(systemCenter.includes('function renderAcceptance(apps, categories)'));
assert.ok(systemCenter.includes('function hasCompleteReleaseGates(record, manifest)'));
assert.ok(systemCenter.includes('manifest.snapshot.runtimeCategorySnapshot'), 'A-Z unresolved-reference counts must come from the source-backed snapshot, not the filtered visible list.');
assert.ok(systemCenter.includes('renderedCategoryPlacements'), 'The quality dashboard must distinguish rendered A-Z entries from raw category references.');
assert.ok(systemCenter.includes('record.openGates.length !== 0'), 'Runtime acceptance must fail closed while any gate remains open');
assert.ok(systemCenter.includes('suite.lastSuccessfulCommit === (manifest.snapshot && manifest.snapshot.testedCommit)'), 'Runtime acceptance must match evidence to the tested manifest commit');
assert.ok(systemCenter.includes("window.fetch('app-acceptance-evidence.json'"));

console.log('HalDo app acceptance gate: PASS');
console.log('Registry: ' + registryIds.length + ' apps; A-Z: ' + categoryEntries.length + ' categories; unresolved A-Z IDs: ' + missingRegistry.length);
console.log('A-Z configured: ' + manifest.snapshot.runtimeCategorySnapshot.configuredPlacements + ' placements / ' + manifest.snapshot.runtimeCategorySnapshot.configuredUniqueIds + ' IDs; visible: ' + manifest.snapshot.runtimeCategorySnapshot.renderedPlacements + ' placements / ' + manifest.snapshot.runtimeCategorySnapshot.renderedUniqueAppIds + ' apps; unresolved references: ' + manifest.snapshot.runtimeCategorySnapshot.unresolvedCategoryReferences + '; Registry apps without category: ' + manifest.snapshot.runtimeCategorySnapshot.registryAppsWithoutCategory + '.');
console.log('Acceptance: ' + acceptedCount + ' fully accepted; ' + partialCount + ' partially browser-tested; ' + unverifiedCount + ' with app-specific acceptance still open.');
console.log('Evidence: test files, CI workflow paths, pass counts, commit identities and release-gate requirements verified.');

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const center = read('HalDo/apps/system-center/haldo-system-center.js');
const triage = JSON.parse(read('haldo-az-id-triage.json'));
const doc = read('docs/HALDO_AZ_ID_TRIAGE.md');
// Source line numbers are checked against the branch/commit recorded in the triage manifest.
// When source markers move or an app is consolidated, refresh the manifest and documentation together.

assert.equal(triage.schemaVersion, 1);
assert.equal(triage.source.branch, 'main',
  'The A-Z triage evidence must reference the canonical main branch.');
assert.match(triage.source.commit, /^[0-9a-f]{40}$/,
  'The A-Z triage source snapshot must record a full Git commit SHA.');

const categoriesBlock = html.slice(
  html.indexOf('const categoryApps = {'),
  html.indexOf('\n  };', html.indexOf('const categoryApps = {'))
);
assert.ok(categoriesBlock.length > 0, 'Main A-Z category map must exist');
const categoryEntries = [...categoriesBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26, 'All 26 A-Z categories must remain present');
const categoryById = new Map();
for (const match of categoryEntries) {
  const category = match[1];
  for (const idMatch of match[2].matchAll(/'([^']+)'/g)) {
    const id = idMatch[1];
    if (!categoryById.has(id)) categoryById.set(id, []);
    categoryById.get(id).push(category);
  }
}

const baseBlockStart = html.indexOf('const featured = [');
assert.notEqual(baseBlockStart, -1);
const baseBlockEnd = html.indexOf('\n  ];', baseBlockStart);
assert.notEqual(baseBlockEnd, -1);
const baseIds = [...html.slice(baseBlockStart, baseBlockEnd).matchAll(/\bid\s*:\s*'([^']+)'/g)].map((m) => m[1]);
const dynamicIds = [
  'chat-pro','documents','update-center','backup-recovery','language-voice','ai-voice-core',
  'system-diagnostics','bibliothek','inventar','mindmap','haushalt','keyboard-pro','emoji-pro','datei-konverter','jarvis','system-center','router-ai-pro','car-kitt-ai-pro','security-camera-ai-pro','gallery','devtools','fitness','trip','packing','anwaelte-pro','data-vault','gesetze-pro','logo-patent-pro'
];
const liveRegistryIds = new Set([...baseIds, ...dynamicIds]);
assert.equal(liveRegistryIds.size, 100);
const missingRegistryIds = [...categoryById.keys()].filter((id) => !liveRegistryIds.has(id));
assert.equal(categoryById.size, 120, 'The live A-Z map must contain 120 unique configured IDs after consolidating developer subtools.');
assert.equal(missingRegistryIds.length, 35);
assert.ok(doc.includes('120 eindeutige konfigurierte IDs'));
assert.ok(doc.includes('35 IDs in der Live-Registry'));
assert.ok(doc.includes('15 Registry-IDs'));
const moduleCategoryAssignments = [
  'bibliothek','inventar','mindmap','haushalt','keyboard-pro','datei-konverter',
  'jarvis','router-ai-pro','car-kitt-ai-pro','security-camera-ai-pro','anwaelte-pro','data-vault','gesetze-pro','logo-patent-pro'
];
const registryWithoutStaticCategoryIds = [...liveRegistryIds].filter((id) => !categoryById.has(id));
assert.equal(registryWithoutStaticCategoryIds.length, 15,
  'The 11 dynamically assigned IDs must remain absent from the static category map to avoid duplicate placements.');
assert.deepEqual(
  registryWithoutStaticCategoryIds.slice().sort(),
  [...moduleCategoryAssignments,'system-center'].sort(),
  'Every live Registry ID absent from the static map must be assigned by exactly one module-level A-Z extension.'
);
assert.ok(doc.includes('15 eindeutige Laufzeit-Zuordnungen'));
assert.ok(doc.includes('100 Platzierungen, 100 eindeutige Registry-Apps'));
assert.ok(doc.includes('0 Registry-Apps ohne Laufzeit-Kategorie'));

const consolidatedDeveloperIds = new Set(triage.resolvedByCanonicalWorkbench || []);
assert.deepEqual([...consolidatedDeveloperIds].sort(), ['code-editor','debugger','devtools','terminal'],
  'Former developer entries remain traceable but are consolidated under the canonical devtools Workbench.');
const allRecords = triage.records;
assert.equal(allRecords.length, 39, 'The historical A-Z evidence set must retain all 39 source records.');
const records = allRecords.filter((record) => !consolidatedDeveloperIds.has(record.id));
assert.equal(records.length, 35, 'Exactly 35 unresolved A-Z IDs must retain active triage records.');
const ids = records.map((record) => record.id);
assert.equal(new Set(ids).size, ids.length, 'Active triage IDs must be unique.');
assert.deepEqual([...ids].sort(), [...missingRegistryIds].sort(),
  'Active triage must cover exactly the current category IDs missing from the live Registry.');

const allowedClasses = new Set([
  'real-inline-module','rule-based-chat-prototype','persistent-basic','medical-prototype','medical-static-data',
  'calculator-basic','medical-static-reference','wellbeing-timer-prototype','link-directory',
  'template-generator','persistent-time-tracker','persistent-kanban','generic-text-shell',
  'file-export-tool','generic-list-shell','simplified-financial-calculator',
  'persistent-ledger-basic','external-api-viewer','static-sample-data',
  'outdated-financial-calculator','media-player-basic','store-backed-viewer',
  'embedded-browser-prototype','search-shortcut','legacy-overlap','persistent-trip-list',
  'persistent-checklist','static-multilingual-phrase-list','static-reference-list',
  'unsafe-in-page-code-execution','worker-execution-network-enabled','worker-execution-sandbox-candidate','limited-command-simulator','browser-http-client',
  'destructive-maintenance-tool','app-submenu'
]);
for (const record of records) {
  assert.ok(/^[A-Z]$/.test(record.category), 'Invalid A-Z category for ' + record.id);
  assert.ok(categoryById.get(record.id)?.includes(record.category), 'Wrong A-Z category for ' + record.id);
  assert.ok(record.name && record.finding && record.nextAction && record.launcher);
  assert.ok(allowedClasses.has(record.classification), 'Unknown implementation classification for ' + record.id);
  const source = record.sourceFile === 'index.html' ? html
    : record.sourceFile === 'backup.js' ? read('backup.js')
    : record.sourceFile === 'HalDo/apps/developer-workbench/haldo-developer-workbench.js' ? read(record.sourceFile) : null;
  assert.ok(source, 'Unknown or unsupported evidence source for ' + record.id);
  const markerPosition = source.indexOf(record.sourceMarker);
  assert.notEqual(markerPosition, -1, 'Missing source marker for ' + record.id + ': ' + record.sourceMarker);
  assert.equal(source.indexOf(record.sourceMarker, markerPosition + record.sourceMarker.length), -1,
    'Source marker must uniquely identify ' + record.id + ': ' + record.sourceMarker);
  const actualSourceLine = source.slice(0, markerPosition).split('\n').length;
  assert.equal(record.sourceLine, actualSourceLine,
    'Stale source line for ' + record.id + ': expected ' + actualSourceLine + ', got ' + record.sourceLine);
  assert.ok(Number.isInteger(record.sourceLine) && record.sourceLine > 0);
  assert.ok(doc.includes('`' + record.id + '`'), 'Documentation must include ' + record.id);
  assert.ok(doc.includes('`' + record.sourceFile + ':' + record.sourceLine + '`'),
    'Audit document must cite the refreshed source line for ' + record.id);
}
assert.ok(allRecords.some((record) => record.id === 'code-editor' && record.classification === 'worker-execution-sandbox-candidate'),
  'The Code Editor must remain explicitly marked as a pending isolated-sandbox candidate until Chromium proof passes.');
assert.ok(records.some((record) => record.id === 'backup' && record.classification === 'legacy-overlap'),
  'Backup/Backup-Recovery overlap must remain explicitly triaged');
assert.ok(center.includes("['acceptance','Qualitätsfreigabe']"), 'System Center quality gate must remain integrated');

console.log('HalDo A-Z triage contract: PASS');
console.log('26 categories; ' + categoryById.size + ' configured A-Z IDs; ' + liveRegistryIds.size + ' live registry IDs; ' + records.length + ' unresolved category IDs; ' + consolidatedDeveloperIds.size + ' consolidated developer entries; ' + registryWithoutStaticCategoryIds.length + ' module-assigned live registry IDs.');
console.log('No category gap is silently treated as a finished app; medical, financial, security, generic-shell and link-hub cases are classified.');

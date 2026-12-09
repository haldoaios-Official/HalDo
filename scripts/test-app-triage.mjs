import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const center = read('HalDo/apps/system-center/haldo-system-center.js');
const triage = JSON.parse(read('haldo-az-id-triage.json'));
const doc = read('docs/HALDO_AZ_ID_TRIAGE.md');

assert.equal(triage.schemaVersion, 1);
assert.ok(typeof triage.source.branch === 'string' && triage.source.branch.trim().length > 0,
  'Triage source branch must be recorded');
assert.match(triage.source.commit, /^[a-f0-9]{40}$/,
  'Triage source commit must be a full Git SHA');
assert.equal(triage.source.file, 'index.html', 'Triage source file must be the audited main-shell file');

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
  'system-diagnostics','bibliothek','inventar','mindmap','haushalt','keyboard-pro','datei-konverter','jarvis','system-center','router-ai-pro','car-kitt-ai-pro','security-camera-ai-pro','gallery','fitness'
];
const liveRegistryIds = new Set([...baseIds, ...dynamicIds]);
assert.equal(liveRegistryIds.size, 92);
const missingRegistryIds = [...categoryById.keys()].filter((id) => !liveRegistryIds.has(id));
assert.equal(missingRegistryIds.length, 42);

const records = triage.records;
assert.equal(records.length, 42, 'Every unresolved A-Z ID must have an individual triage record');
const ids = records.map((record) => record.id);
assert.equal(new Set(ids).size, ids.length, 'Triage IDs must be unique');
assert.deepEqual([...ids].sort(), [...missingRegistryIds].sort(),
  'Triage must cover exactly the current category IDs missing from the live Registry');

const allowedClasses = new Set([
  'real-inline-module','rule-based-chat-prototype','persistent-basic','medical-prototype','medical-static-data',
  'calculator-basic','medical-static-reference','wellbeing-timer-prototype','link-directory',
  'template-generator','persistent-time-tracker','persistent-kanban','generic-text-shell',
  'file-export-tool','generic-list-shell','simplified-financial-calculator',
  'persistent-ledger-basic','external-api-viewer','static-sample-data',
  'outdated-financial-calculator','media-player-basic','store-backed-viewer',
  'embedded-browser-prototype','search-shortcut','legacy-overlap','persistent-trip-list',
  'persistent-checklist','static-multilingual-phrase-list','static-reference-list',
  'unsafe-in-page-code-execution','worker-execution-network-enabled','limited-command-simulator','browser-http-client',
  'destructive-maintenance-tool','app-submenu'
]);
for (const record of records) {
  assert.ok(/^[A-Z]$/.test(record.category), 'Invalid A-Z category for ' + record.id);
  assert.ok(categoryById.get(record.id)?.includes(record.category), 'Wrong A-Z category for ' + record.id);
  assert.ok(record.name && record.finding && record.nextAction && record.launcher);
  assert.ok(allowedClasses.has(record.classification), 'Unknown implementation classification for ' + record.id);
  const source = record.sourceFile === 'index.html' ? html
    : record.sourceFile === 'backup.js' ? read('backup.js') : null;
  assert.ok(source, 'Unknown or unsupported evidence source for ' + record.id);
  assert.ok(source.includes(record.sourceMarker), 'Missing source marker for ' + record.id + ': ' + record.sourceMarker);
  assert.ok(Number.isInteger(record.sourceLine) && record.sourceLine > 0);
  assert.ok(doc.includes('`' + record.id + '`'), 'Documentation must include ' + record.id);
}
assert.ok(records.some((record) => record.id === 'code-editor' && record.classification === 'worker-execution-network-enabled'),
  'The Code Editor must retain an explicit worker/network capability security classification');
assert.ok(records.some((record) => record.id === 'backup' && record.classification === 'legacy-overlap'),
  'Backup/Backup-Recovery overlap must remain explicitly triaged');
assert.ok(center.includes("['acceptance','Qualitätsfreigabe']"), 'System Center quality gate must remain integrated');

console.log('HalDo A-Z triage contract: PASS');
console.log('26 categories; ' + records.length + ' missing Registry IDs have individual source-backed triage records.');
console.log('No category gap is silently treated as a finished app; medical, financial, security, generic-shell and link-hub cases are classified.');

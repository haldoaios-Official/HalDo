import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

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
  'system-diagnostics','bibliothek','inventar','mindmap','haushalt','keyboard-pro','emoji-pro','datei-konverter','jarvis','system-center','router-ai-pro','car-kitt-ai-pro','security-camera-ai-pro','gallery','devtools','fitness','trip','packing','anwaelte-pro','data-vault','gesetze-pro','logo-patent-pro','meeting'
];
const liveRegistryIds = new Set([...baseIds, ...dynamicIds]);
assert.equal(liveRegistryIds.size, 99);
const missingRegistryIds = [...categoryById.keys()].filter((id) => !liveRegistryIds.has(id));
assert.equal(categoryById.size, 117, 'The live A-Z map must contain 117 unique configured IDs after consolidating developer subtools and the Statistics/Workout aliases.');
assert.equal(missingRegistryIds.length, 33);
assert.ok(doc.includes('117 eindeutige konfigurierte IDs'));
assert.ok(doc.includes('33 IDs in der Live-Registry'));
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
assert.ok(doc.includes('99 Platzierungen, 99 eindeutige Registry-Apps'));
assert.ok(doc.includes('0 Registry-Apps ohne Laufzeit-Kategorie'));

const consolidatedDeveloperIds = new Set(triage.resolvedByCanonicalWorkbench || []);
const resolvedModuleIds = new Set(triage.resolvedByCanonicalModule || []);
assert.deepEqual([...resolvedModuleIds], ['meeting'], 'Meeting Notes must be recorded as resolved by its canonical structured module.');
assert.deepEqual([...consolidatedDeveloperIds].sort(), ['code-editor','debugger','devtools','terminal'],
  'Former developer entries remain traceable but are consolidated under the canonical devtools Workbench.');
const allRecords = triage.records;
assert.equal(allRecords.length, 38, 'The triage evidence must retain 33 unresolved IDs, one resolved canonical module and four Workbench subtools.');
const records = allRecords.filter((record) => !consolidatedDeveloperIds.has(record.id) && !resolvedModuleIds.has(record.id));
assert.equal(records.length, 33, 'Exactly 33 unresolved A-Z IDs must retain active triage records.');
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
  'destructive-maintenance-tool','app-submenu','persistent-meeting-workspace'
]);
for (const record of records) {
  assert.ok(/^[A-Z]$/.test(record.category), 'Invalid A-Z category for ' + record.id);
  assert.ok(categoryById.get(record.id)?.includes(record.category), 'Wrong A-Z category for ' + record.id);
  assert.ok(record.name && record.finding && record.nextAction && record.launcher);
  assert.ok(allowedClasses.has(record.classification), 'Unknown implementation classification for ' + record.id);
  const source = record.sourceFile === 'index.html' ? html
    : ['HalDo/apps/developer-workbench/haldo-developer-workbench.js','HalDo/apps/work/haldo-meeting-notes.js'].includes(record.sourceFile) ? read(record.sourceFile) : null;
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
const meetingRecord = allRecords.find((record) => record.id === 'meeting');
assert.ok(meetingRecord && resolvedModuleIds.has('meeting'));
assert.equal(meetingRecord.sourceFile, 'HalDo/apps/work/haldo-meeting-notes.js');
assert.equal(meetingRecord.sourceMarker, 'H.MeetingNotizen = {');
assert.equal(meetingRecord.classification, 'persistent-meeting-workspace');
assert.ok(doc.includes('HalDo/apps/work/haldo-meeting-notes.js:159'));
assert.ok(doc.includes('meetings_v1'));
assert.ok(allRecords.some((record) => record.id === 'code-editor' && record.classification === 'worker-execution-sandbox-candidate'),
  'The Code Editor must remain explicitly marked as a pending isolated-sandbox candidate until Chromium proof passes.');
const backupAlias = (triage.resolvedAliases || []).find((record) => record.id === 'backup');
assert.ok(backupAlias, 'The former Backup plan must be retained as a resolved alias record.');
assert.equal(backupAlias.canonicalId, 'backup-recovery');
assert.equal(backupAlias.classification, 'canonical-app-alias');
assert.ok(!categoryById.has('backup'), 'The legacy Backup alias must not occupy a second A-Z product slot.');
assert.ok(liveRegistryIds.has('backup-recovery'), 'The canonical Backup & Recovery app must remain registered.');
assert.equal(existsSync(new URL('../backup.js', import.meta.url)), false,
  'The unreferenced v150 backup.js implementation must be removed after alias consolidation.');
const routeStart = html.indexOf('var ROUTES={');
const routeEnd = html.indexOf('\n  };', routeStart);
assert.ok(routeStart >= 0 && routeEnd > routeStart, 'The canonical launcher dispatcher must exist.');
const routeBlock = html.slice(routeStart, routeEnd);
assert.match(routeBlock, /'backup'\s*:\s*'BackupRecovery'/,
  'The legacy Backup ID must remain a compatibility route to the canonical Backup & Recovery module.');
assert.equal(backupAlias.sourceFile, 'index.html');
const aliasPosition = html.indexOf(backupAlias.sourceMarker);
assert.notEqual(aliasPosition, -1, 'The resolved alias source marker must exist.');
assert.equal(html.slice(0, aliasPosition).split('\n').length, backupAlias.sourceLine,
  'The resolved alias source line must match the current index.html.');
assert.ok(doc.includes('`backup` → `backup-recovery`'),
  'The triage document must explain the resolved compatibility alias.');
for (const [aliasId,canonicalId,sourceMarker] of [
  ['stats2','stats',"'stats2':'Stats'"],
  ['workout','fitness',"'workout':'Fitness'"]
]) {
  const record=(triage.resolvedAliases||[]).find((item)=>item.id===aliasId);
  assert.ok(record,'The resolved alias record must exist: '+aliasId);
  assert.equal(record.canonicalId,canonicalId);
  assert.equal(record.classification,'canonical-app-alias');
  assert.equal(record.sourceFile,'index.html');
  assert.equal(record.sourceMarker,sourceMarker);
  assert.ok(!categoryById.has(aliasId),'Resolved alias must not occupy a second A-Z product slot: '+aliasId);
  assert.ok(liveRegistryIds.has(canonicalId),'Canonical product must remain in the live Registry: '+canonicalId);
  const position=html.indexOf(sourceMarker);
  assert.notEqual(position,-1,'Compatibility route source marker must exist: '+aliasId);
  assert.equal(html.slice(0,position).split('\n').length,record.sourceLine,
    'Compatibility route source line must match for '+aliasId);
  assert.ok(doc.includes('`'+aliasId+'` → `'+canonicalId+'`'),
    'The triage document must explain the resolved alias: '+aliasId);
  assert.ok(doc.includes('`index.html:'+record.sourceLine+'`'),
    'The triage document must cite the source line for '+aliasId);
}
assert.ok(center.includes("['acceptance','Qualitätsfreigabe']"), 'System Center quality gate must remain integrated');

console.log('HalDo A-Z triage contract: PASS');
console.log('26 categories; ' + categoryById.size + ' configured A-Z IDs; ' + liveRegistryIds.size + ' live registry IDs; ' + records.length + ' unresolved category IDs; ' + resolvedModuleIds.size + ' resolved canonical modules; ' + consolidatedDeveloperIds.size + ' consolidated developer entries; ' + registryWithoutStaticCategoryIds.length + ' module-assigned live registry IDs.');
console.log('No category gap is silently treated as a finished app; medical, financial, security, generic-shell and link-hub cases are classified.');

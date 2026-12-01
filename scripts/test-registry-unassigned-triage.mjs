import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const center = read('js/haldo-system-center.js');
const triage = JSON.parse(read('haldo-registry-unassigned-triage.json'));
const doc = read('docs/HALDO_REGISTRY_UNASSIGNED_TRIAGE.md');

function sourceBlock(source, startMarker, endMarker, label) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'Missing ' + label + ' start marker');
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'Missing ' + label + ' end marker');
  return source.slice(start, end);
}
function getLine(source, marker) {
  const index = source.indexOf(marker);
  assert.notEqual(index, -1, 'Missing source marker: ' + marker);
  return source.slice(0, index).split('\n').length;
}

assert.equal(triage.schemaVersion, 1);
assert.equal(triage.source.branch, 'main');
assert.equal(triage.source.commit, '68331bd3841fd0d0dc4d87573b1b67de54085a28');
assert.deepEqual(triage.runtimeCategorySnapshot, {
  categories:26,
  configuredPlacements:147,
  configuredUniqueIds:114,
  renderedPlacements:103,
  renderedUniqueAppIds:70,
  unresolvedCategoryReferences:44,
  registryAppsWithoutCategory:16
});

const registryBlock=sourceBlock(html,'const featured = [','\n  ];','Registry');
const baseIds=[...registryBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((m)=>m[1]);
const dynamicRegistryIds=[
  'chat-pro','documents','update-center','backup-recovery','language-voice','ai-voice-core',
  'system-diagnostics','bibliothek','inventar','mindmap','haushalt','keyboard-pro','datei-konverter'
];
assert.equal(baseIds.length,72);
assert.equal(new Set(baseIds).size,72);
assert.ok(center.includes("id: 'system-center'"));
const registryIds=[...baseIds,...dynamicRegistryIds,'system-center'];
assert.equal(registryIds.length,86);
assert.equal(new Set(registryIds).size,86);

const categoryBlock=sourceBlock(html,'const categoryApps = {','\n  };','A-Z categories');
const categoryEntries=[...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length,26);
const categoryMap=Object.fromEntries(categoryEntries.map((m)=>[
  m[1],[...m[2].matchAll(/'([^']+)'/g)].map((x)=>x[1])
]));
const staticCategoryIds=Object.values(categoryMap).flat();
const uniqueStaticIds=[...new Set(staticCategoryIds)];
assert.equal(staticCategoryIds.length,140);
assert.equal(uniqueStaticIds.length,107);
assert.ok(html.includes("var letter={bibliothek:'B',inventar:'I',mindmap:'M'}"));
assert.ok(html.includes("letters={haushalt:'G','keyboard-pro':'K','datei-konverter':'X'}"));
const dynamicCategoryIds=['bibliothek','inventar','mindmap','haushalt','keyboard-pro','datei-konverter','system-center'];
const liveCategoryIds=[...uniqueStaticIds,...dynamicCategoryIds];
assert.equal(staticCategoryIds.length+dynamicCategoryIds.length,147);
assert.equal(new Set(liveCategoryIds).size,114);
const renderedByCategory = Object.fromEntries(Object.keys(categoryMap).map((key) => [
  key,
  [...new Set(categoryMap[key].filter((id) => registryIds.includes(id)))].concat(
    ({B:['bibliothek'],I:['inventar'],M:['mindmap'],G:['haushalt'],K:['keyboard-pro'],X:['datei-konverter'],S:['system-center']})[key] || []
  )
]));
const renderedPlacements = Object.values(renderedByCategory).flat();
assert.equal(renderedPlacements.length,103);
assert.equal(new Set(renderedPlacements).size,70);
const missingRegistry=uniqueStaticIds.filter((id)=>!registryIds.includes(id));
const unassignedRegistry=registryIds.filter((id)=>!liveCategoryIds.includes(id));
assert.equal(missingRegistry.length,44);
assert.equal(unassignedRegistry.length,16);

const records=triage.records;
assert.equal(records.length,16);
const triageIds=records.map((record)=>record.id);
assert.equal(new Set(triageIds).size,16);
assert.deepEqual([...triageIds].sort(),[...unassignedRegistry].sort(),
  'Triage must contain exactly the live Registry apps without an A-Z assignment.');

const autoGenerate=sourceBlock(html,'const implemented = new Set([','  ]);','auto-generate exclusions');
const routeBlock=sourceBlock(html,'var ROUTES={','\n  };','v157 routes');
const routeIds=[...routeBlock.matchAll(/['"]([^'"]+)['"]\s*:\s*['"][^'"]+['"]/g)].map((m)=>m[1]);

for(const record of records){
  assert.ok(record.name && record.finding && record.nextAction && record.implementation);
  assert.ok(/^[A-Z]$/.test(record.proposedCategory));
  assert.ok(doc.includes('\`'+record.id+'\`'),'Docs must include '+record.id);
  for(const marker of [record.sourceMarker,record.launcherMarker].filter(Boolean)){
    assert.ok(html.includes(marker),'Missing source/route marker for '+record.id+': '+marker);
  }
  if(record.sourceFile==='index.html' && record.sourceMarker){
    assert.equal(getLine(html,record.sourceMarker),record.sourceLine,
      'Source line snapshot must match for '+record.id);
  }
  if(record.launcherStatus==='registry-only-greeting-fallback'){
    assert.ok(autoGenerate.includes("'" + record.id + "'"),
      record.id+' must remain identifiable in the legacy implemented-set exclusion');
    assert.ok(!routeIds.includes(record.id),record.id+' unexpectedly acquired a route; triage must be refreshed');
    assert.ok(!new RegExp('(?:HalDo|H)\\.'+record.moduleSymbol+'\\s*=').test(html),
      record.id+' unexpectedly acquired a concrete module assignment; triage must be refreshed');
    assert.ok(html.includes('Diese App ist im Verzeichnis vorhanden, hat aber noch keine eigenständige Implementierung.'),
      'The fallback explanation must remain present.');
  } else {
    assert.ok(record.launcherMarker,'A routed Registry app must retain a launcher marker: '+record.id);
  }
  assert.ok(record.launcherStatus==='route-and-module-present' ||
    record.launcherStatus==='registry-only-greeting-fallback',
    'Unknown launcher status for '+record.id);
}
assert.ok(center.includes("['acceptance','Qualitätsfreigabe']"),
  'The binding acceptance gate must remain in System Center.');
console.log('HalDo Registry-unassigned triage: PASS');
console.log('Configured A-Z: 147 references / 114 unique IDs; AppBrowser: 103 visible placements / 70 apps; unresolved references: 44; Registry apps without category: 16.');
console.log('All 16 unassigned Registry IDs have unique source-backed triage records.');
console.log('Three registry-only greeting fallbacks are explicitly blocked from being treated as complete apps.');

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const systemCenter = readFileSync(new URL('../js/haldo-system-center.js', import.meta.url), 'utf8');

function sourceBlock(source, startMarker, endMarker, label) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'Missing ' + label + ' start marker');
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'Missing ' + label + ' end marker');
  return source.slice(start, end);
}

function hasPropertyAssignment(name) {
  const markers = [
    'HalDo.' + name + ' =', 'HalDo.' + name + '=', 
    'H.' + name + ' =', 'H.' + name + '='
  ];
  return markers.some((marker) => html.includes(marker));
}

const baseBlock = sourceBlock(html, 'const featured = [', '\n  ];', 'base Registry');
const baseIds = [...baseBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((match) => match[1]);
assert.equal(baseIds.length, 71, 'Base Registry must contain 71 named entries');
assert.equal(new Set(baseIds).size, 71, 'Base Registry IDs must be unique');

const categoryBlock = sourceBlock(html, 'const categoryApps = {', '\n  };', 'A-Z category mapping');
const categoryEntries = [...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26, 'All 26 category mappings must exist');
const categoryMap = Object.fromEntries(categoryEntries.map((match) => [
  match[1],
  [...match[2].matchAll(/'([^']+)'/g)].map((item) => item[1])
]));
const baseCategoryIds = Object.values(categoryMap).flat();
assert.equal(baseCategoryIds.length, 140, 'Base category mapping must contain 140 placements');

const dynamicRegistryIds = [
  'chat-pro', 'documents', 'update-center', 'backup-recovery',
  'language-voice', 'ai-voice-core', 'system-diagnostics',
  'bibliothek', 'inventar', 'mindmap', 'haushalt',
  'keyboard-pro', 'datei-konverter', 'system-center'
];
assert.ok(systemCenter.includes("id: 'system-center'"), 'System Center must keep its stable Registry ID');
const registryIds = [...baseIds, ...dynamicRegistryIds];
assert.equal(new Set(registryIds).size, 85, 'Expected 85 unique Registry IDs');
const registrySet = new Set(registryIds);

const runtimeCategoryIds = [
  'bibliothek', 'inventar', 'mindmap',
  'haushalt', 'keyboard-pro', 'datei-konverter',
  'system-center'
];
const liveCategoryIds = [...new Set([...baseCategoryIds, ...runtimeCategoryIds])];
assert.equal(baseCategoryIds.length + runtimeCategoryIds.length, 147, 'Live category mapping must contain 147 placements');
assert.equal(liveCategoryIds.length, 114, 'Live category mapping must contain 114 unique IDs');

const expectedMissingRegistryIds = [
  'chat',
  'fitness', 'symptom', 'meds', 'anatomy', 'nutrition', 'impfungen', 'lab', 'mental',
  'job-search', 'bewerbung', 'zeiterfassung', 'projekte', 'meeting', 'report', 'absence', 'gehalt',
  'budget', 'crypto', 'aktien', 'tax',
  'video', 'gallery', 'podcasts', 'radio', 'mediathek', 'streaming', 'playlists', 'karaoke',
  'browser', 'cloud', 'downloads', 'search', 'social', 'news',
  'trip', 'packing', 'phrasebook', 'wonders',
  'code-editor', 'terminal', 'api-tester', 'debugger', 'devtools'
].sort();
const actualMissingRegistryIds = liveCategoryIds.filter((id) => !registrySet.has(id)).sort();
assert.deepEqual(actualMissingRegistryIds, expectedMissingRegistryIds,
  'The categorized-but-unregistered app ID inventory changed; update the coverage manifest deliberately');
assert.equal(actualMissingRegistryIds.length, 44, '44 categorized IDs currently lack a Registry entry');

const categoryIdSet = new Set(liveCategoryIds);
const actualUnassignedRegistryIds = registryIds.filter((id) => !categoryIdSet.has(id)).sort();
const expectedUnassignedRegistryIds = [
  'reminders', 'calendar', 'contacts', 'calculator', 'timer', 'translator',
  'utilities', 'analyzer', 'datecalc', 'camera', 'documents', 'update-center',
  'language-voice', 'ai-voice-core', 'system-diagnostics'
].sort();
assert.deepEqual(actualUnassignedRegistryIds, expectedUnassignedRegistryIds,
  'The Registry-without-category inventory changed; update the coverage manifest deliberately');
assert.equal(actualUnassignedRegistryIds.length, 15, '15 Registry IDs currently lack an A-Z category');

const routeBlock = sourceBlock(html, 'var ROUTES={', '\n  };', 'final v157 dispatcher routes');
const routes = Object.fromEntries(
  [...routeBlock.matchAll(/['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g)]
    .map((match) => [match[1], match[2]])
);

const explicitRouteModuleIds = expectedMissingRegistryIds.filter((id) =>
  !['aktien', 'playlists', 'karaoke'].includes(id)
);
assert.equal(explicitRouteModuleIds.length, 41, 'Expected 41 missing Registry IDs with an explicit route and module');
for (const id of explicitRouteModuleIds) {
  const moduleName = routes[id];
  assert.ok(moduleName, 'Missing explicit final-dispatcher route for ' + id);
  assert.ok(hasPropertyAssignment(moduleName),
    'The ROUTES target HalDo.' + moduleName + ' for ' + id + ' has no module assignment');
}

assert.ok(hasPropertyAssignment('Aktien'), 'The Aktien module exists and must not be mistaken for an absent implementation');
assert.equal(routes.aktien, undefined,
  'Aktien currently has no dedicated final-dispatcher route; this is a known follow-up gap');
assert.equal(hasPropertyAssignment('aktien'), false,
  'The lowercase app ID aktien must not accidentally resolve as a HalDo module alias');
assert.ok(html.includes('Beispiel-Daten · keine Live-Börse'),
  'Aktien must remain clearly marked as example data until a real market-data source is implemented');

assert.ok(html.includes("factory.list('🎞 Playlists'"),
  'Playlists currently exists only as a generic list subfeature inside the Medien module');
assert.ok(html.includes("factory.list('🎤 Karaoke'"),
  'Karaoke currently exists only as a generic list subfeature inside the Medien module');
assert.equal(hasPropertyAssignment('Playlists'), false, 'Playlists must not be reported as a standalone module');
assert.equal(hasPropertyAssignment('Karaoke'), false, 'Karaoke must not be reported as a standalone module');

const normalUnassignedRouteIds = [
  'reminders', 'calendar', 'contacts', 'calculator', 'timer',
  'translator', 'camera', 'documents', 'update-center'
];
for (const id of normalUnassignedRouteIds) {
  const moduleName = routes[id];
  assert.ok(moduleName, 'Missing route for unassigned Registry app ' + id);
  assert.ok(hasPropertyAssignment(moduleName),
    'The route target HalDo.' + moduleName + ' for unassigned app ' + id + ' has no module assignment');
}

assert.ok(html.includes('H.LanguageVoiceStudio={open:open'),
  'Language Voice Studio must expose its existing open() module');
assert.ok(html.includes("app&&app.id==='language-voice'"),
  'Language Voice Studio must retain its app-specific launcher wrapper');
assert.ok(html.includes('H.AIVoiceCore=H.VoiceCore;'),
  'AI Voice Core must retain its shared VoiceCore module alias');
assert.ok(html.includes("app&&app.id==='ai-voice-core'"),
  'AI Voice Core must retain its app-specific launcher wrapper');
assert.ok(html.includes('H.SystemDiagnostics={version:BUILD,collect:collect,summary:summary,open:open};'),
  'System Diagnostics must expose its existing open() module');
assert.ok(html.includes("app&&app.id==='system-diagnostics'"),
  'System Diagnostics must retain its app-specific launcher wrapper');

for (const id of ['utilities', 'analyzer', 'datecalc']) {
  const moduleName = ({ utilities: 'Utilities', analyzer: 'Analyzer', datecalc: 'Datecalc' })[id];
  assert.equal(routes[id], undefined, id + ' currently has no final-dispatcher route');
  assert.equal(hasPropertyAssignment(moduleName), false, id + ' currently has no matching HalDo module');
}

console.log('HalDo A-Z module and launcher coverage audit: PASS');
console.log('Registry: ' + registryIds.length + ' IDs; categorized-but-unregistered: ' + actualMissingRegistryIds.length);
console.log('Missing Registry IDs: ' + explicitRouteModuleIds.length + ' explicit route + module, 1 module without route, 2 media subfeatures');
console.log('Unassigned Registry IDs: ' + normalUnassignedRouteIds.length + ' route + module, 3 special wrapper modules, 3 entries without module/route');
console.log('Known follow-ups: aktien route; independent playlists/karaoke decision; utilities/analyzer/datecalc implementation status');

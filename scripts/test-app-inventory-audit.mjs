import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const systemCenter = readFileSync(new URL('../js/haldo-system-center.js', import.meta.url), 'utf8');

const auditDoc = readFileSync(new URL('../docs/HALDO_APP_INVENTORY_AUDIT.md', import.meta.url), 'utf8');
function assertDocumentedMetric(label, value) {
  const row = auditDoc.split('\n').find((line) => line.includes('| ' + label + ' |'));
  assert.ok(row, 'Audit report is missing the metric row: ' + label);
  const cells = row.split('|').map((cell) => cell.trim());
  assert.equal(cells[2]?.replace(/\*/g, ''), String(value),
    'Audit report value for "' + label + '" must match the measured code value (' + value + '): ' + row);
}


function sourceBlock(source, startMarker, endMarker, label) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'Missing ' + label + ' start marker');
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'Missing ' + label + ' end marker');
  return source.slice(start, end);
}

const baseBlock = sourceBlock(html, 'const featured = [', '\n  ];', 'base registry');
const baseIds = [...baseBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((match) => match[1]);
assert.equal(baseIds.length, 72, 'Base registry must contain 72 named entries');
assert.equal(new Set(baseIds).size, 72, 'Base registry IDs must be unique');

const categoriesBlock = sourceBlock(html, 'const categories = {', '\n  };', 'A-Z categories');
const categories = [...categoriesBlock.matchAll(/\b([A-Z])\s*:\s*\{\s*name:\s*'[^']+'\s*,\s*icon:\s*'[^']+'\s*,\s*count:\s*(\d+)/g)];
assert.equal(categories.length, 26, 'There must be exactly 26 A-Z categories');
assert.deepEqual(categories.map((match) => match[1]).sort(), [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
const plannedCapacity = categories.reduce((sum, match) => sum + Number(match[2]), 0);
assert.equal(plannedCapacity, 375, 'The planned A-Z capacity must total 375');

const categoryBlock = sourceBlock(html, 'const categoryApps = {', '\n  };', 'category app mapping');
const categoryEntries = [...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26, 'All 26 category mappings must exist');
const categoryMap = Object.fromEntries(categoryEntries.map((match) => [
  match[1],
  [...match[2].matchAll(/'([^']+)'/g)].map((item) => item[1])
]));
const categoryIds = Object.values(categoryMap).flat();
const uniqueCategoryIds = [...new Set(categoryIds)];
assert.equal(categoryIds.length, 140, 'Base category mappings must contain 140 placements');
assert.equal(uniqueCategoryIds.length, 107, 'Base category mappings must contain 107 unique IDs');
assert.equal(categoryIds.length - uniqueCategoryIds.length, 33, 'Base repeated category placements must total 33');

const dynamicIds = [
  'chat-pro', 'documents', 'update-center', 'backup-recovery',
  'language-voice', 'ai-voice-core', 'system-diagnostics',
  'bibliothek', 'inventar', 'mindmap', 'haushalt',
  'keyboard-pro', 'datei-konverter', 'system-center'
];
for (const id of dynamicIds) {
  const source = id === 'system-center' ? systemCenter : html;
  assert.ok(source.includes(id), 'Expected dynamic Registry ID is missing from its module: ' + id);
  assert.ok(!baseIds.includes(id), 'Dynamic Registry ID unexpectedly duplicates base ID: ' + id);
}
const registryIds = [...baseIds, ...dynamicIds];
assert.equal(new Set(registryIds).size, 86, 'Expected 86 unique Registry IDs after System Center and 3D Anatomy registration');

assert.match(systemCenter, /H\.Registry\.featured\.push\(\{[\s\S]*?id: 'system-center'/,
  'System Center must register its stable Registry ID');
assert.match(systemCenter, /H\.Master\.getCategoryApps = function \(key\)/,
  'System Center must extend the main A-Z category accessor');
assert.match(systemCenter, /entries\.concat\(\[\{ id: 'system-center', name: 'HalDo System Center Pro', icon: '🖥️' \}\]\)/,
  'System Center must add exactly one app entry under category S');
assert.match(systemCenter, /H\.SystemV157 && typeof H\.SystemV157\.routes === 'function'/,
  'The function audit must inspect the main dispatcher route list');
assert.ok(html.includes('./js/haldo-system-center.js'),
  'The main index.html must load the System Center module');

const v165CategoryIds = ['bibliothek', 'inventar', 'mindmap'];
const v166CategoryIds = ['haushalt', 'keyboard-pro', 'datei-konverter'];
assert.ok(html.includes("var letter={bibliothek:'B',inventar:'I',mindmap:'M'}"),
  'The v165 dynamic B/I/M category extension must be included in the live A-Z inventory');
assert.ok(html.includes("letters={haushalt:'G','keyboard-pro':'K','datei-konverter':'X'}"),
  'The v166 dynamic G/K/X category extension must be included in the live A-Z inventory');
const dynamicCategoryIds = [...v165CategoryIds, ...v166CategoryIds];
for (const id of dynamicCategoryIds) {
  assert.ok(registryIds.includes(id), 'Dynamic A-Z extension references a missing Registry ID: ' + id);
  assert.ok(!uniqueCategoryIds.includes(id), 'Dynamic category ID unexpectedly duplicates a base category ID: ' + id);
}
const configuredCategoryIds = [...uniqueCategoryIds, ...dynamicCategoryIds, 'system-center'];
assert.equal(categoryIds.length + dynamicCategoryIds.length + 1, 147, 'Configured A-Z mapping must contain 147 placements');
assert.equal(new Set(configuredCategoryIds).size, 114, 'Configured A-Z mapping must contain 114 unique IDs');
const registrySet = new Set(registryIds);
const runtimeCategoryAdditions = {
  B:['bibliothek'], I:['inventar'], M:['mindmap'],
  G:['haushalt'], K:['keyboard-pro'], X:['datei-konverter'], S:['system-center']
};
const renderedCategoryMap = Object.fromEntries(Object.keys(categoryMap).map((key) => {
  const visible = categoryMap[key].filter((id) => registrySet.has(id));
  const deduplicated = [...new Set(visible)];
  return [key, deduplicated.concat(runtimeCategoryAdditions[key] || [])];
}));
const renderedCategoryPlacements = Object.values(renderedCategoryMap).flat();
const renderedUniqueCategoryIds = [...new Set(renderedCategoryPlacements)];
assert.equal(renderedCategoryPlacements.length, 103, 'The active AppBrowser should render 103 category placements after filtering missing Registry IDs');
assert.equal(renderedUniqueCategoryIds.length, 70, 'The active AppBrowser should render 70 distinct registered category IDs');

const missingCategoryIds = configuredCategoryIds.filter((id) => !registrySet.has(id));
const unassignedRegistryIds = registryIds.filter((id) => !configuredCategoryIds.includes(id));
assert.equal(missingCategoryIds.length, 44, '44 category IDs currently lack a Registry entry');
assert.equal(unassignedRegistryIds.length, 16, '16 Registry entries currently lack an A-Z category mapping after v165/v166/System Center runtime extensions');

assertDocumentedMetric('Geplante A–Z-Kapazität', plannedCapacity);
assertDocumentedMetric('Basis-Registry in index.html', baseIds.length);
assertDocumentedMetric('Dynamische Zusatz-IDs aus index.html', dynamicIds.length - 1);
assertDocumentedMetric('System-Center-Registry-ID', 1);
assertDocumentedMetric('Erwartete Registry nach Modulstart', registryIds.length);
assertDocumentedMetric('A–Z-Kategorien', categories.length);
assertDocumentedMetric('Basis-Zuordnungen aus categoryApps', categoryIds.length);
assertDocumentedMetric('Unterschiedliche IDs in der Basis-Zuordnung', uniqueCategoryIds.length);
assertDocumentedMetric('Wiederholte Basis-Platzierungen', categoryIds.length - uniqueCategoryIds.length);
assertDocumentedMetric('Zusätzliche System-Center-Platzierung', 1);
assertDocumentedMetric('Konfigurierte A–Z-Platzierungen nach allen Laufzeiterweiterungen', categoryIds.length + dynamicCategoryIds.length + 1);
assertDocumentedMetric('Unterschiedliche IDs im konfigurierten A–Z-Mapping', configuredCategoryIds.length);
assertDocumentedMetric('Im App-Browser sichtbare Kategorie-Platzierungen', renderedCategoryPlacements.length);
assertDocumentedMetric('Unterschiedliche sichtbare Apps im A–Z-Browser', renderedUniqueCategoryIds.length);
assertDocumentedMetric('Kategorie-IDs ohne Registry-Eintrag', missingCategoryIds.length);
assertDocumentedMetric('Registry-Einträge ohne A–Z-Zuordnung', unassignedRegistryIds.length);
assert.ok(auditDoc.includes('Prüfdatum: 01.12.2026'), 'Audit report must carry its current snapshot date');


const appBrowserStart = html.indexOf('H.AppBrowser = (() => {');
assert.notEqual(appBrowserStart, -1, 'The current AppBrowser implementation must exist');
const appBrowserEnd = html.indexOf('\n  })();', appBrowserStart);
assert.notEqual(appBrowserEnd, -1, 'The current AppBrowser implementation must close cleanly');
const activeAppBrowser = html.slice(appBrowserStart, appBrowserEnd);
assert.match(activeAppBrowser, /H\.Registry\?\.featured\s*\|\|\s*\[\]/,
  'The active AppBrowser must read the live Registry');
assert.match(activeAppBrowser, /namedForCategory\(cat\)/,
  'The active AppBrowser category view must use the master category mapping');
assert.match(activeAppBrowser, /list\.map\(a\s*=>/,
  'The active AppBrowser must render the full filtered Registry list');
assert.doesNotMatch(activeAppBrowser, /featured\.slice\(0\s*,\s*20\)/,
  'The active AppBrowser must not retain the old 20-item limit');

console.log('HalDo main registry audit: PASS');
console.log('Base Registry: ' + baseIds.length + '; additional IDs including System Center: ' + dynamicIds.length + '; expected unique Registry total: ' + registryIds.length);
console.log('A-Z: ' + categories.length + ' categories / ' + plannedCapacity + ' planned capacity; ' + (categoryIds.length + dynamicCategoryIds.length + 1) + ' configured placements / ' + configuredCategoryIds.length + ' configured IDs; ' + renderedCategoryPlacements.length + ' displayed placements / ' + renderedUniqueCategoryIds.length + ' visible apps.');
console.log('Unresolved category references (not shown in AppBrowser): ' + missingCategoryIds.length + '; Registry IDs without category: ' + unassignedRegistryIds.length + '; repeated base placements: ' + (categoryIds.length - uniqueCategoryIds.length));
console.log('Audit report: documented inventory metrics match the measured source code');
console.log('Active AppBrowser: live Registry, category mapping and unrestricted filtered list');
console.log('System Center: main script, Registry entry, S-category extension and dispatcher audit integration');

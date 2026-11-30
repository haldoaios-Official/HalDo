import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function sourceBlock(startMarker, endMarker, label) {
  const start = html.indexOf(startMarker);
  assert.notEqual(start, -1, 'Missing ' + label + ' start marker');
  const end = html.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'Missing ' + label + ' end marker');
  return html.slice(start, end);
}

const baseBlock = sourceBlock('const featured = [', '\\n  ];', 'base registry');
const baseIds = [...baseBlock.matchAll(/\\bid\\s*:\\s*'([^']+)'/g)].map((match) => match[1]);
assert.equal(baseIds.length, 71, 'Base registry must contain 71 named entries');
assert.equal(new Set(baseIds).size, 71, 'Base registry IDs must be unique');

const categoriesBlock = sourceBlock('const categories = {', '\\n  };', 'A-Z categories');
const categories = [...categoriesBlock.matchAll(/\\b([A-Z])\\s*:\\s*\\{\\s*name:\\s*'[^']+'\\s*,\\s*icon:\\s*'[^']+'\\s*,\\s*count:\\s*(\\d+)/g)];
assert.equal(categories.length, 26, 'There must be exactly 26 A-Z categories');
assert.deepEqual(categories.map((match) => match[1]).sort(), [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
const plannedCapacity = categories.reduce((sum, match) => sum + Number(match[2]), 0);
assert.equal(plannedCapacity, 375, 'The planned A-Z capacity must total 375');

const categoryBlock = sourceBlock('const categoryApps = {', '\\n  };', 'category app mapping');
const categoryEntries = [...categoryBlock.matchAll(/\\b([A-Z])\\s*:\\s*\\[([^\\]]*)\\]/g)];
assert.equal(categoryEntries.length, 26, 'All 26 category mappings must exist');
const categoryMap = Object.fromEntries(categoryEntries.map((match) => [
  match[1],
  [...match[2].matchAll(/'([^']+)'/g)].map((item) => item[1])
]));
const categoryIds = Object.values(categoryMap).flat();
const uniqueCategoryIds = [...new Set(categoryIds)];
assert.equal(categoryIds.length, 140, 'Category mappings must contain 140 placements');
assert.equal(uniqueCategoryIds.length, 107, 'Category mappings must contain 107 unique IDs');
assert.equal(categoryIds.length - uniqueCategoryIds.length, 33, 'Repeated category placements must total 33');

const dynamicIds = [
  'chat-pro', 'documents', 'update-center', 'backup-recovery',
  'language-voice', 'ai-voice-core', 'system-diagnostics',
  'bibliothek', 'inventar', 'mindmap', 'haushalt',
  'keyboard-pro', 'datei-konverter'
];
for (const id of dynamicIds) {
  assert.ok(html.includes(id), 'Expected dynamic Registry ID is missing from index.html: ' + id);
  assert.ok(!baseIds.includes(id), 'Dynamic Registry ID unexpectedly duplicates base ID: ' + id);
}
const registryIds = [...baseIds, ...dynamicIds];
assert.equal(new Set(registryIds).size, 84, 'Expected 84 unique Registry IDs after dynamic additions');

const registrySet = new Set(registryIds);
const missingCategoryIds = uniqueCategoryIds.filter((id) => !registrySet.has(id));
const unassignedRegistryIds = registryIds.filter((id) => !uniqueCategoryIds.includes(id));
assert.equal(missingCategoryIds.length, 45, '45 category IDs currently lack a Registry entry');
assert.equal(unassignedRegistryIds.length, 22, '22 Registry entries currently lack an A-Z category mapping');

const appBrowserStart = html.indexOf('H.AppBrowser = (() => {');
assert.notEqual(appBrowserStart, -1, 'The current AppBrowser implementation must exist');
const appBrowserEnd = html.indexOf('\\n  })();', appBrowserStart);
assert.notEqual(appBrowserEnd, -1, 'The current AppBrowser implementation must close cleanly');
const activeAppBrowser = html.slice(appBrowserStart, appBrowserEnd);
assert.match(activeAppBrowser, /H\\.Registry\\?\\.featured\\s*\\|\\|\\s*\\[\\]/,
  'The active AppBrowser must read the live Registry');
assert.match(activeAppBrowser, /namedForCategory\\(cat\\)/,
  'The active AppBrowser category view must use the master category mapping');
assert.match(activeAppBrowser, /list\\.map\\(a\\s*=>/,
  'The active AppBrowser must render the full filtered Registry list');
assert.doesNotMatch(activeAppBrowser, /featured\\.slice\\(0\\s*,\\s*20\\)/,
  'The active AppBrowser must not retain the old 20-item limit');

console.log('HalDo main registry audit: PASS');
console.log('Base Registry: ' + baseIds.length + '; expected dynamic additions: ' + dynamicIds.length + '; expected unique Registry total: ' + registryIds.length);
console.log('A-Z: ' + categories.length + ' categories / ' + plannedCapacity + ' planned places; ' + categoryIds.length + ' category placements / ' + uniqueCategoryIds.length + ' unique IDs');
console.log('Missing category Registry IDs: ' + missingCategoryIds.length + '; Registry IDs without category: ' + unassignedRegistryIds.length + '; repeated placements: ' + (categoryIds.length - uniqueCategoryIds.length));
console.log('Active AppBrowser: live Registry, category mapping and unrestricted filtered list');

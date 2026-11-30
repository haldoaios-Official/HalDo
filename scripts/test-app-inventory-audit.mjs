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

const baseBlock = sourceBlock(html, 'const featured = [', '\n  ];', 'base registry');
const baseIds = [...baseBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((match) => match[1]);
assert.equal(baseIds.length, 71, 'Base registry must contain 71 named entries');
assert.equal(new Set(baseIds).size, 71, 'Base registry IDs must be unique');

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
assert.equal(categoryMap.S.filter((id) => id === 'backup-recovery').length, 1,
  'Category S must use the existing backup-recovery Registry ID exactly once');
assert.ok(!categoryMap.S.includes('backup'),
  'Category S must not keep the obsolete unregistered backup alias');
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
assert.equal(new Set(registryIds).size, 85, 'Expected 85 unique Registry IDs after System Center registration');

assert.ok(html.includes('const getFeatured = () => Array.isArray(HalDo.Registry?.featured) ? HalDo.Registry.featured : featured;'),
  'Registry.getFeatured() must resolve the current public Registry array after module-level replacements');
assert.match(systemCenter, /H\.Registry\.featured\.push\(\{[\s\S]*?id: 'system-center'/,
  'System Center must register its stable Registry ID');
assert.match(systemCenter, /H\.Master\.getCategoryApps = function \(key\)/,
  'System Center must extend the main A-Z category accessor');
assert.match(systemCenter, /entries\.concat\(\[\{ id: 'system-center', name: 'HalDo System Center Pro', icon: '🖥️' \}\]\)/,
  'System Center must add exactly one app entry under category S');
assert.match(systemCenter, /H\.SystemV157 && typeof H\.SystemV157\.routes === 'function'/,
  'The function audit must inspect the main dispatcher route list');
assert.ok(html.includes("'backup-recovery':'BackupRecovery'"),
  'The existing backup-recovery Registry ID must have a dedicated active launcher route');
assert.ok(html.includes('H.BackupRecovery=(function(){'),
  'The existing Backup & Recovery module must remain registered in the main shell');
assert.ok(html.includes('./js/haldo-system-center.js'),
  'The main index.html must load the System Center module');

const runtimeCategoryAdditions = [
  'bibliothek', 'inventar', 'mindmap',
  'haushalt', 'keyboard-pro', 'datei-konverter',
  'system-center'
];
assert.match(html, /letter\s*=\s*\{\s*bibliothek:'B',\s*inventar:'I',\s*mindmap:'M'\s*\}/,
  'The B, I and M runtime category additions must be preserved');
assert.match(html, /letters\s*=\s*\{\s*haushalt:'G',\s*'keyboard-pro':'K',\s*'datei-konverter':'X'\s*\}/,
  'The G, K and X runtime category additions must be preserved');

const liveCategoryIds = [...uniqueCategoryIds, ...runtimeCategoryAdditions];
const livePlacements = categoryIds.length + runtimeCategoryAdditions.length;
assert.equal(livePlacements, 147, 'Live category mapping must contain 147 placements');
assert.equal(new Set(liveCategoryIds).size, 114, 'Live category mapping must contain 114 unique IDs');
assert.equal(livePlacements - new Set(liveCategoryIds).size, 33,
  'Live category mapping must preserve 33 repeated base placements');

const registrySet = new Set(registryIds);
const missingCategoryIds = liveCategoryIds.filter((id) => !registrySet.has(id));
const unassignedRegistryIds = registryIds.filter((id) => !liveCategoryIds.includes(id));
assert.equal(missingCategoryIds.length, 44, '44 category IDs currently lack a Registry entry after the backup alias correction');
assert.equal(unassignedRegistryIds.length, 15, '15 Registry entries currently lack an A-Z category mapping after backup-recovery is assigned to S');

const appBrowserStart = html.lastIndexOf('H.AppBrowser = (() => {');
assert.notEqual(appBrowserStart, -1, 'The active AppBrowser implementation must exist');
const appBrowserEnd = html.indexOf('\n  })();', appBrowserStart);
assert.notEqual(appBrowserEnd, -1, 'The active AppBrowser implementation must close cleanly');
const activeAppBrowser = html.slice(appBrowserStart, appBrowserEnd);
assert.match(activeAppBrowser,
  /H\.Master&&typeof H\.Master\.getCategoryApps==='function'\?H\.Master\.getCategoryApps\(cat\):namedForCategory\(cat\)/,
  'The active AppBrowser must use the live category accessor when it is available');
assert.match(activeAppBrowser, /H\.Registry\?\.featured\s*\|\|\s*\[\]/,
  'The active AppBrowser must read the live Registry');
assert.match(activeAppBrowser, /list\.map\(a\s*=>/,
  'The active AppBrowser must render the full filtered Registry list');
assert.doesNotMatch(activeAppBrowser, /featured\.slice\(0\s*,\s*20\)/,
  'The active AppBrowser must not retain the old 20-item limit');

console.log('HalDo main registry audit: PASS');
console.log('Base Registry: ' + baseIds.length + '; dynamic additions: ' + dynamicIds.length + '; expected unique Registry total: ' + registryIds.length);
console.log('A-Z: ' + categories.length + ' categories / ' + plannedCapacity + ' planned places; ' + livePlacements + ' live placements / ' + liveCategoryIds.length + ' unique IDs');
console.log('Missing category Registry IDs: ' + missingCategoryIds.length + '; Registry IDs without category: ' + unassignedRegistryIds.length + '; repeated placements: ' + (livePlacements - liveCategoryIds.length));
console.log('Active AppBrowser: live Registry and live Master category accessor');

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const systemCenter = readFileSync(new URL('../HalDo/apps/system-center/haldo-system-center.js', import.meta.url), 'utf8');
const jarvis = readFileSync(new URL('../HalDo/apps/jarvis/haldo-jarvis.js', import.meta.url), 'utf8');
const routerAI = readFileSync(new URL('../HalDo/apps/router-ai-pro/haldo-router-ai-pro.js', import.meta.url), 'utf8');
const deviceHub = readFileSync(new URL('../HalDo/apps/device-hub/haldo-device-hub.js', import.meta.url), 'utf8');
const aiBridge = readFileSync(new URL('../HalDo/apps/device-hub/haldo-ai-device-bridge.js', import.meta.url), 'utf8');
const carKitt = readFileSync(new URL('../HalDo/apps/car-kitt/haldo-car-kitt.js', import.meta.url), 'utf8');
const securityCamera = readFileSync(new URL('../HalDo/apps/security-camera-ai-pro/haldo-security-camera-ai-pro.js', import.meta.url), 'utf8');
const gallery = readFileSync(new URL('../HalDo/apps/gallery/haldo-gallery.js', import.meta.url), 'utf8');
const fitness = readFileSync(new URL('../HalDo/apps/fitness/haldo-fitness.js', import.meta.url), 'utf8');
const travel = readFileSync(new URL('../HalDo/apps/travel/haldo-travel-planner.js', import.meta.url), 'utf8');
const developerWorkbench = readFileSync(new URL('../HalDo/apps/developer-workbench/haldo-developer-workbench.js', import.meta.url), 'utf8');
const professionalSuite = readFileSync(new URL('../HalDo/apps/professional/haldo-professional-app-suite.js', import.meta.url), 'utf8');
const meetingNotes = readFileSync(new URL('../HalDo/apps/work/haldo-meeting-notes.js', import.meta.url), 'utf8');
const dataVault = readFileSync(new URL('../HalDo/apps/shared/haldo-data-vault.js', import.meta.url), 'utf8');

function sourceBlock(source, startMarker, endMarker, label) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'Missing ' + label + ' start marker');
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'Missing ' + label + ' end marker');
  return source.slice(start, end);
}

const baseBlock = sourceBlock(html, 'const featured = [', '\n  ];', 'base registry');
const baseIds = [...baseBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((match) => match[1]);
assert.equal(baseIds.length, 70, 'Base registry must contain 70 canonical named entries after Stats 2 and Workout alias consolidation');
assert.equal(new Set(baseIds).size, 70, 'Base registry IDs must be unique');
assert.ok(!baseIds.includes('stats2') && !baseIds.includes('workout'), 'Statistics 2 and Workout must not create parallel base Registry products.');

const categoriesBlock = sourceBlock(html, 'const categories = {', '\n  };', 'A-Z categories');

const launcherStatusBlock = sourceBlock(
  html, 'setTimeout(() => {\n  const count = Object.keys(HalDo).filter', '\n}, 30000);', 'launcher status disclosure'
);
assert.match(launcherStatusBlock, /Module mit \.open\(\)-Startpunkt gefunden/);
assert.match(launcherStatusBlock, /Funktionsfreigabe je App separat/);
assert.doesNotMatch(launcherStatusBlock, /Apps funktional|ALLE Apps funktional|Coming Soon/);
assert.ok(launcherStatusBlock.includes("HalDo.Toast.show(`ℹ️ v135: ${count}"), 'Status toast must use a real JavaScript template literal.');
assert.ok(!launcherStatusBlock.includes('\\`') && !launcherStatusBlock.includes('\\${count}'), 'Status template literals must not contain escaped delimiters.');
const categories = [...categoriesBlock.matchAll(/\b([A-Z])\s*:\s*\{\s*name:\s*'[^']+'\s*,\s*icon:\s*'[^']+'\s*,\s*count:\s*(\d+)/g)];
assert.equal(categories.length, 26, 'There must be exactly 26 A-Z categories');
assert.deepEqual(categories.map((match) => match[1]).sort(), [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
const plannedCapacity = categories.reduce((sum, match) => sum + Number(match[2]), 0);
assert.equal(plannedCapacity, 375, 'The planned A-Z capacity must total 375');

const categoryBlock = sourceBlock(html, 'const categoryApps = {', '\n  };', 'category app mapping');
const lookupStart = html.indexOf('const namedForCategory = key => {');
assert.notEqual(lookupStart, -1, 'The master A-Z lookup must be implemented as a live function');
const lookupEnd = html.indexOf('\n  };', lookupStart);
assert.notEqual(lookupEnd, -1, 'The live A-Z lookup must close cleanly');
const liveCategoryLookup = html.slice(lookupStart, lookupEnd);
assert.match(liveCategoryLookup, /H\.Registry\s*&&\s*Array\.isArray\(H\.Registry\.featured\)/,
  'The A-Z lookup must read the live Registry instead of a one-time snapshot');
assert.match(liveCategoryLookup, /H\.Registry\.featured\.forEach/,
  'The A-Z lookup must rebuild names from modules registered after initial boot');
assert.match(html, /getUnresolvedCategoryIds\(\)/, 'The live A-Z unresolved count must be derived from current Registry IDs, not the frozen historical evidence snapshot.');

const categoryEntries = [...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26, 'All 26 category mappings must exist');
const categoryMap = Object.fromEntries(categoryEntries.map((match) => [
  match[1],
  [...match[2].matchAll(/'([^']+)'/g)].map((item) => item[1])
]));
const categoryIds = Object.values(categoryMap).flat();

const genericFallbackBlock = sourceBlock(
  html, 'const implemented = new Set([', '\n  ]);', 'generic factory exclusion list'
);
assert.match(genericFallbackBlock, /'geo-quiz'/,
  'The implemented Geo-Quiz must not receive the generic factory fallback');
const dispatcherRoutesBlock = sourceBlock(
  html, 'var ROUTES={', '\n  };', 'final app dispatcher routes'
);
assert.match(dispatcherRoutesBlock, /'geo-quiz'\s*:\s*'GeoQuiz'/,
  'The canonical geo-quiz Registry ID must route to the real Quiz module');
assert.match(dispatcherRoutesBlock, /'videocall'\s*:\s*'VideoCalls'/,
  'The existing Video Calls module must be reachable through the canonical dispatcher');
assert.match(dispatcherRoutesBlock, /'backup'\s*:\s*'BackupRecovery'/,
  'The legacy Backup ID must route to the one canonical Backup & Recovery module.');
assert.match(dispatcherRoutesBlock, /'stats2'\s*:\s*'Stats'/, 'Statistics 2 must remain a compatibility route to canonical Statistics.');
assert.match(dispatcherRoutesBlock, /'workout'\s*:\s*'Fitness'/, 'Workout must remain a compatibility route to canonical Fitness.');
assert.ok(!categoryIds.includes('backup'), 'Legacy backup must not create a duplicate A-Z category slot.');
assert.ok(categoryIds.includes('backup-recovery') || moduleCategoryAssignments.includes('backup-recovery'),
  'The canonical backup-recovery app must retain one A-Z assignment.');
assert.equal(existsSync(new URL('../backup.js', import.meta.url)), false,
  'The unreferenced legacy backup.js file must not remain in the active repository.');
assert.match(html, /H\.VideoCalls\s*=\s*\(\(\)\s*=>/,
  'Video Calls must be a real module, not a generic launcher placeholder');
assert.ok(html.includes("moduleFor:function(appId){return ROUTES[String(appId||'')]||null;}"),
  'SystemV157 must expose a read-only route-to-module lookup for diagnostic tools');
assert.match(genericFallbackBlock, /'breathing'/,
  'The implemented breathing app must not receive the generic factory fallback');
assert.match(dispatcherRoutesBlock, /'breathing'\s*:\s*'Breathing'/,
  'The breathing Registry ID must route to the shared real breathing implementation');
assert.match(html, /HalDo\.Breathing\s*=\s*\{/,
  'HalDo Breathing must expose a dedicated launcher handler while reusing MentalHealth');
assert.match(baseBlock, /\bid\s*:\s*'breathing'\s*,\s*n\s*:\s*'HalDo Atemübung Pro'/,
  'The Registry must expose the dedicated HalDo Atemübung Pro identity');
assert.match(html, /'breathing'\s*:\s*'HalDo Atemübung Pro'/,
  'The app-specific welcome must use the dedicated HalDo Atemübung Pro name');

const requiredCategoryAssignments = {
  I:['analyzer'],
  K:['emoji-pro'],
  L:['translator'],
  M:['camera'],
  N:['documents'],
  O:['contacts'],
  Q:['calculator'],
  S:['utilities','update-center','backup-recovery','system-diagnostics'],
  V:['language-voice','ai-voice-core'],
  Y:['reminders','calendar','timer','datecalc']
};
for (const [category, ids] of Object.entries(requiredCategoryAssignments)) {
  for (const id of ids) {
    assert.ok(categoryMap[category].includes(id), 'Expected Registry app ' + id + ' in A-Z category ' + category);
  }
}
const uniqueCategoryIds = [...new Set(categoryIds)];
assert.equal(categoryIds.length, 117, 'Static A-Z mapping must contain 117 primary placements after developer subtool, Backup, Stats 2 and Workout alias consolidation');
assert.equal(uniqueCategoryIds.length, 117, 'All 117 static category IDs must be unique');
assert.equal(categoryIds.length - uniqueCategoryIds.length, 0, 'Duplicate A-Z placements are not allowed');
assert.ok(!categoryIds.includes('stats2') && !categoryIds.includes('workout'), 'Resolved aliases must not retain extra A-Z product placements.');
assert.ok(categoryMap.I.includes('stats') && categoryMap.D.includes('fitness'), 'Canonical Statistics and Fitness products must retain their primary categories.');

const moduleCategoryAssignments = [
  'bibliothek','inventar','mindmap',
  'haushalt','keyboard-pro','datei-konverter','jarvis','router-ai-pro','car-kitt-ai-pro','security-camera-ai-pro',
  'anwaelte-pro','data-vault','gesetze-pro','logo-patent-pro'
];
assert.match(html, /var letter=\{bibliothek:'B',inventar:'I',mindmap:'M'\}/,
  'v165 must own exactly the B/I/M categories of its three registered apps');
assert.match(html, /letters=\{haushalt:'G','keyboard-pro':'K','datei-konverter':'X'\}/,
  'v166 must own exactly the G/K/X categories of its three registered apps');
for (const id of moduleCategoryAssignments) {
  assert.ok(!categoryIds.includes(id), 'Module-owned app must not also appear in the static mapping: ' + id);
}

const dynamicIds = [
  'chat-pro', 'documents', 'update-center', 'backup-recovery',
  'language-voice', 'ai-voice-core', 'system-diagnostics',
  'bibliothek', 'inventar', 'mindmap', 'haushalt',
  'keyboard-pro', 'emoji-pro', 'datei-konverter', 'jarvis', 'system-center', 'router-ai-pro', 'car-kitt-ai-pro', 'security-camera-ai-pro', 'gallery', 'devtools', 'fitness', 'trip', 'packing', 'anwaelte-pro', 'data-vault', 'gesetze-pro', 'logo-patent-pro', 'meeting'
];
assert.doesNotMatch(html, /additions\.push\(\{id:'api-tester'/,
  'The API Tester must be a Workbench subtool, not a second live Registry app.');
assert.match(html, /'api-tester':'ApiTester'/,
  'The stable API Tester Registry ID must continue to use its existing route.');
assert.ok(html.includes("rename('music-studio', 'HalDo Musik Studio Pro Max Professional', '🎼')"),
  'The existing Music Studio Registry ID must keep the new canonical product name.');
for (const id of moduleCategoryAssignments) {
  assert.ok(dynamicIds.includes(id), 'Module-owned category app must have one dynamic Registry ID: ' + id);
}
for (const id of dynamicIds) {
  assert.ok(!['code-editor','terminal','api-tester','debugger'].includes(id), 'Developer subtools must not have standalone Registry IDs.');
  const source = id === 'data-vault' ? dataVault : ['anwaelte-pro','gesetze-pro','logo-patent-pro'].includes(id) ? professionalSuite : id === 'devtools' ? developerWorkbench : id === 'system-center' ? systemCenter : id === 'jarvis' ? jarvis :
    id === 'router-ai-pro' ? routerAI : id === 'car-kitt-ai-pro' ? carKitt :
    id === 'security-camera-ai-pro' ? securityCamera : id === 'gallery' ? gallery : id === 'fitness' ? fitness :
    (id === 'trip' || id === 'packing') ? travel : id === 'meeting' ? meetingNotes : html;
  assert.ok(source.includes(id), 'Expected dynamic Registry ID is missing from its module: ' + id);
  assert.ok(!baseIds.includes(id), 'Dynamic Registry ID unexpectedly duplicates base ID: ' + id);
}
const registryIds = [...baseIds, ...dynamicIds];
assert.ok(html.includes('./HalDo/apps/developer-workbench/haldo-developer-workbench.js'));
assert.equal(html.split('./HalDo/apps/work/haldo-meeting-notes.js').length - 1, 1, 'The structured Meeting Notes module must load exactly once.');
assert.match(meetingNotes, /var KEY = 'meetings_v1'/, 'Meeting Notes must preserve the legacy local storage key.');
assert.match(meetingNotes, /H\.MeetingNotizen\s*=\s*\{/, 'Meeting Notes must replace the generic legacy text shell with the structured workspace.');
assert.equal(html.split('./HalDo/apps/developer-workbench/haldo-developer-workbench.js').length - 1, 1);
assert.match(developerWorkbench, /APP_ID = 'devtools'/);
assert.match(developerWorkbench, /validateBackup/);
assert.match(developerWorkbench, /auditCatalog/);
assert.match(html, /Z:\['devtools'\]/);
assert.doesNotMatch(html, /Z:\['code-editor','terminal','api-tester','debugger'/);
assert.equal(new Set(registryIds).size, 99, 'Expected 99 unique Registry IDs after adding the canonical structured Meeting Notes workspace.');
assert.equal(registryIds.filter(id => id === 'fitness').length,1,'Fitness must enter the live Registry exactly once.');
assert.match(jarvis, /var APP_ID = 'jarvis'/, 'Jarvis must expose its dedicated stable Registry ID');
assert.match(jarvis, /var APP_NAME = 'HalDo Jarvis AI Pro Max'/, 'Jarvis must expose its dedicated product identity');
assert.match(jarvis, /H\.Jarvis\s*=\s*\{/, 'Jarvis must expose its own assistant API');
assert.match(jarvis, /H\.Master\.getCategoryApps = function \(letter\)/, 'Jarvis must extend the A-Z category through the shared master mapping');
assert.match(jarvis, /risk:'confirm'/, 'Jarvis must provide an explicit confirmation-gated skill example');
assert.match(jarvis, /risk:'blocked'/, 'Jarvis must demonstrate blocked unsafe skill handling');
assert.ok(html.includes('./HalDo/apps/jarvis/haldo-jarvis.js'), 'The main shell must load the standalone Jarvis module');
assert.match(html, /'jarvis'\s*:\s*'Jarvis'/, 'The final central dispatcher must route the Jarvis Registry ID');
assert.match(html, /'jarvis':'HalDo Jarvis AI Pro Max'/, 'The app-specific welcome must identify HalDo Jarvis AI Pro Max');
assert.doesNotMatch(html, /if\(\/cyborg\|jarvis\/\.test\(q\)\)/, 'The shared voice parser must not misroute Jarvis to the Cyborg-only avatar');

assert.match(systemCenter, /H\.Registry\.featured\.push\(\{[\s\S]*?id: 'system-center'/,
  'System Center must register its stable Registry ID');
assert.match(systemCenter, /H\.Master\.getCategoryApps = function \(key\)/,
  'System Center must extend the main A-Z category accessor');
assert.match(systemCenter, /entries\.concat\(\[\{ id: 'system-center', name: 'HalDo System Center Pro', icon: '🖥️' \}\]\)/,
  'System Center must add exactly one app entry under category S');
assert.match(systemCenter, /H\.SystemV157 && typeof H\.SystemV157\.routes === 'function'/,
  'The function audit must inspect the main dispatcher route list');
assert.ok(html.includes('./HalDo/apps/system-center/haldo-system-center.js'),
  'The main index.html must load the System Center module');
assert.ok(html.includes('./HalDo/apps/router-ai-pro/network-core.js'), 'The main shell must load the shared Router AI network core');
assert.ok(html.includes('./HalDo/apps/router-ai-pro/haldo-router-ai-pro.js'), 'The main shell must load the Router AI app');
assert.ok(html.includes('./HalDo/apps/device-hub/haldo-device-hub.js'), 'The main shell must load the shared Device Hub before app modules');
assert.ok(html.includes('./HalDo/apps/device-hub/haldo-ai-device-bridge.js'), 'The main shell must load the Jarvis / Voice device bridge');
assert.ok(html.includes('./HalDo/apps/car-kitt/haldo-car-kitt.js'), 'The main shell must load K.I.T.T. separately');
assert.ok(html.includes('./HalDo/apps/security-camera-ai-pro/haldo-security-camera-ai-pro.js'), 'The main shell must load the security camera app separately');
assert.ok(html.includes('./HalDo/apps/gallery/haldo-gallery.js'), 'The main shell must load the standalone Gallery module');
assert.ok(html.includes('./HalDo/apps/fitness/haldo-fitness.js'), 'The main shell must load the canonical Fitness module exactly once.');
assert.equal(html.split('./HalDo/apps/fitness/haldo-fitness.js').length-1,1);
assert.match(fitness,/H\.Fitness\s*=\s*\{/);
assert.match(fitness,/haldo_fitness_v1/);
assert.match(fitness,/var STORE_KEY = 'fitness'/, 'Fitness storage must be scoped under its stable app key.');
assert.match(fitness,/STORE_KEY \+ ':' \+ key/, 'Fitness state must use the shared Store contract with the app-scoped state suffix.');
assert.doesNotMatch(html,/HalDo\.Fitness\s*=\s*\{/,'The old inline Fitness implementation must not remain in index.html.');
assert.ok(html.includes('./HalDo/apps/travel/haldo-travel-planner.js'), 'The main shell must load the canonical Travel Planner and Packing module.');
assert.equal(html.split('./HalDo/apps/travel/haldo-travel-planner.js').length-1,1);
assert.ok(travel.includes('H.TripPlanner ='), 'Canonical Travel Planner API must exist.');
assert.ok(travel.includes('H.Packing ='), 'Canonical Packing API must exist.');
assert.match(travel,/haldo_trips_v1/,'Existing Trip Planner storage key must remain compatible.');
assert.match(travel,/haldo_packing_v1/,'Existing Packing storage key must remain compatible.');
assert.doesNotMatch(html,/HalDo\\.TripPlanner\\s*=\\s*\\{/,'The inline Trip Planner duplicate must be removed.');
assert.doesNotMatch(html,/HalDo\\.Packing\\s*=\\s*\\{/,'The inline Packing duplicate must be removed.');
assert.match(html,/'trip':'TripPlanner'/,'The existing trip Registry ID must continue to route to the canonical module.');
assert.match(html,/'packing':'Packing'/,'The existing packing Registry ID must continue to route to the canonical module.');
assert.match(gallery, /window\.indexedDB\.open/, 'Gallery must use persistent IndexedDB storage');
assert.match(gallery, /function validateBlob/, 'Gallery must validate actual image signatures');
assert.match(gallery, /camera-legacy-migration/, 'Gallery must migrate legacy HalDo Camera images');
assert.match(gallery, /URL\.revokeObjectURL/, 'Gallery must release preview object URLs');
assert.match(deviceHub, /H\.DeviceHub\s*=\s*\{/, 'The shared Device Hub API must be exposed');
assert.match(aiBridge, /device-hub-summary/, 'The read-only Jarvis Device Hub skill must be registered');
assert.match(carKitt, /var APP_ID = 'car-kitt-ai-pro'/, 'K.I.T.T. must expose its stable app ID');
assert.match(carKitt, /function getStatus\(\)/, 'K.I.T.T. must expose an honest non-live browser status');
assert.match(securityCamera, /var APP_ID = 'security-camera-ai-pro'/, 'Security Camera AI must expose its stable app ID');
assert.match(securityCamera, /inventory-only/, 'Camera inventory must not claim a live stream');
assert.match(carKitt, /key !== 'C'/, 'K.I.T.T. must register under the C category');
assert.match(securityCamera, /key !== 'R'/, 'Security Camera AI must register under the R category');
assert.match(carKitt, /H\.DeviceHub\.registerModule/, 'K.I.T.T. must register with the shared Device Hub');
assert.match(securityCamera, /H\.DeviceHub\.registerModule/, 'Security Camera AI must register with the shared Device Hub');
assert.match(routerAI, /H\.DeviceHub\.registerModule/, 'Router AI must register with the shared Device Hub');
assert.match(routerAI, /wifiStationHotspotConcurrency/, 'Router AI must expose STA/AP hardware capability');
assert.match(routerAI, /var appId = 'router-ai-pro'/, 'Router AI must expose its stable Registry ID');
assert.match(routerAI, /key !== 'N'/, 'Router AI must register under the N category');
assert.match(routerAI, /H\.Launch = function \(app\)/, 'Router AI must extend the central launcher');

const liveCategoryIds = [...uniqueCategoryIds, ...moduleCategoryAssignments, 'system-center'];
assert.equal(categoryIds.length + moduleCategoryAssignments.length + 1, 132,
  'Live category mapping must contain 132 unique placements after consolidating duplicate Statistics and Workout aliases');
assert.equal(new Set(liveCategoryIds).size, 132, 'Live category mapping must contain 132 unique IDs');

const registrySet = new Set(registryIds);
const missingCategoryIds = liveCategoryIds.filter((id) => !registrySet.has(id));
const unassignedRegistryIds = registryIds.filter((id) => !liveCategoryIds.includes(id));
assert.equal(missingCategoryIds.length, 33, '33 future A-Z plan IDs intentionally have no Registry entry yet after adding the canonical Meeting Notes workspace.');
assert.deepEqual(unassignedRegistryIds, [], 'Every live Registry entry must have at least one A-Z category mapping');

const appBrowserDefinitions = [...html.matchAll(/\b(?:H|HalDo)\.AppBrowser\s*=\s*\(\(\)\s*=>/g)];
assert.equal(appBrowserDefinitions.length, 1,
  'The main shell must define exactly one canonical AppBrowser implementation.');
assert.doesNotMatch(html, /APP-BROWSER v2|CAT_APPS|HalDo\.Registry\.getCategories\(\)|HalDo\.Registry\.getFeatured\(\)/,
  'Obsolete AppBrowser variants and their static/legacy data sources must not remain in the main shell.');

const appBrowserStart = html.indexOf('H.AppBrowser = (() => {');
assert.notEqual(appBrowserStart, -1, 'The current AppBrowser implementation must exist');
const appBrowserEnd = html.indexOf('\n  })();', appBrowserStart);
assert.notEqual(appBrowserEnd, -1, 'The current AppBrowser implementation must close cleanly');
const activeAppBrowser = html.slice(appBrowserStart, appBrowserEnd);
assert.match(activeAppBrowser, /H\.Registry\?\.featured\s*\|\|\s*\[\]/,
  'The active AppBrowser must read the live Registry');
assert.match(activeAppBrowser, /H\.Master&&typeof H\.Master\.getCategoryApps==='function'\?H\.Master\.getCategoryApps\(cat\):namedForCategory\(cat\)/,
  'The active AppBrowser category view must use the shared live category accessor and retain its fallback.');
assert.match(activeAppBrowser, /list\.map\(a\s*=>/,
  'The active AppBrowser must render the full filtered Registry list');
assert.doesNotMatch(activeAppBrowser, /featured\.slice\(0\s*,\s*20\)/,
  'The active AppBrowser must not retain the old 20-item limit');

// Guard the full HTML shell contract: every local script dependency must exist
// exactly once, and executable markup must not be appended after </html>.
assert.match(html, /<\/body>\s*<\/html>\s*$/i,
  'The main HTML document must close body and html at the true end of the file.');

const htmlScriptSources = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1[^>]*>/gi)]
  .map((match) => match[2].trim());
const localScriptSources = htmlScriptSources.filter((source) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(source));
const normalizedScriptPaths = localScriptSources.map((source) => {
  const clean = decodeURIComponent(source.split(/[?#]/, 1)[0]).replace(/^\/+/, '').replace(/^\.\//, '');
  const absolute = path.resolve(process.cwd(), clean);
  assert.ok(absolute.startsWith(path.resolve(process.cwd()) + path.sep),
    'Local script URL must remain inside the repository: ' + source);
  assert.ok(existsSync(absolute), 'Main-shell local script dependency is missing: ' + source);
  return clean;
});
assert.equal(new Set(normalizedScriptPaths).size, normalizedScriptPaths.length,
  'A local script path must not be loaded more than once by the main shell.');

console.log('Main HTML shell: closing tags are final; ' + normalizedScriptPaths.length +
  '/' + normalizedScriptPaths.length + ' unique local script dependencies exist.');

console.log('HalDo main registry audit: PASS');
console.log('Base Registry: ' + baseIds.length + '; dynamic Registry IDs including System Center, Professional Suite, Jarvis, Travel Planner and Packing: ' + dynamicIds.length + '; expected unique Registry total: ' + registryIds.length);
console.log('A-Z: ' + categories.length + ' categories / ' + plannedCapacity + ' planned places; ' + categoryIds.length + ' static + ' + moduleCategoryAssignments.length + ' module-owned + 1 System Center placements = ' + new Set(liveCategoryIds).size + ' unique IDs');
console.log('Planned IDs awaiting Registry implementation: ' + missingCategoryIds.length + '; live Registry IDs without category: ' + unassignedRegistryIds.length + '; duplicate placements: ' + (categoryIds.length - uniqueCategoryIds.length));
console.log('Active AppBrowser: live Registry, category mapping and unrestricted filtered list');
console.log('System Center: main script, Registry entry, S-category extension and dispatcher audit integration');

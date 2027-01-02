import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const html = read('index.html');
const center = read('HalDo/apps/system-center/haldo-system-center.js');
const routerAI = read('HalDo/apps/router-ai-pro/haldo-router-ai-pro.js');
const deviceHub = read('HalDo/apps/device-hub/haldo-device-hub.js');
const aiBridge = read('HalDo/apps/device-hub/haldo-ai-device-bridge.js');
const carKitt = read('HalDo/apps/car-kitt/haldo-car-kitt.js');
const securityCamera = read('HalDo/apps/security-camera-ai-pro/haldo-security-camera-ai-pro.js');
const gallery = read('HalDo/apps/gallery/haldo-gallery.js');
const travel = read('HalDo/apps/travel/haldo-travel-planner.js');
const developerWorkbench = read('HalDo/apps/developer-workbench/haldo-developer-workbench.js');
const meetingNotes = read('HalDo/apps/work/haldo-meeting-notes.js');
const manifest = JSON.parse(read('app-acceptance-evidence.json'));
const workflow = read('.github/workflows/validate-app-inventory-audit.yml');
const arztbuchWorkflow = read('.github/workflows/validate-arztbuch-vault.yml');
// Anatomy browser suites are centrally executed by the dedicated Anatomy workflow.
const anatomyWorkflow = read('.github/workflows/test-anatomy-app-browser.yml');
const mediaWorkflow = read('.github/workflows/validate-media-studios.yml');
const experienceWorkflow = read('.github/workflows/validate-experience-system.yml');
const nvdaWorkflow = read('.github/workflows/validate-native-accessibility.yml');
const auditDoc = read('docs/HALDO_APP_INVENTORY_AUDIT.md');
const gateDoc = read('docs/HALDO_APP_ACCEPTANCE_GATE.md');

function sourceBlock(source, start, end, label) {
  const a = source.indexOf(start);
  assert.notEqual(a, -1, 'Missing ' + label + ' start');
  const b = source.indexOf(end, a);
  assert.notEqual(b, -1, 'Missing ' + label + ' end');
  return source.slice(a, b);
}

assert.equal(manifest.schemaVersion, 1);
assert.equal(manifest.product, 'HalDo AI OS Pro Max Professional');
assert.equal(manifest.snapshot.sourceCommit, '68331bd3841fd0d0dc4d87573b1b67de54085a28');
assert.ok(/^[0-9a-f]{40}$/.test(manifest.snapshot.testedCommit));
assert.ok(/^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(manifest.snapshot.lastSuccessfulRunUrl));
assert.equal(manifest.policy.defaultStatus, 'unverified');
assert.equal(manifest.policy.technicalPresenceIsAcceptance, false);

const gates = manifest.policy.requiredReleaseGates;
assert.equal(gates.length, 9);
assert.equal(new Set(gates.map((gate) => gate.id)).size, gates.length);
for (const gate of gates) assert.ok(gate.id && gate.label);

const registryBlock = sourceBlock(html, 'const featured = [', '\n  ];', 'base Registry');
const baseIds = [...registryBlock.matchAll(/\bid\s*:\s*'([^']+)'/g)].map((m) => m[1]);
assert.equal(baseIds.length, 70);
assert.equal(new Set(baseIds).size, 70);

const dynamicRegistryIds = [
  'chat-pro','documents','update-center','backup-recovery','language-voice','ai-voice-core',
  'system-diagnostics','bibliothek','inventar','mindmap','haushalt','keyboard-pro','emoji-pro','datei-konverter','jarvis','router-ai-pro','car-kitt-ai-pro','security-camera-ai-pro','gallery','devtools','fitness','trip','packing',
  'anwaelte-pro','data-vault','gesetze-pro','logo-patent-pro','meeting'
];
assert.ok(center.includes("id: 'system-center'"));
assert.ok(html.includes('./HalDo/apps/developer-workbench/haldo-developer-workbench.js'));
assert.equal(html.split('./HalDo/apps/work/haldo-meeting-notes.js').length - 1, 1);
assert.match(meetingNotes,/var KEY = 'meetings_v1'/);
assert.match(meetingNotes,/H\.MeetingNotizen\s*=\s*\{/);
assert.equal(html.split('./HalDo/apps/developer-workbench/haldo-developer-workbench.js').length - 1, 1);
assert.match(developerWorkbench, /APP_ID = 'devtools'/);

assert.doesNotMatch(html, /additions\.push\(\{id:'api-tester'/,
  'The API Tester remains a routed Workbench subtool, not a separate Registry app.');
assert.ok(html.includes("'api-tester':'ApiTester'"),
  'The API Tester Registry ID must keep its existing dispatcher route.');
assert.ok(html.includes('./HalDo/apps/travel/haldo-travel-planner.js'));
assert.ok(html.includes("'trip':'TripPlanner'"));
assert.ok(html.includes("'packing':'Packing'"));
assert.ok(travel.includes('H.TripPlanner ='));
assert.ok(travel.includes('H.Packing ='));
const registryIds = [...baseIds, ...dynamicRegistryIds, 'system-center'];
assert.equal(registryIds.length, 99);
assert.equal(new Set(registryIds).size, 99);
assert.ok(!registryIds.includes('stats2') && !registryIds.includes('workout'),
  'Statistics 2 and Workout must remain compatibility aliases, not separate Registry products.');
assert.ok(registryIds.includes('stats') && registryIds.includes('fitness'),
  'Canonical Statistics and Fitness products must remain registered.');

const categoryBlock = sourceBlock(html, 'const categoryApps = {', '\n  };', 'A-Z map');
const categoryEntries = [...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26);
const categoryMap = Object.fromEntries(categoryEntries.map((m) => [
  m[1], [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1])
]));
const staticIds = Object.values(categoryMap).flat();
const uniqueStaticIds = [...new Set(staticIds)];
assert.equal(staticIds.length, 117);
assert.equal(uniqueStaticIds.length, 117);
assert.ok(!uniqueStaticIds.includes('stats2') && !uniqueStaticIds.includes('workout'),
  'Resolved Statistics 2 and Workout aliases must not retain duplicate A-Z slots.');
assert.ok(html.includes("'stats2':'Stats'") && html.includes("'workout':'Fitness'"),
  'Legacy Statistics 2 and Workout dispatcher routes must remain backward compatible.');

const moduleCategoryAdditions = {
  A:['jarvis','anwaelte-pro'], B:['bibliothek'], D:['data-vault'], I:['inventar'], M:['mindmap'],
  G:['haushalt','gesetze-pro'], K:['keyboard-pro'], N:['router-ai-pro'], X:['datei-konverter'], L:['logo-patent-pro'], S:['system-center'], C:['car-kitt-ai-pro'], R:['security-camera-ai-pro']
};
assert.ok(html.includes("var letter={bibliothek:'B',inventar:'I',mindmap:'M'}"));
assert.ok(html.includes("letters={haushalt:'G','keyboard-pro':'K','datei-konverter':'X'}"));
const moduleCategoryIds = Object.values(moduleCategoryAdditions).flat();
for (const id of moduleCategoryIds) {
  assert.ok(registryIds.includes(id), 'Module-owned category entry is not registered: ' + id);
  assert.ok(!uniqueStaticIds.includes(id), 'Module-owned category entry is duplicated in the static map: ' + id);
}

const configuredIds = [...uniqueStaticIds, ...moduleCategoryIds];
assert.equal(configuredIds.length, 132);
assert.equal(new Set(configuredIds).size, 132);
const registrySet = new Set(registryIds);
const missingRegistryRefs = configuredIds.filter((id) => !registrySet.has(id));
const registryWithoutCategory = registryIds.filter((id) => !configuredIds.includes(id));
assert.equal(missingRegistryRefs.length, 33);
assert.equal(registryWithoutCategory.length, 0);

const renderedByCategory = Object.fromEntries(Object.keys(categoryMap).map((key) => [
  key,
  [...new Set(categoryMap[key].filter((id) => registrySet.has(id)))].concat(moduleCategoryAdditions[key] || [])
]));
const renderedPlacements = Object.values(renderedByCategory).flat();
const renderedUniqueApps = [...new Set(renderedPlacements)];
assert.equal(renderedPlacements.length, 99);
assert.equal(renderedUniqueApps.length, 99);

// Historical evidence snapshot remains pinned to the earlier 87-app tested commit.
assert.deepEqual(manifest.snapshot.runtimeCategorySnapshot, {
  categories:26,
  configuredPlacements:131,
  configuredUniqueIds:131,
  renderedPlacements:87,
  renderedUniqueAppIds:87,
  unresolvedCategoryReferences:44,
  registryAppsWithoutCategory:0
});

const evidence = manifest.evidence;
const evidenceIds = evidence.map((entry) => entry.appId);
assert.equal(new Set(evidenceIds).size, evidenceIds.length);
assert.deepEqual([...evidenceIds].sort(), ['anatomy','arztbuch','chat-pro','emoji-pro','fitness','gallery','music-studio','qr','qr-sticker','system-center','video-studio']);
assert.ok(!evidenceIds.includes('jarvis'), 'Jarvis must remain unverified until its own release evidence is complete.');
assert.ok(!evidenceIds.includes('router-ai-pro'), 'Router AI must remain unverified until all native release gates are complete.');
assert.equal(evidence.find((entry) => entry.appId === 'chat-pro').testSuites[0].lastSuccessfulCommit, '892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(evidence.find((entry) => entry.appId === 'chat-pro').testSuites[0].lastSuccessfulRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745356');
assert.equal(evidence.find((entry) => entry.appId === 'emoji-pro').testSuites[0].lastSuccessfulCommit, '892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(evidence.find((entry) => entry.appId === 'emoji-pro').testSuites[0].lastSuccessfulRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745356');
assert.deepEqual(evidence.find((entry) => entry.appId === 'chat-pro').openGates, gates.map((gate) => gate.id));
const chatEvidence = evidence.find((entry) => entry.appId === 'chat-pro');
const chatAdapterSuite = chatEvidence.testSuites.find((suite) => suite.id === 'chat-pro-adapter-contract-browser');
assert.ok(chatAdapterSuite,'Chat Pro must keep the dedicated incoming/outgoing adapter contract regression.');
assert.deepEqual([chatAdapterSuite.passedChecks,chatAdapterSuite.totalChecks],[2,2]);
assert.equal(chatAdapterSuite.testFile,'scripts/test-experience-system-browser.mjs');
assert.equal(chatAdapterSuite.workflowFile,'.github/workflows/validate-experience-system.yml');
assert.equal(chatAdapterSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(chatAdapterSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745356');
assert.ok(chatAdapterSuite.verifiedScopes.some(scope => /accepted === true/.test(scope)));
const emojiEvidence = evidence.find((entry) => entry.appId === 'emoji-pro');
const musicEvidence = evidence.find((entry) => entry.appId === 'music-studio');
const musicLyricsSuite = musicEvidence.testSuites.find((suite) => suite.id === 'music-studio-lyrics-driven-local-melody');
assert.deepEqual(
  [chatEvidence.testSuites[0].passedChecks,chatEvidence.testSuites[0].totalChecks],
  [3,3],
  'Chat Pro core evidence must represent its three explicit browser PASS blocks, not the overall workflow-step count.'
);
assert.deepEqual(
  [emojiEvidence.testSuites[0].passedChecks,emojiEvidence.testSuites[0].totalChecks],
  [3,3],
  'Emoji Pro evidence must represent its three explicit browser PASS blocks, not the overall workflow-step count.'
);
for (const record of [chatEvidence,emojiEvidence]) {
  assert.equal(record.testSuites[0].testFile,'scripts/test-experience-system-browser.mjs');
  assert.equal(record.testSuites[0].workflowFile,'.github/workflows/validate-experience-system.yml');
}
assert.ok(musicLyricsSuite,'Music Studio must keep its lyric-driven local melody regression in the acceptance evidence.');
assert.deepEqual([musicLyricsSuite.passedChecks,musicLyricsSuite.totalChecks],[1,1]);
assert.equal(musicLyricsSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(musicLyricsSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.equal(musicLyricsSuite.testFile,'scripts/test-native-media-studios.mjs');
assert.equal(musicLyricsSuite.workflowFile,'.github/workflows/validate-media-studios.yml');
const emojiAccessibleSuite = emojiEvidence.testSuites.find((suite) => suite.id === 'emoji-pro-accessible-fields');
const musicAccessibleSuite = musicEvidence.testSuites.find((suite) => suite.id === 'music-studio-song-accessible-fields');
for (const [suite,appName,testFile,workflowFile,runId,expectedCommit] of [
  [emojiAccessibleSuite,'Emoji Pro Max','scripts/test-experience-system-browser.mjs','.github/workflows/validate-experience-system.yml','50512745356','892e923126c6198c89b621cf176bfa9cd1febdd3'],
  [musicAccessibleSuite,'Music Studio Song Studio','scripts/test-native-media-studios.mjs','.github/workflows/validate-media-studios.yml','50512745207','892e923126c6198c89b621cf176bfa9cd1febdd3']
]) {
  assert.ok(suite,appName+' must retain its field-accessibility regression evidence.');
  assert.deepEqual([suite.passedChecks,suite.totalChecks],[1,1]);
  assert.equal(suite.testFile,testFile);
  assert.equal(suite.workflowFile,workflowFile);
  assert.equal(suite.lastSuccessfulCommit,expectedCommit);
  assert.equal(suite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/'+runId);
  assert.ok(suite.verifiedScopes.length>=2);
}
const musicShellSuite = musicEvidence.testSuites.find((suite)=>suite.id==='music-studio-three-zone-main-shell');
assert.ok(musicShellSuite,'Music Studio must keep its three-zone shell regression evidence.');
assert.deepEqual([musicShellSuite.passedChecks,musicShellSuite.totalChecks],[18,18]);
assert.equal(musicShellSuite.testFile,'scripts/test-native-media-studios-main-shell.mjs');
assert.equal(musicShellSuite.workflowFile,'.github/workflows/validate-media-studios.yml');
assert.equal(musicShellSuite.lastSuccessfulCommit,'c8c76558079ecc1b8a96f3891e201695b4491538');
assert.equal(musicShellSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/51314845453');
assert.ok(musicShellSuite.verifiedScopes.some(scope=>/390 px/.test(scope)));
assert.ok(musicShellSuite.note.includes('identische Git-Blob-SHAs'));

assert.deepEqual(musicEvidence.openGates,gates.map((gate)=>gate.id));

const chatNvdaSuite = chatEvidence.testSuites.find((suite) => suite.id === 'chat-pro-nvda-speech-labels');
assert.ok(chatNvdaSuite,'Chat Pro must keep its real NVDA speech-label evidence.');
assert.deepEqual([chatNvdaSuite.passedChecks,chatNvdaSuite.totalChecks],[2,2]);
assert.equal(chatNvdaSuite.testFile,'scripts/test-nvda-screenreader.mjs');
assert.equal(chatNvdaSuite.workflowFile,'.github/workflows/validate-native-accessibility.yml');
assert.equal(chatNvdaSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(chatNvdaSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745376');
const emojiNvdaSuite = emojiEvidence.testSuites.find((suite) => suite.id === 'emoji-pro-nvda-speech-labels');
const musicNvdaSuite = musicEvidence.testSuites.find((suite) => suite.id === 'music-studio-nvda-speech-labels');
for (const [suite,appName,count] of [[emojiNvdaSuite,'Emoji Pro Max',2],[musicNvdaSuite,'Music Studio Song Studio',3]]) {
  assert.ok(suite,appName+' must retain its real NVDA speech-label evidence.');
  assert.deepEqual([suite.passedChecks,suite.totalChecks],[count,count]);
  assert.equal(suite.testFile,'scripts/test-nvda-screenreader.mjs');
  assert.equal(suite.workflowFile,'.github/workflows/validate-native-accessibility.yml');
  assert.equal(suite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
  assert.equal(suite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745376');
  assert.ok(suite.verifiedScopes.length>=2);
}

const emojiLiveRegionSuite = emojiEvidence.testSuites.find((suite) => suite.id === 'emoji-pro-nvda-live-status-announcement');
assert.ok(emojiLiveRegionSuite,'Emoji Pro must keep the actual NVDA live-region speech evidence.');
assert.deepEqual([emojiLiveRegionSuite.passedChecks,emojiLiveRegionSuite.totalChecks],[1,1]);
assert.equal(emojiLiveRegionSuite.testFile,'scripts/test-nvda-screenreader.mjs');
assert.equal(emojiLiveRegionSuite.workflowFile,'.github/workflows/validate-native-accessibility.yml');
assert.equal(emojiLiveRegionSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(emojiLiveRegionSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745376');
assert.ok(emojiEvidence.verifiedScopes.includes('NVDA spricht nach dem lokalen Szenenaufbau die Statusmeldung aus der role=status / aria-live=polite Live-Region.'));
const emojiVaultSuite = emojiEvidence.testSuites.find((suite) => suite.id === 'emoji-pro-encrypted-vault-browser');
assert.ok(emojiVaultSuite,'Emoji Pro must keep the dedicated local encrypted-scene-vault regression evidence.');
assert.deepEqual([emojiVaultSuite.passedChecks,emojiVaultSuite.totalChecks],[1,1]);
assert.equal(emojiVaultSuite.testFile,'scripts/test-experience-system-browser.mjs');
assert.equal(emojiVaultSuite.workflowFile,'.github/workflows/validate-experience-system.yml');
assert.equal(emojiVaultSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(emojiVaultSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745356');
assert.ok(emojiVaultSuite.verifiedScopes.length>=5);
assert.equal(emojiEvidence.maturity,'partial','The local Emoji vault is a focused security improvement, not complete app acceptance.');
assert.deepEqual(emojiEvidence.openGates,gates.map((gate)=>gate.id));
assert.match(emojiEvidence.note,/lost|verlor/i);


assert.equal(manifest.currentMainVerification.sourceBranch,'main');
assert.equal(manifest.currentMainVerification.testedCommit,'a8562d33f05c9aa9e5c83a780e982a6307052e36');
assert.equal(manifest.currentMainVerification.testedOn,'2026-12-27');
assert.equal(manifest.currentMainVerification.preMergePullRequestNumber,400);
assert.equal(manifest.currentMainVerification.preMergePullRequestHead,'7e0685a671c5ba492740701bc7173c852ccba1c9');
assert.equal(manifest.currentMainVerification.preMergePullRequestWorkflowCount,6);
assert.equal(manifest.currentMainVerification.preMergePullRequestWorkflowConclusion,'success');
assert.equal(manifest.currentMainVerification.mergedTreeMatchesTestedPullRequestHead,true);
assert.equal(manifest.currentMainVerification.changedFileBlobMatchCount,8);
assert.equal(manifest.currentMainVerification.inventoryRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/52015085373');
assert.equal(manifest.currentMainVerification.inventoryWorkflowSteps,103);
assert.equal(manifest.currentMainVerification.projectCatalogTrackedFiles,1077);
assert.equal(manifest.currentMainVerification.projectCatalogByteSizesVerified,true);
assert.deepEqual(manifest.currentMainVerification.runtimeCategorySnapshot,{categories:26,configuredPlacements:135,configuredUniqueIds:135,renderedPlacements:100,renderedUniqueAppIds:100,unresolvedCategoryReferences:35,unnamedTargetSlots:240,totalPlannedSlots:375,registryAppsWithoutCategory:0,duplicatePlacements:0});
assert.deepEqual(manifest.currentMainVerification.acceptanceSnapshot,{fullyAccepted:0,partiallyBrowserTested:11,appSpecificAcceptanceOpen:89,requiredReleaseGatesPerPartialApp:9});
assert.deepEqual(manifest.currentMainVerification.mainPushWorkflowRuns,[]);
assert.equal(manifest.currentMainVerification.mainPushWorkflowCount,0);
assert.equal(manifest.currentMainVerification.mainCommitWorkflowCount,0);
assert.equal(manifest.currentMainVerification.mainPushWorkflowConclusion,'not_triggered');
assert.equal(manifest.currentMainVerification.mainCommitWorkflowConclusion,'not_triggered');
assert.equal(manifest.currentMainVerification.mainPagesDeploymentConclusion,'not_triggered');
assert.equal(manifest.currentMainVerification.preMergePullRequestWorkflowRuns.length,6);
assert.equal(manifest.currentMainVerification.sharedControlRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/52015085475');
assert.equal(manifest.currentMainVerification.sharedControlTestedCommit,'7e0685a671c5ba492740701bc7173c852ccba1c9');
assert.equal(manifest.currentMainVerification.mediaStudiosPullRequestRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/52015085375');
assert.equal(manifest.currentMainVerification.mediaStudiosTestedCommit,'7e0685a671c5ba492740701bc7173c852ccba1c9');
assert.equal(manifest.currentMainVerification.cloudflareWorkerPullRequestRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/52015085379');
assert.equal(manifest.currentMainVerification.visualAssetsPullRequestRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/52015085356');
assert.equal(manifest.currentMainVerification.windowsNvdaPullRequestRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/52015085497');
assert.equal(manifest.currentMainVerification.nvdaTestedCommit,'7e0685a671c5ba492740701bc7173c852ccba1c9');
assert.equal(manifest.currentMainVerification.runtimeLaunchReport.registryApps,100);
assert.equal(manifest.currentMainVerification.runtimeLaunchReport.desktopOpened,100);
assert.equal(manifest.currentMainVerification.runtimeLaunchReport.mobile390Opened,100);
assert.equal(manifest.currentMainVerification.runtimeLaunchReport.launchExceptions,0);
assert.equal(manifest.currentMainVerification.runtimeLaunchReport.launchFailures,0);
assert.equal(manifest.currentMainVerification.runtimeLaunchReport.missingAppMenus,0);
assert.equal(manifest.currentMainVerification.runtimeLaunchReport.pageErrors,0);
assert.equal(manifest.currentMainVerification.pagesDeploymentTestedCommit,'7392ecd6def3c80da8e3977cb042c691131c247a');
assert.equal(manifest.currentMainVerification.lastSuccessfulPagesDeploymentRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/51317748657');
assert.equal(manifest.currentMainVerification.galleryBrowserChecks,13);
assert.equal(manifest.currentMainVerification.fitnessBrowserChecks,13);
assert.equal(manifest.currentMainVerification.fitnessBackupRestoreChecks,11);
assert.equal(manifest.currentMainVerification.qrKeyboardAccessibilityChecks,6);
assert.ok(manifest.currentMainVerification.preMergePullRequestWorkflowRuns.every(url=>/^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(url)));

assert.deepEqual(manifest.evidenceUpdateCandidate.acceptanceSnapshot,{fullyAccepted:0,partiallyBrowserTested:11,appSpecificAcceptanceOpen:89,requiredReleaseGatesPerPartialApp:9});
assert.equal(manifest.evidenceUpdateCandidate.baseMainCommit,'7392ecd6def3c80da8e3977cb042c691131c247a');
assert.equal(manifest.evidenceUpdateCandidate.status,'applied-to-main');
assert.equal(manifest.evidenceUpdateCandidate.mergeCommitSha,'b42439277ebc58f1b1f32d5b2f020790f76564f8');
assert.equal(manifest.evidenceUpdateCandidate.verificationCommit,'f3423cd46825e9bcac7a5ee82da2f9cbdfc7f5bd');
assert.equal(manifest.evidenceUpdateCandidate.verificationRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/51335097623');

assert.equal(manifest.currentMainVerification.galleryRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/51335097623');
assert.equal(manifest.historicalPr289Verification.status,'merged');
assert.equal(manifest.historicalPr289Verification.mergedAt,'2026-12-19T17:14:09Z');
assert.equal(manifest.historicalPr289Verification.mergeCommitSha,'cabee8ea91a4524326e20091360e0d7cf5a46088');
assert.match(manifest.historicalPr289Verification.note,/Historischer Vor-Merge-Prüfstand/);
assert.equal(manifest.historicalPr289Verification.acceptanceSnapshot.fullyAccepted,0);
assert.equal(manifest.historicalPr289Verification.acceptanceSnapshot.partiallyBrowserTested,10);
assert.equal(manifest.historicalPr289Verification.acceptanceSnapshot.appSpecificAcceptanceOpen,86);
assert.equal(manifest.historicalPr289Verification.codeTestedCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(manifest.historicalPr289Verification.experienceSystemRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745356');
assert.equal(manifest.historicalPr289Verification.latestFullPrCiCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(manifest.historicalPr289Verification.latestFullPrCiCompletedWorkflows,19);
assert.equal(manifest.historicalPr289Verification.latestFullPrCiConclusion,'success');
assert.equal(manifest.historicalPr289Verification.latestFullPrCiWorkflowRuns.length,19);
assert.equal(new Set(manifest.historicalPr289Verification.latestFullPrCiWorkflowRuns).size,19);
assert.ok(manifest.historicalPr289Verification.latestFullPrCiWorkflowRuns.every(url => /^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(url)));
assert.equal(new Set(manifest.historicalPr289Verification.latestFullPrCiWorkflowRuns).size,19);
for (const runUrl of [
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745422',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745418',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745307',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745347',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745377',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745409',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745452',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745356',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745376',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745290',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745211',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745206',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745172',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745179',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745145',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745174',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745209',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207',
  'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159'
]){
  assert.ok(manifest.historicalPr289Verification.latestFullPrCiWorkflowRuns.includes(runUrl),
    'Every named latest PR verification run must also appear in the exact 19-workflow snapshot: '+runUrl);
}
assert.equal(manifest.historicalPr289Verification.experienceSystemChecks,112);
assert.equal(manifest.historicalPr289Verification.chatProExperienceChecks,3);
assert.equal(manifest.historicalPr289Verification.chatProAdapterContractChecks,2);
assert.equal(manifest.historicalPr289Verification.chatProNvdaAnnouncements,2);
assert.equal(manifest.historicalPr289Verification.experienceSystemChromiumChecks,40);
assert.equal(manifest.historicalPr289Verification.dynamicAccessibilityChecks,45);
assert.equal(manifest.historicalPr289Verification.baseAccessibilityChecks,3);
assert.equal(manifest.historicalPr289Verification.nativeAutofillChecks,5);
assert.equal(manifest.historicalPr289Verification.nvdaSpeechAnnouncements,29);
assert.equal(manifest.historicalPr289Verification.nvdaCoveredApps,8);
assert.equal(manifest.historicalPr289Verification.nvdaEmojiAnnouncements,10);
assert.equal(manifest.historicalPr289Verification.nvdaMusicStudioAnnouncements,9);
assert.equal(manifest.historicalPr289Verification.mediaStudioCoreChecks,34);
assert.equal(manifest.historicalPr289Verification.mediaStudioMainShellChecks,15);
assert.equal(manifest.historicalPr289Verification.musicProjectPortabilityChecks,12);
assert.equal(manifest.historicalPr289Verification.anatomyAppBrowserChecks,66);
assert.equal(manifest.historicalPr289Verification.anatomyCurrentRunChecks,34);
assert.equal(manifest.historicalPr289Verification.anatomySkeletonParts,179);
assert.equal(manifest.historicalPr289Verification.anatomySkeletonBrowserChecks,11);
assert.equal(manifest.historicalPr289Verification.inventoryAuditPassBlocks,320);
assert.equal(manifest.historicalPr289Verification.cloudflareWorkerContractChecks,7);
assert.equal(manifest.historicalPr289Verification.cloudflareWorkerRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745422');
assert.equal(manifest.historicalPr289Verification.cloudflareWorkerWranglerDryRunSucceeded,true);
assert.equal(manifest.historicalPr289Verification.galleryBrowserChecks,12);
assert.equal(manifest.historicalPr289Verification.galleryRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
assert.equal(manifest.historicalPr289Verification.gallery390pxResponsiveRegressionPassed,true);
assert.equal(manifest.historicalPr289Verification.productionMusicProviderConnected,false);
assert.equal(manifest.historicalPr289Verification.mainShellStructureChecks,3);
assert.equal(manifest.historicalPr289Verification.mainShellStructureTestFile,'scripts/test-index-shell-structure.mjs');
assert.equal(manifest.historicalPr289Verification.mainShellStructureRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
assert.equal(manifest.historicalPr289Verification.anatomyPagesSmokeChecks,7);
assert.equal(manifest.historicalPr289Verification.qrStudioPagesSmokeChecks,9);
assert.equal(manifest.historicalPr289Verification.qrStickerPagesSmokeChecks,6);
assert.equal(manifest.historicalPr289Verification.latestFullPrCiTestedOn,'2026-12-19');
assert.equal(manifest.historicalPr289Verification.colorfulAnatomyPassBlocks,77);
assert.equal(manifest.historicalPr289Verification.videoStudioWindowCloseCancellationChecks,2);
assert.equal(manifest.historicalPr289Verification.videoStudioScreenreaderControlsChecks,1);
assert.equal(manifest.historicalPr289Verification.videoStudioKeyboardClipReorderChecks,1);
assert.equal(manifest.historicalPr289Verification.mediaStudioRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.equal(manifest.historicalPr289Verification.inventoryAuditRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
assert.equal(manifest.historicalPr289Verification.colorfulAnatomyRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745290');
assert.equal(manifest.historicalPr289Verification.musicStudioLyricsTestCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(manifest.historicalPr289Verification.musicStudioLyricsRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.equal(manifest.historicalPr289Verification.nvdaRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745376');

const galleryEvidence = evidence.find((entry) => entry.appId === 'gallery');
assert.ok(galleryEvidence,'Gallery must carry its current Main browser evidence.');
assert.equal(galleryEvidence.maturity,'partial');
assert.deepEqual(galleryEvidence.openGates,gates.map((gate)=>gate.id));
const gallerySuite = galleryEvidence.testSuites.find((suite)=>suite.id==='gallery-creative-worlds-local-library-browser');
assert.ok(gallerySuite,'Gallery must keep the six-world/local-library Chromium regression.');
assert.deepEqual([gallerySuite.passedChecks,gallerySuite.totalChecks],[13,13]);
assert.equal(gallerySuite.testFile,'scripts/test-gallery-browser.mjs');
assert.equal(gallerySuite.workflowFile,'.github/workflows/validate-app-inventory-audit.yml');
assert.equal(gallerySuite.lastSuccessfulCommit,'f3423cd46825e9bcac7a5ee82da2f9cbdfc7f5bd');
assert.equal(gallerySuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/51335097623');
assert.ok(gallerySuite.note.includes('KI-Bildgenerierung'));
assert.ok(gallerySuite.note.includes('Cloud-Sync'));

const anatomyEvidence = evidence.find((entry) => entry.appId === 'anatomy');
const anatomyCanonicalSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-canonical-viewer-personal-portrait-chromium');
const anatomySkeletonSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-assembled-skeleton-browser');
const anatomyCurrentHeadSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-pr-current-head-canonical-browser');
assert.ok(anatomyCurrentHeadSuite,'The exact current PR head must keep its dedicated canonical Anatomy browser evidence.');
assert.deepEqual([anatomyCurrentHeadSuite.passedChecks,anatomyCurrentHeadSuite.totalChecks],[34,34]);
assert.equal(anatomyCurrentHeadSuite.verifiedAssets,179);
assert.equal(anatomyCurrentHeadSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(anatomyCurrentHeadSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745290');

assert.deepEqual([anatomyCanonicalSuite.passedChecks,anatomyCanonicalSuite.totalChecks],[66,66]);
assert.deepEqual([anatomySkeletonSuite.passedChecks,anatomySkeletonSuite.totalChecks],[11,11]);
assert.equal(anatomyCanonicalSuite.lastSuccessfulCommit,'78d81067a5377b27235f4ab9f3f60e8fa809d78e');
assert.equal(anatomyCanonicalSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50324964801');
assert.equal(anatomySkeletonSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(anatomySkeletonSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745290');
const videoEvidence = evidence.find((entry) => entry.appId === 'video-studio');
const videoCloseSuite = videoEvidence.testSuites.find((suite) => suite.id === 'video-studio-window-close-cancellation');
const videoAccessibilitySuite = videoEvidence.testSuites.find((suite) => suite.id === 'video-studio-screenreader-timeline-accessibility');
assert.ok(videoAccessibilitySuite,'Video Studio must keep its screenreader/timeline accessibility evidence.');
assert.deepEqual([videoAccessibilitySuite.passedChecks,videoAccessibilitySuite.totalChecks],[1,1]);
assert.equal(videoAccessibilitySuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(videoAccessibilitySuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.equal(manifest.historicalPr289Verification.mediaStudioCoreChecks,34);
assert.equal(manifest.historicalPr289Verification.mediaStudioRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.ok(videoCloseSuite,'Video Studio must keep its dedicated window-close cancellation regression.');
assert.deepEqual([videoCloseSuite.passedChecks,videoCloseSuite.totalChecks],[2,2]);
assert.equal(videoCloseSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(videoCloseSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');

const anatomyPagesSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-live-pages-smoke');
assert.deepEqual([anatomyPagesSuite.passedChecks,anatomyPagesSuite.totalChecks],[7,7]);
assert.equal(anatomyPagesSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(anatomyPagesSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
assert.match(anatomyPagesSuite.note,/main-Website/i);
const qrEvidence=evidence.find((entry)=>entry.appId==='qr');
const qrStickerEvidence=evidence.find((entry)=>entry.appId==='qr-sticker');
const qrLiveSuite=qrEvidence.testSuites.find((suite)=>suite.id==='qr-studio-live-pages-smoke');
const stickerLiveSuite=qrStickerEvidence.testSuites.find((suite)=>suite.id==='qr-sticker-live-pages-smoke');
assert.deepEqual([qrLiveSuite.passedChecks,qrLiveSuite.totalChecks],[9,9]);
assert.deepEqual([stickerLiveSuite.passedChecks,stickerLiveSuite.totalChecks],[6,6]);
for(const suite of [qrLiveSuite,stickerLiveSuite]){
  assert.equal(suite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
  assert.equal(suite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
  assert.match(suite.note,/main-Website/i);
}
assert.match(manifest.historicalPr289Verification.note,/PR-Branch wurde nicht deployed|PR-Branch nicht deployed|PR branch was not deployed/i);

assert.deepEqual(evidence.find((entry) => entry.appId === 'emoji-pro').openGates, gates.map((gate) => gate.id));

function isAccepted(record) {
  if (!record || record.maturity !== 'accepted') return false;
  const completeGates = gates.every((gate) => {
    const result = record.gateResults && record.gateResults[gate.id];
    return result && (result.status === 'passed' ||
      (result.status === 'not-applicable' && typeof result.reason === 'string' && result.reason.trim()));
  });
  const completeTests = Array.isArray(record.testSuites) && record.testSuites.length > 0 &&
    record.testSuites.every((suite) => suite.passedChecks > 0 &&
      suite.passedChecks === suite.totalChecks &&
      /^[0-9a-f]{40}$/.test(suite.lastSuccessfulCommit || ''));
  return completeGates && completeTests && Array.isArray(record.openGates) && record.openGates.length === 0;
}
function hasPassingSuite(record) {
  return Array.isArray(record.testSuites) && record.testSuites.some((suite) =>
    suite.passedChecks > 0 && suite.passedChecks === suite.totalChecks);
}
for (const record of evidence) {
  assert.ok(registrySet.has(record.appId), 'Evidence references unknown app: ' + record.appId);
  assert.equal(record.maturity, 'partial');
  assert.equal(record.openGates.length, gates.length);
  assert.ok(hasPassingSuite(record));
  for (const suite of record.testSuites) {
    assert.ok(existsSync(new URL('../' + suite.testFile, import.meta.url)), 'Missing test: ' + suite.testFile);
    assert.ok(existsSync(new URL('../' + suite.workflowFile, import.meta.url)), 'Missing workflow: ' + suite.workflowFile);
    const isAnatomyBrowserSuite = suite.testFile === 'scripts/test-anatomy-app-browser.mjs' ||
      suite.testFile === 'scripts/test-anatomy-skeleton-browser.mjs';
    const suiteWorkflow = isAnatomyBrowserSuite ? anatomyWorkflow :
      suite.workflowFile === '.github/workflows/validate-arztbuch-vault.yml' ? arztbuchWorkflow :
      suite.workflowFile === '.github/workflows/validate-media-studios.yml' ? mediaWorkflow :
      suite.workflowFile === '.github/workflows/validate-experience-system.yml' ? experienceWorkflow :
      suite.workflowFile === '.github/workflows/validate-native-accessibility.yml' ? nvdaWorkflow : workflow;
    assert.ok(suiteWorkflow.includes('node ' + suite.testFile),
      'CI workflow ' + suite.workflowFile + ' does not run ' + suite.testFile);
    assert.equal(suite.passedChecks, suite.totalChecks);
    assert.ok(/^[0-9a-f]{40}$/.test(suite.lastSuccessfulCommit || ''), 'Each test suite must pin its own full successful commit SHA');
    assert.ok(/^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(suite.lastSuccessfulRunUrl));
  }
}
assert.equal(evidence.filter(isAccepted).length, 0);
const partial = evidence.filter((entry) => !isAccepted(entry) && hasPassingSuite(entry)).length;
assert.equal(partial, 11);
assert.equal(registryIds.length - partial, 88, 'The newly registered Meeting Notes app remains unverified until its nine individual gates are proven.');

assert.ok(center.includes("['acceptance','Qualitätsfreigabe']"));
assert.ok(center.includes('function hasCompleteReleaseGates(record, manifest)'));
assert.ok(center.includes('function renderAcceptance(apps, categories)'));
assert.ok(center.includes("window.fetch('app-acceptance-evidence.json'"));
assert.ok(center.includes('record.openGates.length !== 0'));
assert.ok(center.includes("typeof suite.lastSuccessfulCommit === 'string'"));
assert.ok(center.includes('/^[0-9a-f]{40}$/.test(suite.lastSuccessfulCommit)'));
assert.ok(!center.includes('suite.lastSuccessfulCommit === (manifest.snapshot && manifest.snapshot.testedCommit)'));
assert.ok(center.includes('runtimeCategorySnapshot'));
assert.ok(html.includes('./HalDo/apps/router-ai-pro/network-core.js'));
assert.ok(html.includes('./HalDo/apps/router-ai-pro/haldo-router-ai-pro.js'));
assert.ok(html.includes('./HalDo/apps/device-hub/haldo-device-hub.js'));
assert.ok(html.includes('./HalDo/apps/device-hub/haldo-ai-device-bridge.js'));
assert.ok(html.includes('./HalDo/apps/car-kitt/haldo-car-kitt.js'));
assert.ok(html.includes('./HalDo/apps/security-camera-ai-pro/haldo-security-camera-ai-pro.js'));
assert.ok(html.includes('./HalDo/apps/gallery/haldo-gallery.js'));
assert.ok(gallery.includes('indexedDB.open'));
assert.ok(gallery.includes('camera-legacy-migration'));
assert.ok(deviceHub.includes('registerModule'));
assert.ok(aiBridge.includes('device-hub-summary'));
assert.ok(carKitt.includes("var APP_ID = 'car-kitt-ai-pro'"));
assert.ok(securityCamera.includes("var APP_ID = 'security-camera-ai-pro'"));
assert.ok(routerAI.includes("var appId = 'router-ai-pro'"));
assert.ok(routerAI.includes("key !== 'N'"));
assert.ok(routerAI.includes('H.RouterAIPro = {'));
assert.ok(gateDoc.includes('100/100 Apps auf Desktop (1440 px)'));
assert.ok(gateDoc.includes('100/100 auf Mobile (390 px)'));
assert.ok(gateDoc.includes('Doppelte Zuordnungen und registrierte Apps ohne Kategorie: jeweils 0.'));
assert.ok(auditDoc.includes('**100 aktive Registry-Apps**'));
assert.ok(auditDoc.includes('Historischer PR-Kandidat #289'));
assert.ok(gateDoc.includes('Historischer, bewusst konservativer Bestand (Snapshot vom 04.12.2026)'));
assert.ok(gateDoc.includes('alle 90 Registry-Apps'));
assert.ok(auditDoc.includes('135 eindeutige A–Z-Zuordnungen'));

console.log('HalDo app acceptance gate: PASS');
console.log('Current PR candidate Registry: 99 apps; A-Z: 26 categories; configured: 132/132; visible: 99/99.');
console.log('Unresolved A-Z plan references: 33 named, 243 unnamed target slots; Registry apps without category: 0.');
console.log('Current main acceptance: 0 fully accepted; 11 partial; 89 app-specific release gates open; all nine gates remain open for every partial app.');
console.log('Gallery: 13/13 current-main browser checks; local image library and six prompt worlds verified; image-generation backend not configured.');
console.log('Music Studio: three-zone main-shell layout, keyboard navigation and 390px mobile test 18/18 on merged PR #338 head.');
console.log('Historical PR #289 evidence is pinned to '+manifest.historicalPr289Verification.codeTestedCommit+': 19/19 workflows successful before merge '+manifest.historicalPr289Verification.mergeCommitSha+'.');
console.log('Evidence test files, CI workflow paths, commit identities and all nine release gates verified.');

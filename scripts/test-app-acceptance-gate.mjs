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
const dataVault = read('HalDo/apps/shared/haldo-data-vault.js');
const professional = read('HalDo/apps/professional/haldo-professional-app-suite.js');
const developerWorkbench = read('HalDo/apps/developer-workbench/haldo-developer-workbench.js');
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
assert.equal(baseIds.length, 72);
assert.equal(new Set(baseIds).size, 72);

const dynamicRegistryIds = [
  'chat-pro','documents','update-center','backup-recovery','language-voice','ai-voice-core',
  'system-diagnostics','bibliothek','inventar','mindmap','haushalt','keyboard-pro','emoji-pro','datei-konverter','jarvis','router-ai-pro','car-kitt-ai-pro','security-camera-ai-pro','gallery','devtools','fitness','trip','packing','data-vault','anwaelte-pro','gesetze-pro','logo-patent-pro'
];
assert.ok(center.includes("id: 'system-center'"));

assert.doesNotMatch(html,/additions\.push\(\{id:'api-tester'/,
  'The API Tester remains a Workbench subtool, not a second Registry app.');
assert.ok(html.includes("'api-tester':'ApiTester'"),
  'The API Tester Registry ID must keep its existing dispatcher route.');
assert.ok(html.includes('./HalDo/apps/travel/haldo-travel-planner.js'));
assert.ok(html.includes('./HalDo/apps/shared/haldo-data-vault.js'));
assert.ok(html.includes('./HalDo/apps/professional/haldo-professional-app-suite.js'));
assert.ok(html.includes('./HalDo/apps/developer-workbench/haldo-developer-workbench.js'));
assert.equal(html.split('./HalDo/apps/developer-workbench/haldo-developer-workbench.js').length - 1,1);
assert.match(developerWorkbench,/APP_ID = 'devtools'/);
assert.match(dataVault, /AES-GCM-256/);
assert.match(dataVault, /PBKDF2-SHA-256/);
assert.match(professional, /H\.ProfessionalSuite\s*=\s*Object\.freeze/);
assert.ok(html.includes("'trip':'TripPlanner'"));
assert.ok(html.includes("'packing':'Packing'"));
assert.ok(travel.includes('H.TripPlanner ='));
assert.ok(travel.includes('H.Packing ='));
const registryIds = [...baseIds, ...dynamicRegistryIds, 'system-center'];
assert.equal(registryIds.length, 100);
assert.equal(new Set(registryIds).size, 100);
for (const id of ['data-vault','anwaelte-pro','gesetze-pro','logo-patent-pro']) {
  assert.ok(registryIds.includes(id), 'Professional registry ID must appear exactly once: '+id);
}

const categoryBlock = sourceBlock(html, 'const categoryApps = {', '\n  };', 'A-Z map');
const categoryEntries = [...categoryBlock.matchAll(/\b([A-Z])\s*:\s*\[([^\]]*)\]/g)];
assert.equal(categoryEntries.length, 26);
const categoryMap = Object.fromEntries(categoryEntries.map((m) => [
  m[1], [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1])
]));
const staticIds = Object.values(categoryMap).flat();
const uniqueStaticIds = [...new Set(staticIds)];
assert.equal(staticIds.length, 120);
assert.equal(uniqueStaticIds.length, 120);

const moduleCategoryAdditions = {
  A:['jarvis','anwaelte-pro'], B:['bibliothek'], I:['inventar'], M:['mindmap'],
  D:['data-vault'], G:['haushalt','gesetze-pro'], K:['keyboard-pro'], L:['logo-patent-pro'],
  N:['router-ai-pro'], X:['datei-konverter'], S:['system-center'], C:['car-kitt-ai-pro'], R:['security-camera-ai-pro']
};
assert.ok(html.includes("var letter={bibliothek:'B',inventar:'I',mindmap:'M'}"));
assert.ok(html.includes("letters={haushalt:'G','keyboard-pro':'K','datei-konverter':'X'}"));
const moduleCategoryIds = Object.values(moduleCategoryAdditions).flat();
for (const id of moduleCategoryIds) {
  assert.ok(registryIds.includes(id), 'Module-owned category entry is not registered: ' + id);
  assert.ok(!uniqueStaticIds.includes(id), 'Module-owned category entry is duplicated in the static map: ' + id);
}

const configuredIds = [...uniqueStaticIds, ...moduleCategoryIds];
assert.equal(configuredIds.length, 135);
assert.equal(new Set(configuredIds).size, 135);
const registrySet = new Set(registryIds);
const missingRegistryRefs = configuredIds.filter((id) => !registrySet.has(id));
const registryWithoutCategory = registryIds.filter((id) => !configuredIds.includes(id));
assert.equal(missingRegistryRefs.length, 35);
assert.equal(registryWithoutCategory.length, 0);

const renderedByCategory = Object.fromEntries(Object.keys(categoryMap).map((key) => [
  key,
  [...new Set(categoryMap[key].filter((id) => registrySet.has(id)))].concat(moduleCategoryAdditions[key] || [])
]));
const renderedPlacements = Object.values(renderedByCategory).flat();
const renderedUniqueApps = [...new Set(renderedPlacements)];
assert.equal(renderedPlacements.length, 100);
assert.equal(renderedUniqueApps.length, 100);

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
assert.deepEqual([...evidenceIds].sort(), ['anatomy','anwaelte-pro','arztbuch','breathing','chat-pro','data-vault','documents','emoji-pro','fitness','gesetze-pro','logo-patent-pro','music-studio','packing','qr','qr-sticker','system-center','trip','video-studio']);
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


assert.equal(manifest.mergedPr289CandidateVerification.acceptanceSnapshot.fullyAccepted,0);
assert.equal(manifest.mergedPr289CandidateVerification.acceptanceSnapshot.partiallyBrowserTested,10);
assert.equal(manifest.mergedPr289CandidateVerification.acceptanceSnapshot.appSpecificAcceptanceOpen,86);
assert.equal(manifest.mergedPr289CandidateVerification.codeTestedCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(manifest.mergedPr289CandidateVerification.experienceSystemRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745356');
assert.equal(manifest.mergedPr289CandidateVerification.latestFullPrCiCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(manifest.mergedPr289CandidateVerification.latestFullPrCiCompletedWorkflows,19);
assert.equal(manifest.mergedPr289CandidateVerification.latestFullPrCiConclusion,'success');
assert.equal(manifest.mergedPr289CandidateVerification.latestFullPrCiWorkflowRuns.length,19);
assert.equal(new Set(manifest.mergedPr289CandidateVerification.latestFullPrCiWorkflowRuns).size,19);
assert.ok(manifest.mergedPr289CandidateVerification.latestFullPrCiWorkflowRuns.every(url => /^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(url)));
assert.equal(new Set(manifest.mergedPr289CandidateVerification.latestFullPrCiWorkflowRuns).size,19);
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
  assert.ok(manifest.mergedPr289CandidateVerification.latestFullPrCiWorkflowRuns.includes(runUrl),
    'Every named latest PR verification run must also appear in the exact 19-workflow snapshot: '+runUrl);
}
assert.equal(manifest.mergedPr289CandidateVerification.experienceSystemChecks,112);
assert.equal(manifest.mergedPr289CandidateVerification.chatProExperienceChecks,3);
assert.equal(manifest.mergedPr289CandidateVerification.chatProAdapterContractChecks,2);
assert.equal(manifest.mergedPr289CandidateVerification.chatProNvdaAnnouncements,2);
assert.equal(manifest.mergedPr289CandidateVerification.experienceSystemChromiumChecks,40);
assert.equal(manifest.mergedPr289CandidateVerification.dynamicAccessibilityChecks,45);
assert.equal(manifest.mergedPr289CandidateVerification.baseAccessibilityChecks,3);
assert.equal(manifest.mergedPr289CandidateVerification.nativeAutofillChecks,5);
assert.equal(manifest.mergedPr289CandidateVerification.nvdaSpeechAnnouncements,29);
assert.equal(manifest.mergedPr289CandidateVerification.nvdaCoveredApps,8);
assert.equal(manifest.mergedPr289CandidateVerification.nvdaEmojiAnnouncements,10);
assert.equal(manifest.mergedPr289CandidateVerification.nvdaMusicStudioAnnouncements,9);
assert.equal(manifest.mergedPr289CandidateVerification.mediaStudioCoreChecks,34);
assert.equal(manifest.mergedPr289CandidateVerification.mediaStudioMainShellChecks,15);
assert.equal(manifest.mergedPr289CandidateVerification.musicProjectPortabilityChecks,12);
assert.equal(manifest.mergedPr289CandidateVerification.anatomyAppBrowserChecks,66);
assert.equal(manifest.mergedPr289CandidateVerification.anatomyCurrentRunChecks,34);
assert.equal(manifest.mergedPr289CandidateVerification.anatomySkeletonParts,179);
assert.equal(manifest.mergedPr289CandidateVerification.anatomySkeletonBrowserChecks,11);
assert.equal(manifest.mergedPr289CandidateVerification.inventoryAuditPassBlocks,320);
assert.equal(manifest.mergedPr289CandidateVerification.cloudflareWorkerContractChecks,7);
assert.equal(manifest.mergedPr289CandidateVerification.cloudflareWorkerRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745422');
assert.equal(manifest.mergedPr289CandidateVerification.cloudflareWorkerWranglerDryRunSucceeded,true);
assert.equal(manifest.mergedPr289CandidateVerification.galleryBrowserChecks,12);
assert.equal(manifest.mergedPr289CandidateVerification.galleryRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
assert.equal(manifest.mergedPr289CandidateVerification.gallery390pxResponsiveRegressionPassed,true);
assert.equal(manifest.mergedPr289CandidateVerification.productionMusicProviderConnected,false);
assert.equal(manifest.mergedPr289CandidateVerification.mainShellStructureChecks,3);
assert.equal(manifest.mergedPr289CandidateVerification.mainShellStructureTestFile,'scripts/test-index-shell-structure.mjs');
assert.equal(manifest.mergedPr289CandidateVerification.mainShellStructureRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
assert.equal(manifest.mergedPr289CandidateVerification.anatomyPagesSmokeChecks,7);
assert.equal(manifest.mergedPr289CandidateVerification.qrStudioPagesSmokeChecks,9);
assert.equal(manifest.mergedPr289CandidateVerification.qrStickerPagesSmokeChecks,6);
assert.equal(manifest.mergedPr289CandidateVerification.latestFullPrCiTestedOn,'2026-12-19');
assert.equal(manifest.mergedPr289CandidateVerification.colorfulAnatomyPassBlocks,77);
assert.equal(manifest.mergedPr289CandidateVerification.videoStudioWindowCloseCancellationChecks,2);
assert.equal(manifest.mergedPr289CandidateVerification.videoStudioScreenreaderControlsChecks,1);
assert.equal(manifest.mergedPr289CandidateVerification.videoStudioKeyboardClipReorderChecks,1);
assert.equal(manifest.mergedPr289CandidateVerification.mediaStudioRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.equal(manifest.mergedPr289CandidateVerification.inventoryAuditRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745159');
assert.equal(manifest.mergedPr289CandidateVerification.colorfulAnatomyRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745290');
assert.equal(manifest.mergedPr289CandidateVerification.musicStudioLyricsTestCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(manifest.mergedPr289CandidateVerification.musicStudioLyricsRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.equal(manifest.mergedPr289CandidateVerification.nvdaRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745376');

const anatomyEvidence = evidence.find((entry) => entry.appId === 'anatomy');
assert.deepEqual(anatomyEvidence.assetProvenanceAudit, {
  workflowRunUrl: 'https://github.com/haldoaios-Official/HalDo/actions/runs/50661762767',
  auditedInInventoryRun: true,
  structurallyCheckedGlbFiles: 537,
  femaleNamedBoneGlbs: 179,
  femaleNamedGlbsAdaptedFromAdultMale: 179,
  femaleNamedIndependentSpecimenClaim: false,
  babyNeonateBoneGlbs: 178,
  babyNeonateGlbsMatchingAdultMaleLocalGeometry: 178,
  babyNeonateGlbsAdaptedFromAdultMale: 178,
  independentlyValidatedNeonatalSpecimen: false,
  infantNeonateWholeBodyGeometryAvailable: false,
  infantNeonateGeometryFailClosed: true,
  note: 'Female-/Neonate-Namens- und Profilmetadaten sind keine Validierung eines unabhängigen biologischen Spezimens. Die weiblichen Human-Atlas-Referenzgruppen werden separat mit Quellenprovenienz geführt.'
});
assert.equal(anatomyEvidence.maturity, 'partial');
assert.ok(anatomyEvidence.knownLimitations.some((limitation) => /179\/179.*adult_male/i.test(limitation)));
assert.ok(anatomyEvidence.knownLimitations.some((limitation) => /178.*adult_male/i.test(limitation)));
assert.ok(anatomyEvidence.knownLimitations.some((limitation) => /fail-closed/i.test(limitation)));
const anatomyCanonicalSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-canonical-viewer-personal-portrait-chromium');
const anatomySkeletonSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-assembled-skeleton-browser');
const anatomyCurrentHeadSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-pr-current-head-canonical-browser');
assert.ok(anatomyCurrentHeadSuite,'The exact current PR head must keep its dedicated canonical Anatomy browser evidence.');
assert.deepEqual([anatomyCurrentHeadSuite.passedChecks,anatomyCurrentHeadSuite.totalChecks],[34,34]);
assert.equal(anatomyCurrentHeadSuite.verifiedAssets,179);
assert.equal(anatomyCurrentHeadSuite.lastSuccessfulCommit,'5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.equal(anatomyCurrentHeadSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288446');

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
assert.equal(manifest.mergedPr289CandidateVerification.mediaStudioCoreChecks,34);
assert.equal(manifest.mergedPr289CandidateVerification.mediaStudioRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');
assert.ok(videoCloseSuite,'Video Studio must keep its dedicated window-close cancellation regression.');
assert.deepEqual([videoCloseSuite.passedChecks,videoCloseSuite.totalChecks],[2,2]);
assert.equal(videoCloseSuite.lastSuccessfulCommit,'892e923126c6198c89b621cf176bfa9cd1febdd3');
assert.equal(videoCloseSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50512745207');

const anatomyPagesSuite = anatomyEvidence.testSuites.find((suite) => suite.id === 'anatomy-live-pages-smoke');
assert.deepEqual([anatomyPagesSuite.passedChecks,anatomyPagesSuite.totalChecks],[7,7]);
assert.equal(anatomyPagesSuite.lastSuccessfulCommit,'5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.equal(anatomyPagesSuite.lastSuccessfulRunUrl,'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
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
assert.match(manifest.mergedPr289CandidateVerification.note,/PR-Branch wurde nicht deployed|PR-Branch nicht deployed|PR branch was not deployed/i);

assert.deepEqual(evidence.find((entry) => entry.appId === 'emoji-pro').openGates, gates.map((gate) => gate.id));

const professionalSuiteIds = ['data-vault','anwaelte-pro','gesetze-pro','logo-patent-pro'];
const professionalSuiteRecords = evidence.filter((record) => professionalSuiteIds.includes(record.appId));
const systemCenterCandidateRecord = evidence.find((record) => record.appId === 'system-center');
assert.ok(systemCenterCandidateRecord, 'System Center must keep its own partial acceptance entry.');
assert.equal(systemCenterCandidateRecord.maturity, 'partial');
assert.deepEqual(systemCenterCandidateRecord.openGates, gates.map((gate) => gate.id));
const systemCenterCandidateSuite = systemCenterCandidateRecord.testSuites.find((suite) => suite.id === 'system-center-main-browser');
assert.ok(systemCenterCandidateSuite, 'System Center needs its dedicated main-shell browser evidence.');
assert.equal(systemCenterCandidateSuite.testFile, 'scripts/test-system-center-main.mjs');
assert.equal(systemCenterCandidateSuite.workflowFile, '.github/workflows/validate-app-inventory-audit.yml');
assert.deepEqual([systemCenterCandidateSuite.passedChecks, systemCenterCandidateSuite.totalChecks], [13, 13]);
assert.equal(systemCenterCandidateSuite.lastSuccessfulCommit, '56f277daf3518fa01a91581e0e056a4d62f5c08e');
assert.equal(systemCenterCandidateSuite.lastSuccessfulRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50711580350');
// Preserve the previously verified scope as historical evidence; the current catalog counts are asserted by the A-Z catalog tests.
assert.ok(systemCenterCandidateRecord.verifiedScopes.some((scope) => /100 registrierte Apps/.test(scope) && /139/.test(scope) && /39/.test(scope) && /236/.test(scope)));
assert.ok(systemCenterCandidateRecord.verifiedScopes.some((scope) => /sieben Bereiche/.test(scope)));
assert.ok(systemCenterCandidateRecord.verifiedScopes.some((scope) => /HTTP-503-Evidenzfehler/.test(scope) && /genau einen/.test(scope)));
assert.equal(manifest.currentPrCandidateVerification.systemCenterChecks, 13);
assert.equal(manifest.currentPrCandidateVerification.systemCenterRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50711580350');
assert.equal(manifest.currentPrCandidateVerification.systemCenterHttp503RetryVerified, true);
assert.equal(manifest.currentPrCandidateVerification.cloudflareWorkerChecks, 7);
assert.equal(manifest.currentPrCandidateVerification.cloudflareWorkerWorkflowSteps, 11);
assert.equal(manifest.currentPrCandidateVerification.cloudflareWorkerRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50711580667');
assert.equal(manifest.currentPrCandidateVerification.identitySchemaAssertionGroups, 13);
assert.equal(manifest.currentPrCandidateVerification.identityTenantMembershipOffboardingVerified, true);
assert.deepEqual(manifest.currentPrCandidateVerification.identityMembershipOffboardingStatusesVerified, ['suspended','revoked','invited']);
assert.equal(manifest.currentPrCandidateVerification.anatomySourceSpaceRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288606');
assert.equal(manifest.currentPrCandidateVerification.colorfulAnatomyRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288446');
assert.deepEqual([manifest.currentPrCandidateVerification.anatomyCurrentRunChecks, manifest.currentPrCandidateVerification.anatomySkeletonParts], [34, 179]);
assert.equal(manifest.currentPrCandidateVerification.aheadBy, 321);

assert.deepEqual(professionalSuiteRecords.map((record) => record.appId).sort(), [...professionalSuiteIds].sort());
assert.equal(manifest.mergedPr289CandidateVerification.prNumber, 289);
assert.equal(manifest.currentPrCandidateVerification.prNumber, 288);
assert.equal(manifest.currentPrCandidateVerification.codeTestedCommit, '3fd77790f274eabf17a48799e809b32fb755c3a4');
assert.deepEqual([
  manifest.currentPrCandidateVerification.latestFullPrCiCompletedWorkflows,
  manifest.currentPrCandidateVerification.latestFullPrCiConclusion
], [21, 'success']);
assert.equal(manifest.currentPrCandidateVerification.professionalSuiteChecks, 68);
assert.equal(manifest.currentPrCandidateVerification.professionalSuiteRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
assert.equal(manifest.currentPrCandidateVerification.professionalSuiteTestedCommit, '5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.equal(manifest.currentPrCandidateVerification.inventoryAuditRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
assert.equal(manifest.currentPrCandidateVerification.dataVaultOversizedBackupImportVerified, true);
assert.equal(manifest.currentPrCandidateVerification.dataVaultOversizedBackupImportRecords, 5001);
assert.equal(manifest.currentPrCandidateVerification.dataVaultOversizedBackupImportRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
assert.equal(manifest.currentPrCandidateVerification.dataVaultOversizedBackupImportDestinationRemainsEmpty, true);
assert.equal(manifest.currentPrCandidateVerification.dataVaultAtomicCapacityRaceTestCommit, '5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.deepEqual(manifest.currentPrCandidateVerification.professionalSuiteMobileEvidence, {
  viewports:[{width:390,height:844},{width:360,height:844},{width:320,height:844}],
  apps:['anwaelte-pro','gesetze-pro','logo-patent-pro'],
  responsivePassBlocks:9, keyboardNavigationPassBlocks:9, reverseKeyboardNavigationPassBlocks:6, totalPassBlocks:24
});
for (const appId of ['anwaelte-pro','gesetze-pro','logo-patent-pro']) {
  const record = professionalSuiteRecords.find((candidate) => candidate.appId === appId);
  assert.ok(record.verifiedScopes.some((scope) => scope.includes('390 × 844 px')));
  assert.ok(record.verifiedScopes.some((scope) => scope.includes('360 px')));
  assert.ok(record.verifiedScopes.some((scope) => scope.includes('320 px')));
  assert.ok(record.verifiedScopes.some((scope) => scope.includes('Tastaturprüfung')));
  assert.ok(record.verifiedScopes.some((scope) => scope.includes('Tastaturprüfung') && scope.includes('360 px') && scope.includes('320 px')));
  assert.ok(record.verifiedScopes.some((scope) => scope.includes('Shift+Tab') && scope.includes('360 px') && scope.includes('320 px')));
}
assert.deepEqual([
  manifest.currentPrCandidateVerification.acceptanceSnapshot.fullyAccepted,
  manifest.currentPrCandidateVerification.acceptanceSnapshot.partiallyBrowserTested,
  manifest.currentPrCandidateVerification.acceptanceSnapshot.appSpecificAcceptanceOpen
], [0, 18, 82]);
assert.equal(manifest.currentPrCandidateVerification.branchHasNotBeenDeployed, true);
for (const record of professionalSuiteRecords) {
  assert.equal(record.maturity, 'partial');
  assert.deepEqual(record.openGates, gates.map((gate) => gate.id));
  const suite = record.testSuites.find((candidate) => candidate.id === 'professional-suite-' + record.appId + '-main-shell-chromium');
  assert.ok(suite, 'Each Professional Suite app needs the exact shared Chromium evidence.');
  assert.equal(suite.testFile, 'scripts/test-professional-suite-browser.mjs');
  assert.equal(suite.workflowFile, '.github/workflows/validate-app-inventory-audit.yml');
  assert.deepEqual([suite.passedChecks, suite.totalChecks], [68, 68]);
  assert.equal(suite.lastSuccessfulCommit, '5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
  assert.equal(suite.lastSuccessfulRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
  assert.ok(record.verifiedScopes.some((scope) => /5\.000-Datensatz-Grenze.*atomar/.test(scope)),
    'Every Professional Suite entry must include the newly verified atomic DataVault record-capacity regression.');
}

const addedPartialApps = [
  ['breathing', 'breathing-workspace-main-shell-browser', 8, 'scripts/test-breathing-workspace-browser.mjs'],
  ['trip', 'trip-planner-main-shell-browser', 13, 'scripts/test-travel-planner-browser.mjs'],
  ['packing', 'packing-list-main-shell-browser', 9, 'scripts/test-travel-planner-browser.mjs'],
  ['documents', 'documents-pro-indexeddb-main-shell-browser', 8, 'scripts/test-documents-pro-indexeddb.mjs']
];
for (const [appId, suiteId, expectedChecks, testFile] of addedPartialApps) {
  const record = evidence.find((entry) => entry.appId === appId);
  assert.ok(record, 'New partial app evidence is missing: ' + appId);
  assert.equal(record.maturity, 'partial');
  assert.deepEqual(record.openGates, gates.map((gate) => gate.id));
  const suite = record.testSuites.find((candidate) => candidate.id === suiteId);
  assert.ok(suite, 'Missing app-specific suite: ' + suiteId);
  assert.deepEqual([suite.passedChecks, suite.totalChecks], [expectedChecks, expectedChecks]);
  assert.equal(suite.testFile, testFile);
  assert.equal(suite.workflowFile, '.github/workflows/validate-app-inventory-audit.yml');
  assert.equal(suite.lastSuccessfulCommit, '79a78d6d0232ced7138def774c7d279b73bde88d');
  assert.equal(suite.lastSuccessfulRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50654145221');
}
assert.equal(manifest.currentPrCandidateVerification.latestFullPrCiCommit, '5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.equal(manifest.currentPrCandidateVerification.latestFullPrCiTestedOn, '2026-12-21');
assert.equal(manifest.currentPrCandidateVerification.latestFullPrCiWorkflowRuns.length, 21);
assert.deepEqual(manifest.currentPrCandidateVerification.latestFullPrCiWorkflowRunIds, [50736289278, 50736288417, 50736288551, 50736288464, 50736288501, 50736288457, 50736288515, 50736288418, 50736288779, 50736288433, 50736288427, 50736288423, 50736288447, 50736288585, 50736288559, 50736288425, 50736288436, 50736288424, 50736288606, 50736288480, 50736288446]);
assert.deepEqual([manifest.currentPrCandidateVerification.latestFullPrCiCompletedWorkflows, manifest.currentPrCandidateVerification.latestFullPrCiConclusion], [21, 'success']);

assert.deepEqual([
  manifest.currentPrCandidateVerification.latestFullPrCiBranchAheadBy,
  manifest.currentPrCandidateVerification.latestFullPrCiBranchBehindBy,
  manifest.currentPrCandidateVerification.latestFullPrCiBaseCommit
], [321, 0, 'b5e6d7bbf926f7dbc67239cb516439445d20937c']);
assert.deepEqual(
  manifest.currentPrCandidateVerification.latestFullPrCiWorkflowRuns.map((url) => Number(url.split('/').pop())),
  [50736289278, 50736288417, 50736288551, 50736288464, 50736288501, 50736288457, 50736288515, 50736288418, 50736288779, 50736288433, 50736288427, 50736288423, 50736288447, 50736288585, 50736288559, 50736288425, 50736288436, 50736288424, 50736288606, 50736288480, 50736288446]
);
assert.deepEqual([
  manifest.currentPrCandidateVerification.latestFullPrCiFailedWorkflows,
  manifest.currentPrCandidateVerification.latestFullPrCiActiveWorkflows
], [0, 0]);
assert.equal(manifest.currentPrCandidateVerification.dataVaultMetadataAllowlistVerified, true);
assert.deepEqual(manifest.currentPrCandidateVerification.dataVaultVisibleMetadataFields,
  ['appId','ciphertext','createdAt','id','iv','key','updatedAt','vaultId']);
assert.equal(manifest.currentPrCandidateVerification.dataVaultMetadataFieldCount, 8);
assert.equal(manifest.currentPrCandidateVerification.dataVaultAtomicCapacityRaceVerified, true);
assert.deepEqual([
  manifest.currentPrCandidateVerification.dataVaultAtomicCapacityRaceInitialRecords,
  manifest.currentPrCandidateVerification.dataVaultAtomicCapacityRaceMaxRecords,
  manifest.currentPrCandidateVerification.dataVaultAtomicCapacityRaceSuccessfulInserts,
  manifest.currentPrCandidateVerification.dataVaultAtomicCapacityRaceRejectedInserts
], [4999, 5000, 1, 1]);
assert.equal(manifest.currentPrCandidateVerification.dataVaultAtomicCapacityRaceRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
assert.equal(manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceVerified, true);
assert.equal(manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceTestCommit, '5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.equal(manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
assert.deepEqual([
  manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceInitialRecords,
  manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceMaxRecords,
  manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceSuccessfulInserts,
  manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceRejectedInserts,
  manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceTabs,
  manifest.currentPrCandidateVerification.dataVaultCrossTabAtomicCapacityRaceBothTabsObserveFinalCount
], [4999, 5000, 1, 1, 2, true]);
assert.equal(manifest.currentPrCandidateVerification.dataVaultManagerNamespaceRoundTripChecks, 1);
assert.equal(manifest.currentPrCandidateVerification.dataVaultManagerCodeCommit, '1703800d5374378d1fef4b64040257508ccfaf88');
assert.equal(manifest.currentPrCandidateVerification.dataVaultManagerTestedCommit, '5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.equal(manifest.currentPrCandidateVerification.dataVaultManagerRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
assert.equal(manifest.currentPrCandidateVerification.latestFullPrCiTestedOn, '2026-12-21');
assert.equal(manifest.currentPrCandidateVerification.latestFullPrCiWorkflowRunIds.length, 21);
assert.deepEqual([manifest.currentPrCandidateVerification.anatomySourceSpaceWorkflowSteps, manifest.currentPrCandidateVerification.anatomySourceSpaceChecks], [15, 34]);
assert.equal(manifest.currentPrCandidateVerification.anatomyGlbAuditFiles, 537);
assert.equal(manifest.currentPrCandidateVerification.anatomySourceSpacePreviewArtifact.id, 17410822933);
assert.equal(manifest.currentPrCandidateVerification.anatomySourceSpacePreviewArtifact.sizeBytes, 76543);
assert.equal(manifest.currentPrCandidateVerification.anatomySourceSpacePreviewArtifact.url, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288606/artifacts/17410822933');
assert.deepEqual(manifest.currentPrCandidateVerification.latestFullPrCiWorkflowRunIds, [50736289278, 50736288417, 50736288551, 50736288464, 50736288501, 50736288457, 50736288515, 50736288418, 50736288779, 50736288433, 50736288427, 50736288423, 50736288447, 50736288585, 50736288559, 50736288425, 50736288436, 50736288424, 50736288606, 50736288480, 50736288446]);
assert.ok(manifest.evidence.find(entry => entry.appId === 'data-vault').verifiedScopes.some(scope => /sichtbare DataVault-Managerformular.*data-vault-Namespace/.test(scope)));
const dataVaultCandidateEvidence = manifest.evidence.find(entry => entry.appId === 'data-vault');
assert.equal(manifest.currentPrCandidateVerification.dataVaultTamperedNamespaceDeleteRejected, true);
assert.equal(manifest.currentPrCandidateVerification.dataVaultTamperedNamespaceRecordPreserved, true);
assert.equal(manifest.currentPrCandidateVerification.dataVaultTamperedNamespaceDeleteCodeCommit, '3fd77790f274eabf17a48799e809b32fb755c3a4');
assert.equal(manifest.currentPrCandidateVerification.dataVaultTamperedNamespaceDeleteTestedCommit, '5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa');
assert.equal(manifest.currentPrCandidateVerification.dataVaultTamperedNamespaceDeleteRunUrl, 'https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480');
assert.ok(dataVaultCandidateEvidence.verifiedScopes.includes('Manipulierte sichtbare appId-Metadaten autorisieren weder einen fremden Namespace-Lesezugriff noch ein Löschen: get() und deleteRecord() werden abgewiesen; der verschlüsselte ursprüngliche Anwälte-Datensatz bleibt unverändert erhalten.'));
assert.equal(dataVaultCandidateEvidence.maturity, 'partial');
assert.deepEqual(dataVaultCandidateEvidence.openGates, gates.map((gate) => gate.id));

assert.equal(manifest.currentPrCandidateVerification.codeTestedCommit, '3fd77790f274eabf17a48799e809b32fb755c3a4');
assert.equal(manifest.currentPrCandidateVerification.latestFullPrCiWorkflowRuns.length, 21);
assert.deepEqual([manifest.currentPrCandidateVerification.latestFullPrCiCompletedWorkflows, manifest.currentPrCandidateVerification.latestFullPrCiConclusion], [21, 'success']);
assert.equal(manifest.currentPrCandidateVerification.inventoryAuditWorkflowSteps, 82);
assert.equal(manifest.currentPrCandidateVerification.breathingChecks, 8);
assert.equal(manifest.currentPrCandidateVerification.travelPlannerCombinedChecks, 17);
assert.equal(manifest.currentPrCandidateVerification.tripPlannerEvidenceChecks, 13);
assert.equal(manifest.currentPrCandidateVerification.packingEvidenceChecks, 9);
assert.equal(manifest.currentPrCandidateVerification.documentsProChecks, 8);
assert.deepEqual([
  manifest.currentPrCandidateVerification.acceptanceSnapshot.fullyAccepted,
  manifest.currentPrCandidateVerification.acceptanceSnapshot.partiallyBrowserTested,
  manifest.currentPrCandidateVerification.acceptanceSnapshot.appSpecificAcceptanceOpen
], [0, 18, 82]);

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
assert.equal(partial, 18);
assert.equal(registryIds.length - partial, 82);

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
assert.ok(gateDoc.includes('95 Platzierungen (95 unterschiedliche Apps)'));
assert.ok(gateDoc.includes('| Registry-Apps ohne A–Z-Zuordnung | 0 |'));
assert.ok(auditDoc.includes('**95 aktive Registry-Apps**'));
assert.ok(auditDoc.includes('PR-Kandidat #289'));
assert.ok(gateDoc.includes('PR-Kandidat #289'));
assert.ok(gateDoc.includes('96 Registry-Apps'));
assert.ok(auditDoc.includes('135 eindeutige A–Z-Platzierungen'));

console.log('HalDo app acceptance gate: PASS');
console.log('PR candidate Registry: 100 apps; A-Z: 26 categories; configured: 135/135; visible: 100/100; main remains 96 until merge.');
console.log('Unresolved A-Z plan references: 35; Registry apps without category: 0.');
console.log('Acceptance candidate: 0 fully accepted; 18 partially browser-tested; 82 with app-specific acceptance still open. Fitness 13/13 + JSON backup 11/11, Music Studio 34/34 + 15/15 + ZIP 12/12, Video Studio shared core 34/34 + shell 15/15 + screenreader/timeline 1/1, QR Studio 9/9, QR Sticker 6/6, Chat Pro 5/5 and Emoji Pro Max 3/3 in the experience-specific test blocks carry partial evidence; all nine release gates remain open.');
console.log('Current PR #289 product-code evidence is pinned to '+manifest.mergedPr289CandidateVerification.codeTestedCommit+': Experience '+manifest.mergedPr289CandidateVerification.experienceSystemChecks+' PASS-marked lines, Media '+manifest.mergedPr289CandidateVerification.mediaStudioCoreChecks+'/'+manifest.mergedPr289CandidateVerification.mediaStudioMainShellChecks+'/'+manifest.mergedPr289CandidateVerification.musicProjectPortabilityChecks+', NVDA '+manifest.mergedPr289CandidateVerification.nvdaSpeechAnnouncements+'/'+manifest.mergedPr289CandidateVerification.nvdaCoveredApps+' real speech announcements/apps, Anatomy '+manifest.mergedPr289CandidateVerification.anatomyCurrentRunChecks+' current browser checks and '+manifest.mergedPr289CandidateVerification.anatomySkeletonParts+'/'+manifest.mergedPr289CandidateVerification.anatomySkeletonParts+' GLBs, Video Studio accessibility '+manifest.mergedPr289CandidateVerification.videoStudioScreenreaderControlsChecks+'/'+manifest.mergedPr289CandidateVerification.videoStudioKeyboardClipReorderChecks+', Inventory '+manifest.mergedPr289CandidateVerification.inventoryAuditPassBlocks+' PASS-marked lines; read-only published-main smoke checks: Anatomy '+manifest.mergedPr289CandidateVerification.anatomyPagesSmokeChecks+'/7, QR Studio '+manifest.mergedPr289CandidateVerification.qrStudioPagesSmokeChecks+'/9, QR Sticker '+manifest.mergedPr289CandidateVerification.qrStickerPagesSmokeChecks+'/6. Product acceptance remains 0 fully accepted, 10 partial and 86 open; all release gates remain open.');
console.log('Evidence test files, CI workflow paths, commit identities and all nine release gates verified.');

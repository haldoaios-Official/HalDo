import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const roadmap = JSON.parse(read('haldo-product-roadmap.json'));
const html = read('index.html');
const center = read('js/haldo-system-center.js');
const masterplan = read('HALDO_MASTERPLAN.md');
const productPlan = read('docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md');
const arztbuchPlan = read('docs/ARZTBUCH_MASTERKATALOG_A-Z.md');
const gapAnalysis = read('docs/HALDO_CORE_APPS_GAP_ANALYSIS.md');

assert.equal(roadmap.schemaVersion, 1, 'Product roadmap schema must be version 1');
assert.equal(roadmap.product, 'HalDo AI OS Pro Max');
assert.ok(Array.isArray(roadmap.entries) && roadmap.entries.length === 12,
  'The roadmap must contain the 12 reviewed core-app and shared-feature records.');
assert.equal(new Set(roadmap.entries.map((entry) => entry.id)).size, roadmap.entries.length,
  'Roadmap record IDs must be unique.');
assert.equal(roadmap.rules.plannedItemsAreNotRegistryApps, true);
assert.equal(roadmap.rules.noFeatureIsAcceptedWithoutEvidence, true);

const byId = new Map(roadmap.entries.map((entry) => [entry.id, entry]));
for (const requiredId of [
  'anatomy-full-body','arztbuch-complete','music-studio-daw','video-studio-nle',
  'living-cast-engine','living-music-stage','living-film-world','living-learning-guide',
  'creator-asset-hub','ai-context-hub','cross-studio-scene-graph','evidence-graph'
]) assert.ok(byId.has(requiredId), 'Missing product requirement: ' + requiredId);

const counts = { partial:0, base:0, planned:0 };
const allowedImages = new Set(['logo.png','cyborg.png','earth.png']);
const allowedDocs = new Set([
  'HALDO_MASTERPLAN.md',
  'docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md',
  'docs/ARZTBUCH_MASTERKATALOG_A-Z.md',
  'docs/HALDO_CORE_APPS_GAP_ANALYSIS.md',
  'docs/HALDO_APP_ACCEPTANCE_GATE.md'
]);
for (const entry of roadmap.entries) {
  assert.ok(entry.title && entry.summary && entry.current && entry.target,
    'Every roadmap record needs title, summary, current state and target: ' + entry.id);
  assert.ok(Array.isArray(entry.features) && entry.features.length > 0,
    'Every roadmap record needs concrete desired features: ' + entry.id);
  assert.ok(Array.isArray(entry.acceptance) && entry.acceptance.length > 0,
    'Every roadmap record needs acceptance criteria: ' + entry.id);
  assert.ok(['partial','base','planned'].includes(entry.statusBucket),
    'Unknown roadmap status bucket: ' + entry.id);
  counts[entry.statusBucket] += 1;
  assert.ok(allowedDocs.has(entry.sourceDocument), 'Unapproved source document: ' + entry.sourceDocument);
  assert.ok(existsSync(new URL('../' + entry.sourceDocument, import.meta.url)),
    'Missing source document: ' + entry.sourceDocument);
  if (entry.image) {
    assert.ok(allowedImages.has(entry.image), 'Roadmap may use only verified local preview assets: ' + entry.image);
    assert.ok(existsSync(new URL('../' + entry.image, import.meta.url)), 'Missing roadmap image: ' + entry.image);
  }
  if (entry.kind === 'planned-app') {
    assert.deepEqual(entry.appIds, [], 'A planned new app must not have a live app ID: ' + entry.id);
    assert.equal(entry.relatedAppId, '', 'A planned new app must not impersonate an existing launcher: ' + entry.id);
  }
  if (entry.relatedAppId) {
    assert.ok(Array.isArray(entry.appIds) && entry.appIds.includes(entry.relatedAppId),
      'A roadmap launcher must refer to an explicitly related existing app: ' + entry.id);
  }
}
assert.deepEqual(counts, { partial:2, base:2, planned:8 });

assert.deepEqual(byId.get('anatomy-full-body').appIds, ['anatomy']);
assert.deepEqual(byId.get('arztbuch-complete').appIds, ['arztbuch']);
assert.deepEqual(byId.get('music-studio-daw').appIds, ['music-studio']);
assert.deepEqual(byId.get('video-studio-nle').appIds, ['video-studio']);
assert.equal(byId.get('anatomy-full-body').statusBucket, 'partial');
assert.equal(byId.get('arztbuch-complete').statusBucket, 'partial');
assert.equal(byId.get('music-studio-daw').statusBucket, 'base');
assert.equal(byId.get('video-studio-nle').statusBucket, 'base');

// Planned new concepts must remain documentation records, not fake Registry apps.
for (const plannedId of ['creator-asset-hub','ai-context-hub']) {
  assert.ok(!html.includes("id: '" + plannedId + "'"));
  assert.ok(!center.includes("id: '" + plannedId + "'"));
}
assert.ok(masterplan.includes('creator-asset-hub'));
assert.ok(masterplan.includes('ai-context-hub'));
assert.ok(productPlan.includes('13. HalDo Living Identity'));
assert.ok(productPlan.includes('13.11 Abnahmekriterien'));
assert.ok(arztbuchPlan.includes('Verbindlicher Ausbaukatalog 3D-Anatomie'));
assert.ok(gapAnalysis.includes('Living Identity, lebendige Performer'));

assert.ok(center.includes("window.fetch('haldo-product-roadmap.json'"));
assert.ok(center.includes('function renderProductRoadmap()'));
assert.ok(center.includes("['roadmap','Geplant & gewünscht']"));
assert.ok(center.includes('[data-roadmap-status]'));
assert.ok(center.includes('[data-roadmap-group]'));
assert.ok(center.includes('[data-roadmap-launch]'));
assert.ok(center.includes("version: '1.2.0'"));
assert.ok(html.includes('./js/haldo-system-center.js'));

console.log('HalDo product roadmap contract: PASS');
console.log('Records: ' + roadmap.entries.length + ' (partial: ' + counts.partial + ', base: ' + counts.base + ', planned: ' + counts.planned + ').');
console.log('All 4 core apps/shared areas, 2 not-yet-registered app ideas, source documents and local preview assets verified.');
console.log('No planned new app has been inserted into the live Registry.');
console.log('System Center roadmap tab, filters, launch handoff and version contract verified.');

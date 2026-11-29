import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp'
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const file = resolve(projectRoot, relative);
    if (file !== projectRoot && !file.startsWith(projectRoot + sep)) {
      response.writeHead(403).end('Forbidden');
      return;
    }
    const info = await stat(file);
    if (!info.isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, { 'content-type': mime[extname(file).toLowerCase()] || 'application/octet-stream' });
    response.end(await readFile(file));
  } catch {
    response.writeHead(404).end('Not found');
  }
});

await new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolveListen);
});

let browser;
try {
  const address = server.address();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1440, height: 1000 } });

  // Allow the core CDN scripts (Three.js) needed by the OS boot sequence; block other external requests.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1' && url.port === String(address.port)) return route.continue();
    if (route.request().resourceType() === 'script' && ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net'].includes(url.hostname)) return route.continue();
    return route.abort();
  });

  await page.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => window.HalDo && typeof window.HalDo.Launch === 'function' && window.HalDo.SystemCenter, null, { timeout: 30000 });

  // The global welcome experience opens once automatically during startup.
  const welcomeSelector = '#haldo-v161-welcome';
  const welcome = page.locator(welcomeSelector);
  await welcome.waitFor({ state: 'visible', timeout: 15000 });
  assert.match(await welcome.innerText(), /Präsentiert von Halil Donma · HalDo/i, 'Welcome shows the author byline at the bottom (CSS intentionally renders it in uppercase)');
  assert.match(await welcome.locator('.h161-small').innerText(), /Build 166\.0\.0/, 'Welcome build label matches the main page version');
  assert.equal(await welcome.locator('img.h161-portrait').getAttribute('src'), 'logo.png', 'Welcome keeps the original HalDo logo image');
  await welcome.locator('button').click({ force: true });
  await welcome.waitFor({ state: 'hidden', timeout: 10000 });

  // Exercise the same public launcher entry point used by the app registry.
  await page.evaluate(() => window.HalDo.Launch({ id: 'system-center', n: 'HalDo System Center Pro' }));
  // App launch is intentionally gated by its own welcome/confirmation screen.
  await welcome.waitFor({ state: 'visible', timeout: 15000 });
  await welcome.locator('button').click({ force: true });
  const root = page.locator('.hdsc-root');
  await root.waitFor({ state: 'visible', timeout: 15000 });
  const evidence = root.locator('[data-ci-evidence]');
  await evidence.waitFor({ state: 'visible' });
  const evidenceText = await evidence.innerText();
  assert.match(evidenceText, /Commitbezogene CI-Prüfung/, 'System Center labels CI as commit-specific evidence');
  assert.match(evidenceText, /Keine automatische Funktionsabnahme/, 'System Center does not overstate CI as full app acceptance');
  assert.match(await root.innerText(), /A–Z Planned Catalog Pro/);
  assert.match(await root.innerText(), /HalDo Projektchronik/);
  assert.match(await root.innerText(), /HalDo Fahrschule Pro \+ HalDo Arztbuch Pro/);
  assert.match(await root.innerText(), /HalDo Haushaltsmanager Pro/);
  assert.match(await root.innerText(), /HalDo Keyboard Studio Pro/);
  assert.match(await root.innerText(), /v153/);
  assert.match(await root.innerText(), /v166/);
  assert.match(await root.innerText(), /Systemkern: 166\.0\.0/, 'System dispatcher version matches the v166 build');
  assert.match(await root.innerText(), /Master-Metadaten: 166\.0\.0/, 'Master metadata matches the v166 build');
  assert.match(await root.innerText(), /Versionsangaben stimmen überein\./, 'System Center confirms version metadata consistency');
  assert.match(await root.innerText(), /PR #7 ist offen/);
  assert.match(await root.innerText(), /227 konkret benannte Plan-App-Vorschläge/);
  const catalogPlan = await page.evaluate(() => window.HalDo.SystemCenter.plan());
  const unnamedCatalogEntries = await page.evaluate(() => window.HalDo.SystemCenter.unresolvedCatalogEntries());
  console.log('HALDO_UNRESOLVED_CATALOG_ENTRIES=' + JSON.stringify(unnamedCatalogEntries));
  assert.ok(Array.isArray(unnamedCatalogEntries), 'System Center returns a diagnostic list of remaining unnamed catalog entries');
  assert.equal(unnamedCatalogEntries.length, catalogPlan.catalogUnnamed, 'Diagnostic list matches the visible unnamed catalog count');
  assert.equal(unnamedCatalogEntries.length, 0, 'All existing category IDs now have a display name; no placeholder labels remain');
  assert.equal(catalogPlan.legacyCatalogLabels, 45, '45 legacy category labels are attributed to their explicit fallback-name source');
  assert.ok(catalogPlan.catalogOnlyCount >= 45, 'Legacy category labels remain outside the core registry and do not become registered apps');
  const legacyNamed = await page.evaluate(() => ['chat','fitness','symptom','meds','anatomy','job-search','video','gallery','browser','cloud','backup','trip','code-editor','terminal','devtools'].map(id => window.HalDo.SystemCenter.inventory().find(app => app.id === id)));
  assert.equal(legacyNamed.length, 15);
  assert.ok(legacyNamed.every(app => app && app.name.startsWith('HalDo ') && app.registrationLabel === 'Nur A–Z-Katalog' && app.catalogNameSource === 'legacy-id-label'), 'Legacy labels carry HalDo names and explicit name provenance but remain unregistered/catalog-only');
  const actionsLink = evidence.locator('a[href="https://github.com/haldoaios-Official/HalDo/actions"]');
  const prLink = evidence.locator('a[href="https://github.com/haldoaios-Official/HalDo/pull/7"]');
  assert.equal(await actionsLink.count(), 1, 'System Center links to the live Actions workflow list instead of a stale run');
  assert.equal(await prLink.count(), 1, 'System Center links to the active PR and its checks');
  assert.match(await root.innerText(), /HalDo App Dependency Monitor Pro/);
  assert.match(await root.innerText(), /HalDo Human3D Capability Audit/);
  assert.match(await root.innerText(), /HalDo Early Error Capture/);
  assert.match(await root.innerText(), /HalDo Living Avatar – Originalporträt/);
  assert.match(await root.innerText(), /Kein rigged 3D-Modell und keine echte Lippen-Synchronisation/);
  assert.match(await root.innerText(), /HalDo Frontend Security Audit/);
  assert.match(await root.innerText(), /JSONBin-Master-Key aus acht öffentlichen/);
  assert.match(await root.innerText(), /Cloud-Read\/Write dort bis zu einem sicheren Backend-Proxy deaktiviert/);
  assert.match(await root.innerText(), /main-Branch enthält in acht öffentlichen Dateien denselben nicht-leeren JSONBin-CLOUD_KEY-Wert/);
  assert.match(await root.innerText(), /Sieben Avatar-\/KI-Seiten verwenden diesen Wert in X-Master-Key-Headern für echte JSONBin-Requests/);
  assert.match(await root.innerText(), /bild-studio\.html enthält ebenfalls den Wert und einen nicht mehr verwendeten Header-Helfer, hat aber keinen JSONBin-Endpunkt/);
  assert.match(await root.innerText(), /Gültigkeit beim Anbieter wurde nicht durch einen Testzugriff verifiziert/);
  assert.match(await root.innerText(), /Im PR-Branch sind die nicht-leeren Werte aus allen acht Demos entfernt/);
  assert.match(await root.innerText(), /Version Consistency Audit/);
  assert.match(await root.innerText(), /zentrale System-\/Update-\/Backup-Build-Konstante/);
  assert.match(await root.innerText(), /HalDo Human3D – Asset-Status ehrlich ausgewiesen/);
  assert.match(await root.innerText(), /HalDo Living Avatar – researched VRM 1.0 roadmap/);
  assert.match(await root.innerText(), /Research recommendation only; not implemented/);
  assert.match(await root.innerText(), /current three-vrm v3 examples use Three.js r180, existing HalDo Human3D engine uses r128/);
  assert.match(await root.innerText(), /separate pixiv application license/);
  assert.match(await root.innerText(), /assets\/avatars fehlen/);
  assert.match(await root.innerText(), /HalDo AI Core – Provider getrennt, noch nicht verbunden/);
  assert.match(await root.innerText(), /Für die Haupt-Shell fehlen sichere Backend-Proxy-, Quoten- und Tool-Verbindungen/);
  assert.match(await root.innerText(), /HalDo Welcome – Goldener Engel/);
  const auditLink = root.locator('a[href*="docs/haldo-full-system-audit-2026-11-29.md"]');
  assert.equal(await auditLink.count(), 1, 'System Center links to the full repository audit document');
  // Wait for the OS boot overlay to finish before interacting with app controls.
  await page.locator('#loader').waitFor({ state: 'detached', timeout: 10000 });

  const search = root.locator('input[placeholder^="App oder App-ID"]');
  const status = root.locator('select').nth(0);
  const category = root.locator('select').nth(1);
  const rows = root.locator('tbody tr');

  await page.waitForFunction(() => {
    const root = document.querySelector('.hdsc-root');
    return !!(root && root.querySelectorAll('tbody tr').length > 0);
  }, null, { timeout: 10000 });
  assert.ok(await rows.count() > 0, 'The inventory renders app rows after its deferred initial render');
  assert.equal(await status.locator('option').count(), 8, 'All seven runtime status filters plus All are available');
  assert.ok(await category.locator('option').count() >= 27, 'All 26 A–Z categories plus the two general options are available');

  await search.fill('system-center');
  await page.waitForFunction(() => {
    const root = document.querySelector('.hdsc-root');
    return root && root.querySelectorAll('tbody tr').length === 1;
  });
  assert.match(await rows.first().innerText(), /system-center/i, 'Search filters the inventory by app ID');

  await root.locator('[data-app-details="system-center"]').click();
  const detail = root.locator('.hdsc-detail');
  await detail.waitFor({ state: 'visible' });
  assert.match(await detail.innerText(), /HalDo System Center Pro/);
  assert.match(await detail.innerText(), /Nächste technische Schritte/);
  assert.match(await detail.innerText(), /Funktionale Abnahme/);
  assert.match(await detail.innerText(), /Keine app-spezifische Funktionsabnahme dokumentiert/);
  assert.match(await detail.innerText(), /Merge \/ Veröffentlichung/);
  assert.match(await detail.innerText(), /separat auf PR-\/Release-Ebene/);
  assert.match(await detail.innerText(), /App-spezifischer Abnahmeplan/);
  assert.match(await detail.innerText(), /Kernfunktion 1/);
  assert.match(await detail.innerText(), /Noch nicht geprüft/);
  assert.match(await detail.innerText(), /Dies ist eine Prüfliste, kein Testergebnis/);
  const evidenceForm = detail.locator('[data-evidence-form]');
  await evidenceForm.locator('[name="tester"]').fill('HalDo QA');
  await evidenceForm.locator('[name="testedAt"]').fill('2026-11-29');
  await evidenceForm.locator('[name="version"]').fill('test-commit-abc123');
  await evidenceForm.locator('[name="result"]').selectOption('passed');
  await evidenceForm.locator('[name="issueRef"]').fill('HALDO-TEST-1');
  await evidenceForm.locator('[name="notes"]').fill('Browser acceptance evidence fixture.');
  await evidenceForm.locator('button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('.hdsc-detail')?.innerText.includes('Vorhandene Nachweise (1)'));
  assert.match(await detail.innerText(), /HalDo QA/);
  assert.match(await detail.innerText(), /Version: test-commit-abc123/);
  assert.match(await detail.innerText(), /Kriterien noch nicht einzeln abgenommen/);
  assert.match(await detail.innerText(), /Letzter Test: Bestanden/, 'App detail displays the latest saved manual test outcome');
  assert.match(await detail.innerText(), /1 bestanden · 0 fehlgeschlagen · 0 blockiert/, 'App detail displays separate manual test result counts');
  assert.match(await detail.innerText(), /Letzter app-spezifischer Test/, 'App detail exposes the dedicated quality summary');
  assert.match(await root.innerText(), /Bestandene Einzeltests/, 'System Center dashboard exposes aggregate manual test totals');
  assert.match(await root.locator('[id$="-stats"]').innerText(), /1/, 'Dashboard counters refresh after an app-specific test is saved');
  const inventoryEvidenceCell = root.locator('tbody tr').first().locator('td').nth(5);
  assert.match(await inventoryEvidenceCell.innerText(), /Letzter Test: Bestanden/, 'Inventory row reflects the recorded manual test outcome');
  assert.match(await inventoryEvidenceCell.innerText(), /1 Nachweis\(e\)/, 'Inventory row reflects the number of saved evidence records');
  const progressEvidence = await page.evaluate(() => window.HalDo.SystemCenter.progressReport().summary);
  assert.equal(progressEvidence.manualEvidenceRecords, 1, 'JSON progress summary counts app-specific evidence records');
  assert.equal(progressEvidence.manualEvidencePassed, 1, 'JSON progress summary counts passed app-specific tests');
  const localEvidence = await page.evaluate(() => window.HalDo.SystemCenter.getAppEvidence('system-center'));
  assert.equal(localEvidence.length, 1, 'Evidence is stored for the selected app in browser-local storage');
  assert.equal(localEvidence[0].result, 'passed');
  assert.equal(localEvidence[0].issueRef, 'HALDO-TEST-1');

  const portableBundle = await page.evaluate(() => JSON.stringify(window.HalDo.SystemCenter.createEvidenceBundle()));
  const [evidenceDownload] = await Promise.all([
    page.waitForEvent('download'),
    root.locator('[data-action="evidence-export"]').click()
  ]);
  assert.equal(evidenceDownload.suggestedFilename(), 'HalDo-Abnahmenachweise-Backup.json', 'Evidence backup downloads as a portable JSON file');
  const invalidImport = await page.evaluate(() => window.HalDo.SystemCenter.importEvidenceBundle({ bundleType: 'invalid' }));
  assert.equal(invalidImport.ok, false, 'Invalid evidence backup formats are rejected');
  await page.evaluate(() => localStorage.removeItem('haldo.system-center.acceptance-evidence.v1'));
  const evidenceImportInput = root.locator('[data-evidence-import-input]');
  await evidenceImportInput.setInputFiles({
    name: 'HalDo-Abnahmenachweise-Backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(portableBundle)
  });
  await page.waitForFunction(() => document.querySelector('[data-evidence-transfer-status]')?.innerText.includes('Import abgeschlossen'));
  let restoredEvidence = await page.evaluate(() => window.HalDo.SystemCenter.getAppEvidence('system-center'));
  assert.equal(restoredEvidence.length, 1, 'Evidence backup restores the record after local storage is cleared');
  assert.equal(restoredEvidence[0].id, localEvidence[0].id, 'Import preserves the stable evidence ID');
  await evidenceImportInput.setInputFiles({
    name: 'HalDo-Abnahmenachweise-Backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(portableBundle)
  });
  await page.waitForFunction(() => document.querySelector('[data-evidence-transfer-status]')?.innerText.includes('1 Duplikate übersprungen'));
  restoredEvidence = await page.evaluate(() => window.HalDo.SystemCenter.getAppEvidence('system-center'));
  assert.equal(restoredEvidence.length, 1, 'Repeated import is idempotent and does not duplicate evidence');
  const appAfterEvidence = await page.evaluate(() => window.HalDo.SystemCenter.inventory().find(app => app.id === 'system-center'));
  assert.equal(appAfterEvidence.acceptanceStatus, 'evidence-recorded-not-accepted', 'A single evidence record does not automatically mark app acceptance complete');
  assert.ok(appAfterEvidence.acceptancePlan.criteria.every(criterion => criterion.status === 'not-tested'), 'Criteria remain untested until individually verified');
  await detail.locator('[data-close-details]').click();
  await page.waitForFunction(() => {
    const panel = document.querySelector('.hdsc-root .hdsc-detail');
    return panel && panel.hidden;
  });

  await root.locator('button').filter({ hasText: 'Zurücksetzen' }).click();
  await status.selectOption('native');
  await page.waitForTimeout(100);
  assert.ok(await rows.count() > 0, 'The native-module filter returns matching rows');

  await status.selectOption('all');
  await category.selectOption('A');
  await page.waitForTimeout(100);
  assert.ok(await rows.count() > 0, 'The A category filter returns matching rows');

  await category.selectOption('all');
  await status.selectOption('all');

  const profile = root.locator('select').nth(2);
  assert.equal(await profile.locator('option').count(), 4, 'All, complete, partial and missing documentation profile filters are available');
  // Add a temporary, deliberately partial registry record so the partial-profile
  // filter is tested deterministically without changing production catalogue data.
  await page.evaluate(() => {
    window.__haldoSystemCenterTestProfile = {
      id: '__test-partial-doc-profile',
      n: 'Temporary partial-profile test fixture',
      purpose: 'Temporary browser-test fixture only.'
    };
    window.HalDo.Registry.featured.push(window.__haldoSystemCenterTestProfile);
  });
  const profileFixtures = await page.evaluate(() => {
    const inventory = window.HalDo.SystemCenter.inventory();
    return Object.fromEntries(['complete', 'partial', 'missing'].map(status => [
      status,
      inventory.filter(app => app.metadataStatus === status).map(app => app.id)
    ]));
  });
  for (const profileStatus of ['complete', 'partial', 'missing']) {
    assert.ok(profileFixtures[profileStatus].length > 0, 'The inventory contains at least one ' + profileStatus + ' documentation profile fixture');
    await profile.selectOption(profileStatus);
    await page.waitForFunction(expected => {
      const root = document.querySelector('.hdsc-root');
      const actual = Array.from(root.querySelectorAll('tbody tr .hdsc-id')).map(node => node.textContent.trim()).sort();
      return JSON.stringify(actual) === JSON.stringify(expected.slice().sort());
    }, profileFixtures[profileStatus]);
  }
  await root.locator('#' + (await root.locator('select').nth(2).getAttribute('id').then(id => id.replace(/-profile$/, ''))) + '-clear').click();
  assert.equal(await profile.inputValue(), 'all', 'Reset returns the documentation profile filter to All');
  await page.evaluate(() => {
    const fixture = window.__haldoSystemCenterTestProfile;
    window.HalDo.Registry.featured = window.HalDo.Registry.featured.filter(app => app !== fixture);
    delete window.__haldoSystemCenterTestProfile;
  });

  const coverageBars = root.locator('[role="progressbar"][aria-label^="Katalog-Abdeckung"]');
  assert.equal(await coverageBars.count(), 26, 'All 26 A-Z categories expose an accessible catalog coverage bar');
  const coverageValues = await coverageBars.evaluateAll(nodes => nodes.map(node => Number(node.getAttribute('aria-valuenow'))));
  assert.ok(coverageValues.every(value => Number.isInteger(value) && value >= 0 && value <= 100), 'Every category coverage value is bounded between 0 and 100');

  const progressDownloadPromise = page.waitForEvent('download');
  await root.locator('[data-action="progress-export"]').click();
  const progressDownload = await progressDownloadPromise;
  assert.equal(progressDownload.suggestedFilename(), 'HalDo-AZ-Entwicklungsfortschritt.json');
  assert.equal(await progressDownload.failure(), null, 'A-Z progress JSON export completes without a browser download error');
  const progressPath = await progressDownload.path();
  assert.ok(progressPath, 'The downloaded progress report has a readable temporary file');
  const progressReport = JSON.parse(await readFile(progressPath, 'utf8'));
  assert.equal(progressReport.reportType, 'haldo-az-development-progress');
  assert.equal(progressReport.schemaVersion, 5, 'The progress export uses schema v5 with app-specific quality summaries');
  assert.ok(progressReport.summary.acceptanceCriteriaTotal > 0, 'The exported progress report counts app-specific acceptance criteria');
  assert.equal(progressReport.summary.acceptanceCriteriaNotTested, progressReport.summary.acceptanceCriteriaTotal, 'All criteria remain untested until evidence exists');
  assert.equal(progressReport.summary.appsWithManualEvidence, 1, 'The progress export includes the app with restored manual evidence');
  assert.equal(progressReport.summary.manualEvidenceRecords, 1, 'The progress export counts restored manual evidence records');
  assert.equal(progressReport.summary.manualEvidencePassed, 1, 'The progress export counts passed manual evidence');
  assert.equal(progressReport.summary.manualEvidenceFailed, 0);
  assert.equal(progressReport.summary.manualEvidenceBlocked, 0);
  assert.equal(progressReport.interpretation.manualEvidenceIsNotCiEvidence, true, 'Manual app evidence remains explicitly separate from GitHub CI evidence');
  assert.equal(progressReport.summary.plannedSlots, 375, 'The report reflects the 375 planned A-Z target slots');
  assert.equal(progressReport.summary.plannedOnlyCatalogEntries, 227, 'The JSON report explicitly counts all newly named planned-only apps');
  assert.equal(progressReport.summary.categoryAssignments, 375, 'All 375 planned slots have explicit named catalog entries');
  assert.equal(progressReport.summary.uniqueCatalogIds, 342, 'The named plan keeps 342 unique IDs and preserves cross-category reuse');
  assert.equal(progressReport.summary.duplicateCategoryAssignments, 33, 'Cross-category duplicate placements remain visible');
  assert.equal(progressReport.summary.planSlotsWithoutCatalogId, 0, 'No planned slot is left unnamed in the A-Z catalog');
  assert.ok(progressReport.categories.every(item => item.catalogIds === item.planned), 'Every A-Z category is exactly filled without over-allocation');
  const namedPlanApps = progressReport.apps.filter(item => item.id.startsWith('planned-'));
  assert.equal(namedPlanApps.length, 227, 'All 227 newly named entries are present in the live System Center inventory');
  assert.ok(namedPlanApps.every(item => item.catalogOnly === true && item.registration === 'planned-only' && item.status === 'missing' && item.plannedOnly === true && item.planStatus === 'planned-only' && item.registrationLabel === 'Geplant · nicht registriert'), 'Newly named plan entries remain explicitly planned-only and are not marked implemented');
  assert.equal(progressReport.summary.categoryCount, 26, 'The report includes all 26 A-Z categories');
  assert.equal(progressReport.categories.length, 26, 'Each A-Z category has a separate progress record');
  assert.equal(progressReport.interpretation.unassignedSlotsHaveNoInventedAppIds, true, 'Unassigned slots are not fabricated as app IDs');
  assert.ok(progressReport.categories.every(item => item.catalogCoveragePercent >= 0 && item.catalogCoveragePercent <= 100), 'Exported category coverage is bounded');

  const downloadPromise = page.waitForEvent('download');
  await root.locator('[data-action="export"]').click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), 'HalDo-Systeminventar.csv');
  assert.equal(await download.failure(), null, 'CSV export completes without a browser download error');

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.HalDo.LivingAvatar.open('ai'));
  const livingRoot = page.locator('.hdx-root').last();
  await livingRoot.waitFor({ state: 'visible', timeout: 10000 });
  const portrait = livingRoot.locator('[data-avatar-portrait]');
  await page.waitForFunction(() => {
    const image = document.querySelector('[data-avatar-portrait]');
    return !!(image && image.complete);
  }, null, { timeout: 15000 });
  const portraitState = await portrait.evaluate(image => ({
    source: image.getAttribute('src'),
    loaded: image.naturalWidth > 0 && image.naturalHeight > 0,
    width: image.naturalWidth,
    fallbackHidden: image.parentElement.querySelector('[data-avatar-face-fallback]').hidden,
    haloVisible: !image.parentElement.querySelector('[data-avatar-portrait-halo]').hidden
  }));
  assert.equal(portraitState.source, 'logo.png', 'Living Avatar uses the original logo.png portrait asset');
  assert.equal(portraitState.loaded, true, 'Original portrait successfully decodes in Chromium');
  assert.equal(portraitState.fallbackHidden, true, 'CSS face is hidden only after original portrait loads');
  assert.equal(portraitState.haloVisible, true, 'Portrait hologram halo appears after image load');
  const backendPolicy = await page.evaluate(() => ({
    https: window.HalDo.LivingAvatar.isAllowedBackendUrl('https://agent.example.test/api/chat'),
    localhost: window.HalDo.LivingAvatar.isAllowedBackendUrl('http://localhost:3000/api/chat'),
    loopback: window.HalDo.LivingAvatar.isAllowedBackendUrl('http://127.0.0.1:8080/api/chat'),
    publicHttp: window.HalDo.LivingAvatar.isAllowedBackendUrl('http://agent.example.test/api/chat'),
    credentials: window.HalDo.LivingAvatar.isAllowedBackendUrl('https://user:pass@agent.example.test/api/chat'),
    empty: window.HalDo.LivingAvatar.isAllowedBackendUrl('')
  }));
  assert.deepEqual(backendPolicy, {https:true,localhost:true,loopback:true,publicHttp:false,credentials:false,empty:false}, 'Living Avatar only allows HTTPS in production or credential-free loopback HTTP for local development');
  const fallbackTriggered = await portrait.evaluate(image => new Promise(resolve => {
    image.addEventListener('error', () => resolve(true), { once: true });
    image.src = '/__haldo_missing_portrait_test__.png';
  }));
  assert.equal(fallbackTriggered, true, 'A real missing-image response triggers the portrait fallback handler');
  await page.waitForFunction(() => {
    const image = document.querySelector('[data-avatar-portrait]');
    const face = document.querySelector('[data-avatar-face-fallback]');
    return !!(image && face && image.hidden && !face.hidden);
  }, null, { timeout: 5000 });
  assert.equal(await portrait.isHidden(), true, 'Portrait is hidden after a real image load error');
  assert.equal(await livingRoot.locator('[data-avatar-face-fallback]').isVisible(), true, 'Existing CSS face remains visible as a fallback when the portrait cannot load');

  await page.setViewportSize({ width: 390, height: 844 });
  await search.scrollIntoViewIfNeeded();
  assert.ok(await search.isVisible(), 'Search remains visible in the mobile viewport');
  assert.ok(await root.locator('[data-action="export"]').isVisible(), 'CSV action remains available in the mobile viewport');

  console.log('System Center Chromium acceptance passed: launcher, A–Z inventory, runtime status filters, category filter, complete/partial/missing profile filters, reset, search, details, close, CSV and A–Z JSON downloads, 375-slot plan accounting, category coverage bars and mobile visibility.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

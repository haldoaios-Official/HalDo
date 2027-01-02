import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const acceptanceManifest = JSON.parse(await fs.readFile(
  path.join(ROOT, 'app-acceptance-evidence.json'), 'utf8'
));
function isAcceptedEvidence(record) {
  if (!record || record.maturity !== 'accepted') return false;
  const gates = acceptanceManifest.policy.requiredReleaseGates || [];
  const gatesComplete = gates.length > 0 && Array.isArray(record.openGates) && record.openGates.length === 0 && gates.every((gate) => {
    const result = record.gateResults && record.gateResults[gate.id];
    return result && (result.status === 'passed' ||
      (result.status === 'not-applicable' && typeof result.reason === 'string' && result.reason.trim()));
  });
  const testsComplete = Array.isArray(record.testSuites) && record.testSuites.length > 0 &&
    record.testSuites.every((suite) => suite.passedChecks > 0 && suite.passedChecks === suite.totalChecks &&
      /^[0-9a-f]{40}$/.test(suite.lastSuccessfulCommit || '') &&
      /^https:\/\/github\.com\/haldoaios-Official\/HalDo\/actions\/runs\/\d+$/.test(suite.lastSuccessfulRunUrl || ''));
  return !!(gatesComplete && testsComplete);
}
function acceptanceStatusFor(record) {
  if (!record) return 'unverified';
  if (isAcceptedEvidence(record)) return 'accepted';
  return Array.isArray(record.testSuites) && record.testSuites.some((suite) =>
    suite.passedChecks > 0 && suite.passedChecks === suite.totalChecks) ? 'partial' : 'unverified';
}
const expectedAcceptanceCounts = { accepted:0, partial:0, unverified:0 };
const evidenceByApp = new Map(acceptanceManifest.evidence.map((entry) => [entry.appId, entry]));
const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.webp':'image/webp',
  '.glb':'model/gltf-binary'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const routePath = pathname.startsWith('/apps/') ? '/HalDo' + pathname : pathname;
    const file = path.resolve(ROOT, '.' + routePath);
    if (!file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const stat = await fs.stat(file);
    if (!stat.isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
const pageErrors = [];
const checks = [];
function pass(message) {
  checks.push(message);
  console.log('PASS ' + message);
}

try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:' + address.port + '/index.html', {
    waitUntil:'domcontentloaded'
  });

  await page.waitForFunction(
    () => !!(window.HalDo && window.HalDo.SystemCenter &&
      typeof window.HalDo.SystemCenter.open === 'function'),
    null,
    { timeout:30000 }
  );
  pass('System Center Pro wird nach den bestehenden main-Modulen geladen.');

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  const registration = await page.evaluate(() => ({
    version:window.HalDo.SystemCenter.version,
    handler:typeof window.HalDo['system-center']?.open,
    registryEntry:window.HalDo.Registry.featured.some((entry) => entry.id === 'system-center'),
    categoryEntry:(window.HalDo.Master.getCategoryApps('S') || [])
      .some((entry) => entry && entry.id === 'system-center')
  }));
  assert.equal(registration.version, '1.2.0');
  assert.equal(registration.handler, 'function');
  assert.equal(registration.registryEntry, true);
  assert.equal(registration.categoryEntry, true);
  pass('System Center besitzt Registry-, Launcher- und S-Kategorie-Eintrag.');

  const expectedModuleCategories = [
    {category:'A',id:'jarvis'},
    {category:'B',id:'bibliothek'},
    {category:'C',id:'car-kitt-ai-pro'},
    {category:'G',id:'haushalt'},
    {category:'I',id:'inventar'},
    {category:'K',id:'keyboard-pro'},
    {category:'M',id:'mindmap'},
    {category:'N',id:'router-ai-pro'},
    {category:'R',id:'security-camera-ai-pro'},
    {category:'S',id:'system-center'},
    {category:'X',id:'datei-konverter'},
    {category:'Z',id:'devtools'},
    {category:'A',id:'anwaelte-pro'},
    {category:'D',id:'data-vault'},
    {category:'G',id:'gesetze-pro'},
    {category:'L',id:'logo-patent-pro'}
  ];
  await page.waitForFunction((expected) => {
    const H = window.HalDo;
    return !!(H && H.AppBrowser && typeof H.AppBrowser.open === 'function' &&
      H.Master && typeof H.Master.getCategoryApps === 'function' &&
      expected.every((mapping) => {
        const entries = H.Master.getCategoryApps(mapping.category);
        return Array.isArray(entries) && entries.some((entry) => entry && entry.id === mapping.id);
      }));
  }, expectedModuleCategories, {timeout:15000});
  // The legacy AppBrowser API is intentionally redirected to the one canonical AppStore.
  await page.evaluate(() => window.HalDo.AppBrowser.open());
  const appStoreWindow = page.locator('.hsc').last();
  await appStoreWindow.waitFor({state:'visible',timeout:10000});
  await appStoreWindow.locator('[data-product-category]').waitFor({state:'visible',timeout:15000});
  assert.equal(await appStoreWindow.locator('.hsc-product-category').count(),26,
    'The AppBrowser compatibility entry must open the canonical AppStore with all 26 categories.');
  assert.equal(await appStoreWindow.locator('.hsc-tabs [data-tab="catalog"][aria-current="page"]').count(),1,
    'The canonical AppStore must open on the A-Z product catalog.');
  const appStoreWindowId = await appStoreWindow.evaluate((root) => {
    const managedWindow = root.closest('.win-pro,.window');
    return managedWindow && managedWindow.id || null;
  });
  assert.ok(appStoreWindowId, 'The canonical AppStore must be hosted by a managed HalDo window.');
  await page.evaluate((id) => window.HalDo.Win.close(id), appStoreWindowId);
  await page.locator('#' + appStoreWindowId).waitFor({state:'detached',timeout:5000});
  pass('AppBrowser compatibility route opens the single canonical AppStore, validates its 26 categories and cleans up its test window.');

  const systemCenterWelcomePolicy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  await page.evaluate(() => window.HalDo.Launch({ id:'system-center', n:'HalDo System Center Pro', i:'🖥️' }));
  if(systemCenterWelcomePolicy!=='os-startup-only'){
    await page.waitForFunction(()=>document.getElementById('haldo-v161-welcome')?.dataset.haldoWelcomeAppId==='system-center',null,{timeout:10000});
    await page.locator('#haldo-v161-welcome .h161-button').click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }else{
    assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
      'System Center must launch directly after the single OS startup Welcome.');
  }
  const center = page.locator('.hsc').last();
  await center.waitFor({ state:'visible', timeout:10000 });
  await center.getByText('System Center Pro · Live-Daten aus dem laufenden System', { exact:true }).waitFor();

  const tabs = await center.locator('.hsc-tabs [data-tab]').evaluateAll((buttons) =>
    buttons.map((button) => button.dataset.tab)
  );
  assert.deepEqual(tabs, ['overview','apps','catalog','categories','audit','acceptance','health']);
  pass('Launcher öffnet die System-Center-Oberfläche mit AppStore und allen System-Center-Bereichen.');

  const appStoreRegistration = await page.evaluate(() => ({
    appStore:typeof window.HalDo.AppStore?.open,
    appStoreAlias:typeof window.HalDo['app-store']?.open,
    registryName:(window.HalDo.Registry.featured.find((entry) => entry.id === 'app-registry') || {}).n,
    registryDescription:(window.HalDo.Registry.featured.find((entry) => entry.id === 'app-registry') || {}).desc
  }));
  assert.deepEqual(appStoreRegistration, {
    appStore:'function',
    appStoreAlias:'function',
    registryName:'HalDo AppStore Pro Max Professional',
    registryDescription:'26 Kategorien · 375 Sollplätze · 99 Runtime-Apps · geprüfte Startwege und transparente Planung'
  });
  assert.equal(await center.locator('.hsc-tabs [data-tab="catalog"][aria-current="page"]').count(),1,
    'System Center launched after the AppStore route must preserve the selected canonical catalog tab.');
  await center.locator('.hsc-product-card').first().waitFor({ state:'visible', timeout:15000 });
  assert.equal(await center.locator('.hsc-product-card').count(),132,
    'The canonical AppStore must render all 99 canonical registered IDs and 33 named planned IDs.');
  assert.equal(await center.locator('.hsc-product-card[data-product-scope="registered"]').count(),99);
  assert.equal(await center.locator('.hsc-product-card[data-product-scope="planned"]').count(),33);
  const developerProduct = center.locator('.hsc-product-card[data-product-id="devtools"][data-product-scope="registered"]');
  assert.equal(await developerProduct.count(),1,'The canonical developer Workbench must appear once as a registered AppStore product.');
  for (const id of ['code-editor','terminal','api-tester','debugger']) {
    assert.equal(await center.locator('.hsc-product-card[data-product-id="' + id + '"]').count(),0,
      id + ' must remain an available Workbench subtool, not a second standalone AppStore product.');
  }
  const appStoreMetrics = await center.locator('.hsc-product-metrics article').evaluateAll((cards) =>
    cards.map((card) => card.innerText.replace(/\s+/g,' ').trim())
  );
  assert.ok(appStoreMetrics[0].includes('375'));
  assert.ok(appStoreMetrics[1].includes('99'));
  assert.ok(appStoreMetrics[2].includes('33'));
  assert.ok(appStoreMetrics[3].includes('243'));
  assert.equal(await center.locator('.hsc-product-category').count(),26);
  const meetingProduct=center.locator('.hsc-product-card[data-product-id="meeting"][data-product-scope="registered"]');
  assert.equal(await meetingProduct.count(),1,'Meeting Notes must appear exactly once as a registered AppStore product.');
  assert.equal(await meetingProduct.locator('button[data-launch="meeting"]').count(),1,'Meeting Notes must expose its existing shared-window launch route.');
  assert.match(await center.locator('.hsc-product-note').innerText(),/243 unbenannten Sollplätze/,
    'AppStore must report all 243 currently unnamed plan slots, not a stale historical count.');

  const scientificButton = center.locator('.hsc-product-card[data-product-id="scientific"] button[data-launch="scientific"]');
  assert.equal(await scientificButton.count(),1,'Scientific Calc must have one canonical AppStore launch action.');
  const scientificWelcomePolicy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  await scientificButton.click();
  const scientificWelcome=page.locator('#haldo-v161-welcome');
  if(scientificWelcomePolicy!=='os-startup-only'){
    await page.waitForFunction(()=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId==='scientific';
    },null,{timeout:10000});
    await scientificWelcome.locator('.h161-button').click();
    await scientificWelcome.waitFor({state:'detached',timeout:10000});
  }else{
    assert.equal(await scientificWelcome.count(),0,
      'Scientific Calc must launch directly without repeating the OS startup Welcome.');
  }
  const scientificWindowCandidate = page.locator('#winLayer .win-pro').last();
  await scientificWindowCandidate.locator('[data-calc-pad-sci]').waitFor({state:'visible',timeout:5000});
  const scientificWindowId = await scientificWindowCandidate.getAttribute('id');
  const scientificWindow = page.locator('#' + scientificWindowId);
  assert.ok((await scientificWindow.locator('.win-title-pro').innerText()).includes('Scientific Calc'));
  assert.equal(await scientificWindow.locator('[data-calc-pad-sci]').evaluate(node => getComputedStyle(node).display),'grid');
  assert.equal(await scientificWindow.locator('[data-calc-pad-std]').evaluate(node => getComputedStyle(node).display),'none');
  await page.waitForFunction(id => {
    const root=document.getElementById(id);
    return typeof root?.querySelector('[data-calc-input]')?.oninput === 'function';
  },scientificWindowId);
  const scientificInput = scientificWindow.locator('[data-calc-input]');
  await scientificInput.fill('sin(0)');
  assert.equal((await scientificWindow.locator('[data-calc-result]').innerText()).trim(),'= 0');
  await scientificInput.fill('√(81)');
  assert.equal((await scientificWindow.locator('[data-calc-result]').innerText()).trim(),'= 9');
  await scientificInput.fill('π');
  assert.equal((await scientificWindow.locator('[data-calc-result]').innerText()).trim(),'= 3.1415926536');
  const standardWindowId = await page.evaluate(() => window.HalDo.Calc.open());
  const standardWindow = page.locator('#' + standardWindowId);
  await standardWindow.locator('[data-calc-pad-std]').waitFor({state:'visible',timeout:5000});
  assert.ok(await standardWindow.isVisible());
  await page.waitForFunction(id => {
    const root=document.getElementById(id);
    return typeof root?.querySelector('[data-calc-input]')?.oninput === 'function';
  },standardWindowId);
  await standardWindow.locator('[data-calc-input]').fill('2+3*4');
  assert.equal((await standardWindow.locator('[data-calc-result]').innerText()).trim(),'= 14');
  assert.equal((await scientificWindow.locator('[data-calc-result]').innerText()).trim(),'= 3.1415926536',
    'Opening a second calculator must not overwrite the scientific calculator display.');
  await page.evaluate(ids => ids.forEach(id => window.HalDo.Win.close(id)),[scientificWindowId,standardWindowId]);
  await page.locator('#' + scientificWindowId).waitFor({state:'detached',timeout:5000});
  await page.locator('#' + standardWindowId).waitFor({state:'detached',timeout:5000});
  pass('Scientific Calc opens in scientific mode, evaluates SafeMath expressions, and remains isolated from a second calculator window.');

  const restoredVoiceAndDiagnosticsRoutes = await page.evaluate(() => {
    const H = window.HalDo;
    const ids = ['language-voice','ai-voice-core','system-diagnostics'];
    const modules = {
      'language-voice':typeof H.LanguageVoiceStudio?.open === 'function',
      'ai-voice-core':typeof H.AIVoiceCore?.open === 'function' && typeof H.VoiceCore?.open === 'function',
      'system-diagnostics':typeof H.SystemDiagnostics?.open === 'function'
    };
    return ids.map(id => {
      const card = document.querySelector('.hsc-product-card[data-product-id="' + id + '"]');
      const button = card && card.querySelector('button[data-launch="' + id + '"]');
      return {
        id,
        canonicalRoute:H.SystemV157.routes().includes(id),
        module:modules[id],
        startEnabled:!!button && !button.disabled,
        status:(card?.querySelector('.hsc-product-status')?.textContent || '').trim()
      };
    });
  });
  assert.deepEqual(restoredVoiceAndDiagnosticsRoutes, [
    {id:'language-voice',canonicalRoute:true,module:true,startEnabled:true,status:'Startweg + Modul gefunden'},
    {id:'ai-voice-core',canonicalRoute:true,module:true,startEnabled:true,status:'Startweg + Modul gefunden'},
    {id:'system-diagnostics',canonicalRoute:true,module:true,startEnabled:true,status:'Startweg + Modul gefunden'}
  ], 'Existing Language Voice Studio, AI Voice Core and System Diagnostics modules must have truthful canonical AppStore routes.');
  pass('Three existing voice/diagnostic modules now use the canonical dispatcher and expose active AppStore routes.');
  const plannedChat = center.locator('.hsc-product-card[data-product-id="chat"]');
  await plannedChat.waitFor();
  assert.equal(await plannedChat.locator('button[data-launch]').count(),0,
    'A planned chat prototype must not receive a fake AppStore launch button.');
  assert.equal(await plannedChat.locator('button:disabled').count(),1);
  assert.ok((await plannedChat.innerText()).includes('Quellenbefund:'));
  assert.ok((await plannedChat.innerText()).includes('Nächster Schritt:'));
  const registeredAppStore = center.locator('.hsc-product-card[data-product-id="app-registry"]');
  await registeredAppStore.waitFor();
  assert.equal(await registeredAppStore.locator('button[data-launch="app-registry"]').count(),1,
    'The existing AppStore registry entry must have a real launch action.');
  await center.locator('[data-product-scope-filter]').selectOption('planned');
  assert.equal(await center.locator('.hsc-product-card').count(),33);
  await center.locator('[data-product-scope-filter]').selectOption('startable');
  const startableCount = await center.locator('.hsc-product-card').count();
  assert.ok(startableCount>0&&startableCount<=99,
    'The startable filter must show only registered apps with an evidenced route.');
  const fitnessCard=center.locator('.hsc-product-card[data-product-id="fitness"]');
  assert.equal(await fitnessCard.count(),1,'Fitness must appear exactly once as a registered Health category app.');
  assert.equal(await center.locator('.hsc-product-card[data-product-id="stats"]').count(),1,'Statistics must appear once as the canonical Knowledge category app.');
  assert.equal(await center.locator('.hsc-product-card[data-product-id="stats2"]').count(),0,'Statistics 2 must not appear as a second AppStore product.');
  assert.equal(await center.locator('.hsc-product-card[data-product-id="workout"]').count(),0,'Workout must not appear as a second AppStore product.');
  assert.equal(await fitnessCard.getAttribute('data-product-scope'),'registered');
  const tripCard=center.locator('.hsc-product-card[data-product-id="trip"]');
  const packingCard=center.locator('.hsc-product-card[data-product-id="packing"]');
  assert.equal(await tripCard.count(),1,'Travel Planner must appear exactly once as a registered T category app.');
  assert.equal(await packingCard.count(),1,'Packing List must appear exactly once as a registered T category app.');
  assert.equal(await tripCard.getAttribute('data-product-scope'),'registered');
  assert.equal(await packingCard.getAttribute('data-product-scope'),'registered');
  await center.locator('[data-product-scope-filter]').selectOption('all');
  await center.locator('[data-product-search]').fill('job-search');
  assert.equal(await center.locator('.hsc-product-card').count(),1);
  assert.equal(await center.locator('.hsc-product-card').getAttribute('data-product-id'),'job-search');
  await center.locator('[data-product-search]').fill('');
  await center.locator('[data-product-category]').selectOption('E');
  assert.equal(await center.locator('.hsc-product-card').count(),8,'Category E must show one registered Meeting Notes app plus seven named unresolved plans.');
  await center.locator('[data-product-category]').selectOption('D');
  assert.equal(await center.locator('.hsc-product-card').count(),12,
    'Category D must show six registered entries plus six named unresolved plans.');
  await center.locator('[data-product-category]').selectOption('all');
  await center.locator('.hsc-tabs [data-tab="categories"]').click();
  assert.equal(await center.locator('.hsc-category-detail').count(), 26);
  await center.locator('.hsc-category-detail').filter({ hasText:'HalDo System Center Pro' }).waitFor();
  const renderedModuleCategories = await center.locator('.hsc-category-detail').evaluateAll((cards) =>
    cards.map((card) => ({
      category:(card.querySelector('header strong')?.textContent || '').trim().split(' · ')[0],
      ids:Array.from(card.querySelectorAll('button[data-launch]')).map((button) => button.dataset.launch)
    }))
  );
  for (const mapping of expectedModuleCategories) {
    const category = renderedModuleCategories.find((entry) => entry.category === mapping.category);
    assert.ok(category, 'Canonical AppStore must render category ' + mapping.category + '.');
    assert.equal(category.ids.filter((id) => id === mapping.id).length, 1,
      'Canonical AppStore must render module-owned app ' + mapping.id + ' exactly once in category ' + mapping.category + '.');
  }
  pass('Canonical AppStore A-Z view renders all 16 module-owned live IDs in their category exactly once.');
  const liveCategoryAudit = await page.evaluate(() => {
    const categories = Object.keys(window.HalDo.Registry.getCategories());
    const placements = categories.flatMap((key) =>
      (window.HalDo.Master.getCategoryApps(key) || [])
        .filter((entry) => entry && entry.id)
        .map((entry) => entry.id)
    );
    const registryIds = [...new Set((window.HalDo.Registry.featured || [])
      .filter((entry) => entry && entry.id)
      .map((entry) => entry.id))];
    const mappedIds = new Set(placements);
    return {
      categories: categories.length,
      renderedPlacements: placements.length,
      renderedUniqueApps: mappedIds.size,
      renderedIdsMissingRegistry: placements.filter((id) => !registryIds.includes(id)).length,
      registryAppsWithoutCategory: registryIds.filter((id) => !mappedIds.has(id)).length
    };
  });
  assert.deepEqual(liveCategoryAudit, {
    categories:26,
    renderedPlacements:99,
    renderedUniqueApps:99,
    renderedIdsMissingRegistry:0,
    registryAppsWithoutCategory:0
  }, 'Live System Center A-Z metrics must count v165/v166 and System Center runtime extensions.');
  pass('A–Z-Ansicht: 99 sichtbare Apps, 33 nicht registrierte Pläne und 0 unzugeordnete Registry-Apps.');

  await center.locator('.hsc-tabs [data-tab="apps"]').click();
  const appCount = await center.locator('.hsc-app').count();
  assert.ok(appCount >= 80, 'System Center should show the full current Registry, found ' + appCount);
  await center.locator('.hsc-app').filter({ hasText:'HalDo System Center Pro' }).waitFor();

  await center.locator('.hsc-tabs [data-tab="acceptance"]').click();
  await center.locator('.hsc-acceptance-card').first().waitFor({ state:'visible', timeout:15000 });
  assert.equal(await center.locator('.hsc-acceptance-card').count(), appCount,
    'Acceptance matrix must render every registered application.');
  acceptanceManifest.evidence.forEach((record) => {
    expectedAcceptanceCounts[acceptanceStatusFor(record)] += 1;
  });
  expectedAcceptanceCounts.unverified += appCount - acceptanceManifest.evidence.length;
  for (const status of ['accepted','partial','unverified']) {
    assert.equal(
      await center.locator('[data-acceptance-count="' + status + '"]').innerText(),
      String(expectedAcceptanceCounts[status]),
      'Acceptance summary must match the central evidence manifest for ' + status
    );
    assert.equal(
      await center.locator('.hsc-acceptance-card[data-acceptance-status="' + status + '"]').count(),
      expectedAcceptanceCounts[status],
      'App cards must match the central evidence status for ' + status
    );
  }
  for (const appId of ['anatomy','system-center']) {
    const row = center.locator('.hsc-acceptance-card[data-app-id="' + appId + '"]');
    await row.waitFor();
    assert.equal(await row.getAttribute('data-acceptance-status'),
      acceptanceStatusFor(evidenceByApp.get(appId)),
      'The UI must use the derived acceptance status for ' + appId);
  }
  const categorySummaryText = await center.locator('.hsc-acceptance-summary article').nth(3).innerText();
  for (const value of ['33','0','99']) {
    assert.ok(categorySummaryText.includes(value),
      'Quality gate must show configured and rendered A-Z metrics including ' + value + ': ' + categorySummaryText);
  }
  await center.locator('[data-acceptance-status-filter]').selectOption('partial');
  assert.equal(await center.locator('.hsc-acceptance-card').count(), expectedAcceptanceCounts.partial);
  await center.locator('[data-acceptance-status-filter]').selectOption('all');
  await center.locator('[data-acceptance-query]').fill('anatomy');
  assert.equal(await center.locator('.hsc-acceptance-card').count(), 1);
  assert.equal(await center.locator('.hsc-acceptance-card').getAttribute('data-app-id'), 'anatomy');
  pass('Abnahme-Matrix zeigt alle Apps, Evidenzstatus, Suche/Filter sowie getrennte A–Z-Kennzahlen für konfigurierte Verweise und sichtbare Apps.');

  await center.locator('.hsc-tabs [data-tab="apps"]').click();

  await center.locator('.hsc-tabs [data-tab="audit"]').click();
  const systemAudit = center.locator('.hsc-audit-card').filter({ hasText:'system-center' });
  await systemAudit.waitFor();
  await systemAudit.getByText('Route + Modul gefunden', { exact:true }).waitFor();
  pass('Funktionsaudit erkennt den System-Center-Launcher und sein open()-Modul.');

  await center.locator('.hsc-tabs [data-tab="health"]').click();
  assert.equal(await center.locator('.hsc-check-list article').count(), 9);
  await center.getByRole('heading', { name:'Systemprüfung', exact:true }).waitFor();
  pass('Systemdiagnose zeigt neun technische Verfügbarkeitsprüfungen.');

  const geoQuizContract = await page.evaluate(() => ({
    registryEntry:window.HalDo.Registry.featured.some((entry) => entry.id === 'geo-quiz'),
    canonicalRoute:window.HalDo.SystemV157.routes().includes('geo-quiz'),
    legacyRoute:window.HalDo.SystemV157.routes().includes('geoquiz'),
    realHandler:typeof window.HalDo.GeoQuiz?.open === 'function'
  }));
  assert.deepEqual(geoQuizContract, {
    registryEntry:true,
    canonicalRoute:true,
    legacyRoute:true,
    realHandler:true
  });
  await page.evaluate(() => window.HalDo.GeoQuiz.open());
  const geoQuizCandidate = page.locator('.win-pro').last();
  await geoQuizCandidate.getByText('Hauptstadt von Frankreich?', {exact:true}).waitFor();
  const geoQuizWindowId = await geoQuizCandidate.getAttribute('id');
  assert.ok(geoQuizWindowId, 'Geo-Quiz window must have a stable window ID.');
  const geoQuiz = page.locator('.win-pro[id="' + geoQuizWindowId + '"]');
  assert.equal(await geoQuiz.locator('[data-ans]').count(), 4);
  await geoQuiz.locator('[data-ans="1"]').click();
  await page.waitForTimeout(1100);
  const geoQuizAfterAnswer = await geoQuiz.evaluate((win) => ({
    question:win.querySelector('h3')?.textContent || null,
    answers:[...win.querySelectorAll('[data-ans]')].map((button) => ({
      index:button.getAttribute('data-ans'),
      text:button.textContent,
      pointerEvents:button.style.pointerEvents
    }))
  }));
  const geoQuizWindowSnapshot = await page.evaluate(() => ({
    windows:[...document.querySelectorAll('.win-pro')].map((win)=>({
      id:win.id,
      title:win.querySelector('.win-title-pro')?.innerText,
      text:win.innerText.slice(0,240)
    }))
  }));
  assert.equal(
    geoQuizAfterAnswer.question,
    'Größtes Land der Erde?',
    'Geo-Quiz did not advance after selecting Paris: ' +
      JSON.stringify({
        windowId:geoQuizWindowId,
        windows:geoQuizWindowSnapshot.windows,
        state:geoQuizAfterAnswer,
        browserErrors:pageErrors
      })
  );
  pass('Geo-Quiz: kanonische Registry-ID und Dispatcherroute vorhanden; echte Quizfrage beantwortet und Fortschritt geprüft.');

  const breathingContract = await page.evaluate(() => ({
    registryEntry:window.HalDo.Registry.featured.some((entry) => entry.id === 'breathing'),
    canonicalRoute:window.HalDo.SystemV157.routes().includes('breathing'),
    realHandler:typeof window.HalDo.Breathing?.open === 'function',
    sharedCore:typeof window.HalDo.MentalHealth?.open === 'function'
  }));
  assert.deepEqual(breathingContract, {
    registryEntry:true,
    canonicalRoute:true,
    realHandler:true,
    sharedCore:true
  });
  const breathingWelcomePolicy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  await page.evaluate(() => window.HalDo.Launch({id:'breathing'}));
  if(breathingWelcomePolicy!=='os-startup-only'){
    await page.waitForFunction(()=>document.getElementById('haldo-v161-welcome')?.dataset.haldoWelcomeAppId==='breathing',null,{timeout:10000});
    await page.locator('#haldo-v161-welcome .h161-button').click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }else{
    assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
      'Breathing must launch directly without repeating the OS startup Welcome.');
  }
  const breathingCandidate = page.locator('.win-pro').last();
  await breathingCandidate.getByText('4-7-8 Atemübung', {exact:true}).waitFor();
  const breathingWindowId = await breathingCandidate.getAttribute('id');
  assert.ok(breathingWindowId, 'Breathing window must have a stable window ID.');
  const breathingWindow = page.locator('.win-pro[id="' + breathingWindowId + '"]');
  assert.ok((await breathingWindow.locator('.win-title-pro').innerText()).includes('HalDo Atemübung Pro'));
  await breathingWindow.locator('#mh-start').waitFor();
  await breathingWindow.locator('#mh-start').click();
  await page.waitForFunction((id) => {
    const win=document.getElementById(id);
    return win?.querySelector('#mh-phase')?.textContent === 'Einatmen' &&
      win?.querySelector('#mh-timer')?.textContent === '4';
  }, breathingWindowId, {timeout:3000});
  await breathingWindow.locator('#mh-start').click();
  await page.waitForFunction((id) => {
    const win=document.getElementById(id);
    return win?.querySelector('#mh-phase')?.textContent === 'Bereit' &&
      win?.querySelector('#mh-timer')?.textContent === '--';
  }, breathingWindowId, {timeout:3000});
  pass('HalDo Atemübung: kanonische Route startet die 4-7-8-Übung; Start- und Stoppzustand werden im Browser geprüft.');

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im System-Center-Smoke-Test.');
  console.log('HalDo main System Center: ' + checks.length + '/' + checks.length + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

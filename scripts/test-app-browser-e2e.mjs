import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const port = 4174;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {
  cwd: process.cwd(),
  stdio: 'ignore'
});
let browser;

async function waitForServer() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl + '/index.html');
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error('Lokaler HalDo-Testserver wurde nicht erreichbar.');
}

try {
  await waitForServer();
  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => Boolean(
    window.HalDo?.AppBrowser &&
    window.HalDo?.Registry &&
    window.HalDo?.Master &&
    typeof window.HalDo.AppBrowser.open === 'function'
  ), null, { timeout: 120000 });

  await page.evaluate(() => {
    const H = window.HalDo;
    window.__haldoLaunchCalls = [];
    window.__haldoOriginalLaunch = H.Launch;
    window.__haldoOriginalSound = H.Sound?.play;
    H.Launch = app => window.__haldoLaunchCalls.push(app.id);
    if (H.Sound) H.Sound.play = () => {};
  });

  // Dismiss the timed global welcome through its real button before exercising app controls.
  const welcomeButton = page.locator('#haldo-v161-welcome .h161-button');
  await welcomeButton.waitFor({ state: 'visible', timeout: 10000 });
  await welcomeButton.click();
  await page.locator('#haldo-v161-welcome').waitFor({ state: 'detached', timeout: 6000 });
  await page.evaluate(() => window.HalDo.AppBrowser.open());

  const root = page.locator('#winLayer .win-pro .hdx-root').filter({ has: page.locator('[data-registry-search]') }).last();
  await root.locator('[data-registry-search]').waitFor({ state: 'visible', timeout: 15000 });

  const expectedAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const categoryKeys = await root.locator('button[data-category]').evaluateAll(buttons =>
    buttons.map(button => button.dataset.category).filter(Boolean)
  );
  if (categoryKeys.length !== 26 || categoryKeys.join('') !== expectedAlphabet.join('')) {
    throw new Error('Erwartet 26 A–Z-Kategorietabs, gefunden: ' + categoryKeys.join(','));
  }

  const featuredIds = await page.evaluate(() => {
    const H = window.HalDo;
    const liveIds = H.Registry.featured.map(app => app.id);
    const getterIds = H.Registry.getFeatured().map(app => app.id);
    if (JSON.stringify(getterIds) !== JSON.stringify(liveIds)) {
      throw new Error('Registry.getFeatured() ist veraltet und weicht von Registry.featured ab.');
    }
    const planned = Object.values(H.Registry.getCategories()).reduce((sum, category) => sum + Number(category.count || 0), 0);
    if (H.Registry.totalCount() !== planned) {
      throw new Error('Registry.totalCount() muss die 375 geplanten Plätze abbilden, nicht die benannten App-Einträge.');
    }
    return liveIds;
  });
  const featuredCards = root.locator('.hdx-grid > button[data-launch]');
  const renderedFeaturedIds = await featuredCards.evaluateAll(buttons => buttons.map(button => button.dataset.launch));
  if (renderedFeaturedIds.length !== featuredIds.length || JSON.stringify(renderedFeaturedIds) !== JSON.stringify(featuredIds)) {
    throw new Error('Aktive Registry-Abweichung: Registry=' + featuredIds.length + ' [' + featuredIds.slice(0,12).join(',') + '] UI=' + renderedFeaturedIds.length + ' [' + renderedFeaturedIds.slice(0,12).join(',') + ']');
  }

  // Native Playwright keyboard input verifies real browser button activation, not synthetic events.
  const firstCard = featuredCards.first();
  const firstAppId = await firstCard.getAttribute('data-launch');
  await firstCard.click();
  await firstCard.focus();
  await firstCard.press('Enter');
  await firstCard.focus();
  await firstCard.press('Space');
  const launchCalls = await page.evaluate(() => window.__haldoLaunchCalls.slice());
  if (launchCalls.length !== 3 || launchCalls.some(id => id !== firstAppId)) {
    throw new Error('App-Kachel: Maus, Enter und Leertaste müssen genau einen Launcher-Aufruf auslösen: ' + launchCalls.join(','));
  }

  const expectedByCategory = {};
  for (const key of expectedAlphabet) {
    await root.locator('button[data-category="' + key + '"]').click();
    const expected = await page.evaluate(letter => window.HalDo.Master.getCategoryApps(letter).map(app => app.id), key);
    const categoryCards = root.locator('.hdx-card .hdx-grid button[data-launch]');
    const actual = await categoryCards.evaluateAll(buttons => buttons.map(button => button.dataset.launch));
    if (new Set(actual).size !== actual.length) throw new Error('Doppelte App-Zuordnung in Kategorie ' + key + '.');
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error('Kategorie ' + key + ' stimmt nicht mit der Registry überein: UI=' +
        actual.join(',') + ' Master=' + expected.join(','));
    }
    const heading = root.locator('.hdx-card h3');
    if (await heading.count() !== 1 || !(await heading.textContent())?.trim()) {
      throw new Error('Kategorieüberschrift fehlt nach Auswahl von ' + key + '.');
    }
    expectedByCategory[key] = actual.length;
  }

  // Verify keyboard operation of the actual category tab buttons.
  const tabA = root.locator('button[data-category="A"]');
  await tabA.focus();
  await tabA.press('Enter');
  if (!(await tabA.evaluate(button => button.classList.contains('active')))) {
    throw new Error('Kategorie-Tab A reagiert nicht auf Enter.');
  }
  const tabB = root.locator('button[data-category="B"]');
  await tabB.focus();
  await tabB.press('Space');
  if (!(await tabB.evaluate(button => button.classList.contains('active')))) {
    throw new Error('Kategorie-Tab B reagiert nicht auf Leertaste.');
  }

  // Category-specific app buttons must use the same live launcher delegation.
  const categoryAppButton = root.locator('.hdx-card .hdx-grid button[data-launch]').first();
  const categoryAppId = await categoryAppButton.getAttribute('data-launch');
  if (!categoryAppId) throw new Error('Kategorie B enthält keine startbare App-Kachel.');
  await categoryAppButton.click();
  await categoryAppButton.focus();
  await categoryAppButton.press('Enter');
  await categoryAppButton.focus();
  await categoryAppButton.press('Space');
  const allLaunchCalls = await page.evaluate(() => window.__haldoLaunchCalls.slice());
  if (allLaunchCalls.length !== 6 || allLaunchCalls.slice(3).some(id => id !== categoryAppId)) {
    throw new Error('Kategorie-App: Maus, Enter und Leertaste müssen genau einen Launcher-Aufruf auslösen.');
  }

  await page.evaluate(() => {
    window.HalDo.Launch = window.__haldoOriginalLaunch;
    if (window.__haldoOriginalSound && window.HalDo.Sound) window.HalDo.Sound.play = window.__haldoOriginalSound;
    delete window.__haldoLaunchCalls;
    delete window.__haldoOriginalLaunch;
    delete window.__haldoOriginalSound;
  });

  // Exercise one safe, real module through the complete production launcher chain.
  // Network Info is read-only: it does not request permissions or contact external services.
  await page.evaluate(() => {
    const H = window.HalDo;
    if (typeof H.NetworkInfo?.open !== 'function') {
      throw new Error('Das echte Modul HalDo Netzwerk-Info ist nicht verfügbar.');
    }
    window.__haldoRealModuleCalls = 0;
    window.__haldoOriginalNetworkInfoOpen = H.NetworkInfo.open;
    H.NetworkInfo.open = function () {
      window.__haldoRealModuleCalls += 1;
      return window.__haldoOriginalNetworkInfoOpen.apply(this, arguments);
    };
    H.Launch({ id: 'network-info', n: 'HalDo Netzwerk-Info' });
  });
  const realWelcomeButton = page.locator('#haldo-v161-welcome .h161-button');
  await realWelcomeButton.waitFor({ state: 'visible', timeout: 10000 });
  await realWelcomeButton.click();
  await page.locator('#haldo-v161-welcome').waitFor({ state: 'detached', timeout: 6000 });
  await page.waitForFunction(() => window.__haldoRealModuleCalls === 1, null, { timeout: 10000 });
  const realLaunchResult = await page.evaluate(() => {
    const called = window.__haldoRealModuleCalls;
    window.HalDo.NetworkInfo.open = window.__haldoOriginalNetworkInfoOpen;
    delete window.__haldoRealModuleCalls;
    delete window.__haldoOriginalNetworkInfoOpen;
    const bodyText = document.body.innerText;
    return {
      moduleCalls: called,
      moduleContentVisible: bodyText.includes('Downlink:') && bodyText.includes('RTT:') && bodyText.includes('Platform:'),
      networkStatusVisible: bodyText.includes('Status:')
    };
  });
  if (realLaunchResult.moduleCalls !== 1 || !realLaunchResult.moduleContentVisible || !realLaunchResult.networkStatusVisible) {
    throw new Error('Echter Launcher-Test fehlgeschlagen: ' + JSON.stringify(realLaunchResult));
  }

  // Exercise a second real, local-only app and verify its calculation output.
  await page.evaluate(() => {
    const H = window.HalDo;
    if (typeof H.Calc?.open !== 'function') {
      throw new Error('Das echte Modul HalDo Rechner ist nicht verfügbar.');
    }
    window.__haldoCalculatorCalls = 0;
    window.__haldoOriginalCalcOpen = H.Calc.open;
    H.Calc.open = function () {
      window.__haldoCalculatorCalls += 1;
      return window.__haldoOriginalCalcOpen.apply(this, arguments);
    };
    H.Launch({ id: 'calculator', n: 'HalDo Rechner' });
  });
  // The production launcher may show the app-specific welcome gate before dispatch.
  // Dismiss that real gate exactly as a user would, then wait for the calculator module.
  const calculatorWelcomeButton = page.locator('#haldo-v161-welcome .h161-button');
  const calculatorGateState = await Promise.race([
    calculatorWelcomeButton.waitFor({ state: 'visible', timeout: 10000 }).then(() => 'welcome').catch(() => 'timeout'),
    page.waitForFunction(() => window.__haldoCalculatorCalls === 1, null, { timeout: 10000 }).then(() => 'launched').catch(() => 'timeout')
  ]);
  if (calculatorGateState === 'welcome') {
    await calculatorWelcomeButton.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state: 'detached', timeout: 6000 });
  }
  await page.waitForFunction(() => window.__haldoCalculatorCalls === 1, null, { timeout: 10000 });
  const calculatorInput = page.locator('#calc-input');
  await calculatorInput.waitFor({ state: 'visible', timeout: 10000 });
  await calculatorInput.fill('2+2*3');
  await page.waitForFunction(() => document.querySelector('#calc-result')?.textContent?.trim() === '= 8', null, { timeout: 5000 });
  const calculatorResult = await page.evaluate(() => {
    const called = window.__haldoCalculatorCalls;
    window.HalDo.Calc.open = window.__haldoOriginalCalcOpen;
    delete window.__haldoCalculatorCalls;
    delete window.__haldoOriginalCalcOpen;
    return {
      moduleCalls: called,
      expression: document.querySelector('#calc-input')?.value || '',
      result: document.querySelector('#calc-result')?.textContent?.trim() || ''
    };
  });
  if (calculatorResult.moduleCalls !== 1 || calculatorResult.expression !== '2+2*3' || calculatorResult.result !== '= 8') {
    throw new Error('Echter Rechner-Starttest fehlgeschlagen: ' + JSON.stringify(calculatorResult));
  }

  // Exercise the existing Backup & Recovery module through its corrected S-category Registry ID.
  // Opening the module is read-only; the test does not create, import, or restore a backup.
  await page.evaluate(() => {
    const H = window.HalDo;
    if (typeof H.BackupRecovery?.open !== 'function') {
      throw new Error('Das echte Modul HalDo Backup & Recovery ist nicht verfügbar.');
    }
    window.__haldoBackupCalls = 0;
    window.__haldoOriginalBackupOpen = H.BackupRecovery.open;
    H.BackupRecovery.open = function () {
      window.__haldoBackupCalls += 1;
      return window.__haldoOriginalBackupOpen.apply(this, arguments);
    };
    H.Launch({ id: 'backup-recovery', n: 'HalDo Backup & Recovery Pro', i: '💾' });
  });
  const backupWelcomeButton = page.locator('#haldo-v161-welcome .h161-button');
  await backupWelcomeButton.waitFor({ state: 'visible', timeout: 10000 });
  await backupWelcomeButton.click();
  await page.locator('#haldo-v161-welcome').waitFor({ state: 'detached', timeout: 6000 });
  await page.waitForFunction(() => window.__haldoBackupCalls === 1, null, { timeout: 10000 });
  const backupRoot = page.locator('#winLayer [id^="hdp157-backup-"]').last();
  await backupRoot.waitFor({ state: 'visible', timeout: 15000 });
  const backupResult = await backupRoot.evaluate(root => ({
    moduleCalls: window.__haldoBackupCalls,
    quickBackupVisible: Boolean(root.querySelector('[data-backup-quick]')),
    secureBackupVisible: Boolean(root.querySelector('[data-backup-secure]')),
    restoreVisible: Boolean(root.querySelector('[data-backup-restore]'))
  }));
  await page.evaluate(() => {
    window.HalDo.BackupRecovery.open = window.__haldoOriginalBackupOpen;
    delete window.__haldoBackupCalls;
    delete window.__haldoOriginalBackupOpen;
  });
  if (backupResult.moduleCalls !== 1 || !backupResult.quickBackupVisible ||
      !backupResult.secureBackupVisible || !backupResult.restoreVisible) {
    throw new Error('Echter Backup-&-Recovery-Starttest fehlgeschlagen: ' + JSON.stringify(backupResult));
  }

  console.log('HalDo active App Registry Chromium E2E: PASS');
  console.log(JSON.stringify({
    categoryCount: categoryKeys.length,
    registeredAppCount: featuredIds.length,
    renderedFeaturedCount: renderedFeaturedIds.length,
    categoryAppCounts: expectedByCategory,
    featuredMouseAndKeyboardLaunches: launchCalls,
    categoryMouseAndKeyboardLaunches: allLaunchCalls.slice(3),
    realLauncherSmokeTest: { appId: 'network-info', appName: 'HalDo Netzwerk-Info', ...realLaunchResult },
    calculatorSmokeTest: { appId: 'calculator', appName: 'HalDo Rechner', ...calculatorResult },
    backupRecoverySmokeTest: { appId: 'backup-recovery', appName: 'HalDo Backup & Recovery Pro', ...backupResult }
  }, null, 2));
  if (pageErrors.length) {
    throw new Error('Uncaught browser page errors detected: ' + JSON.stringify(pageErrors));
  }
} catch (error) {
  console.error('HalDo active App Registry Chromium E2E: FAIL');
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

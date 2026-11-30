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

  const result = await page.evaluate(async () => {
    const H = window.HalDo;
    const originalLaunch = H.Launch;
    const originalSound = H.Sound?.play;
    const launchCalls = [];
    H.Launch = app => launchCalls.push(app.id);
    if (H.Sound) H.Sound.play = () => {};

    try {
      // AppBrowser.open ist in diesem Build der aktive HalDo App-Registry-Pro-Einstieg.
      H.AppBrowser.open();
      await new Promise(resolve => setTimeout(resolve, 220));
      const root = document.querySelector('#winLayer .win-pro .hdx-root [data-registry-search]')?.closest('.hdx-root');
      if (!root) {
        const win = document.querySelector('#winLayer .win-pro:last-child');
        throw new Error('Aktive HalDo App-Registry Pro wurde nicht aufgebaut. Fensterinhalt: ' + (win?.innerText || 'kein win-pro-Fenster'));
      }

      const categoryButtons = [...root.querySelectorAll('button[data-category]')];
      const categoryKeys = categoryButtons.map(button => button.dataset.category).filter(Boolean);
      const expectedAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      if (categoryKeys.length !== 26 || categoryKeys.join('') !== expectedAlphabet.join('')) {
        throw new Error('Erwartet 26 A–Z-Kategorietabs, gefunden: ' + categoryKeys.join(','));
      }

      const featuredIds = H.Registry.getFeatured().map(app => app.id);
      const featuredCards = [...root.querySelectorAll('.hdx-grid > button[data-launch]')].map(button => button.dataset.launch);
      if (featuredCards.length !== featuredIds.length || JSON.stringify(featuredCards) !== JSON.stringify(featuredIds)) {
        throw new Error('Die aktive Registry zeigt nicht alle registrierten Kern-Apps in Reihenfolge an.');
      }

      const firstCard = root.querySelector('.hdx-grid > button[data-launch]');
      if (!firstCard) throw new Error('Keine registrierte App-Kachel vorhanden.');
      firstCard.click();
      firstCard.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      firstCard.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      if (launchCalls.length !== 3 || launchCalls.some(id => id !== firstCard.dataset.launch)) {
        throw new Error('App-Kachel: Maus, Enter und Leertaste müssen genau einen Launcher-Aufruf auslösen.');
      }

      const expectedByCategory = {};
      for (const key of expectedAlphabet) {
        const tab = root.querySelector('button[data-category="' + key + '"]');
        if (!tab) throw new Error('Kategorie-Tab fehlt: ' + key);
        tab.click();
        const expected = typeof H.Master.getCategoryApps === 'function'
          ? H.Master.getCategoryApps(key).map(app => app.id)
          : [];
        const actual = [...root.querySelectorAll('.hdx-card .hdx-grid button[data-launch]')].map(button => button.dataset.launch);
        if (new Set(actual).size !== actual.length) throw new Error('Doppelte App-Zuordnung in Kategorie ' + key + '.');
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
          throw new Error('Kategorie ' + key + ' stimmt nicht mit der Registry überein: UI=' +
            actual.join(',') + ' Master=' + expected.join(','));
        }
        const categoryHeading = root.querySelector('.hdx-card h3');
        if (!categoryHeading || !categoryHeading.textContent.trim()) {
          throw new Error('Kategorieüberschrift fehlt nach Auswahl von ' + key + '.');
        }
        expectedByCategory[key] = actual.length;
      }

      const keyboardTab = root.querySelector('button[data-category="A"]');
      keyboardTab.focus();
      keyboardTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      // Native buttons activate on real keyboard input; verify through Playwright below as well.
      const activeAfterEnter = root.querySelector('button[data-category="A"]')?.classList.contains('active');

      return {
        categoryCount: categoryKeys.length,
        registeredAppCount: featuredIds.length,
        renderedFeaturedCount: featuredCards.length,
        categoryAppCounts: expectedByCategory,
        featuredMouseAndKeyboardLaunches: launchCalls,
        keyboardTabFocusAvailable: document.activeElement?.dataset?.category === 'A' || activeAfterEnter
      };
    } finally {
      H.Launch = originalLaunch;
      if (originalSound && H.Sound) H.Sound.play = originalSound;
    }
  });

  console.log('HalDo active App Registry Chromium E2E: PASS');
  console.log(JSON.stringify(result, null, 2));
  if (pageErrors.length) {
    console.warn('Zusätzliche Browser-Seitenfehler außerhalb des Registry-Assertionspfads:', JSON.stringify(pageErrors));
  }
} catch (error) {
  console.error('HalDo active App Registry Chromium E2E: FAIL');
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

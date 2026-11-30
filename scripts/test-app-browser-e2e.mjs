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
    window.HalDo &&
    window.HalDo.AppBrowser &&
    window.HalDo.Registry &&
    window.HalDo.Master &&
    typeof window.HalDo.AppBrowser.open === 'function'
  ), null, { timeout: 120000 });

  const result = await page.evaluate(async () => {
    const H = window.HalDo;
    const originalLaunch = H.Launch;
    const originalSound = H.Sound?.play;
    const launchCalls = [];
    const createdRoots = [];
    H.Sound = H.Sound || {};
    H.Sound.play = () => {};

    const removeWindowFor = root => {
      const win = root?.closest('.window');
      if (win) win.remove();
      else root?.remove();
    };

    try {
      H.AppBrowser.open();
      await new Promise(resolve => setTimeout(resolve, 180));
      let root = document.querySelector('[id^="haldo-app-browser-"]');
      if (!root) {
        const diagnostics = {
          appBrowserOpen: String(H.AppBrowser.open).slice(0, 900),
          windowOpen: String(H.Win.open).slice(0, 900),
          winLayerExists: Boolean(document.getElementById('winLayer')),
          windowCount: document.querySelectorAll('.window, .win-pro').length,
          winLayerHtml: (document.getElementById('winLayer')?.innerHTML || '').slice(0, 2400),
          appBrowserKeys: Object.keys(H.AppBrowser)
        };
        throw new Error('App-Browser-Ansicht nicht gefunden: ' + JSON.stringify(diagnostics));
      }
      createdRoots.push(root);

      const categories = H.Registry.getCategories();
      const categoryKeys = Object.keys(categories);
      if (categoryKeys.length !== 26) throw new Error('Erwartet 26 Kategorien, gefunden: ' + categoryKeys.length);
      const expectedAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      if (categoryKeys.join('') !== expectedAlphabet.join('')) {
        throw new Error('Kategorie-Reihenfolge ist nicht A–Z: ' + categoryKeys.join(','));
      }

      const featured = H.Registry.getFeatured();
      const featuredTiles = [...root.querySelectorAll('[data-app]')];
      if (featuredTiles.length !== featured.length) {
        throw new Error('App-Browser zeigt ' + featuredTiles.length + ' von ' + featured.length + ' registrierten Apps.');
      }
      const categoryTiles = [...root.querySelectorAll('[data-cat]')];
      if (categoryTiles.length !== 26) throw new Error('Nicht alle 26 Kategorie-Kacheln werden gerendert.');
      for (const tile of [...featuredTiles, ...categoryTiles]) {
        if (tile.getAttribute('role') !== 'button' || tile.getAttribute('tabindex') !== '0') {
          throw new Error('Eine App- oder Kategorie-Kachel ist nicht per Tastatur erreichbar.');
        }
      }

      // Teste die drei Bedienwege bereits im sichtbaren A–Z-Hauptfenster.
      H.Launch = app => launchCalls.push(app.id);
      const firstFeatured = featuredTiles[0];
      if (!firstFeatured) throw new Error('Keine registrierte App-Kachel vorhanden.');
      firstFeatured.click();
      firstFeatured.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      firstFeatured.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      if (launchCalls.length !== 3 || launchCalls.some(id => id !== firstFeatured.dataset.app)) {
        throw new Error('App-Kachel: Maus, Enter und Leertaste müssen genau einmal dieselbe App starten.');
      }

      // Die Kategorie-Kacheln müssen ebenfalls Maus und Tastatur unterstützen.
      categoryTiles[0].click();
      await new Promise(resolve => setTimeout(resolve, 150));
      let categoryRoot = document.querySelector('[id^="haldo-category-A-"]');
      if (!categoryRoot) throw new Error('Kategorie A lässt sich per Mausklick nicht öffnen.');
      createdRoots.push(categoryRoot);
      removeWindowFor(categoryRoot);
      categoryTiles[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 150));
      categoryRoot = document.querySelector('[id^="haldo-category-B-"]');
      if (!categoryRoot) throw new Error('Kategorie B lässt sich nicht mit Enter öffnen.');
      createdRoots.push(categoryRoot);
      removeWindowFor(categoryRoot);
      categoryTiles[2].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 150));
      categoryRoot = document.querySelector('[id^="haldo-category-C-"]');
      if (!categoryRoot) throw new Error('Kategorie C lässt sich nicht mit Leertaste öffnen.');
      createdRoots.push(categoryRoot);
      removeWindowFor(categoryRoot);

      const expectedByCategory = {};
      for (const key of categoryKeys) {
        const category = categories[key];
        H.AppBrowser.openCategory(key, category);
        await new Promise(resolve => setTimeout(resolve, 140));
        categoryRoot = document.querySelector('[id^="haldo-category-' + key + '-"]');
        if (!categoryRoot) throw new Error('Kategorie ' + key + ' wurde nicht gerendert.');
        const actualIds = [...categoryRoot.querySelectorAll('[data-app]')].map(tile => tile.dataset.app);
        const expectedApps = typeof H.Master.getCategoryApps === 'function' ? H.Master.getCategoryApps(key) : [];
        const expectedIds = expectedApps.map(app => app.id);
        if (new Set(actualIds).size !== actualIds.length) throw new Error('Doppelte App-Kachel in Kategorie ' + key + '.');
        if (JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
          throw new Error('Registry-Abgleich fehlgeschlagen in Kategorie ' + key +
            ': UI=' + actualIds.join(',') + ' Registry=' + expectedIds.join(','));
        }
        const plannedSlots = Math.max(0, Number(category.count || 0) - expectedApps.length);
        if (!categoryRoot.textContent.includes(plannedSlots + ' weitere Plätze')) {
          throw new Error('Geplante Restplätze fehlen in Kategorie ' + key + '.');
        }
        expectedByCategory[key] = actualIds.length;
        removeWindowFor(categoryRoot);
      }

      // Zusätzlich die echten Launcher-Handler einer Kategorie-Kachel testen.
      const keyWithApps = categoryKeys.find(key => expectedByCategory[key] > 0);
      if (!keyWithApps) throw new Error('Keine A–Z-Kategorie enthält registrierte Apps zum Starttest.');
      H.AppBrowser.openCategory(keyWithApps, categories[keyWithApps]);
      await new Promise(resolve => setTimeout(resolve, 150));
      categoryRoot = document.querySelector('[id^="haldo-category-' + keyWithApps + '-"]');
      const firstTile = categoryRoot?.querySelector('[data-app]');
      if (!firstTile) throw new Error('Starttest-Kachel fehlt in Kategorie ' + keyWithApps + '.');
      const before = launchCalls.length;
      firstTile.click();
      firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      if (launchCalls.length !== before + 3 || launchCalls.slice(-3).some(id => id !== firstTile.dataset.app)) {
        throw new Error('Kategorie-App: Maus, Enter und Leertaste lösen nicht genau einen Launcher-Aufruf aus.');
      }

      return {
        categoryCount: categoryKeys.length,
        registeredAppCount: featured.length,
        renderedFeaturedCount: featuredTiles.length,
        categoryAppCounts: expectedByCategory,
        mouseAndKeyboardLaunches: launchCalls
      };
    } finally {
      H.Launch = originalLaunch;
      if (originalSound) H.Sound.play = originalSound;
      for (const root of createdRoots) removeWindowFor(root);
      document.querySelectorAll('[id^="haldo-category-"]').forEach(removeWindowFor);
      document.querySelectorAll('[id^="haldo-app-browser-"]').forEach(removeWindowFor);
    }
  });

  console.log('HalDo App Browser Chromium E2E: PASS');
  console.log(JSON.stringify(result, null, 2));
  if (pageErrors.length) {
    console.warn('Zusätzliche Browser-Seitenfehler außerhalb des App-Browser-Assertionspfads:', JSON.stringify(pageErrors));
  }
} catch (error) {
  console.error('HalDo App Browser Chromium E2E: FAIL');
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

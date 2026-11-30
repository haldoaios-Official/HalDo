import assert from 'node:assert/strict';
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
    const container = document.createElement('div');
    container.id = 'haldo-app-browser-e2e-container';
    document.body.appendChild(container);

    const originalWinOpen = H.Win.open;
    const originalLaunch = H.Launch;
    const originalSound = H.Sound?.play;
    const launchCalls = [];
    H.Win.open = (_title, html) => { container.innerHTML = html; };
    H.Sound = H.Sound || {};
    H.Sound.play = () => {};

    try {
      H.AppBrowser.open();
      await new Promise(resolve => setTimeout(resolve, 150));
      let root = container.querySelector('[id^="haldo-app-browser-"]');
      if (!root) throw new Error('App-Browser-Ansicht wurde nicht gerendert.');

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
      if (root.querySelectorAll('[data-cat]').length !== 26) {
        throw new Error('Nicht alle 26 Kategorie-Kacheln werden gerendert.');
      }
      for (const tile of [...root.querySelectorAll('[data-app], [data-cat]')]) {
        if (tile.getAttribute('role') !== 'button' || tile.getAttribute('tabindex') !== '0') {
          throw new Error('Eine App- oder Kategorie-Kachel ist nicht per Tastatur erreichbar.');
        }
      }

      const expectedByCategory = {};
      for (const key of categoryKeys) {
        const category = categories[key];
        H.AppBrowser.openCategory(key, category);
        await new Promise(resolve => setTimeout(resolve, 140));
        root = container.querySelector('[id^="haldo-category-' + key + '-"]');
        if (!root) throw new Error('Kategorie ' + key + ' wurde nicht gerendert.');
        const actualIds = [...root.querySelectorAll('[data-app]')].map(tile => tile.dataset.app);
        const expectedApps = typeof H.Master.getCategoryApps === 'function'
          ? H.Master.getCategoryApps(key)
          : [];
        const expectedIds = expectedApps.map(app => app.id);
        if (new Set(actualIds).size !== actualIds.length) {
          throw new Error('Doppelte App-Kachel in Kategorie ' + key + '.');
        }
        if (JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
          throw new Error('Registry-Abgleich fehlgeschlagen in Kategorie ' + key +
            ': UI=' + actualIds.join(',') + ' Registry=' + expectedIds.join(','));
        }
        const plannedText = root.textContent || '';
        if (!plannedText.includes(String(Math.max(0, Number(category.count || 0) - expectedApps.length)))) {
          throw new Error('Geplante Restplätze fehlen in Kategorie ' + key + '.');
        }
        expectedByCategory[key] = actualIds.length;
      }

      const keyWithApps = categoryKeys.find(key => expectedByCategory[key] > 0);
      if (!keyWithApps) throw new Error('Keine A–Z-Kategorie enthält registrierte Apps zum Starttest.');
      H.AppBrowser.openCategory(keyWithApps, categories[keyWithApps]);
      await new Promise(resolve => setTimeout(resolve, 150));
      root = container.querySelector('[id^="haldo-category-' + keyWithApps + '-"]');
      const firstTile = root.querySelector('[data-app]');
      if (!firstTile) throw new Error('Starttest-Kachel fehlt in Kategorie ' + keyWithApps + '.');
      H.Launch = app => launchCalls.push(app.id);
      firstTile.click();
      firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      firstTile.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      if (launchCalls.length !== 3) {
        throw new Error('Maus/Enter/Leertaste müssen je genau einen Launcher-Aufruf auslösen; erhalten: ' + launchCalls.length);
      }
      if (launchCalls.some(id => id !== firstTile.dataset.app)) {
        throw new Error('Launcher erhielt eine andere App-ID als die angeklickte Kachel.');
      }

      return {
        categoryCount: categoryKeys.length,
        registeredAppCount: featured.length,
        renderedFeaturedCount: featuredTiles.length,
        categoryAppCounts: expectedByCategory,
        keyboardAndMouseLaunches: launchCalls
      };
    } finally {
      H.Win.open = originalWinOpen;
      H.Launch = originalLaunch;
      if (originalSound) H.Sound.play = originalSound;
      container.remove();
    }
  });

  console.log('HalDo App Browser Chromium E2E: PASS');
  console.log(JSON.stringify(result, null, 2));
  if (pageErrors.length) {
    console.warn('Browser meldete zusätzliche Seitenfehler außerhalb des App-Browser-Assertionspfads:', JSON.stringify(pageErrors));
  }
} catch (error) {
  console.error('HalDo App Browser Chromium E2E: FAIL');
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

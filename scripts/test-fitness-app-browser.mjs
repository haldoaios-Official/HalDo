import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
assert.equal((html.match(/\.\/apps\/fitness-pro\/fitness-pro\.js/g) || []).length, 1,
  'The main shell must load the canonical Fitness module exactly once.');
assert.doesNotMatch(html, /HalDo\.Fitness\s*=\s*\{/,
  'Fitness must have one canonical external implementation, not a second inline copy.');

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
    const pathname = decodeURIComponent(url.pathname === '/' ? '/HalDo/index.html' : url.pathname);
    const projectPath = pathname.startsWith('/HalDo/') ? pathname.slice('/HalDo'.length) : pathname;
    const routePath = projectPath.startsWith('/apps/') ? '/HalDo' + projectPath : projectPath;
    const file = path.resolve(ROOT, '.' + routePath);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {
      'Content-Type':MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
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
const pass = label => { checks.push(label); console.log('PASS ' + label); };
const storageKey = 'haldo_haldo_fitness_v1';

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  browser = await chromium.launch({
    headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader']
  });
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => pageErrors.push(error.stack || error.message));

  await page.goto('http://127.0.0.1:' + port + '/HalDo/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => !!(
    window.HalDo &&
    window.HalDo.Fitness &&
    typeof window.HalDo.Fitness.open === 'function' &&
    window.HalDo.Store &&
    typeof window.HalDo.Store.setOrThrow === 'function' &&
    window.HalDo.Registry &&
    typeof window.HalDo.Launch === 'function'
  ), null, {timeout:30000});

  const registry = await page.evaluate(() => {
    const entry = window.HalDo.Registry.featured.find(app => app.id === 'fitness');
    const categoryD = window.HalDo.Master.getCategoryApps('D').map(app => app.id);
    const categoryG = window.HalDo.Master.getCategoryApps('G').map(app => app.id);
    return {
      entry:entry && {id:entry.id,name:entry.n,icon:entry.i},
      categoryD,
      categoryG,
      oldWorkout:window.HalDo.Registry.featured.some(app => app.id === 'workout')
    };
  });
  assert.deepEqual(registry.entry,{id:'fitness',name:'HalDo Fitness Pro',icon:'💪'});
  assert.ok(registry.categoryD.includes('fitness'),'Fitness must be mapped in the health category D.');
  assert.ok(!registry.categoryG.includes('workout'),'The former generic Workout slot must not remain in G.');
  assert.equal(registry.oldWorkout,false,'There must not be a second Workout registry identity.');
  pass('Eine stabile Registry-ID fitness zeigt auf das echte HalDo Fitness Pro Modul; der generische Workout-Doppeleintrag ist entfernt.');

  // The actual launcher includes the app-specific welcome before opening Fitness.
  await page.waitForTimeout(380);
  const globalWelcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await globalWelcome.count()) {
    await globalWelcome.first().waitFor({state:'visible'});
    await globalWelcome.first().click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached'});
  }
  await page.evaluate(() => {
    window.HalDo.Sound?.setEnabled?.(false);
    const app = window.HalDo.Registry.featured.find(item => item.id === 'fitness');
    window.HalDo.Launch(app);
  });
  const appWelcome = page.locator('#haldo-v161-welcome .h161-button');
  await appWelcome.waitFor({state:'visible'});
  await appWelcome.click();
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached'});

  let root = page.locator('.hdfit-app').last();
  await root.waitFor({state:'visible'});
  const ownerId = await root.evaluate(el => el.closest('.window')?.id || '');
  assert.ok(ownerId,'Fitness must open in the real HalDo window manager.');
  assert.equal(await root.locator('[data-fit]').count(),3);
  assert.equal(await root.locator('[data-fit-total="pushups"]').textContent(),'0');
  pass('Der echte HalDo-Launcher öffnet das eigenständige Fitness-Fenster mit den drei Trainingsarten.');

  // A normal session is saved under the existing key and rendered only after persistence succeeds.
  await root.locator('[data-fit="pushups"]').click();
  await page.waitForFunction(key => {
    try {
      const rows = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(rows) && rows.length === 1 && rows[0].t === 'pushups' && rows[0].n === 10;
    } catch (_) { return false; }
  }, storageKey);
  assert.equal(await root.locator('[data-fit-total="pushups"]').textContent(),'10');
  pass('Push-ups werden als Session im bestehenden lokalen Haldo-Fitness-Datenschlüssel gespeichert.');

  // Quota failure must not change the stored record or optimistic UI totals.
  const beforeFailure = await page.evaluate(key => localStorage.getItem(key), storageKey);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoFitnessRestoreStorage = original;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException('Injected Fitness quota failure', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, storageKey);
  await root.locator('[data-fit="pushups"]').click();
  await page.locator('#toasts').getByText(/Training konnte nicht gespeichert werden/).waitFor();
  assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey),beforeFailure,
    'A failed write must retain the last confirmed Fitness record.');
  assert.equal(await root.locator('[data-fit-total="pushups"]').textContent(),'10',
    'A failed write must not increase the displayed total.');
  pass('Ein QuotaExceededError wird sichtbar; weder gespeicherter Stand noch Anzeige melden einen falschen Erfolg.');

  await page.evaluate(() => {
    if (window.__haldoFitnessRestoreStorage) Storage.prototype.setItem = window.__haldoFitnessRestoreStorage;
    delete window.__haldoFitnessRestoreStorage;
  });
  await root.locator('[data-fit="pushups"]').click();
  await page.waitForFunction(key => {
    try {
      const rows = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(rows) && rows.length === 2;
    } catch (_) { return false; }
  }, storageKey);
  assert.equal(await root.locator('[data-fit-total="pushups"]').textContent(),'20');
  pass('Nach einem Speicherfehler funktioniert der Retry und speichert die zweite Session.');

  // Reopen the app to prove that the local record can be read again.
  await page.locator('.window[id="' + ownerId + '"] [data-act="close"]').click();
  await root.waitFor({state:'detached'});
  await page.evaluate(() => window.HalDo.Fitness.open());
  root = page.locator('.hdfit-app').last();
  await root.waitFor({state:'visible'});
  assert.equal(await root.locator('[data-fit-total="pushups"]').textContent(),'20');
  assert.equal(await root.locator('[data-fit-history]').locator('> div').count(),2);
  pass('Nach Schließen und erneutem Öffnen bleiben beide lokal gespeicherten Sessions lesbar.');

  assert.deepEqual(pageErrors,[], 'Ungefangene JavaScript-Fehler: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler während des Fitness-Browserablaufs.');
  console.log('HalDo Fitness main-shell browser regression: ' + checks.length + '/' + checks.length + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

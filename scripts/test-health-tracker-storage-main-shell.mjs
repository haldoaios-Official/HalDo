import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.webp':'image/webp'
};
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.resolve(ROOT, '.' + pathname);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const stat = await fs.stat(file);
    if (!stat.isFile()) {
      res.writeHead(404).end();
      return;
    }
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
let page;
const checks = [];
const pageErrors = [];
function pass(message) {
  checks.push(message);
  console.log('PASS ' + message);
}
async function failNextWrite(key) {
  await page.evaluate(storageKey => {
    if (window.__haldoStorageRestore) throw new Error('Storage failure injection is already active.');
    const fullKey = 'haldo_' + storageKey;
    const original = Storage.prototype.setItem;
    window.__haldoStorageRestore = function () {
      Storage.prototype.setItem = original;
      delete window.__haldoStorageRestore;
    };
    Storage.prototype.setItem = function (name, value) {
      if (name === fullKey) {
        throw new DOMException('Injected storage quota failure', 'QuotaExceededError');
      }
      return original.call(this, name, value);
    };
  }, key);
}
async function restoreStorage() {
  await page.evaluate(() => {
    if (typeof window.__haldoStorageRestore === 'function') window.__haldoStorageRestore();
  });
}
async function failNextStoreWrite(key) {
  await page.evaluate(storageKey => {
    if (window.__haldoStoreSetRestore) throw new Error('Store failure injection is already active.');
    const store = window.HalDo && window.HalDo.Store;
    if (!store || typeof store.set !== 'function') throw new Error('HalDo.Store.set is unavailable.');
    const original = store.set;
    window.__haldoStoreSetRestore = function () {
      store.set = original;
      delete window.__haldoStoreSetRestore;
    };
    store.set = function (name, value) {
      if (name === storageKey) return false;
      return original.call(this, name, value);
    };
  }, key);
}
async function restoreStoreWrite() {
  await page.evaluate(() => {
    if (typeof window.__haldoStoreSetRestore === 'function') window.__haldoStoreSetRestore();
  });
}
async function clearToasts() {
  await page.evaluate(() => {
    const container = document.getElementById('toasts');
    if (container) container.innerHTML = '';
  });
}
async function resetSoundCalls() {
  await page.evaluate(() => { window.__haldoSoundEvents = []; });
}
async function assertNoSuccessSound() {
  const events = await page.evaluate(() => window.__haldoSoundEvents || []);
  assert.equal(events.includes('success'), false, 'A failed storage write must not play the success sound: ' + events.join(','));
}
async function assertSuccessSound() {
  const events = await page.evaluate(() => window.__haldoSoundEvents || []);
  assert.equal(events.includes('success'), true, 'A successful storage write should retain its success feedback.');
}
async function assertNoSuccessToast(text) {
  const messages = await page.locator('#toasts .toast').allTextContents();
  assert.equal(messages.some(value => value.includes(text)), false, 'A failed storage write must not show a success toast: ' + messages.join(' | '));
}
async function waitError(text) {
  await page.locator('#toasts .toast').filter({hasText:new RegExp(text, 'i')}).last().waitFor({state:'visible'});
}
async function stored(key) {
  return page.evaluate(storageKey => {
    const raw = localStorage.getItem(storageKey);
    return raw === null ? null : JSON.parse(raw);
  }, key);
}
async function route(id) {
  await page.evaluate(appId => window.HalDo.Launch({id:appId}), id);
  const appWelcome = page.locator('#haldo-v161-welcome');
  if (await appWelcome.count()) {
    await appWelcome.locator('.h161-button').click({force:true});
    await appWelcome.waitFor({state:'detached',timeout:10000});
  }
  await page.waitForTimeout(120);
}
async function closeWelcome() {
  const welcome = page.locator('#haldo-v161-welcome');
  if (await welcome.count()) {
    const firstButton = welcome.locator('.h161-button').first();
    if (await firstButton.isVisible().catch(() => false)) {
      await firstButton.click();
      await welcome.waitFor({state:'detached',timeout:10000}).catch(() => {});
    }
  }
}

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  browser = await chromium.launch({headless:true});
  page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(20000);
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:' + port + '/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => !!(
    window.HalDo && typeof window.HalDo.Launch === 'function' &&
    window.HalDo.Store && typeof window.HalDo.Store.setOrThrow === 'function' &&
    window.HalDo.Water && window.HalDo.Mood && window.HalDo.Sleep && window.HalDo.Fitness
  ), null, {timeout:30000});
  await page.waitForTimeout(300);
  await closeWelcome();
  await page.evaluate(() => {
    if (window.HalDo.Sound) {
      window.HalDo.Sound.setEnabled(false);
      const originalPlay = window.HalDo.Sound.play.bind(window.HalDo.Sound);
      window.__haldoSoundEvents = [];
      window.HalDo.Sound.play = (...args) => {
        window.__haldoSoundEvents.push(args[0]);
        return originalPlay(...args);
      };
    }
  });
  pass('Die echte index.html-Haupt-Shell lädt Wasser, Stimmung, Schlaf und Fitness samt Launcher.');

  // Water tracker: daily rollover is staged and only persisted after a successful write.
  await page.evaluate(() => localStorage.setItem('haldo_water_v1', JSON.stringify({
    today:5, goal:10, date:'HalDo-CI-previous-day'
  })));
  await clearToasts();
  await failNextWrite('water_v1');
  await route('water');
  const water = page.locator('#wtr-root');
  await water.waitFor({state:'visible'});
  await waitError('Wasserdaten konnten nicht gespeichert werden');
  assert.match(await water.innerText(), /0\/10/);
  assert.deepEqual(await stored('haldo_water_v1'), {
    today:5, goal:10, date:'HalDo-CI-previous-day'
  });
  await restoreStorage();
  await water.locator('#w-plus').click();
  await page.waitForFunction(() => {
    const value = JSON.parse(localStorage.getItem('haldo_water_v1') || 'null');
    return value && value.today === 1 && value.goal === 10;
  });
  assert.match(await water.innerText(), /1\/10/);
  pass('Wasser: fehlgeschlagener Tageswechsel überschreibt keine alten Werte; nach Retry wird der neue Tag mit dem ersten Glas korrekt gespeichert.');

  // Water increment: no in-memory mutation or success sound is committed after a failed write.
  await clearToasts();
  await resetSoundCalls();
  await failNextWrite('water_v1');
  await water.locator('#w-plus').click();
  await waitError('Wasserdaten konnten nicht gespeichert werden');
  await assertNoSuccessSound();
  assert.match(await water.innerText(), /1\/10/);
  assert.equal((await stored('haldo_water_v1')).today, 1);
  await restoreStorage();
  await resetSoundCalls();
  await water.locator('#w-plus').click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('haldo_water_v1')).today === 2);
  assert.match(await water.innerText(), /2\/10/);
  await assertSuccessSound();
  pass('Wasser: ein fehlgeschlagenes Glas-Update bleibt beim bestätigten Stand; ein erneuter Klick speichert genau eine Erhöhung.');

  // Mood tracker: failure does not display a newly recorded mood as saved.
  await page.evaluate(() => localStorage.removeItem('haldo_haldo_mood_v1'));
  await route('mood');
  const mood = page.locator('#mood-root');
  await mood.waitFor({state:'visible'});
  await clearToasts();
  await resetSoundCalls();
  await failNextWrite('haldo_mood_v1');
  await mood.locator('[data-mood="4"]').click();
  await waitError('Stimmungsdaten konnten nicht gespeichert werden');
  await assertNoSuccessSound();
  await assertNoSuccessToast('Stimmung gespeichert');
  assert.equal(await stored('haldo_haldo_mood_v1'), null);
  assert.match(await mood.innerText(), /0 Einträge/);
  await restoreStorage();
  await resetSoundCalls();
  await mood.locator('[data-mood="4"]').click();
  await page.waitForFunction(() => {
    const value = JSON.parse(localStorage.getItem('haldo_haldo_mood_v1') || '[]');
    return value.length === 1 && value[0].score === 4;
  });
  assert.match(await mood.innerText(), /1 Einträge/);
  await assertSuccessSound();
  pass('Stimmung: ein nicht gespeicherter Eintrag wird weder als Erfolg gemeldet noch in der Übersicht gezählt; Retry persistiert den Wert.');

  // Sleep tracker: keep the hours input intact for retry.
  await page.evaluate(() => localStorage.removeItem('haldo_haldo_sleep_v1'));
  await route('sleep');
  const sleep = page.locator('#sl-root');
  await sleep.waitFor({state:'visible'});
  const hours = sleep.locator('#sl-hours');
  await hours.fill('7.5');
  await clearToasts();
  await resetSoundCalls();
  await failNextWrite('haldo_sleep_v1');
  await sleep.locator('#sl-add').click();
  await waitError('Schlafdaten konnten nicht gespeichert werden');
  await assertNoSuccessSound();
  assert.equal(await hours.inputValue(), '7.5');
  assert.equal(await stored('haldo_haldo_sleep_v1'), null);
  await restoreStorage();
  await resetSoundCalls();
  await sleep.locator('#sl-add').click();
  await page.waitForFunction(() => {
    const value = JSON.parse(localStorage.getItem('haldo_haldo_sleep_v1') || '[]');
    return value.length === 1 && value[0].hours === 7.5;
  });
  await assertSuccessSound();
  pass('Schlaf: die Stunden-Eingabe bleibt bei Speicherfehler erhalten und wird nach dem Retry gespeichert.');

  // Fitness Pro: a rejected app-scoped write must not mutate visible or persisted training history.
  await page.evaluate(() => {
    localStorage.removeItem('haldo_haldo_fitness_v1');
    localStorage.removeItem('haldo_fitness:state');
  });
  await route('fitness');
  const fitness = page.locator('.hfit-root').last();
  await fitness.waitFor({state:'visible'});
  await fitness.locator('[data-fit-tab="training"]').click();
  await fitness.locator('#fit-plan').selectOption('Ganzkörper');
  await fitness.locator('#fit-duration').fill('40');
  await fitness.locator('#fit-note').fill('Storage retry check');
  await clearToasts();
  await resetSoundCalls();
  await failNextStoreWrite('fitness:state');
  await fitness.locator('[data-fit-action="save-workout"]').click();
  await waitError('Speichern fehlgeschlagen');
  await assertNoSuccessSound();
  const fitnessStateBeforeFailure = await stored('haldo_fitness:state');
  assert.ok(fitnessStateBeforeFailure, 'Fitness first-launch migration must persist its initial app-scoped state.');
  assert.equal(fitnessStateBeforeFailure.activities.length, 0, 'Initial Fitness state must contain no workout entries.');
  assert.deepEqual(await stored('haldo_fitness:state'), fitnessStateBeforeFailure,
    'A rejected Fitness write must preserve the exact last persisted state.');
  assert.equal(await page.evaluate(() => window.HalDo.Fitness.summary().activities),0,
    'A rejected write must not add an in-memory workout.');
  await restoreStoreWrite();
  await resetSoundCalls();
  await fitness.locator('[data-fit-action="save-workout"]').click();
  await page.waitForFunction(() => {
    const value = JSON.parse(localStorage.getItem('haldo_fitness:state') || 'null');
    return value && value.activities.length === 1 && value.activities[0].title === 'Ganzkörper';
  });
  await assertSuccessSound();
  pass('Fitness Pro: fehlgeschlagene app-scoped Trainings-Speicherung wird nicht als Erfolg gemeldet; Retry speichert genau einen Datensatz.');


  await restoreStorage();
  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler in den vier geprüften Tracker-Abläufen.');
  console.log('HalDo health tracker storage regressions: ' + checks.length + '/' + checks.length + ' checks passed.');
} finally {
  if (page) {
    try { await restoreStorage(); } catch {}
  }
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

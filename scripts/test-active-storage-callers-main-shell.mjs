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
    const routePath = pathname.startsWith('/apps/') ? '/HalDo' + pathname : pathname;
    const file = path.resolve(ROOT, '.' + routePath);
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
async function clearStorage(key) {
  await page.evaluate(storageKey => localStorage.removeItem('haldo_' + storageKey), key);
}
async function clearToasts() {
  await page.evaluate(() => {
    const container = document.getElementById('toasts');
    if (container) container.innerHTML = '';
  });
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
async function waitStorageError() {
  await page.locator('#toasts .toast').filter({hasText:/Speichern (nicht möglich|fehlgeschlagen)/i}).last().waitFor({state:'visible'});
  const messages = await page.locator('#toasts .toast').allTextContents();
  assert.equal(messages.some(value => /gespeichert|gelöscht|aktualisiert|erledigt/i.test(value)), false,
    'A failed storage write must not produce a success toast: ' + messages.join(' | '));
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
    window.HalDo &&
    window.HalDo.Store && typeof window.HalDo.Store.setOrThrow === 'function' &&
    window.HalDo.Reminders && typeof window.HalDo.Reminders.open === 'function' &&
    window.HalDo.Shopping && typeof window.HalDo.Shopping.open === 'function' &&
    window.HalDo.AufgabenPro && typeof window.HalDo.AufgabenPro.open === 'function' &&
    window.HalDo.KalenderPro && typeof window.HalDo.KalenderPro.open === 'function' &&
    window.HalDo.KontaktePro && typeof window.HalDo.KontaktePro.open === 'function'
  ), null, {timeout:30000});
  await page.waitForTimeout(300);

  const welcome = page.locator('#haldo-v161-welcome');
  if (await welcome.count()) {
    await welcome.locator('.h161-button').first().click();
    await welcome.waitFor({state:'detached',timeout:10000});
  }
  await page.evaluate(() => { if (window.HalDo.Sound) window.HalDo.Sound.setEnabled(false); });
  pass('Die echte index.html-Haupt-Shell lädt die v153-, v155- und v156-Module.');

  // v153 Reminders: failed create retains its form; failed state update keeps persisted state.
  await clearStorage('v153_reminders');
  await page.evaluate(() => window.HalDo.Reminders.open());
  const reminders = page.locator('.hdp153-root').last();
  await reminders.waitFor({state:'visible'});
  const reminderTitle = reminders.locator('[data-rem-form] input[name="title"]');
  await clearToasts();
  await failNextWrite('v153_reminders');
  await reminderTitle.fill('CI Erinnerung Storage Regression');
  await reminders.locator('[data-rem-form] button[type="submit"]').click();
  await waitStorageError();
  assert.equal(await reminderTitle.inputValue(), 'CI Erinnerung Storage Regression');
  assert.equal(await page.evaluate(() => window.HalDo.Reminders.all().length), 0);
  await restoreStorage();
  await reminders.locator('[data-rem-form] button[type="submit"]').click();
  await page.waitForFunction(() => window.HalDo.Reminders.all().length === 1);
  pass('v153 Erinnerungen: fehlgeschlagene Neuanlage meldet den Fehler, behält den Formularentwurf und speichert nach erneutem Versuch.');

  const reminderId = await page.evaluate(() => window.HalDo.Reminders.all()[0].id);
  await clearToasts();
  await failNextWrite('v153_reminders');
  await reminders.locator('[data-rem-toggle="' + reminderId + '"]').click();
  await waitStorageError();
  assert.equal(await page.evaluate(() => window.HalDo.Reminders.all()[0].done), false);
  assert.equal(await reminders.locator('[data-rem-toggle="' + reminderId + '"]').isChecked(), false);
  await restoreStorage();
  await reminders.locator('[data-rem-toggle="' + reminderId + '"]').click();
  await page.waitForFunction(() => window.HalDo.Reminders.all()[0].done === true);
  pass('v153 Erinnerungen: ein fehlgeschlagenes Erledigt-Update wird nicht übernommen; die Checkbox zeigt den bestätigten Speicherstand.');

  // v153 Shopping: the same contract applies to item creation and the bought state.
  await clearStorage('v153_shopping');
  await page.evaluate(() => window.HalDo.Shopping.open());
  const shopping = page.locator('.hdp153-root').last();
  await shopping.waitFor({state:'visible'});
  const shoppingName = shopping.locator('[data-shop-form] input[name="name"]');
  await clearToasts();
  await failNextWrite('v153_shopping');
  await shoppingName.fill('CI Einkauf Storage Regression');
  await shopping.locator('[data-shop-form] button[type="submit"]').click();
  await waitStorageError();
  assert.equal(await shoppingName.inputValue(), 'CI Einkauf Storage Regression');
  assert.equal(await page.evaluate(() => window.HalDo.Shopping.all().length), 0);
  await restoreStorage();
  await shopping.locator('[data-shop-form] button[type="submit"]').click();
  await page.waitForFunction(() => window.HalDo.Shopping.all().length === 1);
  pass('v153 Einkaufsliste: Schreibfehler bleibt sichtbar und der Artikelentwurf kann nach Behebung erneut gespeichert werden.');

  const shoppingId = await page.evaluate(() => window.HalDo.Shopping.all()[0].id);
  await clearToasts();
  await failNextWrite('v153_shopping');
  await shopping.locator('[data-shop-toggle="' + shoppingId + '"]').click();
  await waitStorageError();
  assert.equal(await page.evaluate(() => window.HalDo.Shopping.all()[0].done), false);
  assert.equal(await shopping.locator('[data-shop-toggle="' + shoppingId + '"]').isChecked(), false);
  await restoreStorage();
  await shopping.locator('[data-shop-toggle="' + shoppingId + '"]').click();
  await page.waitForFunction(() => window.HalDo.Shopping.all()[0].done === true);
  pass('v153 Einkaufsliste: ein nicht gespeicherter Kaufstatus bleibt unverändert und wird nach erfolgreichem Retry gespeichert.');

  // v155 Tasks: create and completion are durable-or-fail, never false-success.
  await clearStorage('haldo_tasks_v1');
  await page.evaluate(() => window.HalDo.AufgabenPro.open());
  const tasks = page.locator('.hdp155-root').last();
  await tasks.waitFor({state:'visible'});
  const taskTitle = tasks.locator('[data-task-form] input[name="title"]');
  await clearToasts();
  await failNextWrite('haldo_tasks_v1');
  await taskTitle.fill('CI Aufgabe Storage Regression');
  await tasks.locator('[data-task-form] button[type="submit"]').click();
  await waitStorageError();
  assert.equal(await taskTitle.inputValue(), 'CI Aufgabe Storage Regression');
  assert.equal(await page.evaluate(() => window.HalDo.AufgabenPro.all().length), 0);
  await restoreStorage();
  await tasks.locator('[data-task-form] button[type="submit"]').click();
  await page.waitForFunction(() => window.HalDo.AufgabenPro.all().length === 1);
  pass('v155 Aufgaben: fehlgeschlagene Anlage behält den Entwurf; erfolgreicher Retry persistiert den Task.');

  const taskId = await page.evaluate(() => window.HalDo.AufgabenPro.all()[0].id);
  await clearToasts();
  await failNextWrite('haldo_tasks_v1');
  await tasks.locator('[data-task-toggle="' + taskId + '"]').click();
  await waitStorageError();
  assert.equal(await page.evaluate(() => window.HalDo.AufgabenPro.all()[0].done), false);
  assert.equal(await tasks.locator('[data-task-toggle="' + taskId + '"]').isChecked(), false);
  await restoreStorage();
  await tasks.locator('[data-task-toggle="' + taskId + '"]').click();
  await page.waitForFunction(() => window.HalDo.AufgabenPro.all()[0].done === true);
  pass('v155 Aufgaben: fehlgeschlagene Statusänderung wird zurückgesetzt und nur ein bestätigter Zustand angezeigt.');

  // v155 Calendar: test the real three-zone event form and fail-safe persistence.
  await clearStorage('haldo_calendar_v1');
  await page.evaluate(() => window.HalDo.KalenderPro.open());
  const calendar = page.locator('.hdp155-calendar-root').last();
  await calendar.waitFor({state:'visible'});
  await calendar.locator('[data-cal-add]').waitFor({state:'visible'});
  const eventDate = await page.evaluate(() => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  });
  await calendar.locator('[data-cal-add]').click();
  await calendar.locator('[data-cal-event-form]').waitFor({state:'visible'});
  await calendar.locator('[data-cal-event-form] [name="title"]').fill('CI Kalender Storage Regression');
  await calendar.locator('[data-cal-event-form] [name="date"]').fill(eventDate);
  await calendar.locator('[data-cal-event-form] [name="time"]').fill('10:00');
  await calendar.locator('[data-cal-event-form] [name="category"]').selectOption('Persönlich');
  await calendar.locator('[data-cal-event-form] [name="location"]').fill('CI Test');
  await calendar.locator('[data-cal-event-form] [name="notes"]').fill('Storage Regression');
  await clearToasts();
  await failNextWrite('haldo_calendar_v1');
  await calendar.locator('[data-cal-event-form] button[type="submit"]').click();
  await waitStorageError();
  assert.equal(await page.evaluate(() => window.HalDo.KalenderPro.all().length), 0);
  assert.equal(await calendar.locator('[data-cal-event-form]').count(), 1,
    'A failed write must preserve the open event form and its draft.');
  await clearToasts();
  await restoreStorage();
  await calendar.locator('[data-cal-event-form] button[type="submit"]').click();
  await page.waitForFunction(() => window.HalDo.KalenderPro.all().length === 1);
  pass('v155 Kalender: ein fehlgeschlagener Speichervorgang erzeugt keinen Termin; das Formular bleibt erhalten und ein Retry speichert ihn.');

  const eventId = await page.evaluate(() => window.HalDo.KalenderPro.all()[0].id);
  await clearToasts();
  await failNextWrite('haldo_calendar_v1');
  page.once('dialog', dialog => dialog.accept());
  await calendar.locator('[data-cal-delete="' + eventId + '"]').click();
  await waitStorageError();
  assert.equal(await page.evaluate(() => window.HalDo.KalenderPro.all().length), 1);
  await restoreStorage();
  page.once('dialog', dialog => dialog.accept());
  await calendar.locator('[data-cal-delete="' + eventId + '"]').click();
  await page.waitForFunction(() => window.HalDo.KalenderPro.all().length === 0);
  pass('v155 Kalender: Löschen wird erst nach erfolgreichem Schreiben bestätigt; bei Fehler bleibt der Termin bestehen.');

  // v156 Contacts: stage a new array and only publish it after storage succeeds.
  await clearStorage('haldo_v156_contacts');
  await page.evaluate(() => window.HalDo.KontaktePro.open());
  const contacts = page.locator('.hdp156-root').last();
  await contacts.waitFor({state:'visible'});
  await contacts.locator('[data-contact-new]').waitFor({state:'visible'});
  await contacts.locator('[data-contact-new]').click();
  const contactFirst = contacts.locator('[data-contact-form] input[name="first"]');
  await clearToasts();
  await failNextWrite('haldo_v156_contacts');
  await contactFirst.fill('HalDo CI');
  await contacts.locator('[data-contact-form] button[type="submit"]').click();
  await waitStorageError();
  assert.equal(await contactFirst.inputValue(), 'HalDo CI');
  assert.equal(await page.evaluate(() => window.HalDo.KontaktePro.all().length), 0);
  assert.match(await page.evaluate(() => window.HalDo.KontaktePro.summary()), /0 Kontakte/);
  await restoreStorage();
  await contacts.locator('[data-contact-form] button[type="submit"]').click();
  await page.waitForFunction(() => window.HalDo.KontaktePro.all().length === 1);
  pass('v156 Kontakte: ein Kontaktentwurf bleibt bei Speicherfehler im Formular; der Retry speichert den Datensatz.');

  const contactId = await page.evaluate(() => window.HalDo.KontaktePro.all()[0].id);
  await clearToasts();
  await failNextWrite('haldo_v156_contacts');
  await contacts.locator('[data-contact-fav="' + contactId + '"]').click();
  await waitStorageError();
  assert.equal(await page.evaluate(() => window.HalDo.KontaktePro.all()[0].favorite), false);
  assert.match(await page.evaluate(() => window.HalDo.KontaktePro.summary()), /0 Favoriten/);
  await restoreStorage();
  await contacts.locator('[data-contact-fav="' + contactId + '"]').click();
  await page.waitForFunction(() => window.HalDo.KontaktePro.all()[0].favorite === true);
  pass('v156 Kontakte: Favoritenstatus ändert sich erst nach bestätigter Speicherung.');

  await clearToasts();
  await failNextWrite('haldo_v156_contacts');
  page.once('dialog', dialog => dialog.accept());
  await contacts.locator('[data-contact-delete="' + contactId + '"]').click();
  await waitStorageError();
  assert.equal(await page.evaluate(() => window.HalDo.KontaktePro.all().length), 1);
  assert.equal(await contacts.locator('[data-contact-delete="' + contactId + '"]').count(), 1);
  await restoreStorage();
  page.once('dialog', dialog => dialog.accept());
  await contacts.locator('[data-contact-delete="' + contactId + '"]').click();
  await page.waitForFunction(() => window.HalDo.KontaktePro.all().length === 0);
  pass('v156 Kontakte: Löschen veröffentlicht den neuen Kontaktbestand erst nach erfolgreichem Schreibvorgang.');

  await restoreStorage();
  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler in den fünf geprüften v153/v155/v156-Abläufen.');
  console.log('HalDo active storage callers: ' + checks.length + '/' + checks.length + ' checks passed.');
} finally {
  if (page) {
    try { await restoreStorage(); } catch {}
  }
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.resolve(ROOT, '.' + pathname);
    if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type':MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-store' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});

let browser;
const pageErrors = [];
let passed = 0;
const pass = label => { passed++; console.log('PASS ' + label); };
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const base = 'http://127.0.0.1:' + address.port;
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  await page.goto(base + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.Notes && typeof window.HalDo.Notes.open === 'function'), null, { timeout:30000 });

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  const payload = '<img src=x onerror="window.haldoNotesXss = true">';
  const windowId = await page.evaluate(value => {
    document.querySelectorAll('.window, .win-pro').forEach(win => win.remove());
    localStorage.setItem('haldo_haldo_notes_v1', JSON.stringify([
      { id:value, title:value, body:value, cat:value, ts:Date.now() }
    ]));
    window.haldoNotesXss = false;
    return window.HalDo.Notes.open();
  }, payload);
  const win = page.locator('#' + windowId);
  const root = win.locator('#nt-root');
  await root.waitFor({ state:'visible', timeout:10000 });
  await root.locator('.nt-note').first().waitFor({ state:'visible', timeout:10000 });
  assert.equal(await root.locator('img,svg,script').count(), 0);
  assert.equal(await page.evaluate(() => window.haldoNotesXss), false);
  assert.match(await root.textContent(), /<img src=x onerror=/);
  pass('Aktive Notes-Advanced-Liste rendert Titel, Vorschau und Kategorie als Klartext; HTML/Script wird nicht ausgeführt.');

  await root.locator('#nt-search').fill(payload);
  assert.equal(await root.locator('#nt-search').inputValue(), payload);
  assert.equal(await root.locator('img,svg,script').count(), 0);
  assert.equal(await page.evaluate(() => window.haldoNotesXss), false);
  assert.equal(await root.locator('.nt-note').count(), 1);
  pass('Suche behandelt manipulierte Eingaben als Text und rendert keine HTML-Elemente.');

  await root.locator('#nt-search').fill('');
  await root.locator('#nt-new').dispatchEvent('click');
  const editorDebug = await root.evaluate(element => ({
    titleCount: element.querySelectorAll('#nt-title').length,
    saveCount: element.querySelectorAll('#nt-save').length,
    html: element.innerHTML.slice(0, 900)
  }));
  console.log('DEBUG Notes editor: ' + JSON.stringify(editorDebug));
  const titleValue = '<svg onload="window.haldoNotesXss = true">Mein Titel</svg>';
  const bodyValue = 'Text <script>window.haldoNotesXss = true</script> mit Inhalt';
  await root.locator('#nt-title').fill(titleValue);
  await root.locator('#nt-body').fill(bodyValue);
  await root.locator('#nt-save').dispatchEvent('click');
  assert.match(await root.textContent(), /Mein Titel/);
  assert.match(await root.textContent(), /Text <script>/);
  assert.equal(await root.locator('img,svg,script').count(), 0);
  assert.equal(await page.evaluate(() => window.haldoNotesXss), false);
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('haldo_haldo_notes_v1')));
  assert.equal(saved[0].title, titleValue);
  assert.equal(saved[0].body, bodyValue);
  pass('Neue Notizen behalten Titel und Inhalt vollständig im lokalen Store und zeigen sie sicher an.');

  await root.locator('.nt-note').first().dispatchEvent('click');
  await root.locator('#nt-title').fill('Bearbeiteter <b>Titel</b>');
  await root.locator('#nt-body').fill('Bearbeiteter <script>Text</script>');
  await root.locator('#nt-save').dispatchEvent('click');
  assert.match(await root.textContent(), /Bearbeiteter <b>Titel<\/b>/);
  assert.equal(await root.locator('b,script').count(), 0);
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('haldo_haldo_notes_v1')));
  assert.equal(saved[0].title, 'Bearbeiteter <b>Titel</b>');
  assert.equal(saved[0].body, 'Bearbeiteter <script>Text</script>');
  pass('Bearbeiten und Zurückspeichern bleiben funktionsfähig; Nutzereingaben werden nicht als Markup interpretiert.');

  await root.locator('.nt-note').first().locator('.nt-delete').dispatchEvent('click');
  const afterDelete = await page.evaluate(() => JSON.parse(localStorage.getItem('haldo_haldo_notes_v1')));
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].title, payload);
  pass('Löschen einer Notiz funktioniert weiterhin und entfernt nur den gewählten Eintrag.');

  await page.evaluate(() => {
    localStorage.removeItem('haldo_haldo_notes_v1');
  });
  const emptyWindowId = await page.evaluate(() => window.HalDo.Notes.open());
  const emptyRoot = page.locator('#' + emptyWindowId).locator('#nt-root');
  await emptyRoot.getByText('Keine Notizen', { exact:true }).waitFor({ timeout:10000 });
  pass('Leere Notizliste zeigt weiterhin den vorgesehenen Hinweis.');

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler während der Notes-Regression.');
  console.log('HalDo Notes safe rendering: ' + passed + '/' + passed + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

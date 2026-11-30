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
  await page.goto(base + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.Notes && window.HalDo.Store), null, { timeout:30000 });

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  const payload = '<img src=x onerror="window.haldoNotesXss = true">';
  const openState = await page.evaluate(value => {
    document.querySelectorAll('.window').forEach(win => win.remove());
    localStorage.setItem('haldo_notes_v1', JSON.stringify([{ title:value, body:value, ts:1 }]));
    window.haldoNotesXss = false;
    window.HalDo.Notes.open();
    return {
      winLayerExists: !!document.getElementById('winLayer'),
      windowCount: document.querySelectorAll('.window').length,
      winProCount: document.querySelectorAll('.win-pro').length,
      notesListCount: document.querySelectorAll('#notes-list').length,
      notesOpenType: typeof window.HalDo.Notes.open,
      winOpenType: typeof window.HalDo.Win.open,
      winOpenSource: window.HalDo.Win.open.toString().slice(0, 180),
      windowHtml: document.querySelector('.win-pro')?.innerHTML.slice(-500) || ''
    };
  }, payload);
  console.log('DEBUG Notes open: ' + JSON.stringify(openState));
  const list = page.locator('#notes-list');
  await list.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(value => document.querySelector('#notes-list')?.textContent.includes(value), payload, { timeout:10000 });
  await page.waitForTimeout(150);
  assert.equal(await list.locator('img,svg,script').count(), 0);
  assert.equal(await page.evaluate(() => window.haldoNotesXss), false);
  assert.match(await list.textContent(), /<img src=x onerror=/);
  pass('Gespeicherte Notiz-Titel und -Texte werden als Klartext gerendert; HTML/Script wird nicht ausgeführt.');

  const titleValue = '<svg onload="window.haldoNotesXss = true">Mein Titel</svg>';
  const bodyValue = 'Text <script>window.haldoNotesXss = true</script> mit Inhalt';
  await page.locator('#note-title').fill(titleValue);
  await page.locator('#note-body').fill(bodyValue);
  await page.locator('#note-save').dispatchEvent('click');
  assert.match(await list.textContent(), /Mein Titel/);
  assert.match(await list.textContent(), /Text <script>/);
  assert.equal(await list.locator('svg,script').count(), 0);
  assert.equal(await page.evaluate(() => window.haldoNotesXss), false);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('haldo_notes_v1')));
  assert.equal(saved[0].title, titleValue);
  assert.equal(saved[0].body, bodyValue);
  pass('Speichern, lokaler Store und sofortige Anzeige behalten den vollständigen Notiztext unverändert.');

  await page.evaluate(() => {
    localStorage.removeItem('haldo_notes_v1');
    document.querySelectorAll('.window').forEach(win => win.remove());
    window.HalDo.Notes.open();
  });
  await page.waitForFunction(() => document.querySelector('#notes-list')?.textContent.includes('Keine Notizen'), null, { timeout:10000 });
  assert.equal((await page.locator('#notes-list').textContent()).trim(), 'Keine Notizen');
  pass('Leere Notizliste zeigt weiterhin den vorgesehenen Hinweis.');

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler während der Notes-Regression.');
  console.log('HalDo Notes safe rendering: ' + passed + '/' + passed + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const requests = [];
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (url.pathname === '/mock-api') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const record = {
      method:req.method,
      body:Buffer.concat(chunks).toString('utf8'),
      cookie:req.headers.cookie || '',
      contentType:req.headers['content-type'] || ''
    };
    requests.push(record);
    const status = Number(url.searchParams.get('status') || 200);
    res.writeHead(status, { 'Content-Type':url.searchParams.get('html') === '1' ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8' });
    res.end(url.searchParams.get('html') === '1' ? '<script>window.apiTesterInjected = true</script><b>plain response</b>' : JSON.stringify({ ok:true, method:req.method, body:record.body }));
    return;
  }
  if (url.pathname === '/large-api') {
    res.writeHead(200, { 'Content-Type':'text/plain; charset=utf-8' });
    res.end('x'.repeat(1024 * 1024 + 64));
    return;
  }
  if (url.pathname === '/slow-api') {
    setTimeout(() => {
      if (!res.destroyed) {
        res.writeHead(200, { 'Content-Type':'application/json' });
        res.end('{"late":true}');
      }
    }, 17000);
    return;
  }
  try {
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
const errors = [];
let passed = 0;
const pass = label => { passed++; console.log('PASS ' + label); };
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const base = 'http://127.0.0.1:' + address.port;
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.ApiTester && typeof window.HalDo.ApiTester.open === 'function'), null, { timeout:30000 });

  // The shared welcome is inserted after shell startup; wait for its real
  // appearance instead of racing a count() check against the delayed overlay.
  const welcomeRoot = page.locator('#haldo-v161-welcome');
  await welcomeRoot.waitFor({ state:'visible', timeout:10000 });
  const welcome = welcomeRoot.locator('.h161-button').first();
  await welcome.waitFor({ state:'visible', timeout:5000 });
  await welcome.click();
  await welcomeRoot.waitFor({ state:'detached', timeout:10000 });

  await page.evaluate(() => {
    document.cookie = 'haldo_api_tester_cookie=must-not-send; path=/; SameSite=Lax';
    window.HalDo.ApiTester.open();
  });
  const method = page.locator('#at-m');
  const url = page.locator('#at-u');
  const body = page.locator('#at-b');
  const send = page.locator('#at-go');
  const output = page.locator('#at-out');
  await send.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(() => document.querySelector('#at-go')?.dataset.apiTesterReady === 'true', null, { timeout:5000 });
  pass('API-Tester öffnet mit den vorhandenen GET/POST/PUT/DELETE-Steuerelementen.');

  await url.fill(base + '/mock-api');
  await send.click();
  await page.getByText('Status: 200 OK', { exact:false }).waitFor({ timeout:5000 });
  assert.match(await output.textContent(), /"ok": true/);
  assert.equal(requests.at(-1).method, 'GET');
  assert.equal(requests.at(-1).cookie, '');
  pass('GET liefert Status und JSON; Browser-Cookies werden nicht mitgesendet.');

  await method.selectOption('POST');
  await body.fill('{"hello":"HalDo","count":3}');
  await send.click();
  await page.getByText('"method": "POST"', { exact:false }).waitFor({ timeout:5000 });
  assert.equal(requests.at(-1).body, '{"hello":"HalDo","count":3}');
  assert.equal(requests.at(-1).cookie, '');
  pass('POST sendet gültiges JSON und keine Browser-Cookies.');

  await method.selectOption('PUT');
  await body.fill('{"updated":true}');
  await send.click();
  await page.getByText('"method": "PUT"', { exact:false }).waitFor({ timeout:5000 });
  assert.equal(requests.at(-1).body, '{"updated":true}');
  pass('PUT sendet den JSON-Body korrekt.');

  await method.selectOption('DELETE');
  await body.fill('{"mustNotSend":true}');
  await send.click();
  await page.getByText('"method": "DELETE"', { exact:false }).waitFor({ timeout:5000 });
  assert.equal(requests.at(-1).body, '');
  pass('DELETE bleibt body-frei wie in der bisherigen Oberfläche.');

  const countBeforeInvalid = requests.length;
  await method.selectOption('GET');
  await url.fill('javascript:alert(1)');
  await send.click();
  assert.match(await output.textContent(), /Ungültige URL/);
  assert.equal(requests.length, countBeforeInvalid);
  pass('Nicht-HTTP(S)-Protokolle werden vor dem Netzwerkaufruf abgewiesen.');

  await url.fill('https://user:secret@example.com/data');
  await send.click();
  assert.match(await output.textContent(), /Anmeldedaten in der URL sind nicht erlaubt/);
  assert.equal(requests.length, countBeforeInvalid);
  pass('URLs mit eingebetteten Zugangsdaten werden abgewiesen.');

  await url.fill('http://example.com/data');
  await send.click();
  assert.match(await output.textContent(), /Nur HTTPS-Adressen sind erlaubt/);
  assert.equal(requests.length, countBeforeInvalid);
  pass('Unverschlüsseltes HTTP zu externen Hosts wird abgewiesen.');

  await url.fill(base + '/mock-api');
  await method.selectOption('POST');
  await body.fill('{bad json');
  await send.click();
  assert.match(await output.textContent(), /Ungültiger JSON-Body/);
  assert.equal(requests.length, countBeforeInvalid);
  pass('Ungültiger JSON-Body wird vor dem Senden erkannt.');

  await body.fill('x'.repeat(64 * 1024 + 1));
  await send.click();
  assert.match(await output.textContent(), /Request-Body überschreitet das Limit von 64 KiB/);
  assert.equal(requests.length, countBeforeInvalid);
  pass('Request-Bodies über 64 KiB werden ohne Netzwerkaufruf abgewiesen.');

  await method.selectOption('GET');
  await body.fill('');
  await url.fill(base + '/mock-api?status=503');
  await send.click();
  await page.getByText('HTTP-Fehlerantwort', { exact:false }).waitFor({ timeout:5000 });
  assert.match(await output.textContent(), /Status: 503/);
  pass('HTTP-Fehlerstatus wird sichtbar als Fehlerantwort ausgewiesen.');

  await url.fill(base + '/mock-api?html=1');
  await send.click();
  await page.getByText('plain response', { exact:false }).waitFor({ timeout:5000 });
  const injected = await page.evaluate(() => window.apiTesterInjected === true);
  assert.equal(injected, false);
  pass('Antworttext wird als Text ausgegeben; HTML/Script wird nicht in die Oberfläche injiziert.');

  await url.fill(base + '/large-api');
  await send.click();
  await page.getByText('Antwort überschreitet das Limit von 1 MiB', { exact:false }).waitFor({ timeout:5000 });
  pass('Antworten über 1 MiB werden beim Stream-Lesen abgebrochen, bevor sie vollständig gepuffert werden.');

  await url.fill(base + '/slow-api');
  await send.click();
  await page.waitForFunction(() => document.querySelector('#at-go')?.disabled === true, null, { timeout:3000 });
  assert.equal(await send.isDisabled(), true);
  await page.getByText('Zeitüberschreitung', { exact:false }).waitFor({ timeout:18000 });
  assert.equal(await send.isDisabled(), false);
  pass('Lange Anfrage wird nach 15 Sekunden abgebrochen; Senden-Schaltfläche wird wieder aktiviert.');

  assert.deepEqual(errors, [], 'Browser page errors: ' + errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im API-Tester.');
  console.log('HalDo API Tester safety: ' + passed + '/' + passed + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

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
const errors = [];
let passed = 0;
const pass = (label) => { passed++; console.log('PASS ' + label); };
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:' + address.port + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.Terminal && typeof window.HalDo.Terminal.open === 'function'), null, { timeout:30000 });

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  await page.evaluate(() => {
    localStorage.setItem('haldo_terminal_guard', 'keep');
    localStorage.removeItem('haldo_terminal_pwned');
    window.HalDo.Terminal.open();
  });
  const input = page.locator('#term-in');
  const output = page.locator('#term-out');
  await input.waitFor({ state:'visible', timeout:10000 });
  const command = async (value) => {
    await input.fill(value);
    await input.press('Enter');
    await page.waitForTimeout(100);
  };

  await command('help');
  assert.match(await output.textContent(), /Befehle: help, ls, date, echo/);
  pass('help zeigt die bisherige Befehlsübersicht.');

  await command('ls');
  assert.match(await output.textContent(), /haldo_settings_v1/);
  assert.match(await output.textContent(), /haldo_water_v1/);
  pass('ls zeigt weiterhin die bekannten HalDo-Speichereinträge.');

  await command('date');
  assert.match(await output.textContent(), /GMT|\d{4}/);
  pass('date gibt ein Datum aus.');

  await command('echo HalDo Test Ausgabe');
  assert.match(await output.textContent(), /HalDo Test Ausgabe/);
  pass('echo gibt Text mit Leerzeichen korrekt aus.');

  await command('whoami');
  assert.match(await output.textContent(), /HalDo-User/);
  await command('version');
  assert.match(await output.textContent(), /HalDo AI OS v134/);
  await command('apps');
  assert.match(await output.textContent(), /App-Registry/);
  pass('whoami, version und apps behalten ihre bisherigen Ausgaben.');

  await command('calc 2 + 3 * 4');
  assert.match(await output.textContent(), /= 14/);
  await command('calc (2 + 3) * 4');
  assert.match(await output.textContent(), /= 20/);
  await command('calc 2 ** 3 ** 2');
  assert.match(await output.textContent(), /= 512/);
  await command('calc sqrt(81) + pi');
  assert.match(await output.textContent(), /= 12\.141592653589793/);
  pass('Taschenrechner unterstützt Punkt-vor-Strich, Klammern, Potenzen und freigegebene Math-Funktionen.');

  await command('calc 1 / 0');
  assert.match(await output.textContent(), /Division durch null/);
  await command('calc 2 +');
  assert.match(await output.textContent(), /Fehler:/);
  pass('Division durch null und unvollständige Ausdrücke werden kontrolliert abgewiesen.');

  await command("calc (function(){localStorage.setItem('haldo_terminal_pwned','yes');return 7})()");
  assert.match(await output.textContent(), /Fehler:/);
  const storage = await page.evaluate(() => ({
    guard:localStorage.getItem('haldo_terminal_guard'),
    pwned:localStorage.getItem('haldo_terminal_pwned')
  }));
  assert.deepEqual(storage, { guard:'keep', pwned:null });
  pass('JavaScript-Injection im calc-Befehl wird abgewiesen; Browser-Speicher bleibt unverändert.');

  await command('theme matrix');
  const theme = await page.evaluate(() => window.HalDo.Theme.current);
  assert.equal(theme, 'matrix');
  pass('theme matrix ruft weiterhin den vorhandenen Theme-Manager auf.');

  await command('clear');
  assert.equal((await output.textContent()).trim(), '');
  pass('clear leert weiterhin die Terminal-Ausgabe.');

  await input.fill('reload');
  const navigation = page.waitForNavigation({ waitUntil:'domcontentloaded', timeout:15000 });
  await input.press('Enter');
  await navigation;
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.Terminal), null, { timeout:30000 });
  await page.evaluate(() => window.HalDo.Terminal.open());
  await page.locator('#term-in').waitFor({ state:'visible', timeout:10000 });
  assert.match(await page.locator('#term-out').textContent(), /HalDo Terminal v1\.0/);
  pass('reload lädt die Anwendung neu; das Terminal lässt sich danach wieder öffnen.');

  assert.deepEqual(errors, [], 'Browser page errors: ' + errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler während der Terminal-Regression.');
  console.log('HalDo Terminal safe calculator: ' + passed + '/' + passed + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
assert.match(html, /HalDo\.SafeMath\s*=\s*\(\(\)\s*=>/);
assert.doesNotMatch(html, /\beval\s*\(\s*expr\s*\)|\beval\s*\(\s*math\[0\]\s*\)/);
assert.doesNotMatch(html, /Function\s*\(\s*['"]use strict; return \(/,
  'Math UI code must not construct JavaScript functions for expression evaluation');

const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png'
};
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const routePath = pathname.startsWith('/apps/') ? '/HalDo' + pathname : pathname;
    const file = path.resolve(ROOT, '.' + routePath);
    if (!file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {
      'Content-Type':MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});

let browser;
const pageErrors = [];
let passed = 0;
const pass = label => { passed++; console.log('PASS ' + label); };
async function closeWindows(page) {
  await page.evaluate(() => {
    document.querySelectorAll('.window,.window-pro,.win-pro').forEach(win => win.remove());
  });
}

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const base = 'http://127.0.0.1:' + address.port;
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.on('pageerror', error => pageErrors.push(error.stack || error.message));
  await page.goto(base + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => !!(
    window.HalDo && window.HalDo.SafeMath &&
    window.HalDo.Calc && window.HalDo.MathSolver &&
    window.HalDo.Chat && window.HalDo.Terminal
  ), null, { timeout:30000 });

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  const directCases = [
    ['2 + 3 * 4',14],
    ['(2 + 3) * 4',20],
    ['2 ** 3 ** 2',512],
    ['2^3',8],
    ['-2 ** 2',-4],
    ['sqrt(81)',9],
    ['√(81)',9],
    ['sin(pi / 2)',1],
    ['cos(0)',1],
    ['log(100)',2],
    ['ln(e)',1],
    ['2²',4],
    ['5!',120],
    ['pow(2, 3)',8],
    ['max(1, 9, 3)',9],
    ['min(3, 2, 4)',2],
    ['abs(-5)',5],
    ['1e3 + 25',1025],
    ['50%',0.5],
    ['5 × 4 ÷ 2',10]
  ];
  for (const [expression, expected] of directCases) {
    const actual = await page.evaluate(value => window.HalDo.SafeMath.evaluate(value), expression);
    assert.ok(Math.abs(actual - expected) < 1e-9,
      expression + ' expected ' + expected + ', got ' + actual);
  }
  pass('SafeMath: Grundrechenarten, Klammern, Potenzen, Prozent, π/e, Wurzeln, Fakultät, Exponentialzahlen und wissenschaftliche Funktionen.');

  for (const expression of [
    'window.localStorage.setItem("haldo_math_pwned","yes")',
    '1 / 0',
    '2 +',
    'alert(1)',
    '1,2',
    'sqrt(-1)',
    '1e999',
    'constructor(1)',
    'toString()'
  ]) {
    const result = await page.evaluate(value => {
      try { return { accepted:true, value:window.HalDo.SafeMath.evaluate(value) }; }
      catch (error) { return { accepted:false, message:error.message }; }
    }, expression);
    assert.equal(result.accepted, false, 'must reject: ' + expression);
  }
  assert.equal(await page.evaluate(() => localStorage.getItem('haldo_math_pwned')), null);
  pass('SafeMath: ungültige Ausdrücke, Division durch null, nicht endliche Werte und JavaScript-Injection werden ohne Seiteneffekt abgewiesen.');

  await closeWindows(page);
  const calcWindowId = await page.evaluate(() => window.HalDo.Calc.open());
  const calcWindow = page.locator('#' + calcWindowId);
  const calcInput = calcWindow.locator('[data-calc-input]');
  const calcResult = calcWindow.locator('[data-calc-result]');
  const calcHistory = calcWindow.locator('[data-calc-history]');
  await calcInput.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(id => {
    const root=document.getElementById(id);
    return typeof root?.querySelector('[data-calc-input]')?.oninput === 'function'
      && typeof root?.querySelector('[data-calc-mode="sci"]')?.onclick === 'function';
  },calcWindowId);
  await calcInput.fill('2 + 3 * 4');
  assert.match(await calcResult.textContent(), /= 14/);
  await calcWindow.locator('[data-calc-mode="sci"]').click();
  await calcInput.fill('sin(pi / 2) + sqrt(81)');
  assert.match(await calcResult.textContent(), /= 10/);
  await calcInput.fill('50%');
  assert.match(await calcResult.textContent(), /= 0\.5/);
  await calcInput.fill('window.localStorage.setItem("haldo_math_pwned","yes")');
  assert.equal(await page.evaluate(() => localStorage.getItem('haldo_math_pwned')), null);
  await calcInput.fill('sin(pi / 2)');
  await calcWindow.locator('[data-calc-pad-sci] [data-k="="]').click();
  assert.match(await calcHistory.textContent(), /sin\(pi \/ 2\)/);
  pass('Wissenschaftlicher Rechner: Standard-/Sci-Berechnung, Prozent, Historie und sichere Ablehnung von Code-Injection.');

  await closeWindows(page);
  await page.evaluate(() => window.HalDo.MathSolver.open());
  const msInput = page.locator('#ms-input');
  await msInput.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(() => typeof document.querySelector('#ms-solve')?.onclick === 'function');
  await msInput.fill('2x + 5 = 15');
  await page.locator('#ms-solve').click();
  assert.match(await page.locator('#ms-result').textContent(), /x = 5\.0000/);
  await msInput.fill('x² + 3x + 2 = 0');
  await page.locator('#ms-solve').click();
  assert.match(await page.locator('#ms-result').textContent(), /x₁ = -1\.000/);
  await msInput.fill('sqrt(81) + 1');
  await page.locator('#ms-solve').click();
  assert.match(await page.locator('#ms-result').textContent(), /= 10/);
  await msInput.fill('window.localStorage.setItem("haldo_math_pwned","yes")');
  await page.locator('#ms-solve').click();
  assert.match(await page.locator('#ms-result').textContent(), /Fehler beim Lösen/);
  assert.equal(await page.evaluate(() => localStorage.getItem('haldo_math_pwned')), null);
  pass('Math Solver: lineare und quadratische Gleichungen bleiben aktiv; allgemeine Ausdrücke nutzen SafeMath.');

  await closeWindows(page);
  await page.evaluate(() => window.HalDo.Chat.open());
  const chatInput = page.locator('#chat-input').first();
  await chatInput.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(() => typeof document.querySelector('#chat-send')?.onclick === 'function');
  await chatInput.fill('2 + 3');
  await page.locator('#chat-send').first().click();
  await page.locator('#chat-log').first().getByText(/2 \+ 3 = 5/).waitFor({ timeout:5000 });
  pass('HalDo AI Chat berechnet einfache Rechenfragen über SafeMath.');

  await closeWindows(page);
  await page.evaluate(() => window.HalDo.Terminal.open());
  const terminalInput = page.locator('#term-in');
  await terminalInput.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(() => typeof document.querySelector('#term-in')?.onkeydown === 'function');
  await terminalInput.fill('calc 2 + 3 * 4');
  await terminalInput.press('Enter');
  await page.locator('#term-out').getByText('= 14', { exact:true }).waitFor({ timeout:5000 });
  await terminalInput.fill('calc window.localStorage.setItem("haldo_math_pwned","yes")');
  await terminalInput.press('Enter');
  await page.locator('#term-out').getByText(/Fehler:/).waitFor({ timeout:5000 });
  assert.equal(await page.evaluate(() => localStorage.getItem('haldo_math_pwned')), null);
  pass('Terminal calc nutzt SafeMath und blockiert JavaScript-Injection.');

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler während der SafeMath-Regression.');
  console.log('HalDo Safe Math regression: ' + passed + '/' + passed + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

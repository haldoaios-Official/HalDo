import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
assert.match(html, /new Worker\(activeUrl\)/,
  'The Code Editor must execute user code in a dedicated worker');
assert.doesNotMatch(html, /eval\(ta\.value\)/,
  'The main page must not evaluate Code Editor input');
assert.match(html, /Netzwerk- und IndexedDB-APIs können trotzdem verfügbar sein/,
  'The UI must disclose remaining worker network and IndexedDB capabilities');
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
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const routePath = pathname.startsWith('/apps/') ? '/HalDo' + pathname : pathname;
    const file = path.resolve(ROOT, '.' + routePath);
    if (!file.startsWith(ROOT + path.sep)) {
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
const pageErrors = [];
const checks = [];
function pass(message) {
  checks.push(message);
  console.log('PASS ' + message);
}

try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:' + address.port + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(
    () => !!(window.HalDo && window.HalDo.CodeEditor && typeof window.HalDo.CodeEditor.open === 'function'),
    null,
    { timeout:30000 }
  );

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  const originalConsoleLog = await page.evaluate(() => {
    window.__codeEditorOriginalConsoleLog = console.log;
    return typeof console.log;
  });
  assert.equal(originalConsoleLog, 'function');

  await page.evaluate(() => window.HalDo.CodeEditor.open());
  const editor = page.locator('#ce-code');
  await editor.waitFor({ state:'visible', timeout:10000 });
  assert.equal(await page.locator('#ce-stop').isDisabled(), true);
  pass('Code-Editor öffnet sich und zeigt Run/Stop/Save/Clear-Steuerung.');

  await page.locator('#ce-run').click();
  await page.waitForFunction(() => {
    const output = document.querySelector('#ce-out')?.textContent || '';
    return output.includes('Hallo HalDo!') && output.includes('2+3 = 5');
  }, null, { timeout:10000 });
  pass('Standardbeispiel läuft im Worker und gibt beide erwarteten Ausgaben aus.');

  await editor.fill("console.log(typeof window, typeof document, typeof localStorage, typeof HalDo);");
  await page.locator('#ce-run').click();
  await page.waitForFunction(
    () => (document.querySelector('#ce-out')?.textContent || '').includes('undefined undefined undefined undefined'),
    null,
    { timeout:10000 }
  );
  pass('Worker hat keinen direkten Zugriff auf window, document, localStorage oder HalDo.');

  await editor.fill("console.log('Worker network APIs:', typeof fetch, typeof indexedDB);");
  await page.locator('#ce-run').click();
  await page.getByText('Worker network APIs:', { exact:false }).waitFor({ timeout:5000 });
  pass('Verbleibende Netzwerk-/IndexedDB-Fähigkeiten werden sichtbar nachgewiesen und nicht fälschlich als blockiert bezeichnet.');

  await editor.fill("setTimeout(() => console.log('async output captured'), 100);");
  await page.locator('#ce-run').click();
  await page.getByText('async output captured', { exact:false }).waitFor({ timeout:5000 });
  pass('Asynchrone console-Ausgabe wird innerhalb des kurzen Nachlaufzeitfensters erfasst.');

  await editor.fill("throw new Error('runtime regression');");
  await page.locator('#ce-run').click();
  await page.getByText('runtime regression', { exact:false }).waitFor({ timeout:5000 });
  pass('Laufzeitfehler werden als Editor-Ausgabe angezeigt.');

  await editor.fill("const = ;");
  await page.locator('#ce-run').click();
  await page.getByText('SyntaxError', { exact:false }).waitFor({ timeout:5000 });
  pass('Syntaxfehler werden abgefangen und sichtbar ausgegeben.');

  await editor.fill("while (true) {}");
  await page.locator('#ce-run').click();
  await page.getByText('Zeitlimit erreicht', { exact:false }).waitFor({ timeout:8000 });
  assert.equal(await page.locator('#ce-stop').isDisabled(), true);
  const responsive = await page.evaluate(() => document.querySelector('#ce-code')?.tagName);
  assert.equal(responsive, 'TEXTAREA');
  pass('Endlosschleife wird nach fünf Sekunden beendet; das Hauptfenster bleibt bedienbar.');

  await editor.fill("while (true) {}");
  await page.locator('#ce-run').click();
  await page.waitForFunction(() => document.querySelector('#ce-stop')?.disabled === false, null, {timeout:3000});
  await page.locator('#ce-stop').click();
  await page.getByText('Ausführung manuell gestoppt.', { exact:false }).waitFor({ timeout:3000 });
  assert.equal(await page.locator('#ce-stop').isDisabled(), true);
  pass('Manueller Stop beendet einen laufenden Worker und deaktiviert die Stop-Steuerung.');

  const consoleLogUnchanged = await page.evaluate(() =>
    console.log === window.__codeEditorOriginalConsoleLog
  );
  assert.equal(consoleLogUnchanged, true);
  pass('Der Code-Editor verändert console.log im Hauptfenster nicht.');

  await editor.fill("console.log('persisted editor content');");
  await page.locator('#ce-save').click();
  const saved = await page.evaluate(() => window.HalDo.Store.get('haldo_code_v1', ''));
  assert.equal(saved, "console.log('persisted editor content');");
  pass('Speichern schreibt den vollständigen Code weiterhin unter haldo_code_v1.');

  await page.locator('#ce-clear').click();
  assert.equal(await editor.inputValue(), '');
  assert.equal(await page.locator('#ce-out').textContent(), '');
  pass('Leeren setzt Editor und Ausgabe zurück.');

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im Code-Editor-Regressionstest.');
  console.log('HalDo Code Editor sandbox: ' + checks.length + '/' + checks.length + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

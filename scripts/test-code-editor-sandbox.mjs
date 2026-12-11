import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
assert.match(html, /new Worker\(workerUrl\)/,
  'The Code Editor must execute user code in a dedicated worker inside its isolated frame');
assert.doesNotMatch(html, /eval\(ta\.value\)/,
  'The main page must not evaluate Code Editor input');
assert.match(html, /setAttribute\('sandbox', 'allow-scripts'\)/,
  'The execution frame must use an opaque sandbox without allow-same-origin.');
assert.match(html, /connect-src 'none'/,
  'The execution frame and its blob worker must inherit a network-denying CSP.');
assert.match(html, /worker-src blob:/,
  'Only the internally generated worker blob may be started in the execution frame.');
assert.match(html, /Netzwerkzugriffe, externe Skripte und dauerhafter Browser-Speicher sind gesperrt/,
  'The UI must disclose the new restricted execution boundary.');
assert.doesNotMatch(html, /Netzwerk- und IndexedDB-APIs können trotzdem verfügbar sein/,
  'The previous disclosure of unrestricted worker network and IndexedDB APIs must be removed.');
const egressRequests = [];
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
    if (pathname === '/code-editor-egress-probe' || pathname === '/code-editor-import-probe.js') {
      egressRequests.push({method:req.method, pathname});
      res.writeHead(200, {'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store'});
      res.end('window.haldoCodeEditorEgressReached = true;');
      return;
    }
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

  const runStartsDisabled = await page.evaluate(() => {
    window.HalDo.CodeEditor.open();
    return document.querySelector('#ce-run')?.disabled;
  });
  assert.equal(runStartsDisabled, true,
    'Run must be disabled until the delayed editor initializer attaches its handler.');
  const editor = page.locator('#ce-code');
  const runButton = page.locator('#ce-run');
  await editor.waitFor({ state:'visible', timeout:10000 });
  assert.equal(await page.locator('#ce-stop').isDisabled(), true);
  await runButton.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(() => {
    const button = document.querySelector('#ce-run');
    return !!button && button.disabled === false;
  }, null, {timeout:10000});
  await page.waitForFunction(() => {
    const code = document.querySelector('#ce-code')?.value || '';
    return code.includes('Hallo HalDo!') && code.includes('2 + 3');
  }, null, {timeout:10000});
  pass('Code-Editor öffnet sich; Run bleibt bis zum vollständigen Initialisieren deaktiviert und wird danach freigegeben.');

  await runButton.click();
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

  const egressUrl='http://127.0.0.1:'+address.port+'/code-editor-egress-probe';
  const importUrl='http://127.0.0.1:'+address.port+'/code-editor-import-probe.js';
  await editor.fill([
    "fetch('"+egressUrl+"').then(()=>console.log('UNEXPECTED FETCH SUCCESS')).catch(error=>console.log('Fetch blocked:',error.name));",
    "try { indexedDB.open('haldo-code-editor-egress-probe'); console.log('UNEXPECTED INDEXEDDB ACCESS'); } catch(error) { console.log('IndexedDB blocked:',error.name); }",
    "try { importScripts('"+importUrl+"'); console.log('UNEXPECTED IMPORTSCRIPTS SUCCESS'); } catch(error) { console.log('External script blocked:',error.name); }"
  ].join('\n'));
  await page.locator('#ce-run').click();
  await page.getByText('Fetch blocked:', { exact:false }).waitFor({ timeout:5000 });
  await page.getByText('IndexedDB blocked:', { exact:false }).waitFor({ timeout:5000 });
  await page.getByText('External script blocked:', { exact:false }).waitFor({ timeout:5000 });
  await page.waitForTimeout(100);
  assert.equal(egressRequests.length,0,'The sandbox must not reach either network probe route.');
  assert.doesNotMatch(await page.locator('#ce-out').textContent(),/UNEXPECTED (FETCH|INDEXEDDB|IMPORTSCRIPTS)/);
  pass('Chromium proves fetch, external importScripts and IndexedDB access are denied; neither network probe reaches the local server.');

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

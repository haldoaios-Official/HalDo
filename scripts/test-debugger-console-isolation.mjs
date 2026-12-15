import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const port = 4175;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {
  cwd: process.cwd(),
  stdio: 'ignore'
});
let browser;
let tempDir;

async function waitForServer() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl + '/index.html');
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error('Lokaler HalDo-Testserver wurde nicht erreichbar.');
}

async function dismissWelcome(page) {
  // The global welcome is intentionally scheduled after shell load. Do not
  // return just before that delayed overlay mounts and then let it cover the
  // real debugger controls a few milliseconds later.
  await page.waitForTimeout(450);
  const welcome = page.locator('#haldo-v161-welcome');
  if (!await welcome.isVisible().catch(() => false)) return;
  await welcome.evaluate(async element => {
    const pending = element.getAnimations({ subtree: true }).filter(animation => {
      const timing = animation.effect?.getTiming();
      return animation.playState === 'running' && timing && timing.iterations !== Infinity;
    });
    await Promise.allSettled(pending.map(animation => animation.finished));
  });
  const button = welcome.locator('.h161-button').first();
  await button.waitFor({ state: 'visible', timeout: 10000 });
  // This is a handler test, not a pointer hit-test; avoid the animated hover target.
  await button.evaluate(element => element.click());
  await welcome.waitFor({ state: 'detached', timeout: 10000 });
}

try {
  await waitForServer();
  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto(baseUrl + '/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => typeof window.HalDo?.Debugger?.open === 'function', null, { timeout: 120000 });

  // Dismiss the timed welcome overlay before testing the debugger's real controls.
  await dismissWelcome(page);

  const originalConsoleError = await page.evaluate(() => {
    window.__haldoConsoleErrorBefore = console.error;
    window.HalDo.Debugger.open();
    return console.error === window.__haldoConsoleErrorBefore;
  });
  assert.equal(originalConsoleError, true,
    'Debugger.open() darf die globale console.error-Funktion nicht ersetzen.');

  const checkButton = page.locator('#db-check');
  const exportButton = page.locator('#db-export');
  const clearButton = page.locator('#db-clear');
  await checkButton.waitFor({ state: 'visible', timeout: 15000 });
  await exportButton.waitFor({ state: 'visible', timeout: 15000 });
  await clearButton.waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await checkButton.isEnabled(), true);
  assert.equal(await exportButton.isEnabled(), true);
  assert.equal(await clearButton.isEnabled(), true);
  await checkButton.click();
  await page.waitForFunction(() => (document.getElementById('db-out')?.textContent || '').includes('HalDo.Tasks'), null, { timeout: 5000 });
  const checkOutput = await page.locator('#db-out').innerText();
  assert.match(checkOutput, /HalDo\.Tasks/, 'System-Check muss weiterhin Modullisten anzeigen.');
  assert.match(checkOutput, /HalDo\.Dashboard/, 'System-Check muss weiterhin Dashboard prüfen.');

  await page.evaluate(() => localStorage.setItem('haldo_debugger_regression_probe', 'keep-me'));
  const downloadPromise = page.waitForEvent('download');
  await exportButton.click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), 'haldo-debug-export.json',
    'Datenexport muss weiterhin die erwartete JSON-Datei anbieten.');

  tempDir = await mkdtemp(join(tmpdir(), 'haldo-debugger-'));
  const exportPath = join(tempDir, download.suggestedFilename());
  await download.saveAs(exportPath);
  const exported = JSON.parse(await readFile(exportPath, 'utf8'));
  assert.equal(exported.haldo_debugger_regression_probe, 'keep-me',
    'Datenexport muss den vorhandenen HalDo-Testeintrag enthalten.');

  page.once('dialog', dialog => dialog.dismiss());
  await clearButton.click();
  const retainedValue = await page.evaluate(() => localStorage.getItem('haldo_debugger_regression_probe'));
  assert.equal(retainedValue, 'keep-me',
    'Abbrechen im Daten-löschen-Dialog darf keine HalDo-Daten entfernen.');

  await page.evaluate(() => {
    localStorage.removeItem('haldo_debugger_regression_probe');
    delete window.__haldoConsoleErrorBefore;
  });

  assert.deepEqual(pageErrors, [], 'Debugger-Test darf keine ungefangenen Browserfehler erzeugen.');
  console.log('HalDo Debugger Chromium regression: PASS');
  console.log('console.error identity, System-Check, JSON-Export und Abbruch der Datenlöschung: PASS');
} finally {
  if (browser) await browser.close();
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
  server.kill('SIGTERM');
}

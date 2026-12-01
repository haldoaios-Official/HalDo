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
    const file = path.resolve(ROOT, '.' + pathname);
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
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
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

  await page.goto('http://127.0.0.1:' + address.port + '/index.html', {
    waitUntil:'domcontentloaded'
  });

  await page.waitForFunction(
    () => !!(window.HalDo && window.HalDo.SystemCenter &&
      typeof window.HalDo.SystemCenter.open === 'function'),
    null,
    { timeout:30000 }
  );
  pass('System Center Pro wird nach den bestehenden main-Modulen geladen.');

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  const registration = await page.evaluate(() => ({
    version:window.HalDo.SystemCenter.version,
    handler:typeof window.HalDo['system-center']?.open,
    registryEntry:window.HalDo.Registry.featured.some((entry) => entry.id === 'system-center'),
    categoryEntry:(window.HalDo.Master.getCategoryApps('S') || [])
      .some((entry) => entry && entry.id === 'system-center')
  }));
  assert.equal(registration.version, '1.1.0');
  assert.equal(registration.handler, 'function');
  assert.equal(registration.registryEntry, true);
  assert.equal(registration.categoryEntry, true);
  pass('System Center besitzt Registry-, Launcher- und S-Kategorie-Eintrag.');

  await page.evaluate(() => window.HalDo.Launch({ id:'system-center', n:'HalDo System Center Pro', i:'🖥️' }));
  const center = page.locator('.hsc').last();
  await center.waitFor({ state:'visible', timeout:10000 });
  await center.getByText('System Center Pro · Live-Daten aus dem laufenden System', { exact:true }).waitFor();

  const tabs = await center.locator('.hsc-tabs [data-tab]').evaluateAll((buttons) =>
    buttons.map((button) => button.dataset.tab)
  );
  assert.deepEqual(tabs, ['overview','apps','categories','audit','acceptance','health']);
  pass('Launcher öffnet die System-Center-Oberfläche mit allen fünf Bereichen.');

  await center.locator('.hsc-tabs [data-tab="categories"]').click();
  assert.equal(await center.locator('.hsc-category-detail').count(), 26);
  await center.locator('.hsc-category-detail').filter({ hasText:'HalDo System Center Pro' }).waitFor();
  pass('Alle 26 A–Z-Kategorien werden angezeigt und System Center ist unter S zugeordnet.');

  await center.locator('.hsc-tabs [data-tab="apps"]').click();
  const appCount = await center.locator('.hsc-app').count();
  assert.ok(appCount >= 80, 'System Center should show the full current Registry, found ' + appCount);
  await center.locator('.hsc-app').filter({ hasText:'HalDo System Center Pro' }).waitFor();

  await center.locator('.hsc-tabs [data-tab="acceptance"]').click();
  await center.locator('.hsc-acceptance-card').first().waitFor({ state:'visible', timeout:15000 });
  assert.equal(await center.locator('.hsc-acceptance-card').count(), appCount,
    'Acceptance matrix must render every registered application.');
  assert.equal(await center.locator('[data-acceptance-count="accepted"]').innerText(), '0',
    'No app may be fully accepted without complete release-gate evidence.');
  assert.equal(await center.locator('[data-acceptance-count="partial"]').innerText(), '2',
    'Only apps with app-specific browser evidence may be partially verified.');
  assert.equal(await center.locator('[data-acceptance-count="unverified"]').innerText(), String(appCount - 2),
    'Apps without individual test evidence must remain unverified.');
  assert.equal(await center.locator('.hsc-acceptance-card[data-acceptance-status="partial"]').count(), 2);
  assert.equal(await center.locator('.hsc-acceptance-card[data-acceptance-status="unverified"]').count(), appCount - 2);
  await center.locator('.hsc-acceptance-card[data-app-id="anatomy"]').getByText('Teilweise browsergetestet').waitFor();
  await center.locator('.hsc-acceptance-card[data-app-id="system-center"]').getByText('Teilweise browsergetestet').waitFor();

  await center.locator('[data-acceptance-status-filter]').selectOption('partial');
  assert.equal(await center.locator('.hsc-acceptance-card').count(), 2);
  await center.locator('[data-acceptance-query]').fill('anatomy');
  assert.equal(await center.locator('.hsc-acceptance-card').count(), 1);
  assert.equal(await center.locator('.hsc-acceptance-card').getAttribute('data-app-id'), 'anatomy');
  pass('App-Manager und Abnahme-Matrix zeigen alle Apps, trennen 2 Teilnachweise von 84 offenen Abnahmen und filtern korrekt.');

  await center.locator('.hsc-tabs [data-tab="apps"]').click();

  await center.locator('.hsc-tabs [data-tab="audit"]').click();
  const systemAudit = center.locator('.hsc-audit-card').filter({ hasText:'system-center' });
  await systemAudit.waitFor();
  await systemAudit.getByText('Route + Modul gefunden', { exact:true }).waitFor();
  pass('Funktionsaudit erkennt den System-Center-Launcher und sein open()-Modul.');

  await center.locator('.hsc-tabs [data-tab="health"]').click();
  assert.equal(await center.locator('.hsc-check-list article').count(), 9);
  await center.getByRole('heading', { name:'Systemprüfung', exact:true }).waitFor();
  pass('Systemdiagnose zeigt neun technische Verfügbarkeitsprüfungen.');

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im System-Center-Smoke-Test.');
  console.log('HalDo main System Center: ' + checks.length + '/' + checks.length + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

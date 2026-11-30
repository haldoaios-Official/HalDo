import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const MIME = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.svg':'image/svg+xml', '.glb':'model/gltf-binary', '.webp':'image/webp'
};
const errors = [];
let browser;
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const file = path.resolve(ROOT, relative);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const body = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type':MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{width:1440,height:1000} });
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(15000);

  await page.goto('http://127.0.0.1:' + address.port + '/', { waitUntil:'domcontentloaded', timeout:60000 });
  await page.waitForFunction(() => {
    const H = window.HalDo;
    return H && H.Registry && typeof H.Launch === 'function' &&
      H.MusicStudio && H.VideoStudio && H.LiveProductionWorld && H.CreativeImageStudio;
  }, null, { timeout:30000 });

  const registry = await page.evaluate(() => {
    const ids = HalDo.Registry.featured.map(item => item.id);
    return {
      total:ids.length,
      duplicates:ids.filter((id,index) => ids.indexOf(id) !== index),
      required:['music-studio','video-studio','creative-image-studio','live-production-world']
        .map(id => ({id,count:ids.filter(value => value === id).length}))
    };
  });
  assert.deepEqual(registry.duplicates, [], 'Die echte App-Registry enthält doppelte IDs.');
  assert.deepEqual(registry.required, [
    {id:'music-studio',count:1},
    {id:'video-studio',count:1},
    {id:'creative-image-studio',count:1},
    {id:'live-production-world',count:1}
  ]);
  console.log('PASS Production index.html: Registry lädt ohne doppelte IDs; alle vier Studio-/World-Apps sind genau einmal registriert.');

  const launches = [
    {id:'music-studio', selector:'.hdms-root', label:'Music Studio'},
    {id:'video-studio', selector:'.hdvs-root', label:'Video Studio'},
    {id:'creative-image-studio', selector:'[id^="haldo-creative-image-"] [data-cis-world-title]', label:'Creative Image Studio'},
    {id:'live-production-world', selector:'[id^="haldo-live-world-"] .lp-title', label:'Live Production World'}
  ];
  for (const item of launches) {
    await page.evaluate(id => {
      const app = HalDo.Registry.featured.find(entry => entry.id === id);
      if (!app) throw new Error('Registry entry missing: ' + id);
      HalDo.Launch(app);
    }, item.id);
    // The production launcher intentionally shows the v161 welcome gate first.
    // Exercise the real user action instead of bypassing this existing behavior.
    const welcomeButton = page.locator('#haldo-v161-welcome button');
    // Music/Video currently pass through the global welcome wrapper. The later
    // Creative Image and Live Production handlers intentionally open directly.
    if (await welcomeButton.isVisible().catch(() => false)) {
      await welcomeButton.click();
      await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
    }
    await page.locator(item.selector).last().waitFor({ state:'visible' });
    console.log('PASS Production launcher: ' + item.label + ' über H.Launch geöffnet.');
  }

  assert.deepEqual(errors, [], 'Ungefangene Fehler beim vollständigen index.html-Start oder App-Launch: ' + errors.join(' | '));
  console.log('PASS Vollständiger HalDo-Shell-Start und vier echte Launcher-Aufrufe ohne ungefangene JavaScript-Fehler.');
  console.log('RESULT 6/6 Full-Shell-Checks bestanden.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

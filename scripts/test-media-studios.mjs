import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const PORT_HOST = '127.0.0.1';
const MIME = { '.js':'text/javascript; charset=utf-8', '.html':'text/html; charset=utf-8' };
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    const file = path.resolve(ROOT, '.' + pathname);
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    const stat = await fs.stat(file);
    if (!stat.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
    if (req.method === 'HEAD') return res.end();
    res.end(await fs.readFile(file));
  } catch { res.writeHead(404).end(); }
});

let browser;
const checks = [];
const errors = [];
function pass(label) { checks.push(label); console.log('PASS ' + label); }

try {
  await new Promise(resolve => server.listen(0, PORT_HOST, resolve));
  const address = server.address();
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ acceptDownloads:true });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://' + PORT_HOST + ':' + address.port + '/index.html');

  await page.evaluate(() => {
    const store = new Map();
    window.HalDo = {
      Store: {
        get(key, fallback) { return store.has(key) ? store.get(key) : fallback; },
        set(key, value) { store.set(key, structuredClone(value)); }
      },
      Win: {
        open(title, html) {
          const win = document.createElement('section');
          win.className = 'window';
          win.setAttribute('aria-label', title);
          win.innerHTML = html;
          document.body.appendChild(win);
          return win;
        }
      },
      Toast: { show() {} },
      Registry: { featured:[] },
      Launch(app) { if (app && app.open) app.open(); }
    };
  });

  // Exercise the same production modules in Chromium with only the OS window/store
  // boundary stubbed. No AI provider or media backend is faked as "working".
  await page.addScriptTag({ path:path.join(ROOT, 'creative-image-studio.js') });
  await page.addScriptTag({ path:path.join(ROOT, 'music-studio-pro.js') });
  await page.addScriptTag({ path:path.join(ROOT, 'video-studio-pro.js') });

  const registered = await page.evaluate(() => ({
    image:typeof HalDo.CreativeImageStudio?.open === 'function',
    music:typeof HalDo.MusicStudio?.open === 'function',
    video:typeof HalDo.VideoStudio?.open === 'function',
    worlds:HalDo.CreativeImageStudio?.getWorlds().map(x => x.id)
  }));
  assert.deepEqual(registered, {
    image:true, music:true, video:true,
    worlds:['music','video','human','android','cyborg','hologram']
  });
  pass('Alle drei Studio-Module registrieren ihre echten open()-Handler; sechs Bildwelten sind vorhanden.');

  await page.evaluate(() => HalDo.CreativeImageStudio.open());
  const imageRoot = page.locator('[id^="haldo-creative-image-"]');
  await imageRoot.waitFor({ state:'visible' });
  assert.equal(await imageRoot.locator('[data-world]').count(), 6);
  await imageRoot.locator('[data-world="android"]').click();
  assert.equal(await imageRoot.locator('[data-cis-world-title]').textContent(), 'Android Lab');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l3sAAAAASUVORK5CYII=', 'base64');
  await imageRoot.locator('[data-cis-files]').setInputFiles({ name:'haldo-test.png', mimeType:'image/png', buffer:png });
  await imageRoot.locator('.cis-card').waitFor({ state:'visible' });
  assert.match(await imageRoot.locator('.cis-card').innerText(), /haldo-test\.png/);
  pass('Creative Image Studio: Bildwelt wechseln und lokales PNG in die Sitzungsgalerie importieren.');

  await page.evaluate(() => HalDo.MusicStudio.open());
  const musicRoot = page.locator('[id$="-root"].hdms-root');
  await musicRoot.waitFor({ state:'visible' });
  await musicRoot.locator('#hdms-demo').click();
  assert.match(await musicRoot.locator('#hdms-status').innerText(), /Groove-Vorlage erstellt/);
  await musicRoot.locator('[data-tab="arrangement"]').click();
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(), 8);
  await musicRoot.locator('#hdms-arrangement-fill').click();
  assert.match(await musicRoot.locator('#hdms-status').innerText(), /alle 8 Takte/);
  pass('Music Studio: Groove erzeugen, Arrangement öffnen und Pattern auf acht Takte verteilen.');

  await page.evaluate(() => HalDo.VideoStudio.open());
  const videoRoot = page.locator('[id$="-root"].hdvs-root');
  await videoRoot.waitFor({ state:'visible' });
  await videoRoot.locator('#hdvs-title-text').fill('HalDo Browser-Test');
  assert.equal(await videoRoot.locator('#hdvs-overlay').innerText(), 'HalDo Browser-Test');
  await videoRoot.locator('#hdvs-title-position').selectOption('bottom');
  assert.ok((await videoRoot.locator('#hdvs-overlay').getAttribute('class')).includes('bottom'));
  const project = {
    format:'haldo-video-project', version:1, projectName:'E2E Projekt',
    title:'Testtitel', titlePosition:'top',
    clips:[{name:'beispiel.webm',start:0,end:2,duration:2}]
  };
  await videoRoot.locator('#hdvs-project-file').setInputFiles({
    name:'test.haldo-video.json', mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(project))
  });
  await videoRoot.getByText('beispiel.webm').waitFor({ state:'visible' });
  assert.equal(await videoRoot.locator('#hdvs-project-name').inputValue(), 'E2E Projekt');
  assert.equal(await videoRoot.locator('#hdvs-overlay').innerText(), 'Testtitel');
  pass('Video Studio: Titel-Overlay, Position und Projektdatei mit erneut zuzuordnendem Quellclip laden.');

  assert.deepEqual(errors, [], 'Chromium meldete JavaScript-Laufzeitfehler: ' + errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler in den getesteten Studioabläufen.');
  console.log('RESULT ' + checks.length + '/' + checks.length + ' Chromium-Checks bestanden.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const productionHtml = await (await import('node:fs/promises')).readFile(path.join(ROOT, 'index.html'), 'utf8');
function extractInlineModule(startMarker, endMarker) {
  const start = productionHtml.indexOf(startMarker);
  assert.notEqual(start, -1, 'Missing production marker: ' + startMarker);
  assert.equal(productionHtml.indexOf(startMarker, start + startMarker.length), -1, 'Duplicate production marker: ' + startMarker);
  const scriptStart = productionHtml.indexOf('<script>', start);
  assert.notEqual(scriptStart, -1, 'Missing inline script after: ' + startMarker);
  const scriptEnd = productionHtml.indexOf('</script>', scriptStart);
  assert.notEqual(scriptEnd, -1, 'Missing closing inline script after: ' + startMarker);
  const end = productionHtml.indexOf(endMarker, scriptEnd);
  assert.notEqual(end, -1, 'Missing end marker: ' + endMarker);
  return productionHtml.slice(scriptStart + '<script>'.length, scriptEnd);
}
const inlineMusicStudio = extractInlineModule('<!-- HALDO MUSIC STUDIO PRO:', '<!-- ENDE HALDO MUSIC STUDIO PRO -->');
const inlineVideoStudio = extractInlineModule('<!-- HALDO VIDEO STUDIO PRO:', '<!-- ENDE HALDO VIDEO STUDIO PRO -->');
const server = http.createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type':'text/html; charset=utf-8' });
  res.end('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
});
let browser;
const checks = [];
const errors = [];
function pass(label) { checks.push(label); console.log('PASS ' + label); }

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ acceptDownloads:true });
  page.on('pageerror', error => errors.push(error.message));
  // An isolated shell avoids booting unrelated production modules. The real studio
  // source files are loaded below; only HalDo's window/store host boundary is stubbed.
  await page.goto('http://127.0.0.1:' + address.port + '/');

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

  // Test the exact music/video inline modules loaded by production index.html.
  // Only the HalDo window/store host boundary is stubbed; no media backend is faked.
  await page.addScriptTag({ path:path.join(ROOT, 'creative-image-studio.js') });
  await page.addScriptTag({ content:inlineMusicStudio });
  await page.addScriptTag({ content:inlineVideoStudio });

  const registered = await page.evaluate(() => ({
    image:typeof HalDo.CreativeImageStudio?.open === 'function' && HalDo['creative-image-studio'] === HalDo.CreativeImageStudio,
    music:typeof HalDo.MusicStudio?.open === 'function' && HalDo['music-studio'] === HalDo.MusicStudio,
    video:typeof HalDo.VideoStudio?.open === 'function' && HalDo['video-studio'] === HalDo.VideoStudio,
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

  await page.route('**/api/creative-images/generate', route => route.fulfill({ status:404, contentType:'application/json', body:'{"error":"not configured"}' }));
  await imageRoot.locator('[data-cis-generate]').click();
  await imageRoot.locator('[data-cis-message]').filter({ hasText:'Bilddienst ist noch nicht auf dem Server eingerichtet' }).waitFor({ state:'visible' });
  pass('Creative Image Studio kennzeichnet den fehlenden KI-Backend-Dienst ehrlich statt eine Generierung vorzutäuschen.');

  await page.evaluate(() => HalDo.MusicStudio.open());
  const musicRoot = page.locator('[id$="-root"].hdms-root');
  await musicRoot.waitFor({ state:'visible' });
  // Production inline module initializes asynchronously (80 ms); wait beyond its
  // initialization callback before interacting with the rendered controls.
  await page.waitForTimeout(140);
  await musicRoot.locator('#hdms-demo').click();
  assert.match(await musicRoot.locator('#hdms-status').innerText(), /Groove-Vorlage erstellt/);
  await musicRoot.locator('[data-tab="arrangement"]').click();
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(), 8);
  await musicRoot.locator('#hdms-arrangement-fill').click();
  assert.match(await musicRoot.locator('#hdms-status').innerText(), /alle 8 Takte/);
  pass('Music Studio: Groove erzeugen, Arrangement öffnen und Pattern auf acht Takte verteilen.');
  await musicRoot.locator('#hdms-play').click();
  await musicRoot.locator('#hdms-play').filter({ hasText:'Pause' }).waitFor({ state:'visible' });
  await page.waitForTimeout(300);
  await musicRoot.locator('#hdms-stop').click();
  assert.match(await musicRoot.locator('#hdms-status').innerText(), /Wiedergabe gestoppt/);
  pass('Music Studio: Web Audio Wiedergabe startet nach Nutzeraktion und lässt sich sauber stoppen.');

  await musicRoot.locator('[data-tab="master"]').click();
  const wavDownloadPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-export').click();
  const wavDownload = await wavDownloadPromise;
  const wavBytes = await fs.readFile(await wavDownload.path());
  assert.equal(wavBytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wavBytes.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wavBytes.readUInt32LE(24), 44100);
  assert.ok(wavBytes.readUInt32LE(40) > 0, 'WAV data chunk must not be empty.');
  pass('Music Studio: WAV-Export erzeugt eine lesbare PCM-Datei mit 44,1-kHz-Samplerate.');

  await musicRoot.locator('[data-tab="piano"]').click();
  const midiDownloadPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-midi-export').click();
  const midiDownload = await midiDownloadPromise;
  const midiBytes = await fs.readFile(await midiDownload.path());
  assert.equal(midiBytes.toString('ascii', 0, 4), 'MThd');
  assert.equal(midiBytes.toString('ascii', 14, 18), 'MTrk');
  pass('Music Studio: MIDI-Export enthält gültige MThd-/MTrk-Header.');


  await page.evaluate(() => HalDo.VideoStudio.open());
  const videoRoot = page.locator('[id$="-root"].hdvs-root');
  await videoRoot.waitFor({ state:'visible' });
  // Production inline module initializes asynchronously (90 ms).
  await page.waitForTimeout(160);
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
  // Generate a real, decodable WebM fixture with Chromium's MediaRecorder.
  // Do not override HTMLVideoElement or fabricate metadata events: the import
  // must pass through the browser's actual media parser and decoder.
  const videoFixtureBytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 320; canvas.height = 180;
    const context = canvas.getContext('2d');
    const stream = canvas.captureStream(12);
    const mimeType = ['video/webm;codecs=vp8', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('Kein unterstützter WebM-Codec in Chromium verfügbar.');
    const recorder = new MediaRecorder(stream, {mimeType});
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise((resolve, reject) => {
      recorder.onerror = event => reject(event.error || new Error('WebM-Aufnahme fehlgeschlagen.'));
      recorder.onstop = resolve;
    });
    recorder.start(250);
    const videoTrack = stream.getVideoTracks()[0];
    for (let frame = 0; frame < 36; frame++) {
      context.fillStyle = frame % 2 ? '#245' : '#482';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#fff'; context.font = '24px sans-serif';
      context.fillText('HalDo ' + frame, 24, 90);
      if (videoTrack.requestFrame) videoTrack.requestFrame();
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    recorder.stop(); await stopped;
    stream.getTracks().forEach(track => track.stop());
    const blob = new Blob(chunks, {type:recorder.mimeType});
    if (!blob.size) throw new Error('Chromium hat eine leere WebM-Datei erzeugt.');
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  const videoFixture = Buffer.from(videoFixtureBytes);
  assert.ok(videoFixture.length > 1000, 'WebM-Testdatei ist unerwartet klein.');
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-test-source.webm', mimeType:'video/webm', buffer:videoFixture
  });
  await videoRoot.locator('.hdvs-clipname').filter({hasText:'haldo-test-source.webm'}).waitFor({state:'visible'});
  await page.waitForFunction(() => {
    const status = document.querySelector('[id$="-root"].hdvs-root #hdvs-status');
    return status && /Video importiert|kann dieser Browser nicht decodieren/.test(status.textContent);
  }, {timeout:15000});
  const importStatus = (await videoRoot.locator('#hdvs-status').innerText()).trim();
  assert.match(importStatus, /Video importiert/, 'Echter WebM-Import fehlgeschlagen: ' + importStatus);
  pass('Video Studio: echten, von Chromium erzeugten WebM-Clip ohne simulierte Metadaten importieren.');


  // Inject a deterministic failure during export setup. The export UI must recover,
  // report the error, and remain usable instead of leaving its button disabled.
  await page.evaluate(() => {
    window.__haldoOriginalMediaStream = window.MediaStream;
    window.MediaStream = function () { throw new Error('Injected MediaStream setup failure'); };
  });
  await videoRoot.locator('#hdvs-export').click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Videoexport fehlgeschlagen'}).waitFor({state:'visible'});
  assert.equal(await videoRoot.locator('#hdvs-export').isDisabled(), false);
  await page.evaluate(() => { window.MediaStream = window.__haldoOriginalMediaStream; });
  pass('Video Studio: Export-Setup-Fehler wird abgefangen und setzt die Export-Schaltfläche zuverlässig zurück.');


  assert.deepEqual(errors, [], 'Chromium meldete JavaScript-Laufzeitfehler: ' + errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler in den getesteten Studioabläufen.');
  console.log('RESULT ' + checks.length + '/' + checks.length + ' Chromium-Checks bestanden.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

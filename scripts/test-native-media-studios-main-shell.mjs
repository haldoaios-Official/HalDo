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
  '.mjs':'text/javascript; charset=utf-8',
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
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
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
const checks = [];
const pageErrors = [];
function pass(message) {
  checks.push(message);
  console.log('PASS ' + message);
}

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  browser = await chromium.launch({
    headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(20000);
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:' + port + '/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => !!(
    window.HalDo &&
    window.HalDo.Win && typeof window.HalDo.Win.open === 'function' &&
    window.HalDo.Store && typeof window.HalDo.Store.setOrThrow === 'function' &&
    window.HalDo.MusicStudio && typeof window.HalDo.MusicStudio.open === 'function' &&
    window.HalDo.VideoStudio && typeof window.HalDo.VideoStudio.open === 'function' &&
    window.HalDo.Jarvis && typeof window.HalDo.Jarvis.open === 'function'
  ), null, {timeout:30000});
  await page.waitForTimeout(350);

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.first().waitFor({state:'visible',timeout:10000});
    await welcome.first().click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  await page.waitForFunction(() => !document.querySelector('#haldo-v161-welcome'), null, {timeout:10000});
  await page.evaluate(() => { if (window.HalDo.Sound) window.HalDo.Sound.setEnabled(false); });
  pass('Die echte index.html-Haupt-Shell und ihre aktiven Fenster-, Speicher-, Musik-, Video- und Jarvis-Module sind geladen.');

  // The shared store must give legacy callers an explicit result and transactional
  // callers a thrown error, while retaining the browser's original error name.
  const storeContract = await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    let legacyResult = null;
    let strictErrorName = '';
    let strictErrorMessage = '';
    const failureKey = 'haldo_core-contract-fail';
    Storage.prototype.setItem = function (key, value) {
      if (key === failureKey) throw new DOMException('Injected storage quota failure', 'QuotaExceededError');
      return original.call(this, key, value);
    };
    try {
      legacyResult = window.HalDo.Store.set('core-contract-fail', {value:1});
      try {
        window.HalDo.Store.setOrThrow('core-contract-fail', {value:2});
      } catch (error) {
        strictErrorName = error.name;
        strictErrorMessage = error.message;
      }
    } finally {
      Storage.prototype.setItem = original;
    }
    const normalWrite = window.HalDo.Store.setOrThrow('core-contract-success', {verified:true});
    const normalRead = window.HalDo.Store.get('core-contract-success', null);
    window.HalDo.Store.remove('core-contract-success');
    return {legacyResult,strictErrorName,strictErrorMessage,normalWrite,normalRead};
  });
  assert.equal(storeContract.legacyResult,false,'Legacy Store.set must report a failed write as false.');
  assert.equal(storeContract.strictErrorName,'QuotaExceededError','Store.setOrThrow must preserve the storage error name.');
  assert.match(storeContract.strictErrorMessage,/core-contract-fail/);
  assert.equal(storeContract.normalWrite,true);
  assert.deepEqual(storeContract.normalRead,{verified:true});
  pass('HalDo.Store: Schreibfehler werden als false oder als präziser Fehler gemeldet; erfolgreiche Schreibvorgänge werden bestätigt.');

  // MUSIC STUDIO — the actual HalDo shell uses .win-pro, not the legacy .window class.
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  let musicRoot = page.locator('.hdms-root').last();
  await musicRoot.waitFor({state:'visible'});
  await musicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  let musicWindowId = await musicRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(musicWindowId,'Music Studio root must resolve its actual .win-pro owner.');
  assert.equal(await musicRoot.evaluate(root => !!root.closest('.window')),false,
    'The real production host must not be mistaken for the legacy .window host.');

  const musicKey = 'haldo_music_studio_pro_v1';
  const musicBeforeFailure = await page.evaluate(key => localStorage.getItem(key), 'haldo_' + musicKey);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoRestoreStorage = original;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException('Injected Music Studio quota failure', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, 'haldo_' + musicKey);
  await musicRoot.locator('#hdms-bpm').fill('123');
  await musicRoot.locator('#hdms-bpm').dispatchEvent('change');
  await musicRoot.locator('#hdms-status').filter({hasText:'Speichern fehlgeschlagen'}).waitFor();
  assert.equal(await musicRoot.locator('#hdms-save').innerText(),'⚠ Nicht gespeichert');
  assert.equal(await page.evaluate(key => localStorage.getItem(key), 'haldo_' + musicKey),musicBeforeFailure,
    'A failed Music Studio write must not replace the last confirmed project.');
  await page.evaluate(() => {
    if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
    delete window.__haldoRestoreStorage;
  });
  pass('Music Studio: ein echter localStorage-Quota-Fehler wird angezeigt und der letzte bestätigte Projektstand bleibt erhalten.');

  await page.locator('.win-pro[id="' + musicWindowId + '"] .wc-close').click();
  await musicRoot.waitFor({state:'detached'});
  await page.locator('.win-pro[id="' + musicWindowId + '"]').waitFor({state:'detached'});
  pass('Music Studio: sein reales HalDo-Fenster kann geschlossen werden; die App-Ansicht wird entfernt.');

  // Start real Web Audio playback, then close the production window. The studio's
  // MutationObserver must stop the sequencer and close its AudioContext.
  await page.evaluate(() => {
    const NativeAudioContext = window.AudioContext || window.webkitAudioContext;
    window.__NativeAudioContext = NativeAudioContext;
    window.__trackedMusicAudioContexts = [];
    function TrackedAudioContext(...args) {
      const context = new NativeAudioContext(...args);
      window.__trackedMusicAudioContexts.push(context);
      return context;
    }
    TrackedAudioContext.prototype = NativeAudioContext.prototype;
    Object.setPrototypeOf(TrackedAudioContext, NativeAudioContext);
    window.AudioContext = TrackedAudioContext;
  });
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  musicRoot = page.locator('.hdms-root').last();
  await musicRoot.waitFor({state:'visible'});
  await musicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  musicWindowId = await musicRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(musicWindowId);
  await musicRoot.locator('#hdms-demo').click();
  await musicRoot.locator('#hdms-play').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Arrangement läuft'}).waitFor();
  const activeAudioContexts = await page.evaluate(() =>
    window.__trackedMusicAudioContexts.map(context => context.state)
  );
  assert.ok(activeAudioContexts.some(state => state === 'running' || state === 'suspended'),
    'Music Studio did not create an AudioContext for playback: ' + JSON.stringify(activeAudioContexts));
  await page.locator('.win-pro[id="' + musicWindowId + '"] .wc-close').click();
  await musicRoot.waitFor({state:'detached'});
  await page.waitForFunction(() =>
    window.__trackedMusicAudioContexts.length > 0 &&
    window.__trackedMusicAudioContexts.every(context => context.state === 'closed'),
    null, {timeout:10000}
  );
  await page.evaluate(() => {
    if (window.__NativeAudioContext) window.AudioContext = window.__NativeAudioContext;
    delete window.__NativeAudioContext;
  });
  pass('Music Studio: beim Schließen des echten .win-pro-Fensters werden Wiedergabe, Timer und AudioContext beendet.');

  // VIDEO STUDIO — verify its persistent metadata path and object-URL cleanup.
  await page.evaluate(() => {
    const nativeCreate = URL.createObjectURL.bind(URL);
    const nativeRevoke = URL.revokeObjectURL.bind(URL);
    window.__videoCreatedUrls = [];
    window.__videoRevokedUrls = [];
    URL.createObjectURL = function (value) {
      const url = nativeCreate(value);
      window.__videoCreatedUrls.push(url);
      return url;
    };
    URL.revokeObjectURL = function (url) {
      if (window.__videoCreatedUrls.includes(url)) window.__videoRevokedUrls.push(url);
      return nativeRevoke(url);
    };
  });
  await page.evaluate(() => window.HalDo.VideoStudio.open());
  const videoRoot = page.locator('.hdvs-root').last();
  await videoRoot.waitFor({state:'visible'});
  await page.waitForTimeout(120);
  const videoWindowId = await videoRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(videoWindowId,'Video Studio root must resolve its actual .win-pro owner.');
  assert.equal(await videoRoot.evaluate(root => !!root.closest('.window')),false);

  const videoKey = 'haldo_video_studio_pro_v1';
  const videoBeforeFailure = await page.evaluate(key => localStorage.getItem(key), 'haldo_' + videoKey);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoRestoreStorage = original;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException('Injected Video Studio quota failure', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, 'haldo_' + videoKey);
  await videoRoot.locator('#hdvs-title-text').fill('Nicht dauerhaft gespeicherter Titel');
  await videoRoot.locator('#hdvs-status').filter({hasText:'Speichern fehlgeschlagen'}).waitFor();
  assert.equal(await page.evaluate(key => localStorage.getItem(key), 'haldo_' + videoKey),videoBeforeFailure,
    'A failed Video Studio metadata write must preserve the last confirmed value.');
  await page.evaluate(() => {
    if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
    delete window.__haldoRestoreStorage;
  });
  await videoRoot.locator('#hdvs-title-text').fill('HalDo Video Speicher wieder verfügbar');
  await videoRoot.locator('#hdvs-status').filter({hasText:'Metadaten-Speicherung wiederhergestellt'}).waitFor();
  pass('Video Studio: Metadaten-Speicherfehler werden sichtbar; nach erfolgreichem Retry wird der Fehlerzustand aufgehoben.');

  // A deliberately invalid local video still produces an object URL. Closing the
  // real window must revoke every URL created by the editor.
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-invalid-video.webm',
    mimeType:'video/webm',
    buffer:Buffer.from([0,1,2,3,4,5,6,7,8,9,10,11])
  });
  await videoRoot.locator('.hdvs-clipname').filter({hasText:'haldo-invalid-video.webm'}).waitFor();
  await videoRoot.locator('#hdvs-status').filter({hasText:'kann dieser Browser nicht decodieren'}).waitFor();
  const createdBeforeClose = await page.evaluate(() => window.__videoCreatedUrls.slice());
  assert.ok(createdBeforeClose.length > 0,'Video import must create a Blob URL for the local file.');
  await page.locator('.win-pro[id="' + videoWindowId + '"] .wc-close').click();
  await videoRoot.waitFor({state:'detached'});
  await page.waitForFunction(() =>
    window.__videoCreatedUrls.length > 0 &&
    window.__videoCreatedUrls.every(url => window.__videoRevokedUrls.includes(url)),
    null, {timeout:10000}
  );
  const urlCleanup = await page.evaluate(() => ({
    created:window.__videoCreatedUrls.length,
    revoked:window.__videoRevokedUrls.length
  }));
  assert.equal(urlCleanup.revoked,urlCleanup.created);
  await page.evaluate(() => {
    delete window.__videoCreatedUrls;
    delete window.__videoRevokedUrls;
  });
  pass('Video Studio: beim Schließen des echten .win-pro-Fensters werden temporäre Video-Blob-URLs vollständig freigegeben.');

  // JARVIS — a rejected preference write must not leave the UI claiming success
  // or displaying a value that was never persisted.
  await page.evaluate(() => window.HalDo.Jarvis.open());
  const jarvisRoot = page.locator('.hdj-root').last();
  await jarvisRoot.waitFor({state:'visible'});
  const jarvisWindowId = await jarvisRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(jarvisWindowId,'Jarvis must use the shared HalDo window manager.');
  await jarvisRoot.locator('[data-jarvis-tab="settings"]').click();
  const autoSpeak = jarvisRoot.locator('[data-jarvis-autospeak]');
  const previousAutoSpeak = await autoSpeak.isChecked();
  const jarvisKey = 'jarvis_v1_preferences';
  const jarvisBeforeFailure = await page.evaluate(key => localStorage.getItem(key), 'haldo_' + jarvisKey);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoRestoreStorage = original;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException('Injected Jarvis quota failure', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, 'haldo_' + jarvisKey);
  await autoSpeak.click();
  await page.waitForFunction(previous => {
    const input = document.querySelector('.hdj-root [data-jarvis-autospeak]');
    return input && input.checked === previous;
  }, previousAutoSpeak, {timeout:5000});
  assert.equal(await page.evaluate(key => localStorage.getItem(key), 'haldo_' + jarvisKey),jarvisBeforeFailure,
    'Failed Jarvis preference writes must not change the stored preference.');
  assert.match(await page.locator('#toasts').innerText(),/Jarvis-Einstellungen konnten nicht gespeichert werden/);
  await page.evaluate(() => {
    if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
    delete window.__haldoRestoreStorage;
  });
  await page.locator('.win-pro[id="' + jarvisWindowId + '"] .wc-close').click();
  await jarvisRoot.waitFor({state:'detached'});
  pass('Jarvis: bei einem Speicherfehler wird die Einstellung zurückgesetzt und kein falscher Erfolg angezeigt.');

  assert.deepEqual(pageErrors,[], 'Ungefangene Browserfehler in der echten Haupt-Shell: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler während der Speicher-, Fenster-, Audio-, Video- und Jarvis-Regressionen.');
  console.log('RESULT ' + checks.length + '/' + checks.length + ' echte HalDo-Haupt-Shell-Integrationschecks bestanden.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

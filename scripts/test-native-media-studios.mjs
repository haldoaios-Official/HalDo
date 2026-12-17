import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const productionHtml = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
for (const script of ['music-studio-pro.js', 'video-studio-pro.js']) {
  const count = productionHtml.split(script).length - 1;
  assert.equal(count, 1, 'Die aktive Haupt-Shell muss ' + script + ' genau einmal laden.');
}
assert.match(productionHtml, /HalDo Musik Studio Pro Max Professional/,
  'A-Z, Media-Launcher and welcome identity must show the canonical Pro Max Professional studio name.');
assert.match(productionHtml, /'music-studio':'HalDo Musik Studio Pro Max Professional'/,
  'The canonical Music Studio welcome must use the same Pro Max Professional identity.');

const server = http.createServer((_req, res) => {
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
  res.end('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
});
let browser;
let fixtureDir;
const checks = [];
const errors = [];
function pass(label) {
  checks.push(label);
  console.log('PASS ' + label);
}

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({
    headless:true,
    args:['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
  });
  const page = await browser.newPage({acceptDownloads:true, viewport:{width:1440,height:1000}});
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(15000);
  await page.goto('http://127.0.0.1:' + address.port + '/', {waitUntil:'domcontentloaded'});
  await page.context().grantPermissions(['microphone'], {origin:'http://127.0.0.1:' + address.port});

  // The actual production files are loaded unchanged. Only the HalDo host boundary
  // (window manager, persistent store and toast) is isolated for deterministic tests.
  await page.evaluate(() => {
    const store = new Map();
    window.__haldoTestStore = store;
    window.__haldoTestWindows = [];
    window.HalDo = {
      Store: {
        get(key, fallback) {
          return store.has(key) ? structuredClone(store.get(key)) : fallback;
        },
        set(key, value) {
          store.set(key, structuredClone(value));
          return true;
        }
      },
      Win: {
        open(title, html) {
          const win = document.createElement('section');
          win.className = 'window';
          win.setAttribute('aria-label', title);
          win.innerHTML = html;
          document.body.appendChild(win);
          window.__haldoTestWindows.push(win);
          return win;
        }
      },
      Toast: {show() {}},
      Registry: {featured:[]},
      Launch(app) { if (app && app.open) app.open(); }
    };
  });

  await page.addScriptTag({path:path.join(ROOT, 'HalDo/apps/music-studio-pro/music-studio-pro.js')});
  await page.addScriptTag({path:path.join(ROOT, 'HalDo/apps/video-studio-pro/video-studio-pro.js')});
  const registered = await page.evaluate(() => ({
    music:typeof HalDo.MusicStudio?.open === 'function' && HalDo['music-studio'] === HalDo.MusicStudio,
    video:typeof HalDo.VideoStudio?.open === 'function' && HalDo['video-studio'] === HalDo.VideoStudio
  }));
  assert.deepEqual(registered, {music:true, video:true});
  pass('Aktive externe Music-/Video-Module registrieren je genau einen echten open()-Handler.');

  // MUSIC STUDIO — persistent text-to-song workspace and local arrangement composition.
  await page.evaluate(() => HalDo.MusicStudio.open());
  const musicRoot = page.locator('.hdms-root').last();
  await musicRoot.waitFor({state:'visible'});
  assert.equal(await musicRoot.getAttribute('data-studio-version'),'2026.12.17',
    'The canonical native app must expose the Pro Max workspace version marker.');
  assert.match(await musicRoot.locator('.hdms-title').textContent(),/HalDo Musik Studio Pro Max Professional/,
    'The visible title must identify the rebuilt Pro Max studio, not the legacy placeholder.');
  // Music Studio mounts its panel and binds event handlers after an 80 ms host-window
  // delay. Waiting for the first rendered Pattern selector prevents an early click
  // from racing the production initialization.
  await musicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await musicRoot.locator('[data-tab="song"]').click();
  await musicRoot.locator('#hdms-song-prompt').waitFor({state:'visible'});
  assert.equal(await musicRoot.locator('#hdms-song-ai').isDisabled(), true,
    'The real AI song button must stay disabled when there is no music backend.');
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-ai').isDisabled(), true,
    'The real AI lyrics button must stay disabled when there is no lyrics backend.');
  await musicRoot.locator('#hdms-song-prompt').fill('Emotional kurdisch-ezidisches Liebeslied über Heimat und Sehnsucht.');
  await musicRoot.locator('#hdms-song-prompt').dispatchEvent('change');
  await musicRoot.locator('#hdms-song-lyrics').fill('[Strophe 1] Heimat klingt in meinem Herzen.\\n[Refrain] Ein Lied verbindet uns.');
  await musicRoot.locator('#hdms-song-lyrics').dispatchEvent('change');
  await musicRoot.locator('#hdms-song-genre').selectOption({label:'Kurdisch / Êzîdî Folk'});
  await musicRoot.locator('#hdms-song-language').selectOption({label:'Kurmancî'});
  await musicRoot.locator('#hdms-song-mood').selectOption({label:'Emotional'});
  await musicRoot.locator('#hdms-song-voice').selectOption({label:'Duett'});
  await musicRoot.locator('#hdms-song-bpm').fill('103');
  await musicRoot.locator('#hdms-song-bpm').dispatchEvent('change');
  await musicRoot.locator('#hdms-song-duration').fill('90');
  await musicRoot.locator('#hdms-song-duration').dispatchEvent('change');
  await musicRoot.locator('#hdms-song-local').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Lokaler Instrumental-Entwurf erstellt'}).waitFor();
  const localSongState = await page.evaluate(() => window.__haldoTestStore.get('music_studio_pro_v1'));
  assert.equal(localSongState.bpm, 103);
  assert.equal(localSongState.songDraft.language, 'Kurmancî');
  assert.equal(localSongState.songDraft.voice, 'Duett');
  assert.equal(localSongState.songDraft.durationSeconds, 90);
  assert.match(localSongState.songDraft.lyrics, /Heimat klingt/);
  assert.equal(localSongState.arrangement.length, 8);
  assert.ok(localSongState.arrangement.every(Boolean), 'The local text-based song must populate all eight arrangement bars.');
  assert.ok(localSongState.patterns.some(pattern => pattern.name === 'Song · Refrain' && pattern.pianoNotes.length >= 4),
    'The generated refrain must contain editable piano-roll notes.');
  assert.ok(localSongState.patterns.some(pattern => pattern.name === 'Song · Strophe'),
    'The generated song must include a verse pattern.');
  pass('Music Studio: Songtext, Sprache, Genre, Stimmung, Gesangswunsch und BPM bleiben im Projekt gespeichert; lokaler Text-zu-Instrumental-Entwurf erzeugt vier editierbare Patterns und einen gefüllten 8-Takt-Ablauf. Ein unverbundener KI-Dienst wird nicht als verfügbar ausgegeben.');

  await musicRoot.locator('[data-tab="master"]').click();
  const localSongWavPromise=page.waitForEvent('download');
  await musicRoot.locator('#hdms-export').click();
  const localSongWav=await localSongWavPromise;
  const localSongWavBytes=await fs.readFile(await localSongWav.path());
  assert.equal(localSongWavBytes.toString('ascii',0,4),'RIFF');
  assert.equal(localSongWavBytes.toString('ascii',8,12),'WAVE');
  assert.ok(localSongWavBytes.readUInt32LE(40)>0,
    'The text-derived arrangement must produce a WAV with actual PCM payload.');
  pass('Music Studio: Text-zu-Instrumental-Entwurf rendert über die echte OfflineAudioContext-Engine eine nichtleere PCM-WAV-Datei.');

  // A deterministic mock adapter verifies the real provider contract without
  // pretending that a production AI music provider is connected to HalDo.
  const providerSampleRate=44100,providerFrames=4410;
  const providerWav=Buffer.alloc(44+providerFrames*2);
  providerWav.write('RIFF',0,'ascii');providerWav.writeUInt32LE(36+providerFrames*2,4);
  providerWav.write('WAVE',8,'ascii');providerWav.write('fmt ',12,'ascii');
  providerWav.writeUInt32LE(16,16);providerWav.writeUInt16LE(1,20);providerWav.writeUInt16LE(1,22);
  providerWav.writeUInt32LE(providerSampleRate,24);providerWav.writeUInt32LE(providerSampleRate*2,28);
  providerWav.writeUInt16LE(2,32);providerWav.writeUInt16LE(16,34);
  providerWav.write('data',36,'ascii');providerWav.writeUInt32LE(providerFrames*2,40);
  for(let i=0;i<providerFrames;i++)providerWav.writeInt16LE(Math.round(Math.sin(2*Math.PI*330*i/providerSampleRate)*8000),44+i*2);
  await page.evaluate(bytes=>{
    window.__haldoMockMusicRequests={lyrics:null,song:null};
    window.HalDoServices={music:{
      async generateLyrics(request){
        window.__haldoMockMusicRequests.lyrics=request;
        return {lyrics:'[Strophe 1] Heimat klingt im Herzen.\\n[Refrain] Unser Lied trägt Hoffnung.'};
      },
      async generateSong(request){
        window.__haldoMockMusicRequests.song=request;
        return {audioBlob:new Blob([Uint8Array.from(bytes)],{type:'audio/wav'}),mimeType:'audio/wav',fileName:'HalDo-AI-Testsong.wav'};
      }
    }};
  },Array.from(providerWav));
  await musicRoot.locator('[data-tab="song"]').click();
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-ai').isEnabled(),true,
    'The AI lyrics control must activate only after a test provider adapter is present.');
  assert.equal(await musicRoot.locator('#hdms-song-ai').isEnabled(),true,
    'The AI audio control must activate only after a test provider adapter is present.');
  await musicRoot.locator('#hdms-song-lyrics-ai').click();
  await musicRoot.locator('#hdms-song-provider-status').filter({hasText:'Liedtext vom verbundenen KI-Dienst übernommen'}).waitFor();
  assert.match(await musicRoot.locator('#hdms-song-lyrics').inputValue(),/Unser Lied trägt Hoffnung/);
  await musicRoot.locator('#hdms-song-ai').click();
  await musicRoot.locator('#hdms-song-provider-status').filter({hasText:'KI-Audiodatei wurde lokal geprüft, gespeichert und in das Arrangement eingefügt'}).waitFor();
  const providerSongState=await page.evaluate(()=>({
    project:window.__haldoTestStore.get('music_studio_pro_v1'),
    requests:window.__haldoMockMusicRequests
  }));
  assert.equal(providerSongState.requests.lyrics.language,'Kurmancî');
  assert.equal(providerSongState.requests.song.audioFormat,'mp3');
  assert.equal(providerSongState.requests.song.durationSeconds,90);
  assert.equal(providerSongState.requests.song.voice,'Duett');
  assert.equal(providerSongState.project.songDraft.lastMode,'ai-audio');
  assert.equal(providerSongState.project.audioAssets.length,1);
  assert.equal(providerSongState.project.audioAssets[0].name,'HalDo-AI-Testsong.wav');
  assert.equal(providerSongState.project.audioClips.length,1);
  assert.equal(providerSongState.project.audioClips[0].assetId,providerSongState.project.songDraft.lastGeneratedAudioAssetId);
  const providerBinary=await page.evaluate(async assetId=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const asset=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').get(assetId);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();return {bytes:asset&&asset.data&&asset.data.byteLength||0,duration:asset&&asset.duration||0};
  },providerSongState.project.songDraft.lastGeneratedAudioAssetId);
  assert.equal(providerBinary.bytes,providerWav.length);
  assert.ok(providerBinary.duration>0.09&&providerBinary.duration<0.11);
  pass('Music Studio: Ein kontrollierter Test-Provider liefert Lyrics und echte WAV-Bytes; HalDo importiert, validiert und speichert das Audio in IndexedDB und fügt es als Arrangement-Clip ein. Das ist ein Adaptervertragstest, kein Nachweis eines verbundenen Produktions-KI-Dienstes.');

  // Remove only the injected provider fixture and reopen the same canonical app.
  // This keeps the later pre-existing audio-library checks isolated and deterministic.
  await page.evaluate(async assetId=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    project.audioAssets=(project.audioAssets||[]).filter(asset=>asset.id!==assetId);
    project.audioClips=(project.audioClips||[]).filter(clip=>clip.assetId!==assetId);
    if(project.songDraft){
      delete project.songDraft.lastMode;
      delete project.songDraft.lastGeneratedAt;
      delete project.songDraft.lastGeneratedAudioAssetId;
    }
    window.__haldoTestStore.set('music_studio_pro_v1',project);
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('assets','readwrite');
      tx.objectStore('assets').delete(assetId);
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
    db.close();
    window.__haldoTestWindows.at(-1)?.remove();
  },providerSongState.project.songDraft.lastGeneratedAudioAssetId);
  await page.evaluate(()=>HalDo.MusicStudio.open());
  await musicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await musicRoot.locator('[data-tab="audio"]').click();
  assert.equal(await musicRoot.locator('[data-audio-play]').count(),0,
    'The injected provider fixture must be removed before the original clean audio-import regression begins.');

  await musicRoot.locator('[data-tab="sequencer"]').click();
  await musicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await musicRoot.locator('#hdms-demo').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Groove-Vorlage erstellt'}).waitFor();
  await musicRoot.locator('[data-tab="arrangement"]').click();
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(), 8);
  await musicRoot.locator('#hdms-arrangement-fill').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'alle 8 Takte'}).waitFor();
  pass('Music Studio: Groove erstellen, Arrangement öffnen und acht Takte belegen.');

  await musicRoot.locator('#hdms-play').click();
  await musicRoot.locator('#hdms-play').filter({hasText:'Pause'}).waitFor();
  await musicRoot.locator('#hdms-stop').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Wiedergabe gestoppt'}).waitFor();
  pass('Music Studio: Web-Audio-Wiedergabe nach Nutzeraktion starten und stoppen.');

  await musicRoot.locator('[data-tab="master"]').click();
  const wavPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-export').click();
  const wavDownload = await wavPromise;
  const wavPath = await wavDownload.path();
  const wav = await fs.readFile(wavPath);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.readUInt16LE(20), 1, 'WAV muss unkomprimiertes PCM enthalten.');
  assert.equal(wav.readUInt32LE(24), 44100, 'WAV-Samplerate muss 44,1 kHz betragen.');
  assert.ok(wav.readUInt32LE(40) > 0, 'WAV-Datenblock darf nicht leer sein.');
  await musicRoot.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert'}).waitFor();
  pass('Music Studio: echter WAV-Export ist gültige 44,1-kHz-PCM-Datei mit Audiodaten.');

  await musicRoot.locator('[data-tab="piano"]').click();
  const midiPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-midi-export').click();
  const midiDownload = await midiPromise;
  const midi = await fs.readFile(await midiDownload.path());
  assert.equal(midi.toString('ascii', 0, 4), 'MThd');
  assert.equal(midi.toString('ascii', 14, 18), 'MTrk');
  pass('Music Studio: MIDI-Export enthält gültige Standard-MIDI-Header.');

  await musicRoot.locator('#hdms-project-name').fill('HalDo Regression Project');
  await musicRoot.locator('#hdms-project-name').dispatchEvent('change');
  const projectPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-project-export').click();
  const projectDownload = await projectPromise;
  const project = JSON.parse(await fs.readFile(await projectDownload.path(), 'utf8'));
  assert.equal(project.app, 'HalDoMusicStudioPro');
  assert.equal(project.formatVersion, 1);
  assert.equal(project.project.projectName, 'HalDo Regression Project');
  project.project.projectName = 'HalDo Restored Project';
  await musicRoot.locator('#hdms-project-file').setInputFiles({
    name:'restored.haldo-music.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(project))
  });
  await musicRoot.locator('#hdms-status').filter({hasText:'HalDo Restored Project'}).waitFor();
  assert.equal(await musicRoot.locator('#hdms-project-name').inputValue(), 'HalDo Restored Project');
  pass('Music Studio: Projektdatei exportieren und nach Änderung wieder importieren.');

  await musicRoot.locator('#hdms-bpm').fill('123');
  await musicRoot.locator('#hdms-bpm').dispatchEvent('change');
  await page.waitForFunction(() => window.__haldoTestStore.size > 0);
  await page.evaluate(() => window.__haldoTestWindows[0]?.remove());
  await musicRoot.waitFor({state:'detached'});
  await page.evaluate(() => HalDo.MusicStudio.open());
  const reopenedMusic = page.locator('.hdms-root').last();
  await reopenedMusic.waitFor({state:'visible'});
  // The production module mounts its controls on a zero-delay task after the window shell appears.
  // Wait for the initial panel to be rendered before interacting with its tab handlers.
  await reopenedMusic.locator('#hdms-pattern-select').waitFor({state:'attached'});
  assert.equal(await reopenedMusic.locator('#hdms-bpm').inputValue(), '123');
  pass('Music Studio: lokale Projekteinstellungen bleiben nach Schließen und erneutem Öffnen erhalten.');
  // Real audio asset import: decode a PCM WAV, persist its original bytes in IndexedDB,
  // audition it, close the studio and verify metadata + binary survive reopening.
  await reopenedMusic.locator('[data-tab="audio"]').click();
  const sampleRate = 44100;
  const frames = 4410;
  const wavFixture = Buffer.alloc(44 + frames * 2);
  wavFixture.write('RIFF', 0, 'ascii');
  wavFixture.writeUInt32LE(36 + frames * 2, 4);
  wavFixture.write('WAVE', 8, 'ascii');
  wavFixture.write('fmt ', 12, 'ascii');
  wavFixture.writeUInt32LE(16, 16);
  wavFixture.writeUInt16LE(1, 20);
  wavFixture.writeUInt16LE(1, 22);
  wavFixture.writeUInt32LE(sampleRate, 24);
  wavFixture.writeUInt32LE(sampleRate * 2, 28);
  wavFixture.writeUInt16LE(2, 32);
  wavFixture.writeUInt16LE(16, 34);
  wavFixture.write('data', 36, 'ascii');
  wavFixture.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) wavFixture.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 9000), 44 + i * 2);
  await reopenedMusic.locator('#hdms-audio-file').setInputFiles({
    name:'haldo-440hz-test.wav', mimeType:'audio/wav', buffer:wavFixture
  });
  await reopenedMusic.locator('#hdms-status').filter({hasText:'Audio importiert und lokal gespeichert'}).waitFor();
  assert.equal(await reopenedMusic.locator('[data-audio-play]').count(), 1);
  const storedAsset = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('haldo_music_media_v1', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const asset = await new Promise((resolve, reject) => {
      const request = db.transaction('assets', 'readonly').objectStore('assets').getAll();
      request.onsuccess = () => resolve(request.result[0]);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return {name:asset?.name, bytes:asset?.data?.byteLength || 0, duration:asset?.duration || 0};
  });
  assert.equal(storedAsset.name, 'haldo-440hz-test.wav');
  assert.equal(storedAsset.bytes, wavFixture.length);
  assert.ok(storedAsset.duration > 0.09 && storedAsset.duration < 0.11);
  await reopenedMusic.locator('[data-audio-play]').click();
  await reopenedMusic.locator('#hdms-status').filter({hasText:'Wiedergabe: haldo-440hz-test.wav'}).waitFor();
  pass('Music Studio: WAV-Audiodatei wird decodiert, binär in IndexedDB gespeichert und real abgespielt.');

  await reopenedMusic.locator('[data-audio-add]').click();
  const clipState = await page.evaluate(() => window.__haldoTestStore.get('music_studio_pro_v1').audioClips);
  assert.equal(clipState.length, 1);
  assert.equal(clipState[0].assetId, (await page.evaluate(() => window.__haldoTestStore.get('music_studio_pro_v1').audioAssets[0].id)));
  await reopenedMusic.locator('[data-tab="arrangement"]').click();
  await reopenedMusic.locator('#hdms-panel').filter({hasText:'Audio-Clips · 1'}).waitFor();
  assert.match(await reopenedMusic.locator('#hdms-panel').innerText(), /haldo-440hz-test\.wav/);
  const clipGain = reopenedMusic.locator('[data-clip-gain]').first();
  const clipPan = reopenedMusic.locator('[data-clip-pan]').first();
  await clipGain.evaluate(el => { el.value = '50'; el.dispatchEvent(new Event('input', {bubbles:true})); });
  await clipPan.evaluate(el => { el.value = '-50'; el.dispatchEvent(new Event('input', {bubbles:true})); });
  await reopenedMusic.locator('[data-clip-trim-start]').fill('0.02');
  await reopenedMusic.locator('[data-clip-trim-start]').dispatchEvent('change');
  await reopenedMusic.locator('[data-clip-trim-end]').fill('0.08');
  await reopenedMusic.locator('[data-clip-trim-end]').dispatchEvent('change');
  const clipMix = await page.evaluate(() => window.__haldoTestStore.get('music_studio_pro_v1').audioClips[0]);
  assert.equal(clipMix.gain, 0.5);
  assert.equal(clipMix.pan, -0.5);
  assert.equal(clipMix.trimStart, 0.02);
  assert.equal(clipMix.trimEnd, 0.08);
  await reopenedMusic.locator('#hdms-arrangement-clear').click();
  assert.deepEqual(errors, [], 'Trim-Eingaben verursachen beim Verlassen des Feldes keine Laufzeitfehler.');
  await page.evaluate(() => {
    window.__haldoAudioStartCalls = [];
    const nativeStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(when, offset, duration) {
      window.__haldoAudioStartCalls.push([when, offset, duration]);
      return nativeStart.call(this, when, offset, duration);
    };
  });
  await reopenedMusic.locator('[data-tab="master"]').click();
  const clipWavPromise = page.waitForEvent('download');
  await reopenedMusic.locator('#hdms-export').click();
  const clipWavDownload = await clipWavPromise;
  const clipWav = await fs.readFile(await clipWavDownload.path());
  assert.equal(clipWav.toString('ascii', 0, 4), 'RIFF');
  const correlationAmplitude = (fromSeconds, toSeconds) => {
    const from = Math.floor(fromSeconds * 44100), to = Math.floor(toSeconds * 44100);
    let real = 0, imag = 0;
    for (let i = from; i < to; i++) {
      const sample = clipWav.readInt16LE(44 + i * 4) / 32768;
      const phase = 2 * Math.PI * 440 * i / 44100;
      real += sample * Math.cos(phase);
      imag += sample * Math.sin(phase);
    }
    return 2 * Math.hypot(real, imag) / Math.max(1, to - from);
  };
  const insideTrim = correlationAmplitude(0.025, 0.075);
  assert.ok(insideTrim > 0.04, 'WAV-Export enthält den getrimmten 440-Hz-Clip im Schnittbereich nicht: ' + insideTrim);
  const scheduledTrim = await page.evaluate(() => window.__haldoAudioStartCalls);
  assert.ok(scheduledTrim.some(args => Math.abs(args[1] - 0.02) < 0.001 && Math.abs(args[2] - 0.06) < 0.001), 'AudioBufferSource wurde nicht mit Trim-Offset 0,02 s und Dauer 0,06 s geplant: ' + JSON.stringify(scheduledTrim));
  await reopenedMusic.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert'}).waitFor();
  pass('Music Studio: importierter Audio-Clip liegt im Arrangement und sein 440-Hz-Signal ist im WAV-Export nachweisbar.');

  await reopenedMusic.locator('[data-tab="audio"]').click();
  await reopenedMusic.locator('#hdms-audio-file').waitFor({state:'attached'});
  await reopenedMusic.locator('#hdms-audio-file').setInputFiles({
    name:'not-audio.txt', mimeType:'text/plain', buffer:Buffer.from('not audio')
  });
  await reopenedMusic.locator('#hdms-status').filter({hasText:'Nicht unterstütztes Audioformat'}).waitFor();
  pass('Music Studio: nicht unterstützte Dateien werden vor dem Import abgewiesen.');

  await page.evaluate(() => window.__haldoTestWindows.at(-1)?.remove());
  await reopenedMusic.waitFor({state:'detached'});
  await page.evaluate(() => HalDo.MusicStudio.open());
  const reopenedWithAudio = page.locator('.hdms-root').last();
  await reopenedWithAudio.waitFor({state:'visible'});
  // Wait for the delayed production mount before clicking the tab; then wait for its panel render.
  await reopenedWithAudio.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await reopenedWithAudio.locator('[data-tab="audio"]').click();
  await reopenedWithAudio.locator('[data-audio-play]').waitFor({state:'attached'});
  assert.equal(await reopenedWithAudio.locator('[data-audio-play]').count(), 1);
  await reopenedWithAudio.locator('[data-audio-play]').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Wiedergabe: haldo-440hz-test.wav'}).waitFor();
  pass('Music Studio: Audio-Metadaten und gespeicherte Originaldatei überstehen Schließen und erneutes Öffnen.');

  // Observe the actual MediaStream tracks so the test proves local device cleanup.
  await page.evaluate(() => {
    window.__haldoMicStreams=[];
    const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async function(constraints){
      const stream=await original(constraints);
      window.__haldoMicStreams.push(stream);
      return stream;
    };
  });
  const micStart=reopenedWithAudio.locator('#hdms-mic-record');
  const micStop=reopenedWithAudio.locator('#hdms-mic-stop');
  const micCancel=reopenedWithAudio.locator('#hdms-mic-cancel');
  const micFeedback=reopenedWithAudio.locator('#hdms-mic-status');
  assert.equal(await micStart.isEnabled(),true);
  await micStart.click();
  await micFeedback.filter({hasText:'Aufnahme läuft'}).waitFor();
  await page.waitForTimeout(700);
  assert.equal(await micStop.isEnabled(),true);
  await micStop.click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Audio importiert und lokal gespeichert: HalDo-Mikrofon-'}).waitFor({timeout:20000});
  assert.equal(await reopenedWithAudio.locator('[data-audio-play]').count(),2);
  const recordedAsset=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const rows=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').getAll();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();
    const row=rows.find(item=>/^HalDo-Mikrofon-/.test(item.name||''));
    return row?{name:row.name,bytes:row.size,duration:row.duration,type:row.type}:null;
  });
  assert.ok(recordedAsset,'MediaRecorder output must be stored as a local audio asset.');
  assert.ok(recordedAsset.bytes>44,'Recorded microphone file must contain encoded audio bytes.');
  assert.ok(recordedAsset.duration>0.1&&recordedAsset.duration<180,'Recorded microphone duration must be decoded.');
  assert.ok(recordedAsset.type.startsWith('audio/'));
  const streamEnded=await page.evaluate(()=>window.__haldoMicStreams.length===1&&window.__haldoMicStreams[0].getTracks().every(track=>track.readyState==='ended'));
  assert.equal(streamEnded,true,'Microphone tracks must be released after stopping the recording.');
  pass('Music Studio: MediaRecorder nimmt auf, decodiert die echte Aufnahme und speichert sie lokal in IndexedDB; Mikrofon-Stream wird freigegeben.');

  // A second recording can be discarded without leaving a file behind.
  await micStart.click();
  await micFeedback.filter({hasText:'Aufnahme läuft'}).waitFor();
  await page.waitForTimeout(300);
  await micCancel.click();
  await micFeedback.filter({hasText:'verworfen'}).waitFor();
  await page.waitForTimeout(300);
  assert.equal(await reopenedWithAudio.locator('[data-audio-play]').count(),2);
  const allStreamsEnded=await page.evaluate(()=>window.__haldoMicStreams.length===2&&window.__haldoMicStreams.every(stream=>stream.getTracks().every(track=>track.readyState==='ended')));
  assert.equal(allStreamsEnded,true,'Both stopped and discarded microphone streams must be released.');
  pass('Music Studio: Aufnahme verwerfen speichert keine Datei und beendet alle Mikrofon-Tracks.');
  await page.evaluate(() => window.__haldoTestWindows.at(-1)?.remove());
  await reopenedWithAudio.waitFor({state:'detached'});

  // VIDEO STUDIO — generate a deterministic source clip, decode it in Chromium,
  // send it through the real production importer, then verify both failure recovery
  // and a successful MediaRecorder/Canvas WebM export.
  fixtureDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haldo-native-media-'));
  const sourcePath = path.join(fixtureDir, 'haldo-source.webm');
  execFileSync('ffmpeg', [
    '-hide_banner','-loglevel','error','-y',
    '-f','lavfi','-i','testsrc2=size=320x180:rate=12',
    '-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=1.2',
    '-map','0:v:0','-map','1:a:0','-t','1.2',
    '-c:v','libvpx','-deadline','realtime','-cpu-used','8',
    '-b:v','500k','-pix_fmt','yuv420p','-g','12',
    '-c:a','libopus','-b:a','64k','-f','webm',sourcePath
  ], {stdio:'pipe'});
  const sourceBytes = await fs.readFile(sourcePath);
  assert.ok(sourceBytes.length > 1000);
  assert.equal(sourceBytes.readUInt32BE(0), 0x1A45DFA3, 'WebM/EBML-Header fehlt.');

  const decodeCheck = await page.evaluate(async bytes => {
    const blob = new Blob([new Uint8Array(bytes)], {type:'video/webm'});
    const url = URL.createObjectURL(blob);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    const result = await new Promise(resolve => {
      const timeout = setTimeout(() => resolve({ok:false, reason:'decoder timeout'}), 10000);
      probe.onloadedmetadata = () => {
        clearTimeout(timeout);
        resolve({ok:true, duration:probe.duration, width:probe.videoWidth, height:probe.videoHeight});
      };
      probe.onerror = () => {
        clearTimeout(timeout);
        resolve({ok:false, code:probe.error?.code, message:probe.error?.message});
      };
      probe.src = url;
      probe.load();
    });
    URL.revokeObjectURL(url);
    probe.removeAttribute('src');
    probe.load();
    return result;
  }, Array.from(sourceBytes));
  assert.equal(decodeCheck.ok, true, 'Testclip kann Chromium nicht decodieren: ' + JSON.stringify(decodeCheck));
  assert.equal(decodeCheck.width, 320);
  assert.equal(decodeCheck.height, 180);
  pass('Video-Testfixture ist unabhängig per Chromium-Decoder geprüft.');

  await page.evaluate(() => HalDo.VideoStudio.open());
  const videoRoot = page.locator('.hdvs-root').last();
  await videoRoot.waitFor({state:'visible'});
  // The host window is inserted before the production module's 60 ms listener setup.
  await page.waitForTimeout(140);
  await videoRoot.locator('#hdvs-title-text').fill('HalDo Testfilm');
  await videoRoot.locator('#hdvs-title-position').selectOption('bottom');
  assert.equal(await videoRoot.locator('#hdvs-overlay').innerText(), 'HalDo Testfilm');
  assert.ok((await videoRoot.locator('#hdvs-overlay').getAttribute('class')).includes('bottom'));
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-source.webm', mimeType:'video/webm', buffer:sourceBytes
  });
  await videoRoot.locator('.hdvs-clipname').filter({hasText:'haldo-source.webm'}).waitFor();
  await page.waitForFunction(() => {
    const status = document.querySelector('.hdvs-root #hdvs-status');
    return status && /Video importiert|kann dieser Browser nicht decodieren/.test(status.textContent);
  }, null, {timeout:20000});
  const importStatus = await videoRoot.locator('#hdvs-status').innerText();
  assert.match(importStatus, /Video importiert/, 'Produktiver Videoimport fehlgeschlagen: ' + importStatus);
  // Import probes metadata in a detached media element; the visible preview loads
  // only when the user selects the clip, matching the actual editor workflow.
  await videoRoot.locator('.hdvs-clip').first().click();
  await page.waitForFunction(() => {
    const preview = document.querySelector('.hdvs-root #hdvs-preview');
    return preview && preview.readyState >= 1 && preview.videoWidth > 0;
  }, null, {timeout:15000});
  const importedMetadata = await videoRoot.locator('#hdvs-preview').evaluate(video => ({
    width:video.videoWidth, height:video.videoHeight, duration:video.duration
  }));
  assert.equal(importedMetadata.width, 320);
  assert.equal(importedMetadata.height, 180);
  assert.ok(importedMetadata.duration > 0);
  pass('Video Studio: echten WebM-Clip über die aktive Importoberfläche laden und Metadaten lesen.');

  // Export setup previously constructed MediaStream before entering try/finally.
  // This deterministic failure verifies that the visible UI is always recoverable.
  await page.evaluate(() => {
    window.__haldoOriginalMediaStream = window.MediaStream;
    window.MediaStream = function () { throw new Error('Injected MediaStream setup failure'); };
  });
  await videoRoot.locator('#hdvs-export').click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Videoexport fehlgeschlagen: Injected MediaStream setup failure'}).waitFor();
  assert.equal(await videoRoot.locator('#hdvs-export').isDisabled(), false,
    'Export button must be restored after MediaStream setup throws.');
  await page.evaluate(() => { window.MediaStream = window.__haldoOriginalMediaStream; });
  pass('Video Studio: MediaStream-Setupfehler wird angezeigt und Export-Schaltfläche zuverlässig wieder aktiviert.');

  // Test a real export from the imported source clip.
  const realExport = page.waitForEvent('download', {timeout:30000})
    .then(download => ({download}))
    .catch(error => ({error:error.message}));
  await videoRoot.locator('#hdvs-export').click();
  await page.waitForFunction(() => {
    const status = document.querySelector('.hdvs-root #hdvs-status');
    return status && /Export abgeschlossen|Videoexport fehlgeschlagen/.test(status.textContent);
  }, null, {timeout:20000});
  const exportState = await videoRoot.evaluate(root => ({
    status:root.querySelector('#hdvs-status')?.textContent || '',
    currentTime:root.querySelector('#hdvs-preview')?.currentTime || 0,
    duration:root.querySelector('#hdvs-preview')?.duration || 0,
    paused:root.querySelector('#hdvs-preview')?.paused,
    readyState:root.querySelector('#hdvs-preview')?.readyState,
    progress:root.querySelector('[data-progress]')?.style.width || ''
  }));
  assert.match(exportState.status, /Export abgeschlossen/,
    'Produktiver Videoexport nicht abgeschlossen: ' + JSON.stringify(exportState));
  const downloadResult = await realExport;
  assert.ok(downloadResult.download, 'Kein Download nach erfolgreichem Export: ' + String(downloadResult.error || 'unbekannt'));
  const videoDownload = downloadResult.download;
  const videoPath = await videoDownload.path();
  const videoBytes = await fs.readFile(videoPath);
  assert.ok(videoBytes.length > 1000, 'Videoexport hat keine verwertbaren Mediendaten erzeugt.');
  assert.equal(videoBytes.readUInt32BE(0), 0x1A45DFA3, 'Export enthält keinen gültigen WebM/EBML-Header.');
  console.log('DEBUG Video export state: ' + JSON.stringify(exportState) + ' · bytes=' + videoBytes.length);
  // Count video frames without asking ffprobe to decode Opus packets. Audio is
  // validated separately by strict FFmpeg decoding and a PCM non-silence check.
  const videoProbeJson = execFileSync('ffprobe', [
    '-v','error','-select_streams','v:0','-count_frames','-show_streams','-show_format','-of','json',videoPath
  ], {encoding:'utf8'});
  const videoProbe = JSON.parse(videoProbeJson);
  assert.match(videoProbe.format.format_name, /matroska|webm/);
  const videoStream = (videoProbe.streams || []).find(stream => stream.codec_type === 'video');
  assert.ok(videoStream, 'Der WebM-Export enthält keinen Videostream: ' + videoProbeJson);
  const decodedVideoFrames = Number(videoStream.nb_read_frames || 0);
  assert.ok(decodedVideoFrames >= 3,
    'Der WebM-Export enthält nicht mindestens drei decodierbare Videoframes ('+decodedVideoFrames+'). ' + videoProbeJson);

  const audioProbeJson = execFileSync('ffprobe', [
    '-v','error','-select_streams','a:0','-show_streams','-show_format','-of','json',videoPath
  ], {encoding:'utf8'});
  const audioProbe = JSON.parse(audioProbeJson);
  const audioStream = (audioProbe.streams || []).find(stream => stream.codec_type === 'audio');
  assert.ok(audioStream, 'Der WebM-Export enthält keinen Audiostream: ' + audioProbeJson);

  // Ask ffprobe only for video packets. Audio packet parsing can emit
  // codec-header warnings even when the complete audio stream decodes to PCM;
  // audio validity is verified below by strict decoding and measured signal.
  const packetJson = execFileSync('ffprobe', [
    '-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pts_time,duration_time','-of','json',videoPath
  ], {encoding:'utf8'});
  const videoPackets = JSON.parse(packetJson).packets || [];
  const lastVideoTime = videoPackets.reduce((last, packet) => Math.max(last,
    Number(packet.pts_time) + Math.max(0, Number(packet.duration_time) || 0)), 0);
  assert.ok(videoPackets.length >= 3 && lastVideoTime >= 0.1,
    'Der WebM-Export enthält nicht mindestens drei Videopakete über mindestens 100 ms ('+videoPackets.length+' Pakete, '+lastVideoTime.toFixed(3)+' s). ' + packetJson);

  // Decode the complete file with fatal decoder-error handling, then extract
  // the audio to PCM and confirm that the exported track contains real signal.
  execFileSync('ffmpeg', ['-v','error','-xerror','-i',videoPath,'-map','0:v:0','-map','0:a:0','-f','null','-'], {stdio:'pipe'});
  const pcmBytes = execFileSync('ffmpeg', [
    '-v','error','-xerror','-i',videoPath,'-map','0:a:0',
    '-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','pipe:1'
  ], {maxBuffer:8*1024*1024});
  assert.ok(pcmBytes.length >= 48000,
    'Der exportierte Audiostream enthält weniger als 0,5 Sekunden decodierbare PCM-Daten.');
  let pcmEnergy = 0;
  let pcmSamples = 0;
  for (let offset=0;offset+1<pcmBytes.length;offset+=2) {
    const sample = pcmBytes.readInt16LE(offset);
    pcmEnergy += sample*sample;
    pcmSamples += 1;
  }
  const pcmRms = pcmSamples ? Math.sqrt(pcmEnergy/pcmSamples) : 0;
  assert.ok(pcmRms > 100,
    'Der exportierte Audiostream ist stumm oder nahezu stumm (PCM RMS '+pcmRms.toFixed(2)+').');
  console.log('DEBUG WebM verification: '+JSON.stringify({
    bytes:videoBytes.length,
    decodedVideoFrames,
    videoPackets:videoPackets.length,
    videoTimelineSeconds:Number(lastVideoTime.toFixed(3)),
    audioPcmBytes:pcmBytes.length,
    audioPcmRms:Number(pcmRms.toFixed(2))
  }));
  await videoRoot.locator('#hdvs-status').filter({hasText:'Export abgeschlossen'}).waitFor();
  assert.equal(await videoRoot.locator('#hdvs-export').isDisabled(), false);
  pass('Video Studio: realer WebM-Export ist nicht leer und durch FFprobe als abspielbare Datei lesbar.');

  assert.deepEqual(errors, [], 'Ungefangene JavaScript-Laufzeitfehler: ' + errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler während der Music-/Video-Kernabläufe.');
  console.log('RESULT ' + checks.length + '/' + checks.length + ' aktive Media-Studio-Chromium-Checks bestanden.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  if (fixtureDir) await fs.rm(fixtureDir, {recursive:true, force:true});
}

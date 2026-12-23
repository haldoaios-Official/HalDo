import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  BlobReader,
  BlobWriter,
  ZipReader,
  ZipWriter
} from '@zip.js/zip.js';

const ROOT = process.cwd();
const musicPath = path.join(ROOT, 'HalDo/apps/music-studio-pro/music-studio-pro.js');
const servicePath = path.join(ROOT, 'HalDo/apps/music-studio-pro/music-studio-portability.js');
const workerPath = path.join(ROOT, 'HalDo/apps/music-studio-pro/workers/music-studio-portability-worker.js');
const bundlePath = path.join(ROOT, 'assets/vendor/zipjs/zip-fs-native.min.js');

const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (pathname === '/') {
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
      res.end('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
      return;
    }
    const files = new Map([
      ['/HalDo/apps/music-studio-pro/music-studio-portability.js', servicePath],
      ['/HalDo/apps/music-studio-pro/music-studio-pro.js', musicPath],
      ['/HalDo/apps/music-studio-pro/workers/music-studio-portability-worker.js', workerPath],
      ['/HalDo/assets/vendor/zipjs/zip-fs-native.min.js', bundlePath]
    ]);
    if (!files.has(pathname)) {
      res.writeHead(404).end();
      return;
    }
    const bytes = await fs.readFile(files.get(pathname));
    res.writeHead(200, {
      'Content-Type':'text/javascript; charset=utf-8',
      'Cache-Control':'no-store'
    });
    res.end(bytes);
  } catch (error) {
    res.writeHead(500).end(String(error));
  }
});

const checks = [];
const errors = [];
let browser;
function pass(label) {
  checks.push(label);
  console.log('PASS ' + label);
}
function makeWav(seconds=4) {
  const sampleRate = 44100;
  const frames = Math.round(sampleRate * seconds);
  const bytes = Buffer.alloc(44 + frames * 2);
  bytes.write('RIFF',0,'ascii');
  bytes.writeUInt32LE(36 + frames * 2,4);
  bytes.write('WAVE',8,'ascii');
  bytes.write('fmt ',12,'ascii');
  bytes.writeUInt32LE(16,16);
  bytes.writeUInt16LE(1,20);
  bytes.writeUInt16LE(1,22);
  bytes.writeUInt32LE(sampleRate,24);
  bytes.writeUInt32LE(sampleRate * 2,28);
  bytes.writeUInt16LE(2,32);
  bytes.writeUInt16LE(16,34);
  bytes.write('data',36,'ascii');
  bytes.writeUInt32LE(frames * 2,40);
  for (let i=0;i<frames;i++) {
    bytes.writeInt16LE(
      Math.round(Math.sin(2*Math.PI*440*i/sampleRate)*9000),
      44+i*2
    );
  }
  return bytes;
}

async function makeTamperedArchive(zipBytes) {
  const reader = new ZipReader(new BlobReader(new Blob([zipBytes])), {
    useWebWorkers:false,
    strictness:'strict',
    checkCrc32:true,
    checkOverlappingEntry:true
  });
  const entries = await reader.getEntries();
  const writer = new ZipWriter(new BlobWriter('application/zip'), {
    useWebWorkers:false,
    level:0,
    zip64:true
  });
  let changed = false;
  try {
    for (const entry of entries) {
      let blob = await entry.getData(new BlobWriter('application/octet-stream'));
      if (entry.filename.startsWith('media/')) {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        assert.ok(bytes.length > 44);
        bytes[bytes.length - 1] ^= 0x01;
        blob = new Blob([bytes],{type:'application/octet-stream'});
        changed = true;
      }
      await writer.add(entry.filename,new BlobReader(blob));
    }
    assert.equal(changed,true,'Test ZIP must include one tampered media payload.');
    return await writer.close();
  } finally {
    await reader.close();
  }
}

async function createStudioPage(context, failStore=false) {
  const page = await context.newPage({acceptDownloads:true,viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(() => {
    const store = new Map();
    window.__haldoTestStore = store;
    window.__haldoFailProjectSave = false;
    window.__haldoTestWindows = [];
    window.HalDo = {
      Store:{
        get(key,fallback) {
          return store.has(key) ? structuredClone(store.get(key)) : fallback;
        },
        set(key,value) {
          if (window.__haldoFailProjectSave && key === 'music_studio_pro_v1' &&
              Array.isArray(value?.audioAssets) && value.audioAssets.length) {
            throw new DOMException('Injected persistent project storage quota error','QuotaExceededError');
          }
          store.set(key,structuredClone(value));
          return true;
        },
        setOrThrow(key,value) {
          return this.set(key,value);
        }
      },
      Win:{
        open(title,html) {
          const win=document.createElement('section');
          win.className='window';
          win.setAttribute('aria-label',title);
          win.innerHTML=html;
          document.body.appendChild(win);
          window.__haldoTestWindows.push(win);
          return win;
        }
      },
      Toast:{show(){}},
      Registry:{featured:[]},
      Launch(app){if(app&&app.open)app.open();}
    };
  });
  await page.addScriptTag({url:'http://127.0.0.1:'+server.address().port+'/HalDo/apps/music-studio-pro/music-studio-portability.js'});
  await page.addScriptTag({url:'http://127.0.0.1:'+server.address().port+'/HalDo/apps/music-studio-pro/music-studio-pro.js'});
  await page.evaluate(()=>HalDo.MusicStudio.open());
  const root=page.locator('.hdms-root').last();
  await root.waitFor({state:'visible'});
  await root.locator('#hdms-pattern-select').waitFor({state:'attached'});
  // Persist an explicit pre-import project so rollback can assert its exact identity.
  await root.locator('#hdms-project-name').fill('HalDo Local Project Before Import');
  await root.locator('#hdms-project-name').dispatchEvent('change');
  assert.equal(await root.locator('#hdms-portable-export').count(),1,
    'The portable ZIP export control must be visible in Music Studio.');
  assert.equal(await root.locator('#hdms-portable-import-trigger').count(),1,
    'The portable ZIP import control must be visible in Music Studio.');
  return {page,root};
}

async function readIndexedDbAssets(page) {
  return page.evaluate(async () => {
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const records=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').getAll();
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    return records.map(record=>({
      id:record.id,
      name:record.name,
      size:record.size,
      blob:record.data instanceof Blob,
      dataBytes:record.data instanceof Blob ? record.data.size : record.data?.byteLength || 0
    }));
  });
}

async function readProjectStore(page) {
  return page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1'));
}

async function clearOpfsTemp(page) {
  return page.evaluate(async () => {
    const root=await navigator.storage.getDirectory();
    const removed=[];
    for await (const [name] of root.entries()) {
      if(!name.startsWith('.haldo-music-project-zip-'))continue;
      removed.push(name);
      await root.removeEntry(name,{recursive:true});
    }
    return removed;
  });
}

try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({
    headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required']
  });

  // SOURCE BROWSER: create a real project with a decoded WAV binary and one
  // arrangement clip, then export via the newly integrated UI control.
  const sourceContext=await browser.newContext({acceptDownloads:true});
  const source=await createStudioPage(sourceContext);
  const sample=makeWav(185);
  await source.root.locator('[data-tab="audio"]').click();
  await source.root.locator('#hdms-audio-file').setInputFiles({
    name:'haldo-440hz-portable.wav',
    mimeType:'audio/wav',
    buffer:sample
  });
  await source.root.locator('#hdms-status')
    .filter({hasText:'Audio importiert und lokal gespeichert'}).waitFor();
  await source.root.locator('[data-audio-add]').click();
  await source.root.locator('[data-tab="arrangement"]').click();
  await source.root.locator('[data-clip-gain]').first().evaluate(el=>{
    el.value='70';el.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await source.root.locator('[data-clip-pan]').first().evaluate(el=>{
    el.value='-20';el.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await source.root.locator('[data-clip-trim-start]').fill('0.02');
  await source.root.locator('[data-clip-trim-start]').dispatchEvent('change');
  await source.root.locator('[data-clip-trim-end]').fill('3.8');
  await source.root.locator('[data-clip-trim-end]').dispatchEvent('change');
  await source.root.locator('#hdms-project-name').fill('HalDo Portable Master Project');
  await source.root.locator('#hdms-project-name').dispatchEvent('change');

  const sourceState=await readProjectStore(source.page);
  assert.equal(sourceState.audioAssets.length,1);
  assert.ok(sourceState.audioAssets[0].duration>180&&sourceState.audioAssets[0].duration<190,
    'A 185-second audio asset must pass the real decoder and IndexedDB import route.');
  assert.equal(sourceState.audioClips.length,1);
  const originalAssetId=sourceState.audioAssets[0].id;

  // Cooperative cancellation after an audio entry is written must reject the
  // task and remove its request-scoped OPFS directory before control returns.
  const exportCancel=await source.page.evaluate(async()=>{
    const state=window.__haldoTestStore.get('music_studio_pro_v1');
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const getRecord=id=>new Promise((resolve,reject)=>{
      const tx=db.transaction('assets','readonly'),request=tx.objectStore('assets').get(id);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    let task;
    task=window.HalDoMusicProjectPortability.exportProject({app:'HalDoMusicStudioPro',formatVersion:1,project:state},getRecord,progress=>{
      if(progress.phase==='export-media'&&progress.current===1)task.cancel();
    });
    try{await task;return {resolved:true};}
    catch(error){return {resolved:false,name:error.name,message:error.message};}
    finally{db.close();}
  });
  assert.equal(exportCancel.resolved,false,'Cancelled ZIP export must not resolve with an archive.');
  assert.equal(exportCancel.name,'AbortError','Cancelled ZIP export must reject as AbortError.');
  assert.deepEqual(await clearOpfsTemp(source.page),[],'Cancelled ZIP export must remove its request-scoped OPFS directory.');
  pass('Music Studio ZIP: kooperativer Export-Abbruch stoppt den Worker, liefert kein Archiv und bereinigt OPFS vollständig.');
  // Keep the UI export task pending until the cancel click. A tiny real ZIP can
  // finish between waitFor(visible) and click on a loaded CI runner, making the
  // correctly hidden idle button look like a flaky UI regression.
  assert.equal(await source.root.locator('#hdms-portable-cancel').isVisible(),false,
    'ZIP cancel button should be hidden while no portability task is active.');
  const uiCancellationProbe=await source.page.evaluate(()=>{
    const api=window.HalDoMusicProjectPortability;
    if(!api||typeof api.exportProject!=='function')throw new Error('The active Music Studio portability API is missing.');
    const probe={api,original:api.exportProject,started:0,cancelled:0};
    api.exportProject=function(){
      probe.started++;
      let rejectTask;
      const task=new Promise((resolve,reject)=>{rejectTask=reject;});
      task.cancel=function(){
        probe.cancelled++;
        const error=new Error('Deterministic UI export cancellation.');
        error.name='AbortError';
        rejectTask(error);
      };
      return task;
    };
    window.__haldoPortableUiCancelProbe=probe;
    return true;
  });
  assert.equal(uiCancellationProbe,true,'A controlled pending portability task must be installed for the UI cancellation test.');
  try{
    const unexpectedUiDownload=source.page.waitForEvent('download',{timeout:1500})
      .then(()=>true).catch(()=>false);
    await source.root.locator('#hdms-portable-export').click();
    await source.root.locator('#hdms-portable-cancel').waitFor({state:'visible'});
    await source.root.locator('#hdms-portable-cancel').click();
    await source.root.locator('#hdms-status').filter({hasText:'ZIP-Export abgebrochen.'}).waitFor();
    const uiCancelCounts=await source.page.evaluate(()=>{
      const probe=window.__haldoPortableUiCancelProbe;
      return {started:probe?.started||0,cancelled:probe?.cancelled||0};
    });
    assert.deepEqual(uiCancelCounts,{started:1,cancelled:1},
      'The visible Studio cancel button must cancel the one active export task exactly once.');
    assert.equal(await unexpectedUiDownload,false,'Cancelling from the Studio UI must not download a ZIP.');
    assert.equal(await source.root.locator('#hdms-portable-cancel').isVisible(),false,
      'ZIP cancel button should be hidden again after cancellation completes.');
    assert.deepEqual(await clearOpfsTemp(source.page),[],
      'Studio UI cancellation must leave no OPFS temporary directory.');
    pass('Music Studio UI: sichtbarer Abbrechen-Knopf ruft task.cancel() genau einmal auf, liefert keinen Download und verschwindet nach dem Abbruch.');
  }finally{
    await source.page.evaluate(()=>{
      const probe=window.__haldoPortableUiCancelProbe;
      if(probe)probe.api.exportProject=probe.original;
      delete window.__haldoPortableUiCancelProbe;
    });
  }
  const zipDownloadPromise=source.page.waitForEvent('download');
  await source.root.locator('#hdms-portable-export').click();
  const zipDownload=await zipDownloadPromise;
  assert.match(zipDownload.suggestedFilename(),/\.haldo-music\.zip$/);
  const zipPath=await zipDownload.path();
  const zipBytes=await fs.readFile(zipPath);
  assert.equal(zipBytes.readUInt32LE(0),0x04034b50,'Portable export must have a ZIP local-header signature.');
  await source.root.locator('#hdms-status')
    .filter({hasText:'Vollständiges ZIP-Projekt exportiert'}).waitFor();
  const cleanupAfterExport=await clearOpfsTemp(source.page);
  assert.deepEqual(cleanupAfterExport,[],'ZIP export must clean the OPFS temp directory.');
  pass('Music Studio: echtes Projekt mit Audio-Clip und WAV-Binärdatei als lokales ZIP exportiert; OPFS bereinigt.');

  // The legacy JSON workflow stays available and deliberately carries metadata,
  // not audio binary payloads.
  const jsonDownloadPromise=source.page.waitForEvent('download');
  await source.root.locator('#hdms-project-export').click();
  const jsonDownload=await jsonDownloadPromise;
  const jsonPayload=JSON.parse(await fs.readFile(await jsonDownload.path(),'utf8'));
  assert.equal(jsonPayload.app,'HalDoMusicStudioPro');
  assert.equal(jsonPayload.project.audioAssets.length,1);
  assert.equal(Object.prototype.hasOwnProperty.call(jsonPayload.project.audioAssets[0],'data'),false);
  pass('Music Studio: bestehender JSON-Export bleibt verfügbar und enthält weiterhin keine Audio-Binärdaten.');

  // Inspect the exact package inventory and metadata using the pinned zip.js API.
  const archiveBlob=new Blob([zipBytes]);
  const inspectReader=new ZipReader(new BlobReader(archiveBlob),{
    useWebWorkers:false,strictness:'strict',checkCrc32:true,checkOverlappingEntry:true
  });
  let packageEntries;
  try {
    packageEntries=await inspectReader.getEntries();
    const names=packageEntries.map(entry=>entry.filename).sort();
    assert.deepEqual(names,['manifest.json','media/000001.bin','project/project.json'].sort());
    const manifestEntry=packageEntries.find(entry=>entry.filename==='manifest.json');
    const manifestText=await manifestEntry.getData(new (await import('@zip.js/zip.js')).TextWriter());
    const manifest=JSON.parse(manifestText);
    assert.equal(manifest.app,'HalDoMusicStudioPro');
    assert.equal(manifest.mediaCount,1);
    assert.equal(manifest.assets[0].id,originalAssetId);
    assert.equal(manifest.assets[0].bytes,sample.length);
    assert.ok(manifest.assets[0].duration>180&&manifest.assets[0].duration<=600,
      'The authenticated ZIP manifest must preserve the long-form audio duration.');
    assert.match(manifest.assets[0].sha256,/^[a-f0-9]{64}$/);
    const projectEntry=packageEntries.find(entry=>entry.filename==='project/project.json');
    const projectText=await projectEntry.getData(new (await import('@zip.js/zip.js')).TextWriter());
    const embeddedProject=JSON.parse(projectText);
    assert.equal(embeddedProject.project.projectName,'HalDo Portable Master Project');
    assert.equal(embeddedProject.project.audioClips.length,1);
    pass('Music Studio ZIP: Manifest, sichere Dateipfade, Projektzustand und Asset-Prüfsumme sind vorhanden.');
  } finally {
    await inspectReader.close();
  }

  // Tamper with the actual audio bytes while rebuilding a structurally valid ZIP.
  // The ZIP CRC is recalculated by the writer; the app-level SHA-256 must still fail.
  const tamperedWriter=new ZipWriter(new BlobWriter('application/zip'),{
    useWebWorkers:false,level:0,zip64:true
  });
  const tamperReader=new ZipReader(new BlobReader(archiveBlob),{
    useWebWorkers:false,strictness:'strict',checkCrc32:true
  });
  try {
    const entries=await tamperReader.getEntries();
    for(const entry of entries) {
      let blob=await entry.getData(new BlobWriter('application/octet-stream'));
      if(entry.filename==='media/000001.bin') {
        const data=new Uint8Array(await blob.arrayBuffer());
        data[data.length-1]^=0x01;
        blob=new Blob([data],{type:'application/octet-stream'});
      }
      await tamperedWriter.add(entry.filename,new BlobReader(blob));
    }
  } finally {
    await tamperReader.close();
  }
  const tamperedBlob=await tamperedWriter.close();
  const tamperedBytes=Buffer.from(await tamperedBlob.arrayBuffer());

  // FRESH BROWSER CONTEXT: restore on a separate origin storage partition with
  // one pre-existing local asset using the same source ID to prove ID remapping.
  const restoreContext=await browser.newContext({acceptDownloads:true});
  const restore=await createStudioPage(restoreContext);
  await restore.page.addScriptTag({path:bundlePath});
  await restore.page.evaluate(async ({id,bytes})=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onupgradeneeded=()=>{
        if(!request.result.objectStoreNames.contains('assets'))request.result.createObjectStore('assets',{keyPath:'id'});
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const record={
      id,name:'keep-local-sentinel.wav',type:'audio/wav',size:bytes,
      duration:1,channels:1,sampleRate:44100,createdAt:new Date().toISOString(),
      data:new Blob([new Uint8Array(bytes)],{type:'audio/wav'})
    };
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('assets','readwrite');
      tx.objectStore('assets').add(record);
      tx.oncomplete=resolve;
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error||new Error('Sentinel seed transaction aborted.'));
    });
    db.close();
  },{id:originalAssetId,bytes:sample.length});

  const baselineRows=await readIndexedDbAssets(restore.page);
  assert.equal(baselineRows.length,1);
  assert.equal(baselineRows[0].id,originalAssetId);
  assert.equal(baselineRows[0].name,'keep-local-sentinel.wav');

  // Bad checksum: reject before any project or asset mutation.
  await restore.root.locator('#hdms-portable-file').setInputFiles({
    name:'tampered.haldo-music.zip',mimeType:'application/zip',buffer:tamperedBytes
  });
  await restore.root.locator('#hdms-status').filter({hasText:/Prüfsumme stimmt nicht/}).waitFor();
  assert.deepEqual(await readIndexedDbAssets(restore.page),baselineRows);
  const preTamperState=await readProjectStore(restore.page);
  assert.equal(preTamperState.audioAssets.length,0);
  pass('Music Studio ZIP: manipulierte Audiodaten werden anhand der SHA-256-Prüfsumme vor dem Import abgewiesen.');

  // Simulate the real IndexedDB quota failure at object-store insertion.
  // The write transaction must abort atomically before any new audio record is committed.
  await restore.page.evaluate(()=>{
    window.__haldoNativeIdbAdd=IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add=function(value,key){
      if(value&&value.name==='haldo-440hz-portable.wav') {
        throw new DOMException('Injected IndexedDB quota exceeded','QuotaExceededError');
      }
      return window.__haldoNativeIdbAdd.call(this,value,key);
    };
  });
  await restore.root.locator('#hdms-portable-file').setInputFiles({
    name:'indexeddb-quota-fail.haldo-music.zip',mimeType:'application/zip',buffer:zipBytes
  });
  await restore.root.locator('#hdms-status').filter({hasText:/Browserspeicher ist voll.*QuotaExceededError/}).waitFor();
  await restore.page.evaluate(()=>{
    IDBObjectStore.prototype.add=window.__haldoNativeIdbAdd;
    delete window.__haldoNativeIdbAdd;
  });
  assert.deepEqual(await readIndexedDbAssets(restore.page),baselineRows,
    'IndexedDB quota error must not leave staged audio files.');
  assert.equal((await readProjectStore(restore.page)).audioAssets.length,0,
    'IndexedDB quota error must preserve the previous project state.');
  pass('Music Studio ZIP: echter IndexedDB-QuotaExceededError bricht die Asset-Transaktion atomar ab.');

  // Simulate local project-store quota failure after media staging. The staged
  // media IDs must be removed, the sentinel asset must remain unchanged, and
  // the previous project in H.Store must remain intact.
  await restore.page.evaluate(()=>{window.__haldoFailProjectSave=true;});
  await restore.root.locator('#hdms-portable-file').setInputFiles({
    name:'quota-fail.haldo-music.zip',mimeType:'application/zip',buffer:zipBytes
  });
  await restore.root.locator('#hdms-status').filter({hasText:/Projekt wurde nicht übernommen/}).waitFor();
  const rowsAfterRollback=await readIndexedDbAssets(restore.page);
  assert.deepEqual(rowsAfterRollback,baselineRows,'IndexedDB rollback must remove all imported media.');
  const stateAfterRollback=await readProjectStore(restore.page);
  assert.equal(stateAfterRollback.audioAssets.length,0,'The previous project state must remain unchanged.');
  pass('Music Studio ZIP: H.Store-Quota-Fehler löst IndexedDB-Rollback aus und erhält den bisherigen Projektstand.');

  // Cancel an import after the media stream has been read, before the
  // worker returns any project or asset data to the app.
  const importCancelResult=await restore.page.evaluate(async base64=>{
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    const file=new Blob([bytes],{type:'application/zip'});
    let task;
    task=window.HalDoMusicProjectPortability.importProject(file,progress=>{
      if(progress.phase==='import-media'&&progress.current===1)task.cancel();
    });
    try{await task;return {resolved:true};}
    catch(error){return {resolved:false,name:error.name,message:error.message};}
  },zipBytes.toString('base64'));
  assert.equal(importCancelResult.resolved,false,'Cancelled ZIP import must not return project data.');
  assert.equal(importCancelResult.name,'AbortError','Cancelled ZIP import must reject as AbortError.');
  assert.deepEqual(await readIndexedDbAssets(restore.page),baselineRows,'Cancelled import must not alter IndexedDB.');
  assert.equal((await readProjectStore(restore.page)).audioAssets.length,0,'Cancelled import must not alter project state.');
  pass('Music Studio ZIP: kooperativer Import-Abbruch gibt keine Projektdaten frei und verändert weder IndexedDB noch Projektzustand.');
  // Now allow project storage and import the valid package.
  await restore.page.evaluate(()=>{window.__haldoFailProjectSave=false;});
  await restore.root.locator('#hdms-portable-file').setInputFiles({
    name:'restore.haldo-music.zip',mimeType:'application/zip',buffer:zipBytes
  });
  await restore.root.locator('#hdms-status')
    .filter({hasText:'Vollständiges Projekt „HalDo Portable Master Project“ geladen'}).waitFor();
  const restoredState=await readProjectStore(restore.page);
  assert.equal(restoredState.audioAssets.length,1);
  assert.equal(restoredState.audioClips.length,1);
  const restoredId=restoredState.audioAssets[0].id;
  assert.notEqual(restoredId,originalAssetId,'Asset-ID collision must be remapped rather than overwritten.');
  assert.equal(restoredState.audioClips[0].assetId,restoredId,'Clip reference must point at the remapped asset.');
  const restoredRows=await readIndexedDbAssets(restore.page);
  assert.equal(restoredRows.length,2);
  const sentinel=restoredRows.find(item=>item.id===originalAssetId);
  const restoredBinary=restoredRows.find(item=>item.id===restoredId);
  assert.equal(sentinel.name,'keep-local-sentinel.wav','Existing local asset must not be overwritten.');
  assert.equal(restoredBinary.name,'haldo-440hz-portable.wav');
  assert.equal(restoredBinary.blob,true,'Imported media should be stored as Blob, not copied into project JSON.');
  assert.equal(restoredBinary.dataBytes,sample.length);
  assert.equal(restoredState.projectName,'HalDo Portable Master Project');
  pass('Music Studio ZIP: Import in frischem Browser stellt Projekt und Blob-Audio wieder her, remappt IDs und schützt lokale Assets.');

  // Verify that the imported Blob can be decoded, previewed, scheduled as a clip,
  // and actually rendered back into a non-silent WAV project export.
  await restore.root.locator('[data-tab="audio"]').click();
  await restore.root.locator('[data-audio-play]').click();
  await restore.root.locator('#hdms-status')
    .filter({hasText:'Wiedergabe: haldo-440hz-portable.wav'}).waitFor();
  await restore.root.locator('[data-tab="arrangement"]').click();
  assert.equal(await restore.root.locator('[data-clip-gain]').count(),1);
  await restore.root.locator('[data-clip-trim-start]').waitFor({state:'attached'});
  await restore.root.locator('[data-tab="master"]').click();
  const renderedPromise=restore.page.waitForEvent('download');
  await restore.root.locator('#hdms-export').click();
  const renderedDownload=await renderedPromise;
  const renderedWav=await fs.readFile(await renderedDownload.path());
  assert.equal(renderedWav.toString('ascii',0,4),'RIFF');
  const correlationAmplitude=(fromSeconds,toSeconds)=>{
    const from=Math.floor(fromSeconds*44100),to=Math.floor(toSeconds*44100);
    let real=0,imag=0;
    for(let i=from;i<to;i++){
      const sampleValue=renderedWav.readInt16LE(44+i*4)/32768;
      const phase=2*Math.PI*440*i/44100;
      real+=sampleValue*Math.cos(phase);
      imag+=sampleValue*Math.sin(phase);
    }
    return 2*Math.hypot(real,imag)/Math.max(1,to-from);
  };
  const rendered440=correlationAmplitude(.1,.8);
  assert.ok(rendered440>.03,'Restored ZIP audio signal is not present in the Music Studio WAV render: '+rendered440);
  await restore.root.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert'}).waitFor();
  pass('Music Studio ZIP: wiederhergestellte Blob-Datei lässt sich abspielen und ihr 440-Hz-Signal ist im WAV-Export nachweisbar.');

  assert.deepEqual(errors,[],'Ungefangene JavaScript-Laufzeitfehler: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler beim vollständigen ZIP-Export-/Import-Ablauf.');
  console.log('RESULT '+checks.length+'/'+checks.length+' vollständige Music-Project-Portability-Chromium-Checks bestanden.');
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

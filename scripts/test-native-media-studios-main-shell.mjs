import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';
import { createHalDoMusicBridgeServer } from '../tools/haldo-music-ai-bridge/server.mjs';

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
    const pathname = decodeURIComponent(url.pathname === '/' ? '/HalDo/index.html' : url.pathname);
    const projectPath = pathname.startsWith('/HalDo/') ? pathname.slice('/HalDo'.length) : pathname;
    const routePath = projectPath.startsWith('/apps/') ? '/HalDo' + projectPath : projectPath;
    const file = path.resolve(ROOT, '.' + routePath);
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
let videoFixtureDir=null;
let musicAceFixtureServer=null;
let musicLocalBridgeRuntime=null;
const checks = [];
const pageErrors = [];
function pass(message) {
  checks.push(message);
  console.log('PASS ' + message);
}
function readMidiVlq(bytes,cursor,end) {
  let value=0,byte=0,count=0;
  do {
    assert.ok(cursor.index<end,'MIDI variable-length value must stay inside its track.');
    byte=bytes[cursor.index++];
    value=(value<<7)|(byte&0x7f);
    count++;
    assert.ok(count<=4,'MIDI variable-length values may use at most four bytes.');
  } while(byte&0x80);
  return value;
}
function createTestPcmWav(durationSeconds=1,sampleRate=22050) {
  const channels=1;
  const bitsPerSample=16;
  const frames=Math.floor(durationSeconds*sampleRate);
  const bytesPerSample=bitsPerSample/8;
  const dataBytes=frames*channels*bytesPerSample;
  const wav=Buffer.alloc(44+dataBytes);
  wav.write('RIFF',0,'ascii');
  wav.writeUInt32LE(36+dataBytes,4);
  wav.write('WAVE',8,'ascii');
  wav.write('fmt ',12,'ascii');
  wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);
  wav.writeUInt16LE(channels,22);
  wav.writeUInt32LE(sampleRate,24);
  wav.writeUInt32LE(sampleRate*channels*bytesPerSample,28);
  wav.writeUInt16LE(channels*bytesPerSample,32);
  wav.writeUInt16LE(bitsPerSample,34);
  wav.write('data',36,'ascii');
  wav.writeUInt32LE(dataBytes,40);
  for(let frame=0;frame<frames;frame++){
    const fade=Math.min(1,frame/220,(frames-frame)/220);
    const sample=Math.round(Math.sin(2*Math.PI*440*frame/sampleRate)*5000*Math.max(0,fade));
    wav.writeInt16LE(sample,44+frame*bytesPerSample);
  }
  return wav;
}

function inspectStandardMidi(bytes) {
  assert.equal(bytes.toString('ascii',0,4),'MThd','MIDI output must begin with the Standard MIDI header.');
  assert.equal(bytes.readUInt32BE(4),6,'MIDI header length must be six bytes.');
  const format=bytes.readUInt16BE(8);
  const trackCount=bytes.readUInt16BE(10);
  const tracks=[];
  let offset=14;
  for(let trackIndex=0;trackIndex<trackCount;trackIndex++){
    assert.equal(bytes.toString('ascii',offset,offset+4),'MTrk','Every declared MIDI track must have an MTrk chunk.');
    const length=bytes.readUInt32BE(offset+4);
    const end=offset+8+length;
    assert.ok(end<=bytes.length,'MIDI track chunk must stay inside the downloaded file.');
    const cursor={index:offset+8};
    let name='',noteOns=0,tick=0,maxNoteOnTick=-1;
    while(cursor.index<end){
      tick+=readMidiVlq(bytes,cursor,end);
      const status=bytes[cursor.index++];
      if(status===0xFF){
        const type=bytes[cursor.index++];
        const size=readMidiVlq(bytes,cursor,end);
        assert.ok(cursor.index+size<=end,'MIDI meta event must stay inside its track.');
        if(type===0x03)name=bytes.toString('ascii',cursor.index,cursor.index+size);
        cursor.index+=size;
      }else if(status===0xF0||status===0xF7){
        const size=readMidiVlq(bytes,cursor,end);
        cursor.index+=size;
      }else{
        assert.ok(status>=0x80,'MIDI event must have an explicit status byte.');
        const command=status&0xF0;
        const dataLength=command===0xC0||command===0xD0?1:2;
        assert.ok(cursor.index+dataLength<=end,'MIDI channel event must stay inside its track.');
        const first=bytes[cursor.index++];
        const second=dataLength===2?bytes[cursor.index++]:0;
        if(command===0x90&&second>0){noteOns++;maxNoteOnTick=Math.max(maxNoteOnTick,tick);}
      }
    }
    assert.equal(cursor.index,end,'MIDI parser must finish exactly at the end of each track.');
    tracks.push({name,noteOns,maxNoteOnTick});
    offset=end;
  }
  assert.equal(offset,bytes.length,'MIDI file must not contain unexpected trailing bytes.');
  return {format,trackCount,tracks};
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

  await page.goto('http://127.0.0.1:' + port + '/HalDo/index.html', {waitUntil:'domcontentloaded'});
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

  // Every literal studio status published by either app must exist in the
  // shared Live Production World contract. This prevents silent status drops.
  const [liveWorldSource,musicSource,videoSource] = await Promise.all([
    fs.readFile(path.join(ROOT,'HalDo/apps/shared/haldo-live-production-world.js'),'utf8'),
    fs.readFile(path.join(ROOT,'HalDo/apps/music-studio-pro/music-studio-pro.js'),'utf8'),
    fs.readFile(path.join(ROOT,'HalDo/apps/video-studio-pro/video-studio-pro.js'),'utf8')
  ]);
  const labelsMatch = liveWorldSource.match(/var labels=\{([^;]+);/);
  assert.ok(labelsMatch,'Shared Live Production World must expose a phase-label contract.');
  const allowedPhases = new Set(Array.from(labelsMatch[1].matchAll(/(?:'([^']+)'|"([^"]+)"|([A-Za-z][A-Za-z0-9_-]*))\s*:/g),match=>match[1]||match[2]||match[3]));
  const publishedPhases = [
    ...Array.from(musicSource.matchAll(/publishProductionTask\(\s*['"]music['"]\s*,\s*['"]([^'"]+)['"]/g),match=>match[1]),
    ...[musicSource,videoSource].flatMap(source=>Array.from(source.matchAll(/LiveProductionWorld\.publish\(\s*['"](?:music|video)['"]\s*,\s*['"]([^'"]+)['"]/g),match=>match[1]))
  ];
  assert.ok(publishedPhases.includes('generating'),'Both studios must publish the shared generating phase for actual provider requests.');
  assert.match(musicSource,/publishProductionTask\(['"]music['"],['"]generating['"],/,
    'Music Studio must publish generating through the shared production-task adapter when the connected audio provider is called.');
  assert.match(videoSource,/LiveProductionWorld\.publish\(['"]video['"],['"]generating['"]/,
    'Video Studio must publish generating when the connected video provider is called.');
  const unknownPhases = Array.from(new Set(publishedPhases.filter(phase=>!allowedPhases.has(phase)))).sort();
  assert.deepEqual(unknownPhases,[],
    'Every Music/Video Studio publish phase must be accepted by the shared Live Production World.');
  for(const phase of ['queued','preparing','completed','failed','cancelled','interrupted','not-configured','unavailable'])assert.ok(allowedPhases.has(phase),'The shared stage must accept canonical task phase '+phase+'.');
  assert.ok(publishedPhases.includes('preparing'),'Both actual provider workflows must publish a preparation phase.');
  pass('Music and Video Studio: every published status belongs to the canonical shared phase contract.');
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

  // Instrument app-root event registration before the Music Studio creates its DOM.
  await page.evaluate(()=>{
    const nativeAdd=EventTarget.prototype.addEventListener;
    window.__hdmsRootListenerRegistrations=[];
    EventTarget.prototype.addEventListener=function(type,listener,options){
      if(this&&this.nodeType===1&&['click','pointerdown','pointerup','pointercancel','mousedown','mouseup','touchstart','touchend','mousemove'].includes(type)){
        const root=this.matches?.('.hdms-root')?this:this.closest?.('.hdms-root');
        if(root&&(this===root||this.id==='hdms-arrangement-clear'))window.__hdmsRootListenerRegistrations.push({
          type,target:this.id||this.tagName,
          className:typeof this.className==='string'?this.className:'',
          capture:typeof options==='boolean'?options:!!options?.capture,
          stack:(new Error()).stack
        });
      }
      return nativeAdd.call(this,type,listener,options);
    };
  });
  // MUSIC STUDIO — the actual HalDo shell uses .win-pro, not the legacy .window class.
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  let musicRoot = page.locator('.hdms-root').last();
  await musicRoot.waitFor({state:'visible'});
  await musicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  const musicRootId=await musicRoot.getAttribute('id');
  await page.waitForFunction(id=>{
    const root=document.getElementById(id);
    return !!root&&root.getAttribute('data-hdms-ready')==='true';
  },musicRootId,{timeout:10000});
  let musicWindowId = await musicRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(musicWindowId,'Music Studio root must resolve its actual .win-pro owner.');
  assert.equal(await musicRoot.evaluate(root => !!root.closest('.window')),false,
    'The real production host must not be mistaken for the legacy .window host.');

  const musicWindow=page.locator('.win-pro[id="'+musicWindowId+'"]');
  const musicMenuButton=musicWindow.locator('[data-hde-window-menu-button]');
  await musicMenuButton.click();
  const musicAppMenu=musicWindow.locator('[data-hde-window-menu-panel]');
  await musicAppMenu.waitFor({state:'visible'});
  const creationMenu=musicAppMenu.locator('[data-hde-menu-group="Erstellen"]');
  await creationMenu.waitFor({state:'visible'});
  assert.equal(await creationMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Instrumental-Entwurf lokal bauen'}).count(),1);
  const localSketchMenuAction=creationMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Instrumental-Entwurf lokal bauen'});
  const aiLyricsMenuAction=creationMenu.locator('[data-hde-app-menu-item]').filter({hasText:'KI-Liedtext schreiben'});
  const aiAudioMenuAction=creationMenu.locator('[data-hde-app-menu-item]').filter({hasText:'KI-Song-Audio generieren'});
  const lmLoadMenuAction=creationMenu.locator('[data-hde-app-menu-item]').filter({hasText:'5Hz-Language-Model herunterladen & laden'});
  assert.equal(await localSketchMenuAction.isDisabled(),false,
    'The local sketch must remain available without a connected AI provider.');
  assert.equal(await aiLyricsMenuAction.isDisabled(),true,
    'AI lyrics must be unavailable when no secure Lyrics backend is configured.');
  assert.equal(await aiAudioMenuAction.isDisabled(),true,
    'AI audio must be unavailable when no secure provider is configured.');
  assert.equal(await lmLoadMenuAction.isDisabled(),true,
    'The A-Z 5Hz load action must stay disabled until a successful local DiT readiness check.');
  assert.match(await aiAudioMenuAction.innerText(),/(?:Kein KI-Audio-Backend(?: per Healthcheck)? verbunden|Der gewählte Songmodus benötigt ein geladenes DiT-Modell)/,
    'The disabled AI audio action must explain whether the backend or the selected model path is not ready.');
  assert.equal(await musicAppMenu.locator('[data-hde-menu-group="Wiedergabe"]').count(),1);
  assert.equal(await musicAppMenu.locator('[data-hde-menu-group="Import & Export"]').count(),1);
  const sequencerMenuLabels=await musicAppMenu.locator('[data-hde-app-menu-item]:visible').allTextContents();
  assert.equal(sequencerMenuLabels.some(label=>/(Kick|Snare|Hi-Hat|Bass) Schritt \d+/i.test(label)),false,
    'Individual sequencer steps must remain in the editor grid, not appear as hundreds of A-Z menu actions.');
  assert.ok(sequencerMenuLabels.length<60,'The Sequencer app menu must list app commands, not every step cell.');
  await musicAppMenu.locator('[data-hde-app-menu-close]').click();
  await musicRoot.locator('[data-tab="piano"]').click();
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  const pianoMenuLabels=await musicAppMenu.locator('[data-hde-app-menu-item]:visible').allTextContents();
  assert.equal(pianoMenuLabels.some(label=>/^C(?:3|4|5) Schritt \d+/i.test(label)),false,
    'Individual piano-roll notes must remain in the editor grid, not appear as separate A-Z menu entries.');
  assert.ok(pianoMenuLabels.some(label=>label.includes('MIDI exportieren')),
    'The real MIDI export action must remain discoverable even while the Piano Roll tab is active.');
  await musicAppMenu.locator('[data-hde-app-menu-close]').click();
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  const confirmHandler=async dialog=>{
    if(dialog.type()==='confirm'&&/Eine neue Songskizze/.test(dialog.message()))await dialog.accept();
    else await dialog.dismiss();
  };
  page.on('dialog',confirmHandler);
  await localSketchMenuAction.click();
  page.off('dialog',confirmHandler);
  await musicAppMenu.waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.HalDo.Store.get('music_studio_pro_v1')?.songDraft?.lastMode==='local-instrumental',null,{timeout:10000});
  const localMenuSketch=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1'));
  assert.ok(localMenuSketch.patterns.length>=5,'The local song command must create real editable patterns in the project.');
  assert.equal(localMenuSketch.arrangement.length,8,'The local song command must create an eight-bar starting arrangement.');
  assert.equal(localMenuSketch.songDraft.lastMode,'local-instrumental');

  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('Arrangement-Takte hinzufügen');
  const addBarsMenuAction=musicAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await addBarsMenuAction.count(),1,'The common Music Studio menu must expose arrangement expansion.');
  assert.equal(await addBarsMenuAction.isDisabled(),false,'The timeline must allow expansion beyond the initial eight bars.');
  await addBarsMenuAction.click();
  await musicAppMenu.waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.HalDo.Store.get('music_studio_pro_v1')?.arrangement?.length===16,null,{timeout:10000});

  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('Letzte 8 leere Takte entfernen');
  const removeBarsMenuAction=musicAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await removeBarsMenuAction.count(),1,'The common Music Studio menu must expose safe removal of empty tail bars.');
  assert.equal(await removeBarsMenuAction.isDisabled(),false,'Newly added empty tail bars must be removable.');
  await removeBarsMenuAction.click();
  await musicAppMenu.waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.HalDo.Store.get('music_studio_pro_v1')?.arrangement?.length===8,null,{timeout:10000});

  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('Arrangement-Takte hinzufügen');
  await musicAppMenu.locator('[data-hde-app-menu-item]:visible').click();
  await musicAppMenu.waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.HalDo.Store.get('music_studio_pro_v1')?.arrangement?.length===16,null,{timeout:10000});
  await musicRoot.locator('#hdms-arrangement-fill').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'alle 16 Takte'}).waitFor();
  let expandedMenuProject=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1'));
  assert.equal(expandedMenuProject.arrangement.length,16);
  assert.ok(expandedMenuProject.arrangement.every(Boolean),'All sixteen bars must contain the selected editable pattern after Fill.');

  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('Letzte 8 leere Takte entfernen');
  const guardedRemoveBarsAction=musicAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await guardedRemoveBarsAction.isDisabled(),true,
    'The shared menu must refuse to remove a populated eight-bar tail.');
  await musicAppMenu.locator('[data-hde-app-menu-close]').click();

  // Re-enter the Arrangement tab through its real tab control after the menu is closed.
  // This guarantees the editor has freshly rendered and rebound its timeline actions.
  await musicRoot.locator('[data-tab="arrangement"]').click();
  await musicRoot.locator('#hdms-arrangement-clear').waitFor({state:'visible'});
  // Keep the tempo field focused until the next real pointer click. The
  // browser will blur it on pointerdown, dispatching the native change event
  // while the Timeline clear button is the pending click target.
  await musicRoot.locator('#hdms-bpm').fill('40');
  await page.evaluate(rootId=>{
    const root=document.getElementById(rootId);
    const button=root?.querySelector('#hdms-arrangement-clear');
    const trace=[];
    window.__hdmsClearEventTrace=trace;
    const stopTrace=[];
    window.__hdmsClearStopTrace=stopTrace;
    const originalStop=Event.prototype.stopPropagation;
    const originalImmediateStop=Event.prototype.stopImmediatePropagation;
    const originalPreventDefault=Event.prototype.preventDefault;
    const cancelBubbleDescriptor=Object.getOwnPropertyDescriptor(Event.prototype,'cancelBubble');
    Event.prototype.preventDefault=function(){
      if(this.type==='pointerup'||this.type==='mouseup'||this.type==='click'){
        stopTrace.push({method:'preventDefault',type:this.type,currentTarget:this.currentTarget?.id||this.currentTarget?.nodeName||null,target:this.target?.id||this.target?.nodeName||null,stack:(new Error()).stack});
      }
      return originalPreventDefault.call(this);
    };
    if(cancelBubbleDescriptor?.get&&cancelBubbleDescriptor?.set){
      Object.defineProperty(Event.prototype,'cancelBubble',{
        configurable:true,enumerable:cancelBubbleDescriptor.enumerable,
        get:function(){return cancelBubbleDescriptor.get.call(this);},
        set:function(value){
          if(value&&(this.type==='pointerup'||this.type==='mouseup'||this.type==='click')){
            stopTrace.push({method:'cancelBubble=true',type:this.type,currentTarget:this.currentTarget?.id||this.currentTarget?.nodeName||null,target:this.target?.id||this.target?.nodeName||null,stack:(new Error()).stack});
          }
          return cancelBubbleDescriptor.set.call(this,value);
        }
      });
    }
    Event.prototype.stopPropagation=function(){
      if(this.type==='pointerup'||this.type==='mouseup'||this.type==='click'){
        stopTrace.push({method:'stopPropagation',type:this.type,currentTarget:this.currentTarget?.id||this.currentTarget?.nodeName||null,target:this.target?.id||this.target?.nodeName||null,stack:(new Error()).stack});
      }
      return originalStop.call(this);
    };
    Event.prototype.stopImmediatePropagation=function(){
      if(this.type==='pointerup'||this.type==='mouseup'||this.type==='click'){
        stopTrace.push({method:'stopImmediatePropagation',type:this.type,currentTarget:this.currentTarget?.id||this.currentTarget?.nodeName||null,target:this.target?.id||this.target?.nodeName||null,stack:(new Error()).stack});
      }
      return originalImmediateStop.call(this);
    };
    const nodes=[['window',window],['document',document],['root',root],['button',button]];
    ['pointerdown','mousedown','pointerup','mouseup','click'].forEach(type=>{
      nodes.forEach(([label,node])=>{
        if(!node||typeof node.addEventListener!=='function')return;
        node.addEventListener(type,event=>{
          trace.push(label+':'+type+':'+event.eventPhase+':'+(event.target?.id||event.target?.tagName||'unknown'));
        },true);
      });
    });
    if(!root||!button)throw new Error('Arrangement clear diagnostic target is missing before click.');
  },musicRootId);
  await musicRoot.locator('#hdms-arrangement-clear').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Arrangement-Timeline geleert.'}).waitFor({timeout:3000}).catch(()=>{});
  const clearedTimelineDiagnostics=await page.evaluate(rootId=>{
    const root=document.getElementById(rootId);
    const project=window.HalDo.Store.get('music_studio_pro_v1');
    return {
      rootConnected:!!root&&root.isConnected,
      ownerWindowConnected:!!root?.closest('.win-pro')?.isConnected,
      ready:root?.getAttribute('data-hdms-ready')||null,
      clearDirectBound:root?.querySelector('#hdms-arrangement-clear')?.dataset.hdmsArrangementClearBound==='true',
      clearClickCount:Number(root?.dataset.hdmsArrangementClearClickCount||0),
      clickEventTrace:window.__hdmsClearEventTrace||[],
      propagationStopTrace:window.__hdmsClearStopTrace||[],
      rootListenerRegistrations:window.__hdmsRootListenerRegistrations||[],
      activeTab:root?.querySelector('[data-tab].active')?.getAttribute('data-tab')||null,
      clearButton:(()=>{
        const button=root?.querySelector('#hdms-arrangement-clear');
        if(!button)return null;
        const rect=button.getBoundingClientRect();
        const top=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
        return {
          disabled:button.disabled,
          display:getComputedStyle(button).display,
          pointerEvents:getComputedStyle(button).pointerEvents,
          topTag:top?.tagName||null,
          topId:top?.id||null,
          topClass:typeof top?.className==='string'?top.className:null
        };
      })(),
      saveLabel:root?.querySelector('#hdms-save')?.textContent||null,
      statusText:root?.querySelector('#hdms-status')?.textContent||null,
      arrangement:Array.isArray(project?.arrangement)?project.arrangement:null
    };
  },musicRootId);
  assert.equal(clearedTimelineDiagnostics.clearDirectBound,true,
    'The visible Timeline clear button must own its direct click handler. Diagnose: '+JSON.stringify(clearedTimelineDiagnostics));
  assert.equal(clearedTimelineDiagnostics.clearClickCount,1,
    'The direct Timeline clear handler must receive the real browser click exactly once. Diagnose: '+JSON.stringify(clearedTimelineDiagnostics));
  assert.ok(
    Array.isArray(clearedTimelineDiagnostics.arrangement)&&
    clearedTimelineDiagnostics.arrangement.length===16&&
    clearedTimelineDiagnostics.arrangement.every(patternId=>patternId===null),
    'Clearing the timeline must retain sixteen editable bars and persist null assignments. Diagnose: '+JSON.stringify(clearedTimelineDiagnostics)
  );
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(),16,
    'Clearing the timeline must retain all sixteen editable bars while removing their pattern assignments.');
  for(let expansion=0;expansion<20&&await musicRoot.locator('#hdms-arrangement-add-bars').isEnabled();expansion++){
    await musicRoot.locator('#hdms-arrangement-add-bars').click();
  }
  const maxTimelineProject=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1'));
  assert.equal(maxTimelineProject.bpm,40);
  assert.equal(maxTimelineProject.arrangement.length,100,
    'At 40 BPM, the arrangement must stop at exactly ten minutes (100 four-beat bars).');
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(),4,
    'The final paginated page must render only the four remaining bars.');
  assert.equal(await musicRoot.locator('#hdms-arrangement-add-bars').isDisabled(),true,
    'The add-bars control must be disabled at the tempo-derived ten-minute limit.');
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('Arrangement-Takte hinzufügen');
  assert.equal(await musicAppMenu.locator('[data-hde-app-menu-item]:visible').isDisabled(),true,
    'The shared A-Z add-bars action must also be disabled at the ten-minute limit.');
  await musicAppMenu.locator('[data-hde-app-menu-close]').click();
  for(let reduction=0;reduction<10;reduction++){
    await musicRoot.locator('#hdms-arrangement-remove-bars').click();
  }
  const reducedTimelineProject=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1'));
  assert.equal(reducedTimelineProject.arrangement.length,20,
    'Ten safe eight-bar removals must reduce the 100-bar timeline to twenty bars without crossing the intended test range.');
  for(let bar=0;bar<20;bar++){
    const patternId=localMenuSketch.arrangement[bar%8]||'';
    await musicRoot.locator('[data-arrangement-bar="'+bar+'"]').selectOption(patternId);
  }
  await page.waitForFunction(()=>window.HalDo.Store.get('music_studio_pro_v1')?.arrangement?.length===20&&window.HalDo.Store.get('music_studio_pro_v1').arrangement.every(id=>id!==undefined),null,{timeout:10000});
  expandedMenuProject=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1'));
  assert.ok(expandedMenuProject.arrangement.some(Boolean),'The repeated eight-bar section must contain an editable pattern.');

  await musicRoot.locator('[data-tab="song"]').click();
  pass('Music App-Menü: echter lokaler Songentwurf wird gestartet; KI-Lyrics und KI-Audio bleiben mit ehrlichem Hinweis deaktiviert, solange kein Provider verbunden ist.');

  // The generated local song must be playable in the real browser audio engine,
  // then the populated twenty-bar arrangement must export as a valid WAV through ☰.
  await page.evaluate(() => {
    const NativeAudioContext=window.AudioContext||window.webkitAudioContext;
    window.__haldoOriginalAudioContext=window.AudioContext;
    window.__haldoHadAudioContext=typeof window.AudioContext==='function';
    window.__haldoLocalSketchAudioContexts=[];
    function TrackedAudioContext(...args){
      const context=new NativeAudioContext(...args);
      window.__haldoLocalSketchAudioContexts.push(context);
      return context;
    }
    TrackedAudioContext.prototype=NativeAudioContext.prototype;
    Object.setPrototypeOf(TrackedAudioContext,NativeAudioContext);
    window.AudioContext=TrackedAudioContext;
  });
  await musicRoot.locator('[data-tab="sequencer"]').click();
  await musicRoot.locator('#hdms-play').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Arrangement läuft'}).waitFor({timeout:10000});
  const localSketchPlayback=await page.evaluate(()=>
    window.__haldoLocalSketchAudioContexts.map(context=>context.state)
  );
  assert.ok(localSketchPlayback.includes('running'),
    'The local sketch must start a real running Web Audio context: '+JSON.stringify(localSketchPlayback));
  await musicRoot.locator('#hdms-stop').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Wiedergabe gestoppt'}).waitFor({timeout:5000});
  await page.evaluate(() => {
    if(window.__haldoHadAudioContext)window.AudioContext=window.__haldoOriginalAudioContext;
    else delete window.AudioContext;
    delete window.__haldoOriginalAudioContext;
    delete window.__haldoHadAudioContext;
    delete window.__haldoLocalSketchAudioContexts;
  });
  const wavDownloadPromise=page.waitForEvent('download',{timeout:30000});
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('WAV-Mixdown exportieren');
  const wavMenuAction=musicAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await wavMenuAction.count(),1,
    'The cross-tab WAV command must be searchable from the common Music Studio menu.');
  assert.equal(await wavMenuAction.isDisabled(),false,
    'The populated twenty-bar arrangement must make the real WAV export available.');
  await wavMenuAction.click();
  const wavDownload=await wavDownloadPromise;
  assert.match(wavDownload.suggestedFilename(),/\.wav$/i,
    'The common menu must invoke the actual WAV exporter.');
  const wavPath=await wavDownload.path();
  assert.ok(wavPath,'The WAV exporter must produce a downloadable local file.');
  const wavBytes=await fs.readFile(wavPath);
  assert.equal(wavBytes.toString('ascii',0,4),'RIFF','WAV output must begin with a RIFF container header.');
  assert.equal(wavBytes.toString('ascii',8,12),'WAVE','WAV output must declare a WAVE format chunk.');
  assert.ok(wavBytes.length>44,'WAV output must contain audio data beyond its 44-byte header.');
  const wavProbeOutput=execFileSync('ffprobe',[
    '-v','error',
    '-select_streams','a:0',
    '-show_entries','stream=codec_name,sample_rate,channels,bits_per_sample',
    '-show_entries','format=duration,size',
    '-of','json',
    wavPath
  ],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const wavProbe=JSON.parse(wavProbeOutput);
  const wavStream=(wavProbe.streams||[])[0];
  assert.ok(wavStream,'The exported WAV must contain a real audio stream.');
  assert.equal(wavStream.codec_name,'pcm_s16le','WAV output must use 16-bit PCM audio.');
  assert.equal(String(wavStream.sample_rate),'44100','WAV output must use the declared 44.1 kHz render rate.');
  assert.equal(wavStream.channels,2,'WAV output must be stereo.');
  assert.equal(wavStream.bits_per_sample,16,'WAV output must contain 16-bit samples.');
  assert.ok(Number(wavProbe.format?.duration)>0,'WAV container must report a positive duration.');
  assert.ok(Number(wavProbe.format?.size)>44,'FFprobe must identify audio data beyond the WAV header.');
  const sampleBytes=wavBytes.length-44;
  assert.ok(sampleBytes>0&&sampleBytes%4===0,
    'Stereo 16-bit PCM payload must contain complete interleaved audio frames.');
  let peakSample=0,squaredSampleTotal=0,sampleCount=0;
  for(let offset=44;offset+1<wavBytes.length;offset+=2){
    const sample=wavBytes.readInt16LE(offset);
    peakSample=Math.max(peakSample,Math.abs(sample));
    squaredSampleTotal+=sample*sample;
    sampleCount++;
  }
  const rmsSample=Math.sqrt(squaredSampleTotal/Math.max(1,sampleCount));
  const expectedArrangementSeconds=16*60/expandedMenuProject.bpm*4;
  assert.ok(Number(wavProbe.format.duration)>=expectedArrangementSeconds-0.5,
    'The WAV export must include the complete 16-bar arrangement; duration='+wavProbe.format.duration+'s.');
  assert.ok(peakSample>0&&rmsSample>1,
    'The exported WAV must contain a measurable non-silent musical signal; peak='+peakSample+', RMS='+rmsSample.toFixed(2)+'.');
  execFileSync('ffmpeg',[
    '-hide_banner','-loglevel','error','-i',wavPath,'-f','null','-'
  ],{stdio:'pipe'});
  await musicRoot.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert und exportiert'}).waitFor({timeout:10000});
  pass('Music Studio: WAV enthält 44,1-kHz-Stereo-PCM, ein messbares Musiksignal und decodiert vollständig mit FFmpeg.');

  const midiDownloadPromise=page.waitForEvent('download',{timeout:15000});
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('MIDI exportieren');
  const midiMenuAction=musicAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await midiMenuAction.count(),1,
    'The shared A–Z menu must expose the cross-tab MIDI exporter.');
  assert.equal(await midiMenuAction.isDisabled(),false);
  await midiMenuAction.click();
  const midiDownload=await midiDownloadPromise;
  assert.match(midiDownload.suggestedFilename(),/\.mid$/i,
    'The common menu must invoke the actual Standard MIDI exporter.');
  const midiPath=await midiDownload.path();
  assert.ok(midiPath,'MIDI exporter must provide a local file.');
  const midiBytes=await fs.readFile(midiPath);
  const midiInspection=inspectStandardMidi(midiBytes);
  assert.equal(midiInspection.format,1,'Sequencer and Piano Roll data must be exported as a multi-track Standard MIDI file.');
  assert.equal(midiInspection.trackCount,9,'The MIDI file must contain one tempo track plus all eight studio lanes.');
  const expectedMidiLanes=['Tempo','Kick','Snare','Hi-Hat','Bass','Chords','Lead','Vocal Synth','Piano Roll'];
  const laneName=track=>expectedMidiLanes.find(name=>track.name===name||track.name.startsWith(name+' '))||track.name;
  const midiLaneNames=midiInspection.tracks.map(laneName);
  assert.deepEqual(midiLaneNames,expectedMidiLanes,
    'Every studio lane must keep its own stable name prefix; instrument and GM-patch metadata may follow it.');
  const exportedTracks=Object.fromEntries(midiInspection.tracks.map(track=>[laneName(track),track]));
  for(const name of ['Kick','Snare','Hi-Hat','Bass','Chords','Lead','Vocal Synth','Piano Roll']){
    assert.ok(exportedTracks[name].noteOns>0,'The generated arrangement must export real note events for '+name+'.');
  }
  assert.ok(midiInspection.tracks.some(track=>track.maxNoteOnTick>=8*16*120),
    'MIDI export must contain real note events after the original eight-bar boundary.');
  await musicRoot.locator('#hdms-status').filter({hasText:'MIDI-Datei exportiert'}).waitFor({timeout:5000});
  pass('Music Studio: A–Z-MIDI-Export enthält Tempo, alle acht Sequencer-/Piano-Roll-Spuren und echte Note-On-Events bis in Takt 16.');

  const musicDesktopLayout = await musicRoot.locator('[data-hdms-shell]').evaluate(shell => {
    const rect = selector => {
      const node = shell.querySelector(selector);
      const box = node.getBoundingClientRect();
      return {left:box.left,right:box.right,top:box.top,bottom:box.bottom,width:node.clientWidth};
    };
    return {
      display:getComputedStyle(shell).display,
      nav:rect('[data-hdms-area="navigation"]'),
      editor:rect('[data-hdms-area="editor"]'),
      context:rect('[data-hdms-area="context"]'),
      shellWidth:shell.clientWidth,
      shellScrollWidth:shell.scrollWidth
    };
  });
  assert.equal(musicDesktopLayout.display,'grid','Music Studio must use the shared three-zone workspace layout.');
  assert.ok(musicDesktopLayout.nav.width>=160&&musicDesktopLayout.editor.width>=430&&musicDesktopLayout.context.width>=215,
    'Music Studio left navigation, central editor and right context must have usable desktop widths: '+JSON.stringify(musicDesktopLayout));
  assert.ok(musicDesktopLayout.nav.right<=musicDesktopLayout.editor.left+2&&musicDesktopLayout.editor.right<=musicDesktopLayout.context.left+2,
    'Music Studio zones must remain ordered left-to-right without overlap: '+JSON.stringify(musicDesktopLayout));
  assert.ok(musicDesktopLayout.shellScrollWidth<=musicDesktopLayout.shellWidth+1,
    'Music Studio desktop workspace must not overflow horizontally: '+JSON.stringify(musicDesktopLayout));
  assert.equal(await musicRoot.locator('[data-hdms-area="navigation"] [data-tab]').count(),7,
    'Every existing editor must be reachable exactly once from the left rail.');
  for(const id of ['hdms-project-name','hdms-bpm','hdms-bars','hdms-project-export','hdms-project-import-trigger','hdms-portable-export','hdms-portable-import-trigger','hdms-play','hdms-stop','hdms-clear','hdms-demo','hdms-status']){
    assert.equal(await musicRoot.locator('[data-hdms-area="context"] #'+id).count(),1,
      'The existing project/transport control must live exactly once in the right context rail: '+id);
  }
  pass('Music Studio uses a left editor navigator, full central workspace and right project/transport context without duplicated controls.');
  // Verify that the editable artist identity, personal portrait and shared
  // production world all work together inside the real HalDo shell.
  await musicRoot.locator('[data-tab="song"]').click();
  const localMusicConnection=musicRoot.locator('[data-music-ai-connection]');
  await localMusicConnection.waitFor({state:'visible'});
  assert.equal(await localMusicConnection.locator('[data-music-ai-url]').inputValue(),'http://127.0.0.1:8787',
    'Music Studio must show the local-only AI bridge address without provider credentials.');
  assert.equal(await page.evaluate(()=>window.HalDoServices.musicLocal?.kind),'local-acestep-bridge');
  assert.equal(await musicRoot.locator('#hdms-song-generate').isDisabled(),true,
    'AI song generation must stay disabled until a real local ACE-Step service reports ready.');
  assert.match(await musicRoot.locator('#hdms-song-status').innerText(),/noch nicht geprüft/i,
    'The Song Studio must explain that its configured local adapter has not been health-checked yet; it must not claim that no backend is connected.');
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-generate').isDisabled(),true,
    'AI lyrics generation must stay disabled until a separate real Lyrics service reports ready.');
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_music_ai_bridge_url_v1')),null,
    'The default loopback URL is not persisted as a credential or secret.');
  pass('Music Studio: lokale KI-Bridge ist sichtbar; Audio-/Lyrics-Schaltflächen bleiben bis zum echten Provider-Healthcheck gesperrt.');

  let mockedBridgeHealth={
    ok:false,code:'model_unavailable',provider:'ACE-Step 1.5',audioReady:false,lyricsReady:false,
    model:'acestep-v15-not-loaded',
    aceStep:{modelStatus:'requested_model_unavailable',availableModels:['acestep-v15-turbo']}
  };
  await page.route('http://127.0.0.1:8787/health',async route=>{
    const origin=new URL(page.url()).origin;
    const headers={
      'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Allow-Private-Network':'true',
      'Access-Control-Max-Age':'600',
      'Vary':'Origin'
    };
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    return route.fulfill({
      status:mockedBridgeHealth.audioReady||mockedBridgeHealth.lyricsReady?200:503,
      headers,contentType:'application/json',body:JSON.stringify(mockedBridgeHealth)
    });
  });
  await localMusicConnection.locator('[data-music-ai-check]').click();
  await page.waitForFunction(()=>document.querySelector('[data-music-ai-detail]')?.textContent.includes('konfigurierte Modell ist nicht in /v1/models verfügbar: acestep-v15-not-loaded'));
  await page.waitForFunction(()=>document.querySelector('#hdms-song-status')?.textContent.includes('konfigurierte Modell ist nicht in /v1/models verfügbar: acestep-v15-not-loaded'));
  assert.equal(await musicRoot.locator('#hdms-song-generate').isDisabled(),true,
    'A reachable Bridge with a missing DiT model must keep generation disabled.');
  pass('Music Studio unterscheidet einen erreichbaren ACE-Step-Server ohne geladenes Wunschmodell von einem Verbindungsfehler und zeigt den Modellfehler direkt am Song-Generator.');
  const initialMusicDiagnostics=await musicRoot.locator('[data-music-ai-diagnostics]').textContent();
  assert.match(initialMusicDiagnostics,/HalDo Bridge:\s*Erreichbar/);
  assert.match(initialMusicDiagnostics,/ACE-Step API:\s*Erreichbar/);
  assert.match(initialMusicDiagnostics,/DiT-Audiomodell:\s*Konfiguriertes Modell fehlt/);
  assert.match(initialMusicDiagnostics,/5Hz-Language-Model:\s*Nicht geladen/);
  assert.match(initialMusicDiagnostics,/Lyrics-Dienst:\s*Optional/);
  pass('Music Studio zeigt Bridge, ACE-Step, DiT, 5Hz und optionalen Lyrics-Dienst getrennt in der Systemdiagnose.');

  mockedBridgeHealth={
    ok:true,code:'audio_connected',provider:'ACE-Step 1.5',audioReady:true,llmReady:true,lyricsReady:false,
    model:'acestep-v15-turbo',lyricsConfigured:true,lyricsModel:'haldo-lyrics-not-loaded',
    lyricsModelStatus:'requested_model_unavailable',availableLyricsModels:['haldo-writer-basic'],
    aceStep:{modelStatus:'ready',availableModels:['acestep-v15-turbo']}
  };
  await musicRoot.locator('[data-music-ai-check]').click();
  await page.waitForFunction(()=>document.querySelector('[data-music-ai-detail]')?.textContent.includes('konfigurierte Lyrics-Modellname ist nicht verfügbar: haldo-lyrics-not-loaded'));
  pass('Music Studio meldet einen fehlenden Lyrics-Modellnamen präzise, während Audio-KI unabhängig verbunden bleibt.');

  mockedBridgeHealth={
    ok:true,code:'lyrics_connected',provider:'ACE-Step 1.5',audioReady:false,lyricsReady:true,
    model:'acestep-v15-not-loaded',lyricsConfigured:true,lyricsModel:'haldo-writer-basic',
    lyricsModelStatus:'ready',availableLyricsModels:['haldo-writer-basic'],
    aceStep:{modelStatus:'requested_model_unavailable',availableModels:['acestep-v15-turbo']}
  };
  await musicRoot.locator('[data-music-ai-check]').click();
  await page.waitForFunction(()=>document.querySelector('[data-music-ai-detail]')?.textContent.includes('Der separate Lyrics-Dienst ist unabhängig davon verbunden.'));
  assert.equal(await musicRoot.locator('#hdms-song-generate').isDisabled(),true,
    'Audio generation stays disabled when the selected ACE-Step model is missing.');
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-generate').isDisabled(),false,
    'Lyrics generation remains independently enabled when the configured Lyrics model is ready.');
  pass('Music Studio zeigt Lyrics als unabhängig verbunden an und hält nur die Audio-Generierung gesperrt.');

  // The local Bridge's new concurrency response must be translated into a
  // useful Studio status rather than exposing only an opaque HTTP error code.
  await page.route('http://127.0.0.1:8787/api/music/lyrics',async route=>{
    const origin=new URL(page.url()).origin;
    const headers={
      'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Allow-Private-Network':'true',
      'Access-Control-Max-Age':'600',
      'Vary':'Origin'
    };
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    return route.fulfill({
      status:429,
      headers,
      contentType:'application/json',
      body:JSON.stringify({ok:false,code:'lyrics_generation_in_progress'})
    });
  });
  await musicRoot.locator('[data-song-field="prompt"]').fill('Ein Liedtext, während ein anderes Fenster bereits arbeitet.');
  await musicRoot.locator('#hdms-song-lyrics-generate').click();
  await musicRoot.locator('#hdms-song-status').filter({hasText:'bereits in einem anderen HalDo-Fenster'}).waitFor();
  await page.unroute('http://127.0.0.1:8787/api/music/lyrics');
  pass('Music Studio übersetzt einen parallelen Lyrics-429 in einen verständlichen Hinweis und nicht in einen Roh-Fehlercode.');

  mockedBridgeHealth={
    ok:true,code:'audio_connected',provider:'ACE-Step 1.5',audioReady:true,
    llmReady:false,llmModelStatus:'no_lm_model_available',availableLmModels:[],
    lyricsReady:false,lyricsConfigured:false,lyricsModelStatus:'not_configured',
    model:'acestep-v15-turbo',
    aceStep:{modelStatus:'ready',availableModels:['acestep-v15-turbo'],loadedModels:['acestep-v15-turbo'],llmModelStatus:'no_lm_model_available'}
  };
  await musicRoot.locator('[data-music-ai-check]').click();
  await page.waitForFunction(()=>document.querySelector('[data-music-ai-detail]')?.textContent.includes('fehlt noch ein verfügbares ACE-Step-5Hz-Language-Model'));
  const uninitializedLmDiagnostics=await musicRoot.locator('[data-music-ai-diagnostics]').textContent();
  assert.match(uninitializedLmDiagnostics,/DiT-Audiomodell:\s*Geladen/);
  assert.match(uninitializedLmDiagnostics,/5Hz-Language-Model:\s*Nicht geladen/);
  assert.match(uninitializedLmDiagnostics,/Lyrics-Dienst:\s*Optional/);
  const songAudioButton=musicRoot.locator('#hdms-song-generate');
  const songLyricsInput=musicRoot.locator('[data-song-field="lyrics"]');
  const songVoiceSelect=musicRoot.locator('[data-song-field="voice"]');
  const songLanguageSelect=musicRoot.locator('[data-song-field="language"]');
  const originalSongLanguage=await songLanguageSelect.inputValue();
  await songLanguageSelect.selectOption('ku-kmr');
  await page.waitForFunction(()=>document.querySelector('[data-kurdish-language-notice]')?.textContent.includes('ACE-Step führt Kurdisch derzeit nicht'));
  const kurdishLanguageNotice=await musicRoot.locator('[data-kurdish-language-notice]').textContent();
  assert.match(kurdishLanguageNotice,/eigenen Liedtext eingeben/i);
  assert.match(kurdishLanguageNotice,/unverändert/);
  await songLanguageSelect.selectOption('de');
  await page.waitForFunction(()=>!document.querySelector('[data-kurdish-language-notice]'));
  await songLanguageSelect.selectOption(originalSongLanguage);
  pass('Song Studio zeigt den ehrlichen Kurdish-Fallback nur bei Kurmanji, Sorani, Badini und Gorani und blendet ihn bei Deutsch wieder aus.');
  await musicRoot.locator('[data-song-field="prompt"]').fill('Eine Songidee ohne eigenen Liedtext.');
  assert.equal(await songAudioButton.isDisabled(),true,
    'A vocal song created from an idea without lyrics must wait for the optional 5Hz language model.');
  assert.match(await songAudioButton.getAttribute('title'),/5Hz-Language-Model geladen sein/);
  await songLyricsInput.fill('[Strophe 1]\nEigene Lyrics für diesen Song.\n[Refrain]\nWir singen zusammen.');
  assert.equal(await songAudioButton.isDisabled(),false,
    'User-provided lyrics must use the ready DiT path without requiring the optional 5Hz language model.');
  await songLyricsInput.fill('');
  await songVoiceSelect.selectOption('instrumental');
  assert.equal(await songAudioButton.isDisabled(),false,
    'Instrumental generation must use the ready DiT path without the optional 5Hz language model.');
  await songVoiceSelect.selectOption('female');
  assert.equal(await songAudioButton.isDisabled(),true,
    'Switching back to a vocal song without lyrics must disable sample mode again.');

  // The A–Z action menu must reuse the same readiness rule, even when the
  // Song Studio panel is not currently rendered on the selected editor tab.
  await musicRoot.locator('[data-tab="sequencer"]').click();
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  assert.equal(await aiAudioMenuAction.isDisabled(),true,
    'The cross-tab AI audio menu action must stay disabled while sample mode lacks the 5Hz language model.');
  await musicAppMenu.locator('[data-hde-app-menu-close]').click();
  await musicRoot.locator('[data-tab="song"]').click();
  await songLyricsInput.fill('[Strophe 1]\nEigene Lyrics für den Menütest.');
  await musicRoot.locator('[data-tab="sequencer"]').click();
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  assert.equal(await aiAudioMenuAction.isDisabled(),false,
    'The cross-tab AI audio menu action must become available for the DiT path when the user supplies lyrics.');
  await musicAppMenu.locator('[data-hde-app-menu-close]').click();
  await musicRoot.locator('[data-tab="song"]').click();
  await songLyricsInput.fill('');
  await songVoiceSelect.selectOption('female');
  assert.equal(await songAudioButton.isDisabled(),true);

  let blockedSampleRequests=0;
  await page.route('http://127.0.0.1:8787/api/music/songs',async route=>{
    blockedSampleRequests++;
    await route.fulfill({status:200,contentType:'audio/mpeg',body:Buffer.from('test-audio')});
  });
  await songAudioButton.evaluate(button=>{button.disabled=false;button.click();});
  await musicRoot.locator('#hdms-song-status').filter({hasText:'5Hz-Language-Model geladen sein'}).waitFor();
  assert.equal(blockedSampleRequests,0,
    'The UI handler must refuse sample-mode submission when the required 5Hz language model is not ready.');
  await page.unroute('http://127.0.0.1:8787/api/music/songs');
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-generate').isDisabled(),true,
    'The separate Lyrics button stays disabled without a configured Lyrics provider.');

  mockedBridgeHealth={
    ok:true,code:'audio_connected',provider:'ACE-Step 1.5',audioReady:true,
    llmReady:true,llmModelStatus:'ready',loadedLmModel:'acestep-5Hz-lm-0.6B',
    availableLmModels:['acestep-5Hz-lm-0.6B'],lyricsReady:false,
    model:'acestep-v15-turbo',
    aceStep:{modelStatus:'ready',availableModels:['acestep-v15-turbo'],loadedModels:['acestep-v15-turbo'],llmModelStatus:'ready',llmReady:true,loadedLmModel:'acestep-5Hz-lm-0.6B'}
  };
  await musicRoot.locator('[data-music-ai-check]').click();
  await page.waitForFunction(()=>{
    const services=window.HalDoServices||{};
    const api=services.musicLocal||services.music;
    const status=api&&typeof api.getStatus==='function'?api.getStatus():null;
    return !!(status&&status.checked&&status.audioReady===true&&status.llmReady===true&&status.loadedLmModel==='acestep-5Hz-lm-0.6B');
  },null,{timeout:10000});
  await page.waitForFunction(()=>document.querySelector('[data-music-ai-detail]')?.textContent.includes('ACE-Step'));
  await songLanguageSelect.selectOption('ku-kmr');
  await page.waitForFunction(()=>!!document.querySelector('[data-kurdish-language-notice]'));
  await songLyricsInput.fill('');
  await musicRoot.locator('[data-song-field="prompt"]').fill('A Kurdish song idea without provided lyrics.');
  assert.equal(await songAudioButton.isDisabled(),false,'The ready 5Hz model allows the sample request to reach the provider validation.');
  let rejectedKurdishSampleRequests=0;
  await page.route('http://127.0.0.1:8787/api/music/songs',async route=>{
    rejectedKurdishSampleRequests++;
    await route.fulfill({
      status:400,contentType:'application/json',
      body:JSON.stringify({ok:false,code:'ace_step_kurdish_sample_requires_user_lyrics'})
    });
  });
  await songAudioButton.click();
  await page.waitForFunction(()=>document.querySelector('#hdms-song-status')?.textContent.includes('ACE-Step führt Kurdisch derzeit nicht'));
  assert.equal(rejectedKurdishSampleRequests,1);
  await page.unroute('http://127.0.0.1:8787/api/music/songs');
  await songLanguageSelect.selectOption('de');
  pass('Music Studio erklärt die serverseitig gesperrte automatische Kurdish-Sample-Erzeugung und hält den Fehler im Song-Status sichtbar.');
  pass('Music Studio blockiert Songideen ohne Text, erlaubt eigene Lyrics und Instrumental mit dem DiT-Modell und sendet Sample-Modus ohne 5Hz-LM nicht ab.');

  // Keep the following provider-status check on the DiT path: own lyrics must
  // remain available even while the optional 5Hz language model is unloaded.
  await songLyricsInput.fill('[Strophe 1]\nEigene Lyrics bleiben mit dem DiT-Modell verfügbar.');
  mockedBridgeHealth={
    ok:true,code:'audio_connected',provider:'ACE-Step 1.5',audioReady:true,
    llmReady:false,llmModelStatus:'not_initialized',availableLmModels:['acestep-5Hz-lm-0.6B'],
    lyricsReady:false,lyricsConfigured:true,lyricsModelStatus:'requested_model_unavailable',
    lyricsModel:'haldo-lyrics-missing',availableLyricsModels:['haldo-lyrics-basic'],
    model:'acestep-v15-turbo',
    aceStep:{modelStatus:'ready',availableModels:['acestep-v15-turbo'],loadedModels:['acestep-v15-turbo'],llmModelStatus:'not_initialized'}
  };
  await musicRoot.locator('[data-music-ai-check]').click();
  await page.waitForFunction(()=>{
    const detail=document.querySelector('[data-music-ai-detail]')?.textContent||'';
    return detail.includes('5Hz-Language-Model ist noch nicht initialisiert')&&
      detail.includes('Lyrics-Modellname ist nicht verfügbar: haldo-lyrics-missing');
  });
  assert.equal(await musicRoot.locator('#hdms-song-generate').isDisabled(),false);
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-generate').isDisabled(),true);
  pass('Music Studio meldet gleichzeitig das nicht initialisierte 5Hz-LM und den fehlenden Lyrics-Modellnamen.');
  await songLyricsInput.fill('');
  await songVoiceSelect.selectOption('female');
  assert.equal(await songAudioButton.isDisabled(),true,
    'The sample-mode button must remain disabled before the 5Hz model has been loaded.');

  const lmSelect=musicRoot.locator('[data-music-ai-lm-model]');
  const lmLoadButton=musicRoot.locator('[data-music-ai-lm-load]');
  const lmStatus=musicRoot.locator('[data-music-ai-lm-status]');
  assert.equal(await lmSelect.count(),1,'Song Studio must offer the supported 5Hz model sizes.');
  assert.deepEqual(await lmSelect.locator('option').evaluateAll(options=>options.map(option=>option.value)),[
    'acestep-5Hz-lm-0.6B','acestep-5Hz-lm-1.7B','acestep-5Hz-lm-4B'
  ]);
  assert.equal(await lmLoadButton.isDisabled(),false,'The 5Hz load action becomes available when the DiT model is ready.');
  let languageModelInitCalls=0;
  let languageModelInitPayload=null;
  await page.route('http://127.0.0.1:8787/api/music/language-model/init',async route=>{
    const origin=new URL(page.url()).origin;
    const headers={
      'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Allow-Private-Network':'true',
      'Access-Control-Max-Age':'600',
      'Vary':'Origin'
    };
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    languageModelInitCalls++;
    languageModelInitPayload=route.request().postDataJSON();
    await route.fulfill({
      status:200,headers,contentType:'application/json',
      body:JSON.stringify({
        ok:true,code:'acestep_lm_initialized',audioReady:true,llmReady:true,
        loadedLmModel:'acestep-5Hz-lm-0.6B',
        availableLmModels:['acestep-5Hz-lm-0.6B'],
        supportedLmModels:['acestep-5Hz-lm-0.6B','acestep-5Hz-lm-1.7B','acestep-5Hz-lm-4B'],
        model:'acestep-v15-turbo',
        aceStep:{modelStatus:'ready',llmModelStatus:'ready',llmReady:true,loadedLmModel:'acestep-5Hz-lm-0.6B'}
      })
    });
  });
  await lmSelect.selectOption('acestep-5Hz-lm-0.6B');
  await musicRoot.locator('[data-tab="sequencer"]').click();
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  const lmLoadMenuActionReady=musicAppMenu.locator('[data-hde-menu-group="Erstellen"] [data-hde-app-menu-item]').filter({hasText:'5Hz-Language-Model herunterladen & laden'});
  assert.equal(await lmLoadMenuActionReady.isDisabled(),false,
    'The shared A-Z action must become available when DiT is ready and the optional 5Hz model is not loaded.');
  await lmLoadMenuActionReady.click();
  await page.waitForFunction(()=>document.querySelector('[data-music-ai-lm-status]')?.textContent.includes('Bereit: acestep-5Hz-lm-0.6B'));
  assert.equal(languageModelInitCalls,1);
  assert.deepEqual(languageModelInitPayload,{lmModel:'acestep-5Hz-lm-0.6B'});
  assert.equal(await lmLoadButton.isDisabled(),true,'An already loaded model must not be initialized again.');
  assert.equal(await songAudioButton.isDisabled(),false,
    'Once the verified 5Hz model is loaded, a vocal song idea without user lyrics may use sample mode.');
  await page.unroute('http://127.0.0.1:8787/api/music/language-model/init');
  pass('Music Studio lädt das gewählte 5Hz-Modell über die lokale Bridge, bestätigt den Erfolg im Status und gibt Sample-Modus erst danach frei.');
  // Exercise the real Song Studio UI -> local Bridge response -> decode ->
  // IndexedDB -> project metadata -> Arrangement path with a valid test WAV.
  // This is a deterministic contract test, not a claim of live model inference.
  await songLanguageSelect.selectOption('de');
  await songLyricsInput.fill('');
  const aiGenerationPrompt='Ein heller, melodischer Test-Popsong mit weiblicher Stimme.';
  await musicRoot.locator('[data-song-field="prompt"]').fill(aiGenerationPrompt);
  await songVoiceSelect.selectOption('female');
  assert.equal(await songAudioButton.isDisabled(),false,
    'The sample-mode generation button must be enabled after the 5Hz model has been verified.');

  const generatedAiWav=createTestPcmWav(1,22050);
  let generatedAiAudioCalls=0;
  let generatedAiAudioPayload=null;
  await page.route('http://127.0.0.1:8787/api/music/songs',async route=>{
    const origin=new URL(page.url()).origin;
    const headers={
      'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Allow-Private-Network':'true',
      'Access-Control-Max-Age':'600',
      'Vary':'Origin'
    };
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    assert.equal(route.request().method(),'POST','Song generation must use the Bridge POST endpoint.');
    generatedAiAudioCalls++;
    generatedAiAudioPayload=route.request().postDataJSON();
    await route.fulfill({
      status:200,
      headers:{
        ...headers,
        'X-HalDo-Audio-Provider':'ACE-Step 1.5',
        'X-HalDo-Audio-Duration':'1'
      },
      contentType:'audio/wav',
      body:generatedAiWav
    });
  });
  await songAudioButton.click();
  await musicRoot.locator('#hdms-status')
    .filter({hasText:'Generierter Song lokal gespeichert und in das Arrangement eingefügt.'})
    .waitFor({timeout:20000});
  assert.equal(generatedAiAudioCalls,1,'The UI must call the local Bridge exactly once.');
  assert.equal(generatedAiAudioPayload.prompt,aiGenerationPrompt,
    'The selected song idea must be sent to the local Bridge.');
  assert.equal(generatedAiAudioPayload.language,'de');
  assert.equal(generatedAiAudioPayload.voice,'female');

  const savedGeneratedAsset=await page.evaluate(()=>{
    const project=window.HalDo.Store.get('music_studio_pro_v1');
    const assetId=project&&project.songDraft&&project.songDraft.lastGeneratedAudioAssetId;
    const asset=(project&&project.audioAssets||[]).find(item=>item.id===assetId);
    const clip=(project&&project.audioClips||[]).find(item=>item.assetId===assetId);
    return {
      assetId,
      asset:asset?{name:asset.name,type:asset.type,size:asset.size,duration:asset.duration}:null,
      clip:clip?{assetId:clip.assetId,bar:clip.bar}:null,
      lastMode:project&&project.songDraft&&project.songDraft.lastMode
    };
  });
  assert.ok(savedGeneratedAsset.assetId,'The generated audio ID must persist in the project.');
  assert.ok(savedGeneratedAsset.asset,'The audio asset metadata must persist in the project.');
  assert.match(savedGeneratedAsset.asset.name,/^HalDo-KI-Song-.*\.wav$/);
  assert.equal(savedGeneratedAsset.asset.type,'audio/wav');
  assert.ok(savedGeneratedAsset.asset.size>44);
  assert.ok(savedGeneratedAsset.asset.duration>0.9&&savedGeneratedAsset.asset.duration<1.1);
  assert.deepEqual(savedGeneratedAsset.clip,{assetId:savedGeneratedAsset.assetId,bar:0},
    'The generated audio must be saved as an Arrangement clip at bar 1.');
  assert.equal(savedGeneratedAsset.lastMode,'ai-audio');

  await musicRoot.locator('[data-tab="audio"]').click();
  const savedAudioPlayButton=musicRoot.locator('[data-audio-play="'+savedGeneratedAsset.assetId+'"]');
  await savedAudioPlayButton.waitFor({state:'visible'});
  await savedAudioPlayButton.click();
  await musicRoot.locator('#hdms-status')
    .filter({hasText:'Wiedergabe: '+savedGeneratedAsset.asset.name})
    .waitFor({timeout:10000});

  // The generated audio asset must also be mixed into the real Arrangement
  // export, not merely be previewable from the Audio library. The test WAV is
  // a 440 Hz tone so a narrow FFmpeg band-pass can detect it after the mixdown.
  await musicRoot.locator('[data-tab="arrangement"]').click();
  const generatedArrangementWavPromise=page.waitForEvent('download',{timeout:30000});
  await musicMenuButton.click();
  await musicAppMenu.waitFor({state:'visible'});
  await musicAppMenu.locator('[data-hde-menu-search]').fill('WAV-Mixdown exportieren');
  const generatedArrangementWavAction=musicAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await generatedArrangementWavAction.count(),1,
    'The shared A-Z menu must expose WAV export while the generated clip is selected in Arrangement.');
  assert.equal(await generatedArrangementWavAction.isDisabled(),false,
    'The generated AI audio clip must make the Arrangement export available.');
  await generatedArrangementWavAction.click();
  const generatedArrangementWavDownload=await generatedArrangementWavPromise;
  assert.match(generatedArrangementWavDownload.suggestedFilename(),/\.wav$/i);
  const generatedArrangementWavPath=await generatedArrangementWavDownload.path();
  assert.ok(generatedArrangementWavPath,'Generated AI Arrangement mixdown must produce a WAV file.');
  const generatedArrangementProbe=JSON.parse(execFileSync('ffprobe',[
    '-v','error',
    '-select_streams','a:0',
    '-show_entries','stream=codec_name,sample_rate,channels',
    '-show_entries','format=duration,size',
    '-of','json',
    generatedArrangementWavPath
  ],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
  const generatedArrangementStream=generatedArrangementProbe.streams?.[0];
  assert.ok(generatedArrangementStream,'Generated AI Arrangement WAV must contain an audio stream.');
  assert.equal(generatedArrangementStream.codec_name,'pcm_s16le');
  assert.equal(String(generatedArrangementStream.sample_rate),'44100');
  assert.equal(generatedArrangementStream.channels,2);
  assert.ok(Number(generatedArrangementProbe.format?.size)>44);
  const generatedTonePcm=execFileSync('ffmpeg',[
    '-hide_banner','-loglevel','error',
    '-i',generatedArrangementWavPath,
    '-t','0.9',
    '-af','highpass=f=420,lowpass=f=460',
    '-ar','44100','-ac','2',
    '-f','s16le','-acodec','pcm_s16le','-'
  ],{encoding:'buffer',stdio:['ignore','pipe','pipe']});
  let generatedToneSquares=0,generatedToneCount=0;
  for(let offset=0;offset+1<generatedTonePcm.length;offset+=2){
    const sample=generatedTonePcm.readInt16LE(offset);
    generatedToneSquares+=sample*sample;
    generatedToneCount++;
  }
  const generatedToneRms=Math.sqrt(generatedToneSquares/Math.max(1,generatedToneCount));
  assert.ok(generatedToneRms>100,
    'The 440 Hz test audio returned by the AI Bridge must be audible in the real Arrangement WAV mixdown; band-pass RMS='+generatedToneRms.toFixed(2)+'.');
  await musicRoot.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert und exportiert'}).waitFor({timeout:10000});
  pass('Music Studio: der erzeugte KI-Audio-Clip ist auch im echten Arrangement-WAV-Mixdown enthalten; das 440-Hz-Testsignal ist im Stereo-PCM nachweisbar.');
  await page.unroute('http://127.0.0.1:8787/api/music/songs');
  pass('Music Studio: KI-Audio-Button ruft die Bridge auf, decodiert eine gültige WAV-Testdatei, speichert sie in IndexedDB und im Projekt-Arrangement und spielt sie anschließend ab.');

  await page.unroute('http://127.0.0.1:8787/health');

  const liveMusicWorld=musicRoot.locator('[data-live-production-world="music"]');
  await liveMusicWorld.waitFor({state:'visible'});
  assert.equal(await liveMusicWorld.locator('[data-hldp-role-card]').count(),6,
    'Music Live Production World must show microphone, personal photo performer, composer, musicians, producer and HalDo Cyborg.');
  assert.equal(await liveMusicWorld.locator('[data-hldp-role-card="performer"] img[data-avatar-photo]').count(),1,
    'The Music Studio performer card must show the personal portrait.');
  assert.equal(await liveMusicWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]').count(),0,
    'The Cyborg coordination role must not duplicate the personal performer portrait.');
  assert.equal(await liveMusicWorld.locator('.hldp-world-logo').getAttribute('src'),'./logo.png',
    'The shared music stage must retain the original HalDo logo.');
  const musicCrewPhoto=liveMusicWorld.locator('[data-hldp-role-card="performer"] img[data-avatar-photo]');
  await musicCrewPhoto.evaluate(image=>image.decode());
  assert.equal(await musicCrewPhoto.evaluate(image=>image.dataset.personalPhotoId),'side-profile');
  assert.ok(await musicCrewPhoto.evaluate(image=>new URL(image.currentSrc).pathname.endsWith('/assets/avatars/personal/haldo-side-profile.webp')),
    'The Music Studio performer must load its real personal portrait while keeping the original logo separate.');

  assert.equal(await liveMusicWorld.locator('[data-hldp-persona]').count(),6,
    'The real Music Studio must show all six shared personal avatar identities.');
  const studioQuickAvatarButton=liveMusicWorld.locator('[data-hldp-persona="jarvis"]');
  await studioQuickAvatarButton.click();
  const studioQuickAvatar=page.locator('[data-avatar-persona-root]').last();
  await studioQuickAvatar.waitFor({state:'visible',timeout:10000});
  assert.equal(await page.evaluate(()=>window.HalDo.LivingAvatar.getPersona()),'jarvis');
  assert.equal(await studioQuickAvatar.locator('[data-avatar-stage]').getAttribute('data-avatar-persona'),'jarvis');
  const studioQuickAvatarWindowId=await studioQuickAvatar.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(studioQuickAvatarWindowId,'Studio persona shortcuts must open the canonical shared .win-pro avatar window.');
  await page.evaluate(id=>window.HalDo.Win.close(id),studioQuickAvatarWindowId);
  await page.locator('#'+studioQuickAvatarWindowId).waitFor({state:'detached',timeout:10000});
  assert.equal(await page.locator('[data-avatar-persona-root]').count(),0,
    'Closing the first avatar window must remove its own avatar root.');
  pass('Music Studio: ein Persona-Schnellzugriff öffnet den echten gemeinsamen Foto-Avatar mit der gewählten Jarvis-Rolle.');

  // Generated-audio verification leaves the editor on the Audio tab. The
  // artist-profile controls live in Song Studio, so navigate explicitly before
  // interacting with them instead of depending on an implicit prior tab state.
  await musicRoot.locator('[data-tab="song"]').click();
  await musicRoot.locator('[data-artist-profile-field="name"]').waitFor({state:'visible'});

  await musicRoot.locator('[data-artist-profile-field="name"]').fill('HalDo Live Studio');
  await musicRoot.locator('[data-artist-profile-field="tagline"]').fill('Eine Stimme, viele Klangwelten.');
  await musicRoot.locator('[data-artist-profile-field="bio"]').fill('Künstlerprofil mit eigener Musikidentität.');
  await musicRoot.locator('[data-artist-profile-field="avatarMode"]').selectOption('cyborg');
  await musicRoot.locator('[data-artist-profile-status]').filter({hasText:'Künstlerprofil gespeichert'}).waitFor();
  const persistedArtistProfile=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1').artistProfile);
  assert.deepEqual(persistedArtistProfile,{
    name:'HalDo Live Studio',
    tagline:'Eine Stimme, viele Klangwelten.',
    bio:'Künstlerprofil mit eigener Musikidentität.',
    avatarMode:'cyborg'
  });
  await musicRoot.locator('[data-artist-photo]').selectOption('selfie');
  const stagePerformerPhoto=liveMusicWorld.locator('[data-hldp-role-card="performer"] img[data-avatar-photo]');
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"] [data-hldp-role-card="performer"] img[data-avatar-photo]')?.dataset.personalPhotoId==='selfie');
  await stagePerformerPhoto.evaluate(image=>image.decode());
  assert.ok(await stagePerformerPhoto.evaluate(image=>new URL(image.currentSrc).pathname.endsWith('/assets/avatars/personal/haldo-selfie.webp')),
    'The music stage performer must follow the artist profile photo choice through the shared photo library.');
  await musicRoot.locator('[data-living-avatar-open]').click();
  const personalArtistAvatar=page.locator('[data-avatar-persona-root]').last();
  await personalArtistAvatar.waitFor({state:'visible',timeout:10000});
  const personalArtistAvatarPhoto=personalArtistAvatar.locator('[data-avatar-photo]');
  await personalArtistAvatarPhoto.evaluate(image=>image.decode());
  assert.ok(await personalArtistAvatarPhoto.evaluate(image=>new URL(image.currentSrc).pathname.endsWith('/assets/avatars/personal/haldo-selfie.webp')),
    'The selected personal selfie must load from the real Pages-compatible asset path.');
  const personalAvatarStage=personalArtistAvatar.locator('[data-avatar-stage]');
  assert.equal(await personalAvatarStage.getAttribute('data-avatar-persona'),'cyborg');
  await page.evaluate(()=>{
    window.HalDo.LivingAvatar.setState('performing');
    window.HalDo.LiveProductionWorld.publish('music','performing',{detail:'Test: generierter Song wird wiedergegeben.'});
  });
  await page.waitForFunction(()=>document.querySelector('[data-avatar-stage]')?.getAttribute('data-avatar-state')==='performing');
  assert.equal(await personalAvatarStage.getAttribute('data-avatar-state'),'performing',
    'The canonical personal photo avatar must enter the performing state when its generated song plays.');
  assert.equal(await liveMusicWorld.getAttribute('data-hldp-identity-state'),'performing',
    'The shared music stage must receive the performing activity event.');
  await page.evaluate(()=>window.HalDo.LivingAvatar.open('jarvis',{appId:'music-studio'}));
  const newlyOpenedPerformingAvatar=page.locator('[data-avatar-persona-root]').last();
  await newlyOpenedPerformingAvatar.waitFor({state:'visible',timeout:10000});
  assert.equal(await newlyOpenedPerformingAvatar.locator('[data-avatar-stage]').getAttribute('data-avatar-state'),'performing',
    'An avatar opened during generated-song playback must inherit the current performing state, not reset to idle.');
  const lateAvatarWindowId=await newlyOpenedPerformingAvatar.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(lateAvatarWindowId,'A second live avatar instance must use the shared window manager.');
  await page.evaluate(id=>window.HalDo.Win.close(id),lateAvatarWindowId);
  await page.locator('#'+lateAvatarWindowId).waitFor({state:'detached',timeout:10000});
  assert.equal(await page.locator('[data-avatar-persona-root]').count(),1,
    'Closing the newly opened second avatar must leave the original artist avatar mounted.');
  assert.equal(await liveMusicWorld.locator('[data-hldp-role-card="performer"]').getAttribute('class').then(value=>value.includes('is-active')),true,
    'The personal photo performer must become visibly active during generated-song playback.');
  assert.match(await liveMusicWorld.locator('[data-hldp-status]').innerText(),/Foto-Performer/);
  await page.evaluate(()=>{
    window.HalDo.LivingAvatar.setState('idle');
    window.HalDo.LiveProductionWorld.publish('music','ready',{detail:'Test: Songwiedergabe beendet.'});
  });
  assert.equal(await personalAvatarStage.getAttribute('data-avatar-state'),'idle',
    'The personal avatar must return to idle when generated-song playback stops.');
  const personalAvatarWindowId=await personalArtistAvatar.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(personalAvatarWindowId,'The artist avatar must open through the shared window manager.');
  await page.evaluate(id=>window.HalDo.Win.close(id),personalAvatarWindowId);
  await page.locator('#'+personalAvatarWindowId).waitFor({state:'detached',timeout:10000});
  assert.equal(await page.locator('[data-avatar-persona-root]').count(),0,
    'Closing the remaining artist avatar must remove its own window and root.');
  pass('Music Studio: artist profile persists and the selected personal portrait opens in the real shared Cyborg Avatar.');

  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('music','composing',{detail:'Test: Songbearbeitung läuft.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"]')?.getAttribute('data-hldp-phase')==='composing');
  assert.match(await liveMusicWorld.locator('[data-hldp-detail]').innerText(),/Test: Songbearbeitung/);
  assert.ok(await liveMusicWorld.locator('.hldp-world-member.is-active').count()>0,
    'Music crew activity must follow the canonical composing status.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('music','ready',{detail:'Test: Produktion abgeschlossen.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"]')?.getAttribute('data-hldp-phase')==='ready');
  assert.equal(await liveMusicWorld.locator('.hldp-world-member.is-active').count(),0,
    'Music crew activity must stop when the canonical status returns to ready.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('music','generating',{detail:'Test: verbundener Musik-KI-Provider arbeitet.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"]')?.getAttribute('data-hldp-phase')==='generating');
  assert.match(await liveMusicWorld.locator('[data-hldp-status]').innerText(),/Musikdienst erzeugt Audio/);
  assert.equal((await liveMusicWorld.locator('[data-hldp-role-card="composer"]').getAttribute('class')).includes('is-active'),true);
  assert.equal((await liveMusicWorld.locator('[data-hldp-role-card="producer"]').getAttribute('class')).includes('is-active'),true);
  assert.equal((await liveMusicWorld.locator('[data-hldp-role-card="performer"]').getAttribute('class')).includes('is-active'),false,
    'The performer must not appear to sing before generated audio is returned and played.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('music','ready',{detail:'Test: Providerauftrag abgeschlossen.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"]')?.getAttribute('data-hldp-phase')==='ready');
  assert.equal(await liveMusicWorld.locator('.hldp-world-member.is-active').count(),0);
  pass('Music Live Production World: composing, provider-generating and ready states activate only their matching roles.');
  await musicRoot.locator('[data-tab="sequencer"]').click();

  await musicRoot.locator('[data-tab="arrangement"]').click();
  assert.equal(await musicRoot.locator('[data-tab="arrangement"]').getAttribute('aria-pressed'),'true');
  assert.ok((await musicRoot.locator('#hdms-panel').innerText()).includes('Arrangement-Timeline'),
    'The left navigation must switch the real central editor to the selected Arrangement view.');
  await musicRoot.locator('[data-tab="sequencer"]').click();
  assert.equal(await musicRoot.locator('[data-tab="sequencer"]').getAttribute('aria-pressed'),'true');
  assert.equal(await musicRoot.locator('[data-tab="arrangement"]').getAttribute('aria-pressed'),'false');
  await musicRoot.locator('[data-tab="arrangement"]').focus();
  await musicRoot.locator('[data-tab="arrangement"]').press('Space');
  assert.equal(await musicRoot.locator('[data-tab="arrangement"]').getAttribute('aria-pressed'),'true',
    'The selected editor must also switch through native keyboard Space activation.');
  await musicRoot.locator('[data-tab="sequencer"]').focus();
  await musicRoot.locator('[data-tab="sequencer"]').press('Enter');
  assert.equal(await musicRoot.locator('[data-tab="sequencer"]').getAttribute('aria-pressed'),'true',
    'The selected editor must also switch through native keyboard Enter activation.');
  assert.equal(await musicRoot.locator('[data-tab="arrangement"]').getAttribute('aria-pressed'),'false');
  pass('Left-rail navigation switches the actual editor with mouse, Space and Enter and exposes one selected state.');
  const musicKey = 'music_studio_pro_v1';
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

  await musicRoot.locator('[data-tab="arrangement"]').click();
  const cleanupClearButton=musicRoot.locator('#hdms-arrangement-clear');
  await cleanupClearButton.waitFor({state:'visible'});
  await page.waitForFunction(rootId=>{
    const button=document.getElementById(rootId)?.querySelector('#hdms-arrangement-clear');
    return button?.dataset.hdmsArrangementClearBound==='true';
  },musicRootId,{timeout:5000});
  const clearControlForCleanup=await cleanupClearButton.elementHandle();
  assert.ok(clearControlForCleanup,'The arrangement clear control must exist before its window closes.');
  await page.locator('.win-pro[id="' + musicWindowId + '"] .wc-close').click();
  await musicRoot.waitFor({state:'detached'});
  await page.locator('.win-pro[id="' + musicWindowId + '"]').waitFor({state:'detached'});
  const clearControlWasDetached=await clearControlForCleanup.evaluate(button=>!button.isConnected);
  assert.equal(clearControlWasDetached,true,
    'Closing the Music Studio must detach the directly bound arrangement-clear control with its window.');
  await clearControlForCleanup.dispose();
  pass('Music Studio: das Fenster schließt; die direkt gebundene Arrangement-Aktion wird mit dem Fenster entfernt.');

  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  const mobileMusicRoot=page.locator('.hdms-root').last();
  await mobileMusicRoot.waitFor({state:'visible'});
  await mobileMusicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  const mobileMusicWindowId=await mobileMusicRoot.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(mobileMusicWindowId,'Mobile Music Studio must remain hosted by the shared window manager.');
  const musicMobileLayout=await mobileMusicRoot.locator('[data-hdms-shell]').evaluate(shell=>{
    const rect=selector=>{const box=shell.querySelector(selector).getBoundingClientRect();return {left:box.left,right:box.right,top:box.top,bottom:box.bottom,width:shell.querySelector(selector).clientWidth};};
    const box=shell.getBoundingClientRect();
    return {
      nav:rect('[data-hdms-area="navigation"]'),
      editor:rect('[data-hdms-area="editor"]'),
      context:rect('[data-hdms-area="context"]'),
      width:shell.clientWidth,
      scrollWidth:shell.scrollWidth,
      left:box.left,
      right:box.right
    };
  });
  const mobileMusicMinimumWidth=Math.max(1,musicMobileLayout.width*.95);
  for(const [name,area] of Object.entries({navigation:musicMobileLayout.nav,editor:musicMobileLayout.editor,context:musicMobileLayout.context})){
    assert.ok(area.width>=mobileMusicMinimumWidth,
      'At 390 px the Music Studio '+name+' must fill the available content width: '+JSON.stringify({musicMobileLayout,area,mobileMusicMinimumWidth}));
    assert.ok(area.left>=musicMobileLayout.left-8&&area.right<=musicMobileLayout.right+8,
      'Music Studio '+name+' must remain inside its mobile workspace: '+JSON.stringify({musicMobileLayout,area}));
  }
  assert.ok(musicMobileLayout.nav.bottom<=musicMobileLayout.editor.top+3&&musicMobileLayout.editor.bottom<=musicMobileLayout.context.top+3,
    'At 390 px Music Studio must stack navigation, editor and context in order: '+JSON.stringify(musicMobileLayout));
  assert.ok(musicMobileLayout.scrollWidth<=musicMobileLayout.width+1,
    'The Music Studio mobile workspace must not create horizontal overflow: '+JSON.stringify(musicMobileLayout));
  await page.locator('.win-pro[id="'+mobileMusicWindowId+'"] .wc-close').click();
  await mobileMusicRoot.waitFor({state:'detached'});
  await page.setViewportSize({width:1440,height:1000});
  pass('At 390 px Music Studio stacks navigation, editor and context with no horizontal overflow.');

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
  const liveVideoWorld=videoRoot.locator('[data-live-production-world="video"]');
  await liveVideoWorld.waitFor({state:'visible'});
  assert.equal(await liveVideoWorld.locator('[data-hldp-persona]').count(),6,
    'The real Video Studio must show the same six shared personal avatar identities.');
  assert.equal(await liveVideoWorld.locator('[data-hldp-role-card]').count(),5,
    'Video Live Production World must show director, actors, camera team, editor and HalDo Cyborg.');
  assert.equal(await liveVideoWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]').count(),1,
    'The Video Studio Cyborg card must retain the personal portrait.');
  assert.equal(await liveVideoWorld.locator('.hldp-world-logo').getAttribute('src'),'./logo.png',
    'The shared video stage must retain the original HalDo logo.');
  const videoCrewPhoto=liveVideoWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]');
  await videoCrewPhoto.evaluate(image=>image.decode());
  assert.equal(await videoCrewPhoto.evaluate(image=>image.dataset.personalPhotoId),'side-profile');
  assert.ok(await videoCrewPhoto.evaluate(image=>new URL(image.currentSrc).pathname.endsWith('/assets/avatars/personal/haldo-side-profile.webp')),
    'The Video Studio crew must load its real personal portrait while keeping the original logo separate.');

  const videoWindowIdForMenu=await videoRoot.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(videoWindowIdForMenu,'Video Studio must keep one shared Pro window for its app menu.');
  const videoWindowForMenu=page.locator('.win-pro[id="'+videoWindowIdForMenu+'"]');
  const videoMenuButton=videoWindowForMenu.locator('[data-hde-window-menu-button]');
  await videoMenuButton.waitFor({state:'visible',timeout:5000});
  await videoMenuButton.click();
  const videoAppMenu=videoWindowForMenu.locator('[data-hde-window-menu-panel]');
  await videoAppMenu.waitFor({state:'visible',timeout:5000});
  const videoMenuLabels=await videoAppMenu.locator('[data-hde-app-menu-item]').allTextContents();
  for(const label of ['Videos importieren','Projektdatei sichern','Projektdatei öffnen','Ausgewählten Clip abspielen',
    'Gesamte Filmvorschau starten','Videovorschau stoppen','Video als WebM exportieren','Titeltext bearbeiten',
    'Titelposition einstellen','Projektnamen bearbeiten']){
    assert.ok(videoMenuLabels.some(item=>item.includes(label)),
      'Video Studio app menu must expose its real action: '+label);
  }
  assert.equal(await videoAppMenu.locator('[data-hde-menu-group="Timeline"]').count(),0,
    'The empty Timeline group must not be shown before a clip exists.');
  const unavailableVideoExport=videoAppMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Video als WebM exportieren'});
  assert.equal(await unavailableVideoExport.isDisabled(),true,
    'WebM export must stay unavailable until at least one fully available source clip exists.');
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Titeltext bearbeiten');
  const editVideoTitle=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await editVideoTitle.count(),1,'The Video Studio menu search must isolate the real title editor action.');
  await editVideoTitle.click();
  await page.waitForFunction(()=>document.activeElement?.id==='hdvs-title-text',null,{timeout:5000});
  const videoProjectDownloadPromise=page.waitForEvent('download');
  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible',timeout:5000});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Projektdatei sichern');
  await videoAppMenu.locator('[data-hde-app-menu-item]:visible').click();
  const videoProjectDownload=await videoProjectDownloadPromise;
  assert.match(videoProjectDownload.suggestedFilename(),/\.haldo-video\.json$/,
    'The real Video Studio app-menu save action must export its project JSON.');
  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible',timeout:5000});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Videos importieren');
  await page.evaluate(()=>{
    const input=document.querySelector('.hdvs-root #hdvs-files');
    window.__haldoVideoMenuImportClicks=0;
    input.click=function(){window.__haldoVideoMenuImportClicks++;};
  });
  await videoAppMenu.locator('[data-hde-app-menu-item]:visible').click();
  assert.equal(await page.evaluate(()=>window.__haldoVideoMenuImportClicks),1,
    'The Video Studio app-menu import action must invoke the existing local file chooser control exactly once.');
  await page.evaluate(()=>{
    const input=document.querySelector('.hdvs-root #hdvs-files');
    if(input)delete input.click;
    delete window.__haldoVideoMenuImportClicks;
  });
  pass('Video Studio App-Menü: Import, Projektdatei, Wiedergabe, Exportstatus und Titelbearbeitung führen zu echten vorhandenen Aktionen; leere Timeline-Gruppen werden verborgen.');

  // Reuse the deterministic FFmpeg fixture from the focused Media Studio
  // suite. It contains both VP8 video and Opus audio, avoiding MediaRecorder
  // timing differences in a second browser-generated source file.
  videoFixtureDir=await fs.mkdtemp(path.join(os.tmpdir(),'haldo-video-menu-'));
  const videoFixturePath=path.join(videoFixtureDir,'haldo-menu-source.webm');
  execFileSync('ffmpeg',[
    '-hide_banner','-loglevel','error','-y',
    '-f','lavfi','-i','testsrc2=size=320x180:rate=12',
    '-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=1.2',
    '-map','0:v:0','-map','1:a:0','-t','1.2',
    '-c:v','libvpx','-deadline','realtime','-cpu-used','8',
    '-b:v','500k','-pix_fmt','yuv420p','-g','12',
    '-c:a','libopus','-b:a','64k','-f','webm',videoFixturePath
  ],{stdio:'pipe'});
  const videoFixtureBytes=await fs.readFile(videoFixturePath);
  assert.ok(videoFixtureBytes.length>1000,'The deterministic WebM source fixture must contain actual media data.');
  assert.equal(videoFixtureBytes.readUInt32BE(0),0x1A45DFA3,
    'The deterministic source fixture must contain a WebM/EBML header.');
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-valid-test-video.webm',
    mimeType:'video/webm',
    buffer:videoFixtureBytes
  });
  await videoRoot.locator('#hdvs-status').filter({hasText:'Video importiert: haldo-valid-test-video.webm'}).waitFor({timeout:15000});
  const validVideoClip=videoRoot.locator('.hdvs-clip').filter({hasText:'haldo-valid-test-video.webm'});
  await validVideoClip.waitFor({state:'visible'});
  assert.equal(await validVideoClip.locator('.hdvs-missing').count(),0,
    'The deterministic FFmpeg WebM source must decode as a valid timeline clip.');

  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible'});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Ausgewählten Clip am Abspielkopf teilen');
  const unavailableSplitMenuAction=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await unavailableSplitMenuAction.count(),1,
    'The split action must appear in the Timeline group once a source clip exists.');
  assert.equal(await unavailableSplitMenuAction.isDisabled(),true,
    'The split action must stay disabled while the playhead is at the selected clip start.');
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Clip-Lautstärke einstellen');
  const clipVolumeMenuAction=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await clipVolumeMenuAction.count(),1,
    'The shared Video Studio A-Z menu must expose the selected clip audio mixer control.');
  assert.equal(await clipVolumeMenuAction.isDisabled(),false,
    'The clip audio mixer menu action must be enabled for an imported clip.');
  await clipVolumeMenuAction.click();
  await page.waitForFunction(()=>document.activeElement?.matches('.hdvs-root .hdvs-clip.selected [data-audio="volume"]'));
  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible'});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Ausgewählten Clip stummschalten oder Ton aktivieren');
  const clipMuteMenuAction=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await clipMuteMenuAction.count(),1);
  assert.equal(await clipMuteMenuAction.isDisabled(),false);
  await clipMuteMenuAction.click();
  assert.equal(await validVideoClip.locator('[data-audio="muted"]').isChecked(),true,
    'The common A-Z menu must activate the real per-clip mute toggle.');
  await validVideoClip.locator('[data-audio="muted"]').uncheck();

  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible'});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Video als WebM exportieren');
  const videoExportMenuAction=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await videoExportMenuAction.count(),1);
  assert.equal(await videoExportMenuAction.isDisabled(),false,
    'A successfully decoded local clip must enable the actual WebM exporter.');
  const videoDownloadPromise=page.waitForEvent('download',{timeout:30000});
  await videoExportMenuAction.click();
  await videoRoot.locator('#hdvs-export').waitFor({state:'attached'});
  await page.waitForFunction(()=>document.querySelector('.hdvs-root #hdvs-export')?.disabled===true||
    /Videoexport fehlgeschlagen:/.test(document.querySelector('.hdvs-root #hdvs-status')?.textContent||''),
    null,{timeout:10000});
  const exportStartState=await videoRoot.locator('#hdvs-status').innerText();
  assert.ok(!exportStartState.includes('Videoexport fehlgeschlagen:'),
    'The WebM export must start rather than fail before rendering: '+exportStartState);
  const exportedVideo=await videoDownloadPromise;
  assert.match(exportedVideo.suggestedFilename(),/\.webm$/i);
  const exportedVideoPath=await exportedVideo.path();
  assert.ok(exportedVideoPath,'Video Studio must provide a local WebM download.');
  const exportedVideoBytes=await fs.readFile(exportedVideoPath);
  assert.deepEqual(Array.from(exportedVideoBytes.subarray(0,4)),[0x1a,0x45,0xdf,0xa3],
    'Export output must have the EBML/WebM container signature.');
  assert.ok(exportedVideoBytes.length>1000,'Exported WebM must contain real media data.');
  const probeOutput=execFileSync('ffprobe',[
    '-v','error',
    '-show_entries','stream=codec_type,codec_name,width,height',
    '-show_entries','format=format_name,size',
    '-of','json',
    exportedVideoPath
  ],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const probe=JSON.parse(probeOutput);
  const videoStream=(probe.streams||[]).find(stream=>stream.codec_type==='video');
  const audioStream=(probe.streams||[]).find(stream=>stream.codec_type==='audio');
  assert.ok(videoStream,'The exported WebM must contain a real video stream.');
  assert.ok(audioStream,'The exported WebM must retain the source clip audio stream.');
  assert.ok(videoStream.width===1280&&videoStream.height===720,
    'The WebM export must use the declared 1280×720 render canvas: '+JSON.stringify(videoStream));
  assert.match(String(probe.format?.format_name||''),/matroska|webm/i,
    'FFprobe must recognize the exported container as Matroska/WebM.');
  assert.ok(Number(probe.format?.size)>1000,
    'FFprobe must identify a non-empty WebM container.');
  const videoPacketOutput=execFileSync('ffprobe',[
    '-v','error','-select_streams','v:0','-show_packets',
    '-show_entries','packet=pts_time,duration_time','-of','json',exportedVideoPath
  ],{encoding:'utf8'});
  const videoPackets=JSON.parse(videoPacketOutput).packets||[];
  const videoTimelineSeconds=videoPackets.reduce((last,packet)=>Math.max(last,
    Number(packet.pts_time)+Math.max(0,Number(packet.duration_time)||0)),0);
  assert.ok(videoPackets.length>=3&&videoTimelineSeconds>=0.1,
    'The WebM export must contain at least three timestamped video packets spanning 100 ms ('+
    videoPackets.length+' packets, '+videoTimelineSeconds.toFixed(3)+' s).');
  execFileSync('ffmpeg',[
    '-hide_banner','-loglevel','error','-xerror','-i',exportedVideoPath,
    '-map','0:v:0','-map','0:a:0','-f','null','-'
  ],{stdio:'pipe'});
  await videoRoot.locator('#hdvs-status').filter({hasText:'Export abgeschlossen:'}).waitFor({timeout:15000});
  pass('Video Studio: WebM wird nach dem A–Z-Export mit FFprobe auf echte 1280×720-Bild- und Tonspuren geprüft und von FFmpeg vollständig decodiert.');

  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible'});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Ausgewählten Clip abspielen');
  const playVideoMenuAction=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await playVideoMenuAction.count(),1);
  assert.equal(await playVideoMenuAction.isDisabled(),false,
    'The imported and selected clip must be playable from the common A–Z menu.');
  await playVideoMenuAction.click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Clip-Vorschau: haldo-valid-test-video.webm'}).waitFor({timeout:10000});
  assert.equal(await videoRoot.locator('#hdvs-preview').evaluate(video=>video.paused),false,
    'The menu command must start real HTMLVideoElement playback.');

  // Split a decoded source clip at the actual paused preview playhead. The two
  // resulting timeline segments must remain contiguous and share clip settings.
  await videoRoot.locator('#hdvs-preview').evaluate(video=>{
    video.pause();
    video.currentTime=Math.min(0.6,video.duration/2);
  });
  await page.waitForFunction(()=>{
    const video=Array.from(document.querySelectorAll('.hdvs-root #hdvs-preview')).at(-1);
    const button=Array.from(document.querySelectorAll('.hdvs-root #hdvs-split')).at(-1);
    return video&&button&&video.readyState>=1&&video.currentTime>0.2&&!button.disabled;
  },null,{timeout:5000});
  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible'});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Ausgewählten Clip am Abspielkopf teilen');
  const splitVideoMenuAction=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await splitVideoMenuAction.count(),1,
    'The common Video Studio A-Z menu must expose exactly one split-at-playhead action.');
  assert.equal(await splitVideoMenuAction.isDisabled(),false,
    'The split action must be enabled only when the selected preview playhead is inside the clip.');
  await splitVideoMenuAction.click();
  await videoAppMenu.waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.querySelectorAll('.hdvs-root #hdvs-clips .hdvs-clip').length===2,null,{timeout:5000});
  const splitSegments=await videoRoot.locator('.hdvs-clip').evaluateAll(rows=>rows.map(row=>({
    name:(row.querySelector('.hdvs-clipname')?.textContent||'').replace(/^\d+\.\s*/,'').trim(),
    start:Number(row.querySelector('[data-trim="start"]')?.value),
    end:Number(row.querySelector('[data-trim="end"]')?.value),
    volume:Number(row.querySelector('[data-audio="volume"]')?.value),
    muted:!!row.querySelector('[data-audio="muted"]')?.checked
  })));
  assert.equal(splitSegments.length,2,'Splitting must create exactly two timeline entries.');
  assert.equal(splitSegments[0].name,splitSegments[1].name,'Both split segments must retain the original source filename for project relinking.');
  assert.ok(splitSegments[0].end>splitSegments[0].start+0.1,'The first segment must contain real source footage.');
  assert.ok(Math.abs(splitSegments[0].end-splitSegments[1].start)<0.02,'Split segments must meet without a gap or overlap.');
  assert.ok(splitSegments[1].end>splitSegments[1].start+0.1,'The second segment must contain the remaining source footage.');
  assert.equal(splitSegments[0].volume,splitSegments[1].volume,'Splitting must preserve clip gain.');
  assert.equal(splitSegments[0].muted,splitSegments[1].muted,'Splitting must preserve clip mute state.');
  assert.equal(await videoRoot.locator('#hdvs-preview').evaluate(video=>video.paused),true,
    'Splitting must pause preview before changing the clip boundaries.');
  assert.equal(await videoRoot.locator('#hdvs-split').isDisabled(),true,
    'The new second segment must not be splittable again while its playhead remains at its start.');
  const splitProjectDownloadPromise=page.waitForEvent('download',{timeout:10000});
  await videoRoot.locator('#hdvs-save').click();
  const splitProjectDownload=await splitProjectDownloadPromise;
  const splitProjectPath=await splitProjectDownload.path();
  const splitProject=JSON.parse(await fs.readFile(splitProjectPath,'utf8'));
  assert.equal(splitProject.clips.length,2,'Project JSON must preserve both split segments.');
  assert.ok(splitProject.clips[0].sourceId,'The exported project must retain the source-group key for split segments.');
  assert.equal(splitProject.clips[0].sourceId,splitProject.clips[1].sourceId,
    'Both halves must reference the same relinkable source group.');
  assert.ok(Math.abs(splitProject.clips[0].end-splitProject.clips[1].start)<0.02,
    'Saved project clip boundaries must preserve the contiguous split.');

  // Reload the JSON project and relink both halves by importing the original
  // source file only once. The shared source-group identifier must restore both.
  await videoRoot.locator('#hdvs-project-file').setInputFiles({
    name:'haldo-split-project.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(splitProject))
  });
  await videoRoot.locator('#hdvs-status').filter({hasText:'Projekt geöffnet.'}).waitFor();
  assert.equal(await videoRoot.locator('.hdvs-missing').count(),2,
    'Opening the split project must request the original source for both segments.');
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-valid-test-video.webm',mimeType:'video/webm',buffer:videoFixtureBytes
  });
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.hdvs-root')).at(-1)?.querySelectorAll('.hdvs-missing').length===0,
    null,{timeout:15000});
  assert.equal(await videoRoot.locator('.hdvs-clip').count(),2,
    'Relinking one source file must restore both split segments, without duplicating timeline entries.');

  // Verify that the real WebM renderer exports both halves in order, not only
  // the currently selected segment.
  const splitExportPromise=page.waitForEvent('download',{timeout:30000});
  await videoRoot.locator('#hdvs-export').click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Export abgeschlossen:'}).waitFor({timeout:20000});
  const splitExport=await splitExportPromise;
  const splitExportPath=await splitExport.path();
  const splitPacketsJson=execFileSync('ffprobe',[
    '-v','error','-select_streams','v:0','-show_packets',
    '-show_entries','packet=pts_time,duration_time','-of','json',splitExportPath
  ],{encoding:'utf8'});
  const splitPackets=JSON.parse(splitPacketsJson).packets||[];
  const splitTimelineSeconds=splitPackets.reduce((last,packet)=>Math.max(last,
    Number(packet.pts_time)+Math.max(0,Number(packet.duration_time)||0)),0);
  assert.ok(splitPackets.length>=6&&splitTimelineSeconds>=0.8,
    'The WebM export must render both split segments as one continuous sequence ('+
    splitPackets.length+' packets, '+splitTimelineSeconds.toFixed(3)+' s).');
  pass('Video Studio: Clip am Abspielkopf geteilt, Schnittgrenzen lückenlos gespeichert und beide Teile gemeinsam als WebM exportiert.');

  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible'});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Ausgewählten Clip abspielen');
  const replaySplitSegment=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await replaySplitSegment.count(),1);
  assert.equal(await replaySplitSegment.isDisabled(),false);
  await replaySplitSegment.click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Clip-Vorschau: haldo-valid-test-video.webm'}).waitFor({timeout:10000});
  await videoRoot.locator('#hdvs-preview').waitFor({state:'visible'});
  assert.equal(await videoRoot.locator('#hdvs-preview').evaluate(video=>video.paused),false,
    'The second split segment must remain playable from the common A-Z menu.');
  await videoMenuButton.click();
  await videoAppMenu.waitFor({state:'visible'});
  await videoAppMenu.locator('[data-hde-menu-search]').fill('Videovorschau stoppen');
  const stopVideoMenuAction=videoAppMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await stopVideoMenuAction.count(),1);
  assert.equal(await stopVideoMenuAction.isDisabled(),false,
    'The stop command must be enabled while a video preview is playing.');
  await stopVideoMenuAction.click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Wiedergabe gestoppt'}).waitFor({timeout:5000});
  assert.equal(await videoRoot.locator('#hdvs-preview').evaluate(video=>video.paused),true,
    'The menu stop command must pause the real source video.');
  pass('Video Studio: Clip-Wiedergabe und Stopp werden über das gemeinsame A–Z-App-Menü ausgeführt.');

  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','preview',{detail:'Test: Szene läuft in Vorschau.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='preview');
  assert.match(await liveVideoWorld.locator('[data-hldp-status]').innerText(),/Videovorschau läuft/);
  assert.match(await liveVideoWorld.locator('[data-hldp-role-card="actors"] [data-hldp-role-status]').innerText(),/Darsteller im Quellvideo/);
  assert.ok(await liveVideoWorld.locator('.hldp-world-member.is-active').count()>0,
    'Video preview activity must be reflected by the director, camera and Cyborg roles.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','ready',{detail:'Test: Vorschau abgeschlossen.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='ready');
  assert.equal(await liveVideoWorld.locator('.hldp-world-member.is-active').count(),0);
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','generating',{detail:'Test: verbundener Video-KI-Provider arbeitet.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='generating');
  assert.match(await liveVideoWorld.locator('[data-hldp-status]').innerText(),/Video-KI-Provider erzeugt den Clip/);
  assert.equal((await liveVideoWorld.locator('[data-hldp-role-card="director"]').getAttribute('class')).includes('is-active'),true);
  assert.equal((await liveVideoWorld.locator('[data-hldp-role-card="cyborg"]').getAttribute('class')).includes('is-active'),true);
  assert.equal((await liveVideoWorld.locator('[data-hldp-role-card="actors"]').getAttribute('class')).includes('is-active'),false,
    'No actor role may appear to perform a generated scene before the provider returns video.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','ready',{detail:'Test: Providerauftrag abgeschlossen.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='ready');
  assert.equal(await liveVideoWorld.locator('.hldp-world-member.is-active').count(),0);
  await page.evaluate(()=>{
    const stage=window.HalDo.LiveProductionWorld;
    const task=stage.createTask('video','video-generation',{kind:'test-video-provider'});
    stage.publish('video','queued',Object.assign({},task,{detail:'Test: queued ohne Prozentfortschritt.'}));
  });
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='queued');
  const queuedTaskMetadata=await liveVideoWorld.evaluate(panel=>({taskId:panel.getAttribute('data-hldp-task-id'),providerId:panel.getAttribute('data-hldp-provider-id'),progress:panel.getAttribute('data-hldp-progress')}));
  assert.match(queuedTaskMetadata.taskId||'',/^video-/);
  assert.equal(queuedTaskMetadata.providerId,'test-video-provider');
  assert.equal(queuedTaskMetadata.progress,null,'No fabricated percentage may appear when the provider does not report progress.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','preparing',{detail:'Test: Provider vorbereitet.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='preparing');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','failed',{detail:'Test: Providerfehler.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='failed');
  assert.match(await liveVideoWorld.locator('[data-hldp-status]').innerText(),/fehlgeschlagen/i);
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','ready',{detail:'Test: Status zurückgesetzt.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='ready');
  pass('Video Live Production World: queued/preparing/failed states expose a stable task/provider reference and leave unknown progress blank.');
  pass('Video Live Production World: provider-generating state activates director/Cyborg, but not actors, before imported video exists.');
  pass('Video Live Production World: roles, source-only actors, original logo and canonical preview/ready states are verified.');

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
    created:window.__videoCreatedUrls.slice().sort(),
    revoked:window.__videoRevokedUrls.slice().sort()
  }));
  assert.deepEqual(urlCleanup.revoked,urlCleanup.created,
    'Every local video Blob URL must be revoked exactly once, including shared split-source cleanup: '+JSON.stringify(urlCleanup));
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

  async function injectQuotaFailure(storageKey, label) {
    await page.evaluate(({storageKey,label}) => {
      const original = Storage.prototype.setItem;
      window.__haldoRestoreStorage = original;
      Storage.prototype.setItem = function (key, value) {
        if (key === storageKey) throw new DOMException('Injected ' + label + ' quota failure', 'QuotaExceededError');
        return original.call(this, key, value);
      };
    }, {storageKey,label});
  }
  async function restoreQuotaFailure() {
    await page.evaluate(() => {
      if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
      delete window.__haldoRestoreStorage;
    });
  }
  async function restoreRawStorage(key, raw) {
    await page.evaluate(({key,raw}) => {
      if (raw === null) localStorage.removeItem(key);
      else localStorage.setItem(key, raw);
    }, {key,raw});
  }

  async function injectStorageReadFailure(storageKey, label) {
    await page.evaluate(({storageKey,label}) => {
      const original = Storage.prototype.getItem;
      window.__haldoRestoreGetItem = original;
      Storage.prototype.getItem = function (key) {
        if (key === storageKey) {
          throw new DOMException('Injected ' + label + ' read failure', 'SecurityError');
        }
        return original.call(this, key);
      };
    }, {storageKey,label});
  }
  async function restoreStorageRead() {
    await page.evaluate(() => {
      if (window.__haldoRestoreGetItem) {
        Storage.prototype.getItem = window.__haldoRestoreGetItem;
      }
      delete window.__haldoRestoreGetItem;
    });
  }

  // NOTES — the editor must remain open with the user's text when quota is exhausted.
  await page.evaluate(() => window.HalDo.Notes.open());
  const notesRoot = page.locator('#nt-root');
  await notesRoot.waitFor({state:'visible'});
  await notesRoot.locator('#nt-new').click();
  await notesRoot.locator('#nt-title').fill('HalDo Storage Regression Note');
  await notesRoot.locator('#nt-body').fill('Dieser Text darf bei einem Schreibfehler nicht verschwinden.');
  const notesKey = 'haldo_haldo_notes_v1';
  const notesBefore = await page.evaluate(key => localStorage.getItem(key), notesKey);
  await injectQuotaFailure(notesKey,'Notes');
  await notesRoot.locator('#nt-save').click();
  const notesSaveError = notesRoot.locator('#nt-feedback');
  await notesSaveError.waitFor({state:'visible'});
  assert.match(await notesSaveError.innerText(),/Speichern fehlgeschlagen:/);
  assert.ok((await notesSaveError.innerText()).length > 24,'The inline error must explain why the note was not saved.');
  assert.equal(await notesRoot.locator('#nt-title').inputValue(),'HalDo Storage Regression Note');
  assert.equal(await notesRoot.locator('#nt-body').inputValue(),'Dieser Text darf bei einem Schreibfehler nicht verschwinden.');
  assert.equal(await page.evaluate(key => localStorage.getItem(key), notesKey),notesBefore);
  await restoreQuotaFailure();
  await notesRoot.locator('#nt-save').click();
  await notesRoot.getByText('HalDo Storage Regression Note',{exact:true}).waitFor();
  const notesStored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'[]'),notesKey);
  assert.ok(notesStored.some(note => note.title === 'HalDo Storage Regression Note'));
  await restoreRawStorage(notesKey,notesBefore);
  await notesRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await notesRoot.waitFor({state:'detached'});
  pass('Notes: Schreibfehler lassen den Entwurf sichtbar; nach erfolgreichem Retry wird die Notiz dauerhaft gespeichert.');

  // JOURNAL — private entries must not be discarded or reported as saved on quota failure.
  await page.evaluate(() => window.HalDo.Journal.open());
  const journalRoot = page.locator('.hjw-root').last();
  await journalRoot.waitFor({state:'visible'});
  await journalRoot.locator('[data-journal-new]').click();
  await journalRoot.locator('[data-journal-title]').fill('HalDo Journal Regression');
  await journalRoot.locator('[data-journal-content]').fill('Privater Testeintrag für den Speicherfehler.');
  const journalKey = 'haldo_haldo_journal_v1';
  const journalBefore = await page.evaluate(key => localStorage.getItem(key),journalKey);
  await injectQuotaFailure(journalKey,'Journal');
  await journalRoot.locator('[data-journal-form] button[type="submit"]').click();
  await page.locator('#toasts').getByText(/Journal-Eintrag konnte nicht gespeichert werden/).waitFor();
  assert.equal(await journalRoot.locator('[data-journal-title]').inputValue(),'HalDo Journal Regression');
  assert.equal(await journalRoot.locator('[data-journal-content]').inputValue(),'Privater Testeintrag für den Speicherfehler.');
  assert.equal(await page.evaluate(key => localStorage.getItem(key),journalKey),journalBefore);
  await restoreQuotaFailure();
  await journalRoot.locator('[data-journal-form] button[type="submit"]').click();
  await page.waitForFunction(({key,title}) => {
    try { return JSON.parse(localStorage.getItem(key)||'[]').some(entry=>entry.title===title); }
    catch (_) { return false; }
  },{key:journalKey,title:'HalDo Journal Regression'},{timeout:5000});
  await journalRoot.locator('[data-journal-select] strong').filter({hasText:'HalDo Journal Regression'}).waitFor();
  const journalStored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'[]'),journalKey);
  assert.ok(journalStored.some(entry => entry.title === 'HalDo Journal Regression'));
  await restoreRawStorage(journalKey,journalBefore);
  await journalRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await journalRoot.waitFor({state:'detached'});
  pass('Journal: ein privater Entwurf bleibt bei Quota-Fehlern erhalten und wird erst nach bestätigtem Schreiben übernommen.');

  // API KEYS — fail closed until account sessions and a server-side credential vault exist.
  const apiKey = 'haldo_haldo_api_keys_v1';
  const apiBefore = await page.evaluate(key => localStorage.getItem(key),apiKey);
  const legacyApiKeys = {
    openai:'HALDO_TEST_LEGACY_OPENAI_SECRET_DO_NOT_USE',
    deepgram:'HALDO_TEST_LEGACY_DEEPGRAM_SECRET_DO_NOT_USE'
  };
  await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:apiKey,value:legacyApiKeys});
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const apiRoot = page.locator('#ak-root');
  await apiRoot.waitFor({state:'visible'});
  const apiText = await apiRoot.innerText();
  assert.match(apiText,/sichere Konten- und Schlüsselverwaltung ist noch nicht aktiv/i);
  assert.match(apiText,/Noch nicht eingerichtet/);
  assert.match(apiText,/OpenAI/);
  assert.match(apiText,/Deepgram/);
  assert.match(apiText,/Kurdish TTS/);
  assert.match(apiText,/TTS-Key/);
  assert.match(apiText,/Kurdish STT/);
  assert.match(apiText,/STT-Key/);
  assert.match(apiText,/Sorani ist beim Professional Voice Clone nicht verfügbar/);
  assert.doesNotMatch(apiText,/HALDO_TEST_LEGACY_(?:OPENAI|DEEPGRAM)_SECRET_DO_NOT_USE/);
  assert.equal(await apiRoot.locator('[data-provider]').count(),0,'The API center must not expose provider key inputs.');
  assert.equal(await apiRoot.locator('[data-save]').count(),0,'The API center must not offer local provider-key saving.');
  assert.equal(await apiRoot.locator('#ak-export').count(),0,'Plaintext provider-key export must be absent.');
  assert.equal(await apiRoot.locator('[data-legacy-key-warning]').count(),1,'Legacy plaintext entries must be clearly disclosed.');
  assert.match(await apiRoot.locator('[data-legacy-key-warning]').innerText(),/widerruft keinen Schlüssel beim jeweiligen Anbieter/i);

  // Dismissing the confirmation must preserve the local legacy values.
  page.once('dialog',dialog=>dialog.dismiss());
  await apiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await apiRoot.locator('[data-legacy-key-warning]').count(),1,
    'Cancelling legacy-key cleanup must keep the warning visible.');
  assert.deepEqual(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey),
    legacyApiKeys,
    'Cancelling legacy-key cleanup must not modify stored values.'
  );

  // A failed storage write must not produce a false cleanup success.
  await injectQuotaFailure(apiKey,'legacy-key cleanup');
  page.once('dialog',dialog=>dialog.accept());
  await apiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await apiRoot.locator('[data-legacy-key-warning]').count(),1,
    'A failed storage write must keep the legacy warning visible.');
  assert.deepEqual(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey),
    legacyApiKeys,
    'A failed storage write must leave the original legacy values intact.'
  );
  assert.match(await page.locator('#toasts .toast').last().innerText(),
    /Lokaler Alt-Key-Eintrag konnte nicht entfernt werden/i);
  await restoreQuotaFailure();

  // Only a confirmed, successful write may clear the local copies.
  page.once('dialog',dialog=>dialog.accept());
  await apiRoot.locator('[data-remove-legacy-keys]').click();
  await apiRoot.locator('[data-legacy-key-clean]').waitFor();
  const clearedLegacyState = await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey);
  assert.deepEqual(clearedLegacyState,{});
  assert.doesNotMatch(await page.evaluate(key=>localStorage.getItem(key)||'',apiKey),/HALDO_TEST_LEGACY_/);
  assert.equal(await apiRoot.locator('[data-provider]').count(),0);
  await apiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await apiRoot.waitFor({state:'detached'});

  // Corrupt legacy JSON must not be reported as an empty/clean key store.
  const corruptLegacyValue = 'HALDO_TEST_CORRUPT_SECRET_DO_NOT_DISPLAY';
  await page.evaluate(({key,value})=>localStorage.setItem(key,value),{key:apiKey,value:corruptLegacyValue});
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const corruptApiRoot = page.locator('#ak-root');
  await corruptApiRoot.waitFor({state:'visible'});
  const corruptApiText = await corruptApiRoot.innerText();
  assert.match(corruptApiText,/API-Key-Speicher nicht verifizierbar/i);
  assert.doesNotMatch(corruptApiText,/Keine alten lokalen Provider-Key-Einträge gefunden/i);
  assert.doesNotMatch(corruptApiText,/HALDO_TEST_CORRUPT_SECRET_DO_NOT_DISPLAY/);
  assert.equal(await corruptApiRoot.locator('[data-legacy-key-warning]').count(),1,
    'Corrupt legacy content must be surfaced as an unverified warning.');
  page.once('dialog',dialog=>dialog.accept());
  await corruptApiRoot.locator('[data-remove-legacy-keys]').click();
  await corruptApiRoot.locator('[data-legacy-key-clean]').waitFor();
  assert.deepEqual(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey),
    {},
    'Confirmed overwrite must replace an unreadable legacy value without exposing it.'
  );
  await restoreRawStorage(apiKey,apiBefore);
  await corruptApiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await corruptApiRoot.waitFor({state:'detached'});

  // A browser-level storage read denial must never look like an empty/clean key store.
  await injectStorageReadFailure(apiKey,'legacy-key store');
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const blockedApiRoot = page.locator('#ak-root');
  await blockedApiRoot.waitFor({state:'visible'});
  const blockedApiText = await blockedApiRoot.innerText();
  assert.match(blockedApiText,/API-Key-Speicher nicht verifizierbar/i);
  assert.match(blockedApiText,/Browser-Speicher ließ sich nicht auslesen/i);
  assert.doesNotMatch(blockedApiText,/Keine alten lokalen Provider-Key-Einträge gefunden/i);
  assert.equal(await blockedApiRoot.locator('[data-legacy-key-warning]').count(),1);
  page.once('dialog',dialog=>dialog.dismiss());
  await blockedApiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await blockedApiRoot.locator('[data-legacy-key-warning]').count(),1,
    'Cancelling an unreadable-storage cleanup must retain the warning.');
  page.once('dialog',dialog=>dialog.accept());
  await blockedApiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await blockedApiRoot.locator('[data-legacy-key-warning]').count(),1,
    'The store remains unverified while reads are still blocked.');
  await restoreStorageRead();
  await blockedApiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await blockedApiRoot.waitFor({state:'detached'});
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const readableApiRoot = page.locator('#ak-root');
  await readableApiRoot.waitFor({state:'visible'});
  await readableApiRoot.locator('[data-legacy-key-clean]').waitFor();
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),apiKey),'{}',
    'After storage reads recover, the confirmed overwrite must be visible as an empty legacy store.');
  await restoreRawStorage(apiKey,apiBefore);
  await readableApiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await readableApiRoot.waitFor({state:'detached'});
  pass('API & Provider Center: no plaintext key form/export; cancelled/failed deletion preserves data; malformed and unreadable legacy storage is flagged and only overwritten after confirmation.');

  // CAMERA — simulate a local camera frame; failed photo writes must not play success or add a gallery item.
  await page.evaluate(() => {
    const mediaDevices = navigator.mediaDevices;
    window.__haldoCameraOriginalGetUserMedia = Object.getOwnPropertyDescriptor(mediaDevices,'getUserMedia');
    Object.defineProperty(mediaDevices,'getUserMedia',{
      configurable:true,
      value:async () => {
        const stream = new MediaStream();
        window.__haldoCameraMockReady = true;
        return stream;
      }
    });
    window.__haldoCameraVideoWidth = Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype,'videoWidth');
    window.__haldoCameraVideoHeight = Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype,'videoHeight');
    Object.defineProperty(HTMLVideoElement.prototype,'videoWidth',{configurable:true,get:()=>320});
    Object.defineProperty(HTMLVideoElement.prototype,'videoHeight',{configurable:true,get:()=>240});
    window.__haldoCameraDrawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(){};
    window.__haldoCameraToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function(){return 'data:image/jpeg;base64,AA==';};
  });
  const photosKey = 'haldo_photos_v1';
  const photosBefore = await page.evaluate(key => localStorage.getItem(key),photosKey);
  const photosBeforeCount = await page.evaluate(key => {
    try { const value=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(value)?value.length:0; }
    catch (_) { return 0; }
  },photosKey);
  await page.evaluate(() => window.HalDo.Camera.open());
  await page.locator('#cam-snap').waitFor({state:'visible'});
  await page.waitForFunction(() => window.__haldoCameraMockReady === true, null, {timeout:5000});
  // Let Camera.open() resume after its awaited getUserMedia() and bind the controls.
  await page.waitForTimeout(80);
  await injectQuotaFailure(photosKey,'Camera');
  await page.locator('#cam-snap').click();
  await page.locator('#toasts').getByText(/Foto konnte nicht gespeichert werden/).waitFor();
  assert.equal(await page.evaluate(key => localStorage.getItem(key),photosKey),photosBefore);
  await restoreQuotaFailure();
  await page.locator('#cam-snap').click();
  await page.waitForFunction(({key,count}) => {
    try { const value=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(value)&&value.length===count+1; }
    catch (_) { return false; }
  },{key:photosKey,count:photosBeforeCount},{timeout:5000});
  await restoreRawStorage(photosKey,photosBefore);
  await page.evaluate(() => {
    const mediaDevices=navigator.mediaDevices;
    if(window.__haldoCameraOriginalGetUserMedia)Object.defineProperty(mediaDevices,'getUserMedia',window.__haldoCameraOriginalGetUserMedia);
    else delete mediaDevices.getUserMedia;
    if(window.__haldoCameraVideoWidth)Object.defineProperty(HTMLVideoElement.prototype,'videoWidth',window.__haldoCameraVideoWidth);
    else delete HTMLVideoElement.prototype.videoWidth;
    if(window.__haldoCameraVideoHeight)Object.defineProperty(HTMLVideoElement.prototype,'videoHeight',window.__haldoCameraVideoHeight);
    else delete HTMLVideoElement.prototype.videoHeight;
    if(window.__haldoCameraDrawImage)CanvasRenderingContext2D.prototype.drawImage=window.__haldoCameraDrawImage;
    if(window.__haldoCameraToDataURL)HTMLCanvasElement.prototype.toDataURL=window.__haldoCameraToDataURL;
    delete window.__haldoCameraMockReady;
  });
  await page.locator('#cam-snap').evaluate(el => el.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await page.locator('#cam-snap').waitFor({state:'detached'});
  pass('Camera: ein Foto wird bei Speicherfehlern nicht als Erfolg behandelt; nach Retry wird es gespeichert.');

  // v165 library — keep the new-entry form intact until the browser confirms persistence.
  await page.evaluate(() => window.HalDo.bibliothek.open());
  const libraryRoot = page.locator('.win-pro').filter({has:page.locator('.h165-field')}).last();
  const libraryTitle = libraryRoot.locator('input[name="title"]');
  await libraryTitle.waitFor({state:'visible'});
  await libraryTitle.fill('HalDo Bibliothek Storage Regression');
  await libraryRoot.locator('input[name="author"]').fill('HalDo CI');
  await libraryRoot.locator('input[name="category"]').fill('Regression');
  const libraryKey = 'haldo_v165_bibliothek';
  const libraryBefore = await page.evaluate(key => localStorage.getItem(key),libraryKey);
  await injectQuotaFailure(libraryKey,'v165 Bibliothek');
  await libraryRoot.locator('form').first().evaluate(form => form.requestSubmit());
  await page.locator('#toasts').getByText(/^Eintrag konnte nicht gespeichert werden\./).waitFor();
  assert.equal(await libraryTitle.inputValue(),'HalDo Bibliothek Storage Regression');
  assert.equal(await page.evaluate(key => localStorage.getItem(key),libraryKey),libraryBefore);
  await restoreQuotaFailure();
  await libraryRoot.locator('form').first().locator('button').click();
  const libraryRetryDebug = await page.evaluate(key => {
    const raw = localStorage.getItem(key);
    let parsed = null;
    try { parsed = JSON.parse(raw || 'null'); } catch (_) {}
    return {raw, parsed, storedViaHalDo:window.HalDo.Store.get('v165_bibliothek',null)};
  },libraryKey);
  console.log('DEBUG v165 Bibliothek retry: ' + JSON.stringify(libraryRetryDebug));
  assert.ok(Array.isArray(libraryRetryDebug.parsed) &&
    libraryRetryDebug.parsed.some(item=>item.title==='HalDo Bibliothek Storage Regression'),
    'v165 Bibliothek retry did not persist the new entry: ' + JSON.stringify(libraryRetryDebug));
  await restoreRawStorage(libraryKey,libraryBefore);
  await libraryRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  pass('Bibliothek v165: Formularinhalt bleibt bei einem fehlgeschlagenen Schreibvorgang erhalten und kann nach Retry gespeichert werden.');

  // v166 household — verify a storage failure is visible and the unsaved form is not cleared.
  await page.evaluate(() => window.HalDo.haushalt.open());
  const householdRoot = page.locator('.win-pro').filter({has:page.locator('#h166-home-form')}).last();
  const householdTitle = householdRoot.locator('input[name="title"]');
  await householdTitle.waitFor({state:'visible'});
  await householdTitle.fill('HalDo Haushalt Storage Regression');
  const householdKey = 'haldo_haldo_v166_household';
  const householdBefore = await page.evaluate(key => localStorage.getItem(key),householdKey);
  await injectQuotaFailure(householdKey,'v166 Haushalt');
  await householdRoot.locator('#h166-home-form').evaluate(form => form.requestSubmit());
  await page.locator('#toasts').getByText(/Haushaltsaufgabe konnte nicht gespeichert werden/).waitFor();
  assert.equal(await householdTitle.inputValue(),'HalDo Haushalt Storage Regression');
  assert.equal(await page.evaluate(key => localStorage.getItem(key),householdKey),householdBefore);
  await restoreQuotaFailure();
  await householdRoot.locator('#h166-home-form').locator('button').click();
  const householdRetryDebug = await page.evaluate(key => {
    const raw = localStorage.getItem(key);
    let parsed = null;
    try { parsed = JSON.parse(raw || 'null'); } catch (_) {}
    return {raw, parsed, storedViaHalDo:window.HalDo.Store.get('haldo_v166_household',null)};
  },householdKey);
  console.log('DEBUG v166 household retry: ' + JSON.stringify(householdRetryDebug));
  assert.ok(Array.isArray(householdRetryDebug.parsed) &&
    householdRetryDebug.parsed.some(item=>item.title==='HalDo Haushalt Storage Regression'),
    'v166 household retry did not persist the new task: ' + JSON.stringify(householdRetryDebug));
  await restoreRawStorage(householdKey,householdBefore);
  await householdRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  pass('Haushaltsmanager v166: fehlgeschlagene Speicherungen werden angezeigt und die Aufgabe bleibt im Formular erhalten.');

  // Full local integration: real main shell -> browser adapter -> loopback Bridge
  // -> production ACE-Step adapter -> a controlled ACE-Step HTTP fixture ->
  // verified audio bytes -> IndexedDB -> project metadata and Arrangement.
  // This proves the integration contract only; the fixture does not run a model.
  await page.unrouteAll({behavior:'wait'});
  const integrationPageOrigin=new URL(page.url()).origin;
  const integrationApiKey='haldo-local-bridge-e2e-secret';
  const integrationPcmWav=createTestPcmWav(10,22050);
  const integrationMp3=execFileSync('ffmpeg',[
    '-hide_banner','-loglevel','error','-f','wav','-i','pipe:0',
    '-vn','-codec:a','libmp3lame','-b:a','96k','-f','mp3','pipe:1'
  ],{input:integrationPcmWav});
  assert.ok(Buffer.isBuffer(integrationMp3)&&integrationMp3.length>1024,
    'The local bridge E2E fixture must be a real encoded MP3 container.');
  assert.ok((integrationMp3.subarray(0,3).toString('ascii')==='ID3')||
    (integrationMp3[0]===0xff&&(integrationMp3[1]&0xe0)===0xe0),
    'The ACE-Step fixture must have a valid MP3 signature.');

  const aceIntegrationCalls={health:0,models:0,releases:[],queries:0,downloads:0,authorization:[]};
  const integrationTaskId='haldo-local-main-shell-task-001';
  let notifyAceQuerySeen=null;
  const aceQuerySeen=new Promise(resolve=>{notifyAceQuerySeen=resolve;});
  musicAceFixtureServer=http.createServer(async(request,response)=>{
    const url=new URL(request.url||'/', 'http://127.0.0.1');
    const authorized=request.headers.authorization==='Bearer '+integrationApiKey;
    aceIntegrationCalls.authorization.push({path:url.pathname,authorized:authorized});
    const sendJson=(value,status=200)=>{
      response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      response.end(JSON.stringify(value));
    };
    if(!authorized){
      sendJson({code:401,data:null,error:'unauthorized'},401);
      return;
    }
    if(request.method==='GET'&&url.pathname==='/health'){
      aceIntegrationCalls.health++;
      sendJson({code:200,data:{
        status:'ok',version:'haldo-e2e-fixture',
        models_initialized:true,loaded_model:'acestep-v15-turbo',
        llm_initialized:false,loaded_lm_model:null
      },error:null});
      return;
    }
    if(request.method==='GET'&&url.pathname==='/v1/models'){
      aceIntegrationCalls.models++;
      sendJson({code:200,data:{
        models:[{name:'acestep-v15-turbo',is_default:true,is_loaded:true}],
        default_model:'acestep-v15-turbo',
        lm_models:[],loaded_lm_model:null,llm_initialized:false
      },error:null});
      return;
    }
    if(request.method==='POST'&&url.pathname==='/release_task'){
      const chunks=[];
      for await(const chunk of request)chunks.push(chunk);
      const payload=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      aceIntegrationCalls.releases.push(payload);
      sendJson({code:200,data:{task_id:integrationTaskId,status:'queued'},error:null});
      return;
    }
    if(request.method==='POST'&&url.pathname==='/query_result'){
      const chunks=[];
      for await(const chunk of request)chunks.push(chunk);
      const query=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      aceIntegrationCalls.queries++;
      assert.deepEqual(query.task_id_list,[integrationTaskId],
        'The production ACE-Step adapter must poll the submitted provider task.');
      if(notifyAceQuerySeen){notifyAceQuerySeen();notifyAceQuerySeen=null;}
      await new Promise(resolve=>setTimeout(resolve,450));
      sendJson({code:200,data:[{
        task_id:integrationTaskId,status:1,
        result:JSON.stringify([{
          file:'/v1/audio?path=haldo-generated.mp3',
          status:1,
          metas:{duration:10,bpm:103,key_scale:'D minor'}
        }])
      }],error:null});
      return;
    }
    if(request.method==='GET'&&url.pathname==='/v1/audio'){
      aceIntegrationCalls.downloads++;
      response.writeHead(200,{
        'Content-Type':'audio/mpeg',
        'Content-Length':String(integrationMp3.length),
        'Cache-Control':'no-store'
      });
      response.end(integrationMp3);
      return;
    }
    sendJson({code:404,data:null,error:'not_found'},404);
  });
  await new Promise((resolve,reject)=>{
    musicAceFixtureServer.once('error',reject);
    musicAceFixtureServer.listen(0,'127.0.0.1',resolve);
  });
  const aceFixtureUrl='http://127.0.0.1:'+musicAceFixtureServer.address().port;
  musicLocalBridgeRuntime=createHalDoMusicBridgeServer({
    aceStepBaseUrl:aceFixtureUrl,
    aceStepApiKey:integrationApiKey,
    model:'acestep-v15-turbo',
    allowedOrigins:[integrationPageOrigin],
    pollMs:750,
    timeoutMs:30000
  });
  await new Promise((resolve,reject)=>{
    musicLocalBridgeRuntime.server.once('error',reject);
    musicLocalBridgeRuntime.server.listen(0,'127.0.0.1',resolve);
  });
  const localBridgeUrl='http://127.0.0.1:'+musicLocalBridgeRuntime.server.address().port;

  await page.evaluate(()=>window.HalDo.MusicStudio.open());
  const bridgeIntegrationRoot=page.locator('.hdms-root').last();
  await bridgeIntegrationRoot.waitFor({state:'visible'});
  await page.waitForFunction(root=>root&&root.getAttribute('data-hdms-ready')==='true',
    await bridgeIntegrationRoot.elementHandle(),{timeout:10000});
  await bridgeIntegrationRoot.locator('[data-tab="song"]').click();
  const actualBridgeConnection=bridgeIntegrationRoot.locator('[data-music-ai-connection]');
  await actualBridgeConnection.waitFor({state:'visible'});
  await actualBridgeConnection.locator('[data-music-ai-url]').fill(localBridgeUrl);
  await actualBridgeConnection.locator('[data-music-ai-check]').click();
  await page.waitForFunction(()=>{
    const service=window.HalDoServices&&window.HalDoServices.musicLocal;
    const status=service&&typeof service.getStatus==='function'?service.getStatus():null;
    return !!(status&&status.checked&&status.audioReady===true&&status.llmReady===false);
  },null,{timeout:15000});
  assert.equal(aceIntegrationCalls.health>0,true,'The browser healthcheck must reach the running local Bridge and ACE-Step fixture.');
  assert.equal(aceIntegrationCalls.models>0,true,'The Bridge must verify the loaded DiT model through /v1/models.');
  await bridgeIntegrationRoot.locator('[data-song-field="lyrics"]').fill('');
  await bridgeIntegrationRoot.locator('[data-song-field="prompt"]').fill('Eine Songidee ohne eigenen Liedtext benötigt das optionale 5Hz-Modell.');
  await bridgeIntegrationRoot.locator('[data-song-field="voice"]').selectOption('female');
  assert.equal(await bridgeIntegrationRoot.locator('#hdms-song-generate').isDisabled(),true,
    'A vocal sample without lyrics stays disabled because the optional 5Hz model is not initialized.');
  const bridgeIntegrationLyrics='[Strophe 1]\nDer Morgen klingt im hellen Licht.\n[Refrain]\nWir bauen Klang und Melodie.';
  await bridgeIntegrationRoot.locator('[data-song-field="prompt"]').fill('Ein melodischer deutschsprachiger Test-Popsong.');
  await bridgeIntegrationRoot.locator('[data-song-field="lyrics"]').fill(bridgeIntegrationLyrics);
  await bridgeIntegrationRoot.locator('[data-song-field="voice"]').selectOption('female');
  await bridgeIntegrationRoot.locator('[data-song-field="language"]').selectOption('de');
  const durationField=bridgeIntegrationRoot.locator('[data-song-field="duration"]');
  if(await durationField.count()){
    const validDuration=await durationField.locator('option').evaluateAll(options=>
      options.map(option=>option.value).find(value=>Number(value)>=30&&Number(value)<=600));
    if(validDuration)await durationField.selectOption(validDuration);
  }
  const bridgeIntegrationButton=bridgeIntegrationRoot.locator('#hdms-song-generate');
  assert.equal(await bridgeIntegrationButton.isDisabled(),false,
    'User-provided lyrics must use the ready DiT model without the optional 5Hz language model.');
  const projectBeforeBridgeIntegration=await page.evaluate(()=>{
    const project=window.HalDo.Store.get('music_studio_pro_v1');
    return {
      assetIds:(project&&project.audioAssets||[]).map(asset=>asset.id),
      clipIds:(project&&project.audioClips||[]).map(clip=>clip.id)
    };
  });
  const mediaCountBeforeBridgeIntegration=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try{
      return await new Promise((resolve,reject)=>{
        const request=db.transaction('assets','readonly').objectStore('assets').count();
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
    }finally{db.close();}
  });

  await bridgeIntegrationButton.click();
  await aceQuerySeen;
  const activeBridgeTask=await page.evaluate(()=>window.HalDo.LiveProductionWorld.getState('music'));
  assert.equal(activeBridgeTask.phase,'generating',
    'The shared production stage must remain generating while the actual Bridge/ACE-Step task is pending.');
  assert.equal(activeBridgeTask.taskType,'audio-generation');
  assert.equal(activeBridgeTask.providerId,'local-acestep-bridge');
  assert.ok(activeBridgeTask.taskId&&activeBridgeTask.taskId.startsWith('music-'));
  assert.equal(activeBridgeTask.progress,null,
    'The stage must not invent provider progress when ACE-Step has supplied no percentage.');

  await bridgeIntegrationRoot.locator('#hdms-status')
    .filter({hasText:'Generierter Song lokal gespeichert und in das Arrangement eingefügt.'})
    .waitFor({timeout:30000});
  const completedBridgeTask=await page.evaluate(()=>window.HalDo.LiveProductionWorld.getState('music'));
  assert.equal(completedBridgeTask.phase,'completed');
  assert.equal(completedBridgeTask.taskId,activeBridgeTask.taskId);
  assert.equal(completedBridgeTask.providerId,'local-acestep-bridge');
  assert.equal(completedBridgeTask.taskType,'audio-generation');
  assert.equal(completedBridgeTask.progress,null);

  const bridgeProjectResult=await page.evaluate(()=>{
    const project=window.HalDo.Store.get('music_studio_pro_v1');
    const assetId=project&&project.songDraft&&project.songDraft.lastGeneratedAudioAssetId;
    const asset=(project&&project.audioAssets||[]).find(item=>item.id===assetId);
    const clip=(project&&project.audioClips||[]).find(item=>item.assetId===assetId);
    return {
      assetId,
      asset:asset?{id:asset.id,name:asset.name,type:asset.type,size:asset.size,duration:asset.duration}:null,
      clip:clip?{id:clip.id,assetId:clip.assetId,bar:clip.bar}:null,
      assetIds:(project&&project.audioAssets||[]).map(item=>item.id),
      clipIds:(project&&project.audioClips||[]).map(item=>item.id),
      lastMode:project&&project.songDraft&&project.songDraft.lastMode
    };
  });
  assert.ok(bridgeProjectResult.assetId,'The finished Bridge result must have a project asset identity.');
  assert.ok(bridgeProjectResult.asset,'Decoded audio metadata must be persisted in the HalDo project.');
  assert.equal(bridgeProjectResult.asset.type,'audio/mpeg');
  assert.ok(bridgeProjectResult.asset.size>1024);
  assert.ok(bridgeProjectResult.asset.duration>=9.8&&bridgeProjectResult.asset.duration<=10.5,
    'The project duration must come from the decoded provider audio, not an invented progress value.');
  assert.ok(bridgeProjectResult.assetIds.includes(bridgeProjectResult.assetId));
  assert.ok(bridgeProjectResult.clip,'The generated audio must be inserted into the Arrangement.');
  assert.equal(bridgeProjectResult.clip.assetId,bridgeProjectResult.assetId);
  assert.equal(bridgeProjectResult.lastMode,'ai-audio');
  assert.equal(bridgeProjectResult.assetIds.length,projectBeforeBridgeIntegration.assetIds.length+1);
  assert.equal(bridgeProjectResult.clipIds.length,projectBeforeBridgeIntegration.clipIds.length+1);

  const persistedBridgeBlob=await page.evaluate(async assetId=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try{
      const record=await new Promise((resolve,reject)=>{
        const request=db.transaction('assets','readonly').objectStore('assets').get(assetId);
        request.onsuccess=()=>resolve(request.result||null);
        request.onerror=()=>reject(request.error);
      });
      return record?{
        id:record.id,name:record.name,type:record.type,size:record.size,
        dataBytes:record.data&&record.data.byteLength||0
      }:null;
    }finally{db.close();}
  },bridgeProjectResult.assetId);
  assert.ok(persistedBridgeBlob,'The actual Bridge audio bytes must be committed to IndexedDB.');
  assert.equal(persistedBridgeBlob.id,bridgeProjectResult.assetId);
  assert.equal(persistedBridgeBlob.type,'audio/mpeg');
  assert.ok(persistedBridgeBlob.dataBytes>1024);
  const mediaCountAfterBridgeIntegration=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try{
      return await new Promise((resolve,reject)=>{
        const request=db.transaction('assets','readonly').objectStore('assets').count();
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
    }finally{db.close();}
  });
  assert.equal(mediaCountAfterBridgeIntegration,mediaCountBeforeBridgeIntegration+1,
    'Exactly one completed Bridge output must add one durable IndexedDB media record.');

  assert.equal(aceIntegrationCalls.releases.length,1,'The browser request must reach the real local Bridge once.');
  assert.equal(aceIntegrationCalls.releases[0].audio_format,'mp3');
  assert.equal(aceIntegrationCalls.releases[0].vocal_language,'de');
  assert.equal(aceIntegrationCalls.releases[0].lyrics,bridgeIntegrationLyrics);
  assert.equal(aceIntegrationCalls.releases[0].model,'acestep-v15-turbo');
  assert.equal(aceIntegrationCalls.queries,1,'The real Bridge must poll the asynchronous ACE-Step task to completion.');
  assert.equal(aceIntegrationCalls.downloads,1,'The real Bridge must download the provider audio only after task completion.');
  assert.ok(aceIntegrationCalls.authorization.length>=5);
  assert.ok(aceIntegrationCalls.authorization.every(item=>item.authorized),
    'ACE-Step credentials must stay server-side and accompany only Bridge-to-provider requests.');
  // Successful import intentionally returns the editor to Arrangement. Reopen
  // Song Studio before reading its connection panel; inactive-tab controls are
  // not mounted in the real main-shell DOM.
  await bridgeIntegrationRoot.locator('[data-tab="song"]').click();
  await actualBridgeConnection.waitFor({state:'visible'});
  const bridgeUiText=await actualBridgeConnection.innerText();
  assert.doesNotMatch(bridgeUiText,new RegExp(integrationApiKey),
    'Provider credentials must never be shown in the browser UI.');
  assert.equal(await page.evaluate(secret=>document.body.innerText.includes(secret),integrationApiKey),false,
    'Provider credentials must not leak into the main-shell DOM.');
  pass('Lokale Haupt-Shell → echte Loopback-Bridge → ACE-Step-Provider-Adapter: Healthcheck, geschützter Task, Polling und MP3-Download sind verbunden.');
  pass('Music Studio: Provider-MP3 wird decodiert, als genau ein IndexedDB-Blob gespeichert und als Audio-Clip im Projekt-Arrangement übernommen.');
  pass('Live Production World: derselbe lokale Bridge-Auftrag durchläuft generating → completed; unbekannter Fortschritt bleibt null.');

  assert.deepEqual(pageErrors,[], 'Ungefangene Browserfehler in der echten HalDo-Haupt-Shell: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler während der Speicher-, Fenster-, Audio-, Video- und Jarvis-Regressionen.');
  console.log('RESULT ' + checks.length + '/' + checks.length + ' echte HalDo-Haupt-Shell-Integrationschecks bestanden.');
} finally {
  if (browser) await browser.close();
  if (musicLocalBridgeRuntime&&musicLocalBridgeRuntime.server.listening) await new Promise(resolve=>musicLocalBridgeRuntime.server.close(resolve));
  if (musicAceFixtureServer&&musicAceFixtureServer.listening) await new Promise(resolve=>musicAceFixtureServer.close(resolve));
  if (videoFixtureDir) await fs.rm(videoFixtureDir,{recursive:true,force:true});
  await new Promise(resolve => server.close(resolve));
}

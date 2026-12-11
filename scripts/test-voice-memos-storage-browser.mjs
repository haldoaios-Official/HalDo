import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const KEY='haldo_voicememos_v1';
const STORAGE_KEY='haldo_'+KEY;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const file=path.resolve(ROOT,'.'+pathname);
    if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{return res.writeHead(404).end();}
});

let browser;
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.VoiceMemos&&typeof window.HalDo.VoiceMemos.open==='function',null,{timeout:30000});

  const welcome=page.locator('#haldo-v161-welcome .h161-button');
  await welcome.waitFor({state:'visible',timeout:10000});
  await welcome.click();
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});

  await page.evaluate(({storageKey})=>{
    const legacy={data:'data:audio/webm;base64,'+btoa('LEGACY_VOICE_MEMO_BYTES'),dur:2,ts:1700000000000};
    localStorage.setItem(storageKey,JSON.stringify([legacy]));
    window.__vmTracks=[];
    window.__vmDenyNext=false;
    const makeTrack=()=>{
      const track={stopped:false,stop(){this.stopped=true;}};
      window.__vmTracks.push(track);
      return track;
    };
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
      async getUserMedia(){
        if(window.__vmDenyNext){window.__vmDenyNext=false;throw new Error('Synthetic permission denied');}
        const track=makeTrack();
        return {getTracks:()=>[track]};
      }
    }});
    class FakeMediaRecorder{
      constructor(stream){this.stream=stream;this.state='inactive';this.mimeType='audio/webm';this.ondataavailable=null;this.onstop=null;this.onerror=null;}
      start(){this.state='recording';}
      stop(){
        if(this.state!=='recording')throw new Error('Recorder was not active');
        this.state='inactive';
        Promise.resolve().then(()=>{
          if(this.ondataavailable)this.ondataavailable({data:new Blob(['HALDO_TEST_AUDIO_BYTES'],{type:'audio/webm'})});
          if(this.onstop)this.onstop();
        });
      }
    }
    Object.defineProperty(window,'MediaRecorder',{configurable:true,writable:true,value:FakeMediaRecorder});
  },{storageKey:STORAGE_KEY});

  await page.evaluate(()=>window.HalDo.VoiceMemos.open());
  const root=page.locator('[data-vm-root]').last();
  await root.waitFor({state:'visible',timeout:15000});
  assert.equal(await root.locator('[data-vm-play]').count(),1,'Legacy Base64 memo must remain readable.');
  assert.match(await root.innerText(),/lokal im Browser-Profil/,'The storage boundary must be visible.');
  assert.match(await root.innerText(),/nicht als verschlüsselt ausgewiesen/,'Voice Memos must not claim encryption.');

  const windowId=await root.evaluate(element=>element.closest('.win-pro, .window, .window-pro')?.id);
  const baseline=await page.evaluate(key=>localStorage.getItem(key),STORAGE_KEY);
  await page.evaluate(storageKey=>{
    window.__vmOriginalSetItem=Storage.prototype.setItem;
    window.__vmWriteAttempted=false;
    Storage.prototype.setItem=function(name,value){
      if(name===storageKey){window.__vmWriteAttempted=true;throw new DOMException('Synthetic quota failure','QuotaExceededError');}
      return window.__vmOriginalSetItem.call(this,name,value);
    };
  },STORAGE_KEY);

  await root.locator('[data-vm-record]').click();
  await page.waitForFunction(()=>document.querySelector('[data-vm-root] [data-vm-record]')?.textContent.includes('Aufnahme stoppen'),null,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.__vmTracks.length),1,'Microphone stream should be opened once.');
  await root.locator('[data-vm-record]').click();
  await page.waitForFunction(()=>document.querySelector('[data-vm-root] [data-vm-status]')?.textContent.includes('Speichern fehlgeschlagen'),null,{timeout:10000});
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),STORAGE_KEY),baseline,'A failed quota write must not replace the legacy memo list.');
  assert.equal(await root.locator('[data-vm-retry]').count(),1,'Failed recordings must remain available for retry.');
  assert.equal(await page.evaluate(()=>window.__vmTracks[0].stopped),true,'Microphone tracks must stop after recording finalization.');

  await page.locator('#'+windowId+' .wc-close, #'+windowId+' [data-act="close"]').click();
  assert.equal(await page.locator('#'+windowId).count(),1,'Window close must be blocked while an unsaved recording is pending.');
  assert.match(await root.locator('[data-vm-status]').innerText(),/nicht gespeicherte Aufnahme zuerst speichern/);

  const [pendingDownload]=await Promise.all([
    page.waitForEvent('download'),
    root.locator('[data-vm-download]').click()
  ]);
  assert.match(pendingDownload.suggestedFilename(),/^haldo-voice-memo-\d+\.webm$/);
  const downloadStream=await pendingDownload.createReadStream();
  const downloadChunks=[];
  for await (const chunk of downloadStream) downloadChunks.push(chunk);
  assert.equal(Buffer.concat(downloadChunks).toString(),'HALDO_TEST_AUDIO_BYTES',
    'The download recovery action must preserve the exact unsaved audio bytes.');

  await page.evaluate(()=>{
    if(window.__vmOriginalSetItem)Storage.prototype.setItem=window.__vmOriginalSetItem;
    delete window.__vmOriginalSetItem;
  });
  await root.locator('[data-vm-retry]').click();
  await page.waitForFunction(key=>{
    const records=JSON.parse(localStorage.getItem(key)||'[]');
    return records.length===2&&records[0].data&&records[0].dur>=0&&records[0].ts>0;
  },STORAGE_KEY,{timeout:10000});
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORAGE_KEY);
  assert.deepEqual(Object.keys(saved[0]).sort(),['data','dur','ts'],'The legacy {data,dur,ts} schema must remain unchanged.');
  assert.equal(atob(saved[0].data.split(',')[1]),'HALDO_TEST_AUDIO_BYTES','Saved Base64 audio must preserve the exact recording bytes.');
  assert.match(await root.locator('[data-vm-status]').innerText(),/Aufnahme lokal gespeichert/);

  await page.evaluate(storageKey=>{
    window.__vmOriginalSetItem=Storage.prototype.setItem;
    window.__vmWriteAttempted=false;
    Storage.prototype.setItem=function(name,value){
      if(name===storageKey){window.__vmWriteAttempted=true;throw new DOMException('Synthetic quota failure','QuotaExceededError');}
      return window.__vmOriginalSetItem.call(this,name,value);
    };
  },STORAGE_KEY);
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-vm-delete="0"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-vm-root] [data-vm-status]')?.textContent.includes('Löschen fehlgeschlagen'),null,{timeout:5000});
  assert.equal((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORAGE_KEY)).length,2,'Failed delete must preserve the stored memo.');
  assert.equal(await root.locator('[data-vm-delete]').count(),2,'Failed delete must preserve the visible memo list.');

  await page.evaluate(()=>{
    if(window.__vmOriginalSetItem)Storage.prototype.setItem=window.__vmOriginalSetItem;
    delete window.__vmOriginalSetItem;
  });
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-vm-delete="0"]').click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'[]').length===1,STORAGE_KEY,{timeout:5000});
  assert.match(await root.locator('[data-vm-status]').innerText(),/Memo gelöscht/);

  await page.evaluate(()=>{window.__vmDenyNext=true;});
  await root.locator('[data-vm-record]').click();
  await page.waitForFunction(()=>document.querySelector('[data-vm-root] [data-vm-status]')?.textContent.includes('Synthetic permission denied'),null,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.__vmTracks.length),1,'A denied microphone request must not leak a track.');

  await page.locator('#'+windowId+' .wc-close, #'+windowId+' [data-act="close"]').click();
  await page.locator('#'+windowId).waitFor({state:'detached',timeout:5000});
  assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));

  console.log('PASS Existing legacy Base64 memo is rendered and its schema remains compatible.');
  console.log('PASS Local-only / not-encrypted storage boundary is visible.');
  console.log('PASS A failed recording write preserves the previous stored memos and exposes retry/download/discard recovery.');
  console.log('PASS Close is blocked while an unsaved recording is pending.');
  console.log('PASS Retry saves the exact recorded bytes in the original {data,dur,ts} schema.');
  console.log('PASS Microphone tracks stop after recording finalization.');
  console.log('PASS A failed delete leaves the persisted and visible memo unchanged; retry deletes it.');
  console.log('PASS A denied microphone request is reported without leaking tracks.');
  console.log('PASS No uncaught browser page errors.');
  console.log('HalDo Voice Memos Chromium storage/recovery: all checks passed (8 scenarios).');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

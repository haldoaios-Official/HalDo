import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {createReadStream} from 'node:fs';
import {chromium} from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    if(pathname==='/index.html'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      res.end('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
      return;
    }
    const file=path.resolve(ROOT,'.'+pathname);
    if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
    const stat=await fs.stat(file);
    if(!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD'){res.end();return;}
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
});
let browser;
const checks=[];
const errors=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port,origin='http://127.0.0.1:'+port;
  browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:900}});
  await context.grantPermissions(['microphone'],{origin});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
    const store=new Map();
    window.__haldoTestStore=store;
    window.__haldoTestWindows=[];
    window.__haldoMicStoppedTracks=0;
    if(window.MediaStreamTrack){
      const originalStop=MediaStreamTrack.prototype.stop;
      MediaStreamTrack.prototype.stop=function(){window.__haldoMicStoppedTracks++;return originalStop.call(this);};
    }
    window.HalDo={
      Store:{
        get(key,fallback){return store.has(key)?structuredClone(store.get(key)):fallback;},
        set(key,value){store.set(key,structuredClone(value));return true;}
      },
      Win:{
        open(title,html){
          const win=document.createElement('section');win.className='window';win.setAttribute('aria-label',title);win.innerHTML=html;document.body.appendChild(win);window.__haldoTestWindows.push(win);return win;
        }
      },
      Toast:{show(){}},
      Registry:{featured:[]}
    };
  });
  const html=await fs.readFile(path.join(ROOT,'index.html'),'utf8');
  assert.equal(html.split('music-studio-pro.js').length-1,1,'Main shell must load exactly one canonical Music Studio runtime.');
  await page.addScriptTag({url:origin+'/HalDo/apps/music-studio-pro/music-studio-pro.js'});
  assert.equal(await page.evaluate(()=>typeof HalDo.MusicStudio?.open),'function');
  assert.equal(await page.evaluate(()=>HalDo['music-studio']===HalDo.MusicStudio),true);
  await page.evaluate(()=>HalDo.MusicStudio.open());
  const root=page.locator('.hdms-root').last();
  await root.waitFor({state:'visible'});
  await root.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await root.locator('[data-tab="audio"]').click();
  await root.locator('#hdms-record-start').waitFor({state:'visible'});
  assert.equal(await root.locator('#hdms-record-stop').isDisabled(),true);
  pass('Mikrofonaufnahme ist in der einzigen kanonischen Musikstudio-App im Audio-Bereich erreichbar.');
  await root.locator('#hdms-record-start').click();
  await root.locator('#hdms-record-state').filter({hasText:'Aufnahme läuft'}).waitFor({timeout:15000});
  await page.waitForTimeout(1400);
  await root.locator('#hdms-record-stop').click();
  await root.locator('#hdms-record-state').filter({hasText:'Mikrofonaufnahme gespeichert:'}).waitFor({timeout:30000});
  const asset=await page.evaluate(()=>{
    const saved=HalDo.Store.get('music_studio_pro_v1',{});
    return (saved.audioAssets||[]).find(item=>/^HalDo-Mikrofon-/.test(item.name));
  });
  assert.ok(asset,'The recording must appear as an ordinary project audio asset.');
  assert.ok(asset.size>44,'Recorded audio must contain bytes.');
  assert.ok(asset.duration>0.25,'Recorded audio must have a positive decoded duration.');
  const binary=await page.evaluate(id=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('haldo_music_media_v1',1);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,request=db.transaction(['assets'],'readonly').objectStore('assets').get(id);
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const record=request.result;
        resolve(record?{name:record.name,size:record.size,bytes:record.data&&record.data.byteLength,duration:record.duration,type:record.type}:null);
        db.close();
      };
    };
  }),asset.id);
  assert.ok(binary,'The microphone bytes must be persisted in IndexedDB.');
  assert.equal(binary.name,asset.name);
  assert.equal(binary.size,binary.bytes);
  assert.ok(binary.duration>0);
  assert.match(binary.type,/^audio\//);
  pass('Echte Chromium-Mikrofonaufnahme wurde decodiert, in IndexedDB gespeichert und als Audio-Asset ins Projekt übernommen.');
  const beforeCancel=(await page.evaluate(()=>HalDo.Store.get('music_studio_pro_v1',{}).audioAssets||[])).length;
  await root.locator('#hdms-record-start').click();
  await root.locator('#hdms-record-state').filter({hasText:'Aufnahme läuft'}).waitFor({timeout:15000});
  await page.waitForTimeout(600);
  await root.locator('#hdms-record-cancel').click();
  await root.locator('#hdms-record-state').filter({hasText:'Aufnahme verworfen'}).waitFor({timeout:15000});
  const afterCancel=(await page.evaluate(()=>HalDo.Store.get('music_studio_pro_v1',{}).audioAssets||[])).length;
  assert.equal(afterCancel,beforeCancel,'Cancelled recording must not add an audio asset.');
  pass('Aufnahme abbrechen verwirft den Take ohne Änderung am gespeicherten Projekt.');
  const stoppedBeforeClose=await page.evaluate(()=>window.__haldoMicStoppedTracks);
  await root.locator('#hdms-record-start').click();
  await root.locator('#hdms-record-state').filter({hasText:'Aufnahme läuft'}).waitFor({timeout:15000});
  await page.evaluate(()=>window.__haldoTestWindows[0].remove());
  await root.waitFor({state:'detached'});
  await page.waitForFunction(before=>window.__haldoMicStoppedTracks>before,stoppedBeforeClose,{timeout:15000});
  const afterClose=(await page.evaluate(()=>HalDo.Store.get('music_studio_pro_v1',{}).audioAssets||[])).length;
  assert.equal(afterClose,beforeCancel,'Closing the window during capture must discard rather than import the unfinished take.');
  pass('Schließen des Musikstudio-Fensters beendet den Mikrofonstream, gibt die Hardware frei und verwirft den unfertigen Take.');
  assert.deepEqual(errors,[],'Unexpected browser runtime errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Fehler im Aufnahme-, Abbruch- oder Cleanup-Ablauf.');
  console.log('RESULT '+checks.length+'/'+checks.length+' microphone-recording Chromium checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

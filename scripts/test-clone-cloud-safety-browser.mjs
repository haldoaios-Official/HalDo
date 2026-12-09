import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const PAGE=path.join(ROOT,'haldo-clone.html');
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname);
    if(pathname!=='/haldo-clone.html'){res.writeHead(404).end();return;}
    const stat=await fs.stat(PAGE);
    if(!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(PAGE).pipe(res);
  }catch{res.writeHead(404).end();}
});

let browser;
const errors=[];
const cloudRequests=[];
const photoFixture='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/YQAAAABJRU5ErkJggg==';
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
    if(/jsonbin\.io/i.test(request.url()))cloudRequests.push(request.url());
  });
  await page.addInitScript(()=>{
    if(sessionStorage.getItem('haldo_clone_ci_seeded')==='1')return;
    sessionStorage.setItem('haldo_clone_ci_seeded','1');
    localStorage.setItem('haldo_v61',JSON.stringify({
      cloneName:'CI Local HalDo',
      groqKey:'LEGACY_GROQ_SECRET_TEST',
      elKey:'LEGACY_ELEVENLABS_SECRET_TEST',
      chatHistory:[{role:'user',text:'Lokaler Alt-Chat bleibt erhalten',ts:1700000000000}],
      voiceProfiles:[],
      quickReplies:[]
    }));
    localStorage.setItem('haldo_v61_bin','obsolete-remote-bin');
  });
  await page.goto('http://127.0.0.1:'+address.port+'/haldo-clone.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#cloudText')?.textContent.includes('Lokal · Sync aus'),null,{timeout:10000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_v61_bin')),null,
    'The obsolete remote-bin pointer must be removed at startup.');
  assert.match(await page.locator('#chatLog').innerText(),/Lokaler Alt-Chat bleibt erhalten/,
    'Previously stored chat messages must still render.');
  const sanitizedLegacyState=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_v61')||'{}'));
  assert.equal(Object.prototype.hasOwnProperty.call(sanitizedLegacyState,'groqKey'),false,
    'Legacy Groq key data must be removed immediately on startup.');
  assert.equal(Object.prototype.hasOwnProperty.call(sanitizedLegacyState,'elKey'),false,
    'Legacy ElevenLabs key data must be removed immediately on startup.');
  assert.equal(await page.locator('#groqInput').inputValue(),'','Legacy Groq credentials must not be restored into the UI.');
  assert.equal(await page.locator('#elInput').inputValue(),'','Legacy ElevenLabs credentials must not be restored into the UI.');
  console.log('PASS Clone starts in local-only mode, preserves chat, and removes legacy stored API keys.');

  await page.locator('#chatInput').fill('Neuer lokaler CI-Chat');
  await page.locator('#sendBtn').click();
  await page.waitForFunction(()=>{
    const state=JSON.parse(localStorage.getItem('haldo_v61')||'{}');
    return Array.isArray(state.chatHistory)&&state.chatHistory.some(item=>item.text==='Neuer lokaler CI-Chat');
  },null,{timeout:10000});
  await page.locator('.tab[data-pane="pKeys"]').click();
  await page.locator('#groqInput').fill('SESSION_GROQ_SECRET_TEST');
  await page.locator('#elInput').fill('SESSION_ELEVENLABS_SECRET_TEST');
  await page.locator('#saveAll').click();
  const sanitizedAfterSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_v61')||'{}'));
  assert.equal(Object.prototype.hasOwnProperty.call(sanitizedAfterSave,'groqKey'),false,
    'Groq credentials must never be serialized into local settings.');
  assert.equal(Object.prototype.hasOwnProperty.call(sanitizedAfterSave,'elKey'),false,
    'ElevenLabs credentials must never be serialized into local settings.');
  assert.doesNotMatch(JSON.stringify(sanitizedAfterSave),/SESSION_(?:GROQ|ELEVENLABS)_SECRET_TEST/,
    'Session test keys must not occur in the persisted settings JSON.');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#cloudText')?.textContent.includes('Lokal · Sync aus'),null,{timeout:10000});
  assert.match(await page.locator('#chatLog').innerText(),/Neuer lokaler CI-Chat/,
    'A newly entered message must persist locally across a fresh page load.');
  assert.equal(await page.locator('#groqInput').inputValue(),'',
    'Session-only Groq key must not be restored after reload.');
  assert.equal(await page.locator('#elInput').inputValue(),'',
    'Session-only ElevenLabs key must not be restored after reload.');
  const reloadedState=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_v61')||'{}'));
  assert.equal(Object.prototype.hasOwnProperty.call(reloadedState,'groqKey'),false);
  assert.equal(Object.prototype.hasOwnProperty.call(reloadedState,'elKey'),false);
  console.log('PASS Provider API keys are session-only and absent from localStorage after save and reload.');
  console.log('PASS New chat messages persist locally across reload without remote synchronization.');

  await page.evaluate(async data=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_v61_db',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    if(!db.objectStoreNames.contains('photos'))throw new Error('Legacy photo object store is missing.');
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('photos','readwrite');
      transaction.objectStore('photos').put({id:'avatar',data});
      transaction.oncomplete=resolve;
      transaction.onerror=()=>reject(transaction.error);
      transaction.onabort=()=>reject(transaction.error||new Error('Photo fixture transaction aborted.'));
    });
    db.close();
  },photoFixture);
  await page.reload({waitUntil:'domcontentloaded'});
  const storedPhoto=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('haldo_v61_db',1);
    request.onsuccess=()=>{
      const db=request.result;
      const transaction=db.transaction('photos','readonly');
      const get=transaction.objectStore('photos').get('avatar');
      get.onsuccess=()=>{resolve(get.result?.data||null);db.close();};
      get.onerror=()=>{reject(get.error);db.close();};
    };
    request.onerror=()=>reject(request.error);
  }));
  assert.equal(storedPhoto,photoFixture,'The local IndexedDB avatar photo record must remain intact.');
  console.log('PASS Local IndexedDB avatar photo is retained.');

  for (const fixture of [
    {name:'landscape',width:320,height:160,ratio:2},
    {name:'portrait',width:160,height:320,ratio:0.5}
  ]) {
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+fixture.width+'" height="'+fixture.height+'" viewBox="0 0 '+fixture.width+' '+fixture.height+'"><rect width="100%" height="100%" fill="#123456"/></svg>';
    const data='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    await page.evaluate(async data=>{
      const db=await new Promise((resolve,reject)=>{
        const request=indexedDB.open('haldo_v61_db',1);
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
      await new Promise((resolve,reject)=>{
        const transaction=db.transaction('photos','readwrite');
        transaction.objectStore('photos').put({id:'avatar',data});
        transaction.oncomplete=resolve;
        transaction.onerror=()=>reject(transaction.error);
        transaction.onabort=()=>reject(transaction.error||new Error('Avatar aspect-ratio fixture transaction aborted.'));
      });
      db.close();
    },data);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(expectedRatio=>{
      const canvas=document.querySelector('#avatar-canvas');
      if(!canvas)return false;
      const width=parseFloat(canvas.style.width||'0');
      const height=parseFloat(canvas.style.height||'0');
      return width>0&&height>0&&Math.abs(width/height-expectedRatio)<0.01;
    },fixture.ratio,{timeout:10000});
    const dimensions=await page.locator('#avatar-canvas').evaluate(canvas=>({
      cssWidth:parseFloat(canvas.style.width),
      cssHeight:parseFloat(canvas.style.height),
      bitmapWidth:canvas.width,
      bitmapHeight:canvas.height
    }));
    assert.ok(Math.abs(dimensions.cssWidth/dimensions.cssHeight-fixture.ratio)<0.01,
      fixture.name+' avatar must keep its intrinsic CSS aspect ratio.');
    assert.ok(Math.abs(dimensions.bitmapWidth/dimensions.bitmapHeight-fixture.ratio)<0.01,
      fixture.name+' avatar canvas backing store must keep the same aspect ratio.');
  }
  console.log('PASS Landscape and portrait avatar photos preserve their intrinsic proportions.');

  assert.deepEqual(cloudRequests,[],'No JSONBin request may be issued during startup, chat save, or reload.');
  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  console.log('PASS No JSONBin requests or uncaught page errors.');
  console.log('HalDo Clone Chromium: 4/4 checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

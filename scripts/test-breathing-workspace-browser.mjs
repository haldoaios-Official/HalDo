import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp'};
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
const checks=[];
const errors=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  try{await welcome.waitFor({state:'visible',timeout:8000});}
  catch{return;}
  const button=welcome.locator('.h161-button');
  await button.waitFor({state:'visible',timeout:5000});
  await button.click();
  await welcome.waitFor({state:'detached',timeout:10000});
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext();
  const page=await context.newPage({viewport:{width:1440,height:960}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Breathing&&window.HalDo.Breathing.getStatus&&window.HalDo.Breathing.getStatus().implementation==='multi-pattern'),null,{timeout:30000});
  const contract=await page.evaluate(()=>({
    registry:window.HalDo.Registry.featured.filter(x=>x.id==='breathing').length,
    dispatcher:window.HalDo.SystemV157.routes().includes('breathing'),
    handler:typeof window.HalDo.Breathing.open==='function',
    sharedMentalHealth:typeof window.HalDo.MentalHealth.open==='function',
    patterns:window.HalDo.Breathing.getStatus().patterns
  }));
  assert.deepEqual(contract,{registry:1,dispatcher:true,handler:true,sharedMentalHealth:true,patterns:['calm','box','fourSevenEight']});
  pass('Existing breathing Registry ID and dispatcher route are retained; only one runtime identity uses the richer handler.');
  await dismissWelcome(page);
  const appWelcomePolicy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  await page.evaluate(()=>window.HalDo.Launch({id:'breathing'}));
  if(appWelcomePolicy!=='os-startup-only'){
    await page.waitForFunction(()=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId==='breathing';
    },null,{timeout:10000});
    await page.locator('#haldo-v161-welcome .h161-button').click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  let root=page.locator('[data-breathing-root]').last();
  await root.waitFor({state:'visible',timeout:10000});
  if(appWelcomePolicy==='os-startup-only'){
    assert.equal(await page.locator('#haldo-v161-welcome[data-haldo-app-welcome="true"]').count(),0,
      'Launching the breathing app after OS startup must open the workspace directly.');
  }
  await root.waitFor({state:'visible',timeout:10000});
  const rootId=await root.getAttribute('id');
  await page.waitForFunction(id=>document.getElementById(id)?.dataset.breathingReady==='true',rootId,{timeout:5000});
  assert.equal(await root.locator('.hbreath').getByText('4-7-8 Atemübung',{exact:true}).count(),1);
  pass('The actual HalDo launcher opens the upgraded breathing workspace under its original product identity.');

  const pattern=root.locator('[data-breathing-pattern]');
  const rounds=root.locator('[data-breathing-cycles]');
  await pattern.selectOption('box');
  await rounds.selectOption('2');
  const prefs=await page.evaluate(()=>window.HalDo.Store.get('haldo_breathing_preferences_v2',null));
  assert.deepEqual(prefs,{pattern:'box',cycles:2});
  pass('Box breathing and round count are stored in the shared local HalDo Store.');

  await root.locator('#mh-start').click();
  await page.waitForFunction(id=>{
    const el=document.getElementById(id);
    return el?.dataset.state==='running'&&el.querySelector('#mh-phase')?.textContent==='Einatmen'&&el.querySelector('#mh-timer')?.textContent==='4';
  },await root.getAttribute('id'),{timeout:3000});
  const timerBefore=await root.locator('#mh-timer').innerText();
  await root.locator('[data-breathing-pause]').click();
  assert.equal(await root.getAttribute('data-state'),'paused');
  await page.waitForTimeout(500);
  assert.equal(await root.locator('#mh-timer').innerText(),timerBefore,'Paused breathing timer must not advance.');
  await root.locator('[data-breathing-pause]').click();
  assert.equal(await root.getAttribute('data-state'),'running');
  await root.locator('#mh-start').click();
  assert.equal(await root.locator('#mh-phase').innerText(),'Bereit');
  assert.equal(await root.locator('#mh-timer').innerText(),'--');
  pass('Box session starts, pauses without time drift, resumes, and stops without falsely recording completion.');

  await pattern.selectOption('calm');
  await rounds.selectOption('1');
  await root.locator('#mh-start').click();
  await page.waitForFunction(id=>{
    const el=document.getElementById(id);
    return el?.dataset.state==='ready'&&el.dataset.sessionCount==='1';
  },await root.getAttribute('id'),{timeout:16000});
  assert.equal(await page.evaluate(()=>window.HalDo.Store.get('haldo_breathing_sessions_v2',[]).length),1);
  assert.match(await root.locator('[data-breathing-history]').innerText(),/Ruhige Atmung/);
  pass('A completed two-phase breathing session is saved to the local history.');

  const mobile=await root.evaluate(el=>{
    const layout=el.querySelector('.hbreath');
    return {clientWidth:layout.clientWidth,scrollWidth:layout.scrollWidth,windowWidth:window.innerWidth};
  });
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Breathing workspace must not overflow its own width: '+JSON.stringify(mobile));
  await page.setViewportSize({width:390,height:844});
  const mobile390=await root.evaluate(el=>{
    const layout=el.querySelector('.hbreath');
    return {clientWidth:layout.clientWidth,scrollWidth:layout.scrollWidth,rootWidth:el.getBoundingClientRect().width};
  });
  assert.ok(mobile390.scrollWidth<=mobile390.clientWidth+1,'390px breathing layout overflow: '+JSON.stringify(mobile390));
  pass('Breathing controls and history remain inside the available workspace at 390 px.');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Breathing&&window.HalDo.Breathing.getStatus),null,{timeout:30000});
  // The one-time OS startup Welcome owns the overlay first after a reload.
  // Complete it before requesting a fresh app-specific Welcome; otherwise
  // H.Launch correctly leaves the app closed and the test would mistake that
  // intentional startup priority for a broken persistence/reopen route.
  await dismissWelcome(page);
  await page.evaluate(()=>window.HalDo.Launch({id:'breathing'}));
  if(appWelcomePolicy!=='os-startup-only'){
    await page.waitForFunction(()=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId==='breathing';
    },null,{timeout:10000});
    assert.equal(await page.locator('[data-breathing-root]').count(),0,
      'The relaunched breathing workspace must remain closed until its legacy app Welcome is confirmed.');
    await page.locator('#haldo-v161-welcome .h161-button').click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  root=page.locator('[data-breathing-root]').last();
  await root.waitFor({state:'visible',timeout:10000});
  if(appWelcomePolicy==='os-startup-only'){
    assert.equal(await page.locator('#haldo-v161-welcome[data-haldo-app-welcome="true"]').count(),0,
      'Reloading and reopening the breathing app must not create another full-screen welcome.');
  }
  assert.equal(await root.locator('[data-breathing-pattern]').inputValue(),'calm');
  assert.equal(await root.locator('[data-breathing-cycles]').inputValue(),'1');
  assert.match(await root.locator('[data-breathing-history]').innerText(),/Ruhige Atmung/);
  pass('Selected rhythm, round count and completed session history survive a full reload.');

  await root.locator('#mh-start').click();
  const owner=page.locator('.win-pro').filter({has:root}).last();
  const close=owner.locator('.wc-close, [data-act="close"], .window-close').first();
  await close.click();
  await root.waitFor({state:'detached',timeout:5000});
  assert.deepEqual(errors,[],'Uncaught page errors: '+errors.join(' | '));
  pass('Closing the breathing window leaves no uncaught browser errors.');
  console.log('HalDo Breathing workspace Chromium: '+checks.length+'/'+checks.length+' checks passed.');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

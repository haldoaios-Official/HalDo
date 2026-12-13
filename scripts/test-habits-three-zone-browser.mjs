import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp'};
const checks=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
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
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Habits&&window.HalDo.Habits.workspaceVersion==='1.0.0',null,{timeout:30000});
  const welcome=page.locator('#haldo-v161-welcome');
  await welcome.waitFor({state:'visible',timeout:10000});
  await welcome.locator('.h161-button').first().click();
  await welcome.waitFor({state:'detached',timeout:10000});

  const today=await page.evaluate(()=>{
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  });
  const yesterday=await page.evaluate(()=>{
    const d=new Date();d.setDate(d.getDate()-1);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  });
  const payload='<img src=x onerror="window.haldoHabitsXss=true">';
  await page.evaluate(({today,yesterday,payload})=>{
    window.haldoHabitsXss=false;
    window.HalDo.Store.set('haldo_habits_v1',[
      {id:'h-water',name:'Wasser trinken',icon:'💧',checks:{[today]:true,[yesterday]:true},ts:1700000000000},
      {id:'h-xss',name:payload,icon:'⭐',ts:1700000001000}
    ]);
    window.HalDo.Habits.open();
  },{today,yesterday,payload});
  let root=page.locator('.hbh-root').last();
  await root.locator('[data-habits-workspace]').waitFor({state:'visible',timeout:10000});
  const workspace=root.locator('[data-habits-workspace]');
  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {display:getComputedStyle(node).display,nav:rect('[data-habits-area="navigation"]'),week:rect('[data-habits-area="week"]'),details:rect('[data-habits-area="details"]')};
  });
  assert.equal(desktop.display,'grid');
  assert.ok(desktop.nav.width>=195&&desktop.week.width>=350&&desktop.details.width>=220,'Desktop Habits zones need usable widths: '+JSON.stringify(desktop));
  assert.ok(desktop.nav.right<=desktop.week.left+2&&desktop.week.right<=desktop.details.left+2,'Habits areas must remain left-to-right without overlap: '+JSON.stringify(desktop));
  assert.equal(await root.locator('[data-habit-select]').count(),4);
  assert.equal(await root.locator('[data-habit-week-row]').count(),2);
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoHabitsXss),false);
  assert.match(await root.locator('[data-habit-select="h-xss"]').first().innerText(),/img src=x onerror/);
  pass('Habits desktop uses left navigation, central weekly tracking and right details; stored text cannot execute HTML.');

  await root.locator('[data-habit-check="h-xss"][data-date="'+today+'"]').click();
  let saved=await page.evaluate(()=>window.HalDo.Habits.all());
  assert.equal(saved.find(item=>item.id==='h-xss').checks[today],true,'Legacy records without a checks map must initialize safely.');
  pass('Legacy habits without a checks map are upgraded in place when the first day is checked.');

  await root.locator('[data-habit-search]').fill('img src=x');
  // The same habit is intentionally selectable in both navigation and weekly grid.
  assert.equal(await root.locator('.hbh-nav [data-habit-select]:visible').count(),1);
  assert.equal(await root.locator('.hbh-center [data-habit-select]:visible').count(),1);
  assert.equal(await root.locator('[data-habit-week-row]:visible').count(),1);
  await root.locator('[data-habit-search]').fill('');
  await root.locator('[data-habit-select="h-water"]').first().click();
  assert.equal(await root.locator('[data-habit-detail-name]').innerText(),'Wasser trinken');
  pass('Search filters both navigation and weekly rows, and selecting a habit updates its right-side details.');

  const todayButton=root.locator('[data-habit-check="h-water"][data-date="'+today+'"]');
  await todayButton.click();
  saved=await page.evaluate(()=>window.HalDo.Habits.all());
  assert.equal(saved.find(item=>item.id==='h-water').checks[today],false);
  await root.locator('[data-habit-today]').click();
  saved=await page.evaluate(()=>window.HalDo.Habits.all());
  assert.equal(saved.find(item=>item.id==='h-water').checks[today],true);
  assert.equal(await root.locator('[data-habit-today]').getAttribute('aria-pressed'),'true');
  pass('Day buttons and the right-side Today action update the existing haldo_habits_v1 record.');

  await root.locator('[data-habit-input]').fill('Täglich spazieren');
  await root.locator('[data-habit-form] button[type="submit"]').click();
  saved=await page.evaluate(()=>window.HalDo.Habits.all());
  assert.equal(saved.some(item=>item.name==='Täglich spazieren'),true);
  assert.equal(await root.locator('[data-habit-detail-name]').innerText(),'Täglich spazieren');
  pass('A new habit is created from the left rail and becomes the selected right-side context.');

  await root.locator('[data-habit-select="h-xss"]').first().click();
  await root.locator('[data-habit-delete]').click();
  saved=await page.evaluate(()=>window.HalDo.Habits.all());
  assert.equal(saved.some(item=>item.id==='h-xss'),false);
  assert.equal(await root.locator('img,svg,script').count(),0);
  pass('The selected habit can be removed with confirmation and no executable markup is introduced.');

  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Habits&&window.HalDo.Habits.workspaceVersion==='1.0.0',null,{timeout:30000});
  const mobileWelcome=page.locator('#haldo-v161-welcome');
  await mobileWelcome.waitFor({state:'visible',timeout:10000});
  await mobileWelcome.locator('.h161-button').first().click();
  await mobileWelcome.waitFor({state:'detached',timeout:10000});
  await page.evaluate(()=>window.HalDo.Habits.open());
  root=page.locator('.hbh-root').last();
  await root.locator('[data-habits-workspace]').waitFor({state:'visible',timeout:10000});
  // The shared window uses a spring-like entrance animation that briefly overshoots
  // its final size. Measure the viewport fit only after the actual window geometry settles.
  await root.locator('[data-habits-workspace]').evaluate(async node=>{
    const win=node.closest('.win-pro');
    if(!win)return;
    const animations=win.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  });
  const mobile=await root.locator('[data-habits-workspace]').evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width};};
    const win=node.closest('.win-pro');
    if(!win)throw new Error('Three-zone workspace must be mounted inside the canonical .win-pro window.');
    const winRect=win.getBoundingClientRect();
    return {window:{left:winRect.left,right:winRect.right,width:winRect.width,top:winRect.top,bottom:winRect.bottom},nav:rect('[data-habits-area="navigation"]'),week:rect('[data-habits-area="week"]'),details:rect('[data-habits-area="details"]'),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth};
  });
  assert.ok(mobile.nav.width>=280&&mobile.week.width>=280&&mobile.details.width>=280,'Mobile zones must use the available width: '+JSON.stringify(mobile));
  assert.ok(mobile.nav.bottom<=mobile.week.top+3&&mobile.week.bottom<=mobile.details.top+3,'Mobile zones must stack in navigation/week/details order: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile workspace must not overflow horizontally: '+JSON.stringify(mobile));
  assert.ok(mobile.window.left>=0&&mobile.window.right<=390+1,'The complete Habits window must fit inside the mobile viewport: '+JSON.stringify(mobile.window));
  assert.equal((await page.evaluate(()=>window.HalDo.Habits.all())).some(item=>item.name==='Täglich spazieren'),true);
  assert.equal((await page.evaluate(()=>window.HalDo.Habits.all())).some(item=>item.id==='h-xss'),false);
  pass('At 390 px the three zones stack vertically without horizontal overflow; habit data survives reload.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('Habits Chromium run has no uncaught JavaScript page errors.');
  assert.equal(checks.length,8);
  console.log('HalDo Habits three-zone Chromium: '+checks.length+'/8 scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

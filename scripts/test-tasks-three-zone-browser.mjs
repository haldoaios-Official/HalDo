import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';
const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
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
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Tasks&&typeof window.HalDo.Tasks.open==='function',null,{timeout:30000});
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const primary=welcome.locator('.h161-button').first();
    if(await primary.isVisible().catch(()=>false))await primary.click();
    await welcome.waitFor({state:'detached',timeout:10000}).catch(()=>{});
  }
  const today=new Date().toISOString().slice(0,10);
  const malicious='<img src=x onerror="window.haldoTasksXss=true">';
  await page.evaluate(({today,malicious})=>{
    window.haldoTasksXss=false;
    window.HalDo.Store.set('haldo_tasks_v1',[
      {id:'t-open-1',title:'Offene Probe',done:false,prio:'hoch',due:today,ts:1700000000000},
      {id:'t-done-1',title:'Erledigte Probe',done:true,prio:'normal',due:null,ts:1700000001000},
      {id:'t-xss',title:malicious,done:false,prio:'normal',due:null,ts:1700000002000}
    ]);
    window.HalDo.Tasks.open();
  },{today,malicious});
  let root=page.locator('#tk-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  const workspace=root.locator('[data-task-workspace]');
  await workspace.waitFor({state:'visible',timeout:10000});
  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {display:getComputedStyle(node).display,nav:rect('[data-task-area="navigation"]'),main:rect('[data-task-area="list"]'),details:rect('[data-task-area="details"]')};
  });
  assert.equal(desktop.display,'grid');
  assert.ok(desktop.nav.width>=195&&desktop.main.width>=350&&desktop.details.width>=215,'Desktop task rails need usable widths: '+JSON.stringify(desktop));
  assert.ok(desktop.nav.right<=desktop.main.left+2&&desktop.main.right<=desktop.details.left+2,'Desktop task zones must be ordered left-to-right without overlap: '+JSON.stringify(desktop));
  assert.equal(await root.locator('[data-task-filter]').count(),4);
  assert.equal(await root.locator('.hd-task-row').count(),2);
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoTasksXss),false);
  assert.match(await root.locator('[data-task-select="t-xss"]').innerText(),/img src=x onerror/);
  pass('Tasks desktop has separate left navigation, central list and right details; stored text is escaped rather than executed.');
  await root.locator('[data-task-filter="done"]').click();
  assert.equal(await root.locator('.hd-task-row').count(),1);
  assert.match(await root.locator('#tk-list').innerText(),/Erledigte Probe/);
  await root.locator('[data-task-filter="today"]').click();
  assert.equal(await root.locator('.hd-task-row').count(),1);
  assert.match(await root.locator('#tk-list').innerText(),/Offene Probe/);
  pass('Filter switch the real task list and respect completed/due-today status.');
  await root.locator('[data-task-filter="open"]').click();
  await root.locator('[data-task-select="t-open-1"]').click();
  assert.equal(await root.locator('[data-task-detail-title]').innerText(),'Offene Probe');
  await root.locator('[data-task-complete="t-open-1"]').click();
  assert.equal((await page.evaluate(()=>window.HalDo.Tasks.all())).find(t=>t.id==='t-open-1').done,true);
  pass('Selection updates the right context rail and completion updates the persisted record.');
  await root.locator('#tk-input').fill('Neue Browser-Testaufgabe');
  await root.locator('#tk-add').click();
  assert.equal((await page.evaluate(()=>window.HalDo.Tasks.all())).some(t=>t.title==='Neue Browser-Testaufgabe'),true);
  assert.equal(await root.locator('[data-task-detail-title]').innerText(),'Neue Browser-Testaufgabe');
  pass('New tasks can be added from the left rail and become the selected context item.');
  await root.locator('[data-task-filter="all"]').click();
  await root.locator('[data-task-select="t-xss"]').click();
  await root.locator('[data-task-delete]').click();
  assert.equal((await page.evaluate(()=>window.HalDo.Tasks.all())).some(t=>t.id==='t-xss'),false);
  assert.equal(await root.locator('img,svg,script').count(),0);
  pass('A selected task can be deleted from the right details rail after confirmation.');
  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Tasks&&typeof window.HalDo.Tasks.open==='function',null,{timeout:30000});
  const welcomeAfterReload=page.locator('#haldo-v161-welcome');
  if(await welcomeAfterReload.count()){
    const primary=welcomeAfterReload.locator('.h161-button').first();
    if(await primary.isVisible().catch(()=>false))await primary.click();
    await welcomeAfterReload.waitFor({state:'detached',timeout:10000}).catch(()=>{});
  }
  await page.evaluate(()=>window.HalDo.Tasks.open());
  root=page.locator('#tk-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  const mobile=await root.locator('[data-task-workspace]').evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {nav:rect('[data-task-area="navigation"]'),main:rect('[data-task-area="list"]'),details:rect('[data-task-area="details"]'),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth};
  });
  const minimumMobileZoneWidth=Math.max(280,Math.floor(mobile.clientWidth*.89));
  assert.ok(mobile.nav.width>=minimumMobileZoneWidth&&mobile.main.width>=minimumMobileZoneWidth&&mobile.details.width>=minimumMobileZoneWidth,'Mobile task zones must use at least 89% of the available workspace width (and at least 280 px): '+JSON.stringify({...mobile,minimumMobileZoneWidth}));
  assert.ok(mobile.nav.bottom<=mobile.main.top+3&&mobile.main.bottom<=mobile.details.top+3,'Mobile task zones must stack in navigation/list/details order: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile task workspace must not overflow horizontally: '+JSON.stringify(mobile));
  assert.equal((await page.evaluate(()=>window.HalDo.Tasks.all())).some(t=>t.title==='Neue Browser-Testaufgabe'),true);
  assert.equal((await page.evaluate(()=>window.HalDo.Tasks.all())).some(t=>t.id==='t-xss'),false);
  pass('At 390 px the task workspace stacks cleanly without horizontal overflow and data persists after reload.');
  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('Tasks Chromium run has no uncaught JavaScript page errors.');
  assert.equal(checks.length,7);
  console.log('HalDo Tasks three-zone Chromium: '+checks.length+'/'+checks.length+' scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

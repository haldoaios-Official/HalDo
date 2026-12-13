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
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Goals&&window.HalDo.Goals.workspaceVersion==='1.0.0',null,{timeout:30000});
  const welcome=page.locator('#haldo-v161-welcome');
  await welcome.waitFor({state:'visible',timeout:10000});
  await welcome.locator('.h161-button').first().click();
  await welcome.waitFor({state:'detached',timeout:10000});
  const payload='<svg onload="window.haldoGoalsXss=true">Angriffstitel</svg>';
  await page.evaluate(payload=>{
    window.haldoGoalsXss=false;
    window.HalDo.Store.set('haldo_goals_v1',[
      {id:'g-reading',title:'Mehr lesen',target:100,current:25,unit:'%',deadline:'2027-01-31',ts:1700000000000},
      {id:'g-xss',title:payload,deadline:null,ts:1700000001000}
    ]);
    window.HalDo.Goals.open();
  },payload);
  let root=page.locator('.hgw-root').last();
  const workspace=root.locator('[data-goals-workspace]');
  await workspace.waitFor({state:'visible',timeout:10000});
  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {display:getComputedStyle(node).display,nav:rect('[data-goals-area="navigation"]'),main:rect('[data-goals-area="overview"]'),details:rect('[data-goals-area="details"]')};
  });
  assert.equal(desktop.display,'grid');
  assert.ok(desktop.nav.width>=195&&desktop.main.width>=350&&desktop.details.width>=220,'Desktop Goals zones need usable widths: '+JSON.stringify(desktop));
  assert.ok(desktop.nav.right<=desktop.main.left+2&&desktop.main.right<=desktop.details.left+2,'Goals zones must be ordered left-to-right without overlap: '+JSON.stringify(desktop));
  assert.equal(await root.locator('[data-goal-card]').count(),2);
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoGoalsXss),false);
  assert.match(await root.locator('[data-goal-select="g-xss"]').first().innerText(),/svg onload/);
  pass('Goals desktop has left navigation, central progress cards and right details; stored text cannot execute HTML.');

  await root.locator('[data-goal-search]').fill('svg onload');
  assert.equal(await root.locator('.hgw-nav [data-goal-select]:visible').count(),1,
    'Search must leave exactly one matching goal in the navigation rail.');
  assert.equal(await root.locator('.hgw-cards [data-goal-select]:visible').count(),1,
    'Search must leave exactly one matching goal action in the card area.');
  assert.equal(await root.locator('[data-goal-select]:visible').count(),2,
    'Each matching goal is intentionally represented once in navigation and once in its progress card.');
  assert.equal(await root.locator('[data-goal-select="g-xss"]:visible').count(),2,
    'Both visible representations must refer to the same matching goal.'); 
  assert.equal(await root.locator('[data-goal-card]:visible').count(),1);
  await root.locator('[data-goal-search]').fill('');
  await root.locator('[data-goal-select="g-reading"]').first().click();
  assert.equal(await root.locator('[data-goal-detail-title]').innerText(),'Mehr lesen');
  pass('Search filters both navigation and cards, and selecting a goal updates the right detail rail.');

  await root.locator('[data-goal-current]').fill('55');
  await root.locator('[data-goal-progress-form]').evaluate(form=>form.requestSubmit());
  let saved=await page.evaluate(()=>window.HalDo.Goals.all());
  assert.equal(saved.find(item=>item.id==='g-reading').current,55);
  assert.equal(await root.locator('[data-goal-detail-title]').innerText(),'Mehr lesen');
  pass('The right-side progress form updates and verifies the existing haldo_goals_v1 record.');

  await root.locator('[data-goal-title]').fill('10 Kilometer gehen');
  await root.locator('[data-goal-target]').fill('10');
  await root.locator('[data-goal-unit]').fill('km');
  await root.locator('[data-goal-deadline]').fill('2027-02-01');
  await root.locator('[data-goal-form]').evaluate(form=>form.requestSubmit());
  saved=await page.evaluate(()=>window.HalDo.Goals.all());
  const created=saved.find(item=>item.title==='10 Kilometer gehen');
  assert.ok(created);
  assert.equal(created.target,10);
  assert.equal(created.unit,'km');
  assert.equal(created.deadline,'2027-02-01');
  assert.equal(await root.locator('[data-goal-detail-title]').innerText(),'10 Kilometer gehen');
  pass('New goals preserve target, unit and optional deadline in the existing schema.');

  await root.locator('[data-goal-select="g-xss"]').first().click();
  await root.locator('[data-goal-current]').fill('15');
  await root.locator('[data-goal-progress-form]').evaluate(form=>form.requestSubmit());
  saved=await page.evaluate(()=>window.HalDo.Goals.all());
  const legacy=saved.find(item=>item.id==='g-xss');
  assert.equal(legacy.target,100);
  assert.equal(legacy.current,15);
  assert.equal(legacy.unit,'%');
  pass('Legacy goals without target/current/unit fields receive safe defaults when the first progress value is saved.');

  await root.locator('[data-goal-select="g-xss"]').first().click();
  await root.locator('[data-goal-delete]').click();
  saved=await page.evaluate(()=>window.HalDo.Goals.all());
  assert.equal(saved.some(item=>item.id==='g-xss'),false);
  assert.equal(await root.locator('img,svg,script').count(),0);
  pass('A selected goal can be deleted after confirmation without rendering stored markup.');

  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Goals&&window.HalDo.Goals.workspaceVersion==='1.0.0',null,{timeout:30000});
  const mobileWelcome=page.locator('#haldo-v161-welcome');
  await mobileWelcome.waitFor({state:'visible',timeout:10000});
  await mobileWelcome.locator('.h161-button').first().click();
  await mobileWelcome.waitFor({state:'detached',timeout:10000});
  await page.evaluate(()=>window.HalDo.Goals.open());
  root=page.locator('.hgw-root').last();
  const mobileWorkspace=root.locator('[data-goals-workspace]');
  await mobileWorkspace.waitFor({state:'visible',timeout:10000});
  await mobileWorkspace.evaluate(async node=>{
    const win=node.closest('.win-pro');
    if(!win)return;
    const animations=win.getAnimations({subtree:true}).filter(animation=>{
      const timing=animation.effect?.getTiming();
      return animation.playState==='running'&&timing&&timing.iterations!==Infinity;
    });
    await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  });
  const mobile=await mobileWorkspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width};};
    const win=node.closest('.win-pro');
    if(!win)throw new Error('Three-zone workspace must be mounted inside the canonical .win-pro window.');
    const winRect=win.getBoundingClientRect();
    return {window:{left:winRect.left,right:winRect.right,width:winRect.width,top:winRect.top,bottom:winRect.bottom},nav:rect('[data-goals-area="navigation"]'),main:rect('[data-goals-area="overview"]'),details:rect('[data-goals-area="details"]'),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth};
  });
  assert.ok(mobile.nav.width>=280&&mobile.main.width>=280&&mobile.details.width>=280,'Mobile zones need usable width: '+JSON.stringify(mobile));
  assert.ok(mobile.nav.bottom<=mobile.main.top+3&&mobile.main.bottom<=mobile.details.top+3,'Mobile Goals zones must stack in navigation/overview/details order: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile Goals workspace must not overflow horizontally: '+JSON.stringify(mobile));
  assert.ok(mobile.window.left>=0&&mobile.window.right<=390+1,'The complete Goals window must fit inside the mobile viewport: '+JSON.stringify(mobile.window));
  saved=await page.evaluate(()=>window.HalDo.Goals.all());
  assert.equal(saved.some(item=>item.title==='10 Kilometer gehen'),true);
  assert.equal(saved.some(item=>item.id==='g-xss'),false);
  pass('At 390 px the workspace stacks without horizontal overflow and saved goals survive reload.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('Goals Chromium run has no uncaught JavaScript page errors.');
  assert.equal(checks.length,8);
  console.log('HalDo Goals three-zone Chromium: '+checks.length+'/8 scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

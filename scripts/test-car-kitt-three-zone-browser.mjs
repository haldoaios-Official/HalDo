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
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.CarKITT&&window.HalDo.CarKITT.version==='1.0.0',null,{timeout:30000});
  const welcome=page.locator('#haldo-v161-welcome');
  // The universal welcome opens on a 260 ms timer; wait for it instead of racing its creation.
  await welcome.waitFor({state:'visible',timeout:10000});
  await welcome.locator('.h161-button').first().click();
  await welcome.waitFor({state:'detached',timeout:10000});
  const today=await page.evaluate(()=>{
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  });
  const malicious='<img src=x onerror="window.haldoKittXss=true">';
  await page.evaluate(({today,malicious})=>{
    window.haldoKittXss=false;
    localStorage.setItem('haldo.car-kitt.v1',JSON.stringify({
      vehicles:[
        {id:'car-xss',name:malicious,make:'Test',model:'Escaped',year:2012,notes:'Altbestand bleibt erhalten.'},
        {id:'car-demo',name:'Mein Testwagen',make:'Mercedes-Benz',model:'E-Klasse',year:2012,notes:'Lokales Profil'}
      ],
      service:[{id:'service-old',vehicleId:'car-demo',date:today,type:'Inspektion',notes:'Vorhandener Serviceeintrag'}]
    }));
    window.HalDo.CarKITT.open();
  },{today,malicious});
  const shell=page.locator('.hkitt-shell').last();
  await shell.waitFor({state:'visible',timeout:15000});
  const workspace=shell.locator('[data-kitt-workspace]');
  await workspace.waitFor({state:'visible'});
  const status=await page.evaluate(()=>window.HalDo.CarKITT.getStatus());
  assert.equal(status.live,false);
  assert.equal(status.status,'inventory-only');
  assert.match(status.summary,/2 lokale Fahrzeugprofile/);
  assert.equal(await shell.locator('[data-kitt-area="navigation"] [data-tab]').count(),4);
  pass('Car K.I.T.T. is loaded once and clearly reports local inventory only, without claiming live vehicle telemetry.');

  const kittWindow=page.locator('.win-pro').filter({has:shell}).last();
  const menuButton=kittWindow.locator('[data-hde-window-menu-button]');
  await menuButton.waitFor({state:'visible'});
  async function kittMenu(){
    const menu=kittWindow.locator('[data-hde-window-menu-panel]');
    if(!await menu.isVisible().catch(()=>false))await menuButton.click();
    await menu.waitFor({state:'visible'});
    return menu;
  }
  async function selectKittArea(label){
    const menu=await kittMenu();
    const item=menu.locator('[data-hde-menu-kind="navigation"]').filter({hasText:label});
    await item.waitFor({state:'visible'});
    await item.click();
    await menu.waitFor({state:'hidden'});
  }
  async function clickKittAction(label){
    const menu=await kittMenu();
    const item=menu.locator('[data-hde-menu-kind="action"]').filter({hasText:label});
    await item.waitFor({state:'visible'});
    await item.click();
    await menu.waitFor({state:'hidden'});
  }
  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{const target=node.querySelector(selector),r=target.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom,display:getComputedStyle(target).display};};
    return {display:getComputedStyle(node).display,nav:rect('[data-kitt-area="navigation"]'),work:rect('[data-kitt-area="work"]'),context:rect('[data-kitt-area="context"]'),scrollWidth:node.scrollWidth,clientWidth:node.clientWidth};
  });
  assert.equal(await kittWindow.getAttribute('data-hde-navigation-mode'),'compact');
  assert.equal(desktop.display,'grid');
  assert.equal(desktop.nav.display,'none','K.I.T.T. must default to the compact shared menu instead of a wide left rail.');
  assert.ok(desktop.work.width>=620&&desktop.context.width>=190,'Compact KITT desktop work/context columns must use the freed area: '+JSON.stringify(desktop));
  assert.ok(desktop.work.right<=desktop.context.left+2,'Compact KITT work and context areas must not overlap: '+JSON.stringify(desktop));
  assert.ok(desktop.scrollWidth<=desktop.clientWidth+1,'Compact KITT desktop layout must not overflow horizontally: '+JSON.stringify(desktop));
  const allKittAreas=await kittMenu();
  assert.equal(await allKittAreas.locator('[data-hde-menu-kind="navigation"]').count(),4);
  for(const name of ['Übersicht','Fahrzeuge','Wartung','Verbindungen']){
    assert.equal(await allKittAreas.locator('[data-hde-menu-kind="navigation"]').filter({hasText:name}).count(),1,
      'The App menu must expose each existing K.I.T.T. area exactly once: '+name);
  }
  const firstViewItem=allKittAreas.locator('[data-hde-menu-kind="navigation-mode"]');
  assert.equal(await firstViewItem.count(),1,'K.I.T.T. menu must offer the optional expanded navigation mode.');
  await firstViewItem.click();
  assert.equal(await kittWindow.getAttribute('data-hde-navigation-mode'),'expanded');
  assert.equal(await shell.locator('.hkitt-nav').evaluate(node=>getComputedStyle(node).display),'block');
  const expanded=await workspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width};};
    return {nav:rect('[data-kitt-area="navigation"]'),work:rect('[data-kitt-area="work"]'),context:rect('[data-kitt-area="context"]')};
  });
  assert.ok(expanded.nav.width>=170&&expanded.work.width>=380&&expanded.context.width>=190,'Expanded KITT view must preserve the original three-zone layout: '+JSON.stringify(expanded));
  assert.ok(expanded.nav.right<=expanded.work.left+2&&expanded.work.right<=expanded.context.left+2,'Expanded KITT zones must not overlap: '+JSON.stringify(expanded));
  const expandedMenu=await kittMenu();
  await expandedMenu.locator('[data-hde-menu-kind="navigation-mode"]').click();
  assert.equal(await kittWindow.getAttribute('data-hde-navigation-mode'),'compact');
  pass('K.I.T.T. defaults to a compact App menu while the original three-zone sidebar layout remains user-selectable.');

  await selectKittArea('Fahrzeuge');
  assert.equal(await shell.locator('.hkitt-main [data-vehicle-form]').count(),1);
  assert.match(await shell.locator('[data-kitt-area="context"]').innerText(),/Fahrzeug-Kontext/);
  assert.equal(await shell.locator('.hkitt-main img, .hkitt-main script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoKittXss),false);
  assert.match(await shell.locator('.hkitt-main').innerText(),/img src=x onerror/);
  pass('Stored vehicle names and notes render as text in the center and right context; no injected image or script executes.');

  await shell.locator('.hkitt-main [data-edit-vehicle="car-xss"]').click();
  await shell.locator('.hkitt-main [data-vehicle-form] [name="name"]').fill('Sicher bearbeitetes Profil');
  await clickKittAction('Fahrzeugprofil speichern');
  await page.waitForFunction(()=>window.HalDo.CarKITT.getVehicles().some(v=>v.name==='Sicher bearbeitetes Profil'));
  await shell.locator('.hkitt-main [data-vehicle-form] [name="name"]').fill('Neuer Testwagen');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="make"]').fill('HalDo');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="model"]').fill('Workspace Edition');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="year"]').fill('2026');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="notes"]').fill('Neu angelegtes Profil');
  await clickKittAction('Fahrzeugprofil speichern');
  await page.waitForFunction(()=>window.HalDo.CarKITT.getVehicles().some(v=>v.name==='Neuer Testwagen'));
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getVehicles().length),3);
  assert.match(await shell.locator('[data-kitt-area="context"]').innerText(),/3 \/ 25/);
  pass('Vehicle profiles can be edited and created through the main work area while the right rail updates its count.');

  await selectKittArea('Wartung');
  const serviceForm=shell.locator('.hkitt-main [data-service-form]');
  await serviceForm.waitFor({state:'visible'});
  await serviceForm.locator('[name="vehicleId"]').selectOption('car-demo');
  await serviceForm.locator('[name="date"]').fill(today);
  await serviceForm.locator('[name="type"]').selectOption({label:'Öl / Filter'});
  await serviceForm.locator('[name="notes"]').fill('Ölwechsel dokumentiert');
  await clickKittAction('Serviceeintrag speichern');
  await page.waitForFunction(()=>window.HalDo.CarKITT.getServiceHistory().some(x=>x.notes==='Ölwechsel dokumentiert'));
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getServiceHistory().length),2);
  assert.match(await shell.locator('[data-kitt-area="context"]').innerText(),/2 \/ 500/);
  pass('Maintenance records remain linked to the selected local vehicle and are reflected in the right context rail.');

  await selectKittArea('Verbindungen');
  assert.match(await shell.locator('.hkitt-main').innerText(),/Geplante native Verbindungen/);
  assert.match(await shell.locator('[data-kitt-area="context"]').innerText(),/Live-Verbindungen/);
  assert.match(await shell.locator('.hkitt-main').innerText(),/OBD-II/);
  assert.equal((await page.evaluate(()=>window.HalDo.CarKITT.getStatus())).live,false);
  pass('Integration view distinguishes planned native adapters from existing browser capabilities.');

  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.CarKITT&&window.HalDo.CarKITT.version==='1.0.0',null,{timeout:30000});
  const mobileWelcome=page.locator('#haldo-v161-welcome');
  // A full reload schedules the same delayed welcome; dismiss it before opening K.I.T.T.
  await mobileWelcome.waitFor({state:'visible',timeout:10000});
  await mobileWelcome.locator('.h161-button').first().click();
  await mobileWelcome.waitFor({state:'detached',timeout:10000});
  await page.evaluate(()=>window.HalDo.CarKITT.open());
  const mobileShell=page.locator('.hkitt-shell').last();
  await mobileShell.waitFor({state:'visible',timeout:15000});
  // Wait for the shared window's entrance animation before measuring transformed
  // rectangles. Otherwise the opening scale(.9) is mistaken for a 10% layout gap.
  await mobileShell.evaluate(async root=>{
    const win=root.closest('.win-pro, .window, .window-pro');
    if(!win)return;
    const animations=win.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  });
  const mobile=await mobileShell.locator('[data-kitt-workspace]').evaluate(node=>{
    const rect=selector=>{const target=node.querySelector(selector),r=target.getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width,display:getComputedStyle(target).display};};
    const win=node.closest('.win-pro, .window, .window-pro');
    const w=win?win.getBoundingClientRect():node.getBoundingClientRect();
    return {display:getComputedStyle(node).display,nav:rect('[data-kitt-area="navigation"]'),work:rect('[data-kitt-area="work"]'),context:rect('[data-kitt-area="context"]'),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,window:{left:w.left,right:w.right,width:w.width}};
  });
  assert.equal(mobile.display,'grid');
  const minimumMobileAreaWidth=Math.floor(mobile.clientWidth*.94);
  assert.equal(mobile.nav.display,'none','The mobile K.I.T.T. left navigation must remain collapsed; the App menu provides its four entries.');
  assert.ok(mobile.work.width>=minimumMobileAreaWidth&&mobile.context.width>=minimumMobileAreaWidth,'Mobile K.I.T.T. work/context areas must use the available width: '+JSON.stringify({...mobile,minimumMobileAreaWidth}));
  assert.ok(mobile.work.bottom<=mobile.context.top+3,'Mobile KITT work/context areas must stack without a hidden nav gap: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile KITT workspace must not overflow horizontally: '+JSON.stringify(mobile));
  const mobileMenu=await kittMenu();
  assert.equal(await mobileMenu.locator('[data-hde-menu-kind="navigation"]').count(),4,
    'All four K.I.T.T. areas must remain available inside the compact mobile menu.');
  assert.ok(mobile.window.left>=0&&mobile.window.right<=391,'The complete KITT window must fit inside the mobile viewport: '+JSON.stringify(mobile.window));
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getVehicles().some(v=>v.name==='Neuer Testwagen')),true);
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getServiceHistory().some(x=>x.notes==='Ölwechsel dokumentiert')),true);
  pass('At 390 px the left rail stays collapsed, all four navigation entries remain in the menu, the workspace has no horizontal overflow, and vehicle/service data survive reload.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('Car K.I.T.T. workspace has no uncaught JavaScript page errors.');
  assert.equal(checks.length,8);
  console.log('HalDo Car K.I.T.T. three-zone Chromium: '+checks.length+'/8 scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

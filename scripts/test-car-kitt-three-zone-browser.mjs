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
  const kittWindowId=await shell.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(kittWindowId,'K.I.T.T. must be owned by one shared Pro window.');
  const kittWindow=page.locator('.win-pro[id="'+kittWindowId+'"]');
  const kittMenuButton=kittWindow.locator('[data-hde-window-menu-button]');
  await kittMenuButton.click();
  const kittAppMenu=kittWindow.locator('[data-hde-window-menu-panel]');
  await kittAppMenu.waitFor({state:'visible'});
  assert.equal(await kittAppMenu.locator('[data-hde-menu-group="Arbeitsbereiche"] [data-hde-app-menu-item]').count(),4);
  const vehicleMenuAction=kittAppMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Fahrzeugprofil hinzufügen'});
  const serviceMenuAction=kittAppMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Wartungseintrag erfassen'});
  assert.equal(await vehicleMenuAction.isDisabled(),false);
  assert.equal(await serviceMenuAction.isDisabled(),false,
    'The existing two vehicle profiles make the maintenance action available.');
  assert.equal(await kittAppMenu.locator('[data-hde-menu-group="Cyborg"] [data-hde-app-menu-item]').count(),3);
  assert.ok(await kittAppMenu.locator('[data-hde-menu-group="Fenster"] [data-hde-app-menu-item]').count()>=5,
    'The shared app menu must expose the actual window commands available on this K.I.T.T. window.');
  await vehicleMenuAction.click();
  await kittAppMenu.waitFor({state:'hidden'});
  await shell.locator('.hkitt-nav [data-tab="vehicles"]').waitFor({state:'visible'});
  await shell.locator('.hkitt-main [data-vehicle-form] [name="name"]').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.activeElement?.matches('.hkitt-main [data-vehicle-form] [name="name"]'),null,{timeout:5000});
  pass('K.I.T.T. App-Menü: A–Z-Arbeitsbereiche, Fahrzeug-/Wartungsaktionen und Cyborg-Steuerung sind erreichbar; Fahrzeugprofil hinzufügen springt ins echte Formular.');

  pass('Car K.I.T.T. is loaded once and clearly reports local inventory only, without claiming live vehicle telemetry.');

  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {display:getComputedStyle(node).display,nav:rect('[data-kitt-area="navigation"]'),work:rect('[data-kitt-area="work"]'),context:rect('[data-kitt-area="context"]')};
  });
  assert.equal(desktop.display,'grid');
  assert.ok(desktop.nav.width>=170&&desktop.work.width>=380&&desktop.context.width>=190,'Car KITT desktop zones must remain useful: '+JSON.stringify(desktop));
  assert.ok(desktop.nav.right<=desktop.work.left+2&&desktop.work.right<=desktop.context.left+2,'Car KITT must use distinct left, center and right regions: '+JSON.stringify(desktop));
  pass('Desktop K.I.T.T. window uses non-overlapping left navigation, central work area and right context rail.');

  await shell.locator('.hkitt-nav [data-tab="vehicles"]').click();
  assert.equal(await shell.locator('.hkitt-main [data-vehicle-form]').count(),1);
  assert.match(await shell.locator('[data-kitt-area="context"]').innerText(),/Fahrzeug-Kontext/);
  assert.equal(await shell.locator('.hkitt-main img, .hkitt-main script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoKittXss),false);
  assert.match(await shell.locator('.hkitt-main').innerText(),/img src=x onerror/);
  pass('Stored vehicle names and notes render as text in the center and right context; no injected image or script executes.');

  await shell.locator('.hkitt-main [data-edit-vehicle="car-xss"]').click();
  await shell.locator('.hkitt-main [data-vehicle-form] [name="name"]').fill('Sicher bearbeitetes Profil');
  await shell.locator('.hkitt-main [data-vehicle-form] button[type="submit"]').click();
  await page.waitForFunction(()=>window.HalDo.CarKITT.getVehicles().some(v=>v.name==='Sicher bearbeitetes Profil'));
  await shell.locator('.hkitt-main [data-vehicle-form] [name="name"]').fill('Neuer Testwagen');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="make"]').fill('HalDo');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="model"]').fill('Workspace Edition');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="year"]').fill('2026');
  await shell.locator('.hkitt-main [data-vehicle-form] [name="notes"]').fill('Neu angelegtes Profil');
  await shell.locator('.hkitt-main [data-vehicle-form] button[type="submit"]').click();
  await page.waitForFunction(()=>window.HalDo.CarKITT.getVehicles().some(v=>v.name==='Neuer Testwagen'));
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getVehicles().length),3);
  assert.match(await shell.locator('[data-kitt-area="context"]').innerText(),/3 \/ 25/);
  pass('Vehicle profiles can be edited and created through the main work area while the right rail updates its count.');

  await shell.locator('.hkitt-context [data-context-tab="service"]').click();
  const serviceForm=shell.locator('.hkitt-main [data-service-form]');
  await serviceForm.waitFor({state:'visible'});
  await serviceForm.locator('[name="vehicleId"]').selectOption('car-demo');
  await serviceForm.locator('[name="date"]').fill(today);
  await serviceForm.locator('[name="type"]').selectOption({label:'Öl / Filter'});
  await serviceForm.locator('[name="notes"]').fill('Ölwechsel dokumentiert');
  await serviceForm.locator('button[type="submit"]').click();
  await page.waitForFunction(()=>window.HalDo.CarKITT.getServiceHistory().some(x=>x.notes==='Ölwechsel dokumentiert'));
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getServiceHistory().length),2);
  assert.match(await shell.locator('[data-kitt-area="context"]').innerText(),/2 \/ 500/);
  pass('Maintenance records remain linked to the selected local vehicle and are reflected in the right context rail.');

  await shell.locator('[data-tab="integrations"]').click();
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
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width};};
    const win=node.closest('.win-pro, .window, .window-pro');
    const w=win?win.getBoundingClientRect():node.getBoundingClientRect();
    return {display:getComputedStyle(node).display,nav:rect('[data-kitt-area="navigation"]'),work:rect('[data-kitt-area="work"]'),context:rect('[data-kitt-area="context"]'),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,window:{left:w.left,right:w.right,width:w.width}};
  });
  assert.equal(mobile.display,'grid');
  const minimumMobileAreaWidth=Math.floor(mobile.clientWidth*.94);
  assert.ok(mobile.nav.width>=minimumMobileAreaWidth&&mobile.work.width>=minimumMobileAreaWidth&&mobile.context.width>=minimumMobileAreaWidth,'Mobile Car K.I.T.T. areas must use at least 94% of the actual app workspace width beside the shared window rail: '+JSON.stringify({...mobile,minimumMobileAreaWidth}));
  assert.ok(mobile.nav.bottom<=mobile.work.top+3&&mobile.work.bottom<=mobile.context.top+3,'Mobile KITT areas must stack navigation/work/context: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile KITT workspace must not overflow horizontally: '+JSON.stringify(mobile));
  assert.ok(mobile.window.left>=0&&mobile.window.right<=391,'The complete KITT window must fit inside the mobile viewport: '+JSON.stringify(mobile.window));
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getVehicles().some(v=>v.name==='Neuer Testwagen')),true);
  assert.equal(await page.evaluate(()=>window.HalDo.CarKITT.getServiceHistory().some(x=>x.notes==='Ölwechsel dokumentiert')),true);
  pass('At 390 px the four navigation entries remain usable, the three areas stack without horizontal overflow, and vehicle/service data survive reload.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('Car K.I.T.T. workspace has no uncaught JavaScript page errors.');
  assert.equal(checks.length,9);
  console.log('HalDo Car K.I.T.T. three-zone Chromium: '+checks.length+'/9 scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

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
let page;
const pageErrors=[];
async function launch(id){
  const before=await page.locator('#winLayer .win-pro,#winLayer .window').count();
  await page.evaluate(appId=>{
    const H=window.HalDo;
    const app=H.Registry.featured.find(item=>item&&item.id===appId);
    if(!app)throw new Error('Registry entry fehlt: '+appId);
    H.Launch(app);
  },id);
  const root=page.locator('[data-hd-app="'+id+'"]').last();
  await root.waitFor({state:'visible',timeout:15000});
  assert.equal(await page.locator('#haldo-v161-welcome[data-haldo-app-welcome="true"]').count(),0,
    'The one-time OS welcome policy must not reopen an app-specific full-screen welcome: '+id);
  const win=page.locator('#winLayer .win-pro,#winLayer .window').filter({has:root}).last();
  await win.waitFor({state:'visible',timeout:10000});
  const windowId=await win.getAttribute('id');
  assert.ok(windowId,'Every utility workspace must be hosted by the shared window manager: '+id);
  await win.locator('[data-hde-window-menu-button]').waitFor({state:'visible',timeout:5000});
  assert.equal(await win.locator('[data-hde-window-menu-button]').count(),1,
    'Every utility app must have exactly one shared A–Z menu button: '+id);
  const menuButton=win.locator('[data-hde-window-menu-button]');
  await menuButton.click();
  const menu=win.locator('[data-hde-window-menu-panel]');
  await menu.waitFor({state:'visible',timeout:5000});
  const requiredActions={
    unitconv:['Umrechnen','Einheiten tauschen','Zurücksetzen'],
    'science-lab':['Berechnen','Felder leeren'],
    heatmap:['Aktualisieren','Habits öffnen'],
    utilities:['Systemstatus aktualisieren','Dauerhafte Speicherung anfragen','Status kopieren'],
    'wlan-bt':['Status aktualisieren','Bluetooth-Gerät auswählen']
  }[id]||[];
  // The shared window is created before the app-specific workspace mounts.
  // Wait for the real controls to enter the searchable menu after the module's
  // deferred mount refresh; otherwise this assertion races the initial shell.
  for(const action of requiredActions){
    await menu.locator('[data-hde-app-menu-item]').filter({hasText:action}).waitFor({state:'visible',timeout:5000});
  }
  const menuLabels=await menu.locator('[data-hde-app-menu-item]:visible').allTextContents();
  assert.ok(menuLabels.length>0,
    'The shared A–Z menu must expose real app or window actions: '+id);
  for(const action of requiredActions){
    assert.ok(menuLabels.some(label=>label.includes(action)),
      'The shared A–Z menu must expose the existing real action "'+action+'" for '+id+'. Actual entries: '+menuLabels.join(' | '));
  }
  await menu.locator('[data-hde-app-menu-close]').click();
  await menu.waitFor({state:'hidden',timeout:5000});
  pass(id+': echter App-Start und gemeinsames A–Z-Menü im bestehenden HalDo-Fenster.');
  return {root,win,windowId,before};
}
async function closeApp(app){
  await page.evaluate(id=>window.HalDo.Win.close(id),app.windowId);
  await app.root.waitFor({state:'detached',timeout:10000});
  await page.waitForFunction(id=>!document.getElementById(id),app.windowId,{timeout:10000});
}

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('dialog',dialog=>dialog.dismiss().catch(()=>{}));
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.UtilityWorkspaces&&
    window.HalDo.Win&&typeof window.HalDo.Launch==='function'&&window.HalDo.Registry,null,{timeout:45000});
  await page.waitForTimeout(500);
  const startup=page.locator('#haldo-v161-welcome');
  if(await startup.count()&&!(await startup.getAttribute('data-haldo-app-welcome'))){
    await startup.locator('.h161-button').first().click();
    await startup.waitFor({state:'detached',timeout:10000});
  }

  const moduleIds=await page.evaluate(()=>window.HalDo.UtilityWorkspaces.ids.slice().sort());
  assert.deepEqual(moduleIds,['heatmap','science-lab','unitconv','utilities','wlan-bt']);
  for(const id of moduleIds){
    const api=await page.evaluate(appId=>!!(window.HalDo[appId]&&typeof window.HalDo[appId].open==='function'),id);
    assert.equal(api,true,'The canonical module must expose a real open() route: '+id);
  }
  pass('Five previously unverified Registry IDs now resolve to five canonical shared-window modules.');

  const unit=await launch('unitconv');
  await unit.root.locator('[data-unit-value]').fill('1000');
  await unit.root.locator('[data-unit-from]').selectOption('m');
  await unit.root.locator('[data-unit-to]').selectOption('km');
  await unit.root.locator('[data-unit-convert]').click();
  assert.match((await unit.root.locator('[data-unit-result]').textContent()).trim(),/^1 km$/);
  await unit.root.locator('[data-unit-category]').selectOption('temperature');
  await unit.root.locator('[data-unit-from]').selectOption('°C');
  await unit.root.locator('[data-unit-to]').selectOption('°F');
  await unit.root.locator('[data-unit-value]').fill('0');
  assert.match((await unit.root.locator('[data-unit-result]').textContent()).trim(),/^32 °F$/);
  assert.equal(await page.evaluate(()=>window.HalDo.UtilityWorkspaces.convertUnits(1,'length','km','m')),1000);
  pass('Unit Converter: Meter/Kilometer und Celsius/Fahrenheit rechnen mit korrekten Umrechnungsfaktoren.');
  await closeApp(unit);

  const science=await launch('science-lab');
  await science.root.locator('[data-science-formula]').selectOption('force');
  await science.root.locator('[data-science-field="m"]').fill('5');
  await science.root.locator('[data-science-field="a"]').fill('3');
  await science.root.locator('[data-science-calculate]').click();
  assert.equal((await science.root.locator('[data-science-result]').textContent()).trim(),'15');
  assert.equal((await science.root.locator('[data-science-unit]').textContent()).trim(),'N');
  await science.root.locator('[data-science-formula]').selectOption('speed');
  await science.root.locator('[data-science-field="s"]').fill('100');
  await science.root.locator('[data-science-field="t"]').fill('0');
  await science.root.locator('[data-science-calculate]').click();
  assert.match(await science.root.locator('[data-hdu-status]').textContent(),/größer als 0/);
  assert.equal(await page.evaluate(()=>window.HalDo.UtilityWorkspaces.formulas.length),20);
  pass('Science Lab: 20 Formeln, echte Newton-Kraftberechnung und Schutz gegen Division durch null.');
  await closeApp(science);

  const oldHabits=await page.evaluate(()=>window.HalDo.Store.get('haldo_habits_v1',[]));
  const today=await page.evaluate(()=>{
    const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  });
  const yesterday=await page.evaluate(()=>{
    const d=new Date();d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  });
  await page.evaluate(({today,yesterday})=>{
    window.HalDo.Store.set('haldo_habits_v1',[
      {id:'utility-heat-water',name:'Wasser trinken',icon:'💧',checks:{[today]:true,[yesterday]:true}},
      {id:'utility-heat-walk',name:'Spazieren',icon:'🚶',checks:{[today]:true}}
    ]);
  },{today,yesterday});
  const heat=await launch('heatmap');
  assert.equal((await heat.root.locator('[data-heat-total]').textContent()).trim(),'3');
  assert.equal((await heat.root.locator('[data-heat-days]').textContent()).trim(),'2');
  assert.equal((await heat.root.locator('[data-heat-habits]').textContent()).trim(),'2');
  await heat.root.locator('[data-heat-date="'+today+'"]').click();
  assert.match(await heat.root.locator('[data-heat-detail]').textContent(),/2 Check-ins/);
  await heat.win.locator('[data-hde-window-menu-button]').click();
  const heatMenu=heat.win.locator('[data-hde-window-menu-panel]');
  await heatMenu.waitFor({state:'visible',timeout:5000});
  const heatMenuLabels=await heatMenu.locator('[data-hde-app-menu-item]:visible').allTextContents();
  assert.equal(heatMenuLabels.some(label=>/\d{4}-\d{2}-\d{2}/.test(label)),false,
    'Individual dates in the 52-week grid must not create hundreds of A-Z menu actions.');
  assert.ok(heatMenuLabels.length<20,'Heatmap menu should expose app actions, not its 364 date cells.');
  await heatMenu.locator('[data-hde-app-menu-close]').click();
  await heatMenu.waitFor({state:'hidden',timeout:5000});
  await heat.root.locator('[data-heat-refresh]').click();
  assert.equal((await heat.root.locator('[data-heat-total]').textContent()).trim(),'3');
  pass('Habit Heatmap: echte Habits-Check-ins werden read-only aggregiert; Tagesdetail und Aktualisieren funktionieren.');
  await closeApp(heat);
  await page.evaluate(value=>window.HalDo.Store.set('haldo_habits_v1',value),oldHabits);

  const utilities=await launch('utilities');
  await utilities.root.locator('[data-util-refresh]').click();
  await page.waitForFunction(()=>document.querySelector('[data-hd-app="utilities"] [data-util-online]')?.textContent!=='—',null,{timeout:5000});
  assert.match(await utilities.root.locator('[data-util-online]').textContent(),/Online|Offline/);
  assert.match(await utilities.root.locator('[data-util-zone]').textContent(),/\S+/);
  assert.match(await utilities.root.locator('[data-hdu-status]').textContent(),/Browserstatus aktualisiert/);
  const utilityCaps=await utilities.root.evaluate(root=>({
    clipboard:root.querySelector('[data-util-clipboard]').textContent,
    storage:root.querySelector('[data-util-estimate]').textContent,
    persistence:root.querySelector('[data-util-persist-api]').textContent,
    clipboardApi:!!(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'),
    persistApi:!!(navigator.storage&&typeof navigator.storage.persist==='function')
  }));
  assert.ok(['Verfügbar','Nicht verfügbar'].includes(utilityCaps.clipboard));
  assert.ok(['Verfügbar','Nicht verfügbar'].includes(utilityCaps.storage));
  assert.ok(['Verfügbar','Nicht verfügbar'].includes(utilityCaps.persistence));
  assert.equal(await utilities.root.locator('[data-util-copy]').isDisabled(),!utilityCaps.clipboard,
    'The clipboard action must be disabled when the browser does not expose Clipboard.writeText.');
  assert.equal(await utilities.root.locator('[data-util-persist-request]').isDisabled(),!utilityCaps.persistApi,
    'The persistent-storage action must be disabled when the browser does not expose Storage.persist.');
  pass('Utilities: Online-Status, Zeitzone und echte Browser-APIs werden ohne versteckte Berechtigungsanfragen angezeigt.');
  await closeApp(utilities);

  const wlan=await launch('wlan-bt');
  await wlan.root.locator('[data-wlan-refresh]').click();
  assert.match(await wlan.root.locator('[data-wlan-online]').textContent(),/Online|Offline/);
  assert.equal((await wlan.root.locator('[data-wlan-native]').textContent()).trim(),'Nicht verbunden');
  const bluetoothApi=await page.evaluate(()=>!!(navigator.bluetooth&&typeof navigator.bluetooth.requestDevice==='function'));
  assert.equal(await wlan.root.locator('[data-wlan-select]').isDisabled(),!bluetoothApi);
  const limits=(await wlan.root.locator('.hdu-info').textContent()).toLowerCase();
  assert.ok(limits.includes('ssid')&&limits.includes('passwort')&&/nicht mit einer ausgelieferten nativen host-app verbunden/.test(limits));
  assert.match(await wlan.root.locator('[data-wlan-type]').textContent(),/\S+/);
  pass('WLAN/Bluetooth: Browser-Netzwerkstatus und Bluetooth-Verfügbarkeit werden ehrlich angezeigt; keine WLAN-Zugangsdaten oder Systemschalter werden vorgetäuscht.');
  await closeApp(wlan);

  await page.setViewportSize({width:390,height:844});
  for(const id of moduleIds){
    const app=await launch(id);
    const metrics=await app.root.evaluate(node=>({client:node.clientWidth,scroll:node.scrollWidth}));
    assert.ok(metrics.scroll<=metrics.client+2,
      'The utility workspace must not create horizontal page overflow at 390px: '+id+' '+JSON.stringify(metrics));
    await closeApp(app);
  }
  pass('Alle fünf Utility-Arbeitsbereiche öffnen sich auch bei 390px ohne horizontales Root-Overflow.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('No uncaught JavaScript browser errors across five utility workspaces.');
  console.log('HalDo Utility Workspaces main-shell Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

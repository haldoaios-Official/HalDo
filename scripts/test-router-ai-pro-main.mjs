import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
    const file=path.resolve(ROOT,'.'+routePath);
    if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
    const stat=await fs.stat(file);
    if(!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
});

let browser;
const errors=[];
const checks=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.addInitScript(()=>{window.__haldoGeoCalls=0;const geo=navigator.geolocation;if(geo){const original=geo.getCurrentPosition.bind(geo);geo.getCurrentPosition=function(){window.__haldoGeoCalls++;return original.apply(this,arguments);};}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.RouterAIPro&&typeof window.HalDo.RouterAIPro.open==='function'),null,{timeout:30000});
  pass('Router-AI-Core und separates App-Modul werden von der Haupt-Shell geladen.');

  const registration=await page.evaluate(()=>{
    const H=window.HalDo;
    return {
      registry:H.Registry.featured.some(item=>item.id==='router-ai-pro'&&item.n==='HalDo Router AI Pro Max Professional'),
      category:H.Master.getCategoryApps('N').some(item=>item&&item.id==='router-ai-pro'),
      route:typeof H.Launch==='function',
      browserAdapter:H.NetworkCore.getRegisteredAdapters().some(item=>item.id==='browser'),
      nativeScan:H.NetworkCore.getCapabilities().items.wifiScan.status,
      simControl:H.NetworkCore.getCapabilities().items.simManagement.status
    };
  });
  assert.deepEqual(registration,{registry:true,category:true,route:true,browserAdapter:true,nativeScan:'unavailable',simControl:'unavailable'});
  pass('Registry, N-Kategorie, Launcher und ehrliche Browser-Capability-Grenzen sind verbunden.');

  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const button=welcome.locator('.h161-button').first();
    if(await button.count()){await button.click();await welcome.waitFor({state:'detached',timeout:10000});}
  }
  await page.evaluate(()=>window.HalDo.Launch({id:'router-ai-pro',n:'HalDo Router AI Pro Max Professional',i:'🌐'}));
  const root=page.locator('.hrp').last();
  await root.waitFor({state:'visible',timeout:10000});
  await root.locator('.hrp-title').filter({hasText:'HalDo Router AI Pro Max Professional'}).waitFor();
  pass('App startet über den echten HalDo-Hauptlauncher.');

  const inventoryTab=root.locator('[data-hrp-tab="devices"]');
  await inventoryTab.click();
  const form=root.locator('[data-hrp-device-form]');
  await form.locator('[name="name"]').fill('Test Heimrouter');
  await form.locator('[name="type"]').selectOption('Router');
  await form.locator('[name="location"]').fill('Wohnzimmer');
  await form.locator('[name="url"]').fill('http://192.168.1.1/');
  await form.locator('[name="notes"]').fill('Testinventar');
  await form.locator('[data-hrp-save]').click();
  await root.getByText('Test Heimrouter',{exact:true}).waitFor();
  let stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.length,1);
  assert.equal(stored.devices[0].managementUrl,'http://192.168.1.1');
  assert.equal('password' in stored.devices[0],false);
  pass('Eigenen Router mit lokaler Management-URL datensparsam im Inventar speichern.');

  await root.locator('[data-hrp-edit]').click();
  await form.locator('[name="name"]').fill('Test Router bearbeitet');
  await form.locator('[data-hrp-save]').click();
  await root.getByText('Test Router bearbeitet',{exact:true}).waitFor();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices[0].name,'Test Router bearbeitet');
  pass('Geräteinventar bearbeiten und gespeicherte Änderungen verifizieren.');

  await form.locator('[name="url"]').fill('http://user:secret@192.168.1.1');
  await form.locator('[name="name"]').fill('Ungültiger Router');
  await form.locator('[data-hrp-save]').click();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices[0].name,'Test Router bearbeitet');
  pass('Management-URLs mit eingebetteten Zugangsdaten werden abgewiesen.');

  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-hrp-delete]').click();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.length,0);
  pass('Eigene Geräte sicher aus dem lokalen Inventar entfernen.');

  const exportPromise=page.waitForEvent('download');
  await root.locator('[data-hrp-export]').click();
  const exported=await exportPromise;
  assert.equal(exported.suggestedFilename(),'haldo-router-ai-inventory.json');
  pass('Geräteinventar als portable JSON-Datei exportieren.');

  const importPayload={schemaVersion:1,devices:[
    {id:'import-router',name:'Import Router',type:'Router',location:'Arbeitszimmer',notes:'Importtest',managementUrl:'http://192.168.1.2',password:'must-not-import'},
    {id:'bad-router',name:'Unzulässiger Eintrag',type:'Router',managementUrl:'http://user:secret@192.168.1.3'}
  ]};
  await root.locator('[data-hrp-import]').setInputFiles({
    name:'haldo-router-inventory.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(importPayload))
  });
  await root.getByText('Import Router',{exact:true}).waitFor();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.length,1);
  assert.equal(stored.devices[0].name,'Import Router');
  assert.equal('password' in stored.devices[0],false);
  pass('JSON-Inventar importieren; ungültige Management-URLs und unbekannte Geheimnisfelder verwerfen.');

  await root.locator('[data-hrp-tab="profiles"]').click();
  await root.locator('[data-hrp-profile="security"]').click();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.profile,'security');
  pass('Profilpräferenz lokal speichern, ohne Betriebssystemnetzwerk zu verändern.');

  await root.locator('[data-hrp-tab="diagnostics"]').click();
  await root.getByText('WLAN-Netzwerksuche',{exact:true}).waitFor();
  await root.getByText('Mobilfunkstatus',{exact:true}).waitFor();
  await root.getByText('Router-Verwaltung',{exact:true}).waitFor();
  pass('Diagnoseansicht weist nicht verfügbare native Hardwarefunktionen explizit aus.');

  const geolocationCalls=await page.evaluate(()=>window.__haldoGeoCalls||0);
  assert.equal(geolocationCalls,0);
  pass('GPS-/Standortfreigabe wird nicht ungefragt beim App-Start angefragt.');

  const adapterProbe=await page.evaluate(async()=>{
    const core=window.HalDo.NetworkCore;
    core.registerAdapter('ci-native', {
      platform:'android',priority:50,isAvailable:()=>true,
      getCapabilities:()=>({wifiScan:{status:'permission-required',source:'CI native adapter',reason:'User consent required'}}),
      getSnapshot:()=>({transport:'wifi',internetReachability:true,signalDbm:-53})
    });
    const caps=core.getCapabilities();
    const snapshot=await core.getSnapshot();
    return {activeAdapter:caps.activeAdapter,wifiScan:caps.items.wifiScan.status,transport:snapshot.transport,internetReachability:snapshot.internetReachability};
  });
  assert.deepEqual(adapterProbe,{activeAdapter:'ci-native',wifiScan:'permission-required',transport:'wifi',internetReachability:true});
  pass('Native Adapter-Vertrag meldet Plattform, echte Fähigkeit und Berechtigungsstatus getrennt (synthetische CI-Fixture, keine Hardwaremessung).');

  assert.deepEqual(errors,[]);
  pass('Keine uncaught Browserfehler während der Kernabläufe.');
  console.log('RESULT '+checks.length+'/'+checks.length+' checks passed.');
}catch(error){
  console.error(error);
  if(errors.length)console.error('BROWSER ERRORS',errors);
  process.exitCode=1;
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

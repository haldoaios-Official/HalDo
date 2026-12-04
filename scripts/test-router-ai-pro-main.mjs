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

  // Register the user's own router.
  await form.locator('[name="name"]').fill('Test Heimrouter');
  await form.locator('[name="type"]').selectOption('Router');
  await form.locator('[name="location"]').fill('Wohnzimmer');
  await form.locator('[name="manufacturer"]').fill('AVM');
  await form.locator('[name="model"]').fill('FRITZ!Box Test');
  await form.locator('[name="managementProtocol"]').selectOption('AVM TR-064');
  await form.locator('[name="url"]').fill('http://192.168.1.1/');
  await form.locator('[name="notes"]').fill('Testinventar');
  await form.locator('[data-hrp-save]').click();
  await root.getByText('Test Heimrouter',{exact:true}).waitFor();
  let stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.length,1);
  const routerId=stored.devices[0].id;
  assert.equal(stored.devices[0].managementUrl,'http://192.168.1.1');
  assert.equal(stored.devices[0].manufacturer,'AVM');
  assert.equal(stored.devices[0].managementProtocol,'AVM TR-064');
  assert.equal('password' in stored.devices[0],false);
  pass('Eigenen Router mit Hersteller, Modell, Verwaltungsprotokoll und lokaler URL datensparsam inventarisieren.');

  // Add a Mesh node below the router in the manually maintained device graph.
  await form.locator('[name="name"]').fill('Test Mesh Node');
  await form.locator('[name="type"]').selectOption('Mesh-System');
  await form.locator('[name="manufacturer"]').fill('AVM');
  await form.locator('[name="model"]').fill('Repeater Test');
  await form.locator('[name="connection"]').selectOption('WLAN');
  await form.locator('[name="parentId"]').selectOption(routerId);
  await form.locator('[name="url"]').fill('');
  await form.locator('[name="notes"]').fill('Mesh topology fixture');
  await form.locator('[data-hrp-save]').click();
  await root.getByText('Test Mesh Node',{exact:true}).waitFor();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  const mesh=stored.devices.find(item=>item.name==='Test Mesh Node');
  assert.ok(mesh);
  assert.equal(mesh.parentId,routerId);
  pass('Mesh-Knoten dem eigenen Router als übergeordnetes Netzwerkgerät zuordnen.');

  // Add a personal endpoint to the same parent router.
  await form.locator('[name="name"]').fill('Test WLAN Laptop');
  await form.locator('[name="type"]').selectOption('PC/Laptop');
  await form.locator('[name="manufacturer"]').fill('Lenovo');
  await form.locator('[name="model"]').fill('ThinkPad Test');
  await form.locator('[name="connection"]').selectOption('WLAN');
  await form.locator('[name="parentId"]').selectOption(routerId);
  await form.locator('[name="notes"]').fill('Personal endpoint fixture');
  await form.locator('[data-hrp-save]').click();
  await root.getByText('Test WLAN Laptop',{exact:true}).waitFor();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  const laptop=stored.devices.find(item=>item.name==='Test WLAN Laptop');
  assert.equal(laptop.parentId,routerId);
  assert.equal(laptop.model,'ThinkPad Test');
  pass('Eigenes Endgerät (Laptop) mit Standort-/Herstellerdaten und Router-Zuordnung erfassen.');

  // A router cannot be placed below its own mesh child: reject circular topology.
  const routerEdit=()=>root.locator('[data-hrp-edit="'+routerId+'"]');
  await routerEdit().click();
  await form.locator('[name="parentId"]').selectOption(mesh.id);
  await form.locator('[data-hrp-save]').click();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.find(item=>item.id===routerId).parentId,'');
  pass('Zyklische Mesh-/Router-Elternbeziehungen werden vor dem Speichern abgewiesen.');

  // Edit the router without changing its stable identity or its child links.
  await form.locator('[name="parentId"]').selectOption('');
  await form.locator('[name="name"]').fill('Test Router bearbeitet');
  await form.locator('[data-hrp-save]').click();
  await root.getByText('Test Router bearbeitet',{exact:true}).waitFor();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.find(item=>item.id===routerId).name,'Test Router bearbeitet');
  assert.equal(stored.devices.find(item=>item.name==='Test WLAN Laptop').parentId,routerId);
  pass('Geräte bearbeiten und stabile Eltern-/Kind-Zuordnungen beibehalten.');

  // Credentials embedded into a management URL must never be accepted or persisted.
  await routerEdit().click();
  await form.locator('[name="url"]').fill('http://user:secret@192.168.1.1');
  await form.locator('[name="name"]').fill('Ungültiger Router');
  await form.locator('[data-hrp-save]').click();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.find(item=>item.id===routerId).name,'Test Router bearbeitet');
  assert.equal(stored.devices.find(item=>item.id===routerId).managementUrl,'http://192.168.1.1');
  pass('Management-URLs mit eingebetteten Zugangsdaten werden abgewiesen.');

  const exportPromise=page.waitForEvent('download');
  await root.locator('[data-hrp-export]').click();
  const exported=await exportPromise;
  assert.equal(exported.suggestedFilename(),'haldo-router-ai-inventory.json');
  pass('Gerätegraph mit Router, Mesh-Knoten und Endgerät als portable JSON-Datei exportieren.');

  const importPayload={schemaVersion:1,devices:[
    {id:'import-router',name:'Import Router',type:'Router',manufacturer:'AVM',managementProtocol:'AVM TR-064',location:'Arbeitszimmer',notes:'Importtest',managementUrl:'http://192.168.1.2',password:'must-not-import'},
    {id:'import-mesh',name:'Import Mesh',type:'Mesh-System',manufacturer:'AVM',parentId:'import-router',connection:'WLAN'},
    {id:'bad-router',name:'Unzulässiger Eintrag',type:'Router',managementUrl:'http://user:secret@192.168.1.3'}
  ]};
  await root.locator('[data-hrp-import]').setInputFiles({
    name:'haldo-router-inventory.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(importPayload))
  });
  await root.getByText('Import Router',{exact:true}).waitFor();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.length,5);
  const importedRouter=stored.devices.find(item=>item.name==='Import Router');
  const importedMesh=stored.devices.find(item=>item.name==='Import Mesh');
  assert.ok(importedRouter&&importedMesh);
  assert.equal(importedMesh.parentId,importedRouter.id);
  assert.equal('password' in importedRouter,false);
  assert.equal(stored.devices.some(item=>item.name==='Unzulässiger Eintrag'),false);
  pass('JSON-Import erhält Mesh-Beziehungen, verwirft unsichere URLs und übernimmt keine Geheimnisfelder.');

  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1'));
    const record=state.devices.find(item=>item.name==='Import Router');
    record.password='tampered-password';
    record.wifiPsk='tampered-wifi-secret';
    record.apiKey='tampered-api-key';
    localStorage.setItem('haldo.router-ai-pro.v1',JSON.stringify(state));
  });
  const sanitized=await page.evaluate(()=>window.HalDo.RouterAIPro.getInventory());
  const sanitizedImported=sanitized.find(item=>item.name==='Import Router');
  assert.ok(sanitizedImported);
  assert.equal('password' in sanitizedImported,false);
  assert.equal('wifiPsk' in sanitizedImported,false);
  assert.equal('apiKey' in sanitizedImported,false);
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  const persistedSanitized=stored.devices.find(item=>item.name==='Import Router');
  assert.equal('password' in persistedSanitized,false);
  assert.equal('wifiPsk' in persistedSanitized,false);
  assert.equal('apiKey' in persistedSanitized,false);
  const sanitizedExportPromise=page.waitForEvent('download');
  await root.locator('[data-hrp-export]').click();
  const sanitizedDownload=await sanitizedExportPromise;
  const sanitizedPath=await sanitizedDownload.path();
  const sanitizedFile=JSON.parse(await fs.readFile(sanitizedPath,'utf8'));
  const sanitizedFileRouter=sanitizedFile.devices.find(item=>item.name==='Import Router');
  assert.equal('password' in sanitizedFileRouter,false);
  assert.equal('wifiPsk' in sanitizedFileRouter,false);
  assert.equal('apiKey' in sanitizedFileRouter,false);
  pass('Manipulierte LocalStorage-Geheimnisfelder werden beim Lesen, Speichern und Export verworfen.');

  // Removing a parent keeps the other device records and clears only the direct parent link.
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-hrp-delete="'+routerId+'"]') .click();
  stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.router-ai-pro.v1')));
  assert.equal(stored.devices.some(item=>item.id===routerId),false);
  assert.equal(stored.devices.find(item=>item.name==='Test Mesh Node').parentId,'');
  assert.equal(stored.devices.find(item=>item.name==='Test WLAN Laptop').parentId,'');
  pass('Beim Entfernen eines Routers bleiben Geräte erhalten und verlieren nur die verwaiste Elternzuordnung.');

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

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
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.RouterAIPro&&window.HalDo.DeviceHub&&window.HalDo.CarKITT&&window.HalDo.SecurityCameraAI&&window.HalDo.AIDeviceBridge),null,{timeout:30000});
  pass('Router-AI-Core und separates App-Modul werden von der Haupt-Shell geladen.');

  const registration=await page.evaluate(()=>{
    const H=window.HalDo;
    return {
      registry:H.Registry.featured.some(item=>item.id==='router-ai-pro'&&item.n==='HalDo Router AI Pro Max Professional'),
      category:H.Master.getCategoryApps('N').some(item=>item&&item.id==='router-ai-pro'),
      kittRegistry:H.Registry.featured.some(item=>item.id==='car-kitt-ai-pro'),
      kittCategory:H.Master.getCategoryApps('C').some(item=>item&&item.id==='car-kitt-ai-pro'),
      cameraRegistry:H.Registry.featured.some(item=>item.id==='security-camera-ai-pro'),
      cameraCategory:H.Master.getCategoryApps('R').some(item=>item&&item.id==='security-camera-ai-pro'),
      route:typeof H.Launch==='function',
      browserAdapter:H.NetworkCore.getRegisteredAdapters().some(item=>item.id==='browser'),
      nativeScan:H.NetworkCore.getCapabilities().items.wifiScan.status,
      simControl:H.NetworkCore.getCapabilities().items.simManagement.status,
      wifiStaAp:H.NetworkCore.getCapabilities().items.wifiStationHotspotConcurrency.status,
      hubVersion:H.DeviceHub.version,
      hubModules:H.DeviceHub.getSnapshot().moduleCount,
      livingIdentity:!!(H.LivingIdentity&&typeof H.LivingIdentity.setActivity==='function'),
      identityBridge:!!(H.IdentityBridge&&typeof H.IdentityBridge.sync==='function'),
      bridge:typeof H.AIDeviceBridge.getContext==='function'
    };
  });
  assert.deepEqual(registration,{
    registry:true,category:true,kittRegistry:true,kittCategory:true,cameraRegistry:true,cameraCategory:true,
    route:true,browserAdapter:true,nativeScan:'unavailable',simControl:'unavailable',
    wifiStaAp:'unavailable',hubVersion:'1.0.0',hubModules:3,livingIdentity:true,identityBridge:true,bridge:true
  });
  pass('Router, K.I.T.T. und Kamera-App sind getrennt registriert; Device Hub, Jarvis-Brücke und WLAN/Hotspot-Fähigkeitsgrenze sind verbunden.');

  const welcome=page.locator('#haldo-v161-welcome');
  // v161 schedules the one-time OS welcome 260 ms after its script loads.
  // Wait for that real startup overlay instead of racing it with the app welcome:
  // otherwise the delayed startup callback can replace the app overlay and drop its launch callback.
  await welcome.waitFor({state:'visible',timeout:15000});
  const startupButton=welcome.locator('.h161-button').first();
  await startupButton.waitFor({state:'visible',timeout:5000});
  await startupButton.click();
  await welcome.waitFor({state:'detached',timeout:10000});
  await page.evaluate(()=>window.HalDo.Launch({id:'router-ai-pro',n:'HalDo Router AI Pro Max Professional',i:'🌐'}));
  await page.waitForFunction(()=>{
    const overlay=document.getElementById('haldo-v161-welcome');
    return !!overlay&&overlay.dataset.haldoAppWelcome==='true'&&
      overlay.dataset.haldoWelcomeAppId==='router-ai-pro';
  },null,{timeout:10000});
  assert.equal(await page.locator('.hrp').count(),0,
    'Router AI workspace must remain closed until the user confirms its app Welcome.');
  await page.locator('#haldo-v161-welcome .h161-button').click();
  const root=page.locator('.hrp').last();
  await root.waitFor({state:'visible',timeout:15000});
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

  // Device Hub exposes all three distinct device apps and does not claim live pairing.
  const hubBefore=await page.evaluate(()=>window.HalDo.DeviceHub.getSnapshot());
  assert.equal(hubBefore.moduleCount,3);
  assert.equal(hubBefore.liveModuleCount,0);
  assert.deepEqual(hubBefore.modules.map(item=>item.id).sort(),['car-kitt-ai-pro','router-ai-pro','security-camera-ai-pro']);
  assert.ok(hubBefore.modules.every(item=>item.status.status==='inventory-only'));
  const jarvisSkills=await page.evaluate(()=>window.HalDo.Jarvis.listSkills());
  for(const skillId of ['device-hub-summary','device-hub-connected-apps','device-hub-device-control','device-hub-cyborg-activity','car-kitt-status','security-camera-inventory']){
    assert.ok(jarvisSkills.some(item=>item.id===skillId),'Missing Jarvis device integration skill: '+skillId);
  }
  assert.equal(jarvisSkills.find(item=>item.id==='device-hub-device-control').risk,'blocked');
  assert.equal(jarvisSkills.find(item=>item.id==='device-hub-cyborg-activity').risk,'safe');
  const cyborgProbe=await page.evaluate(()=>{
    const bridge=window.HalDo.AIDeviceBridge;
    const valid=bridge.setCyborgActivity('thinking');
    const invalid=bridge.setCyborgActivity('run-arbitrary-code');
    const afterInvalid=window.HalDo.LivingIdentity.getSettings().emotion;
    const restored=bridge.setCyborgActivity('friendly');
    return {valid,invalid,afterInvalid,restored,finalEmotion:window.HalDo.LivingIdentity.getSettings().emotion};
  });
  assert.deepEqual(cyborgProbe,{valid:true,invalid:false,afterInvalid:'thinking',restored:true,finalEmotion:'friendly'});
  pass('Jarvis-/Cyborg-Brücke steuert ausschließlich allow-list Avatarzustände und lehnt unbekannte Zustände ab.');
  pass('Gemeinsamer HalDo Device Hub registriert Router, K.I.T.T. und Kamera; Jarvis erhält read-only Status-Skills und gesperrte Fernsteuerung.');

  // The Device Hub action contract refuses unconfirmed and blocked changes.
  let actionFixtureRuns=0;
  await page.evaluate(()=>{
    window.__haldoTestHubActionRuns=0;
    window.HalDo.DeviceHub.registerModule({
      id:'test-device-hub-fixture',name:'CI action gate fixture',domain:'test',
      getStatus:()=>({status:'inventory-only',source:'CI fixture',summary:'No physical device',live:false}),
      actions:[
        {id:'confirm-action',name:'Confirm action',risk:'confirm',run:()=>{window.__haldoTestHubActionRuns++;return 'confirmed';}},
        {id:'blocked-action',name:'Blocked action',risk:'blocked',run:()=>{window.__haldoTestHubActionRuns++;return 'should-not-run';}}
      ]
    });
  });
  let actionResult=await page.evaluate(()=>window.HalDo.DeviceHub.requestAction('test-device-hub-fixture','confirm-action'));
  assert.equal(actionResult.status,'confirmation-required');
  actionResult=await page.evaluate(()=>window.HalDo.DeviceHub.requestAction('test-device-hub-fixture','blocked-action',{confirmed:true}));
  assert.equal(actionResult.status,'blocked');
  actionResult=await page.evaluate(()=>window.HalDo.DeviceHub.requestAction('test-device-hub-fixture','confirm-action',{confirmed:true}));
  assert.equal(actionResult.ok,true);
  assert.equal(await page.evaluate(()=>window.__haldoTestHubActionRuns),1);
  pass('Device Hub verlangt ausdrückliche Bestätigung und blockiert gesperrte Aktionen.');

  // Test the Router AI -> Living Identity UI while the Router window is still active.
  await root.locator('[data-hrp-tab="integrations"]').click();
  await root.locator('[data-hrp-cyborg-activity="thinking"]').click();
  assert.equal(await page.evaluate(()=>window.HalDo.LivingIdentity.getSettings().emotion),'thinking');
  await page.evaluate(()=>window.HalDo.AIDeviceBridge.setCyborgActivity('friendly'));
  pass('Router AI steuert den vorhandenen HalDo Cyborg-/Living-Identity-Zustand über die sichtbare App-Oberfläche.');

  // Open the separately registered K.I.T.T. app and save a local vehicle/service profile.
  await page.evaluate(()=>window.HalDo.Launch({id:'car-kitt-ai-pro',n:'HalDo Car K.I.T.T. AI Pro Max',i:'🚗'}));
  await page.waitForFunction(()=>{
    const overlay=document.getElementById('haldo-v161-welcome');
    return !!overlay&&overlay.dataset.haldoAppWelcome==='true'&&overlay.dataset.haldoWelcomeAppId==='car-kitt-ai-pro';
  },null,{timeout:10000});
  await page.locator('#haldo-v161-welcome .h161-button').click();
  const kitt=page.locator('.hkitt').last();
  await kitt.waitFor({state:'visible',timeout:10000});
  const kittCyborgButton=kitt.locator('[data-kitt-cyborg="listening"]');
  await kittCyborgButton.waitFor({state:'visible'});
  await kittCyborgButton.click();
  assert.equal(await page.evaluate(()=>window.HalDo.LivingIdentity.getSettings().emotion),'listening');
  await page.evaluate(()=>window.HalDo.AIDeviceBridge.setCyborgActivity('friendly'));
  await kitt.locator('.hkitt-nav [data-tab="vehicles"]').click();
  const vehicleForm=kitt.locator('[data-vehicle-form]');
  await vehicleForm.locator('[name="name"]').fill('CI Testwagen');
  await vehicleForm.locator('[name="make"]').fill('HalDo Motors');
  await vehicleForm.locator('[name="model"]').fill('KITT Test');
  await vehicleForm.locator('[name="year"]').fill('2024');
  await vehicleForm.locator('[name="notes"]').fill('Synthetic profile only');
  await vehicleForm.locator('button[type="submit"]').click();
  await kitt.locator('.hkitt-main').getByText('CI Testwagen',{exact:true}).waitFor();
  let carState=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.car-kitt.v1')));
  assert.equal(carState.vehicles.length,1);
  assert.equal(carState.vehicles[0].model,'KITT Test');
  assert.equal(carState.vehicles[0].connection,'not-connected');
  assert.equal(carState.vehicles[0].telemetry,'not-available');
  assert.equal('vin' in carState.vehicles[0],false);
  await kitt.locator('.hkitt-nav [data-tab="service"]').click();
  const serviceForm=kitt.locator('[data-service-form]');
  await serviceForm.locator('[name="type"]').selectOption('Inspektion');
  await serviceForm.locator('[name="notes"]').fill('Synthetic service test');
  await serviceForm.locator('button[type="submit"]').click();
  carState=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.car-kitt.v1')));
  assert.equal(carState.service.length,1);
  assert.equal(carState.service[0].notes,'Synthetic service test');
  assert.equal((await page.evaluate(()=>window.HalDo.CarKITT.getStatus())).live,false);
  pass('K.I.T.T. speichert Fahrzeugprofil und Wartungshistorie; Telemetrie bleibt korrekt als nicht verbunden markiert.');

  // Open the separately registered camera app and verify its inventory / URL safety boundary.
  await page.evaluate(()=>window.HalDo.Launch({id:'security-camera-ai-pro',n:'HalDo Überwachungskamera AI Pro Max',i:'📹'}));
  await page.waitForFunction(()=>{
    const overlay=document.getElementById('haldo-v161-welcome');
    return !!overlay&&overlay.dataset.haldoAppWelcome==='true'&&overlay.dataset.haldoWelcomeAppId==='security-camera-ai-pro';
  },null,{timeout:10000});
  await page.locator('#haldo-v161-welcome .h161-button').click();
  const cameras=page.locator('.hcam').last();
  await cameras.waitFor({state:'visible',timeout:10000});
  await cameras.locator('[data-tab="inventory"]').click();
  const cameraForm=cameras.locator('[data-camera-form]');
  await cameraForm.locator('[name="name"]').fill('CI Testkamera');
  await cameraForm.locator('[name="vendor"]').fill('ONVIF Test Vendor');
  await cameraForm.locator('[name="model"]').fill('Profile T fixture');
  await cameraForm.locator('[name="site"]').fill('Test entrance');
  await cameraForm.locator('[name="protocol"]').selectOption('ONVIF Profile T');
  await cameraForm.locator('[name="managementUrl"]').fill('https://camera.local/admin');
  await cameraForm.locator('[name="notes"]').fill('Synthetic inventory only');
  await cameraForm.locator('button[type="submit"]').click();
  await cameras.getByText('CI Testkamera',{exact:true}).waitFor();
  let cameraState=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.security-camera.v1')));
  assert.equal(cameraState.cameras.length,1);
  assert.equal(cameraState.cameras[0].status,'inventory-only');
  assert.equal(cameraState.cameras[0].managementUrl,'https://camera.local/admin');
  await cameras.locator('[data-tab="inventory"]').click();
  await cameraForm.locator('[name="managementUrl"]').fill('https://admin:secret@camera.local/path?token=do-not-store');
  await cameraForm.locator('[name="name"]').fill('Unsafe camera');
  await cameraForm.locator('button[type="submit"]').click();
  cameraState=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo.security-camera.v1')));
  assert.equal(cameraState.cameras.length,1);
  assert.equal(cameraState.cameras[0].name,'CI Testkamera');
  assert.equal((await page.evaluate(()=>window.HalDo.SecurityCameraAI.getStatus())).live,false);
  pass('Kamera-App speichert autorisierte Metadaten, lehnt URL-Zugangsdaten/Token ab und behauptet keinen Live-Stream.');

  // Verify that the shared Hub reflects the newly stored local inventories while live remains false.
  const hubAfter=await page.evaluate(()=>window.HalDo.DeviceHub.getSnapshot());
  const carModule=hubAfter.modules.find(item=>item.id==='car-kitt-ai-pro');
  const cameraModule=hubAfter.modules.find(item=>item.id==='security-camera-ai-pro');
  assert.ok(carModule&&cameraModule);
  assert.match(carModule.status.summary,/1 lokale Fahrzeugprofile/);
  assert.match(cameraModule.status.summary,/1 autorisierte Kamera-Profile/);
  assert.equal(hubAfter.liveModuleCount,0);
  pass('Zentraler Hub aktualisiert Fahrzeug-/Kamerazusammenfassungen, ohne Geräteverbindungen zu simulieren.');

  const adapterProbe=await page.evaluate(async()=>{
    const core=window.HalDo.NetworkCore;
    core.registerAdapter('ci-native', {
      platform:'android',priority:50,isAvailable:()=>true,
      getCapabilities:()=>({wifiScan:{status:'permission-required',source:'CI native adapter',reason:'User consent required'},wifiStationHotspotConcurrency:{status:'supported',source:'CI synthetic adapter fixture',reason:'Test contract only; not physical hardware evidence'}}),
      getSnapshot:()=>({transport:'wifi',internetReachability:true,signalDbm:-53})
    });
    const caps=core.getCapabilities();
    const snapshot=await core.getSnapshot();
    return {activeAdapter:caps.activeAdapter,wifiScan:caps.items.wifiScan.status,wifiStaAp:caps.items.wifiStationHotspotConcurrency.status,transport:snapshot.transport,internetReachability:snapshot.internetReachability};
  });
  assert.deepEqual(adapterProbe,{activeAdapter:'ci-native',wifiScan:'permission-required',wifiStaAp:'supported',transport:'wifi',internetReachability:true});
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

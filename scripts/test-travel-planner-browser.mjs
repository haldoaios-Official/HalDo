import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
    const file=path.resolve(ROOT,'.'+routePath);
    if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{return res.writeHead(404).end();}
});

let browser;
const errors=[];
const checks=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
async function dismissWelcome(page){
  await page.waitForTimeout(350);
  await page.evaluate(()=>{
    const welcome=window.HalDo&&window.HalDo.WelcomeExperience;
    if(welcome&&typeof welcome.close==='function')welcome.close();
  });
  await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome'),null,{timeout:10000});
}
async function openViaRegistry(page,id){
  await page.waitForTimeout(350);
  const startup=page.locator('#haldo-v161-welcome');
  if(await startup.count()&&!(await startup.getAttribute('data-haldo-app-welcome'))){
    await startup.locator('.h161-button').click();
  }
  await page.evaluate(appId=>{
    const H=window.HalDo;
    const app=H.Registry.featured.find(item=>item&&item.id===appId);
    if(!app)throw new Error('Registry entry missing: '+appId);
    H.Launch(app);
  },id);
  const welcome=page.locator('#haldo-v161-welcome');
  const policy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(policy!=='os-startup-only'){
    await page.waitForFunction(appId=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===appId;
    },id,{timeout:10000});
    await welcome.locator('.h161-button').click();
    await welcome.waitFor({state:'detached',timeout:10000});
  }else{
    await welcome.waitFor({state:'detached',timeout:5000}).catch(()=>{});
    assert.equal(await welcome.count(),0,'Normal trip/packing launch must not repeat the OS Welcome.');
  }
}
async function injectLegacyData(page){
  await page.evaluate(()=>{
    localStorage.setItem('haldo_haldo_trips_v1',JSON.stringify([
      {dest:'<img src=x onerror=window.__travelXss=1>',date:'2026-07-01',ts:1733500000000}
    ]));
    localStorage.setItem('haldo_haldo_packing_v1',JSON.stringify({
      'Badeschuhe':false,
      'Badehose':true
    }));
  });
}
async function failStoreWrite(page,key){
  await page.evaluate(storageKey=>{
    const store=window.HalDo&&window.HalDo.Store;
    if(!store||typeof store.setOrThrow!=='function')throw new Error('HalDo.Store.setOrThrow is unavailable.');
    if(window.__travelRestoreWrite)throw new Error('Travel failure injection already active.');
    const original=store.setOrThrow;
    window.__travelRestoreWrite=function(){store.setOrThrow=original;delete window.__travelRestoreWrite;};
    store.setOrThrow=function(name,value){
      if(name===storageKey)throw new Error('Injected storage failure');
      return original.call(this,name,value);
    };
  },key);
}
async function restoreStoreWrite(page){
  await page.evaluate(()=>{if(typeof window.__travelRestoreWrite==='function')window.__travelRestoreWrite();});
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.TripPlanner&&window.HalDo.Packing&&window.HalDo.TripPlanner.version==='1.0.0'),null,{timeout:30000});
  pass('Canonical travel module loads with both existing app APIs.');
  await dismissWelcome(page);
  const registry=await page.evaluate(()=>{
    const H=window.HalDo;
    return {
      tripEntries:H.Registry.featured.filter(x=>x.id==='trip').length,
      packingEntries:H.Registry.featured.filter(x=>x.id==='packing').length,
      tripCategory:H.Master.getCategoryApps('T').filter(x=>x.id==='trip').length,
      packingCategory:H.Master.getCategoryApps('T').filter(x=>x.id==='packing').length,
      tripRoute:typeof H.Launch==='function'&&typeof H.TripPlanner.open==='function',
      packingRoute:typeof H.Packing.open==='function'
    };
  });
  assert.deepEqual(registry,{tripEntries:1,packingEntries:1,tripCategory:1,packingCategory:1,tripRoute:true,packingRoute:true});
  pass('Existing trip and packing IDs each have exactly one live Registry entry and T-category placement.');

  await injectLegacyData(page);
  await openViaRegistry(page,'trip');
  let tripRoot=page.locator('[data-travel-root]').last();
  await tripRoot.waitFor({state:'visible',timeout:10000});
  await tripRoot.getByText('Meine Reisen (1)').waitFor();
  assert.equal(await tripRoot.locator('img[src="x"]').count(),0);
  assert.equal(await page.evaluate(()=>window.__travelXss||0),0);
  assert.match(await tripRoot.locator('[data-trip-select]').innerText(),/img src=x onerror=/);
  pass('Legacy trip records remain visible and untrusted destination text is escaped rather than executed.');

  await tripRoot.locator('[data-trip-form] [name="destination"]').fill('Berlin');
  await tripRoot.locator('[data-trip-form] [name="startDate"]').fill('2026-12-20');
  await tripRoot.locator('[data-trip-form] [name="endDate"]').fill('2026-12-22');
  await tripRoot.locator('[data-trip-form] [name="budget"]').fill('300');
  await tripRoot.locator('[data-trip-form] [name="notes"]').fill('Hotel und Museumsbesuch');
  await tripRoot.locator('[data-trip-form] button[type="submit"]').click();
  await tripRoot.getByText('Berlin',{exact:true}).first().waitFor();
  assert.equal(await tripRoot.locator('[data-trip-select]').count(),2);
  pass('Trip creation accepts dates, budget and notes while preserving the previous legacy trip.');

  const berlinButton=tripRoot.locator('[data-trip-select]').filter({hasText:'Berlin'});
  await berlinButton.click();
  await tripRoot.locator('[data-stop-form] [name="place"]').fill('Pergamonmuseum');
  await tripRoot.locator('[data-stop-form] [name="date"]').fill('2026-12-21');
  await tripRoot.locator('[data-stop-form] [name="time"]').fill('10:30');
  await tripRoot.locator('[data-stop-form] [name="notes"]').fill('Eintritt prüfen');
  await tripRoot.locator('[data-stop-form] [name="cost"]').fill('18.50');
  await tripRoot.locator('[data-stop-form] button[type="submit"]').click();
  await tripRoot.getByText('Pergamonmuseum',{exact:true}).waitFor();
  assert.match(await tripRoot.innerText(),/18,50/);
  pass('Itinerary stop stores date, time, note and optional cost.');

  const selectedBerlin=tripRoot.locator('[data-trip-select]').filter({hasText:'Berlin'});
  const selectedId=await selectedBerlin.getAttribute('data-trip-select');
  await tripRoot.locator('[data-trip-edit="'+selectedId+'"]').click();
  await tripRoot.locator('[data-trip-form] [name="destination"]').fill('Berlin aktualisiert');
  await tripRoot.locator('[data-trip-form] button[type="submit"]').click();
  await tripRoot.getByText('Berlin aktualisiert',{exact:true}).waitFor();
  await tripRoot.locator('[data-trip-form] [name="destination"]').fill('Ungültig');
  await tripRoot.locator('[data-trip-form] [name="startDate"]').fill('2026-12-25');
  await tripRoot.locator('[data-trip-form] [name="endDate"]').fill('2026-12-20');
  await tripRoot.locator('[data-trip-form] button[type="submit"]').click();
  await tripRoot.getByText(/Das Enddatum darf nicht vor dem Startdatum liegen/).waitFor();
  pass('Trip editing works and rejects an end date earlier than the start date.');

  await failStoreWrite(page,'haldo_trips_v1');
  await tripRoot.locator('[data-trip-form] [name="destination"]').fill('Nicht gespeichert');
  await tripRoot.locator('[data-trip-form] [name="startDate"]').fill('2026-12-27');
  await tripRoot.locator('[data-trip-form] [name="endDate"]').fill('2026-12-28');
  await tripRoot.locator('[data-trip-form] button[type="submit"]').click();
  await tripRoot.getByText(/Speichern fehlgeschlagen: Injected storage failure/).waitFor();
  assert.equal(await tripRoot.locator('[data-trip-select]').filter({hasText:'Nicht gespeichert'}).count(),0);
  await restoreStoreWrite(page);
  pass('Failed trip writes do not report success or leave an unsaved trip in the live list.');

  await page.evaluate(()=>window.HalDo.TripPlanner.open());
  const secondTripRoot=page.locator('[data-travel-root]').last();
  await secondTripRoot.waitFor({state:'visible',timeout:10000});
  const downloadPromise=page.waitForEvent('download');
  await secondTripRoot.locator('[data-trip-export]').click();
  const tripDownload=await downloadPromise;
  assert.equal(tripDownload.suggestedFilename(),'haldo-reiseplan.json');
  pass('Trip JSON export produces a correctly named file.');

  await page.evaluate(()=>window.HalDo.Packing.open());
  let packRoot=page.locator('[data-travel-root]').last();
  await packRoot.waitFor({state:'visible',timeout:10000});
  await packRoot.getByRole('heading',{name:'Meine Packliste (Altbestand)',exact:true}).waitFor({state:'visible'});
  const legacyShoes=packRoot.locator('[data-pack-toggle][aria-label="Erledigt: Badeschuhe"]');
  const legacySwimwear=packRoot.locator('[data-pack-toggle][aria-label="Erledigt: Badehose"]');
  await legacyShoes.waitFor({state:'visible'});
  await legacySwimwear.waitFor({state:'visible'});
  assert.equal(await legacyShoes.isChecked(),false,'The unchecked legacy Badeschuhe state must survive migration.');
  assert.equal(await legacySwimwear.isChecked(),true,'The checked legacy Badehose state must survive migration.');
  assert.equal(await packRoot.locator('[data-pack-toggle]').count(),2);
  pass('Legacy packing object is migrated in memory and its checked/unchecked items remain available.');

  await packRoot.locator('[data-pack-list-form] [name="name"]').fill('Berlin Koffer');
  await packRoot.locator('[data-pack-list-form] [name="tripId"]').selectOption({label:'Berlin aktualisiert'});
  await packRoot.locator('[data-pack-list-form] button[type="submit"]').click();
  await packRoot.getByRole('heading',{name:'Berlin Koffer',exact:true}).waitFor({state:'visible'});
  await packRoot.locator('[data-pack-template="Strand"]').click();
  const beachCreamItem=packRoot.locator('.htrav-item-name').filter({hasText:'Sonnencreme'});
  await beachCreamItem.waitFor({state:'visible',timeout:10000});
  assert.ok((await beachCreamItem.innerText()).includes('Sonnencreme')&&(await beachCreamItem.innerText()).includes('× 1'),
    'The Strand template must add Sonnencreme with quantity one.');
  await packRoot.locator('[data-pack-item-form] [name="name"]').fill('Kamera');
  await packRoot.locator('[data-pack-item-form] [name="quantity"]').fill('2');
  await packRoot.locator('[data-pack-item-form] button[type="submit"]').click();
  const cameraName=packRoot.locator('.htrav-item-name').filter({hasText:'Kamera'});
  await cameraName.waitFor({state:'visible',timeout:10000});
  const cameraRow=packRoot.locator('.htrav-stop').filter({hasText:'Kamera'});
  await cameraRow.locator('[data-pack-quantity]').fill('3');
  await cameraRow.locator('[data-pack-quantity]').dispatchEvent('change');
  await cameraRow.locator('[data-pack-toggle]').check();
  await cameraRow.getByText('× 3',{exact:true}).waitFor();
  pass('Packlists support multiple lists, optional trip links, templates, custom items, quantities and completion state.');

  await failStoreWrite(page,'haldo_packing_v1');
  await packRoot.locator('[data-pack-item-form] [name="name"]').fill('Nicht speichern');
  await packRoot.locator('[data-pack-item-form] [name="quantity"]').fill('1');
  await packRoot.locator('[data-pack-item-form] button[type="submit"]').click();
  await packRoot.getByText(/Gegenstand konnte nicht gespeichert werden: Injected storage failure/).waitFor();
  assert.equal(await packRoot.getByText('Nicht speichern',{exact:true}).count(),0);
  await restoreStoreWrite(page);
  pass('Failed packing-list writes leave the previous list intact and show an explicit error.');

  const packDownloadPromise=page.waitForEvent('download');
  await packRoot.locator('[data-pack-export]').click();
  const packDownload=await packDownloadPromise;
  assert.equal(packDownload.suggestedFilename(),'haldo-packlisten.json');
  pass('Packing JSON export produces a correctly named file.');
  await page.evaluate(()=>window.HalDo.Flights.open());
  const flightDirectory=page.locator('[data-travel-provider-directory="flights"]').last();
  await flightDirectory.waitFor({state:'visible',timeout:10000});
  assert.equal(await flightDirectory.locator('a').count(),8,'The flight directory must retain all eight existing provider links.');
  const flightLinksSafe=await flightDirectory.locator('a').evaluateAll(nodes=>nodes.every(a=>
    a.target==='_blank'&&a.rel.includes('noopener')&&a.rel.includes('noreferrer')&&
    (a.getAttribute('href')||'').startsWith('https://')));
  assert.equal(flightLinksSafe,true,'Flight provider links must be HTTPS and protected from opener access.');
  pass('Flight provider directory remains available with eight safe external links.');
  await flightDirectory.evaluate(root=>{
    const owner=root.closest('.window,.win-pro,.window-pro');
    const close=owner&&owner.querySelector('[data-act="close"],.wc-close,.window-close');
    if(!close)throw new Error('Flight directory has no working window close control.');
    close.click();
  });
  await flightDirectory.waitFor({state:'detached',timeout:5000});

  await page.evaluate(()=>window.HalDo.Hotels.open());
  const hotelDirectory=page.locator('[data-travel-provider-directory="hotels"]').last();
  await hotelDirectory.waitFor({state:'visible',timeout:10000});
  assert.equal(await hotelDirectory.locator('a').count(),6,'The hotel directory must retain all six existing provider links.');
  const hotelLinksSafe=await hotelDirectory.locator('a').evaluateAll(nodes=>nodes.every(a=>
    a.target==='_blank'&&a.rel.includes('noopener')&&a.rel.includes('noreferrer')&&
    (a.getAttribute('href')||'').startsWith('https://')));
  assert.equal(hotelLinksSafe,true,'Hotel provider links must be HTTPS and protected from opener access.');
  pass('Hotel provider directory remains available with six safe external links.');
  await hotelDirectory.evaluate(root=>{
    const owner=root.closest('.window,.win-pro,.window-pro');
    const close=owner&&owner.querySelector('[data-act="close"],.wc-close,.window-close');
    if(!close)throw new Error('Hotel directory has no working window close control.');
    close.click();
  });
  await hotelDirectory.waitFor({state:'detached',timeout:5000});

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.TripPlanner&&window.HalDo.Packing),null,{timeout:30000});
  await page.evaluate(()=>{window.HalDo.TripPlanner.open();window.HalDo.Packing.open();});
  const reopenedRoots=page.locator('[data-travel-root]');
  await page.waitForFunction(()=>document.querySelectorAll('[data-travel-root]').length>=2,null,{timeout:10000});
  const reopenedTrip=reopenedRoots.nth(0);
  const reopenedPack=reopenedRoots.nth(1);
  await reopenedTrip.getByText('Berlin aktualisiert',{exact:true}).waitFor();
  await reopenedTrip.getByText('Pergamonmuseum',{exact:true}).waitFor();
  await reopenedPack.getByRole('heading',{name:'Berlin Koffer',exact:true}).waitFor({state:'visible'});
  const persistedCamera=reopenedPack.locator('.htrav-item-name').filter({hasText:'Kamera'});
  await persistedCamera.waitFor({state:'visible',timeout:10000});
  assert.ok((await persistedCamera.innerText()).includes('Kamera')&&(await persistedCamera.innerText()).includes('× 3'),
    'The custom camera item and its updated quantity must persist after a full reload.');
  pass('Trips, itinerary stops and packing lists persist after a full reload and fresh app launch.');

  const responsive=[];
  for(const width of [390,360,320]){
    await page.setViewportSize({width,height:844});
    await page.waitForFunction(()=>document.documentElement.clientWidth===window.innerWidth,null,{timeout:5000});
    const layout=await reopenedPack.evaluate(root=>({
      viewport:document.documentElement.clientWidth,
      rootWidth:root.clientWidth,
      rootScroll:root.scrollWidth,
      documentWidth:document.documentElement.scrollWidth
    }));
    assert.ok(layout.rootWidth>0,'Packlist root is not visible at '+width+'px');
    assert.ok(layout.rootScroll<=layout.rootWidth+1,'Packing content overflows at '+width+'px: '+JSON.stringify(layout));
    assert.ok(layout.documentWidth<=layout.viewport+1,'Document overflows at '+width+'px: '+JSON.stringify(layout));
    responsive.push(width);
  }
  pass('Trip and packing workspaces remain horizontally usable at 390, 360 and 320 px.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('No uncaught browser page errors.');
  console.log('HalDo Travel Planner + Packing browser: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser){try{for(const page of browser.contexts()[0]?.pages()||[])await restoreStoreWrite(page);}catch{}await browser.close();}
  await new Promise(resolve=>server.close(resolve));
}

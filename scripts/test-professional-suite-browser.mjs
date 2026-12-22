import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const PASS='HalDo Synthetic Vault Test 2026!';
const WRONG='HalDo Wrong Vault Test 2026!';
const CLIENT_SECRET='SYNTHETIC_CLIENT_SECRET_4D9C1';
const BRAND_SECRET='SYNTHETIC_BRAND_SECRET_82AF7';
const DELETE_SECRET='SYNTHETIC_DELETE_GUARD_SECRET_13BC';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    if(url.pathname==='/__tests__/datavault-capacity-shell.html'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      return res.end('<!doctype html><html lang="de"><head><meta charset="utf-8"></head><body><script src="/HalDo/apps/shared/haldo-data-vault.js"></script></body></html>');
    }
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const file=path.resolve(ROOT,'.'+pathname);
    if(file!==ROOT&&!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{return res.writeHead(404).end();}
});
let browser,contextA,contextB,contextC,contextD,contextLimit,secondTab;
const errors=[],checks=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
async function openVaultTestShell(page,url){
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  assert.ok(response&&response.ok(),'The isolated DataVault test shell must return a successful HTTP response.');
  await page.waitForFunction(()=>!!(
    window.isSecureContext&&window.HalDo&&window.HalDo.DataVault&&
    typeof window.HalDo.DataVault.create==='function'&&
    typeof window.HalDo.DataVault.unlock==='function'&&
    typeof window.HalDo.DataVault.put==='function'
  ),null,{timeout:15000});
}
async function closeWelcome(page){
  await page.waitForTimeout(380);
  await page.evaluate(()=>{const w=window.HalDo&&window.HalDo.WelcomeExperience;if(w&&typeof w.close==='function')w.close();});
  await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome'),null,{timeout:10000});
}
async function acceptAppWelcome(page,appTitle,required=false){
  const welcome=page.locator('#haldo-v161-welcome');
  try {
    await welcome.waitFor({state:'visible',timeout:required?10000:1200});
  } catch(error) {
    if(!required && error && error.name==='TimeoutError') return false;
    throw error;
  }
  const welcomeText=await welcome.innerText();
  assert.ok(welcomeText.includes(appTitle),
    'The real HalDo app-launch welcome must name the selected app: '+appTitle);
  const primary=welcome.locator('.h161-button');
  await primary.waitFor({state:'visible',timeout:5000});
  await primary.click();
  await welcome.waitFor({state:'detached',timeout:10000});
  return true;
}
async function closeManagedWindow(page, root) {
  const windowId = await root.evaluate(element => {
    const managedWindow = element.closest('.win-pro,.window');
    return managedWindow && managedWindow.id || null;
  });
  assert.ok(windowId, 'The app root must belong to a managed HalDo window.');
  await page.evaluate(id => window.HalDo.Win.close(id), windowId);
  await page.locator('#' + windowId).waitFor({state:'detached',timeout:10000});
  return windowId;
}
async function rawRows(page){
  return page.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('haldo_datavault_v1');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction(['records'],'readonly');
      const get=tx.objectStore('records').getAll();
      get.onsuccess=()=>{const rows=get.result;db.close();resolve(rows);};
      get.onerror=()=>{db.close();reject(get.error);};
    };
  }));
}
async function setNamespace(page,id,appId){
  await page.evaluate(async({id,appId})=>{
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('haldo_datavault_v1');r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);});
    try{
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(['records'],'readwrite'),store=tx.objectStore('records'),request=store.get('primary:'+id);
        request.onerror=()=>reject(request.error);
        request.onsuccess=()=>{const row=request.result;if(!row){reject(new Error('missing record'));return;}row.appId=appId;store.put(row);};
        tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('abort'));
      });
    }finally{db.close();}
  },{id,appId});
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  contextA=await browser.newContext({acceptDownloads:true});
  const page=await contextA.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault&&window.HalDo.ProfessionalSuite&&window.HalDo.AppBrowser),null,{timeout:30000});
  await closeWelcome(page);

  const registry=await page.evaluate(()=>{
    const H=window.HalDo,ids=['data-vault','anwaelte-pro','gesetze-pro','logo-patent-pro','app-registry'];
    return {
      counts:Object.fromEntries(ids.map(id=>[id,H.Registry.featured.filter(a=>a&&a.id===id).length])),
      categories:Object.fromEntries([['D','data-vault'],['A','anwaelte-pro'],['G','gesetze-pro'],['L','logo-patent-pro']].map(([letter,id])=>[id,(H.Master.getCategoryApps(letter)||[]).filter(a=>a&&a.id===id).length])),
      appStoreRoute:H.AppBrowser.open===H['app-registry'].open,
      status:H.ProfessionalSuite.getStatus()
    };
  });
  assert.deepEqual(registry.counts,{'data-vault':1,'anwaelte-pro':1,'gesetze-pro':1,'logo-patent-pro':1,'app-registry':1});
  assert.deepEqual(registry.categories,{'data-vault':1,'anwaelte-pro':1,'gesetze-pro':1,'logo-patent-pro':1});
  assert.equal(registry.appStoreRoute,true);
  assert.equal(registry.status.legalAdviceService,false);
  assert.equal(registry.status.trademarkClearanceService,false);
  assert.equal(registry.status.liveInstallAndUpdateService,false);
  pass('Professional modules register once, upgrade the existing AppStore ID and extend exactly their D/A/G/L categories.');

  // The canonical launcher shows the global welcome screen before opening the app.
  // Accept that real start flow before asserting that the first workspace exists.
  await page.evaluate(()=>window.HalDo.Launch(window.HalDo.Registry.featured.find(app=>app&&app.id==='anwaelte-pro')));
  await acceptAppWelcome(page,'HalDo Anwälte App Pro',false);
  // Open a second independent window directly through the registered app handler.
  await page.waitForFunction(()=>document.querySelectorAll('.hdpro-workspace [data-vault-gate]').length===1,null,{timeout:15000});
  await page.evaluate(()=>window.HalDo['anwaelte-pro'].open());
  await page.waitForFunction(()=>document.querySelectorAll('.hdpro-workspace [data-vault-gate]').length===2,null,{timeout:15000});
  const simultaneousGateBindings=await page.locator('.hdpro-workspace [data-vault-gate]').evaluateAll(forms=>forms.map(form=>{
    const label=form.querySelector('label[for]');
    const input=form.querySelector('input[name="passphrase"]');
    return {
      inputId:input&&input.id,
      labelFor:label&&label.htmlFor,
      labelTargetsInput:!!label&&label.control===input,
      matchingIdCount:input?Array.from(document.querySelectorAll('[id]')).filter(node=>node.id===input.id).length:0
    };
  }));
  assert.equal(simultaneousGateBindings.length,2,'Two open lawyer windows must retain two independent vault gates.');
  assert.notEqual(simultaneousGateBindings[0].inputId,simultaneousGateBindings[1].inputId,
    'Every open professional workspace must use a unique password-field ID.');
  assert.ok(simultaneousGateBindings.every(item=>item.inputId&&item.labelFor===item.inputId&&item.labelTargetsInput&&item.matchingIdCount===1),
    'Each vault password label must point to exactly its own input.');
  pass('Two simultaneous professional workspace gates use unique, correctly associated passphrase labels.');

  // The second window is the active topmost window; interact with it so the
  // other overlapping window does not intercept the pointer action.
  const activeGate=page.locator('.hdpro-workspace [data-vault-gate]').last();
  await activeGate.locator('input[name="passphrase"]').fill(PASS);
  await activeGate.locator('button[type="submit"]').click();
  await page.waitForFunction(()=>document.querySelectorAll('.hdpro-workspace [data-workspace-form]').length===2,null,{timeout:15000});
  pass('Creating the shared DataVault in one open workspace unlocks every already-open gate in the same shell.');

  const status=await page.evaluate(()=>window.HalDo.DataVault.getStatus());
  assert.equal(status.storage,'indexeddb-encrypted');assert.equal(status.unlocked,true);
  assert.equal(status.keyPersistence,'memory-only');assert.equal(status.remoteSync,false);
  pass('Shared DataVault creates an AES-GCM encrypted local vault with a memory-only key and no remote sync.');

  const ids=await page.evaluate(async({clientSecret,brandSecret})=>({
    clientId:await window.HalDo.DataVault.put({appId:'anwaelte-pro',title:'Synthetic case file',client:clientSecret,matter:'Synthetic matter 001',notes:'No real client data'}),
    brandId:await window.HalDo.DataVault.put({appId:'logo-patent-pro',title:'Synthetic brand file',brand:brandSecret})
  }),{clientSecret:CLIENT_SECRET,brandSecret:BRAND_SECRET});
  const rows=await rawRows(page);
  assert.equal(rows.length,2);
  assert.ok(rows.every(r=>typeof r.ciphertext==='string'&&r.ciphertext.length>16));
  assert.ok(rows.some(r=>r.appId==='anwaelte-pro')&&rows.some(r=>r.appId==='logo-patent-pro'));
  const visibleRowKeys=['appId','ciphertext','createdAt','id','iv','key','updatedAt','vaultId'];
  for(const row of rows){
    assert.deepEqual(Object.keys(row).sort(),visibleRowKeys,
      'IndexedDB rows may expose only the declared storage metadata and ciphertext.');
    assert.ok(Number.isFinite(Date.parse(row.createdAt)),'Record creation timestamp must remain a parseable metadata field.');
    assert.ok(Number.isFinite(Date.parse(row.updatedAt)),'Record update timestamp must remain a parseable metadata field.');
  }
  for(const secret of [CLIENT_SECRET,BRAND_SECRET,'Synthetic matter 001','No real client data'])assert.ok(!JSON.stringify(rows).includes(secret));
  pass('Sensitive client/legal payloads stay encrypted; the exact visible IndexedDB metadata allowlist and timestamps are verified.');

  const delayedPutSetup=await page.evaluate(async()=>{
    const vault=window.HalDo.DataVault;
    const baselineCount=(await vault.getStatus()).recordCount;
    const subtle=window.crypto.subtle;
    const originalEncrypt=subtle.encrypt;
    const originalDescriptor=Object.getOwnPropertyDescriptor(subtle,'encrypt');
    let intercepted=false;
    window.__haldoPutRaceStarted=false;
    window.__haldoPutRaceRelease=null;
    window.__haldoPutRaceSettled=false;
    window.__haldoPutRaceResult=null;
    Object.defineProperty(subtle,'encrypt',{
      configurable:true,
      writable:true,
      value:function(){
        const args=arguments;
        if(!intercepted){
          intercepted=true;
          window.__haldoPutRaceStarted=true;
          return new Promise((resolve,reject)=>{
            window.__haldoPutRaceRelease=function(){
              Promise.resolve(originalEncrypt.apply(subtle,args)).then(resolve,reject);
            };
          });
        }
        return originalEncrypt.apply(subtle,arguments);
      }
    });
    window.__haldoRestorePutEncrypt=function(){
      if(originalDescriptor) Object.defineProperty(subtle,'encrypt',originalDescriptor);
      else delete subtle.encrypt;
    };
    vault.put({appId:'anwaelte-pro',title:'Synthetic delayed write must stay cancelled',body:'Lock-race regression only'}).then(id=>{
      window.__haldoPutRaceResult={ok:true,id};
      window.__haldoPutRaceSettled=true;
    },error=>{
      window.__haldoPutRaceResult={ok:false,message:error&&error.message||'Unbekannter Fehler'};
      window.__haldoPutRaceSettled=true;
    });
    return {baselineCount};
  });
  try {
    await page.waitForFunction(()=>window.__haldoPutRaceStarted===true,null,{timeout:15000});
    const lockCount=await page.evaluate(()=>window.HalDo.DataVault.lockAll());
    assert.equal(lockCount,1,'The pending write race must start in an unlocked session.');
    await page.evaluate(()=>window.__haldoPutRaceRelease());
    await page.waitForFunction(()=>window.__haldoPutRaceSettled===true,null,{timeout:15000});
    const delayedPutResult=await page.evaluate(async()=>{
      return {
        result:window.__haldoPutRaceResult,
        recordCount:(await window.HalDo.DataVault.getStatus()).recordCount
      };
    });
    assert.equal(delayedPutResult.result.ok,false,'A record write finishing after lock must be rejected.');
    assert.match(delayedPutResult.result.message,/während des Speicherns gesperrt/i);
    assert.equal(delayedPutResult.recordCount,delayedPutSetup.baselineCount,
      'A write cancelled by lock must not persist a ciphertext record.');
  } finally {
    await page.evaluate(()=>{
      if(typeof window.__haldoRestorePutEncrypt==='function') window.__haldoRestorePutEncrypt();
      if(typeof window.__haldoPutRaceRelease==='function'&&!window.__haldoPutRaceSettled) window.__haldoPutRaceRelease();
      delete window.__haldoRestorePutEncrypt;
      delete window.__haldoPutRaceStarted;
      delete window.__haldoPutRaceRelease;
      delete window.__haldoPutRaceSettled;
      delete window.__haldoPutRaceResult;
    });
  }
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  pass('A pending AES-GCM record write is cancelled by a vault lock and leaves IndexedDB unchanged.');

  await page.evaluate(()=>window.HalDo.DataVault.open());
  const vaultWindow=page.locator('.hdv1-root').last();
  await vaultWindow.getByText('Synthetic case file',{exact:true}).waitFor({state:'visible',timeout:15000});
  await vaultWindow.getByLabel('Titel',{exact:true}).waitFor({state:'visible',timeout:10000});
  await vaultWindow.getByLabel('Inhalt',{exact:true}).waitFor({state:'visible',timeout:10000});
  await vaultWindow.getByRole('searchbox',{name:'DataVault-Einträge durchsuchen'}).waitFor({state:'visible',timeout:10000});
  await vaultWindow.getByRole('button',{name:'Datensatz Synthetic case file löschen'}).waitFor({state:'visible',timeout:10000});
  pass('DataVault record title/body fields are programmatically labelled; search and record deletion expose descriptive accessible names.');

  // The DataVault manager is itself a first-party app and must use its own
  // explicit namespace, just like every professional workspace.
  await vaultWindow.getByLabel('Titel',{exact:true}).fill('Synthetic DataVault manager record');
  await vaultWindow.getByLabel('Inhalt',{exact:true}).fill('Synthetic DataVault manager body marker');
  await vaultWindow.locator('[data-vault-record-form] button[type="submit"]').click();
  await vaultWindow.getByText('Synthetic DataVault manager record',{exact:true})
    .waitFor({state:'visible',timeout:15000});
  const managerRecord=await page.evaluate(async()=>{
    const entries=await window.HalDo.DataVault.list('data-vault');
    for(const entry of entries){
      const payload=await window.HalDo.DataVault.get(entry.id,'data-vault');
      if(payload&&payload.title==='Synthetic DataVault manager record')return {id:entry.id,payload};
    }
    return null;
  });
  assert.ok(managerRecord,'The visible DataVault manager form must create a readable record in its own namespace.');
  assert.equal(managerRecord.payload.appId,'data-vault');
  assert.equal(managerRecord.payload.body,'Synthetic DataVault manager body marker');
  const managerRows=await rawRows(page);
  const managerRow=managerRows.find(row=>row.id===managerRecord.id);
  assert.ok(managerRow&&managerRow.appId==='data-vault','The manager record must be tagged with the data-vault namespace.');
  assert.ok(!JSON.stringify(managerRow).includes('Synthetic DataVault manager body marker'),
    'The manager record body must remain encrypted in IndexedDB.');
  await page.once('dialog',dialog=>dialog.accept());
  await vaultWindow.getByRole('button',{name:'Datensatz Synthetic DataVault manager record löschen'}).click();
  await vaultWindow.getByText('Synthetic DataVault manager record',{exact:true})
    .waitFor({state:'detached',timeout:15000});
  const managerCleanup=await page.evaluate(async()=>{
    const records=await window.HalDo.DataVault.list('data-vault');
    const status=await window.HalDo.DataVault.getStatus();
    return {namespaceRecords:records.length,totalRecords:status.recordCount};
  });
  assert.deepEqual(managerCleanup,{namespaceRecords:0,totalRecords:2},
    'The temporary manager record must be removed through its visible delete action, leaving the two fixture records intact.');
  pass('The visible DataVault manager saves, reads and deletes a data-vault namespaced record; IndexedDB never exposes its body in plaintext.');

  await page.evaluate(()=>window.HalDo.DataVault.lockAll());
  await page.waitForFunction(()=>{
    const root=document.querySelector('.hdv1-root');
    return !!root&&root.textContent.includes('Gesperrt')&&!root.textContent.includes('Synthetic case file');
  },null,{timeout:10000});
  pass('The DataVault own window clears decrypted records and shows its locked state after the shared vault is locked.');
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);

  secondTab=await contextA.newPage();
  secondTab.on('pageerror',e=>errors.push(e.message));
  await secondTab.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await secondTab.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(secondTab);
  const remoteLockAvailable=await secondTab.evaluate(()=>window.HalDo.DataVault.getStatus().then(status=>status.crossTabLockAvailable));
  assert.equal(remoteLockAvailable,true,'Chromium should provide the DataVault BroadcastChannel lock contract.');
  await secondTab.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  await secondTab.evaluate(()=>window.HalDo.DataVault.open());
  const secondVault=secondTab.locator('.hdv1-root').last();
  await secondVault.getByText('Synthetic case file',{exact:true}).waitFor({state:'visible',timeout:15000});

  // Simulate two overlapping in-flight deletion operations from same-origin tabs.
  // A failure from one operation must not release the gate while the other is active.
  await page.evaluate(()=>{
    const channel=new BroadcastChannel('haldo-datavault-lock-v1');
    channel.postMessage({
      type:'delete-state',vaultId:'primary',state:'starting',
      senderId:'synthetic-delete-sender-a',operationId:'synthetic-delete-operation-a'
    });
    channel.postMessage({
      type:'delete-state',vaultId:'primary',state:'starting',
      senderId:'synthetic-delete-sender-b',operationId:'synthetic-delete-operation-b'
    });
    channel.close();
  });
  await secondTab.waitForFunction(()=>window.HalDo.DataVault.getStatus().then(status=>status.deletionInProgress&&!status.unlocked),null,{timeout:10000});
  const remoteDeleteUnlock=await secondTab.evaluate(async pass=>{
    try{await window.HalDo.DataVault.unlock(pass);return {accepted:true,error:''};}
    catch(error){return {accepted:false,error:error&&error.message||String(error)};}
  },PASS);
  assert.equal(remoteDeleteUnlock.accepted,false,
    'A second tab must not unlock while another tab is deleting the shared vault.');
  assert.match(remoteDeleteUnlock.error,/wird gerade gelöscht/);

  // A third tab opens after the start broadcast. Its startup query must discover
  // the existing tab's in-flight deletion gate before the user can unlock.
  const lateTab=await contextA.newPage();
  lateTab.on('pageerror',e=>errors.push(e.message));
  await lateTab.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await lateTab.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(lateTab);
  await lateTab.waitForFunction(()=>window.HalDo.DataVault.getStatus().then(status=>status.deletionInProgress),null,{timeout:10000});
  const lateTabUnlock=await lateTab.evaluate(async pass=>{
    try{await window.HalDo.DataVault.unlock(pass);return {accepted:true,error:''};}
    catch(error){return {accepted:false,error:error&&error.message||String(error)};}
  },PASS);
  assert.equal(lateTabUnlock.accepted,false,'A newly opened tab must discover and honor an active deletion gate.');
  assert.match(lateTabUnlock.error,/wird gerade gelöscht/);

  // Reproduce a startup snapshot that arrives before a terminal event which the
  // new tab did not receive. The responding tab must relay the terminal state.
  const handshakeRequest=await page.evaluate(()=>{
    const requestId='synthetic-late-request-1';
    const targetId='synthetic-late-requester';
    window.__haldoDeletionHandshakeMessages=[];
    window.__haldoDeletionHandshakeObserver=new BroadcastChannel('haldo-datavault-lock-v1');
    window.__haldoDeletionHandshakeObserver.onmessage=event=>{
      const message=event&&event.data;
      if(message&&message.targetId===targetId&&message.requestId===requestId){
        window.__haldoDeletionHandshakeMessages.push(message);
      }
    };
    const channel=new BroadcastChannel('haldo-datavault-lock-v1');
    channel.postMessage({
      type:'delete-state',vaultId:'primary',state:'query',
      senderId:targetId,requestId
    });
    channel.close();
    return {requestId,targetId};
  });
  await page.waitForFunction(({requestId,targetId})=>
    (window.__haldoDeletionHandshakeMessages||[]).some(message=>
      message.requestId===requestId&&message.targetId===targetId&&
      message.state==='starting'&&message.operationId==='synthetic-delete-operation-a'
    ),handshakeRequest,{timeout:10000});
  const handshakeResponder=await page.evaluate(({requestId,targetId})=>{
    const message=window.__haldoDeletionHandshakeMessages.find(item=>
      item.requestId===requestId&&item.targetId===targetId&&
      item.state==='starting'&&item.operationId==='synthetic-delete-operation-a'
    );
    return {senderId:message.senderId,operationId:message.operationId};
  },handshakeRequest);
  assert.ok(handshakeResponder.senderId,'An active tab must answer the late startup query.');
  await page.evaluate(({responderId,operationId})=>{
    const channel=new BroadcastChannel('haldo-datavault-lock-v1');
    channel.postMessage({
      type:'delete-state',vaultId:'primary',state:'failed',
      senderId:'synthetic-delete-sender-a',operationId,targetId:responderId
    });
    channel.close();
  },{responderId:handshakeResponder.senderId,operationId:handshakeResponder.operationId});
  await page.waitForFunction(({requestId,targetId,operationId})=>
    (window.__haldoDeletionHandshakeMessages||[]).some(message=>
      message.requestId===requestId&&message.targetId===targetId&&
      message.state==='failed'&&message.operationId===operationId
    ),{...handshakeRequest,operationId:handshakeResponder.operationId},{timeout:10000});
  const relayedTerminal=await page.evaluate(({requestId,targetId,operationId})=>
    window.__haldoDeletionHandshakeMessages.find(message=>
      message.requestId===requestId&&message.targetId===targetId&&
      message.state==='failed'&&message.operationId===operationId
    ),{...handshakeRequest,operationId:handshakeResponder.operationId});
  assert.equal(relayedTerminal.targetId,handshakeRequest.targetId);
  assert.equal(relayedTerminal.requestId,handshakeRequest.requestId);
  await page.evaluate(()=>{
    if(window.__haldoDeletionHandshakeObserver) window.__haldoDeletionHandshakeObserver.close();
    delete window.__haldoDeletionHandshakeObserver;
    delete window.__haldoDeletionHandshakeMessages;
  });
  pass('Late-tab handshake relays a terminal delete-state when the original completion broadcast predates the requester and is not delivered to it.');

  const firstRemoteDeleteSettled=await page.evaluate(()=>{
    const channel=new BroadcastChannel('haldo-datavault-lock-v1');
    channel.postMessage({
      type:'delete-state',vaultId:'primary',state:'failed',
      senderId:'synthetic-delete-sender-a',operationId:'synthetic-delete-operation-a'
    });
    channel.close();
    return true;
  });
  assert.equal(firstRemoteDeleteSettled,true);
  await secondTab.waitForFunction(()=>window.HalDo.DataVault.getStatus().then(status=>status.deletionInProgress),null,{timeout:10000});
  await lateTab.waitForFunction(()=>window.HalDo.DataVault.getStatus().then(status=>status.deletionInProgress),null,{timeout:10000});
  const finalRemoteDeleteSettled=await page.evaluate(()=>{
    const channel=new BroadcastChannel('haldo-datavault-lock-v1');
    channel.postMessage({
      type:'delete-state',vaultId:'primary',state:'failed',
      senderId:'synthetic-delete-sender-b',operationId:'synthetic-delete-operation-b'
    });
    channel.close();
    return true;
  });
  assert.equal(finalRemoteDeleteSettled,true);
  await secondTab.waitForFunction(()=>window.HalDo.DataVault.getStatus().then(status=>!status.deletionInProgress),null,{timeout:10000});
  await lateTab.waitForFunction(()=>window.HalDo.DataVault.getStatus().then(status=>!status.deletionInProgress),null,{timeout:10000});
  await secondTab.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  await lateTab.close();
  // This page also received the synthetic broadcasts through its DataVault listener.
  // Explicit re-unlock is required after the failed remote deletion, before testing pagehide.
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  pass('Cross-tab deletion operations are tracked independently: one failed rollback keeps the gate active until every overlapping operation settles, including for a tab opened mid-delete.');

  const pagehideLock=await page.evaluate(()=>{
    const before=window.HalDo.DataVault.isUnlocked();
    window.dispatchEvent(new Event('pagehide'));
    return {before,after:window.HalDo.DataVault.isUnlocked()};
  });
  assert.deepEqual(pagehideLock,{before:true,after:false},
    'pagehide must clear only the leaving tab memory key.');
  await vaultWindow.waitForFunction(node=>node.textContent.includes('Gesperrt')&&!node.textContent.includes('Synthetic case file'),null,{timeout:10000});
  const otherTabAfterPagehide=await secondTab.evaluate(()=>window.HalDo.DataVault.isUnlocked());
  assert.equal(otherTabAfterPagehide,true,
    'pagehide in one tab must not unexpectedly lock a different tab.');
  pass('Page lifecycle regression: pagehide clears the leaving tab key and decrypted view without locking another active tab.');
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);

  await page.evaluate(()=>window.HalDo.DataVault.lockAll());
  await page.waitForFunction(()=>!window.HalDo.DataVault.isUnlocked(),null,{timeout:5000});
  await secondTab.waitForFunction(()=>!window.HalDo.DataVault.isUnlocked(),null,{timeout:10000});
  await secondVault.waitForFunction(node=>node.textContent.includes('Gesperrt')&&!node.textContent.includes('Synthetic case file'),null,{timeout:10000});
  pass('A lock in one browser tab clears the memory key and decrypted DataVault window in every same-origin tab.');
  await secondTab.close();
  secondTab=null;
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);

  const isolation=await page.evaluate(async ids=>{
    const lawyer=await window.HalDo.DataVault.list('anwaelte-pro'),brand=await window.HalDo.DataVault.list('logo-patent-pro');
    const foreignGet=await window.HalDo.DataVault.get(ids.brandId,'anwaelte-pro');
    const foreignDelete=await window.HalDo.DataVault.deleteRecord(ids.brandId,'anwaelte-pro');
    let switchRejected=false;try{await window.HalDo.DataVault.put({appId:'gesetze-pro',title:'switch'},ids.clientId);}catch(_){switchRejected=true;}
    return {lawyer:lawyer.map(r=>r.appId),brand:brand.map(r=>r.appId),foreignGet,foreignDelete,switchRejected};
  },ids);
  assert.deepEqual(isolation.lawyer,['anwaelte-pro']);assert.deepEqual(isolation.brand,['logo-patent-pro']);
  assert.equal(isolation.foreignGet,null);assert.equal(isolation.foreignDelete,false);assert.equal(isolation.switchRejected,true);
  const unscopedRecordAccess=await page.evaluate(async id=>{
    const results={put:false,get:false,list:false,deleteRecord:false};
    try{await window.HalDo.DataVault.put({title:'No app namespace'});}catch(error){results.put=/Namespace/.test(error.message);}
    try{await window.HalDo.DataVault.get(id);}catch(error){results.get=/Namespace/.test(error.message);}
    try{await window.HalDo.DataVault.list();}catch(error){results.list=/Namespace/.test(error.message);}
    try{await window.HalDo.DataVault.deleteRecord(id);}catch(error){results.deleteRecord=/Namespace/.test(error.message);}
    return results;
  },ids.clientId);
  assert.deepEqual(unscopedRecordAccess,{put:true,get:true,list:true,deleteRecord:true},
    'Public record reads, listings and deletes must fail closed when no app namespace is supplied.');
  assert.equal((await page.evaluate(()=>window.HalDo.DataVault.getStatus())).recordCount,2,
    'Rejected unscoped access must not mutate either encrypted record.');
  pass('App namespace isolation prevents cross-app reads/deletes and prevents stored record access without an explicit app namespace.');

  const serializedNamespaceGuard=await page.evaluate(async()=>{
    async function rejected(value){
      try{await window.HalDo.DataVault.put(value);return false;}
      catch(error){return /App-Namespace/.test(error.message);}
    }
    const inherited=Object.create({appId:'anwaelte-pro'});
    inherited.title='Inherited namespace must not be stored';
    const hidden={title:'Non-enumerable namespace must not be stored'};
    Object.defineProperty(hidden,'appId',{value:'anwaelte-pro',enumerable:false});
    let reads=0;
    const changing={title:'Changing getter namespace must not be stored'};
    Object.defineProperty(changing,'appId',{enumerable:true,get(){
      reads+=1;
      return reads===1?'anwaelte-pro':'logo-patent-pro';
    }});
    const changingGetterRejected=await rejected(changing);
    const toJSONOverride={
      appId:'anwaelte-pro',
      title:'toJSON namespace override must not be stored',
      toJSON(){return {appId:'logo-patent-pro',title:'Forged namespace'};}
    };
    const toJSONOverrideRejected=await rejected(toJSONOverride);
    return {
      inherited:await rejected(inherited),
      nonEnumerable:await rejected(hidden),
      changingGetter:changingGetterRejected,
      changingGetterReads:reads,
      toJSONOverride:toJSONOverrideRejected,
      recordCount:(await window.HalDo.DataVault.getStatus()).recordCount
    };
  });
  assert.deepEqual(serializedNamespaceGuard,{
    inherited:true,nonEnumerable:true,changingGetter:true,changingGetterReads:2,
    toJSONOverride:true,recordCount:2
  },'Inherited, hidden, changing-getter and toJSON-overridden namespaces must all fail before storage.');
  pass('Public writes reject inherited, non-enumerable, changing-getter and toJSON-overridden app namespaces before storage; no unreadable record is created.');

  await setNamespace(page,ids.clientId,'logo-patent-pro');
  const tamper=await page.evaluate(async id=>{try{await window.HalDo.DataVault.get(id,'logo-patent-pro');return false;}catch(_){return true;}},ids.clientId);
  assert.equal(tamper,true);
  const tamperedDelete=await page.evaluate(async id=>{
    try{await window.HalDo.DataVault.deleteRecord(id,'logo-patent-pro');return {rejected:false};}
    catch(error){return {rejected:true,message:error&&error.message||String(error)};}
  },ids.clientId);
  assert.equal(tamperedDelete.rejected,true,
    'A forged cleartext namespace must not authorize deletion of another app\'s encrypted record.');
  assert.equal((await page.evaluate(()=>window.HalDo.DataVault.getStatus())).recordCount,2,
    'A tampered namespace delete attempt must leave both encrypted records intact.');
  assert.ok((await rawRows(page)).some(row=>row.id===ids.clientId),
    'The original encrypted record must remain available for metadata repair.');
  await setNamespace(page,ids.clientId,'anwaelte-pro');
  assert.equal((await page.evaluate(id=>window.HalDo.DataVault.get(id,'anwaelte-pro'),ids.clientId)).client,CLIENT_SECRET);
  pass('Tampered namespace metadata is rejected for both reads and deletes; the encrypted record remains intact.');

  const backup=await page.evaluate(()=>window.HalDo.DataVault.exportEncryptedBackup());
  assert.equal(backup.format,'HalDoDataVaultEncryptedBackup');assert.equal(backup.encrypted,true);assert.equal(backup.records.length,2);
  assert.ok(backup.records.every(r=>['anwaelte-pro','logo-patent-pro'].includes(r.appId)));
  const overwriteBlocked=await page.evaluate(async pack=>{try{await window.HalDo.DataVault.importEncryptedBackup(pack,'HalDo Synthetic Vault Test 2026!');return false;}catch(e){return /existiert bereits/.test(e.message);}},backup);
  assert.equal(overwriteBlocked,true);
  pass('Encrypted backup export retains app namespaces and refuses to overwrite an existing vault.');

  contextB=await browser.newContext();
  const pageB=await contextB.newPage();
  pageB.on('pageerror',e=>errors.push(e.message));
  await pageB.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageB.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageB);

  // The format-level capacity guard must reject an over-limit backup before
  // PBKDF2, IndexedDB writes or any partial vault metadata can be created.
  const overLimitBackup=await pageB.evaluate(async({pack,pass})=>{
    const oversized={
      ...pack,
      records:Array.from({length:5001},(_,index)=>({
        ...pack.records[0],
        id:(index+1).toString(16).padStart(16,'0')
      }))
    };
    try {
      await window.HalDo.DataVault.importEncryptedBackup(oversized,pass);
      return {accepted:true,error:'',vaultExists:null,recordCount:null};
    } catch(error) {
      const status=await window.HalDo.DataVault.getStatus();
      return {
        accepted:false,
        error:error&&error.message||String(error),
        vaultExists:status.vaultExists,
        recordCount:status.recordCount
      };
    }
  },{pack:backup,pass:PASS});
  assert.equal(overLimitBackup.accepted,false,
    'An encrypted backup with 5,001 records must be rejected before import.');
  assert.match(overLimitBackup.error,/Backup-Format oder Verschlüsselungsparameter/);
  assert.deepEqual(
    {vaultExists:overLimitBackup.vaultExists,recordCount:overLimitBackup.recordCount},
    {vaultExists:false,recordCount:0},
    'An oversized backup must not create partial vault metadata or records.'
  );
  pass('Backup import rejects 5,001 records before key derivation or IndexedDB writes; the destination remains empty.');

  await pageB.evaluate(()=>window.HalDo.DataVault.open());
  const importWindow=pageB.locator('.hdv1-root').last();
  const importFile=importWindow.locator('[data-vault-import-file]');
  const importPass=importWindow.locator('[data-vault-auth] input[name="passphrase"]');
  const importButton=importWindow.locator('[data-vault-import]');
  await importFile.waitFor({state:'visible',timeout:15000});
  await importFile.setInputFiles({
    name:'synthetic-datavault-backup.hdvault',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(backup),'utf8')
  });
  await importPass.fill(WRONG);
  const retainedPassInput=await importPass.elementHandle();
  await importButton.click();
  await pageB.waitForFunction(()=>{
    const roots=document.querySelectorAll('.hdv1-root');
    const notice=roots.length&&roots[roots.length-1].querySelector('[data-vault-notice]');
    return !!notice&&notice.textContent.includes('Backup-Import fehlgeschlagen.');
  },null,{timeout:30000});
  assert.equal(await importPass.inputValue(),'','A rejected backup import must clear the password input.');
  assert.equal(await importButton.isEnabled(),true,'A failed import must permit an explicit retry.');
  const rejectedImportState=await pageB.evaluate(async()=>{
    const status=await window.HalDo.DataVault.getStatus();
    return {vaultExists:status.vaultExists,recordCount:status.recordCount};
  });
  assert.deepEqual(rejectedImportState,{vaultExists:false,recordCount:0});
  await importPass.fill(PASS);
  await importButton.click();
  await importWindow.locator('.hdv1-record').filter({hasText:'Synthetic case file'}).waitFor({state:'visible',timeout:30000});
  assert.equal(await retainedPassInput.evaluate(node=>node.value),'','A successful backup import must leave the detached password input empty.');
  const recovered=await pageB.evaluate(async()=>{
    const l=(await window.HalDo.DataVault.list('anwaelte-pro'))[0];
    const record=await window.HalDo.DataVault.get(l.id,'anwaelte-pro');
    const status=await window.HalDo.DataVault.getStatus();
    return {count:status.recordCount,client:record.client,logo:(await window.HalDo.DataVault.list('logo-patent-pro')).length,unlocked:status.unlocked};
  });
  assert.deepEqual(recovered,{count:2,client:CLIENT_SECRET,logo:1,unlocked:true});
  pass('The vault manager clears the passphrase after a rejected import, re-enables explicit retry, and restores namespaced records on correct input.');

  const wrongUnlockPreservesSession=await pageB.evaluate(async wrong=>{
    let rejected=false;
    try { await window.HalDo.DataVault.unlock(wrong); } catch (_) { rejected=true; }
    return {rejected,unlocked:window.HalDo.DataVault.isUnlocked(),lawyerRecords:(await window.HalDo.DataVault.list('anwaelte-pro')).length};
  },WRONG);
  assert.deepEqual(wrongUnlockPreservesSession,{rejected:true,unlocked:true,lawyerRecords:1},
    'A failed second unlock must not clear an already valid memory-only session key.');
  pass('An incorrect unlock attempt cannot revoke an already unlocked DataVault session.');

  const delayedUnlockSetup=await pageB.evaluate(pass=>{
    const vault=window.HalDo.DataVault;
    vault.lockAll();
    const subtle=window.crypto.subtle;
    const originalDecrypt=subtle.decrypt;
    const originalDescriptor=Object.getOwnPropertyDescriptor(subtle,'decrypt');
    let intercepted=false;
    window.__haldoUnlockRaceStarted=false;
    window.__haldoUnlockRaceRelease=null;
    window.__haldoUnlockRaceSettled=false;
    window.__haldoUnlockRaceResult=null;
    Object.defineProperty(subtle,'decrypt',{
      configurable:true,
      writable:true,
      value:function(){
        const args=arguments;
        if(!intercepted){
          intercepted=true;
          window.__haldoUnlockRaceStarted=true;
          return new Promise((resolve,reject)=>{
            window.__haldoUnlockRaceRelease=function(){
              Promise.resolve(originalDecrypt.apply(subtle,args)).then(resolve,reject);
            };
          });
        }
        return originalDecrypt.apply(subtle,arguments);
      }
    });
    window.__haldoRestoreUnlockDecrypt=function(){
      if(originalDescriptor) Object.defineProperty(subtle,'decrypt',originalDescriptor);
      else delete subtle.decrypt;
    };
    vault.unlock(pass).then(()=>{
      window.__haldoUnlockRaceResult={ok:true};
      window.__haldoUnlockRaceSettled=true;
    },error=>{
      window.__haldoUnlockRaceResult={ok:false,message:error&&error.message||'Unbekannter Fehler'};
      window.__haldoUnlockRaceSettled=true;
    });
    return true;
  },PASS);
  assert.equal(delayedUnlockSetup,true);
  try {
    await pageB.waitForFunction(()=>window.__haldoUnlockRaceStarted===true,null,{timeout:15000});
    const lockWhileAlreadyLocked=await pageB.evaluate(()=>window.HalDo.DataVault.lockAll());
    assert.equal(lockWhileAlreadyLocked,0,'The second explicit lock cancels pending unlock even when no session key is installed.');
    await pageB.evaluate(()=>window.__haldoUnlockRaceRelease());
    await pageB.waitForFunction(()=>window.__haldoUnlockRaceSettled===true,null,{timeout:15000});
    const delayedUnlockResult=await pageB.evaluate(()=>({result:window.__haldoUnlockRaceResult,unlocked:window.HalDo.DataVault.isUnlocked()}));
    assert.equal(delayedUnlockResult.result.ok,false,'An unlock finishing after a lock must not reinstall a session key.');
    assert.match(delayedUnlockResult.result.message,/während des Entsperrens gesperrt/i);
    assert.equal(delayedUnlockResult.unlocked,false);
  } finally {
    await pageB.evaluate(()=>{
      if(typeof window.__haldoRestoreUnlockDecrypt==='function') window.__haldoRestoreUnlockDecrypt();
      delete window.__haldoRestoreUnlockDecrypt;
      delete window.__haldoUnlockRaceStarted;
      delete window.__haldoUnlockRaceRelease;
      delete window.__haldoUnlockRaceSettled;
      delete window.__haldoUnlockRaceResult;
    });
  }
  pass('A pending AES-GCM unlock cannot reinstall its key after a second manual lock, even when the vault was already locked.');

  // Release the clean backup-import profile before starting the multi-tab
  // creation/deletion races. Keeping completed Chromium contexts alive here
  // makes later DOMContentLoaded navigation timing-dependent on CI resources.
  await contextB.close();
  contextB=null;

  contextC=await browser.newContext();
  const pageC=await contextC.newPage();
  pageC.on('pageerror',e=>errors.push(e.message));
  await pageC.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageC.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageC);
  const delayedCreateSetup=await pageC.evaluate(pass=>{
    const vault=window.HalDo.DataVault;
    const subtle=window.crypto.subtle;
    const originalEncrypt=subtle.encrypt;
    const originalDescriptor=Object.getOwnPropertyDescriptor(subtle,'encrypt');
    let intercepted=false;
    window.__haldoCreateRaceStarted=false;
    window.__haldoCreateRaceRelease=null;
    window.__haldoCreateRaceSettled=false;
    window.__haldoCreateRaceResult=null;
    Object.defineProperty(subtle,'encrypt',{
      configurable:true,
      writable:true,
      value:function(){
        const args=arguments;
        if(!intercepted){
          intercepted=true;
          window.__haldoCreateRaceStarted=true;
          return new Promise((resolve,reject)=>{
            window.__haldoCreateRaceRelease=function(){
              Promise.resolve(originalEncrypt.apply(subtle,args)).then(resolve,reject);
            };
          });
        }
        return originalEncrypt.apply(subtle,arguments);
      }
    });
    window.__haldoRestoreCreateEncrypt=function(){
      if(originalDescriptor) Object.defineProperty(subtle,'encrypt',originalDescriptor);
      else delete subtle.encrypt;
    };
    vault.create(pass).then(result=>{
      window.__haldoCreateRaceResult=result;
      window.__haldoCreateRaceSettled=true;
    },error=>{
      window.__haldoCreateRaceResult={error:error&&error.message||'Unbekannter Fehler'};
      window.__haldoCreateRaceSettled=true;
    });
    return true;
  },PASS);
  assert.equal(delayedCreateSetup,true);
  try {
    await pageC.waitForFunction(()=>window.__haldoCreateRaceStarted===true,null,{timeout:15000});
    const lockDuringCreate=await pageC.evaluate(()=>window.HalDo.DataVault.lockAll());
    assert.equal(lockDuringCreate,0,'A manual lock while the first vault is being created must invalidate the pending creation unlock.');
    await pageC.evaluate(()=>window.__haldoCreateRaceRelease());
    await pageC.waitForFunction(()=>window.__haldoCreateRaceSettled===true,null,{timeout:15000});
    const delayedCreateResult=await pageC.evaluate(async()=>{
      const state=await window.HalDo.DataVault.getStatus();
      return {result:window.__haldoCreateRaceResult,unlocked:window.HalDo.DataVault.isUnlocked(),vaultExists:state.vaultExists};
    });
    assert.equal(delayedCreateResult.result.created,true);
    assert.equal(delayedCreateResult.result.unlocked,false,'A vault creation completing after a lock must not install a session key.');
    assert.equal(delayedCreateResult.vaultExists,true,'The encrypted vault metadata may persist, but it must remain locked.');
    assert.equal(delayedCreateResult.unlocked,false);
  } finally {
    await pageC.evaluate(()=>{
      if(typeof window.__haldoRestoreCreateEncrypt==='function') window.__haldoRestoreCreateEncrypt();
      delete window.__haldoRestoreCreateEncrypt;
      delete window.__haldoCreateRaceStarted;
      delete window.__haldoCreateRaceRelease;
      delete window.__haldoCreateRaceSettled;
      delete window.__haldoCreateRaceResult;
    });
  }
  pass('A pending first-time AES-GCM vault creation stays locked when a manual lock arrives before key activation.');

  // A second tab creates and then deletes the vault while this tab is paused
  // immediately before its own first metadata write. The late create must not
  // recreate metadata after the real deletion transaction has committed.
  await pageC.evaluate(async pass=>{
    await window.HalDo.DataVault.unlock(pass);
    await window.HalDo.DataVault.deleteVault();
    const status=await window.HalDo.DataVault.getStatus();
    if(status.vaultExists||status.unlocked) throw new Error('Precondition: the race-test vault must be deleted and locked.');
  },PASS);
  const pageC2=await contextC.newPage();
  pageC2.on('pageerror',e=>errors.push(e.message));
  await pageC2.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageC2.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageC2);
  const delayedCreateDeleteSetup=await pageC.evaluate(pass=>{
    const vault=window.HalDo.DataVault;
    const subtle=window.crypto.subtle;
    const originalEncrypt=subtle.encrypt;
    const originalDescriptor=Object.getOwnPropertyDescriptor(subtle,'encrypt');
    let intercepted=false;
    window.__haldoCreateDeleteRaceStarted=false;
    window.__haldoCreateDeleteRaceRelease=null;
    window.__haldoCreateDeleteRaceSettled=false;
    window.__haldoCreateDeleteRaceResult=null;
    Object.defineProperty(subtle,'encrypt',{
      configurable:true,
      writable:true,
      value:function(){
        const args=arguments;
        if(!intercepted){
          intercepted=true;
          window.__haldoCreateDeleteRaceStarted=true;
          return new Promise((resolve,reject)=>{
            window.__haldoCreateDeleteRaceRelease=function(){
              Promise.resolve(originalEncrypt.apply(subtle,args)).then(resolve,reject);
            };
          });
        }
        return originalEncrypt.apply(subtle,arguments);
      }
    });
    window.__haldoRestoreCreateDeleteEncrypt=function(){
      if(originalDescriptor) Object.defineProperty(subtle,'encrypt',originalDescriptor);
      else delete subtle.encrypt;
    };
    vault.create(pass).then(result=>{
      window.__haldoCreateDeleteRaceResult={ok:true,result};
      window.__haldoCreateDeleteRaceSettled=true;
    },error=>{
      window.__haldoCreateDeleteRaceResult={ok:false,message:error&&error.message||'Unbekannter Fehler'};
      window.__haldoCreateDeleteRaceSettled=true;
    });
    return true;
  },PASS);
  assert.equal(delayedCreateDeleteSetup,true);
  try {
    await pageC.waitForFunction(()=>window.__haldoCreateDeleteRaceStarted===true,null,{timeout:15000});
    const competingCreate=await pageC2.evaluate(pass=>window.HalDo.DataVault.create(pass),PASS);
    assert.deepEqual(competingCreate,{created:true,unlocked:true},
      'The competing tab must create the shared vault before it deletes it.');
    await pageC2.evaluate(()=>window.HalDo.DataVault.deleteVault());
    const deletionState=await pageC2.evaluate(()=>window.HalDo.DataVault.getStatus());
    assert.equal(deletionState.vaultExists,false,'The competing tab must finish a real IndexedDB vault deletion.');
    await pageC.waitForFunction(()=>window.HalDo.DataVault.getStatus().then(status=>!status.deletionInProgress),null,{timeout:10000});
    await pageC.evaluate(()=>window.__haldoCreateDeleteRaceRelease());
    await pageC.waitForFunction(()=>window.__haldoCreateDeleteRaceSettled===true,null,{timeout:15000});
    const lateCreateResult=await pageC.evaluate(async()=>{
      const state=await window.HalDo.DataVault.getStatus();
      return {result:window.__haldoCreateDeleteRaceResult,vaultExists:state.vaultExists,recordCount:state.recordCount,unlocked:state.unlocked};
    });
    assert.equal(lateCreateResult.result.ok,false,
      'A pending create must reject when another tab starts and finishes deleting the vault.');
    assert.match(lateCreateResult.result.message,/Tresorlöschung abgebrochen/,
      'The rejection must identify the deletion race rather than claim success.');
    assert.equal(lateCreateResult.vaultExists,false,
      'A stale create must not recreate vault metadata after the concurrent delete.');
    assert.equal(lateCreateResult.recordCount,0);
    assert.equal(lateCreateResult.unlocked,false);
  } finally {
    await pageC.evaluate(()=>{
      if(typeof window.__haldoRestoreCreateDeleteEncrypt==='function') window.__haldoRestoreCreateDeleteEncrypt();
      if(typeof window.__haldoCreateDeleteRaceRelease==='function'&&!window.__haldoCreateDeleteRaceSettled) window.__haldoCreateDeleteRaceRelease();
      delete window.__haldoRestoreCreateDeleteEncrypt;
      delete window.__haldoCreateDeleteRaceStarted;
      delete window.__haldoCreateDeleteRaceRelease;
      delete window.__haldoCreateDeleteRaceSettled;
      delete window.__haldoCreateDeleteRaceResult;
    });
    await pageC2.close();
  }
  pass('A create paused before its metadata write cannot resurrect the vault after another tab completes an actual IndexedDB deletion.');

  // The create/delete profile has finished all of its checks. Close both its
  // pages before opening the four-tab no-BroadcastChannel stress scenario.
  await contextC.close();
  contextC=null;

  // A second regression deliberately removes BroadcastChannel from the creating
  // tab. The durable IndexedDB generation must still prevent stale metadata from
  // being written after another tab has finished deleting the vault.
  const contextE=await browser.newContext();
  const pageE=await contextE.newPage();
  await pageE.addInitScript(()=>{
    Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});
  });
  pageE.on('pageerror',e=>errors.push(e.message));
  await pageE.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageE.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageE);
  const channelSupport=await pageE.evaluate(()=>window.HalDo.DataVault.getStatus().then(status=>status.crossTabLockAvailable));
  assert.equal(channelSupport,false,'The stale-create test must run without BroadcastChannel support.');
  const pageE2=await contextE.newPage();
  pageE2.on('pageerror',e=>errors.push(e.message));
  await pageE2.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageE2.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageE2);
  const pageE3=await contextE.newPage();
  await pageE3.addInitScript(()=>{
    Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});
  });
  pageE3.on('pageerror',e=>errors.push(e.message));
  await pageE3.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageE3.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageE3);
  const peerChannelSupport=await pageE2.evaluate(()=>window.HalDo.DataVault.getStatus().then(status=>status.crossTabLockAvailable));
  assert.equal(peerChannelSupport,true,'The competing tab must retain normal BroadcastChannel support.');
  const noChannelCreateSetup=await pageE.evaluate(pass=>{
    const subtle=window.crypto.subtle,originalEncrypt=subtle.encrypt;
    const originalDescriptor=Object.getOwnPropertyDescriptor(subtle,'encrypt');
    let intercepted=false;
    window.__haldoNoChannelCreateStarted=false;
    window.__haldoNoChannelCreateRelease=null;
    window.__haldoNoChannelCreateSettled=false;
    window.__haldoNoChannelCreateResult=null;
    Object.defineProperty(subtle,'encrypt',{
      configurable:true,writable:true,
      value:function(){
        const args=arguments;
        if(!intercepted){
          intercepted=true;
          window.__haldoNoChannelCreateStarted=true;
          return new Promise((resolve,reject)=>{
            window.__haldoNoChannelCreateRelease=()=>Promise.resolve(originalEncrypt.apply(subtle,args)).then(resolve,reject);
          });
        }
        return originalEncrypt.apply(subtle,arguments);
      }
    });
    window.__haldoRestoreNoChannelCreate=function(){
      if(originalDescriptor) Object.defineProperty(subtle,'encrypt',originalDescriptor);
      else delete subtle.encrypt;
    };
    window.HalDo.DataVault.create(pass).then(result=>{
      window.__haldoNoChannelCreateResult={ok:true,result};window.__haldoNoChannelCreateSettled=true;
    },error=>{
      window.__haldoNoChannelCreateResult={ok:false,message:error&&error.message||'Unbekannter Fehler'};window.__haldoNoChannelCreateSettled=true;
    });
    return true;
  },PASS);
  assert.equal(noChannelCreateSetup,true);
  try {
    await pageE.waitForFunction(()=>window.__haldoNoChannelCreateStarted===true,null,{timeout:15000});
    const independentCreate=await pageE2.evaluate(pass=>window.HalDo.DataVault.create(pass),PASS);
    assert.deepEqual(independentCreate,{created:true,unlocked:true});
    const oldRecordId=await pageE2.evaluate(()=>window.HalDo.DataVault.put({
      appId:'anwaelte-pro',title:'Synthetic stale-session marker',body:'Must be removed by concurrent delete.'
    }));
    const staleUnlock=await pageE3.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
    assert.deepEqual(staleUnlock,{unlocked:true});
    assert.equal(await pageE3.evaluate(()=>window.HalDo.DataVault.isUnlocked()),true);
    await pageE2.evaluate(()=>window.HalDo.DataVault.deleteVault());
    const deletionStatus=await pageE2.evaluate(()=>window.HalDo.DataVault.getStatus());
    assert.equal(deletionStatus.vaultExists,false);
    await pageE.evaluate(()=>window.__haldoNoChannelCreateRelease());
    await pageE.waitForFunction(()=>window.__haldoNoChannelCreateSettled===true,null,{timeout:15000});
    const staleSessionAccess=await pageE3.evaluate(async id=>{
      let readError='',listError='',writeError='',deleteError='';
      try{await window.HalDo.DataVault.get(id,'anwaelte-pro');}catch(error){readError=error&&error.message||String(error);}
      try{await window.HalDo.DataVault.list('anwaelte-pro');}catch(error){listError=error&&error.message||String(error);}
      try{await window.HalDo.DataVault.put({appId:'anwaelte-pro',title:'Stale session write must fail'});}catch(error){writeError=error&&error.message||String(error);}
      // The local key is revoked by the first stale access; a separate later
      // regression below validates that an old session cannot delete a new vault.
      try{await window.HalDo.DataVault.deleteVault();}catch(error){deleteError=error&&error.message||String(error);}
      const status=await window.HalDo.DataVault.getStatus();
      return {readError,listError,writeError,deleteError,status,unlocked:window.HalDo.DataVault.isUnlocked()};
    },oldRecordId);
    assert.match(staleSessionAccess.readError,/in einer anderen Registerkarte gelöscht/);
    assert.match(staleSessionAccess.listError,/gesperrt|gelöscht/);
    assert.match(staleSessionAccess.writeError,/gesperrt|gelöscht/);
    assert.match(staleSessionAccess.deleteError,/gesperrt/);
    assert.equal(staleSessionAccess.status.vaultExists,false);
    assert.equal(staleSessionAccess.status.recordCount,0);
    assert.equal(staleSessionAccess.status.unlocked,false);
    assert.equal(staleSessionAccess.unlocked,false,
      'A stale no-channel tab must revoke its session key after detecting the new persistent generation.');
    const blockedCreate=await pageE.evaluate(async()=>{
      const status=await window.HalDo.DataVault.getStatus();
      const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('haldo_datavault_v1');request.onerror=()=>reject(request.error);request.onsuccess=()=>resolve(request.result);});
      const generation=await new Promise((resolve,reject)=>{
        const tx=db.transaction(['vaults'],'readonly'),request=tx.objectStore('vaults').get('__haldo_datavault_deletion_generation_v1__');
        request.onsuccess=()=>resolve(request.result&&request.result.generation);
        request.onerror=()=>reject(request.error);
      });
      db.close();
      return {result:window.__haldoNoChannelCreateResult,status,generation};
    });
    assert.equal(blockedCreate.result.ok,false,'A stale create must fail even though this tab cannot receive deletion broadcasts.');
    assert.match(blockedCreate.result.message,/Tresorlöschung abgebrochen/);
    assert.equal(blockedCreate.status.vaultExists,false,'The persistent generation guard must prevent metadata resurrection.');
    assert.equal(blockedCreate.status.recordCount,0);
    assert.equal(blockedCreate.status.unlocked,false);
    assert.equal(blockedCreate.generation,1,'The delete transaction must persist the new generation atomically.');
  } finally {
    await pageE.evaluate(()=>{
      if(typeof window.__haldoRestoreNoChannelCreate==='function') window.__haldoRestoreNoChannelCreate();
      if(typeof window.__haldoNoChannelCreateRelease==='function'&&!window.__haldoNoChannelCreateSettled) window.__haldoNoChannelCreateRelease();
      delete window.__haldoRestoreNoChannelCreate;delete window.__haldoNoChannelCreateStarted;
      delete window.__haldoNoChannelCreateRelease;delete window.__haldoNoChannelCreateSettled;delete window.__haldoNoChannelCreateResult;
    });
  }
  pass('Persistent IndexedDB deletion generation rejects stale creates and revokes an already-unlocked tab session even when BroadcastChannel is unavailable.');

  // The stale-create and stale-session fixtures have completed every assertion.
  // Close their now-unused tabs before opening the final stale-session fixture;
  // pageE2 remains alive as the peer that recreates and protects the new vault.
  await pageE.close();
  await pageE3.close();

  const pageE4=await contextE.newPage();
  await pageE4.addInitScript(()=>{
    Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});
  });
  pageE4.on('pageerror',e=>errors.push(e.message));
  await pageE4.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageE4.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageE4);
  const recreate=await pageE2.evaluate(pass=>window.HalDo.DataVault.create(pass),PASS);
  assert.deepEqual(recreate,{created:true,unlocked:true});
  const freshRecordId=await pageE2.evaluate(()=>window.HalDo.DataVault.put({
    appId:'anwaelte-pro',title:'Synthetic fresh vault marker',body:'Must survive stale old-session delete attempt.'
  }));
  const oldUnlock=await pageE4.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  assert.deepEqual(oldUnlock,{unlocked:true});
  // Advance the generation from the peer tab, then recreate the vault again.
  await pageE2.evaluate(()=>window.HalDo.DataVault.deleteVault());
  const secondRecreate=await pageE2.evaluate(pass=>window.HalDo.DataVault.create(pass),PASS);
  assert.deepEqual(secondRecreate,{created:true,unlocked:true});
  const protectedFreshRecord=await pageE2.evaluate(()=>window.HalDo.DataVault.put({
    appId:'anwaelte-pro',title:'Synthetic newest vault marker',body:'Must remain after stale delete.'
  }));
  const oldDelete=await pageE4.evaluate(async()=>{
    try{await window.HalDo.DataVault.deleteVault();return {accepted:true,error:''};}
    catch(error){return {accepted:false,error:error&&error.message||String(error)};}
  });
  assert.equal(oldDelete.accepted,false,'A stale session must not delete a newer vault incarnation.');
  assert.match(oldDelete.error,/Tresorsitzung ist veraltet/);
  const survivingVault=await pageE2.evaluate(async id=>({
    status:await window.HalDo.DataVault.getStatus(),
    record:await window.HalDo.DataVault.get(id,'anwaelte-pro')
  }),protectedFreshRecord);
  assert.equal(survivingVault.status.vaultExists,true);
  assert.equal(survivingVault.status.recordCount,1);
  assert.equal(survivingVault.record.title,'Synthetic newest vault marker');
  pass('A stale no-channel session cannot delete a newer vault after a delete/re-create cycle.');
  await contextE.close();

  contextD=await browser.newContext();
  const pageD=await contextD.newPage();
  pageD.on('pageerror',e=>errors.push(e.message));
  await pageD.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await pageD.waitForFunction(()=>!!(window.HalDo&&window.HalDo.DataVault),null,{timeout:30000});
  await closeWelcome(pageD);
  const delayedImportSetup=await pageD.evaluate(({pack,pass})=>{
    const vault=window.HalDo.DataVault;
    const subtle=window.crypto.subtle;
    const originalDecrypt=subtle.decrypt;
    const originalDescriptor=Object.getOwnPropertyDescriptor(subtle,'decrypt');
    let intercepted=false;
    window.__haldoImportRaceStarted=false;
    window.__haldoImportRaceRelease=null;
    window.__haldoImportRaceSettled=false;
    window.__haldoImportRaceResult=null;
    Object.defineProperty(subtle,'decrypt',{
      configurable:true,
      writable:true,
      value:function(){
        const args=arguments;
        if(!intercepted){
          intercepted=true;
          window.__haldoImportRaceStarted=true;
          return new Promise((resolve,reject)=>{
            window.__haldoImportRaceRelease=function(){
              Promise.resolve(originalDecrypt.apply(subtle,args)).then(resolve,reject);
            };
          });
        }
        return originalDecrypt.apply(subtle,arguments);
      }
    });
    window.__haldoRestoreImportDecrypt=function(){
      if(originalDescriptor) Object.defineProperty(subtle,'decrypt',originalDescriptor);
      else delete subtle.decrypt;
    };
    vault.importEncryptedBackup(pack,pass).then(result=>{
      window.__haldoImportRaceResult={ok:true,result};
      window.__haldoImportRaceSettled=true;
    },error=>{
      window.__haldoImportRaceResult={ok:false,message:error&&error.message||'Unbekannter Fehler'};
      window.__haldoImportRaceSettled=true;
    });
    return true;
  },{pack:backup,pass:PASS});
  assert.equal(delayedImportSetup,true);
  try {
    await pageD.waitForFunction(()=>window.__haldoImportRaceStarted===true,null,{timeout:15000});
    const lockDuringImport=await pageD.evaluate(()=>window.HalDo.DataVault.lockAll());
    assert.equal(lockDuringImport,0,'A lock while a clean-profile backup import is validating must invalidate the pending import.');
    await pageD.evaluate(()=>window.__haldoImportRaceRelease());
    await pageD.waitForFunction(()=>window.__haldoImportRaceSettled===true,null,{timeout:15000});
    const delayedImportResult=await pageD.evaluate(async()=>{
      const state=await window.HalDo.DataVault.getStatus();
      return {result:window.__haldoImportRaceResult,vaultExists:state.vaultExists,recordCount:state.recordCount,unlocked:state.unlocked};
    });
    assert.equal(delayedImportResult.result.ok,false,'A backup import interrupted by a lock must stop before any persistent write.');
    assert.equal(delayedImportResult.vaultExists,false);
    assert.equal(delayedImportResult.recordCount,0);
    assert.equal(delayedImportResult.unlocked,false);
  } finally {
    await pageD.evaluate(()=>{
      if(typeof window.__haldoRestoreImportDecrypt==='function') window.__haldoRestoreImportDecrypt();
      delete window.__haldoRestoreImportDecrypt;
      delete window.__haldoImportRaceStarted;
      delete window.__haldoImportRaceRelease;
      delete window.__haldoImportRaceSettled;
      delete window.__haldoImportRaceResult;
    });
  }
  pass('A backup import delayed during AES-GCM verification is rejected after a manual lock and writes no vault or records.');

  const lock=await page.evaluate(()=>{window.HalDo.DataVault.lockAll();return !window.HalDo.DataVault.isUnlocked();});
  assert.equal(lock,true);
  const writesBlocked=await page.evaluate(async()=>{try{await window.HalDo.DataVault.put({appId:'anwaelte-pro',title:'blocked'});return false;}catch(_){return true;}});
  assert.equal(writesBlocked,true);
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  pass('Manual shared-vault lock clears the memory key; writes stay blocked until the correct passphrase unlocks it.');

  const appStoreDispatch=await page.evaluate(()=>{
    const H=window.HalDo,app=H.Registry.featured.find(item=>item&&item.id==='app-registry');
    const beforeWindows=[...document.querySelectorAll('.window,.win-pro')];
    const beforeIds=new Set(beforeWindows.map(win=>win.id));
    const before=beforeWindows.length;
    const browserOpen=typeof H.AppBrowser?.open==='function';
    const registeredOpen=typeof H['app-registry']?.open==='function';
    const sameHandler=browserOpen&&registeredOpen&&H.AppBrowser.open===H['app-registry'].open;
    const unifiedStore=typeof H.AppStore?.open==='function'&&typeof H.SystemCenter?.open==='function';
    const result=H.LaunchDirect(app);
    const windows=[...document.querySelectorAll('.window,.win-pro')].map(win=>({
      id:win.id,title:win.querySelector('.win-title-pro,.win-title')?.textContent.trim()||'',
      visible:!!(win.getClientRects().length&&getComputedStyle(win).display!=='none')
    }));
    const openedWindows=windows.filter(win=>!beforeIds.has(win.id));
    const openedWindow=openedWindows[openedWindows.length-1]||null;
    return {before,after:windows.length,browserOpen,registeredOpen,sameHandler,unifiedStore,
      openedWindowId:openedWindow?.id||null,openedWindowTitle:openedWindow?.title||null,
      launchType:typeof H.Launch,resultType:typeof result,windows};
  });
  console.log('APPSTORE_DISPATCH_DIAGNOSTIC '+JSON.stringify(appStoreDispatch));
  assert.equal(appStoreDispatch.browserOpen,true,'The canonical AppBrowser must expose an open() handler.');
  assert.equal(appStoreDispatch.registeredOpen,true,'The registered app-registry entry must expose its existing open() handler.');
  assert.equal(appStoreDispatch.sameHandler,true,'The AppStore registry route must share the canonical AppBrowser handler.');
  assert.equal(appStoreDispatch.unifiedStore,true,'AppStore must be hosted by the existing System Center, not a second store.');
  assert.ok(appStoreDispatch.openedWindowId,'Launching the canonical AppStore must create a new shared-manager window.');
  assert.ok((appStoreDispatch.openedWindowTitle||'').includes('HalDo System Center Pro'),
    'The canonical AppStore entry must open the existing System Center host: '+JSON.stringify(appStoreDispatch));
  await acceptAppWelcome(page,'HalDo AppStore Pro Max Professional');
  // The canonical AppStore is the catalog tab inside the existing System Center.
  // Do not recreate or assert a second App-Registry window.
  const storeWindow=page.locator('#'+appStoreDispatch.openedWindowId);
  await storeWindow.waitFor({state:'visible',timeout:15000});
  const store=storeWindow.locator('.hsc').last();
  await store.waitFor({state:'visible',timeout:15000});
  const catalogSearch=store.locator('[data-product-search]');
  await catalogSearch.waitFor({state:'visible',timeout:15000});
  await catalogSearch.fill('HalDo Anwälte App Pro');
  await store.locator('[data-product-category]').selectOption('A');
  const categoryLawyer=store.locator('.hsc-product-card[data-product-id="anwaelte-pro"] [data-launch="anwaelte-pro"]');
  await categoryLawyer.waitFor({state:'visible',timeout:15000});
  pass('The single canonical System Center AppStore searches the live A-Z catalog and exposes the Professional Suite app in category A without creating a duplicate store.');

  await categoryLawyer.click();
  await acceptAppWelcome(page,'HalDo Anwälte App Pro');
  const lawyer=page.locator('.hdpro-workspace').last();
  const form=lawyer.locator('[data-workspace-form]');
  await form.waitFor({state:'visible',timeout:15000});
  await form.locator('[name="client"]').fill('Synthetic test client');
  await form.locator('[name="matter"]').fill('Synthetic matter 002');
  await form.locator('[name="status"]').fill('Prüfung');
  await form.locator('[name="deadline"]').fill('2026-12-30');
  await form.locator('[name="notes"]').fill('Synthetic legal workspace note only.');
  await form.locator('button[type="submit"]').click();
  await page.waitForFunction(()=>window.HalDo.DataVault.list('anwaelte-pro').then(items=>items.length===2),null,{timeout:15000});
  await lawyer.getByText('Synthetic test client',{exact:true}).waitFor({state:'visible',timeout:10000});
  await lawyer.getByRole('searchbox',{name:'Gespeicherte Einträge durchsuchen'}).waitFor({state:'visible',timeout:10000});
  await lawyer.getByRole('button',{name:'Eintrag Synthetic test client löschen'}).waitFor({state:'visible',timeout:10000});
  pass('Lawyer workspace search and record deletion expose descriptive accessible names to screen readers.');
  pass('Lawyers workspace saves and displays synthetic client/matter records through the encrypted anwaelte-pro namespace.');

  page.once('dialog',d=>d.accept());
  const syntheticClientRecord=lawyer.locator('article').filter({hasText:'Synthetic test client'});
  await syntheticClientRecord.locator('[data-workspace-delete]').click();
  await page.waitForFunction(()=>window.HalDo.DataVault.list('anwaelte-pro').then(items=>items.length===1),null,{timeout:15000});
  await lawyer.getByText('Synthetic case file',{exact:true}).waitFor({state:'visible',timeout:10000});
  pass('Lawyers workspace deletes only the selected synthetic client record after confirmation and preserves the earlier encrypted case record.');

  const lockedCount=await page.evaluate(()=>window.HalDo.DataVault.lockAll());
  assert.equal(lockedCount,1);
  await page.waitForFunction(()=>!document.querySelector('.hdpro-workspace')?.textContent.includes('Synthetic test client'),null,{timeout:10000});
  const lockedWorkspaceText=await lawyer.innerText();
  assert.match(lockedWorkspaceText,/gesperrt/);
  assert.ok(!lockedWorkspaceText.includes(CLIENT_SECRET),'The open lawyer view must clear previously decrypted content on global lock.');
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  await page.evaluate(()=>window.HalDo['anwaelte-pro'].open());
  await acceptAppWelcome(page,'HalDo Anwälte App Pro',false);
  const lawyerAfterUnlock=page.locator('.hdpro-workspace').last();
  await lawyerAfterUnlock.getByText('Synthetic case file',{exact:true}).waitFor({state:'visible',timeout:12000});
  pass('Global vault lock clears already-open decrypted workspace content; after unlock and reopen the encrypted records remain available.');

  const raceWorkspaceHarness=await page.evaluate(()=>{
    const vault=window.HalDo.DataVault;
    const originalGet=vault.get;
    window.__haldoOriginalVaultGet=originalGet;
    window.__haldoDelayedVaultGetReady=false;
    window.__haldoReleaseVaultGet=null;
    vault.get=function(id,appId){
      return originalGet.call(vault,id,appId).then(payload=>new Promise(resolve=>{
        window.__haldoDelayedVaultGetReady=true;
        window.__haldoReleaseVaultGet=()=>resolve(payload);
      }));
    };
    return true;
  });
  assert.equal(raceWorkspaceHarness,true);
  await page.evaluate(()=>window.HalDo['anwaelte-pro'].open());
  const raceWorkspace=page.locator('.hdpro-workspace').last();
  await page.waitForFunction(()=>window.__haldoDelayedVaultGetReady===true,null,{timeout:15000});
  await page.evaluate(()=>window.HalDo.DataVault.lockAll());
  await raceWorkspace.waitForFunction(root=>root.textContent.includes('gesperrt')&&!root.textContent.includes('Synthetic case file'),null,{timeout:10000});
  await page.evaluate(()=>window.__haldoReleaseVaultGet());
  await page.waitForTimeout(100);
  const postLockWorkspaceText=await raceWorkspace.innerText();
  assert.match(postLockWorkspaceText,/gesperrt/);
  assert.ok(!postLockWorkspaceText.includes('Synthetic case file'),
    'A decrypted load that completes after a vault lock must never repopulate the workspace.');
  await page.evaluate(()=>{
    window.HalDo.DataVault.get=window.__haldoOriginalVaultGet;
    delete window.__haldoOriginalVaultGet;
    delete window.__haldoDelayedVaultGetReady;
    delete window.__haldoReleaseVaultGet;
  });
  pass('A delayed decrypt finishing after global lock cannot repopulate a professional workspace with plaintext.');

  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  const directVaultRaceSetup=await page.evaluate(async()=>{
    const vault=window.HalDo.DataVault;
    const records=await vault.list('anwaelte-pro');
    if(!records.length) return false;
    const subtle=window.crypto.subtle;
    const originalDecrypt=subtle.decrypt;
    const originalDescriptor=Object.getOwnPropertyDescriptor(subtle,'decrypt');
    let intercepted=false;
    window.__haldoDirectDecryptStarted=false;
    window.__haldoDirectDecryptRelease=null;
    window.__haldoDirectVaultGetSettled=false;
    window.__haldoDirectVaultGetResult=null;
    Object.defineProperty(subtle,'decrypt',{
      configurable:true,
      writable:true,
      value:function(){
        const args=arguments;
        if(!intercepted){
          intercepted=true;
          window.__haldoDirectDecryptStarted=true;
          return new Promise((resolve,reject)=>{
            window.__haldoDirectDecryptRelease=function(){
              Promise.resolve(originalDecrypt.apply(subtle,args)).then(resolve,reject);
            };
          });
        }
        return originalDecrypt.apply(subtle,arguments);
      }
    });
    window.__haldoRestoreDirectDecrypt=function(){
      if(originalDescriptor) Object.defineProperty(subtle,'decrypt',originalDescriptor);
      else delete subtle.decrypt;
    };
    vault.get(records[0].id,'anwaelte-pro').then(payload=>{
      window.__haldoDirectVaultGetResult={ok:true,hasPayload:!!payload};
      window.__haldoDirectVaultGetSettled=true;
    },error=>{
      window.__haldoDirectVaultGetResult={ok:false,message:error&&error.message||'Unbekannter Fehler'};
      window.__haldoDirectVaultGetSettled=true;
    });
    return true;
  });
  assert.equal(directVaultRaceSetup,true,'A synthetic lawyer record must exist for the direct DataVault.get() race test.');
  try {
    await page.waitForFunction(()=>window.__haldoDirectDecryptStarted===true,null,{timeout:15000});
    const directLockCount=await page.evaluate(()=>window.HalDo.DataVault.lockAll());
    assert.equal(directLockCount,1);
    await page.evaluate(()=>window.__haldoDirectDecryptRelease());
    await page.waitForFunction(()=>window.__haldoDirectVaultGetSettled===true,null,{timeout:15000});
    const directVaultResult=await page.evaluate(async()=>({
      outcome:window.__haldoDirectVaultGetResult,
      status:await window.HalDo.DataVault.getStatus()
    }));
    assert.equal(directVaultResult.outcome.ok,false,'DataVault.get() must not resolve plaintext after the key is cleared.');
    assert.match(directVaultResult.outcome.message,/gesperrt/i,'A get() completing after lock must reject with a locked-session error.');
    assert.equal(directVaultResult.status.unlocked,false,'The direct read race must leave the shared DataVault locked.');
  } finally {
    await page.evaluate(()=>{
      if(typeof window.__haldoRestoreDirectDecrypt==='function') window.__haldoRestoreDirectDecrypt();
      delete window.__haldoRestoreDirectDecrypt;
      delete window.__haldoDirectDecryptStarted;
      delete window.__haldoDirectDecryptRelease;
      delete window.__haldoDirectVaultGetSettled;
      delete window.__haldoDirectVaultGetResult;
    });
  }
  pass('DataVault.get() rejects an AES-GCM decrypt that completes after a manual lock; the shared API never returns stale plaintext.');

  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  const pendingListLockCount=await page.evaluate(()=>{
    window.__haldoListRaceSettled=false;
    window.__haldoListRaceResult=null;
    window.HalDo.DataVault.list('anwaelte-pro').then(items=>{
      window.__haldoListRaceResult={ok:true,count:items.length};
      window.__haldoListRaceSettled=true;
    },error=>{
      window.__haldoListRaceResult={ok:false,message:error&&error.message||'Unbekannter Fehler'};
      window.__haldoListRaceSettled=true;
    });
    return window.HalDo.DataVault.lockAll();
  });
  assert.equal(pendingListLockCount,1,'A pending DataVault.list() must start in an unlocked session.');
  await page.waitForFunction(()=>window.__haldoListRaceSettled===true,null,{timeout:15000});
  const pendingListResult=await page.evaluate(()=>window.__haldoListRaceResult);
  assert.equal(pendingListResult.ok,false,'DataVault.list() must reject a metadata result that completes after lock.');
  assert.match(pendingListResult.message,/(?:während des Lesens|während des Zugriffs) gesperrt/i,
    'DataVault.list() must reject after lock at either the list-read guard or the earlier session-generation guard.');
  pass('DataVault.list() rejects a pending result when lock arrives at either its list-read or session-generation guard.');
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  await page.evaluate(()=>window.HalDo.Launch(window.HalDo.Registry.featured.find(app=>app&&app.id==='gesetze-pro')));
  await acceptAppWelcome(page,'HalDo Gesetze App Pro');
  const laws=page.locator('.hdpro-laws').last();
  await laws.locator('[data-law-search]').waitFor({state:'visible',timeout:15000});
  await laws.locator('[data-law-search]').fill('Grundgesetz');
  await laws.getByText('Grundgesetz',{exact:false}).waitFor({state:'visible',timeout:10000});
  await laws.getByRole('searchbox',{name:'Gesetzesverzeichnis durchsuchen'}).waitFor({state:'visible',timeout:10000});
  await laws.getByRole('button',{name:'Gesetz GG Grundgesetz verschlüsselt merken'}).waitFor({state:'visible',timeout:10000});
  assert.equal(await laws.locator('a[href="https://www.gesetze-im-internet.de/gg/"]').count(),1);
  await laws.locator('[data-law-save="GG"]').click();
  await page.waitForFunction(()=>window.HalDo.DataVault.list('gesetze-pro').then(items=>items.length===1),null,{timeout:15000});
  await laws.getByText('GG wurde verschlüsselt gemerkt',{exact:false}).waitFor({state:'visible',timeout:10000});
  pass('Laws app filters its curated German statute index, links to the official portal and stores saved references encrypted.');

  // A save callback must not touch the DOM after its managed app window closes.
  await page.evaluate(() => {
    const vault = window.HalDo.DataVault;
    window.__haldoOriginalPutForLawClose = vault.put;
    window.__haldoReleaseLawClosePut = null;
    vault.put = () => new Promise(resolve => { window.__haldoReleaseLawClosePut = resolve; });
  });
  try {
    // The previous law-search assertion filters the list to Grundgesetz.
    // Clear that filter before exercising the separate BGB save callback.
    await laws.locator('[data-law-search]').fill('');
    await laws.locator('[data-law-save="BGB"]').waitFor({state:'visible',timeout:5000});
    await laws.locator('[data-law-save="BGB"]').click();
    await page.waitForFunction(() => typeof window.__haldoReleaseLawClosePut === 'function', null, {timeout:5000});
    await closeManagedWindow(page, laws);
    await page.evaluate(() => window.__haldoReleaseLawClosePut('synthetic-close-test'));
    await page.waitForTimeout(100);
  } finally {
    await page.evaluate(() => {
      window.HalDo.DataVault.put = window.__haldoOriginalPutForLawClose;
      delete window.__haldoOriginalPutForLawClose;
      delete window.__haldoReleaseLawClosePut;
    });
  }
  assert.deepEqual(errors, [], 'A delayed law-save callback must not throw after its window is closed.');
  pass('A pending law-library save settles safely after its managed window is closed.');

  await page.evaluate(()=>window.HalDo.Launch(window.HalDo.Registry.featured.find(app=>app&&app.id==='logo-patent-pro')));
  await acceptAppWelcome(page,'HalDo Logo & Patent App Pro');
  const brand=page.locator('.hdpro-brand').last();
  await brand.locator('[data-brand-name]').waitFor({state:'visible',timeout:15000});
  await brand.locator('[data-brand-name]').fill(BRAND_SECRET);
  await brand.locator('[data-brand-sub]').fill('Synthetic local draft');
  const downloadWait=page.waitForEvent('download');
  await brand.locator('[data-brand-export]').click();
  const download=await downloadWait;
  assert.equal(download.suggestedFilename(),'haldo-logo-entwurf.svg');
  const svgPath=path.join(ROOT,'.haldo-professional-suite-test.svg');
  await download.saveAs(svgPath);
  const svg=await fs.readFile(svgPath,'utf8');
  assert.match(svg,/<svg\s/);assert.match(svg,/<circle|<rect/);
  assert.ok(svg.includes(BRAND_SECRET.slice(0,18)),'The downloaded SVG must contain the selected brand name.');
  assert.ok(svg.includes('Synthetic local draft'),'The downloaded SVG must contain the selected subtitle.');
  pass('The exported SVG includes the selected brand name and subtitle, not only a generic symbol.');
  await fs.unlink(svgPath);
  await brand.locator('[data-brand-save]').click();
  await page.waitForFunction(()=>window.HalDo.DataVault.list('logo-patent-pro').then(items=>items.length===2),null,{timeout:15000});
  pass('Logo studio creates a genuine SVG file and saves editable drafts in the encrypted logo-patent-pro namespace.');

  // Exercise the rejection callback after closing the Logo Studio window.
  await page.evaluate(() => {
    const vault = window.HalDo.DataVault;
    window.__haldoOriginalPutForBrandClose = vault.put;
    window.__haldoRejectBrandClosePut = null;
    vault.put = () => new Promise((resolve, reject) => { window.__haldoRejectBrandClosePut = reject; });
  });
  try {
    await brand.locator('[data-brand-save]').click();
    await page.waitForFunction(() => typeof window.__haldoRejectBrandClosePut === 'function', null, {timeout:5000});
    await closeManagedWindow(page, brand);
    await page.evaluate(() => window.__haldoRejectBrandClosePut(new Error('synthetic closed-window failure')));
    await page.waitForTimeout(100);
  } finally {
    await page.evaluate(() => {
      window.HalDo.DataVault.put = window.__haldoOriginalPutForBrandClose;
      delete window.__haldoOriginalPutForBrandClose;
      delete window.__haldoRejectBrandClosePut;
    });
  }
  assert.deepEqual(errors, [], 'A delayed Logo Studio error callback must not throw after its window is closed.');
  pass('Logo Studio handles a rejected save after its managed window has been closed.');

  // Reopen the brand module and exercise its project-form success callback too.
  await page.evaluate(() => window.HalDo['logo-patent-pro'].open());
  const brandFormWindow = page.locator('.hdpro-brand').last();
  await brandFormWindow.locator('[data-ip-form]').waitFor({state:'visible',timeout:10000});
  await page.evaluate(() => {
    const vault = window.HalDo.DataVault;
    window.__haldoOriginalPutForIpClose = vault.put;
    window.__haldoReleaseIpClosePut = null;
    vault.put = () => new Promise(resolve => { window.__haldoReleaseIpClosePut = resolve; });
  });
  try {
    await brandFormWindow.locator('[data-ip-form] input[name="title"]').fill('Synthetic closed-window IP project');
    await brandFormWindow.locator('[data-ip-form] button[type="submit"]').click();
    await page.waitForFunction(() => typeof window.__haldoReleaseIpClosePut === 'function', null, {timeout:5000});
    await closeManagedWindow(page, brandFormWindow);
    await page.evaluate(() => window.__haldoReleaseIpClosePut('synthetic-close-test'));
    await page.waitForTimeout(100);
  } finally {
    await page.evaluate(() => {
      window.HalDo.DataVault.put = window.__haldoOriginalPutForIpClose;
      delete window.__haldoOriginalPutForIpClose;
      delete window.__haldoReleaseIpClosePut;
    });
  }
  assert.deepEqual(errors, [], 'A delayed IP project form callback must not throw after its window is closed.');
  pass('Logo/Patent project-form save settles safely after its managed window is closed.');

  await page.evaluate(secret=>window.HalDo.DataVault.put({
    appId:'anwaelte-pro',title:'Synthetic delete guard record',client:secret,notes:'Synthetic deletion regression only'
  }),DELETE_SECRET);
  const deleteGuardReadback=await page.evaluate(async secret=>{
    const records=await window.HalDo.DataVault.list('anwaelte-pro');
    for(const record of records){
      const payload=await window.HalDo.DataVault.get(record.id,'anwaelte-pro');
      if(payload&&payload.client===secret)return true;
    }
    return false;
  },DELETE_SECRET);
  assert.equal(deleteGuardReadback,true,'The delete-guard record must be persisted and readable before checking its app view.');

  // A failed persistent deletion must still leave the vault locked, while its
  // IndexedDB transaction rolls back without losing the existing encrypted records.
  const failedDeleteState=await page.evaluate(async()=>{
    const proto=IDBObjectStore.prototype;
    const original=Object.getOwnPropertyDescriptor(proto,'clear');
    let intercepted=false;
    Object.defineProperty(proto,'clear',{
      configurable:true,
      writable:true,
      value:function(){
        if(this.name==='records'){
          intercepted=true;
          throw new Error('Synthetic IndexedDB deletion failure');
        }
        return original.value.apply(this,arguments);
      }
    });
    let error='';
    const deletion=window.HalDo.DataVault.deleteVault();
    const lockedImmediately=!window.HalDo.DataVault.isUnlocked();
    try{await deletion;}catch(reason){error=reason&&reason.message||String(reason);}
    finally{
      if(original)Object.defineProperty(proto,'clear',original);
      else delete proto.clear;
    }
    const status=await window.HalDo.DataVault.getStatus();
    return {
      intercepted,error,lockedImmediately,
      vaultExists:status.vaultExists,
      recordCount:status.recordCount,
      unlocked:status.unlocked
    };
  });
  assert.equal(failedDeleteState.intercepted,true,'The synthetic records.clear failure must be reached.');
  assert.equal(failedDeleteState.lockedImmediately,true,'A failed delete must clear the in-memory key immediately.');
  assert.match(failedDeleteState.error,/Synthetic IndexedDB deletion failure/);
  assert.equal(failedDeleteState.vaultExists,true,'The aborted transaction must preserve the vault metadata.');
  assert.ok(failedDeleteState.recordCount>0,'The aborted transaction must preserve existing encrypted records.');
  assert.equal(failedDeleteState.unlocked,false,'A failed delete must never reactivate the previous key.');
  await page.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  const preservedAfterFailedDelete=await page.evaluate(async secret=>{
    const records=await window.HalDo.DataVault.list('anwaelte-pro');
    for(const record of records){
      const payload=await window.HalDo.DataVault.get(record.id,'anwaelte-pro');
      if(payload&&payload.client===secret)return true;
    }
    return false;
  },DELETE_SECRET);
  assert.equal(preservedAfterFailedDelete,true,
    'An IndexedDB delete failure must leave the pre-existing encrypted record readable after deliberate re-unlock.');
  pass('A failed vault delete rolls back atomically, remains locked and preserves encrypted records until explicit re-unlock.');

  // Professional windows must clamp their desktop defaults to a phone-sized viewport.
  await page.setViewportSize({width:390,height:844});

  await page.evaluate(()=>window.HalDo['anwaelte-pro'].open());
  const mobileLawyer=page.locator('.hdpro-workspace').last();
  await mobileLawyer.locator('[data-workspace-form]').waitFor({state:'visible',timeout:15000});
  const lawyerMobileMetrics=await mobileLawyer.evaluate(root=>{
    const win=root.closest('.win-pro,.window'),rect=win.getBoundingClientRect();
    return {
      left:rect.left,right:rect.right,bottom:rect.bottom,
      viewportWidth:window.innerWidth,viewportHeight:window.innerHeight,
      clientWidth:root.clientWidth,scrollWidth:root.scrollWidth
    };
  });
  assert.ok(lawyerMobileMetrics.left>=0&&lawyerMobileMetrics.right<=lawyerMobileMetrics.viewportWidth,
    'The lawyer workspace window must remain inside a 390px viewport.');
  assert.ok(lawyerMobileMetrics.bottom<=lawyerMobileMetrics.viewportHeight,
    'The lawyer workspace window must remain inside the mobile viewport height.');
  assert.ok(lawyerMobileMetrics.scrollWidth<=lawyerMobileMetrics.clientWidth+2,
    'The lawyer workspace must not require horizontal scrolling at 390px.');
  pass('Lawyer workspace stays inside the 390×844 viewport without horizontal content overflow.');
  const lawyerFirstControl=mobileLawyer.locator('[data-workspace-form] input').first();
  await lawyerFirstControl.focus();
  const lawyerFocusedFirst=await lawyerFirstControl.evaluate(el=>el===document.activeElement);
  assert.equal(lawyerFocusedFirst,true);
  await page.keyboard.press('Tab');
  const lawyerTabResult=await mobileLawyer.evaluate(root=>({
    moved:root.querySelector('[data-workspace-form] input')!==document.activeElement,
    inside:root.contains(document.activeElement)
  }));
  assert.equal(lawyerTabResult.moved,true,'Tab must move to the next native workspace control.');
  assert.equal(lawyerTabResult.inside,true,'Keyboard focus must remain inside the lawyer workspace controls.');
  pass('Lawyer workspace native fields are reachable through keyboard Tab navigation.');
  await closeManagedWindow(page,mobileLawyer);

  await page.evaluate(()=>window.HalDo['gesetze-pro'].open());
  const mobileLaws=page.locator('.hdpro-laws').last();
  const mobileLawSearch=mobileLaws.locator('[data-law-search]');
  await mobileLawSearch.waitFor({state:'visible',timeout:15000});
  await mobileLawSearch.fill('Grundgesetz');
  const lawsMobileMetrics=await mobileLaws.evaluate(root=>{
    const win=root.closest('.win-pro,.window'),rect=win.getBoundingClientRect();
    return {
      left:rect.left,right:rect.right,bottom:rect.bottom,
      viewportWidth:window.innerWidth,viewportHeight:window.innerHeight,
      clientWidth:root.clientWidth,scrollWidth:root.scrollWidth
    };
  });
  assert.ok(lawsMobileMetrics.left>=0&&lawsMobileMetrics.right<=lawsMobileMetrics.viewportWidth,
    'The law library window must remain inside a 390px viewport.');
  assert.ok(lawsMobileMetrics.bottom<=lawsMobileMetrics.viewportHeight);
  assert.ok(lawsMobileMetrics.scrollWidth<=lawsMobileMetrics.clientWidth+2,
    'The law library must not require horizontal scrolling at 390px.');
  pass('Law library stays inside the 390×844 viewport without horizontal content overflow.');
  await mobileLawSearch.focus();
  await page.keyboard.press('Tab');
  const officialLinkFocused=await mobileLaws.locator('a[href="https://www.gesetze-im-internet.de/gg/"]').evaluate(el=>el===document.activeElement);
  assert.equal(officialLinkFocused,true,'Tab from search must reach the official statute source link.');
  await page.keyboard.press('Tab');
  const lawSaveFocused=await mobileLaws.locator('[data-law-save="GG"]').evaluate(el=>el===document.activeElement);
  assert.equal(lawSaveFocused,true,'The encrypted-save action must be reachable after the official source link.');
  pass('Law library keyboard order reaches the official source link and encrypted-save action.');
  await closeManagedWindow(page,mobileLaws);

  await page.evaluate(()=>window.HalDo['logo-patent-pro'].open());
  const mobileBrand=page.locator('.hdpro-brand').last();
  const brandName=mobileBrand.locator('[data-brand-name]');
  await brandName.waitFor({state:'visible',timeout:15000});
  const brandMobileMetrics=await mobileBrand.evaluate(root=>{
    const win=root.closest('.win-pro,.window'),rect=win.getBoundingClientRect();
    return {
      left:rect.left,right:rect.right,bottom:rect.bottom,
      viewportWidth:window.innerWidth,viewportHeight:window.innerHeight,
      clientWidth:root.clientWidth,scrollWidth:root.scrollWidth
    };
  });
  assert.ok(brandMobileMetrics.left>=0&&brandMobileMetrics.right<=brandMobileMetrics.viewportWidth,
    'The brand studio window must remain inside a 390px viewport.');
  assert.ok(brandMobileMetrics.bottom<=brandMobileMetrics.viewportHeight);
  assert.ok(brandMobileMetrics.scrollWidth<=brandMobileMetrics.clientWidth+2,
    'The brand studio must not require horizontal scrolling at 390px.');
  pass('Logo/Patent studio stays inside the 390×844 viewport without horizontal content overflow.');
  await brandName.focus();
  await page.keyboard.press('Tab');
  assert.equal(await mobileBrand.locator('[data-brand-sub]').evaluate(el=>el===document.activeElement),
    true,'Tab from the brand name must reach the subtitle.');
  await page.keyboard.press('Tab');
  assert.equal(await mobileBrand.locator('[data-brand-color]').evaluate(el=>el===document.activeElement),
    true,'Tab must reach the native color control.');
  await page.keyboard.press('Tab');
  assert.equal(await mobileBrand.locator('[data-brand-shape]').evaluate(el=>el===document.activeElement),
    true,'Tab must reach the shape selector.');
  pass('Logo/Patent editor exposes a predictable keyboard order for name, subtitle, color and shape.');
  await closeManagedWindow(page,mobileBrand);

  // Cover both narrow phone widths in addition to the 390px mobile baseline.
  const narrowProfessionalApps=[
    {id:'anwaelte-pro',selector:'.hdpro-workspace',ready:'[data-workspace-form]',label:'Lawyer workspace'},
    {id:'gesetze-pro',selector:'.hdpro-laws',ready:'[data-law-search]',label:'Law library'},
    {id:'logo-patent-pro',selector:'.hdpro-brand',ready:'[data-brand-name]',label:'Logo/Patent studio'}
  ];
  for(const width of [360,320]){
    await page.setViewportSize({width,height:844});
    for(const app of narrowProfessionalApps){
      await page.evaluate(id=>window.HalDo[id].open(),app.id);
      const root=page.locator(app.selector).last();
      await root.locator(app.ready).waitFor({state:'visible',timeout:15000});
      const metrics=await root.evaluate(element=>{
        const win=element.closest('.win-pro,.window'),rect=win.getBoundingClientRect();
        return {left:rect.left,right:rect.right,bottom:rect.bottom,viewportWidth:window.innerWidth,viewportHeight:window.innerHeight,clientWidth:element.clientWidth,scrollWidth:element.scrollWidth};
      });
      assert.ok(metrics.left>=0&&metrics.right<=metrics.viewportWidth,app.label+' window must remain inside '+width+'px viewport.');
      assert.ok(metrics.bottom<=metrics.viewportHeight,app.label+' window must remain inside the mobile viewport height.');
      assert.ok(metrics.scrollWidth<=metrics.clientWidth+2,app.label+' must not have horizontal content overflow at '+width+'px.');
      pass(app.label+' stays inside the '+width+'px viewport without horizontal content overflow.');
      if(app.id==='anwaelte-pro'){
        const firstInput=root.locator('[data-workspace-form] input').first();
        await firstInput.focus();
        await page.keyboard.press('Tab');
        const focus=await root.evaluate(element=>({moved:element.querySelector('[data-workspace-form] input')!==document.activeElement,inside:element.contains(document.activeElement)}));
        assert.equal(focus.moved,true,'Lawyer workspace Tab must advance to another native field at '+width+'px.');
        assert.equal(focus.inside,true,'Lawyer workspace keyboard focus must stay inside the work area at '+width+'px.');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await firstInput.evaluate(el=>el===document.activeElement),true,'Lawyer workspace Shift+Tab must return to the first field at '+width+'px.');
        pass('Lawyer workspace reverse Shift+Tab order works at '+width+'px.');
      }else if(app.id==='gesetze-pro'){
        const search=root.locator('[data-law-search]');
        await search.focus();
        await page.keyboard.press('Tab');
        assert.equal(await root.locator('a[href="https://www.gesetze-im-internet.de/gg/"]').evaluate(el=>el===document.activeElement),true,'Law library Tab must reach the official source at '+width+'px.');
        await page.keyboard.press('Tab');
        const save=root.locator('[data-law-save="GG"]');
        assert.equal(await save.evaluate(el=>el===document.activeElement),true,'Law library Tab must reach the encrypted-save action at '+width+'px.');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await root.locator('a[href="https://www.gesetze-im-internet.de/gg/"]').evaluate(el=>el===document.activeElement),true,'Law library Shift+Tab must return to the official source at '+width+'px.');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await search.evaluate(el=>el===document.activeElement),true,'Law library Shift+Tab must return to search at '+width+'px.');
        pass('Law library reverse Shift+Tab order works at '+width+'px.');
      }else if(app.id==='logo-patent-pro'){
        const name=root.locator('[data-brand-name]');
        await name.focus();
        await page.keyboard.press('Tab');
        assert.equal(await root.locator('[data-brand-sub]').evaluate(el=>el===document.activeElement),true,'Brand editor Tab must reach the subtitle at '+width+'px.');
        await page.keyboard.press('Tab');
        assert.equal(await root.locator('[data-brand-color]').evaluate(el=>el===document.activeElement),true,'Brand editor Tab must reach the color picker at '+width+'px.');
        await page.keyboard.press('Tab');
        const shape=root.locator('[data-brand-shape]');
        assert.equal(await shape.evaluate(el=>el===document.activeElement),true,'Brand editor Tab must reach the shape selector at '+width+'px.');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await root.locator('[data-brand-color]').evaluate(el=>el===document.activeElement),true,'Brand editor Shift+Tab must return to color at '+width+'px.');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await root.locator('[data-brand-sub]').evaluate(el=>el===document.activeElement),true,'Brand editor Shift+Tab must return to subtitle at '+width+'px.');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await name.evaluate(el=>el===document.activeElement),true,'Brand editor Shift+Tab must return to name at '+width+'px.');
        pass('Logo/Patent editor reverse Shift+Tab order works at '+width+'px.');
      }
      pass(app.label+' keyboard navigation remains reachable at '+width+'px.');
      await closeManagedWindow(page,root);
    }
  }
  await page.setViewportSize({width:1440,height:1000});
  const workspaceCountBeforeDeleteGuard=await page.locator('.hdpro-workspace').count();
  await page.evaluate(()=>window.HalDo['anwaelte-pro'].open());
  await acceptAppWelcome(page,'HalDo Anwälte App Pro',false);
  await page.waitForFunction(before=>document.querySelectorAll('.hdpro-workspace').length>before,workspaceCountBeforeDeleteGuard,{timeout:15000});
  await page.waitForFunction(secret=>Array.from(document.querySelectorAll('.hdpro-workspace')).some(root=>root.textContent.includes(secret)),DELETE_SECRET,{timeout:15000});
  const deleteGuard=page.locator('.hdpro-workspace').filter({hasText:DELETE_SECRET}).last();
  assert.equal(await deleteGuard.count(),1,'The delete-guard check must target a real workspace containing the persisted synthetic record.');
  const immediateDeleteLock=await page.evaluate(async pass=>{
    const deletion=window.HalDo.DataVault.deleteVault();
    const lockedImmediately=!window.HalDo.DataVault.isUnlocked();
    let concurrentUnlockError='';
    try{await window.HalDo.DataVault.unlock(pass);}
    catch(error){concurrentUnlockError=error&&error.message||String(error);}
    const remainsLockedAfterConcurrentUnlock=!window.HalDo.DataVault.isUnlocked();
    await deletion;
    return {
      lockedImmediately,
      concurrentUnlockError,
      remainsLockedAfterConcurrentUnlock,
      remainsLockedAfterDelete:!window.HalDo.DataVault.isUnlocked()
    };
  },PASS);
  assert.equal(immediateDeleteLock.lockedImmediately,true,
    'Deleting the shared vault must clear the in-memory key synchronously before IndexedDB deletion completes.');
  assert.match(immediateDeleteLock.concurrentUnlockError,/wird gerade gelöscht/,
    'A concurrent unlock must be rejected while the persistent delete is in flight.');
  assert.equal(immediateDeleteLock.remainsLockedAfterConcurrentUnlock,true,
    'A concurrent unlock must not reinstall the key during deletion.');
  assert.equal(immediateDeleteLock.remainsLockedAfterDelete,true,
    'The successful persistent delete must finish with no active memory key.');
  await page.waitForFunction(secret=>{
    const workspace=document.querySelectorAll('.hdpro-workspace');
    const vault=document.querySelector('.hdv1-root');
    return workspace.length>0&&Array.from(workspace).every(root=>
      root.textContent.includes('gemeinsame HalDo DataVault wurde gesperrt')&&!root.textContent.includes(secret)
    )&&!!vault&&vault.textContent.includes('Noch kein Tresor')&&!vault.textContent.includes('Synthetic case file');
  },DELETE_SECRET,{timeout:15000});
  pass('Deleting the shared vault locks the key immediately, removes all records atomically and clears plaintext from every open DataVault/Professional window.');

  // The maximum record count is a real storage invariant, not a best-effort
  // preflight check. Run this storage-only boundary test in a minimal same-origin
  // shell: full OS/Professional integration has already been exercised above,
  // and re-parsing the 1 MB production index in a fresh context adds unrelated
  // startup cost without increasing coverage of the IndexedDB capacity invariant.
  contextLimit=await browser.newContext();
  const capacityShellUrl='http://127.0.0.1:'+port+'/__tests__/datavault-capacity-shell.html';
  const limitPage=await contextLimit.newPage();
  limitPage.on('pageerror',e=>errors.push(e.message));
  await openVaultTestShell(limitPage,capacityShellUrl);
  await limitPage.evaluate(pass=>window.HalDo.DataVault.create(pass),PASS);

  // A genuinely separate same-origin tab has its own in-memory session key.
  // Unlock it independently before the two pages compete for the last slot.
  const limitPage2=await contextLimit.newPage();
  limitPage2.on('pageerror',e=>errors.push(e.message));
  await openVaultTestShell(limitPage2,capacityShellUrl);
  await limitPage2.evaluate(pass=>window.HalDo.DataVault.unlock(pass),PASS);
  assert.equal(await limitPage2.evaluate(()=>window.HalDo.DataVault.isUnlocked()),true,
    'The second same-origin tab must unlock its own memory-only DataVault key.');

  const maxRecords=await limitPage.evaluate(()=>window.HalDo.DataVault.limits.maxRecords);
  assert.equal(maxRecords,5000);
  const seededCount=await limitPage.evaluate(async maximum=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_datavault_v1');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>resolve(request.result);
    });
    try {
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(['records'],'readwrite');
        const store=tx.objectStore('records');
        for(let i=0;i<maximum-1;i++){
          const id=(i+1).toString(16).padStart(16,'0');
          store.add({
            key:'primary:'+id,vaultId:'primary',id,appId:'anwaelte-pro',
            iv:'AAAAAAAAAAAAAAAA',ciphertext:'AAAAAAAAAAAAAAAAAAAAAA==',
            createdAt:'2026-12-21T00:00:00.000Z',updatedAt:'2026-12-21T00:00:00.000Z'
          });
        }
        tx.oncomplete=resolve;
        tx.onerror=()=>reject(tx.error||new Error('Capacity fixture transaction failed.'));
        tx.onabort=()=>reject(tx.error||new Error('Capacity fixture transaction aborted.'));
      });
    } finally {
      db.close();
    }
    return (await window.HalDo.DataVault.getStatus()).recordCount;
  },maxRecords);
  assert.equal(seededCount,4999,'The isolated capacity profile must begin with exactly one free record slot.');
  const capacityRace=await Promise.all([
    limitPage.evaluate(async()=>{
      try {
        return {status:'fulfilled',id:await window.HalDo.DataVault.put({
          appId:'anwaelte-pro',title:'Synthetic cross-tab capacity race A'
        })};
      } catch(error) {
        return {status:'rejected',message:error&&error.message||String(error)};
      }
    }),
    limitPage2.evaluate(async()=>{
      try {
        return {status:'fulfilled',id:await window.HalDo.DataVault.put({
          appId:'anwaelte-pro',title:'Synthetic cross-tab capacity race B'
        })};
      } catch(error) {
        return {status:'rejected',message:error&&error.message||String(error)};
      }
    })
  ]);
  const [capacityStateA,capacityStateB]=await Promise.all([
    limitPage.evaluate(async()=>(await window.HalDo.DataVault.getStatus()).recordCount),
    limitPage2.evaluate(async()=>(await window.HalDo.DataVault.getStatus()).recordCount)
  ]);
  assert.equal(capacityRace.filter(result=>result.status==='fulfilled').length,1,
    'Exactly one of two same-origin tabs may claim the final DataVault record slot.');
  assert.equal(capacityRace.filter(result=>result.status==='rejected').length,1,
    'The competing tab write must fail closed at the maximum record count.');
  assert.match(capacityRace.find(result=>result.status==='rejected').message,/5\.000 Datensätze begrenzt/);
  assert.equal(capacityStateA,5000,
    'Concurrent inserts across tabs must never exceed the declared 5,000-record storage limit.');
  assert.equal(capacityStateB,5000,
    'Both tabs must observe the same final IndexedDB record count.');
  pass('The 5,000-record limit is atomic across two same-origin tabs: one encrypted insert succeeds, the competing tab is explicitly rejected, and both tabs observe exactly 5,000 records.');

  assert.deepEqual(errors,[],'Uncaught browser errors: '+errors.join(' | '));
  console.log('HalDo Professional Suite/DataVault browser: '+checks.length+'/'+checks.length+' checks passed.');
} finally {
  if(contextLimit)await contextLimit.close();
  if(contextD)await contextD.close();
  if(contextC)await contextC.close();
  if(contextB)await contextB.close();
  if(contextA)await contextA.close();
  if(browser)await browser.close();
  if(server.listening)await new Promise(resolve=>server.close(resolve));
}

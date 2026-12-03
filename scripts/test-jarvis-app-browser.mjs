import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const file=path.resolve(ROOT,'.'+pathname);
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
function pass(label){checks.push(label);console.log('PASS '+label);}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Jarvis&&typeof window.HalDo.Jarvis.open==='function'),null,{timeout:30000});
  pass('HalDo Jarvis-Modul wird nach den gemeinsamen HalDo-Diensten geladen.');

  const firstWelcome=page.locator('#haldo-v161-welcome');
  if(await firstWelcome.count()){
    await firstWelcome.locator('.h161-button').click();
    await firstWelcome.waitFor({state:'detached',timeout:10000});
  }
  const contract=await page.evaluate(()=>{
    const H=window.HalDo;
    return {
      registry:H.Registry.featured.some(item=>item.id==='jarvis'&&item.n==='HalDo Jarvis AI Pro Max'),
      category:H.Master.getCategoryApps('A').some(item=>item.id==='jarvis'),
      route:H.SystemV157.routes().includes('jarvis'),
      handler:typeof H.Jarvis.open==='function',
      voiceHub:typeof H.VoiceHub?.process==='function',
      skillApi:typeof H.Jarvis.registerSkill==='undefined'&&typeof H.Jarvis.runSkill==='function'&&typeof H.Jarvis.listSkills==='function',
      backendState:typeof H.Jarvis.status().backendStatus==='string',
      localAIState:typeof H.Jarvis.status().localAIStatus==='string',
      preferenceStorageState:typeof H.Jarvis.status().preferenceStorageStatus==='string',
      storeInspect:typeof H.Store.inspect==='function'
    };
  });
  assert.deepEqual(contract,{registry:true,category:true,route:true,handler:true,voiceHub:true,skillApi:true,backendState:true,localAIState:true,preferenceStorageState:true,storeInspect:true});
  pass('Registry, A-Kategorie, zentraler Dispatcher, Skill-API und gemeinsamer Voice Hub sind verbunden.');

  const registryCount=await page.evaluate(()=>window.HalDo.Registry.featured.length);
  assert.equal(registryCount,87,'Jarvis must add one unique Registry app to the 86-app main inventory.');
  pass('Die Live-Registry enthält 87 eindeutige Apps einschließlich Jarvis.');

  await page.evaluate(()=>window.HalDo.Launch({id:'jarvis',n:'HalDo Jarvis AI Pro Max',i:'🤖'}));
  const welcome=page.locator('#haldo-v161-welcome');
  await welcome.waitFor({state:'visible',timeout:5000});
  assert.ok((await welcome.locator('h1').innerText()).includes('HalDo Jarvis AI Pro Max'));
  await welcome.locator('.h161-button').click();
  await welcome.waitFor({state:'detached',timeout:5000});
  const appRoot=page.locator('.hdj-root').last();
  await appRoot.waitFor({state:'visible',timeout:10000});
  await appRoot.locator('.hdj-title').filter({hasText:'HalDo Jarvis AI Pro Max'}).waitFor();
  pass('Der echte HalDo-Launcher zeigt die eigene Jarvis-Begrüßung und öffnet das Jarvis-Fenster.');

  const permissionProbe=await page.evaluate(async()=>{
    const H=window.HalDo;
    const skills=H.Jarvis.listSkills();
    const byId=id=>skills.find(skill=>skill.id===id);
    const directConfirm=await H.Jarvis.runSkill('system-modification-template',{});
    const directConfirmBooleanBypass=await H.Jarvis.runSkill('system-modification-template',{},true);
    const forgedApproval={skillId:'system-modification-template',contextFingerprint:'{}',expiresAt:Date.now()+60000};
    const forgedApprovalFirst=await H.Jarvis.runSkill('system-modification-template',{},forgedApproval);
    const forgedApprovalReplay=await H.Jarvis.runSkill('system-modification-template',{},forgedApproval);
    const blocked=await H.Jarvis.runSkill('arbitrary-code',{},true);
    const unknown=await H.Jarvis.runSkill('ci-unknown-probe',{});
    return {
      registerSkillExposed:typeof H.Jarvis.registerSkill!=='undefined',
      safePermission:byId('system-status')?.permission,
      safeRisk:byId('system-status')?.risk,
      confirmPermission:byId('system-modification-template')?.permission,
      confirmRisk:byId('system-modification-template')?.risk,
      blockedPermission:byId('arbitrary-code')?.permission,
      blockedRisk:byId('arbitrary-code')?.risk,
      directConfirm:directConfirm.status,
      directConfirmBooleanBypass:directConfirmBooleanBypass.status,
      forgedApprovalFirst:forgedApprovalFirst.status,
      forgedApprovalReplay:forgedApprovalReplay.status,
      blocked:blocked.status,
      unknown:unknown.status
    };
  });
  assert.deepEqual(permissionProbe,{
    registerSkillExposed:false,
    safePermission:'system.read',safeRisk:'safe',
    confirmPermission:'system.modify',confirmRisk:'confirm',
    blockedPermission:'code.execute',blockedRisk:'blocked',
    directConfirm:'confirmation-required',
    directConfirmBooleanBypass:'confirmation-required',
    forgedApprovalFirst:'confirmation-required',
    forgedApprovalReplay:'confirmation-required',
    blocked:'blocked',unknown:'not-found'
  });
  pass('Beliebige Skripte können keine neuen Jarvis-Skills mehr registrieren; die öffentliche API zeigt nur Kern-Skills und Metadaten.');
  pass('Die zentrale Berechtigungsrichtlinie hält sichere, bestätigungspflichtige und gesperrte Kern-Skills getrennt.');
  pass('Gefälschte und wiederverwendete Freigabeobjekte werden über die öffentliche API abgewiesen.');
  const backendStatusProbe=await page.evaluate(()=>{
    const store=window.HalDo.Store;
    const originalGet=store.get;
    const key='master150_avatar_prefs_v1';
    const cases=[
      {label:'empty',prefs:{},expected:'not-configured'},
      {label:'https-origin',prefs:{backendUrl:'https://ai.example'},expected:'configured-untested'},
      {label:'http-origin',prefs:{backendUrl:'http://ai.example'},expected:'error'},
      {label:'credentials',prefs:{backendUrl:'https://user:secret@ai.example'},expected:'error'},
      {label:'query-secret',prefs:{backendUrl:'https://ai.example/?api_key=DO_NOT_EXPOSE'},expected:'error'},
      {label:'fragment-secret',prefs:{backendUrl:'https://ai.example/#token'},expected:'error'},
      {label:'path-with-unknown-contract',prefs:{backendUrl:'https://ai.example/v1'},expected:'error'},
      {label:'invalid-shape',prefs:null,expected:'error'}
    ];
    try {
      return cases.map(testCase=>{
        store.get=function(readKey,fallback){
          if(readKey===key)return testCase.prefs;
          return originalGet.call(store,readKey,fallback);
        };
        const status=window.HalDo.Jarvis.status();
        return {label:testCase.label,state:status.backendStatus,summary:window.HalDo.Jarvis.statusSummary()};
      });
    } finally {
      store.get=originalGet;
    }
  });
  assert.deepEqual(backendStatusProbe.map(item=>({label:item.label,state:item.state})),[
    {label:'empty',state:'not-configured'},
    {label:'https-origin',state:'configured-untested'},
    {label:'http-origin',state:'error'},
    {label:'credentials',state:'error'},
    {label:'query-secret',state:'error'},
    {label:'fragment-secret',state:'error'},
    {label:'path-with-unknown-contract',state:'error'},
    {label:'invalid-shape',state:'error'}
  ]);
  assert.ok(backendStatusProbe.every(item=>!item.summary.includes('DO_NOT_EXPOSE')&&!item.summary.includes('secret')),
    'Backend status must never expose URL credentials, query secrets, or fragments.');
  pass('Externes Backend wird getrennt und fail-closed als nicht konfiguriert, HTTPS-konfiguriert/ungeprüft oder fehlerhaft ausgewiesen; URL-Geheimnisse werden nicht ausgegeben.');
  const localAIStatus=await page.evaluate(()=>({
    state:window.HalDo.Jarvis.status().localAIStatus,
    engineAvailable:!!(window.HalDo.AIEngine&&typeof window.HalDo.AIEngine.isReady==='function'),
    ready:!!(window.HalDo.AIEngine&&typeof window.HalDo.AIEngine.isReady==='function'&&window.HalDo.AIEngine.isReady())
  }));
  assert.ok(['ready','not-ready','unavailable','error'].includes(localAIStatus.state));
  assert.equal(localAIStatus.state,localAIStatus.engineAvailable?(localAIStatus.ready?'ready':'not-ready'):'unavailable');
  pass('Status der lokalen WebLLM-/CPU-KI wird unabhängig vom externen Backend aus der realen AI-Engine gelesen.');
  const storageReadProbe=await page.evaluate(()=>{
    const key='jarvis_v1_preferences';
    const fullKey='haldo_'+key;
    const store=window.HalDo.Store;
    const originalRaw=localStorage.getItem(fullKey);
    const originalGetItem=Storage.prototype.getItem;
    const out={};
    try {
      localStorage.setItem(fullKey,'{broken-json');
      out.corruptInspect=store.inspect(key,{});
      out.corruptJarvis=window.HalDo.Jarvis.status().preferenceStorageStatus;
      localStorage.setItem(fullKey,JSON.stringify([]));
      out.invalidValue=window.HalDo.Jarvis.status().preferenceStorageStatus;
      Storage.prototype.getItem=function(readKey){
        if(readKey===fullKey)throw new DOMException('Simulated storage read denial','SecurityError');
        return originalGetItem.call(this,readKey);
      };
      out.unavailable=window.HalDo.Jarvis.status().preferenceStorageStatus;
    } finally {
      Storage.prototype.getItem=originalGetItem;
      if(originalRaw===null)localStorage.removeItem(fullKey);
      else localStorage.setItem(fullKey,originalRaw);
    }
    out.recovered=window.HalDo.Jarvis.status().preferenceStorageStatus;
    return out;
  });
  assert.equal(storageReadProbe.corruptInspect.status,'corrupt');
  assert.equal(storageReadProbe.corruptJarvis,'corrupt');
  assert.equal(storageReadProbe.invalidValue,'invalid-value');
  assert.equal(storageReadProbe.unavailable,'unavailable');
  assert.ok(['missing','ok'].includes(storageReadProbe.recovered));
  pass('Beschädigtes JSON, ungültige Datentypen und nicht lesbarer Speicher werden von fehlenden Einstellungen unterschieden; nach Wiederherstellung bleibt Jarvis nutzbar.');

  await page.evaluate(() => {
    window.__jarvisSpoken=[];
    const voice=window.HalDo.VoiceHub;
    voice.__jarvisOriginalSpeak=voice.speak;
    voice.speak=function(text){window.__jarvisSpoken.push(String(text));return true;};
  });
  await appRoot.locator('[data-jarvis-tab="settings"]').click();
  await page.evaluate(() => {
    window.__jarvisOriginalStorageSetItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(writeKey,value){
      if(writeKey==='haldo_jarvis_v1_preferences') {
        throw new DOMException('Simulated storage quota failure','QuotaExceededError');
      }
      return window.__jarvisOriginalStorageSetItem.call(this,writeKey,value);
    };
    const input=document.querySelector('.hdj-root [data-jarvis-autospeak]');
    input.checked=true;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('nicht gespeichert'));
  const failedPreferenceSave=await page.evaluate(()=>({
    checked:document.querySelector('.hdj-root [data-jarvis-autospeak]')?.checked,
    saved:!!window.HalDo.Store.get('jarvis_v1_preferences',{}).autoSpeak
  }));
  assert.deepEqual(failedPreferenceSave,{checked:false,saved:false},
    'A rejected store write must not be reported or displayed as a saved preference.');
  pass('Ein vom Speicher abgelehnter Schreibvorgang wird als Fehler angezeigt; die unspeicherbare Einstellung wird zurückgesetzt.');
  await page.evaluate(() => {
    Storage.prototype.setItem=window.__jarvisOriginalStorageSetItem;
    delete window.__jarvisOriginalStorageSetItem;
  });
  await appRoot.locator('[data-jarvis-autospeak]').check();
  assert.equal(await page.evaluate(()=>!!window.HalDo.Store.get('jarvis_v1_preferences',{}).autoSpeak),true);
  await appRoot.locator('[data-jarvis-tab="commands"]').click();
  await appRoot.locator('[data-jarvis-input]').fill('Hilfe');
  await appRoot.locator('[data-jarvis-form] button[type="submit"]').click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('Jarvis-Befehle'));
  await page.waitForFunction(()=>window.__jarvisSpoken?.some(text=>text.includes('Jarvis-Befehle')));
  pass('Jarvis verarbeitet lokale Hilfe-Befehle und liest Antworten bei aktivierter Option über den gemeinsamen Voice Hub vor.');

  await appRoot.locator('[data-jarvis-input]').fill('Systemstatus');
  await appRoot.locator('[data-jarvis-form] button[type="submit"]').click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('Jarvis-Systemstatus'));
  pass('Jarvis liefert einen echten lokalen Systemstatus aus den vorhandenen HalDo-Schnittstellen.');

  await appRoot.locator('[data-jarvis-tab="skills"]').click();
  const readSkillRow=appRoot.locator('.hdj-skill').filter({hasText:'Systemstatus lesen'});
  await readSkillRow.waitFor();
  assert.match(await readSkillRow.textContent(),/Berechtigung:\s*system\.read/);
  const confirmSkillRow=appRoot.locator('.hdj-skill').filter({hasText:'Systemänderung'});
  await confirmSkillRow.waitFor();
  assert.match(await confirmSkillRow.textContent(),/Berechtigung:\s*system\.modify/);
  assert.equal(await appRoot.getByText('Bestätigung',{exact:true}).count(), 1,
    'The core skill list must show its single explicitly confirmation-gated skill.');
  assert.equal(await appRoot.getByText('Gesperrt',{exact:true}).count(), 1,
    'The core skill list must show its single explicitly blocked skill.');
  await page.evaluate(()=>{
    let calls=0;
    window.__jarvisOriginalDateNow=Date.now;
    Date.now=function(){
      calls++;
      return calls===1?1700000000000:1700000010001;
    };
    window.__jarvisExpiryNowCalls=function(){return calls;};
    window.confirm=()=>true;
  });
  await appRoot.locator('[data-skill-run="system-modification-template"]').click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('Freigabe ist ungültig'));
  const expiredApproval=await page.evaluate(()=>({
    calls:window.__jarvisExpiryNowCalls(),
    message:document.querySelector('.hdj-root [data-jarvis-response]')?.textContent||''
  }));
  assert.equal(expiredApproval.calls,2,'Expiry check must compare the issue and consume timestamps.');
  assert.ok(expiredApproval.message.includes('abgelaufen'));
  await page.evaluate(()=>{
    Date.now=window.__jarvisOriginalDateNow;
    delete window.__jarvisOriginalDateNow;
    delete window.__jarvisExpiryNowCalls;
  });
  pass('Eine während des Bestätigungsablaufs abgelaufene Freigabe wird vor dem Start abgewiesen.');

  await page.evaluate(()=>{
    let calls=0;
    window.__jarvisOriginalStringify=JSON.stringify;
    JSON.stringify=function(){
      calls++;
      if(calls===2)return '{"tampered":true}';
      return window.__jarvisOriginalStringify.apply(this,arguments);
    };
    window.__jarvisStringifyCalls=function(){return calls;};
    window.confirm=()=>true;
  });
  await appRoot.locator('[data-skill-run="system-modification-template"]').click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('Freigabe ist ungültig'));
  const manipulatedApproval=await page.evaluate(()=>({
    calls:window.__jarvisStringifyCalls(),
    message:document.querySelector('.hdj-root [data-jarvis-response]')?.textContent||''
  }));
  assert.equal(manipulatedApproval.calls,2,'Approval and consumption must independently fingerprint the context.');
  assert.ok(manipulatedApproval.message.includes('ungültig'));
  await page.evaluate(()=>{
    JSON.stringify=window.__jarvisOriginalStringify;
    delete window.__jarvisOriginalStringify;
    delete window.__jarvisStringifyCalls;
  });
  pass('Eine manipulierte Kontext-Fingerabdruck-Prüfung verhindert die Skill-Ausführung.');

  await page.evaluate(()=>{window.confirm=()=>true;});
  await appRoot.locator('[data-skill-run="system-modification-template"]').click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('wurde ausgeführt'));
  await page.evaluate(()=>{window.confirm=()=>false;});
  await appRoot.locator('[data-skill-run="system-modification-template"]').click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('nicht freigegeben'));
  assert.equal(await appRoot.locator('[data-skill-run="arbitrary-code"]').count(),0,
    'Blocked core skills must not expose an execution control.');
  pass('Die sichtbare Freigabe bestätigt die Kernaktion; eine Ablehnung startet sie nicht und gesperrte Skills haben keine Startfläche.');
  pass('Die Skill-Oberfläche zeigt die tatsächlich registrierten Kern-Skills mit ihren zentral festgelegten Berechtigungen.');
  await page.evaluate(() => {
    const voice=window.HalDo.VoiceHub;
    if(voice.__jarvisOriginalSpeak)voice.speak=voice.__jarvisOriginalSpeak;
    delete voice.__jarvisOriginalSpeak;
  });

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im Jarvis-Browserablauf.');
  console.log('HalDo Jarvis Browser: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

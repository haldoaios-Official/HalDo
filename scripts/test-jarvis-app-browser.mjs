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
      storeInspect:typeof H.Store.inspect==='function',
      providerApi:!!H.JarvisProvider&&H.JarvisProvider.contractVersion===1&&typeof H.JarvisProvider.status==='function'&&typeof H.JarvisProvider.probe==='function'&&typeof H.JarvisProvider.chat==='function'
    };
  });
  assert.deepEqual(contract,{registry:true,category:true,route:true,handler:true,voiceHub:true,skillApi:true,backendState:true,localAIState:true,preferenceStorageState:true,storeInspect:true,providerApi:true});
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
  await page.evaluate(()=>{
    let calls=0;
    document.querySelector('meta[name="haldo-jarvis-provider-endpoint"]')?.remove();
    const endpoint=document.createElement('meta');
    endpoint.name='haldo-jarvis-provider-endpoint';
    endpoint.content='./api/haldo/jarvis/v1';
    document.head.appendChild(endpoint);
    const csrf=document.createElement('meta');
    csrf.name='haldo-csrf-token';
    csrf.content='ui-test-csrf-token-123456789';
    document.head.appendChild(csrf);
    window.__jarvisProviderUICalls=0;
    window.__jarvisProviderOriginalFetch=window.fetch;
    window.fetch=async()=>{window.__jarvisProviderUICalls++;return new Response(JSON.stringify({ok:true,reply:'Antwort aus der sicheren HalDo-Proxy-Simulation'}),{status:200,headers:{'Content-Type':'application/json'}});};
    window.confirm=()=>false;
  });
  await appRoot.locator('[data-jarvis-tab="commands"]').click();
  await appRoot.locator('[data-jarvis-ai-input]').fill('Diese Frage darf nur nach Bestätigung gesendet werden.');
  await appRoot.locator('[data-jarvis-ai-send]').click();
  assert.equal(await page.evaluate(()=>window.__jarvisProviderUICalls),0,
    'Declining the explicit external-send approval must not make a network request.');
  assert.ok((await appRoot.locator('[data-jarvis-ai-response]').textContent()).includes('Nicht freigegeben'));
  await page.evaluate(()=>{window.confirm=()=>true;});
  await appRoot.locator('[data-jarvis-ai-send]').click();
  await page.waitForFunction(()=>document.querySelector('[data-jarvis-ai-response]')?.textContent.includes('Antwort aus der sicheren HalDo-Proxy-Simulation'));
  assert.equal(await page.evaluate(()=>window.__jarvisProviderUICalls),1);
  pass('Jarvis sendet eine externe KI-Frage erst nach sichtbarer Bestätigung; Ablehnung erzeugt keinen Netzaufruf.');
  await appRoot.locator('[data-jarvis-tab="settings"]').click();
  await page.evaluate(()=>{
    window.fetch=async()=>new Response(JSON.stringify({status:'ok',service:'haldo-jarvis-provider',apiVersion:1}),{status:200,headers:{'Content-Type':'application/json'}});
  });
  await appRoot.locator('[data-jarvis-provider-probe]').click();
  await page.waitForFunction(()=>document.querySelector('[data-jarvis-provider-feedback]')?.textContent.includes('erreichbar'));
  assert.equal((await appRoot.locator('[data-jarvis-backend-state]').textContent()).trim(),'reachable');
  pass('Die Jarvis-Einstellungen prüfen die feste Serverroute und zeigen den zurückgemeldeten Verbindungsstatus an.');
  await page.evaluate(()=>{
    window.fetch=window.__jarvisProviderOriginalFetch;
    delete window.__jarvisProviderOriginalFetch;
    document.querySelectorAll('meta[name="haldo-jarvis-provider-endpoint"],meta[name="haldo-csrf-token"]').forEach(meta=>meta.remove());
  });

  const providerInitial=await page.evaluate(()=>({
    state:window.HalDo.JarvisProvider.status().state,
    backendState:window.HalDo.Jarvis.status().backendStatus
  }));
  assert.deepEqual(providerInitial,{state:'not-configured',backendState:'not-configured'});
  pass('Ohne explizite Serverroute bleibt das externe KI-Backend ehrlich nicht konfiguriert.');

  const providerProbeTests=await page.evaluate(async()=>{
    const provider=window.HalDo.JarvisProvider;
    const originalFetch=window.fetch;
    const originalSetTimeout=window.setTimeout;
    const originalClearTimeout=window.clearTimeout;
    const oldEndpoint=document.querySelector('meta[name="haldo-jarvis-provider-endpoint"]');
    const oldCsrf=document.querySelector('meta[name="haldo-csrf-token"]');
    const endpoint=document.createElement('meta');
    endpoint.name='haldo-jarvis-provider-endpoint';
    endpoint.content='./api/haldo/jarvis/v1';
    document.head.appendChild(endpoint);
    const csrf=document.createElement('meta');
    csrf.name='haldo-csrf-token';
    csrf.content='test-csrf-token-1234567890';
    document.head.appendChild(csrf);
    const out={};
    function reply(data,status,contentType){
      return new Response(typeof data==='string'?data:JSON.stringify(data),{
        status:status||200,
        headers:{'Content-Type':contentType||'application/json'}
      });
    }
    try{
      endpoint.content='https://outside.example/api';
      let calls=0;
      window.fetch=async()=>{calls++;return reply({status:'ok',service:'haldo-jarvis-provider',apiVersion:1});};
      const invalid=await provider.probe();
      out.invalidEndpoint={state:invalid.state,calls:calls};

      endpoint.content='./api/haldo/jarvis/v1';
      window.fetch=async(url,init)=>{
        calls++;
        return reply({status:'ok',service:'haldo-jarvis-provider',apiVersion:1});
      };
      const healthy=await provider.probe();
      out.health={state:healthy.state,backend:provider.status().state};

      window.fetch=async()=>reply('not-json',200,'text/plain');
      const invalidHealth=await provider.probe();
      out.invalidHealth={state:invalidHealth.state,message:invalidHealth.message};

      window.fetch=async()=>reply({status:'missing'},404);
      const missingHealth=await provider.probe();
      out.missingHealth={state:missingHealth.state};

      window.fetch=async()=>reply({
        status:'not_configured',service:'haldo-jarvis-provider',
        apiVersion:1,code:'backend_not_configured'
      },503);
      const disabledHealth=await provider.probe();
      out.backendNotConfigured={state:disabledHealth.state,backend:provider.status().state,message:disabledHealth.message};

      window.fetch=async()=>{throw new TypeError('secret host and api token must never surface');};
      const offline=await provider.probe();
      out.offline={state:offline.state,message:offline.message};

      window.setTimeout=function(callback){callback();return 987;};
      window.clearTimeout=function(){};
      window.fetch=function(url,init){
        return new Promise((resolve,reject)=>{
          if(init.signal.aborted){reject(new DOMException('aborted','AbortError'));return;}
          init.signal.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError')),{once:true});
        });
      };
      const timeout=await provider.probe();
      out.timeout={state:timeout.state,message:timeout.message};
    } finally {
      window.fetch=originalFetch;
      window.setTimeout=originalSetTimeout;
      window.clearTimeout=originalClearTimeout;
      if(oldEndpoint)document.head.replaceChild(oldEndpoint,endpoint);else endpoint.remove();
      if(oldCsrf)document.head.replaceChild(oldCsrf,csrf);else csrf.remove();
    }
    return out;
  });
  assert.deepEqual(providerProbeTests.invalidEndpoint,{state:'error',calls:0});
  assert.deepEqual(providerProbeTests.health,{state:'reachable',backend:'reachable'});
  assert.deepEqual(providerProbeTests.invalidHealth,{state:'error',message:'Ungültiges JSON-Statusformat.'});
  assert.deepEqual(providerProbeTests.missingHealth,{state:'unreachable'});
  assert.deepEqual(providerProbeTests.backendNotConfigured,{
    state:'not-configured',backend:'not-configured',
    message:'Der HalDo-KI-Server ist noch nicht eingerichtet. Es wurde nichts an einen KI-Anbieter gesendet.'
  });
  assert.deepEqual(providerProbeTests.offline,{state:'unreachable',message:'Der HalDo-KI-Server ist derzeit nicht erreichbar.'});
  assert.deepEqual(providerProbeTests.timeout,{state:'unreachable',message:'Zeitüberschreitung bei der Verbindung zum KI-Server.'});
  pass('Provider-Health prüft nur die feste same-origin Route und unterscheidet erreichbar, nicht erreichbar, Timeout und ungültige Serverantwort.');
  const providerChatTests=await page.evaluate(async()=>{
    const provider=window.HalDo.JarvisProvider;
    const originalFetch=window.fetch;
    const endpoint=document.createElement('meta');
    endpoint.name='haldo-jarvis-provider-endpoint';
    endpoint.content='./api/haldo/jarvis/v1';
    document.head.appendChild(endpoint);
    const csrf=document.createElement('meta');
    csrf.name='haldo-csrf-token';
    csrf.content='test-csrf-token-1234567890';
    document.head.appendChild(csrf);
    const out={};
    function response(data,status,contentType){
      return new Response(typeof data==='string'?data:JSON.stringify(data),{
        status:status||200,
        headers:{'Content-Type':contentType||'application/json'}
      });
    }
    try{
      let calls=0, captured=null;
      window.fetch=async(url,init)=>{
        calls++;
        captured={url:String(url),method:init.method,headers:init.headers,credentials:init.credentials,cache:init.cache,redirect:init.redirect,body:JSON.parse(init.body)};
        return response({ok:true,reply:'Sichere Testantwort'});
      };
      const success=await provider.chat([{role:'user',content:'Bitte antworte kurz.'}]);
      out.success={ok:success.ok,status:success.status,reply:success.reply,calls:calls,captured:captured};
      const validAfterSuccess=await provider.status();
      out.stateAfterSuccess=validAfterSuccess.state;

      calls=0;
      const invalidRequest=await provider.chat([{role:'system',content:'untrusted system prompt'}]);
      out.invalidRequest={status:invalidRequest.status,calls:calls};

      csrf.remove();
      const noSession=await provider.chat([{role:'user',content:'Nicht senden'}]);
      out.noSession={status:noSession.status,calls:calls};
      csrf.content='test-csrf-token-1234567890';
      document.head.appendChild(csrf);
      window.fetch=async()=>response({error:'provider credentials leaked'},401);
      const unauthorized=await provider.chat([{role:'user',content:'Auth prüfen'}]);
      out.unauthorized={status:unauthorized.status,message:unauthorized.message};

      window.fetch=async()=>response({error:'raw provider details'},429);
      const limited=await provider.chat([{role:'user',content:'Rate limit prüfen'}]);
      out.limited={status:limited.status,message:limited.message};

      window.fetch=async()=>response({ok:false,code:'backend_not_configured'},503);
      const backendNotConfigured=await provider.chat([{role:'user',content:'Backend-Status prüfen'}]);
      out.backendNotConfigured={status:backendNotConfigured.status,message:backendNotConfigured.message};

      window.fetch=async()=>response({error:'raw server trace'},503);
      const serverError=await provider.chat([{role:'user',content:'Serverfehler prüfen'}]);
      out.serverError={status:serverError.status,message:serverError.message};

      window.fetch=async()=>response('broken json',200,'text/plain');
      const invalidResponse=await provider.chat([{role:'user',content:'Format prüfen'}]);
      out.invalidResponse={status:invalidResponse.status,message:invalidResponse.message};

      window.fetch=async()=>{throw new TypeError('raw network url and token');};
      const networkError=await provider.chat([{role:'user',content:'Offline prüfen'}]);
      out.networkError={status:networkError.status,message:networkError.message};

      const originalSetTimeout=window.setTimeout;
      const originalClearTimeout=window.clearTimeout;
      window.setTimeout=function(callback){callback();return 654;};
      window.clearTimeout=function(){};
      window.fetch=function(url,init){
        return new Promise((resolve,reject)=>{
          if(init.signal.aborted){reject(new DOMException('aborted','AbortError'));return;}
          init.signal.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError')),{once:true});
        });
      };
      const chatTimeout=await provider.chat([{role:'user',content:'Timeout prüfen'}]);
      out.chatTimeout={status:chatTimeout.status,message:chatTimeout.message};
      window.setTimeout=originalSetTimeout;
      window.clearTimeout=originalClearTimeout;
    } finally {
      window.fetch=originalFetch;
      endpoint.remove();
      csrf.remove();
    }
    return out;
  });
  assert.deepEqual({
    ok:providerChatTests.success.ok,status:providerChatTests.success.status,
    reply:providerChatTests.success.reply,calls:providerChatTests.success.calls,
    route:new URL(providerChatTests.success.captured.url).pathname.endsWith('/api/haldo/jarvis/v1/chat'),
    method:providerChatTests.success.captured.method,
    credentials:providerChatTests.success.captured.credentials,
    redirect:providerChatTests.success.captured.redirect,
    cache:providerChatTests.success.captured.cache,
    bodyKeys:Object.keys(providerChatTests.success.captured.body).sort(),
    messageKeys:Object.keys(providerChatTests.success.captured.body.messages[0]).sort(),
    hasAuthorization:Object.keys(providerChatTests.success.captured.headers).some(key=>key.toLowerCase()==='authorization'),
    csrfSent:providerChatTests.success.captured.headers['X-CSRF-Token']==='test-csrf-token-1234567890'
  },{
    ok:true,status:'completed',reply:'Sichere Testantwort',calls:1,
    route:true,method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',
    bodyKeys:['apiVersion','messages'],messageKeys:['content','role'],
    hasAuthorization:false,csrfSent:true
  });
  assert.equal(providerChatTests.stateAfterSuccess,'reachable');
  assert.deepEqual(providerChatTests.invalidRequest,{status:'invalid-request',calls:0});
  assert.deepEqual(providerChatTests.noSession,{status:'not-authenticated',calls:0});
  assert.deepEqual(providerChatTests.unauthorized.status,'not-authorized');
  assert.deepEqual(providerChatTests.limited.status,'rate-limited');
  assert.deepEqual(providerChatTests.backendNotConfigured,{
    status:'not-configured',
    message:'Der HalDo-KI-Server ist noch nicht eingerichtet. Es wurde nichts an einen KI-Anbieter gesendet.'
  });
  assert.deepEqual(providerChatTests.serverError.status,'server-error');
  assert.deepEqual(providerChatTests.invalidResponse.status,'invalid-response');
  assert.deepEqual(providerChatTests.networkError.status,'unreachable');
  assert.deepEqual(providerChatTests.chatTimeout,{status:'timeout',message:'Zeitüberschreitung bei der KI-Anfrage.'});
  assert.ok(!JSON.stringify(providerChatTests).match(/provider credentials leaked|raw provider details|raw server trace|raw network url and token/));
  pass('Chat sendet nur validierte Nachrichten an die same-origin Proxy-Route, mit Sitzung/CSRF und ohne Provider-Key oder Authorization-Header.');
  pass('Provider-Chat behandelt fehlende Sitzung, ungültige Anfrage, 401/403, 429, 5xx, ungültiges JSON und Netzwerkausfall mit redigierten Meldungen.');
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
      return calls===1?1700000000000:1700000010000;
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
    window.fetch=window.__jarvisProviderOriginalFetch||window.fetch;
    delete window.__jarvisProviderOriginalFetch;
    delete window.__jarvisProviderUICalls;
    document.querySelector('meta[name="haldo-jarvis-provider-endpoint"]')?.remove();
    document.querySelector('meta[name="haldo-csrf-token"]')?.remove();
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

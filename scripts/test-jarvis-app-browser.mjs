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
function pass(label){checks.push(label);console.log('PASS '+label);}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Jarvis&&typeof window.HalDo.Jarvis.open==='function'&&
    window.HalDo.AssistantCore&&window.HalDo.AssistantCore.isReady()),null,{timeout:30000});
  pass('HalDo Jarvis-Modul und der gemeinsame Assistant Core werden vollständig initialisiert.');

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
      assistantCore:typeof H.AssistantCore?.process==='function'&&typeof H.AssistantCore?.getSnapshot==='function',
      skillApi:typeof H.Jarvis.registerSkill==='function'&&typeof H.Jarvis.runSkill==='function'
    };
  });
  assert.deepEqual(contract,{registry:true,category:true,route:true,handler:true,voiceHub:true,assistantCore:true,skillApi:true});
  pass('Registry, A-Kategorie, zentraler Dispatcher, Skill-API, Voice Hub und gemeinsamer Assistant Core sind verbunden.');

  const registryCount=await page.evaluate(()=>window.HalDo.Registry.featured.length);
  assert.equal(registryCount,91,'Jarvis must be included exactly once in the current 91-app branch inventory with Gallery.');
  pass('Die Live-Registry enthält 91 eindeutige Apps einschließlich Jarvis und Foto-Galerie.');

  const assistantSnapshot=await page.evaluate(()=>window.HalDo.AssistantCore.getSnapshot());
  assert.equal(assistantSnapshot.language.available,40,'The common Assistant Core must expose all 40 supported language locales.');
  for(const name of ['voiceHub','jarvis','livingAvatar','livingIdentity','identityBridge','deviceHub','deviceBridge','voiceCore','languageVoiceStudio']){
    assert.equal(assistantSnapshot.integrations[name],true,'The shared Assistant Core must detect '+name+' as connected.');
  }
  pass('Der gemeinsame Assistant Core erkennt 40 Sprachprofile und die Jarvis-, Voice-, Living-Identity-, Cyborg-Bridge- und Sprachstudio-Schnittstellen.');

  const personaBridge=await page.evaluate(()=>{
    const H=window.HalDo;
    const originalOpen=H.LivingAvatar.open;
    const opened=[];
    H.LivingAvatar.open=function(role){opened.push(role);return true;};
    const roles=['ai','ki','jarvis','cyborg','robot','hologram'];
    const results=roles.map(role=>H.AssistantCore.openPersona(role));
    const invalid=H.AssistantCore.openPersona('unknown');
    H.LivingAvatar.open=originalOpen;
    const thinking=H.AssistantCore.setActivity('thinking');
    const friendly=H.AssistantCore.setActivity('friendly');
    return {opened,results,invalid,thinking,friendly};
  });
  assert.deepEqual(personaBridge,{
    opened:['ai','ki','jarvis','cyborg','robot','hologram'],
    results:[true,true,true,true,true,true],
    invalid:false,thinking:true,friendly:true
  });
  pass('AI, KI, Jarvis, Cyborg, Roboter und Hologramm laufen über dieselbe Avatar-API; Cyborg-Aktivitäten werden über den Geräte-Bridge gesetzt.');

  const languageSync=await page.evaluate(()=>{
    const H=window.HalDo;
    const changed=H.AssistantCore.setLanguage('ckb-IQ',{source:'ci-language-sync'});
    const result={
      changed:changed.ok,
      count:changed.languageCount,
      locale:H.AssistantCore.getLanguage(),
      voiceHub:H.Store.get('haldo_universal_voicehub_v1',{}).language,
      jarvis:H.Store.get('jarvis_v1_preferences',{}).language,
      avatar:H.Store.get('master150_avatar_prefs_v1',{}).language,
      voiceCore:H.VoiceCore.getConfig().language,
      selector:document.querySelector('#haldoVoiceHub [data-hv-language]')?.value||'',
      optionCount:document.querySelectorAll('#haldoVoiceHub [data-hv-language] option').length,
      htmlLang:document.documentElement.lang,
      htmlDir:document.documentElement.dir
    };
    const restored=H.AssistantCore.setLanguage('de-DE',{source:'ci-language-restore'});
    result.restored=restored.ok&&H.AssistantCore.getLanguage()==='de-DE';
    return result;
  });
  assert.deepEqual(languageSync,{
    changed:true,count:40,locale:'ckb-IQ',voiceHub:'ckb-IQ',jarvis:'ckb-IQ',avatar:'ckb-IQ',
    voiceCore:'ckb-IQ',selector:'ckb-IQ',optionCount:40,htmlLang:'ckb-IQ',htmlDir:'rtl',restored:true
  });
  pass('Eine gemeinsame Sprachwahl synchronisiert 40 Optionen, Jarvis, Avatar, Voice Core und Voice Hub; Sorani setzt RTL korrekt.');

  const fallbackReply=await page.evaluate(()=>window.HalDo.AssistantCore.process('Bitte erkläre mir einen kurzen allgemeinen Begriff.'));
  assert.equal(typeof fallbackReply,'string');
  assert.match(fallbackReply,/Ich habe dich verstanden|Voice Hub|KI-Antworten/,
    'An unknown local command must reach the original Voice Hub fallback once without recursive Jarvis routing.');
  pass('Unbekannte Jarvis-Texte erreichen einmalig den ursprünglichen Voice-Hub-Fallback; keine Jarvis/Voice-Endlosschleife.');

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
    H.Jarvis.registerSkill({id:'ci-confirm-probe',name:'CI-Bestätigungsprobe',description:'Testet den Bestätigungsschutz.',risk:'confirm',run:function(){return 'freigegeben';}});
    H.Jarvis.registerSkill({id:'ci-blocked-probe',name:'CI-Sperrprobe',description:'Testet die Sperrregel.',risk:'blocked',run:function(){return 'darf nicht ausgeführt werden';}});
    const denied=await H.Jarvis.runSkill('ci-confirm-probe',{});
    const approved=await H.Jarvis.runSkill('ci-confirm-probe',{},true);
    const blocked=await H.Jarvis.runSkill('ci-blocked-probe',{},true);
    return {denied:denied.status,approved:approved.status,approvedResult:approved.result,blocked:blocked.status};
  });
  assert.deepEqual(permissionProbe,{denied:'confirmation-required',approved:'completed',approvedResult:'freigegeben',blocked:'blocked'});
  pass('Skill-Sicherheitsregeln blockieren unbestätigte und gesperrte Aktionen.');

  await page.evaluate(() => {
    window.__jarvisSpoken=[];
    const voice=window.HalDo.VoiceHub;
    voice.__jarvisOriginalSpeak=voice.speak;
    voice.speak=function(text){window.__jarvisSpoken.push(String(text));return true;};
  });
  await appRoot.locator('[data-jarvis-tab="settings"]').click();
  await appRoot.locator('[data-jarvis-autospeak]').check();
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
  await appRoot.getByText('Systemstatus lesen',{exact:true}).waitFor();
  assert.equal(await appRoot.locator('.hdj-skill .hdj-risk.confirm').count(), 2,
    'The skill list must show both explicit confirmation-gated skill badges.');
  assert.equal(await appRoot.locator('.hdj-skill[data-skill-id="device-hub-device-control"] .hdj-risk.blocked').count(), 1,
    'The device-control skill must be visibly blocked in Jarvis.');
  assert.equal(await appRoot.locator('.hdj-skill[data-skill-id="arbitrary-code"] .hdj-risk.blocked').count(), 1,
    'The arbitrary-code skill must be visibly blocked in Jarvis.');
  pass('Die Skill-Oberfläche zeigt Fähigkeiten samt Risikostufen einschließlich beider Bestätigungs- und Sperrregeln.');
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

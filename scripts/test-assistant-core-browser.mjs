import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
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
async function dismissWelcome(page){
  // Let the one-shot delayed global startup welcome appear before checking it.
  await page.waitForTimeout(350);
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const primary=welcome.locator('.h161-button');
    if(await primary.count()){
      await primary.click({timeout:10000});
      await welcome.waitFor({state:'detached',timeout:10000});
    }
  }
}

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.AssistantCore&&
    window.HalDo.AssistantCore.isReady()&&window.HalDo.VoiceHub&&window.HalDo.Jarvis),null,{timeout:30000});
  await dismissWelcome(page);

  const integration=await page.evaluate(()=>{
    const snapshot=window.HalDo.AssistantCore.getSnapshot();
    return {
      voiceHub:snapshot.integrations.voiceHub,
      jarvis:snapshot.integrations.jarvis,
      livingAvatar:snapshot.integrations.livingAvatar,
      livingIdentity:snapshot.integrations.livingIdentity,
      identityBridge:snapshot.integrations.identityBridge,
      deviceHub:snapshot.integrations.deviceHub,
      deviceBridge:snapshot.integrations.deviceBridge,
      voiceCore:snapshot.integrations.voiceCore,
      languageVoiceStudio:snapshot.integrations.languageVoiceStudio,
      personas:snapshot.avatarRoles
    };
  });
  assert.deepEqual(integration,{
    voiceHub:true,jarvis:true,livingAvatar:true,livingIdentity:true,identityBridge:true,
    deviceHub:true,deviceBridge:true,voiceCore:true,languageVoiceStudio:true,
    personas:['ai','ki','jarvis','cyborg','robot','hologram']
  });
  pass('Ein gemeinsamer Assistant Core erkennt Jarvis, Voice Hub, Living Avatar, Cyborg-Identität, Identity Bridge, Device Hub und Voice Studio.');

  const languageResult=await page.evaluate(()=>{
    const H=window.HalDo;
    const result=H.AssistantCore.setLanguage('ckb-IQ',{source:'browser-test'});
    return {
      result:result,
      language:H.AssistantCore.getLanguage(),
      voiceHub:H.VoiceHub.getLanguage(),
      hubStore:H.Store.get('haldo_universal_voicehub_v1',{}).language,
      avatarStore:H.Store.get('master150_avatar_prefs_v1',{}).language,
      jarvisStore:H.Store.get('jarvis_v1_preferences',{}).language,
      studioLocal:JSON.parse(localStorage.getItem('haldo_v158_voice_settings')||'{}').language,
      voiceCoreLocal:JSON.parse(localStorage.getItem('haldo_v159_voice_core')||'{}').language,
      htmlLang:document.documentElement.lang,
      direction:document.documentElement.dir,
      languageCount:H.AssistantCore.getLanguages().length,
      hasKurmanci:H.AssistantCore.getLanguages().some(x=>x.locale==='ku-TR'),
      hasSorani:H.AssistantCore.getLanguages().some(x=>x.locale==='ckb-IQ')
    };
  });
  assert.equal(languageResult.result.ok,true);
  assert.equal(languageResult.language,'ckb-IQ');
  assert.equal(languageResult.voiceHub,'ckb-IQ');
  assert.equal(languageResult.hubStore,'ckb-IQ');
  assert.equal(languageResult.avatarStore,'ckb-IQ');
  assert.equal(languageResult.jarvisStore,'ckb-IQ');
  assert.equal(languageResult.studioLocal,'ckb-IQ');
  assert.equal(languageResult.voiceCoreLocal,'ckb-IQ');
  assert.equal(languageResult.htmlLang,'ckb-IQ');
  assert.equal(languageResult.direction,'rtl');
  assert.equal(languageResult.languageCount,40);
  assert.equal(languageResult.hasKurmanci,true);
  assert.equal(languageResult.hasSorani,true);
  pass('40 Sprach-/Regionalvarianten sind zentral auswählbar; Sorani wird als ckb-IQ geführt und die gemeinsame Spracheinstellung wird über Jarvis, Avatar, Voice Hub und Voice Core synchronisiert.');

  const capabilityReport=await page.evaluate(()=>{
    const H=window.HalDo;
    const kurmanci=H.AssistantCore.getLanguageCapabilities('ku-TR');
    const sorani=H.AssistantCore.getLanguageCapabilities('ckb-IQ');
    const snapshot=H.AssistantCore.getSnapshot();
    return {
      kurmanci:{locale:kurmanci.locale,name:kurmanci.name,selectable:kurmanci.selectable,
        ttsApi:kurmanci.textToSpeech.browserApiAvailable,voiceCount:kurmanci.textToSpeech.matchingBrowserVoiceCount,
        ttsQualityVerified:kurmanci.textToSpeech.localeQualityVerified,
        sttApi:kurmanci.speechToText.browserApiAvailable,sttQualityVerified:kurmanci.speechToText.localeQualityVerified,
        cloneStatus:kurmanci.personalVoiceClone.status,ownerVerified:kurmanci.personalVoiceClone.ownerIdentityVerified,
        singingStatus:kurmanci.singingVoice.status,singingConnected:kurmanci.singingVoice.providerConnected,
        ezidiIsLanguage:kurmanci.culturalContext.ezidi.isLanguage},
      sorani:{locale:sorani.locale,name:sorani.name,rtl:sorani.ui.rtl,selectable:sorani.selectable,
        ttsQualityVerified:sorani.textToSpeech.localeQualityVerified,sttQualityVerified:sorani.speechToText.localeQualityVerified},
      snapshotHasCapabilities:!!snapshot.language.capabilities
    };
  });
  assert.equal(capabilityReport.kurmanci.locale,'ku-TR');
  assert.equal(capabilityReport.kurmanci.name,'Kurmancî',
    'Êzîdî cultural context must not be used as a language label.');
  assert.equal(capabilityReport.kurmanci.selectable,true);
  assert.equal(typeof capabilityReport.kurmanci.ttsApi,'boolean');
  assert.equal(typeof capabilityReport.kurmanci.sttApi,'boolean');
  assert.equal(capabilityReport.kurmanci.ttsQualityVerified,false);
  assert.equal(capabilityReport.kurmanci.sttQualityVerified,false);
  assert.equal(capabilityReport.kurmanci.cloneStatus,'not-verified');
  assert.equal(capabilityReport.kurmanci.ownerVerified,false);
  assert.equal(capabilityReport.kurmanci.singingStatus,'separate-provider-required');
  assert.equal(capabilityReport.kurmanci.singingConnected,false);
  assert.equal(capabilityReport.kurmanci.ezidiIsLanguage,false);
  assert.equal(capabilityReport.sorani.locale,'ckb-IQ');
  assert.equal(capabilityReport.sorani.rtl,true);
  assert.equal(capabilityReport.sorani.ttsQualityVerified,false);
  assert.equal(capabilityReport.sorani.sttQualityVerified,false);
  assert.equal(capabilityReport.snapshotHasCapabilities,true);
  pass('Die gemeinsame Voice-Matrix trennt Browser-API, passende installierte Stimmen, Sprachqualitätsnachweis, persönliche Voice-Clone-Verifizierung und KI-Gesang. Êzîdî bleibt ein eigener Kulturkontext.');

  const rejectedLanguageSave=await page.evaluate(()=>{
    const H=window.HalDo;
    const original=H.Store.setOrThrow;
    const previous=H.AssistantCore.getLanguage();
    H.Store.setOrThrow=function(key,value){
      if(key==='haldo_assistant_core_v1')return false;
      return original.call(this,key,value);
    };
    const result=H.AssistantCore.setLanguage('fr-FR',{source:'storage-failure-test'});
    H.Store.setOrThrow=original;
    return {result,previous,after:H.AssistantCore.getLanguage(),htmlLang:document.documentElement.lang};
  });
  assert.equal(rejectedLanguageSave.result.ok,false);
  assert.equal(rejectedLanguageSave.result.status,'write-failed');
  assert.equal(rejectedLanguageSave.after,rejectedLanguageSave.previous);
  assert.equal(rejectedLanguageSave.htmlLang,'ckb-IQ');
  pass('Ein abgelehnter zentraler Speicher-Schreibvorgang wird als Fehler gemeldet und ändert weder aktive Sprache noch HTML-Locale.');

  const hubLanguageControl=page.locator('#haldoVoiceHub [data-hv-language]');
  await hubLanguageControl.waitFor({state:'attached',timeout:10000});
  assert.ok(await hubLanguageControl.locator('option').count()>=40);
  // The Voice Hub is initially collapsed, and its language selector lives
  // inside a native <details> section. Open both disclosure layers before
  // asserting that the selector is visible and usable.
  const hubDock=page.locator('#haldoVoiceHub');
  const hubToggle=hubDock.locator('[data-hv-toggle]');
  if(!(await hubDock.evaluate(element=>element.classList.contains('hv-open')))){
    await hubToggle.click();
  }
  const hubPanel=hubDock.locator('.hv-panel');
  await hubPanel.waitFor({state:'visible',timeout:5000});
  const languageDetails=hubPanel.locator('details').first();
  await languageDetails.locator('summary').waitFor({state:'visible',timeout:5000});
  if(!(await languageDetails.evaluate(element=>element.open))){
    await languageDetails.locator('summary').click();
  }
  await hubLanguageControl.waitFor({state:'visible',timeout:5000});
  await hubLanguageControl.selectOption('ru-RU');
  await page.waitForFunction(()=>window.HalDo.AssistantCore.getLanguage()==='ru-RU'&&
    window.HalDo.Store.get('jarvis_v1_preferences',{}).language==='ru-RU');
  pass('Die sichtbare globale Voice-Hub-Sprachauswahl aktualisiert dieselbe gemeinsame Sprache für Jarvis und alle angebundenen Module.');

  await page.evaluate(()=>window.HalDo.AssistantCore.openPersona('robot'));
  const avatarRoot=page.locator('[data-avatar-persona-root]').last();
  await avatarRoot.waitFor({state:'visible',timeout:10000});
  const avatarLanguage=avatarRoot.locator('[data-avatar-lang]');
  assert.ok(await avatarLanguage.locator('option').count()>=40);
  const avatarLanguageDetails=avatarLanguage.locator('xpath=ancestor::details[1]');
  await avatarLanguageDetails.locator('summary').waitFor({state:'visible',timeout:5000});
  if(!(await avatarLanguageDetails.evaluate(element=>element.open))){
    await avatarLanguageDetails.locator('summary').click();
  }
  await avatarLanguage.waitFor({state:'visible',timeout:5000});
  await avatarLanguage.selectOption('ku-TR');
  await page.waitForFunction(()=>window.HalDo.AssistantCore.getLanguage()==='ku-TR'&&
    JSON.parse(localStorage.getItem('haldo_v159_voice_core')||'{}').language==='ku-TR');
  assert.equal(await avatarRoot.locator('[data-avatar-stage]').getAttribute('data-avatar-persona'),'robot');
  pass('Die persönliche HalDo-Roboter-/Cyborg-Präsenz nutzt dieselbe 40-Sprachen-Auswahl und synchronisiert einen Wechsel aus ihren eigenen Einstellungen.');

  const jarvisRoute=await page.evaluate(async()=>{
    const H=window.HalDo;
    const original=H.Jarvis.execute;
    const calls=[];
    H.Jarvis.execute=function(text){calls.push(String(text));return original.apply(this,arguments);};
    const reply=await H.VoiceHub.process('Systemstatus');
    H.Jarvis.execute=original;
    return {calls,reply};
  });
  assert.equal(jarvisRoute.calls.length,1,'Voice Hub input must pass through the Jarvis command core exactly once.');
  assert.equal(jarvisRoute.calls[0],'Systemstatus');
  assert.match(jarvisRoute.reply,/Jarvis-Systemstatus/);
  pass('Texteingaben aus AI/KI/Cyborg laufen zuerst durch Jarvis; der Voice Hub bleibt der gemeinsame Rückfall- und Backend-Pfad ohne Rekursionsschleife.');

  const speechRoute=await page.evaluate(async()=>{
    const H=window.HalDo;
    const original=H.Jarvis.execute;
    const calls=[];
    const transcripts=[];
    const unsubscribe=H.VoiceHub.on('transcript',payload=>transcripts.push(payload));
    H.Jarvis.execute=function(text){calls.push(String(text));return original.apply(this,arguments);};
    const reply=await H.VoiceHub.process('Systemstatus',{source:'speech'});
    H.Jarvis.execute=original;
    unsubscribe();
    return {calls,transcripts,reply};
  });
  assert.equal(speechRoute.calls.length,1,'Final microphone transcript must pass through Jarvis exactly once.');
  assert.equal(speechRoute.calls[0],'Systemstatus');
  assert.equal(speechRoute.transcripts.length,1,'The central Voice Core STT listener must receive the final recognized transcript.');
  assert.equal(speechRoute.transcripts[0].final,true);
  assert.equal(speechRoute.transcripts[0].source,'assistant-core');
  assert.match(speechRoute.reply,/Jarvis-Systemstatus/);
  pass('Auch echte finale Spracheingaben werden einmal an Jarvis übergeben und gleichzeitig als finales Transkript an Voice-Core-Abonnenten verteilt.');

  const concurrentRoute=await page.evaluate(async()=>{
    const H=window.HalDo;
    const results=await Promise.all([
      H.VoiceHub.process('Systemstatus'),
      H.VoiceHub.process('Erkläre bitte Quantenphysik.')
    ]);
    return {local:results[0],fallback:results[1]};
  });
  assert.match(concurrentRoute.local,/Jarvis-Systemstatus/);
  assert.match(concurrentRoute.fallback,/Ich habe dich verstanden/);
  pass('Parallele lokale und freie Befehle behalten unabhängig voneinander den Jarvis-Routingpfad und den markierten Voice-Hub-Rückfall.');

  const personaCommands=await page.evaluate(async()=>{
    const H=window.HalDo;
    const original=H.LivingAvatar.open;
    const roles=[];
    H.LivingAvatar.open=function(role){roles.push(String(role));return true;};
    const ki=await H.Jarvis.execute('Öffne HalDo KI');
    const robot=await H.Jarvis.execute('Starte Roboter');
    const cyborg=await H.Jarvis.execute('Öffne Cyborg');
    H.LivingAvatar.open=original;
    return {roles,ki,robot,cyborg};
  });
  assert.deepEqual(personaCommands.roles,['ki','robot','cyborg']);
  assert.match(personaCommands.ki,/ki geöffnet/);
  assert.match(personaCommands.robot,/robot geöffnet/);
  assert.match(personaCommands.cyborg,/cyborg geöffnet/i);
  pass('Jarvis erkennt direkte Befehle für HalDo KI, Cyborg und Roboter und öffnet die passende getrennte Identitätsrolle.');

  const voiceCoreTts=await page.evaluate(async()=>{
    const H=window.HalDo;
    const original=H.VoiceHub.speak;
    const heard=[];
    H.VoiceHub.speak=function(text){heard.push(String(text));return true;};
    const result=await H.VoiceCore.speak('Gemeinsamer HalDo Sprachtest');
    H.VoiceHub.speak=original;
    return {heard,result};
  });
  assert.deepEqual(voiceCoreTts.heard,['Gemeinsamer HalDo Sprachtest']);
  assert.equal(voiceCoreTts.result.mode,'shared-voice-hub');
  pass('HalDo AI Voice Core verwendet ohne eigenen Voice-Proxy die gemeinsame HalDo-Sprachausgabe statt eine zweite Browser-TTS-Engine zu starten.');

  const voiceCoreStt=await page.evaluate(async()=>{
    const H=window.HalDo;
    const original=H.VoiceHub.listen;
    H.VoiceHub.listen=function(){
      setTimeout(()=>H.VoiceHub.emit('transcript',{text:'HalDo gemeinsamer Spracheingabetest',context:{},final:true}),0);
      return true;
    };
    const result=await H.VoiceCore.listen({language:'ku-TR'});
    H.VoiceHub.listen=original;
    return result;
  });
  assert.equal(voiceCoreStt.text,'HalDo gemeinsamer Spracheingabetest');
  assert.equal(voiceCoreStt.language,'ku-TR');
  pass('HalDo AI Voice Core verwendet denselben Voice Hub für Spracheingabe und erhält das finale Transkript über dessen Ereignisschnittstelle.');

  const presence=await page.evaluate(()=>{
    const H=window.HalDo;
    const activity=H.AssistantCore.setActivity('thinking');
    const status=H.AssistantCore.getSnapshot();
    return {activity,identityBridge:status.integrations.identityBridge,robot:H.LivingAvatar.getPersonas().some(x=>x.id==='robot'),cyborg:H.LivingAvatar.getPersonas().some(x=>x.id==='cyborg')};
  });
  assert.equal(presence.activity,true);
  assert.equal(presence.identityBridge,true);
  assert.equal(presence.robot,true);
  assert.equal(presence.cyborg,true);
  pass('Jarvis-/Voice-Aktivitätszustände werden an die bestehende Living Identity / Cyborg-Brücke übergeben; Roboter- und Cyborg-Rollen bleiben getrennt auswählbar.');

  await dismissWelcome(page);
  await page.evaluate(()=>window.HalDo.AssistantCore.openJarvis());
  await page.locator('.hdj-title').last().waitFor({state:'visible',timeout:10000});
  const personaButtons=page.locator('.hdj-root [data-open-persona]');
  assert.equal(await personaButtons.count(),5);
  pass('Die eigenständige Jarvis-Oberfläche bietet fünf direkte Verbindungen zu HalDo AI, KI, Cyborg, Roboter und Hologramm.');

  await page.locator('.hdj-root [data-jarvis-tab="settings"]').last().click();
  const jarvisLanguage=page.locator('.hdj-root [data-jarvis-language]').last();
  await jarvisLanguage.waitFor({state:'visible',timeout:10000});
  assert.ok(await jarvisLanguage.locator('option').count()>=40);
  await jarvisLanguage.selectOption('ckb-IQ');
  await page.waitForFunction(()=>window.HalDo.AssistantCore.getLanguage()==='ckb-IQ'&&
    window.HalDo.Store.get('haldo_universal_voicehub_v1',{}).language==='ckb-IQ'&&
    window.HalDo.Store.get('master150_avatar_prefs_v1',{}).language==='ckb-IQ');
  pass('Die Spracheinstellung in Jarvis selbst ändert denselben 40-Sprachen-Dialog und synchronisiert Voice Hub sowie Avatar/Voice Core.');

  const voiceHubOverlay=page.locator('#haldoVoiceHub');
  if(await voiceHubOverlay.evaluate(node=>node.classList.contains('hv-open'))){
    await voiceHubOverlay.locator('[data-hv-close]').click();
  }
  assert.equal(await voiceHubOverlay.evaluate(node=>node.classList.contains('hv-open')),false,
    'The shared Voice Hub overlay must be dismissible before Jarvis tabs receive pointer input.');
  const micCloseResult=await page.evaluate(()=>{
    const prior=window.SpeechRecognition;
    window.__haldoVoiceCloseProbe={stopCalls:0,started:false};
    window.__haldoVoiceClosePriorRecognition=prior;
    window.SpeechRecognition=function(){
      const recognition=this;
      this.start=function(){
        window.__haldoVoiceCloseProbe.started=true;
        if(typeof recognition.onstart==='function')recognition.onstart();
      };
      this.stop=function(){
        window.__haldoVoiceCloseProbe.stopCalls++;
        if(typeof recognition.onend==='function')recognition.onend();
      };
      this.abort=function(){this.stop();};
    };
    window.HalDo.VoiceHub.listen();
    return true;
  });
  assert.equal(micCloseResult,true);
  await page.waitForFunction(()=>window.__haldoVoiceCloseProbe?.started&&window.HalDo.VoiceHub.getState().mode==='listening',null,{timeout:5000});
  await page.evaluate(()=>window.HalDo.VoiceHub.close());
  const micCloseState=await page.evaluate(()=>{
    const probe=window.__haldoVoiceCloseProbe;
    const voiceState=window.HalDo.VoiceHub.getState();
    if(typeof window.__haldoVoiceClosePriorRecognition==='undefined')delete window.SpeechRecognition;
    else window.SpeechRecognition=window.__haldoVoiceClosePriorRecognition;
    delete window.__haldoVoiceClosePriorRecognition;
    delete window.__haldoVoiceCloseProbe;
    return {stopCalls:probe.stopCalls,dictation:voiceState.dictation,mode:voiceState.mode,panelOpen:document.querySelector('#haldoVoiceHub')?.classList.contains('hv-open')||false};
  });
  assert.deepEqual(micCloseState,{stopCalls:1,dictation:false,mode:'idle',panelOpen:false},
    'Closing the shared Voice Hub must stop an active microphone session and reset listening state.');
  pass('Das Schließen des Voice Hub beendet eine aktive Mikrofonaufnahme und setzt den Sprachstatus zurück.');
  await page.locator('.hdj-root [data-jarvis-tab="commands"]').last().click();
  const jarvisInput=page.locator('.hdj-root [data-jarvis-input]').last();
  await jarvisInput.waitFor({state:'visible',timeout:10000});
  await jarvisInput.focus();
  await page.evaluate(()=>{
    const previous=window.SpeechRecognition;
    window.__haldoOriginalSpeechRecognition=previous;
    window.SpeechRecognition=function(){
      this.start=function(){
        const recognition=this;
        setTimeout(()=>{
          if(typeof recognition.onstart==='function')recognition.onstart();
          const alternative={transcript:'HalDo Diktat Test'};
          const result=[alternative];
          result.isFinal=true;
          if(typeof recognition.onresult==='function')recognition.onresult({resultIndex:0,results:[result]});
          if(typeof recognition.onend==='function')recognition.onend();
        },0);
      };
      this.stop=function(){if(typeof this.onend==='function')this.onend();};
      this.abort=function(){if(typeof this.onend==='function')this.onend();};
    };
    window.HalDo.VoiceHub.dictate();
  });
  await page.waitForFunction(()=>{
    const input=document.querySelector('.hdj-root [data-jarvis-input]');
    return input&&input.value==='HalDo Diktat Test';
  },null,{timeout:10000});
  const dictationState=await page.evaluate(()=>{
    const active=window.HalDo.VoiceHub.getState();
    if(typeof window.__haldoOriginalSpeechRecognition==='undefined')delete window.SpeechRecognition;
    else window.SpeechRecognition=window.__haldoOriginalSpeechRecognition;
    delete window.__haldoOriginalSpeechRecognition;
    return {dictation:active.dictation,mode:active.mode};
  });
  assert.equal(dictationState.dictation,false);
  pass('Der ausdrückliche Diktatmodus schreibt den erkannten Text in das aktive Jarvis-Eingabefeld und wird nicht als Jarvis-Steuerbefehl fehlinterpretiert.');

  pass('Die zentrale Assistant API öffnet die eigenständige HalDo Jarvis AI Pro Max App.');
  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im gemeinsamen Assistant-/Sprachablauf.');
  console.log('HalDo shared Assistant Core Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

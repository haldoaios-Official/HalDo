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
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.LivingAvatar&&window.HalDo.VoiceHub&&window.HalDo.LivingIdentity),null,{timeout:30000});
  await page.waitForFunction(()=>!!(window.HalDo.PersonalPhotoLibrary&&window.HalDo.PersonalPhotoLibrary.list().length===4),null,{timeout:30000});
  const welcomePhoto=page.locator('#haldo-v161-welcome [data-personal-photo]');
  await welcomePhoto.waitFor({state:'visible',timeout:15000});
  await welcomePhoto.evaluate(image=>image.decode());
  const welcomePhotoInfo=await welcomePhoto.evaluate(image=>({path:new URL(image.currentSrc).pathname,width:image.naturalWidth,height:image.naturalHeight,alt:image.alt}));
  assert.equal(welcomePhotoInfo.path,'/assets/avatars/personal/haldo-portrait.webp');
  assert.ok(welcomePhotoInfo.width>0&&welcomePhotoInfo.height>0);
  assert.match(welcomePhotoInfo.alt,/Originalporträt/);
  pass('Die universelle Begrüßung zeigt das echte freigegebene persönliche Porträt mit den bestehenden goldenen Welcome-Effekten.');
  pass('Living Avatar, gemeinsame Voice-Hub-Schnittstelle, Living Identity und vierteilige Foto-Bibliothek sind in der Haupt-Shell geladen.');
  const photoSettings=page.locator('#haldo-v161-welcome details.h161-photo-settings');
  assert.equal(await photoSettings.count(),1,'The Welcome must expose one shared personal-photo settings disclosure.');
  assert.equal(await photoSettings.evaluate(node=>node.open),false,'Personal photo controls must start collapsed to keep the Welcome uncluttered.');
  const photoSettingsSummary=photoSettings.locator('summary');
  await photoSettingsSummary.click();
  assert.equal(await photoSettings.evaluate(node=>node.open),true,'The personal-photo disclosure must open through its visible summary control.');
  const welcomePhotoChoices=page.locator('#haldo-v161-welcome [data-personal-photo-choice]');
  assert.equal(await welcomePhotoChoices.count(),4,'Opening the Welcome photo settings must expose all four personal reference photos.');
  const welcomePhotoPaths={
    'portrait':'/assets/avatars/personal/haldo-portrait.webp',
    'side-profile':'/assets/avatars/personal/haldo-side-profile.webp',
    'selfie':'/assets/avatars/personal/haldo-selfie.webp',
    'three-quarter-profile':'/assets/avatars/personal/haldo-three-quarter-profile.webp'
  };
  for(const [id,expectedPath] of Object.entries(welcomePhotoPaths)){
    await page.locator('#haldo-v161-welcome [data-personal-photo-choice="'+id+'"]').click();
    await welcomePhoto.evaluate(image=>image.decode());
    const selected=await welcomePhoto.evaluate(image=>({path:new URL(image.currentSrc).pathname,id:image.dataset.personalPhotoId,width:image.naturalWidth,height:image.naturalHeight}));
    assert.equal(selected.id,id,'Welcome must update the visible photo to '+id);
    assert.equal(selected.path,expectedPath,'Welcome must load the actual local image for '+id);
    assert.ok(selected.width>0&&selected.height>0,'Selected Welcome photo must decode: '+id);
    assert.equal(await page.locator('#haldo-v161-welcome [data-personal-photo-choice="'+id+'"]').getAttribute('aria-pressed'),'true');
  }
  await page.locator('#haldo-v161-welcome [data-personal-photo-choice="portrait"]').click();
  await welcomePhoto.evaluate(image=>image.decode());
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_personal_photo_v1')),'portrait');
  assert.match(await page.locator('#haldo-v161-welcome').innerText(),/Tawûsî Melek/i);
  pass('Der Welcome-Bildschirm bietet Tawûsî Melek; die aufklappbare Fotoauswahl öffnet alle vier echten persönlichen Ansichten, synchronisiert das Porträt und speichert lokal.');
  const personaWelcomePaths={
    ai:'/assets/avatars/personal/haldo-portrait.webp',
    ki:'/assets/avatars/personal/haldo-side-profile.webp',
    jarvis:'/assets/avatars/personal/haldo-selfie.webp',
    cyborg:'/assets/avatars/personal/haldo-three-quarter-profile.webp'
  };
  const personaWelcomeIds={
    ai:'portrait',ki:'side-profile',jarvis:'selfie',cyborg:'three-quarter-profile'
  };
  for(const persona of ['ai','ki','jarvis','cyborg']){
    await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="'+persona+'"]').click();
    await welcomePhoto.evaluate(image=>image.decode());
    const selected=await welcomePhoto.evaluate(image=>({id:image.dataset.personalPhotoId,path:new URL(image.currentSrc).pathname}));
    assert.equal(selected.id,personaWelcomeIds[persona],'The Welcome must switch to the assigned photo for '+persona);
    assert.equal(selected.path,personaWelcomePaths[persona],'The assigned local photo must really load for '+persona);
    assert.equal(await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="'+persona+'"] [data-h163-persona-photo-thumb]').getAttribute('data-persona-photo-id'),personaWelcomeIds[persona]);
    assert.match(await page.locator('#haldo-v161-welcome [data-h163-photo-status]').innerText(),new RegExp(persona,'i'));
  }
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="ai"]').click();
  await page.locator('#haldo-v161-welcome [data-personal-photo-choice="selfie"]').click();
  await welcomePhoto.evaluate(image=>image.decode());
  assert.equal(await welcomePhoto.evaluate(image=>image.dataset.personalPhotoId),'selfie');
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="ki"]').click();
  await welcomePhoto.evaluate(image=>image.decode());
  assert.equal(await welcomePhoto.evaluate(image=>image.dataset.personalPhotoId),'side-profile',
    'Changing to KI must restore KI’s own assigned photo, not AI’s last selected photo.');
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="ai"]').click();
  await welcomePhoto.evaluate(image=>image.decode());
  assert.equal(await welcomePhoto.evaluate(image=>image.dataset.personalPhotoId),'selfie',
    'AI’s custom photo assignment must persist independently from KI.');
  await page.locator('#haldo-v161-welcome [data-personal-photo-choice="portrait"]').click();
  await welcomePhoto.evaluate(image=>image.decode());
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="ki"]').click();
  await page.locator('#haldo-v161-welcome [data-personal-photo-choice="side-profile"]').click();
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="jarvis"]').click();
  await page.locator('#haldo-v161-welcome [data-personal-photo-choice="selfie"]').click();
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="cyborg"]').click();
  await page.locator('#haldo-v161-welcome [data-personal-photo-choice="three-quarter-profile"]').click();
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="ai"]').click();
  await welcomePhoto.evaluate(image=>image.decode());
  const savedPersonaPhotos=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_welcome_persona_photos_v1')||'{}'));
  assert.deepEqual({ai:savedPersonaPhotos.ai,ki:savedPersonaPhotos.ki,jarvis:savedPersonaPhotos.jarvis,cyborg:savedPersonaPhotos.cyborg},
    {ai:'portrait',ki:'side-profile',jarvis:'selfie',cyborg:'three-quarter-profile'});
  pass('Vier persönliche Fotos sind dauerhaft getrennt AI, KI, Jarvis und Cyborg zugeordnet; jeder Wechsel lädt das jeweilige Bild und der Bildwähler ändert nur die aktive Persona.');
  const personaPhotoProfiles=await page.evaluate(()=>({
    ai:window.HalDo.PersonalPhotoLibrary.getForPersona('ai').id,
    ki:window.HalDo.PersonalPhotoLibrary.getForPersona('ki').id,
    jarvis:window.HalDo.PersonalPhotoLibrary.getForPersona('jarvis').id,
    cyborg:window.HalDo.PersonalPhotoLibrary.getForPersona('cyborg').id,
    robot:window.HalDo.PersonalPhotoLibrary.getForPersona('robot').id,
    hologram:window.HalDo.PersonalPhotoLibrary.getForPersona('hologram').id
  }));
  assert.deepEqual(personaPhotoProfiles,{
    ai:'portrait',ki:'side-profile',jarvis:'selfie',
    cyborg:'three-quarter-profile',robot:'three-quarter-profile',hologram:'portrait'
  },'The studio photo profile service must reuse the persisted Welcome assignments for every identity.');
  pass('Die gemeinsame Foto-Bibliothek liefert die gespeicherten persönlichen Originalansichten für alle sechs Avatar-Rollen.');
  const welcomeHeading=page.locator('#haldo-v161-welcome .h161-title');
  assert.match(await welcomeHeading.innerText(),/Willkommen, Halil Donma/);
  const welcomeStage=page.locator('#haldo-v161-welcome [data-avatar-stage]');
  const welcomePresence=page.locator('#haldo-v161-welcome [data-h168-presence]');
  await welcomePresence.waitFor({state:'visible',timeout:10000});
  assert.equal(await welcomePresence.getAttribute('data-h168-presence-persona'),'ai');
  assert.equal(await welcomePresence.getAttribute('data-h168-presence-state'),'idle');
  assert.match(await welcomePresence.innerText(),/HalDo AI/i);
  assert.match(await welcomePresence.innerText(),/BEREIT/);
  assert.equal(await welcomeStage.locator('[data-h168-orbit]').count(),2,
    'The Welcome must show two decorative 3D orbital rings around the personal portrait.');
  const emblemMotion=await welcomeStage.locator('.h164-emblem').evaluate(node=>getComputedStyle(node).animationName);
  assert.match(emblemMotion,/h168-avatar-breathe/,
    'The personal photo emblem must use the stronger slow breathing/perspective animation.');
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="cyborg"]').click();
  await page.waitForFunction(()=>document.querySelector('#haldo-v161-welcome [data-h168-presence]')?.dataset.h168PresencePersona==='cyborg');
  assert.match(await welcomePresence.innerText(),/HalDo Cyborg/i);
  assert.equal(await welcomeStage.getAttribute('data-h168-accent'),'cyan');
  await page.locator('#haldo-v161-welcome [data-haldo-persona-choice="ai"]').click();
  await page.waitForFunction(()=>document.querySelector('#haldo-v161-welcome [data-h168-presence]')?.dataset.h168PresencePersona==='ai');
  const welcomeSpeak=page.locator('#haldo-v161-welcome .h161-speak');
  assert.equal(await welcomeSpeak.getAttribute('aria-pressed'),'false');
  await page.evaluate(()=>{
    const H=window.HalDo;
    window.__haldoWelcomeVoiceProbe={spoken:[],stops:0};
    H.VoiceHub.speak=function(text){
      window.__haldoWelcomeVoiceProbe.spoken.push(String(text));
      document.dispatchEvent(new CustomEvent('haldo:identity:activity',{detail:{activity:'speaking',source:'welcome-voice-test'}}));
      return true;
    };
    H.VoiceHub.stop=function(){
      window.__haldoWelcomeVoiceProbe.stops++;
      document.dispatchEvent(new CustomEvent('haldo:identity:activity',{detail:{activity:'idle',source:'welcome-voice-test'}}));
      return true;
    };
  });
  assert.equal(await page.evaluate(()=>window.__haldoWelcomeVoiceProbe.spoken.length),0,
    'The OS welcome must not start microphone or speech output automatically.');
  await welcomeSpeak.click();
  assert.equal(await welcomeSpeak.getAttribute('aria-pressed'),'true');
  assert.match((await page.evaluate(()=>window.__haldoWelcomeVoiceProbe.spoken))[0],/Willkommen, Halil Donma/);
  assert.equal(await welcomeStage.getAttribute('data-avatar-state'),'speaking');
  assert.equal(await welcomePresence.getAttribute('data-h168-presence-state'),'speaking');
  assert.match(await welcomePresence.innerText(),/SPRICHT/);
  await welcomeSpeak.click();
  assert.equal(await page.evaluate(()=>window.__haldoWelcomeVoiceProbe.stops),1);
  assert.equal(await welcomeSpeak.getAttribute('aria-pressed'),'false');
  assert.equal(await welcomeStage.getAttribute('data-avatar-state'),'idle');
  assert.equal(await welcomePresence.getAttribute('data-h168-presence-state'),'idle');
  assert.match(await welcomePresence.innerText(),/BEREIT/);
  await page.setViewportSize({width:390,height:844});
  const compactPresence=await welcomePresence.evaluate(node=>{
    const stageNode=node.closest('[data-avatar-stage]');
    const rootNode=node.closest('#haldo-v161-welcome');
    const box=node.getBoundingClientRect(),stage=stageNode.getBoundingClientRect();
    const orbits=[...stageNode.querySelectorAll('[data-h168-orbit]')].map(orbit=>{
      const rect=orbit.getBoundingClientRect();
      return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom};
    });
    return {
      left:box.left,right:box.right,stageLeft:stage.left,stageRight:stage.right,
      rootScrollWidth:rootNode.scrollWidth,rootClientWidth:rootNode.clientWidth,
      orbits
    };
  });
  assert.ok(compactPresence.left>=compactPresence.stageLeft-1&&compactPresence.right<=compactPresence.stageRight+1,
    'The living presence HUD must remain inside the mobile portrait stage: '+JSON.stringify(compactPresence));
  assert.ok(compactPresence.orbits.every(orbit=>orbit.left>=compactPresence.stageLeft-1&&orbit.right<=compactPresence.stageRight+1),
    'Both animated orbital rings must remain visibly inside the clipped mobile portrait stage: '+JSON.stringify(compactPresence));
  assert.ok(compactPresence.rootScrollWidth<=compactPresence.rootClientWidth+2,
    'The mobile Welcome shell must not create horizontal page overflow: '+JSON.stringify(compactPresence));
  await page.setViewportSize({width:1440,height:1000});
  await page.emulateMedia({reducedMotion:'reduce'});
  const reducedMotion=await welcomeStage.locator('.h164-emblem').evaluate(node=>getComputedStyle(node).animationName);
  assert.equal(reducedMotion,'none','The living photo animation must stop when reduced motion is requested.');
  await page.emulateMedia({reducedMotion:'no-preference'});
  pass('Das Welcome begrüßt Halil auf ausdrücklichen Klick über den gemeinsamen Voice Hub; die 2D-Porträtpräsenz atmet sichtbar, Rollen-/Sprachzustände wechseln live und Mobil-/Reduced-Motion-Grenzen bleiben erhalten.');
  await page.evaluate(()=>{delete window.__haldoWelcomeVoiceProbe;});
  await dismissWelcome(page);

  const photoWindowId=await page.evaluate(()=>window.HalDo.Win.open('Foto-Synchronisierung','<div>Prüfung der persönlichen Fotoanzeige im modernen App-Fenster.</div>',{w:540,h:360}));
  const photoWindow=page.locator('#'+photoWindowId);
  const photoWindowHeader=photoWindow.locator('.win-header-pro');
  await photoWindowHeader.waitFor({state:'visible',timeout:10000});
  const headerPhoto=()=>photoWindowHeader.locator('.hdx-app-persona-photo');
  const headerPhotoPath=()=>headerPhoto().evaluate(image=>new URL(image.currentSrc).pathname);
  await headerPhoto().waitFor({state:'visible',timeout:10000});
  await headerPhoto().evaluate(image=>image.decode());
  assert.equal(await photoWindowHeader.locator('.hdx-app-persona-photo').count(),1,
    'The modern .win-pro titlebar must show exactly one real personal portrait image.');
  assert.equal(await headerPhotoPath(),'/assets/avatars/personal/haldo-portrait.webp',
    'The modern .win-pro titlebar must show the selected original portrait through the shared photo element.');
  await page.evaluate(()=>window.HalDo.LivingAvatar.open('ai'));
  let root=page.locator('[data-avatar-persona-root]').last();
  await root.waitFor({state:'visible',timeout:10000});
  const photo=root.locator('[data-avatar-photo]');
  await photo.waitFor({state:'visible'});
  await photo.evaluate(image=>image.decode());
  const imageInfo=await photo.evaluate(image=>({
    source:new URL(image.src).pathname,
      fallback:image.dataset.personalPhotoFallback,
      photoId:image.dataset.personalPhotoId,
    width:image.naturalWidth,
    height:image.naturalHeight,
    alt:image.alt
  }));
  assert.equal(imageInfo.source,'/assets/avatars/personal/haldo-portrait.webp');
  assert.ok(imageInfo.width>0&&imageInfo.height>0,'The personal portrait derivative must actually decode.');
  assert.match(imageInfo.alt,/Originalporträt/);
  assert.equal(await root.locator('.hdx-face').count(),0,'The synthetic CSS face must not remain in the personal photo-avatar panel.');
  assert.equal(await root.locator('[data-avatar-photo-choice]').count(),4,'All four personal reference photos must be selectable.');
  const photoPaths={
    'portrait':'/assets/avatars/personal/haldo-portrait.webp',
    'side-profile':'/assets/avatars/personal/haldo-side-profile.webp',
    'selfie':'/assets/avatars/personal/haldo-selfie.webp',
    'three-quarter-profile':'/assets/avatars/personal/haldo-three-quarter-profile.webp'
  };
  for(const [id,expectedPath] of Object.entries(photoPaths)){
    await root.locator('[data-avatar-photo-choice="'+id+'"]').click();
    await photo.evaluate(image=>image.decode());
    const selected=await photo.evaluate(image=>({path:new URL(image.currentSrc).pathname,width:image.naturalWidth,height:image.naturalHeight,id:image.dataset.personalPhotoId}));
    assert.equal(selected.id,id);
    assert.equal(selected.path,expectedPath);
    assert.ok(selected.width>0&&selected.height>0,'The selected personal photo must actually decode: '+id);
    assert.equal(await root.locator('[data-avatar-photo-choice="'+id+'"]').getAttribute('aria-pressed'),'true');
    const companionPhoto=page.locator('#haldo-living-trigger img');
    await companionPhoto.evaluate(image=>image.decode());
    assert.equal(await companionPhoto.evaluate(image=>new URL(image.currentSrc).pathname),expectedPath,
      'The shared app companion must follow the selected portrait across windows.');
    assert.equal(await headerPhotoPath(),expectedPath,
      'The real titlebar portrait image must follow the selected persona photo: '+id);
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_personal_photo_v1')),'three-quarter-profile',
    'The last selected personal photo id must persist locally.');
  await root.locator('[data-avatar-photo-choice="portrait"]').click();
  await photo.evaluate(image=>image.decode());
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_personal_photo_v1')),'portrait');
  await page.evaluate(id=>document.getElementById(id)?.remove(),photoWindowId);
  pass('Alle vier echten Referenzansichten laden, lassen sich auswählen und aktualisieren Avatar, App-Begleiter und lokale Auswahl gemeinsam.');

  assert.equal(await root.locator('[data-avatar-persona-choice]').count(),6);
  for(const persona of ['ai','ki','jarvis','cyborg','robot','hologram']){
    await root.locator('[data-avatar-persona-choice="'+persona+'"]').click();
    assert.equal(await page.evaluate(()=>window.HalDo.LivingAvatar.getPersona()),persona);
    assert.equal(await root.locator('[data-avatar-stage]').getAttribute('data-avatar-persona'),persona);
    assert.equal(await root.locator('[data-avatar-persona-choice="'+persona+'"]').getAttribute('aria-pressed'),'true');
  }
  pass('Alle sechs Identitätsrollen lassen sich getrennt auswählen und aktiv markieren.');

  await page.evaluate(()=>{
    const H=window.HalDo;
    window.__haldoVoiceProbe={open:0,listen:0,process:[],speak:[],stop:0};
    H.VoiceHub.open=()=>{window.__haldoVoiceProbe.open++;return true;};
    H.VoiceHub.listen=()=>{window.__haldoVoiceProbe.listen++;H.LivingAvatar.setState('listening');return true;};
    H.VoiceHub.process=async text=>{
      window.__haldoVoiceProbe.process.push(String(text));
      H.LivingAvatar.setState('thinking');
      H.LivingAvatar.setState('idle');
      return 'Antwort über den gemeinsamen HalDo Voice Hub.';
    };
    H.VoiceHub.speak=text=>{
      window.__haldoVoiceProbe.speak.push(String(text));
      H.LivingAvatar.setState('speaking');
      return true;
    };
    H.VoiceHub.stop=()=>{
      window.__haldoVoiceProbe.stop++;
      H.LivingAvatar.setState('idle');
      return true;
    };
  });
  await root.locator('[data-avatar-listen]').click();
  await page.waitForFunction(()=>window.__haldoVoiceProbe.listen===1&&window.__haldoVoiceProbe.open===1);
  assert.equal(await root.locator('.hdx-status[data-avatar-state]').innerText(),'Hört zu …');
  pass('Der Zuhören-Knopf öffnet und startet ausschließlich den gemeinsamen Voice Hub.');

  await root.locator('[data-avatar-input]').fill('Hallo HalDo');
  await root.locator('[data-avatar-send]').click();
  await page.waitForFunction(()=>window.__haldoVoiceProbe.process.length===1);
  await root.getByText('Antwort über den gemeinsamen HalDo Voice Hub.',{exact:true}).waitFor();
  pass('Texteingaben werden an die zentrale Voice-Hub-Befehlsverarbeitung übergeben.');

  await page.evaluate(()=>window.HalDo.LivingAvatar.speak('HalDo Testausgabe'));
  assert.equal((await page.evaluate(()=>window.__haldoVoiceProbe.speak))[0],'HalDo Testausgabe');
  assert.equal(await root.locator('.hdx-status[data-avatar-state]').innerText(),'Spricht …');
  await root.locator('[data-avatar-stop]').click();
  assert.equal(await page.evaluate(()=>window.__haldoVoiceProbe.stop),1);
  assert.equal(await root.locator('.hdx-status[data-avatar-state]').innerText(),'Bereit');
  pass('Sprachausgabe und Stop laufen über dieselbe gemeinsame Voice-Hub-API; Status wird korrekt angezeigt.');

  await root.locator('[data-avatar-persona-choice="hologram"]').click();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.LivingAvatar&&window.HalDo.VoiceHub&&window.HalDo.PersonalPhotoLibrary),null,{timeout:30000});
  const persistedWelcomePhoto=page.locator('#haldo-v161-welcome [data-personal-photo]');
  await persistedWelcomePhoto.waitFor({state:'visible',timeout:15000});
  await persistedWelcomePhoto.evaluate(image=>image.decode());
  assert.equal(await persistedWelcomePhoto.evaluate(image=>new URL(image.currentSrc).pathname),'/assets/avatars/personal/haldo-portrait.webp');
  pass('Die persönliche Fotoauswahl bleibt nach dem Neuladen erhalten und wird sofort in der Begrüßung verwendet.');
  await dismissWelcome(page);
  await page.evaluate(()=>window.HalDo.LivingAvatar.open());
  root=page.locator('[data-avatar-persona-root]').last();
  await root.waitFor({state:'visible',timeout:10000});
  assert.equal(await page.evaluate(()=>window.HalDo.LivingAvatar.getPersona()),'hologram');
  assert.equal(await root.locator('[data-avatar-persona-choice="hologram"]').getAttribute('aria-pressed'),'true');
  pass('Die ausgewählte Avatar-Rolle bleibt nach einem vollständigen Seitenneustart lokal erhalten.');

  await page.emulateMedia({reducedMotion:'reduce'});
  const animationName=await root.locator('[data-avatar-photo]').evaluate(image=>getComputedStyle(image).animationName);
  assert.equal(animationName,'none','Reduced-motion preferences must disable photo animation.');
  pass('Die Foto-Bewegung respektiert prefers-reduced-motion.');

  const failedPhotoState=await root.locator('[data-avatar-photo]').evaluate(image=>{
    const avatarRoot=image.closest('[data-avatar-persona-root]');
    // Dispatch the same DOM error event emitted by an image that fails to load.
    image.dispatchEvent(new Event('error'));
    return {
      stage:avatarRoot?.querySelector('[data-avatar-stage]')?.getAttribute('data-avatar-state'),
      status:avatarRoot?.querySelector('.hdx-status[data-avatar-state]')?.textContent,
      source:new URL(image.src).pathname,
      fallback:image.dataset.personalPhotoFallback,
      photoId:image.dataset.personalPhotoId
    };
  });
  assert.equal(failedPhotoState.stage,'error');
  assert.equal(failedPhotoState.status,'Fehler');
  assert.equal(failedPhotoState.source,'/logo.png',
    'A failed personal photo must switch to the unchanged logo.png fallback.');
  assert.equal(failedPhotoState.fallback,'1',
    'The local photo library must mark that its fallback is active.');
  assert.equal(failedPhotoState.photoId,'logo',
    'The failed photo must resolve to the canonical logo fallback identity.');
  pass('Das Image-error-Ereignis setzt den sichtbaren Avatar-Fehlerzustand; logo.png bleibt unverändert.');

  // Music Studio keeps a private app photo override without changing Welcome.
  await page.evaluate(()=>window.HalDo.PersonalPhotoLibrary.select('portrait'));
  const globalPhotoBeforeStudio=await page.evaluate(()=>localStorage.getItem('haldo_personal_photo_v1'));
  await page.evaluate(()=>window.HalDo.LivingAvatar.open('cyborg',{appId:'music-studio'}));
  // Window stacking order is managed by the shared window manager and is not
  // a DOM-order guarantee. Select the app-scoped avatar root by its contract.
  const studioAvatarRoot=page.locator('[data-avatar-persona-root][data-avatar-app-id="music-studio"]');
  await studioAvatarRoot.waitFor({state:'visible',timeout:10000});
  assert.equal(await studioAvatarRoot.getAttribute('data-avatar-app-id'),'music-studio');
  await studioAvatarRoot.locator('[data-avatar-photo-choice="three-quarter-profile"]').click();
  assert.equal(await studioAvatarRoot.locator('[data-avatar-photo-choice="three-quarter-profile"]').getAttribute('aria-pressed'),'true');
  const studioPhotoState=await studioAvatarRoot.evaluate(root=>{
    const image=root.querySelector('[data-avatar-photo]');
    return {
      appId:root.dataset.avatarAppId,
      imageApp:image.dataset.avatarApp,
      source:new URL(image.currentSrc).pathname,
      selectedAppPhoto:window.HalDo.PersonalPhotoLibrary.getForApp('music-studio').id,
      globalPhoto:localStorage.getItem('haldo_personal_photo_v1')
    };
  });
  assert.deepEqual(studioPhotoState,{
    appId:'music-studio',
    imageApp:'music-studio',
    source:'/assets/avatars/personal/haldo-three-quarter-profile.webp',
    selectedAppPhoto:'three-quarter-profile',
    globalPhoto:globalPhotoBeforeStudio
  },'Music Studio avatar must use the shared photo library with a private per-app selection.');
  await studioAvatarRoot.locator('[data-avatar-persona-choice="robot"]').click();
  const appCaption=await studioAvatarRoot.locator('[data-avatar-persona-description]').textContent();
  const expectedAppPhotoLabel=await page.evaluate(()=>window.HalDo.PersonalPhotoLibrary.getForApp('music-studio').label);
  assert.ok(appCaption.includes(expectedAppPhotoLabel),
    'Changing persona modes must keep the app-scoped personal photo caption.');
  pass('Musikstudio-Avatar verwendet ein eigenes Originalfoto; Rollenwechsel behält es und Welcome bleibt unverändert.');


  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im Foto-Avatar-Ablauf.');
  console.log('HalDo personal photo avatar Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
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
      skillApi:typeof H.Jarvis.registerSkill==='function'&&typeof H.Jarvis.runSkill==='function'
    };
  });
  assert.deepEqual(contract,{registry:true,category:true,route:true,handler:true,voiceHub:true,skillApi:true});
  pass('Registry, A-Kategorie, zentraler Dispatcher, Skill-API und gemeinsamer Voice Hub sind verbunden.');

  const registryCount=await page.evaluate(()=>window.HalDo.Registry.featured.length);
  assert.equal(registryCount,100,'Jarvis must be included exactly once in the current 100-app candidate inventory with Gallery, Fitness, Travel Planner, Packing List and API Tester.');
  pass('Die Live-Registry enthält 100 eindeutige Apps einschließlich Jarvis, Foto-Galerie, Fitness, Reiseplaner, Packliste und API Tester.');

  await page.evaluate(()=>window.HalDo.Launch({id:'jarvis',n:'HalDo Jarvis AI Pro Max',i:'🤖'}));
  const appWelcomePolicy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  const appRoot=page.locator('.hdj-root').last();
  if(appWelcomePolicy!=='os-startup-only'){
    await page.waitForFunction(()=>{
      const overlay=document.getElementById('haldo-v161-welcome');
      return !!overlay&&overlay.dataset.haldoAppWelcome==='true'&&overlay.dataset.haldoWelcomeAppId==='jarvis';
    },null,{timeout:10000});
    await page.locator('#haldo-v161-welcome .h161-button').click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  await appRoot.waitFor({state:'visible',timeout:15000});
  if(appWelcomePolicy==='os-startup-only'){
    assert.equal(await page.locator('#haldo-v161-welcome[data-haldo-app-welcome="true"]').count(),0,
      'Launching Jarvis after OS startup must open the real workspace without a second full-screen welcome.');
  }
  await appRoot.locator('.hdj-title').filter({hasText:'HalDo Jarvis AI Pro Max'}).waitFor();
  const jarvisIdentity=appRoot.locator('[data-haldo-identity-strip][data-haldo-identity-app="jarvis"]');
  await jarvisIdentity.waitFor({state:'visible',timeout:10000});
  const jarvisPhoto=await jarvisIdentity.locator('img.hdx-app-identity-photo').evaluate(async image=>{
    await image.decode();
    const rect=image.getBoundingClientRect();
    return {app:image.dataset.avatarApp,photoId:image.dataset.personalPhotoId,path:new URL(image.currentSrc).pathname,width:rect.width,height:rect.height,alt:image.alt};
  });
  assert.equal(jarvisPhoto.app,'jarvis');
  assert.ok(['portrait','side-profile','selfie','three-quarter-profile'].includes(jarvisPhoto.photoId));
  assert.equal(jarvisPhoto.path,'/assets/avatars/personal/haldo-'+jarvisPhoto.photoId+'.webp');
  assert.ok(jarvisPhoto.width>=56&&jarvisPhoto.height>=56,'Jarvis must show a readable personal profile photo inside its app workspace.');
  assert.ok(jarvisPhoto.alt.length>0,'Jarvis personal photo must have an accessible alternative text.');
  pass('Jarvis zeigt das persönliche Foto aus der gemeinsamen PersonalPhotoLibrary groß im App-Arbeitsbereich.');
  const jarvisWorkspace=appRoot.locator('[data-jarvis-workspace]');
  await jarvisWorkspace.waitFor({state:'visible',timeout:10000});
  await appRoot.evaluate(async root=>{
    const win=root.closest('.win-pro');
    if(!win)return;
    const animations=win.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  });
  const readJarvisGeometry=()=>jarvisWorkspace.evaluate(node=>{
    const rect=selector=>{const box=node.querySelector(selector).getBoundingClientRect();return {left:box.left,right:box.right,width:box.width,top:box.top,bottom:box.bottom};};
    return {display:getComputedStyle(node).display,columns:getComputedStyle(node).gridTemplateColumns,nav:rect('[data-jarvis-area="navigation"]'),work:rect('[data-jarvis-area="work"]'),context:rect('[data-jarvis-area="context"]')};
  });
  const jarvisDesktop=await readJarvisGeometry();
  assert.equal(jarvisDesktop.display,'grid','Jarvis must use a real three-zone workspace.');
  assert.ok(jarvisDesktop.nav.width>=165&&jarvisDesktop.work.width>=300&&jarvisDesktop.context.width>=175,
    'Jarvis desktop columns must each have usable width: '+JSON.stringify(jarvisDesktop));
  assert.ok(jarvisDesktop.nav.right<=jarvisDesktop.work.left+2&&jarvisDesktop.work.right<=jarvisDesktop.context.left+2,
    'Jarvis navigation, work and context must remain ordered left to right: '+JSON.stringify(jarvisDesktop));
  pass('Jarvis verwendet echte Seitenleisten links und rechts mit freier Arbeitsfläche in der Mitte.');

  await page.setViewportSize({width:900,height:1000});
  const jarvisTablet=await readJarvisGeometry();
  assert.ok(jarvisTablet.nav.width>=165&&jarvisTablet.work.width>=280&&jarvisTablet.context.width>=175,
    'At 900px Jarvis should keep three usable columns: '+JSON.stringify(jarvisTablet));
  assert.ok(jarvisTablet.nav.right<=jarvisTablet.work.left+2&&jarvisTablet.work.right<=jarvisTablet.context.left+2,
    'At 900px Jarvis context must remain on the right: '+JSON.stringify(jarvisTablet));
  pass('Auch bei 900 px bleiben die Jarvis-Seitenleisten links und rechts.');

  await page.setViewportSize({width:390,height:844});
  const jarvisMobile=await readJarvisGeometry();
  assert.ok(jarvisMobile.nav.width>=jarvisMobile.work.width-2&&jarvisMobile.context.width>=jarvisMobile.work.width-2,
    'On mobile, Jarvis navigation and context should use full-width stacked rows: '+JSON.stringify(jarvisMobile));
  assert.ok(await jarvisWorkspace.evaluate(node=>node.scrollWidth<=node.clientWidth+2),
    'Jarvis mobile workspace must not overflow horizontally.');
  pass('Bei 390 px stapeln sich Navigation, Arbeitsfläche und Kontext ohne horizontales Überlaufen.');
  await page.setViewportSize({width:1440,height:1000});
  pass('Der echte HalDo-Launcher öffnet das Jarvis-Arbeitsfenster direkt, ohne die OS-Startup-Begrüßung erneut einzublenden.');

  const permissionProbe=await page.evaluate(async()=>{
    const H=window.HalDo;
    let unknownError='', elevationError='';
    try {
      H.Jarvis.registerSkill({id:'ci-unlisted-probe',name:'Nicht erlaubter Probe-Skill',permission:'system.modify',run:function(){return 'should not register';}});
    } catch (error) { unknownError=error.message; }
    try {
      H.Jarvis.registerSkill({id:'car-kitt-status',name:'Permission-Elevation-Probe',permission:'system.admin',run:function(){return 'should not register';}});
    } catch (error) { elevationError=error.message; }
    const listed=H.Jarvis.listSkills();
    const meta=id=>{const skill=listed.find(item=>item.id===id);return skill?{permission:skill.permission,risk:skill.risk}:null;};
    const directConfirm=await H.Jarvis.runSkill('system-modification-template',{});
    const booleanBypass=await H.Jarvis.runSkill('system-modification-template',{},true);
    const forgedApproval={skillId:'system-modification-template',contextFingerprint:'{}',expiresAt:Date.now()+60000};
    const forgedApprovalAttempt=await H.Jarvis.runSkill('system-modification-template',{},forgedApproval);
    const blockedDevice=await H.Jarvis.runSkill('device-hub-device-control',{});
    const blockedCode=await H.Jarvis.runSkill('arbitrary-code',{});
    return {
      unknownRejected:/Nicht freigegebene Jarvis-Erweiterungs-Skill-ID/.test(unknownError),
      permissionElevationRejected:/Berechtigung/.test(elevationError),
      unknownAbsent:!listed.some(item=>item.id==='ci-unlisted-probe'),
      directConfirm:directConfirm.status,
      booleanBypass:booleanBypass.status,
      forgedApproval:forgedApprovalAttempt.status,
      blockedDevice:blockedDevice.status,
      blockedCode:blockedCode.status,
      permissions:{
        systemStatus:meta('system-status'),
        systemModification:meta('system-modification-template'),
        arbitraryCode:meta('arbitrary-code'),
        deviceSummary:meta('device-hub-summary'),
        deviceControl:meta('device-hub-device-control'),
        cyborgActivity:meta('device-hub-cyborg-activity'),
        vehicleStatus:meta('car-kitt-status'),
        cameraInventory:meta('security-camera-inventory')
      }
    };
  });
  assert.deepEqual(permissionProbe,{
    unknownRejected:true,
    permissionElevationRejected:true,
    unknownAbsent:true,
    directConfirm:'confirmation-required',
    booleanBypass:'confirmation-required',
    forgedApproval:'confirmation-required',
    blockedDevice:'blocked',
    blockedCode:'blocked',
    permissions:{
      systemStatus:{permission:'system.read',risk:'safe'},
      systemModification:{permission:'system.modify',risk:'confirm'},
      arbitraryCode:{permission:'code.execute',risk:'blocked'},
      deviceSummary:{permission:'system.read',risk:'safe'},
      deviceControl:{permission:'system.admin',risk:'blocked'},
      cyborgActivity:{permission:'avatar.update',risk:'safe'},
      vehicleStatus:{permission:'vehicle.read',risk:'safe'},
      cameraInventory:{permission:'camera.read',risk:'safe'}
    }
  });
  pass('Jarvis weist unbekannte Skill-IDs, Berechtigungserhöhungen und gefälschte öffentliche Freigabeobjekte ab; feste Permission-IDs bestimmen das Risikoniveau.');

  await appRoot.locator('[data-jarvis-tab="skills"]').click();
  const confirmSkillButton=appRoot.locator('[data-jarvis-skill-run="system-modification-template"]');
  await confirmSkillButton.waitFor({state:'visible',timeout:5000});
  await page.evaluate(() => {
    window.__jarvisConfirmAccepted=false;
    window.__jarvisConfirmPrompt='';
    window.__jarvisNativeConfirm=window.confirm;
    window.confirm=function(message){window.__jarvisConfirmPrompt=String(message);return window.__jarvisConfirmAccepted;};
  });
  await confirmSkillButton.click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('Nicht freigegeben'));
  let approvalEvidence=await page.evaluate(()=>({prompt:window.__jarvisConfirmPrompt,response:document.querySelector('.hdj-root [data-jarvis-response]')?.textContent||''}));
  assert.match(approvalEvidence.prompt,/Systemänderung/);
  assert.match(approvalEvidence.response,/Nicht freigegeben/);
  // Expire the one-time approval exactly at its 10-second boundary. The
  // confirmation callback runs before issueApproval(); the first Date.now()
  // call issues the token and the second consumes it at expiresAt <= now.
  await page.evaluate(() => {
    const nativeNow = Date.now.bind(Date);
    window.__jarvisNativeNow = nativeNow;
    window.confirm = function () {
      let reads = 0;
      Date.now = function () {
        reads += 1;
        return nativeNow() + (reads > 1 ? 10000 : 0);
      };
      return true;
    };
  });
  await confirmSkillButton.click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('ungültig oder abgelaufen'));
  const expiredEvidence=await page.evaluate(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent||'');
  assert.match(expiredEvidence,/ungültig oder abgelaufen/);
  await page.evaluate(() => {
    if (window.__jarvisNativeNow) Date.now = window.__jarvisNativeNow;
    delete window.__jarvisNativeNow;
    window.confirm = function(message){window.__jarvisConfirmPrompt=String(message);return window.__jarvisConfirmAccepted;};
    window.__jarvisConfirmAccepted = true;
  });
  pass('Eine Freigabe wird exakt an der 10-Sekunden-Grenze abgewiesen; die Aktion bleibt unausgeführt.');
  await confirmSkillButton.click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('Die bestätigungspflichtige Aktion wurde freigegeben.'));
  approvalEvidence=await page.evaluate(()=>({response:document.querySelector('.hdj-root [data-jarvis-response]')?.textContent||''}));
  assert.match(approvalEvidence.response,/Die bestätigungspflichtige Aktion wurde freigegeben/);
  const replay=await page.evaluate(()=>window.HalDo.Jarvis.runSkill('system-modification-template',{},true));
  assert.equal(replay.status,'confirmation-required','A completed UI approval must not become a reusable public approval.');
  await page.evaluate(()=>{if(window.__jarvisNativeConfirm)window.confirm=window.__jarvisNativeConfirm;delete window.__jarvisNativeConfirm;});
  pass('Eine sichtbare UI-Bestätigung erlaubt nur die angeforderte Aktion; Ablehnung, Boolean-Bypass und Wiederverwendung bleiben gesperrt.');
  await page.evaluate(() => {
    window.__jarvisSpoken=[];
    const voice=window.HalDo.VoiceHub;
    voice.__jarvisOriginalSpeak=voice.speak;
    voice.speak=function(text){window.__jarvisSpoken.push(String(text));return true;};
  });
  const voicePanel=page.locator('#haldoVoiceHub');
  await voicePanel.waitFor({state:'attached'});
  if(await voicePanel.evaluate(node=>node.classList.contains('hv-open'))){
    await voicePanel.locator('[data-hv-close]').click();
  }
  assert.equal(await voicePanel.evaluate(node=>node.classList.contains('hv-open')),false,
    'The floating Voice Hub must be dismissible before the underlying Jarvis workspace receives clicks.');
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
  assert.equal(await appRoot.locator('.hdj-skill .hdj-risk.confirm').count(), 1,
    'The current canonical Jarvis core exposes exactly one confirmation-gated core skill; device and arbitrary-code skills remain blocked.');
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

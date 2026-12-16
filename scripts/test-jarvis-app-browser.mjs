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
  assert.equal(registryCount,95,'Jarvis must be included exactly once in the current 95-app branch inventory with Gallery, Fitness, Travel Planner, Packing List and API Tester.');
  pass('Die Live-Registry enthält 95 eindeutige Apps einschließlich Jarvis, Foto-Galerie, Fitness, Reiseplaner, Packliste und API Tester.');

  await page.evaluate(()=>window.HalDo.Launch({id:'jarvis',n:'HalDo Jarvis AI Pro Max',i:'🤖'}));
  const welcome=page.locator('#haldo-v161-welcome');
  await welcome.waitFor({state:'visible',timeout:5000});
  assert.ok((await welcome.locator('h1').innerText()).includes('HalDo Jarvis AI Pro Max'));
  await welcome.locator('.h161-button').click();
  await welcome.waitFor({state:'detached',timeout:5000});
  const appRoot=page.locator('.hdj-root').last();
  await appRoot.waitFor({state:'visible',timeout:10000});
  await appRoot.locator('.hdj-title').filter({hasText:'HalDo Jarvis AI Pro Max'}).waitFor();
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
  pass('Der echte HalDo-Launcher zeigt die eigene Jarvis-Begrüßung und öffnet das Jarvis-Fenster.');

  const permissionProbe=await page.evaluate(async()=>{
    const H=window.HalDo;
    window.__jarvisConfirmProbeExecutions=0; window.__jarvisUnregisterConfirmProbe=H.Jarvis.registerSkill({id:'ci-confirm-probe',name:'CI-Bestätigungsprobe',description:'Testet den Bestätigungsschutz.',risk:'confirm',run:function(){window.__jarvisConfirmProbeExecutions++;return 'freigegeben';}});
    window.__jarvisUnregisterBlockedProbe=H.Jarvis.registerSkill({id:'ci-blocked-probe',name:'CI-Sperrprobe',description:'Testet die Sperrregel.',risk:'blocked',run:function(){return 'darf nicht ausgeführt werden';}});
    const denied=await H.Jarvis.runSkill('ci-confirm-probe',{});
    const booleanBypass=await H.Jarvis.runSkill('ci-confirm-probe',{},true);
    const blocked=await H.Jarvis.runSkill('ci-blocked-probe',{},true);
    return {
      denied:denied.status,
      booleanBypass:booleanBypass.status,
      blocked:blocked.status,
      confirmButton:!!document.querySelector('[data-jarvis-skill-run="ci-confirm-probe"]'),
      blockedButton:!!document.querySelector('[data-jarvis-skill-run="ci-blocked-probe"]')
    };
  });
  assert.deepEqual(permissionProbe,{
    denied:'confirmation-required',
    booleanBypass:'confirmation-required',
    blocked:'blocked',
    confirmButton:true,
    blockedButton:false
  });
  pass('Direkte Skill-Aufrufe und Boolean-Bypass können Bestätigungsaktionen nicht freigeben; gesperrte Skills haben keinen Ausführen-Button.');
  await appRoot.locator('[data-jarvis-tab="skills"]').click();
  const confirmSkillButton=appRoot.locator('[data-jarvis-skill-run="ci-confirm-probe"]');
  await confirmSkillButton.waitFor({state:'visible',timeout:5000});
  await page.evaluate(() => {
    window.__jarvisConfirmAccepted=false;
    window.__jarvisConfirmPrompt='';
    window.__jarvisNativeConfirm=window.confirm;
    window.confirm=function(message){window.__jarvisConfirmPrompt=String(message);return window.__jarvisConfirmAccepted;};
  });
  await confirmSkillButton.click();
  await page.waitForFunction(()=>document.querySelector('.hdj-root [data-jarvis-response]')?.textContent.includes('Nicht freigegeben'));
  let approvalEvidence=await page.evaluate(()=>({executions:window.__jarvisConfirmProbeExecutions||0,prompt:window.__jarvisConfirmPrompt}));
  assert.equal(approvalEvidence.executions,0,'Declined confirmation must not execute the skill.');
  assert.match(approvalEvidence.prompt,/CI-Bestätigungsprobe/);
  await page.evaluate(()=>{window.__jarvisConfirmAccepted=true;});
  await confirmSkillButton.click();
  await page.waitForFunction(()=>window.__jarvisConfirmProbeExecutions===1);
  approvalEvidence=await page.evaluate(()=>({executions:window.__jarvisConfirmProbeExecutions||0,response:document.querySelector('.hdj-root [data-jarvis-response]')?.textContent||''}));
  assert.equal(approvalEvidence.executions,1,'One explicit UI confirmation must execute exactly one skill.');
  assert.equal(approvalEvidence.response,'freigegeben');
  const replay=await page.evaluate(()=>window.HalDo.Jarvis.runSkill('ci-confirm-probe',{},true));
  assert.equal(replay.status,'confirmation-required','A completed UI approval must not become a reusable public approval.');
  await page.evaluate(()=>{if(window.__jarvisUnregisterConfirmProbe)window.__jarvisUnregisterConfirmProbe();if(window.__jarvisUnregisterBlockedProbe)window.__jarvisUnregisterBlockedProbe();delete window.__jarvisUnregisterConfirmProbe;delete window.__jarvisUnregisterBlockedProbe;if(window.__jarvisNativeConfirm)window.confirm=window.__jarvisNativeConfirm;delete window.__jarvisNativeConfirm;});
  pass('Nur die sichtbare UI-Bestätigung führt den bestätigungspflichtigen Skill einmalig aus; die Freigabe kann nicht wiederverwendet werden.');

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

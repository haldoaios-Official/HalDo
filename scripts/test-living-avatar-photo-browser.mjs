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
  pass('Living Avatar, gemeinsame Voice-Hub-Schnittstelle und Living Identity sind in der Haupt-Shell geladen.');
  await dismissWelcome(page);

  await page.evaluate(()=>window.HalDo.LivingAvatar.open('ai'));
  let root=page.locator('[data-avatar-persona-root]').last();
  await root.waitFor({state:'visible',timeout:10000});
  const photo=root.locator('[data-avatar-photo]');
  await photo.waitFor({state:'visible'});
  await photo.evaluate(image=>image.decode());
  const imageInfo=await photo.evaluate(image=>({
    source:new URL(image.currentSrc).pathname,
    width:image.naturalWidth,
    height:image.naturalHeight,
    alt:image.alt
  }));
  assert.equal(imageInfo.source,'/logo.png');
  assert.ok(imageInfo.width>0&&imageInfo.height>0,'The original portrait must actually decode.');
  assert.match(imageInfo.alt,/Originalporträt/);
  assert.equal(await root.locator('.hdx-face').count(),0,'The synthetic CSS face must not remain in the personal photo-avatar panel.');
  pass('Das echte Originalbild logo.png wird geladen; der künstliche CSS-Kopf ist aus dieser Avatar-Oberfläche entfernt.');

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
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.LivingAvatar&&window.HalDo.VoiceHub),null,{timeout:30000});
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

  await page.route('**/missing-personal-avatar.png',route=>route.fulfill({
    status:404,
    headers:{'content-type':'text/plain; charset=utf-8'},
    body:'missing avatar fixture'
  }));
  const missingResponse=page.waitForResponse(response=>
    response.url().endsWith('/missing-personal-avatar.png')&&response.status()===404
  );
  await root.locator('[data-avatar-photo]').evaluate(image=>{image.src='/missing-personal-avatar.png';});
  await missingResponse;
  const failedPhoto=await root.locator('[data-avatar-photo]').evaluate(image=>({
    complete:image.complete,naturalWidth:image.naturalWidth
  }));
  assert.deepEqual(failedPhoto,{complete:true,naturalWidth:0},
    'The browser must confirm the portrait resource failed to decode.');
  // Explicitly dispatch the browser image-error event to verify the app's
  // registered error handler deterministically after the failed 404 response.
  await root.locator('[data-avatar-photo]').evaluate(image=>image.dispatchEvent(new Event('error')));
  await page.waitForFunction(()=>{
    const roots=document.querySelectorAll('[data-avatar-persona-root]');
    const current=roots[roots.length-1];
    return current?.querySelector('[data-avatar-stage]')?.getAttribute('data-avatar-state')==='error'&&
      current?.querySelector('[data-avatar-persona-description]')?.textContent==='Das Originalporträt logo.png konnte nicht geladen werden.';
  },null,{timeout:10000});
  assert.equal(await root.locator('[data-avatar-stage]').getAttribute('data-avatar-state'),'error');
  pass('Ein gescheiterter Bild-404 und sein error-Ereignis führen sichtbar in den Avatar-Fehlerzustand.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im Foto-Avatar-Ablauf.');
  console.log('HalDo personal photo avatar Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

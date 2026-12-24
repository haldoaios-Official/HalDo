import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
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
const checks=[];
const errors=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
async function expectTab(page,first,nextField,name){
  await first.focus();
  await page.keyboard.press('Tab');
  const focused=await nextField.evaluate(el=>document.activeElement===el);
  assert.ok(focused,name+': Tab muss das nächste sinnvolle Formularfeld fokussieren.');
  pass(name+': Tab-Reihenfolge ist nachvollziehbar und per Tastatur erreichbar.');
}
async function assertPersonalIdentity(scope,appId,label){
  const strip=scope.locator('[data-haldo-identity-strip][data-haldo-identity-app="'+appId+'"]').last();
  await strip.waitFor({state:'visible',timeout:10000});
  const image=strip.locator('img.hdx-app-identity-photo');
  const state=await image.evaluate(async node=>{
    await node.decode();
    const rect=node.getBoundingClientRect();
    return {app:node.dataset.avatarApp,photoId:node.dataset.personalPhotoId,path:new URL(node.currentSrc).pathname,width:rect.width,height:rect.height,alt:node.alt};
  });
  assert.equal(state.app,appId,label+': das Profilbild muss zur kanonischen App-ID gehören.');
  assert.ok(['portrait','side-profile','selfie','three-quarter-profile'].includes(state.photoId),label+': es muss eine echte freigegebene persönliche Fotoansicht sein.');
  assert.equal(state.path,'/assets/avatars/personal/haldo-'+state.photoId+'.webp',label+': die Dateiquelle muss exakt zur freigegebenen persönlichen Foto-ID passen.');
  assert.ok(state.width>=56&&state.height>=56,label+': das Profilbild muss im Arbeitsbereich deutlich sichtbar sein.');
  assert.ok(state.alt.length>0,label+': das persönliche Profilbild benötigt einen zugänglichen Alternativtext.');
  pass(label+': großes persönliches Profilbild wird aus der gemeinsamen PersonalPhotoLibrary geladen und dekodiert.');
}
async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const primary=welcome.locator('.h161-button').first();
    if(await primary.count()&&await primary.isVisible().catch(()=>false)){
      await primary.click({timeout:10000});
      await welcome.waitFor({state:'detached',timeout:10000});
    }
  }
}
async function launch(page,appId,selector){
  await page.evaluate(id=>{
    if(!window.HalDo||typeof window.HalDo.Launch!=='function')throw new Error('HalDo.Launch is not available');
    window.HalDo.Launch({id:id,n:'HalDo '+id});
  },appId);
  // The actual app dispatcher is intentionally behind the per-app welcome screen.
  // Click its real primary action so the test exercises the same user path as the UI.
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const enter=welcome.locator('.h161-button').first();
    await enter.waitFor({state:'visible',timeout:10000});
    await enter.click();
    await welcome.waitFor({state:'detached',timeout:10000});
    await page.waitForTimeout(500);
  }
  if(appId==='chat-pro'){
    const gate=page.locator('[data-chat-vault-gate]').first();
    const navigation=page.locator('[data-chat-area="navigation"]').first();
    await page.waitForFunction(()=>!!document.querySelector('[data-chat-vault-gate]')||
      !!document.querySelector('[data-chat-area="navigation"]'),null,{timeout:10000});
    if(await gate.isVisible().catch(()=>false)){
      const mode=await gate.getAttribute('data-chat-vault-mode');
      const passphrase='HalDo-Accessibility-Test-2026!';
      if(mode==='setup'||mode==='migrate'){
        await gate.locator('[data-chat-vault-pass]').fill(passphrase);
        await gate.locator('[data-chat-vault-confirm]').fill(passphrase);
        await gate.locator('[data-action="'+(mode==='migrate'?'migrate-chat-vault':'create-chat-vault')+'"]').click();
      }else if(mode==='unlock'){
        await gate.locator('[data-chat-vault-pass]').fill(passphrase);
        await gate.locator('[data-action="unlock-chat-vault"]').click();
      }else{
        throw new Error('Chat Pro vault is in an invalid test state: '+mode);
      }
    }
    // A previous Chat Pro test in this same browser page may already have unlocked
    // the in-memory vault. In that case the new window must reuse it without waiting
    // for a gate which is intentionally not rendered.
    await navigation.waitFor({state:'visible',timeout:15000});
  }
  if(appId==='emoji-pro'){
    const gate=page.locator('[data-vault-pass]').first();
    const scene=page.locator('[data-prompt]').first();
    await page.waitForFunction(()=>!!document.querySelector('[data-vault-pass]')||
      !!document.querySelector('[data-prompt]'),null,{timeout:10000});
    if(await gate.isVisible().catch(()=>false)){
      const mode=await page.evaluate(()=>window.HalDo?.EmojiPro?.getVaultStatus?.().mode||'invalid');
      assert.notEqual(mode,'invalid','Emoji Pro Max must not open an invalid vault state.');
      assert.equal(await gate.getAttribute('autocomplete'),mode==='unlock'?'current-password':'new-password',
        'Emoji vault setup and unlock must use the correct password-manager autocomplete purpose.');
      const confirmation=page.locator('[data-vault-confirm]').first();
      const passphrase='HalDo-Emoji-A11y-Test-2026!';
      if(await confirmation.count()){
        assert.equal(await confirmation.getAttribute('autocomplete'),'new-password');
        await expectTab(page,gate,confirmation,'Emoji Pro Max Tresor einrichten');
        await confirmation.fill(passphrase);
      }else{
        await expectTab(page,gate,page.locator('[data-vault-submit]').first(),'Emoji Pro Max Tresor entsperren');
      }
      await gate.fill(passphrase);
      await page.locator('[data-vault-submit]').first().click();
      await scene.waitFor({state:'visible',timeout:20000});
    }
  }
  const target=page.locator(selector).first();
  await target.waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(sel=>{
    const f=document.querySelector(sel);
    if(!f)return false;
    const win=f.closest('.window,.win-pro');
    return !!(win&&win.id);
  },selector,{timeout:10000});
  const windowId=await target.evaluate(el=>el.closest('.window,.win-pro').id);
  return page.locator('#'+windowId);
}
async function audit(win,name){
  const state=await win.evaluate(root=>{
    const fields=[...root.querySelectorAll('input,select,textarea')];
    const visible=fields.filter(field=>{
      const style=window.getComputedStyle(field);
      return field.type!=='hidden'&&!field.hidden&&!field.closest('[hidden]')&&
        !field.closest('[aria-hidden="true"]')&&style.display!=='none'&&
        style.visibility!=='hidden'&&style.visibility!=='collapse'&&field.getClientRects().length>0;
    });
    const ids=fields.map(field=>field.id);
    const describe=field=>{
      const labels=Array.from(field.labels||[]).map(label=>(label.innerText||label.textContent||'').replace(/\s+/g,' ').trim()).filter(Boolean);
      const labelledBy=(field.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent?.trim()||'').filter(Boolean);
      return labels.join(' ')||labelledBy.join(' ')||field.getAttribute('aria-label')||'';
    };
    return {
      count:fields.length,
      visibleCount:visible.length,
      missingId:fields.filter(field=>!field.id).map(field=>field.outerHTML.slice(0,160)),
      duplicates:ids.filter((id,index)=>ids.indexOf(id)!==index),
      unnamed:visible.filter(field=>!describe(field)).map(field=>field.outerHTML.slice(0,160)),
      weakNames:visible.filter(field=>/^(setting|input|select|textarea|text|checkbox|radio|file|number)(\s|$)/i.test(describe(field))).map(field=>({name:describe(field),html:field.outerHTML.slice(0,160)})),
      autocomplete:visible.map(field=>({name:describe(field),type:field.type||field.tagName.toLowerCase(),autocomplete:field.getAttribute('autocomplete')||''}))
    };
  });
  console.log(name+' form audit: '+JSON.stringify(state));
  assert.equal(state.missingId.length,0,name+': every control must have a unique ID.');
  assert.deepEqual(state.duplicates,[],name+': duplicate control IDs are not allowed.');
  assert.equal(state.unnamed.length,0,name+': visible controls need a programmatic accessible name.');
  assert.equal(state.weakNames.length,0,name+': generic fallback names are not meaningful screenreader labels.');
  pass(name+': echte geöffnete Formularfelder besitzen eindeutige IDs und aussagekräftige zugängliche Namen.');
  return state;
}
async function closeWindow(page,win){
  const id=await win.getAttribute('id');
  await page.evaluate(windowId=>window.HalDo.Win.close(windowId),id);
  await page.waitForTimeout(100);
}
async function mobileLayout(page,appId,selector,name){
  const launchSelector=appId==='email'?'[data-tab="accounts"]':
    appId==='music-studio'?'[data-tab="song"]':selector;
  const win=await launch(page,appId,launchSelector);
  if(appId==='email'){
    await win.locator('[data-tab="accounts"]').click();
    await win.locator(selector).waitFor({state:'visible',timeout:10000});
  }
  if(appId==='music-studio'){
    await win.locator('[data-tab="song"]').click();
    await win.locator(selector).waitFor({state:'visible',timeout:10000});
  }
  // The shared window manager uses a short overshoot entrance animation.
  // Measure the settled border box, not the temporary transform during entry.
  await win.evaluate(async node=>{
    const pending=node.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(pending.map(animation=>animation.finished.catch(()=>{})));
  });
  await page.waitForTimeout(20);
  const geometry=await win.evaluate(node=>{
    const r=node.getBoundingClientRect();
    const root=node.querySelector('.hdx-root,.hdp154-root,.hv158,.hemo-root,.hdms-root');
    return {
      x:r.x,right:r.right,width:r.width,
      rootClient:root?.clientWidth||0,
      rootScroll:root?.scrollWidth||0,
      viewport:document.documentElement.clientWidth
    };
  });
  console.log(name+' mobile geometry: '+JSON.stringify(geometry));
  assert.ok(geometry.x>=-1&&geometry.right<=geometry.viewport+1,name+': window must remain inside mobile viewport.');
  assert.ok(geometry.rootScroll<=geometry.rootClient+4,name+': app content must not create horizontal overflow.');
  pass(name+': 390px mobile window and app content fit the viewport.');
  await closeWindow(page,win);
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Launch&&window.HalDo.Arztbuch&&window.HalDo.EmailPro&&window.HalDo.ChatPro&&window.HalDo.PhonePro&&window.HalDo.VideoCalls&&window.HalDo.MasterSettings&&window.HalDo.LanguageVoiceStudio&&window.HalDo.EmojiPro&&window.HalDo.MusicStudio),null,{timeout:30000});
  await dismissWelcome(page);

  // Arztbuch: use the real launcher, create a synthetic vault, and inspect both states.
  const arzt=await launch(page,'arztbuch','[data-ab-unlock-form] input[name="pass"]');
  const arztAudit=await audit(arzt,'Arztbuch Neuer Tresor');
  assert.equal(await arzt.locator('[data-ab-unlock-form] input[name="pass"]').getAttribute('autocomplete'),'new-password','Creating a new vault must offer password-manager generation.');
  assert.equal(await arzt.locator('[data-ab-import-pass]').getAttribute('autocomplete'),'current-password','Restoring an existing vault must request its current passphrase.');
  assert.equal(await arzt.locator('[data-ab-unlock-form] input[name="confirm"]').getAttribute('autocomplete'),'new-password');
  assert.equal(await arzt.getByLabel(/^Passphrase \(mindestens \d+ Zeichen\)$/).count(),1,'The new-vault passphrase field must have a visible label.');
  assert.equal(await arzt.getByLabel('Passphrase wiederholen').count(),1,'The repeated passphrase field must have a visible label.');
  await expectTab(page,arzt.locator('[data-ab-unlock-form] input[name="pass"]'),arzt.locator('[data-ab-unlock-form] input[name="confirm"]'),'Arztbuch Neuer Tresor');
  assert.equal(await arzt.getByLabel('Verschlüsselte Sicherung auswählen').count(),1,'The encrypted backup file input must have a visible label.');
  assert.ok(arztAudit.visibleCount>=3,'The new-vault screen must expose its real form controls.');
  const syntheticPassphrase='HalDo-Test-Tresor-2026!';
  await arzt.locator('[data-ab-unlock-form] input[name="pass"]').fill(syntheticPassphrase);
  await arzt.locator('[data-ab-unlock-form] input[name="confirm"]').fill(syntheticPassphrase);
  await arzt.locator('[data-ab-unlock-form] button[type="submit"]').click();
  await arzt.locator('[data-ab-tab="patients"]').waitFor({state:'visible',timeout:20000});
  pass('Arztbuch: neuer Tresor wird mit synthetischer Passphrase erstellt; Passwortmanager-Token new-password ist aktiv.');

  await arzt.locator('[data-ab-tab="patients"]').click();
  await audit(arzt,'Arztbuch Patienteneintrag');
  assert.equal(await arzt.locator('[data-ab-form]').getAttribute('autocomplete'),'off','Patient records must not be autofilled with the browser owner profile.');
  assert.equal(await arzt.getByLabel('Vollständiger Name *').count(),1);
  assert.equal(await arzt.getByLabel('Geburtsdatum (optional)').count(),1);
  assert.equal(await arzt.getByLabel('Telefon (optional)').count(),1);
  assert.equal(await arzt.getByLabel('E-Mail (optional)').count(),1);
  await arzt.locator('[data-ab-form] input[name="title"]').fill('HalDo A11y Fixture Patient');
  await arzt.locator('[data-ab-form] button[type="submit"]').click();
  await arzt.getByText('HalDo A11y Fixture Patient',{exact:true}).waitFor({state:'visible',timeout:15000});
  const encryptedFixture=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_v154_arztbuch_encrypted_vault')||'null'));
  assert.equal(encryptedFixture?.algorithm,'AES-GCM-256','Patient form fixture must be stored as an AES-GCM vault.');
  assert.ok(typeof encryptedFixture?.cipher==='string'&&!encryptedFixture.cipher.includes('HalDo A11y Fixture Patient'),'Patient name must not be stored in plaintext.');
  pass('Arztbuch: Patientformular ist screenreader-beschriftet, Autofill bleibt ausgeschaltet, Testeintrag wird verschlüsselt gespeichert.');

  await arzt.locator('[data-ab-tab="overview"]').click();
  await arzt.locator('[data-ab-lock]').click();
  await arzt.locator('[data-ab-unlock-form] input[name="pass"]').waitFor({state:'visible'});
  await audit(arzt,'Arztbuch Bestehenden Tresor entsperren');
  assert.equal(await arzt.locator('[data-ab-unlock-form] input[name="pass"]').getAttribute('autocomplete'),'current-password','Unlocking an existing vault must request the current password.');
  assert.equal(await arzt.locator('[data-ab-unlock-form] input[name="confirm"]').count(),0,'An existing vault must not show a new-password confirmation field.');
  assert.equal(await arzt.locator('[data-ab-import-pass]').getAttribute('autocomplete'),'current-password');
  pass('Arztbuch: bestehender Tresor fordert current-password an; Entsperr- und Importfelder sind getrennt beschriftet.');
  await closeWindow(page,arzt);

  // E-Mail: create a local-only account profile and save a draft; never send mail.
  const email=await launch(page,'email','[data-tab="accounts"]');
  await email.locator('[data-tab="accounts"]').click();
  await email.locator('[data-acc-email]').waitFor({state:'visible',timeout:10000});
  await assertPersonalIdentity(email,'email','HalDo E-Mail Pro');
  await audit(email,'E-Mail Konten');
  assert.equal(await email.getByLabel('E-Mail-Adresse').count(),1);
  assert.equal(await email.locator('[data-acc-email]').getAttribute('autocomplete'),'email');
  assert.equal(await email.locator('[data-acc-name]').getAttribute('autocomplete'),'off');
  await expectTab(page,email.locator('[data-acc-provider]'),email.locator('[data-acc-name]'),'E-Mail Konten');
  await expectTab(page,email.locator('[data-acc-name]'),email.locator('[data-acc-email]'),'E-Mail Konten');
  await email.locator('[data-acc-name]').fill('HalDo Accessibility Fixture');
  await email.locator('[data-acc-email]').fill('a11y-fixture@example.invalid');
  await email.locator('[data-action="add-account"]').click();
  await email.getByText('a11y-fixture@example.invalid',{exact:true}).waitFor({state:'visible'});
  await email.locator('[data-tab="inbox"]').click();
  await email.locator('[data-action="compose"]').click();
  await email.locator('[data-mail-to]').waitFor({state:'visible'});
  await audit(email,'E-Mail Verfassen');
  assert.equal(await email.getByLabel('An',{exact:true}).count(),1);
  for(const field of ['[data-mail-to]','[data-mail-cc]','[data-mail-bcc]'])assert.equal(await email.locator(field).getAttribute('autocomplete'),'off','Recipient fields must not autofill the signed-in user email.');
  await email.locator('[data-mail-to]').fill('recipient@example.invalid');
  await email.locator('[data-mail-subject]').fill('HalDo Accessibility Draft');
  await email.locator('[data-mail-body]').fill('Lokaler Testentwurf – nicht versenden.');
  await email.locator('[data-action="save-draft"]').first().click();
  await email.getByText('HalDo Accessibility Draft',{exact:true}).waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>window.HalDoServices?.email?.send?true:false),false,'The fixture must not send email or require a mail backend.');
  pass('E-Mail: Konto-Profil wird lokal gespeichert und ein Testentwurf lässt sich erstellen; kein Versand wird ausgelöst.');
  await closeWindow(page,email);

  // Chat: create a private fixture conversation; Enter sends only to local storage.
  const chat=await launch(page,'chat-pro','[data-action="new-chat"]');
  await page.evaluate(()=>{window.__haldoPromptFixture=['Accessibility Test Chat','privat'];window.prompt=()=>window.__haldoPromptFixture.shift()||'';});
  await chat.locator('[data-action="new-chat"]').click();
  await chat.locator('[data-chat-input]').waitFor({state:'visible'});
  await assertPersonalIdentity(chat,'chat-pro','HalDo Chat Pro');
  await audit(chat,'Chat');
  assert.equal(await chat.getByLabel('Nachricht schreiben …').count(),1);
  assert.equal(await chat.locator('[data-chat-input]').getAttribute('autocomplete'),'off');
  const consent=chat.getByLabel(/HalDo AI darf ausgewählte Chatnachrichten sehen/);
  assert.equal(await consent.count(),1,'The AI privacy checkbox must retain its wrapping label.');
  await chat.locator('[data-chat-input]').fill('HalDo Tastaturtest');
  await chat.locator('[data-chat-input]').press('Enter');
  await chat.getByText('HalDo Tastaturtest',{exact:true}).waitFor({state:'visible'});
  await consent.check();
  assert.equal(await consent.isChecked(),true);
  await consent.uncheck();
  assert.equal(await consent.isChecked(),false);
  pass('Chat: Enter sendet eine lokale Nachricht; die Datenschutz-Freigabe bleibt mit ihrer Checkbox-Beschriftung bedienbar.');
  await closeWindow(page,chat);

  // Phone: test the actual dial field and the non-secret SIP profile form.
  const phone=await launch(page,'phone','[data-phone-number]');
  await assertPersonalIdentity(phone,'phone','HalDo Phone Pro');
  await audit(phone,'Telefon Wählfeld');
  assert.equal(await phone.getByLabel('Telefonnummer oder SIP-Adresse').count(),1);
  assert.equal(await phone.locator('[data-phone-number]').getAttribute('autocomplete'),'off','The dial field is a destination, not the user profile phone number.');
  await expectTab(page,phone.locator('[data-phone-number]'),phone.locator('[data-digit="1"]'),'Telefon Wählfeld');
  await phone.locator('[data-phone-tab="setup"]').click();
  await audit(phone,'Telefon SIP-Einrichtung');
  assert.equal(await phone.getByLabel('SIP-Server / Domain').count(),1);
  assert.equal(await phone.locator('[data-sip-server]').getAttribute('autocomplete'),'off');
  assert.equal(await phone.locator('[data-sip-user]').getAttribute('autocomplete'),'username');
  await phone.locator('[data-sip-server]').fill('sip.example.invalid');
  await phone.locator('[data-sip-user]').fill('a11y-test-user');
  await phone.locator('[data-sip-name]').fill('HalDo Testgerät');
  await phone.locator('[data-sip-save]').click();
  assert.equal(await page.evaluate(()=>window.HalDo.Store.get('master150_sip_server','')),'sip.example.invalid');
  pass('Telefon: Wählfeld und SIP-Profil sind beschriftet; nicht geheime Verbindungsdaten werden lokal gespeichert.');
  await closeWindow(page,phone);

  // Video Calls: display the same approved personal identity without requesting camera or microphone access.
  await page.evaluate(()=>window.HalDo.VideoCalls.open());
  const videoStrip=page.locator('[data-haldo-identity-strip][data-haldo-identity-app="videocall"]').last();
  await assertPersonalIdentity(page.locator('#winLayer'),'videocall','HalDo Video Calls Pro');
  const videoWindowId=await videoStrip.evaluate(node=>node.closest('.win-pro,.window')?.id||'');
  assert.ok(videoWindowId,'The video identity strip must belong to a real shared HalDo app window.');
  await page.evaluate(id=>window.HalDo.Win.close(id),videoWindowId);
  await page.waitForFunction(()=>!document.querySelector('[data-haldo-identity-app="videocall"]'),null,{timeout:10000});

  // Settings: labels are now real <label for> relations; Space changes a toggle.
  const settings=await launch(page,'settings','[data-setting]');
  await audit(settings,'Einstellungen A–Z');
  assert.equal(await settings.getByLabel('Anzeigename').count(),1);
  assert.equal(await settings.getByLabel('Profil-E-Mail').count(),1);
  assert.equal(await settings.locator('[data-setting="A.Anzeigename"]').getAttribute('autocomplete'),'name');
  assert.equal(await settings.locator('[data-setting="A.Profil-E-Mail"]').getAttribute('autocomplete'),'email');
  await expectTab(page,settings.locator('[data-setting="A.Anzeigename"]'),settings.locator('[data-setting="A.Profil-E-Mail"]'),'Einstellungen A–Z');
  const notificationGroup=settings.locator('details').filter({hasText:'B · Benachrichtigungen'});
  await notificationGroup.locator('summary').click();
  const toastToggle=settings.locator('[data-setting="B.Toast-Mitteilungen"]');
  const before=await toastToggle.isChecked();
  await toastToggle.focus();
  await page.keyboard.press('Space');
  assert.equal(await toastToggle.isChecked(),!before,'Space must toggle a focused settings checkbox.');
  await page.keyboard.press('Space');
  assert.equal(await toastToggle.isChecked(),before,'A second Space must restore the original setting.');
  assert.equal(await page.evaluate(()=>window.HalDo.Store.get('master150_settings_a_z_v1',{})['B.Toast-Mitteilungen']),before);
  pass('Einstellungen: sichtbare Feldnamen sind echte Screenreader-Labels; Schalter funktionieren per Tastatur und speichern ihren Zustand.');
  await closeWindow(page,settings);

  // Language studio: test real labels and local voice preference persistence without microphone/TTS.
  const voice=await launch(page,'language-voice','[data-hv-text]');
  await audit(voice,'Sprachstudio');
  assert.equal(await voice.getByLabel('Sprache').count(),1);
  assert.equal(await voice.getByLabel('Dein Text').count(),1);
  assert.equal(await voice.locator('[data-hv-text]').getAttribute('autocomplete'),'off');
  assert.equal(await voice.locator('[data-hv-endpoint]').getAttribute('autocomplete'),'off');
  await expectTab(page,voice.locator('[data-hv-language]'),voice.locator('[data-hv-voice]'),'Sprachstudio');
  await voice.locator('[data-hv-text]').fill('HalDo Sprachstudio Tastatur- und Formularprüfung.');
  await voice.locator('[data-hv-language]').selectOption('en-US');
  await voice.locator('[data-hv-save]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_v158_voice_settings')||'{}').language),'en-US');
  pass('Sprachstudio: Sprache/Text sind beschriftet; Sprachpräferenz wird lokal gespeichert, ohne Mikrofon oder externe Sprach-API zu starten.');
  await closeWindow(page,voice);

  // Emoji Pro Max: inspect the real encrypted-vault setup/unlock flow and every
  // visible scene-editor control for accessible names, unique IDs and keyboard order.
  const emoji=await launch(page,'emoji-pro','[data-prompt]');
  await audit(emoji,'Emoji Pro Max Szeneneditor');
  assert.equal(await emoji.getByLabel('Beschreibe dein Emoji wie in einem Chat',{exact:true}).count(),1);
  assert.equal(await emoji.getByLabel('Szene / Reihenfolge – mehrere Handlungen auswählen',{exact:true}).count(),1);
  assert.equal(await emoji.getByLabel('Getränk / Requisite',{exact:true}).count(),1);
  assert.equal(await emoji.getByLabel('Gedankenblase',{exact:true}).count(),1);
  assert.equal(await emoji.getByLabel('Person A',{exact:true}).count(),1);
  assert.equal(await emoji.getByLabel('Person B',{exact:true}).count(),1);
  assert.equal(await emoji.getByLabel('Persönliches Foto für Person A',{exact:true}).count(),1,
    'Person A portrait selector must have a distinct accessible name.');
  assert.equal(await emoji.getByLabel('Persönliches Foto für Person B',{exact:true}).count(),1,
    'Person B portrait selector must have a distinct accessible name.');
  await expectTab(page,emoji.locator('[data-person-a]'),emoji.locator('[data-photo-a]'),'Emoji Pro Max Person A portrait controls');
  await expectTab(page,emoji.locator('[data-person-b]'),emoji.locator('[data-photo-b]'),'Emoji Pro Max Person B portrait controls');
  await expectTab(page,emoji.locator('[data-prompt]'),emoji.locator('[data-action="build"]'),'Emoji Pro Max Szenenbeschreibung');
  await expectTab(page,emoji.locator('[data-action-select]'),emoji.locator('[data-drink]'),'Emoji Pro Max Handlungsreihenfolge');
  await emoji.locator('[data-prompt]').fill('HalDo Accessibility Fixture: aufeinander zulaufen und umarmen.');
  await emoji.locator('[data-action-select]').selectOption(['walk','hug']);
  pass('Emoji Pro Max: Szenenbeschreibung, Handlungsfolge und Requisiten sind programmatisch beschriftet und per Tastatur erreichbar.');
  await closeWindow(page,emoji);

  // Music Studio: audit the full Song Composer, including the text areas and
  // musical selectors, without invoking any remote generation provider.
  const music=await launch(page,'music-studio','[data-tab="song"]');
  await music.locator('[data-tab="song"]').click();
  await music.locator('[data-song-field="prompt"]').waitFor({state:'visible',timeout:10000});
  await audit(music,'Musikstudio Song Composer');
  for(const [field,label] of [
    ['prompt','Beschreibe deinen Song'],
    ['lyrics','Liedtext / Lyrics'],
    ['language','Sprache'],
    ['genre','Genre'],
    ['mood','Stimmung'],
    ['voice','Gesangsbesetzung']
  ]){
    const control=music.locator('[data-song-field="'+field+'"]');
    assert.equal(await control.count(),1,'Music Studio '+field+' must occur exactly once in the Song Composer.');
    const controlId=await control.getAttribute('id');
    assert.ok(controlId,'Music Studio '+field+' must have a stable control ID.');
    const associatedLabel=music.locator('label[for="'+controlId+'"]');
    assert.equal(await associatedLabel.count(),1,'Music Studio '+field+' must have exactly one associated label.');
    const labelText=(await associatedLabel.innerText()).replace(/\\s+/g,' ').trim();
    assert.ok(labelText.startsWith(label),'Music Studio '+field+' must begin with the expected accessible label.');
  }
  await expectTab(page,music.locator('[data-song-field="prompt"]'),music.locator('[data-song-field="lyrics"]'),'Musikstudio Song Composer Textfelder');
  await expectTab(page,music.locator('[data-song-field="language"]'),music.locator('[data-song-field="genre"]'),'Musikstudio Song Composer Auswahlfelder');
  await music.locator('[data-song-field="prompt"]').fill('HalDo Accessibility Fixture Songidee.');
  await music.locator('[data-song-field="lyrics"]').fill('HalDo Accessibility Fixture Liedtext.');
  await music.locator('[data-song-field="language"]').selectOption('de');
  pass('Musikstudio: Songidee, Lyrics, Sprache, Genre, Stimmung und die Gesangsbesetzung ist beschriftet und per Tastatur bedienbar; kein Provider wird aufgerufen.');
  await closeWindow(page,music);

  // Mobile: open each real app at 390px and inspect its measured window/content bounds.
  await page.setViewportSize({width:390,height:844});
  await mobileLayout(page,'arztbuch','[data-ab-unlock-form] input[name="pass"]','Arztbuch');
  await mobileLayout(page,'email','[data-acc-email]','E-Mail');
  await mobileLayout(page,'chat-pro','[data-action="new-chat"]','Chat');
  await mobileLayout(page,'phone','[data-phone-number]','Telefon');
  await mobileLayout(page,'settings','[data-setting]','Einstellungen');
  await mobileLayout(page,'language-voice','[data-hv-text]','Sprachstudio');
  await mobileLayout(page,'emoji-pro','[data-prompt]','Emoji Pro Max');
  await mobileLayout(page,'music-studio','[data-song-field="prompt"]','Musikstudio Song Composer');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Fehler während der acht App-Formularprüfungen.');
  console.log('HalDo Dynamic App Accessibility Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

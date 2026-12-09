import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const KEY='haldo_v154_arztbuch_encrypted_vault';
const PASS='HalDo Patient Case 2026! Strong';
const PATIENT_NAME='Synthetic Patient 001';
const CASE_NAME='Synthetic outpatient follow-up';
const PATIENT_NUMBER='HALDO-TEST-PT-001';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary'};

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
    const file=path.resolve(ROOT,'.'+routePath);
    if(file!==ROOT&&!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{return res.writeHead(404).end();}
});

let browser;
const pageErrors=[];
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Arztbuch&&typeof window.HalDo.Arztbuch.open==='function'),null,{timeout:30000});

  const welcome=page.locator('#haldo-v161-welcome .h161-button');
  if(await welcome.count()){
    await welcome.first().waitFor({state:'visible',timeout:10000});
    await welcome.first().click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  // Wait for the shared welcome API to finish booting, then close any late
  // system-start overlay before opening the dedicated Arztbuch window.
  await page.waitForFunction(() => !!(
    window.HalDo && window.HalDo.WelcomeExperience &&
    typeof window.HalDo.WelcomeExperience.close === 'function'
  ), null, {timeout:15000});
  // The global welcome is intentionally scheduled after the scripts are loaded.
  // Let that one-shot startup timer fire before closing it, otherwise a modal
  // can reopen between the close call and the actual pinned-app click.
  await page.waitForTimeout(350);
  await page.evaluate(() => window.HalDo.WelcomeExperience.close());
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:5000});

  const pinnedArztbuch=page.locator('[data-haldo-pinned-app="arztbuch"]');
  await pinnedArztbuch.waitFor({state:'visible',timeout:10000});
  assert.match(await pinnedArztbuch.innerText(),/HalDo Arztbuch Pro Max Professionell/,
    'The encrypted Arztbuch must be visible by its full name in the main sidebar');
  // The main-shell welcome may be scheduled again after the first startup
  // dismissal. Close it immediately before the real sidebar click so the
  // modal cannot intercept pointer events in slower Chromium runs.
  if(await page.locator('#haldo-v161-welcome').count()){
    await page.evaluate(()=>window.HalDo.WelcomeExperience.close());
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:5000});
  }
  await pinnedArztbuch.click();
  const appWelcome=page.locator('#haldo-v161-welcome .h161-button');
  await appWelcome.waitFor({state:'visible',timeout:10000});
  assert.match(await page.locator('#haldo-v161-welcome .h161-title').innerText(),/HalDo Arztbuch Pro Max Professionell/,
    'The Arztbuch welcome must show the full product name');
  await appWelcome.click();
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  const root=page.locator('.hdp154-root').last();
  await root.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:15000});
  // The OS startup welcome may be scheduled after the app module is ready.
  // Close it again so the real vault action is not covered by the modal overlay.
  await page.evaluate(() => window.HalDo.WelcomeExperience.close());
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:5000});
  const unlock=root.locator('[data-ab-unlock-form]');
  await unlock.locator('input[name="pass"]').fill(PASS);
  await unlock.locator('input[name="confirm"]').fill(PASS);
  await unlock.locator('button[type="submit"]').click();

  await root.locator('[data-ab-tab="patients"]').waitFor({state:'visible',timeout:20000});
  const tabs=await root.locator('[data-ab-tab]').evaluateAll(nodes=>nodes.map(node=>node.dataset.abTab));
  assert.deepEqual(tabs,['overview','patients','cases','appointments','medications','allergies','labs','vitals','care','documents','referrals','consents','vaccinations','notes']);
  // Patient creation: all values are synthetic and remain inside the encrypted browser vault.
  await root.locator('[data-ab-tab="patients"]').click();
  let form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill(PATIENT_NAME);
  await form.locator('input[name="birthDate"]').fill('1980-01-02');
  await form.locator('input[name="patientNumber"]').fill(PATIENT_NUMBER);
  await form.locator('input[name="phone"]').fill('+49 555 0100');
  await form.locator('input[name="email"]').fill('synthetic.patient@example.invalid');
  await form.locator('input[name="address"]').fill('Teststraße 1, 12345 Teststadt');
  await form.locator('input[name="insurance"]').fill('HalDo Testkasse');
  await form.locator('textarea[name="details"]').fill('Synthetic test record only; not a real patient.');
  await form.locator('button[type="submit"]').click();
  const patientCard=root.locator('.hdp154-record').filter({hasText:PATIENT_NAME});
  await patientCard.waitFor({state:'visible',timeout:15000});
  const patientText=await patientCard.innerText();
  assert.match(patientText,/1980/);
  assert.match(patientText,/HALDO-TEST-PT-001/);
  assert.match(patientText,/synthetic\.patient@example\.invalid/);
  assert.match(patientText,/HalDo Testkasse/);

  // Edit the patient master record without changing its stable record ID.
  await patientCard.locator('[data-ab-edit]').click();
  form=root.locator('[data-ab-form]');
  assert.ok(await form.getAttribute('data-edit-id'),'Patient edit must retain the original record identity.');
  assert.equal(await form.locator('input[name="title"]').inputValue(),PATIENT_NAME);
  await form.locator('input[name="insurance"]').fill('HalDo Testkasse Aktualisiert');
  await form.locator('button[type="submit"]').click();
  await patientCard.getByText('HalDo Testkasse Aktualisiert',{exact:false}).waitFor({state:'visible',timeout:15000});

  // Duplicate local patient numbers must be rejected without creating a second patient.
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic duplicate patient');
  await form.locator('input[name="patientNumber"]').fill(PATIENT_NUMBER);
  await form.locator('button[type="submit"]').click();
  await page.waitForTimeout(150);
  assert.equal(await root.locator('.hdp154-record').count(),1,
    'Duplicate local patient numbers must not create another patient record.');

  // Case creation requires and stores a reference to an existing patient.
  await root.locator('[data-ab-tab="cases"]').click();
  form=root.locator('[data-ab-form]');
  const patientId=await form.locator('select[name="patientId"] option').nth(1).getAttribute('value');
  assert.ok(patientId,'Case form must expose the existing patient as a selectable target.');
  await form.locator('input[name="title"]').fill(CASE_NAME);
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('select[name="caseType"]').selectOption('Ambulant');
  await form.locator('select[name="status"]').selectOption('In Bearbeitung');
  await form.locator('input[name="facility"]').fill('Synthetic Practice');
  await form.locator('input[name="responsible"]').fill('Test Care Coordinator');
  await form.locator('input[name="start"]').fill('2026-01-10');
  await form.locator('input[name="end"]').fill('2026-01-20');
  await form.locator('textarea[name="details"]').fill('Synthetic test case only.');
  await form.locator('button[type="submit"]').click();
  let caseCard=root.locator('.hdp154-record').filter({hasText:CASE_NAME});
  await caseCard.waitFor({state:'visible',timeout:15000});
  let caseText=await caseCard.innerText();
  assert.match(caseText,/Synthetic Patient 001/);
  assert.match(caseText,/Synthetic Practice/);
  assert.match(caseText,/Test Care Coordinator/);
  assert.match(caseText,/Ambulant/);
  assert.match(caseText,/In Bearbeitung/);

  // Invalid case dates are rejected before the encrypted data model is changed.
  await caseCard.locator('[data-ab-edit]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="start"]').fill('2026-02-01');
  await form.locator('input[name="end"]').fill('2026-01-01');
  await form.locator('button[type="submit"]').click();
  await page.waitForTimeout(150);
  assert.ok(await root.locator('[data-ab-form][data-edit-id]').count(),
    'Invalid case date order must leave the edit form open.');
  assert.equal(await root.locator('.hdp154-record').filter({hasText:CASE_NAME}).count(),1,
    'Invalid case date order must not create another case.');

  // Correct the date, update the status, and verify the link remains stable.
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="end"]').fill('2026-02-10');
  await form.locator('select[name="status"]').selectOption('Abgeschlossen');
  await form.locator('button[type="submit"]').click();
  caseCard=root.locator('.hdp154-record').filter({hasText:CASE_NAME});
  await caseCard.getByText('Abgeschlossen',{exact:false}).waitFor({state:'visible',timeout:15000});
  assert.match(await caseCard.innerText(),/Synthetic Patient 001/);

  // Documents are metadata-only, encrypted records linked to an optional synthetic patient.
  await root.locator('[data-ab-tab="documents"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic document metadata');
  await form.locator('select[name="documentType"]').selectOption('Befund');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('input[name="date"]').fill('2026-03-01');
  await form.locator('input[name="issuer"]').fill('Synthetic Clinic');
  await form.locator('input[name="reference"]').fill('DOC-TEST-001');
  await form.locator('textarea[name="details"]').fill('Synthetic metadata only; no file is stored.');
  await form.locator('button[type="submit"]').click();
  const documentCard=root.locator('.hdp154-record').filter({hasText:'Synthetic document metadata'});
  await documentCard.waitFor({state:'visible',timeout:15000});
  const documentText=await documentCard.innerText();
  assert.match(documentText,/Befund/);
  assert.match(documentText,/Synthetic Patient 001/);
  assert.match(documentText,/DOC-TEST-001/);

  // Referral notes must reference an existing patient and are not issued or transmitted by HalDo.
  await root.locator('[data-ab-tab="referrals"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic referral note');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('input[name="date"]').fill('2026-03-05');
  await form.locator('select[name="status"]').selectOption('Ausgestellt');
  await form.locator('input[name="recipient"]').fill('Synthetic Specialist Practice');
  await form.locator('input[name="referralCode"]').fill('REF-TEST-001');
  await form.locator('textarea[name="reason"]').fill('Synthetic referral reason for testing only.');
  await form.locator('textarea[name="details"]').fill('No referral was generated or sent.');
  await form.locator('button[type="submit"]').click();
  const referralCard=root.locator('.hdp154-record').filter({hasText:'Synthetic referral note'});
  await referralCard.waitFor({state:'visible',timeout:15000});
  const referralText=await referralCard.innerText();
  assert.match(referralText,/Synthetic Patient 001/);
  assert.match(referralText,/Synthetic Specialist Practice/);
  assert.match(referralText,/REF-TEST-001/);
  assert.match(referralText,/Ausgestellt/);

  // Consent records reject impossible date order and keep the form open without writing.
  await root.locator('[data-ab-tab="consents"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic consent documentation');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('textarea[name="scope"]').fill('Synthetic consent scope; no legal signature.');
  await form.locator('select[name="status"]').selectOption('Erteilt');
  await form.locator('input[name="issuer"]').fill('Synthetic Practice');
  await form.locator('input[name="date"]').fill('2026-04-01');
  await form.locator('input[name="validUntil"]').fill('2026-03-01');
  await form.locator('button[type="submit"]').click();
  await page.waitForTimeout(150);
  assert.equal(await root.locator('.hdp154-record').filter({hasText:'Synthetic consent documentation'}).count(),0,
    'An invalid consent validity period must not create an entry.');
  assert.ok(await root.locator('[data-ab-form]').count(),
    'Invalid consent date order must leave the form available for correction.');
  await form.locator('input[name="validUntil"]').fill('2026-05-01');
  await form.locator('input[name="revokedAt"]').fill('2026-04-15');
  await form.locator('button[type="submit"]').click();
  const consentCard=root.locator('.hdp154-record').filter({hasText:'Synthetic consent documentation'});
  await consentCard.waitFor({state:'visible',timeout:15000});
  const consentText=await consentCard.innerText();
  assert.match(consentText,/Synthetic Patient 001/);
  assert.match(consentText,/Erteilt/);
  assert.match(consentText,/Gültig bis/);
  assert.match(consentText,/Widerruf dokumentiert/);

  // Vaccination records document only user-supplied historical data.
  await root.locator('[data-ab-tab="vaccinations"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic vaccination record');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('input[name="date"]').fill('2026-04-10');
  await form.locator('input[name="issuer"]').fill('Synthetic Vaccination Office');
  await form.locator('input[name="lotNumber"]').fill('LOT-TEST-001');
  await form.locator('input[name="nextDue"]').fill('2027-04-10');
  await form.locator('textarea[name="details"]').fill('Synthetic test record; no schedule was generated.');
  await form.locator('button[type="submit"]').click();
  const vaccinationCard=root.locator('.hdp154-record').filter({hasText:'Synthetic vaccination record'});
  await vaccinationCard.waitFor({state:'visible',timeout:15000});
  const vaccinationText=await vaccinationCard.innerText();
  assert.match(vaccinationText,/Synthetic Patient 001/);
  assert.match(vaccinationText,/LOT-TEST-001/);
  assert.match(vaccinationText,/Folgetermin laut Eintrag/);

  // A patient referenced by any case or new medical record remains protected from deletion.
  await root.locator('[data-ab-tab="patients"]').click();
  const protectedPatient=root.locator('.hdp154-record').filter({hasText:PATIENT_NAME});
  await protectedPatient.locator('[data-ab-delete]').click();
  await page.waitForTimeout(150);
  assert.equal(await root.locator('.hdp154-record').filter({hasText:PATIENT_NAME}).count(),1,
    'Patient with linked cases, referrals and medical records must not be deleted.');

  // Verify that every new category remains encrypted at rest.
  const raw=await page.evaluate(key=>localStorage.getItem(key),KEY);
  assert.ok(raw,'Encrypted patient/case vault must be persisted.');
  for(const secret of [PATIENT_NAME,PATIENT_NUMBER,'Synthetic Practice','Test Care Coordinator','Teststraße 1','HalDo Testkasse Aktualisiert','Synthetic document metadata','DOC-TEST-001','Synthetic referral note','Synthetic Specialist Practice','REF-TEST-001','Synthetic consent documentation','Synthetic consent scope','LOT-TEST-001','Synthetic vaccination record']){
    assert.ok(!raw.includes(secret),'Sensitive patient/case content must not appear as plaintext: '+secret);
  }
  const persisted=await page.evaluate(async({key,pass})=>{
    const envelope=JSON.parse(localStorage.getItem(key));
    const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    const cryptoKey=await crypto.subtle.deriveKey(
      {name:'PBKDF2',salt:decode(envelope.salt),iterations:envelope.iterations,hash:'SHA-256'},
      material,{name:'AES-GCM',length:256},false,['decrypt']
    );
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(envelope.iv)},cryptoKey,decode(envelope.cipher));
    const data=JSON.parse(new TextDecoder().decode(plain));
    return {
      patientCount:data.patients.length,
      caseCount:data.cases.length,
      patient:data.patients[0],
      caseRecord:data.cases[0],
      documents:data.documents,
      referrals:data.referrals,
      consents:data.consents,
      vaccinations:data.vaccinations
    };
  },{key:KEY,pass:PASS});
  assert.equal(persisted.patientCount,1);
  assert.equal(persisted.caseCount,1);
  assert.equal(persisted.patient.patientNumber,PATIENT_NUMBER);
  assert.equal(persisted.patient.insurance,'HalDo Testkasse Aktualisiert');
  assert.equal(persisted.caseRecord.patientId,persisted.patient.id,
    'Case must persist the actual patient record ID, not only a copied name.');
  assert.equal(persisted.caseRecord.status,'Abgeschlossen');
  assert.equal(persisted.documents.length,1);
  assert.equal(persisted.documents[0].patientId,persisted.patient.id);
  assert.equal(persisted.referrals.length,1);
  assert.equal(persisted.referrals[0].patientId,persisted.patient.id);
  assert.equal(persisted.referrals[0].status,'Ausgestellt');
  assert.equal(persisted.consents.length,1);
  assert.equal(persisted.consents[0].validUntil,'2026-05-01');
  assert.equal(persisted.vaccinations.length,1);
  assert.equal(persisted.vaccinations[0].lotNumber,'LOT-TEST-001');

  // Delete linked records first so the test exercises the patient-reference protection.
  const deleteRecord=async(tabId,title)=>{
    await root.locator('[data-ab-tab="'+tabId+'"]').click();
    const card=root.locator('.hdp154-record').filter({hasText:title});
    await card.waitFor({state:'visible',timeout:15000});
    page.once('dialog',dialog=>dialog.accept());
    await card.locator('[data-ab-delete]').click();
    await card.waitFor({state:'detached',timeout:15000});
  };
  await deleteRecord('referrals','Synthetic referral note');
  await deleteRecord('documents','Synthetic document metadata');
  await deleteRecord('consents','Synthetic consent documentation');
  await deleteRecord('vaccinations','Synthetic vaccination record');
  // Delete in the correct order. Each deletion is confirmed and written through the encrypted store.
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-ab-tab="cases"]').click();
  caseCard=root.locator('.hdp154-record').filter({hasText:CASE_NAME});
  await caseCard.locator('[data-ab-delete]').click();
  await caseCard.waitFor({state:'detached',timeout:15000});
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-ab-tab="patients"]').click();
  const finalPatient=root.locator('.hdp154-record').filter({hasText:PATIENT_NAME});
  await finalPatient.locator('[data-ab-delete]').click();
  await finalPatient.waitFor({state:'detached',timeout:15000});

  assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));
  console.log('PASS Patient master records can be created, edited, listed and encrypted.');
  console.log('PASS Local patient numbers reject duplicates without overwriting existing records.');
  console.log('PASS Behandlungsfälle require and persist a valid patient reference.');
  console.log('PASS Invalid case date order is rejected before saving.');
  console.log('PASS Linked patients are protected against deletion until their cases are removed.');
  console.log('PASS Patient and case CRUD updates remain inside the AES-GCM encrypted vault.');
  console.log('PASS Documents, referrals, consents and vaccinations are stored, linked and encrypted with legacy-safe additive categories.');
  console.log('PASS Invalid consent date order is rejected before encrypted storage.');
  console.log('HalDo Arztbuch records expansion browser: all checks passed.');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

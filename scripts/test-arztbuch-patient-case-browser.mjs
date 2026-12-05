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
  await page.evaluate(() => window.HalDo.WelcomeExperience.close());
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:5000});

  const pinnedArztbuch=page.locator('[data-haldo-pinned-app="arztbuch"]');
  await pinnedArztbuch.waitFor({state:'visible',timeout:10000});
  assert.match(await pinnedArztbuch.innerText(),/HalDo Arztbuch Pro Max Professionell/,
    'The encrypted Arztbuch must be visible by its full name in the main sidebar');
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
  assert.deepEqual(tabs,['overview','patients','cases','appointments','medications','allergies','labs','vitals','care','notes']);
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

  // A patient referenced by a case cannot be deleted until its cases are removed/reassigned.
  await root.locator('[data-ab-tab="patients"]').click();
  const protectedPatient=root.locator('.hdp154-record').filter({hasText:PATIENT_NAME});
  await protectedPatient.locator('[data-ab-delete]').click();
  await page.waitForTimeout(150);
  assert.equal(await root.locator('.hdp154-record').filter({hasText:PATIENT_NAME}).count(),1,
    'Patient with a linked case must not be deleted.');

  // Verify the live localStorage value is only the AES-GCM envelope, then decrypt in-memory
  // solely inside the test browser to assert the stored patient/case relationship.
  const raw=await page.evaluate(key=>localStorage.getItem(key),KEY);
  assert.ok(raw,'Encrypted patient/case vault must be persisted.');
  for(const secret of [PATIENT_NAME,PATIENT_NUMBER,'Synthetic Practice','Test Care Coordinator','Teststraße 1','HalDo Testkasse Aktualisiert']){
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
      caseRecord:data.cases[0]
    };
  },{key:KEY,pass:PASS});
  assert.equal(persisted.patientCount,1);
  assert.equal(persisted.caseCount,1);
  assert.equal(persisted.patient.patientNumber,PATIENT_NUMBER);
  assert.equal(persisted.patient.insurance,'HalDo Testkasse Aktualisiert');
  assert.equal(persisted.caseRecord.patientId,persisted.patient.id,
    'Case must persist the actual patient record ID, not only a copied name.');
  assert.equal(persisted.caseRecord.status,'Abgeschlossen');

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
  console.log('HalDo Arztbuch patient/case browser: 6/6 checks passed.');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

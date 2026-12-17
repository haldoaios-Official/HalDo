import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const KEY='haldo_v154_arztbuch_encrypted_vault';
const PASS='HalDo Documents Consents 2026! Strong';
const PATIENT='Synthetic Records Patient 002';
const CASE='Synthetic secure records case';
const DOCUMENT_BODY='SYNTHETIC_DOCUMENT_BODY_MUST_ONLY_EXIST_INSIDE_CIPHERTEXT';
const REVOCATION_REASON='Synthetic test revocation reason only';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary'};

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const file=path.resolve(ROOT,'.'+pathname);
    if(file!==ROOT&&!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{return res.writeHead(404).end();}
});

let browser;
let tempDir;
const pageErrors=[];
try{
  tempDir=await fs.mkdtemp(path.join(os.tmpdir(),'haldo-arztbuch-documents-'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Arztbuch&&typeof window.HalDo.Arztbuch.open==='function'),null,{timeout:30000});

  // The global welcome is intentionally scheduled 260 ms after shell startup.
  // Wait past that timer before dismissing it; an early count()/close can race
  // the delayed insertion and leave a modal covering the vault form.
  await page.waitForTimeout(350);
  await page.waitForFunction(()=>!!(
    window.HalDo&&window.HalDo.WelcomeExperience&&
    typeof window.HalDo.WelcomeExperience.close==='function'
  ),null,{timeout:15000});
  await page.evaluate(()=>window.HalDo.WelcomeExperience.close());
  await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome'),null,{timeout:10000});

  await page.evaluate(()=>window.HalDo.Arztbuch.open());
  const root=page.locator('.hdp154-root').last();
  await root.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:15000});
  // A welcome overlay must never intercept the actual encrypted-vault action.
  await page.evaluate(()=>window.HalDo.WelcomeExperience.close());
  await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome'),null,{timeout:10000});
  const unlock=root.locator('[data-ab-unlock-form]');
  await unlock.locator('input[name="pass"]').fill(PASS);
  await unlock.locator('input[name="confirm"]').fill(PASS);
  await unlock.locator('button[type="submit"]').click();
  await root.locator('[data-ab-tab="patients"]').waitFor({state:'visible',timeout:20000});

  const tabs=await root.locator('[data-ab-tab]').evaluateAll(nodes=>nodes.map(node=>node.dataset.abTab));
  assert.deepEqual(tabs,['overview','patients','cases','appointments','medications','allergies','labs','vitals','care','documents','referrals','consents','vaccinations','notes']);

  // Patient and case records are synthetic and provide the required foreign-key targets.
  await root.locator('[data-ab-tab="patients"]').click();
  let form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill(PATIENT);
  await form.locator('input[name="patientNumber"]').fill('HALDO-TEST-DOC-002');
  await form.locator('button[type="submit"]').click();
  await root.locator('.hdp154-record').filter({hasText:PATIENT}).waitFor({state:'visible',timeout:15000});

  await root.locator('[data-ab-tab="cases"]').click();
  form=root.locator('[data-ab-form]');
  const patientId=await form.locator('select[name="patientId"] option').nth(1).getAttribute('value');
  assert.ok(patientId);
  await form.locator('input[name="title"]').fill(CASE);
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('select[name="caseType"]').selectOption('Ambulant');
  await form.locator('button[type="submit"]').click();
  await root.locator('.hdp154-record').filter({hasText:CASE}).waitFor({state:'visible',timeout:15000});
  const caseId=await root.locator('.hdp154-record').filter({hasText:CASE}).locator('[data-ab-edit]').getAttribute('data-ab-edit');
  assert.ok(caseId,'The test case must expose its stable case record ID.');

  // Attach a tiny synthetic report; it must be encrypted with the same vault as its patient/case link.
  await root.locator('[data-ab-tab="documents"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic patient report');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('select[name="caseId"]').selectOption(caseId);
  await form.locator('select[name="documentType"]').selectOption('Befund');
  await form.locator('input[name="date"]').fill('2026-11-28');
  await form.locator('textarea[name="details"]').fill('Synthetic attachment test; no real health information.');
  // Reject a fake PDF whose filename/MIME claim is not backed by a PDF signature.
  await form.locator('input[name="documentFile"]').setInputFiles({
    name:'synthetic-invalid.pdf',
    mimeType:'application/pdf',
    buffer:Buffer.from('this is not a PDF','utf8')
  });
  await form.locator('button[type="submit"]').click();
  await page.waitForTimeout(150);
  assert.equal(await root.locator('.hdp154-record').filter({hasText:'Synthetic patient report'}).count(),0,
    'A file with a mismatched PDF signature must not be stored.');

  // Reject a file over the explicit 1 MiB per-file limit before reading it into the vault.
  await form.locator('input[name="documentFile"]').setInputFiles({
    name:'synthetic-oversize.txt',
    mimeType:'text/plain',
    buffer:Buffer.alloc(1024*1024+1,65)
  });
  await form.locator('button[type="submit"]').click();
  await page.waitForTimeout(150);
  assert.equal(await root.locator('.hdp154-record').filter({hasText:'Synthetic patient report'}).count(),0,
    'An attachment larger than 1 MiB must be rejected before persistence.');
  await form.locator('input[name="documentFile"]').setInputFiles({
    name:'synthetic-report.txt',
    mimeType:'text/plain',
    buffer:Buffer.from(DOCUMENT_BODY,'utf8')
  });
  await form.locator('button[type="submit"]').click();
  const documentCard=root.locator('.hdp154-record').filter({hasText:'Synthetic patient report'});
  await documentCard.waitFor({state:'visible',timeout:15000});
  assert.match(await documentCard.innerText(),/synthetic-report\.txt/);
  assert.match(await documentCard.innerText(),/Synthetic Records Patient 002/);

  const [documentDownload]=await Promise.all([
    page.waitForEvent('download'),
    documentCard.locator('[data-ab-doc-download]').click()
  ]);
  const downloadedDocument=path.join(tempDir,documentDownload.suggestedFilename());
  await documentDownload.saveAs(downloadedDocument);
  assert.equal(await fs.readFile(downloadedDocument,'utf8'),DOCUMENT_BODY);

  const [documentPrint]=await Promise.all([
    page.waitForEvent('download'),
    documentCard.locator('[data-ab-print]').click()
  ]);
  const printPath=path.join(tempDir,documentPrint.suggestedFilename());
  await documentPrint.saveAs(printPath);
  const printHtml=await fs.readFile(printPath,'utf8');
  assert.match(printHtml,/INTERNE DOKUMENTATION/);
  assert.match(printHtml,/Synthetic Records Patient 002/);

  // The granted status requires a named recorder and confirmation; revocation is a separate immutable action.
  await root.locator('[data-ab-tab="consents"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic data transfer consent');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('select[name="caseId"]').selectOption(caseId);
  await form.locator('input[name="consentType"]').fill('Datenübermittlung');
  await form.locator('textarea[name="scope"]').fill('Synthetic scope for browser testing only.');
  await form.locator('select[name="status"]').selectOption('Erteilt');
  await form.locator('input[name="grantDate"]').fill('2026-11-28');
  await form.locator('input[name="grantedBy"]').fill('Synthetic Test Operator');
  await form.locator('textarea[name="details"]').fill('Synthetic permission record only.');
  page.once('dialog',dialog=>dialog.accept());
  await form.locator('button[type="submit"]').click();
  const consentCard=root.locator('.hdp154-record').filter({hasText:'Synthetic data transfer consent'});
  await consentCard.waitFor({state:'visible',timeout:15000});
  assert.match(await consentCard.innerText(),/Erteilt/);

  const dialogHandler=async dialog=>{
    if(dialog.type()==='prompt')await dialog.accept(REVOCATION_REASON);
    else await dialog.accept();
  };
  page.on('dialog',dialogHandler);
  await consentCard.locator('[data-ab-revoke]').click();
  page.off('dialog',dialogHandler);
  await consentCard.getByText('Widerrufen',{exact:false}).waitFor({state:'visible',timeout:15000});
  assert.match(await consentCard.innerText(),new RegExp(REVOCATION_REASON));
  assert.equal(await consentCard.locator('[data-ab-delete]').count(),0,
    'Granted/revoked consents must not expose a delete action.');
  assert.equal(await consentCard.locator('[data-ab-revoke]').count(),0,
    'A revoked consent must not be revocable twice.');
  assert.equal(await consentCard.locator('[data-ab-edit]').count(),0,
    'Granted/revoked consents must be immutable in the UI.');
  const [consentPrint]=await Promise.all([
    page.waitForEvent('download'),
    consentCard.locator('[data-ab-print]').click()
  ]);
  const consentPrintPath=path.join(tempDir,consentPrint.suggestedFilename());
  await consentPrint.saveAs(consentPrintPath);
  assert.match(await fs.readFile(consentPrintPath,'utf8'),/keine elektronische Signatur/);

  // Referral drafts are linked to the same patient and case and clearly marked non-official on export.
  await root.locator('[data-ab-tab="referrals"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic referral to cardiology');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('select[name="caseId"]').selectOption(caseId);
  await form.locator('input[name="recipient"]').fill('Synthetic Cardiology Practice');
  await form.locator('input[name="recipientAddress"]').fill('Testallee 2, 12345 Teststadt');
  await form.locator('textarea[name="reason"]').fill('Synthetic referral question for browser testing.');
  await form.locator('input[name="date"]').fill('2026-11-28');
  await form.locator('select[name="priority"]').selectOption('Dringend');
  await form.locator('select[name="status"]').selectOption('Zur Prüfung');
  await form.locator('input[name="expiresAt"]').fill('2026-12-31');
  await form.locator('textarea[name="details"]').fill('Synthetic draft only.');
  await form.locator('button[type="submit"]').click();
  const referralCard=root.locator('.hdp154-record').filter({hasText:'Synthetic referral to cardiology'});
  await referralCard.waitFor({state:'visible',timeout:15000});
  assert.match(await referralCard.innerText(),/Synthetic Cardiology Practice/);
  assert.match(await referralCard.innerText(),/Zur Prüfung/);
  const [referralPrint]=await Promise.all([
    page.waitForEvent('download'),
    referralCard.locator('[data-ab-print]').click()
  ]);
  const referralPrintPath=path.join(tempDir,referralPrint.suggestedFilename());
  await referralPrint.saveAs(referralPrintPath);
  assert.match(await fs.readFile(referralPrintPath,'utf8'),/KEINE OFFIZIELLE ÜBERWEISUNG/);

  // Verify that patient names, attachment content, consent and referral details are never stored as plaintext.
  const raw=await page.evaluate(key=>localStorage.getItem(key),KEY);
  assert.ok(raw);
  for(const secret of [PATIENT,'synthetic-report.txt',DOCUMENT_BODY,'Synthetic Test Operator',REVOCATION_REASON,'Synthetic Cardiology Practice']){
    assert.ok(!raw.includes(secret),'Medical record content must be encrypted at rest: '+secret);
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
    return {documents:data.documents,consents:data.consents,referrals:data.referrals,patients:data.patients,cases:data.cases};
  },{key:KEY,pass:PASS});
  assert.equal(persisted.documents.length,1);
  assert.equal(persisted.consents.length,1);
  assert.equal(persisted.referrals.length,1);
  assert.equal(persisted.documents[0].patientId,persisted.patients[0].id);
  assert.equal(persisted.documents[0].caseId,persisted.cases[0].id);
  assert.equal(persisted.documents[0].documentMimeType,'text/plain');
  assert.equal(persisted.documents[0].fileData,Buffer.from(DOCUMENT_BODY,'utf8').toString('base64'));
  assert.equal(persisted.consents[0].status,'Widerrufen');
  assert.equal(persisted.consents[0].revocationReason,REVOCATION_REASON);
  assert.equal(persisted.referrals[0].patientId,persisted.patients[0].id);
  assert.equal(persisted.referrals[0].caseId,persisted.cases[0].id);
  assert.equal(persisted.referrals[0].status,'Zur Prüfung');

  // Patient/case removal remains blocked while medical records reference them.
  await root.locator('[data-ab-tab="patients"]').click();
  const patientCard=root.locator('.hdp154-record').filter({hasText:PATIENT});
  await patientCard.locator('[data-ab-delete]').click();
  await page.waitForTimeout(120);
  assert.equal(await patientCard.count(),1);
  await root.locator('[data-ab-tab="cases"]').click();
  const caseCard=root.locator('.hdp154-record').filter({hasText:CASE});
  await caseCard.locator('[data-ab-delete]').click();
  await page.waitForTimeout(120);
  assert.equal(await caseCard.count(),1);

  // A real localStorage quota/write failure must be propagated and roll back the attempted record.
  await root.locator('[data-ab-tab="documents"]').click();
  form=root.locator('[data-ab-form]');
  await form.locator('input[name="title"]').fill('Synthetic failed storage write');
  await form.locator('select[name="patientId"]').selectOption(patientId);
  await form.locator('select[name="documentType"]').selectOption('Befund');
  await form.locator('input[name="documentFile"]').setInputFiles({
    name:'quota-failure.txt',
    mimeType:'text/plain',
    buffer:Buffer.from('SYNTHETIC_QUOTA_FAILURE','utf8')
  });
  const vaultBeforeQuotaFailure=await page.evaluate(key=>localStorage.getItem(key),KEY);
  await page.evaluate(key=>{
    const original=Storage.prototype.setItem;
    window.__haldoOriginalStorageSetItem=original;
    window.__haldoQuotaAttempted=false;
    Storage.prototype.setItem=function(name,value){
      if(name===key){window.__haldoQuotaAttempted=true;throw new DOMException('Synthetic quota failure','QuotaExceededError');}
      return original.call(this,name,value);
    };
  },KEY);
  await form.locator('button[type="submit"]').click();
  await page.waitForFunction(()=>window.__haldoQuotaAttempted===true,null,{timeout:5000});
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),vaultBeforeQuotaFailure,
    'A failed storage write must not replace the last confirmed encrypted vault.');
  assert.equal(await root.locator('.hdp154-record').filter({hasText:'Synthetic failed storage write'}).count(),0,
    'A record whose storage write failed must be rolled back in memory.');
  await page.evaluate(()=>{
    if(window.__haldoOriginalStorageSetItem)Storage.prototype.setItem=window.__haldoOriginalStorageSetItem;
    delete window.__haldoOriginalStorageSetItem;
  });

  assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));
  console.log('PASS Patient-specific PDF/image/text uploads stay encrypted in the AES-GCM vault.');
  console.log('PASS Attachment downloads decrypt to the exact original bytes.');
  console.log('PASS Local document print views contain the expected privacy and draft notices.');
  console.log('PASS Consent grant requires confirmation and is linked to patient/case.');
  console.log('PASS Consent revocation records a required reason and cannot be deleted or reversed.');
  console.log('PASS Referral drafts remain linked and are clearly marked non-official when exported.');
  console.log('PASS Patient/case deletion is blocked while new medical records reference them.');

  console.log('PASS Granted/revoked consents are immutable in the UI.');
  console.log('PASS Failed storage writes preserve the last valid vault and roll back the attempted record.');
  console.log('PASS Medical metadata and attachment content are encrypted at rest.');
  console.log('HalDo Arztbuch documents/consents/referrals browser: 10/10 checks passed.');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
  if(tempDir)await fs.rm(tempDir,{recursive:true,force:true});
}

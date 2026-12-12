import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const VAULT_STORAGE_KEY = 'haldo_v154_arztbuch_encrypted_vault';
const PASSPHRASE = 'HalDo Vault 2026! Strong';
const PRIVATE_TITLE = 'HalDo private note sentinel';
const PRIVATE_BODY = 'HALDO_PRIVATE_BODY_MUST_ONLY_EXIST_INSIDE_CIPHERTEXT';
const UPDATED_TITLE = 'HalDo edited private note sentinel';
const UPDATED_BODY = 'HALDO_UPDATED_PRIVATE_BODY_MUST_ONLY_EXIST_INSIDE_CIPHERTEXT';
const FAILED_TITLE = 'This record must roll back after a quota failure';

const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json',
  '.glb':'model/gltf-binary'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const routePath = pathname.startsWith('/apps/') ? '/HalDo' + pathname : pathname;
    const file = path.resolve(ROOT, '.' + routePath);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
const pageErrors = [];
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:' + address.port + '/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => !!(window.HalDo && window.HalDo.Arztbuch &&
    typeof window.HalDo.Arztbuch.open === 'function'), null, {timeout:30000});

  // Allow the intentional 260 ms global-welcome timer to fire before testing for the modal.
  await page.waitForTimeout(350);
  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.first().waitFor({state:'visible',timeout:10000});
    await welcome.first().click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  await page.waitForFunction(() => !document.querySelector('#haldo-v161-welcome'), null, {timeout:10000});

  await page.evaluate(() => window.HalDo.Arztbuch.open());
  const root = page.locator('.hdp154-root').last();
  await root.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:15000});
  const createForm = root.locator('[data-ab-unlock-form]');
  const passInput = createForm.locator('input[name="pass"]');
  assert.equal(await passInput.getAttribute('minlength'), '12',
    'New vaults must require at least 12 passphrase characters');
  await passInput.fill(PASSPHRASE);
  await createForm.locator('input[name="confirm"]').fill(PASSPHRASE);
  await createForm.locator('button[type="submit"]').click();

  await root.locator('[data-ab-tab="notes"]').waitFor({state:'visible',timeout:20000});
  const workspace = root.locator('.hdp154-workspace');
  await workspace.waitFor({state:'visible',timeout:10000});
  assert.equal(await root.locator('.hdp154-nav [data-ab-tab]').count(),14,
    'All 14 record areas must remain directly available in the left navigation rail.');
  assert.equal(await root.locator('.hdp154-workspace > .hdp154-main').count(),1,
    'The active record view must occupy the central workspace column.');
  assert.equal(await root.locator('.hdp154-context [data-ab-lock]').count(),1,
    'The right context rail must own the single lock action.');
  assert.equal(await root.locator('.hdp154-context [data-ab-export]').count(),1,
    'The right context rail must own the single encrypted export action.');
  assert.equal(await root.locator('[data-ab-lock]').count(),1,
    'The lock action must not be duplicated in the overview content.');
  const workspaceGeometry=await workspace.evaluate(element=>{
    const rect=selector=>{
      const node=element.querySelector(selector);
      if(!node)throw new Error('Missing workspace column '+selector);
      const box=node.getBoundingClientRect();
      return {left:box.left,right:box.right,width:box.width};
    };
    return {
      display:getComputedStyle(element).display,
      nav:rect('.hdp154-nav'),
      main:rect('.hdp154-main'),
      context:rect('.hdp154-context')
    };
  });
  assert.equal(workspaceGeometry.display,'grid',
    'The Arztbuch must use a real three-column workspace grid.');
  assert.ok(workspaceGeometry.nav.width>0&&workspaceGeometry.main.width>=350&&workspaceGeometry.context.width>0,
    'All three workspace columns must have usable width: '+JSON.stringify(workspaceGeometry));
  assert.ok(workspaceGeometry.nav.right<=workspaceGeometry.main.left+2,
    'Left navigation must not overlap the central medical record view: '+JSON.stringify(workspaceGeometry));
  assert.ok(workspaceGeometry.main.right<=workspaceGeometry.context.left+2,
    'The central medical record view must not overlap the right secure-context rail: '+JSON.stringify(workspaceGeometry));
  assert.equal(await root.evaluate(element=>element.classList.contains('hdp154-unlocked')),true,
    'The three-column workspace state must be explicit only after unlocking the encrypted vault.');
  const vaultRawAfterCreate = await page.evaluate(key => localStorage.getItem(key), VAULT_STORAGE_KEY);
  assert.ok(vaultRawAfterCreate, 'A newly created encrypted vault must be written to browser storage');
  const vaultAfterCreate = JSON.parse(vaultRawAfterCreate);
  assert.equal(vaultAfterCreate.algorithm, 'AES-GCM-256');
  assert.equal(vaultAfterCreate.kdf, 'PBKDF2-SHA-256');
  assert.equal(vaultAfterCreate.iterations, 210000);
  assert.equal(typeof vaultAfterCreate.cipher, 'string');

  await root.locator('[data-ab-tab="notes"]').click();
  let noteForm = root.locator('[data-ab-form]');
  await noteForm.locator('input[name="title"]').fill(PRIVATE_TITLE);
  await noteForm.locator('textarea[name="details"]').fill(PRIVATE_BODY);
  await noteForm.locator('button[type="submit"]').click();
  await root.getByText(PRIVATE_TITLE, {exact:true}).waitFor({state:'visible',timeout:15000});

  // New encrypted Vitalwerte category: date, value, unit, source and context.
  await root.locator('[data-ab-tab="vitals"]').click();
  const vitalsForm = root.locator('[data-ab-form]');
  await vitalsForm.locator('input[name="title"]').fill('Blutdruck');
  await vitalsForm.locator('input[name="result"]').fill('120/80');
  await vitalsForm.locator('input[name="unit"]').fill('mmHg');
  await vitalsForm.locator('input[name="date"]').fill('2026-12-01');
  await vitalsForm.locator('input[name="source"]').fill('Oberarmmessgerät');
  await vitalsForm.locator('input[name="reference"]').fill('Eigene Heimmessung');
  await vitalsForm.locator('textarea[name="details"]').fill('Nur dokumentierter Messwert, keine automatische Bewertung.');
  await vitalsForm.locator('button[type="submit"]').click();
  const bloodPressure = root.locator('.hdp154-record').filter({hasText:'Blutdruck'});
  await bloodPressure.waitFor({state:'visible',timeout:15000});
  const bloodPressureText = await bloodPressure.innerText();
  assert.match(bloodPressureText, /120\/80/);
  assert.match(bloodPressureText, /mmHg/);
  assert.match(bloodPressureText, /Oberarmmessgerät/);

  // New encrypted care category: goal, status, responsible person and outcome.
  await root.locator('[data-ab-tab="care"]').click();
  const careForm = root.locator('[data-ab-form]');
  await careForm.locator('input[name="title"]').fill('Morgenpflege');
  await careForm.locator('input[name="date"]').fill('2026-12-01');
  await careForm.locator('input[name="performedBy"]').fill('Pflegeperson A');
  await careForm.locator('input[name="goal"]').fill('Körperpflege unterstützen');
  await careForm.locator('select[name="status"]').selectOption('Durchgeführt');
  await careForm.locator('textarea[name="outcome"]').fill('Maßnahme durchgeführt; keine weitere Angabe.');
  await careForm.locator('textarea[name="details"]').fill('Körperpflege nach individueller Absprache dokumentiert.');
  await careForm.locator('button[type="submit"]').click();
  const careRecord = root.locator('.hdp154-record').filter({hasText:'Morgenpflege'});
  await careRecord.waitFor({state:'visible',timeout:15000});
  const careRecordText = await careRecord.innerText();
  assert.match(careRecordText, /Durchgeführt/);
  assert.match(careRecordText, /Pflegeperson A/);
  assert.match(careRecordText, /Körperpflege unterstützen/);

  const encryptedExtendedVault = await page.evaluate(key => localStorage.getItem(key), VAULT_STORAGE_KEY);
  assert.ok(encryptedExtendedVault);
  assert.ok(!encryptedExtendedVault.includes('120/80'), 'Vital data must never be stored as plaintext.');
  assert.ok(!encryptedExtendedVault.includes('Morgenpflege'), 'Care records must never be stored as plaintext.');

  await root.locator('[data-ab-tab="overview"]').click();
  await root.getByText('Vitalwerte: 1', {exact:false}).waitFor({state:'visible'});
  await root.locator('[data-ab-tab="notes"]').click();

  // Edit an existing entry, then cancel a second edit to verify no accidental write.
  await root.locator('[data-ab-edit]').first().click();
  let editForm = root.locator('[data-ab-form]');
  assert.ok(await editForm.getAttribute('data-edit-id'), 'Edit form must retain the existing record identity');
  assert.equal(await editForm.locator('input[name="title"]').inputValue(), PRIVATE_TITLE);
  assert.equal(await editForm.locator('textarea[name="details"]').inputValue(), PRIVATE_BODY);
  await editForm.locator('input[name="title"]').fill(UPDATED_TITLE);
  await editForm.locator('textarea[name="details"]').fill(UPDATED_BODY);
  await editForm.locator('button[type="submit"]').click();
  await root.getByText(UPDATED_TITLE, {exact:true}).waitFor({state:'visible',timeout:15000});
  assert.equal(await root.getByText(PRIVATE_TITLE, {exact:true}).count(), 0);
  assert.equal(await root.getByText(UPDATED_BODY, {exact:true}).count(), 1);

  await root.locator('[data-ab-edit]').first().click();
  editForm = root.locator('[data-ab-form]');
  await editForm.locator('input[name="title"]').fill('Discard this unsaved edit');
  await editForm.locator('[data-ab-cancel-edit]').click();
  await root.getByText(UPDATED_TITLE, {exact:true}).waitFor({state:'visible',timeout:10000});
  assert.equal(await root.getByText('Discard this unsaved edit', {exact:true}).count(), 0);

  let vaultRaw = await page.evaluate(key => localStorage.getItem(key), VAULT_STORAGE_KEY);
  assert.ok(vaultRaw);
  assert.ok(!vaultRaw.includes(PRIVATE_TITLE), 'Original vault title must not be stored in plaintext');
  assert.ok(!vaultRaw.includes(PRIVATE_BODY), 'Original vault body must not be stored in plaintext');
  assert.ok(!vaultRaw.includes(UPDATED_TITLE), 'Edited vault title must not be stored in plaintext');
  assert.ok(!vaultRaw.includes(UPDATED_BODY), 'Edited vault body must not be stored in plaintext');
  const savedVault = JSON.parse(vaultRaw);
  assert.ok(savedVault.cipher.length > 0);

  // Simulate a full browser storage quota. The last confirmed encrypted vault must survive,
  // and the uncommitted record must be removed from the visible in-memory list.
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoOriginalSetItem = original;
    Storage.prototype.setItem = function(storageKey, value) {
      if (storageKey === key) throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, VAULT_STORAGE_KEY);

  noteForm = root.locator('[data-ab-form]');
  await noteForm.locator('input[name="title"]').fill(FAILED_TITLE);
  await noteForm.locator('textarea[name="details"]').fill('This data must not be retained after a failed write.');
  await noteForm.locator('button[type="submit"]').click();
  await page.waitForFunction(() => {
    const input = document.querySelector('.hdp154-root [data-ab-form] input[name="title"]');
    return input && input.value === '';
  }, null, {timeout:10000});
  await page.evaluate(() => {
    if (window.__haldoOriginalSetItem) Storage.prototype.setItem = window.__haldoOriginalSetItem;
  });
  assert.equal(await root.getByText(FAILED_TITLE, {exact:true}).count(), 0,
    'An entry must be rolled back after a failed encrypted write');
  const vaultAfterFailedWrite = await page.evaluate(key => localStorage.getItem(key), VAULT_STORAGE_KEY);
  assert.equal(vaultAfterFailedWrite, vaultRaw,
    'The last confirmed encrypted vault must remain unchanged after a quota failure');

  await root.locator('[data-ab-tab="overview"]').click();
  await page.setViewportSize({width:390,height:844});
  const mobileLayout=await workspace.evaluate(element=>{
    const rect=selector=>element.querySelector(selector).getBoundingClientRect();
    const nav=rect('.hdp154-nav'),main=rect('.hdp154-main'),context=rect('.hdp154-context');
    return {
      breakpoint:window.matchMedia('(max-width:520px)').matches,
      navTop:nav.top,mainTop:main.top,contextTop:context.top,
      rootOverflow:getComputedStyle(element.parentElement).overflow,
      mainWidth:main.width
    };
  });
  assert.equal(mobileLayout.breakpoint,true,'The 390px viewport must activate the compact Arztbuch layout.');
  assert.ok(mobileLayout.navTop<mobileLayout.mainTop&&mobileLayout.mainTop<mobileLayout.contextTop,
    'On mobile the navigation, active record and vault actions must stack without overlap: '+JSON.stringify(mobileLayout));
  assert.ok(mobileLayout.mainWidth>=250,'The mobile record view must retain a usable width: '+JSON.stringify(mobileLayout));
  await page.setViewportSize({width:1440,height:1000});
  await root.locator('[data-ab-lock]').click();
  await root.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:10000});

  // Restore a previously exported encrypted backup and reject a malformed one
  // without changing the last confirmed encrypted vault.
  page.once('dialog', dialog => dialog.accept());
  await root.locator('[data-ab-import-pass]').fill(PASSPHRASE);
  await root.locator('[data-ab-import]').setInputFiles({
    name:'haldo-arztbuch-backup.json',
    mimeType:'application/json',
    buffer:Buffer.from(vaultRaw)
  });
  await root.getByText('Verschlüsselte Sicherung übernommen. Entsperre sie mit der ursprünglichen Passphrase.',
    {exact:true}).waitFor({state:'visible',timeout:10000});
  assert.equal(await page.evaluate(key => localStorage.getItem(key), VAULT_STORAGE_KEY), vaultRaw,
    'Restoring a valid backup must store the encrypted envelope unchanged');

  const invalidBackup = JSON.parse(vaultRaw);
  invalidBackup.iterations = 1;
  await root.locator('[data-ab-import]').setInputFiles({
    name:'invalid-arztbuch-backup.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(invalidBackup))
  });
  await root.getByText(/Sicherung ungültig oder beschädigt:/).waitFor({state:'visible',timeout:10000});
  assert.equal(await page.evaluate(key => localStorage.getItem(key), VAULT_STORAGE_KEY), vaultRaw,
    'A malformed backup must not overwrite the current encrypted vault');

  // Wrong passphrases must never unlock the vault.
  let unlockForm = root.locator('[data-ab-unlock-form]');
  await unlockForm.locator('input[name="pass"]').fill('Wrong password for HalDo');
  await unlockForm.locator('button[type="submit"]').click();
  await root.getByText('Passphrase falsch, Daten beschädigt oder gespeicherter Datensatz ungültig.',
    {exact:true}).waitFor({state:'visible',timeout:15000});
  assert.equal(await root.locator('[data-ab-tab]').count(), 0);

  // Reject unsupported or tampered vault metadata before attempting PBKDF2/decryption.
  await page.evaluate(key => {
    const stored = JSON.parse(localStorage.getItem(key));
    stored.iterations = 1;
    localStorage.setItem(key, JSON.stringify(stored));
  }, VAULT_STORAGE_KEY);
  unlockForm = root.locator('[data-ab-unlock-form]');
  await unlockForm.locator('input[name="pass"]').fill(PASSPHRASE);
  await unlockForm.locator('button[type="submit"]').click();
  await root.getByText(/Tresorformat ungültig:/).waitFor({state:'visible',timeout:10000});
  await page.evaluate(({key,raw}) => localStorage.setItem(key, raw), {key:VAULT_STORAGE_KEY,raw:vaultRaw});

  // Re-open with the correct passphrase and make sure existing encrypted content is intact.
  unlockForm = root.locator('[data-ab-unlock-form]');
  await unlockForm.locator('input[name="pass"]').fill(PASSPHRASE);
  await unlockForm.locator('button[type="submit"]').click();
  await root.locator('[data-ab-tab="notes"]').waitFor({state:'visible',timeout:15000});
  await root.locator('[data-ab-tab="notes"]').click();
  await root.getByText(UPDATED_TITLE, {exact:true}).waitFor({state:'visible',timeout:10000});
  assert.equal(await root.getByText(PRIVATE_TITLE, {exact:true}).count(), 0);
  assert.equal(await root.getByText(FAILED_TITLE, {exact:true}).count(), 0);

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  console.log('PASS New Arztbuch vault enforces the stronger passphrase length.');
  console.log('PASS Health journal fields remain encrypted at rest.');
  console.log('PASS A failed storage write does not replace the last valid vault or keep an unsaved entry.');
  console.log('PASS Wrong passphrases and invalid vault metadata are rejected.');
  console.log('PASS Valid encrypted backups restore, while malformed backups leave the current vault intact.');
  console.log('PASS Existing records can be edited and cancelled without losing their identity.');
  console.log('PASS Edited records remain encrypted and readable after a lock/unlock cycle.');
  console.log('HalDo Arztbuch encrypted-vault browser test: 7/7 groups passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

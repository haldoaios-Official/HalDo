import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const KEY='haldo_v154_arztbuch_encrypted_vault';
const PASS='HalDo Vault 2026! Strong';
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
const failures=[];
async function openHalDo(page,port){
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Arztbuch&&typeof window.HalDo.Arztbuch.open==='function'),null,{timeout:30000});
  // Wait for the delayed global welcome explicitly; do not race the 260 ms boot timer.
  const welcome=page.locator('#haldo-v161-welcome .h161-button');
  await welcome.waitFor({state:'visible',timeout:5000});
  await welcome.click();
  await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
}

async function createVault(page){
  await page.evaluate(()=>window.HalDo.Arztbuch.open());
  const root=page.locator('.hdp154-root').last();
  await root.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:15000});
  const form=root.locator('[data-ab-unlock-form]');
  await form.locator('input[name="pass"]').fill(PASS);
  await form.locator('input[name="confirm"]').fill(PASS);
  await form.locator('button[type="submit"]').click();
  await root.locator('[data-ab-tab="notes"]').waitFor({state:'visible',timeout:15000});
  await root.locator('[data-ab-tab="notes"]').click();
  const note=root.locator('[data-ab-form]');
  await note.locator('input[name="title"]').fill('Edge case sentinel note');
  await note.locator('textarea[name="details"]').fill('Synthetic test content only');
  await note.locator('button[type="submit"]').click();
  await root.getByText('Edge case sentinel note',{exact:true}).waitFor({state:'visible',timeout:10000});
  return root;
}

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});

  // Case 1: a syntactically valid envelope with tampered AES-GCM ciphertext must not replace the vault.
  {
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    const pageErrors=[];
    page.on('pageerror',e=>pageErrors.push(e.message));
    await openHalDo(page,port);
    const root=await createVault(page);
    const original=await page.evaluate(key=>localStorage.getItem(key),KEY);
    const tampered=JSON.parse(original);
    tampered.cipher=(tampered.cipher[0]==='A'?'B':'A')+tampered.cipher.slice(1);
    await root.locator('[data-ab-tab="overview"]').click();
    await root.locator('[data-ab-lock]').click();
    await root.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:10000});
    await root.locator('[data-ab-import-pass]').fill(PASS);
    await root.locator('[data-ab-import]').setInputFiles({name:'tampered-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(tampered))});
    await page.waitForTimeout(700);
    const current=await page.evaluate(key=>localStorage.getItem(key),KEY);
    const rejected=await root.getByText(/Sicherung ungültig oder beschädigt:|Passphrase falsch|Authentifizierung fehlgeschlagen/i).count();
    if(current!==original)failures.push('Tampered AES-GCM backup replaced the existing encrypted vault.');
    if(!rejected)failures.push('Tampered AES-GCM backup was not rejected with a visible error.');
    if(pageErrors.length)failures.push('Browser page errors in import case: '+pageErrors.join(' | '));
    await page.close();
  }

  // Case 2: repeated launches must focus the existing Arztbuch window, not create a second shared-state instance.
  {
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    await openHalDo(page,port);
    const root=await createVault(page);
    const originalVault=await page.evaluate(key=>localStorage.getItem(key),KEY);
    const internalStoreKey=KEY.replace(/^haldo_/,'');
    await page.evaluate(key=>{
      const original=window.HalDo.Store.set;
      window.__originalStoreSet=original;
      window.HalDo.Store.set=function(storageKey,value){
        if(storageKey===key)throw new Error('Simulated quota failure');
        return original.call(this,storageKey,value);
      };
    },internalStoreKey);
    await root.locator('[data-ab-edit]').first().click();
    const editForm=root.locator('[data-ab-form]');
    await editForm.locator('input[name="title"]').fill('Failed edit rollback sentinel');
    await editForm.locator('button[type="submit"]').click();
    await page.waitForFunction(()=>{
      const form=document.querySelector('.hdp154-root [data-ab-form]');
      return form&&!form.hasAttribute('data-edit-id')&&form.querySelector('input[name="title"]')?.value==='';
    },null,{timeout:10000});
    await page.evaluate(()=>{
      if(window.__originalStoreSet)window.HalDo.Store.set=window.__originalStoreSet;
      delete window.__originalStoreSet;
    });
    if(await root.getByText('Failed edit rollback sentinel',{exact:true}).count())failures.push('Failed edit was not rolled back in the visible record list.');
    if(await root.getByText('Edge case sentinel note',{exact:true}).count()!==1)failures.push('Original record was not preserved after a failed edit.');
    if(await page.evaluate(key=>localStorage.getItem(key),KEY)!==originalVault)failures.push('Failed edit changed the last confirmed encrypted vault.');

    await page.evaluate(()=>{
      const target=document.querySelector('.hdp154-root');
      window.__arztbuchTestMutations=0;
      window.__arztbuchTestObserver=new MutationObserver(records=>{window.__arztbuchTestMutations+=records.length;});
      window.__arztbuchTestObserver.observe(target,{childList:true});
    });
    await page.evaluate(key=>{
      const original=window.HalDo.Store.set;
      window.__originalStoreSet=original;
      window.HalDo.Store.set=function(storageKey,value){
        if(storageKey===key)throw new Error('Simulated quota failure');
        return original.call(this,storageKey,value);
      };
    },internalStoreKey);
    page.once('dialog',dialog=>dialog.accept());
    await root.locator('.hdp154-record').filter({hasText:'Edge case sentinel note'}).locator('[data-ab-delete]').click();
    await page.waitForFunction(()=>window.__arztbuchTestMutations>0,null,{timeout:10000});
    await root.getByText('Edge case sentinel note',{exact:true}).waitFor({state:'visible',timeout:10000});
    await page.evaluate(()=>{
      if(window.__originalStoreSet)window.HalDo.Store.set=window.__originalStoreSet;
      if(window.__arztbuchTestObserver)window.__arztbuchTestObserver.disconnect();
      delete window.__originalStoreSet;
      delete window.__arztbuchTestObserver;
      delete window.__arztbuchTestMutations;
    });
    if(await root.getByText('Edge case sentinel note',{exact:true}).count()!==1)failures.push('Failed delete did not restore the original visible record.');
    if(await page.evaluate(key=>localStorage.getItem(key),KEY)!==originalVault)failures.push('Failed delete changed the last confirmed encrypted vault.');

    await page.evaluate(()=>window.HalDo.Arztbuch.open());
    await page.waitForTimeout(150);
    const count=await page.locator('.hdp154-root').count();
    if(count!==1)failures.push('Repeated Arztbuch launch created '+count+' roots; expected one focused singleton window.');

    // Closing a window while File.text() is pending must abort import before any write.
    const activeRoot=page.locator('.hdp154-root').last();
    await activeRoot.locator('[data-ab-tab="overview"]').click();
    await activeRoot.locator('[data-ab-lock]').click();
    await activeRoot.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:10000});
    const vaultBeforeCancelledImport=await page.evaluate(key=>localStorage.getItem(key),KEY);
    await activeRoot.locator('[data-ab-import-pass]').fill(PASS);
    await page.evaluate(()=>{
      window.__originalFileText=File.prototype.text;
      window.__pendingFileRead=false;
      window.__resolvePendingFileText=null;
      File.prototype.text=function(){
        window.__pendingFileRead=true;
        return new Promise(resolve=>{window.__resolvePendingFileText=resolve;});
      };
    });
    await activeRoot.locator('[data-ab-import]').setInputFiles({
      name:'pending-arztbuch-backup.json',
      mimeType:'application/json',
      buffer:Buffer.from(vaultBeforeCancelledImport)
    });
    await page.waitForFunction(()=>window.__pendingFileRead===true,null,{timeout:10000});
    const windowId=await activeRoot.evaluate(element=>element.closest('.win-pro,.window,.window-pro')?.id||'');
    assert.ok(windowId,'The active Arztbuch must belong to a closable HalDo window.');
    await page.evaluate(id=>window.HalDo.Win.close(id),windowId);
    await activeRoot.waitFor({state:'detached',timeout:5000});
    await page.evaluate(raw=>{
      const resolve=window.__resolvePendingFileText;
      File.prototype.text=window.__originalFileText;
      delete window.__originalFileText;
      delete window.__pendingFileRead;
      delete window.__resolvePendingFileText;
      if(resolve)resolve(raw);
    },vaultBeforeCancelledImport);
    await page.waitForTimeout(100);
    if(await page.evaluate(key=>localStorage.getItem(key),KEY)!==vaultBeforeCancelledImport){
      failures.push('Closing the Arztbuch window during backup file reading changed the existing encrypted vault.');
    }
    await page.close();
  }

  assert.deepEqual(failures,[],failures.join('\n'));
  console.log('PASS Tampered AES-GCM backups are authenticated before replacement.');
  console.log('PASS Failed edits and deletes restore the previous record and confirmed ciphertext.');
  console.log('PASS Repeated Arztbuch launches reuse one window and one coherent session.');
  console.log('PASS Closing the Arztbuch window during backup file reading leaves the existing vault unchanged.');
  console.log('HalDo Arztbuch security edge-case browser tests: 4/4 passed.');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

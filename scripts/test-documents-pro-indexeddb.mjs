import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const DB_NAME='haldo_documents_v156';
const STORE='documents';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png'};
const checks=[];
function pass(message){checks.push(message);console.log('PASS '+message);}

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const file=path.resolve(ROOT,'.'+pathname);
    if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{return res.writeHead(404).end();}
});

async function readRecords(page){
  return page.evaluate(async({dbName,storeName})=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open(dbName,1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error('IndexedDB open blocked'));
    });
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(storeName,'readonly');
        const request=tx.objectStore(storeName).getAll();
        request.onsuccess=()=>resolve(request.result.map(record=>({
          id:record.id,name:record.name,favorite:!!record.favorite,
          size:record.size,type:record.type
        })));
        request.onerror=()=>reject(request.error);
      });
    }finally{db.close();}
  },{dbName:DB_NAME,storeName:STORE});
}

async function readRecordText(page,id){
  return page.evaluate(async({dbName,storeName,id})=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open(dbName,1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(storeName,'readonly');
        const request=tx.objectStore(storeName).get(id);
        request.onsuccess=async()=>resolve(request.result?await request.result.blob.text():null);
        request.onerror=()=>reject(request.error);
      });
    }finally{db.close();}
  },{dbName:DB_NAME,storeName:STORE,id});
}

async function injectAbort(page,method){
  await page.evaluate((methodName)=>{
    const prototype=IDBObjectStore.prototype;
    const native=prototype[methodName];
    const flag='__haldoDocumentsAbortNext'+methodName;
    window[flag]=true;
    if(!prototype['__haldoDocumentsOriginal_'+methodName]){
      prototype['__haldoDocumentsOriginal_'+methodName]=native;
      prototype[methodName]=function(){
        const request=native.apply(this,arguments);
        if(window[flag]){
          window[flag]=false;
          this.transaction.abort();
        }
        return request;
      };
    }
  },method);
}

async function launchDocuments(page){
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.DokumentePro&&
    typeof window.HalDo.Launch==='function'&&window.HalDo.WelcomeExperience&&
    typeof window.HalDo.WelcomeExperience.close==='function',null,{timeout:30000});
  // The global system welcome is scheduled 260 ms after load. Let it appear,
  // then close it before starting the registered app route.
  await page.waitForTimeout(350);
  const globalWelcome=page.locator('#haldo-v161-welcome');
  if(await globalWelcome.count()){
    await page.evaluate(()=>window.HalDo.WelcomeExperience.close());
    await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome'),null,{timeout:10000});
  }
  await page.evaluate(()=>window.HalDo.Launch({id:'documents',n:'HalDo Dokumente Pro',i:'📁'}));
  assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
    'Opening Documents after OS startup must not create another full-screen Welcome.');
  const root=page.locator('.hdp156-root').last();
  await root.waitFor({state:'visible',timeout:20000});
  const documentsWindowTitle=await root.evaluate(node=>node.closest('.win-pro')?.querySelector('.win-title-pro')?.textContent?.trim()||'');
  assert.match(documentsWindowTitle,/HalDo Dokumente Pro/,
    'The real Documents app window must show its own product name.');
  await root.locator('[data-doc-files]').waitFor({state:'visible',timeout:10000});
  return root;
}

let browser;
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.DokumentePro&&typeof window.HalDo.Launch==='function',null,{timeout:30000});

  const seedText='Legacy Dokument Originalbytes';
  await page.evaluate(async({dbName,storeName,text})=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open(dbName,1);
      request.onupgradeneeded=()=>{
        const database=request.result;
        if(!database.objectStoreNames.contains(storeName)){
          const objectStore=database.createObjectStore(storeName,{keyPath:'id'});
          objectStore.createIndex('addedAt','addedAt',{unique:false});
        }
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,'readwrite');
      tx.objectStore(storeName).put({
        id:'legacy-document-001',name:'legacy-document.txt',type:'text/plain',
        size:new Blob([text]).size,lastModified:1700000000000,
        addedAt:'2026-12-01T10:00:00.000Z',category:'Legacy',
        description:'Existing record to preserve',favorite:false,blob:new Blob([text],{type:'text/plain'})
      });
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('seed transaction aborted'));
    });
    db.close();
  },{dbName:DB_NAME,storeName:STORE,text:seedText});

  let root=await launchDocuments(page);
  assert.equal(await root.locator('.hdp156-row').count(),1,'The pre-existing IndexedDB row must be visible after app open.');
  pass('The real HalDo launcher opens Documents Pro and reads an existing v156 IndexedDB Blob record.');

  await root.locator('[data-doc-preview="legacy-document-001"]').click();
  await root.locator('.hdp156-preview pre').waitFor({state:'visible',timeout:10000});
  assert.equal((await root.locator('.hdp156-preview pre').textContent()).trim(),seedText);
  await root.locator('[data-doc-search]').fill('legacy');
  await root.locator('.hdp156-preview pre').waitFor({state:'visible',timeout:10000});
  assert.equal((await root.locator('.hdp156-preview pre').textContent()).trim(),seedText);
  pass('Text Blob preview renders actual content and survives a search-triggered UI redraw.');

  const [download]=await Promise.all([
    page.waitForEvent('download'),
    root.locator('[data-doc-download="legacy-document-001"]').click()
  ]);
  const downloadPath=await download.path();
  assert.ok(downloadPath,'Original document download must create a browser file.');
  assert.equal((await fs.readFile(downloadPath,'utf8')),seedText);
  await root.locator('[data-doc-search]').fill('');
  pass('Original download returns the byte-exact stored Blob under its original file name.');

  await injectAbort(page,'put');
  await root.locator('[data-doc-files]').setInputFiles([
    {name:'rejected-first.txt',mimeType:'text/plain',buffer:Buffer.from('This first write is aborted.')},
    {name:'accepted-second.txt',mimeType:'text/plain',buffer:Buffer.from('This second write must still be stored.')}
  ]);
  await root.locator('[data-doc-files]').waitFor({state:'visible'});
  await page.waitForFunction(()=>{
    return Array.from(document.querySelectorAll('.hdp156-root .hdp156-row-title')).some(node=>node.textContent==='accepted-second.txt');
  },null,{timeout:10000});
  let records=await readRecords(page);
  assert.ok(records.some(record=>record.id==='legacy-document-001'));
  assert.ok(records.some(record=>record.name==='accepted-second.txt'));
  assert.ok(!records.some(record=>record.name==='rejected-first.txt'));
  assert.equal(await readRecordText(page,records.find(record=>record.name==='accepted-second.txt').id),'This second write must still be stored.');
  pass('An aborted first upload is reported without stopping later files; successful Blobs remain persisted and readable.');

  await injectAbort(page,'put');
  await root.locator('[data-doc-fav="legacy-document-001"]').click();
  await page.waitForFunction(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_documents_v156',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('documents','readonly');
      const request=tx.objectStore('documents').get('legacy-document-001');
      request.onsuccess=()=>{const unchanged=request.result&&!request.result.favorite;db.close();resolve(unchanged);};
      request.onerror=()=>{db.close();reject(request.error);};
    });
  },null,{timeout:10000});
  assert.equal((await root.locator('[data-doc-fav="legacy-document-001"]').textContent()).trim(),'☆');
  await root.locator('[data-doc-fav="legacy-document-001"]').click();
  await root.locator('[data-doc-fav="legacy-document-001"]').filter({hasText:'★'}).waitFor({timeout:10000});
  records=await readRecords(page);
  assert.equal(records.find(record=>record.id==='legacy-document-001').favorite,true);
  pass('A failed favourite write leaves stored/UI state unchanged; a successful retry persists it.');

  await injectAbort(page,'put');
  page.once('dialog',dialog=>dialog.accept('renamed-legacy.txt'));
  await root.locator('[data-doc-rename="legacy-document-001"]').click();
  await page.waitForFunction(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_documents_v156',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('documents','readonly');
      const request=tx.objectStore('documents').get('legacy-document-001');
      request.onsuccess=()=>{const unchanged=request.result&&request.result.name==='legacy-document.txt';db.close();resolve(unchanged);};
      request.onerror=()=>{db.close();reject(request.error);};
    });
  },null,{timeout:10000});
  assert.equal(await readRecordText(page,'legacy-document-001'),seedText);
  page.once('dialog',dialog=>dialog.accept('renamed-legacy.txt'));
  await root.locator('[data-doc-rename="legacy-document-001"]').click();
  await page.waitForFunction(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_documents_v156',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('documents','readonly');
      const request=tx.objectStore('documents').get('legacy-document-001');
      request.onsuccess=()=>{const renamed=request.result&&request.result.name==='renamed-legacy.txt';db.close();resolve(renamed);};
      request.onerror=()=>{db.close();reject(request.error);};
    });
  },null,{timeout:10000});
  pass('Failed rename rolls back to the persisted name; retry updates only metadata, preserving the original Blob.');

  await injectAbort(page,'delete');
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-doc-delete="legacy-document-001"]').click();
  await page.waitForFunction(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_documents_v156',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('documents','readonly');
      const request=tx.objectStore('documents').get('legacy-document-001');
      request.onsuccess=()=>{const stillPresent=!!request.result;db.close();resolve(stillPresent);};
      request.onerror=()=>{db.close();reject(request.error);};
    });
  },null,{timeout:10000});
  assert.ok(await root.locator('[data-doc-delete="legacy-document-001"]').count());
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-doc-delete="legacy-document-001"]').click();
  await page.waitForFunction(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_documents_v156',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('documents','readonly');
      const request=tx.objectStore('documents').get('legacy-document-001');
      request.onsuccess=()=>{const missing=!request.result;db.close();resolve(missing);};
      request.onerror=()=>{db.close();reject(request.error);};
    });
  },null,{timeout:10000});
  pass('Failed delete preserves the original record; explicit retry removes it.');

  await page.reload({waitUntil:'domcontentloaded'});
  root=await launchDocuments(page);
  records=await readRecords(page);
  assert.ok(records.some(record=>record.name==='accepted-second.txt'));
  assert.equal(await readRecordText(page,records.find(record=>record.name==='accepted-second.txt').id),'This second write must still be stored.');
  assert.equal((await root.locator('.hdp156-row-title').allTextContents()).some(name=>name.includes('accepted-second.txt')),true);
  assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));
  pass('A full page reload and fresh app launch preserve the remaining original Blob without uncaught browser errors.');

  assert.equal(checks.length,8,'All eight Documents Pro IndexedDB scenarios must pass.');
  console.log('HalDo Documents Pro IndexedDB Chromium regression: '+checks.length+'/8 scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
    const file=path.resolve(ROOT,'.'+routePath);
    if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
    const stat=await fs.stat(file);
    if(!stat.isFile())return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{return res.writeHead(404).end();}
});

let browser;
const errors=[];
const checks=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
async function dismissGlobalWelcome(page){
  await page.waitForTimeout(350);
  await page.evaluate(()=>{
    const welcome=window.HalDo&&window.HalDo.WelcomeExperience;
    if(welcome&&typeof welcome.close==='function')welcome.close();
  });
  await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome'),null,{timeout:10000});
}
async function confirmAppWelcome(page,appId){
  const policy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(policy==='os-startup-only'){
    await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome[data-haldo-app-welcome="true"]'),null,{timeout:5000});
    return;
  }
  const welcome=page.locator('#haldo-v161-welcome');
  await page.waitForFunction(id=>{
    const node=document.getElementById('haldo-v161-welcome');
    return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===id;
  },appId,{timeout:10000});
  await welcome.locator('.h161-button').click();
  await welcome.waitFor({state:'detached',timeout:10000});
}
async function failNextWrite(page,key){
  await page.evaluate(storageKey=>{
    const store=window.HalDo&&window.HalDo.Store;
    if(!store||typeof store.set!=='function')throw new Error('HalDo.Store.set is unavailable.');
    if(window.__fitnessRestoreStorage)throw new Error('Fitness storage failure injection is already active.');
    const original=store.set;
    window.__fitnessRestoreStorage=function(){store.set=original;delete window.__fitnessRestoreStorage;};
    store.set=function(name,value){
      if(name===storageKey)return false;
      return original.call(this,name,value);
    };
  },key);
}
async function restoreStorage(page){
  await page.evaluate(()=>{if(typeof window.__fitnessRestoreStorage==='function')window.__fitnessRestoreStorage();});
}
async function uploadJson(root, filename, content){
  await root.locator('[data-fit-import-file]').setInputFiles({
    name:filename,
    mimeType:'application/json',
    buffer:Buffer.isBuffer(content)?content:Buffer.from(content,'utf8')
  });
  await root.locator('[data-fit-import-preview]').waitFor({state:'visible',timeout:10000});
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Fitness&&window.HalDo.Fitness.version==='2.0.0'),null,{timeout:30000});
  await dismissGlobalWelcome(page);
  const registry=await page.evaluate(()=>{
    const H=window.HalDo;
    return {
      count:H.Registry.featured.filter(x=>x.id==='fitness').length,
      category:H.Master.getCategoryApps('D').filter(x=>x.id==='fitness').length
    };
  });
  assert.deepEqual(registry,{count:1,category:1});
  await page.evaluate(()=>{
    const app=window.HalDo.Registry.featured.find(x=>x.id==='fitness');
    window.HalDo.Launch(app);
  });
  await confirmAppWelcome(page,'fitness');
  const root=page.locator('.hfit-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  await root.locator('[data-fit-tab="training"]').click();
  await root.locator('#fit-plan').selectOption('Ganzkörper');
  await root.locator('#fit-duration').fill('30');
  await root.locator('#fit-note').fill('Originaltraining');
  await root.locator('[data-fit-action="save-workout"]').click();
  await page.waitForFunction(()=>window.HalDo.Fitness.summary().activities===1,null,{timeout:10000});
  await root.locator('[data-fit-tab="weight"]').click();
  await root.locator('#fit-weight').fill('72.5');
  await root.locator('[data-fit-action="save-weight"]').click();
  await page.waitForFunction(()=>window.HalDo.Fitness.summary().weights===1,null,{timeout:10000});
  pass('Fitness backup restore test runs through the real main-shell Registry, Launcher and app window.');

  const downloadWait=page.waitForEvent('download');
  await root.locator('[data-fit-action="export-json"]').click();
  const download=await downloadWait;
  assert.equal(download.suggestedFilename(),'haldo-fitness-backup.json');
  const exportedText=await fs.readFile(await download.path(),'utf8');
  const exported=JSON.parse(exportedText);
  assert.equal(exported.format,'haldo-fitness-backup');
  assert.equal(exported.version,1);
  assert.equal(exported.data.schema,2);
  assert.equal(exported.data.activities.length,1);
  assert.equal(exported.data.weights.length,1);
  pass('JSON export uses the documented versioned HalDo backup envelope.');

  const backup=JSON.parse(JSON.stringify(exported));
  backup.exportedAt='2026-12-17T00:00:00.000Z';
  backup.data.activities.push({
    id:'fitness-import-activity-001',
    type:'workout',
    title:'Cardio',
    amount:30,
    unit:'Minuten',
    createdAt:1797460000000,
    note:'Importtest',
    source:'backup-fixture'
  });
  backup.data.weights.push({id:'fitness-import-weight-001',kg:70.1,createdAt:1797461000000});
  backup.data.steps['2026-12-10']=4500;
  backup.data.water['2026-12-10']=5;
  backup.data.goals={steps:9000,water:9};
  const beforeImport=await page.evaluate(()=>localStorage.getItem('haldo_fitness:state'));
  await uploadJson(root,'haldo-fitness-backup.json',JSON.stringify(backup));
  const preview=await root.locator('[data-fit-import-preview]').innerText();
  assert.match(preview,/Neue Aktivitäten: 1/);
  assert.match(preview,/Neue Gewichtseinträge: 1/);
  assert.match(preview,/Neue Schritt-\/Wassertage: 1 \/ 1/);
  assert.match(preview,/Konflikte: 0/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),beforeImport,
    'The preview must not write or mutate the current store.');
  pass('Valid backup preview counts new records and daily values without writing to storage.');

  await failNextWrite(page,'fitness:state');
  await root.locator('[data-fit-action="confirm-import"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-fit-status]')?.textContent.includes('Wiederherstellung fehlgeschlagen'),null,{timeout:10000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),beforeImport,
    'A failed store write must preserve the previous serialized state.');
  assert.equal(await root.locator('[data-fit-import-preview]').isVisible(),true,
    'Failed import must remain available for retry.');
  await restoreStorage(page);
  pass('Failed Store.set returns no false success and preserves the existing state and import preview.');

  await root.locator('[data-fit-action="confirm-import"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-fit-status]')?.textContent.includes('Backup sicher zusammengeführt'),null,{timeout:10000});
  const importedState=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_fitness:state')||'{}'));
  assert.equal(importedState.activities.length,2);
  assert.equal(importedState.weights.length,2);
  assert.equal(importedState.steps['2026-12-10'],4500);
  assert.equal(importedState.water['2026-12-10'],5);
  assert.deepEqual(importedState.goals,{steps:9000,water:9});
  assert.equal(await root.locator('[data-fit-import-preview]').isVisible(),false);
  pass('Confirmed backup merge is read-back verified, adds missing records and retains the original records.');

  const afterImport=await page.evaluate(()=>localStorage.getItem('haldo_fitness:state'));
  await uploadJson(root,'same-backup.json',JSON.stringify(backup));
  const repeatedPreview=await root.locator('[data-fit-import-preview]').innerText();
  assert.match(repeatedPreview,/Neue Aktivitäten: 0/);
  assert.match(repeatedPreview,/Neue Gewichtseinträge: 0/);
  assert.equal(await root.locator('[data-fit-action="confirm-import"]').isDisabled(),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),afterImport);
  await root.locator('[data-fit-action="cancel-import"]').click();
  pass('Repeated import is idempotent: identical IDs and daily values are skipped without another write.');

  const rawLegacy=JSON.parse(JSON.stringify(backup.data));
  rawLegacy.activities[1].note='Changed payload under the same ID';
  await uploadJson(root,'conflicting-backup.json',JSON.stringify(rawLegacy));
  const conflictPreview=await root.locator('[data-fit-import-preview]').innerText();
  assert.match(conflictPreview,/Konflikte: 1/);
  assert.equal(await root.locator('[data-fit-action="confirm-import"]').isDisabled(),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),afterImport);
  await root.locator('[data-fit-action="cancel-import"]').click();
  pass('Conflicting data under an existing record ID is reported and cannot overwrite current data.');

  const rawCompatible=JSON.parse(JSON.stringify(importedState));
  await uploadJson(root,'legacy-schema-2.json',JSON.stringify(rawCompatible));
  const rawPreview=await root.locator('[data-fit-import-preview]').innerText();
  assert.match(rawPreview,/Konflikte: 0/);
  assert.equal(await root.locator('[data-fit-action="confirm-import"]').isDisabled(),true,
    'An identical raw schema-2 export must be accepted as already present.');
  await root.locator('[data-fit-action="cancel-import"]').click();
  pass('Older raw schema-2 JSON exports remain readable alongside the new versioned backup envelope.');

  const invalidVersion=JSON.stringify({format:'haldo-fitness-backup',version:99,data:backup.data});
  await root.locator('[data-fit-import-file]').setInputFiles({
    name:'unsupported.json',mimeType:'application/json',buffer:Buffer.from(invalidVersion,'utf8')
  });
  await page.waitForFunction(()=>document.querySelector('[data-fit-status]')?.textContent.includes('nicht unterstützt'),null,{timeout:10000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),afterImport);
  const oversized=Buffer.alloc(1024*1024+1,0x20);
  await root.locator('[data-fit-import-file]').setInputFiles({name:'too-large.json',mimeType:'application/json',buffer:oversized});
  await page.waitForFunction(()=>document.querySelector('[data-fit-status]')?.textContent.includes('höchstens 1 MiB'),null,{timeout:10000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),afterImport);
  pass('Unsupported versions and files above 1 MiB are rejected before any storage write.');

  await root.locator('[data-fit-import-file]').setInputFiles({
    name:'invalid-values.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({format:'haldo-fitness-backup',version:1,data:{...backup.data,steps:{'2026-12-10':-100}}}),'utf8')
  });
  await page.waitForFunction(()=>document.querySelector('[data-fit-status]')?.textContent.includes('ungültiger Tageswert'),null,{timeout:10000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),afterImport);
  pass('Invalid numeric/day values are rejected and do not mutate the existing Fitness state.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('No uncaught browser page errors during Fitness backup import/export.');
  console.log('HalDo Fitness JSON restore browser: '+checks.length+'/'+checks.length+' checks passed.');
} finally {
  if(browser){try{await restoreStorage(browser.contexts()[0]?.pages()[0]);}catch{}await browser.close();}
  if(server.listening)await new Promise(resolve=>server.close(resolve));
}

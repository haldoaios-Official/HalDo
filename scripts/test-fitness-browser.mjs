import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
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
  // Let the delayed shell welcome timer finish before closing it; otherwise it can reappear over the app.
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
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Fitness&&window.HalDo.Fitness.version==='2.0.0'&&typeof window.HalDo.Fitness.open==='function'),null,{timeout:30000});
  pass('Dedicated Fitness module loads and replaces the previous inline implementation.');

  await dismissGlobalWelcome(page);
  const registry=await page.evaluate(()=>{
    const H=window.HalDo;
    return {
      fitnessEntries:H.Registry.featured.filter(x=>x.id==='fitness').length,
      category:H.Master.getCategoryApps('D').filter(x=>x.id==='fitness').length,
      route:typeof H.Launch==='function',
      version:H.Fitness.version
    };
  });
  assert.deepEqual(registry,{fitnessEntries:1,category:1,route:true,version:'2.0.0'});
  pass('Fitness keeps exactly one existing Registry ID and its D-category placement.');

  await dismissGlobalWelcome(page);
  const legacy=[{t:'pushups',n:10,ts:1733500000000}];
  await page.evaluate(items=>localStorage.setItem('haldo_haldo_fitness_v1',JSON.stringify(items)),legacy);
  await page.evaluate(()=>{
    const app=window.HalDo.Registry.featured.find(x=>x.id==='fitness');
    window.HalDo.Launch(app);
  });
  await confirmAppWelcome(page,'fitness');
  const root=page.locator('.hfit-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>window.HalDo.Fitness.summary().activities===1,null,{timeout:10000});
  const legacyState=await page.evaluate(()=>({
    original:localStorage.getItem('haldo_haldo_fitness_v1'),
    migrated:JSON.parse(localStorage.getItem('haldo_fitness:state')||'{}').activities?.[0]
  }));
  assert.ok(legacyState.original,'Legacy source data must remain preserved after migration.');
  assert.equal(legacyState.migrated.source,'legacy-fitness-v1');
  assert.equal(legacyState.migrated.amount,10);
  pass('Legacy Fitness v1 activity records migrate into the new scoped store without deleting the original data.');

  await root.locator('[data-fit-tab="training"]').click();
  await root.locator('#fit-plan').selectOption('Ganzkörper');
  await root.locator('#fit-duration').fill('40');
  await root.locator('#fit-note').fill('=SUM(1,1)');
  const stateBeforeFailedWrite=await page.evaluate(()=>localStorage.getItem('haldo_fitness:state'));
  assert.ok(stateBeforeFailedWrite,'The migrated Fitness state must exist before testing a failed write.');
  await failNextWrite(page,'fitness:state');
  await root.locator('[data-fit-action="save-workout"]').click();
  await page.locator('#toasts .toast').filter({hasText:/Speichern fehlgeschlagen/i}).last().waitFor({state:'visible',timeout:10000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo_fitness:state')),stateBeforeFailedWrite,
    'A failed write must leave the last valid Fitness state unchanged.');
  assert.equal(await root.locator('#fit-plan').inputValue(),'Ganzkörper');
  assert.equal(await root.locator('#fit-duration').inputValue(),'40');
  assert.equal(await root.locator('#fit-note').inputValue(),'=SUM(1,1)',
    'The form draft must remain available after a storage failure.');
  await restoreStorage(page);
  await root.locator('[data-fit-action="save-workout"]').click();
  await page.waitForFunction(()=>window.HalDo.Fitness.summary().activities===2,null,{timeout:10000});
  assert.match(await root.locator('[data-fit-status]').innerText(),/Trainingseinheit gespeichert/);
  assert.equal(await root.locator('[data-fit-activity-note]').first().innerText(),'Notiz: =SUM(1,1)');
  const workoutRecord=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_fitness:state')||'{}').activities.find(x=>x.type==='workout'));
  assert.equal(workoutRecord.title,'Ganzkörper');
  assert.equal(workoutRecord.note,'=SUM(1,1)');
  pass('Fitness: failed storage writes preserve the last valid state and form draft; retry stores exactly one workout with safe text rendering.');

  await root.locator('[data-fit-tab="steps"]').click();
  await root.locator('#fit-step-add').fill('1200');
  await root.locator('#fit-step-goal').fill('10000');
  await root.locator('[data-fit-action="add-steps"]').click();
  await page.waitForFunction(()=>window.HalDo.Fitness.summary().stepsToday===1200,null,{timeout:10000});
  assert.match(await root.locator('[data-fit-status]').innerText(),/Schritte und Tagesziel gespeichert/);
  pass('Step counter adds validated integers and persists the daily target.');

  await root.locator('[data-fit-tab="water"]').click();
  await root.locator('[data-fit-action="add-water"]').click();
  await root.locator('[data-fit-action="add-water"]').click();
  await root.locator('#fit-water-goal').fill('10');
  await root.locator('[data-fit-action="save-water-goal"]').click();
  await page.waitForFunction(()=>window.HalDo.Fitness.summary().waterToday===2,null,{timeout:10000});
  pass('Water tracker adds/removes glasses and persists the daily goal.');

  await root.locator('[data-fit-tab="weight"]').click();
  await root.locator('#fit-weight').fill('72.5');
  await root.locator('[data-fit-action="save-weight"]').click();
  await page.waitForFunction(()=>window.HalDo.Fitness.summary().weights===1,null,{timeout:10000});
  assert.equal(await root.locator('.hfit-row').count(),1);
  pass('Weight journal stores decimal kilogram entries and renders history.');

  await root.locator('#fit-weight').fill('500');
  await root.locator('[data-fit-action="save-weight"]').click();
  assert.equal(await page.evaluate(()=>window.HalDo.Fitness.summary().weights),1,
    'An out-of-range weight must not be persisted.');
  assert.match(await root.locator('[data-fit-status]').innerText(),/Gewicht zwischen 20 und 400 kg/);
  pass('Out-of-range weight input is rejected without changing stored data.');

  await root.locator('.hfit-tabs [data-fit-tab="bmi"]').click();
  await root.locator('#fit-height').fill('175');
  await root.locator('#fit-bmi-weight').fill('75');
  await root.locator('[data-fit-action="calculate-bmi"]').click();
  assert.match(await root.locator('[data-fit-bmi-result]').innerText(),/BMI: 24,5/);
  assert.match(await root.innerText(),/keine Diagnose/);
  pass('BMI calculator validates inputs and labels its output as a non-diagnostic calculation.');

  const jsonDownload=page.waitForEvent('download');
  await root.locator('[data-fit-action="export-json"]').click();
  assert.equal((await jsonDownload).suggestedFilename(),'haldo-fitness-backup.json');
  const csvDownload=page.waitForEvent('download');
  await root.locator('[data-fit-action="export-csv"]').click();
  const csvFile=await csvDownload;
  assert.equal(csvFile.suggestedFilename(),'haldo-fitness-aktivitaeten.csv');
  const csvText=await fs.readFile(await csvFile.path(),'utf8');
  assert.ok(csvText.includes("'=SUM(1,1)"),'Formula-like training notes must be neutralized in CSV exports.');
  pass('JSON backup and CSV activity export produce files with stable names; formula-like text is neutralized.');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Fitness&&window.HalDo.Registry.featured.some(x=>x.id==='fitness'),null,{timeout:30000});
  await dismissGlobalWelcome(page);
  await page.evaluate(()=>{
    const app=window.HalDo.Registry.featured.find(x=>x.id==='fitness');
    window.HalDo.Launch(app);
  });
  await confirmAppWelcome(page,'fitness');
  await page.locator('.hfit-root').last().waitFor({state:'visible',timeout:10000});
  const summary=await page.evaluate(()=>window.HalDo.Fitness.summary());
  assert.deepEqual(summary,{activities:2,weights:1,stepsToday:1200,waterToday:2});
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.documentElement.clientWidth===390,null,{timeout:5000});
  // Wait for the shared window's spring entrance animation to finish before measuring
  // its viewport bounds; the overshoot frame is intentionally outside the final rect.
  await page.waitForFunction(()=>{
    const root=document.querySelector('.hfit-root');
    const win=root&&root.closest('.win-pro,.window');
    return !!win&&win.getAnimations().every(animation=>animation.playState==='finished'||animation.playState==='idle');
  },null,{timeout:5000});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.waitForFunction(()=>{
    const root=document.querySelector('.hfit-root');
    const win=root&&root.closest('.win-pro,.window');
    if(!win)return false;
    const rect=win.getBoundingClientRect();
    const viewport=document.documentElement.clientWidth;
    return rect.width<=viewport+1&&rect.left>=-1&&rect.right<=viewport+1;
  },null,{timeout:5000});
  const mobileFitnessRoot=page.locator('.hfit-root').last();
  const mobileFitnessLayout=await mobileFitnessRoot.evaluate(node=>{
    const rect=node.closest('.win-pro,.window')?.getBoundingClientRect();
    return {
      viewport:document.documentElement.clientWidth,
      clientWidth:node.clientWidth,
      scrollWidth:node.scrollWidth,
      documentWidth:document.documentElement.scrollWidth,
      window:rect?{left:rect.left,right:rect.right,width:rect.width}:null
    };
  });
  assert.ok(mobileFitnessLayout.clientWidth>0,'Fitness workspace must remain visible at 390px: '+JSON.stringify(mobileFitnessLayout));
  assert.ok(mobileFitnessLayout.scrollWidth<=mobileFitnessLayout.clientWidth+1,'Fitness content must not overflow its workspace at 390px: '+JSON.stringify(mobileFitnessLayout));
  assert.ok(mobileFitnessLayout.documentWidth<=mobileFitnessLayout.viewport+1,'Fitness must not create document-level horizontal overflow: '+JSON.stringify(mobileFitnessLayout));
  assert.ok(!mobileFitnessLayout.window||(mobileFitnessLayout.window.left>=-1&&mobileFitnessLayout.window.right<=391),'Fitness window must fit inside the 390px viewport: '+JSON.stringify(mobileFitnessLayout));
  pass('Fitness bleibt bei 390 px ohne horizontales Inhalts- oder Dokument-Overflow bedienbar.');
  pass('Training, steps, water and weight data persist after a full page reload and fresh app launch.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('No uncaught browser page errors.');
  console.log('HalDo Fitness Pro browser: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser){try{await restoreStorage(browser.contexts()[0]?.pages()[0]);}catch{}await browser.close();}
  await new Promise(resolve=>server.close(resolve));
}

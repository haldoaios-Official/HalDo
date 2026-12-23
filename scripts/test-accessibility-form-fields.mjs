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
    const file=path.resolve(ROOT,'.'+pathname);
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
async function inspectFields(scope){
  return scope.evaluate(root=>{
    const fields=[...root.querySelectorAll('input,select,textarea')];
    const ids=fields.map(field=>field.id);
    return {
      count:fields.length,
      missingId:fields.filter(field=>!field.id).map(field=>field.outerHTML.slice(0,180)),
      duplicateIds:ids.filter((id,index)=>ids.indexOf(id)!==index),
      unnamed:fields.filter(field=>!field.labels?.length&&!field.getAttribute('aria-label')&&!field.getAttribute('aria-labelledby')).map(field=>field.outerHTML.slice(0,180)),
      labels:fields.map(field=>({id:field.id,labelledBy:field.labels?.length||0,aria:field.getAttribute('aria-label')||field.getAttribute('aria-labelledby')||''}))
    };
  });
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.HalDo,null,{timeout:30000});
  await dismissWelcome(page);
  await page.waitForFunction(()=>[...document.querySelectorAll('input,select,textarea')].every(field=>!!field.id),null,{timeout:10000});
  let state=await inspectFields(page.locator('body'));
  console.log('Initial form-field audit: '+JSON.stringify({count:state.count,missingId:state.missingId.length,duplicateIds:state.duplicateIds,unnamed:state.unnamed.length}));
  assert.equal(state.missingId.length,0,'Every initial form field must have an ID.');
  assert.deepEqual(state.duplicateIds,[],'Form-field IDs must be unique.');
  assert.equal(state.unnamed.length,0,'Every initial form field must have an associated label or accessible name.');
  pass('Die gesamte initiale HalDo-Hauptseite besitzt eindeutige Feld-IDs und zugängliche Namen.');

  const windowId=await page.evaluate(()=>window.HalDo.Win.open('Accessibility Regression','<div class="field"><label>Vorname</label><input data-fixture-name placeholder="Vorname"></div><div class="field"><label>Telefon</label><div><input data-fixture-phone type="tel"></div></div><label><input type="checkbox" data-fixture-consent> Einwilligung</label><div class="field"><label for="fixture-select">Sprache</label><select id="fixture-select" data-fixture-language><option>Deutsch</option></select></div><input data-fixture-search placeholder="Suchen …"><label for="missing-fixture-id">Repariertes Label</label><input data-fixture-repaired>',{w:520,h:420}));
  const win=page.locator('#'+windowId);
  await win.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(id=>{
    const root=document.getElementById(id);
    return !!root&&[...root.querySelectorAll('input,select,textarea')].every(field=>!!field.id);
  },windowId,{timeout:10000});
  state=await inspectFields(win);
  console.log('Dynamic window form-field audit: '+JSON.stringify({count:state.count,missingId:state.missingId.length,duplicateIds:state.duplicateIds,unnamed:state.unnamed.length,labels:state.labels}));
  assert.equal(state.count,15,'The audit includes six fixture fields and nine shared per-app display controls, including typography, icon size and accent color.');
  assert.equal(state.missingId.length,0);
  assert.deepEqual(state.duplicateIds,[]);
  assert.equal(state.unnamed.length,0);
  assert.equal(await win.locator('label[for]').count(),13,'Adjacent, repaired and all nine per-app display labels must be programmatically associated.');
  assert.equal(await win.locator('.hde-app-settings-panel label[for]').count(),9,'Every per-app display selector and custom color field must have its own explicit label.');
  assert.equal(await win.locator('label[for]').filter({hasText:'Vorname'}).getAttribute('for'),await win.locator('[data-fixture-name]').getAttribute('id'));
  assert.equal(await win.locator('label[for]').filter({hasText:'Telefon'}).getAttribute('for'),await win.locator('[data-fixture-phone]').getAttribute('id'));
  assert.equal(await win.locator('[data-fixture-consent]').evaluate(el=>el.labels.length),1,'A wrapping checkbox label must remain intact.');
  assert.equal(await win.locator('label').filter({hasText:'Repariertes Label'}).getAttribute('for'),await win.locator('[data-fixture-repaired]').getAttribute('id'),'A broken pre-existing for reference must be repaired.');
  await win.locator('[data-fixture-name]').fill('HalDo');
  assert.equal(await win.locator('[data-fixture-name]').inputValue(),'HalDo','Adding IDs and labels must not break normal input interaction.');
  pass('Dynamisch gerenderte App-Fenster erhalten IDs und passende Labels; verschachtelte Checkbox-Labels und Eingabeverhalten bleiben intakt.');

  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(100);
  state=await inspectFields(win);
  assert.equal(state.missingId.length,0);
  assert.equal(state.unnamed.length,0);
  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Die Feldbeschriftungen bleiben auch bei 390px mobiler Fensterbreite erhalten; keine ungefangenen Seitenfehler.');
  console.log('HalDo Accessibility Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

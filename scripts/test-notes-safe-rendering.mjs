import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const storageKey='haldo_haldo_notes_v1';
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

let browser;
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Notes&&typeof window.HalDo.Notes.open==='function',null,{timeout:30000});

  // The shared welcome is scheduled after the shell runtime loads.
  // Wait for the real overlay instead of racing its delayed insertion.
  const welcomeRoot=page.locator('#haldo-v161-welcome');
  await welcomeRoot.waitFor({state:'visible',timeout:10000});
  const welcome=welcomeRoot.locator('.h161-button').first();
  await welcome.waitFor({state:'visible',timeout:5000});
  await welcome.click();
  await welcomeRoot.waitFor({state:'detached',timeout:10000});

  const payload='<img src=x onerror="window.haldoNotesXss = true">';
  await page.evaluate(({key,value})=>{
    localStorage.setItem(key,JSON.stringify([{id:value,title:value,body:value,cat:value,ts:1700000000000}]));
    window.haldoNotesXss=false;
    window.HalDo.Notes.open();
  },{key:storageKey,value:payload});
  const root=page.locator('#nt-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  await root.locator('[data-edit]').first().waitFor({state:'visible',timeout:10000});
  const workspace=root.locator('[data-notes-workspace]');
  await workspace.waitFor({state:'visible',timeout:10000});
  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{const box=node.querySelector(selector).getBoundingClientRect();return {left:box.left,right:box.right,width:box.width};};
    return {display:getComputedStyle(node).display,nav:rect('[data-notes-area="navigation"]'),list:rect('[data-notes-area="list"]'),editor:rect('[data-notes-area="editor"]')};
  });
  assert.equal(desktop.display,'grid','Notes must use a real three-zone workspace.');
  assert.ok(desktop.nav.width>=180&&desktop.list.width>=350&&desktop.editor.width>=260,'Desktop note columns must all remain usable: '+JSON.stringify(desktop));
  assert.ok(desktop.nav.right<=desktop.list.left+2&&desktop.list.right<=desktop.editor.left+2,'Notes zones must remain ordered left-to-right without overlap: '+JSON.stringify(desktop));
  pass('Notes uses left navigation/search, a central note list and a right editor without overlapping columns.');
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoNotesXss),false);
  assert.match(await root.textContent(),/<img src=x onerror=/);
  pass('Legacy stored title/body/category are rendered as text; no HTML nodes or event handlers execute.');

  await root.locator('#nt-search').fill(payload);
  assert.equal(await root.locator('#nt-search').inputValue(),payload);
  assert.equal(await root.locator('[data-edit]').count(),1);
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoNotesXss),false);
  pass('Search query is treated as text and cannot inject markup.');

  await root.locator('#nt-search').fill('');
  await root.locator('#nt-new').click();
  const titleValue='<svg onload="window.haldoNotesXss = true">Mein Titel</svg>';
  const bodyValue='Text <script>window.haldoNotesXss = true</script> mit Inhalt';
  await root.locator('#nt-title').fill(titleValue);
  await root.locator('#nt-body').fill(bodyValue);
  await root.locator('#nt-save').click();
  assert.equal(await root.locator('[data-edit]').count(),2);
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoNotesXss),false);
  let saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(saved[0].title,titleValue);
  assert.equal(saved[0].body,bodyValue);
  pass('New note is stored with exact original values but rendered only as text.');

  await root.locator('[data-edit]').first().click();
  assert.equal(await root.locator('#nt-title').inputValue(),titleValue);
  assert.equal(await root.locator('#nt-body').inputValue(),bodyValue);
  await root.locator('#nt-title').fill('Bearbeiteter <b>Titel</b>');
  await root.locator('#nt-body').fill('Bearbeiteter <script>Text</script>');
  await root.locator('#nt-save').click();
  assert.equal(await root.locator('b,script,svg').count(),0);
  assert.match(await root.textContent(),/Bearbeiteter <b>Titel<\/b>/);
  saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(saved[0].title,'Bearbeiteter <b>Titel</b>');
  assert.equal(saved[0].body,'Bearbeiteter <script>Text</script>');
  pass('Edit form safely restores stored values and preserves exact text on save.');

  assert.equal(await root.locator('#nt-title').inputValue(),'Bearbeiteter <b>Titel</b>');
  assert.equal(await root.locator('[data-del]').count(),1,'Saving an edited note must keep its editor open so delete remains available.');
    await root.locator('[data-del]').first().click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'[]').length===1,storageKey,{timeout:5000});
  assert.equal(await root.locator('[data-edit]').count(),1);
  saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
  assert.equal(saved[0].title,payload);
  pass('Delete continues to remove only the selected note.');

  await page.evaluate(key=>localStorage.removeItem(key),storageKey);
  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Notes&&typeof window.HalDo.Notes.open==='function',null,{timeout:30000});
  const emptyWelcome=page.locator('#haldo-v161-welcome .h161-button');
  if(await emptyWelcome.count()){
    await emptyWelcome.waitFor({state:'visible',timeout:10000});
    await emptyWelcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  await page.evaluate(()=>window.HalDo.Notes.open());
  const emptyRoot=page.locator('#nt-root').last();
  await emptyRoot.getByText('Keine Notizen',{exact:true}).waitFor({timeout:10000});
  const mobileWorkspace=emptyRoot.locator('[data-notes-workspace]');
  // The shared HalDo Pro window opens with a 280 ms scale entrance animation.
  // getBoundingClientRect() includes that temporary transform, while
  // clientWidth reports the final layout width. Wait for the owner's animation
  // before comparing them so this test measures layout, not animation progress.
  await mobileWorkspace.evaluate(async node=>{
    const owner=node.closest('.win-pro, .window, .window-pro');
    if(!owner)throw new Error('Notes workspace has no owning HalDo window.');
    const pending=owner.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(pending.map(animation=>animation.finished.catch(()=>{})));
  });
  const mobile=await mobileWorkspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width};};
    return {nav:rect('[data-notes-area="navigation"]'),list:rect('[data-notes-area="list"]'),editor:rect('[data-notes-area="editor"]'),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth};
  });
  const expectedMobileWidth=mobile.clientWidth;
  assert.ok(expectedMobileWidth>=300,'390 px viewport must leave a usable Notes workspace: '+JSON.stringify(mobile));
  for(const [name,zone] of Object.entries({navigation:mobile.nav,list:mobile.list,editor:mobile.editor})){
    assert.ok(Math.abs(zone.width-expectedMobileWidth)<=1,name+' must fill the complete available Notes workspace width at 390 px: '+JSON.stringify({expectedMobileWidth,zone,mobile}));
  }
  assert.ok(mobile.nav.bottom<=mobile.list.top+3&&mobile.list.bottom<=mobile.editor.top+3,'Mobile note zones must stack in navigation/list/editor order: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile Notes workspace must not overflow horizontally: '+JSON.stringify(mobile));
  pass('At 390 px navigation, list and editor each fill the full available workspace width and stack in order without horizontal overflow.');
  assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));
  pass('Empty note state remains available; no uncaught browser errors.');
  assert.equal(checks.length,8,'All eight Notes layout, XSS and workflow scenarios must report PASS.');
  console.log('HalDo Notes three-zone and safe rendering: '+checks.length+'/8 scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

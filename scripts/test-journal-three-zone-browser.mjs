import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';
const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp'};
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
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Journal&&window.HalDo.Journal.workspaceVersion==='1.0.0',null,{timeout:30000});
  const welcome=page.locator('#haldo-v161-welcome');
  await welcome.waitFor({state:'visible',timeout:10000});
  await welcome.locator('.h161-button').first().click();
  await welcome.waitFor({state:'detached',timeout:10000});
  const payload='<img src=x onerror="window.haldoJournalXss=true">';
  await page.evaluate(payload=>{
    window.haldoJournalXss=false;
    window.HalDo.Store.set('haldo_journal_v1',[
      {id:'j-morning',title:'Morgenplan',content:'Heute in Ruhe starten.',mood:'😊',tags:['Planung'],ts:1700000000000,date:'2023-11-14'},
      {id:'j-xss',title:payload,content:'Notiz mit <script>window.haldoJournalXss=true</script> Inhalt.',mood:'😐',tags:['Altbestand <b>'],ts:1700000001000,date:'2023-11-14'}
    ]);
    window.HalDo.Journal.open();
  },payload);
  let root=page.locator('.hjw-root').last();
  const workspace=root.locator('[data-journal-workspace]');
  await workspace.waitFor({state:'visible',timeout:10000});
  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {display:getComputedStyle(node).display,nav:rect('[data-journal-area="navigation"]'),timeline:rect('[data-journal-area="timeline"]'),details:rect('[data-journal-area="details"]')};
  });
  assert.equal(desktop.display,'grid');
  assert.ok(desktop.nav.width>=195&&desktop.timeline.width>=350&&desktop.details.width>=230,'Desktop Journal zones need usable widths: '+JSON.stringify(desktop));
  assert.ok(desktop.nav.right<=desktop.timeline.left+2&&desktop.timeline.right<=desktop.details.left+2,'Journal zones must be ordered left-to-right without overlap: '+JSON.stringify(desktop));
  assert.equal(await root.locator('[data-journal-select]').count(),2);
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoJournalXss),false);
  assert.match(await root.locator('[data-journal-select="j-xss"]').innerText(),/img src=x onerror/);
  pass('Journal desktop has left navigation, central timeline and right detail area; legacy title/content are rendered as text.');

  await root.locator('[data-journal-search]').fill('img src=x');
  assert.equal(await root.locator('[data-journal-select]:visible').count(),1);
  await root.locator('[data-journal-search]').fill('');
  await root.locator('[data-journal-select="j-xss"]').click();
  assert.match(await root.locator('[data-journal-detail-title]').innerText(),/img src=x onerror/);
  assert.match(await root.locator('[data-journal-detail-content]').innerText(),/script/);
  assert.equal(await root.locator('img,svg,script').count(),0);
  pass('Search and selection update the real Journal timeline and right-hand inspector without injecting stored HTML.');

  await root.locator('[data-journal-new]').click();
  await root.locator('[data-journal-title]').fill('Mein neuer Gedanke');
  await root.locator('[data-journal-content]').fill('Ein ruhiger Tag. <b>Nur Text.</b>');
  await root.locator('[data-journal-mood="🥳"]').click();
  await root.locator('[data-journal-form]').evaluate(form=>form.requestSubmit());
  let saved=await page.evaluate(()=>window.HalDo.Journal.all());
  const created=saved.find(item=>item.title==='Mein neuer Gedanke');
  assert.ok(created);
  assert.equal(created.content,'Ein ruhiger Tag. <b>Nur Text.</b>');
  assert.equal(created.mood,'🥳');
  assert.equal(await root.locator('[data-journal-detail-title]').innerText(),'Mein neuer Gedanke');
  assert.equal(await root.locator('b,script,svg,img').count(),0);
  pass('New Journal entries preserve exact content and selected mood while rendering markup-looking text safely.');

  await root.locator('[data-journal-select="j-xss"]').click();
  await root.locator('[data-journal-delete]').click();
  saved=await page.evaluate(()=>window.HalDo.Journal.all());
  assert.equal(saved.some(item=>item.id==='j-xss'),false);
  assert.equal(await root.locator('img,svg,script').count(),0);
  pass('The selected legacy entry can be deleted without affecting other Journal records.');

  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Journal&&window.HalDo.Journal.workspaceVersion==='1.0.0',null,{timeout:30000});
  const mobileWelcome=page.locator('#haldo-v161-welcome');
  await mobileWelcome.waitFor({state:'visible',timeout:10000});
  await mobileWelcome.locator('.h161-button').first().click();
  await mobileWelcome.waitFor({state:'detached',timeout:10000});
  await page.evaluate(()=>window.HalDo.Journal.open());
  root=page.locator('.hjw-root').last();
  const mobileWorkspace=root.locator('[data-journal-workspace]');
  await mobileWorkspace.waitFor({state:'visible',timeout:10000});
  // The canonical .win-pro window enters with a spring easing that briefly
  // overshoots its final bounds. Wait for the real entrance animation before
  // asserting viewport containment; do not mistake animation frames for layout overflow.
  await mobileWorkspace.evaluate(async node=>{
    const win=node.closest('.win-pro');
    if(!win)throw new Error('Journal workspace must remain inside the canonical .win-pro window.');
    const running=win.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(running.map(animation=>animation.finished.catch(()=>{})));
  });
  const mobile=await mobileWorkspace.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width};};
    const win=node.closest('.win-pro');
    if(!win)throw new Error('Three-zone workspace must be mounted inside the canonical .win-pro window.');
    const winRect=win.getBoundingClientRect();
    return {window:{left:winRect.left,right:winRect.right,width:winRect.width,top:winRect.top,bottom:winRect.bottom},nav:rect('[data-journal-area="navigation"]'),timeline:rect('[data-journal-area="timeline"]'),details:rect('[data-journal-area="details"]'),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth};
  });
  assert.ok(mobile.nav.width>=280&&mobile.timeline.width>=280&&mobile.details.width>=280,'Mobile zones need usable width: '+JSON.stringify(mobile));
  assert.ok(mobile.nav.bottom<=mobile.timeline.top+3&&mobile.timeline.bottom<=mobile.details.top+3,'Mobile Journal zones must stack in navigation/timeline/details order: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile Journal workspace must not overflow horizontally: '+JSON.stringify(mobile));
  assert.ok(mobile.window.left>=0&&mobile.window.right<=390+1,'The complete Journal window must fit inside the mobile viewport: '+JSON.stringify(mobile.window));
  saved=await page.evaluate(()=>window.HalDo.Journal.all());
  assert.equal(saved.some(item=>item.title==='Mein neuer Gedanke'),true);
  assert.equal(saved.some(item=>item.id==='j-xss'),false);
  pass('At 390 px the timeline and details stack cleanly and Journal data survives reload.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('Journal Chromium run has no uncaught JavaScript page errors.');
  assert.equal(checks.length,6);
  console.log('HalDo Journal three-zone Chromium: '+checks.length+'/6 scenarios passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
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

  async function dismissWelcome(){
    const welcome=page.locator('#haldo-v161-welcome');
    // The global welcome is intentionally conditional (for example after a
    // previous dismissal). Do not invoke a close hook when no overlay exists.
    const appeared=await welcome.waitFor({state:'attached',timeout:5000}).then(()=>true).catch(()=>false);
    if(!appeared)return;
    await welcome.waitFor({state:'visible',timeout:5000});
    const primary=welcome.locator('.h161-button').first();
    await primary.waitFor({state:'visible',timeout:5000});
    await primary.click({timeout:10000});
    await welcome.waitFor({state:'detached',timeout:10000});
  }

  async function launchCalendar(){
    await page.waitForFunction(()=>window.HalDo&&window.HalDo.KalenderPro&&typeof window.HalDo.KalenderPro.open==='function',null,{timeout:30000});
    await dismissWelcome();
    await page.evaluate(()=>window.HalDo.KalenderPro.open());
    const root=page.locator('.hdp155-calendar-root').last();
    await root.waitFor({state:'visible',timeout:10000});
    await root.locator('[data-cal-workspace]').waitFor({state:'visible',timeout:10000});
    await root.evaluate(async node=>{
      const win=node.closest('.win-pro');
      if(!win)return;
      const animations=win.getAnimations({subtree:true}).filter(animation=>{
        const timing=animation.effect?.getTiming();
        return animation.playState==='running'&&timing&&timing.iterations!==Infinity;
      });
      await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
    });
    return root;
  }
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.KalenderPro&&typeof window.HalDo.KalenderPro.open==='function',null,{timeout:30000});
  const today=await page.evaluate(()=>{
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  });
  await page.evaluate(today=>{
    window.haldoCalendarXss=false;
    window.__haldoCalendarPromptCalls=0;
    window.prompt=function(){window.__haldoCalendarPromptCalls++;return null;};
    const legacy=[{id:'calendar-legacy-1',title:'Vorhandener Alttermin',date:today,time:'09:15',category:'Persönlich',location:'Altstadt',notes:'Alte Notiz',ts:1700000000000}];
    if(typeof window.HalDo.Store.setOrThrow==='function')window.HalDo.Store.setOrThrow('haldo_calendar_v1',legacy);
    else window.HalDo.Store.set('haldo_calendar_v1',legacy);
  },today);

  let calendar=await launchCalendar();
  const workspace=calendar.locator('[data-cal-workspace]');
  const desktop=await workspace.evaluate(node=>{
    const rect=selector=>{
      const r=node.querySelector(selector).getBoundingClientRect();
      return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};
    };
    return {
      display:getComputedStyle(node).display,
      clientWidth:node.clientWidth,
      scrollWidth:node.scrollWidth,
      nav:rect('[data-cal-zone="navigation"]'),
      main:rect('[data-cal-zone="workspace"]'),
      details:rect('[data-cal-zone="details"]')
    };
  });
  assert.equal(desktop.display,'grid','Calendar must use a CSS grid workspace.');
  assert.ok(desktop.nav.width>=180&&desktop.main.width>=450&&desktop.details.width>=260,'Desktop Calendar rails need usable widths: '+JSON.stringify(desktop));
  assert.ok(desktop.nav.right<=desktop.main.left+2&&desktop.main.right<=desktop.details.left+2,'Calendar zones must be ordered left, center, right without overlap: '+JSON.stringify(desktop));
  assert.ok(desktop.scrollWidth<=desktop.clientWidth+1,'Desktop calendar must not overflow horizontally: '+JSON.stringify(desktop));
  assert.equal(await calendar.locator('[data-cal-day]').count()>=28,true);
  assert.match(await calendar.innerText(),/Vorhandener Alttermin/);
  pass('Calendar desktop uses a real left navigation rail, central month grid and right agenda/inspector; all remain usable without overlap.');

  const payload='<img src=x onerror="window.haldoCalendarXss=true">';
  const notePayload='<script>window.haldoCalendarXss=true</script>';
  await calendar.locator('[data-cal-add]').click();
  const form=calendar.locator('[data-cal-event-form]');
  await form.waitFor({state:'visible'});
  await page.waitForFunction(()=>{
    const form=document.querySelector('.hdp155-calendar-root [data-cal-event-form]');
    return !!form&&document.activeElement===form.elements.title;
  });
  assert.equal(await form.locator('[name="title"]').evaluate(el=>document.activeElement===el),true,
    'New Calendar forms must move keyboard focus to the title field.');
  await form.locator('[name="title"]').fill(payload);
  await form.locator('[name="date"]').fill(today);
  await form.locator('[name="time"]').fill('10:30');
  await form.locator('[name="category"]').selectOption('Persönlich');
  await form.locator('[name="location"]').fill('Testort');
  await form.locator('[name="notes"]').fill(notePayload);
  await form.locator('button[type="submit"]').click();
  await page.waitForFunction(value=>window.HalDo.KalenderPro.all().some(e=>e.title===value),payload,{timeout:10000});
  const created=await page.evaluate(value=>window.HalDo.KalenderPro.all().find(e=>e.title===value),payload);
  assert.ok(created&&created.date===today&&created.time==='10:30'&&created.location==='Testort');
  assert.equal(await calendar.locator('img,script,svg').count(),0,'Stored event fields must never create executable DOM nodes.');
  assert.equal(await page.evaluate(()=>window.haldoCalendarXss),false);
  assert.match(await calendar.innerText(),/<img src=x onerror=/);
  pass('Calendar creates a real event through its accessible side-panel form and renders all user text safely.');

  await calendar.locator('[data-cal-edit="'+created.id+'"]').click();
  const editForm=calendar.locator('[data-cal-event-form]');
  await page.waitForFunction(()=>{
    const form=document.querySelector('.hdp155-calendar-root [data-cal-event-form]');
    return !!form&&document.activeElement===form.elements.title;
  });
  assert.equal(await editForm.locator('[name="title"]').evaluate(el=>document.activeElement===el),true,
    'Editing Calendar entries must move keyboard focus to the title field.');
  assert.equal(await editForm.locator('[name="title"]').inputValue(),payload);
  await editForm.locator('[name="title"]').fill('Bearbeiteter HalDo Termin');
  await editForm.locator('[name="notes"]').fill(notePayload);
  await editForm.locator('button[type="submit"]').click();
  await page.waitForFunction(id=>window.HalDo.KalenderPro.all().some(e=>e.id===id&&e.title==='Bearbeiteter HalDo Termin'),created.id,{timeout:10000});
  assert.equal(await calendar.locator('img,script,svg').count(),0);
  assert.equal(await page.evaluate(()=>window.haldoCalendarXss),false);
  pass('Calendar edits the existing record in place and escapes note content instead of interpreting markup.');

  const search=calendar.locator('[data-cal-search]');
  await search.fill('Altstadt');
  await calendar.locator('[data-cal-search-result]').first().waitFor({state:'visible'});
  assert.match(await calendar.locator('[data-cal-search-result]').first().innerText(),/Vorhandener Alttermin/);
  await calendar.locator('[data-cal-search-result]').first().click();
  assert.equal(await calendar.locator('[data-cal-day][aria-pressed="true"]').getAttribute('data-cal-day'),today);
  const nextDate=await page.evaluate(value=>{
    const d=new Date(value+'T12:00:00');d.setDate(d.getDate()+1);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  },today);
  await calendar.locator('[data-cal-day][aria-pressed="true"]').focus();
  await calendar.locator('[data-cal-day][aria-pressed="true"]').press('ArrowRight');
  await page.waitForFunction(value=>document.querySelector('.hdp155-calendar-root [data-cal-day][aria-pressed="true"]')?.dataset.calDay===value,nextDate,{timeout:5000});
  assert.equal(await calendar.locator('[data-cal-day][aria-pressed="true"]').getAttribute('data-cal-day'),nextDate);
  pass('Calendar searches upcoming events and keyboard arrow navigation moves the selected day and focus.');

  await calendar.locator('[data-cal-today]').click();
  await calendar.locator('[data-cal-coach] input[name="question"]').fill('Was steht heute an?');
  await calendar.locator('[data-cal-coach] button[type="submit"]').click();
  await calendar.locator('[data-cal-answer]').waitFor({state:'visible'});
  assert.match(await calendar.locator('[data-cal-answer]').innerText(),/Vorhandener Alttermin|Bearbeiteter HalDo Termin/);
  pass('The local Calendar Coach still reads the selected agenda and returns a grounded local summary.');

  await calendar.locator('[data-cal-delete="'+created.id+'"]').click();
  await page.waitForFunction(id=>!window.HalDo.KalenderPro.all().some(e=>e.id===id),created.id,{timeout:10000});
  assert.equal(await page.evaluate(()=>window.HalDo.KalenderPro.all().some(e=>e.id==='calendar-legacy-1')),true);
  assert.equal(await page.evaluate(()=>window.__haldoCalendarPromptCalls),0,'Calendar create/edit must not use native prompt dialogs.');
  pass('Calendar deletes only the selected entry, preserves legacy records and no longer uses prompt() dialogs.');

  await page.reload({waitUntil:'domcontentloaded'});
  calendar=await launchCalendar();
  assert.equal(await page.evaluate(()=>window.HalDo.KalenderPro.all().some(e=>e.id==='calendar-legacy-1')),true);
  assert.equal(await page.evaluate(()=>window.HalDo.KalenderPro.all().some(e=>e.title==='Bearbeiteter HalDo Termin')),false);
  assert.match(await calendar.innerText(),/Vorhandener Alttermin/);
  pass('Existing haldo_calendar_v1 records survive a full reload without a migration or data reset.');

  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  calendar=await launchCalendar();
  const mobileWorkspace=calendar.locator('[data-cal-workspace]');
  const mobile=await mobileWorkspace.evaluate(node=>{
    const rect=selector=>{
      const r=node.querySelector(selector).getBoundingClientRect();
      return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};
    };
    return {
      clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,
      nav:rect('[data-cal-zone="navigation"]'),
      main:rect('[data-cal-zone="workspace"]'),
      details:rect('[data-cal-zone="details"]')
    };
  });
  const minMobileWidth=Math.max(280,Math.floor(mobile.clientWidth*.89));
  assert.ok(mobile.nav.width>=minMobileWidth&&mobile.main.width>=minMobileWidth&&mobile.details.width>=minMobileWidth,
    'Mobile Calendar zones must each use at least 89% of the available workspace width (and 280 px): '+JSON.stringify({...mobile,minMobileWidth}));
  assert.ok(mobile.nav.top<mobile.main.top&&mobile.main.top<mobile.details.top,'Mobile Calendar zones must stack in navigation, workspace, details order: '+JSON.stringify(mobile));
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'Mobile Calendar must not overflow horizontally: '+JSON.stringify(mobile));
  assert.equal(await calendar.locator('[data-cal-event-form]').count(),0);
  pass('Calendar switches to a readable stacked mobile layout without horizontal overflow or crushed side-by-side columns.');

  assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));
  pass('Calendar browser run completed without uncaught page errors.');
  console.log('HalDo Calendar three-zone browser: all checks passed ('+checks.length+' checks).');
}catch(error){
  console.error('CALENDAR THREE-ZONE BROWSER DIAGNOSTIC:',error&&error.stack?error.stack:String(error));
  throw error;
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

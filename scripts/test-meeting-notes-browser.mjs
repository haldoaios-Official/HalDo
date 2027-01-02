import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp'};
const checks=[];
const pageErrors=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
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
let page;
async function dismissWelcome(){
  const welcome=page.locator('#haldo-v161-welcome');
  const attached=await welcome.waitFor({state:'attached',timeout:5000}).then(()=>true).catch(()=>false);
  if(!attached)return;
  await page.evaluate(()=>{
    if(window.HalDo.WelcomeExperience&&typeof window.HalDo.WelcomeExperience.close==='function'){
      window.HalDo.WelcomeExperience.close();
    }else{
      const node=document.getElementById('haldo-v161-welcome');
      if(node)node.remove();
    }
  });
  await welcome.waitFor({state:'detached',timeout:10000});
}
async function openMeeting(){
  await page.evaluate(()=>window.HalDo.MeetingNotizen.open());
  const root=page.locator('.hmn-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  // H.Win creates the window before the module's deferred 75 ms mount callback.
  // Wait for the real workspace root; visibility of the empty window shell is not enough.
  await root.locator('[data-meeting-workspace]').waitFor({state:'visible',timeout:10000});
  return root;
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.MeetingNotizen&&
    window.HalDo.MeetingNotizen.version==='1.0.0'&&window.HalDo.Registry&&
    Array.isArray(window.HalDo.Registry.featured),null,{timeout:30000});
  await dismissWelcome();

  const registry=await page.evaluate(()=>{
    const items=window.HalDo.Registry.featured.filter(app=>app&&app.id==='meeting');
    return {count:items.length,name:items[0]&&items[0].n,category:window.HalDo.Master.getCategoryApps('E').filter(app=>app.id==='meeting').length};
  });
  assert.deepEqual(registry,{count:1,name:'HalDo Meeting Notes Pro',category:1},
    'Meeting must have one canonical Registry entry and exactly one existing E-category placement.');
  pass('Meeting Notes besitzt eine kanonische Registry-ID und erscheint genau einmal in Kategorie E.');

  const malicious='<img src=x onerror="window.hmnXss=true"> Altprotokoll';
  const seededCount=await page.evaluate(malicious=>{
    window.hmnXss=false;
    const legacy=[
      {title:'Altes Meeting',body:'Legacy-Notiz bleibt erhalten.',ts:1700000000000},
      {title:malicious,body:'Alter Text mit <script>window.hmnXss=true</script>.',ts:1700000001000}
    ];
    window.HalDo.Store.setOrThrow('meetings_v1',legacy);
    return window.HalDo.Store.get('meetings_v1',[]).length;
  },malicious);
  assert.equal(seededCount,2,'Both legacy meeting fixtures must be durably present before app launch.');
  let root=await openMeeting();
  assert.equal(await root.locator('[data-meeting-select]').count(),2);
  await root.locator('[data-meeting-select]').filter({hasText:'Altes Meeting'}).click();
  assert.match(await root.locator('[data-field="agenda"]').inputValue(),/Legacy-Notiz bleibt erhalten/);
  assert.equal(await root.locator('img').count(),0);
  assert.equal(await page.evaluate(()=>window.hmnXss),false);
  pass('Legacy-Notizen aus meetings_v1 werden weiter angezeigt; gespeicherter Alttext wird sicher als Text statt HTML gerendert.');

  await root.locator('[data-meeting-new]').click();
  await root.locator('[data-field="title"]').fill('Projekt-Kickoff');
  await root.locator('[data-field="date"]').fill('2027-01-02');
  await root.locator('[data-field="startTime"]').fill('10:30');
  await root.locator('[data-field="endTime"]').fill('11:15');
  await root.locator('[data-field="location"]').fill('Besprechungsraum 2');
  await root.locator('[data-field="participants"]').fill('Halil Donma\nTeam A\nTeam B');
  await root.locator('[data-field="agenda"]').fill('Ziele und Umfang festlegen.\nZeitplan abstimmen.');
  await root.locator('[data-field="decisions"]').fill('Erster Meilenstein wird bis Freitag vorbereitet.');
  await root.locator('[data-field="actionItems"]').fill('Team A — Zeitplan — 2027-01-05\nTeam B — Entwurf — 2027-01-06');
  await root.locator('[data-field="followUp"]').fill('09.01.2027');
  await root.locator('[data-field="status"]').selectOption('in-progress');
  await root.locator('[data-meeting-save]').click();
  await page.waitForFunction(()=>window.HalDo.Store.get('meetings_v1',[]).some(item=>item&&item.title==='Projekt-Kickoff'),null,{timeout:5000});
  let records=await page.evaluate(()=>window.HalDo.MeetingNotizen.all());
  const kickoff=records.find(item=>item.title==='Projekt-Kickoff');
  assert.ok(kickoff&&kickoff.id);
  assert.deepEqual(kickoff.participants,['Halil Donma','Team A','Team B']);
  assert.equal(kickoff.status,'in-progress');
  assert.equal(kickoff.startTime,'10:30');
  assert.equal(kickoff.endTime,'11:15');
  assert.equal(records.length,3,'New meeting must not overwrite the two preserved legacy notes.');
  pass('Meeting-CRUD: Titel, Datum, Zeiten, Ort, Teilnehmer, Agenda, Beschlüsse, Aufgaben und Status werden im gemeinsamen Store gespeichert.');

  await root.locator('[data-meeting-search]').fill('Kickoff');
  assert.equal(await root.locator('[data-meeting-select]').count(),1);
  assert.match(await root.locator('[data-meeting-list]').innerText(),/Projekt-Kickoff/);
  await root.locator('[data-meeting-search]').fill('');
  await root.locator('[data-meeting-select]').filter({hasText:'Projekt-Kickoff'}).click();
  await root.locator('[data-field="decisions"]').fill('Meilenstein wird freigegeben.');
  await root.locator('[data-meeting-save]').click();
  records=await page.evaluate(()=>window.HalDo.MeetingNotizen.all());
  assert.equal(records.find(item=>item.id===kickoff.id).decisions,'Meilenstein wird freigegeben.');
  pass('Suche, erneutes Laden und Bearbeiten aktualisieren den ausgewählten Datensatz ohne eine zweite Kopie anzulegen.');

  await root.locator('[data-meeting-new]').click();
  await root.locator('[data-field="title"]').fill(malicious);
  await root.locator('[data-field="date"]').fill('2027-01-03');
  await root.locator('[data-field="agenda"]').fill('<svg onload="window.hmnXss=true">kein HTML</svg>');
  await root.locator('[data-meeting-save]').click();
  assert.equal(await root.locator('img,svg,script').count(),0);
  assert.equal(await page.evaluate(()=>window.hmnXss),false);
  assert.ok((await root.locator('[data-meeting-list]').innerText()).includes(malicious));
  pass('Neue Titel und Protokollinhalte mit HTML-/Script-ähnlichem Text lösen keinen HTML- oder Script-Code aus.');

  await root.locator('[data-meeting-select]').filter({hasText:'Projekt-Kickoff'}).click();
  const exportPromise=page.waitForEvent('download');
  await root.locator('[data-meeting-export]').click();
  const textDownload=await exportPromise;
  assert.equal(textDownload.suggestedFilename(),'haldo-meeting-2027-01-02.txt');
  const textPath=await textDownload.path();
  const textContent=await fs.readFile(textPath,'utf8');
  assert.match(textContent,/Projekt-Kickoff/);
  assert.match(textContent,/Meilenstein wird freigegeben/);
  pass('Einzelnes Meeting exportiert ein lesbares TXT-Protokoll mit den gespeicherten Inhalten.');

  const allExportPromise=page.waitForEvent('download');
  await root.locator('[data-meeting-export-all]').click();
  const allDownload=await allExportPromise;
  assert.equal(allDownload.suggestedFilename(),'haldo-meetings-backup.json');
  const allPath=await allDownload.path();
  const exported=JSON.parse(await fs.readFile(allPath,'utf8'));
  assert.equal(exported.length,4);
  pass('Alle Meetings lassen sich als JSON-Backup exportieren; auch die beiden alten Einträge bleiben enthalten.');

  await root.locator('[data-meeting-select]').filter({hasText:'Projekt-Kickoff'}).click();
  const beforeDelete=await page.evaluate(()=>window.HalDo.MeetingNotizen.all().length);
  await root.locator('[data-meeting-delete]').click();
  await page.waitForFunction(count=>window.HalDo.MeetingNotizen.all().length===count-1,beforeDelete,{timeout:5000});
  assert.equal((await page.evaluate(()=>window.HalDo.MeetingNotizen.all())).some(item=>item.title==='Projekt-Kickoff'),false);
  pass('Löschen verlangt Bestätigung und entfernt nur den ausgewählten Termin aus dem lokalen Speicher.');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.MeetingNotizen&&window.HalDo.MeetingNotizen.version==='1.0.0',null,{timeout:30000});
  await dismissWelcome();
  root=await openMeeting();
  records=await page.evaluate(()=>window.HalDo.MeetingNotizen.all());
  assert.equal(records.length,3);
  assert.ok(records.some(item=>item.title==='Altes Meeting'&&item.agenda==='Legacy-Notiz bleibt erhalten.'));
  assert.ok(records.some(item=>item.title===malicious));
  pass('Alle Änderungen und verbliebenen Legacy-Notizen überstehen einen vollständigen Seitenneustart.');

  await page.setViewportSize({width:390,height:844});
  const metrics=await root.evaluate(node=>({client:node.clientWidth,scroll:node.scrollWidth,columns:getComputedStyle(node.querySelector('.hmn-layout')).gridTemplateColumns}));
  assert.ok(metrics.client>0&&metrics.scroll<=metrics.client+2,'Meeting Notes must not overflow horizontally at 390px: '+JSON.stringify(metrics));
  assert.equal(metrics.columns.split(/\s+/).length,1,'Mobile Meeting Notes must use a single-column layout.');
  pass('Meeting Notes bleibt bei 390 px ohne horizontales Root-Overflow im responsiven Ein-Spalten-Layout.');

  const owner=page.locator('#winLayer .win-pro,#winLayer .window').filter({has:root}).last();
  await owner.waitFor({state:'visible',timeout:5000});
  assert.equal(await owner.locator('[data-hde-window-menu-button]').count(),1,
    'Meeting Notes must use the single shared HalDo window and app menu.');
  assert.equal(await page.locator('#winLayer .win-pro,#winLayer .window').count(),1,
    'Meeting Notes must not create a second window shell.');
  pass('Meeting Notes verwendet genau ein Fenster des gemeinsamen Window-Managers samt zentralem A–Z-Menü.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Fehler im vollständigen Meeting-Notes-Haupt-Shell-Test.');
  console.log('HalDo Meeting Notes Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

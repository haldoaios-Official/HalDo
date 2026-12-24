import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp'
};
const checks=[];
const pageErrors=[];
const externalRequests=[];
let browser;
let page;

function pass(message){checks.push(message);console.log('PASS '+message);}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const file=path.resolve(ROOT,'.'+pathname);
    if(file!==ROOT&&!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
    const stat=await fs.stat(file);
    if(!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
});

async function readyAndCloseWelcome(){
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Registry&&
    window.HalDo.Win&&typeof window.HalDo.Launch==='function'&&
    window.HalDo.WorldClock&&typeof window.HalDo.WorldClock.open==='function'&&
    window.HalDo.worldclock&&typeof window.HalDo.worldclock.open==='function',null,{timeout:30000});
  await wait(350);
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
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
}

async function instrumentClockInterval(){
  await page.evaluate(()=>{
    const tracker={created:[],cleared:[]};
    const originalSet=window.setInterval;
    const originalClear=window.clearInterval;
    window.__haldoWorldClockIntervals=tracker;
    window.setInterval=function(callback,delay,...args){
      const id=originalSet.call(window,callback,delay,...args);
      if(Number(delay)===1000)tracker.created.push({id,stack:(new Error().stack||'')});
      return id;
    };
    window.clearInterval=function(id){
      if(tracker.created.some(item=>item.id===id))tracker.cleared.push(id);
      return originalClear.call(window,id);
    };
  });
}

async function launchWorldClock(){
  const launch=await page.evaluate(()=>{
    const H=window.HalDo;
    const matches=H.Registry.featured.filter(item=>item&&item.id==='worldclock');
    if(matches.length!==1)throw new Error('Expected exactly one existing worldclock Registry entry, got '+matches.length);
    const app=matches[0];
    H.Launch(app);
    return {name:app.n||app.name||app.id};
  });
  const root=page.locator('[data-hd-app="worldclock"]').last();
  await root.waitFor({state:'visible',timeout:15000});
  await root.locator('.hdwc-card').first().waitFor({state:'visible'});
  await wait(300);
  assert.equal(await page.locator('#haldo-v161-welcome[data-haldo-app-welcome]').count(),0,
    'Normal app launches must open the real World Clock directly without a second full-screen app Welcome.');

  const worldClockWindow=page.locator('#winLayer .window, #winLayer .win-pro').filter({has:root});
  const appMenuButton=worldClockWindow.locator('[data-hde-window-menu-button]');
  await appMenuButton.waitFor({state:'visible',timeout:7000});
  await appMenuButton.click();
  const appMenu=worldClockWindow.locator('[data-hde-window-menu-panel]');
  await appMenu.waitFor({state:'visible'});
  await appMenu.locator('[data-hde-menu-search]').fill('Hinzufügen');
  const addAction=appMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await addAction.count(),1,
    'The shared per-app A-Z menu must expose the real World Clock add action exactly once.');
  assert.match(await addAction.first().innerText(),/Hinzufügen/);
  await appMenu.locator('[data-hde-menu-search]').fill('Berlin entfernen');
  const removeBerlin=appMenu.locator('[data-hde-app-menu-item]:visible');
  assert.equal(await removeBerlin.count(),1,
    'The shared per-app A-Z menu must expose the real city-specific remove action.');
  assert.match(await removeBerlin.first().innerText(),/Berlin entfernen/);
  await appMenuButton.click();
  await appMenu.waitFor({state:'hidden'});
  return {root,launch};
}

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  browser=await chromium.launch({headless:true});
  page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('request',request=>{
    if(/^https?:\/\//i.test(request.url())&&!request.url().startsWith('http://127.0.0.1:'))externalRequests.push(request.url());
  });
  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  await readyAndCloseWelcome();
  const externalBeforeFirstClock=externalRequests.length;

  const staticContract=await page.evaluate(()=>{
    const H=window.HalDo;
    const app=H.Registry.featured.filter(item=>item&&item.id==='worldclock');
    return {
      registryCount:app.length,
      moduleFor:H.SystemV157&&H.SystemV157.moduleFor('worldclock'),
      canLaunch:!!(H.SystemV157&&H.SystemV157.canLaunch('worldclock')),
      aliasesShareApi:H.WorldClock===H.worldclock,
      settingsHandler:typeof H.WorldClock.open,
      shellScriptCount:[...document.scripts].filter(script=>script.src.endsWith('/HalDo/apps/personal/haldo-world-clock.js')).length
    };
  });
  assert.equal(staticContract.registryCount,1,'World Clock must retain exactly one existing Registry ID.');
  assert.equal(staticContract.moduleFor,'WorldClock','The central dispatcher must name the canonical WorldClock module.');
  assert.equal(staticContract.canLaunch,true,'The existing worldclock app must be launchable.');
  assert.equal(staticContract.aliasesShareApi,true,'Registry and Settings must use the same WorldClock API.');
  assert.equal(staticContract.settingsHandler,'function');
  assert.equal(staticContract.shellScriptCount,1,'The World Clock module must load exactly once in the main shell.');
  pass('World Clock keeps exactly one existing Registry ID and is routed through the shared dispatcher and Settings alias.');

  const dst=await page.evaluate(()=>{
    const api=window.HalDo.WorldClock;
    return {
      winter:api.formatAt('America/New_York',new Date('2026-01-15T12:00:00Z'),'h23').offset,
      summer:api.formatAt('America/New_York',new Date('2026-07-15T12:00:00Z'),'h23').offset,
      alias:api.normalizeTimeZone('US/Eastern')
    };
  });
  assert.match(dst.winter,/GMT-5/,'New York must use standard time in January.');
  assert.match(dst.summer,/GMT-4/,'New York must use daylight time in July.');
  assert.notEqual(dst.winter,dst.summer,'The IANA time-zone engine must account for daylight saving time.');
  pass('IANA-Zeitzonenregeln berechnen den Wechsel New Yorks von GMT-5 im Januar zu GMT-4 im Juli automatisch.');

  await page.evaluate(()=>localStorage.removeItem('haldo_personal_world_clock_v1'));
  await instrumentClockInterval();
  const first=await launchWorldClock();
  const root=first.root;
  assert.equal(await root.locator('.hdwc-card').count(),4);
  const defaultLabels=await root.locator('.hdwc-city').allTextContents();
  assert.deepEqual(defaultLabels,['Berlin','London','New York','Tokyo']);
  const intervalInfo=await page.evaluate(()=>{
    const items=window.__haldoWorldClockIntervals.created;
    return items.filter(item=>item.stack.includes('haldo-world-clock.js')).map(item=>item.id);
  });
  assert.ok(intervalInfo.length>0,'The live world clock must own a one-second interval.');
  pass('Der echte Registry-Start öffnet vier Standardorte; die Uhr aktualisiert sich über einen eigenen Sekunden-Timer.');

  const berlinTime=root.locator('[data-wc-card][data-wc-zone="Europe/Berlin"] [data-wc-time]');
  const initialTime=await berlinTime.innerText();
  await page.waitForFunction(({before})=>{
    const node=document.querySelector('[data-hd-app="worldclock"] [data-wc-card][data-wc-zone="Europe/Berlin"] [data-wc-time]');
    return !!node&&node.textContent!==before;
  },{before:initialTime},{timeout:3500});
  pass('Die sichtbare Ortszeit aktualisiert sich im laufenden Fenster mindestens einmal pro Sekunde.');

  await root.locator('[data-wc-custom-zone]').fill('Australia/Sydney');
  await root.locator('[data-wc-display-label]').fill('Sydney');
  await root.locator('[data-wc-add]').click();
  await root.locator('[data-wc-card][data-wc-zone="Australia/Sydney"]').waitFor({state:'visible'});
  assert.equal(await root.locator('.hdwc-card').count(),5);
  pass('Eine benutzerdefinierte IANA-Zeitzone mit eigenem Anzeigenamen lässt sich hinzufügen.');

  await root.locator('[data-wc-custom-zone]').fill(dst.alias==='America/New_York'?'US/Eastern':'America/New_York');
  await root.locator('[data-wc-display-label]').fill('Doppelter Ort');
  await root.locator('[data-wc-add]').click();
  assert.match(await root.locator('[data-wc-status]').innerText(),/bereits/i);
  assert.equal(await root.locator('.hdwc-card').count(),5);
  pass('Doppelte Zeitzonen werden auch bei einem bereits gespeicherten Ort abgewiesen.');

  await root.locator('[data-wc-custom-zone]').fill('Mars/Olympus_Mons');
  await root.locator('[data-wc-display-label]').fill('Mars');
  await root.locator('[data-wc-add]').click();
  assert.match(await root.locator('[data-wc-status]').innerText(),/ungültig/i);
  assert.equal(await root.locator('.hdwc-card').count(),5);
  pass('Ungültige IANA-Zeitzonen werden ohne Änderung des gespeicherten Zustands abgewiesen.');

  const hostileLabel='<img src=x onerror=alert(1)> Auckland';
  await root.locator('[data-wc-custom-zone]').fill('Pacific/Auckland');
  await root.locator('[data-wc-display-label]').fill(hostileLabel);
  await root.locator('[data-wc-add]').click();
  const auckland=root.locator('[data-wc-card][data-wc-zone="Pacific/Auckland"]');
  await auckland.waitFor({state:'visible'});
  assert.match(await auckland.innerText(),/<img src=x onerror=alert\(1\)> Auckland/);
  assert.equal(await root.locator('[data-wc-card] img').count(),0,'Untrusted city labels must remain plain text.');
  pass('Ortsnamen mit HTML-ähnlichem Inhalt werden sicher als Text statt als Markup dargestellt.');

  await root.locator('[data-wc-search]').fill('Auckland');
  assert.equal(await root.locator('.hdwc-card').count(),1);
  assert.equal(await root.locator('[data-wc-count]').innerText(),'1 von 6 Orten');
  await root.locator('[data-wc-search]').fill('');
  assert.equal(await root.locator('.hdwc-card').count(),6);
  pass('Die lokale Suche filtert Ortsname und Zeitzone und stellt alle Karten wieder her, sobald der Filter leer ist.');

  await root.locator('[data-wc-cycle]').click();
  assert.equal(await root.locator('[data-wc-cycle]').getAttribute('aria-pressed'),'true');
  await root.locator('[data-wc-card][data-wc-zone="Australia/Sydney"] [data-wc-remove]').click();
  await root.locator('[data-wc-card][data-wc-zone="Australia/Sydney"]').waitFor({state:'detached'});
  assert.equal(await root.locator('.hdwc-card').count(),5);
  const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_personal_world_clock_v1')||'null'));
  assert.ok(persisted);
  assert.equal(persisted.hourCycle,'h12');
  assert.ok(persisted.zones.some(item=>item.zone==='Pacific/Auckland'&&item.label==='<img src=x onerror=alert(1)> Auckland'));
  assert.equal(persisted.zones.some(item=>item.zone==='Australia/Sydney'),false);
  pass('12-/24-Stunden-Einstellung sowie Hinzufügen und Entfernen von Orten werden lokal und read-back-verifiziert gespeichert.');

  const countBeforeStorageFailure=await root.locator('.hdwc-card').count();
  await page.evaluate(()=>{
    window.__haldoWorldClockOriginalSetOrThrow=window.HalDo.Store.setOrThrow;
    window.HalDo.Store.setOrThrow=function(){throw new Error('simulated quota failure');};
  });
  await root.locator('[data-wc-custom-zone]').fill('Europe/Rome');
  await root.locator('[data-wc-display-label]').fill('Rom');
  await root.locator('[data-wc-add]').click();
  assert.match(await root.locator('[data-wc-status]').innerText(),/simulated quota failure/);
  assert.equal(await root.locator('.hdwc-card').count(),countBeforeStorageFailure);
  await page.evaluate(()=>{
    window.HalDo.Store.setOrThrow=window.__haldoWorldClockOriginalSetOrThrow;
    delete window.__haldoWorldClockOriginalSetOrThrow;
  });
  pass('Ein echter simulierter Speicherfehler wird sichtbar und ändert den letzten bestätigten Zustand nicht.');

  await page.setViewportSize({width:390,height:844});
  const mobile=await root.evaluate(node=>{
    const grid=node.querySelector('[data-wc-cards]');
    return {
      rootWidth:node.clientWidth,
      rootScrollWidth:node.scrollWidth,
      gridColumns:grid?getComputedStyle(grid).gridTemplateColumns.split(/\\s+/).length:0,
      documentWidth:document.documentElement.clientWidth,
      documentScrollWidth:document.documentElement.scrollWidth
    };
  });
  assert.ok(mobile.rootWidth>0);
  assert.ok(mobile.rootScrollWidth<=mobile.rootWidth+1,'The World Clock root must not overflow horizontally at 390 px.');
  assert.equal(mobile.gridColumns,1,'World Clock cards must stack in one column on a narrow phone viewport.');
  assert.ok(mobile.documentScrollWidth<=mobile.documentWidth+1,'The page must not gain horizontal overflow.');
  pass('Die Weltuhr bleibt bei 390 px mobil bedienbar, mit einer Karten-Spalte und ohne horizontales Overflow.');

  const windowId=await root.evaluate(node=>node.closest('.win-pro,.window,.window-pro')?.id||'');
  assert.ok(windowId,'The launched World Clock must belong to a closable shared OS window.');
  const worldClockTimer=intervalInfo[0];
  await page.evaluate(id=>window.HalDo.Win.close(id),windowId);
  await root.waitFor({state:'detached',timeout:7000});
  await page.waitForFunction(id=>window.__haldoWorldClockIntervals.cleared.includes(id),worldClockTimer,{timeout:7000});
  pass('Beim Schließen des echten HalDo-Fensters wird der Weltuhr-Intervall-Timer zuverlässig beendet.');

  assert.equal(externalRequests.length,externalBeforeFirstClock,'The first World Clock session must not make external requests.');
  await page.reload({waitUntil:'domcontentloaded'});
  await readyAndCloseWelcome();
  const externalBeforeReopenedClock=externalRequests.length;
  const reopened=await launchWorldClock();
  assert.equal(await reopened.root.locator('.hdwc-card').count(),5);
  assert.equal(await reopened.root.locator('[data-wc-cycle]').getAttribute('aria-pressed'),'true');
  assert.ok(await reopened.root.locator('[data-wc-card][data-wc-zone="Pacific/Auckland"]').count());
  assert.equal(await reopened.root.locator('[data-wc-card][data-wc-zone="Australia/Sydney"]').count(),0);
  pass('Ortsliste und Stundenformat überstehen einen vollständigen Seitenneustart und erneuten Registry-Start.');

  assert.equal(externalRequests.length,externalBeforeReopenedClock,'The reopened World Clock must not make external requests.');
  assert.deepEqual(pageErrors,[],'No uncaught browser errors: '+pageErrors.join(' | '));
  pass('Weltuhr arbeitet ohne externe Netzaufrufe und ohne ungefangene Browserfehler.');
  console.log('HalDo World Clock main-shell Chromium: '+checks.length+'/'+checks.length+' checks passed.');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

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
    window.HalDo.datecalc&&typeof window.HalDo.datecalc.open==='function'&&
    window.HalDo.analyzer&&typeof window.HalDo.analyzer.open==='function'&&
    window.HalDo['device-info']&&typeof window.HalDo['device-info'].open==='function',null,{timeout:30000});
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
async function launch(appId){
  const registry=await page.evaluate(id=>{
    const H=window.HalDo;
    const matches=H.Registry.featured.filter(item=>item&&item.id===id);
    if(matches.length!==1)throw new Error('Expected exactly one Registry entry for '+id+', got '+matches.length);
    const app=matches[0];
    // The full Registry audit separately tests the real H.Launch + app-Welcome flow.
    // Use its direct dispatcher here so this focused test measures the app workspace,
    // not an unaccepted welcome overlay.
    const launchDirect=typeof H.LaunchDirect==='function'?H.LaunchDirect:H.Launch;
    launchDirect.call(H,app);
    return {name:app.n||app.name||app.id};
  },appId);
  const root=page.locator('[data-hd-app="'+appId+'"]').last();
  await root.waitFor({state:'visible',timeout:15000});
  return {root,registry};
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
  await page.evaluate(()=>{if(window.HalDo.Sound&&typeof window.HalDo.Sound.setEnabled==='function')window.HalDo.Sound.setEnabled(false);});

  const registryCounts=await page.evaluate(ids=>Object.fromEntries(ids.map(id=>[
    id,window.HalDo.Registry.featured.filter(app=>app&&app.id===id).length
  ])),['datecalc','analyzer','device-info']);
  assert.deepEqual(registryCounts,{'datecalc':1,'analyzer':1,'device-info':1},
    'The three existing app IDs must remain unique; this change must not add duplicate Registry entries.');
  assert.equal(await page.evaluate(()=>window.HalDo.datecalc.isGenericFallback),false);
  assert.equal(await page.evaluate(()=>window.HalDo.analyzer.isGenericFallback),false);
  assert.equal(await page.evaluate(()=>window.HalDo['device-info'].isGenericFallback),false);
  pass('Die drei vorhandenen Registry-IDs datecalc, analyzer und device-info bleiben eindeutig und besitzen echte App-Implementierungen.');

  await page.evaluate(()=>localStorage.removeItem('haldo_personal_datecalc_history_v1'));
  const dateLaunch=await launch('datecalc');
  const dateRoot=dateLaunch.root;
  await dateRoot.locator('[data-dc-base]').fill('2024-01-31');
  await dateRoot.locator('[data-dc-amount]').fill('1');
  await dateRoot.locator('[data-dc-unit]').selectOption('months');
  await dateRoot.locator('[data-dc-calculate]').click();
  assert.match(await dateRoot.locator('[data-dc-result]').innerText(),/2024-02-29/,
    'Adding one month to 31 January in leap year 2024 must clamp to 29 February.');
  pass('Datumsrechner: Monatsarithmetik begrenzt den 31. Januar 2024 korrekt auf den 29. Februar 2024.');

  await dateRoot.locator('[data-dc-tab="difference"]').click();
  await dateRoot.locator('[data-dc-start]').fill('2026-01-02');
  await dateRoot.locator('[data-dc-end]').fill('2026-01-05');
  await dateRoot.locator('[data-dc-gap-calc]').click();
  const gap=await dateRoot.locator('[data-dc-result]').innerText();
  assert.match(gap,/3 Kalendertage/);
  assert.match(gap,/1 Arbeitstag/);
  pass('Datumsrechner: Kalenderabstand und Arbeitstage werden korrekt berechnet; der Starttag wird ausdrücklich nicht doppelt gezählt.');

  await dateRoot.locator('[data-dc-tab="calendar"]').click();
  await dateRoot.locator('[data-dc-info-date]').fill('2024-02-29');
  await dateRoot.locator('[data-dc-info-calc]').click();
  const leap=await dateRoot.locator('[data-dc-result]').innerText();
  assert.match(leap,/Donnerstag/);
  assert.match(leap,/ISO-KW 9/);
  assert.match(leap,/Schaltjahr/);
  const dateHistory=await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_personal_datecalc_history_v1')||'[]'));
  assert.equal(dateHistory.length,3);
  assert.ok(dateHistory.every(item=>typeof item.result==='string'&&!('originalText' in item)));
  pass('Datumsrechner: ISO-Kalenderwoche, Schaltjahr und lokaler Berechnungsverlauf sind nachgewiesen.');

  await page.reload({waitUntil:'domcontentloaded'});
  await readyAndCloseWelcome();
  const dateReload=await launch('datecalc');
  assert.match(await dateReload.root.locator('[data-dc-history-count]').innerText(),/3 gespeichert/);
  await dateReload.root.locator('[data-dc-clear-history]').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_personal_datecalc_history_v1')||'null')),[]);
  pass('Datumsrechner: Verlauf bleibt nach einem echten Seitenneustart erhalten und lässt sich löschen.');

  await page.evaluate(()=>localStorage.removeItem('haldo_personal_text_analyzer_history_v1'));
  const analyzerLaunch=await launch('analyzer');
  const analyzer=analyzerLaunch.root;
  const sourceText='Äpfel und Bäume. Äpfel sind schön!\n\nEin zweiter Absatz enthält Wörter.';
  await analyzer.locator('[data-ta-title]').fill('<img src=x onerror=alert(1)> Report');
  await analyzer.locator('[data-ta-text]').fill(sourceText);
  assert.equal(await analyzer.locator('[data-ta-words]').innerText(),'11');
  assert.equal(await analyzer.locator('[data-ta-sentences]').innerText(),'2');
  assert.equal(await analyzer.locator('[data-ta-paragraphs]').innerText(),'2');
  assert.match(await analyzer.locator('[data-ta-top-words]').innerText(),/äpfel[\s\S]*2×/i);
  await analyzer.locator('[data-ta-save]').click();
  assert.match(await analyzer.locator('[data-ta-status]').innerText(),/Originaltext wurde nicht gespeichert/);
  assert.equal(await analyzer.locator('[data-ta-history] img').count(),0,
    'Untrusted title text must be rendered as text and never parsed as HTML.');
  assert.match(await analyzer.locator('[data-ta-history]').innerText(),/<img src=x onerror=alert\(1\)> Report/);
  const analyzerStorage=await page.evaluate(()=>localStorage.getItem('haldo_personal_text_analyzer_history_v1'));
  assert.ok(analyzerStorage);
  assert.equal(analyzerStorage.includes('Äpfel'),false,'The original source text must not be stored in analysis history.');
  assert.equal(analyzerStorage.includes('Bäume'),false,'The original source text must not be stored in analysis history.');
  pass('Text Analyzer: Unicode-Wortzählung, Sätze, Absätze und häufige Wörter funktionieren; gespeichert werden nur Statistiken.');

  await page.reload({waitUntil:'domcontentloaded'});
  await readyAndCloseWelcome();
  const analyzerReload=await launch('analyzer');
  assert.match(await analyzerReload.root.locator('[data-ta-history]').innerText(),/<img src=x onerror=alert\(1\)> Report/);
  assert.equal(await analyzerReload.root.locator('[data-ta-history] img').count(),0);
  await analyzerReload.root.locator('[data-ta-clear-history]').click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_personal_text_analyzer_history_v1')||'null')),[]);
  pass('Text Analyzer: ausschließlich die Zusammenfassung übersteht den Seitenneustart; Verlaufsdaten werden sicher als Text dargestellt und löschbar gehalten.');

  await page.evaluate(()=>{
    window.__haldoDeviceInfoCaptureCalls=0;
    const media=navigator.mediaDevices;
    if(media){
      try{
        Object.defineProperty(media,'getUserMedia',{
          configurable:true,
          value:function(){window.__haldoDeviceInfoCaptureCalls+=1;return Promise.reject(new Error('Unexpected capture attempt')); }
        });
      }catch(_){}
    }
  });
  const externalBefore=externalRequests.length;
  const deviceLaunch=await launch('device-info');
  const device=deviceLaunch.root;
  await device.locator('[data-di-status]').waitFor({state:'visible'});
  assert.match(await device.innerText(),/Browser und Gerät/);
  assert.match(await device.innerText(),/Browser-Funktionen/);
  assert.match(await device.innerText(),/werden hier nicht gestartet oder abgefragt/);
  assert.match(await device.innerText(),/Bildschirm/);
  await device.locator('[data-di-refresh]').click();
  await device.locator('[data-di-status]').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>window.__haldoDeviceInfoCaptureCalls),0,
    'Read-only Device Info must never call getUserMedia.');
  assert.equal(externalRequests.length,externalBefore,
    'Device Info must not make any external network request.');
  pass('Geräte-Info: nur lesender Browser-Snapshot, keine Kamera-/Mikrofonaktivierung und keine externen Netzaufrufe.');

  await page.setViewportSize({width:390,height:844});
  const metrics=await device.evaluate(root=>{
    const grid=root.querySelector('.hddi-grid');
    return {clientWidth:root.clientWidth,scrollWidth:root.scrollWidth,gridColumns:grid?getComputedStyle(grid).gridTemplateColumns:''};
  });
  assert.ok(metrics.clientWidth>0);
  assert.equal(metrics.gridColumns.split(/\s+/).length,1,
    'The compact layout should expose a single responsive grid column at narrow widths.');
  pass('Geräte-Info: mobile Darstellung bleibt im schmalen Viewport mit responsivem Ein-Spalten-Raster bedienbar.');

  assert.deepEqual(pageErrors,[],'No uncaught browser errors: '+pageErrors.join(' | '));
  pass('Alle drei Apps laufen in der echten HalDo-Haupt-Shell ohne ungefangene JavaScript-Fehler.');
  console.log('HalDo Personal Productivity Apps: '+checks.length+'/'+checks.length+' checks passed.');
} finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

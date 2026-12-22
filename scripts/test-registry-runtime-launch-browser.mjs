import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { stat, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
    const file=path.resolve(ROOT,'.'+routePath);
    if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
    const info=await stat(file);
    if(!info.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
});

let browser;
const pageErrors=[];
const report={startedAt:new Date().toISOString(),registryCount:0,viewports:[],launchExceptions:[],launchFailures:[],notImplemented:[],opened:[],noVisibleWindow:[],genericGreetingWindows:[],appWelcomeOverlays:[],registryClickFailures:[],pageErrors:[]};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('dialog',dialog=>dialog.dismiss().catch(()=>{}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Registry&&Array.isArray(window.HalDo.Registry.featured)&&typeof window.HalDo.Launch==='function'&&window.HalDo.Win, null,{timeout:45000});
  await page.waitForTimeout(600);
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.isVisible().catch(()=>false)){
    const primary=welcome.locator('.h161-button').first();
    await primary.waitFor({state:'visible',timeout:10000});
    await primary.evaluate(element=>element.click());
    await welcome.waitFor({state:'detached',timeout:10000});
  }

  const registry=await page.evaluate(()=>window.HalDo.Registry.featured.map(app=>({id:String(app.id||''),name:String(app.n||app.name||app.id||'')})).filter(app=>app.id));
  const ids=[...new Set(registry.map(app=>app.id))];
  assert.ok(ids.length>0,'The live Registry must contain app IDs.');
  assert.equal(ids.length,registry.length,'The live Registry must not contain duplicate app IDs.');
  report.registryCount=ids.length;

  for(const viewport of [{name:'desktop',width:1440,height:1000},{name:'mobile',width:390,height:844}]){
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    const result={...viewport,checked:0,opened:0,explicitlyUnavailable:0,noVisibleWindow:0,registryClicks:0,registrySearchFallbacks:0,legacyTileFallbacks:0,timings:[]};
    // Keep exactly one AppBrowser window alive for this viewport. Close only
    // newly opened app windows after each measurement; this avoids 200 global
    // close/reopen cycles while still isolating every launch result.
    await page.evaluate(()=>{
      const H=window.HalDo;
      for(const node of [...document.querySelectorAll('#winLayer .win-pro,.window')]){
        if(node.id&&H?.Win&&typeof H.Win.close==='function')H.Win.close(node.id);
      }
    });
    await page.waitForFunction(()=>document.querySelectorAll('#winLayer .win-pro,#winLayer .window').length===0,null,{timeout:7000});
    const registryOpenResult=await page.evaluate(()=>{
      const H=window.HalDo;
      if(!H.AppBrowser||typeof H.AppBrowser.open!=='function')throw new Error('The live AppBrowser entry point is unavailable.');
      const before=[...(document.getElementById('winLayer')?.querySelectorAll('.win-pro,.window')||[])].map(node=>({id:node.id,className:node.className}));
      const result=H.AppBrowser.open();
      return {result:result===undefined?'undefined':String(result),before,openType:String(H.AppBrowser.open).slice(0,600)};
    });
    await page.waitForTimeout(250);
    const registryDebug=await page.evaluate(openResult=>{
      const layer=document.getElementById('winLayer');
      const nodes=[...(layer?.querySelectorAll('.win-pro,.window')||[])];
      const visible=node=>{const style=getComputedStyle(node),rect=node.getBoundingClientRect();return style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.height>0;};
      return {
        openResult,
        layerExists:!!layer,
        windows:nodes.map(node=>({id:node.id,className:String(node.className),visible:visible(node),body:node.querySelector('.win-body-pro,.window-body')?.innerText?.slice(0,180)||node.innerText?.slice(0,180)||''})),
        searchFields:layer?.querySelectorAll('[data-registry-search]').length||0,
        launchTiles:layer?.querySelectorAll('[data-launch]').length||0,
        appBrowserKeys:Object.keys(window.HalDo?.AppBrowser||{})
      };
    },registryOpenResult);
    console.log('[Registry audit debug] '+JSON.stringify(registryDebug));
    // The AppBrowser's mount root is generated inside the shared window body.
    // Scope discovery to the newly opened top-level window, then confirm the
    // actual search control exists before beginning the 100-app click audit.
    const registryWindow=page.locator('#winLayer .win-pro, #winLayer .window').last();
    await registryWindow.locator('[data-registry-search]').waitFor({state:'visible',timeout:9000});
    const registryWindowId=await registryWindow.getAttribute('id');
    const registryRoot=registryWindow.locator('.win-body-pro').first();
    assert.ok(registryWindowId&&await registryRoot.locator('[data-registry-search]').count(),
      'The live AppBrowser must expose its search field inside the newly opened shared window.');
    const closeAppWindows=async()=>{
      await page.evaluate(rootWindowId=>{
        const H=window.HalDo,layer=document.getElementById('winLayer');
        const nodes=[...(layer?.querySelectorAll('.win-pro,.window')||[])].filter(node=>node.id!==rootWindowId);
        for(const node of nodes){
          if(node.id&&H?.Win&&typeof H.Win.close==='function')H.Win.close(node.id);
          else node.remove();
        }
      },registryWindowId);
      await page.waitForFunction(rootWindowId=>{
        const layer=document.getElementById('winLayer');
        return [...(layer?.querySelectorAll('.win-pro,.window')||[])].every(node=>node.id===rootWindowId);
      },registryWindowId,{timeout:5000});
    };
    for(const [appIndex,app] of registry.entries()){
      const attemptStarted=Date.now();
      console.log(`[Registry audit] ${viewport.name} ${appIndex+1}/${registry.length}: ${app.id}`);
      try{
        const launchSelector='[data-launch="'+app.id+'"]';
        const tileCountAtOpen=await registryRoot.locator('[data-launch]').count();
        let launchTile=registryRoot.locator(launchSelector+':visible').last();
        if(!(await launchTile.count())){
          const searchBox=registryRoot.locator('[data-registry-search]:visible').last();
          if(await searchBox.count()){
            await searchBox.fill(app.id);
            result.registrySearchFallbacks++;
            await registryRoot.locator(launchSelector+':visible').last().waitFor({state:'visible',timeout:6000});
            launchTile=registryRoot.locator(launchSelector+':visible').last();
          }
        }
        if(!(await launchTile.count())){
          const legacySelector='[data-app="'+app.id+'"]';
          const legacyTile=registryRoot.locator(legacySelector+':visible').last();
          if(await legacyTile.count()){
            launchTile=legacyTile;
            result.legacyTileFallbacks++;
          }
        }
        if(!(await launchTile.count())){
          throw new Error('Registry entry is in the canonical Registry but has no reachable tile in the newly opened AppBrowser. Initial rendered launch tiles: '+tileCountAtOpen+'; search field: '+(await registryRoot.locator('[data-registry-search]').count())+'; legacy tile: '+(await registryRoot.locator('[data-app="'+app.id+'"]').count())+'.');
        }
        await launchTile.waitFor({state:'visible',timeout:3000});
        await page.evaluate(()=>{
          const H=window.HalDo;
          const state={calls:[],errors:[],notices:[],consoleMessages:[],greetingCalls:[]};
          state.originalLaunch=H.Launch;
          state.toast=H.Toast;
          state.originalToastShow=state.toast&&state.toast.show;
          state.originalConsoleInfo=console.info;
          state.originalGreeting=H.Greeting;
          H.__registryRuntimeAudit=state;
          H.Launch=function(app){
            state.calls.push({id:String(app&&app.id||''),name:String(app&&(app.n||app.name)||'')});
            try{return state.originalLaunch.apply(this,arguments);}
            catch(error){state.errors.push(String(error&&error.stack||error&&error.message||error));throw error;}
          };
          if(state.toast&&typeof state.originalToastShow==='function')state.toast.show=function(message,...args){state.notices.push(String(message??''));return state.originalToastShow.call(this,message,...args);};
          console.info=function(...args){state.consoleMessages.push(args.map(value=>String(value??'')).join(' '));return state.originalConsoleInfo.apply(console,args);};
          if(typeof state.originalGreeting==='function')H.Greeting=function(...args){state.greetingCalls.push(String(args[0]??''));return state.originalGreeting.apply(this,args);};
        });
        const auditMarker='data-haldo-registry-audit-existing';
        await page.evaluate(marker=>{
          const layer=document.getElementById('winLayer');
          for(const node of [...(layer?.querySelectorAll('.win-pro,.window,[role="dialog"]')||[])]){
            node.removeAttribute(marker);
            const style=getComputedStyle(node),rect=node.getBoundingClientRect();
            if(style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.height>0)node.setAttribute(marker,'1');
          }
        },auditMarker);
        await launchTile.click({timeout:2500});
        result.registryClicks++;
        await sleep(250);
        const outcome=await page.evaluate(marker=>{
          const H=window.HalDo;
          const layer=document.getElementById('winLayer');
          const visible=()=>[...(layer?.querySelectorAll('.win-pro,.window,[role="dialog"]')||[])].filter(node=>{
            const style=getComputedStyle(node),rect=node.getBoundingClientRect();
            return style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.height>0;
          });
          const audit=H.__registryRuntimeAudit||{calls:[],errors:[],notices:[],consoleMessages:[],greetingCalls:[]};
          const appWelcomeOverlay=!!document.getElementById('haldo-v161-welcome');
          const windows=visible();
          const opened=windows.filter(node=>!node.hasAttribute(marker));
          const titles=opened.map(node=>({
            id:node.id||'',
            title:(node.querySelector('.win-title,.window-title,[data-window-title],header h1,header h2')?.textContent||node.getAttribute('aria-label')||'').trim().slice(0,120),
            text:(node.innerText||'').trim().slice(0,500)
          }));
          if(audit.toast&&audit.originalToastShow)audit.toast.show=audit.originalToastShow;
          if(typeof audit.originalGreeting==='function')H.Greeting=audit.originalGreeting;
          console.info=audit.originalConsoleInfo;
          H.Launch=audit.originalLaunch;
          delete H.__registryRuntimeAudit;
          const allNotices=audit.notices.concat(audit.consoleMessages);
          const unavailable=allNotices.some(message=>/noch keine eigenständige Implementierung/i.test(message));
          const failed=allNotices.some(message=>/konnte nicht gestartet|konnte nicht gefunden|nicht verfügbar/i.test(message));
          const generic=titles.filter(item=>/HalDo AI OS Pro Max\s*[–-]\s*Professionelle|Präsentiert von Halil Donma/i.test(item.text));
          return {opened:titles,notices:allNotices,greetingCalls:audit.greetingCalls,calls:audit.calls,errors:audit.errors,unavailable,failed,generic,appWelcomeOverlay};
        },auditMarker);
        result.checked++;
        if(outcome.errors.length)report.launchExceptions.push({viewport:viewport.name,id:app.id,name:app.name,error:outcome.errors.join(' | ').slice(0,1200)});
        if(!outcome.calls.some(call=>call.id===app.id)){
          report.registryClickFailures.push({viewport:viewport.name,id:app.id,name:app.name,reason:'The visible Registry tile click did not reach H.Launch for this app.',launchCalls:outcome.calls});
        }
        if(outcome.unavailable){result.explicitlyUnavailable++;report.notImplemented.push({viewport:viewport.name,id:app.id,name:app.name,notices:outcome.notices,greetingCalls:outcome.greetingCalls});}
        else if(outcome.opened.length){result.opened++;report.opened.push({viewport:viewport.name,id:app.id,name:app.name,windows:outcome.opened,launchCalls:outcome.calls});}
        else if(outcome.failed){report.launchFailures.push({viewport:viewport.name,id:app.id,name:app.name,notices:outcome.notices,launchCalls:outcome.calls});}
        else {result.noVisibleWindow++;report.noVisibleWindow.push({viewport:viewport.name,id:app.id,name:app.name,notices:outcome.notices,greetingCalls:outcome.greetingCalls,launchCalls:outcome.calls});}
        if(outcome.generic.length||outcome.greetingCalls.length)report.genericGreetingWindows.push({viewport:viewport.name,id:app.id,name:app.name,windows:outcome.generic,greetingCalls:outcome.greetingCalls,launchCalls:outcome.calls});
        if(outcome.appWelcomeOverlay)report.appWelcomeOverlays.push({viewport:viewport.name,id:app.id,name:app.name});
        result.timings.push({id:app.id,durationMs:Date.now()-attemptStarted,status:'checked'});
        if(outcome.appWelcomeOverlay)await page.evaluate(()=>window.HalDo?.WelcomeExperience?.close?.());
        await closeAppWindows();
        await registryRoot.locator('[data-registry-search]').fill('');
        await page.waitForTimeout(35);
      }catch(error){
        await page.evaluate(()=>{
          const H=window.HalDo,a=H&&H.__registryRuntimeAudit;
          if(!a)return;
          if(a.toast&&a.originalToastShow)a.toast.show=a.originalToastShow;
          if(typeof a.originalGreeting==='function')H.Greeting=a.originalGreeting;
          if(a.originalConsoleInfo)console.info=a.originalConsoleInfo;
          if(a.originalLaunch)H.Launch=a.originalLaunch;
          delete H.__registryRuntimeAudit;
        }).catch(()=>{});
        const reason=String(error&&error.stack||error&&error.message||error).slice(0,1200);
        report.registryClickFailures.push({viewport:viewport.name,id:app.id,name:app.name,reason});
        result.timings.push({id:app.id,durationMs:Date.now()-attemptStarted,status:'failed',reason:reason.slice(0,240)});
        await page.evaluate(()=>window.HalDo?.WelcomeExperience?.close?.()).catch(()=>{});
        await closeAppWindows().catch(()=>{});
        await registryRoot.locator('[data-registry-search]').fill('').catch(()=>{});
      }
    }
    await page.evaluate(id=>window.HalDo.Win.close(id),registryWindowId);
    await page.waitForFunction(id=>!document.getElementById(id),registryWindowId,{timeout:5000});
    report.viewports.push(result);
  }

  assert.deepEqual(pageErrors,[],'Uncaught browser page errors during Registry launches: '+pageErrors.join(' | '));
  assert.deepEqual(report.registryClickFailures,[],'Every Registry tile must reach its real launch handler: '+JSON.stringify(report.registryClickFailures,null,2));
  assert.deepEqual(report.launchExceptions,[],'App launch handlers must not throw or time out: '+JSON.stringify(report.launchExceptions,null,2));
  assert.deepEqual(report.launchFailures,[],'Registry entries must not fail silently or report an unavailable launch: '+JSON.stringify(report.launchFailures,null,2));
  assert.deepEqual(report.noVisibleWindow,[],'Every Registry entry must open a real window or explicitly report that it is not implemented: '+JSON.stringify(report.noVisibleWindow,null,2));
  assert.deepEqual(report.genericGreetingWindows,[],'App launches must not create generic greeting windows: '+JSON.stringify(report.genericGreetingWindows,null,2));
  assert.deepEqual(report.appWelcomeOverlays,[],'Normal app launches must not reopen the global welcome overlay: '+JSON.stringify(report.appWelcomeOverlays,null,2));
  console.log('HalDo Registry runtime launch audit: PASS');
  console.log(JSON.stringify(report,null,2));
}catch(error){
  console.error('HalDo Registry runtime launch audit: FAIL');
  console.error(JSON.stringify(report,null,2));
  throw error;
}finally{
  report.pageErrors=pageErrors;
  report.finishedAt=new Date().toISOString();
  report.result=report.registryClickFailures.length||report.launchExceptions.length||report.launchFailures.length||report.noVisibleWindow.length||report.genericGreetingWindows.length||report.appWelcomeOverlays.length||pageErrors.length?'FAIL':'PASS';
  await writeFile(path.join(ROOT,'registry-runtime-launch-report.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

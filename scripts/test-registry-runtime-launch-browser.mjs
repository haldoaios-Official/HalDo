import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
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
const report={registryCount:0,viewports:[],launchExceptions:[],launchFailures:[],notImplemented:[],opened:[],noVisibleWindow:[],genericGreetingWindows:[],registryClickFailures:[]};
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
    const result={...viewport,checked:0,opened:0,explicitlyUnavailable:0,noVisibleWindow:0,registryClicks:0};
    for(const app of registry){
      // Reset all app windows, then open the same Registry surface used by the OS.
      await page.evaluate(()=>{
        const H=window.HalDo;
        const nodes=[...document.querySelectorAll('#winLayer .win-pro,#winLayer .window')];
        for(const node of nodes){if(node.id&&H?.Win&&typeof H.Win.close==='function')H.Win.close(node.id);}
      });
      await sleep(100);
      try{
        await page.evaluate(()=>{
          const H=window.HalDo;
          if(!H.AppBrowser||typeof H.AppBrowser.open!=='function')throw new Error('The live AppBrowser entry point is unavailable.');
          H.AppBrowser.open();
        });
        await page.waitForFunction(id=>[...document.querySelectorAll('[data-launch]')].some(node=>node.getAttribute('data-launch')===id),app.id,{timeout:10000});
        const tileIndex=await page.locator('[data-launch]').evaluateAll((nodes,id)=>nodes.findIndex(node=>node.getAttribute('data-launch')===id),app.id);
        if(tileIndex<0)throw new Error('Registry tile not rendered for app ID: '+app.id);
        await page.evaluate(()=>{
          const H=window.HalDo;
          const state={calls:[],errors:[]};
          const original=H.Launch;
          H.__registryRuntimeAudit=state;
          H.Launch=function(app){
            state.calls.push({id:String(app&&app.id||''),name:String(app&&(app.n||app.name)||'')});
            try{return original.apply(this,arguments);}
            catch(error){state.errors.push(String(error&&error.stack||error&&error.message||error));throw error;}
          };
        });
        const before=await page.evaluate(()=>{
          const layer=document.getElementById('winLayer');
          const nodes=[...(layer?.querySelectorAll('.win-pro,.window,[role="dialog"]')||[])];
          return nodes.filter(node=>{
            const style=getComputedStyle(node),rect=node.getBoundingClientRect();
            return style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.height>0;
          }).map(node=>node.id||node);
        });
        await page.locator('[data-launch]').nth(tileIndex).click({timeout:8000});
        result.registryClicks++;
        await sleep(350);
        const outcome=await page.evaluate(beforeIds=>{
          const H=window.HalDo;
          const layer=document.getElementById('winLayer');
          const visible=()=>[...(layer?.querySelectorAll('.win-pro,.window,[role="dialog"]')||[])].filter(node=>{
            const style=getComputedStyle(node),rect=node.getBoundingClientRect();
            return style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.height>0;
          });
          const before=new Set(beforeIds);
          const notices=[],consoleMessages=[],greetingCalls=[];
          const toast=H.Toast,originalToastShow=toast&&toast.show;
          const originalConsoleInfo=console.info,originalGreeting=H.Greeting;
          const audit=H.__registryRuntimeAudit||{calls:[],errors:[]};
          const originalLaunch=H.Launch;
          console.info=function(...args){consoleMessages.push(args.map(value=>String(value??'')).join(' '));return originalConsoleInfo.apply(console,args);};
          if(toast&&typeof originalToastShow==='function')toast.show=function(message,...args){notices.push(String(message??''));return originalToastShow.call(this,message,...args);};
          if(typeof originalGreeting==='function')H.Greeting=function(...args){greetingCalls.push(String(args[0]??''));return originalGreeting.apply(this,args);};
          const windows=visible();
          const opened=windows.filter(node=>!before.has(node.id||node));
          const titles=opened.map(node=>({
            id:node.id||'',
            title:(node.querySelector('.win-title,.window-title,[data-window-title],header h1,header h2')?.textContent||node.getAttribute('aria-label')||'').trim().slice(0,120),
            text:(node.innerText||'').trim().slice(0,500)
          }));
          if(toast&&originalToastShow)toast.show=originalToastShow;
          if(typeof originalGreeting==='function')H.Greeting=originalGreeting;
          console.info=originalConsoleInfo;
          H.Launch=originalLaunch;
          delete H.__registryRuntimeAudit;
          const allNotices=notices.concat(consoleMessages);
          const unavailable=notices.some(message=>/noch keine eigenständige Implementierung/i.test(message))||consoleMessages.some(message=>/noch keine eigenständige Implementierung/i.test(message));
          const failed=notices.some(message=>/konnte nicht gestartet|konnte nicht gefunden|nicht verfügbar/i.test(message))||consoleMessages.some(message=>/konnte nicht gestartet|konnte nicht gefunden|nicht verfügbar/i.test(message));
          const generic=titles.filter(item=>/willkommen|welcome|begrüßung|greeting/i.test(item.title+' '+item.text.slice(0,180)));
          return {opened:titles,notices:allNotices,greetingCalls,calls:audit.calls,errors:audit.errors,unavailable,failed,generic};
        },before);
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
      }catch(error){
        report.registryClickFailures.push({viewport:viewport.name,id:app.id,name:app.name,reason:String(error&&error.stack||error&&error.message||error).slice(0,1200)});
      }
    }
    report.viewports.push(result);
  }

  assert.deepEqual(pageErrors,[],'Uncaught browser page errors during Registry launches: '+pageErrors.join(' | '));
  assert.deepEqual(report.registryClickFailures,[],'Every Registry tile must reach its real launch handler: '+JSON.stringify(report.registryClickFailures,null,2));
  assert.deepEqual(report.launchExceptions,[],'App launch handlers must not throw or time out: '+JSON.stringify(report.launchExceptions,null,2));
  assert.deepEqual(report.launchFailures,[],'Registry entries must not fail silently or report an unavailable launch: '+JSON.stringify(report.launchFailures,null,2));
  assert.deepEqual(report.noVisibleWindow,[],'Every Registry entry must open a real window or explicitly report that it is not implemented: '+JSON.stringify(report.noVisibleWindow,null,2));
  assert.deepEqual(report.genericGreetingWindows,[],'App launches must not create generic greeting windows: '+JSON.stringify(report.genericGreetingWindows,null,2));
  console.log('HalDo Registry runtime launch audit: PASS');
  console.log(JSON.stringify(report,null,2));
}catch(error){
  console.error('HalDo Registry runtime launch audit: FAIL');
  console.error(JSON.stringify(report,null,2));
  throw error;
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

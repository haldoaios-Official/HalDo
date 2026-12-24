import assert from 'node:assert/strict';
import { chromium, request as playwrightRequest } from 'playwright';

const baseURL=process.env.HALDO_PAGES_URL || 'https://haldoaios-official.github.io/HalDo/';
const appAssets=[
  'HalDo/apps/router-ai-pro/network-core.js',
  'HalDo/apps/router-ai-pro/haldo-router-ai-pro.js',
  'HalDo/apps/device-hub/haldo-device-hub.js',
  'HalDo/apps/device-hub/haldo-ai-device-bridge.js',
  'HalDo/apps/car-kitt/haldo-car-kitt.js',
  'HalDo/apps/security-camera-ai-pro/haldo-security-camera-ai-pro.js'
];

async function launchCurrentPagesApp(page,app){
  const policy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  await page.evaluate(appEntry=>window.HalDo.Launch(appEntry),app);
  const overlay=page.locator('#haldo-v161-welcome');
  if(policy!=='os-startup-only'){
    await page.waitForFunction(appId=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===appId;
    },app.id,{timeout:10000});
    await overlay.locator('.h161-button').click();
    await overlay.waitFor({state:'detached',timeout:10000});
  }else{
    await page.waitForFunction(()=>!document.getElementById('haldo-v161-welcome'),null,{timeout:5000});
  }
}
const browser=await chromium.launch({headless:true});
const errors=[];
const failedRequests=[];
const checkedResponses=[];
try{
  // Wait for this deployment to publish every required module and the Router -> Device Hub registration.
  const probe=await playwrightRequest.newContext({
    extraHTTPHeaders:{'Cache-Control':'no-cache','Pragma':'no-cache'}
  });
  let ready=false;
  let lastStatus='no response';
  for(let attempt=0;attempt<36;attempt++){
    try{
      const results=await Promise.all(appAssets.map(async asset=>{
        const url=new URL(asset,baseURL);
        url.searchParams.set('hubSmoke',String(attempt));
        const response=await probe.get(url.toString(),{timeout:10000});
        const body=await response.text();
        return {asset,status:response.status(),ok:response.ok(),body};
      }));
      const missing=results.filter(item=>!item.ok);
      const router=results.find(item=>item.asset.endsWith('/haldo-router-ai-pro.js'));
      const hub=results.find(item=>item.asset.endsWith('/haldo-device-hub.js'));
      lastStatus=missing.map(item=>item.asset+'='+item.status).join(', ') || 'all connected assets HTTP 200';
      ready=missing.length===0 &&
        !!router && router.body.includes('H.DeviceHub.registerModule') &&
        !!hub && hub.body.includes('H.DeviceHub');
      if(ready) break;
    }catch(error){lastStatus=error.message;}
    await new Promise(resolve=>setTimeout(resolve,5000));
  }
  await probe.dispose();
  assert.ok(ready,'Device Hub, Router, K.I.T.T. and camera assets were not fully published by GitHub Pages; last status: '+lastStatus);

  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('requestfailed',request=>{
    if((/\/HalDo\/apps\/(router-ai-pro|device-hub|car-kitt|security-camera-ai-pro)\//).test(request.url())){
      failedRequests.push({url:request.url(),error:request.failure()?.errorText||'request failed'});
    }
  });
  page.on('response',response=>{
    if((/\/HalDo\/apps\/(router-ai-pro|device-hub|car-kitt|security-camera-ai-pro)\//).test(response.url())){
      checkedResponses.push({url:response.url(),status:response.status()});
    }
  });

  const liveURL=new URL(baseURL); liveURL.searchParams.set('hubSmoke',String(Date.now()));
  const response=await page.goto(liveURL.toString(),{waitUntil:'domcontentloaded',timeout:60000});
  assert.ok(response&&response.ok(),'GitHub Pages main index must load, got '+(response&&response.status()));
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.NetworkCore&&window.HalDo.RouterAIPro&&window.HalDo.DeviceHub&&window.HalDo.CarKITT&&window.HalDo.SecurityCameraAI&&window.HalDo.AIDeviceBridge),null,{timeout:60000});
  assert.equal(await page.evaluate(()=>window.HalDo.NetworkCore.version),'1.0.0');
  assert.ok(await page.evaluate(()=>window.HalDo.Registry.featured.some(item=>item.id==='router-ai-pro')));
  assert.ok(await page.evaluate(()=>window.HalDo.Master.getCategoryApps('N').some(item=>item&&item.id==='router-ai-pro')));
  assert.ok(await page.evaluate(()=>window.HalDo.Registry.featured.some(item=>item.id==='car-kitt-ai-pro')));
  assert.ok(await page.evaluate(()=>window.HalDo.Registry.featured.some(item=>item.id==='security-camera-ai-pro')));
  assert.equal(await page.evaluate(()=>window.HalDo.DeviceHub.getSnapshot().moduleCount),3);

  // This smoke test targets the deployed Pages site, which can still be on
  // main while the PR is open. Dismiss only the one-time OS startup overlay.
  await page.waitForTimeout(350);
  const startupWelcome=page.locator('#haldo-v161-welcome');
  if(await startupWelcome.count()&&!(await startupWelcome.getAttribute('data-haldo-app-welcome'))){
    await startupWelcome.locator('.h161-button').first().click();
    await startupWelcome.waitFor({state:'detached',timeout:10000});
  }
  await launchCurrentPagesApp(page,{id:'router-ai-pro',n:'HalDo Router AI Pro Max Professional',i:'🌐'});
  await page.locator('.hrp').last().waitFor({state:'visible',timeout:15000});

  assert.ok(checkedResponses.some(item=>item.url.endsWith('/network-core.js')&&item.status===200),
    'Deployed Network Core script must return HTTP 200: '+JSON.stringify(checkedResponses));
  assert.ok(checkedResponses.some(item=>item.url.endsWith('/haldo-router-ai-pro.js')&&item.status===200),
    'Deployed Router AI app script must return HTTP 200: '+JSON.stringify(checkedResponses));
  for (const suffix of [
    '/device-hub/haldo-device-hub.js','/device-hub/haldo-ai-device-bridge.js',
    '/car-kitt/haldo-car-kitt.js','/security-camera-ai-pro/haldo-security-camera-ai-pro.js'
  ]) {
    assert.ok(checkedResponses.some(item=>item.url.endsWith(suffix)&&item.status===200),
      'Deployed connected-module script must return HTTP 200: '+suffix+'; responses='+JSON.stringify(checkedResponses));
  }
  await launchCurrentPagesApp(page,{id:'car-kitt-ai-pro',n:'HalDo Car K.I.T.T. AI Pro Max',i:'🚗'});
  await page.locator('.hkitt').last().waitFor({state:'visible',timeout:15000});
  await launchCurrentPagesApp(page,{id:'security-camera-ai-pro',n:'HalDo Überwachungskamera AI Pro Max',i:'📹'});
  await page.locator('.hcam').last().waitFor({state:'visible',timeout:15000});
  assert.deepEqual(failedRequests,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS GitHub Pages main index loaded: '+baseURL);
  console.log('PASS deployed Network Core, Device Hub, Jarvis bridge, K.I.T.T. and camera modules loaded with HTTP 200.');
  console.log('PASS deployed Router AI, K.I.T.T. and security camera apps open through the real HalDo launcher.');
  console.log('RESULT Pages smoke test passed.');
}catch(error){
  console.error(error);
  if(failedRequests.length)console.error('FAILED ROUTER REQUESTS',JSON.stringify(failedRequests));
  if(checkedResponses.length)console.error('ROUTER RESPONSES',JSON.stringify(checkedResponses));
  if(errors.length)console.error('BROWSER PAGE ERRORS',JSON.stringify(errors));
  process.exitCode=1;
}finally{
  await browser.close();
}

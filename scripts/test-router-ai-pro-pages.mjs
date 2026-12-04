import assert from 'node:assert/strict';
import { chromium, request as playwrightRequest } from 'playwright';

const baseURL=process.env.HALDO_PAGES_URL || 'https://haldoaios-official.github.io/HalDo/';
const appBase=new URL('HalDo/apps/router-ai-pro/',baseURL).toString();
const browser=await chromium.launch({headless:true});
const errors=[];
const failedRequests=[];
const checkedResponses=[];
try{
  // GitHub Pages deployment runs independently of the validation workflow.
  // Wait for this commit's new app files to become public before opening the shell.
  const probe=await playwrightRequest.newContext();
  let ready=false;
  let lastStatus='no response';
  for(let attempt=0;attempt<36;attempt++){
    try{
      const response=await probe.get(appBase+'network-core.js',{timeout:10000});
      lastStatus=response.status();
      if(response.ok()){ready=true;break;}
    }catch(error){lastStatus=error.message;}
    await new Promise(resolve=>setTimeout(resolve,5000));
  }
  await probe.dispose();
  assert.ok(ready,'Router AI Network Core was not published by GitHub Pages after bounded retries; last status: '+lastStatus);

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

  const response=await page.goto(baseURL,{waitUntil:'domcontentloaded',timeout:60000});
  assert.ok(response&&response.ok(),'GitHub Pages main index must load, got '+(response&&response.status()));
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.NetworkCore&&window.HalDo.RouterAIPro&&window.HalDo.DeviceHub&&window.HalDo.CarKITT&&window.HalDo.SecurityCameraAI&&window.HalDo.AIDeviceBridge),null,{timeout:60000});
  assert.equal(await page.evaluate(()=>window.HalDo.NetworkCore.version),'1.0.0');
  assert.ok(await page.evaluate(()=>window.HalDo.Registry.featured.some(item=>item.id==='router-ai-pro')));
  assert.ok(await page.evaluate(()=>window.HalDo.Master.getCategoryApps('N').some(item=>item&&item.id==='router-ai-pro')));
  assert.ok(await page.evaluate(()=>window.HalDo.Registry.featured.some(item=>item.id==='car-kitt-ai-pro')));
  assert.ok(await page.evaluate(()=>window.HalDo.Registry.featured.some(item=>item.id==='security-camera-ai-pro')));
  assert.equal(await page.evaluate(()=>window.HalDo.DeviceHub.getSnapshot().moduleCount),3);

  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const button=welcome.locator('.h161-button').first();
    if(await button.count()){await button.click();await welcome.waitFor({state:'detached',timeout:10000});}
  }
  await page.evaluate(()=>window.HalDo.Launch({id:'router-ai-pro',n:'HalDo Router AI Pro Max Professional',i:'🌐'}));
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
  await page.evaluate(()=>window.HalDo.Launch({id:'car-kitt-ai-pro',n:'HalDo Car K.I.T.T. AI Pro Max',i:'🚗'}));
  await page.locator('.hkitt').last().waitFor({state:'visible',timeout:15000});
  await page.evaluate(()=>window.HalDo.Launch({id:'security-camera-ai-pro',n:'HalDo Überwachungskamera AI Pro Max',i:'📹'}));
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

import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const baseURL=process.env.HALDO_PAGES_URL || 'https://haldoaios-official.github.io/HalDo/';
const browser=await chromium.launch({headless:true});
const errors=[];
const failedRequests=[];
const checkedResponses=[];
try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await context.setExtraHTTPHeaders({'Cache-Control':'no-cache','Pragma':'no-cache'});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  page.on('requestfailed',request=>{
    if(/router-ai-pro|\/apps\//.test(request.url()))failedRequests.push({url:request.url(),error:request.failure()?.errorText||'request failed'});
  });
  page.on('response',response=>{
    if(/router-ai-pro|\/apps\//.test(response.url()))checkedResponses.push({url:response.url(),status:response.status()});
  });
  const response=await page.goto(baseURL,{waitUntil:'domcontentloaded',timeout:60000});
  assert.ok(response&&response.ok(),'GitHub Pages main index must load, got '+(response&&response.status()));
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.NetworkCore&&window.HalDo.RouterAIPro),null,{timeout:60000});
  assert.equal(await page.evaluate(()=>window.HalDo.NetworkCore.version),'1.0.0');
  assert.ok(await page.evaluate(()=>window.HalDo.Registry.featured.some(item=>item.id==='router-ai-pro')));
  assert.ok(await page.evaluate(()=>window.HalDo.Master.getCategoryApps('N').some(item=>item&&item.id==='router-ai-pro')));
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const button=welcome.locator('.h161-button').first();
    if(await button.count()){await button.click();await welcome.waitFor({state:'detached',timeout:10000});}
  }
  await page.evaluate(()=>window.HalDo.Launch({id:'router-ai-pro',n:'HalDo Router AI Pro Max Professional',i:'🌐'}));
  await page.locator('.hrp').last().waitFor({state:'visible',timeout:15000});
  assert.ok(checkedResponses.some(item=>/network-core\.js/.test(item.url)&&item.status===200),'Deployed Network Core script must return HTTP 200.');
  assert.ok(checkedResponses.some(item=>/haldo-router-ai-pro\.js/.test(item.url)&&item.status===200),'Deployed Router AI app script must return HTTP 200.');
  assert.deepEqual(failedRequests,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS GitHub Pages main index loaded: '+baseURL);
  console.log('PASS deployed Network Core, Router AI module, registry, N category and launcher work.');
  console.log('PASS deployed Router AI app window opened.');
  console.log('RESULT Pages smoke test passed.');
}catch(error){
  console.error(error);
  if(failedRequests.length)console.error('FAILED REQUESTS',JSON.stringify(failedRequests));
  if(checkedResponses.length)console.error('APP RESPONSES',JSON.stringify(checkedResponses));
  if(errors.length)console.error('BROWSER ERRORS',JSON.stringify(errors));
  process.exitCode=1;
}finally{
  await browser.close();
}

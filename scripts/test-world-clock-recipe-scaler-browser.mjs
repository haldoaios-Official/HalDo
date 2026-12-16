import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp'};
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
const checks=[];
const errors=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  try{await welcome.waitFor({state:'visible',timeout:8000});}catch{return;}
  const button=welcome.locator('.h161-button');await button.waitFor({state:'visible',timeout:5000});await button.click();
  await welcome.waitFor({state:'detached',timeout:10000});
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.WorldClock&&window.HalDo.RecipeScaler),null,{timeout:30000});
  const runtime=await page.evaluate(()=>({
    worldclock:typeof window.HalDo.worldclock?.open,
    worldClockAlias:typeof window.HalDo.WorldClock.open,
    recipeScaler:typeof window.HalDo['recipe-scaler']?.open,
    recipeScalerAlias:typeof window.HalDo.RecipeScaler.open,
    existingRegistryIds:window.HalDo.Registry.featured.filter(x=>['worldclock','recipe-scaler'].includes(x.id)).map(x=>x.id).sort()
  }));
  assert.deepEqual(runtime,{worldclock:'function',worldClockAlias:'function',recipeScaler:'function',recipeScalerAlias:'function',existingRegistryIds:['recipe-scaler','worldclock']});
  pass('Both existing Registry identities have one real handler each; no duplicate Registry entries were added.');

  await page.evaluate(()=>window.HalDo.Launch({id:'worldclock'}));
  await dismissWelcome(page);
  let clock=page.locator('[data-world-clock-root]').last();
  await clock.waitFor({state:'visible',timeout:10000});
  assert.equal(await clock.locator('[data-world-card]').count(),4);
  assert.notEqual(await clock.locator('[data-world-time="berlin"]').innerText(),'--:--:--');
  await clock.locator('[data-world-select]').selectOption('Asia/Dubai');
  await clock.locator('[data-world-add]').click();
  assert.equal(await clock.locator('[data-world-card]').count(),5);
  assert.equal(await page.evaluate(()=>window.HalDo.Store.get('haldo_world_clock_zones_v1',[]).length),5);
  pass('World Clock: default zones show valid live time and adding Dubai persists a fifth IANA zone.');

  await clock.locator('[data-world-search]').fill('Dubai');
  assert.equal(await clock.locator('[data-world-card]:visible').count(),1);
  await clock.locator('[data-world-search]').fill('');
  await clock.locator('[data-world-card]').filter({hasText:'Dubai'}).locator('[data-world-remove]').click();
  assert.equal(await clock.locator('[data-world-card]').count(),4);
  await clock.locator('[data-world-custom]').fill('Not/A-Timezone');
  await clock.locator('[data-world-add-custom]').click();
  assert.match(await clock.locator('[data-world-status]').innerText(),/Ungültige IANA-Zeitzone/);
  pass('World Clock: filter, remove and invalid custom timezone are validated without corrupting saved zones.');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.HalDo?.WorldClock?.open,null,{timeout:30000});
  await page.evaluate(()=>window.HalDo.Launch({id:'worldclock'}));
  await dismissWelcome(page);
  clock=page.locator('[data-world-clock-root]').last();
  await clock.waitFor({state:'visible',timeout:10000});
  assert.equal(await clock.locator('[data-world-card]').count(),4);
  pass('World Clock: selected zones survive a full page reload and fresh app launch.');

  await clock.evaluate(root=>{
    const owner=root.closest('.win-pro,.window');
    const close=owner&&owner.querySelector('[data-act="close"],.wc-close,.window-close');
    if(!close)throw new Error('World Clock window close control is missing.');
    close.click();
  });
  await clock.waitFor({state:'detached',timeout:5000});

  await page.evaluate(()=>window.HalDo.Launch({id:'recipe-scaler'}));
  await dismissWelcome(page);
  let recipe=page.locator('[data-recipe-scaler-root]').last();
  await recipe.waitFor({state:'visible',timeout:10000});
  await recipe.locator('[data-recipe-new]').first().click();
  await recipe.locator('[data-recipe-draft-name]').fill('E2E Pfannkuchen');
  await recipe.locator('[data-recipe-base-servings]').fill('2');
  let ingredients=recipe.locator('[data-recipe-ingredient]');
  await ingredients.nth(0).locator('[data-recipe-name]').fill('Mehl');
  await ingredients.nth(0).locator('[data-recipe-amount]').fill('200');
  await ingredients.nth(0).locator('[data-recipe-unit]').fill('g');
  await recipe.locator('[data-recipe-add]').click();
  ingredients=recipe.locator('[data-recipe-ingredient]');
  await ingredients.nth(1).locator('[data-recipe-name]').fill('Milch');
  await ingredients.nth(1).locator('[data-recipe-amount]').fill('300');
  await ingredients.nth(1).locator('[data-recipe-unit]').fill('ml');
  await recipe.locator('[data-recipe-save]').click();
  await recipe.locator('[data-recipe-list] [data-recipe-open]').filter({hasText:'E2E Pfannkuchen'}).waitFor({state:'visible'});
  assert.deepEqual(await recipe.locator('[data-recipe-scaled]').allTextContents(),['200','300']);
  await recipe.locator('[data-recipe-target]').fill('4');
  assert.deepEqual(await recipe.locator('[data-recipe-scaled]').allTextContents(),['400','600']);
  const original=await page.evaluate(()=>window.HalDo.Store.get('haldo_recipe_scaler_v1',[])[0]);
  assert.equal(original.baseServings,2);
  assert.equal(original.ingredients[0].amount,200);
  pass('Recipe Scaler: create recipe, add ingredients and scale portions without changing saved base quantities.');

  await recipe.locator('[data-recipe-edit]').click();
  await recipe.locator('[data-recipe-draft-name]').fill('E2E <img src=x onerror=alert(1)>');
  await recipe.locator('[data-recipe-save]').click();
  assert.equal(await recipe.locator('img').count(),0);
  assert.match(await recipe.locator('[data-recipe-list]').innerText(),/E2E <img src=x onerror=alert\(1\)>/);
  pass('Recipe Scaler: untrusted recipe titles are rendered as text, not executable markup.');

  await page.evaluate(()=>{
    const real=window.HalDo.Store.set;
    window.__worldStoreSet=real;
    window.HalDo.Store.set=function(key,value){if(key==='haldo_recipe_scaler_v1')return false;return real.call(this,key,value);};
  });
  await recipe.locator('[data-recipe-delete]').click();
  assert.match(await recipe.locator('[data-recipe-status]').innerText(),/bisherige Liste bleibt unverändert/);
  assert.equal(await page.evaluate(()=>window.HalDo.Store.get('haldo_recipe_scaler_v1',[]).length),1);
  await page.evaluate(()=>{window.HalDo.Store.set=window.__worldStoreSet;delete window.__worldStoreSet;});
  pass('Recipe Scaler: a failed delete write leaves the persisted and visible recipe unchanged.');

  const [exportDownload]=await Promise.all([
    page.waitForEvent('download'),
    recipe.locator('[data-recipe-export]').click()
  ]);
  assert.equal(exportDownload.suggestedFilename(),'haldo-einkaufsliste.txt');
  await page.setViewportSize({width:390,height:844});
  const mobile=await recipe.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));
  assert.ok(mobile.scroll<=mobile.client+1,'Recipe Scaler must not overflow at 390px: '+JSON.stringify(mobile));
  pass('Recipe Scaler: responsive mobile layout stays inside the available width at 390px.');
  assert.deepEqual(errors,[],'Uncaught browser errors: '+errors.join(' | '));
  console.log('HalDo World Clock + Recipe Scaler Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

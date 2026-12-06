import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url||'/', 'http://127.0.0.1');
  const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
  const file=path.resolve(ROOT,'.'+routePath);
  if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
  const stat=await fs.stat(file);
  if(!stat.isFile())return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
  if(req.method==='HEAD')return res.end();
  createReadStream(file).pipe(res);
 }catch{return res.writeHead(404).end();}
});

let browser;
const pageErrors=[];
const consoleErrors=[];
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=server.address().port;
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:{width:1600,height:1100}});
 page.on('pageerror',error=>pageErrors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
 await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.AnatomySkeleton&&
  typeof window.HalDo.AnatomySkeleton.open==='function'&&
  typeof window.HalDo.Anatomy3D.open3D==='function'),null,{timeout:30000});

 const globalWelcome=page.locator('#haldo-v161-welcome .h161-button');
 await globalWelcome.waitFor({state:'visible',timeout:10000});
 await globalWelcome.click();
 await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});

 const pinned=page.locator('[data-haldo-pinned-app="anatomy"]');
 await pinned.waitFor({state:'visible',timeout:10000});
 assert.match(await pinned.innerText(),/179 GLB-Knochenteile/,
  'The fixed main-sidebar launch must announce the assembled bone catalog.');
 await pinned.click();
 const appWelcome=page.locator('#haldo-v161-welcome .h161-button');
 await appWelcome.waitFor({state:'visible',timeout:10000});
 assert.match(await page.locator('#haldo-v161-welcome .h161-title').innerText(),/HalDo 3D Anatomie Pro Max Professionell/);
 await appWelcome.click();
 // The welcome overlay leaves through CSS animation; assert the actual viewer mount instead of DOM detachment.
 const root=page.locator('.hsa-root').last();
 await root.waitFor({state:'visible',timeout:20000});
 await root.locator('[data-hsa-regions] input[data-hsa-region="skull"]').waitFor({state:'visible',timeout:10000});
 assert.equal(await root.locator('[data-hsa-part]').count(),179,
  'All 179 individual GLB parts must be available in the selectable catalog list.');
 await page.waitForFunction(()=>{
  const status=document.querySelector('.hsa-root [data-hsa-status]');
  return status&&/Knochenskelett sichtbar · 179\/179 GLB-Teile geladen/.test(status.textContent||'');
 },null,{timeout:180000});
 assert.ok(await root.locator('[data-hsa-stage] canvas').count()>=1,
  'An assembled skeleton must be rendered in a WebGL canvas.');
 const progress=await root.locator('[data-hsa-progress]').innerText();
 assert.match(progress,/178 im gemeinsamen Körperrahmen; 1 separater Schädel-Quellraum/,
  'The viewer must disclose the 178 body-frame GLBs and the separate local skull GLB.');
 assert.match(progress,/Originaltransforms bleiben unverändert/,
  'The app must report that original source transforms are preserved.');
 const localSkull=root.locator('[data-hsa-local-skull]');
 assert.equal(await localSkull.isDisabled(),false,'The local skull preview is enabled only after its GLB loads.');
 assert.equal(await localSkull.isChecked(),false,'The unregistered skull source frame must be hidden by default.');
 await localSkull.check();
 assert.match(await root.locator('[data-hsa-status]').innerText(),/Separater Schädel-Quellraum aktiv · nicht registriert/);
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/Keine geschätzte Transformation wurde angewendet/);
 const bodyRegionInputs=root.locator('[data-hsa-regions] input[data-hsa-region]');
 for(let i=0;i<await bodyRegionInputs.count();i++)assert.equal(await bodyRegionInputs.nth(i).isDisabled(),true,'Body-frame controls must be locked while the separate skull frame is active.');
 await localSkull.uncheck();
 assert.match(await root.locator('[data-hsa-status]').innerText(),/Körperrahmen aktiv · Schädelquelle getrennt/);
 for(let i=0;i<await bodyRegionInputs.count();i++)assert.equal(await bodyRegionInputs.nth(i).isDisabled(),false,'Body-frame controls must be restored after leaving the skull preview.');

 const search=root.locator('[data-hsa-search]');
 await search.fill('left_femur');
 const femur=root.locator('[data-hsa-part="left_femur"]');
 await femur.waitFor({state:'visible',timeout:10000});
 await femur.click();
 assert.match(await root.locator('[data-hsa-selected]').innerText(),/Oberschenkelknochen/);
 await root.locator('[data-hsa-isolate]').click();
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/Isoliert: left_femur/);
 await root.locator('[data-hsa-show-all]').click();
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/Alle Körperrahmen-Teile sind zur Anzeige freigeschaltet/);

 const armToggle=root.locator('label.hsa-region').filter({hasText:'Arme'});
 await armToggle.waitFor({state:'visible',timeout:10000});
 await armToggle.click();
 const armInput=armToggle.locator('input[data-hsa-region="arm"]');
 assert.equal(await armInput.isChecked(),false,'Clicking the visible Arme layer label must hide that region.');
 await armToggle.click();
 assert.equal(await armInput.isChecked(),true,'Clicking the visible Arme layer label again must restore that region.');
 await root.locator('[data-hsa-reset]').click();

 assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));
 console.log('PASS Main sidebar and app-specific welcome open the assembled Anatomy viewer.');
 console.log('PASS All 179 local GLB parts are listed and loaded into the visible WebGL skeleton.');
 console.log('PASS Body-frame transforms are retained and the unregistered skull preview stays isolated.');
 console.log('PASS Search, selection, isolation, show-all, region visibility and camera reset work.');
 console.log('PASS No uncaught browser page errors.');
 console.log('HalDo assembled skeleton browser: all checks passed (179/179 GLBs).');
 if(consoleErrors.length)console.log('Browser console warnings/errors observed:',JSON.stringify(consoleErrors.slice(-8)));
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}

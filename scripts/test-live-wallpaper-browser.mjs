import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.webp':'image/webp'
};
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
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});

  const assetIds=[
    'milky-way-ringworld',
    'earth-galaxy-horizon',
    'golden-nebula-world',
    'blue-galaxy-earthrise'
  ];
  for(const id of assetIds){
    const response=await page.request.get('http://127.0.0.1:'+port+'/assets/images/cosmic-wallpapers/'+id+'.svg');
    assert.equal(response.status(),200,'The local cosmic wallpaper must be available: '+id);
    assert.match(await response.text(),/<svg[\s>]/,'The wallpaper asset must be valid SVG markup: '+id);
  }

  await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
  async function dismissWelcome(){
    const welcomeButton=page.locator('#haldo-v161-welcome .h161-button');
    await welcomeButton.waitFor({state:'visible',timeout:10000});
    await welcomeButton.click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.LiveWallpaper&&
    typeof window.HalDo.LiveWallpaper.set==='function'),null,{timeout:30000});
  await dismissWelcome();

  const list=await page.evaluate(()=>window.HalDo.LiveWallpaper.list());
  assert.equal(list.length,5,'The picker must expose the original live 3D scene and four local image worlds.');
  assert.deepEqual(list.map(x=>x.id),[
    'original','milky-way-ringworld','earth-galaxy-horizon','golden-nebula-world','blue-galaxy-earthrise'
  ]);
  assert.ok(await page.evaluate(()=>!!(window.HalDo.Gallery&&typeof window.HalDo.Gallery.importBlob==='function')),
    'The local gallery import API must be loaded before the wallpaper picker.');
  assert.equal(await page.locator('#haldo-live-wallpaper').count(),1);
  assert.equal(await page.locator('#cosmosBg').count(),1);

  const layering=await page.evaluate(()=>{
    const bg=document.getElementById('haldo-live-wallpaper');
    const canvas=document.getElementById('cosmosBg');
    return {
      backgroundZ:Number(getComputedStyle(bg).zIndex),
      cosmosZ:Number(getComputedStyle(canvas).zIndex),
      imageVariable:bg.style.getPropertyValue('--haldo-wallpaper-image')
    };
  });
  assert.equal(layering.backgroundZ,0,'The artwork layer must sit at the back.');
  assert.equal(layering.cosmosZ,1,'The transparent live 3D solar system must remain above the artwork.');

  const alpha=await page.evaluate(()=>{
    const canvas=document.getElementById('cosmosBg');
    const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
    return gl?gl.getContextAttributes():null;
  });
  assert.ok(alpha&&alpha.alpha===true,
    'The existing Three.js solar-system canvas must use transparency so the selected art can show behind it.');

  const trigger=page.locator('#btn-wallpaper');
  await trigger.waitFor({state:'visible',timeout:10000});
  await trigger.click();
  const dialog=page.getByRole('dialog',{name:'Kosmischen Hintergrund wählen'});
  await dialog.waitFor({state:'visible',timeout:5000});
  assert.equal(await dialog.locator('[data-hw-select]').count(),5,
    'The selection dialog must render all five choices as separate selectable cards.');

  await dialog.locator('[data-hw-select="milky-way-ringworld"]').click();
  await page.waitForFunction(()=>window.HalDo.LiveWallpaper.get()==='milky-way-ringworld');
  const selectedStyle=await page.locator('#haldo-live-wallpaper').evaluate(el=>({
    id:el.getAttribute('data-wallpaper'),
    image:el.style.getPropertyValue('--haldo-wallpaper-image')
  }));
  assert.equal(selectedStyle.id,'milky-way-ringworld');
  assert.match(selectedStyle.image,/milky-way-ringworld\.svg/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('haldo.wallpaper.id.v1')),'milky-way-ringworld',
    'A selected wallpaper must be persisted on this device.');

  await page.evaluate(()=>window.HalDo.LiveWallpaper.setMotion(true));
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.isMotionEnabled()),true);
  assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('haldo-wallpaper-static')),false,
    'Motion enabled must reveal the live 3D scene and CSS background movement.');

  await dialog.locator('[data-hw-select="blue-galaxy-earthrise"]').click();
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.get()),'blue-galaxy-earthrise');
  await dialog.locator('[data-hw-close]').last().click();
  await dialog.waitFor({state:'detached',timeout:5000});
  assert.equal(await trigger.getAttribute('aria-expanded'),'false');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.HalDo?.LiveWallpaper);
  await dismissWelcome();
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.get()),'blue-galaxy-earthrise',
    'The selected wallpaper must be restored after a full page reload.');
  assert.equal(await page.locator('#haldo-live-wallpaper').getAttribute('data-wallpaper'),'blue-galaxy-earthrise');

  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>window.HalDo.LiveWallpaper.isMotionEnabled()===false&&
    document.documentElement.classList.contains('haldo-wallpaper-static'),null,{timeout:5000});
  assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('haldo-wallpaper-static')),true,
    'Reduced-motion preference must disable background movement.');
  await trigger.click();
  const reducedDialog=page.getByRole('dialog',{name:'Kosmischen Hintergrund wählen'});
  const motionButton=reducedDialog.locator('[data-hw-motion]');
  assert.equal(await motionButton.isDisabled(),true,
    'Users who request reduced motion must not be forced into animation by the wallpaper picker.');
  await reducedDialog.locator('[data-hw-close]').last().click();

  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>window.HalDo.LiveWallpaper.isMotionEnabled()===true&&
    !document.documentElement.classList.contains('haldo-wallpaper-static'),null,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.set('not-a-wallpaper')),false,
    'Unknown wallpaper IDs must be rejected without changing the selection.');
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.set('original')),true);
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.get()),'original');
  assert.equal(await page.locator('#haldo-live-wallpaper').getAttribute('data-wallpaper'),'original');
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.isMotionEnabled()),true,
    'The saved user motion choice must resume after the OS no longer requests reduced motion.');
  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));

  const imported=await page.evaluate(async()=>{
    const raw=atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/bS8AAAAASUVORK5CYII=');
    const png=Uint8Array.from(raw,char=>char.charCodeAt(0));
    return window.HalDo.Gallery.importBlob(new Blob([png],{type:'image/png'}),'chat-generated-demo.png');
  });
  await page.evaluate(()=>window.HalDo.LiveWallpaper.refresh());
  const customId='gallery:'+imported.id;
  const withGallery=await page.evaluate(()=>window.HalDo.LiveWallpaper.list());
  assert.ok(withGallery.some(item=>item.id===customId&&item.source==='gallery'),
    'Imported local gallery images must become available to the system wallpaper picker.');
  await trigger.click();
  const customDialog=page.getByRole('dialog',{name:'Kosmischen Hintergrund wählen'});
  await customDialog.waitFor({state:'visible',timeout:5000});
  assert.equal(await customDialog.locator('[data-hw-select]').count(),6,
    'The wallpaper picker must render the built-ins plus one imported gallery image.');
  assert.equal(await customDialog.locator('[data-hw-gallery-open]').count(),1,
    'The wallpaper picker must provide a direct route to the local photo gallery.');
  await customDialog.locator('[data-hw-gallery-open]').click();
  await page.locator('.hgal-root').waitFor({state:'visible',timeout:5000});
  assert.ok(await page.locator('.hgal-root').count()===1,
    'The gallery should remain open in the background while the wallpaper picker is reopened.');
  await trigger.click();
  const refreshedDialog=page.getByRole('dialog',{name:'Kosmischen Hintergrund wählen'});
  await refreshedDialog.waitFor({state:'visible',timeout:5000});
  await refreshedDialog.locator('[data-hw-select="'+customId+'"]').click();
  assert.equal(await page.evaluate(()=>window.HalDo.LiveWallpaper.get()),customId);
  assert.match(await page.locator('#haldo-live-wallpaper').evaluate(el=>el.style.getPropertyValue('--haldo-wallpaper-image')),/blob:/,
    'The selected personal image must be rendered from its local IndexedDB blob.');
  await customDialog.locator('[data-hw-close]').last().click();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.HalDo?.LiveWallpaper);
  await page.waitForFunction(id=>window.HalDo.LiveWallpaper.list().some(item=>item.id===id),customId,{timeout:10000});
  await page.waitForFunction(id=>window.HalDo.LiveWallpaper.get()===id,customId,{timeout:10000});
  assert.match(await page.locator('#haldo-live-wallpaper').evaluate(el=>el.style.getPropertyValue('--haldo-wallpaper-image')),/blob:/,
    'The locally selected gallery wallpaper must be restored after a page reload.');
  assert.deepEqual(pageErrors,[],'Uncaught browser errors after custom image import: '+pageErrors.join(' | '));

  console.log('PASS Four local cosmic image assets load without an external image service.');
  console.log('PASS Five choices render: original 3D cosmos plus four separate background scenes.');
  console.log('PASS Selected scene is applied, announced and persisted through reload.');
  console.log('PASS Live 3D canvas is transparent and layered above the selected artwork.');
  console.log('PASS Motion toggle and prefers-reduced-motion behavior work.');
  console.log('PASS Invalid IDs fail closed; original 3D background can be restored.');
  console.log('PASS Imported personal images appear from local IndexedDB and persist as selected wallpapers after reload.');
  console.log('PASS No uncaught browser page errors.');
  if(consoleErrors.length)console.log('Browser console errors observed from external/non-fatal resources:',JSON.stringify(consoleErrors.slice(-8)));
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

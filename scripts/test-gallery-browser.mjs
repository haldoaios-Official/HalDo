import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif'};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/+ywAAAAASUVORK5CYII=','base64');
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
const errors=[];
const checks=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Gallery&&typeof window.HalDo.Gallery.open==='function'),null,{timeout:30000});
  pass('HalDo Gallery module loads and exposes its dedicated API.');

  const firstWelcome=page.locator('#haldo-v161-welcome');
  if(await firstWelcome.count()){
    await firstWelcome.locator('.h161-button').click();
    await firstWelcome.waitFor({state:'detached',timeout:10000});
  }

  const registration=await page.evaluate(()=>{
    const H=window.HalDo;
    return {
      registry:H.Registry.featured.filter(item=>item.id==='gallery').length,
      category:H.Master.getCategoryApps('M').filter(item=>item.id==='gallery').length,
      launcher:typeof H.Launch==='function',
      blobImport:typeof H.Gallery.importBlob==='function',
      indexedDb:typeof indexedDB!=='undefined'
    };
  });
  assert.deepEqual(registration,{registry:1,category:1,launcher:true,blobImport:true,indexedDb:true});
  pass('Gallery is registered exactly once, mapped in M and has an IndexedDB-backed import API.');

  const legacyDataUrl='data:image/png;base64,'+PNG.toString('base64');
  await page.evaluate((url)=>{
    window.localStorage.setItem('haldo_photos_v1',JSON.stringify([{url:url,ts:1733500000000}]));
  },legacyDataUrl);

  await page.evaluate(()=>{
    const app=window.HalDo.Registry.featured.find(item=>item.id==='gallery');
    window.HalDo.Launch(app);
  });
  const welcome=page.locator('#haldo-v161-welcome');
  await welcome.waitFor({state:'visible',timeout:10000});
  assert.match(await welcome.locator('h1').innerText(),/HalDo Foto-Galerie Pro/);
  await welcome.locator('.h161-button').click();
  await welcome.waitFor({state:'detached',timeout:10000});

  let root=page.locator('.hgal-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-count]')?.textContent.includes('1 Bilder'),null,{timeout:15000});
  assert.equal(await page.locator('.hgal-root [data-hgal-open]').count(),1);
  assert.match(await root.locator('.hgal-card .hgal-name').first().innerText(),/\\.png$/,
    'A migrated PNG must retain the .png extension instead of being renamed to .jpg.');
  assert.equal(await page.evaluate(()=>window.localStorage.getItem('haldo_photos_v1')),null,
    'Legacy camera data should be removed only after successful IndexedDB migration.');
  pass('Legacy HalDo Camera data URLs migrate into the local gallery and are removed from localStorage after success.');

  await root.locator('[data-hgal-file]').setInputFiles({
    name:'HalDo-Testbild.png',mimeType:'image/png',buffer:PNG
  });
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-count]')?.textContent.includes('2 Bilder'),null,{timeout:15000});
  assert.equal(await root.locator('[data-hgal-open]').count(),2);
  pass('A real PNG file imports and persists as a second gallery record.');

  await root.locator('[data-hgal-search]').fill('HalDo-Testbild');
  const importedCard=root.locator('[data-hgal-open]').first();
  await importedCard.waitFor({state:'visible'});
  await importedCard.click();
  assert.equal(await root.locator('[data-hgal-detail]').isVisible(),true);
  assert.equal(await root.locator('[data-hgal-preview]').getAttribute('alt'),'HalDo-Testbild.png');
  await page.waitForFunction(()=> {
    const image=document.querySelector('.hgal-root [data-hgal-preview]');
    return image && image.complete && image.naturalWidth===1 && image.naturalHeight===1;
  },null,{timeout:10000});
  pass('Search and decoded full image preview work with safe text rendering.');

  const downloadPromise=page.waitForEvent('download');
  await root.locator('[data-hgal-action="download"]').click();
  const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'HalDo-Testbild.png');
  pass('An imported original image can be downloaded with its file name preserved.');

  await root.locator('[data-hgal-file]').setInputFiles({
    name:'fake-image.png',mimeType:'image/png',buffer:Buffer.from('not a PNG image')
  });
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-status]')?.textContent.includes('Dateiformat ist nicht unterstützt'),null,{timeout:10000});
  assert.equal(await root.locator('[data-hgal-count]').innerText(),'2 Bilder · 1 angezeigt');
  pass('A file with a false image MIME type and invalid image header is rejected.');

  await root.locator('[data-hgal-search]').fill('');
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-count]')?.textContent.includes('2 Bilder · 2 angezeigt'),null,{timeout:10000});
  page.once('dialog',dialog=>dialog.accept());
  await root.locator('[data-hgal-action="delete"]').click();
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-count]')?.textContent.includes('1 Bilder · 1 angezeigt'),null,{timeout:10000});
  assert.equal(await root.locator('[data-hgal-open]').count(),1);
  pass('A selected image can be deleted from IndexedDB after explicit confirmation.');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Gallery&&window.HalDo.Registry.featured.some(item=>item.id==='gallery')),null,{timeout:30000});
  const welcomeAfterReload=page.locator('#haldo-v161-welcome');
  if(await welcomeAfterReload.count()){
    await welcomeAfterReload.locator('.h161-button').click();
    await welcomeAfterReload.waitFor({state:'detached',timeout:10000});
  }
  await page.evaluate(()=>{
    const app=window.HalDo.Registry.featured.find(item=>item.id==='gallery');
    window.HalDo.Launch(app);
  });
  const secondWelcome=page.locator('#haldo-v161-welcome');
  await secondWelcome.waitFor({state:'visible',timeout:10000});
  await secondWelcome.locator('.h161-button').click();
  await secondWelcome.waitFor({state:'detached',timeout:10000});
  root=page.locator('.hgal-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-count]')?.textContent.includes('1 Bilder'),null,{timeout:15000});
  assert.equal(await root.locator('[data-hgal-open]').count(),1);
  pass('The remaining gallery image persists across a full page reload and a fresh app launch.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('No uncaught browser page errors.');
  console.log('HalDo Foto-Galerie Pro browser: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

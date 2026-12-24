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
const creativeApiRequests=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
async function confirmAppWelcome(page,appId){
  const policy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(policy==='os-startup-only'){
    await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome[data-haldo-app-welcome="true"]'),null,{timeout:5000});
    return;
  }
  const welcome=page.locator('#haldo-v161-welcome');
  await page.waitForFunction(id=>{
    const node=document.getElementById('haldo-v161-welcome');
    return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===id;
  },appId,{timeout:10000});
  await welcome.locator('.h161-button').click();
  await welcome.waitFor({state:'detached',timeout:10000});
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
    if(request.url().includes('/api/creative-images/generate'))creativeApiRequests.push(request.url());
  });
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Gallery&&typeof window.HalDo.Gallery.open==='function'),null,{timeout:30000});
  pass('HalDo Gallery module loads and exposes its dedicated API.');

  // Wait for the one OS-startup welcome to be scheduled before dismissing it.
  await page.waitForTimeout(350);
  const firstWelcome=page.locator('#haldo-v161-welcome');
  if(await firstWelcome.count()){
    const firstWelcomeButton=firstWelcome.locator('.h161-button');
    await firstWelcomeButton.waitFor({state:'visible',timeout:10000});
    await firstWelcomeButton.click();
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
  await confirmAppWelcome(page,'gallery');

  let root=page.locator('.hgal-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  const galleryWorkspace=root.locator('[data-hgal-workspace]');
  await galleryWorkspace.waitFor({state:'visible',timeout:10000});
  const desktopLayout=await galleryWorkspace.evaluate(node=>{
    const rect=selector=>{const el=node.querySelector(selector);const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {display:getComputedStyle(node).display,nav:rect('[data-hgal-area="navigation"]'),library:rect('[data-hgal-area="library"]'),details:rect('[data-hgal-area="details"]')};
  });
  assert.equal(desktopLayout.display,'grid','Gallery must use a real three-zone workspace grid.');
  assert.ok(desktopLayout.nav.width>=195&&desktopLayout.library.width>=300&&desktopLayout.details.width>=220,
    'Gallery left navigation, central image library and right details rail need usable desktop widths: '+JSON.stringify(desktopLayout));
  assert.ok(desktopLayout.nav.right<=desktopLayout.library.left+2&&desktopLayout.library.right<=desktopLayout.details.left+2,
    'Gallery workspace zones must remain ordered left-to-right without overlap: '+JSON.stringify(desktopLayout));
  assert.equal(await root.locator('.hgal-head').count(),0,'The old full-width top banner must not return.');
  assert.equal(await root.locator('.hgal-left [data-hgal-action="import"]').count(),1);
  assert.equal(await root.locator('.hgal-left [data-hgal-action="refresh"]').count(),1);
  assert.equal(await root.locator('[data-hgal-detail]').isVisible(),false);
  assert.equal(await root.locator('[data-hgal-empty-detail]').isVisible(),true);
  pass('Gallery desktop workspace places navigation and import/search on the left, image collection in the center and preview/context on the right.');

  await root.locator('[data-hgal-action="worlds"]').click();
  assert.equal(await root.locator('[data-hgal-world]').count(),6,'Exactly six creative image worlds must be integrated into the canonical Gallery.');
  assert.equal(await root.locator('[data-hgal-world="music"]').getAttribute('aria-pressed'),'true');
  await root.locator('[data-hgal-world="human"]').click();
  assert.ok((await root.locator('[data-hgal-prompt]').inputValue()).includes('Authentic human creative team'));
  await root.locator('[data-hgal-world="android"]').click();
  assert.equal(await root.locator('[data-hgal-world="android"]').getAttribute('aria-pressed'),'true');
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{
      configurable:true,
      value:{writeText:async value=>{window.__haldoCopiedCreativePrompt=value;}}
    });
  });
  await root.locator('[data-hgal-action="copy-prompt"]').click();
  await page.waitForFunction(()=>!!window.__haldoCopiedCreativePrompt);
  assert.equal(await page.evaluate(()=>window.__haldoCopiedCreativePrompt),await root.locator('[data-hgal-prompt]').inputValue());
  assert.equal(await root.locator('[data-hgal-world-status]').innerText(),'Prompt wurde in die Zwischenablage kopiert.');
  assert.equal(creativeApiRequests.length,0,'Prompt presets must not call an absent image-generation backend.');

  const firstGalleryRoot=page.locator('.hgal-root').first();
  await page.evaluate(()=>window.HalDo.Gallery.open());
  await page.waitForFunction(()=>document.querySelectorAll('.hgal-root').length===2,null,{timeout:10000});
  const secondGalleryRoot=page.locator('.hgal-root').nth(1);
  await secondGalleryRoot.locator('[data-hgal-action="worlds"]').click();
  assert.equal(await secondGalleryRoot.locator('[data-hgal-world="music"]').getAttribute('aria-pressed'),'true',
    'A new Gallery window must start with its own default creative world.');
  assert.equal(await firstGalleryRoot.locator('[data-hgal-world="android"]').getAttribute('aria-pressed'),'true',
    'Selecting a world in another Gallery window must not change this window state.');
  const secondWindowId=await secondGalleryRoot.evaluate(node=>node.closest('.win-pro,.window')?.id||'');
  assert.ok(secondWindowId,'The second Gallery instance must use the shared window manager.');
  await page.evaluate(id=>window.HalDo.Win.close(id),secondWindowId);
  await secondGalleryRoot.waitFor({state:'detached',timeout:10000});
  assert.equal(creativeApiRequests.length,0);
  pass('Six creative worlds and editable prompts work in one Gallery ID; copy is local, unconfigured generation sends no network request, and window state is isolated.');

  await root.locator('[data-hgal-action="library"]').click();
  assert.equal(await root.locator('[data-hgal-worlds-view]').isVisible(),false);
  assert.equal(await root.locator('[data-hgal-library-view]').isVisible(),true);
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-count]')?.textContent.includes('1 Bilder'),null,{timeout:15000});
  assert.equal(await page.locator('.hgal-root [data-hgal-open]').count(),1);
  assert.match(await root.locator('.hgal-card .hgal-name').first().innerText(),/\.png$/,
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
  assert.equal(await root.locator('[data-hgal-empty-detail]').isVisible(),false);
  assert.equal(await root.locator('.hgal-right [data-hgal-action="download"]').count(),1);
  assert.equal(await root.locator('.hgal-right [data-hgal-action="delete"]').count(),1);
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

  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Gallery&&window.HalDo.Registry.featured.some(item=>item.id==='gallery')),null,{timeout:30000});
  // The restarted page schedules the same single OS welcome after its scripts load.
  await page.waitForTimeout(350);
  const welcomeAfterReload=page.locator('#haldo-v161-welcome');
  if(await welcomeAfterReload.count()){
    const welcomeButtonAfterReload=welcomeAfterReload.locator('.h161-button');
    await welcomeButtonAfterReload.waitFor({state:'visible',timeout:10000});
    await welcomeButtonAfterReload.click();
    await welcomeAfterReload.waitFor({state:'detached',timeout:10000});
  }
  await page.evaluate(()=>{
    const app=window.HalDo.Registry.featured.find(item=>item.id==='gallery');
    window.HalDo.Launch(app);
  });
  await confirmAppWelcome(page,'gallery');
  root=page.locator('.hgal-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>document.querySelector('.hgal-root [data-hgal-count]')?.textContent.includes('1 Bilder'),null,{timeout:15000});
  assert.equal(await root.locator('[data-hgal-open]').count(),1);
  const mobileLayout=await root.locator('[data-hgal-workspace]').evaluate(node=>{
    const rect=selector=>{const el=node.querySelector(selector),r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:el.clientWidth};};
    const workspace=node.getBoundingClientRect();
    return {nav:rect('[data-hgal-area="navigation"]'),library:rect('[data-hgal-area="library"]'),details:rect('[data-hgal-area="details"]'),workspace:{left:workspace.left,right:workspace.right,width:node.clientWidth},workspaceWidth:node.clientWidth,workspaceScrollWidth:node.scrollWidth};
  });
  /* The shared mobile window rail leaves a small inner content inset.
     Measure against the usable app workspace, not the outer viewport edge. */
  const minimumMobileAreaWidth=Math.max(1,mobileLayout.workspaceWidth*0.95);
  for(const [name,area] of Object.entries({navigation:mobileLayout.nav,library:mobileLayout.library,details:mobileLayout.details})){
    assert.ok(area.width>=minimumMobileAreaWidth,
      'At 390 px, Gallery '+name+' must fill at least 95% of the actual app content width: '+JSON.stringify({...mobileLayout,area,minimumMobileAreaWidth})
    );
    assert.ok(area.left>=mobileLayout.workspace.left-8&&area.right<=mobileLayout.workspace.right+8,
      'Gallery '+name+' must stay inside the available app workspace inset: '+JSON.stringify({...mobileLayout,area}));
  }
  assert.ok(mobileLayout.nav.bottom<=mobileLayout.library.top+3&&mobileLayout.library.bottom<=mobileLayout.details.top+3,'On mobile, Gallery navigation, image library and detail panel must stack vertically in order: '+JSON.stringify(mobileLayout));
  assert.ok(mobileLayout.workspaceScrollWidth<=mobileLayout.workspaceWidth+1,'Gallery mobile layout must not create horizontal overflow inside the three-zone workspace: '+JSON.stringify(mobileLayout));
  pass('At 390 px the Gallery zones stack cleanly with no horizontal overflow while retaining the image preview area.');
  pass('The remaining gallery image persists across a full page reload and a fresh app launch.');

  assert.equal(creativeApiRequests.length,0,'The Gallery must not contact a missing creative-image endpoint.');
  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('No uncaught browser page errors and no creative-image backend request.');
  console.log('HalDo Foto-Galerie Pro browser: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

import assert from 'node:assert/strict';
import { chromium, request as playwrightRequest } from 'playwright';

const baseURL=process.env.HALDO_PAGES_URL||'https://haldoaios-official.github.io/HalDo/';
const requiredAssets=[
  'index.html',
  'HalDo/apps/anatomy/skeleton-atlas.js',
  'HalDo/apps/anatomy/haldo-anatomy.js',
  'HalDo/apps/arztbuch/haldo-arztbuch.js',
  'models/skeleton-catalog.json',
  'models/registration/skull-c1-landmark-annotations.template.json'
];
const probe=await playwrightRequest.newContext({
  extraHTTPHeaders:{'Cache-Control':'no-cache','Pragma':'no-cache'}
});
let ready=false;
let lastStatus='no response';
let checkedAssets=[];
for(let attempt=0;attempt<36;attempt++){
  try{
    const responses=await Promise.all(requiredAssets.map(async asset=>{
      const url=new URL(asset,baseURL);
      url.searchParams.set('anatomyPagesSmoke',String(attempt));
      const response=await probe.get(url.toString(),{timeout:15000});
      return {asset,status:response.status(),ok:response.ok(),body:await response.text()};
    }));
    checkedAssets=responses.map(({asset,status})=>({asset,status}));
    const missing=responses.filter(item=>!item.ok);
    const html=responses.find(item=>item.asset==='index.html')?.body||'';
    const runtime=responses.find(item=>item.asset.endsWith('/skeleton-atlas.js'))?.body||'';
    const anatomyRuntime=responses.find(item=>item.asset.endsWith('/haldo-anatomy.js'))?.body||'';
    const arztbuchRuntime=responses.find(item=>item.asset.endsWith('/haldo-arztbuch.js'))?.body||'';
    const catalogText=responses.find(item=>item.asset.endsWith('/skeleton-catalog.json'))?.body||'';
    const templateText=responses.find(item=>item.asset.endsWith('landmark-annotations.template.json'))?.body||'';
    let catalog=null,template=null;
    try{catalog=JSON.parse(catalogText);}catch{}
    try{template=JSON.parse(templateText);}catch{}
    const skullFrames=catalog?.entries?.filter(entry=>entry.coordinateFrame==='local-unregistered')||[];
    const templateUnitContract=!!template&&template.source?.units==='m'&&template.target?.units==='m'&&
      typeof template.source?.unitEvidence==='string'&&template.source.unitEvidence.includes('Khronos glTF 2.0 Specification §3.4')&&
      template.source.unitEvidence===template.target?.unitEvidence&&
      Array.isArray(template.landmarks)&&template.landmarks.length===3&&
      template.landmarks.every(item=>item.sourceCoordinate===null&&item.targetCoordinate===null&&
        item.sourceMeasurementType===null&&item.targetMeasurementType===null&&
        item.sourceSurfaceHitCoordinate===null&&item.targetSurfaceHitCoordinate===null&&
        item.sourceSurfaceHitType===null&&item.targetSurfaceHitType===null);
    ready=missing.length===0&&
      html.includes('data-haldo-pinned-app="anatomy"')&&
      html.includes('./HalDo/apps/anatomy/skeleton-atlas.js')&&
      html.includes('./HalDo/apps/anatomy/haldo-anatomy.js')&&
      html.includes('./HalDo/apps/arztbuch/haldo-arztbuch.js')&&
      anatomyRuntime.includes('function open(initialTab=')&&
      anatomyRuntime.includes('H.Anatomy3D')&&
      arztbuchRuntime.includes('canonical v154.3.0 module')&&
      arztbuchRuntime.includes('H.Arztbuch = (function(){')&&
      runtime.includes('data-hsa-local-skull')&&
      runtime.includes('data-hsa-landmarks')&&
      runtime.includes('captureLandmarkIntersection')&&
      runtime.includes('single_surface_hit_not_center_or_centroid')&&
      runtime.includes('expert_derived_landmark_coordinate')&&
      runtime.includes('Roh-Quell-Oberflächenhit')&&
      runtime.includes('state.localSkullGroup.add(gltf.scene)')&&
      runtime.includes('localSkullGroup.worldToLocal')&&runtime.includes('assembly.worldToLocal')&&
      catalog?.entries?.length===179&&skullFrames.length===1&&skullFrames[0].id==='skull'&&
      templateUnitContract;
    lastStatus=missing.map(item=>item.asset+'='+item.status).join(', ')||
      'HTTP 200; Anatomy, Arztbuch, catalog and landmark-template contracts checked';
    if(ready)break;
  }catch(error){
    lastStatus=error&&error.message?error.message:String(error);
  }
  await new Promise(resolve=>setTimeout(resolve,5000));
}
await probe.dispose();
assert.ok(ready,
  'GitHub Pages did not publish the expected HalDo Anatomy assets/contracts; last status: '+
  lastStatus+'; responses='+JSON.stringify(checkedAssets));

const browser=await chromium.launch({headless:true});
const pageErrors=[];
const failedCriticalRequests=[];
const checkedResponses=[];
try{
  const page=await browser.newPage({viewport:{width:1600,height:1100}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('requestfailed',request=>{
    if(/\/HalDo\/apps\/(?:anatomy\/(skeleton-atlas|haldo-anatomy)|arztbuch\/haldo-arztbuch)\.js$|\/models\/(skeleton-catalog\.json|registration\/skull-c1-landmark-annotations\.template\.json)$/.test(request.url())){
      failedCriticalRequests.push({url:request.url(),error:request.failure()?.errorText||'request failed'});
    }
  });
  page.on('response',response=>{
    if(/\/HalDo\/apps\/(?:anatomy\/(skeleton-atlas|haldo-anatomy)|arztbuch\/haldo-arztbuch)\.js$|\/models\/(skeleton-catalog\.json|registration\/skull-c1-landmark-annotations\.template\.json)$/.test(response.url())){
      checkedResponses.push({url:response.url(),status:response.status()});
    }
  });

  const liveURL=new URL(baseURL);
  liveURL.searchParams.set('anatomyPagesSmoke',String(Date.now()));
  const response=await page.goto(liveURL.toString(),{waitUntil:'domcontentloaded',timeout:60000});
  assert.ok(response&&response.ok(),'GitHub Pages main index must load, got '+(response&&response.status()));
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.AnatomySkeleton&&
    typeof window.HalDo.AnatomySkeleton.open==='function'&&
    window.HalDo.Anatomy3D&&typeof window.HalDo.Anatomy3D.open3D==='function'),null,{timeout:60000});

  // v161 schedules the one-time OS startup Welcome shortly after load.
  // Wait for and dismiss it explicitly so it cannot race with an app-specific
  // Welcome requested by the next launcher click.
  const startupWelcome=page.locator('#haldo-v161-welcome');
  await startupWelcome.waitFor({state:'visible',timeout:15000});
  assert.equal(await startupWelcome.getAttribute('data-haldo-app-welcome'),null,
    'The one-time OS startup Welcome must be dismissed before testing an app-specific launch.');
  await startupWelcome.locator('.h161-button').click();
  await startupWelcome.waitFor({state:'detached',timeout:15000});

  const pinned=page.locator('[data-haldo-pinned-app="anatomy"]');
  await pinned.waitFor({state:'visible',timeout:15000});
  await pinned.click();

  // The currently deployed main site may still use the legacy v1 router
  // until this PR is merged and deployed. The candidate v2 contract is
  // startup-only and must launch the actual Anatomy workspace immediately.
  const appWelcome=page.locator('#haldo-v161-welcome');
  const welcomePolicy=await page.evaluate(()=>window.HalDo.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(welcomePolicy==='os-startup-only'){
    await appWelcome.waitFor({state:'detached',timeout:5000}).catch(()=>{});
    assert.equal(await appWelcome.count(),0,
      'The startup-only router must not reopen a full-screen Welcome for Anatomy.');
  }else{
    await appWelcome.waitFor({state:'visible',timeout:15000});
    assert.equal(await appWelcome.getAttribute('data-haldo-app-welcome'),'true',
      'The legacy published baseline uses the shared app-specific Welcome.');
    assert.equal(await appWelcome.getAttribute('data-haldo-welcome-app-id'),'anatomy');
    await appWelcome.locator('.h161-button').click();
    await appWelcome.waitFor({state:'detached',timeout:15000});
  }

  const root=page.locator('.hsa-root').last();
  await root.waitFor({state:'visible',timeout:30000});
  assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
    'After launching Anatomy, its real workspace must be open with no blocking full-screen overlay.');
  const personalPortrait=root.locator('[data-hsa-persona-portrait]');
  await personalPortrait.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>{
    const image=Array.from(document.querySelectorAll('.hsa-root')).pop()?.querySelector('[data-hsa-persona-portrait]');
    return image instanceof HTMLImageElement&&image.complete&&image.naturalWidth>0&&image.naturalHeight>0;
  },null,{timeout:10000});
  const portraitEvidence=await personalPortrait.evaluate(image=>({
    src:image.getAttribute('src'),alt:image.alt,width:image.naturalWidth,height:image.naturalHeight
  }));
  assert.equal(portraitEvidence.src,'assets/avatars/personal/haldo-portrait.webp');
  assert.match(portraitEvidence.alt,/Originalporträt.*2D/i);
  assert.ok(portraitEvidence.width>0&&portraitEvidence.height>0,
    'Live Pages must deliver the approved personal portrait as a real 2D image.');
  await root.locator('[data-hsa-part]').first().waitFor({state:'visible',timeout:30000});
  assert.equal(await root.locator('[data-hsa-part]').count(),179,
    'Live Pages Anatomy launcher must expose all 179 selectable catalogue entries.');
  assert.equal(await root.locator('[data-hsa-local-skull]').isChecked(),false,
    'Live Pages must keep the unregistered skull source frame hidden by default.');
  assert.ok(checkedResponses.some(item=>item.url.endsWith('/haldo-anatomy.js')&&item.status===200),
    'Live Pages Anatomy workspace runtime must return HTTP 200: '+JSON.stringify(checkedResponses));
  assert.ok(checkedResponses.some(item=>item.url.endsWith('/haldo-arztbuch.js')&&item.status===200),
    'Live Pages encrypted Arztbuch module must return HTTP 200: '+JSON.stringify(checkedResponses));
  assert.ok(checkedResponses.some(item=>item.url.endsWith('/skeleton-atlas.js')&&item.status===200),
    'Live Pages skeleton viewer must return HTTP 200: '+JSON.stringify(checkedResponses));
  assert.ok(checkedResponses.some(item=>item.url.endsWith('/skeleton-catalog.json')&&item.status===200),
    'Live Pages skeleton catalogue must return HTTP 200: '+JSON.stringify(checkedResponses));
  assert.ok(checkedResponses.some(item=>item.url.endsWith('/skull-c1-landmark-annotations.template.json')&&item.status===200),
    'Live Pages landmark annotation template must return HTTP 200: '+JSON.stringify(checkedResponses));
  await root.locator('[data-hsa-landmarks]').click();
  await root.locator('[data-hsa-landmark-editor]').waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(()=>{
    const editor=document.querySelector('.hsa-root [data-hsa-landmark-editor]');
    const pairs=editor&&editor.querySelector('[data-hsa-landmark-pair]');
    const sourceUnits=editor&&editor.querySelector('[data-hsa-source-units]');
    const targetUnits=editor&&editor.querySelector('[data-hsa-target-units]');
    const sourceEvidence=editor&&editor.querySelector('[data-hsa-source-unit-evidence]');
    const targetEvidence=editor&&editor.querySelector('[data-hsa-target-unit-evidence]');
    return !!pairs&&pairs.options.length===3&&!!sourceUnits&&!!targetUnits&&sourceUnits.value==='m'&&targetUnits.value==='m'&&sourceUnits.readOnly&&targetUnits.readOnly&&!!sourceEvidence&&!!targetEvidence&&sourceEvidence.value.includes('Khronos glTF 2.0 Specification §3.4')&&sourceEvidence.value===targetEvidence.value;
  },null,{timeout:15000});
  const landmarkCanvas=await root.locator('[data-hsa-stage] canvas').boundingBox();
  assert.ok(landmarkCanvas&&landmarkCanvas.width>100&&landmarkCanvas.height>100,
    'Live Pages must keep the 3D canvas visible while the landmark editor is expanded.');

  // The canonical Arztbuch entry opens its own encrypted local vault.
  // Anatomy is a separate workspace; do not confuse the two public APIs.
  await page.waitForFunction(()=>typeof window.HalDo?.Arztbuch?.open==='function'&&
    typeof window.HalDo?.Anatomy3D?.open==='function'&&
    typeof window.HalDo?.Win?.open==='function',null,{timeout:15000});
  const appEntryPoints=await page.evaluate(()=>({
    arztbuchVersion:window.HalDo.Arztbuch.version,
    separate:window.HalDo.Arztbuch.open!==window.HalDo.Anatomy3D.open
  }));
  assert.equal(appEntryPoints.arztbuchVersion,'154.3.0',
    'Published Arztbuch must expose the canonical encrypted-vault module.');
  assert.equal(appEntryPoints.separate,true,
    'Arztbuch vault and Anatomy workspace must remain distinct entry points.');

  await page.evaluate(()=>window.HalDo.Arztbuch.open());
  const medicalVaultRoot=page.locator('.hdp154-root').last();
  await medicalVaultRoot.waitFor({state:'visible',timeout:15000});
  await medicalVaultRoot.locator('[data-ab-unlock-form]').waitFor({state:'visible',timeout:10000});
  assert.match(await medicalVaultRoot.innerText(),/HalDo Arztbuch Pro Max Professionell/);
  const medicalWindowId=await medicalVaultRoot.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(medicalWindowId,'The encrypted Arztbuch must open inside the canonical HalDo window manager.');
  await page.evaluate(id=>window.HalDo.Win.close(id),medicalWindowId);
  await medicalVaultRoot.waitFor({state:'detached',timeout:10000});

  // Open the distinct Anatomy overview, which contains the Farbige Anatomie card.
  await page.evaluate(()=>window.HalDo.Anatomy3D.open('overview'));
  const anatomyRoot=page.locator('.hdx-anatomy-host').last();
  await anatomyRoot.waitFor({state:'visible',timeout:15000});
  const overviewTab=anatomyRoot.locator('.hdx-tab[data-arzt-tab="overview"]');
  await overviewTab.waitFor({state:'visible',timeout:10000});
  const colorfulCard=anatomyRoot.locator('.hdx-card').filter({hasText:'Farbige Anatomie'}).first();
  await colorfulCard.waitFor({state:'visible',timeout:10000});
  const colorfulCardText=await colorfulCard.innerText();
  assert.match(colorfulCardText,/Persönliches 2D-Porträt/);
  assert.match(colorfulCardText,/getrennten Körper- und Human-Atlas-Quelllayern/);
  const colorfulLaunch=anatomyRoot.locator('button.hdx-btn[data-arzt-tab="anatomy"]');
  assert.match(await colorfulLaunch.innerText(),/Farbige Anatomie öffnen/);
  await colorfulLaunch.click();
  const colorfulTab=anatomyRoot.locator('.hdx-tab[data-arzt-tab="anatomy"]');
  assert.match(await colorfulTab.innerText(),/Farbige Anatomie/);
  await anatomyRoot.locator('[data-human-atlas-build-male]').waitFor({state:'visible',timeout:10000});
  assert.equal(await anatomyRoot.evaluate(node=>node.dataset.haldoAnatomyMode),'human-atlas');
  assert.deepEqual(failedCriticalRequests,[]);
  assert.deepEqual(pageErrors,[]);

  console.log('PASS GitHub Pages main index loaded: '+baseURL);
  console.log('PASS live Anatomy runtime, 179-entry catalog and empty-coordinate template with glTF meter evidence were published.');
  console.log('PASS live Anatomy app opened through its pinned HalDo launcher; unregistered skull stays hidden.');
  console.log('PASS live Anatomy launcher loaded the approved PersonalPhotoLibrary portrait as a decoded 2D image.');
  console.log('PASS live landmark editor exposes three manual pairs, standard-based meter units, and a visible 3D canvas.');
  console.log('PASS published Arztbuch entry opens its canonical encrypted-vault lock screen.');
  console.log('PASS separate published Anatomy overview exposes Farbige Anatomie, the personal 2D portrait notice, and the working launch route.');
  console.log('RESULT HalDo Anatomy Pages smoke test passed.');
}catch(error){
  console.error(error);
  if(failedCriticalRequests.length)console.error('FAILED CRITICAL REQUESTS',JSON.stringify(failedCriticalRequests));
  if(checkedResponses.length)console.error('CRITICAL RESPONSES',JSON.stringify(checkedResponses));
  if(pageErrors.length)console.error('BROWSER PAGE ERRORS',JSON.stringify(pageErrors));
  process.exitCode=1;
}finally{
  await browser.close();
}

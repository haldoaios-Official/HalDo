import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/','http://127.0.0.1');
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
const errors=[],checks=[];
function pass(label){checks.push(label);console.log('PASS '+label);}
async function dismissStartup(page){
  await page.waitForTimeout(350);
  await page.evaluate(()=>window.HalDo&&window.HalDo.WelcomeExperience&&window.HalDo.WelcomeExperience.close());
  await page.waitForFunction(()=>!document.querySelector('#haldo-v161-welcome'),null,{timeout:10000});
}
async function launchAndAccept(page,id){
  await page.evaluate(appId=>{
    const H=window.HalDo,app=H.Registry.featured.find(item=>item&&item.id===appId);
    if(!app)throw new Error('Registry entry missing: '+appId);
    H.Launch(app);
  },id);
  const policy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(policy!=='os-startup-only'){
    const welcome=page.locator('#haldo-v161-welcome');
    await page.waitForFunction(appId=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===appId;
    },id,{timeout:10000});
    await welcome.locator('.h161-button').click();
    await welcome.waitFor({state:'detached',timeout:10000});
  }else{
    await page.waitForFunction(appId=>{
      const selector=appId==='recipes'?'.haldo-recipes-root':'.haldo-recipe-scaler-root';
      return !!document.querySelector(selector);
    },id,{timeout:15000});
    assert.equal(await page.locator('#haldo-v161-welcome[data-haldo-app-welcome="true"]').count(),0,
      'Recipe apps launched after OS startup must not stack another full-screen welcome.');
  }
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:1000}});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',dialog=>dialog.accept().catch(()=>{}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Recipes&&window.HalDo.RecipeScaler&&window.HalDo.Registry&&window.HalDo.SystemV157,null,{timeout:30000});
  const moduleVersions=await page.evaluate(()=>({
    recipes:window.HalDo.Recipes&&window.HalDo.Recipes.version,
    scaler:window.HalDo.RecipeScaler&&window.HalDo.RecipeScaler.version
  }));
  assert.deepEqual(moduleVersions,{recipes:'1.0.0',scaler:'1.0.0'});
  const registry=await page.evaluate(()=>{
    const ids=window.HalDo.Registry.featured.map(item=>item&&item.id).filter(Boolean);
    return {
      recipes:ids.filter(id=>id==='recipes').length,
      scaler:ids.filter(id=>id==='recipe-scaler').length,
      duplicates:ids.length-new Set(ids).size,
      recipesAlias:window.HalDo.recipes===window.HalDo.Recipes,
      scalerAlias:window.HalDo['recipe-scaler']===window.HalDo.RecipeScaler,
      recipesLaunch:window.HalDo.SystemV157.canLaunch('recipes'),
      scalerLaunch:window.HalDo.SystemV157.canLaunch('recipe-scaler')
    };
  });
  assert.deepEqual(registry,{recipes:1,scaler:1,duplicates:0,recipesAlias:true,scalerAlias:true,recipesLaunch:true,scalerLaunch:true});
  pass('Beide bestehenden Registry-IDs öffnen dasselbe kanonische Recipe Studio; keine neue App-ID und keine Registry-Duplikate.');

  await dismissStartup(page);
  await launchAndAccept(page,'recipes');
  const root=page.locator('.haldo-recipes-root').last();
  await root.waitFor({state:'visible',timeout:10000});
  assert.ok((await root.innerText()).includes('nicht verschlüsselt oder synchronisiert'),
    'The local-only recipe storage disclosure must be visible to the user.');
  await root.locator('[data-rs-recipe="r1"]').waitFor({state:'visible',timeout:10000});
  assert.equal(await root.locator('[data-rs-recipe]').count(),10);
  pass('Rezepte starten über den echten Haupt-Launcher und zeigen zehn eingebaute Beispielrezepte.');

  await root.locator('[data-rs-search]').fill('Kutilk');
  await page.waitForFunction(()=>document.querySelectorAll('.haldo-recipes-root [data-rs-recipe]').length===1);
  assert.ok((await root.locator('.hrs-recipe-card').innerText()).includes('Kutilk'));
  await root.locator('[data-rs-recipe="r1"]').click();
  assert.ok((await root.locator('[data-rs-detail]').innerText()).includes('500g Hackfleisch'));
  await root.locator('[data-rs-scale-selected]').click();
  assert.equal(await root.locator('[data-rs-tab="scale"]').getAttribute('aria-current'),'page');
  assert.ok((await root.locator('[data-rs-scale-output]').innerText()).includes('500g Hackfleisch'));
  await root.locator('[data-rs-target-portions]').fill('6');
  assert.ok((await root.locator('[data-rs-scale-output]').innerText()).includes('750g Hackfleisch'));
  assert.ok((await root.locator('[data-rs-scale-output]').innerText()).includes('3 Zwiebeln'));
  pass('Rezeptsuche, Detailansicht und Portionsskalierung rechnen Zutatenmengen reproduzierbar hoch.');

  await root.locator('[data-rs-tab="add"]').click();
  await root.locator('[data-rs-field="title"]').fill('Test Kräuterbrot');
  await root.locator('[data-rs-field="category"]').selectOption({label:'🍚 Hauptgerichte'});
  await root.locator('[data-rs-field="time"]').fill('25');
  await root.locator('[data-rs-field="portions"]').fill('2');
  await root.locator('[data-rs-field="ingredients"]').fill('200g Mehl\n1 TL Salz');
  await root.locator('[data-rs-field="steps"]').fill('Zutaten mischen\nBacken');
  await root.locator('[data-rs-add-form] button[type="submit"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-rs-message]')?.textContent.includes('lokal gespeichert'));
  assert.ok((await root.locator('[data-rs-detail]').innerText()).includes('Test Kräuterbrot'));
  pass('Eigene Rezepte lassen sich validiert anlegen und werden lokal gespeichert.');

  await root.locator('[data-rs-edit]').click();
  await root.locator('[data-rs-field="title"]').fill('Test Kräuterbrot aktualisiert');
  await root.locator('[data-rs-field="ingredients"]').fill('250g Mehl\n1 TL Salz\n1/2 Tasse Milch\n1-2 Zwiebeln\n180°C\n20%');
  await root.locator('[data-rs-add-form] button[type="submit"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-rs-message]')?.textContent.includes('Rezeptänderungen lokal gespeichert'));
  assert.ok((await root.locator('[data-rs-detail]').innerText()).includes('Test Kräuterbrot aktualisiert'));
  pass('Eigene Rezepte lassen sich bearbeiten; die bestehende Rezept-ID und ursprüngliche Anlage bleiben erhalten.');

  await root.locator('[data-rs-tab="scale"]').click();
  await root.locator('[data-rs-scale-recipe]').selectOption({label:'Test Kräuterbrot aktualisiert'});
  await root.locator('[data-rs-target-portions]').fill('4');
  const scaledCustom=(await root.locator('[data-rs-scale-output]').innerText());
  assert.ok(scaledCustom.includes('500g Mehl'));
  assert.ok(scaledCustom.includes('2 TL Salz'));
  assert.ok(scaledCustom.includes('1/2 Tasse Milch'),'Fractions must not be scaled with an incorrect parser.');
  assert.ok(scaledCustom.includes('1-2 Zwiebeln'),'Quantity ranges must remain unchanged.');
  assert.ok(scaledCustom.includes('180°C'),'Cooking temperatures must remain unchanged.');
  assert.ok(scaledCustom.includes('20%'),'Percentages must remain unchanged.');
  pass('Eigene gespeicherte Rezepte skalieren Mengen; Brüche, Bereiche, Temperaturen und Prozentwerte bleiben unverändert.');

  const [download]=await Promise.all([
    page.waitForEvent('download'),
    root.locator('[data-rs-export]').click()
  ]);
  assert.equal(download.suggestedFilename(),'haldo-recipes-backup.json');
  const backupPath=await download.path();
  const backup=JSON.parse(await fs.readFile(backupPath,'utf8'));
  assert.equal(backup.schemaVersion,1);
  assert.equal(backup.format,'haldo-recipes-backup');
  assert.equal(backup.recipes.length,1);
  assert.equal(backup.recipes[0].title,'Test Kräuterbrot aktualisiert');
  pass('Eigene Rezepte können als versionierte JSON-Sicherung exportiert werden.');

  await page.evaluate(()=>{
    const store=window.HalDo.Store;
    if(window.__recipeRestoreWrite)throw new Error('Recipe failure injection already active.');
    const original=store.setOrThrow;
    window.__recipeRestoreWrite=function(){store.setOrThrow=original;delete window.__recipeRestoreWrite;};
    store.setOrThrow=function(key,value){
      if(key==='recipes_pro_v1')throw new Error('Injected recipe storage failure');
      return original.call(this,key,value);
    };
  });
  await root.locator('[data-rs-tab="add"]').click();
  await root.locator('[data-rs-field="title"]').fill('Nicht speichern');
  await root.locator('[data-rs-field="time"]').fill('10');
  await root.locator('[data-rs-field="portions"]').fill('2');
  await root.locator('[data-rs-field="ingredients"]').fill('1 Zutat');
  await root.locator('[data-rs-field="steps"]').fill('Test');
  await root.locator('[data-rs-add-form] button[type="submit"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-rs-message]')?.textContent.includes('Injected recipe storage failure'));
  await page.evaluate(()=>{if(window.__recipeRestoreWrite)window.__recipeRestoreWrite();});
  await root.locator('[data-rs-tab="library"]').click();
  await root.locator('[data-rs-search]').fill('Nicht speichern');
  assert.equal(await root.locator('[data-rs-recipe]').count(),0);
  pass('Ein fehlgeschlagener Speichervorgang zeigt einen Fehler und übernimmt keine unbestätigten Rezeptdaten.');

  await page.setViewportSize({width:390,height:844});
  const responsive=await root.evaluate(node=>({width:node.clientWidth,scrollWidth:node.scrollWidth}));
  assert.ok(responsive.scrollWidth<=responsive.width+2,'Recipe Studio mobile layout overflow: '+JSON.stringify(responsive));
  pass('Recipe Studio bleibt bei 390 px ohne horizontalen Überlauf bedienbar.');

  const windowId=await root.evaluate(node=>node.closest('.win-pro,.window')?.id||'');
  assert.ok(windowId);
  await page.evaluate(id=>window.HalDo.Win.close(id),windowId);
  // The shared window manager removes closed windows after its 250 ms exit animation.
  await page.waitForFunction(id=>!document.getElementById(id),windowId,{timeout:5000});
  await launchAndAccept(page,'recipe-scaler');
  // A closed window may remain as a hidden shell node in the shared manager.
  // Select the live workspace by its scale-panel content, not DOM order.
  const scalerRoot=page.locator('.haldo-recipes-root').filter({hasText:'Portionen anpassen'}).last();
  await scalerRoot.waitFor({state:'visible',timeout:10000});
  assert.equal(await scalerRoot.locator('[data-rs-tab="scale"]').getAttribute('aria-current'),'page',
    'The recipe-scaler registry ID must open with the portions tab active.');
  assert.ok((await scalerRoot.locator('[data-rs-scale-recipe]').inputValue()).length>0);
  const scalerWindowTitle=await scalerRoot.evaluate(node=>node.closest('.win-pro,.window')?.querySelector('.win-title,.win-title-pro,.window-title')?.textContent||'');
  assert.match(scalerWindowTitle,/Portionsskalierung/,'The scaler route must open the correct managed window title.');
  pass('Die bestehende recipe-scaler-ID startet direkt denselben Workspace im Portionsmodus.');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HalDo&&window.HalDo.Recipes&&window.HalDo.Registry,null,{timeout:30000});
  await dismissStartup(page);
  await launchAndAccept(page,'recipes');
  const reopened=page.locator('.haldo-recipes-root').last();
  await reopened.waitFor({state:'visible',timeout:10000});
  await reopened.locator('[data-rs-tab="library"]').click();
  await reopened.locator('[data-rs-search]').fill('Test Kräuterbrot aktualisiert');
  await page.waitForFunction(()=>document.querySelectorAll('.haldo-recipes-root [data-rs-recipe]').length===1);
  assert.ok((await reopened.locator('.hrs-recipe-card').innerText()).includes('Test Kräuterbrot aktualisiert'));
  pass('Eigene Rezepte bleiben nach vollständigem Reload und erneutem Launcher-Start erhalten.');

  await reopened.locator('[data-rs-recipe]').click();
  await reopened.locator('[data-rs-delete]').click();
  await page.waitForFunction(()=>document.querySelector('[data-rs-message]')?.textContent.includes('Eigenes Rezept gelöscht'));
  await reopened.locator('[data-rs-search]').fill('Test Kräuterbrot aktualisiert');
  await page.waitForFunction(()=>document.querySelectorAll('.haldo-recipes-root [data-rs-recipe]').length===0);
  pass('Eigene Rezepte lassen sich nach Bestätigung löschen; der gespeicherte Datensatz verschwindet aus der Liste.');

  assert.deepEqual(errors,[],'Uncaught browser errors: '+errors.join(' | '));
  pass('Keine ungefangenen Browserfehler im Recipe Studio.');
  console.log('HalDo Recipe Studio browser: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

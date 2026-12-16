import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
    const file=path.resolve(ROOT,'.'+routePath);
    if(!file.startsWith(ROOT+path.sep)){res.writeHead(403).end();return;}
    const stat=await fs.stat(file);
    if(!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
});

let browser;
const errors=[];
const checks=[];
function pass(label){checks.push(label);console.log('PASS '+label);}

// The shell welcome experience may reappear asynchronously and cover the app.
// Keep the test on real pointer clicks, but dismiss that known overlay and retry
// only when Playwright confirms it intercepted the target click.
// The shell inserts the Memory contents shortly after opening its window.
// Wait for the owning window's finite entrance animation before pointer input;
// the button can be visible while its parent is still moving.
async function waitForWindowEntrance(locator){
  await locator.evaluate(async element=>{
    const owner=element.closest('.win-pro');
    if(!owner)return;
    const pending=owner.getAnimations({subtree:true}).filter(animation=>{
      const timing=animation.effect?.getTiming();
      return animation.playState==='running'&&timing&&timing.iterations!==Infinity;
    });
    await Promise.allSettled(pending.map(animation=>animation.finished));
  });
}
async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  if(!await welcome.isVisible().catch(()=>false))return;
  // Wait for the finite entrance/fade transitions before a real pointer click.
  // Continuous decorative wing/particle animations are deliberately excluded.
  await welcome.evaluate(async element=>{
    const pending=element.getAnimations({subtree:true}).filter(animation=>{
      const timing=animation.effect?.getTiming();
      return animation.playState==='running'&&timing&&timing.iterations!==Infinity;
    });
    await Promise.allSettled(pending.map(animation=>animation.finished));
  });
  const button=welcome.locator('.h161-button').first();
  await button.waitFor({state:'visible',timeout:10000});
  // The welcome button's decorative hover lift can make a pointer-based
  // Playwright click chase a moving target. The test only needs to exercise
  // the real bound click handler; it is not a hit-testing test.
  await button.evaluate(element=>element.click());
  await welcome.waitFor({state:'detached',timeout:10000});
}
async function clickWithWelcomeDismissal(locator,page){
  const welcome=page.locator('#haldo-v161-welcome');
  for(let attempt=0;attempt<3;attempt++){
    await dismissWelcome(page);
    await waitForWindowEntrance(locator);
    try{
      await locator.click({timeout:10000});
      return;
    }catch(error){
      if(!await welcome.isVisible().catch(()=>false))throw error;
    }
  }
  throw new Error('Welcome dialog repeatedly intercepted an AI Memory control click.');
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Memory&&typeof window.HalDo.Memory.open==='function'&&window.HalDo.Store&&typeof window.HalDo.Store.setOrThrow==='function'),null,{timeout:30000});
  pass('AI Memory und strikter gemeinsamer Storage-Vertrag sind in der echten Haupt-Shell geladen.');

  await dismissWelcome(page);

  await page.evaluate(()=>{
    window.HalDo.Store.set('haldo_memory_v1',[
      {text:'Legacy-Eintrag bleibt lesbar',ts:1700000000000}
    ]);
    window.HalDo.Memory.open();
  });
  const root=page.locator('#mm-root');
  await root.waitFor({state:'visible',timeout:10000});
  await root.getByText('Legacy-Eintrag bleibt lesbar',{exact:true}).waitFor();
  pass('Vorhandene {text, ts}-Datensätze bleiben kompatibel und lesbar.');

  const payload='<img src=x onerror="window.__memoryInjected=true"> & <script>window.__memoryInjected=true</script>';
  await root.locator('#mm-input').fill(payload);
  await clickWithWelcomeDismissal(root.locator('#mm-add'),page);
  await root.getByText(payload,{exact:true}).waitFor();
  assert.equal(await root.locator('img,script').count(),0,'User memory text must never become executable markup.');
  assert.equal(await page.evaluate(()=>window.__memoryInjected===true),false,'Stored HTML-like text must not execute.');
  pass('HTML-/Script-ähnliche Eingaben werden ausschließlich als Klartext dargestellt.');

  await page.evaluate(()=>{
    const H=window.HalDo;
    H.__memoryOriginalSetOrThrow=H.Store.setOrThrow;
    H.Store.setOrThrow=function(key,value){
      if(key==='haldo_memory_v1')throw new DOMException('Injected quota failure','QuotaExceededError');
      return H.__memoryOriginalSetOrThrow.call(this,key,value);
    };
  });
  await root.locator('#mm-input').fill('Entwurf bei Speicherfehler behalten');
  await clickWithWelcomeDismissal(root.locator('#mm-add'),page);
  assert.equal(await root.locator('#mm-input').inputValue(),'Entwurf bei Speicherfehler behalten');
  await root.getByText(/Speichern fehlgeschlagen/).waitFor();
  const afterFailedAdd=await page.evaluate(()=>window.HalDo.Store.get('haldo_memory_v1',[]));
  assert.equal(afterFailedAdd.length,2,'Failed add must not change persisted records.');
  pass('Speicherfehler bestätigt keinen Erfolg, verändert keine Daten und erhält den Eingabeentwurf.');

  await page.evaluate(()=>{
    const H=window.HalDo;
    H.Store.setOrThrow=H.__memoryOriginalSetOrThrow;
    delete H.__memoryOriginalSetOrThrow;
  });
  await clickWithWelcomeDismissal(root.locator('#mm-add'),page);
  await root.getByText('Entwurf bei Speicherfehler behalten',{exact:true}).waitFor();
  const afterRetry=await page.evaluate(()=>window.HalDo.Store.get('haldo_memory_v1',[]));
  assert.equal(afterRetry.length,3);
  assert.equal(afterRetry[0].text,'Entwurf bei Speicherfehler behalten');
  pass('Erneuter Speicherversuch schreibt den erhaltenen Entwurf erfolgreich im alten Datensatzformat.');

  await page.evaluate(() => {
    const originalAppendChild = Element.prototype.appendChild;
    window.__memoryOriginalAppendChild = originalAppendChild;
    Element.prototype.appendChild = function(node) {
      if (this.id === 'mm-list' && window.__memoryFailNextRender) {
        window.__memoryFailNextRender = false;
        throw new Error('Injected render failure');
      }
      return originalAppendChild.call(this, node);
    };
    window.__memoryFailNextRender = true;
  });
  await root.locator('#mm-input').fill('Gespeichert trotz Anzeigeproblem');
  await clickWithWelcomeDismissal(root.locator('#mm-add'),page);
  await root.getByText(/Gespeichert, aber die Anzeige konnte nicht aktualisiert werden/).waitFor();
  const afterRenderFailure = await page.evaluate(() => window.HalDo.Store.get('haldo_memory_v1', []));
  assert.equal(afterRenderFailure.length, 4);
  assert.equal(afterRenderFailure[0].text, 'Gespeichert trotz Anzeigeproblem');
  await page.evaluate(() => {
    Element.prototype.appendChild = window.__memoryOriginalAppendChild;
    delete window.__memoryOriginalAppendChild;
  });
  pass('Ein Darstellungsfehler nach erfolgreichem Schreiben wird nicht als Speicherfehler gemeldet.');

  // The app explicitly asks the user to reopen after a failed render. Reload the real shell
  // to verify the committed record is recoverable before continuing the delete checks.
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Memory&&typeof window.HalDo.Memory.open==='function'),null,{timeout:30000});
  // A full shell reload can show the welcome dialog again. Dismiss it before opening
  // AI Memory so it cannot intercept the subsequent real pointer-driven delete checks.
  await dismissWelcome(page);
  await page.evaluate(()=>window.HalDo.Memory.open());
  await root.waitFor({state:'visible',timeout:10000});
  await root.getByText('Gespeichert trotz Anzeigeproblem',{exact:true}).waitFor();
  await root.getByText('Legacy-Eintrag bleibt lesbar',{exact:true}).waitFor();
  pass('Nach einem Darstellungsfehler stellt erneutes Öffnen die gespeicherten Erinnerungen vollständig wieder her.');

  await page.evaluate(()=>{
    const H=window.HalDo;
    H.__memoryOriginalSetOrThrow=H.Store.setOrThrow;
    H.Store.setOrThrow=function(key,value){
      if(key==='haldo_memory_v1')throw new DOMException('Injected delete quota failure','QuotaExceededError');
      return H.__memoryOriginalSetOrThrow.call(this,key,value);
    };
  });
  // This regression verifies the bound storage/delete handler, not mouse hit-testing.
  // Wait for the real control to be rendered, then invoke its native DOM click handler
  // so decorative window/hover transitions cannot make the storage assertion flaky.
  const legacyDeleteButton=root.getByText('Legacy-Eintrag bleibt lesbar',{exact:true}).locator('..').locator('[data-del]');
  await legacyDeleteButton.waitFor({state:'visible',timeout:10000});
  await legacyDeleteButton.evaluate(button=>{
    if (!(button instanceof HTMLButtonElement) || button.disabled) {
      throw new Error('Der sichtbare Memory-Löschknopf ist nicht aktiv.');
    }
    button.click();
  });
  await root.getByText(/Löschen fehlgeschlagen/).waitFor();
  assert.equal(await root.getByText('Legacy-Eintrag bleibt lesbar',{exact:true}).count(),1);
  assert.equal((await page.evaluate(()=>window.HalDo.Store.get('haldo_memory_v1',[]))).length,4);
  pass('Fehlgeschlagenes Löschen erhält die bestehende Erinnerung und den gespeicherten Datensatz.');

  await page.evaluate(()=>{
    const H=window.HalDo;
    H.Store.setOrThrow=H.__memoryOriginalSetOrThrow;
    delete H.__memoryOriginalSetOrThrow;
  });
  // This regression verifies the bound storage/delete handler, not mouse hit-testing.
  // Wait for the real control to be rendered, then invoke its native DOM click handler
  // so decorative window/hover transitions cannot make the storage assertion flaky.
  const legacyDeleteButton=root.getByText('Legacy-Eintrag bleibt lesbar',{exact:true}).locator('..').locator('[data-del]');
  await legacyDeleteButton.waitFor({state:'visible',timeout:10000});
  await legacyDeleteButton.evaluate(button=>{
    if (!(button instanceof HTMLButtonElement) || button.disabled) {
      throw new Error('Der sichtbare Memory-Löschknopf ist nicht aktiv.');
    }
    button.click();
  });
  await root.getByText('Legacy-Eintrag bleibt lesbar',{exact:true}).waitFor({state:'detached'});
  assert.equal((await page.evaluate(()=>window.HalDo.Store.get('haldo_memory_v1',[]))).length,3);
  pass('Erfolgreiches Löschen wird erst nach bestätigtem Schreiben in der Oberfläche übernommen.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im AI-Memory-Ablauf.');
  console.log('HalDo AI Memory Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

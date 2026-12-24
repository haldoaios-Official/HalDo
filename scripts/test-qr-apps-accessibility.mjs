import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
  '.glb':'model/gltf-binary','.txt':'text/plain; charset=utf-8'
};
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
const pageErrors=[];
const qrChecks=[];
const stickerChecks=[];
function qrPass(label){qrChecks.push(label);console.log('PASS QR Studio accessibility: '+label);}
function stickerPass(label){stickerChecks.push(label);console.log('PASS QR Sticker accessibility: '+label);}

async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  const present=await welcome.waitFor({state:'visible',timeout:10000}).then(()=>true).catch(()=>false);
  if(!present)return;
  const primary=welcome.locator('.h161-button').first();
  if(await primary.count()){
    await primary.click({timeout:10000});
    await welcome.waitFor({state:'detached',timeout:10000});
  }else{
    await page.evaluate(()=>window.HalDo?.WelcomeExperience?.close?.());
    await welcome.waitFor({state:'detached',timeout:10000});
  }
}
async function closeWindow(root){
  await root.evaluate(node=>{
    const owner=node.closest('.window,.win-pro,.window-pro');
    const close=owner&&owner.querySelector('[data-act="close"],.wc-close,.window-close');
    if(!close)throw new Error('QR application has no working window close control.');
    close.click();
  });
  await root.waitFor({state:'detached',timeout:5000});
}
async function launch(page,id){
  await page.waitForTimeout(350);
  const startupWelcome=page.locator('#haldo-v161-welcome');
  if(await startupWelcome.count()&&!(await startupWelcome.getAttribute('data-haldo-app-welcome'))){
    await startupWelcome.locator('.h161-button').first().click();
  }
  await page.evaluate(appId=>{
    const H=window.HalDo;
    const app=H.Registry.featured.find(item=>item&&item.id===appId);
    if(!app)throw new Error('Registry entry missing: '+appId);
    H.Launch(app);
  },id);
  const appWelcome=page.locator('#haldo-v161-welcome');
  const policy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(policy!=='os-startup-only'){
    await page.waitForFunction(appId=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===appId;
    },id,{timeout:10000});
    await appWelcome.locator('.h161-button').click();
    await appWelcome.waitFor({state:'detached',timeout:10000});
  }else{
    assert.equal(await appWelcome.count(),0,'The startup-only Welcome must not be repeated when launching QR Studio.');
  }
  const root=page.locator('[data-qr-app="'+id+'"]').last();
  await root.waitFor({state:'visible',timeout:15000});
  return root;
}
async function assertVisibleFocus(locator,label){
  const state=await locator.evaluate(el=>({
    focused:el===document.activeElement,
    keyboardFocus:el.matches(':focus-visible'),
    outlineWidth:getComputedStyle(el).outlineWidth,
    outlineStyle:getComputedStyle(el).outlineStyle
  }));
  assert.equal(state.focused,true,label+' must receive keyboard focus.');
  assert.equal(state.keyboardFocus,true,label+' must match :focus-visible.');
  assert.equal(state.outlineStyle,'solid',label+' must have a visible solid focus outline.');
  assert.ok(parseFloat(state.outlineWidth)>=3,label+' focus outline must be at least 3px.');
}
async function checkFormLabels(root,typeSelect,kind,labels){
  await typeSelect.selectOption(kind);
  for(const name of labels){
    const control=root.getByLabel(name,{exact:false});
    assert.equal(await control.count(),1,kind+' field must expose the label "'+name+'".');
    const labelData=await control.evaluate(el=>({
      count:el.labels?el.labels.length:0,
      text:el.labels?Array.from(el.labels).map(label=>label.textContent.trim()).join(' '):''
    }));
    assert.equal(labelData.count,1,kind+' field "'+name+'" must have exactly one associated label.');
    assert.ok(labelData.text.length>0,kind+' field "'+name+'" must have non-empty label text.');
  }
}
async function checkMobileWidth(page,root,width,label){
  await page.setViewportSize({width,height:844});
  await page.waitForTimeout(100);
  const metrics=await root.evaluate(node=>{
    const canvas=node.querySelector('canvas');
    const wrap=node.querySelector('.hdqr-canvas-wrap');
    return {
      clientWidth:node.clientWidth,
      scrollWidth:node.scrollWidth,
      canvasWidth:canvas?canvas.getBoundingClientRect().width:0,
      wrapWidth:wrap?wrap.getBoundingClientRect().width:0
    };
  });
  assert.ok(metrics.clientWidth>0,label+' must retain a measurable content width at '+width+'px.');
  assert.ok(metrics.scrollWidth<=metrics.clientWidth+1,label+' must not overflow horizontally at '+width+'px.');
  if(metrics.canvasWidth&&metrics.wrapWidth){
    assert.ok(metrics.canvasWidth<=metrics.wrapWidth+1,label+' QR canvas must fit its preview at '+width+'px.');
  }
}

try{
  let base=process.env.HALDO_PAGES_URL||'';
  if(!base){
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const address=server.address();
    base='http://127.0.0.1:'+address.port;
  }
  const normalizedBase=base.endsWith('/')?base:base+'/';
  const indexURL=new URL('index.html',normalizedBase);
  indexURL.searchParams.set('qrAccessibility',String(Date.now()));
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.goto(indexURL.toString(),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.QRApps&&window.HalDo.QRApps.version==='1.0.0'),null,{timeout:30000});
  await dismissWelcome(page);

  const qr=await launch(page,'qr');
  const typeSelect=qr.getByRole('combobox',{name:'QR-Typ'});
  const generate=qr.getByRole('button',{name:'QR-Code erstellen'});
  const clear=qr.getByRole('button',{name:'Leeren'});
  const output=qr.locator('[data-qr-output]');
  assert.equal(await typeSelect.count(),1);
  assert.equal(await generate.count(),1);
  assert.equal(await clear.count(),1);
  qrPass('The QR type selector and both primary actions expose unique programmatic names.');

  await checkFormLabels(qr,typeSelect,'url',['https://example.com']);
  await checkFormLabels(qr,typeSelect,'text',['Text oder Notiz']);
  await checkFormLabels(qr,typeSelect,'wifi',['WLAN-Name (SSID)','WLAN-Passwort','Sicherheit','Verstecktes WLAN']);
  await checkFormLabels(qr,typeSelect,'contact',['Vorname','Nachname','Telefon','E-Mail']);
  await checkFormLabels(qr,typeSelect,'email',['Empfänger-Adresse','Betreff','Nachricht']);
  await checkFormLabels(qr,typeSelect,'sms',['Telefonnummer','Nachricht']);
  await checkFormLabels(qr,typeSelect,'geo',['Breitengrad','Längengrad']);
  qrPass('All seven QR payload types expose associated labels for every dynamic input, select and checkbox.');

  await typeSelect.selectOption('url');
  const urlField=qr.getByLabel('https://example.com',{exact:true});
  await typeSelect.focus();
  await page.keyboard.press('Tab');
  assert.equal(await urlField.evaluate(el=>el===document.activeElement),true,'Tab from QR type must move to the URL field.');
  await assertVisibleFocus(urlField,'QR URL field');
  await page.keyboard.type('https://example.com/qr-keyboard');
  await page.keyboard.press('Tab');
  await assertVisibleFocus(generate,'QR Generate button');
  await page.keyboard.press('Enter');
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  assert.equal(await output.getAttribute('role'),'status');
  assert.equal(await output.getAttribute('aria-live'),'polite');
  assert.equal(await output.getAttribute('aria-atomic'),'true');
  qrPass('Keyboard Tab and Enter generate a QR code; its result is exposed as an atomic polite status region.');

  const qrCanvas=output.locator('.hdqr-result canvas');
  assert.equal(await qrCanvas.getAttribute('role'),'img');
  assert.equal(await qrCanvas.getAttribute('aria-label'),'QR-Code: Webadresse');
  qrPass('The generated QR canvas has a screen-reader image role and a type-specific accessible name.');

  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{
      configurable:true,
      value:{writeText:async value=>{window.__haldoQrClipboard=value;}}
    });
  });
  await page.keyboard.press('Tab');
  assert.equal(await clear.evaluate(el=>el===document.activeElement),true,'Tab after Generate must focus Clear.');
  await page.keyboard.press('Tab');
  const download=qr.getByRole('button',{name:'PNG speichern'});
  await assertVisibleFocus(download,'QR PNG download button');
  const [qrDownload]=await Promise.all([
    page.waitForEvent('download',{timeout:15000}),
    page.keyboard.press('Enter')
  ]);
  const downloadedPath=await qrDownload.path();
  assert.ok(downloadedPath);
  const png=await fs.readFile(downloadedPath);
  assert.ok(png.length>100&&png[0]===0x89&&png[1]===0x50&&png[2]===0x4e&&png[3]===0x47);
  await page.keyboard.press('Tab');
  const copy=qr.getByRole('button',{name:'Inhalt kopieren'});
  await assertVisibleFocus(copy,'QR copy button');
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>window.__haldoQrClipboard==='https://example.com/qr-keyboard');
  assert.equal(await page.evaluate(()=>window.__haldoQrClipboard),'https://example.com/qr-keyboard');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await clear.evaluate(el=>el===document.activeElement),true,'Shift+Tab must return from output actions to Clear.');
  await page.keyboard.press('Enter');
  await output.getByText('Eingaben wurden geleert.').waitFor({state:'visible',timeout:5000});
  qrPass('Keyboard-only Tab/Enter/Shift+Tab operates PNG download, clipboard copy and Clear without a mouse.');

  await typeSelect.selectOption('url');
  await urlField.fill('https://example.com/qr-mobile');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  await checkMobileWidth(page,qr,320,'QR Studio');
  await checkMobileWidth(page,qr,390,'QR Studio');
  qrPass('QR Studio form and generated canvas stay within the app content at 320px and 390px.');

  await closeWindow(qr);

  const stickers=await launch(page,'qr-sticker');
  const input=stickers.getByRole('textbox',{name:'Ein Aufkleber pro Zeile · Format: Titel | Inhalt'});
  const generateStickers=stickers.getByRole('button',{name:'Sticker erstellen'});
  const print=stickers.getByRole('button',{name:'Drucken'});
  const status=stickers.locator('[data-qr-sticker-status]');
  const stickerOutput=stickers.locator('[data-qr-sticker-output]');
  assert.equal(await input.count(),1);
  assert.equal(await input.evaluate(el=>el.labels&&el.labels.length),1);
  assert.equal(await status.getAttribute('role'),'status');
  assert.equal(await status.getAttribute('aria-live'),'polite');
  assert.equal(await status.getAttribute('aria-atomic'),'true');
  stickerPass('The sticker textarea has a programmatic label and the progress/result message is an atomic polite status region.');

  await input.focus();
  await page.keyboard.type('HalDo Test | https://example.com/sticker-keyboard');
  await page.keyboard.press('Tab');
  await assertVisibleFocus(generateStickers,'Sticker Generate button');
  await page.keyboard.press('Enter');
  await stickerOutput.locator('[data-qr-sticker-card]').waitFor({state:'visible',timeout:15000});
  assert.equal(await status.innerText(),'1 Sticker erfolgreich erstellt.');
  const stickerCanvas=stickerOutput.locator('canvas').first();
  assert.equal(await stickerCanvas.getAttribute('role'),'img');
  assert.equal(await stickerCanvas.getAttribute('aria-label'),'QR-Code für Sticker HalDo Test');
  stickerPass('Keyboard Tab and Enter generate a sticker; its canvas is exposed as a named image.');

  await page.evaluate(()=>{
    window.__haldoQrPrintCalls=0;
    window.print=()=>{window.__haldoQrPrintCalls+=1;};
  });
  await page.keyboard.press('Tab');
  await assertVisibleFocus(print,'Sticker Print button');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>window.__haldoQrPrintCalls),1);
  stickerPass('Keyboard Enter activates the enabled print action after successful sticker generation.');

  for(const width of [320,390]){
    await page.setViewportSize({width,height:844});
    await page.waitForTimeout(100);
    const metrics=await stickers.evaluate(node=>{
      const grid=node.querySelector('.hdqr-sticker-grid');
      return {
        clientWidth:node.clientWidth,
        scrollWidth:node.scrollWidth,
        columns:grid?getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length:0
      };
    });
    assert.ok(metrics.clientWidth>0,'QR Sticker must retain a measurable content width at '+width+'px.');
    assert.ok(metrics.scrollWidth<=metrics.clientWidth+1,'QR Sticker must not overflow horizontally at '+width+'px.');
    assert.equal(metrics.columns,1,'QR Sticker cards must stack in one column at '+width+'px.');
  }
  stickerPass('QR Sticker keeps a one-column layout without horizontal overflow at 320px and 390px.');

  assert.deepEqual(pageErrors,[],'Uncaught browser errors: '+pageErrors.join(' | '));
  stickerPass('Both QR applications completed the accessibility regression without uncaught browser errors.');

  console.log('HalDo QR Studio keyboard/accessibility Chromium: '+qrChecks.length+'/'+qrChecks.length+' checks passed.');
  console.log('HalDo QR Sticker keyboard/accessibility Chromium: '+stickerChecks.length+'/'+stickerChecks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  if(server.listening)await new Promise(resolve=>server.close(resolve));
}

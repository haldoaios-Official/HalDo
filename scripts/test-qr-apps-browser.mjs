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
const externalQrRequests=[];
function qrPass(label){qrChecks.push(label);console.log('PASS QR Studio: '+label);}
function stickerPass(label){stickerChecks.push(label);console.log('PASS QR Sticker: '+label);}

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
  const hasSharedAppWelcomeRouter=await page.evaluate(()=>!!(
    window.HalDo?.AppWelcomeRouter&&window.HalDo.AppWelcomeRouter.version==='1.0.0'
  ));
  await page.evaluate(appId=>{
    const H=window.HalDo;
    const app=H.Registry.featured.find(item=>item&&item.id===appId);
    if(!app)throw new Error('Registry entry missing: '+appId);
    H.Launch(app);
  },id);
  const appWelcome=page.locator('#haldo-v161-welcome');
  if(hasSharedAppWelcomeRouter){
    await page.waitForFunction(appId=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===appId;
    },id,{timeout:10000});
    await appWelcome.locator('.h161-button').click();
  }
  // The PR browser run serves the candidate branch (and must exercise its
  // shared app Welcome). The published-Pages smoke run targets current main,
  // which may not have that PR-only router yet; there we verify the existing
  // direct app launch instead of waiting for an overlay the page cannot show.
  const root=page.locator('[data-qr-app="'+id+'"]').last();
  await root.waitFor({state:'visible',timeout:15000});
  return root;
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
  indexURL.searchParams.set('qrPagesSmoke',String(Date.now()));
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  const localOrigin=new URL(base).origin;
  page.on('request',request=>{
    const url=request.url();
    let origin='';
    try{origin=new URL(url).origin;}catch{}
    if(origin!==localOrigin&&/qrcode-generator|qr-api|qr-service|barcode-api|jsdelivr\.net\/npm\/qrcode|unpkg\.com\/qrcode/i.test(url))externalQrRequests.push(url);
  });
  await page.goto(indexURL.toString(),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.QRApps&&window.HalDo.QRApps.version==='1.0.0'),null,{timeout:30000});
  await dismissWelcome(page);

  const mainVersion=await page.evaluate(()=>window.HalDo.Master&&window.HalDo.Master.version);
  const runtime=await page.evaluate(()=>({
    ids:window.HalDo.QRApps.appIds,
    status:window.HalDo.QRApps.status(),
    qrCount:window.HalDo.Registry.featured.filter(x=>x.id==='qr').length,
    stickerCount:window.HalDo.Registry.featured.filter(x=>x.id==='qr-sticker').length,
    qrCategory:window.HalDo.Master.getCategoryApps('P').filter(x=>x.id==='qr').length,
    stickerCategory:window.HalDo.Master.getCategoryApps('P').filter(x=>x.id==='qr-sticker').length,
    renderer:typeof window.qrcode,
    utf8:typeof window.qrcode?.stringToBytesFuncs?.['UTF-8'],
    rendererLoaded:performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/HalDo/apps/qr/vendor/qrcode-generator.js')),
    qrHandler:typeof window.HalDo.qr?.open,
    stickerHandler:typeof window.HalDo['qr-sticker']?.open
  }));
  assert.deepEqual(runtime,{
    ids:['qr','qr-sticker'],
    status:[{id:'qr',ready:true},{id:'qr-sticker',ready:true}],
    qrCount:1,stickerCount:1,qrCategory:1,stickerCategory:1,
    renderer:'function',utf8:'function',rendererLoaded:true,
    qrHandler:'function',stickerHandler:'function'
  });
  const shellVersionAfter=await page.evaluate(()=>window.HalDo.Master&&window.HalDo.Master.version);
  assert.equal(shellVersionAfter,mainVersion,'QR module must not overwrite the global HalDo build version.');
  const source=await fs.readFile(path.join(ROOT,'HalDo/apps/qr/haldo-qr-apps.js'),'utf8');
  assert.equal(/\bfetch\s*\(|XMLHttpRequest|WebSocket|jsdelivr|unpkg\.com|QR_LIBRARY_URL/.test(source),false,
    'QR app module must not contain external QR transport or CDN loading.');
  qrPass('The existing qr and qr-sticker IDs launch exactly once; the local UTF-8 renderer is loaded and the global HalDo version is unchanged.');

  const qr=await launch(page,'qr');
  const type=qr.locator('[data-qr-type]');
  const fields=qr.locator('[data-qr-fields]');
  const generate=qr.locator('[data-qr-generate]');
  const output=qr.locator('[data-qr-output]');

  await type.selectOption('url');
  await fields.locator('[data-qr-field="url"]').fill('https://example.com/haldo?source=local');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  assert.equal(await output.locator('.hdqr-result canvas').count(),1);
  assert.match(await output.locator('[data-qr-preview]').innerText(),/https:\/\/example\.com\/haldo/);
  qrPass('A URL payload produces a real local canvas preview.');

  await type.selectOption('wifi');
  await fields.locator('[data-qr-field="ssid"]').fill('HalDo-Gast');
  await fields.locator('[data-qr-field="password"]').fill('synthetic-wifi-secret-123');
  await fields.locator('[data-qr-field="encryption"]').selectOption('WPA');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  const wifiPreview=await output.locator('[data-qr-preview]').innerText();
  assert.match(wifiPreview,/WLAN-Zugangsdaten sind codiert/);
  assert.doesNotMatch(wifiPreview,/synthetic-wifi-secret-123|HalDo-Gast/);
  assert.equal(await output.locator('.hdqr-result canvas').count(),1);
  qrPass('Wi-Fi QR is rendered locally; network name and password are not echoed into the result preview.');

  await type.selectOption('contact');
  await fields.locator('[data-qr-field="first"]').fill('HalDo');
  await fields.locator('[data-qr-field="last"]').fill('Donma');
  await fields.locator('[data-qr-field="phone"]').fill('+491234567890');
  await fields.locator('[data-qr-field="email"]').fill('haldo@example.com');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  const vcard=await output.locator('[data-qr-preview]').textContent();
  assert.match(vcard,/BEGIN:VCARD\r\nVERSION:3\.0/);
  assert.match(vcard,/N:Donma;HalDo/);
  assert.match(vcard,/FN:HalDo Donma/);
  assert.match(vcard,/TEL;TYPE=CELL:\+491234567890/);
  assert.match(vcard,/EMAIL:haldo@example\.com/);
  const escapedCr=await page.evaluate(()=>window.HalDo.QRApps.escapeVCardField('HalDo\rBEGIN:VEVENT'));
  assert.equal(escapedCr,'HalDo\\nBEGIN:VEVENT');
  const escapedCrLf=await page.evaluate(()=>window.HalDo.QRApps.escapeVCardField('HalDo\r\nBEGIN:VEVENT'));
  assert.equal(escapedCrLf,'HalDo\\nBEGIN:VEVENT');
  const escapedLf=await page.evaluate(()=>window.HalDo.QRApps.escapeVCardField('HalDo\nBEGIN:VEVENT'));
  assert.equal(escapedLf,'HalDo\\nBEGIN:VEVENT');
  qrPass('Contact vCard encodes name, phone and e-mail; CR, CRLF and LF field injection are escaped by the exact production encoder.');

  await type.selectOption('email');
  await fields.locator('[data-qr-field="email"]').fill('info@example.com');
  await fields.locator('[data-qr-field="subject"]').fill('HalDo Test');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  assert.match(await output.locator('[data-qr-preview]').innerText(),/^mailto:info@example\.com\?subject=HalDo%20Test$/);
  await type.selectOption('email');
  await fields.locator('[data-qr-field="email"]').fill('info@example.com?bcc=attacker@example.net');
  await generate.click();
  await output.locator('[role="alert"]').waitFor({state:'visible',timeout:5000});
  assert.match(await output.locator('[role="alert"]').innerText(),/gültige E-Mail/);
  await type.selectOption('sms');
  await fields.locator('[data-qr-field="phone"]').fill('+491234567890');
  await fields.locator('[data-qr-field="body"]').fill('Synthetic HalDo SMS');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  assert.equal((await output.locator('[data-qr-preview]').innerText()).trim(),'SMSTO:+491234567890:Synthetic HalDo SMS');
  await fields.locator('[data-qr-field="body"]').fill('valid text\r\nSMSTO:+19999999999:injected');
  await generate.click();
  await output.locator('[role="alert"]').waitFor({state:'visible',timeout:5000});
  assert.match(await output.locator('[role="alert"]').innerText(),/Steuerzeichen/);
  await type.selectOption('geo');
  await fields.locator('[data-qr-field="latitude"]').fill('52.52');
  await fields.locator('[data-qr-field="longitude"]').fill('13.405');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  assert.equal((await output.locator('[data-qr-preview]').innerText()).trim(),'geo:52.52,13.405');
  qrPass('Email and coordinate payloads are correctly encoded; valid geographic bounds are accepted.');

  await type.selectOption('geo');
  await fields.locator('[data-qr-field="latitude"]').fill('91');
  await fields.locator('[data-qr-field="longitude"]').fill('13');
  await generate.click();
  await output.locator('[role="alert"]').waitFor({state:'visible',timeout:5000});
  assert.match(await output.locator('[role="alert"]').innerText(),/gültige Koordinaten/);
  await type.selectOption('url');
  await fields.locator('[data-qr-field="url"]').fill('javascript:alert(1)');
  await generate.click();
  await output.locator('[role="alert"]').waitFor({state:'visible',timeout:5000});
  assert.match(await output.locator('[role="alert"]').innerText(),/HTTP- und HTTPS/);
  await fields.locator('[data-qr-field="url"]').fill('https://user:password@example.com');
  await generate.click();
  await output.locator('[role="alert"]').waitFor({state:'visible',timeout:5000});
  assert.match(await output.locator('[role="alert"]').innerText(),/Zugangsdaten/);
  qrPass('Invalid coordinates, non-HTTP schemes and credential-bearing URLs fail closed.');

  await type.selectOption('text');
  await fields.locator('[data-qr-field="text"]').fill('X'.repeat(2049));
  await generate.click();
  await output.locator('[role="alert"]').waitFor({state:'visible',timeout:5000});
  assert.match(await output.locator('[role="alert"]').innerText(),/2\.048 UTF-8-Bytes/);
  qrPass('QR payloads above the documented 2,048 UTF-8-byte limit are rejected.');

  await type.selectOption('url');
  await fields.locator('[data-qr-field="url"]').fill('https://example.com/qr-download');
  await generate.click();
  await output.locator('.hdqr-result canvas').waitFor({state:'visible',timeout:15000});
  const [qrDownload]=await Promise.all([
    page.waitForEvent('download',{timeout:15000}),
    output.locator('[data-qr-download]').click()
  ]);
  assert.match(qrDownload.suggestedFilename(),/^haldo-qr-\d+\.png$/);
  const downloadPath=await qrDownload.path();
  assert.ok(downloadPath);
  const png=await fs.readFile(downloadPath);
  assert.ok(png.length>100&&png[0]===0x89&&png[1]===0x50&&png[2]===0x4e&&png[3]===0x47);
  qrPass('PNG export is a real local image download with the expected file signature.');

  assert.deepEqual(externalQrRequests,[],'QR generation must not contact a QR API, CDN or remote renderer.');
  await closeWindow(qr);
  qrPass('QR generation produced no request to a remote QR API or renderer.');

  const stickers=await launch(page,'qr-sticker');
  const input=stickers.locator('[data-qr-sticker-input]');
  const generateStickers=stickers.locator('[data-qr-sticker-generate]');
  const status=stickers.locator('[data-qr-sticker-status]');
  const print=stickers.locator('[data-qr-sticker-print]');
  const outputStickers=stickers.locator('[data-qr-sticker-output]');

  const maliciousTitle='<img src=x onerror=window.__haldoQrInjected=1>';
  await input.fill('HalDo Website | https://example.com/haldo\n'+maliciousTitle+' | HALDO-INV-0001');
  await generateStickers.click();
  await outputStickers.locator('[data-qr-sticker-card]').nth(1).waitFor({state:'visible',timeout:15000});
  assert.equal(await outputStickers.locator('[data-qr-sticker-card]').count(),2);
  assert.equal(await outputStickers.locator('[data-qr-sticker-canvas]').count(),2);
  assert.equal(await outputStickers.locator('[data-qr-sticker-title]').nth(0).innerText(),'HalDo Website');
  assert.equal(await outputStickers.locator('[data-qr-sticker-title]').nth(1).innerText(),maliciousTitle);
  assert.equal(await outputStickers.locator('img').count(),0,'Sticker titles must be rendered as text, never as HTML.');
  assert.equal(await page.evaluate(()=>window.__haldoQrInjected===true),false);
  assert.equal(await print.isDisabled(),false);
  stickerPass('Multiple stickers are rendered and attacker-controlled title text is displayed without HTML execution.');

  await input.fill(Array.from({length:13},(_,index)=>'Sticker '+index+' | item-'+index).join('\n'));
  await generateStickers.click();
  await status.waitFor({state:'visible'});
  assert.match(await status.innerText(),/Maximal 12 Sticker/);
  assert.equal(await print.isDisabled(),true);
  stickerPass('More than 12 stickers are refused and the print action remains disabled.');

  await input.fill('Invalid line without a separator');
  await generateStickers.click();
  await status.waitFor({state:'visible'});
  assert.match(await status.innerText(),/Titel \| Inhalt/);
  assert.equal(await print.isDisabled(),true);
  stickerPass('Malformed sticker rows fail closed instead of being silently dropped.');

  await input.fill('Inventar 001 | HALDO-INV-0001\nQR Test | synthetic-label-payload');
  await generateStickers.click();
  await outputStickers.locator('[data-qr-sticker-card]').nth(1).waitFor({state:'visible',timeout:15000});
  await page.evaluate(()=>{window.__haldoQrPrintCalls=0;window.print=()=>{window.__haldoQrPrintCalls+=1;};});
  await print.click();
  assert.equal(await page.evaluate(()=>window.__haldoQrPrintCalls),1);
  stickerPass('The print control invokes the browser print workflow only after successful sticker generation.');

  await page.setViewportSize({width:390,height:844});
  const stickerLayout=await outputStickers.evaluate(node=>({
    clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,
    columns:getComputedStyle(node.querySelector('.hdqr-sticker-grid')).gridTemplateColumns.trim().split(' ').length
  }));
  assert.ok(stickerLayout.clientWidth>0&&stickerLayout.scrollWidth<=stickerLayout.clientWidth+1);
  assert.equal(stickerLayout.columns,1,'Sticker cards must stack in one column on a 390 px viewport.');
  stickerPass('Sticker output stacks into one column at 390 px without horizontal overflow.');

  assert.deepEqual(externalQrRequests,[],'Sticker generation must remain local.');
  assert.deepEqual(pageErrors,[],'Uncaught browser page errors: '+pageErrors.join(' | '));
  stickerPass('Sticker generation made no remote QR request and produced no uncaught browser errors.');

  assert.equal(qrChecks.length,9,'QR Studio must pass all nine scenarios.');
  assert.equal(stickerChecks.length,6,'QR Sticker must pass all six scenarios.');
  console.log('HalDo QR Studio Chromium: '+qrChecks.length+'/9 checks passed.');
  console.log('HalDo QR Sticker Chromium: '+stickerChecks.length+'/6 checks passed.');
}finally{
  if(browser)await browser.close();
  if(server.listening)await new Promise(resolve=>server.close(resolve));
}

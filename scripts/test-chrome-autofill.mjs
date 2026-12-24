import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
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

let browser,serverStarted=false;
const errors=[];
const checks=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
async function dismissWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  if(await welcome.count()){
    const primary=welcome.locator('.h161-button').first();
    await primary.waitFor({state:'visible',timeout:10000});
    await primary.click();
    await welcome.waitFor({state:'detached',timeout:10000});
    await page.waitForTimeout(500);
  }
}
async function launch(page,appId,selector){
  await page.waitForTimeout(350);
  const startupWelcome=page.locator('#haldo-v161-welcome');
  if(await startupWelcome.count()&&!(await startupWelcome.getAttribute('data-haldo-app-welcome'))){
    await startupWelcome.locator('.h161-button').first().click();
    // The global startup Welcome owns the shared overlay until its exit completes.
    // Wait for that handoff before requesting a separate app-specific Welcome.
    await startupWelcome.waitFor({state:'detached',timeout:10000});
  }
  await page.evaluate(id=>{
    if(!window.HalDo||typeof window.HalDo.Launch!=='function')throw new Error('HalDo.Launch is not available');
    window.HalDo.Launch({id:id,n:'HalDo '+id});
  },appId);
  const appWelcome=page.locator('#haldo-v161-welcome');
  const policy=await page.evaluate(()=>window.HalDo?.AppWelcomeRouter?.policy||'legacy-app-welcome');
  if(policy!=='os-startup-only'){
    await page.waitForFunction(id=>{
      const node=document.getElementById('haldo-v161-welcome');
      return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId===id;
    },appId,{timeout:10000});
    await appWelcome.locator('.h161-button').click();
    await appWelcome.waitFor({state:'detached',timeout:10000});
  }else{
    assert.equal(await appWelcome.count(),0,'Normal settings app launch must not repeat the full-screen OS Welcome.');
  }
  const target=page.locator(selector).first();
  await target.waitFor({state:'visible',timeout:15000});
  const windowId=await target.evaluate(el=>{
    const win=el.closest('.window,.win-pro');
    if(!win||!win.id)throw new Error('Control is not inside a real HalDo app window.');
    return win.id;
  });
  return page.locator('#'+windowId);
}
async function backendNodeId(cdp,selector){
  const {root}=await cdp.send('DOM.getDocument',{depth:-1,pierce:true});
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});
  assert.ok(nodeId,'DOM node not found: '+selector);
  const {node}=await cdp.send('DOM.describeNode',{nodeId});
  assert.ok(node.backendNodeId,'Backend node ID not found: '+selector);
  return node.backendNodeId;
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  serverStarted=true;
  const address=server.address();
  browser=await chromium.launch({headless:true,channel:'chromium'});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Launch&&window.HalDo.MasterSettings),null,{timeout:30000});

  const settings=await launch(page,'settings','[data-profile-autofill] [data-setting="A.Anzeigename"]');
  const name=settings.locator('[data-setting="A.Anzeigename"]');
  const email=settings.locator('[data-setting="A.Profil-E-Mail"]');
  await name.fill('');
  await email.fill('');
  assert.equal(await settings.locator('[data-profile-autofill]').count(),1,'Profile fields must form one real HTML form.');
  assert.equal(await settings.locator('[data-profile-autofill]').getAttribute('autocomplete'),'on');
  assert.equal(await name.getAttribute('name'),'name');
  assert.equal(await name.getAttribute('autocomplete'),'name');
  assert.equal(await email.getAttribute('name'),'email');
  assert.equal(await email.getAttribute('autocomplete'),'email');
  pass('HalDo Einstellungen: Profilname und Profil-E-Mail sind echte Formfelder mit name/email-Autofill-Tokens.');

  const cdp=await page.context().newCDPSession(page);
  let autofillEvent=null;
  cdp.on('Autofill.addressFormFilled',event=>{autofillEvent=event;});
  await cdp.send('DOM.enable');
  await cdp.send('Autofill.enable');
  const fieldId=await backendNodeId(cdp,'[data-setting="A.Anzeigename"]');
  const fixture={
    fields:[
      {name:'NAME_FULL',value:'HalDo Autofill Testprofil'},
      {name:'EMAIL_ADDRESS',value:'haldo-autofill@example.invalid'}
    ]
  };
  await cdp.send('Autofill.trigger',{fieldId,address:fixture});
  await page.waitForFunction(()=>(
    document.querySelector('[data-setting="A.Anzeigename"]')?.value==='HalDo Autofill Testprofil'&&
    document.querySelector('[data-setting="A.Profil-E-Mail"]')?.value==='haldo-autofill@example.invalid'
  ),null,{timeout:10000});
  assert.ok(autofillEvent,'Chromium must emit Autofill.addressFormFilled for the real settings form.');
  const filled=autofillEvent.filledFields||[];
  const byId=new Map(filled.map(field=>[field.id,field]));
  const nameResult=byId.get(await name.getAttribute('id'));
  const emailResult=byId.get(await email.getAttribute('id'));
  assert.ok(nameResult,'Chromium did not report the name field as filled.');
  assert.ok(emailResult,'Chromium did not report the email field as filled.');
  console.log('Chromium Autofill event detail: '+JSON.stringify(filled));
  assert.equal(nameResult.autofillType,'Full name');
  assert.equal(emailResult.autofillType,'Email address');
  assert.equal(nameResult.fillingStrategy,'autocompleteAttribute','Name must be filled using its explicit autocomplete token.');
  assert.equal(emailResult.fillingStrategy,'autocompleteAttribute','Email must be filled using its explicit autocomplete token.');
  pass('Chromiums native Autofill-Engine hat ein synthetisches Profil in die echte HalDo-Profilmaske eingetragen.');
  pass('Autofill.addressFormFilled bestätigt NAME_FULL und EMAIL_ADDRESS über die expliziten autocomplete-Attribute.');
  console.log('Chromium Autofill event: '+JSON.stringify(filled.map(f=>({id:f.id,type:f.autofillType,strategy:f.fillingStrategy,value:f.value}))));
  await cdp.send('Autofill.disable');
  await cdp.detach();

  // Test profile values are deliberately synthetic and stay inside this isolated browser.
  await name.dispatchEvent('change');
  await email.dispatchEvent('change');
  const stored=await page.evaluate(()=>window.HalDo.Store.get('master150_settings_a_z_v1',{}));
  assert.equal(stored['A.Anzeigename'],'HalDo Autofill Testprofil');
  assert.equal(stored['A.Profil-E-Mail'],'haldo-autofill@example.invalid');
  pass('Die automatisch eingefügten Werte durchlaufen den regulären lokalen Einstellungen-Speicher.');
  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Fehler im echten Chromium-Autofill-Lauf.');
  console.log('HalDo Native Chromium Autofill: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  if(serverStarted)await new Promise(resolve=>server.close(resolve));
}

import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();

const sourceHtml=await fs.readFile(path.join(ROOT,'index.html'),'utf8');
assert.match(sourceHtml, /<div id="loader-logo"><img src="logo\.png" alt="HalDo Original-Logo"><\/div>/,
  'The transient OS loader markup must use the original HalDo logo asset.');
assert.doesNotMatch(sourceHtml, /HalDo\.Toast\.show\('🦚 Willkommen bei HalDo AI OS Pro Max'/,
  'The legacy delayed welcome toast must not stack over the single v161 WelcomeExperience.');
assert.doesNotMatch(sourceHtml, /HalDo\.Toast\.show\('Tippe auf 🦚 Logo oder links im Menü auf Chat'/,
  'The legacy delayed navigation toast must not interrupt the startup welcome.');
const inlineScriptPattern=/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
let inlineScriptCount=0;
for(const match of sourceHtml.matchAll(inlineScriptPattern)){
  const attrs=match[1]||'';
  if(/\bsrc\s*=/.test(attrs))continue;
  const type=(attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)||[])[1]||'text/javascript';
  if(!/^(?:text|application)\/(?:java|ecma)script$/i.test(type)&&type!=='module')continue;
  if(type==='module')continue;
  const prefix=sourceHtml.slice(0,match.index).split('\n').length;
  try{
    new vm.Script(match[2],{filename:'index.html:inline-script@'+prefix});
    inlineScriptCount++;
  }catch(error){
    throw new Error('Inline script syntax failure at index.html:'+prefix+': '+error.message+'\\n'+error.stack);
  }
}
console.log('PASS '+inlineScriptCount+' classic inline scripts parsed successfully before Chromium startup.');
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

let browser;
const errors=[];
const checks=[];
function pass(message){checks.push(message);console.log('PASS '+message);}
async function settleWindowAnimations(windowLocator){
  await windowLocator.evaluate(async node=>{
    const animations=node.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  });
}
async function emojiVaultPageStorage(page){
  return page.evaluate(()=>localStorage.getItem('haldo_emoji_scenes_v1'));
}
async function dismissWelcome(page,expectedPhoto=null){
  // The global welcome is intentionally scheduled after shell bootstrap.
  // Audit its real images and identity layers before dismissing the overlay.
  await page.waitForTimeout(450);
  const welcome=page.locator('#haldo-v161-welcome');
  // Several isolated vault scenarios call this helper again after startup;
  // do not wait for or audit a Welcome overlay that was already dismissed.
  if(!await welcome.isVisible().catch(()=>false))return;
  await page.waitForFunction(()=>{
    const root=document.getElementById('haldo-v161-welcome');
    return !!(root&&root.querySelector('.h163-sun')&&root.querySelector('.h163-stars')&&
      root.querySelector('.h164-peacock-fan')&&root.querySelector('.h164-emblem'));
  },null,{timeout:10000});
  const audit=await welcome.evaluate(async element=>{
    const images=[...element.querySelectorAll('img')];
    await Promise.all(images.map(image=>image.decode()));
    const logo=element.querySelector('.h161-brand-logo');
    const portrait=element.querySelector('.h161-portrait');
    const library=window.HalDo.PersonalPhotoLibrary;
    return {
      logo:{path:new URL(logo.currentSrc).pathname,width:logo.naturalWidth,height:logo.naturalHeight},
      portrait:{id:portrait.dataset.personalPhotoId,path:new URL(portrait.currentSrc).pathname,width:portrait.naturalWidth,height:portrait.naturalHeight},
      selectedPhoto:library.getSelected().id,
      photoChoices:element.querySelectorAll('.h161-photo-choice').length,
      personaChoices:element.querySelectorAll('[data-haldo-persona-choice]').length,
      decodedImages:images.length,
      allImagesDecoded:images.every(image=>image.complete&&image.naturalWidth>0),
      tawusi:(element.querySelector('.h161-tawusi')?.textContent||'').includes('Tawûsî Melek'),
      wings:!!element.querySelector('.h161-wings'),
      sun:!!element.querySelector('.h163-sun'),
      stars:!!element.querySelector('.h163-stars'),
      peacockFan:!!element.querySelector('.h164-peacock-fan'),
      emblem:!!element.querySelector('.h164-emblem')
    };
  });
  assert.deepEqual(audit.logo.path,'/logo.png','The Welcome brand must load the original HalDo logo.');
  assert.ok(audit.logo.width>0&&audit.logo.height>0,'The Welcome brand logo must decode to real pixels.');
  assert.equal(audit.portrait.id,audit.selectedPhoto,'Welcome must display the current selected global photo when no persona-specific choice exists.');
  if(expectedPhoto)assert.equal(audit.selectedPhoto,expectedPhoto,'The isolated Welcome fixture must preserve its explicitly seeded photo selection.');
  assert.ok(audit.portrait.width>0&&audit.portrait.height>0,'The Welcome personal portrait must decode to real pixels.');
  assert.equal(audit.photoChoices,4,'All four personal-photo choices must be visible in Welcome.');
  assert.equal(audit.personaChoices,6,'All six Welcome persona choices must be present.');
  assert.ok(audit.decodedImages>=11&&audit.allImagesDecoded,'Every Welcome logo, portrait and persona/photo thumbnail must decode.');
  assert.equal(audit.tawusi,true,'The Welcome must show the Tawûsî Melek identity text.');
  assert.ok(audit.wings&&audit.sun&&audit.stars&&audit.peacockFan&&audit.emblem,
    'The Welcome must render golden wings, animated sun/stars and the peacock emblem.');
  pass('Welcome: Original-Logo, gespeichertes persönliches Foto, vier Fotoansichten, sechs Persona-Auswahlen, Tawûsî Melek, goldene Flügel, Sonne und Pfauenemblem werden tatsächlich geladen.');
  // Restore the canonical test selection; the page context is isolated from user data.
  await page.evaluate(()=>window.HalDo.PersonalPhotoLibrary.select('portrait'));
  await welcome.evaluate(async element=>{
    const pending=element.getAnimations({subtree:true}).filter(animation=>{
      const timing=animation.effect?.getTiming();
      return animation.playState==='running'&&timing&&timing.iterations!==Infinity;
    });
    await Promise.allSettled(pending.map(animation=>animation.finished));
  });
  const primary=welcome.locator('.h161-button').first();
  await primary.waitFor({state:'visible',timeout:10000});
  // This suite validates the bound welcome action, not pointer hit-testing.
  await primary.evaluate(element=>element.click());
  await welcome.waitFor({state:'detached',timeout:10000});
}

try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push('pageerror: '+error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push('console: '+message.text());});
  await page.addInitScript(()=>{
    localStorage.setItem('haldo_personal_photo_v1','side-profile');
    localStorage.setItem('haldo_welcome_persona','ai');
    localStorage.removeItem('haldo_welcome_persona_photos_v1');
  });
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  try{
    await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Experience&&window.HalDo.Win&&window.HalDo.LivingAvatar&&window.HalDo.PersonalPhotoLibrary),null,{timeout:30000});
  }catch(error){
    const state=await page.evaluate(()=>({
      readyState:document.readyState,
      haldo:!!window.HalDo,
      keys:window.HalDo?Object.keys(window.HalDo).slice(0,100):[],
      experience:!!window.HalDo?.Experience,
      win:!!window.HalDo?.Win,
      livingAvatar:!!window.HalDo?.LivingAvatar,
      bodyText:document.body?.innerText?.slice(0,1200)||''
    })).catch(e=>({evaluationError:e.message}));
    console.error('HalDo shell bootstrap diagnostics: '+JSON.stringify({state,errors}));
    throw error;
  }
  await dismissWelcome(page,'side-profile');
  // The shared Welcome must be a true split hero on desktop and a clean
  // single-column, non-overflowing composition on a narrow phone viewport.
  await page.evaluate(()=>window.HalDo.WelcomeExperience.open());
  const modernWelcome=page.locator('#haldo-v161-welcome');
  await modernWelcome.waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>{
    const shell=document.querySelector('#haldo-v161-welcome .h161-shell');
    return !!shell&&getComputedStyle(shell).display==='grid';
  },null,{timeout:10000});
  const desktopWelcomeLayout=await modernWelcome.evaluate(element=>{
    const shell=element.querySelector('.h161-shell');
    const stage=element.querySelector('.h161-stage');
    const title=element.querySelector('.h161-title');
    const avatar=element.querySelector('.h164-emblem')||element.querySelector('.h161-portrait');
    const shellStyle=getComputedStyle(shell);
    const stageRect=stage.getBoundingClientRect();
    const titleRect=title.getBoundingClientRect();
    return {
      display:shellStyle.display,
      columns:shellStyle.gridTemplateColumns.trim().split(/\s+/).length,
      stageBeforeTitle:stageRect.right<titleRect.left,
      avatarWidth:avatar.getBoundingClientRect().width,
      horizontalOverflow:shell.scrollWidth>shell.clientWidth+2
    };
  });
  assert.equal(desktopWelcomeLayout.display,'grid',
    'The Welcome must use its dedicated modern grid composition.');
  assert.equal(desktopWelcomeLayout.columns,2,
    'Desktop Welcome must place the personal portrait stage and greeting in two distinct columns.');
  assert.equal(desktopWelcomeLayout.stageBeforeTitle,true,
    'The large personal HalDo portrait stage must remain left of the greeting column.');
  assert.ok(desktopWelcomeLayout.avatarWidth>=220,
    'The Welcome portrait must be a large hero identity, not a small icon.');
  assert.equal(desktopWelcomeLayout.horizontalOverflow,false,
    'The desktop Welcome must not overflow its glass workspace.');
  pass('Welcome Desktop: zweigeteilte Kosmos-Bühne mit großem persönlichem Porträt und eigener Begrüßungs-/Auswahlspalte.');

  await page.setViewportSize({width:390,height:844});
  const mobileWelcomeLayout=await modernWelcome.evaluate(element=>{
    const shell=element.querySelector('.h161-shell');
    const stage=element.querySelector('.h161-stage');
    const title=element.querySelector('.h161-title');
    const shellStyle=getComputedStyle(shell);
    const stageRect=stage.getBoundingClientRect();
    const titleRect=title.getBoundingClientRect();
    return {
      columns:shellStyle.gridTemplateColumns.trim().split(/\s+/).length,
      stageBeforeTitle:stageRect.top<titleRect.top,
      photoColumns:getComputedStyle(element.querySelector('.h161-photo-grid')).gridTemplateColumns.trim().split(/\s+/).length,
      personaColumns:getComputedStyle(element.querySelector('.h161-personas')).gridTemplateColumns.trim().split(/\s+/).length,
      horizontalOverflow:shell.scrollWidth>shell.clientWidth+2||element.scrollWidth>element.clientWidth+2,
      overflowDiagnostics:(()=>{
        const rootRect=element.getBoundingClientRect(),shellRect=shell.getBoundingClientRect();
        const offenders=[...element.querySelectorAll('*')].map(node=>{
          const rect=node.getBoundingClientRect(),style=getComputedStyle(node);
          return {
            tag:node.tagName.toLowerCase(),className:typeof node.className==='string'?node.className:'',
            left:Math.round(rect.left*10)/10,right:Math.round(rect.right*10)/10,width:Math.round(rect.width*10)/10,
            scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,overflowX:style.overflowX,
            position:style.position
          };
        }).filter(item=>item.right>rootRect.right+2||item.left<rootRect.left-2)
          .sort((a,b)=>(b.right-rootRect.right)-(a.right-rootRect.right)).slice(0,12);
        return {
          viewport:{width:innerWidth,scrollWidth:document.documentElement.scrollWidth},
          root:{left:rootRect.left,right:rootRect.right,width:rootRect.width,scrollWidth:element.scrollWidth,clientWidth:element.clientWidth},
          shell:{left:shellRect.left,right:shellRect.right,width:shellRect.width,scrollWidth:shell.scrollWidth,clientWidth:shell.clientWidth},
          offenders
        };
      })()
    };
  });
  assert.equal(mobileWelcomeLayout.columns,1,
    'The phone Welcome must stack the portrait and greeting in one readable column.');
  assert.equal(mobileWelcomeLayout.stageBeforeTitle,true,
    'The personal portrait stage must appear before the greeting on mobile.');
  assert.equal(mobileWelcomeLayout.photoColumns,2,
    'The four personal-photo choices must form a legible two-column mobile grid.');
  assert.equal(mobileWelcomeLayout.personaColumns,2,
    'The six HalDo persona choices must form a legible two-column mobile grid.');
  assert.equal(mobileWelcomeLayout.horizontalOverflow,false,
    'The phone Welcome must not create horizontal scrolling: '+JSON.stringify(mobileWelcomeLayout.overflowDiagnostics));
  pass('Welcome Mobile: einspaltig, Foto- und Rollenwahl zweispaltig, 390-px-Ansicht ohne horizontalen Überlauf.');
  await page.evaluate(()=>window.HalDo.WelcomeExperience.close());
  await page.setViewportSize({width:1440,height:1000});
  await page.waitForTimeout(100);

  const desktopViewportProbe=await page.evaluate(()=>{
    const id=window.HalDo.Win.open('Viewport bounds probe','<div>Bounds probe</div>',{w:4000,h:4000});
    const node=document.getElementById(id);
    const rect=node.getBoundingClientRect();
    const bounds={left:rect.left,top:rect.top,right:rect.right,bottom:rect.bottom,width:rect.width,height:rect.height,viewportWidth:innerWidth,viewportHeight:innerHeight};
    node.remove();
    return bounds;
  });
  assert.ok(desktopViewportProbe.left>=-1&&desktopViewportProbe.top>=-1&&desktopViewportProbe.right<=desktopViewportProbe.viewportWidth+1&&desktopViewportProbe.bottom<=desktopViewportProbe.viewportHeight+1,
    'The active Pro window manager must clamp oversized app windows to the desktop viewport: '+JSON.stringify(desktopViewportProbe));
  pass('Aktiver Pro-Fenstermanager begrenzt übergroße Fenster vollständig auf den Desktop-Viewport.');

  // The cosmic full-screen Welcome belongs to OS startup only. Normal app
  // launches must invoke the existing handler immediately and must not stack
  // another full-screen greeting over the actual app workspace.
  const routeCapabilityProbe=await page.evaluate(()=>({
    implemented:window.HalDo.SystemV157.canLaunch('jarvis'),
    missing:window.HalDo.SystemV157.canLaunch('welcome-app-not-implemented'),
    policy:window.HalDo.AppWelcomeRouter.policy,
    routerVersion:window.HalDo.AppWelcomeRouter.version,
    pending:window.HalDo.AppWelcomeRouter.hasPending(),
    pendingAppId:window.HalDo.AppWelcomeRouter.getPendingAppId()
  }));
  assert.deepEqual(routeCapabilityProbe,{
    implemented:true,missing:false,policy:'os-startup-only',routerVersion:'2.0.0',pending:false,pendingAppId:null
  },'The full-screen Welcome router must be startup-only and report no pending per-app overlay.');
  pass('Welcome-Routing: OS-Willkommen bleibt ein einmaliger Systemstart; der normale App-Start ist direkt und ohne zweiten Vollbilddialog.');

  const launchProbe=await page.evaluate(()=>{
    const H=window.HalDo;
    const before=document.querySelectorAll('#winLayer .haldo-welcome-launch-probe').length;
    window.__haldoWelcomeLaunchProbeCalls=0;
    H['welcome-launch-probe']={
      open:function(){
        window.__haldoWelcomeLaunchProbeCalls+=1;
        return H.Win.open('HalDo Welcome launch probe',
          '<div class="haldo-welcome-launch-probe">Launcher probe</div>',{w:420,h:320});
      }
    };
    H.Launch({id:'welcome-launch-probe',n:'HalDo Welcome launch probe'});
    return {
      before:before,
      overlay:!!document.getElementById('haldo-v161-welcome'),
      calls:window.__haldoWelcomeLaunchProbeCalls,
      windows:document.querySelectorAll('#winLayer .haldo-welcome-launch-probe').length
    };
  });
  assert.equal(launchProbe.overlay,false,'Launching an app must not open another full-screen Welcome overlay.');
  assert.equal(launchProbe.calls,1,'The real app handler must run immediately and exactly once.');
  assert.equal(launchProbe.windows,launchProbe.before+1,'The app window must appear without a second confirmation step.');
  const probeRoot=page.locator('#winLayer .haldo-welcome-launch-probe').last();
  await probeRoot.waitFor({state:'visible'});
  const probeWindowId=await probeRoot.evaluate(node=>node.closest('.window,.win-pro')?.id||'');
  assert.ok(probeWindowId,'Direct app launch must create a real HalDo app window.');
  assert.equal(await page.locator('#haldo-v161-welcome').count(),0,'No app-specific full-screen Welcome may remain.');
  await page.evaluate(id=>{
    window.HalDo.Win.close(id);
    delete window.HalDo['welcome-launch-probe'];
    delete window.__haldoWelcomeLaunchProbeCalls;
  },probeWindowId);
  pass('Ein echter Registry-Start öffnet das App-Fenster unmittelbar; es erscheint kein zusätzlicher App-Welcome-Dialog und der Handler läuft genau einmal.');

  pass('Experience-System, bestehender Window Manager und Living Avatar sind in derselben Haupt-Shell geladen.');
  // The earlier 390-px test correctly collapses the mobile navigation. On
  // returning to desktop, explicitly reopen it before checking its contents.
  const desktopMenuToggle=page.locator('#logo-btn');
  if(await desktopMenuToggle.getAttribute('aria-expanded')!=='true'){
    await desktopMenuToggle.click();
    await page.waitForFunction(()=>document.getElementById('logo-btn')?.getAttribute('aria-expanded')==='true');
  }
  // Reset the selected asset explicitly so the shared shell portrait assertion is deterministic.
  await page.evaluate(()=>window.HalDo.PersonalPhotoLibrary.select('portrait'));

  const shellNavigation = await page.evaluate(() => {
    const sidebar=document.getElementById('sidebar');
    const topbar=document.getElementById('topbar');
    const bottom=document.getElementById('bottombar');
    const anatomy=sidebar?.querySelector('[data-haldo-pinned-app="anatomy"]');
    const ids=['bb-chat','bb-ai','bb-cyborg','btn-theme','btn-wallpaper','btn-settings','haldo-living-trigger','haldo-display-trigger'];
    return {
      logoTag:document.getElementById('logo-btn')?.tagName,
      logoExpanded:document.getElementById('logo-btn')?.getAttribute('aria-expanded'),
      menuLogo:document.querySelector('#logo-btn img')?.getAttribute('src')||'',
      productTitle:document.getElementById('topbar-title')?.textContent?.trim()||'',
      topActions:topbar?.querySelectorAll('.top-icon,#btn-theme,#btn-wallpaper,#btn-settings').length,
      sidebarOwnsAllActions:ids.every(id=>sidebar?.contains(document.getElementById(id))),
      duplicateActionIds:ids.filter(id=>document.querySelectorAll('#'+id).length!==1),
      duplicateChatEntry:!!sidebar?.querySelector('[data-nav="chat"]'),
      pinnedApps:[...sidebar?.querySelectorAll('[data-haldo-pinned-app]')||[]].map(node=>node.dataset.haldoPinnedApp),
      anatomyCopy:anatomy?.querySelector('strong')?.textContent||'',
      anatomyImage:anatomy?.querySelector('img[data-avatar-photo]')?.getAttribute('src')||'',
      bottomChildren:bottom?.children.length,
      bottomHeight:bottom?.getBoundingClientRect().height||0,
      sidebarBottom:sidebar?.getBoundingClientRect().bottom||0,
      viewportHeight:window.innerHeight
    };
  });
  assert.equal(shellNavigation.logoTag,'BUTTON','The left menu toggle must be a semantic keyboard-accessible button.');
  assert.equal(shellNavigation.logoExpanded,'true','Desktop navigation can be reopened after the mobile breakpoint collapsed it.');
  assert.equal(shellNavigation.menuLogo,'logo.png','The menu toggle must show the original HalDo logo asset.');
  assert.equal(shellNavigation.productTitle,'HalDo AI OS Pro Max Professional','The top bar must show the complete HalDo product name.');
  await page.locator('#logo-btn img').evaluate(image=>image.decode());
  assert.ok(await page.locator('#logo-btn img').evaluate(image=>image.naturalWidth>0),
    'The original menu logo asset must actually decode in Chromium.');
  assert.equal(shellNavigation.topActions,0,'The upper bar retains only logo/menu and HalDo title.');
  assert.equal(shellNavigation.sidebarOwnsAllActions,true,'All three assistants, system controls, Living Avatar and Display Studio are in the same left menu.');
  assert.deepEqual(shellNavigation.duplicateActionIds,[],'Every shared control ID must appear exactly once.');
  assert.equal(shellNavigation.duplicateChatEntry,false,'The Chat launcher must not be duplicated in the generic navigation list.');
  assert.deepEqual(shellNavigation.pinnedApps,['arztbuch','anatomy']);
  assert.match(shellNavigation.anatomyCopy,/Farbige Anatomie/);
  assert.equal(shellNavigation.anatomyImage,'assets/avatars/personal/haldo-portrait.webp');
  assert.equal(shellNavigation.bottomChildren,0,'The bottom bar must no longer contain duplicate assistant controls.');
  assert.ok(shellNavigation.bottomHeight<=1,'The empty bottom bar must reserve no viewport height: '+JSON.stringify(shellNavigation));
  assert.ok(Math.abs(shellNavigation.sidebarBottom-shellNavigation.viewportHeight)<=1,'The shared left navigation must extend to the true bottom edge without a hidden bottom dock: '+JSON.stringify(shellNavigation));
  const anatomyPortrait=page.locator('[data-haldo-pinned-app="anatomy"] img[data-avatar-photo]');
  await anatomyPortrait.evaluate(image=>image.decode());
  assert.equal(await anatomyPortrait.evaluate(image=>new URL(image.currentSrc).pathname),'/assets/avatars/personal/haldo-portrait.webp');
  pass('Eine gemeinsame linke Navigation enthält Arztbuch, persönliches Farbige-Anatomie-Porträt, Chat/AI/Cyborg, Hintergrund, Design, Einstellungen, Living Avatar und Display Studio. Die obere und untere Systemleiste sind frei von doppelten Bedienelementen.');

  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>window.innerWidth===390&&document.documentElement.clientWidth===390,null,{timeout:5000});
  const mobileViewportProbe=await page.evaluate(()=>{
    const id=window.HalDo.Win.open('Mobile viewport bounds probe','<div>Bounds probe</div>',{w:4000,h:4000});
    const node=document.getElementById(id);
    const rect=node.getBoundingClientRect();
    const bounds={left:rect.left,top:rect.top,right:rect.right,bottom:rect.bottom,width:rect.width,height:rect.height,viewportWidth:innerWidth,viewportHeight:innerHeight};
    node.remove();
    return bounds;
  });
  assert.ok(mobileViewportProbe.left>=-1&&mobileViewportProbe.top>=-1&&mobileViewportProbe.right<=mobileViewportProbe.viewportWidth+1&&mobileViewportProbe.bottom<=mobileViewportProbe.viewportHeight+1,
    'The active Pro window manager must clamp oversized app windows to a narrow phone viewport: '+JSON.stringify(mobileViewportProbe));
  pass('Aktiver Pro-Fenstermanager begrenzt übergroße Fenster auch auf 390 × 844 px.');
  // Exercise the same oversized-window contract across common phone, tablet and desktop widths.
  // The viewport is changed before each open so positioning uses the live dimensions.
  const viewportMatrix=[];
  for(const viewport of [
    {width:320,height:740},
    {width:360,height:780},
    {width:768,height:900},
    {width:1024,height:900},
    {width:1440,height:1000}
  ]){
    await page.setViewportSize(viewport);
    await page.waitForFunction(({width,height})=>window.innerWidth===width&&window.innerHeight===height,
      viewport,{timeout:5000});
    const bounds=await page.evaluate(()=>{
      const id=window.HalDo.Win.open('Viewport matrix probe','<div>Bounds probe</div>',{w:4000,h:4000});
      const node=document.getElementById(id);
      const rect=node.getBoundingClientRect();
      const headerNode=node.querySelector('.win-header-pro, .win-header, .titlebar');
      if(!headerNode) throw new Error('Opened window has no recognized header: '+node.outerHTML.slice(0,1200));
      const header=headerNode.getBoundingClientRect();
      const result={left:rect.left,top:rect.top,right:rect.right,bottom:rect.bottom,
        headerLeft:header.left,headerRight:header.right,viewportWidth:innerWidth,viewportHeight:innerHeight};
      node.remove();
      return result;
    });
    assert.ok(bounds.left>=-1&&bounds.top>=-1&&bounds.right<=bounds.viewportWidth+1&&bounds.bottom<=bounds.viewportHeight+1,
      'Oversized app window escaped '+viewport.width+' × '+viewport.height+' viewport: '+JSON.stringify(bounds));
    assert.ok(bounds.headerLeft>=-1&&bounds.headerRight<=bounds.viewportWidth+1,
      'Window controls/header escaped '+viewport.width+' px viewport: '+JSON.stringify(bounds));
    viewportMatrix.push(viewport.width+' × '+viewport.height);
  }
  pass('Viewport-Matrix: übergroße App-Fenster und Fensterkopf bleiben bei '+viewportMatrix.join(', ')+' vollständig im sichtbaren Bereich.');
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>window.innerWidth===390&&window.innerHeight===844,null,{timeout:5000});

  await page.waitForFunction(()=>document.getElementById('sidebar')?.classList.contains('collapsed')&&
    document.getElementById('logo-btn')?.getAttribute('aria-expanded')==='false',null,{timeout:5000});
  await page.locator('#logo-btn').click();
  await page.waitForFunction(()=>!document.getElementById('sidebar')?.classList.contains('collapsed')&&
    document.getElementById('logo-btn')?.getAttribute('aria-expanded')==='true',null,{timeout:3000});
  await page.locator('#logo-btn').click();
  await page.waitForFunction(()=>document.getElementById('sidebar')?.classList.contains('collapsed'),null,{timeout:3000});
  await page.locator('#logo-btn').click();
  await page.waitForFunction(()=>!document.getElementById('sidebar')?.classList.contains('collapsed'),null,{timeout:3000});
  await page.locator('#btn-settings').click();
  await page.waitForFunction(()=>document.getElementById('sidebar')?.classList.contains('collapsed')&&
    document.getElementById('logo-btn')?.getAttribute('aria-expanded')==='false'&&
    [...document.querySelectorAll('#winLayer .win-pro')].some(win=>win.querySelectorAll('details.hdx-setting-group').length===26),
    null,{timeout:15000});
  const mobileSettingsId=await page.evaluate(()=>
    [...document.querySelectorAll('#winLayer .win-pro')]
      .find(win=>win.querySelectorAll('details.hdx-setting-group').length===26)?.id||''
  );
  assert.ok(mobileSettingsId,'The Settings launcher must open its real settings window from the mobile sidebar.');
  await page.evaluate(id=>window.HalDo.Win.close(id),mobileSettingsId);

  // The legacy Chat/AI/Cyborg buttons have target-level capture handlers that stop
  // bubbling. The shared menu must still collapse before those handlers run.
  await page.locator('#logo-btn').click();
  await page.waitForFunction(()=>!document.getElementById('sidebar')?.classList.contains('collapsed'),null,{timeout:3000});
  const legacyChatLogsBefore=await page.locator('#winLayer #chat-log').count();
  const chatProShellsBefore=await page.locator('#winLayer .hdx-chat-shell').count();
  await page.locator('#bb-chat').click();
  await page.waitForFunction(previousCount=>document.getElementById('sidebar')?.classList.contains('collapsed')&&
    document.getElementById('logo-btn')?.getAttribute('aria-expanded')==='false'&&
    document.querySelectorAll('#winLayer .hdx-chat-shell').length===previousCount+1,
    chatProShellsBefore,{timeout:10000});
  const mobileChatWindowId=await page.evaluate(()=>
    [...document.querySelectorAll('#winLayer .window,#winLayer .win-pro')]
      .filter(win=>win.querySelector('.hdx-chat-shell')).slice(-1)[0]?.id||''
  );
  assert.ok(mobileChatWindowId,'The Chat button in the left menu must open canonical Chat Pro on a phone.');
  assert.equal(await page.locator('#winLayer .hdx-chat-shell').count(),chatProShellsBefore+1,
    'The mobile Chat button must open exactly one new Chat Pro window.');
  const mobileChatWindow=page.locator('#winLayer [id="'+mobileChatWindowId+'"]');
  assert.equal(await mobileChatWindow.locator('#chat-log').count(),0,
    'The canonical Chat Pro window must not contain legacy Chat controls.');
  const legacyChatLogsAfter=await page.locator('#winLayer #chat-log').count();
  assert.equal(legacyChatLogsAfter,legacyChatLogsBefore,
    'Launching Chat Pro must not create another legacy Chat window; before='+legacyChatLogsBefore+', after='+legacyChatLogsAfter+'.');
  await page.evaluate(id=>window.HalDo.Win.close(id),mobileChatWindowId);
  pass('Chat/AI/CYBORG-Aktionen schließen die mobile linke Navigation auch bei bestehenden Capture-Handlern zuverlässig.');

  await page.setViewportSize({width:1440,height:1000});
  await page.waitForFunction(()=>window.innerWidth===1440&&document.documentElement.clientWidth===1440,null,{timeout:5000});
  await page.locator('#logo-btn').click();
  await page.waitForFunction(()=>!document.getElementById('sidebar')?.classList.contains('collapsed'),null,{timeout:3000});
  pass('Bei 390 px klappt die Navigation automatisch ein, lässt sich per Logo öffnen/schließen und zieht sich nach dem Öffnen der echten Einstellungen wieder zurück. Beim Wechsel zum Desktop lässt sie sich wieder sichtbar öffnen.');

  assert.equal(await page.locator('#haldo-display-trigger').count(),1);
  assert.equal(await page.locator('#haldo-living-trigger').count(),1);
  const portrait=page.locator('#haldo-living-trigger img');
  await portrait.evaluate(image=>image.decode());
  const portraitInfo=await portrait.evaluate(image=>({path:new URL(image.currentSrc).pathname,width:image.naturalWidth,height:image.naturalHeight}));
  assert.equal(portraitInfo.path,'/assets/avatars/personal/haldo-portrait.webp');
  assert.ok(portraitInfo.width>0&&portraitInfo.height>0);
  pass('Die persönliche HalDo-Schaltfläche verwendet das ausgewählte echte Originalporträt aus der gemeinsamen Foto-Bibliothek.');

  await page.locator('#haldo-display-trigger').click();
  const panelState=await page.evaluate(()=>{
    const trigger=document.getElementById('haldo-display-trigger');
    const overlay=document.getElementById('haldo-display-overlay');
    return {trigger:trigger?{className:trigger.className,bound:trigger.dataset.haldoExperienceBound,rect:(()=>{const r=trigger.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};})()}:null,
      overlay:overlay?{className:overlay.className,inlineDisplay:overlay.style.getPropertyValue('display'),displayPriority:overlay.style.getPropertyPriority('display'),inlineZ:overlay.style.getPropertyValue('z-index'),computedDisplay:getComputedStyle(overlay).display,computedZ:getComputedStyle(overlay).zIndex,position:getComputedStyle(overlay).position}:null,
      styleElement:!!document.getElementById('haldo-experience-system-styles-v1'),
      hit:(()=>{const b=document.querySelector('[data-haldo-style-choice="aurora"]');if(!b)return null;const r=b.getBoundingClientRect();const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return h?{tag:h.tagName,id:h.id,className:String(h.className)}:null;})()};
  });
  console.log('Display panel state after trigger click: '+JSON.stringify(panelState));
  const panel=page.locator('#haldo-display-overlay');
  await panel.waitFor({state:'visible'});
  assert.equal(await panel.locator('[data-haldo-style-choice]').count(),11);
  assert.equal(await panel.locator('[data-haldo-persona-choice]').count(),6);
  assert.equal(await panel.locator('[data-haldo-window-dock-choice]').count(),3);
  assert.equal(await panel.locator('[data-haldo-window-rail-choice]').count(),2);
  const studioLayout=await page.locator('#haldo-display-panel').evaluate(node=>{
    const grid=node.querySelector('.hde-grid');
    const card=node.querySelector('.hde-style');
    const overlay=document.getElementById('haldo-display-overlay');
    return {
      panelWidth:node.getBoundingClientRect().width,
      panelPadding:getComputedStyle(node).paddingTop,
      overlayDisplay:getComputedStyle(overlay).display,
      overlayPosition:getComputedStyle(overlay).position,
      gridDisplay:getComputedStyle(grid).display,
      gridColumns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      cardPadding:getComputedStyle(card).paddingTop,
      cardBorder:getComputedStyle(card).borderTopWidth
    };
  });
  console.log('Display Studio layout: '+JSON.stringify(studioLayout));
  assert.equal(studioLayout.overlayDisplay,'flex','Display Studio overlay must use its styled flex layout.');
  assert.equal(studioLayout.overlayPosition,'fixed','Display Studio overlay must cover the viewport.');
  assert.equal(studioLayout.gridDisplay,'grid','Style choices must render in the intended CSS grid.');
  assert.equal(studioLayout.gridColumns,3,'Desktop style grid must show three columns.');
  assert.equal(studioLayout.cardPadding,'11px','Style cards must receive the component spacing rules.');
  assert.equal(studioLayout.cardBorder,'1px','Style cards must receive their visible border.');
  assert.ok(studioLayout.panelWidth>=900,'Desktop panel must be a centered, wide studio panel.');
  pass('Das Display Studio besitzt berechnete Overlay-, Panel- und Kartenstile; alle elf Stile stehen in einem dreispaltigen Grid.');

  const hitTest=await page.evaluate(()=>{
    const button=document.querySelector('[data-haldo-style-choice="aurora"]');
    const topbar=document.getElementById('topbar');
    const photo=document.querySelector('#haldo-living-trigger img');
    const rect=node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom};};
    const b=rect(button),x=b.x+b.width/2,y=b.y+b.height/2,hit=document.elementFromPoint(x,y);
    return {button:b,topbar:rect(topbar),photo:photo?rect(photo):null,hit:hit?{tag:hit.tagName,id:hit.id,className:String(hit.className),src:hit.getAttribute('src')}:null,
      topZ:getComputedStyle(topbar).zIndex,layerZ:getComputedStyle(document.getElementById('winLayer')).zIndex,
      overlayZ:getComputedStyle(document.getElementById('haldo-display-overlay')).zIndex,
      photoStyle:photo?{position:getComputedStyle(photo).position,width:getComputedStyle(photo).width,height:getComputedStyle(photo).height,pointerEvents:getComputedStyle(photo).pointerEvents}:null,
      styleElement:!!document.getElementById('haldo-experience-system-styles-v1'),
      overlayPosition:getComputedStyle(document.getElementById('haldo-display-overlay')).position};
  });
  console.log('Experience hit-test: '+JSON.stringify(hitTest));
  assert.equal(hitTest.photoStyle.width,'32px');
  assert.equal(hitTest.photoStyle.height,'32px');
  assert.equal(hitTest.photoStyle.pointerEvents,'none');
  assert.equal(hitTest.overlayZ,'2147483647');
  assert.equal(hitTest.overlayPosition,'fixed');
  for(const style of ['aurora','studio','gold','cyborg','minimal','light','glass','glassLight','ocean','rose','cosmos']){
    await panel.locator('[data-haldo-style-choice="'+style+'"]').click();
    assert.equal(await page.locator('body').getAttribute('data-haldo-style'),style);
    assert.equal(await panel.locator('[data-haldo-style-choice="'+style+'"]').getAttribute('aria-pressed'),'true');
  }
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('haldo_experience_system_v1')).style),'cosmos');
  pass('Alle elf Stile schalten tatsächlich um, markieren die Auswahl und speichern sie lokal.');

  await panel.locator('[data-haldo-window-dock-choice="left"]').click();
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'left');
  assert.equal(await panel.locator('[data-haldo-window-dock-choice="left"]').getAttribute('aria-pressed'),'true');
  await panel.locator('[data-haldo-window-dock-choice="right"]').click();
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'right');
  await panel.locator('[data-haldo-window-dock-choice="floating"]').click();
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'floating');
  pass('Das globale Display Studio schaltet frei schwebende, linke und rechte Fensterpositionen um und markiert die aktive Wahl.');

  await panel.locator('[data-haldo-density-choice="compact"]').click();
  const compactBars=await page.evaluate(()=>({
    top:document.getElementById('topbar').getBoundingClientRect().height,
    bottom:document.getElementById('bottombar').getBoundingClientRect().height
  }));
  assert.ok(compactBars.top<=53,'Compact topbar should be 52px before safe-area insets.');
  assert.ok(compactBars.bottom<=1,'The lower system bar remains zero-height in compact density.');
  await panel.locator('[data-haldo-density-choice="comfortable"]').click();
  const comfortableBars=await page.evaluate(()=>({
    top:document.getElementById('topbar').getBoundingClientRect().height,
    bottom:document.getElementById('bottombar').getBoundingClientRect().height
  }));
  assert.ok(comfortableBars.top>compactBars.top);
  assert.equal(comfortableBars.bottom,compactBars.bottom,'Comfort density must not restore a bottom system bar.');
  await panel.locator('[data-haldo-density-choice="compact"]').click();
  await panel.locator('[data-haldo-window-fill-choice="roomy"]').click();
  await panel.locator('[data-haldo-display-close]').click();
  pass('Kompakte und komfortable Leisten sind messbar umschaltbar; die kompakte Einstellung gibt Arbeitsfläche zurück.');

  const adapterState=await page.evaluate(()=>({
    wrapped:Boolean(window.HalDo.Win.open.__haldoExperienceWrapped),
    observed:document.getElementById('winLayer').dataset.haldoExperienceObserved,
    topbar:Boolean(document.getElementById('haldo-display-trigger')),
    css:Boolean(document.getElementById('haldo-experience-system-styles-v1'))
  }));
  console.log('Experience adapter state: '+JSON.stringify(adapterState));
  assert.equal(adapterState.wrapped,true,'The existing HalDo window launcher must be wrapped before app launch.');
  assert.equal(adapterState.observed,'true','The main window layer must observe newly created app windows.');

  const testWindowId=await page.evaluate(()=>{
    const id=window.HalDo.Win.open('Experience Layout Test',
      '<div style="min-height:500px"><nav aria-label="Testbereiche" role="tablist"><button type="button" role="tab" data-tab="overview">Übersicht</button><button type="button" role="tab" data-tab="details">Details</button><button type="button" role="tab" data-tab="deferred">Weitere Aktionen</button><button type="button" role="tab" data-tab="hidden" aria-controls="hde-menu-test-hidden-panel">Versteckte Bereiche</button><button type="button" role="tab" data-tab="data-view-hidden">Weitere Datenansicht</button></nav><button type="button" data-tab="extra">Weitere Bereiche</button><button type="button" id="hde-menu-test-auto-action">Automatische Aktion ausführen</button><fieldset disabled><button type="button" id="hde-menu-test-fieldset-disabled">Gesperrte Formularaktion</button></fieldset><div hidden><button type="button" id="hde-menu-test-unrelated-hidden">Nicht erreichbare versteckte Aktion</button></div><div aria-hidden="true"><button type="button" id="hde-menu-test-aria-hidden">Verdeckte ARIA-Aktion</button><button type="button" id="hde-menu-test-aria-hidden-marked" data-hde-menu-label="Markierte ARIA-verdeckte Aktion">Markierte ARIA-verdeckte Aktion</button></div><label>Feld A<input id="hde-menu-test-field-a" aria-label="Feld A"></label><label>Feld B<input id="hde-menu-test-field-b" aria-label="Feld B"></label><button type="button" id="hde-menu-test-action" data-hde-menu-label="Testaktion ausführen" data-hde-menu-category="Schnellaktionen">Testaktion</button><section id="hde-menu-test-hidden-panel" role="tabpanel" hidden><button type="button" id="hde-menu-test-hidden-panel-action" data-hde-menu-label="Versteckte Panel-Aktion" data-hde-menu-category="Schnellaktionen">Versteckte Panel-Aktion</button></section><div data-view="data-view-hidden" hidden><button type="button" id="hde-menu-test-data-view-action">Versteckte Datenansicht-Aktion</button></div><div data-hde-menu-ignore><button type="button" id="hde-menu-test-grid-cell" aria-label="Einzelnes Rasterfeld">Rasterzelle 1</button><button type="button" id="hde-menu-test-grid-cell-marked" data-hde-menu-label="Markiertes Rasterfeld">Rasterzelle 2</button></div></div>',
      {w:650,h:540});
    const node=document.getElementById(id);
    node.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{
      node.dataset.activeTab=button.dataset.tab;
      if(button.dataset.tab==='hidden'){
        const hiddenPanel=node.querySelector('#hde-menu-test-hidden-panel');
        if(hiddenPanel)hiddenPanel.hidden=false;
      }
      if(button.dataset.tab==='data-view-hidden'){
        const dataView=node.querySelector('[data-view="data-view-hidden"]');
        if(dataView)dataView.hidden=false;
      }
      if(button.dataset.tab==='deferred'&&!node.querySelector('#hde-menu-test-deferred-action')){
        const deferred=document.createElement('button');
        deferred.type='button';
        deferred.id='hde-menu-test-deferred-action';
        deferred.textContent='Verdeckte Aktion ausführen';
        deferred.addEventListener('click',()=>{node.dataset.menuDeferredActionRan='true';});
        node.appendChild(deferred);
      }
    }));
    node.querySelector('#hde-menu-test-action').addEventListener('click',()=>{node.dataset.menuActionRan='true';});
    node.querySelector('#hde-menu-test-auto-action').addEventListener('click',()=>{node.dataset.menuAutoActionRan='true';});
    node.querySelector('#hde-menu-test-hidden-panel-action').addEventListener('click',()=>{node.dataset.menuHiddenPanelActionRan='true';});
    node.querySelector('#hde-menu-test-data-view-action').addEventListener('click',()=>{node.dataset.menuDataViewActionRan='true';});
    return id;
  });
  const win=page.locator('#'+testWindowId);
  await win.waitFor({state:'visible'});
  await page.evaluate(()=>{
    window.HalDo.AppMenu.register('experience-layout-test',[{
      id:'test-action-duplicate-registry',
      label:'Testaktion doppelt registriert',
      category:'Schnellaktionen',
      targetSelector:'#hde-menu-test-action'
    },{
      id:'test-focus-field-a',
      label:'Feld A fokussieren',
      category:'Eingaben',
      focusSelector:'#hde-menu-test-field-a',
      tabSelector:'[data-tab="details"]'
    },{
      id:'test-focus-field-b',
      label:'Feld B fokussieren',
      category:'Eingaben',
      focusSelector:'#hde-menu-test-field-b',
      tabSelector:'[data-tab="details"]'
    },{
      id:'test-deferred-action',
      label:'Verdeckte Aktion ausführen',
      category:'Schnellaktionen',
      targetSelector:'#hde-menu-test-deferred-action',
      tabSelector:'[data-tab="deferred"]'
    }]);
  });
  await win.evaluate(async node=>{
    // The existing Window Manager Pro has a 280ms entrance animation.
    // Wait for that transient scale/translate to finish before measuring final geometry.
    const animations=node.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  });
  assert.equal(await win.getAttribute('data-haldo-window-rail'),'left','New app windows must default to the requested left-side control rail.');
  const initialTopLayout=await win.evaluate(node=>{
    const header=node.querySelector('.win-header-pro');
    const body=node.querySelector('.win-body-pro');
    const title=header.querySelector('.win-title-pro');
    const controls=header.querySelector('.win-controls');
    return {display:getComputedStyle(node).display,direction:getComputedStyle(node).flexDirection,headerDirection:getComputedStyle(header).flexDirection,
      titleWritingMode:getComputedStyle(title).writingMode,controlsOrder:getComputedStyle(controls).order,titleOrder:getComputedStyle(title).order,
      headerWidth:Math.round(header.getBoundingClientRect().width),headerHeight:Math.round(header.getBoundingClientRect().height),bodyWidth:Math.round(body.getBoundingClientRect().width)};
  });
  assert.equal(initialTopLayout.display,'flex');
  assert.equal(initialTopLayout.direction,'column');
  assert.equal(initialTopLayout.headerDirection,'row');
  assert.equal(initialTopLayout.titleWritingMode,'horizontal-tb');
  assert.equal(initialTopLayout.controlsOrder,'-1','Left preference must place controls before the title.');
  assert.equal(initialTopLayout.titleOrder,'1');
  assert.ok(initialTopLayout.headerWidth>500&&initialTopLayout.headerHeight<=60,'Compact top controls must use the measured available window width without consuming a side column: '+JSON.stringify(initialTopLayout));
  assert.ok(initialTopLayout.bodyWidth>500,'The window body must retain the full workspace below the top strip: '+JSON.stringify(initialTopLayout));
  assert.equal(await win.locator('[data-hde-window-menu-button]').count(),1);
  assert.equal(await win.locator('[data-hde-app-settings-button]').count(),1);
  const windowMenuButton=win.locator('[data-hde-window-menu-button]');
  assert.match(await windowMenuButton.getAttribute('aria-label'),/App-Menü/);
  await windowMenuButton.click();
  const windowMenu=win.locator('[data-hde-window-menu-panel]');
  await windowMenu.waitFor({state:'visible'});
  assert.equal(await windowMenu.locator('[data-hde-menu-search]').count(),1,
    'Every app menu must expose one searchable A–Z function list.');
  assert.equal(await windowMenu.locator('[data-hde-photo-choice]').count(),4,
    'Every app menu must expose all four authorized personal-photo views.');
  assert.ok(await windowMenu.locator('[data-hde-menu-group="Arbeitsbereiche"]').count(),
    'Real app tabs must populate the App-Bereiche menu group.');
  assert.ok(await windowMenu.locator('[data-hde-menu-group="Schnellaktionen"]').count(),
    'Explicit app quick actions must populate the menu without empty placeholder sections.');
  assert.ok(await windowMenu.locator('[data-hde-menu-group="Fenster"]').count(),
    'Common window commands must remain available inside the app menu.');
  const menuItemsBeforeFilter=await windowMenu.locator('[data-hde-app-menu-item]:visible').allTextContents();
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Übersicht')));
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Details')));
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Weitere Bereiche')),
    'A real data-tab control outside nav/tablist must still become an app-menu workspace.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Testaktion ausführen')));
  assert.equal(menuItemsBeforeFilter.filter(label=>label.includes('Testaktion')).length,1,
    'The same real control must appear only once when it is marked in the DOM and also registered through HalDo.AppMenu.');
  assert.equal(menuItemsBeforeFilter.some(label=>label.includes('Testaktion doppelt registriert')),false,
    'A second registry label for an already discovered target must not duplicate the real app action.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Feld A fokussieren')));
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Feld B fokussieren')),
    'Distinct registered input actions must both remain available even when they share the same tab route.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Verdeckte Aktion ausführen')),
    'A registered action whose DOM target is created only after its tab opens must remain in the menu.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Versteckte Panel-Aktion')),
    'A real labelled button inside an inactive ARIA tab panel must be discoverable before the panel is opened.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Versteckte Datenansicht-Aktion')),
    'A real labelled button inside a hidden data-view panel must be discoverable through its matching data-tab route.');
  assert.equal(menuItemsBeforeFilter.some(label=>label.includes('Einzelnes Rasterfeld')),false,
    'Individual controls inside data-hde-menu-ignore containers must not flood the shared A-Z menu.');
  assert.equal(menuItemsBeforeFilter.some(label=>label.includes('Markiertes Rasterfeld')),false,
    'Explicit data-hde-menu-label controls inside data-hde-menu-ignore containers must remain excluded.');
  assert.equal(await win.locator('[data-hde-menu-ignore] button').count(),2,
    'Excluded grid cells must remain real, present workspace controls rather than being removed.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Automatische Aktion ausführen')),
    'Visible labelled app buttons must be discovered even without manual data-hde-menu-label registration.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Gesperrte Formularaktion')),
    'A disabled real action must remain discoverable with its unavailable state.');
  assert.equal(menuItemsBeforeFilter.some(label=>label.includes('Nicht erreichbare versteckte Aktion')),false,
    'An unrelated hidden button outside a recognized tab panel must not be invented as an available app action.');
  assert.equal(menuItemsBeforeFilter.some(label=>label.includes('Verdeckte ARIA-Aktion')),false,
    'A button inside an aria-hidden region without a tab route must remain excluded from the app menu.');
  assert.equal(menuItemsBeforeFilter.some(label=>label.includes('Markierte ARIA-verdeckte Aktion')),false,
    'An explicitly marked action inside an aria-hidden region without a tab route must also remain excluded.');
  const disabledFieldsetAction=windowMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Gesperrte Formularaktion'});
  assert.equal(await disabledFieldsetAction.isDisabled(),true,
    'Native disabled fieldset semantics must prevent a nested action from appearing executable.');
  assert.ok(menuItemsBeforeFilter.some(label=>label.includes('Fenster nach vorn holen')));
  await windowMenu.locator('[data-hde-menu-search]').fill('Automatische Aktion ausführen');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1,
    'Search must find a genuine visible action that the app did not manually register.');
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  await windowMenu.waitFor({state:'hidden'});
  assert.equal(await win.getAttribute('data-menu-auto-action-ran'),'true',
    'Selecting an auto-discovered quick action must execute the real app button exactly once.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Testaktion');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1,
    'The menu search must filter to the matching explicitly registered quick action.');
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  await windowMenu.waitFor({state:'hidden'});
  assert.equal(await win.getAttribute('data-menu-action-ran'),'true',
    'Selecting a registered quick action from the menu must execute the real app control.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Feld B fokussieren');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1);
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  await page.waitForFunction(()=>document.activeElement?.id==='hde-menu-test-field-b',null,{timeout:5000});
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'hde-menu-test-field-b',
    'A registered focus action must focus its real input after switching to the shared tab route.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Feld A fokussieren');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1);
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  await page.waitForFunction(()=>document.activeElement?.id==='hde-menu-test-field-a',null,{timeout:5000});
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'hde-menu-test-field-a',
    'A second real input must remain focusable when its action shares the same tab route.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Verdeckte Aktion ausführen');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1);
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  await page.waitForFunction(id=>document.getElementById(id)?.dataset.menuDeferredActionRan==='true',testWindowId,{timeout:5000});
  assert.equal(await win.getAttribute('data-menu-deferred-action-ran'),'true',
    'Selecting a registered cross-tab action must find and invoke a target that is rendered only after the tab switch.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Versteckte Panel-Aktion');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1);
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  await page.waitForFunction(id=>document.getElementById(id)?.dataset.menuHiddenPanelActionRan==='true',testWindowId,{timeout:5000});
  assert.equal(await win.getAttribute('data-menu-hidden-panel-action-ran'),'true',
    'Selecting a button discovered inside a hidden ARIA tabpanel must first activate its tab, reveal the panel and invoke that real button.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Versteckte Datenansicht-Aktion');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1);
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  await page.waitForFunction(id=>document.getElementById(id)?.dataset.menuDataViewActionRan==='true',testWindowId,{timeout:5000});
  assert.equal(await win.getAttribute('data-menu-data-view-action-ran'),'true',
    'Selecting an action from a hidden data-view must activate its data-tab before invoking the real control.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Übersicht');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1);
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  assert.equal(await win.getAttribute('data-active-tab'),'overview',
    'Selecting an app area in the menu must activate the real app navigation element.');
  assert.equal(await windowMenuButton.getAttribute('aria-expanded'),'false');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-menu-search]').fill('Weitere Bereiche');
  assert.equal(await windowMenu.locator('[data-hde-app-menu-item]:visible').count(),1);
  await windowMenu.locator('[data-hde-app-menu-item]:visible').click();
  assert.equal(await win.getAttribute('data-active-tab'),'extra',
    'A non-navigation app tab control must activate its actual destination from the menu.');
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'visible'});
  await windowMenu.locator('[data-hde-photo-choice="selfie"]').click();
  const appPhotoState=await page.evaluate(appId=>({
    app:window.HalDo.PersonalPhotoLibrary.getForApp(appId).id,
    anatomy:window.HalDo.PersonalPhotoLibrary.getForApp('anatomy').id,
    global:window.HalDo.PersonalPhotoLibrary.getSelected().id,
    stored:JSON.parse(localStorage.getItem('haldo_personal_photo_app_overrides_v1')||'{}')
  }),await win.getAttribute('data-haldo-app-key'));
  assert.equal(appPhotoState.app,'selfie','The selected photo must apply to this app only.');
  assert.equal(appPhotoState.anatomy,'portrait','Another app must keep its own default photo.');
  assert.equal(appPhotoState.global,'portrait','Choosing a photo for one app must not replace the global Welcome selection.');
  assert.equal(appPhotoState.stored['experience-layout-test'],'selfie',
    'The selected app photo must be persisted under the per-app override key.');
  assert.equal(await windowMenu.locator('[data-hde-photo-choice="selfie"]').getAttribute('aria-pressed'),'true');
  await windowMenu.locator('[data-hde-photo-reset]').click();
  assert.equal(await page.evaluate(appId=>window.HalDo.PersonalPhotoLibrary.getForApp(appId).id,await win.getAttribute('data-haldo-app-key')),'portrait');
  await windowMenu.waitFor({state:'visible'});
  await windowMenuButton.click();
  await windowMenu.waitFor({state:'hidden'});
  await windowMenuButton.click();
  const frontMenuAction=windowMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Fenster nach vorn holen'});
  await frontMenuAction.click();
  await windowMenu.waitFor({state:'hidden'});
  pass('Das App-Menü listet echte A–Z-Bereiche und Schnellaktionen, filtert die Liste, führt App-Aktionen aus und speichert persönliche Fotos pro App ohne globale Fotoänderung.');

  const maxButton=win.locator('[data-haldo-window-maximize]');
  await maxButton.waitFor({state:'visible'});

  // Every app window owns its own display choice; global shell settings stay unchanged.
  const appSettingsButton=win.locator('[data-hde-app-settings-button]');
  await appSettingsButton.waitFor({state:'visible'});
  await appSettingsButton.click();
  const prefsAppPanel=win.locator('[data-hde-app-settings-panel]');
  await prefsAppPanel.waitFor({state:'visible'});
  assert.equal(await prefsAppPanel.locator('select[data-hde-app-setting]').count(),8);
  assert.equal(await prefsAppPanel.locator('input[data-hde-app-setting="accentColor"]').count(),1);
  assert.equal(await prefsAppPanel.locator('[data-hde-app-setting="style"] option').count(),12);
  for (const [style,accent] of [['glass','#81e7ff'],['glassLight','#3d82b7'],['ocean','#39c7d7'],['rose','#ff8cb8']]) {
    await prefsAppPanel.locator('[data-hde-app-setting="style"]').selectOption(style);
    const glassState=await win.evaluate(node=>({
      accent:getComputedStyle(node).getPropertyValue('--haldo-style-accent').trim(),
      surface:getComputedStyle(node).getPropertyValue('--haldo-style-surface').trim(),
      filter:getComputedStyle(node).backdropFilter
    }));
    assert.equal(glassState.accent,accent,'Each glass preset must apply its own accent token: '+style);
    const alphaMatch=glassState.surface.match(/rgba\([^)]*,\s*(0?\.\d+)\s*\)/);
    const alpha=alphaMatch?Number(alphaMatch[1]):NaN;
    assert.ok(Number.isFinite(alpha)&&alpha>0&&alpha<1,'Glass window surface must be translucent: '+style+' '+JSON.stringify(glassState));
    assert.ok(glassState.filter.includes('blur'),'Glass window must activate backdrop blur: '+style+' '+JSON.stringify(glassState));
  }
  await prefsAppPanel.locator('[data-hde-app-setting="style"]').selectOption('gold');
  const appKey=await win.getAttribute('data-haldo-app-key');
  assert.equal(appKey,'window:experience-layout-test');
  await prefsAppPanel.locator('[data-hde-app-setting="style"]').selectOption('gold');
  await prefsAppPanel.locator('[data-hde-app-setting="density"]').selectOption('comfortable');
  await prefsAppPanel.locator('[data-hde-app-setting="windowFill"]').selectOption('focus');
  await prefsAppPanel.locator('[data-hde-app-setting="windowRail"]').selectOption('right');
  assert.equal(await win.getAttribute('data-haldo-window-rail'),'right');
  const appRightControls=await win.evaluate(node=>({controlsOrder:getComputedStyle(node.querySelector('.win-controls')).order,
    titleOrder:getComputedStyle(node.querySelector('.win-title-pro')).order,
    headerDirection:getComputedStyle(node.querySelector('.win-header-pro')).flexDirection}));
  assert.deepEqual(appRightControls,{controlsOrder:'2',titleOrder:'1',headerDirection:'row'});
  await prefsAppPanel.locator('[data-hde-app-setting="windowRail"]').selectOption('left');
  assert.equal(await win.getAttribute('data-haldo-window-rail'),'left');
  const appDisplayState=await win.evaluate(node=>({
    appStyle:node.dataset.haldoAppStyle||null,
    appDensity:node.dataset.haldoAppDensity||null,
    appWindowFill:node.dataset.haldoAppWindowFill||null,
    appWindowRail:node.dataset.haldoAppWindowRail||null,
    accent:getComputedStyle(node).getPropertyValue('--haldo-style-accent').trim(),
    bodyPadding:getComputedStyle(node.querySelector('.win-body,.win-body-pro')).paddingTop,
    globalStyle:document.body.dataset.haldoStyle
  }));
  assert.deepEqual(appDisplayState,{
    appStyle:'gold',appDensity:'comfortable',appWindowFill:'focus',appWindowRail:'left',
    accent:'#f4d28a',bodyPadding:'18px',globalStyle:'cosmos'
  });
  const persistedAppOverride=await page.evaluate(key=>JSON.parse(localStorage.getItem('haldo_experience_system_v1')).appOverrides[key],appKey);
  assert.deepEqual(persistedAppOverride,{style:'gold',density:'comfortable',windowFill:'focus',windowRail:'left'});
  const otherWindowId=await page.evaluate(()=>window.HalDo.Win.open('Experience Isolation Test','<div>Andere App</div>',{w:520,h:420}));
  const otherWindow=page.locator('#'+otherWindowId);
  await otherWindow.waitFor({state:'visible'});
  await otherWindow.locator('[data-hde-app-settings-button]').waitFor({state:'visible'});
  assert.equal(await otherWindow.getAttribute('data-haldo-app-style'),null,
    'An app without its own override must inherit the global style, not the previous app style.');
  assert.equal(await otherWindow.evaluate(node=>getComputedStyle(node).getPropertyValue('--haldo-style-accent').trim()),'#48d9ff');
  const reopenedWindowId=await page.evaluate(()=>window.HalDo.Win.open('Experience Layout Test','<div>Erneut geöffnet</div>',{w:520,h:420}));
  const reopenedWindow=page.locator('#'+reopenedWindowId);
  await reopenedWindow.waitFor({state:'visible'});
  assert.equal(await reopenedWindow.getAttribute('data-haldo-app-style'),'gold',
    'Opening the same app again must restore its saved display choice.');
  await Promise.all([settleWindowAnimations(win),settleWindowAnimations(otherWindow),settleWindowAnimations(reopenedWindow)]);
  const focusGeometry=await Promise.all([
    win.evaluate(node=>node.getBoundingClientRect().width),
    otherWindow.evaluate(node=>node.getBoundingClientRect().width)
  ]);
  assert.ok(focusGeometry[0]>focusGeometry[1]+250,
    'Focus workspace must expand only the selected app window: '+JSON.stringify(focusGeometry));
  pass('Jede App kann Stil, Dichte und Fenstergröße separat speichern; andere Apps und der globale HalDo-Stil bleiben unverändert, und die Auswahl wird beim erneuten Öffnen wiederhergestellt.');

  assert.equal(await page.evaluate(()=>window.HalDo.Experience.setWindowDock('right')),true);
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'right');
  await settleWindowAnimations(otherWindow);
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.setWindowRail('right')),true);
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-rail'),'right');
  assert.equal(await otherWindow.getAttribute('data-haldo-window-rail'),'right');
  const globalRightRail=await otherWindow.evaluate(node=>({controlsOrder:getComputedStyle(node.querySelector('.win-controls')).order,
    titleOrder:getComputedStyle(node.querySelector('.win-title-pro')).order,
    headerDirection:getComputedStyle(node.querySelector('.win-header-pro')).flexDirection}));
  assert.deepEqual(globalRightRail,{controlsOrder:'2',titleOrder:'1',headerDirection:'row'});
  await page.evaluate(()=>window.HalDo.Experience.open());
  await panel.waitFor({state:'visible'});
  await panel.locator('[data-haldo-window-rail-choice="left"]').click();
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-rail'),'left');
  assert.equal(await otherWindow.getAttribute('data-haldo-window-rail'),'left');
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.setWindowRail('top')),false);
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-rail'),'left');
  await panel.locator('[data-haldo-display-close]').click();
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.setWindowDock('top')),false,
    'Docking is limited to floating/left/right; top docking must not be introduced.');
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.setWindowDock('bottom')),false,
    'Docking is limited to floating/left/right; bottom docking must not be introduced.');
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'right');
  const globalRightDock=await otherWindow.evaluate(node=>({
    dock:node.dataset.haldoWindowDock,
    active:node.dataset.haldoDockActive,
    rect:(()=>{const r=node.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width};})(),
    layer:(()=>{const r=document.getElementById('winLayer').getBoundingClientRect();return{left:r.left,right:r.right};})()
  }));
  assert.equal(globalRightDock.dock,'right');
  assert.equal(globalRightDock.active,'right');
  assert.ok(globalRightDock.rect.right>=globalRightDock.layer.right-10,
    'Global right docking must pin the app window to the right workspace edge: '+JSON.stringify(globalRightDock));
  await prefsAppPanel.locator('[data-hde-app-setting="windowDock"]').selectOption('left');
  await settleWindowAnimations(win);
  const leftDock=await win.evaluate(node=>({
    appDock:node.dataset.haldoAppWindowDock||null,
    dock:node.dataset.haldoWindowDock,
    active:node.dataset.haldoDockActive,
    rect:(()=>{const r=node.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width};})(),
    sidebarRight:document.getElementById('sidebar').getBoundingClientRect().right
  }));
  assert.equal(leftDock.appDock,'left');
  assert.equal(leftDock.dock,'left');
  assert.equal(leftDock.active,'left');
  assert.ok(leftDock.rect.left>=leftDock.sidebarRight,
    'Left docking must remain outside the persistent navigation rail: '+JSON.stringify(leftDock));
  assert.equal(await otherWindow.getAttribute('data-haldo-window-dock'),'right',
    'An app-specific left dock must not change another app inherited from the global right dock.');
  const persistedDockOverride=await page.evaluate(key=>JSON.parse(localStorage.getItem('haldo_experience_system_v1')).appOverrides[key],appKey);
  assert.deepEqual(persistedDockOverride,{style:'gold',density:'comfortable',windowFill:'focus',windowDock:'left',windowRail:'left'});
  assert.equal(await reopenedWindow.getAttribute('data-haldo-dock-active'),'left',
    'Reopening the same app must restore its saved dock position.');
  pass('App-Fenster können unabhängig links oder rechts andocken; globale Vorgabe, App-Override und Wiederöffnung bleiben getrennt gespeichert.');

  const legacyWindowId='haldo-legacy-window-dock-fixture';
  await page.evaluate(id=>{
    const legacy=document.createElement('section');
    legacy.id=id;legacy.className='window';legacy.dataset.app='legacy-window-dock-fixture';
    legacy.innerHTML='<header class="win-header"><span class="win-title">Legacy Window Fixture</span><button type="button" class="wc-close">×</button></header><main class="win-body">Legacy window dock coverage.</main>';
    document.getElementById('winLayer').appendChild(legacy);
  },legacyWindowId);
  const legacyWindow=page.locator('#'+legacyWindowId);
  await page.waitForFunction(id=>document.getElementById(id)?.dataset.haldoExperienceDecorated==='true',legacyWindowId,{timeout:5000});
  await settleWindowAnimations(legacyWindow);
  const legacyRight=await legacyWindow.evaluate(node=>({
    key:node.dataset.haldoAppKey,dock:node.dataset.haldoWindowDock,active:node.dataset.haldoDockActive,
    rect:(()=>{const r=node.getBoundingClientRect();return{left:r.left,right:r.right};})(),
    layerRight:document.getElementById('winLayer').getBoundingClientRect().right
  }));
  assert.equal(legacyRight.key,'legacy-window-dock-fixture');
  assert.equal(legacyRight.dock,'right');
  assert.equal(legacyRight.active,'right');
  assert.equal(await legacyWindow.getAttribute('data-haldo-window-rail'),'left');
  const legacyRail=await legacyWindow.evaluate(node=>({display:getComputedStyle(node).display,direction:getComputedStyle(node).flexDirection,
    headerDirection:getComputedStyle(node.querySelector('.win-header')).flexDirection,titleWritingMode:getComputedStyle(node.querySelector('.win-title')).writingMode,
    controlsOrder:getComputedStyle(node.querySelector('.hde-window-controls')).order}));
  assert.deepEqual(legacyRail,{display:'flex',direction:'column',headerDirection:'row',titleWritingMode:'horizontal-tb',controlsOrder:'-1'},
    'Legacy .window elements must use the same compact top-left control layout.');
  assert.ok(legacyRight.rect.right>=legacyRight.layerRight-10,'The shared dock engine must also dock legacy .window elements: '+JSON.stringify(legacyRight));
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.setAppSettings('legacy-window-dock-fixture',{windowDock:'left'})),true);
  const legacyLeft=await legacyWindow.evaluate(node=>({dock:node.dataset.haldoWindowDock,active:node.dataset.haldoDockActive,left:node.getBoundingClientRect().left,sidebarRight:document.getElementById('sidebar').getBoundingClientRect().right}));
  assert.equal(legacyLeft.dock,'left');
  assert.equal(legacyLeft.active,'left');
  assert.ok(legacyLeft.left>=legacyLeft.sidebarRight,'Legacy left docking must remain outside the desktop navigation rail: '+JSON.stringify(legacyLeft));
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.resetAppSettings('legacy-window-dock-fixture')),true);
  await legacyWindow.evaluate(node=>node.remove());
  pass('Der gemeinsame Fensteradapter steuert .win-pro- und Legacy-.window-Fenster mit derselben oberen Steuerung; Docking bleibt getrennt und die Navigation frei.');

  // Remove later-created overlapping windows before clicking controls in the original app.
  await page.evaluate(id=>window.HalDo.Win.close(id),otherWindowId);
  await page.evaluate(id=>window.HalDo.Win.close(id),reopenedWindowId);
  await prefsAppPanel.locator('[data-hde-app-reset]').click();
  assert.equal(await win.getAttribute('data-haldo-app-style'),null);
  assert.equal(await win.getAttribute('data-haldo-app-density'),null);
  assert.equal(await win.getAttribute('data-haldo-app-window-fill'),null);
  assert.equal(await win.getAttribute('data-haldo-app-window-dock'),null);
  assert.equal(await win.getAttribute('data-haldo-window-dock'),'right');
  assert.equal(await win.getAttribute('data-haldo-app-window-rail'),null);
  assert.equal(await win.getAttribute('data-haldo-window-rail'),'left');
  assert.deepEqual(await page.evaluate(key=>window.HalDo.Experience.getAppSettings(key),appKey),{
    appId:appKey,style:'global',density:'global',windowFill:'global',windowDock:'global',windowRail:'global',fontFamily:'global',fontSize:'global',iconSize:'global',accentColor:''
  });
  await prefsAppPanel.locator('[data-hde-app-close]').click();
  pass('App-spezifische Einstellungen lassen sich zurücksetzen; das Fenster fällt danach sauber auf den Systemstandard zurück.');
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.setWindowDock('floating')),true);
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'floating');
  pass('Der Docking-Test stellt die globale Standardposition vor den übrigen unabhängigen Fenster-/Chat-Regressionen wieder her.');

  assert.equal(await win.locator('[data-rs]').count(),8,'The existing eight resize handles must remain available.');
  assert.equal(await win.locator('.wc-min').count(),1,'The existing minimize action must remain available.');
  let rect=await win.evaluate(node=>{
    const r=node.getBoundingClientRect();
    const top=document.getElementById('topbar').getBoundingClientRect();
    const bottom=document.getElementById('bottombar').getBoundingClientRect();
    const sidebar=document.getElementById('sidebar').getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,barTop:top.bottom,bottomBarTop:bottom.top,sidebarRight:sidebar.right};
  });
  assert.ok(rect.y>=rect.barTop,'A new app window must start below the actual top bar.');
  assert.ok(rect.bottom<=rect.bottomBarTop,'A new app window must end above the actual bottom bar.');
  assert.ok(rect.x>=rect.sidebarRight+5,'A desktop app window must leave the visible sidebar and pinned shortcuts clear.');
  assert.ok(rect.height>650,'Roomy desktop windows should use most of the available vertical work area.');
  await maxButton.click();
  await page.waitForFunction(id=>document.getElementById(id)?.dataset.haldoMaximized==='true',testWindowId,{timeout:3000});
  await page.waitForTimeout(80);
  rect=await win.evaluate(node=>{
    const r=node.getBoundingClientRect();
    const top=document.getElementById('topbar').getBoundingClientRect();
    const bottom=document.getElementById('bottombar').getBoundingClientRect();
    const sidebar=document.getElementById('sidebar').getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,barTop:top.bottom,bottomBarTop:bottom.top,sidebarRight:sidebar.right};
  });
  console.log('Maximized desktop window geometry: '+JSON.stringify(rect));
  assert.ok(rect.x>=rect.sidebarRight+5&&rect.y>=rect.barTop&&rect.bottom<=rect.bottomBarTop,
    'Maximized window must keep the navigation visible and remain inside the measured workspace: '+JSON.stringify(rect));
  assert.ok(rect.width>=1180&&rect.width<1440,'Maximized desktop window should fill the content area without covering the sidebar.');
  await maxButton.click();
  assert.equal(await win.getAttribute('data-haldo-maximized'),null);

  const sidebar=page.locator('#sidebar');
  await sidebar.evaluate(node=>node.classList.add('collapsed'));
  await page.waitForFunction(()=>document.getElementById('sidebar').getBoundingClientRect().right<=1,null,{timeout:3000});
  await page.waitForTimeout(30);
  await maxButton.click();
  await page.waitForFunction(id=>document.getElementById(id)?.dataset.haldoMaximized==='true',testWindowId,{timeout:3000});
  await page.waitForTimeout(80);
  const collapsedNavRect=await win.evaluate(node=>{
    const r=node.getBoundingClientRect();
    const nav=document.getElementById('sidebar').getBoundingClientRect();
    return {x:r.x,width:r.width,sidebarRight:nav.right};
  });
  assert.ok(collapsedNavRect.x<=9&&collapsedNavRect.width>=1400,
    'With the desktop sidebar collapsed, maximized windows should reclaim the full width: '+JSON.stringify(collapsedNavRect));

  await sidebar.evaluate(node=>node.classList.remove('collapsed'));
  await page.waitForFunction(id=>{
    const node=document.getElementById(id);
    const nav=document.getElementById('sidebar');
    if(!node||!nav)return false;
    const r=node.getBoundingClientRect();
    const n=nav.getBoundingClientRect();
    return n.right>=203&&r.left>=n.right+5&&r.width>=1180&&r.width<1440;
  },testWindowId,{timeout:5000});
  rect=await win.evaluate(node=>{
    const r=node.getBoundingClientRect();
    const nav=document.getElementById('sidebar').getBoundingClientRect();
    return {x:r.x,width:r.width,sidebarRight:nav.right};
  });
  assert.ok(rect.x>=rect.sidebarRight+5&&rect.width>=1180&&rect.width<1440,
    'Restoring the sidebar must automatically move the maximized window back into the content area: '+JSON.stringify(rect));
  await maxButton.click();
  await page.waitForFunction(id=>{
    const node=document.getElementById(id);
    const nav=document.getElementById('sidebar');
    return !!(node&&nav&&node.dataset.haldoMaximized!=='true'&&
      node.getBoundingClientRect().left>=nav.getBoundingClientRect().right+5);
  },testWindowId,{timeout:3000});
  rect=await win.evaluate(node=>{
    const r=node.getBoundingClientRect();
    const nav=document.getElementById('sidebar').getBoundingClientRect();
    return {x:r.x,sidebarRight:nav.right};
  });
  assert.ok(rect.x>=rect.sidebarRight+5,'Restoring a window after sidebar expansion must not cover the navigation: '+JSON.stringify(rect));

  await win.locator('.wc-min').click();
  await win.waitFor({state:'hidden',timeout:5000});
  const dockItem=page.locator('#minDock > div').filter({hasText:'Experience Layout Test'});
  await dockItem.waitFor({state:'visible',timeout:5000});
  await dockItem.click();
  await win.waitFor({state:'visible',timeout:5000});
  pass('Fenster bleiben neben der sichtbaren Navigation; Einklappen und Wiederherstellen der Seitenleiste löst einen sicheren Reflow aus; Maximieren, Wiederherstellen, acht Resize-Griffe und Minimieren-Dock bleiben funktional.');

  await page.evaluate(()=>window.HalDo.Chat.open());
  const chatLog=page.locator('#chat-log');
  await chatLog.waitFor({state:'visible',timeout:10000});
  // HalDo.Chat binds its existing controls 100ms after the window is created.
  await page.waitForTimeout(160);
  const chatMetrics=await chatLog.evaluate(node=>({
    height:node.getBoundingClientRect().height,
    maxHeight:getComputedStyle(node).maxHeight,
    background:getComputedStyle(node).backgroundColor
  }));
  assert.ok(chatMetrics.height>300,'Chat history should grow into the app window work area.');
  assert.equal(chatMetrics.maxHeight,'none','The old fixed 340px chat cap must be removed.');
  const chatWindowId=await chatLog.evaluate(node=>node.closest('.window, .win-pro').id);
  const chatWindow=page.locator('#'+chatWindowId);
  assert.equal(await chatWindow.locator('#chat-input').count(),1,'The active chat window must own its own input.');
  assert.equal(await chatWindow.locator('#chat-send').count(),1,'The active chat window must own its own send button.');
  await chatWindow.locator('#chat-input').fill('hallo');
  await chatWindow.locator('#chat-send').click();
  await page.waitForTimeout(650);
  const chatSendState=await chatWindow.evaluate(win=>{
    const log=win.querySelector('#chat-log');
    const input=win.querySelector('#chat-input');
    return {
      logText:log?log.innerText:'',
      messageCount:log?log.querySelectorAll('.msg').length:0,
      inputValue:input?input.value:null,
      sendButton:!!win.querySelector('#chat-send')
    };
  });
  console.log('Chat send diagnostic: '+JSON.stringify(chatSendState));
  assert.ok(chatSendState.logText.includes('hallo'),'The click handler must append the user message to the active chat: '+JSON.stringify(chatSendState));
  await page.waitForFunction(id=>{
    const win=document.getElementById(id);
    const log=win&&win.querySelector('#chat-log');
    return !!(log&&log.querySelectorAll('.msg.user').length>=1&&log.querySelectorAll('.msg.ai').length>=2);
  },chatWindowId,{timeout:10000});
  const assistantMessages=await chatWindow.locator('#chat-log .msg.ai').allTextContents();
  const assistantReply=String(assistantMessages[assistantMessages.length-1]||'').trim();
  assert.ok(assistantReply.length>0,'The active Chat AI v2 must append a non-empty assistant reply.');
  assert.notEqual(assistantReply,assistantMessages[0].trim(),'The assistant response must be a new message, not a duplicate of the greeting.');
  pass('Der echte HalDo-Chat nutzt die flexible Fensterhöhe, hat keine starre 340px-Begrenzung mehr und sendet Nachrichten.');
  await page.evaluate(id=>window.HalDo.Win.close(id),chatWindowId);
  await page.waitForTimeout(240);
  await page.locator('#haldo-living-trigger').click();
  const avatarRoot=page.locator('[data-avatar-persona-root]').last();
  await avatarRoot.waitFor({state:'visible',timeout:10000});
  const avatarPhoto=avatarRoot.locator('[data-avatar-photo]');
  await avatarPhoto.evaluate(image=>image.decode());
  const avatarInfo=await avatarPhoto.evaluate(image=>({path:new URL(image.currentSrc).pathname,width:image.naturalWidth,height:image.naturalHeight}));
  assert.equal(avatarInfo.path,'/assets/avatars/personal/haldo-portrait.webp');
  assert.ok(avatarInfo.width>0&&avatarInfo.height>0);
  pass('Der Live-Avatar-Button öffnet die vorhandene Avatar-Engine mit demselben ausgewählten persönlichen Foto.');

  await page.evaluate(id=>window.HalDo.Win.close(id),testWindowId);
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(150);
  await avatarRoot.evaluate(async root=>{
    const win=root.closest('.window, .win-pro');
    if(!win)return;
    // The avatar window can still be in its 280ms entrance scale after the
    // responsive reflow. Measure the final 390px geometry, not transform .9.
    const animations=win.getAnimations().filter(animation=>animation.playState==='running');
    await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  });
  rect=await avatarRoot.evaluate(node=>{
    const win=node.closest('.window, .win-pro');
    const r=win.getBoundingClientRect();
    const top=document.getElementById('topbar').getBoundingClientRect();
    const bottom=document.getElementById('bottombar').getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom,topBarBottom:top.bottom,bottomBarTop:bottom.top};
  });
  console.log('Mobile avatar window geometry: '+JSON.stringify(await page.evaluate(()=>({
    viewport:{innerWidth:window.innerWidth,innerHeight:window.innerHeight,clientWidth:document.documentElement.clientWidth,clientHeight:document.documentElement.clientHeight},
    layer:(()=>{const r=document.getElementById('winLayer').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})(),
    bars:{top:document.getElementById('topbar').getBoundingClientRect().toJSON(),bottom:document.getElementById('bottombar').getBoundingClientRect().toJSON()},
    window:(()=>{const r=document.querySelector('[data-avatar-persona-root]').closest('.window, .win-pro').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};})()
  }))));
  assert.ok(rect.x>=0&&rect.right<=391,'Mobile windows must stay inside the viewport: '+JSON.stringify(rect));
  assert.ok(rect.width>=370,'A narrow display should use almost the full available width: '+JSON.stringify(rect));
  assert.ok(rect.y>=rect.topBarBottom,'Mobile windows must not overlap the top controls: '+JSON.stringify(rect));
  assert.ok(rect.bottom<=rect.bottomBarTop,'Mobile windows must not hide behind the bottom controls: '+JSON.stringify(rect));
  assert.equal(await avatarRoot.evaluate(node=>node.closest('.window, .win-pro')?.dataset.haldoDockActive||null),null,
    'Side docking must fall back to the full-width mobile workspace on a narrow viewport.');
  pass('Bei 390 px Breite passt sich das Avatar-Fenster der sichtbaren Arbeitsfläche an; eine Desktop-Seitenandockung wird responsiv deaktiviert.');

  await page.locator('#logo-btn').click();
  await page.waitForFunction(()=>!document.getElementById('sidebar')?.classList.contains('collapsed'),null,{timeout:3000});
  await page.locator('#haldo-display-trigger').click();
  assert.equal(await page.locator('#haldo-display-overlay').isVisible(),true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#haldo-display-overlay').isVisible(),false);
  await page.keyboard.press('Control+Shift+D');
  assert.equal(await page.locator('#haldo-display-overlay').isVisible(),true);
  pass('Display Studio lässt sich per Escape schließen und mit Strg+Umschalt+D wieder öffnen.');
  // Close the overlay before interacting with the Settings control in the shared left sidebar.
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#haldo-display-overlay').isVisible(),false);

  // The real active settings window is H.MasterSettings ("HalDo Einstellungen Pro A–Z").
  await page.locator('#logo-btn').click();
  await page.waitForFunction(()=>!document.getElementById('sidebar')?.classList.contains('collapsed'),null,{timeout:3000});
  await page.locator('#btn-settings').click();
  await page.waitForFunction(()=>
    [...document.querySelectorAll('#winLayer .win-pro')].some(w=>w.querySelectorAll('details.hdx-setting-group').length===26),
    null,{timeout:10000});
  const settingsWindowId=await page.evaluate(()=>{
    const win=[...document.querySelectorAll('#winLayer .win-pro')]
      .find(w=>w.querySelectorAll('details.hdx-setting-group').length===26);
    return win?.id||null;
  });
  assert.ok(settingsWindowId,'The Settings shortcut must open the real 26-category A–Z Settings window.');
  const settingsWindow=page.locator('#'+settingsWindowId);
  const displayGroup=settingsWindow.locator('details.hdx-setting-group').filter({hasText:'D · Display & Anzeige'});
  assert.equal(await displayGroup.count(),1,'Display & Anzeige must be one unique Settings group.');
  if(!(await displayGroup.getAttribute('open')))await displayGroup.locator('summary').click();
  const settingsDock=displayGroup.locator('[data-setting="D.Standard-Fensterposition"]');
  await settingsDock.waitFor({state:'visible'});
  assert.equal(await settingsDock.locator('option').count(),3);
  await settingsDock.selectOption({label:'Linker Seitenrand'});
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'left',
    'The active Settings Pro A-Z must apply left docking to the shared window manager.');
  await settingsDock.selectOption({label:'Rechter Seitenrand'});
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'right',
    'The active Settings Pro A-Z must apply right docking to the shared window manager.');
  await settingsDock.selectOption({label:'Frei schwebend'});
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'floating');
  const openDesignAction=displayGroup.locator('[data-setting-action="layout"]');
  assert.equal(await openDesignAction.getAttribute('data-setting-key'),'D.App- und Fensterdesign öffnen',
    'Settings action IDs must be routed independently from their human-readable setting labels.');
  await openDesignAction.click();
  await page.locator('#haldo-display-overlay').waitFor({state:'visible'});
  assert.equal(await page.locator('#haldo-display-overlay [data-haldo-window-dock-choice]').count(),3,
    'The active Settings Pro A-Z must open the complete Display & Design Studio.');
  await page.keyboard.press('Escape');
  pass('Die aktive Einstellungen Pro A–Z steuert den globalen Fensterstandard frei/links/rechts und öffnet das vollständige App-/Fenster-Designstudio.');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Experience),null,{timeout:30000});
  await dismissWelcome(page);
  assert.equal(await page.locator('body').getAttribute('data-haldo-style'),'cosmos');
  assert.equal(await page.locator('body').getAttribute('data-haldo-density'),'compact');
  assert.equal(await page.locator('body').getAttribute('data-haldo-window-dock'),'floating');
  pass('Stil, Leistenmodus und die frei schwebende globale Fensterposition bleiben nach einem vollständigen Seitenneustart erhalten.');

  // The shared Design Studio must expose real, persistent typography, color,
  // menu, icon and per-app window controls instead of decorative selectors.
  await page.evaluate(()=>window.HalDo.Experience.open());
  const haldoNewPrefsDesignPanel=page.locator('#haldo-display-overlay');
  await haldoNewPrefsDesignPanel.waitFor({state:'visible',timeout:10000});
  assert.equal(await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="fontFamily"] option').count(),4);
  assert.equal(await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="fontSize"] option').count(),4);
  assert.equal(await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="menuSize"] option').count(),3);
  assert.equal(await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="iconSize"] option').count(),3);
  await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="fontFamily"]').selectOption('serif');
  await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="fontSize"]').selectOption('large');
  await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="menuSize"]').selectOption('large');
  await haldoNewPrefsDesignPanel.locator('[data-haldo-global-setting="iconSize"]').selectOption('small');
  await haldoNewPrefsDesignPanel.locator('[data-haldo-global-accent]').evaluate(input=>{
    input.value='#b65cdd';
    input.dispatchEvent(new Event('change',{bubbles:true}));
  });
  assert.equal(await page.locator('body').getAttribute('data-haldo-font-family'),'serif');
  assert.equal(await page.locator('body').getAttribute('data-haldo-font-size'),'large');
  assert.equal(await page.locator('body').getAttribute('data-haldo-menu-size'),'large');
  assert.equal(await page.locator('body').getAttribute('data-haldo-icon-size'),'small');
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.getSettings().accentColor),'#b65cdd');
  const haldoNewPrefsMenuWidth=await page.locator('#sidebar').evaluate(node=>getComputedStyle(node).width);
  assert.equal(haldoNewPrefsMenuWidth,'236px','Large menu mode must change the actual shared navigation width.');
  await haldoNewPrefsDesignPanel.locator('[data-haldo-window-fill-choice="compact"]').click();
  await haldoNewPrefsDesignPanel.locator("[data-haldo-display-close]").click();
  const haldoNewPrefsProbeId=await page.evaluate(()=>{
    const id=window.HalDo.Win.open('Display preferences probe','<div class="ico">✦</div><p>Design control test</p>',{w:840,h:760});
    const node=document.getElementById(id);
    if(!node)throw new Error('Display control probe window was not created.');
    node.dataset.haldoAppId='display-preferences-probe';
    window.HalDo.Experience.bindWindow(node,'display-preferences-probe');
    return id;
  });
  const haldoNewPrefsDesignProbe=page.locator('#'+haldoNewPrefsProbeId);
  await haldoNewPrefsDesignProbe.locator('.hde-app-settings-button').click();
  const haldoNewPrefsAppPanel=haldoNewPrefsDesignProbe.locator('[data-hde-app-settings-panel]');
  await haldoNewPrefsAppPanel.waitFor({state:'visible'});
  assert.equal(await haldoNewPrefsAppPanel.locator('[data-hde-app-setting="windowFill"] option[value="compact"]').count(),1,
    'Per-app settings must offer a genuinely compact window size.');
  await haldoNewPrefsAppPanel.locator('[data-hde-app-setting="windowFill"]').selectOption('compact');
  await haldoNewPrefsAppPanel.locator('[data-hde-app-setting="fontFamily"]').selectOption('mono');
  await haldoNewPrefsAppPanel.locator('[data-hde-app-setting="fontSize"]').selectOption('xlarge');
  await haldoNewPrefsAppPanel.locator('[data-hde-app-setting="iconSize"]').selectOption('large');
  await haldoNewPrefsAppPanel.locator('[data-hde-app-setting="accentColor"]').evaluate(input=>{
    input.value='#dc7950';
    input.dispatchEvent(new Event('change',{bubbles:true}));
  });
  const haldoNewPrefsAppState=await page.evaluate(id=>{
    const node=document.getElementById(id);
    return {
      appId:node.dataset.haldoAppKey,
      fontFamily:node.dataset.haldoAppFontFamily,
      fontSize:node.dataset.haldoAppFontSize,
      iconSize:node.dataset.haldoAppIconSize,
      accent:node.dataset.haldoAppAccentColor,
      width:node.getBoundingClientRect().width
    };
  },haldoNewPrefsProbeId);
  assert.equal(haldoNewPrefsAppState.appId,'display-preferences-probe');
  assert.equal(haldoNewPrefsAppState.fontFamily,'mono');
  assert.equal(haldoNewPrefsAppState.fontSize,'xlarge');
  assert.equal(haldoNewPrefsAppState.iconSize,'large');
  assert.equal(haldoNewPrefsAppState.accent,'#dc7950');
  assert.ok(haldoNewPrefsAppState.width<=540,
    'The compact per-app window choice must resize the actual app window, not only change a label.');
  const haldoNewPrefsSavedAppSettings=await page.evaluate(()=>window.HalDo.Experience.getAppSettings('display-preferences-probe'));
  assert.equal(haldoNewPrefsSavedAppSettings.fontFamily,'mono');
  assert.equal(haldoNewPrefsSavedAppSettings.fontSize,'xlarge');
  assert.equal(haldoNewPrefsSavedAppSettings.iconSize,'large');
  assert.equal(haldoNewPrefsSavedAppSettings.accentColor,'#dc7950');
  assert.equal(await page.evaluate(()=>window.HalDo.Experience.getSettings().fontFamily),'serif');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Experience),null,{timeout:30000});
  await dismissWelcome(page);
  const haldoNewPrefsRestored=await page.evaluate(()=>({
    fontFamily:window.HalDo.Experience.getSettings().fontFamily,
    fontSize:window.HalDo.Experience.getSettings().fontSize,
    menuSize:window.HalDo.Experience.getSettings().menuSize,
    iconSize:window.HalDo.Experience.getSettings().iconSize,
    windowFill:window.HalDo.Experience.getSettings().windowFill,
    accentColor:window.HalDo.Experience.getSettings().accentColor,
    app:window.HalDo.Experience.getAppSettings('display-preferences-probe')
  }));
  assert.equal(haldoNewPrefsRestored.fontFamily,'serif');
  assert.equal(haldoNewPrefsRestored.fontSize,'large');
  assert.equal(haldoNewPrefsRestored.menuSize,'large');
  assert.equal(haldoNewPrefsRestored.iconSize,'small');
  assert.equal(haldoNewPrefsRestored.windowFill,'compact');
  assert.equal(haldoNewPrefsRestored.accentColor,'#b65cdd');
  assert.equal(haldoNewPrefsRestored.app.fontFamily,'mono');
  assert.equal(haldoNewPrefsRestored.app.fontSize,'xlarge');
  assert.equal(haldoNewPrefsRestored.app.iconSize,'large');
  assert.equal(haldoNewPrefsRestored.app.accentColor,'#dc7950');
  await page.evaluate(()=>window.HalDo.Experience.open());
  await page.locator('#haldo-display-overlay [data-haldo-display-reset]').click();
  assert.equal(await page.locator('body').getAttribute('data-haldo-font-family'),'system');
  assert.equal(await page.locator('body').getAttribute('data-haldo-font-size'),'normal');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.HalDo.Experience.open());
  await page.locator('#haldo-display-overlay').waitFor({state:'visible'});
  const haldoNewPrefsMobileBounds=await haldoNewPrefsDesignPanel.evaluate(panel=>({width:panel.getBoundingClientRect().width,scrollWidth:panel.scrollWidth,clientWidth:panel.clientWidth}));
  assert.ok(haldoNewPrefsMobileBounds.width<=390&&haldoNewPrefsMobileBounds.scrollWidth<=haldoNewPrefsMobileBounds.clientWidth+1,
    'The expanded Design Studio must remain horizontally usable on a 390px mobile viewport.');
  await page.locator('#haldo-display-overlay [data-haldo-display-close]').click();
  pass('Display Studio: Schriftfamilie/-größe, Menü-/Symbolgröße, eigene Farben und kleine/große Fenster wirken global und pro App, bleiben nach Reload gespeichert und passen mobil ohne horizontalen Überlauf.');

  // Chat Pro uses its own app-internal side rails; keep the legacy Chat AI regression above unchanged. keep the legacy Chat AI regression above unchanged.
  await page.setViewportSize({width:1440,height:1000});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.ChatPro&&typeof window.HalDo.ChatPro.open==='function'),null,{timeout:10000});
  const kCategoryApps=await page.evaluate(()=>window.HalDo.Master.getCategoryApps('K').map(item=>item.id));
  assert.equal(kCategoryApps.filter(id=>id==='emoji-pro').length,1,
    'Emoji Pro Max must appear exactly once in the K category.');
  assert.equal(kCategoryApps.filter(id=>id==='keyboard-pro').length,1,
    'The existing Keyboard Studio dynamic K assignment must remain exactly once.');
  pass('A–Z-Kategorie K enthält Emoji Pro Max und Keyboard Studio jeweils genau einmal.');

  // Registry entries without a real launcher must never open a generic greeting window.
  const unimplementedWindowCount=await page.locator('#winLayer .window,#winLayer .win-pro').count();
  await page.evaluate(()=>window.HalDo.Launch({id:'test-unimplemented-app',n:'Test-App ohne Handler',i:'🧪'}));
  await page.waitForTimeout(80);
  assert.equal(await page.locator('#winLayer .window,#winLayer .win-pro').count(),unimplementedWindowCount,
    'An app without a handler must not open a generic greeting/splash window.');
  assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
    'An app without a handler must not open a full-screen Welcome.');
  pass('Nicht implementierte Apps öffnen kein generisches Ersatz-/Begrüßungsfenster.');
  // The OS startup Welcome has already been completed. Chat must now open
  // directly through the canonical launcher without a second full-screen step.
  await page.evaluate(()=>window.HalDo.Launch({id:'chat',n:'Chat',i:'💬'}));
  assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
    'Launching Chat after startup must not create another full-screen Welcome.');
  const initialChatShell=page.locator('#winLayer .hdx-chat-shell').last();
  await initialChatShell.waitFor({state:'visible',timeout:15000});
  assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
    'The app Welcome must close before the Chat Pro workspace becomes active.');
  const chatProWindowId=await initialChatShell.evaluate(node=>node.closest('.window, .win-pro')?.id||'');
  assert.ok(chatProWindowId,'Chat Pro must open inside one existing HalDo OS window.');
  const chatProWindow=page.locator('#'+chatProWindowId);
  // Anchor the original chat to its concrete window ID. A positional locator
  // would silently switch to the newly opened pop-out after another window is added.
  const chatProShell=chatProWindow.locator('.hdx-chat-shell');
  await settleWindowAnimations(chatProWindow);
  // New users create a device-local encrypted vault before any chat content is rendered.
  const chatVaultPassphrase='HalDo-Chat-Vault-2026!';
  await chatProShell.locator('[data-chat-vault-gate]').waitFor({state:'visible',timeout:5000});
  assert.equal(await chatProShell.locator('[data-chat-vault-gate]').getAttribute('data-chat-vault-mode'),'setup');
  await chatProShell.locator('[data-chat-vault-pass]').fill(chatVaultPassphrase);
  await chatProShell.locator('[data-chat-vault-confirm]').fill(chatVaultPassphrase);
  await chatProShell.locator('[data-action="create-chat-vault"]').click();
  await chatProShell.locator('[data-chat-area="navigation"]').waitFor({state:'visible',timeout:15000});
  const encryptedVaultEnvelope=await page.evaluate(()=>{
    const raw=JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null');
    const serialized=JSON.stringify(raw);
    return {v:raw&&raw.v,algorithm:raw&&raw.algorithm,kdf:raw&&raw.kdf,iterations:raw&&raw.iterations,
      hasCipher:!!(raw&&raw.cipher),hasPlainConversations:!!(raw&&Object.prototype.hasOwnProperty.call(raw,'conversations')),
      containsVisibleChatKeys:/conversations|aiConsent|messages/.test(serialized)};
  });
  assert.equal(encryptedVaultEnvelope.v,2,'New local Chat Pro data must use the encrypted v2 envelope.');
  assert.equal(encryptedVaultEnvelope.algorithm,'AES-GCM-256');
  assert.equal(encryptedVaultEnvelope.kdf,'PBKDF2-SHA-256');
  assert.equal(encryptedVaultEnvelope.iterations,600000,
    'New Chat Pro vaults must use the current 600,000-iteration PBKDF2-HMAC-SHA-256 work factor.');
  assert.equal(encryptedVaultEnvelope.hasCipher,true);
  assert.equal(encryptedVaultEnvelope.hasPlainConversations,false);
  assert.equal(encryptedVaultEnvelope.containsVisibleChatKeys,false,
    'The localStorage record must not expose conversation/message JSON properties.');
  const desktopChatLayout=await chatProShell.evaluate(node=>{
    const rect=selector=>{
      const item=node.querySelector(selector);
      if(!item)throw new Error('Missing Chat Pro workspace area: '+selector);
      const r=item.getBoundingClientRect();
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
    };
    return {
      display:getComputedStyle(node).display,
      columns:getComputedStyle(node).gridTemplateColumns,
      nav:rect('[data-chat-area="navigation"]'),
      center:rect('[data-chat-area="conversation"]'),
      context:rect('[data-chat-area="context"]')
    };
  });
  assert.equal(desktopChatLayout.display,'grid','Chat Pro must use a real three-zone workspace grid.');
  assert.ok(desktopChatLayout.nav.width>=170&&desktopChatLayout.center.width>=300&&desktopChatLayout.context.width>=180,
    'The left navigation, central conversation and right context rail must each have usable desktop width: '+JSON.stringify(desktopChatLayout));
  assert.ok(desktopChatLayout.nav.right<=desktopChatLayout.center.left+2,
    'Chat navigation must remain to the left of the conversation: '+JSON.stringify(desktopChatLayout));
  assert.ok(desktopChatLayout.center.right<=desktopChatLayout.context.left+2,
    'Chat context and privacy controls must remain to the right of the conversation: '+JSON.stringify(desktopChatLayout));
  assert.equal(await chatProShell.locator('[data-ai-consent]').count(),1,
    'Chat AI consent must appear once in the right context rail.');
  assert.equal(await chatProShell.locator('[data-action="new-chat"]').count(),1,
    'The new-conversation action must appear once, in the left navigation rail.');
  pass('Chat Pro zeigt auf dem Desktop drei getrennte Zonen: links Unterhaltungen, Mitte Nachrichten, rechts Status und Datenschutz.');

  await page.evaluate(()=>{const prompts=['Chromium-Testchat','privat'];window.prompt=()=>prompts.shift()||'';});
  await chatProShell.locator('[data-chat-area="navigation"] [data-action="new-chat"]').click();
  await chatProShell.locator('.hdx-chat-title').waitFor({state:'visible',timeout:5000});
  assert.equal(await chatProShell.locator('.hdx-chat-title').textContent(),'Chromium-Testchat');
  assert.match(await chatProShell.locator('[data-chat-area="context"]').textContent(),/PBKDF2-SHA-256 und AES-GCM-256 verschlüsselt/i,
    'Chat Pro must disclose the exact local encryption contract and its device-local scope.');
  const messageInput=chatProShell.locator('[data-chat-input]');
  await messageInput.fill('Seitliche Chat-Arbeitsfläche funktioniert.');
  await chatProShell.locator('[data-action="send-chat"]').click();
  await chatProShell.getByText('Seitliche Chat-Arbeitsfläche funktioniert.',{exact:true}).waitFor({state:'visible',timeout:5000});
  const savedCiphertext=await page.evaluate(()=>{
    const raw=JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null');
    return {v:raw&&raw.v,containsMessage:JSON.stringify(raw).includes('Seitliche Chat-Arbeitsfläche funktioniert.')};
  });
  assert.equal(savedCiphertext.v,2);
  assert.equal(savedCiphertext.containsMessage,false,'The actual saved message must not appear in the localStorage ciphertext envelope.');
  await chatProShell.locator('[data-action="lock-chat-vault"]').click();
  await chatProShell.locator('[data-chat-vault-gate]').waitFor({state:'visible',timeout:5000});
  assert.equal(await page.evaluate(()=>window.HalDo.ChatPro.all().conversations.length),0,
    'Locked Chat Pro must not expose decrypted conversation objects through its public state API.');
  await chatProShell.locator('[data-chat-vault-pass]').fill('Wrong-Chat-Passphrase!');
  await chatProShell.locator('[data-action="unlock-chat-vault"]').click();
  await chatProShell.locator('[data-chat-vault-error]').filter({hasText:'Passphrase falsch'}).waitFor({state:'visible',timeout:15000});
  assert.equal(await chatProShell.locator('[data-chat-vault-gate]').getAttribute('data-chat-vault-mode'),'unlock');
  assert.equal(await page.evaluate(()=>window.HalDo.ChatPro.all().conversations.length),0,
    'A failed unlock must not expose private chat content.');
  await chatProShell.locator('[data-chat-vault-pass]').fill(chatVaultPassphrase);
  await chatProShell.locator('[data-action="unlock-chat-vault"]').click();
  await chatProShell.locator('[data-chat-input]').waitFor({state:'visible',timeout:15000});
  await chatProShell.getByText('Seitliche Chat-Arbeitsfläche funktioniert.',{exact:true}).waitFor({state:'visible',timeout:5000});
  await chatProShell.locator('[data-ai-consent]').check();
  assert.equal(await chatProShell.locator('[data-ai-consent]').isChecked(),true,
    'The existing explicit AI-consent checkbox must remain operable from the right rail.');
  assert.equal(await chatProShell.locator('[data-chat-file]').count(),0,
    'Chat Pro must not expose a filename-only input that silently discards attachment bytes.');
  const disabledAttachment=chatProShell.locator('.hdx-chat-attach');
  assert.equal(await disabledAttachment.count(),1);
  assert.equal(await disabledAttachment.isDisabled(),true,
    'File transfer must remain visibly disabled until a real attachment store and delivery adapter exist.');
  assert.match(await disabledAttachment.getAttribute('title'),/Dateiübertragung ist noch nicht angebunden/);
  // A local write failure must not discard the composed text or claim a successful send.
  const messagesBeforeFailedWrite=await page.evaluate(()=>{
    const state=window.HalDo.ChatPro.all();
    const conversation=state.conversations.find(item=>item.title==='Chromium-Testchat');
    return conversation.messages.length;
  });
  const unsavedDraft='Diese Nachricht muss bei einem Speicherfehler im Eingabefeld bleiben.';
  await messageInput.fill(unsavedDraft);
  await page.evaluate(()=>{
    window.__haldoChatOriginalStoreSet=window.HalDo.Store.set.bind(window.HalDo.Store);
    window.HalDo.Store.set=function(key,value){
      if(key==='master150_chat_pro_v1')return false;
      return window.__haldoChatOriginalStoreSet(key,value);
    };
  });
  await chatProShell.locator('[data-action="send-chat"]').click();
  assert.equal(await messageInput.inputValue(),unsavedDraft,
    'A failed chat storage write must preserve the unsent draft in the input.');
  assert.match(await chatProShell.locator('[data-chat-compose-status]').textContent(),/Nicht gespeichert.*nicht gesendet/,
    'Chat Pro must visibly report that the message was neither stored nor sent.');
  const messagesAfterFailedWrite=await page.evaluate(()=>{
    const state=window.HalDo.ChatPro.all();
    const conversation=state.conversations.find(item=>item.title==='Chromium-Testchat');
    return conversation.messages.length;
  });
  assert.equal(messagesAfterFailedWrite,messagesBeforeFailedWrite,
    'A failed local write must not create a message in the stored conversation.');
  await page.evaluate(()=>{
    if(window.__haldoChatOriginalStoreSet)window.HalDo.Store.set=window.__haldoChatOriginalStoreSet;
    delete window.__haldoChatOriginalStoreSet;
  });
  await messageInput.fill('');
    // The expanded persistence assertions are completed below after the deletion/recovery regressions.

  // Multi-window conversations: keep one conversation in the original window and
  // open another conversation as a second independently selectable desktop window.
  await page.evaluate(()=>{const prompts=['Chromium-Nebenfenster','privat'];window.prompt=()=>prompts.shift()||'';});
  await chatProShell.locator('[data-action="new-chat"]').click();
  await chatProShell.locator('.hdx-chat-title').filter({hasText:'Chromium-Nebenfenster'}).waitFor({state:'visible',timeout:5000});
  const conversationIds=await page.evaluate(()=>{
    const state=window.HalDo.ChatPro.all();
    const conversations=state&&Array.isArray(state.conversations)?state.conversations:[];
    return conversations.map(item=>({id:item.id,title:item.title}));
  });
  const firstConversation=conversationIds.find(item=>item.title==='Chromium-Testchat');
  const secondConversation=conversationIds.find(item=>item.title==='Chromium-Nebenfenster');
  assert.ok(firstConversation&&secondConversation,'Both separately created conversations must persist in Chat Pro.');
  await chatProShell.locator('[data-open-chat="'+firstConversation.id+'"]').click();
  const chatWindowCountBeforePopout=await page.locator('#winLayer .hdx-chat-shell').count();
  await chatProShell.locator('[data-popout="'+secondConversation.id+'"]').click();
  await page.waitForFunction(count=>document.querySelectorAll('#winLayer .hdx-chat-shell').length===count+1,
    chatWindowCountBeforePopout,{timeout:10000});
  const secondChatTitle=page.locator('#winLayer .hdx-chat-title').filter({hasText:'Chromium-Nebenfenster'}).last();
  await secondChatTitle.waitFor({state:'visible',timeout:5000});
  const secondChatWindowId=await secondChatTitle.evaluate(node=>node.closest('.window, .win-pro')?.id||'');
  const secondChatWindow=page.locator('#'+secondChatWindowId);
  const secondChatShell=secondChatWindow.locator('.hdx-chat-shell');
  assert.equal(await chatProShell.locator('.hdx-chat-title').textContent(),'Chromium-Testchat',
    'Opening the second chat window must not change the first window active conversation.');
  assert.ok(secondChatWindowId&&secondChatWindowId!==chatProWindowId,
    'Each conversation window must have its own HalDo window identity.');
  pass('Chat Pro öffnet zwei getrennte Unterhaltungen gleichzeitig in unterschiedlichen HalDo-Fenstern.');

  // Remote adapter events are untrusted input. Store only a bounded, display-safe
  // message shape; ignore provider-only fields, nested objects and unknown photo URLs.
  await page.evaluate(()=>{
    window.__haldoPreviousChatService=window.HalDoServices&&window.HalDoServices.chat;
    window.__haldoRemoteChatSubscription=null;
    window.__haldoRemoteChatSubscriptions=[];
    window.__haldoChatSendPayloads=[];
    window.__haldoChatSendResult={accepted:true};
    window.HalDoServices=window.HalDoServices||{};
    window.HalDoServices.chat={
      subscribe(conversationId,onMessage){
        const subscription={conversationId,onMessage,closed:false};
        window.__haldoRemoteChatSubscriptions.push(subscription);
        window.__haldoRemoteChatSubscription=subscription;
        return ()=>{
          subscription.closed=true;
          if(window.__haldoRemoteChatSubscription===subscription)window.__haldoRemoteChatSubscription=null;
        };
      },
      async send(payload){
        window.__haldoChatSendPayloads.push({
          conversationId:payload&&payload.conversationId,
          messageId:payload&&payload.message&&payload.message.id,
          text:payload&&payload.message&&payload.message.text
        });
        if(window.__haldoChatSendReject===true)throw new Error('Adapter-Test: Transportfehler');
        return window.__haldoChatSendResult;
      }
    };
  });
  await secondChatShell.locator('[data-open-chat="'+secondConversation.id+'"]').click();
  await page.waitForFunction(()=>!!(window.__haldoRemoteChatSubscription&&
    typeof window.__haldoRemoteChatSubscription.onMessage==='function'),null,{timeout:5000});
  await page.evaluate(async()=>{
    const receive=window.__haldoRemoteChatSubscription.onMessage;
    await receive({
      id:'remote-safe-message-1',
      text:'<img src=x onerror="window.__haldoRemoteXss=1">',
      author:'<svg onload="window.__haldoRemoteXss=2">',
      at:Date.now(),
      scene:{
        name:'Sticker <svg onload="window.__haldoRemoteXss=3">',
        thought:'Thought <script>window.__haldoRemoteXss=4</script>',
        photoA:'portrait',photoB:'side-profile',
        symbols:'<img src=x onerror=alert(1)>',
        summary:'Summary <svg onload=alert(1)>',
        prompt:'must-not-be-persisted',
        actions:['invented-action'],
        nested:{payload:'must-not-be-persisted'},
        photoUrl:'https://attacker.invalid/photo.webp'
      }
    });
    await receive({
      id:'remote-bounded-message-2',
      text:'T'.repeat(12000),
      author:'A'.repeat(140),
      at:Infinity,
      scene:{name:'N'.repeat(90),thought:'H'.repeat(150),symbols:'S'.repeat(300),summary:'M'.repeat(400),
        nested:{payload:'drop'}}
    });
    await receive({id:{unexpected:'object'},text:'must-not-be-stored'});
    await receive({id:'x'.repeat(129),text:'must-not-be-stored'});
    await receive({id:'x'.repeat(121),text:'overlong-121-must-not-be-stored'});
    await receive({id:'x'.repeat(120),text:'exact-120-id-accepted'});
    await receive({id:'remote-safe-message-1',text:'duplicate must not replace the first copy'});
    const burst=[1,2,3].map(number=>({
      id:'remote-burst-'+number,
      text:'Eingang im Burst '+number,
      author:'Burst-Test',
      at:Date.now()
    }));
    const burstResults=await Promise.all(burst.map(message=>receive(message)));
    window.__haldoRemoteBurstResults=burstResults;
  });
  // The second pop-out is currently above the original window. Focus the
  // original HalDo window before interacting with its conversation navigation.
  await page.evaluate(windowId=>{
    const target=document.getElementById(windowId);
    if(!target||!window.HalDo?.Win||typeof window.HalDo.Win.focus!=='function'){
      throw new Error('The original Chat Pro window could not be focused for the multi-window subscription test.');
    }
    window.HalDo.Win.focus(target);
  },chatProWindowId);
  await settleWindowAnimations(chatProWindow);
  // Subscribe to the same conversation from the original chat window as well.
  await chatProShell.locator('[data-open-chat="'+secondConversation.id+'"]').click();
  await page.waitForFunction(conversationId=>{
    const subscriptions=window.__haldoRemoteChatSubscriptions||[];
    return subscriptions.filter(item=>!item.closed&&item.conversationId===conversationId).length===2;
  },secondConversation.id,{timeout:5000});
  await page.evaluate(async conversationId=>{
    const subscriptions=(window.__haldoRemoteChatSubscriptions||[]).filter(item=>!item.closed&&item.conversationId===conversationId);
    if(subscriptions.length!==2)throw new Error('Expected two live Chat Pro subscriptions for the same conversation.');
    const messages=[
      {id:'remote-cross-window-1',text:'Mehrfenster-Eingang 1',author:'Fenster A',at:Date.now()},
      {id:'remote-cross-window-2',text:'Mehrfenster-Eingang 2',author:'Fenster B',at:Date.now()}
    ];
    window.__haldoCrossWindowBurstResults=await Promise.all(messages.map((message,index)=>subscriptions[index].onMessage(message)));
  },secondConversation.id);
  await secondChatShell.getByText('<img src=x onerror="window.__haldoRemoteXss=1">',{exact:true})
    .waitFor({state:'visible',timeout:5000});
  const remoteSceneMessage=secondChatShell.locator('.hdx-message').filter({hasText:'Sticker'}).last();
  assert.equal(await remoteSceneMessage.locator('script,svg,[onerror],[onload]').count(),0,
    'Untrusted remote text and scene fields must be rendered as text, never executable markup.');
  assert.equal(await remoteSceneMessage.locator('img').count(),2,
    'Only the two locally allowlisted HalDo portrait assets may render as images.');
  const remoteMessageAudit=await page.evaluate(()=>{
    const state=window.HalDo.ChatPro.all();
    const conversation=state.conversations.find(item=>item.title==='Chromium-Nebenfenster');
    const safe=conversation.messages.find(item=>item.id==='remote-safe-message-1');
    const bounded=conversation.messages.find(item=>item.id==='remote-bounded-message-2');
    return {
      safeCount:conversation.messages.filter(item=>item.id==='remote-safe-message-1').length,
      safeText:safe&&safe.text,safeAuthor:safe&&safe.author,
      safeSceneKeys:safe&&Object.keys(safe.scene||{}).sort(),
      safePhotoA:safe&&safe.scene&&safe.scene.photoA,safePhotoB:safe&&safe.scene&&safe.scene.photoB,
      hasUnknownSceneData:!!(safe&&safe.scene&&(safe.scene.prompt||safe.scene.actions||safe.scene.nested||safe.scene.photoUrl)),
      boundedTextLength:bounded&&bounded.text.length,boundedAuthorLength:bounded&&bounded.author.length,
      boundedNameLength:bounded&&bounded.scene&&bounded.scene.name.length,
      boundedThoughtLength:bounded&&bounded.scene&&bounded.scene.thought.length,
      boundedSymbolsLength:bounded&&bounded.scene&&bounded.scene.symbols.length,
      boundedSummaryLength:bounded&&bounded.scene&&bounded.scene.summary.length,
      boundedTimestampIsFinite:!!(bounded&&Number.isFinite(bounded.at)),
      rejectedIdsStored:conversation.messages.some(item=>item.text==='must-not-be-stored'),
      rejectedOverlongBoundaryIdStored:conversation.messages.some(item=>item.text==='overlong-121-must-not-be-stored'),
      acceptedBoundaryIdStored:conversation.messages.some(item=>item.text==='exact-120-id-accepted'&&item.id.length===120),
      burstIds:conversation.messages.filter(item=>String(item.id).startsWith('remote-burst-')).map(item=>item.id),
      burstTexts:conversation.messages.filter(item=>String(item.id).startsWith('remote-burst-')).map(item=>item.text),
      crossWindowBurstIds:conversation.messages.filter(item=>String(item.id).startsWith('remote-cross-window-')).map(item=>item.id),
      crossWindowBurstTexts:conversation.messages.filter(item=>String(item.id).startsWith('remote-cross-window-')).map(item=>item.text)
    };
  });
  assert.equal(remoteMessageAudit.safeCount,1,'Duplicate remote message IDs must be idempotent after normalization.');
  assert.equal(remoteMessageAudit.safePhotoA,'portrait');
  assert.equal(remoteMessageAudit.safePhotoB,'side-profile');
  assert.deepEqual(remoteMessageAudit.safeSceneKeys,['name','photoA','photoB','summary','symbols','thought'],
    'Remote scenes must be reduced to the known, bounded fields rendered by Chat Pro.');
  assert.equal(remoteMessageAudit.hasUnknownSceneData,false,
    'Provider-only, nested and arbitrary photo-URL fields must never enter the encrypted chat record.');
  assert.equal(remoteMessageAudit.boundedTextLength,10000);
  assert.equal(remoteMessageAudit.boundedAuthorLength,100);
  assert.equal(remoteMessageAudit.boundedNameLength,60);
  assert.equal(remoteMessageAudit.boundedThoughtLength,110);
  assert.equal(remoteMessageAudit.boundedSymbolsLength,200);
  assert.equal(remoteMessageAudit.boundedSummaryLength,280);
  assert.equal(remoteMessageAudit.boundedTimestampIsFinite,true);
  assert.equal(remoteMessageAudit.rejectedIdsStored,false,
    'Malformed or overlong remote message IDs must be rejected before persistence.');
  assert.equal(remoteMessageAudit.rejectedOverlongBoundaryIdStored,false,
    'An incoming message ID above the encrypted vault 120-character limit must be rejected before persistence.');
  assert.equal(remoteMessageAudit.acceptedBoundaryIdStored,true,
    'An incoming message ID at the exact 120-character vault limit must be accepted.');
  assert.deepEqual(remoteMessageAudit.burstIds,['remote-burst-1','remote-burst-2','remote-burst-3'],
    'Concurrent incoming messages must be serialized and all three committed to the encrypted vault.');
  assert.deepEqual(remoteMessageAudit.burstTexts,['Eingang im Burst 1','Eingang im Burst 2','Eingang im Burst 3']);
  assert.deepEqual(remoteMessageAudit.crossWindowBurstIds,['remote-cross-window-1','remote-cross-window-2'],
    'Incoming messages from two windows subscribed to the same conversation must share one persistence queue.');
  assert.deepEqual(remoteMessageAudit.crossWindowBurstTexts,['Mehrfenster-Eingang 1','Mehrfenster-Eingang 2']);
  await chatProShell.locator('[data-open-chat="'+firstConversation.id+'"]').click();
  pass('Chat Pro: eingehende Adapter-Nachrichten werden begrenzt, dedupliziert, über alle Fenster serialisiert und auf sichere Text-/Porträtfelder normalisiert; unbekannte Providerdaten werden verworfen.');

  // A server-side send is successful only when the adapter explicitly returns
  // the documented { accepted: true } object. False, null and malformed results
  // must remain failed/local rather than being presented as delivered.
  // Adapter sends below interact with the pop-out window. The previous
  // cross-window assertion deliberately brought the original window forward;
  // focus the pop-out again before any pointer-driven composer actions.
  await page.evaluate(windowId=>{
    const target=document.getElementById(windowId);
    if(!target||!window.HalDo?.Win||typeof window.HalDo.Win.focus!=='function'){
      throw new Error('The Chat Pro pop-out could not be focused for outbound adapter tests.');
    }
    window.HalDo.Win.focus(target);
  },secondChatWindowId);
  await settleWindowAnimations(secondChatWindow);
  const sendAdapterCases=[
    {label:'Adapter bestätigt Annahme',response:{accepted:true},expected:'accepted'},
    {label:'Adapter lehnt Annahme ab',response:{accepted:false},expected:'failed'},
    {label:'Adapter liefert ungültige Antwort',response:{},expected:'failed'},
    {label:'Adapter liefert Array statt Annahmeobjekt',response:[{accepted:true}],expected:'failed'},
    {label:'Adapter liefert keinen booleschen Annahmewert',response:{accepted:'true'},expected:'failed'},
    {label:'Adapter liefert falschen Typ',response:null,expected:'failed'},
    {label:'Adapter-Promise schlägt fehl',response:null,reject:true,expected:'failed'}
  ];
  for(const testCase of sendAdapterCases){
    await page.evaluate(testCase=>{
      window.__haldoChatSendResult=testCase.response;
      window.__haldoChatSendReject=testCase.reject===true;
    },testCase);
    const text='Chat-Adapter-Probe: '+testCase.label;
    await secondChatShell.locator('[data-chat-input]').fill(text);
    await secondChatShell.locator('[data-action="send-chat"]').click();
    await secondChatShell.locator('.hdx-message').filter({hasText:text}).waitFor({state:'visible',timeout:5000});
    await page.waitForFunction(({messageText,expected})=>{
      const state=window.HalDo.ChatPro.all();
      const conversation=state.conversations.find(item=>item.title==='Chromium-Nebenfenster');
      const message=conversation&&conversation.messages.find(item=>item.text===messageText);
      return !!message&&message.deliveryStatus===expected;
    },{messageText:text,expected:testCase.expected},{timeout:8000});
    const delivery=await page.evaluate(messageText=>{
      const state=window.HalDo.ChatPro.all();
      const conversation=state.conversations.find(item=>item.title==='Chromium-Nebenfenster');
      const message=conversation&&conversation.messages.find(item=>item.text===messageText);
      return message&&message.deliveryStatus;
    },text);
    assert.equal(delivery,testCase.expected,
      'Chat adapter result must map only an explicit accepted:true to delivered state: '+testCase.label);
  }
  const outboundAdapterAudit=await page.evaluate(()=>{
    const sent=window.__haldoChatSendPayloads||[];
    return {
      count:sent.length,
      conversations:sent.map(item=>item.conversationId),
      messageIds:sent.map(item=>item.messageId),
      texts:sent.map(item=>item.text)
    };
  });
  assert.equal(outboundAdapterAudit.count,sendAdapterCases.length,
    'Every outgoing Chat Pro test message must reach the configured adapter exactly once.');
  assert.ok(outboundAdapterAudit.messageIds.every(id=>typeof id==='string'&&id.length>0),
    'Every outgoing adapter message must carry a stable message ID.');
  assert.equal(new Set(outboundAdapterAudit.messageIds).size,sendAdapterCases.length,
    'Each outgoing Chat Pro message must have a distinct idempotency key.');
  assert.ok(outboundAdapterAudit.conversations.every(id=>id===secondConversation.id),
    'Outgoing messages must target the selected remote conversation.');
  assert.deepEqual(outboundAdapterAudit.texts,sendAdapterCases.map(item=>'Chat-Adapter-Probe: '+item.label),
    'The adapter must receive the exact locally composed message text.');
  pass('Chat Pro: nur {accepted:true} bestätigt eine Serverannahme; Ablehnung, null und fehlerhafte Providerantworten bleiben sichtbar fehlgeschlagen statt als zugestellt zu gelten.');

  await page.evaluate(()=>{
    const current=window.HalDoServices&&window.HalDoServices.chat;
    if(current&&typeof current.subscribe==='function')current.subscribe=undefined;
    if(window.__haldoPreviousChatService)window.HalDoServices.chat=window.__haldoPreviousChatService;
    else delete window.HalDoServices.chat;
    delete window.__haldoPreviousChatService;
    delete window.__haldoRemoteChatSubscription;
    delete window.__haldoRemoteChatSubscriptions;
    delete window.__haldoCrossWindowBurstResults;
    delete window.__haldoChatSendPayloads;
    delete window.__haldoChatSendResult;
    delete window.__haldoChatSendReject;
  });

  // Compose a personal-photo emoji from the same chat and hand it back as a message.
  await secondChatShell.locator('[data-action="open-emoji"]').click();
  const emojiStudio=page.locator('.hemo-root').last();
  await emojiStudio.locator('[data-emoji-vault-form]').waitFor({state:'visible',timeout:10000});
  const emojiPassphrase='HalDo-Emoji-Test-Vault!2026';
  await emojiStudio.locator('[data-vault-pass]').fill(emojiPassphrase);
  await emojiStudio.locator('[data-vault-confirm]').fill(emojiPassphrase);
  await emojiStudio.locator('[data-vault-submit]').click();
  await emojiStudio.locator('[data-prompt]').waitFor({state:'visible',timeout:30000});
  const emojiControlAudit=await emojiStudio.evaluate(node=>{
    const controls=Array.from(node.querySelectorAll('input,textarea,select'));
    const missing=controls.filter(control=>{
      const hasVisibleLabel=Array.from(control.labels||[]).some(label=>String(label.textContent||'').trim());
      return !hasVisibleLabel&&!String(control.getAttribute('aria-label')||'').trim();
    }).map(control=>({tag:control.tagName,id:control.id,selector:control.getAttribute('data-action')||control.getAttribute('data-prompt')||control.getAttribute('data-name')||control.getAttribute('data-thought')||control.getAttribute('data-theme')||control.getAttribute('data-drink')||control.getAttribute('data-photo-a')||control.getAttribute('data-photo-b')||''}));
    const expectedAttributes=['data-prompt','data-action-select','data-drink','data-person-a','data-photo-a','data-person-b','data-photo-b','data-thought','data-thought-position','data-theme','data-name'];
    const selectors=controls.map(control=>expectedAttributes.find(attribute=>control.hasAttribute(attribute))||'unmapped');
    const ids=controls.map(control=>control.id);
    return {
      controlCount:controls.length,selectors,missing,
      missingIds:controls.filter(control=>!control.id).map(control=>control.tagName+':'+selectors[controls.indexOf(control)]),
      duplicateIds:ids.filter((id,index)=>ids.indexOf(id)!==index)
    };
  });
  assert.deepEqual(emojiControlAudit.selectors,
    ['data-prompt','data-action-select','data-drink','data-person-a','data-photo-a','data-person-b','data-photo-b','data-thought','data-thought-position','data-theme','data-name'],
    'Emoji Pro must expose every expected scene editor field exactly once, with no missing or unexpected controls.');
  assert.deepEqual(emojiControlAudit.missingIds,[],
    'Every Emoji Pro field must have a stable unique DOM ID.');
  assert.deepEqual(emojiControlAudit.missing,[],
    'Every Emoji Pro input, select and textarea must have an associated visible label or a non-empty accessible name.');
  assert.deepEqual(emojiControlAudit.duplicateIds,[],
    'Every Emoji Pro control ID must be unique within its window.');
  pass('Emoji Pro Max: alle Szenen-Eingaben besitzen eindeutige IDs und korrekt zugeordnete Beschriftungen.');

  // Structured scene parameters use the local sticker renderer. Invalid,
  // empty or malformed provider responses must never be reported as images.
  await page.evaluate(() => {
    window.__haldoOriginalEmojiService = window.HalDoServices && window.HalDoServices.emoji;
    window.HalDoServices = window.HalDoServices || {};
    window.HalDoServices.emoji = {
      generate: async () => ({scene:{actions:['hug'],theme:'gold'}})
    };
  });
  await emojiStudio.locator('[data-prompt]').fill('Adapter-Test: Wir umarmen uns.');
  await emojiStudio.locator('[data-action="build"]').click();
  await emojiStudio.locator('[data-status]').filter({hasText:'gültige Szenenparameter geliefert'}).waitFor({timeout:10000});
  assert.deepEqual(await emojiStudio.locator('[data-action-select]').evaluate(select=>Array.from(select.selectedOptions).map(option=>option.value)),
    ['hug'],'A valid scene adapter response must apply its validated action sequence.');
  assert.equal(await emojiStudio.locator('[data-theme]').inputValue(),'gold',
    'A valid scene adapter response must apply its allowlisted theme.');
  assert.match(await emojiStudio.locator('[data-status]').textContent(),/Sticker-Grafik wird weiterhin lokal erstellt.*KI-Bilddatei wurde nicht übernommen/i,
    'Structured scene metadata must not be described as a provider-generated image.');
  await page.evaluate(() => {
    window.HalDoServices.emoji.generate = async () => ({});
  });
  await emojiStudio.locator('[data-action="build"]').click();
  await emojiStudio.locator('[data-status]').filter({hasText:'kein verwendbares Ergebnis'}).waitFor({timeout:10000});
  assert.doesNotMatch(await emojiStudio.locator('[data-status]').textContent(),/gültige Szenenparameter geliefert|KI-Bilddatei wurde übernommen/i,
    'An empty provider response must not be marked as a successful provider result.');
  await page.evaluate(() => {
    window.HalDoServices.emoji.generate = async () => ({scene:{actions:['invented-action']}});
  });
  await emojiStudio.locator('[data-action="build"]').click();
  await emojiStudio.locator('[data-status]').filter({hasText:'kein verwendbares Ergebnis'}).waitFor({timeout:10000});
  await page.evaluate(() => {
    if (window.__haldoOriginalEmojiService) window.HalDoServices.emoji = window.__haldoOriginalEmojiService;
    else delete window.HalDoServices.emoji;
    delete window.__haldoOriginalEmojiService;
  });

  assert.match(await emojiStudio.textContent(),/PBKDF2-SHA-256 und AES-GCM-256.*öffentliche Website-Dateien/i,
    'Emoji Pro must disclose local authenticated encryption and the public portrait asset boundary.');
  await emojiStudio.locator('[data-photo-a]').selectOption('portrait');
  await emojiStudio.locator('[data-photo-b]').selectOption('side-profile');
  await emojiStudio.locator('[data-person-a]').selectOption('haldo-human');
  await emojiStudio.locator('[data-person-b]').selectOption('cyborg');
  await emojiStudio.locator('[data-action-select]').selectOption('drink');
  await emojiStudio.locator('[data-drink]').selectOption('coffee');
  await emojiStudio.locator('[data-thought]').fill('Ich denke an dich 💙');
  await emojiStudio.locator('[data-prompt]').fill('Wir laufen aufeinander zu, umarmen uns und trinken Kaffee.');
  await emojiStudio.locator('[data-action="build"]').click();
  await emojiStudio.locator('[data-status]').filter({hasText:'Szene lokal aus deinem Text zusammengestellt'}).waitFor();
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.hemo-preview .hemo-person-photo'))
    .length===2&&Array.from(document.querySelectorAll('.hemo-preview .hemo-person-photo'))
    .every(image=>image.complete&&image.naturalWidth>0),null,{timeout:10000});
  await emojiStudio.locator('[data-action="save"]').click();
  await emojiStudio.locator('[data-status]').filter({hasText:'Motiv verschlüsselt im lokalen Emoji-Tresor gespeichert'}).waitFor({timeout:15000});
  const emojiEnvelopeAudit=await page.evaluate(()=>{
    const raw=localStorage.getItem('haldo_emoji_scenes_v1')||'';
    const envelope=JSON.parse(raw||'null');
    return {
      version:envelope&&envelope.v,algorithm:envelope&&envelope.algorithm,kdf:envelope&&envelope.kdf,
      iterations:envelope&&envelope.iterations,
      exposesPrompt:raw.includes('Wir laufen aufeinander zu'),
      exposesThought:raw.includes('Ich denke an dich'),
      containsSceneArray:Array.isArray(envelope),
      stagingKeyPresent:localStorage.getItem('haldo_emoji_scenes_v1.migration-staging')!==null,
      savedCount:window.HalDo.EmojiPro.getScenes().length
    };
  });
  assert.deepEqual(emojiEnvelopeAudit,{
    version:1,algorithm:'AES-GCM-256',kdf:'PBKDF2-SHA-256',iterations:600000,
    exposesPrompt:false,exposesThought:false,containsSceneArray:false,stagingKeyPresent:false,savedCount:1
  },'Emoji Pro saved scenes and thought bubbles must exist only inside an authenticated encrypted envelope.');
  pass('Emoji Pro Max speichert Motivnamen, Song-/Chattexte und Gedankenblasen nur im PBKDF2/AES-GCM-256-Tresor; der Browserdatensatz enthält weder den Szenenarray noch Klartext.');
  const portablePersonalEmoji=await page.evaluate(async()=>{
    const scene=window.HalDo.EmojiPro.getScenes()[0];
    const svg=await window.HalDo.EmojiPro.createPortableSvg(scene);
    const png=await window.HalDo.EmojiPro.createPngBlob(scene);
    const alcoholProbe=window.HalDo.EmojiPro.inferPrompt('Wir trinken Alkohol.');
    return {
      photoA:scene.photoA,photoB:scene.photoB,actions:scene.actions,
      embeddedPortraits:(svg.match(/data:image\/webp;base64,/g)||[]).length,
      hasThought:svg.includes('Ich denke an dich'),
      pngType:png.type,pngSize:png.size,
      alcoholDrink:alcoholProbe.drink,
      alcoholOptionAvailable:window.HalDo.EmojiPro.drinkIds.includes('alcohol')
    };
  });
  assert.equal(portablePersonalEmoji.photoA,'portrait');
  assert.equal(portablePersonalEmoji.photoB,'side-profile');
  assert.deepEqual(portablePersonalEmoji.actions,['walk','hug','drink'],
    'A natural-language prompt must preserve its walk → hug → drink sequence.');
  assert.equal(portablePersonalEmoji.embeddedPortraits,2,
    'Portable SVG stickers must include both selected personal photos rather than depending on local web paths.');
  assert.equal(portablePersonalEmoji.hasThought,true);
  assert.equal(portablePersonalEmoji.pngType,'image/png');
  assert.ok(portablePersonalEmoji.pngSize>1000,'The portable PNG sticker must contain actual image bytes.');
  assert.equal(portablePersonalEmoji.alcoholDrink,'alcohol');
  assert.equal(portablePersonalEmoji.alcoholOptionAvailable,true);
  await emojiStudio.locator('[data-action="share"]').click();
  await secondChatShell.locator('[data-pending-emoji]').waitFor({state:'visible',timeout:5000});
  const emojiReturnFocus=await page.evaluate(id=>{
    const chat=document.getElementById(id);
    const openEmojiWindows=Array.from(document.querySelectorAll('.hemo-root')).filter(root=>{
      const win=root.closest('.win-pro,.window');
      return win&&getComputedStyle(win).pointerEvents!=='none'&&getComputedStyle(win).display!=='none';
    });
    return {chatActive:!!chat&&chat.classList.contains('active'),openEmojiWindows:openEmojiWindows.length};
  },secondChatWindowId);
  assert.equal(emojiReturnFocus.chatActive,true,
    'Selecting an emoji must return focus to the originating Chat Pro window.');
  assert.equal(emojiReturnFocus.openEmojiWindows,0,
    'The chat-linked Emoji Studio must close and stop intercepting the chat after selection.');
  assert.equal(await secondChatShell.locator('[data-pending-emoji] img').count(),2,
    'A selected personal-photo emoji must show both portraits in the pending chat preview.');
  assert.equal(await secondChatShell.locator('[data-pending-emoji] [data-emoji-thought]').count(),1,
    'The selected thought bubble must remain visible in the pending chat sticker preview.');
  assert.match(await secondChatShell.locator('[data-pending-emoji] [data-emoji-thought]').textContent(),/Ich denke an dich/);
  await secondChatShell.locator('[data-chat-input]').fill('Ich denke an dich 💙');
  await secondChatShell.locator('[data-action="send-chat"]').click();
  const sentEmojiMessage=secondChatShell.locator('.hdx-message').filter({hasText:'Ich denke an dich 💙'}).last();
  await sentEmojiMessage.locator('[data-chat-emoji]').waitFor({state:'visible',timeout:5000});
  assert.equal(await sentEmojiMessage.locator('[data-chat-emoji] img').count(),2,
    'The sent emoji message must include both selected portraits.');
  assert.equal(await sentEmojiMessage.locator('[data-chat-emoji] [data-emoji-thought]').count(),1,
    'The sent emoji message must preserve the thought bubble, not only the caption.');
  const sharedEmojiState=await page.evaluate(()=>{
    // Chat Pro now exposes decrypted state only through its in-memory API.
    // The persistent H.Store record is an opaque authenticated ciphertext envelope.
    const state=window.HalDo.ChatPro.all();
    const conversation=state.conversations.find(item=>item.title==='Chromium-Nebenfenster');
    const message=conversation.messages[conversation.messages.length-1];
    const envelope=window.HalDo.Store.get('master150_chat_pro_v1');
    return {scene:message.scene,deliveryStatus:message.deliveryStatus,text:message.text,
      storedVersion:envelope&&envelope.v,storedHasPlaintext:!!(envelope&&Object.prototype.hasOwnProperty.call(envelope,'conversations'))};
  });
  assert.equal(sharedEmojiState.scene.photoA,'portrait');
  assert.equal(sharedEmojiState.scene.photoB,'side-profile');
  assert.equal(sharedEmojiState.deliveryStatus,'local',
    'Without a real chat backend, the emoji message must remain explicitly local and not be reported as delivered.');
  assert.equal(sharedEmojiState.text,'Ich denke an dich 💙');
  assert.equal(sharedEmojiState.storedVersion,2,'Emoji message state must be stored in the encrypted v2 Chat Pro envelope.');
  assert.equal(sharedEmojiState.storedHasPlaintext,false,'The persistent chat store must not expose decrypted conversation objects.');
  pass('Emoji Pro Max verwendet zwei echte HalDo-Porträts, speichert einen portablen Sticker mit eingebetteten Fotos und übernimmt ihn mit Gedankenblase als lokale Chatnachricht.');

  // A second sequence in the reverse order catches UI controls that silently
  // reorder selected actions into the static catalog order after generation.
  const reverseEmojiRootId=await page.evaluate(()=>window.HalDo.EmojiPro.open());
  const reverseEmojiStudio=page.locator('#'+reverseEmojiRootId);
  await reverseEmojiStudio.waitFor({state:'visible',timeout:10000});
  if(await reverseEmojiStudio.locator('[data-emoji-vault-form]').count()){
    await reverseEmojiStudio.locator('[data-vault-pass]').fill(emojiPassphrase);
    await reverseEmojiStudio.locator('[data-vault-submit]').click();
  }
  await reverseEmojiStudio.locator('[data-prompt]').waitFor({state:'visible',timeout:30000});
  await reverseEmojiStudio.locator('[data-prompt]').fill('Wir trinken Kaffee, dann laufen wir aufeinander zu und umarmen uns.');
  await reverseEmojiStudio.locator('[data-action="build"]').click();
  await reverseEmojiStudio.locator('[data-status]').filter({hasText:'Szene lokal aus deinem Text zusammengestellt'}).waitFor();
  const reverseActionOrder=await reverseEmojiStudio.locator('[data-action-select]').evaluate(select=>Array.from(select.selectedOptions).map(option=>option.value));
  assert.deepEqual(reverseActionOrder,['drink','walk','hug'],
    'The multi-select must retain the natural-language action order even when it differs from the static action list order.');
  const reverseEmojiWindowId=await reverseEmojiStudio.evaluate(node=>node.closest('.window, .win-pro, .window-pro')?.id||'');
  assert.ok(reverseEmojiWindowId,'A second Emoji Pro Max editor must be hosted in its own HalDo window.');
  await page.evaluate(id=>window.HalDo.Win.close(id),reverseEmojiWindowId);
  pass('Emoji Pro Max bewahrt auch die umgekehrte Reihenfolge Kaffee → Laufen → Umarmen im Bedienfeld.');

  // The native share prompt must be invoked directly in the user's click gesture.
  // Sticker-image creation stays a separate export action so an async canvas build
  // cannot consume transient user activation before navigator.share().
  const shareProbeRootId=await page.evaluate(()=>window.HalDo.EmojiPro.open());
  const shareProbe=page.locator('#'+shareProbeRootId);
  await shareProbe.waitFor({state:'visible',timeout:10000});
  if(await shareProbe.locator('[data-emoji-vault-form]').count()){
    await shareProbe.locator('[data-vault-pass]').fill(emojiPassphrase);
    await shareProbe.locator('[data-vault-submit]').click();
  }
  await shareProbe.locator('[data-prompt]').waitFor({state:'visible',timeout:30000});
  await page.evaluate(()=>{
    window.__haldoShareProbe={calls:0,fetches:0,payload:null};
    window.__haldoShareProbeOriginalFetch=window.fetch;
    window.fetch=function(){
      window.__haldoShareProbe.fetches++;
      return window.__haldoShareProbeOriginalFetch.apply(this,arguments);
    };
    Object.defineProperty(navigator,'share',{
      configurable:true,
      value:function(payload){
        window.__haldoShareProbe.calls++;
        window.__haldoShareProbe.payload=payload;
        return Promise.resolve();
      }
    });
  });
  await shareProbe.locator('[data-action="share"]').click();
  await shareProbe.locator('[data-status]').filter({hasText:'PNG-Sticker kannst du separat exportieren'}).waitFor();
  const nativeShareProbe=await page.evaluate(()=>{
    const result=window.__haldoShareProbe;
    window.fetch=window.__haldoShareProbeOriginalFetch;
    delete window.__haldoShareProbeOriginalFetch;
    delete window.__haldoShareProbe;
    delete navigator.share;
    return result;
  });
  assert.equal(nativeShareProbe.calls,1,'The native share chooser must be called exactly once from the button gesture.');
  assert.equal(nativeShareProbe.fetches,0,'The share action must not await photo/PNG fetching before calling navigator.share.');
  assert.ok(nativeShareProbe.payload&&nativeShareProbe.payload.text,'The native share action must contain the selected scene description.');
  assert.equal(nativeShareProbe.payload.files,undefined,'PNG export remains a separate explicit action rather than an asynchronous file-share attempt.');
  const shareProbeWindowId=await shareProbe.evaluate(node=>node.closest('.window, .win-pro, .window-pro')?.id||'');
  await page.evaluate(id=>window.HalDo.Win.close(id),shareProbeWindowId);
  pass('Das native Teilen-Menü wird direkt im Klick geöffnet; PNG bleibt ein separater Sticker-Export.');

  const emojiWindowId=await emojiStudio.evaluate(node=>node.closest('.window, .win-pro, .window-pro')?.id||'');
  assert.ok(emojiWindowId,'Emoji Pro Max must be hosted in its own HalDo window.');
  await page.evaluate(id=>window.HalDo.Win.close(id),emojiWindowId);
  await page.waitForTimeout(120);

  await page.setViewportSize({width:900,height:1000});
  await settleWindowAnimations(chatProWindow);
  const tabletChatLayout=await chatProShell.evaluate(node=>{
    const rect=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom};};
    return {nav:rect('[data-chat-area="navigation"]'),center:rect('[data-chat-area="conversation"]'),context:rect('[data-chat-area="context"]')};
  });
  assert.ok(tabletChatLayout.nav.width>=120&&tabletChatLayout.center.width>=300&&tabletChatLayout.context.width>=130,
    'At a 900px viewport, Chat Pro must keep compact but usable left/right rails and at least 300px for the central conversation: '+JSON.stringify(tabletChatLayout));
  assert.ok(tabletChatLayout.nav.right<=tabletChatLayout.center.left+2&&tabletChatLayout.center.right<=tabletChatLayout.context.left+2,
    'At a 900px viewport, context must remain on the right rather than becoming a bottom row: '+JSON.stringify(tabletChatLayout));
  pass('Auch bei 900 px bleiben Unterhaltungen links, der Chat in der Mitte und Datenschutz rechts.');

  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>window.innerWidth===390&&document.documentElement.clientWidth===390,null,{timeout:5000});
  /* Let the registered resize/visualViewport listeners perform their normal reflow.
     Measure the result afterward instead of waiting only for an expected geometry;
     the assertion below retains the actual bounds in its failure message. */
  await page.waitForTimeout(160);
  await settleWindowAnimations(chatProWindow);
  const mobileWindowBounds=await chatProWindow.evaluate(node=>{
    const rect=node.getBoundingClientRect();
    const layer=document.getElementById('winLayer').getBoundingClientRect();
    return {
      left:Math.round(rect.left),right:Math.round(rect.right),width:Math.round(rect.width),
      viewport:document.documentElement.clientWidth,innerWidth:window.innerWidth,
      rail:node.dataset.haldoWindowRail||null,layerLeft:Math.round(layer.left),layerWidth:Math.round(layer.width),
      inlineLeft:node.style.left,inlineWidth:node.style.width
    };
  });
  assert.equal(mobileWindowBounds.left,0,'A rail-equipped phone window must reflow to the left viewport edge after resize: '+JSON.stringify(mobileWindowBounds));
  assert.ok(mobileWindowBounds.right<=mobileWindowBounds.viewport+1&&mobileWindowBounds.width>=mobileWindowBounds.viewport-1,
    'The phone window must use the full viewport without horizontal clipping: '+JSON.stringify(mobileWindowBounds));
  const mobileRail=await chatProWindow.evaluate(node=>{const header=node.querySelector('.win-header-pro');const body=node.querySelector('.win-body-pro');const controls=header.querySelector('.win-controls');
    return {headerHeight:Math.round(header.getBoundingClientRect().height),bodyWidth:Math.round(body.getBoundingClientRect().width),
      controlsWidth:Math.round(controls.getBoundingClientRect().width),titleWritingMode:getComputedStyle(header.querySelector('.win-title-pro')).writingMode};});
  assert.ok(mobileRail.headerHeight<=56,'Phone window controls must stay compact on top: '+JSON.stringify(mobileRail));
  assert.ok(mobileRail.bodyWidth>=380,'The phone workspace must retain the full available width: '+JSON.stringify(mobileRail));
  assert.ok(mobileRail.controlsWidth<220,'Control buttons must not become a wide side rail: '+JSON.stringify(mobileRail));
  assert.equal(mobileRail.titleWritingMode,'horizontal-tb');
  const mobileChatLayout=await chatProShell.evaluate(node=>{
    const rect=selector=>{
      const r=node.querySelector(selector).getBoundingClientRect();
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
    };
    return {
      nav:rect('[data-chat-area="navigation"]'),
      center:rect('[data-chat-area="conversation"]'),
      context:rect('[data-chat-area="context"]'),
      viewport:document.documentElement.clientWidth
    };
  });
  assert.ok(mobileChatLayout.nav.width>=300&&mobileChatLayout.center.width>=300&&mobileChatLayout.context.width>=300,
    'Mobile Chat Pro zones must use the full width remaining beside the compact side rail, not compress into three columns: '+JSON.stringify(mobileChatLayout));
  assert.ok(mobileChatLayout.nav.bottom<=mobileChatLayout.center.top+3,
    'On mobile, chat navigation must stack before the conversation: '+JSON.stringify(mobileChatLayout));
  assert.ok(mobileChatLayout.center.bottom<=mobileChatLayout.context.top+3,
    'On mobile, the privacy/context rail must stack after the conversation: '+JSON.stringify(mobileChatLayout));
  pass('Bei 390 px stapeln sich Navigation, Nachrichten und Datenschutzleiste ohne horizontale Quetschung.');

  // Narrow-phone coverage catches iPhone SE-sized viewports as well as common Android widths.
  for (const width of [360,320]) {
    await page.setViewportSize({width,height:844});
    await page.waitForTimeout(100);
    const compact=await chatProWindow.evaluate(node=>{
      const r=node.getBoundingClientRect();
      const h=node.querySelector('.win-header-pro').getBoundingClientRect();
      const c=node.querySelector('.win-controls').getBoundingClientRect();
      return {viewport:document.documentElement.clientWidth,left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),
        headerHeight:Math.round(h.height),controlsRight:Math.round(c.right),controlsLeft:Math.round(c.left),
        horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth};
    });
    assert.equal(compact.left,0,'Phone window must remain flush to the left edge at '+width+'px: '+JSON.stringify(compact));
    assert.ok(compact.right<=width+1&&compact.width>=width-1,'Phone window must not be clipped at '+width+'px: '+JSON.stringify(compact));
    assert.ok(compact.headerHeight<=56,'Top controls must stay compact at '+width+'px: '+JSON.stringify(compact));
    assert.equal(compact.horizontalOverflow,false,'The document must not gain horizontal scroll at '+width+'px: '+JSON.stringify(compact));
  }
  pass('Die gemeinsame Fensterleiste bleibt bei 320, 360 und 390 px innerhalb der Gerätebreite.');

  // A separate real touch-enabled Chromium context verifies the mobile resize path.
  const touchContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const touchPage=await touchContext.newPage();
  const touchErrors=[];
  touchPage.on('pageerror',error=>touchErrors.push(error.message));
  await touchPage.addInitScript(()=>{
    localStorage.setItem('haldo_personal_photo_v1','side-profile');
    localStorage.setItem('haldo_welcome_persona','ai');
    localStorage.removeItem('haldo_welcome_persona_photos_v1');
  });
  await touchPage.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await dismissWelcome(touchPage,'side-profile');
  await touchPage.waitForFunction(()=>!!(window.HalDo&&window.HalDo.Experience&&window.HalDo.Win),null,{timeout:30000});
  const touchWindowId=await touchPage.evaluate(()=>window.HalDo.Win.open('Touch Resize Fixture','<div>Touch resize fixture</div>',{w:360,h:420}));
  const touchWindow=touchPage.locator('#'+touchWindowId);
  await touchWindow.waitFor({state:'visible'});
  await settleWindowAnimations(touchWindow);
  const touchHeightBefore=await touchWindow.evaluate(node=>node.getBoundingClientRect().height);
  const touchHandle=touchWindow.locator('.rs-se');
  await touchHandle.evaluate(handle=>{
    const point={clientX:350,clientY:650};
    const start=new Event('touchstart',{bubbles:true,cancelable:true});
    Object.defineProperty(start,'touches',{value:[point]});
    handle.dispatchEvent(start);
    const move=new Event('touchmove',{bubbles:true,cancelable:true});
    Object.defineProperty(move,'touches',{value:[{clientX:350,clientY:675}]});
    document.dispatchEvent(move);
    const end=new Event('touchend',{bubbles:true,cancelable:true});
    Object.defineProperty(end,'touches',{value:[]});
    document.dispatchEvent(end);
  });
  const touchHeightAfter=await touchWindow.evaluate(node=>node.getBoundingClientRect().height);
  assert.ok(touchHeightAfter>touchHeightBefore,'Touch resize must change the actual window height: '+JSON.stringify({touchHeightBefore,touchHeightAfter}));
  assert.deepEqual(touchErrors,[],'Touch resizing must not introduce page errors.');
  await touchContext.close();
  pass('Touch-fähiger Chromium kann ein Fenster mit dem Eckgriff tatsächlich in der Größe verändern.');

  // A conversation deletion must remove only the selected chat and update every open window.
  await page.setViewportSize({width:1440,height:1000});
  await settleWindowAnimations(chatProWindow);
  // The second pop-out overlaps the original window. Use the existing native
  // window menu to bring the original chat to the front before clicking delete.
  await chatProWindow.locator('[data-hde-window-menu-button]').evaluate(button=>button.click());
  const originalChatWindowMenu=chatProWindow.locator('[data-hde-window-menu-panel]');
  await originalChatWindowMenu.waitFor({state:'visible',timeout:5000});
  await page.waitForFunction(({frontId,backId})=>{
    const front=document.getElementById(frontId),back=document.getElementById(backId);
    if(!front||!back)return false;
    return Number.parseInt(getComputedStyle(front).zIndex,10)>Number.parseInt(getComputedStyle(back).zIndex,10);
  },{frontId:chatProWindowId,backId:secondChatWindowId},{timeout:5000});
  await originalChatWindowMenu.locator('[data-hde-app-menu-item]').filter({hasText:'Fenster nach vorn holen'}).click();
  await originalChatWindowMenu.waitFor({state:'hidden',timeout:5000});
  await page.waitForFunction(({frontId,backId})=>{
    const front=document.getElementById(frontId),back=document.getElementById(backId);
    if(!front||!back)return false;
    return Number.parseInt(getComputedStyle(front).zIndex,10)>Number.parseInt(getComputedStyle(back).zIndex,10);
  },{frontId:chatProWindowId,backId:secondChatWindowId},{timeout:5000});

  const deleteConversationDialogPromise=page.waitForEvent('dialog');
  const deleteConversationClick=chatProShell.locator('[data-delete-conversation="'+secondConversation.id+'"]').click();
  const deleteConversationDialog=await deleteConversationDialogPromise;
  assert.equal(deleteConversationDialog.type(),'confirm');
  await deleteConversationDialog.accept();
  await deleteConversationClick;
  const afterConversationDelete=await page.evaluate(()=>{
    const state=window.HalDo.ChatPro.all();
    return {titles:state.conversations.map(item=>item.title),aiConsent:state.aiConsent};
  });
  assert.deepEqual(afterConversationDelete.titles,['Chromium-Testchat'],
    'Deleting one conversation must preserve the other local conversation.');
  assert.equal(afterConversationDelete.aiConsent,true,
    'Deleting one conversation must not silently change the separate AI-consent setting.');
  assert.equal(await secondChatWindow.count(),1,
    'The second Chat Pro window must remain open while the cross-window deletion is verified.');
  await secondChatShell.locator('[data-open-chat="'+secondConversation.id+'"]').waitFor({state:'detached',timeout:5000});

  // A failed remove operation must preserve all remaining local chat data.
  const beforeFailedClear=await page.evaluate(()=>window.HalDo.ChatPro.all());
  await page.evaluate(()=>{
    window.__haldoChatOriginalStoreRemove=window.HalDo.Store.remove.bind(window.HalDo.Store);
    window.HalDo.Store.remove=function(key){
      if(key==='master150_chat_pro_v1')return false;
      return window.__haldoChatOriginalStoreRemove(key);
    };
  });
  const failedClearDialogPromise=page.waitForEvent('dialog');
  const failedClearClick=chatProShell.locator('[data-action="clear-local-chat"]').click();
  const failedClearDialog=await failedClearDialogPromise;
  assert.equal(failedClearDialog.type(),'confirm');
  await failedClearDialog.accept();
  await failedClearClick;
  assert.deepEqual(await page.evaluate(()=>window.HalDo.ChatPro.all()),beforeFailedClear,
    'A failed local-data removal must preserve the previous conversations and consent.');
  await page.evaluate(()=>{
    if(window.__haldoChatOriginalStoreRemove)window.HalDo.Store.remove=window.__haldoChatOriginalStoreRemove;
    delete window.__haldoChatOriginalStoreRemove;
  });

  // Confirmed clear removes only this browser's Chat Pro record; it does not erase
  // the separate Emoji scene library or promise deletion of server/exported copies.
  const emojiLibraryBeforeClear=await page.evaluate(()=>localStorage.getItem('haldo_emoji_scenes_v1'));
  const clearDialogPromise=page.waitForEvent('dialog');
  const clearClick=chatProShell.locator('[data-action="clear-local-chat"]').click();
  const clearDialog=await clearDialogPromise;
  assert.equal(clearDialog.type(),'confirm');
  await clearDialog.accept();
  await clearClick;
  const clearedChatState=await page.evaluate(()=>({
    state:window.HalDo.ChatPro.all(),
    storedRecord:localStorage.getItem('haldo_master150_chat_pro_v1'),
    emojiScenes:localStorage.getItem('haldo_emoji_scenes_v1')
  }));
  assert.deepEqual(clearedChatState.state,{conversations:[],aiConsent:false});
  assert.equal(clearedChatState.storedRecord,null,
    'The Chat Pro localStorage record must be removed after confirmed deletion.');
  assert.equal(clearedChatState.emojiScenes,emojiLibraryBeforeClear,
    'Chat Pro clear must not delete the separate Emoji scene library.');
  await chatProShell.locator('[data-chat-vault-gate]').waitFor({state:'visible',timeout:5000});
  await secondChatShell.locator('[data-chat-vault-gate]').waitFor({state:'visible',timeout:5000});

  // A legacy plaintext v1 record is migrated only after the user confirms a new passphrase.
  const migrationContext=await browser.newContext({viewport:{width:1440,height:1000}});
  const migrationPage=await migrationContext.newPage();
  const migrationErrors=[];
  migrationPage.on('pageerror',error=>migrationErrors.push(error.message));
  await migrationPage.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await dismissWelcome(migrationPage);
  await migrationPage.waitForFunction(()=>!!(window.HalDo&&window.HalDo.ChatPro),null,{timeout:30000});
  await migrationPage.evaluate(()=>{
    window.HalDo.Store.set('master150_chat_pro_v1',{
      conversations:[{id:'legacy-conversation',title:'Alter Testchat',type:'direct',createdAt:1700000000000,
        messages:[{id:'legacy-message',text:'Legacy-Testnachricht muss verschlüsselt werden.',author:'Du',mine:true,at:1700000000000,deliveryStatus:'local'}]}],
      aiConsent:false
    });
  });
  const migrationWindowId=await migrationPage.evaluate(()=>window.HalDo.ChatPro.open());
  const migrationShell=migrationPage.locator('#'+migrationWindowId+' .hdx-chat-shell');
  await migrationShell.locator('[data-chat-vault-gate]').waitFor({state:'visible',timeout:10000});
  assert.equal(await migrationShell.locator('[data-chat-vault-gate]').getAttribute('data-chat-vault-mode'),'migrate');
  await migrationShell.locator('[data-chat-vault-pass]').fill('HalDo-Migration-Passphrase!');
  await migrationShell.locator('[data-chat-vault-confirm]').fill('HalDo-Migration-Passphrase!');
  await migrationShell.locator('[data-action="migrate-chat-vault"]').click();
  await migrationShell.locator('[data-chat-input]').waitFor({state:'visible',timeout:15000});
  await migrationShell.getByText('Legacy-Testnachricht muss verschlüsselt werden.',{exact:true}).waitFor({state:'visible',timeout:5000});
  const migratedEnvelope=await migrationPage.evaluate(()=>{
    const raw=JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null');
    return {v:raw&&raw.v,algorithm:raw&&raw.algorithm,hasPlaintext:JSON.stringify(raw).includes('Legacy-Testnachricht muss verschlüsselt werden.')};
  });
  assert.deepEqual(migratedEnvelope,{v:2,algorithm:'AES-GCM-256',hasPlaintext:false},
    'Legacy plaintext data must be replaced only by the verified encrypted envelope.');
  assert.deepEqual(migrationErrors,[],'Legacy migration must not introduce uncaught browser errors.');

  const secondMigrationWindowId=await migrationPage.evaluate(()=>window.HalDo.ChatPro.open());
  const secondMigrationShell=migrationPage.locator('#'+secondMigrationWindowId+' .hdx-chat-shell');
  await secondMigrationShell.locator('[data-chat-area="navigation"]').waitFor({state:'visible',timeout:10000});
  assert.equal(await migrationPage.evaluate(()=>window.HalDo.ChatPro.all().conversations.length),1,
    'Opening a second Chat Pro window must reuse the unlocked shared vault.');
  await migrationPage.evaluate(id=>window.HalDo.Win.close(id),migrationWindowId);
  await migrationPage.waitForFunction(()=>window.HalDo.ChatPro.all().conversations.length===1,null,{timeout:5000});
  assert.equal(await secondMigrationShell.locator('[data-chat-area="navigation"]').isVisible(),true,
    'Closing one of two Chat Pro windows must not lock the vault while the other remains open.');

  const migratedCipherBeforeLastClose=await migrationPage.evaluate(()=>{
    const raw=JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null');
    return {v:raw&&raw.v,cipher:raw&&raw.cipher};
  });
  await migrationPage.evaluate(id=>window.HalDo.Win.close(id),secondMigrationWindowId);
  await migrationPage.waitForFunction(()=>window.HalDo.ChatPro.all().conversations.length===0,null,{timeout:5000});
  assert.equal(await migrationPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')).v),2,
    'Closing the final Chat Pro window must preserve the encrypted vault in localStorage.');
  const reopenedMigrationWindowId=await migrationPage.evaluate(()=>window.HalDo.ChatPro.open());
  const reopenedMigrationShell=migrationPage.locator('#'+reopenedMigrationWindowId+' .hdx-chat-shell');
  await reopenedMigrationShell.locator('[data-chat-vault-gate]').waitFor({state:'visible',timeout:10000});
  assert.equal(await reopenedMigrationShell.locator('[data-chat-vault-gate]').getAttribute('data-chat-vault-mode'),'unlock',
    'Reopening Chat Pro after the last window closed must require the vault passphrase.');
  await reopenedMigrationShell.locator('[data-chat-vault-pass]').fill('HalDo-Migration-Passphrase!');
  await reopenedMigrationShell.locator('[data-action="unlock-chat-vault"]').click();
  await reopenedMigrationShell.locator('[data-chat-input]').waitFor({state:'visible',timeout:15000});
  await reopenedMigrationShell.getByText('Legacy-Testnachricht muss verschlüsselt werden.',{exact:true}).waitFor({state:'visible',timeout:5000});
  const migratedCipherAfterReopen=await migrationPage.evaluate(()=>{
    const raw=JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null');
    return {v:raw&&raw.v,cipher:raw&&raw.cipher};
  });
  assert.deepEqual(migratedCipherAfterReopen,migratedCipherBeforeLastClose,
    'Last-window lock and re-open must not rewrite or damage the encrypted vault.');
  assert.deepEqual(migrationErrors,[],'Last-window lock and re-open must not introduce uncaught browser errors.');
  await migrationContext.close();

  // Existing v2 envelopes created by the original 210k work factor stay unlockable.
  const legacyKdfContext=await browser.newContext({viewport:{width:1440,height:1000}});
  const legacyKdfPage=await legacyKdfContext.newPage();
  const legacyKdfErrors=[];
  legacyKdfPage.on('pageerror',error=>legacyKdfErrors.push(error.message));
  await legacyKdfPage.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await dismissWelcome(legacyKdfPage);
  await legacyKdfPage.waitForFunction(()=>!!(window.HalDo&&window.HalDo.ChatPro),null,{timeout:30000});
  const legacyKdfPassphrase='HalDo-Legacy-KDF-2026!';
  const legacyKdfEnvelopeSeed=await legacyKdfPage.evaluate(async passphrase=>{
    const encoder=new TextEncoder();
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const base=await crypto.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},base,
      {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const state={conversations:[{id:'legacy-kdf-conversation',title:'Altes 210k-Testarchiv',type:'direct',
      createdAt:1700000000000,messages:[{id:'legacy-kdf-message',text:'Bestehender 210000er Chat-Tresor bleibt lesbar.',
      author:'Du',mine:true,at:1700000000000,deliveryStatus:'local'}]}],aiConsent:false};
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(state)));
    const b64=bytes=>btoa(Array.from(bytes,value=>String.fromCharCode(value)).join(''));
    return {v:2,algorithm:'AES-GCM-256',kdf:'PBKDF2-SHA-256',iterations:210000,
      salt:b64(salt),iv:b64(iv),cipher:b64(new Uint8Array(cipher)),updatedAt:new Date().toISOString()};
  },legacyKdfPassphrase);
  // Unsupported work factors are rejected before PBKDF2 runs, preventing a
  // modified local envelope from forcing an attacker-controlled iteration cost.
  const unsupportedKdfEnvelope={...legacyKdfEnvelopeSeed,iterations:999999999};
  assert.equal(await legacyKdfPage.evaluate(envelope=>window.HalDo.Store.set('master150_chat_pro_v1',envelope)===true,unsupportedKdfEnvelope),true);
  const legacyKdfWindowId=await legacyKdfPage.evaluate(()=>window.HalDo.ChatPro.open());
  const legacyKdfShell=legacyKdfPage.locator('#'+legacyKdfWindowId+' .hdx-chat-shell');
  await dismissWelcome(legacyKdfPage);
  await legacyKdfShell.locator('[data-chat-vault-gate]').waitFor({state:'visible',timeout:10000});
  await legacyKdfShell.locator('[data-chat-vault-pass]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-action="unlock-chat-vault"]').click();
  await legacyKdfShell.locator('[data-chat-vault-error]').filter({hasText:'Passphrase falsch'}).waitFor({state:'visible',timeout:10000});
  assert.equal(await legacyKdfPage.evaluate(()=>window.HalDo.ChatPro.all().conversations.length),0,
    'Unsupported iteration counts must not expose encrypted private state.');
  assert.equal(await legacyKdfPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')).iterations),999999999,
    'The invalid envelope must not be rewritten or silently normalized.');
  assert.equal(await legacyKdfPage.evaluate(envelope=>window.HalDo.Store.set('master150_chat_pro_v1',envelope)===true,legacyKdfEnvelopeSeed),true);

  await legacyKdfShell.locator('[data-chat-vault-pass]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-action="unlock-chat-vault"]').click();
  await legacyKdfShell.locator('[data-chat-input]').waitFor({state:'visible',timeout:15000});
  await legacyKdfShell.getByText('Bestehender 210000er Chat-Tresor bleibt lesbar.',{exact:true}).waitFor({state:'visible',timeout:5000});
  await legacyKdfShell.locator('[data-chat-input]').fill('Neue Nachricht im alten 210k-Tresor.');
  await legacyKdfShell.locator('[data-action="send-chat"]').click();
  await legacyKdfShell.getByText('Neue Nachricht im alten 210k-Tresor.',{exact:true}).waitFor({state:'visible',timeout:5000});
  const legacyKdfEnvelope=await legacyKdfPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null'));
  assert.equal(legacyKdfEnvelope.v,2);
  assert.equal(legacyKdfEnvelope.iterations,210000,
    'Unlocking and updating a legacy v2 archive must retain its true derivation factor until an explicit re-key is implemented.');
  assert.equal(JSON.stringify(legacyKdfEnvelope).includes('Bestehender 210000er Chat-Tresor bleibt lesbar.'),false,
    'Legacy v2 content must remain encrypted at rest.');
  assert.equal(JSON.stringify(legacyKdfEnvelope).includes('Neue Nachricht im alten 210k-Tresor.'),false,
    'New writes to a legacy v2 archive must remain encrypted and not mislabel the derivation factor.');
  assert.deepEqual(legacyKdfErrors,[],'Legacy v2 PBKDF2 compatibility must not introduce browser errors.');

  // A 210k v2 archive can be explicitly re-keyed to 600k after a verified
  // current passphrase and two matching new-passphrase inputs.
  const legacyEnvelopeBeforeRekey=await legacyKdfPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null'));
  const upgradedPassphrase='HalDo-New-KDF-2026!';
  assert.equal(legacyEnvelopeBeforeRekey.iterations,210000);
  await legacyKdfShell.locator('[data-action="begin-chat-vault-rekey"]').click();
  await legacyKdfShell.locator('[data-chat-rekey-current]').fill('Wrong-Rekey-Passphrase!');
  await legacyKdfShell.locator('[data-chat-rekey-new]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-chat-rekey-confirm]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-action="confirm-chat-vault-rekey"]').click();
  await legacyKdfShell.locator('[data-chat-rekey-error]').filter({hasText:'Bisherige Passphrase falsch'}).waitFor({state:'visible',timeout:15000});
  assert.deepEqual(await legacyKdfPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null')),legacyEnvelopeBeforeRekey,
    'A wrong current passphrase must not change any byte of the old 210k envelope.');

  // A failed storage write also preserves the previous encrypted envelope.
  await legacyKdfPage.evaluate(()=>{
    window.__haldoOriginalChatStoreSet=window.HalDo.Store.set.bind(window.HalDo.Store);
    window.HalDo.Store.set=function(key,value){
      if(key==='master150_chat_pro_v1')return false;
      return window.__haldoOriginalChatStoreSet(key,value);
    };
  });
  await legacyKdfShell.locator('[data-chat-rekey-current]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-chat-rekey-new]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-chat-rekey-confirm]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-action="confirm-chat-vault-rekey"]').click();
  await legacyKdfShell.locator('[data-chat-rekey-error]').filter({hasText:'konnte nicht bestätigt gespeichert werden'}).waitFor({state:'visible',timeout:15000});
  assert.deepEqual(await legacyKdfPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null')),legacyEnvelopeBeforeRekey,
    'A failed encrypted-envelope write must preserve the complete old 210k vault.');
  await legacyKdfPage.evaluate(()=>{
    if(window.__haldoOriginalChatStoreSet)window.HalDo.Store.set=window.__haldoOriginalChatStoreSet;
    delete window.__haldoOriginalChatStoreSet;
  });

  // Successful re-key uses new random salt/IV, updates the actual KDF metadata
  // and keeps every conversation/message available after a fresh lock/unlock.
  await legacyKdfShell.locator('[data-chat-rekey-current]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-chat-rekey-new]').fill(upgradedPassphrase);
  await legacyKdfShell.locator('[data-chat-rekey-confirm]').fill(upgradedPassphrase);
  await legacyKdfShell.locator('[data-action="confirm-chat-vault-rekey"]').click();
  await legacyKdfShell.locator('[data-chat-rekey-panel]').waitFor({state:'detached',timeout:30000});
  const upgradedKdfEnvelope=await legacyKdfPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null'));
  assert.equal(upgradedKdfEnvelope.v,2);
  assert.equal(upgradedKdfEnvelope.iterations,600000,
    'An explicit legacy re-key must produce a truthful 600k envelope.');
  assert.notEqual(upgradedKdfEnvelope.salt,legacyEnvelopeBeforeRekey.salt,
    'A re-key must use a fresh random salt.');
  assert.notEqual(upgradedKdfEnvelope.iv,legacyEnvelopeBeforeRekey.iv,
    'A re-key must use a fresh random IV.');
  assert.notEqual(upgradedKdfEnvelope.cipher,legacyEnvelopeBeforeRekey.cipher,
    'A re-key must produce a fresh authenticated ciphertext.');
  assert.equal(JSON.stringify(upgradedKdfEnvelope).includes('Bestehender 210000er Chat-Tresor bleibt lesbar.'),false);
  assert.equal(JSON.stringify(upgradedKdfEnvelope).includes('Neue Nachricht im alten 210k-Tresor.'),false);
  await legacyKdfShell.locator('[data-action="lock-chat-vault"]').click();
  await legacyKdfShell.locator('[data-chat-vault-mode="unlock"]').waitFor({state:'visible',timeout:5000});
  // The old passphrase must no longer unlock a completed passphrase rotation.
  await legacyKdfShell.locator('[data-chat-vault-pass]').fill(legacyKdfPassphrase);
  await legacyKdfShell.locator('[data-action="unlock-chat-vault"]').click();
  await legacyKdfShell.locator('[data-chat-vault-error]').filter({hasText:'Passphrase falsch'}).waitFor({state:'visible',timeout:15000});
  assert.equal(await legacyKdfPage.evaluate(()=>window.HalDo.ChatPro.all().conversations.length),0,
    'The old passphrase must no longer unlock after a successful re-key to a new passphrase.');
  assert.deepEqual(await legacyKdfPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_master150_chat_pro_v1')||'null')),upgradedKdfEnvelope,
    'A rejected old passphrase must leave the new 600k envelope unchanged.');
  await legacyKdfShell.locator('[data-chat-vault-pass]').fill(upgradedPassphrase);
  await legacyKdfShell.locator('[data-action="unlock-chat-vault"]').click();
  await legacyKdfShell.locator('[data-chat-input]').waitFor({state:'visible',timeout:15000});
  await legacyKdfShell.getByText('Bestehender 210000er Chat-Tresor bleibt lesbar.',{exact:true}).waitFor({state:'visible',timeout:5000});
  await legacyKdfShell.getByText('Neue Nachricht im alten 210k-Tresor.',{exact:true}).waitFor({state:'visible',timeout:5000});
  assert.deepEqual(legacyKdfErrors,[],'Re-key, lock and fresh unlock must not introduce browser errors.');
  await legacyKdfContext.close();

  // Closing the final Chat Pro window while PBKDF2 is pending must invalidate
  // setup/migration/unlock; no key may be left resident and no half-finished
  // migration may overwrite the existing local record.
  const vaultCancellationContext=await browser.newContext({viewport:{width:1440,height:1000}});
  const vaultCancellationPage=await vaultCancellationContext.newPage();
  const vaultCancellationErrors=[];
  vaultCancellationPage.on('pageerror',error=>vaultCancellationErrors.push(error.message));
  await vaultCancellationPage.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await dismissWelcome(vaultCancellationPage);
  await vaultCancellationPage.waitForFunction(()=>!!(window.HalDo&&window.HalDo.ChatPro),null,{timeout:30000});

  const delayNextVaultKdf=async()=>{
    await vaultCancellationPage.evaluate(()=>{
      const subtle=window.crypto.subtle;
      const original=subtle.deriveKey.bind(subtle);
      let releaseGate;
      let pendingPromise=null;
      const gate=new Promise(resolve=>{releaseGate=resolve;});
      window.__haldoVaultKdfPending=false;
      window.__haldoRestoreVaultKdf=()=>{
        Object.defineProperty(subtle,'deriveKey',{configurable:true,writable:true,value:original});
        releaseGate();
        return pendingPromise?pendingPromise.catch(()=>{}):Promise.resolve();
      };
      Object.defineProperty(subtle,'deriveKey',{
        configurable:true,writable:true,
        value:function(){
          const args=arguments;
          window.__haldoVaultKdfPending=true;
          pendingPromise=gate.then(()=>original.apply(subtle,args));
          return pendingPromise;
        }
      });
    });
  };
  const waitForVaultKdf=()=>vaultCancellationPage.waitForFunction(()=>window.__haldoVaultKdfPending===true,null,{timeout:5000});
  const restoreVaultKdf=()=>vaultCancellationPage.evaluate(async()=>{
    if(window.__haldoRestoreVaultKdf)await window.__haldoRestoreVaultKdf();
  });

  // New-tresor creation: the final close must prevent a post-close envelope write.
  const cancelledCreateWindowId=await vaultCancellationPage.evaluate(()=>window.HalDo.ChatPro.open());
  const cancelledCreateShell=vaultCancellationPage.locator('#'+cancelledCreateWindowId+' .hdx-chat-shell');
  await cancelledCreateShell.locator('[data-chat-vault-mode="setup"]').waitFor({state:'visible',timeout:10000});
  await delayNextVaultKdf();
  await cancelledCreateShell.locator('[data-chat-vault-pass]').fill('HalDo-Cancelled-Create-Passphrase!');
  await cancelledCreateShell.locator('[data-chat-vault-confirm]').fill('HalDo-Cancelled-Create-Passphrase!');
  await cancelledCreateShell.locator('[data-action="create-chat-vault"]').click();
  await waitForVaultKdf();
  await vaultCancellationPage.evaluate(id=>window.HalDo.Win.close(id),cancelledCreateWindowId);
  await vaultCancellationPage.waitForFunction(()=>!document.querySelector('.hdx-chat-shell'),null,{timeout:5000});
  await restoreVaultKdf();
  await vaultCancellationPage.waitForTimeout(50);
  assert.equal(await vaultCancellationPage.evaluate(()=>localStorage.getItem('haldo_master150_chat_pro_v1')),null,
    'Closing the final window during new-vault PBKDF2 must cancel the write.');
  assert.equal(await vaultCancellationPage.evaluate(()=>window.HalDo.ChatPro.all().conversations.length),0,
    'A cancelled create must not leave decrypted state accessible without a Chat Pro window.');

  // Legacy migration: closing during PBKDF2 leaves the original v1 plaintext
  // record byte-for-byte unchanged for a later explicit migration attempt.
  const legacyPlainRecord={
    conversations:[{id:'cancelled-migration',title:'Migration bleibt erhalten',type:'direct',
      createdAt:1700000000000,messages:[{id:'cancelled-migration-message',
      text:'Dieser Altbestand darf bei geschlossenem Fenster nicht überschrieben werden.',
      author:'Du',mine:true,at:1700000000000,deliveryStatus:'local'}]}],
    aiConsent:false
  };
  const legacyPlainSerialized=JSON.stringify(legacyPlainRecord);
  await vaultCancellationPage.evaluate(value=>localStorage.setItem('haldo_master150_chat_pro_v1',value),legacyPlainSerialized);
  const cancelledMigrationWindowId=await vaultCancellationPage.evaluate(()=>window.HalDo.ChatPro.open());
  const cancelledMigrationShell=vaultCancellationPage.locator('#'+cancelledMigrationWindowId+' .hdx-chat-shell');
  await cancelledMigrationShell.locator('[data-chat-vault-mode="migrate"]').waitFor({state:'visible',timeout:10000});
  await delayNextVaultKdf();
  await cancelledMigrationShell.locator('[data-chat-vault-pass]').fill('HalDo-Cancelled-Migration-Passphrase!');
  await cancelledMigrationShell.locator('[data-chat-vault-confirm]').fill('HalDo-Cancelled-Migration-Passphrase!');
  await cancelledMigrationShell.locator('[data-action="migrate-chat-vault"]').click();
  await waitForVaultKdf();
  await vaultCancellationPage.evaluate(id=>window.HalDo.Win.close(id),cancelledMigrationWindowId);
  await vaultCancellationPage.waitForFunction(()=>!document.querySelector('.hdx-chat-shell'),null,{timeout:5000});
  await restoreVaultKdf();
  await vaultCancellationPage.waitForTimeout(50);
  assert.equal(await vaultCancellationPage.evaluate(()=>localStorage.getItem('haldo_master150_chat_pro_v1')),legacyPlainSerialized,
    'Closing the final window during legacy migration must preserve the complete original record.');

  // Existing encrypted unlock: closing the last window during PBKDF2 must keep
  // the envelope intact and must not expose its decrypted conversations in memory.
  const cancellationUnlockPassphrase='HalDo-Cancelled-Unlock-Passphrase!';
  const unlockEnvelope=await vaultCancellationPage.evaluate(async passphrase=>{
    const encoder=new TextEncoder(),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const base=await crypto.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},base,
      {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const state={conversations:[{id:'cancelled-unlock',title:'Unlock bleibt gesperrt',type:'direct',
      createdAt:1700000000000,messages:[{id:'cancelled-unlock-message',
      text:'Dieser Inhalt darf nach dem Schließen nicht im Speicher verfügbar sein.',
      author:'Du',mine:true,at:1700000000000,deliveryStatus:'local'}]}],aiConsent:false};
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(state)));
    const b64=bytes=>btoa(Array.from(bytes,value=>String.fromCharCode(value)).join(''));
    return {v:2,algorithm:'AES-GCM-256',kdf:'PBKDF2-SHA-256',iterations:210000,
      salt:b64(salt),iv:b64(iv),cipher:b64(new Uint8Array(cipher)),updatedAt:new Date().toISOString()};
  },cancellationUnlockPassphrase);
  const unlockEnvelopeSerialized=JSON.stringify(unlockEnvelope);
  await vaultCancellationPage.evaluate(value=>localStorage.setItem('haldo_master150_chat_pro_v1',value),unlockEnvelopeSerialized);
  const cancelledUnlockWindowId=await vaultCancellationPage.evaluate(()=>window.HalDo.ChatPro.open());
  const cancelledUnlockShell=vaultCancellationPage.locator('#'+cancelledUnlockWindowId+' .hdx-chat-shell');
  await cancelledUnlockShell.locator('[data-chat-vault-mode="unlock"]').waitFor({state:'visible',timeout:10000});
  await delayNextVaultKdf();
  await cancelledUnlockShell.locator('[data-chat-vault-pass]').fill(cancellationUnlockPassphrase);
  await cancelledUnlockShell.locator('[data-action="unlock-chat-vault"]').click();
  await waitForVaultKdf();
  await vaultCancellationPage.evaluate(id=>window.HalDo.Win.close(id),cancelledUnlockWindowId);
  await vaultCancellationPage.waitForFunction(()=>!document.querySelector('.hdx-chat-shell'),null,{timeout:5000});
  await restoreVaultKdf();
  await vaultCancellationPage.waitForTimeout(50);
  assert.equal(await vaultCancellationPage.evaluate(()=>window.HalDo.ChatPro.all().conversations.length),0,
    'A cancelled unlock must not leave decrypted private state in the public Chat Pro API.');
  assert.equal(await vaultCancellationPage.evaluate(()=>localStorage.getItem('haldo_master150_chat_pro_v1')),unlockEnvelopeSerialized,
    'A cancelled unlock must not rewrite the existing encrypted envelope.');
  assert.deepEqual(vaultCancellationErrors,[],'Closing a pending vault operation must not cause uncaught browser errors.');
  await vaultCancellationContext.close();

  pass('Chat Pro speichert lokale Textnachrichten, wahrt die ausdrückliche KI-Freigabe, schützt fehlgeschlagene Schreibvorgänge und unterstützt bestätigtes Löschen mit Fehler-Rollback; lokaler PBKDF2/AES-GCM-Tresor, Sperre, falsche Passphrase, Altbestandsmigration, Auto-Sperre des letzten Fensters und Abbruch laufender Tresoroperationen nach letztem Fensterschluss sind zusätzlich geprüft; Dateiübertragung wird nicht vorgetäuscht.');

    await page.setViewportSize({width:1440,height:1000});
  await page.evaluate(id=>window.HalDo.Win.close(id),secondChatWindowId);
  await page.evaluate(id=>window.HalDo.Win.close(id),chatProWindowId);
  await page.waitForTimeout(120);

  const appPhotoProfiles=await page.evaluate(()=>{
    const library=window.HalDo.PersonalPhotoLibrary;
    return {
      anatomy:library.getForApp('anatomy').id,
      arztbuch:library.getForApp('arztbuch').id,
      chat:library.getForApp('chat-pro').id,
      ai:library.getForApp('ai-voice-core').id,
      cyborg:library.getForApp('cyborg').id,
      music:library.getForApp('music-studio').id,
      ezidi:library.getForApp('ezidi').id
    };
  });
  assert.deepEqual(appPhotoProfiles,{
    anatomy:'portrait',arztbuch:'selfie',chat:'three-quarter-profile',
    ai:'three-quarter-profile',cyborg:'side-profile',music:'side-profile',
    ezidi:'portrait'
  });

  // Every approved personal-photo derivative must be loadable, not merely
  // present in the profile map. Also resolve every current registry app so a
  // future alias/profile change cannot point at a missing image.
  const personalPhotoAudit=await page.evaluate(async()=>{
    const library=window.HalDo.PersonalPhotoLibrary;
    const assets=library.list();
    const loaded=await Promise.all(assets.map(async photo=>{
      const image=new Image();
      image.src=photo.src;
      try{await image.decode();}catch(error){throw new Error('Personal photo failed to decode: '+photo.id+' ('+photo.src+')');}
      return {id:photo.id,path:new URL(image.currentSrc).pathname,width:image.naturalWidth,height:image.naturalHeight};
    }));
    library.registerApps(window.HalDo.Registry.featured);
    const profiles=library.getAppProfiles();
    const apps=window.HalDo.Registry.featured.map(app=>{
      const hasExplicitProfile=Object.prototype.hasOwnProperty.call(profiles,app.id);
      if(!hasExplicitProfile)throw new Error('Registry app has no explicit personal photo profile: '+app.id);
      const photo=library.getForApp(app.id);
      if(!photo||!photo.id||!photo.src)throw new Error('No resolved personal photo for registry app: '+app.id);
      if(profiles[app.id]!==photo.id)throw new Error('Explicit personal photo profile mismatch for registry app: '+app.id);
      return {appId:app.id,photoId:photo.id,path:new URL(photo.src,document.baseURI).pathname};
    });
    return {loaded,apps,totalApps:apps.length,explicitProfileCount:Object.keys(library.getAppProfiles()).length,distinctPhotos:[...new Set(apps.map(app=>app.photoId))].sort()};
  });
  assert.deepEqual(personalPhotoAudit.loaded.map(photo=>photo.id).sort(),
    ['portrait','selfie','side-profile','three-quarter-profile'].sort(),
    'All four approved personal-photo derivatives must decode successfully.');
  assert(personalPhotoAudit.loaded.every(photo=>photo.width>0&&photo.height>0),
    'Every approved personal photo must have non-zero decoded dimensions.');
  assert(personalPhotoAudit.explicitProfileCount>=personalPhotoAudit.totalApps,
    'Every current registry app must have an explicit personal photo profile.');
  assert(personalPhotoAudit.apps.length>0&&personalPhotoAudit.apps.every(app=>
    /^\/assets\/avatars\/personal\/haldo-(portrait|selfie|side-profile|three-quarter-profile)\.webp$/.test(app.path)),
    'Every registered app must resolve to one of the four existing personal-photo assets.');
  pass('Alle vier persönlichen Fotoansichten werden tatsächlich dekodiert; alle '+personalPhotoAudit.totalApps+' Registry-Apps lösen auf eine vorhandene Foto-Datei auf ('+personalPhotoAudit.distinctPhotos.join(', ')+').');
  const photoProbeId=await page.evaluate(()=>{
    const app=window.HalDo.Registry.featured.find(entry=>entry&&entry.id==='arztbuch');
    if(!app||!app.n)throw new Error('Canonical Arztbuch registry entry is missing.');
    const id=window.HalDo.Win.open(app.n,'<div>Photo route check</div>',{w:520,h:420});
    if(!document.getElementById(id))throw new Error('Photo routing probe window was not created.');
    return id;
  });
  const photoProbe=page.locator('#'+photoProbeId);
  const photoImage=photoProbe.locator('.hdx-app-persona-photo');
  await photoImage.waitFor({state:'visible',timeout:10000});
  await photoImage.evaluate(image=>image.decode());
  assert.equal(await photoProbe.locator('.hdx-app-persona-photo').count(),1,
    'Each app window must contain exactly one real personal-photo marker.');
  const photoSize=await photoImage.evaluate(image=>({width:getComputedStyle(image).width,height:getComputedStyle(image).height}));
  assert.deepEqual(photoSize,{width:'44px',height:'44px'},
    'The app portrait must be visibly larger than the old 30-pixel marker.');
  const photoImageState=await photoImage.evaluate(image=>({
    app:image.dataset.avatarApp,
    photoId:image.dataset.personalPhotoId,
    path:new URL(image.currentSrc).pathname
  }));
  assert.deepEqual(photoImageState,{
    app:'arztbuch',
    photoId:'selfie',
    path:'/assets/avatars/personal/haldo-selfie.webp'
  });
  await page.evaluate(id=>window.HalDo.Win.close(id),photoProbeId);
  await page.evaluate(()=>{
    window.__haldoAnatomyLaunchCalls=0;
    window.__haldoOriginalAnatomyOpen3D=window.HalDo.Anatomy3D.open3D;
    window.HalDo.Anatomy3D.open3D=function(){
      window.__haldoAnatomyLaunchCalls++;
      return 'anatomy-route-opened';
    };
    window.HalDo.Launch({id:'anatomy',n:'Farbige Anatomie Pro Max Professionell'});
  });
  assert.equal(await page.locator('#haldo-v161-welcome').count(),0,
    'Launching 3D Anatomy after OS startup must not create another full-screen Welcome.');
  await page.waitForFunction(()=>window.__haldoAnatomyLaunchCalls===1,null,{timeout:10000});
  await page.evaluate(()=>{
    window.HalDo.Anatomy3D.open3D=window.__haldoOriginalAnatomyOpen3D;
    delete window.__haldoOriginalAnatomyOpen3D;
    delete window.__haldoAnatomyLaunchCalls;
  });
  pass('HalDo PersonalPhotoLibrary zeigt genau ein persönliches 44-px-Porträt; auch Farbige Anatomie startet erst nach genau einer Welcome-Bestätigung.');

  // A few app adapters append their window shell before rendering its header.
  // The shared Experience System must retry decoration when that header arrives.
  const lateHeaderWindowId=await page.evaluate(()=>{
    const node=document.createElement('section');
    node.id='haldo-late-header-window-probe';
    node.className='window';
    node.dataset.haldoAppId='music-studio';
    document.getElementById('winLayer').appendChild(node);
    return node.id;
  });
  const lateHeaderWindow=page.locator('#'+lateHeaderWindowId);
  await page.waitForTimeout(80);
  assert.notEqual(await lateHeaderWindow.getAttribute('data-haldo-experience-decorated'),'true',
    'An empty app shell must not be marked fully decorated before its header exists.');
  await page.evaluate(id=>{
    const node=document.getElementById(id);
    node.innerHTML='<div class="win-header"><span class="win-title">Music Studio</span><div class="win-controls"><button type="button" data-act="close" aria-label="Schließen">×</button></div></div><div class="win-body">Late header fixture</div>';
  },lateHeaderWindowId);
  const lateHeaderPhoto=lateHeaderWindow.locator('.hdx-app-persona-photo');
  await lateHeaderPhoto.waitFor({state:'visible',timeout:10000});
  await lateHeaderPhoto.evaluate(image=>image.decode());
  const lateHeaderPhotoState=await lateHeaderPhoto.evaluate(image=>({
    app:image.dataset.avatarApp,
    photoId:image.dataset.personalPhotoId,
    path:new URL(image.currentSrc).pathname
  }));
  assert.deepEqual(lateHeaderPhotoState,{
    app:'music-studio',
    photoId:'side-profile',
    path:'/assets/avatars/personal/haldo-side-profile.webp'
  },'A late-created header must receive its app-specific personal photo.');
  assert.equal(await lateHeaderWindow.locator('.hdx-app-persona-photo').count(),1,
    'Late window decoration must add exactly one personal photo.');
  await lateHeaderWindow.evaluate(node=>node.remove());
  pass('Auch nachträglich gerenderte App-Fenster erhalten genau einmal ihre gemeinsame Steuerung und das passende persönliche Foto.');

  // Dedicated Emoji Pro Max vault regression: migrate legacy plaintext only after
  // explicit consent, preserve old bytes on failure, reject wrong passphrases,
  // encrypt new writes, roll back failed writes, delete scenes, and lock on close.
  const emojiVaultContext=await browser.newContext({viewport:{width:1440,height:1000}});
  const emojiVaultPage=await emojiVaultContext.newPage();
  const emojiVaultErrors=[];
  emojiVaultPage.on('pageerror',error=>emojiVaultErrors.push(error.message));
  const legacyEmojiScene={
    id:'legacy-emoji-scene-001',name:'Altes persönliches Motiv',prompt:'LEGACY_PRIVATE_PROMPT_7F42',
    action:'think',actions:['think'],personA:'haldo-human',personB:'woman',
    photoA:'portrait',photoB:'none',drink:'tea',theme:'cosmic',
    thought:'LEGACY_PRIVATE_THOUGHT_9C31',thoughtPosition:'a',
    summary:'Legacy persönlicher Gedanke',symbols:'💭',createdAt:'2026-12-17T00:00:00.000Z'
  };
  const legacyEmojiRaw=JSON.stringify([legacyEmojiScene]);
  await emojiVaultPage.addInitScript(raw=>{
    localStorage.setItem('haldo_emoji_scenes_v1',raw);
  },legacyEmojiRaw);
  await emojiVaultPage.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await dismissWelcome(emojiVaultPage);
  await emojiVaultPage.waitForFunction(()=>!!(window.HalDo&&window.HalDo.EmojiPro),null,{timeout:30000});
  const legacyEmojiRootId=await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.open());
  const legacyEmojiRoot=emojiVaultPage.locator('#'+legacyEmojiRootId);
  await legacyEmojiRoot.locator('[data-emoji-vault-form]').waitFor({state:'visible',timeout:10000});
  assert.match(await legacyEmojiRoot.textContent(),/1 bisher unverschlüsselte Motive/);
  assert.equal(await emojiVaultPageStorage(emojiVaultPage),legacyEmojiRaw,
    'Opening the migration gate must not rewrite or automatically encrypt the legacy plaintext array.');

  const emojiVaultPassphrase='HalDo-Migration-Vault-Passphrase!2026';
  await legacyEmojiRoot.locator('[data-vault-pass]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-confirm]').fill('different passphrase');
  await legacyEmojiRoot.locator('[data-vault-submit]').click();
  await legacyEmojiRoot.locator('[data-vault-error]').filter({hasText:'Passphrasen stimmen nicht überein'}).waitFor({timeout:10000});
  assert.equal(await emojiVaultPageStorage(emojiVaultPage),legacyEmojiRaw,
    'A passphrase confirmation mismatch must preserve the exact legacy record.');

  // A blocked staging write must not overwrite the old plaintext source.
  await emojiVaultPage.evaluate(()=>{
    window.__haldoEmojiOriginalSetItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='haldo_emoji_scenes_v1.migration-staging')throw new DOMException('Injected quota failure','QuotaExceededError');
      return window.__haldoEmojiOriginalSetItem.call(this,key,value);
    };
  });
  await legacyEmojiRoot.locator('[data-vault-pass]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-confirm]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-submit]').click();
  await legacyEmojiRoot.locator('[data-vault-error]').filter({hasText:'Migrations-Zwischensicherung'}).waitFor({timeout:30000});
  assert.equal(await emojiVaultPageStorage(emojiVaultPage),legacyEmojiRaw,
    'A failed encrypted staging write must preserve every byte of the original plaintext scene array.');
  await emojiVaultPage.evaluate(()=>{
    if(window.__haldoEmojiOriginalSetItem)Storage.prototype.setItem=window.__haldoEmojiOriginalSetItem;
    delete window.__haldoEmojiOriginalSetItem;
  });

  // Staging succeeds, but writing the primary encrypted envelope fails.
  // The staged ciphertext must be removed and the legacy JSON kept byte-exact.
  await emojiVaultPage.evaluate(()=>{
    window.__haldoEmojiOriginalSetItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='haldo_emoji_scenes_v1')throw new DOMException('Injected primary-envelope quota failure','QuotaExceededError');
      return window.__haldoEmojiOriginalSetItem.call(this,key,value);
    };
  });
  await legacyEmojiRoot.locator('[data-vault-pass]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-confirm]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-submit]').click();
  await legacyEmojiRoot.locator('[data-vault-error]').filter({hasText:'verschlüsselte Emoji-Tresor konnte nicht bestätigt gespeichert werden'}).waitFor({timeout:30000});
  assert.equal(await emojiVaultPageStorage(emojiVaultPage),legacyEmojiRaw,
    'A failed primary encrypted-envelope write must restore the exact original legacy scene array.');
  assert.equal(await emojiVaultPage.evaluate(()=>localStorage.getItem('haldo_emoji_scenes_v1.migration-staging')),null,
    'A failed primary write must remove the staged encrypted migration envelope.');
  await emojiVaultPage.evaluate(()=>{
    if(window.__haldoEmojiOriginalSetItem)Storage.prototype.setItem=window.__haldoEmojiOriginalSetItem;
    delete window.__haldoEmojiOriginalSetItem;
  });

  await legacyEmojiRoot.locator('[data-vault-pass]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-confirm]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-submit]').click();
  await legacyEmojiRoot.locator('[data-prompt]').waitFor({state:'visible',timeout:30000});
  const migratedEmojiAudit=await emojiVaultPage.evaluate(()=>{
    const raw=localStorage.getItem('haldo_emoji_scenes_v1')||'';
    const envelope=JSON.parse(raw);
    return {
      legacyPromptVisible:raw.includes('LEGACY_PRIVATE_PROMPT_7F42'),
      legacyThoughtVisible:raw.includes('LEGACY_PRIVATE_THOUGHT_9C31'),
      legacyNameVisible:raw.includes('Altes persönliches Motiv'),
      envelopeVersion:envelope.v,algorithm:envelope.algorithm,kdf:envelope.kdf,
      iterations:envelope.iterations,
      stagingPresent:localStorage.getItem('haldo_emoji_scenes_v1.migration-staging')!==null,
      loaded:window.HalDo.EmojiPro.getScenes().map(scene=>scene.id)
    };
  });
  assert.deepEqual(migratedEmojiAudit,{
    legacyPromptVisible:false,legacyThoughtVisible:false,legacyNameVisible:false,
    envelopeVersion:1,algorithm:'AES-GCM-256',kdf:'PBKDF2-SHA-256',iterations:600000,
    stagingPresent:false,loaded:['legacy-emoji-scene-001']
  },'A successful migration must verify the encrypted read-back before replacing the legacy array and remove the encrypted staging copy.');

  // A bad passphrase must not expose memory state or alter ciphertext.
  await legacyEmojiRoot.locator('[data-emoji-lock]').click();
  await legacyEmojiRoot.locator('[data-emoji-vault-form]').waitFor({state:'visible',timeout:10000});
  const migratedCiphertext=await emojiVaultPageStorage(emojiVaultPage);
  await legacyEmojiRoot.locator('[data-vault-pass]').fill('Wrong-Emoji-Vault-Passphrase!');
  await legacyEmojiRoot.locator('[data-vault-submit]').click();
  await legacyEmojiRoot.locator('[data-vault-error]').filter({hasText:'beschädigt'}).waitFor({timeout:30000});
  assert.equal(await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.getScenes().length),0,
    'A wrong passphrase must not leave decrypted emoji scenes in the public app API.');
  assert.equal(await emojiVaultPageStorage(emojiVaultPage),migratedCiphertext,
    'A wrong passphrase must not alter the encrypted legacy-migration result.');

  await legacyEmojiRoot.locator('[data-vault-pass]').fill(emojiVaultPassphrase);
  await legacyEmojiRoot.locator('[data-vault-submit]').click();
  await legacyEmojiRoot.locator('[data-prompt]').waitFor({state:'visible',timeout:30000});
  assert.equal(await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.getScenes().length),1,
    'A correct passphrase must restore the migrated legacy scene.');

  // A refused primary write keeps the complete previously encrypted envelope.
  await emojiVaultPage.evaluate(()=>{
    window.__haldoEmojiOriginalSetItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='haldo_emoji_scenes_v1')throw new DOMException('Injected quota failure','QuotaExceededError');
      return window.__haldoEmojiOriginalSetItem.call(this,key,value);
    };
  });
  await legacyEmojiRoot.locator('[data-name]').fill('Nicht gespeichert');
  await legacyEmojiRoot.locator('[data-action="save"]').click();
  await legacyEmojiRoot.locator('[data-status]').filter({hasText:'Speichern fehlgeschlagen'}).waitFor({timeout:15000});
  assert.equal(await emojiVaultPageStorage(emojiVaultPage),migratedCiphertext,
    'A failed encrypted write must preserve the previous complete ciphertext envelope.');
  assert.equal(await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.getScenes()[0].name),'Altes persönliches Motiv',
    'A failed write must not replace the in-memory committed scene list.');
  await emojiVaultPage.evaluate(()=>{
    if(window.__haldoEmojiOriginalSetItem)Storage.prototype.setItem=window.__haldoEmojiOriginalSetItem;
    delete window.__haldoEmojiOriginalSetItem;
  });

  // Confirmed deletion changes only the encrypted scene array.
  emojiVaultPage.once('dialog',dialog=>dialog.accept());
  await legacyEmojiRoot.locator('[data-delete-scene="legacy-emoji-scene-001"]').click();
  await legacyEmojiRoot.locator('[data-status]').filter({hasText:'Motiv wurde aus dem verschlüsselten Emoji-Tresor gelöscht'}).waitFor({timeout:15000});
  assert.equal(await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.getScenes().length),0);
  assert.equal(await emojiVaultPage.evaluate(()=>JSON.parse(localStorage.getItem('haldo_emoji_scenes_v1')).v),1,
    'Deleting scenes must keep the encrypted envelope format rather than revert to a plaintext array.');

  // A pagehide transition (including a browser back/forward-cache transition)
  // must clear the in-memory editor state, detach its delegated handlers and
  // replace the visible editor with its passphrase gate.
  await emojiVaultPage.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await legacyEmojiRoot.locator('[data-emoji-vault-form]').waitFor({state:'visible',timeout:10000});
  assert.equal(await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.getVaultStatus().unlocked),false,
    'Pagehide must clear the in-memory Emoji key and hide the open private scene editor.');
  assert.equal(await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.getScenes().length),0,
    'Pagehide must not leave decrypted Emoji scenes reachable through the app API.');
  const lockedSceneStore = await emojiVaultPageStorage(emojiVaultPage);
  await emojiVaultPage.evaluate(()=>{
    const root=document.querySelector('.hemo-root');
    const staleButton=document.createElement('button');
    staleButton.type='button';
    staleButton.dataset.action='save';
    root.appendChild(staleButton);
    staleButton.click();
    staleButton.remove();
  });
  assert.equal(await emojiVaultPageStorage(emojiVaultPage),lockedSceneStore,
    'The hidden editor must not retain an active save handler after the vault is locked.');
  assert.equal(await legacyEmojiRoot.locator('[data-emoji-vault-form]').count(),1,
    'The vault gate remains visible after a stale editor action is attempted.');

  // Closing the final Emoji window erases its in-memory key and scenes.
  const legacyEmojiWindowId=await legacyEmojiRoot.evaluate(node=>node.closest('.win-pro,.window').id);
  await emojiVaultPage.evaluate(id=>window.HalDo.Win.close(id),legacyEmojiWindowId);
  await emojiVaultPage.waitForFunction(()=>!document.querySelector('.hemo-root'),null,{timeout:10000});
  assert.equal(await emojiVaultPage.evaluate(()=>window.HalDo.EmojiPro.getVaultStatus().unlocked),false,
    'Closing the final Emoji Pro window must lock the private scene vault and clear its in-memory key.');
  assert.deepEqual(emojiVaultErrors,[],'Emoji vault migration, lock and persistence must not introduce uncaught browser errors.');
  await emojiVaultContext.close();
  pass('Emoji Pro Tresor: Altbestand nur nach Zustimmung migriert; Schreibfehler und falsche Passphrase erhalten den Datensatz; Szenen bleiben AES-GCM-verschlüsselt; Löschen und Auto-Sperre des letzten Fensters sind geprüft.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Seitenfehler im Display-/Fenster-/Avatar-Test.');
  console.log('HalDo Experience System Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

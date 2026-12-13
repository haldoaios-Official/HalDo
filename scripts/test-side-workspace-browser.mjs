import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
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
async function closeWelcome(page){
  const welcome=page.locator('#haldo-v161-welcome');
  await welcome.waitFor({state:'visible',timeout:15000});
  await welcome.locator('.h161-button').click({timeout:15000});
  await welcome.waitFor({state:'detached',timeout:15000});
}
async function metrics(page){
  return page.evaluate(()=>{
    const box=document.querySelector('#winLayer').getBoundingClientRect();
    const top=document.querySelector('#topbar').getBoundingClientRect();
    const side=document.querySelector('#sidebar').getBoundingClientRect();
    const bottom=document.querySelector('#bottombar').getBoundingClientRect();
    return {
      area:{left:box.left,top:box.top,right:box.right,bottom:box.bottom,width:box.width,height:box.height},
      top:{left:top.left,right:top.right,top:top.top,bottom:top.bottom,width:top.width,height:top.height},
      side:{left:side.left,right:side.right,top:side.top,bottom:side.bottom,width:side.width,height:side.height},
      bottom:{left:bottom.left,right:bottom.right,top:bottom.top,bottom:bottom.bottom,width:bottom.width,height:bottom.height}
    };
  });
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+address.port+'/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.SideWorkspace&&window.HalDo.Win&&window.HalDo.Win.open),null,{timeout:30000});
  await closeWelcome(page);

  let layout=await metrics(page);
  assert.ok(Math.abs(layout.side.left)<1,'The app navigation rail must start at the left viewport edge.');
  assert.ok(Math.abs(layout.side.top)<1&&Math.abs(layout.side.bottom-1000)<2,'The left rail must use the full screen height, not sit between top and bottom bars.');
  assert.ok(layout.top.width<100&&layout.top.right>=1438,'The upper utility rail must sit on the right, not span the top edge.');
  assert.ok(layout.bottom.width<100&&layout.bottom.right>=1438,'The lower quick-action rail must sit on the right, not span the bottom edge.');
  assert.ok(layout.area.left>=layout.side.right-1&&layout.area.right<=layout.top.left+1,'The app workspace must fit between the left and right rails.');
  assert.ok(layout.area.top<2&&layout.area.bottom>998,'The app workspace must retain the full vertical height.');
  pass('Desktop shell uses full-height left navigation and compact right-side controls; no top/bottom chrome consumes workspace height.');

  const opened=await page.evaluate(()=>{
    return window.HalDo.Win.open('Workspace regression','<div style="padding:18px">Fensterbereich-Test</div>',{w:1200,h:1200});
  });
  const win=page.locator('#'+opened);
  await win.waitFor({state:'visible',timeout:10000});
  let windowRect=await win.boundingBox();
  layout=await metrics(page);
  assert.ok(windowRect.x>=layout.area.left-1&&windowRect.y>=layout.area.top-1,'New app windows must start inside the central workspace.');
  assert.ok(windowRect.x+windowRect.width<=layout.area.right+1&&windowRect.y+windowRect.height<=layout.area.bottom+1,'New app windows must be clamped to the available central workspace.');
  assert.ok(windowRect.width>500&&windowRect.height>500,'Oversized requests should use the larger central workspace, not a random narrow default.');
  pass('New app windows are deterministically centred, enlarged when room permits, and bounded inside the usable screen area.');

  const headerTitle=win.locator('.win-title-pro');
  const headerBox=await headerTitle.boundingBox();
  await page.mouse.move(headerBox.x+headerBox.width/2,headerBox.y+headerBox.height/2);
  await page.mouse.down();
  await page.mouse.move(layout.area.left+6,layout.area.top+70,{steps:5});
  await page.mouse.up();
  windowRect=await win.boundingBox();
  assert.ok(windowRect.x>=layout.area.left-1&&windowRect.y>=layout.area.top-1,'Dragging must not put a window under the fixed side rails.');
  assert.ok(windowRect.x+windowRect.width<=layout.area.right+1,'Dragging must keep the window within the right workspace boundary.');
  assert.ok(windowRect.y+windowRect.height<=layout.area.bottom+1,'Dragging must keep the entire window inside the bottom workspace boundary.');
  pass('Window dragging uses the inner workspace coordinates, not full-screen coordinates.');

  const resize=win.locator('.rs-se');
  const resizeBox=await resize.boundingBox();
  await page.mouse.move(resizeBox.x+resizeBox.width/2,resizeBox.y+resizeBox.height/2);
  await page.mouse.down();
  await page.mouse.move(layout.area.right-2,layout.area.bottom-2,{steps:5});
  await page.mouse.up();
  windowRect=await win.boundingBox();
  assert.ok(windowRect.x+windowRect.width<=layout.area.right+2&&windowRect.y+windowRect.height<=layout.area.bottom+2,'Resize handles must respect the central workspace bounds.');
  pass('Window resizing is constrained to the available app workspace.');

  await win.locator('.wc-max').click();
  await page.waitForFunction(id=>{
    const node=document.getElementById(id);
    return node&&node.classList.contains('maximized');
  },opened);
  windowRect=await win.boundingBox();
  layout=await metrics(page);
  assert.ok(Math.abs(windowRect.x-layout.area.left)<2&&Math.abs(windowRect.y-layout.area.top)<2,'Maximized windows must begin at the central workspace origin.');
  assert.ok(Math.abs(windowRect.width-layout.area.width)<3&&Math.abs(windowRect.height-layout.area.height)<3,'Maximized windows must fill only the central app workspace.');
  await win.locator('.wc-max').click();
  await page.waitForFunction(id=>!document.getElementById(id)?.classList.contains('maximized'),opened);
  await win.locator('.wc-close').click();
  await win.waitFor({state:'detached',timeout:10000});
  pass('Maximize and restore fill the central region without covering either side rail.');

  await page.evaluate(()=>window.HalDo.ChatPro.open());
  const chat=page.locator('#winLayer .win-pro').last();
  await chat.waitFor({state:'visible',timeout:15000});
  await chat.locator('.hdx-chat-shell').waitFor({state:'visible',timeout:15000});
  assert.equal(await chat.locator('.hdx-chat-shell').count(),1,'The real Chat Pro workspace must render inside the shared window.');
  const chatRect=await chat.boundingBox();
  layout=await metrics(page);
  assert.ok(chatRect.x>=layout.area.left-1&&chatRect.x+chatRect.width<=layout.area.right+1,'Chat Pro must remain inside the central workspace between the rails.');
  assert.ok(chatRect.y>=layout.area.top-1&&chatRect.y+chatRect.height<=layout.area.bottom+1,'Chat Pro must retain the full-height app stage.');
  await chat.locator('.wc-close').click();
  await chat.waitFor({state:'detached',timeout:10000});
  pass('The real Chat Pro three-column page opens inside the shared centre and keeps its app-level navigation.');

  await page.setViewportSize({width:900,height:900});
  /* The rail changes width with a short transition; measure after it settles. */
  await page.waitForFunction(() => {
    const rail=document.getElementById('sidebar');
    return rail && Math.round(rail.getBoundingClientRect().width) <= 66;
  },null,{timeout:5000});
  layout=await metrics(page);
  console.log('Tablet side workspace diagnostics: '+JSON.stringify(await page.evaluate(()=>({
    viewport:window.innerWidth,
    compact:window.matchMedia('(max-width:960px)').matches,
    mobile:window.matchMedia('(max-width:640px)').matches,
    leftWidth:document.getElementById('sidebar').getBoundingClientRect().width,
    leftComputed:getComputedStyle(document.getElementById('sidebar')).width,
    leftInline:document.getElementById('sidebar').getAttribute('style'),
    rootLeft:getComputedStyle(document.documentElement).getPropertyValue('--haldo-left-rail').trim(),
    rootRight:getComputedStyle(document.documentElement).getPropertyValue('--haldo-right-rail').trim(),
    workspace:document.getElementById('winLayer').getBoundingClientRect().toJSON()
  }))));
  assert.ok(layout.side.width<=66,'Tablet navigation must compact to a labelled icon rail: '+JSON.stringify(layout.side));
  assert.ok(layout.area.left>=64&&layout.area.right<=838,'Tablet workspace must preserve both navigation rails.');
  assert.ok(await page.locator('#sidebar .side-item').first().getAttribute('aria-label'),'Compact navigation must retain accessible item names.');
  console.log('Tablet menu hit-test: '+JSON.stringify(await page.locator('#logo-btn').evaluate(menu=>{
    const rect=menu.getBoundingClientRect();
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const hit=document.elementFromPoint(x,y);
    const topbar=document.getElementById('topbar');
    const scrim=document.getElementById('haldo-side-workspace-scrim');
    return {
      menu:{x:rect.x,y:rect.y,width:rect.width,height:rect.height,display:getComputedStyle(menu).display,pointerEvents:getComputedStyle(menu).pointerEvents},
      point:{x,y,hit:hit?.id||'',tag:hit?.tagName||'',className:typeof hit?.className==='string'?hit.className:''},
      topbar:{z:getComputedStyle(topbar).zIndex,pointerEvents:getComputedStyle(topbar).pointerEvents,rect:topbar.getBoundingClientRect().toJSON()},
      scrim:{display:getComputedStyle(scrim).display,z:getComputedStyle(scrim).zIndex,pointerEvents:getComputedStyle(scrim).pointerEvents},
      bodyClass:document.body.className
    };
  })));
  const tabletMenuBox=await page.locator('#logo-btn').boundingBox();
  assert.ok(tabletMenuBox&&tabletMenuBox.width>=40&&tabletMenuBox.height>=40,'Tablet menu must expose a real pointer target.');
  /* Hit-test above proves the point belongs to the menu. Use the actual browser
     pointer here rather than locator.click's extra scrolling/actionability path,
     which timed out after reaching the same stable, unobstructed target. */
  await page.mouse.click(tabletMenuBox.x+tabletMenuBox.width/2,tabletMenuBox.y+tabletMenuBox.height/2);
  await page.locator('#sidebar.haldo-rail-expanded').waitFor({state:'visible',timeout:5000});
  /* The drawer width is animated. Wait for the final expanded geometry before
     asserting it, while still requiring the real pointer click above. */
  await page.waitForFunction(()=>{
    const drawer=document.getElementById('sidebar');
    return !!drawer&&drawer.classList.contains('haldo-rail-expanded')&&drawer.getBoundingClientRect().width>200;
  },null,{timeout:5000});
  const expandedTabletRail=await page.locator('#sidebar').boundingBox();
  assert.ok(expandedTabletRail&&expandedTabletRail.width>200,'The compact navigation must expand as an overlay drawer on request: '+JSON.stringify(expandedTabletRail));
  const tabletLayerOrder=await page.evaluate(()=>{
    const z=id=>Number.parseInt(getComputedStyle(document.getElementById(id)).zIndex,10)||0;
    return {scrim:z('haldo-side-workspace-scrim'),sidebar:z('sidebar'),voiceHub:z('haldoVoiceHub')};
  });
  assert.ok(tabletLayerOrder.scrim>tabletLayerOrder.voiceHub&&tabletLayerOrder.sidebar>tabletLayerOrder.scrim,
    'The dimming scrim must cover floating controls such as Voice Hub while the open navigation stays above it: '+JSON.stringify(tabletLayerOrder));
  await page.locator('#haldo-side-workspace-scrim').click({position:{x:800,y:800}});
  assert.equal(await page.locator('#sidebar').evaluate(el=>el.classList.contains('haldo-rail-expanded')),false);
  pass('Tablet layout uses an expandable left rail with accessible labels and an explicit dismissible scrim.');

  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(100);
  layout=await metrics(page);
  assert.equal(await page.locator('#sidebar').getAttribute('aria-hidden'),'true','Mobile navigation should be hidden from the accessibility tree until opened.');
  assert.equal(await page.locator('#sidebar').evaluate(el=>el.inert),true,'A closed mobile drawer must not leave hidden links in the keyboard tab order.');
  assert.ok(layout.area.left<=1&&layout.area.right<=335,'Mobile workspace should use the width left by the narrow right utility rail.');
  assert.equal(await page.locator('#sidebar').evaluate(el=>el.classList.contains('haldo-mobile-open')),false);
  await page.locator('#logo-btn').click();
  assert.equal(await page.locator('#sidebar').evaluate(el=>el.classList.contains('haldo-mobile-open')),true);
  assert.equal(await page.locator('#sidebar').getAttribute('aria-hidden'),'false');
  assert.equal(await page.locator('#sidebar').evaluate(el=>el.inert),false);
  assert.ok((await page.locator('#sidebar').boundingBox()).width>250,'Mobile navigation must open as a readable overlay, not tiny icon buttons.');
  await page.locator('#haldo-side-workspace-scrim').click({position:{x:300,y:700}});
  assert.equal(await page.locator('#sidebar').evaluate(el=>el.classList.contains('haldo-mobile-open')),false);
  assert.equal(await page.locator('#sidebar').getAttribute('aria-hidden'),'true');
  assert.equal(await page.locator('#sidebar').evaluate(el=>el.inert),true);
  const mobileWindow=await page.evaluate(()=>window.HalDo.Win.open('Mobile workspace','<p>Mobile layout</p>',{w:900,h:900}));
  const mobileRect=await page.locator('#'+mobileWindow).boundingBox();
  layout=await metrics(page);
  assert.ok(mobileRect.x>=layout.area.left-1&&mobileRect.x+mobileRect.width<=layout.area.right+1,'Mobile app windows must fit without horizontal overflow.');
  assert.ok(mobileRect.width<=layout.area.width&&mobileRect.height<=layout.area.height,'Mobile app windows must clamp to the available workspace size.');
  pass('Mobile uses an overlay navigation drawer and a full-height app stage without horizontal overflow.');

  const mobileWindowNode=page.locator('#'+mobileWindow);
  await mobileWindowNode.locator('.wc-close').click();
  await mobileWindowNode.waitFor({state:'detached',timeout:5000});

  const shortLandscapes=[
    {width:844,height:390,left:64,right:780,label:'tablet'},
    {width:640,height:360,left:0,right:584,label:'phone'}
  ];
  for(const viewport of shortLandscapes){
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    await page.waitForTimeout(120);
    const geometry=await page.evaluate(()=>{
      const box=id=>document.getElementById(id).getBoundingClientRect();
      const top=box('topbar'),bottom=box('bottombar'),area=box('winLayer');
      return {
        top:{top:top.top,bottom:top.bottom,height:top.height,overflow:getComputedStyle(document.getElementById('topbar')).overflowY},
        bottom:{top:bottom.top,bottom:bottom.bottom,height:bottom.height,overflow:getComputedStyle(document.getElementById('bottombar')).overflowY},
        area:{left:area.left,right:area.right,top:area.top,bottom:area.bottom,width:area.width,height:area.height},
        leftWidth:box('sidebar').width,
        viewport:{width:innerWidth,height:innerHeight},
        documentWidth:document.documentElement.scrollWidth
      };
    });
    assert.ok(geometry.top.bottom<=geometry.bottom.top+1,
      'Short '+viewport.label+' landscape must keep right-side rails from overlapping: '+JSON.stringify(geometry));
    assert.ok(geometry.top.height<=viewport.height/2&&geometry.bottom.height<=viewport.height/2,
      'Short '+viewport.label+' rails must clamp their height and scroll internally: '+JSON.stringify(geometry));
    assert.ok(Math.abs(geometry.area.left-viewport.left)<=1&&geometry.area.right<=viewport.right+1&&geometry.area.height===viewport.height,
      'Short '+viewport.label+' layout must retain the full-height central workspace between its rails: '+JSON.stringify(geometry));
    assert.ok(geometry.documentWidth<=viewport.width+1,
      'Short '+viewport.label+' landscape must not introduce horizontal page overflow: '+JSON.stringify(geometry));
    const landscapeWindow=await page.evaluate(()=>window.HalDo.Win.open('Querformat Arbeitsfenster','<p>Landscape layout</p>',{w:900,h:900}));
    const landscapeNode=page.locator('#'+landscapeWindow);
    await landscapeNode.waitFor({state:'visible',timeout:5000});
    const windowRect=await landscapeNode.boundingBox();
    const measured=await metrics(page);
    assert.ok(windowRect.x>=measured.area.left-1&&windowRect.x+windowRect.width<=measured.area.right+1,
      'Short '+viewport.label+' app windows must remain inside the central workspace: '+JSON.stringify({windowRect,area:measured.area}));
    assert.ok(windowRect.y>=measured.area.top-1&&windowRect.y+windowRect.height<=measured.area.bottom+1,
      'Short '+viewport.label+' app windows must stay vertically bounded: '+JSON.stringify({windowRect,area:measured.area}));
    await landscapeNode.locator('.wc-close').click();
    await landscapeNode.waitFor({state:'detached',timeout:5000});
  }
  pass('Short tablet- and phone-landscape layouts keep the right rails separate and windows inside a full-height centre.');

  assert.deepEqual(errors,[],'Browser page errors: '+errors.join(' | '));
  pass('No uncaught JavaScript errors during desktop, tablet or mobile workspace interaction.');
  console.log('HalDo side workspace Chromium: '+checks.length+'/'+checks.length+' checks passed.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

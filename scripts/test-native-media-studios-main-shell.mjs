import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.webp':'image/webp',
  '.glb':'model/gltf-binary'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/HalDo/index.html' : url.pathname);
    const projectPath = pathname.startsWith('/HalDo/') ? pathname.slice('/HalDo'.length) : pathname;
    const routePath = projectPath.startsWith('/apps/') ? '/HalDo' + projectPath : projectPath;
    const file = path.resolve(ROOT, '.' + routePath);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const stat = await fs.stat(file);
    if (!stat.isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type':MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
const checks = [];
const pageErrors = [];
function pass(message) {
  checks.push(message);
  console.log('PASS ' + message);
}

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  browser = await chromium.launch({
    headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(20000);
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:' + port + '/HalDo/index.html', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => !!(
    window.HalDo &&
    window.HalDo.Win && typeof window.HalDo.Win.open === 'function' &&
    window.HalDo.Store && typeof window.HalDo.Store.setOrThrow === 'function' &&
    window.HalDo.MusicStudio && typeof window.HalDo.MusicStudio.open === 'function' &&
    window.HalDo.VideoStudio && typeof window.HalDo.VideoStudio.open === 'function' &&
    window.HalDo.Jarvis && typeof window.HalDo.Jarvis.open === 'function'
  ), null, {timeout:30000});
  await page.waitForTimeout(350);

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.first().waitFor({state:'visible',timeout:10000});
    await welcome.first().click();
    await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});
  }
  await page.waitForFunction(() => !document.querySelector('#haldo-v161-welcome'), null, {timeout:10000});
  await page.evaluate(() => { if (window.HalDo.Sound) window.HalDo.Sound.setEnabled(false); });

  // Every literal studio status published by either app must exist in the
  // shared Live Production World contract. This prevents silent status drops.
  const [liveWorldSource,musicSource,videoSource] = await Promise.all([
    fs.readFile(path.join(ROOT,'HalDo/apps/shared/haldo-live-production-world.js'),'utf8'),
    fs.readFile(path.join(ROOT,'HalDo/apps/music-studio-pro/music-studio-pro.js'),'utf8'),
    fs.readFile(path.join(ROOT,'HalDo/apps/video-studio-pro/video-studio-pro.js'),'utf8')
  ]);
  const labelsMatch = liveWorldSource.match(/var labels=\{([^;]+);/);
  assert.ok(labelsMatch,'Shared Live Production World must expose a phase-label contract.');
  const allowedPhases = new Set(Array.from(labelsMatch[1].matchAll(/([A-Za-z][A-Za-z0-9_-]*)\s*:/g),match=>match[1]));
  const publishedPhases = [musicSource,videoSource].flatMap(source =>
    Array.from(source.matchAll(/LiveProductionWorld\.publish\(\s*['"](?:music|video)['"]\s*,\s*['"]([^'"]+)['"]/g),match=>match[1])
  );
  const unknownPhases = Array.from(new Set(publishedPhases.filter(phase=>!allowedPhases.has(phase)))).sort();
  assert.deepEqual(unknownPhases,[],
    'Every Music/Video Studio publish phase must be accepted by the shared Live Production World.');
  pass('Music and Video Studio: every published status belongs to the canonical shared phase contract.');
  pass('Die echte index.html-Haupt-Shell und ihre aktiven Fenster-, Speicher-, Musik-, Video- und Jarvis-Module sind geladen.');

  // The shared store must give legacy callers an explicit result and transactional
  // callers a thrown error, while retaining the browser's original error name.
  const storeContract = await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    let legacyResult = null;
    let strictErrorName = '';
    let strictErrorMessage = '';
    const failureKey = 'haldo_core-contract-fail';
    Storage.prototype.setItem = function (key, value) {
      if (key === failureKey) throw new DOMException('Injected storage quota failure', 'QuotaExceededError');
      return original.call(this, key, value);
    };
    try {
      legacyResult = window.HalDo.Store.set('core-contract-fail', {value:1});
      try {
        window.HalDo.Store.setOrThrow('core-contract-fail', {value:2});
      } catch (error) {
        strictErrorName = error.name;
        strictErrorMessage = error.message;
      }
    } finally {
      Storage.prototype.setItem = original;
    }
    const normalWrite = window.HalDo.Store.setOrThrow('core-contract-success', {verified:true});
    const normalRead = window.HalDo.Store.get('core-contract-success', null);
    window.HalDo.Store.remove('core-contract-success');
    return {legacyResult,strictErrorName,strictErrorMessage,normalWrite,normalRead};
  });
  assert.equal(storeContract.legacyResult,false,'Legacy Store.set must report a failed write as false.');
  assert.equal(storeContract.strictErrorName,'QuotaExceededError','Store.setOrThrow must preserve the storage error name.');
  assert.match(storeContract.strictErrorMessage,/core-contract-fail/);
  assert.equal(storeContract.normalWrite,true);
  assert.deepEqual(storeContract.normalRead,{verified:true});
  pass('HalDo.Store: Schreibfehler werden als false oder als präziser Fehler gemeldet; erfolgreiche Schreibvorgänge werden bestätigt.');

  // MUSIC STUDIO — the actual HalDo shell uses .win-pro, not the legacy .window class.
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  let musicRoot = page.locator('.hdms-root').last();
  await musicRoot.waitFor({state:'visible'});
  await musicRoot.locator('#hdms-song-local').waitFor({state:'attached'});
  let musicWindowId = await musicRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(musicWindowId,'Music Studio root must resolve its actual .win-pro owner.');
  assert.equal(await musicRoot.evaluate(root => !!root.closest('.window')),false,
    'The real production host must not be mistaken for the legacy .window host.');

  const musicMenuButton=page.locator('.win-pro[id="'+musicWindowId+'"] [data-hde-window-menu-button]');
  await musicMenuButton.waitFor({state:'visible'});
  async function musicMenu(){
    await musicMenuButton.click();
    const menu=page.locator('.win-pro[id="'+musicWindowId+'"] [data-hde-window-menu-panel]');
    await menu.waitFor({state:'visible'});
    return menu;
  }
  async function selectMusicArea(label,key){
    const menu=await musicMenu();
    const item=menu.locator('[data-hde-menu-kind="navigation"]').filter({hasText:label});
    await item.waitFor({state:'visible'});
    if(key){
      await item.focus();
      await item.press(key);
    }else{
      await item.click();
    }
    await menu.waitFor({state:'hidden'});
  }
  const musicDesktopLayout = await musicRoot.locator('[data-hdms-shell]').evaluate(shell => {
    const nav=shell.querySelector('[data-hdms-area="navigation"]');
    const editor=shell.querySelector('[data-hdms-area="editor"]');
    const context=shell.querySelector('[data-hdms-area="context"]');
    const rect=node=>{const box=node.getBoundingClientRect();return{left:box.left,right:box.right,width:node.clientWidth,display:getComputedStyle(node).display};};
    return {
      display:getComputedStyle(shell).display,
      columns:getComputedStyle(shell).gridTemplateColumns,
      nav:rect(nav),editor:rect(editor),context:rect(context),
      shellWidth:shell.clientWidth,shellScrollWidth:shell.scrollWidth
    };
  });
  const musicWindow=page.locator('.win-pro[id="'+musicWindowId+'"]');
  assert.equal(await musicWindow.getAttribute('data-hde-navigation-mode'),'compact',
    'Music Studio must default to the compact shared App menu.');
  assert.equal(musicDesktopLayout.nav.display,'none',
    'The broad Music Studio left rail must be hidden in compact mode.');
  assert.ok(musicDesktopLayout.editor.width>=500&&musicDesktopLayout.context.width>=215,
    'The editor and project context must use the freed desktop area: '+JSON.stringify(musicDesktopLayout));
  assert.ok(musicDesktopLayout.editor.right<=musicDesktopLayout.context.left+2,
    'Music Studio editor and right project context must not overlap: '+JSON.stringify(musicDesktopLayout));
  assert.ok(musicDesktopLayout.shellScrollWidth<=musicDesktopLayout.shellWidth+1,
    'Compact Music Studio must not overflow horizontally: '+JSON.stringify(musicDesktopLayout));
  const workspaceMenu=await musicMenu();
  assert.equal(await workspaceMenu.locator('[data-hde-menu-kind="navigation"]').count(),7,
    'All seven original editors must be reachable from the shared App menu.');
  for(const name of ['Song erstellen','Sequencer','Arrangement','Piano Roll','Mixer','Master & Export','Audio-Dateien']){
    assert.equal(await workspaceMenu.locator('[data-hde-menu-kind="navigation"]').filter({hasText:name}).count(),1,
      'The App menu must expose this original editor exactly once: '+name);
  }
  await workspaceMenu.locator('[data-hde-menu-kind="navigation"]').filter({hasText:'Song erstellen'}).click();
  await workspaceMenu.waitFor({state:'hidden'});
  await musicRoot.locator('#hdms-song-local').waitFor({state:'visible'});
  await musicRoot.locator('[data-song-field="prompt"]').fill('Ein melodischer Test-Song für das HalDo Musikstudio.');
  const songMenu=await musicMenu();
  const localSketch=songMenu.locator('[data-hde-menu-kind="action"]').filter({hasText:'Lokalen Instrumental-Entwurf erstellen'});
  await localSketch.waitFor({state:'visible'});
  assert.equal(await localSketch.isDisabled(),false,'The real local song creation action must be enabled.');
  await localSketch.click();
  await songMenu.waitFor({state:'hidden'});
  const generatedSketch=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1'));
  assert.equal(generatedSketch.songDraft.lastMode,'local-instrumental');
  assert.equal(generatedSketch.patterns.filter(pattern=>/^Song · /.test(pattern.name)).length,4,
    'Menu activation must create the four actual editable song sections.');
  assert.equal(generatedSketch.arrangement.length,8);
  assert.ok(generatedSketch.patterns.filter(pattern=>/^Song · /.test(pattern.name)).every(pattern=>pattern.pianoNotes.length>0));
  pass('Music Studio uses a compact App menu, keeps all seven editors reachable and creates a real four-section/eight-bar song sketch from the menu.');
  // Verify that the editable artist identity, personal portrait and shared
  // production world all work together inside the real HalDo shell.
  await selectMusicArea('Song erstellen');
  const liveMusicWorld=musicRoot.locator('[data-live-production-world="music"]');
  await liveMusicWorld.waitFor({state:'visible'});
  assert.equal(await liveMusicWorld.locator('[data-hldp-role-card]').count(),5,
    'Music Live Production World must show composer, vocalist, musicians, producer and HalDo Cyborg.');
  assert.equal(await liveMusicWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]').count(),1,
    'The Music Studio Cyborg card must show the personal portrait.');
  assert.equal(await liveMusicWorld.locator('.hldp-world-logo').getAttribute('src'),'./logo.png',
    'The shared music stage must retain the original HalDo logo.');
  const musicCrewPhoto=liveMusicWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]');
  await musicCrewPhoto.evaluate(image=>image.decode());
  assert.equal(await musicCrewPhoto.evaluate(image=>image.dataset.personalPhotoId),'side-profile');
  assert.ok(await musicCrewPhoto.evaluate(image=>new URL(image.currentSrc).pathname.endsWith('/assets/avatars/personal/haldo-side-profile.webp')),
    'The Music Studio crew must load its real personal portrait while keeping the original logo separate.');

  await musicRoot.locator('[data-artist-profile-field="name"]').fill('HalDo Live Studio');
  await musicRoot.locator('[data-artist-profile-field="tagline"]').fill('Eine Stimme, viele Klangwelten.');
  await musicRoot.locator('[data-artist-profile-field="bio"]').fill('Künstlerprofil mit eigener Musikidentität.');
  await musicRoot.locator('[data-artist-profile-field="avatarMode"]').selectOption('cyborg');
  await musicRoot.locator('[data-artist-profile-status]').filter({hasText:'Künstlerprofil gespeichert'}).waitFor();
  const persistedArtistProfile=await page.evaluate(()=>window.HalDo.Store.get('music_studio_pro_v1').artistProfile);
  assert.deepEqual(persistedArtistProfile,{
    name:'HalDo Live Studio',
    tagline:'Eine Stimme, viele Klangwelten.',
    bio:'Künstlerprofil mit eigener Musikidentität.',
    avatarMode:'cyborg'
  });
  await musicRoot.locator('[data-artist-photo]').selectOption('selfie');
  await musicRoot.locator('[data-living-avatar-open]').click();
  const personalArtistAvatar=page.locator('[data-avatar-persona-root]').last();
  await personalArtistAvatar.waitFor({state:'visible',timeout:10000});
  const personalArtistAvatarPhoto=personalArtistAvatar.locator('[data-avatar-photo]');
  await personalArtistAvatarPhoto.evaluate(image=>image.decode());
  assert.ok(await personalArtistAvatarPhoto.evaluate(image=>new URL(image.currentSrc).pathname.endsWith('/assets/avatars/personal/haldo-selfie.webp')),
    'The selected personal selfie must load from the real Pages-compatible asset path.');
  const personalAvatarStage=personalArtistAvatar.locator('[data-avatar-stage]');
  assert.equal(await personalAvatarStage.getAttribute('data-avatar-persona'),'cyborg');
  const personalAvatarWindowId=await personalArtistAvatar.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(personalAvatarWindowId,'The artist avatar must open through the shared window manager.');
  await page.locator('.win-pro[id="'+personalAvatarWindowId+'"] .wc-close').click();
  await personalArtistAvatar.waitFor({state:'detached'});
  pass('Music Studio: artist profile persists and the selected personal portrait opens in the real shared Cyborg Avatar.');

  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('music','composing',{detail:'Test: Songbearbeitung läuft.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"]')?.getAttribute('data-hldp-phase')==='composing');
  assert.match(await liveMusicWorld.locator('[data-hldp-detail]').innerText(),/Test: Songbearbeitung/);
  assert.ok(await liveMusicWorld.locator('.hldp-world-member.is-active').count()>0,
    'Music crew activity must follow the canonical composing status.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('music','ready',{detail:'Test: Produktion abgeschlossen.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"]')?.getAttribute('data-hldp-phase')==='ready');
  assert.equal(await liveMusicWorld.locator('.hldp-world-member.is-active').count(),0,
    'Music crew activity must stop when the canonical status returns to ready.');
  pass('Music Live Production World: the canonical publish contract updates role activity and clears it after completion.');
  await selectMusicArea('Sequencer','Space');
  assert.equal(await musicRoot.locator('[data-tab="sequencer"]').getAttribute('aria-pressed'),'true');
  await selectMusicArea('Arrangement');
  assert.equal(await musicRoot.locator('[data-tab="arrangement"]').getAttribute('aria-pressed'),'true');
  assert.ok((await musicRoot.locator('#hdms-panel').innerText()).includes('Arrangement-Timeline'),
    'The shared App menu must switch the real central editor to the selected Arrangement view.');
  await selectMusicArea('Sequencer','Enter');
  assert.equal(await musicRoot.locator('[data-tab="sequencer"]').getAttribute('aria-pressed'),'true',
    'The menu editor item must also activate by keyboard Enter.');
  assert.equal(await musicRoot.locator('[data-tab="arrangement"]').getAttribute('aria-pressed'),'false');
  pass('App menu navigation switches the actual Music editor with pointer, Space and Enter, without a broad left rail.');
  const musicKey = 'music_studio_pro_v1';
  const musicBeforeFailure = await page.evaluate(key => localStorage.getItem(key), 'haldo_' + musicKey);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoRestoreStorage = original;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException('Injected Music Studio quota failure', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, 'haldo_' + musicKey);
  await musicRoot.locator('#hdms-bpm').fill('123');
  await musicRoot.locator('#hdms-bpm').dispatchEvent('change');
  await musicRoot.locator('#hdms-status').filter({hasText:'Speichern fehlgeschlagen'}).waitFor();
  assert.equal(await musicRoot.locator('#hdms-save').innerText(),'⚠ Nicht gespeichert');
  assert.equal(await page.evaluate(key => localStorage.getItem(key), 'haldo_' + musicKey),musicBeforeFailure,
    'A failed Music Studio write must not replace the last confirmed project.');
  await page.evaluate(() => {
    if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
    delete window.__haldoRestoreStorage;
  });
  pass('Music Studio: ein echter localStorage-Quota-Fehler wird angezeigt und der letzte bestätigte Projektstand bleibt erhalten.');

  await page.locator('.win-pro[id="' + musicWindowId + '"] .wc-close').click();
  await musicRoot.waitFor({state:'detached'});
  await page.locator('.win-pro[id="' + musicWindowId + '"]').waitFor({state:'detached'});
  pass('Music Studio: sein reales HalDo-Fenster kann geschlossen werden; die App-Ansicht wird entfernt.');

  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  const mobileMusicRoot=page.locator('.hdms-root').last();
  await mobileMusicRoot.waitFor({state:'visible'});
  await mobileMusicRoot.locator('#hdms-play').waitFor({state:'attached'});
  const mobileMusicWindowId=await mobileMusicRoot.evaluate(root=>root.closest('.win-pro')?.id||'');
  assert.ok(mobileMusicWindowId,'Mobile Music Studio must remain hosted by the shared window manager.');
  const musicMobileLayout=await mobileMusicRoot.locator('[data-hdms-shell]').evaluate(shell=>{
    const nav=shell.querySelector('[data-hdms-area="navigation"]');
    const editor=shell.querySelector('[data-hdms-area="editor"]');
    const context=shell.querySelector('[data-hdms-area="context"]');
    const rect=node=>{const box=node.getBoundingClientRect();return{left:box.left,right:box.right,top:box.top,bottom:box.bottom,width:node.clientWidth,display:getComputedStyle(node).display};};
    const box=shell.getBoundingClientRect();
    return {nav:rect(nav),editor:rect(editor),context:rect(context),width:shell.clientWidth,scrollWidth:shell.scrollWidth,left:box.left,right:box.right};
  });
  const mobileMusicMinimumWidth=Math.max(1,musicMobileLayout.width*.94);
  assert.equal(musicMobileLayout.nav.display,'none','The mobile Music rail must stay collapsed to preserve the work area.');
  for(const [name,area] of Object.entries({editor:musicMobileLayout.editor,context:musicMobileLayout.context})){
    assert.ok(area.width>=mobileMusicMinimumWidth,
      'At 390 px the Music Studio '+name+' must fill the available content width: '+JSON.stringify({musicMobileLayout,area,mobileMusicMinimumWidth}));
    assert.ok(area.left>=musicMobileLayout.left-8&&area.right<=musicMobileLayout.right+8,
      'Music Studio '+name+' must remain inside its mobile workspace: '+JSON.stringify({musicMobileLayout,area}));
  }
  assert.ok(musicMobileLayout.editor.bottom<=musicMobileLayout.context.top+3,
    'At 390 px Music Studio must stack editor and context in order: '+JSON.stringify(musicMobileLayout));
  assert.ok(musicMobileLayout.scrollWidth<=musicMobileLayout.width+1,
    'The compact Music Studio workspace must not create horizontal overflow: '+JSON.stringify(musicMobileLayout));
  const mobileMenuButton=page.locator('.win-pro[id="'+mobileMusicWindowId+'"] [data-hde-window-menu-button]');
  await mobileMenuButton.click();
  const mobileAppMenu=page.locator('.win-pro[id="'+mobileMusicWindowId+'"] [data-hde-window-menu-panel]');
  await mobileAppMenu.waitFor({state:'visible'});
  assert.equal(await mobileAppMenu.locator('[data-hde-menu-kind="navigation"]').count(),7,
    'All seven Music Studio work areas must remain available inside the compact mobile menu.');
  await page.locator('.win-pro[id="'+mobileMusicWindowId+'"] .wc-close').click();
  await mobileMusicRoot.waitFor({state:'detached'});
  await page.setViewportSize({width:1440,height:1000});
  pass('At 390 px Music Studio stacks navigation, editor and context with no horizontal overflow.');

  // Start real Web Audio playback, then close the production window. The studio's
  // MutationObserver must stop the sequencer and close its AudioContext.
  await page.evaluate(() => {
    const NativeAudioContext = window.AudioContext || window.webkitAudioContext;
    window.__NativeAudioContext = NativeAudioContext;
    window.__trackedMusicAudioContexts = [];
    function TrackedAudioContext(...args) {
      const context = new NativeAudioContext(...args);
      window.__trackedMusicAudioContexts.push(context);
      return context;
    }
    TrackedAudioContext.prototype = NativeAudioContext.prototype;
    Object.setPrototypeOf(TrackedAudioContext, NativeAudioContext);
    window.AudioContext = TrackedAudioContext;
  });
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  musicRoot = page.locator('.hdms-root').last();
  await musicRoot.waitFor({state:'visible'});
  await musicRoot.locator('#hdms-play').waitFor({state:'attached'});
  musicWindowId = await musicRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(musicWindowId);
  await musicRoot.locator('#hdms-demo').click();
  await musicRoot.locator('#hdms-play').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Arrangement läuft'}).waitFor();
  const activeAudioContexts = await page.evaluate(() =>
    window.__trackedMusicAudioContexts.map(context => context.state)
  );
  assert.ok(activeAudioContexts.some(state => state === 'running' || state === 'suspended'),
    'Music Studio did not create an AudioContext for playback: ' + JSON.stringify(activeAudioContexts));
  await page.locator('.win-pro[id="' + musicWindowId + '"] .wc-close').click();
  await musicRoot.waitFor({state:'detached'});
  await page.waitForFunction(() =>
    window.__trackedMusicAudioContexts.length > 0 &&
    window.__trackedMusicAudioContexts.every(context => context.state === 'closed'),
    null, {timeout:10000}
  );
  await page.evaluate(() => {
    if (window.__NativeAudioContext) window.AudioContext = window.__NativeAudioContext;
    delete window.__NativeAudioContext;
  });
  pass('Music Studio: beim Schließen des echten .win-pro-Fensters werden Wiedergabe, Timer und AudioContext beendet.');

  // VIDEO STUDIO — verify its persistent metadata path and object-URL cleanup.
  await page.evaluate(() => {
    const nativeCreate = URL.createObjectURL.bind(URL);
    const nativeRevoke = URL.revokeObjectURL.bind(URL);
    window.__videoCreatedUrls = [];
    window.__videoRevokedUrls = [];
    URL.createObjectURL = function (value) {
      const url = nativeCreate(value);
      window.__videoCreatedUrls.push(url);
      return url;
    };
    URL.revokeObjectURL = function (url) {
      if (window.__videoCreatedUrls.includes(url)) window.__videoRevokedUrls.push(url);
      return nativeRevoke(url);
    };
  });
  await page.evaluate(() => window.HalDo.VideoStudio.open());
  const videoRoot = page.locator('.hdvs-root').last();
  await videoRoot.waitFor({state:'visible'});
  await page.waitForTimeout(120);
  const videoWindowId = await videoRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(videoWindowId,'Video Studio root must resolve its actual .win-pro owner.');
  const videoWindow=page.locator('.win-pro[id="'+videoWindowId+'"]');
  const videoMenuButton=videoWindow.locator('[data-hde-window-menu-button]');
  await videoMenuButton.waitFor({state:'visible'});
  await videoMenuButton.click();
  const videoMenu=videoWindow.locator('[data-hde-window-menu-panel]');
  await videoMenu.waitFor({state:'visible'});
  const videoCommands=[
    'Videos importieren','Projektdatei sichern','Projektdatei öffnen',
    'Aktuellen Clip abspielen','Filmvorschau abspielen','Vorschau stoppen','Video exportieren'
  ];
  for(const label of videoCommands){
    assert.equal(await videoMenu.locator('[data-hde-menu-kind="action"]').filter({hasText:label}).count(),1,
      'The shared Video Studio menu must expose this real editor action: '+label);
  }
  assert.ok(await videoMenu.locator('[data-hde-menu-kind="action"]').count()>=7,
    'The shared Video menu may include additional discovered legacy actions; all seven required actions must remain present.');
  await videoMenu.locator('[data-hde-menu-kind="action"]').filter({hasText:'Videos importieren'}).click();
  await videoMenu.waitFor({state:'hidden'});
  assert.equal(await videoRoot.locator('#hdvs-files').count(),1,
    'The menu import action must route to the actual hidden file picker.');

  const liveVideoWorld=videoRoot.locator('[data-live-production-world="video"]');
  await liveVideoWorld.waitFor({state:'visible'});
  assert.equal(await liveVideoWorld.locator('[data-hldp-role-card]').count(),5,
    'Video Live Production World must show director, actors, camera team, editor and HalDo Cyborg.');
  assert.equal(await liveVideoWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]').count(),1,
    'The Video Studio Cyborg card must retain the personal portrait.');
  assert.equal(await liveVideoWorld.locator('.hldp-world-logo').getAttribute('src'),'./logo.png',
    'The shared video stage must retain the original HalDo logo.');
  const videoCrewPhoto=liveVideoWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]');
  await videoCrewPhoto.evaluate(image=>image.decode());
  assert.equal(await videoCrewPhoto.evaluate(image=>image.dataset.personalPhotoId),'side-profile');
  assert.ok(await videoCrewPhoto.evaluate(image=>new URL(image.currentSrc).pathname.endsWith('/assets/avatars/personal/haldo-side-profile.webp')),
    'The Video Studio crew must load its real personal portrait while keeping the original logo separate.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','preview',{detail:'Test: Szene läuft in Vorschau.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='preview');
  assert.match(await liveVideoWorld.locator('[data-hldp-status]').innerText(),/Videovorschau läuft/);
  assert.match(await liveVideoWorld.locator('[data-hldp-role-card="actors"] [data-hldp-role-status]').innerText(),/Darsteller im Quellvideo/);
  assert.ok(await liveVideoWorld.locator('.hldp-world-member.is-active').count()>0,
    'Video preview activity must be reflected by the director, camera and Cyborg roles.');
  await page.evaluate(()=>window.HalDo.LiveProductionWorld.publish('video','ready',{detail:'Test: Vorschau abgeschlossen.'}));
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="video"]')?.getAttribute('data-hldp-phase')==='ready');
  assert.equal(await liveVideoWorld.locator('.hldp-world-member.is-active').count(),0);
  pass('Video Live Production World: roles, source-only actors, original logo and canonical preview/ready states are verified.');

  assert.equal(await videoRoot.evaluate(root => !!root.closest('.window')),false);

  const videoKey = 'haldo_video_studio_pro_v1';
  const videoBeforeFailure = await page.evaluate(key => localStorage.getItem(key), 'haldo_' + videoKey);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoRestoreStorage = original;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException('Injected Video Studio quota failure', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, 'haldo_' + videoKey);
  await videoRoot.locator('#hdvs-title-text').fill('Nicht dauerhaft gespeicherter Titel');
  await videoRoot.locator('#hdvs-status').filter({hasText:'Speichern fehlgeschlagen'}).waitFor();
  assert.equal(await page.evaluate(key => localStorage.getItem(key), 'haldo_' + videoKey),videoBeforeFailure,
    'A failed Video Studio metadata write must preserve the last confirmed value.');
  await page.evaluate(() => {
    if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
    delete window.__haldoRestoreStorage;
  });
  await videoRoot.locator('#hdvs-title-text').fill('HalDo Video Speicher wieder verfügbar');
  await videoRoot.locator('#hdvs-status').filter({hasText:'Metadaten-Speicherung wiederhergestellt'}).waitFor();
  pass('Video Studio: Metadaten-Speicherfehler werden sichtbar; nach erfolgreichem Retry wird der Fehlerzustand aufgehoben.');

  // A deliberately invalid local video still produces an object URL. Closing the
  // real window must revoke every URL created by the editor.
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-invalid-video.webm',
    mimeType:'video/webm',
    buffer:Buffer.from([0,1,2,3,4,5,6,7,8,9,10,11])
  });
  await videoRoot.locator('.hdvs-clipname').filter({hasText:'haldo-invalid-video.webm'}).waitFor();
  await videoRoot.locator('#hdvs-status').filter({hasText:'kann dieser Browser nicht decodieren'}).waitFor();
  const createdBeforeClose = await page.evaluate(() => window.__videoCreatedUrls.slice());
  assert.ok(createdBeforeClose.length > 0,'Video import must create a Blob URL for the local file.');
  await page.locator('.win-pro[id="' + videoWindowId + '"] .wc-close').click();
  await videoRoot.waitFor({state:'detached'});
  await page.waitForFunction(() =>
    window.__videoCreatedUrls.length > 0 &&
    window.__videoCreatedUrls.every(url => window.__videoRevokedUrls.includes(url)),
    null, {timeout:10000}
  );
  const urlCleanup = await page.evaluate(() => ({
    created:window.__videoCreatedUrls.length,
    revoked:window.__videoRevokedUrls.length
  }));
  assert.equal(urlCleanup.revoked,urlCleanup.created);
  await page.evaluate(() => {
    delete window.__videoCreatedUrls;
    delete window.__videoRevokedUrls;
  });
  pass('Video Studio: beim Schließen des echten .win-pro-Fensters werden temporäre Video-Blob-URLs vollständig freigegeben.');

  // JARVIS — a rejected preference write must not leave the UI claiming success
  // or displaying a value that was never persisted.
  await page.evaluate(() => window.HalDo.Jarvis.open());
  const jarvisRoot = page.locator('.hdj-root').last();
  await jarvisRoot.waitFor({state:'visible'});
  const jarvisWindowId = await jarvisRoot.evaluate(root => root.closest('.win-pro')?.id || '');
  assert.ok(jarvisWindowId,'Jarvis must use the shared HalDo window manager.');
  await jarvisRoot.locator('[data-jarvis-tab="settings"]').click();
  const autoSpeak = jarvisRoot.locator('[data-jarvis-autospeak]');
  const previousAutoSpeak = await autoSpeak.isChecked();
  const jarvisKey = 'jarvis_v1_preferences';
  const jarvisBeforeFailure = await page.evaluate(key => localStorage.getItem(key), 'haldo_' + jarvisKey);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    window.__haldoRestoreStorage = original;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException('Injected Jarvis quota failure', 'QuotaExceededError');
      return original.call(this, storageKey, value);
    };
  }, 'haldo_' + jarvisKey);
  await autoSpeak.click();
  await page.waitForFunction(previous => {
    const input = document.querySelector('.hdj-root [data-jarvis-autospeak]');
    return input && input.checked === previous;
  }, previousAutoSpeak, {timeout:5000});
  assert.equal(await page.evaluate(key => localStorage.getItem(key), 'haldo_' + jarvisKey),jarvisBeforeFailure,
    'Failed Jarvis preference writes must not change the stored preference.');
  assert.match(await page.locator('#toasts').innerText(),/Jarvis-Einstellungen konnten nicht gespeichert werden/);
  await page.evaluate(() => {
    if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
    delete window.__haldoRestoreStorage;
  });
  await page.locator('.win-pro[id="' + jarvisWindowId + '"] .wc-close').click();
  await jarvisRoot.waitFor({state:'detached'});
  pass('Jarvis: bei einem Speicherfehler wird die Einstellung zurückgesetzt und kein falscher Erfolg angezeigt.');

  async function injectQuotaFailure(storageKey, label) {
    await page.evaluate(({storageKey,label}) => {
      const original = Storage.prototype.setItem;
      window.__haldoRestoreStorage = original;
      Storage.prototype.setItem = function (key, value) {
        if (key === storageKey) throw new DOMException('Injected ' + label + ' quota failure', 'QuotaExceededError');
        return original.call(this, key, value);
      };
    }, {storageKey,label});
  }
  async function restoreQuotaFailure() {
    await page.evaluate(() => {
      if (window.__haldoRestoreStorage) Storage.prototype.setItem = window.__haldoRestoreStorage;
      delete window.__haldoRestoreStorage;
    });
  }
  async function restoreRawStorage(key, raw) {
    await page.evaluate(({key,raw}) => {
      if (raw === null) localStorage.removeItem(key);
      else localStorage.setItem(key, raw);
    }, {key,raw});
  }

  async function injectStorageReadFailure(storageKey, label) {
    await page.evaluate(({storageKey,label}) => {
      const original = Storage.prototype.getItem;
      window.__haldoRestoreGetItem = original;
      Storage.prototype.getItem = function (key) {
        if (key === storageKey) {
          throw new DOMException('Injected ' + label + ' read failure', 'SecurityError');
        }
        return original.call(this, key);
      };
    }, {storageKey,label});
  }
  async function restoreStorageRead() {
    await page.evaluate(() => {
      if (window.__haldoRestoreGetItem) {
        Storage.prototype.getItem = window.__haldoRestoreGetItem;
      }
      delete window.__haldoRestoreGetItem;
    });
  }

  // NOTES — the editor must remain open with the user's text when quota is exhausted.
  await page.evaluate(() => window.HalDo.Notes.open());
  const notesRoot = page.locator('#nt-root');
  await notesRoot.waitFor({state:'visible'});
  await notesRoot.locator('#nt-new').click();
  await notesRoot.locator('#nt-title').fill('HalDo Storage Regression Note');
  await notesRoot.locator('#nt-body').fill('Dieser Text darf bei einem Schreibfehler nicht verschwinden.');
  const notesKey = 'haldo_haldo_notes_v1';
  const notesBefore = await page.evaluate(key => localStorage.getItem(key), notesKey);
  await injectQuotaFailure(notesKey,'Notes');
  await notesRoot.locator('#nt-save').click();
  const notesSaveError = notesRoot.locator('#nt-feedback');
  await notesSaveError.waitFor({state:'visible'});
  assert.match(await notesSaveError.innerText(),/Speichern fehlgeschlagen:/);
  assert.ok((await notesSaveError.innerText()).length > 24,'The inline error must explain why the note was not saved.');
  assert.equal(await notesRoot.locator('#nt-title').inputValue(),'HalDo Storage Regression Note');
  assert.equal(await notesRoot.locator('#nt-body').inputValue(),'Dieser Text darf bei einem Schreibfehler nicht verschwinden.');
  assert.equal(await page.evaluate(key => localStorage.getItem(key), notesKey),notesBefore);
  await restoreQuotaFailure();
  await notesRoot.locator('#nt-save').click();
  await notesRoot.getByText('HalDo Storage Regression Note',{exact:true}).waitFor();
  const notesStored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'[]'),notesKey);
  assert.ok(notesStored.some(note => note.title === 'HalDo Storage Regression Note'));
  await restoreRawStorage(notesKey,notesBefore);
  await notesRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await notesRoot.waitFor({state:'detached'});
  pass('Notes: Schreibfehler lassen den Entwurf sichtbar; nach erfolgreichem Retry wird die Notiz dauerhaft gespeichert.');

  // JOURNAL — private entries must not be discarded or reported as saved on quota failure.
  await page.evaluate(() => window.HalDo.Journal.open());
  const journalRoot = page.locator('.hjw-root').last();
  await journalRoot.waitFor({state:'visible'});
  await journalRoot.locator('[data-journal-new]').click();
  await journalRoot.locator('[data-journal-title]').fill('HalDo Journal Regression');
  await journalRoot.locator('[data-journal-content]').fill('Privater Testeintrag für den Speicherfehler.');
  const journalKey = 'haldo_haldo_journal_v1';
  const journalBefore = await page.evaluate(key => localStorage.getItem(key),journalKey);
  await injectQuotaFailure(journalKey,'Journal');
  await journalRoot.locator('[data-journal-form] button[type="submit"]').click();
  await page.locator('#toasts').getByText(/Journal-Eintrag konnte nicht gespeichert werden/).waitFor();
  assert.equal(await journalRoot.locator('[data-journal-title]').inputValue(),'HalDo Journal Regression');
  assert.equal(await journalRoot.locator('[data-journal-content]').inputValue(),'Privater Testeintrag für den Speicherfehler.');
  assert.equal(await page.evaluate(key => localStorage.getItem(key),journalKey),journalBefore);
  await restoreQuotaFailure();
  await journalRoot.locator('[data-journal-form] button[type="submit"]').click();
  await page.waitForFunction(({key,title}) => {
    try { return JSON.parse(localStorage.getItem(key)||'[]').some(entry=>entry.title===title); }
    catch (_) { return false; }
  },{key:journalKey,title:'HalDo Journal Regression'},{timeout:5000});
  await journalRoot.locator('[data-journal-select] strong').filter({hasText:'HalDo Journal Regression'}).waitFor();
  const journalStored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'[]'),journalKey);
  assert.ok(journalStored.some(entry => entry.title === 'HalDo Journal Regression'));
  await restoreRawStorage(journalKey,journalBefore);
  await journalRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await journalRoot.waitFor({state:'detached'});
  pass('Journal: ein privater Entwurf bleibt bei Quota-Fehlern erhalten und wird erst nach bestätigtem Schreiben übernommen.');

  // API KEYS — fail closed until account sessions and a server-side credential vault exist.
  const apiKey = 'haldo_haldo_api_keys_v1';
  const apiBefore = await page.evaluate(key => localStorage.getItem(key),apiKey);
  const legacyApiKeys = {
    openai:'HALDO_TEST_LEGACY_OPENAI_SECRET_DO_NOT_USE',
    deepgram:'HALDO_TEST_LEGACY_DEEPGRAM_SECRET_DO_NOT_USE'
  };
  await page.evaluate(({key,value})=>localStorage.setItem(key,JSON.stringify(value)),{key:apiKey,value:legacyApiKeys});
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const apiRoot = page.locator('#ak-root');
  await apiRoot.waitFor({state:'visible'});
  const apiText = await apiRoot.innerText();
  assert.match(apiText,/sichere Konten- und Schlüsselverwaltung ist noch nicht aktiv/i);
  assert.match(apiText,/Noch nicht eingerichtet/);
  assert.match(apiText,/OpenAI/);
  assert.match(apiText,/Deepgram/);
  assert.match(apiText,/Kurdish TTS/);
  assert.match(apiText,/TTS-Key/);
  assert.match(apiText,/Kurdish STT/);
  assert.match(apiText,/STT-Key/);
  assert.match(apiText,/Sorani ist beim Professional Voice Clone nicht verfügbar/);
  assert.doesNotMatch(apiText,/HALDO_TEST_LEGACY_(?:OPENAI|DEEPGRAM)_SECRET_DO_NOT_USE/);
  assert.equal(await apiRoot.locator('[data-provider]').count(),0,'The API center must not expose provider key inputs.');
  assert.equal(await apiRoot.locator('[data-save]').count(),0,'The API center must not offer local provider-key saving.');
  assert.equal(await apiRoot.locator('#ak-export').count(),0,'Plaintext provider-key export must be absent.');
  assert.equal(await apiRoot.locator('[data-legacy-key-warning]').count(),1,'Legacy plaintext entries must be clearly disclosed.');
  assert.match(await apiRoot.locator('[data-legacy-key-warning]').innerText(),/widerruft keinen Schlüssel beim jeweiligen Anbieter/i);

  // Dismissing the confirmation must preserve the local legacy values.
  page.once('dialog',dialog=>dialog.dismiss());
  await apiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await apiRoot.locator('[data-legacy-key-warning]').count(),1,
    'Cancelling legacy-key cleanup must keep the warning visible.');
  assert.deepEqual(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey),
    legacyApiKeys,
    'Cancelling legacy-key cleanup must not modify stored values.'
  );

  // A failed storage write must not produce a false cleanup success.
  await injectQuotaFailure(apiKey,'legacy-key cleanup');
  page.once('dialog',dialog=>dialog.accept());
  await apiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await apiRoot.locator('[data-legacy-key-warning]').count(),1,
    'A failed storage write must keep the legacy warning visible.');
  assert.deepEqual(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey),
    legacyApiKeys,
    'A failed storage write must leave the original legacy values intact.'
  );
  assert.match(await page.locator('#toasts .toast').last().innerText(),
    /Lokaler Alt-Key-Eintrag konnte nicht entfernt werden/i);
  await restoreQuotaFailure();

  // Only a confirmed, successful write may clear the local copies.
  page.once('dialog',dialog=>dialog.accept());
  await apiRoot.locator('[data-remove-legacy-keys]').click();
  await apiRoot.locator('[data-legacy-key-clean]').waitFor();
  const clearedLegacyState = await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey);
  assert.deepEqual(clearedLegacyState,{});
  assert.doesNotMatch(await page.evaluate(key=>localStorage.getItem(key)||'',apiKey),/HALDO_TEST_LEGACY_/);
  assert.equal(await apiRoot.locator('[data-provider]').count(),0);
  await apiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await apiRoot.waitFor({state:'detached'});

  // Corrupt legacy JSON must not be reported as an empty/clean key store.
  const corruptLegacyValue = 'HALDO_TEST_CORRUPT_SECRET_DO_NOT_DISPLAY';
  await page.evaluate(({key,value})=>localStorage.setItem(key,value),{key:apiKey,value:corruptLegacyValue});
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const corruptApiRoot = page.locator('#ak-root');
  await corruptApiRoot.waitFor({state:'visible'});
  const corruptApiText = await corruptApiRoot.innerText();
  assert.match(corruptApiText,/API-Key-Speicher nicht verifizierbar/i);
  assert.doesNotMatch(corruptApiText,/Keine alten lokalen Provider-Key-Einträge gefunden/i);
  assert.doesNotMatch(corruptApiText,/HALDO_TEST_CORRUPT_SECRET_DO_NOT_DISPLAY/);
  assert.equal(await corruptApiRoot.locator('[data-legacy-key-warning]').count(),1,
    'Corrupt legacy content must be surfaced as an unverified warning.');
  page.once('dialog',dialog=>dialog.accept());
  await corruptApiRoot.locator('[data-remove-legacy-keys]').click();
  await corruptApiRoot.locator('[data-legacy-key-clean]').waitFor();
  assert.deepEqual(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)||'{}'),apiKey),
    {},
    'Confirmed overwrite must replace an unreadable legacy value without exposing it.'
  );
  await restoreRawStorage(apiKey,apiBefore);
  await corruptApiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await corruptApiRoot.waitFor({state:'detached'});

  // A browser-level storage read denial must never look like an empty/clean key store.
  await injectStorageReadFailure(apiKey,'legacy-key store');
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const blockedApiRoot = page.locator('#ak-root');
  await blockedApiRoot.waitFor({state:'visible'});
  const blockedApiText = await blockedApiRoot.innerText();
  assert.match(blockedApiText,/API-Key-Speicher nicht verifizierbar/i);
  assert.match(blockedApiText,/Browser-Speicher ließ sich nicht auslesen/i);
  assert.doesNotMatch(blockedApiText,/Keine alten lokalen Provider-Key-Einträge gefunden/i);
  assert.equal(await blockedApiRoot.locator('[data-legacy-key-warning]').count(),1);
  page.once('dialog',dialog=>dialog.dismiss());
  await blockedApiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await blockedApiRoot.locator('[data-legacy-key-warning]').count(),1,
    'Cancelling an unreadable-storage cleanup must retain the warning.');
  page.once('dialog',dialog=>dialog.accept());
  await blockedApiRoot.locator('[data-remove-legacy-keys]').click();
  assert.equal(await blockedApiRoot.locator('[data-legacy-key-warning]').count(),1,
    'The store remains unverified while reads are still blocked.');
  await restoreStorageRead();
  await blockedApiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await blockedApiRoot.waitFor({state:'detached'});
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const readableApiRoot = page.locator('#ak-root');
  await readableApiRoot.waitFor({state:'visible'});
  await readableApiRoot.locator('[data-legacy-key-clean]').waitFor();
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),apiKey),'{}',
    'After storage reads recover, the confirmed overwrite must be visible as an empty legacy store.');
  await restoreRawStorage(apiKey,apiBefore);
  await readableApiRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await readableApiRoot.waitFor({state:'detached'});
  pass('API & Provider Center: no plaintext key form/export; cancelled/failed deletion preserves data; malformed and unreadable legacy storage is flagged and only overwritten after confirmation.');

  // CAMERA — simulate a local camera frame; failed photo writes must not play success or add a gallery item.
  await page.evaluate(() => {
    const mediaDevices = navigator.mediaDevices;
    window.__haldoCameraOriginalGetUserMedia = Object.getOwnPropertyDescriptor(mediaDevices,'getUserMedia');
    Object.defineProperty(mediaDevices,'getUserMedia',{
      configurable:true,
      value:async () => {
        const stream = new MediaStream();
        window.__haldoCameraMockReady = true;
        return stream;
      }
    });
    window.__haldoCameraVideoWidth = Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype,'videoWidth');
    window.__haldoCameraVideoHeight = Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype,'videoHeight');
    Object.defineProperty(HTMLVideoElement.prototype,'videoWidth',{configurable:true,get:()=>320});
    Object.defineProperty(HTMLVideoElement.prototype,'videoHeight',{configurable:true,get:()=>240});
    window.__haldoCameraDrawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(){};
    window.__haldoCameraToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function(){return 'data:image/jpeg;base64,AA==';};
  });
  const photosKey = 'haldo_photos_v1';
  const photosBefore = await page.evaluate(key => localStorage.getItem(key),photosKey);
  const photosBeforeCount = await page.evaluate(key => {
    try { const value=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(value)?value.length:0; }
    catch (_) { return 0; }
  },photosKey);
  await page.evaluate(() => window.HalDo.Camera.open());
  await page.locator('#cam-snap').waitFor({state:'visible'});
  await page.waitForFunction(() => window.__haldoCameraMockReady === true, null, {timeout:5000});
  // Let Camera.open() resume after its awaited getUserMedia() and bind the controls.
  await page.waitForTimeout(80);
  await injectQuotaFailure(photosKey,'Camera');
  await page.locator('#cam-snap').click();
  await page.locator('#toasts').getByText(/Foto konnte nicht gespeichert werden/).waitFor();
  assert.equal(await page.evaluate(key => localStorage.getItem(key),photosKey),photosBefore);
  await restoreQuotaFailure();
  await page.locator('#cam-snap').click();
  await page.waitForFunction(({key,count}) => {
    try { const value=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(value)&&value.length===count+1; }
    catch (_) { return false; }
  },{key:photosKey,count:photosBeforeCount},{timeout:5000});
  await restoreRawStorage(photosKey,photosBefore);
  await page.evaluate(() => {
    const mediaDevices=navigator.mediaDevices;
    if(window.__haldoCameraOriginalGetUserMedia)Object.defineProperty(mediaDevices,'getUserMedia',window.__haldoCameraOriginalGetUserMedia);
    else delete mediaDevices.getUserMedia;
    if(window.__haldoCameraVideoWidth)Object.defineProperty(HTMLVideoElement.prototype,'videoWidth',window.__haldoCameraVideoWidth);
    else delete HTMLVideoElement.prototype.videoWidth;
    if(window.__haldoCameraVideoHeight)Object.defineProperty(HTMLVideoElement.prototype,'videoHeight',window.__haldoCameraVideoHeight);
    else delete HTMLVideoElement.prototype.videoHeight;
    if(window.__haldoCameraDrawImage)CanvasRenderingContext2D.prototype.drawImage=window.__haldoCameraDrawImage;
    if(window.__haldoCameraToDataURL)HTMLCanvasElement.prototype.toDataURL=window.__haldoCameraToDataURL;
    delete window.__haldoCameraMockReady;
  });
  await page.locator('#cam-snap').evaluate(el => el.closest('.win-pro')?.querySelector('.wc-close')?.click());
  await page.locator('#cam-snap').waitFor({state:'detached'});
  pass('Camera: ein Foto wird bei Speicherfehlern nicht als Erfolg behandelt; nach Retry wird es gespeichert.');

  // v165 library — keep the new-entry form intact until the browser confirms persistence.
  await page.evaluate(() => window.HalDo.bibliothek.open());
  const libraryRoot = page.locator('.win-pro').filter({has:page.locator('.h165-field')}).last();
  const libraryTitle = libraryRoot.locator('input[name="title"]');
  await libraryTitle.waitFor({state:'visible'});
  await libraryTitle.fill('HalDo Bibliothek Storage Regression');
  await libraryRoot.locator('input[name="author"]').fill('HalDo CI');
  await libraryRoot.locator('input[name="category"]').fill('Regression');
  const libraryKey = 'haldo_v165_bibliothek';
  const libraryBefore = await page.evaluate(key => localStorage.getItem(key),libraryKey);
  await injectQuotaFailure(libraryKey,'v165 Bibliothek');
  await libraryRoot.locator('form').first().evaluate(form => form.requestSubmit());
  await page.locator('#toasts').getByText(/^Eintrag konnte nicht gespeichert werden\./).waitFor();
  assert.equal(await libraryTitle.inputValue(),'HalDo Bibliothek Storage Regression');
  assert.equal(await page.evaluate(key => localStorage.getItem(key),libraryKey),libraryBefore);
  await restoreQuotaFailure();
  await libraryRoot.locator('form').first().locator('button').click();
  const libraryRetryDebug = await page.evaluate(key => {
    const raw = localStorage.getItem(key);
    let parsed = null;
    try { parsed = JSON.parse(raw || 'null'); } catch (_) {}
    return {raw, parsed, storedViaHalDo:window.HalDo.Store.get('v165_bibliothek',null)};
  },libraryKey);
  console.log('DEBUG v165 Bibliothek retry: ' + JSON.stringify(libraryRetryDebug));
  assert.ok(Array.isArray(libraryRetryDebug.parsed) &&
    libraryRetryDebug.parsed.some(item=>item.title==='HalDo Bibliothek Storage Regression'),
    'v165 Bibliothek retry did not persist the new entry: ' + JSON.stringify(libraryRetryDebug));
  await restoreRawStorage(libraryKey,libraryBefore);
  await libraryRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  pass('Bibliothek v165: Formularinhalt bleibt bei einem fehlgeschlagenen Schreibvorgang erhalten und kann nach Retry gespeichert werden.');

  // v166 household — verify a storage failure is visible and the unsaved form is not cleared.
  await page.evaluate(() => window.HalDo.haushalt.open());
  const householdRoot = page.locator('.win-pro').filter({has:page.locator('#h166-home-form')}).last();
  const householdTitle = householdRoot.locator('input[name="title"]');
  await householdTitle.waitFor({state:'visible'});
  await householdTitle.fill('HalDo Haushalt Storage Regression');
  const householdKey = 'haldo_haldo_v166_household';
  const householdBefore = await page.evaluate(key => localStorage.getItem(key),householdKey);
  await injectQuotaFailure(householdKey,'v166 Haushalt');
  await householdRoot.locator('#h166-home-form').evaluate(form => form.requestSubmit());
  await page.locator('#toasts').getByText(/Haushaltsaufgabe konnte nicht gespeichert werden/).waitFor();
  assert.equal(await householdTitle.inputValue(),'HalDo Haushalt Storage Regression');
  assert.equal(await page.evaluate(key => localStorage.getItem(key),householdKey),householdBefore);
  await restoreQuotaFailure();
  await householdRoot.locator('#h166-home-form').locator('button').click();
  const householdRetryDebug = await page.evaluate(key => {
    const raw = localStorage.getItem(key);
    let parsed = null;
    try { parsed = JSON.parse(raw || 'null'); } catch (_) {}
    return {raw, parsed, storedViaHalDo:window.HalDo.Store.get('haldo_v166_household',null)};
  },householdKey);
  console.log('DEBUG v166 household retry: ' + JSON.stringify(householdRetryDebug));
  assert.ok(Array.isArray(householdRetryDebug.parsed) &&
    householdRetryDebug.parsed.some(item=>item.title==='HalDo Haushalt Storage Regression'),
    'v166 household retry did not persist the new task: ' + JSON.stringify(householdRetryDebug));
  await restoreRawStorage(householdKey,householdBefore);
  await householdRoot.evaluate(root => root.closest('.win-pro')?.querySelector('.wc-close')?.click());
  pass('Haushaltsmanager v166: fehlgeschlagene Speicherungen werden angezeigt und die Aufgabe bleibt im Formular erhalten.');

  assert.deepEqual(pageErrors,[], 'Ungefangene Browserfehler in der echten HalDo-Haupt-Shell: ' + pageErrors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler während der Speicher-, Fenster-, Audio-, Video- und Jarvis-Regressionen.');
  console.log('RESULT ' + checks.length + '/' + checks.length + ' echte HalDo-Haupt-Shell-Integrationschecks bestanden.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

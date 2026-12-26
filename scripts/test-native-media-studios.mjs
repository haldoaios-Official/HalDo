import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const productionHtml = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
for (const script of ['music-cultural-catalog.js', 'music-studio-pro.js', 'video-studio-pro.js']) {
  const count = productionHtml.split(script).length - 1;
  assert.equal(count, 1, 'Die aktive Haupt-Shell muss ' + script + ' genau einmal laden.');
}
const liveWorldCount = productionHtml.split('haldo-live-production-world.js').length - 1;
assert.equal(liveWorldCount, 1, 'Die gemeinsame Live Production World muss die Haupt-Shell genau einmal laden.');
const mediaWorkflow = await fs.readFile(path.join(ROOT, '.github/workflows/validate-media-studios.yml'), 'utf8');
const pushPaths = mediaWorkflow.match(/push:\s*\n\s+branches:\s*\[main\]\s*\n\s+paths:\s*\n([\s\S]*?)(?=\n  pull_request:)/)?.[1] || '';
const pullRequestPaths = mediaWorkflow.match(/pull_request:\s*\n\s+branches:\s*\[main\]\s*\n\s+paths:\s*\n([\s\S]*?)(?=\npermissions:)/)?.[1] || '';
const liveWorldPathPattern = /HalDo\/apps\/shared\/haldo-live-production-world\.js/;
assert.match(pushPaths, liveWorldPathPattern, 'Reine Änderungen an der gemeinsamen Live Production World müssen den Push-Medienworkflow auslösen.');
assert.match(pullRequestPaths, liveWorldPathPattern, 'Reine Änderungen an der gemeinsamen Live Production World müssen den PR-Medienworkflow auslösen.');

const server = http.createServer((_req, res) => {
  res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
  res.end('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
});
let browser;
let fixtureDir;
const checks = [];
const errors = [];
function pass(label) {
  checks.push(label);
  console.log('PASS ' + label);
}

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({
    headless:true,
    args:['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
  });
  const page = await browser.newPage({acceptDownloads:true, viewport:{width:1440,height:1000}});
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(15000);
  await page.goto('http://127.0.0.1:' + address.port + '/', {waitUntil:'domcontentloaded'});
  await page.context().grantPermissions(['microphone'], {origin:'http://127.0.0.1:' + address.port});

  // The actual production files are loaded unchanged. Only the HalDo host boundary
  // (window manager, persistent store and toast) is isolated for deterministic tests.
  await page.evaluate(() => {
    const store = new Map();
    window.__haldoTestStore = store;
    window.__haldoTestWindows = [];
    const appPhotoOverrides = new Map();
    window.HalDo = {
      Store: {
        get(key, fallback) {
          return store.has(key) ? structuredClone(store.get(key)) : fallback;
        },
        set(key, value) {
          store.set(key, structuredClone(value));
          return true;
        },
        remove(key) {
          return store.delete(key);
        },
        setOrThrow(key, value) {
          const stored = this.set(key, value);
          if (stored === false) throw new Error('Der HalDo-Speicher hat den Schreibvorgang abgelehnt.');
          return true;
        }
      },
      Win: {
        open(title, html) {
          const win = document.createElement('section');
          win.className = 'window';
          win.setAttribute('aria-label', title);
          win.innerHTML = html;
          document.body.appendChild(win);
          window.__haldoTestWindows.push(win);
          return win;
        }
      },
      Toast: {show() {}},
      LivingAvatar: {
        open(persona, options={}){
          window.__haldoLivingAvatarOpenCount=(window.__haldoLivingAvatarOpenCount||0)+1;
          window.__haldoLivingAvatarPersona=persona;
          window.__haldoLivingAvatarAppId=options.appId||null;
          const photoLibrary=window.HalDo&&window.HalDo.PersonalPhotoLibrary;
          window.__haldoLivingAvatarPhotoId=photoLibrary&&options.appId&&typeof photoLibrary.getForApp==='function'
            ?(photoLibrary.getForApp(options.appId)?.id||null):null;
          return true;
        },
        setState(state){window.__haldoLivingAvatarState=state;return true;}
      },
      PersonalPhotoLibrary: {
        list(){return [
          {id:'portrait',label:'Originalporträt',alt:'HalDo persönliches Porträt',src:'assets/avatars/personal/haldo-portrait.webp'},
          {id:'side-profile',label:'Seitenprofil',alt:'HalDo persönliches Seitenprofil',src:'assets/avatars/personal/haldo-side-profile.webp'},
          {id:'selfie',label:'Selfie',alt:'HalDo persönliches Selfie',src:'assets/avatars/personal/haldo-selfie.webp'},
          {id:'three-quarter-profile',label:'Dreiviertelprofil',alt:'HalDo persönliches Dreiviertelprofil',src:'assets/avatars/personal/haldo-three-quarter-profile.webp'}
        ];},
        getAsset(id){return this.list().find(photo=>photo.id===id)||null;},
        getForApp(appId){return this.getAsset(appPhotoOverrides.get(String(appId||'').toLowerCase())||'side-profile');},
        selectForApp(appId,id){
          const photo=this.getAsset(id);
          if(!appId||!photo)return null;
          appPhotoOverrides.set(String(appId).toLowerCase(),id);
          return photo;
        },
        getForPersona(persona){var ids={ai:'portrait',ki:'side-profile',jarvis:'selfie',cyborg:'three-quarter-profile',robot:'three-quarter-profile',hologram:'portrait'};return this.getAsset(ids[persona]||'portrait');},
        select(id){var photo=this.getAsset(id);if(photo)window.__haldoSelectedPersonalPhotoId=id;return photo;},
        getSelected(){return this.getAsset(window.__haldoSelectedPersonalPhotoId||'portrait');},
        sync(root, appId) {
          window.__hldpPhotoSyncCalls = window.__hldpPhotoSyncCalls || [];
          root.querySelectorAll('img[data-avatar-photo]').forEach(image => {
            image.dataset.hldpPhotoSynced = appId;
          });
          window.__hldpPhotoSyncCalls.push({appId, count:root.querySelectorAll('img[data-avatar-photo]').length});
        }
      },
      Registry: {featured:[]},
      Launch(app) { if (app && app.open) app.open(); }
    };
  });

  await page.addScriptTag({path:path.join(ROOT, 'HalDo/apps/music-studio-pro/music-cultural-catalog.js')});
  await page.addScriptTag({path:path.join(ROOT, 'HalDo/apps/music-studio-pro/music-studio-pro.js')});
  await page.addScriptTag({path:path.join(ROOT, 'HalDo/apps/video-studio-pro/video-studio-pro.js')});
  await page.addScriptTag({path:path.join(ROOT, 'HalDo/apps/shared/haldo-live-production-world.js')});
  const registered = await page.evaluate(() => ({
    music:typeof HalDo.MusicStudio?.open === 'function' && HalDo['music-studio'] === HalDo.MusicStudio,
    video:typeof HalDo.VideoStudio?.open === 'function' && HalDo['video-studio'] === HalDo.VideoStudio
  }));
  assert.deepEqual(registered, {music:true, video:true});
  assert.equal(await page.evaluate(() => typeof HalDo.LiveProductionWorld?.publish), 'function', 'Gemeinsamer Live-Production-Statusdienst muss registriert sein.');
  pass('Aktive Music-/Video-Module und gemeinsamer Live-Production-Statusdienst registrieren.');

  // MUSIC STUDIO — actual sequencer, arrangement, song-composer contract and media exports.
  await page.evaluate(() => HalDo.MusicStudio.open());
  const musicRoot = page.locator('.hdms-root').last();
  await musicRoot.waitFor({state:'visible'});
  // Wait until the studio has completed its delayed first render and published provider readiness.
  await page.waitForFunction(root => root && root.getAttribute('data-hdms-ready') === 'true', await musicRoot.elementHandle());
  const musicWorld = musicRoot.locator('[data-live-production-world="music"]');
  await musicWorld.waitFor({state:'visible'});
  const initialMusicProviderState=await page.evaluate(()=>{
    const services=window.HalDoServices||{};
    const unified=services.music;
    const local=services.musicLocal;
    const api=unified&&unified!==local&&typeof unified.generateSong==='function'
      ?unified
      :local&&typeof local.generateSong==='function'?local
      :unified&&typeof unified.generateSong==='function'?unified:null;
    const status=api&&typeof api.getStatus==='function'?api.getStatus():null;
    return {connected:!!api,audioReady:status?.audioReady};
  });
  const expectedInitialMusicPhase=!initialMusicProviderState.connected
    ?'not-configured'
    :initialMusicProviderState.audioReady===false?'unavailable':'ready';
  assert.equal(await musicWorld.getAttribute('data-hldp-phase'),expectedInitialMusicPhase,
    'The Music Live Stage must reflect the provider actually registered in this native test harness.');
  const musicPersonaButtons=musicWorld.locator('[data-hldp-persona]');
  assert.equal(await musicPersonaButtons.count(),6,'Music Live Stage must expose AI, KI, Jarvis, Cyborg, Robot and Hologramm.');
  const personaPhotoPaths={ai:'assets/avatars/personal/haldo-portrait.webp',ki:'assets/avatars/personal/haldo-side-profile.webp',jarvis:'assets/avatars/personal/haldo-selfie.webp',cyborg:'assets/avatars/personal/haldo-three-quarter-profile.webp',robot:'assets/avatars/personal/haldo-three-quarter-profile.webp',hologram:'assets/avatars/personal/haldo-portrait.webp'};
  for(const [persona,expectedPath] of Object.entries(personaPhotoPaths)){
    const personaButton=musicWorld.locator('[data-hldp-persona="'+persona+'"]');
    assert.equal(await personaButton.locator('img').getAttribute('src'),expectedPath,'Studio persona must use its saved personal photo profile: '+persona);
  }
  await musicWorld.locator('[data-hldp-persona="jarvis"]').click();
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarOpenCount),1,'A studio persona shortcut must open the canonical Living Avatar exactly once.');
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarPersona),'jarvis');
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('haldo:identity:activity',{detail:{activity:'speaking'}})));
  assert.equal(await musicWorld.getAttribute('data-hldp-identity-state'),'speaking');
  assert.match(await musicWorld.locator('[data-hldp-identity-state-label]').innerText(),/Spricht/);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('haldo:identity:activity',{detail:{activity:'idle'}})));
  assert.equal(await musicWorld.getAttribute('data-hldp-identity-state'),'idle');
  pass('Music Live Stage: six echte persönliche Rollenbilder starten den gemeinsamen Living Avatar; Sprechzustand folgt dem Identity Bridge Ereignis.');
  const musicPerformerPhoto = musicWorld.locator('[data-hldp-role-card="performer"] img[data-avatar-photo]');
  await musicPerformerPhoto.waitFor({state:'attached'});
  assert.equal(await musicPerformerPhoto.getAttribute('data-avatar-app'),'music-studio');
  assert.equal(await musicPerformerPhoto.getAttribute('data-hldp-photo-synced'),'music-studio');
  assert.equal(await musicWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]').count(),0,
    'The Cyborg coordination role must not create a duplicate portrait; the performer owns the personal stage photo.');
  const musicStageToggle = musicWorld.locator('[data-hldp-toggle]');
  await musicStageToggle.click();
  assert.equal(await musicStageToggle.getAttribute('aria-expanded'),'false');
  assert.equal(await musicWorld.locator('[data-hldp-body]').evaluate(node=>node.hidden),true);
  await musicStageToggle.click();
  assert.equal(await musicWorld.locator('[data-hldp-body]').evaluate(node=>node.hidden),false);
  await page.setViewportSize({width:390,height:844});
  const mobileMusicStage = await musicWorld.evaluate(node=>({clientWidth:node.clientWidth,scrollWidth:node.scrollWidth}));
  assert.ok(mobileMusicStage.scrollWidth<=mobileMusicStage.clientWidth+1,'Live Production World must not overflow at 390px: '+JSON.stringify(mobileMusicStage));
  await page.setViewportSize({width:1440,height:1000});
  pass('Music Live Stage: persönliches Foto-Performer-Porträt wird über die gemeinsame Foto-Bibliothek zugeordnet; Ein-/Ausklappen und 390px-Mobile-Layout funktionieren.');
  // Music Studio mounts its panel and binds event handlers after an 80 ms host-window
  // delay. Waiting for the first rendered Pattern selector prevents an early click
  // from racing the production initialization.
  await musicRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await musicRoot.locator('[data-tab="song"]').click();
  const songControlAudit=await musicRoot.evaluate(node=>{
    const controls=Array.from(node.querySelectorAll('[data-artist-profile-field],[data-song-field],[data-song-instrument]'));
    const missing=controls.filter(control=>{
      const hasVisibleLabel=Array.from(control.labels||[]).some(label=>String(label.textContent||'').trim());
      return !hasVisibleLabel&&!String(control.getAttribute('aria-label')||'').trim();
    }).map(control=>({tag:control.tagName,field:control.getAttribute('data-song-field')||control.getAttribute('data-song-instrument')||''}));
    const selectors=controls.map(control=>{
      if(control.hasAttribute('data-artist-profile-field'))return 'data-artist-profile-field='+control.getAttribute('data-artist-profile-field');
      if(control.hasAttribute('data-song-field'))return 'data-song-field='+control.getAttribute('data-song-field');
      if(control.hasAttribute('data-song-instrument'))return 'data-song-instrument='+control.getAttribute('data-song-instrument');
      return 'unmapped';
    });
    const ids=controls.map(control=>control.id);
    return {
      controlCount:controls.length,selectors,missing,
      missingIds:controls.filter(control=>!control.id).map(control=>selectors[controls.indexOf(control)]),
      duplicateIds:ids.filter((id,index)=>ids.indexOf(id)!==index)
    };
  });
  const expectedSongMetadataSelectors=[
    'data-artist-profile-field=name','data-artist-profile-field=tagline','data-artist-profile-field=avatarMode','data-artist-profile-field=bio',
    'data-song-field=profile','data-song-field=prompt','data-song-field=lyrics','data-song-field=language',
    'data-song-field=genre','data-song-field=mood','data-song-field=voice','data-song-field=creationMode',
    'data-song-field=style','data-song-field=regionalForm','data-song-field=voiceRange','data-song-field=voiceTone',
    'data-song-field=voiceDelivery','data-song-field=voiceCount','data-song-field=editSection','data-song-field=customStyle',
    'data-song-field=structure','data-song-field=keyScale','data-song-field=timeSignature','data-song-field=duration',
    'data-song-field=bpm','data-song-field=autoArrange'
  ];
  const expectedInstrumentSelectors=await page.evaluate(()=>window.HalDoMusicCatalog.instruments
    .slice().sort((a,b)=>a.name.localeCompare(b.name,'de')).map(item=>'data-song-instrument='+item.id));
  assert.deepEqual(songControlAudit.selectors.slice(0,expectedSongMetadataSelectors.length),expectedSongMetadataSelectors,
    'The Song Studio must expose every song/artist metadata field exactly once.');
  const durationFieldLabel=await musicRoot.locator('[data-song-field="duration"]').evaluate(element=>
    Array.from(element.labels||[]).map(label=>label.textContent||'').join(' '));
  assert.match(durationFieldLabel,/Songdauer\s*\(Min:Sek\)/,
    'The Song Studio duration label must make clear that the selector uses minutes and seconds.');
  assert.deepEqual(songControlAudit.selectors.slice(expectedSongMetadataSelectors.length),expectedInstrumentSelectors,
    'Every catalogue instrument must appear as exactly one selectable checkbox in the Song Studio.');
  assert.equal(await musicRoot.locator('[data-song-instrument]').count(),expectedInstrumentSelectors.length,
    'The rendered instrument picker must include the complete unique cultural catalogue.');
  const genreOptions=await musicRoot.locator('[data-song-field="genre"] option').evaluateAll(options=>options.map(option=>({value:option.value,label:option.textContent||''})));
  for(const genre of ['afrobeat','highlife','amapiano','schlager','ndw','klezmer','britpop','k-pop','j-pop','bossa-nova','reggaeton','choro','bandari','balkan-brass']){
    assert.ok(genreOptions.some(option=>option.value===genre),'The genre catalogue must include '+genre+'.');
  }
  assert.ok(genreOptions.find(option=>option.value==='afrobeat').label.includes('Afrika'),
    'Genre choices must expose their culture/region context.');
  assert.ok(genreOptions.find(option=>option.value==='choro').label.includes('Lateinamerika'),
    'Brazilian Choro must appear under the Latin American region.');
  const dudukFamilies=await page.evaluate(()=>{
    const list=window.HalDoMusicCatalog.instruments;
    const get=id=>list.find(item=>item.id===id);
    return {
      armenian:get('duduk')?.family||'',
      balkan:get('duduk-balkan')?.family||'',
      qernete:get('qernete')?.family||''
    };
  });
  assert.match(dudukFamilies.armenian,/Doppelrohrblatt/,
    'The Armenian Duduk must be classified as a double-reed short oboe.');
  assert.match(dudukFamilies.balkan,/Blockflöte|Schnabelflöte/,
    'The Balkan Duduk must be kept separate as a duct/block flute.');
  assert.match(dudukFamilies.qernete,/Doppelrohrblatt/,
    'The Kurdish Qernête must remain separately selectable as its own double-reed entry.');
  const formLabels=await musicRoot.locator('[data-song-field="regionalForm"] option').evaluateAll(options=>options.map(option=>option.textContent||''));
  assert.ok(formLabels.some(label=>label.includes('Qewl / Qawl')&&label.includes('Êzîdî')),
    'Sacred forms must retain their culture in the selectable label.');
  const formOptions=await musicRoot.locator('[data-song-field="regionalForm"] option').evaluateAll(options=>options.map(option=>option.value));
  for(const form of ['qewl','beyt','dengbej','govend','lawik','payizok','halay','horon','zeybek','maqam','gamelan-ensemble','choro-brazil']){
    assert.ok(formOptions.includes(form),'The regional form catalogue must include '+form+'.');
  }
  assert.deepEqual(songControlAudit.missingIds,[],
    'Every Song Studio field and instrument checkbox must have a stable unique DOM ID.');
  assert.deepEqual(songControlAudit.missing,[],
    'Every Song Studio input, select and textarea must have an associated visible label or a non-empty accessible name.');
  assert.deepEqual(songControlAudit.duplicateIds,[],
    'Song Studio field IDs must be unique within the active studio window.');
  pass('Music Studio: complete A–Z instrument, genre and regional form catalogue is rendered with unique labelled controls.');
  assert.deepEqual(songControlAudit.missingIds,[],
    'Every Song Studio field and instrument checkbox must have a stable unique DOM ID.');
  assert.deepEqual(songControlAudit.missing,[],
    'Every Song Studio input, select and textarea must have an associated visible label or a non-empty accessible name.');
  assert.deepEqual(songControlAudit.duplicateIds,[],
    'Song Studio field IDs must be unique within the active studio window.');
  const instrumentSearch=musicRoot.locator('[data-song-instrument-search]');
  await instrumentSearch.fill('tembûr');
  assert.equal(await musicRoot.locator('[data-instrument-option]:visible').count(),1,
    'Instrument text search must filter the catalogue without removing catalogue entries.');
  assert.equal(await musicRoot.locator('[data-song-instrument="tembur"]').isVisible(),true,
    'The filtered Tembûr choice must remain selectable.');
  await instrumentSearch.fill('Lateinamerika');
  assert.equal(await musicRoot.locator('[data-song-instrument="quena"]').isVisible(),true,
    'Instrument search must also match the region name, not only instrument or family names.');
  await instrumentSearch.fill('');
  await musicRoot.locator('[data-song-instrument-region]').selectOption('ezidi');
  assert.equal(await musicRoot.locator('[data-song-instrument="tembur"]').isVisible(),true,
    'The culture filter must preserve the matching Êzîdî Tembûr option.');
  await musicRoot.locator('[data-song-instrument-region]').selectOption('');
  pass('Music Studio: instrument catalogue search and regional filtering preserve selectable entries.');
    pass('Music Studio Song Studio: Songidee, Lyrics, Parameter und Instrumente besitzen korrekte Feldbeschriftungen.');
  assert.equal(await musicRoot.locator('.hdms-song-avatar-photo').getAttribute('src'),'assets/avatars/personal/haldo-side-profile.webp',
    'The artist avatar must use the personal HalDo portrait selected for the music app.');
  await musicRoot.locator('[data-artist-photo]').selectOption('selfie');
  assert.equal(await musicRoot.locator('.hdms-song-avatar-photo').getAttribute('src'),'assets/avatars/personal/haldo-selfie.webp');
  assert.equal((await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').artistPhotoId)),'selfie');
  assert.equal(await page.evaluate(()=>window.HalDo.PersonalPhotoLibrary.getForApp('music-studio').id),'selfie',
    'The shared photo library must retain the music app-specific selfie override after rerender.');
  await musicRoot.locator('[data-artist-photo]').selectOption('side-profile');
  await musicRoot.locator('[data-artist-profile-field="name"]').fill('HalDo Music');
  await musicRoot.locator('[data-artist-profile-field="tagline"]').fill('Musik aus einer gemeinsamen Identität.');
  await musicRoot.locator('[data-artist-profile-field="bio"]').fill('Persönliches Künstlerprofil für HalDo.');
  await musicRoot.locator('[data-artist-profile-field="avatarMode"]').selectOption('cyborg');
  await musicRoot.locator('[data-artist-profile-status]').filter({hasText:'Künstlerprofil gespeichert'}).waitFor();
  const savedArtistProfile=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').artistProfile);
  assert.deepEqual(savedArtistProfile,{
    name:'HalDo Music',
    tagline:'Musik aus einer gemeinsamen Identität.',
    bio:'Persönliches Künstlerprofil für HalDo.',
    avatarMode:'cyborg'
  });
  await musicRoot.locator('[data-living-avatar-open]').click();
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarOpenCount),2);
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarPersona),'cyborg');
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarAppId),'music-studio');
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarPhotoId),'side-profile',
    'Opening the LivingAvatar must resolve the app-specific photo override, not the global photo selection.');
  pass('Music Studio: editable artist name, tagline, biography and avatar persona persist; the saved portrait opens in the canonical photo-backed LivingAvatar.');
  const creationModeOptions=await musicRoot.locator('[data-song-field="creationMode"] option').evaluateAll(options=>
    options.map(option=>({value:option.value,label:option.textContent||'',disabled:option.disabled}))
  );
  const supportedCreationModes=['auto','description-to-song','lyrics-to-song','instrumental-first','with-vocals'];
  for(const mode of supportedCreationModes){
    const option=creationModeOptions.find(item=>item.value===mode);
    assert.ok(option&&!option.disabled,'Supported provider mode must stay selectable: '+mode);
  }
  for(const mode of ['voice-first','hummed-melody','single-track','midi-notes','develop-existing','section-replace','style-variants','karaoke','extend-song']){
    const option=creationModeOptions.find(item=>item.value===mode);
    assert.ok(option&&option.disabled,'Unsupported mode must remain visible but disabled: '+mode);
    assert.match(option.label,/noch nicht verfügbar/i);
  }
  assert.equal(await musicRoot.locator('[data-song-field="creationMode"] option[value="with-vocals"]').count(),1,
    'The working with-vocals path must have one explicit selectable mode.');
  const durationValues=await musicRoot.locator('[data-song-field="duration"] option').evaluateAll(options=>options.map(option=>Number(option.value)));
  assert.ok(durationValues.includes(300)&&durationValues.includes(600),
    'The AI song composer must expose five-minute and ten-minute durations.');
  await musicRoot.locator('[data-song-field="duration"]').selectOption('300');
  assert.equal((await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft.duration)),300);
  await musicRoot.locator('[data-song-field="profile"]').selectOption('ezidi-fusion');
  await musicRoot.locator('#hdms-song-profile-apply').click();
  const appliedProfile=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft);
  assert.equal(appliedProfile.profile,'ezidi-fusion');
  assert.equal(appliedProfile.style,'traditional');
  assert.equal(appliedProfile.creationMode,'with-vocals');
  await musicRoot.locator('[data-song-profile-name]').fill('Mein eigenes Studio-Profil');
  await musicRoot.locator('#hdms-song-profile-save').click();
  const storedProfile=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').customSongProfile);
  assert.equal(storedProfile.name,'Mein eigenes Studio-Profil');
  await musicRoot.locator('[data-song-field="profile"]').selectOption('custom');
  await musicRoot.locator('#hdms-song-profile-apply').click();
  assert.equal((await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft.profile)),'custom');
  pass('Music Studio: named production profiles save, apply and reload; song targets reach ten minutes.');
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-generate').count(),1,
    'The Song Studio must expose exactly one unique lyrics-generation control.');
  assert.equal(await musicRoot.locator('#hdms-song-lyrics-generate').isDisabled(),true,
    'AI lyrics generation must stay disabled when there is no music backend adapter.');
  assert.equal(await musicRoot.locator('#hdms-song-generate').isDisabled(),true,
    'AI audio generation must stay disabled when there is no music backend adapter.');
  assert.match(await musicRoot.locator('#hdms-song-status').textContent(),/kein KI-Audio-Backend verbunden/i);
  await musicRoot.locator('[data-song-field="prompt"]').fill('Ein Lied über Heimat, Liebe und Hoffnung.');
  const firstLyrics='[Strophe 1] Heimat klingt im Abendwind, unsere Hoffnung trägt uns weiter. [Refrain] Wir bleiben zusammen.';
  await musicRoot.locator('[data-song-field="lyrics"]').fill(firstLyrics);
  await musicRoot.locator('[data-song-field="bpm"]').fill('103');
  await musicRoot.locator('[data-song-field="duration"]').selectOption('300');
  await musicRoot.locator('[data-song-field="creationMode"]').selectOption('lyrics-to-song');
  await musicRoot.locator('[data-song-field="style"]').selectOption('arabesk');
  await musicRoot.locator('[data-song-field="regionalForm"]').selectOption('halay');
  await musicRoot.locator('[data-song-field="voiceRange"]').selectOption('high');
  await musicRoot.locator('[data-song-field="voiceTone"]').selectOption('warm');
  await musicRoot.locator('[data-song-field="voiceDelivery"]').selectOption('singing');
  const songLanguageOptions=await musicRoot.locator('[data-song-field="language"] option').evaluateAll(options=>options.map(option=>({value:option.value,label:option.textContent.trim()})));
  assert.equal(songLanguageOptions.filter(option=>option.value==='la'&&/Latein/.test(option.label)).length,1,
    'Latin must appear exactly once as a clearly labelled Song Studio language option.');
  assert.equal(songLanguageOptions.filter(option=>option.value==='ru'&&/Russisch/.test(option.label)).length,1,
    'Russian must appear exactly once as a clearly labelled Song Studio language option.');
  await musicRoot.locator('[data-song-field="language"]').selectOption('la');
  assert.equal((await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft.language)),'la',
    'The Latin language choice must survive the normal Song Studio change/save path.');
  await musicRoot.locator('[data-song-field="language"]').selectOption('ru');
  assert.equal((await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft.language)),'ru',
    'The Russian language choice must survive the normal Song Studio change/save path.');
  await musicRoot.locator('[data-song-field="language"]').selectOption('ku-kmr');
  await musicRoot.locator('[data-song-field="genre"]').selectOption('ezidi');
  // Replace preset leftovers with an explicit, deterministic test instrument set.
  {
    const checkedInstrumentIds=await musicRoot.locator('[data-song-instrument]:checked').evaluateAll(nodes=>
      nodes.map(node=>node.getAttribute('data-song-instrument')).filter(Boolean)
    );
    for(const id of checkedInstrumentIds){
      await musicRoot.locator('[data-song-instrument="'+id+'"]').uncheck();
    }
  }
  for(const id of ['tembur','daf','duduk'])await musicRoot.locator('[data-song-instrument="'+id+'"]').check();
  const savedSongDraft=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft);
  assert.equal(savedSongDraft.prompt,'Ein Lied über Heimat, Liebe und Hoffnung.');
  assert.equal(savedSongDraft.lyrics,firstLyrics,'The editable lyric text must be persisted with the song draft.');
  assert.equal(savedSongDraft.bpm,103);
  assert.equal(savedSongDraft.language,'ku-kmr');
  assert.equal(savedSongDraft.genre,'ezidi');
  assert.equal(savedSongDraft.duration,300);
  assert.equal(savedSongDraft.creationMode,'lyrics-to-song');
  assert.equal(savedSongDraft.style,'arabesk');
  assert.equal(savedSongDraft.regionalForm,'halay');
  assert.equal(savedSongDraft.voiceRange,'high');
  assert.equal(savedSongDraft.voiceTone,'warm');
  assert.equal(savedSongDraft.voiceDelivery,'singing');
  assert.equal(savedSongDraft.voiceCount,1);
  assert.equal(savedSongDraft.autoArrange,true);
  assert.ok(savedSongDraft.instruments.includes('tembur'));
  const localTonePlanNode=musicRoot.locator('[data-local-synth-plan]');
  const selectOnlySongInstrument=async function(id){
    const checkedIds=await musicRoot.locator('[data-song-instrument]:checked').evaluateAll(nodes=>
      nodes.map(node=>node.getAttribute('data-song-instrument')).filter(Boolean)
    );
    for(const checkedId of checkedIds){
      await musicRoot.locator('[data-song-instrument="'+checkedId+'"]').uncheck();
    }
    await musicRoot.locator('[data-song-instrument="'+id+'"]').check();
  };
  assert.equal(await localTonePlanNode.isVisible(),true,'The local synth profile must be visible in the Song Composer.');
  assert.equal((await localTonePlanNode.textContent()).includes('var localTonePlan'),false,
    'Executable tone-plan code must never leak into the rendered HTML.');
  const initialLocalTonePlan=await localTonePlanNode.evaluate(node=>({
    lead:node.getAttribute('data-local-lead-family'),
    leadInstrument:node.getAttribute('data-local-lead-instrument'),
    chords:node.getAttribute('data-local-chords-family'),
    chordsInstrument:node.getAttribute('data-local-chords-instrument'),
    percussion:node.getAttribute('data-local-percussion-kind'),
    percussionInstrument:node.getAttribute('data-local-percussion-instrument')
  }));
  assert.deepEqual(initialLocalTonePlan,{lead:'plucked',leadInstrument:'tembur',chords:'wind',chordsInstrument:'duduk',percussion:'frame-drum',percussionInstrument:'daf'},
    'Selected Tembûr, Duduk and Daff must be routed to distinct plucked, wind and frame-drum synth profiles.');
  {
    const checkedInstrumentIds=await musicRoot.locator('[data-song-instrument]:checked').evaluateAll(nodes=>
      nodes.map(node=>node.getAttribute('data-song-instrument')).filter(Boolean)
    );
    for(const id of checkedInstrumentIds){
      await musicRoot.locator('[data-song-instrument="'+id+'"]').uncheck();
    }
  }
  await musicRoot.locator('[data-song-instrument="erhu"]').check();
  const bowedTonePlan=await musicRoot.locator('[data-local-synth-plan]').evaluate(node=>({
    lead:node.getAttribute('data-local-lead-family'),leadInstrument:node.getAttribute('data-local-lead-instrument')
  }));
  assert.deepEqual(bowedTonePlan,{lead:'bowed',leadInstrument:'erhu'},
    'Selecting Erhu alone must change the local lead to its bowed-string synth envelope.');
  await musicRoot.locator('[data-song-instrument="erhu"]').uncheck();
  for(const id of ['tembur','daf','duduk'])await musicRoot.locator('[data-song-instrument="'+id+'"]').check();
  await musicRoot.locator('[data-song-instrument="daf"]').uncheck();
  await musicRoot.locator('[data-song-instrument="tabla"]').check();
  const tablaPercussionPlan=await localTonePlanNode.getAttribute('data-local-percussion-kind');
  assert.equal(tablaPercussionPlan,'tabla',
    'Selecting Tabla must switch the local drum track to its distinct hand-drum synth profile.');
  await musicRoot.locator('[data-song-instrument="tabla"]').uncheck();
  await musicRoot.locator('[data-song-instrument="daf"]').check();
  assert.equal(await localTonePlanNode.getAttribute('data-local-percussion-kind'),'frame-drum');

  await selectOnlySongInstrument('kalangu');
  assert.equal(await localTonePlanNode.getAttribute('data-local-percussion-kind'),'talking-drum',
    'Kalangu must use a distinct talking-drum profile.');
  await selectOnlySongInstrument('tabla-drum');
  assert.equal(await localTonePlanNode.getAttribute('data-local-percussion-kind'),'large-drum',
    'The large Ezidi Ṭabl must use the large-drum profile rather than a generic drum fallback.');
  await selectOnlySongInstrument('tembur');
  for(const id of ['daf','duduk'])await musicRoot.locator('[data-song-instrument="'+id+'"]').check();

  await selectOnlySongInstrument('accordion');
  let selectedTone=await localTonePlanNode.evaluate(node=>({
    family:node.getAttribute('data-local-lead-family'),
    instrument:node.getAttribute('data-local-lead-instrument')
  }));
  assert.deepEqual(selectedTone,{family:'free-reed',instrument:'accordion'},
    'Accordion must use its dedicated free-reed synth profile.');
  await selectOnlySongInstrument('melodeon');
  selectedTone=await localTonePlanNode.evaluate(node=>({
    family:node.getAttribute('data-local-lead-family'),
    instrument:node.getAttribute('data-local-lead-instrument')
  }));
  assert.deepEqual(selectedTone,{family:'free-reed',instrument:'melodeon'},
    'Melodeon must share the free-reed family without being treated as a plucked string.');

  for(const id of ['crwth','rabab','viol']){
    await selectOnlySongInstrument(id);
    selectedTone=await localTonePlanNode.evaluate(node=>({
      family:node.getAttribute('data-local-lead-family'),
      instrument:node.getAttribute('data-local-lead-instrument')
    }));
    assert.deepEqual(selectedTone,{family:'bowed',instrument:id},
      id+' must use the bowed-string synth family.');
  }
  await selectOnlySongInstrument('trutruca');
  selectedTone=await localTonePlanNode.evaluate(node=>({
    family:node.getAttribute('data-local-lead-family'),
    instrument:node.getAttribute('data-local-lead-instrument')
  }));
  assert.deepEqual(selectedTone,{family:'wind',instrument:'trutruca'},
    'Trutruca must use the wind-synth family, not the generic fallback.');
  await selectOnlySongInstrument('tembur');
  for(const id of ['daf','duduk'])await musicRoot.locator('[data-song-instrument="'+id+'"]').check();
  pass('Music Studio: Instrumente A–Z steuern geprüfte plucked, bowed, free-reed, wind, keys und percussion Synth-Familien; MIDI/Browser-Ausgaben bleiben als Näherungen gekennzeichnet.');
  await musicRoot.locator('#hdms-song-local').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Lokaler Instrumental-Entwurf erstellt'}).waitFor();
  await musicWorld.locator('[data-hldp-status]').filter({hasText:'Lokaler Instrumental-Entwurf erstellt'}).waitFor();
  assert.equal(await musicWorld.getAttribute('data-hldp-phase'),'drafted');
  const localInstrumental=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    const byId=new Map(project.patterns.map(pattern=>[pattern.id,pattern.name]));
    return {
      bpm:project.bpm,
      bars:project.bars,
      patternNames:project.patterns.map(pattern=>pattern.name),
      arrangement:project.arrangement.map(id=>byId.get(id)||null),
      songNotes:project.patterns.filter(pattern=>/^Song · /.test(pattern.name)).map(pattern=>(pattern.pianoNotes||[]).map(note=>({step:note.step,note:note.note,velocity:note.velocity,duration:note.duration}))),
      noteCounts:project.patterns.filter(pattern=>/^Song · /.test(pattern.name)).map(pattern=>(pattern.pianoNotes||[]).length),
      rhythmSteps:project.patterns.filter(pattern=>/^Song · /.test(pattern.name)).map(pattern=>({
        kick:pattern.tracks.kick.steps.map((on,index)=>on?index:null).filter(index=>index!==null),
        snare:pattern.tracks.snare.steps.map((on,index)=>on?index:null).filter(index=>index!==null),
        hats:pattern.tracks.hat.steps.map((on,index)=>on?index:null).filter(index=>index!==null)
      })),
      generatedMode:project.songDraft.lastMode,
      audioClipCount:project.audioClips.length
    };
  });
  assert.equal(localInstrumental.bpm,103);
  assert.equal(localInstrumental.bars,8);
  assert.deepEqual(localInstrumental.patternNames.filter(name=>/^Song · /.test(name)),[
    'Song · Intro','Song · Strophe','Song · Refrain','Song · Bridge'
  ]);
  assert.deepEqual(localInstrumental.arrangement,[
    'Song · Intro','Song · Strophe','Song · Refrain','Song · Strophe',
    'Song · Refrain','Song · Bridge','Song · Refrain','Song · Refrain'
  ]);
  assert.ok(localInstrumental.noteCounts.length===4&&localInstrumental.noteCounts.every(count=>count>0),
    'Each local section must contain actual Piano-Roll note data.');
  assert.deepEqual(localInstrumental.rhythmSteps[2].kick,[0,6,10,14],
    'The selected Halay regional form must shape the generic local rhythm pattern.');
  assert.deepEqual(localInstrumental.rhythmSteps[2].snare,[3,9,15],
    'The selected Halay regional form must use its selected local rhythm profile.');
  assert.equal(localInstrumental.generatedMode,'local-instrumental');
  assert.equal(localInstrumental.audioClipCount,0,'The local MIDI instrument sketch must not invent a rendered audio file.');
  pass('Music Studio: Songidee und Lyrics bauen vier echte editierbare Patterns und einen 8-Takt-Entwurf mit Piano-Roll-Noten; es wird kein KI-Audio vorgetäuscht.');
  // A different lyric must yield a different deterministic local melody, rather than a fixed demo pattern.
  await musicRoot.locator('[data-tab="song"]').click();
  const secondLyrics='[Strophe 1] Die Sonne steigt am Morgen auf, unser Lied zieht durch die Berge. [Refrain] Die Freiheit leuchtet hell.';
  await musicRoot.locator('[data-song-field="lyrics"]').fill(secondLyrics);
  const replaceDialogPromise=page.waitForEvent('dialog');
  const rebuildSongClick=musicRoot.locator('#hdms-song-local').click();
  const replaceDialog=await replaceDialogPromise;
  const replaceDialogType=replaceDialog.type();
  await replaceDialog.accept();
  await rebuildSongClick;
  assert.equal(replaceDialogType,'confirm',
    'Replacing the current eight-bar composition must require explicit user confirmation.');
  await musicRoot.locator('#hdms-status').filter({hasText:'Lokaler Instrumental-Entwurf erstellt'}).waitFor();
  const lyricMelody=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    const songPatterns=project.patterns.filter(pattern=>/^Song · /.test(pattern.name));
    return {
      lyrics:project.songDraft.lyrics,
      songCount:songPatterns.length,
      melody:songPatterns.slice(-4).map(pattern=>(pattern.pianoNotes||[]).map(note=>({step:note.step,note:note.note,velocity:note.velocity,duration:note.duration})))
    };
  });
  assert.equal(lyricMelody.lyrics,secondLyrics);
  assert.equal(lyricMelody.songCount,8,'The previous editable patterns must remain in the project when the new sketch is generated.');
  assert.deepEqual(lyricMelody.melody.map(notes=>notes.length),[8,8,8,8]);
  assert.notDeepEqual(lyricMelody.melody,localInstrumental.songNotes,
    'Changing the lyrics must change the locally generated Piano-Roll melody.');
  pass('Music Studio: unterschiedliche Liedtexte erzeugen unterschiedliche lokale Melodieentwürfe; bestehende Patterns bleiben erhalten und das Ersetzen wird bestätigt.');
  // The local sketch returns the editor to the sequencer; reopen the Song tab
  // before changing its genre/form inputs for the next deterministic test case.
  await musicRoot.locator('[data-tab="song"]').click();
  await musicRoot.locator('[data-song-field="genre"]').waitFor({state:'visible'});
  await musicRoot.locator('[data-song-field="genre"]').selectOption('afrobeat');
  await musicRoot.locator('[data-song-field="regionalForm"]').selectOption('none');
  const afrobeatDialogPromise=page.waitForEvent('dialog');
  const afrobeatSketchClick=musicRoot.locator('#hdms-song-local').click();
  const afrobeatDialog=await afrobeatDialogPromise;
  await afrobeatDialog.accept();
  await afrobeatSketchClick;
  await musicRoot.locator('#hdms-status').filter({hasText:'Lokaler Instrumental-Entwurf erstellt'}).waitFor();
  const afrobeatRhythm=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    const refrain=project.patterns.filter(pattern=>/^Song · Refrain$/.test(pattern.name)).at(-1);
    return {
      kick:refrain.tracks.kick.steps.map((on,index)=>on?index:null).filter(index=>index!==null),
      snare:refrain.tracks.snare.steps.map((on,index)=>on?index:null).filter(index=>index!==null),
      hats:refrain.tracks.hat.steps.map((on,index)=>on?index:null).filter(index=>index!==null)
    };
  });
  assert.deepEqual(afrobeatRhythm.kick,[0,3,8,10,14],
    'The selected Afrobeat genre must alter the local syncopated kick pattern.');
  assert.deepEqual(afrobeatRhythm.snare,[4,11],
    'The selected Afrobeat genre must alter the local backbeat pattern.');
  pass('Music Studio: ausgewählte Genres und regionale Formen verändern nachweisbar den lokalen Rhythmusentwurf (Halay / Afrobeat).');
  await musicRoot.locator('[data-tab="master"]').click();
  const localWavPromise=page.waitForEvent('download');
  await musicRoot.locator('#hdms-export').click();
  const localWavDownload=await localWavPromise;
  const localWav=await fs.readFile(await localWavDownload.path());
  assert.equal(localWav.toString('ascii',0,4),'RIFF');
  assert.equal(localWav.toString('ascii',8,12),'WAVE');
  assert.ok(localWav.readUInt32LE(40)>0,'Locally composed text-to-instrumental WAV must contain actual PCM data.');
  await musicRoot.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert'}).waitFor();
  pass('Music Studio: lokaler Text-zu-Instrumental-Entwurf wird mit hörbaren Synth-/Drum-Noten als PCM-WAV exportiert.');
  await musicRoot.locator('[data-tab="sequencer"]').click();
  await musicRoot.locator('#hdms-demo').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Groove-Vorlage erstellt'}).waitFor();
  await musicRoot.locator('[data-tab="arrangement"]').click();
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(), 8);
  await musicRoot.locator('#hdms-arrangement-fill').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'alle 8 Takte'}).waitFor();
  await musicRoot.locator('#hdms-arrangement-add-bars').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'16 Takte insgesamt'}).waitFor();
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(),16);
  const expandedArrangement=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').arrangement);
  assert.equal(expandedArrangement.length,16);
  const expandedArrangementBpm=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').bpm);
  assert.ok(expandedArrangement.slice(0,8).every(Boolean));
  assert.ok(expandedArrangement.slice(8).every(value=>value===null));
  assert.equal(await musicRoot.locator('#hdms-arrangement-remove-bars').isDisabled(),false,
    'Eight newly added empty tail bars must be removable.');
  await musicRoot.locator('#hdms-arrangement-remove-bars').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'8 Takte bleiben'}).waitFor();
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(),8);
  await musicRoot.locator('#hdms-arrangement-add-bars').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'16 Takte insgesamt'}).waitFor();
  await musicRoot.locator('#hdms-arrangement-fill').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'alle 16 Takte'}).waitFor();
  assert.equal(await musicRoot.locator('#hdms-arrangement-remove-bars').isDisabled(),true,
    'A populated eight-bar tail must not be removable.');
  pass('Music Studio: Arrangement in 8-Takt-Schritten auf 16 Takte erweitern, leere End-Takte entfernen und belegte End-Takte schützen.');

  await musicRoot.locator('#hdms-play').click();
  await musicRoot.locator('#hdms-play').filter({hasText:'Pause'}).waitFor();
  await musicWorld.locator('[data-hldp-status]').filter({hasText:'Musikwiedergabe läuft'}).waitFor();
  assert.equal(await musicWorld.getAttribute('data-hldp-phase'),'playing');
  assert.notEqual(await musicWorld.getAttribute('data-hldp-identity-state'),'performing',
    'Local Synth-/Drum playback must never advertise the AI photo performer.');
  assert.equal(await musicWorld.locator('[data-hldp-role-card="performer"]').getAttribute('class').then(value=>value.includes('is-active')),false,
    'The personal photo performer stays inactive during local instrument playback.');
  await page.emulateMedia({reducedMotion:'reduce'});
  const reducedMotionAnimation = await musicPerformerPhoto.evaluate(image=>getComputedStyle(image).animationName);
  assert.equal(reducedMotionAnimation,'none','Die persönliche Foto-Performer-Karte bleibt bei lokaler Synth-Wiedergabe ruhig; sie darf keinen KI-Song vortäuschen.');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await musicRoot.locator('#hdms-stop').click();
  await musicRoot.locator('#hdms-status').filter({hasText:'Wiedergabe gestoppt'}).waitFor();
  await musicWorld.locator('[data-hldp-status]').filter({hasText:'Wiedergabe gestoppt'}).waitFor();
  assert.equal(await musicWorld.getAttribute('data-hldp-phase'),'stopped');
  pass('Music Studio: Web-Audio-Wiedergabe nach Nutzeraktion starten und stoppen.');

  await musicRoot.locator('[data-tab="master"]').click();
  const wavPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-export').click();
  const wavDownload = await wavPromise;
  const wavPath = await wavDownload.path();
  const wav = await fs.readFile(wavPath);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.readUInt16LE(20), 1, 'WAV muss unkomprimiertes PCM enthalten.');
  assert.equal(wav.readUInt32LE(24), 44100, 'WAV-Samplerate muss 44,1 kHz betragen.');
  assert.ok(wav.readUInt32LE(40) > 0, 'WAV-Datenblock darf nicht leer sein.');
  const wavDurationSeconds=wav.readUInt32LE(40)/(44100*4);
  assert.ok(wavDurationSeconds>=16*60/expandedArrangementBpm*4-0.5,
    'The WAV export must include all 16 arrangement bars; duration='+wavDurationSeconds.toFixed(2)+'s.');
  await musicRoot.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert'}).waitFor();
  pass('Music Studio: echter WAV-Export ist gültige 44,1-kHz-PCM-Datei mit Audiodaten.');

  await musicRoot.locator('[data-tab="piano"]').click();
  const midiPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-midi-export').click();
  const midiDownload = await midiPromise;
  const midi = await fs.readFile(await midiDownload.path());
  assert.equal(midi.toString('ascii', 0, 4), 'MThd');
  assert.equal(midi.toString('ascii', 14, 18), 'MTrk');
  assert.ok(midi.includes(Buffer.from([0xC2,24])),
    'Selected Tembûr must be exported as a documented General MIDI plucked-string approximation on the Lead channel.');
  assert.ok(midi.includes(Buffer.from([0xC1,68])),
    'Selected Duduk must be exported as an Oboe-family GM approximation on the Chords channel.');
  assert.ok(midi.includes(Buffer.from([0x99,54])),
    'Selected Daff must map the Snare lane to a frame-drum/tambourine GM percussion note.');
  assert.ok(midi.includes(Buffer.from('Tembûr / Tanbūr','utf8')),
    'The UTF-8 MIDI track name must preserve the selected Tembûr instrument name.');
  assert.ok(midi.includes(Buffer.from('General MIDI patch 24 Nylon Guitar; approximation only','utf8')),
    'The MIDI track metadata must disclose that the GM patch is an approximation, not an authentic sample.');
  pass('Music Studio: MIDI-Export enthält gültige Standard-MIDI-Header, ausgewählte GM-Patches, Drum-Map-Noten und UTF-8-Instrument-Metadaten.');

  await musicRoot.locator('[data-tab="song"]').click();
  await selectOnlySongInstrument('accordion');
  await musicRoot.locator('[data-tab="piano"]').click();
  const accordionMidiPromise=page.waitForEvent('download');
  await musicRoot.locator('#hdms-midi-export').click();
  const accordionMidiDownload=await accordionMidiPromise;
  const accordionMidi=await fs.readFile(await accordionMidiDownload.path());
  assert.ok(accordionMidi.includes(Buffer.from([0xC2,21])),
    'Accordion MIDI export must use the General MIDI Accordion program on the Lead channel.');
  assert.ok(accordionMidi.includes(Buffer.from('General MIDI patch 21 Accordion; approximation only','utf8')),
    'Accordion MIDI metadata must explicitly label the General MIDI patch as an approximation.');
  pass('Music Studio: Freireed-Instrumente exportieren mit dokumentiertem GM-Akkordeon-Patch statt einem generischen Fallback.');

  await musicRoot.locator('[data-tab="song"]').click();
  await selectOnlySongInstrument('tembur');
  for(const id of ['daf','duduk'])await musicRoot.locator('[data-song-instrument="'+id+'"]').check();
  await musicRoot.locator('[data-tab="piano"]').click();

  await musicRoot.locator('#hdms-project-name').fill('HalDo Regression Project');
  await musicRoot.locator('#hdms-project-name').dispatchEvent('change');
  const projectPromise = page.waitForEvent('download');
  await musicRoot.locator('#hdms-project-export').click();
  const projectDownload = await projectPromise;
  const project = JSON.parse(await fs.readFile(await projectDownload.path(), 'utf8'));
  assert.equal(project.app, 'HalDoMusicStudioPro');
  assert.equal(project.formatVersion, 1);
  assert.equal(project.project.projectName, 'HalDo Regression Project');
  assert.equal(project.project.arrangement.length,16,'Project JSON must preserve the expanded arrangement length.');
  project.project.projectName = 'HalDo Restored Project';
  await musicRoot.locator('#hdms-project-file').setInputFiles({
    name:'restored.haldo-music.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(project))
  });
  await musicRoot.locator('#hdms-status').filter({hasText:'HalDo Restored Project'}).waitFor();
  assert.equal(await musicRoot.locator('#hdms-project-name').inputValue(), 'HalDo Restored Project');
  await musicRoot.locator('[data-tab="arrangement"]').click();
  assert.equal(await musicRoot.locator('[data-arrangement-bar]').count(),16,
    'Importing the project must restore all 16 arrangement bars.');
  pass('Music Studio: Projektdatei exportieren und nach Änderung wieder importieren.');

  await musicRoot.locator('#hdms-bpm').fill('123');
  await musicRoot.locator('#hdms-bpm').dispatchEvent('change');
  await page.waitForFunction(() => window.__haldoTestStore.size > 0);
  await page.evaluate(() => window.__haldoTestWindows[0]?.remove());
  await musicRoot.waitFor({state:'detached'});
  await page.evaluate(() => HalDo.MusicStudio.open());
  const reopenedMusic = page.locator('.hdms-root').last();
  await reopenedMusic.waitFor({state:'visible'});
  // The production module mounts its controls on a zero-delay task after the window shell appears.
  // Wait for the initial panel to be rendered before interacting with its tab handlers.
  await reopenedMusic.locator('#hdms-pattern-select').waitFor({state:'attached'});
  assert.equal(await reopenedMusic.locator('#hdms-bpm').inputValue(), '123');
  pass('Music Studio: lokale Projekteinstellungen bleiben nach Schließen und erneutem Öffnen erhalten.');
  // Real audio asset import: decode a PCM WAV, persist its original bytes in IndexedDB,
  // audition it, close the studio and verify metadata + binary survive reopening.
  await reopenedMusic.locator('[data-tab="audio"]').click();
  const sampleRate = 44100;
  const frames = 4410;
  const wavFixture = Buffer.alloc(44 + frames * 2);
  wavFixture.write('RIFF', 0, 'ascii');
  wavFixture.writeUInt32LE(36 + frames * 2, 4);
  wavFixture.write('WAVE', 8, 'ascii');
  wavFixture.write('fmt ', 12, 'ascii');
  wavFixture.writeUInt32LE(16, 16);
  wavFixture.writeUInt16LE(1, 20);
  wavFixture.writeUInt16LE(1, 22);
  wavFixture.writeUInt32LE(sampleRate, 24);
  wavFixture.writeUInt32LE(sampleRate * 2, 28);
  wavFixture.writeUInt16LE(2, 32);
  wavFixture.writeUInt16LE(16, 34);
  wavFixture.write('data', 36, 'ascii');
  wavFixture.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) wavFixture.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 9000), 44 + i * 2);
  await reopenedMusic.locator('#hdms-audio-file').setInputFiles({
    name:'haldo-440hz-test.wav', mimeType:'audio/wav', buffer:wavFixture
  });
  await reopenedMusic.locator('#hdms-status').filter({hasText:'Audio importiert und lokal gespeichert'}).waitFor();
  assert.equal(await reopenedMusic.locator('[data-audio-play]').count(), 1);
  const storedAsset = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('haldo_music_media_v1', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const asset = await new Promise((resolve, reject) => {
      const request = db.transaction('assets', 'readonly').objectStore('assets').getAll();
      request.onsuccess = () => resolve(request.result[0]);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return {name:asset?.name, bytes:asset?.data?.byteLength || 0, duration:asset?.duration || 0};
  });
  assert.equal(storedAsset.name, 'haldo-440hz-test.wav');
  assert.equal(storedAsset.bytes, wavFixture.length);
  assert.ok(storedAsset.duration > 0.09 && storedAsset.duration < 0.11);
  await reopenedMusic.locator('[data-audio-play]').click();
  await reopenedMusic.locator('#hdms-status').filter({hasText:'Wiedergabe: haldo-440hz-test.wav'}).waitFor();
  pass('Music Studio: WAV-Audiodatei wird decodiert, binär in IndexedDB gespeichert und real abgespielt.');

  await reopenedMusic.locator('[data-audio-add]').click();
  const clipState = await page.evaluate(() => window.__haldoTestStore.get('music_studio_pro_v1').audioClips);
  assert.equal(clipState.length, 1);
  assert.equal(clipState[0].assetId, (await page.evaluate(() => window.__haldoTestStore.get('music_studio_pro_v1').audioAssets[0].id)));
  await reopenedMusic.locator('[data-tab="arrangement"]').click();
  await reopenedMusic.locator('#hdms-panel').filter({hasText:'Audio-Clips · 1'}).waitFor();
  assert.equal(await reopenedMusic.locator('[data-arrangement-bar]').count(),16,
    'The expanded arrangement must survive closing and reopening the studio window.');
  assert.match(await reopenedMusic.locator('#hdms-panel').innerText(), /haldo-440hz-test\.wav/);
  await reopenedMusic.locator('[data-clip-bar]').fill('13');
  await reopenedMusic.locator('[data-clip-bar]').dispatchEvent('change');
  const clipPlacement=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {bar:project.audioClips[0].bar,bpm:project.bpm,bars:project.arrangement.length};
  });
  assert.deepEqual(clipPlacement,{bar:12,bpm:123,bars:16},'Audio clips must be movable into the expanded timeline.');
  const clipGain = reopenedMusic.locator('[data-clip-gain]').first();
  const clipPan = reopenedMusic.locator('[data-clip-pan]').first();
  await clipGain.evaluate(el => { el.value = '50'; el.dispatchEvent(new Event('input', {bubbles:true})); });
  await clipPan.evaluate(el => { el.value = '-50'; el.dispatchEvent(new Event('input', {bubbles:true})); });
  await reopenedMusic.locator('[data-clip-trim-start]').fill('0.02');
  await reopenedMusic.locator('[data-clip-trim-start]').dispatchEvent('change');
  await reopenedMusic.locator('[data-clip-trim-end]').fill('0.08');
  await reopenedMusic.locator('[data-clip-trim-end]').dispatchEvent('change');
  const clipMix = await page.evaluate(() => window.__haldoTestStore.get('music_studio_pro_v1').audioClips[0]);
  assert.equal(clipMix.gain, 0.5);
  assert.equal(clipMix.pan, -0.5);
  assert.equal(clipMix.trimStart, 0.02);
  assert.equal(clipMix.trimEnd, 0.08);
  await reopenedMusic.locator('#hdms-arrangement-clear').click();
  assert.deepEqual(errors, [], 'Trim-Eingaben verursachen beim Verlassen des Feldes keine Laufzeitfehler.');
  await page.evaluate(() => {
    window.__haldoAudioStartCalls = [];
    const nativeStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(when, offset, duration) {
      window.__haldoAudioStartCalls.push([when, offset, duration]);
      return nativeStart.call(this, when, offset, duration);
    };
  });
  await reopenedMusic.locator('[data-tab="master"]').click();
  const clipWavPromise = page.waitForEvent('download');
  await reopenedMusic.locator('#hdms-export').click();
  const clipWavDownload = await clipWavPromise;
  const clipWav = await fs.readFile(await clipWavDownload.path());
  assert.equal(clipWav.toString('ascii', 0, 4), 'RIFF');
  const correlationAmplitude = (fromSeconds, toSeconds) => {
    const from = Math.floor(fromSeconds * 44100), to = Math.floor(toSeconds * 44100);
    let real = 0, imag = 0;
    for (let i = from; i < to; i++) {
      const sample = clipWav.readInt16LE(44 + i * 4) / 32768;
      const phase = 2 * Math.PI * 440 * i / 44100;
      real += sample * Math.cos(phase);
      imag += sample * Math.sin(phase);
    }
    return 2 * Math.hypot(real, imag) / Math.max(1, to - from);
  };
  const clipStartSeconds=clipPlacement.bar*(60/clipPlacement.bpm*4);
  const insideTrim = correlationAmplitude(clipStartSeconds+0.025, clipStartSeconds+0.075);
  assert.ok(insideTrim > 0.04, 'WAV-Export enthält den getrimmten 440-Hz-Clip an seiner erweiterten Taktposition nicht: ' + insideTrim);
  const scheduledTrim = await page.evaluate(() => window.__haldoAudioStartCalls);
  assert.ok(scheduledTrim.some(args => Math.abs(args[1] - 0.02) < 0.001 && Math.abs(args[2] - 0.06) < 0.001), 'Der exportierte Audio-Clip muss seinen Trim-Offset 0,02 s und die Dauer 0,06 s erhalten; die absolute Platzierung wird zusätzlich am WAV-Signal geprüft: ' + JSON.stringify(scheduledTrim));
  await reopenedMusic.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert'}).waitFor();
  pass('Music Studio: importierter Audio-Clip liegt im Arrangement und sein 440-Hz-Signal ist im WAV-Export nachweisbar.');

  await reopenedMusic.locator('[data-tab="audio"]').click();
  await reopenedMusic.locator('#hdms-audio-file').waitFor({state:'attached'});
  await reopenedMusic.locator('#hdms-audio-file').setInputFiles({
    name:'not-audio.txt', mimeType:'text/plain', buffer:Buffer.from('not audio')
  });
  await reopenedMusic.locator('#hdms-status').filter({hasText:'Nicht unterstütztes Audioformat'}).waitFor();
  pass('Music Studio: nicht unterstützte Dateien werden vor dem Import abgewiesen.');

  await page.evaluate(() => window.__haldoTestWindows.at(-1)?.remove());
  await reopenedMusic.waitFor({state:'detached'});
  await page.evaluate(() => HalDo.MusicStudio.open());
  const reopenedWithAudio = page.locator('.hdms-root').last();
  await reopenedWithAudio.waitFor({state:'visible'});
  // Wait for the delayed production mount before clicking the tab; then wait for its panel render.
  await reopenedWithAudio.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await reopenedWithAudio.locator('[data-tab="audio"]').click();
  await reopenedWithAudio.locator('[data-audio-play]').waitFor({state:'attached'});
  assert.equal(await reopenedWithAudio.locator('[data-audio-play]').count(), 1);
  await reopenedWithAudio.locator('[data-audio-play]').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Wiedergabe: haldo-440hz-test.wav'}).waitFor();
  pass('Music Studio: Audio-Metadaten und gespeicherte Originaldatei überstehen Schließen und erneutes Öffnen.');

  // Observe the actual MediaStream tracks so the test proves local device cleanup.
  await page.evaluate(() => {
    window.__haldoMicStreams=[];
    const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async function(constraints){
      const stream=await original(constraints);
      window.__haldoMicStreams.push(stream);
      return stream;
    };
  });
  const micStart=reopenedWithAudio.locator('#hdms-mic-record');
  const micStop=reopenedWithAudio.locator('#hdms-mic-stop');
  const micCancel=reopenedWithAudio.locator('#hdms-mic-cancel');
  const micFeedback=reopenedWithAudio.locator('#hdms-mic-status');
  const reopenedWorld=reopenedWithAudio.locator('[data-live-production-world="music"]');
  await reopenedWorld.waitFor({state:'visible'});
  assert.equal(await micStart.isEnabled(),true);
  await micStart.click();
  await micFeedback.filter({hasText:'Aufnahme läuft'}).waitFor();
  await reopenedWorld.locator('[data-hldp-status]').filter({hasText:'Mikrofonaufnahme läuft'}).waitFor();
  assert.equal(await reopenedWorld.getAttribute('data-hldp-phase'),'recording');
  await page.waitForTimeout(700);
  assert.equal(await micStop.isEnabled(),true);
  await micStop.click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Audio importiert und lokal gespeichert: HalDo-Mikrofon-'}).waitFor({timeout:20000});
  await reopenedWorld.locator('[data-hldp-status]').filter({hasText:'Mikrofonaufnahme abgeschlossen'}).waitFor();
  assert.equal(await reopenedWorld.getAttribute('data-hldp-phase'),'recorded');
  assert.equal(await reopenedWithAudio.locator('[data-audio-play]').count(),2);
  const recordedAsset=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const rows=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').getAll();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();
    const row=rows.find(item=>/^HalDo-Mikrofon-/.test(item.name||''));
    return row?{name:row.name,bytes:row.size,duration:row.duration,type:row.type}:null;
  });
  assert.ok(recordedAsset,'MediaRecorder output must be stored as a local audio asset.');
  assert.ok(recordedAsset.bytes>44,'Recorded microphone file must contain encoded audio bytes.');
  assert.ok(recordedAsset.duration>0.1&&recordedAsset.duration<180,'Recorded microphone duration must be decoded.');
  assert.ok(recordedAsset.type.startsWith('audio/'));
  const streamEnded=await page.evaluate(()=>window.__haldoMicStreams.length===1&&window.__haldoMicStreams[0].getTracks().every(track=>track.readyState==='ended'));
  assert.equal(streamEnded,true,'Microphone tracks must be released after stopping the recording.');
  pass('Music Studio: MediaRecorder nimmt auf, decodiert die echte Aufnahme und speichert sie lokal in IndexedDB; Mikrofon-Stream wird freigegeben.');

  // A second recording can be discarded without leaving a file behind.
  await micStart.click();
  await micFeedback.filter({hasText:'Aufnahme läuft'}).waitFor();
  await page.waitForTimeout(300);
  await micCancel.click();
  await micFeedback.filter({hasText:'verworfen'}).waitFor();
  await reopenedWorld.locator('[data-hldp-status]').filter({hasText:'Wiedergabe gestoppt'}).waitFor();
  assert.equal(await reopenedWorld.getAttribute('data-hldp-phase'),'stopped');
  await page.waitForTimeout(300);
  assert.equal(await reopenedWithAudio.locator('[data-audio-play]').count(),2);
  const allStreamsEnded=await page.evaluate(()=>window.__haldoMicStreams.length===2&&window.__haldoMicStreams.every(stream=>stream.getTracks().every(track=>track.readyState==='ended')));
  assert.equal(allStreamsEnded,true,'Both stopped and discarded microphone streams must be released.');
  pass('Music Studio: Aufnahme verwerfen speichert keine Datei und beendet alle Mikrofon-Tracks.');

  // A deterministic test-only service adapter proves the real provider contract,
  // then routes its generated WAV through the same IndexedDB/Arrangement pipeline.
  const generatedFixtureBase64=(await fs.readFile(await wavDownload.path())).toString('base64');
  await page.evaluate(base64=>{
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoSongServiceCalls=[];
    const testMusicService={
      kind:'test-cloud-job-service',
      async generateLyrics(payload){
        window.__haldoSongServiceCalls.push({kind:'lyrics',provider:'unified',payload,hasAbortSignal:!!(payload.signal&&typeof payload.signal.aborted==='boolean')});
        return {lyrics:'[Strophe 1]\\nHeimat klingt im Abendwind.\\n[Refrain]\\nUnsere Hoffnung bleibt.'};
      },
      async generateSong(payload){
        window.__haldoSongServiceCalls.push({kind:'audio',provider:'unified',payload,hasAbortSignal:!!(payload.signal&&typeof payload.signal.aborted==='boolean')});
        return {audioBlob:new Blob([bytes],{type:'audio/wav'}),fileName:'HalDo-Backend-TestSong.wav'};
      }
    };
    const localFallbackService={
      kind:'local-acestep-bridge',
      getStatus(){return {checked:true,audioReady:true,llmReady:true,loadedLmModel:'acestep-5Hz-lm-0.6B',lyricsReady:true};},
      async generateLyrics(){window.__haldoLocalFallbackCalls.push('lyrics');throw new Error('Der lokale Fallback darf bei verfügbarer unified capability nicht aufgerufen werden.');},
      async generateSong(){window.__haldoLocalFallbackCalls.push('audio');throw new Error('Der lokale Fallback darf bei verfügbarer unified capability nicht aufgerufen werden.');}
    };
    window.__haldoLocalFallbackCalls=[];
    window.HalDoServices=Object.assign({},window.HalDoServices||{},{musicLocal:localFallbackService,music:testMusicService});
    window.dispatchEvent(new Event('haldo:services:changed'));
  },generatedFixtureBase64);
  await reopenedWithAudio.locator('[data-tab="song"]').click();
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').waitFor({state:'attached'});
  assert.equal(await reopenedWithAudio.locator('#hdms-song-lyrics-generate').count(),1,
    'The Song Studio must expose exactly one unique lyrics-generation control when a provider is present.');
  assert.equal(await reopenedWithAudio.locator('#hdms-song-lyrics-generate').isEnabled(),true);
  assert.equal(await reopenedWithAudio.locator('#hdms-song-generate').isEnabled(),true);
  const callsBeforeLegacyMode=await page.evaluate(()=>window.__haldoSongServiceCalls.length);
  await reopenedWithAudio.locator('[data-song-field="creationMode"]').evaluate(select=>{
    select.value='hummed-melody';
    select.dispatchEvent(new Event('change',{bubbles:true}));
  });
  assert.equal(await reopenedWithAudio.locator('#hdms-song-generate').isDisabled(),true,
    'A legacy saved mode that is not implemented must never reach the provider.');
  assert.match(await reopenedWithAudio.locator('#hdms-song-status').textContent(),/noch nicht verfügbar/i);
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').click();
  assert.equal(await page.evaluate(()=>window.__haldoSongServiceCalls.length),callsBeforeLegacyMode,
    'The Lyrics Writer must not silently reinterpret a legacy hummed-melody request.');
  const patternCountBeforeLegacyLocalDraft=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').patterns.length);
  await reopenedWithAudio.locator('#hdms-song-local').click();
  assert.equal(await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').patterns.length),patternCountBeforeLegacyLocalDraft,
    'The local sketch builder must not reinterpret a legacy hummed-melody request as a text prompt.');
  assert.match(await reopenedWithAudio.locator('#hdms-status').textContent(),/noch nicht verfügbar/i);
  await reopenedWithAudio.locator('[data-song-field="creationMode"]').selectOption('lyrics-to-song');
  assert.equal(await reopenedWithAudio.locator('#hdms-song-generate').isEnabled(),true,
    'Selecting a supported mode must re-enable the provider action.');
  await reopenedWithAudio.locator('[data-song-field="prompt"]').fill('Ein traditioneller kurdischer Song über Heimat und Zusammenhalt.');
  await reopenedWithAudio.locator('[data-song-field="language"]').selectOption('ku-kmr');
  await reopenedWithAudio.locator('[data-song-field="genre"]').selectOption('ezidi');
  await reopenedWithAudio.locator('[data-song-field="voice"]').selectOption('duet');
  await reopenedWithAudio.locator('[data-song-field="duration"]').selectOption('300');
  await reopenedWithAudio.locator('[data-song-field="creationMode"]').selectOption('lyrics-to-song');
  await reopenedWithAudio.locator('[data-song-field="style"]').selectOption('world-fusion');
  await reopenedWithAudio.locator('[data-song-field="regionalForm"]').selectOption('qewl');
  const protectedFormNotice=reopenedWithAudio.locator('[data-music-form-protection]');
  await protectedFormNotice.waitFor({state:'visible'});
  const protectedFormApproval=reopenedWithAudio.locator('[data-song-cultural-approval]');
  assert.equal(await protectedFormApproval.isChecked(),false,
    'Sacred forms must start without generation approval.');
  const callsBeforeProtectedApproval=await page.evaluate(()=>window.__haldoSongServiceCalls.length);
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').click();
  assert.equal(await page.evaluate(()=>window.__haldoSongServiceCalls.length),callsBeforeProtectedApproval,
    'The provider must not receive a sacred-form request without explicit approval.');
  await protectedFormApproval.check();
  assert.equal((await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft.culturalApprovalForm)),'qewl',
    'Explicit cultural approval must be persisted for the exact selected sacred form.');
  await reopenedWithAudio.locator('[data-song-instrument="tembur"]').check();
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').click();
  await reopenedWithAudio.locator('#hdms-song-status').filter({hasText:'Liedtext vom verbundenen Dienst erhalten'}).waitFor();
  const generatedLyrics=await reopenedWithAudio.locator('[data-song-field="lyrics"]').inputValue();
  assert.match(generatedLyrics,/Heimat klingt im Abendwind/);
  const generatedLyricsDraft=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').songDraft);
  assert.equal(generatedLyricsDraft.lastMode,'ai-lyrics',
    'A successfully generated Lyrics draft must retain ai-lyrics after cleanSongDraft validation and persistence.');
  const lyricPayload=await page.evaluate(()=>window.__haldoSongServiceCalls.find(call=>call.kind==='lyrics').payload);
  const lyricProviderAudit=await page.evaluate(()=>{
    const call=window.__haldoSongServiceCalls.find(item=>item.kind==='lyrics');
    return {provider:call.provider,hasAbortSignal:call.hasAbortSignal,aborted:call.payload.signal.aborted};
  });
  assert.deepEqual(lyricProviderAudit,{provider:'unified',hasAbortSignal:true,aborted:false},
    'Lyrics generation must call the unified provider with its live AbortSignal rather than the local fallback.');
  assert.equal(lyricPayload.language,'ku-kmr');
  assert.equal(lyricPayload.genre,'ezidi');
  assert.equal(lyricPayload.voice,'duet');
  assert.equal(lyricPayload.durationSeconds,300);
  assert.equal(lyricPayload.creationMode,'lyrics-to-song');
  assert.equal(lyricPayload.style,'world-fusion');
  assert.equal(lyricPayload.regionalForm,'qewl');
  assert.equal(lyricPayload.culturalApprovalForm,'qewl');
  assert.equal(lyricPayload.culturalReviewRequired,true);
  assert.equal(lyricPayload.musicCatalogVersion,'2026.12.24.1');
  assert.equal(lyricPayload.regionalFormProfile.providerPolicy,'protected-cultural-review');
  assert.ok(lyricPayload.instrumentProfiles.some(profile=>profile.id==='tembur'&&profile.culture.includes('Êzîdî')));
  assert.ok(lyricPayload.instruments.includes('tembur'));

  // The shared Live Production World carries one active task per studio. Do not
  // allow Lyrics and Audio provider requests to overlap and overwrite each other's
  // task identity or terminal phase.
  await page.evaluate(()=>{
    const service=window.HalDoServices.music;
    window.__haldoConcurrencyOriginalLyrics=service.generateLyrics;
    window.__haldoConcurrencyOriginalSong=service.generateSong;
    service.generateLyrics=payload=>new Promise(resolve=>{
      window.__haldoConcurrencyResolveLyrics=async()=>{
        resolve(await window.__haldoConcurrencyOriginalLyrics(payload));
      };
    });
  });
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').click();
  await page.waitForFunction(()=>typeof window.__haldoConcurrencyResolveLyrics==='function');
  const activeLyricsTask=await page.evaluate(()=>window.HalDo.LiveProductionWorld.getState('music'));
  assert.equal(activeLyricsTask.phase,'generating');
  assert.equal(activeLyricsTask.taskType,'lyrics-generation');
  assert.ok(activeLyricsTask.taskId);
  assert.equal(await reopenedWithAudio.locator('#hdms-song-generate').isDisabled(),true,
    'An active Lyrics task must disable Audio generation so the shared stage cannot lose its task reference.');
  const callsWhileLyricsBusy=await page.evaluate(()=>window.__haldoSongServiceCalls.length);
  await reopenedWithAudio.locator('#hdms-song-generate').dispatchEvent('click');
  assert.equal(await page.evaluate(()=>window.__haldoSongServiceCalls.length),callsWhileLyricsBusy,
    'A programmatic click must not start Audio while Lyrics owns the shared production stage.');
  await page.evaluate(()=>window.__haldoConcurrencyResolveLyrics());
  await reopenedWithAudio.locator('#hdms-song-status').filter({hasText:'Liedtext vom verbundenen Dienst erhalten'}).waitFor();
  const completedLyricsTask=await page.evaluate(()=>window.HalDo.LiveProductionWorld.getState('music'));
  assert.equal(completedLyricsTask.phase,'completed');
  assert.equal(completedLyricsTask.taskType,'lyrics-generation');
  assert.equal(completedLyricsTask.taskId,activeLyricsTask.taskId);
  assert.equal(await reopenedWithAudio.locator('#hdms-song-generate').isEnabled(),true,
    'Audio generation must become available again after Lyrics completes.');

  await page.evaluate(()=>{
    const service=window.HalDoServices.music;
    service.generateSong=payload=>new Promise(resolve=>{
      window.__haldoConcurrencyResolveSong=async()=>{
        resolve(await window.__haldoConcurrencyOriginalSong(payload));
      };
    });
  });
  await reopenedWithAudio.locator('#hdms-song-generate').click();
  await page.waitForFunction(()=>typeof window.__haldoConcurrencyResolveSong==='function');
  const activeAudioTask=await page.evaluate(()=>window.HalDo.LiveProductionWorld.getState('music'));
  assert.equal(activeAudioTask.phase,'generating');
  assert.equal(activeAudioTask.taskType,'audio-generation');
  assert.ok(activeAudioTask.taskId);
  assert.notEqual(activeAudioTask.taskId,activeLyricsTask.taskId);
  assert.equal(await reopenedWithAudio.locator('#hdms-song-lyrics-generate').isDisabled(),true,
    'An active Audio task must disable Lyrics generation so the shared stage cannot lose its task reference.');
  const callsWhileAudioBusy=await page.evaluate(()=>window.__haldoSongServiceCalls.length);
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').dispatchEvent('click');
  assert.equal(await page.evaluate(()=>window.__haldoSongServiceCalls.length),callsWhileAudioBusy,
    'A programmatic click must not start Lyrics while Audio owns the shared production stage.');
  await page.evaluate(()=>window.__haldoConcurrencyResolveSong());
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Generierter Song lokal gespeichert und in das Arrangement eingefügt'}).waitFor({timeout:20000});
  const completedAudioTask=await page.evaluate(()=>window.HalDo.LiveProductionWorld.getState('music'));
  assert.equal(completedAudioTask.phase,'completed');
  assert.equal(completedAudioTask.taskType,'audio-generation');
  assert.equal(completedAudioTask.taskId,activeAudioTask.taskId);
  // Successful AI audio intentionally opens the Arrangement tab. Return to
  // Song Studio before asserting the Lyrics control has recovered.
  await reopenedWithAudio.locator('[data-tab="song"]').click();
  const resumedLyricsButton=reopenedWithAudio.locator('#hdms-song-lyrics-generate');
  await resumedLyricsButton.waitFor({state:'attached'});
  assert.equal(await resumedLyricsButton.isEnabled(),true,
    'Lyrics generation must become available again after Audio completes and Song Studio is reopened.');
  await page.evaluate(()=>{
    const service=window.HalDoServices.music;
    service.generateLyrics=window.__haldoConcurrencyOriginalLyrics;
    service.generateSong=window.__haldoConcurrencyOriginalSong;
    window.__haldoSongServiceCalls.length=0;
  });
  pass('Music Studio: Lyrics and Audio provider tasks are serialized; both shared task states keep their identity and controls recover after completion.');

  await reopenedWithAudio.locator('[data-song-field="creationMode"]').selectOption('description-to-song');
  await reopenedWithAudio.locator('[data-song-field="lyrics"]').fill('');
  await reopenedWithAudio.locator('#hdms-song-generate').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Generierter Song lokal gespeichert und in das Arrangement eingefügt'}).waitFor({timeout:20000});
  await reopenedWithAudio.locator('#hdms-panel').filter({hasText:'HalDo-Backend-TestSong.wav'}).waitFor();
  const generatedSongState=await page.evaluate(()=>({
    calls:window.__haldoSongServiceCalls.map(call=>call.kind),
    draft:window.__haldoTestStore.get('music_studio_pro_v1').songDraft,
    assets:window.__haldoTestStore.get('music_studio_pro_v1').audioAssets.map(asset=>asset.name),
    clips:window.__haldoTestStore.get('music_studio_pro_v1').audioClips.length,
    matchingGeneratedClip:window.__haldoTestStore.get('music_studio_pro_v1').audioClips.some(clip=>clip.assetId===window.__haldoTestStore.get('music_studio_pro_v1').songDraft.lastGeneratedAudioAssetId)
  }));
  assert.deepEqual(generatedSongState.calls,['audio'],
    'The provider call log is reset after the dedicated Lyrics/Audio serialization regression, so this generation must contribute exactly one audio call.');
  assert.deepEqual(await page.evaluate(()=>window.__haldoLocalFallbackCalls),[],
    'When the unified HalDo music service implements a capability, the local bridge must not shadow it.');
  assert.deepEqual(await page.evaluate(()=>window.__haldoSongServiceCalls.map(call=>call.provider)),['unified'],
    'The generated audio request must use the unified music service rather than the local fallback.');
  const providerSignalAudit=await page.evaluate(()=>window.__haldoSongServiceCalls.map(call=>({kind:call.kind,hasAbortSignal:call.hasAbortSignal,aborted:call.payload.signal.aborted})));
  assert.deepEqual(providerSignalAudit,[{kind:'audio',hasAbortSignal:true,aborted:false}],
    'The audio provider contract must receive a live AbortSignal during generation.');
  const audioPayload=await page.evaluate(()=>window.__haldoSongServiceCalls.find(call=>call.kind==='audio').payload);
  assert.equal(audioPayload.creationMode,'description-to-song');
  assert.equal(audioPayload.lyrics,'','Description-to-song must accept an empty lyrics field when the user supplies a song idea.');
  assert.equal(audioPayload.durationSeconds,300);
  assert.equal(audioPayload.regionalForm,'qewl');
  assert.equal(audioPayload.culturalApprovalForm,'qewl');
  assert.equal(audioPayload.culturalReviewRequired,true);
  assert.ok(generatedSongState.assets.includes('HalDo-Backend-TestSong.wav'));
  assert.ok(generatedSongState.clips>=1,'Generated audio must become an editable local arrangement clip.');
  assert.equal(generatedSongState.draft.language,'ku-kmr');
  assert.equal(generatedSongState.draft.genre,'ezidi');
  assert.equal(generatedSongState.draft.lastMode,'ai-audio');
  assert.ok(generatedSongState.draft.lastGeneratedAudioAssetId,'The generated song must persist the actual imported audio asset id.');
  assert.equal(generatedSongState.matchingGeneratedClip,true,'The generated asset id must match a playable arrangement clip.');
  const generatedStage=reopenedWithAudio.locator('[data-live-production-world="music"]');
  await generatedStage.waitFor({state:'visible',timeout:10000});
  await reopenedWithAudio.locator('#hdms-play').click();
  await reopenedWithAudio.locator('#hdms-play').filter({hasText:'Pause'}).waitFor();
  await generatedStage.locator('[data-hldp-status]').filter({hasText:'Foto-Performer begleitet'}).waitFor();
  assert.equal(await generatedStage.getAttribute('data-hldp-phase'),'performing');
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarState),'performing',
    'The shared Living Avatar must receive the performing state only during the generated song.');
  assert.equal(await generatedStage.locator('[data-hldp-role-card="performer"]').getAttribute('class').then(value=>value.includes('is-active')),true);
  await reopenedWithAudio.locator('#hdms-stop').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Wiedergabe gestoppt'}).waitFor();
  await generatedStage.locator('[data-hldp-status]').filter({hasText:'Wiedergabe gestoppt'}).waitFor();
  assert.equal(await generatedStage.getAttribute('data-hldp-phase'),'stopped');
  assert.equal(await page.evaluate(()=>window.__haldoLivingAvatarState),'idle',
    'Stopping the generated song must return the shared Living Avatar to idle.');
  pass('Music Studio: nur ein gespeicherter KI-Audio-Clip aktiviert den persönlichen Foto-Performer; Stopp setzt Avatar und Bühne auf bereit zurück.');

  // The playback regression leaves the studio on the Sequencer tab. Open Song Studio
  // explicitly before querying its Lyrics controls so the regression tests the resolver,
  // not a hidden-tab locator.
  await reopenedWithAudio.locator('[data-tab="song"]').click();
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').waitFor({state:'attached'});

  // The unified service may provide audio while the local bridge supplies only Lyrics.
  // This proves capability-level fallback instead of selecting one service globally.
  await page.evaluate(() => {
    const services=window.HalDoServices||{};
    const unified=services.music,local=services.musicLocal;
    if(!unified||typeof unified.generateSong!=='function'||!local||typeof local.getStatus!=='function'){
      throw new Error('Die gemeinsamen und lokalen Musikdienst-Fixtures fehlen für den Capability-Fallback-Test.');
    }
    window.__haldoCapabilityFallbackOriginalServices={music:unified,musicLocal:local};
    window.__haldoCapabilityFallbackCalls=[];
    services.music={
      kind:'test-cloud-audio-only-service',
      async generateSong(payload){
        window.__haldoCapabilityFallbackCalls.push('unified-audio');
        return unified.generateSong(payload);
      }
    };
    services.musicLocal=Object.assign({},local,{
      async generateLyrics(){
        window.__haldoCapabilityFallbackCalls.push('local-lyrics');
        return {lyrics:'[Strophe]\\nLyrics-Fallback aus der lokalen HalDo-Bridge.'};
      },
      async generateSong(){
        window.__haldoCapabilityFallbackCalls.push('local-audio');
        throw new Error('Der lokale Dienst darf den Audio-Auftrag nicht übernehmen, wenn der gemeinsame Dienst Audio bereitstellt.');
      }
    });
  });
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').click();
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.hdms-root [data-song-field="lyrics"]'))
    .some(field=>field.value.includes('Lyrics-Fallback aus der lokalen HalDo-Bridge.')));
  assert.match(await reopenedWithAudio.locator('[data-song-field="lyrics"]').inputValue(),/lokalen HalDo-Bridge/);
  assert.deepEqual(await page.evaluate(()=>window.__haldoCapabilityFallbackCalls.slice()),['local-lyrics'],
    'Lyrics must fall back locally when the unified service does not implement generateLyrics.');
  const mixedFallbackBeforeAudio=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').audioAssets.length);
  await reopenedWithAudio.locator('#hdms-song-generate').click();
  await page.waitForFunction(()=>window.__haldoCapabilityFallbackCalls.includes('unified-audio'));
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Generierter Song lokal gespeichert und in das Arrangement eingefügt'}).waitFor({timeout:20000});
  const mixedFallbackAudit=await page.evaluate(()=>({
    calls:window.__haldoCapabilityFallbackCalls.slice(),
    assetCount:window.__haldoTestStore.get('music_studio_pro_v1').audioAssets.length,
    generatedAssetId:window.__haldoTestStore.get('music_studio_pro_v1').songDraft.lastGeneratedAudioAssetId
  }));
  assert.deepEqual(mixedFallbackAudit.calls,['local-lyrics','unified-audio'],
    'The local bridge must handle Lyrics only while the unified service handles audio.');
  assert.ok(mixedFallbackAudit.assetCount>mixedFallbackBeforeAudio,
    'The unified audio response must still be imported into the editable local project.');
  assert.ok(mixedFallbackAudit.generatedAssetId,
    'The mixed-service audio result must retain its imported asset identity.');
  await page.evaluate(()=>{
    const original=window.__haldoCapabilityFallbackOriginalServices;
    window.HalDoServices.music=original.music;
    window.HalDoServices.musicLocal=original.musicLocal;
    delete window.__haldoCapabilityFallbackOriginalServices;
    delete window.__haldoCapabilityFallbackCalls;
  });
  pass('Music Studio: capability-weiser Fallback bewiesen – Lyrics lokal, Audio über den gemeinsamen HalDo-Dienst mit importiertem Arrangement-Clip.');

  // A successful media import can be followed by a separate project-metadata
  // write for the AI performer state. If only that final write fails, the audio
  // clip stays saved, but the stage must report an error rather than "ready".
  await reopenedWithAudio.locator('[data-tab="song"]').click();
  await reopenedWithAudio.locator('#hdms-song-lyrics-generate').click();
  await reopenedWithAudio.locator('#hdms-song-status').filter({hasText:'Liedtext vom verbundenen Dienst erhalten'}).waitFor();
  const beforeAiMetadataWriteFailure=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {assets:project.audioAssets.length,clips:project.audioClips.length};
  });
  await page.evaluate(()=>{
    const original=window.HalDo.Store.setOrThrow.bind(window.HalDo.Store);
    window.__haldoOriginalAiMetadataWriter=original;
    window.HalDo.Store.setOrThrow=function(key,value){
      if(key==='music_studio_pro_v1'&&value&&value.songDraft&&value.songDraft.lastMode==='ai-audio'){
        throw new Error('Injected AI metadata write rejection');
      }
      return original(key,value);
    };
  });
  await reopenedWithAudio.locator('#hdms-song-generate').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'KI-Produktionsstatus konnte nicht dauerhaft gespeichert werden'}).waitFor({timeout:20000});
  await page.waitForFunction(()=>document.querySelector('[data-live-production-world="music"]')?.getAttribute('data-hldp-phase')==='failed');
  const afterAiMetadataWriteFailure=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {assets:project.audioAssets.length,clips:project.audioClips.length,lastMode:project.songDraft.lastMode};
  });
  assert.equal(afterAiMetadataWriteFailure.assets,beforeAiMetadataWriteFailure.assets+1,
    'The already imported audio asset must remain available when only its AI metadata write fails.');
  assert.equal(afterAiMetadataWriteFailure.clips,beforeAiMetadataWriteFailure.clips+1,
    'The playable arrangement clip must remain saved when only the AI metadata write fails.');
  assert.equal(afterAiMetadataWriteFailure.lastMode,'ai-lyrics',
    'The persisted project must not claim the AI audio state when that metadata write failed.');
  await page.evaluate(()=>{
    if(window.__haldoOriginalAiMetadataWriter)window.HalDo.Store.setOrThrow=window.__haldoOriginalAiMetadataWriter;
    delete window.__haldoOriginalAiMetadataWriter;
  });
  pass('Music Studio: ein fehlgeschriebener KI-Metadaten-Write lässt den bereits importierten Clip erhalten und meldet die Live-Bühne korrekt als Fehler.');

  // A delayed provider response must not persist a song draft after the owning
  // Music Studio window has been closed.
  await page.evaluate(() => {
    window.__haldoOriginalGenerateLyrics = window.HalDoServices.music.generateLyrics;
    window.__haldoDeferredLyricsStarted = false;
    window.__haldoResolveDeferredLyrics = null;
    window.__haldoDeferredLyricsSignal = null;
    window.HalDoServices.music.generateLyrics = payload => new Promise(resolve => {
      window.__haldoDeferredLyricsStarted = true;
      window.__haldoDeferredLyricsSignal = payload.signal;
      window.__haldoResolveDeferredLyrics = resolve;
    });
  });
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  const closingLyricsRoot = page.locator('.hdms-root').last();
  await closingLyricsRoot.waitFor({state:'visible'});
  await closingLyricsRoot.waitForFunction(root=>root.getAttribute('data-hdms-ready')==='true');
  await closingLyricsRoot.locator('[data-tab="sequencer"]').click();
  await closingLyricsRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await closingLyricsRoot.locator('[data-tab="song"]').click();
  await closingLyricsRoot.locator('[data-song-field="prompt"]').fill('Dieser verspätete Text darf nach Fensterschluss nicht gespeichert werden.');
  const projectBeforeLateLyrics = await page.evaluate(() =>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  await closingLyricsRoot.locator('#hdms-song-lyrics-generate').click();
  await page.waitForFunction(() => window.__haldoDeferredLyricsStarted === true, null, {timeout:10000});
  await closingLyricsRoot.evaluate(root => {
    const owner = root.closest('.win-pro, .window, .window-pro');
    if (!owner) throw new Error('Das Besitzerfenster des Musikstudios fehlt beim Lifecycle-Test.');
    owner.remove();
    window.__haldoTestWindows = window.__haldoTestWindows.filter(win => win.isConnected);
  });
  await page.waitForFunction(() => window.__haldoDeferredLyricsSignal && window.__haldoDeferredLyricsSignal.aborted === true, null, {timeout:5000});
  assert.equal(await page.evaluate(()=>window.__haldoDeferredLyricsSignal.aborted),true,
    'Closing the Music Studio must abort the in-flight Lyrics provider request.');
  await page.evaluate(() => {
    if (typeof window.__haldoResolveDeferredLyrics !== 'function') {
      throw new Error('Der verzögerte Lyrics-Testadapter wurde nicht gestartet.');
    }
    window.__haldoResolveDeferredLyrics({lyrics:'VERSCHLOSSENER_LYRICS_SPÄTRESULTAT'});
  });
  await page.waitForTimeout(80);
  const projectAfterLateLyrics = await page.evaluate(() =>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  assert.equal(projectAfterLateLyrics, projectBeforeLateLyrics,
    'A provider result arriving after the Music Studio window closes must not change or persist the project draft.');
  await page.evaluate(() => {
    window.HalDoServices.music.generateLyrics = window.__haldoOriginalGenerateLyrics;
    delete window.__haldoOriginalGenerateLyrics;
    delete window.__haldoDeferredLyricsStarted;
    delete window.__haldoResolveDeferredLyrics;
    delete window.__haldoDeferredLyricsSignal;
  });
  pass('Music Studio: Lyrics-Auftrag wird beim Fensterschluss abgebrochen; ein spätes Ergebnis ändert den gespeicherten Projektentwurf nicht.');
  // A delayed generated-audio response must be discarded before decode/IndexedDB
  // import if the owning Studio window was closed while the provider was pending.
  await page.evaluate(base64 => {
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoOriginalGenerateSong = window.HalDoServices.music.generateSong;
    window.__haldoDeferredAudioBlob=new Blob([bytes],{type:'audio/wav'});
    window.__haldoDeferredAudioStarted=false;
    window.__haldoResolveDeferredAudio=null;
    window.__haldoDeferredAudioSignal=null;
    window.HalDoServices.music.generateSong=payload => new Promise(resolve => {
      window.__haldoDeferredAudioStarted=true;
      window.__haldoDeferredAudioSignal=payload.signal;
      window.__haldoResolveDeferredAudio=resolve;
    });
  }, generatedFixtureBase64);
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  const closingAudioRoot = page.locator('.hdms-root').last();
  await closingAudioRoot.waitFor({state:'visible'});
  // Reopened studios preserve the last selected tab; wait for the Song control rather than assuming Sequencer is active.
  await closingAudioRoot.locator('#hdms-song-generate').waitFor({state:'attached'});
  await closingAudioRoot.locator('[data-tab="song"]').click();
  const projectBeforeLateAudio = await page.evaluate(() =>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  const mediaCountBeforeLateAudio = await page.evaluate(async() => {
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const count=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();return count;
  });
  await closingAudioRoot.locator('#hdms-song-generate').click();
  await page.waitForFunction(() => window.__haldoDeferredAudioStarted === true, null, {timeout:10000});
  await closingAudioRoot.evaluate(root => {
    const owner = root.closest('.win-pro, .window, .window-pro');
    if (!owner) throw new Error('Das Besitzerfenster des Musikstudios fehlt beim Audio-Lifecycle-Test.');
    owner.remove();
    window.__haldoTestWindows = window.__haldoTestWindows.filter(win => win.isConnected);
  });
  await page.waitForFunction(() => window.__haldoDeferredAudioSignal && window.__haldoDeferredAudioSignal.aborted === true, null, {timeout:5000});
  assert.equal(await page.evaluate(()=>window.__haldoDeferredAudioSignal.aborted),true,
    'Closing the Music Studio must abort the in-flight Song Audio provider request.');
  await page.evaluate(() => {
    if(typeof window.__haldoResolveDeferredAudio!=='function')throw new Error('Der verzögerte Audio-Testadapter wurde nicht gestartet.');
    window.__haldoResolveDeferredAudio({
      audioBlob:window.__haldoDeferredAudioBlob,
      fileName:'HalDo-Late-Closed-Window.wav'
    });
  });
  await page.waitForTimeout(120);
  const projectAfterLateAudio = await page.evaluate(() =>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  const mediaCountAfterLateAudio = await page.evaluate(async() => {
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const count=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();return count;
  });
  assert.equal(projectAfterLateAudio,projectBeforeLateAudio,
    'A generated audio response arriving after window close must not change the stored project.');
  assert.equal(mediaCountAfterLateAudio,mediaCountBeforeLateAudio,
    'A generated audio response arriving after window close must not create an IndexedDB media asset.');
  await page.evaluate(() => {
    window.HalDoServices.music.generateSong = window.__haldoOriginalGenerateSong;
    delete window.__haldoOriginalGenerateSong;
    delete window.__haldoDeferredAudioBlob;
    delete window.__haldoDeferredAudioStarted;
    delete window.__haldoResolveDeferredAudio;
    delete window.__haldoDeferredAudioSignal;
  });
  pass('Music Studio: Song-Audio-Auftrag wird beim Fensterschluss abgebrochen; kein spätes Ergebnis landet in IndexedDB oder Projekt.');

  // A user must be able to cancel the local generation request without closing
  // the Studio, including while another editor tab is active.
  await page.evaluate(base64 => {
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    const services=window.HalDoServices||{};
    const service=services.musicLocal||services.music;
    if(!service)throw new Error('Der Test-Musikdienst fehlt für den Cancel-Test.');
    window.__haldoCancelOriginalMusicLocal=services.musicLocal;
    window.__haldoCancelOriginalMusic=services.music;
    window.__haldoCancelOriginalGenerateSong=service.generateSong;
    window.__haldoCancelAudioBlob=new Blob([bytes],{type:'audio/wav'});
    window.__haldoCancelAudioStarted=false;
    window.__haldoCancelAudioSignal=null;
    window.__haldoResolveCancelAudio=null;
    services.musicLocal=service;
    services.music=service;
    service.generateSong=payload=>new Promise(resolve=>{
      window.__haldoCancelAudioStarted=true;
      window.__haldoCancelAudioSignal=payload.signal;
      window.__haldoResolveCancelAudio=resolve;
    });
  },generatedFixtureBase64);
  await page.evaluate(()=>window.HalDo.MusicStudio.open());
  const cancelAudioRoot=page.locator('.hdms-root').last();
  await cancelAudioRoot.waitFor({state:'visible'});
  await cancelAudioRoot.waitForFunction(root=>root.getAttribute('data-hdms-ready')==='true');
  await cancelAudioRoot.locator('[data-tab="song"]').click();
  await cancelAudioRoot.locator('[data-song-field="language"]').selectOption('de');
  await cancelAudioRoot.locator('[data-song-field="regionalForm"]').selectOption('fado');
  await cancelAudioRoot.locator('[data-song-field="creationMode"]').selectOption('description-to-song');
  await cancelAudioRoot.locator('[data-song-field="prompt"]').fill('Ein heller Song über Zusammenhalt und Hoffnung.');
  await cancelAudioRoot.locator('[data-song-field="lyrics"]').fill('Wir gehen weiter, Schritt für Schritt.\nUnd nehmen alle Träume mit.');
  const projectBeforeManualCancel=await page.evaluate(()=>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  const mediaCountBeforeManualCancel=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const count=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();return count;
  });
  await cancelAudioRoot.locator('#hdms-song-generate').click();
  await page.waitForFunction(()=>window.__haldoCancelAudioStarted===true,null,{timeout:10000});
  const cancelAudioRootId=await cancelAudioRoot.getAttribute('id');
  assert.ok(cancelAudioRootId,'The cancellation test root must have a stable unique ID.');
  const generationBanner=cancelAudioRoot.locator('#hdms-generation-banner');
  const generationCancelButton=cancelAudioRoot.locator('#hdms-generation-cancel');
  await generationBanner.waitFor({state:'visible'});
  await generationCancelButton.waitFor({state:'visible'});
  assert.equal(await generationCancelButton.isEnabled(),true,
    'The global generation cancellation control must be enabled while a provider request is pending.');
  await cancelAudioRoot.locator('[data-tab="sequencer"]').click();
  await cancelAudioRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await generationBanner.waitFor({state:'visible'});
  assert.equal(await generationCancelButton.isVisible(),true,
    'The generation cancellation control must remain available when the user changes editor tabs.');
  await generationCancelButton.click();
  await page.waitForFunction(()=>window.__haldoCancelAudioSignal&&window.__haldoCancelAudioSignal.aborted===true,null,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.__haldoCancelAudioSignal.aborted),true,
    'The cancel button must abort the provider AbortSignal without closing the Music Studio.');
  await generationBanner.filter({hasText:'lokale Song-Anfrage wurde abgebrochen'}).waitFor();
  await generationBanner.filter({hasText:'ACE-Step-Job kann auf dem Modellserver weiterlaufen'}).waitFor();
  assert.equal(await generationCancelButton.isVisible(),false,
    'The cancel control must disappear after the local request has been cancelled.');
  await cancelAudioRoot.locator('[data-tab="song"]').click();
  const resumedGenerateButton=cancelAudioRoot.locator('#hdms-song-generate');
  await resumedGenerateButton.waitFor({state:'visible'});
  await page.waitForFunction(rootId=>{
    const root=document.getElementById(rootId);
    const button=root&&root.querySelector('#hdms-song-generate');
    return !!(button&&!button.disabled);
  },cancelAudioRootId,{timeout:5000});
  assert.equal(await page.evaluate(()=>typeof window.__haldoResolveCancelAudio), 'function',
    'The provider promise deliberately remains pending after cancellation; local controls must recover without waiting for it.');
  await page.evaluate(()=>{
    if(typeof window.__haldoResolveCancelAudio!=='function')throw new Error('Der verzögerte Cancel-Testadapter wurde nicht gestartet.');
    window.__haldoResolveCancelAudio({
      audioBlob:window.__haldoCancelAudioBlob,
      fileName:'HalDo-Cancelled-Late-Result.wav'
    });
  });
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.HalDo.LiveProductionWorld.getState('music').phase),'cancelled',
    'A late provider result must not overwrite the cancelled shared production state.');
  const projectAfterManualCancel=await page.evaluate(()=>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  const mediaCountAfterManualCancel=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const count=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();return count;
  });
  assert.equal(projectAfterManualCancel,projectBeforeManualCancel,
    'A provider result arriving after the user cancels must not update the stored project.');
  assert.equal(mediaCountAfterManualCancel,mediaCountBeforeManualCancel,
    'A provider result arriving after the user cancels must not create an IndexedDB audio asset.');
  assert.match(await generationBanner.innerText(),/lokale Song-Anfrage wurde abgebrochen/);
  await cancelAudioRoot.evaluate(root=>{
    const owner=root.closest('.window,.win-pro,.window-pro');
    if(!owner)throw new Error('Das Besitzerfenster fehlt nach dem Abbruchtest.');
    owner.remove();
    window.__haldoTestWindows=window.__haldoTestWindows.filter(win=>win.isConnected);
    if(owner.isConnected||root.isConnected)throw new Error('Das Testfenster wurde nach dem Abbruch nicht vollständig entfernt.');
  });
  await page.locator('#'+cancelAudioRootId).waitFor({state:'detached'});
  await page.evaluate(()=>{
    if(window.__haldoCancelOriginalMusicLocal===undefined)delete window.HalDoServices.musicLocal;
    else window.HalDoServices.musicLocal=window.__haldoCancelOriginalMusicLocal;
    if(window.__haldoCancelOriginalMusic===undefined)delete window.HalDoServices.music;
    else window.HalDoServices.music=window.__haldoCancelOriginalMusic;
    const service=window.HalDoServices.musicLocal||window.HalDoServices.music;
    if(service&&window.__haldoCancelOriginalGenerateSong)service.generateSong=window.__haldoCancelOriginalGenerateSong;
    delete window.__haldoCancelOriginalMusicLocal;
    delete window.__haldoCancelOriginalMusic;
    delete window.__haldoCancelOriginalGenerateSong;
    delete window.__haldoCancelAudioBlob;
    delete window.__haldoCancelAudioStarted;
    delete window.__haldoCancelAudioSignal;
    delete window.__haldoResolveCancelAudio;
  });
  pass('Music Studio: Generierung lässt sich per dauerhaft sichtbarem Button abbrechen; auch ein spätes Provider-Ergebnis wird nicht gespeichert.');

  // Closing after the IndexedDB write commits but before its completion callback
  // resumes importAudioFile must roll the binary back and never save stale project state.
  await page.evaluate(base64 => {
    const bytes=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    window.__haldoOriginalGenerateSong = window.HalDoServices.music.generateSong;
    window.__haldoNativeDbTransaction = IDBDatabase.prototype.transaction;
    window.__haldoHoldNextAudioAssetWrite = true;
    window.__haldoAudioAssetWriteCommitted = false;
    IDBDatabase.prototype.transaction = function(stores,mode,options) {
      const tx=window.__haldoNativeDbTransaction.call(this,stores,mode,options);
      const names=Array.isArray(stores)?stores:[stores];
      if(window.__haldoHoldNextAudioAssetWrite&&mode==='readwrite'&&names.includes('assets')){
        window.__haldoHoldNextAudioAssetWrite=false;
        const nativeAdd=tx.addEventListener.bind(tx);
        Object.defineProperty(tx,'oncomplete',{
          configurable:true,
          get(){return null;},
          set(handler){
            nativeAdd('complete',event=>{
              window.__haldoAudioAssetWriteCommitted=true;
              // Hold the completion callback until the test has removed the owning
              // window. A fixed delay is flaky when CI scheduling exceeds the delay.
              window.__haldoReleaseAudioAssetWrite=function(){
                window.__haldoReleaseAudioAssetWrite=null;
                handler.call(tx,event);
              };
            },{once:true});
          }
        });
      }
      return tx;
    };
    window.HalDoServices.music.generateSong = async () => ({
      audioBlob:new Blob([bytes],{type:'audio/wav'}),
      fileName:'HalDo-Close-During-IndexedDB-Commit.wav'
    });
  },generatedFixtureBase64);
  await page.evaluate(() => window.HalDo.MusicStudio.open());
  const closingCommittedAudioRoot=page.locator('.hdms-root').last();
  await closingCommittedAudioRoot.waitFor({state:'visible'});
  // Wait for the async window initializer to render and bind the restored Song Studio tab before switching.
  await closingCommittedAudioRoot.locator('#hdms-song-local').waitFor({state:'attached'});
  await closingCommittedAudioRoot.locator('[data-tab="sequencer"]').click();
  await closingCommittedAudioRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await closingCommittedAudioRoot.locator('[data-tab="song"]').click();
  await closingCommittedAudioRoot.locator('#hdms-song-generate').waitFor({state:'attached'});
  const projectBeforeCommittedAudioClose=await page.evaluate(() =>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  const mediaCountBeforeCommittedAudioClose=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const count=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();return count;
  });
  await closingCommittedAudioRoot.locator('#hdms-song-generate').click();
  await page.waitForFunction(()=>window.__haldoAudioAssetWriteCommitted===true,null,{timeout:15000});
  await closingCommittedAudioRoot.evaluate(root=>{
    const owner=root.closest('.win-pro,.window,.window-pro');
    if(!owner)throw new Error('Das Besitzerfenster fehlt beim verzögerten IndexedDB-Abschluss.');
    owner.remove();
    window.__haldoTestWindows=window.__haldoTestWindows.filter(win=>win.isConnected);
    if(owner.isConnected||root.isConnected)throw new Error('Das Musikstudiofenster wurde im IndexedDB-Race-Test nicht vollständig entfernt.');
  });
  // Release the transaction callback only after DOM disconnection is guaranteed.
  await page.evaluate(()=>{
    const release=window.__haldoReleaseAudioAssetWrite;
    if(typeof release!=='function')throw new Error('Der gehaltene IndexedDB-Abschluss kann nicht freigegeben werden.');
    release();
  });
  await page.waitForFunction(async expected=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const count=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();return count===expected;
  },mediaCountBeforeCommittedAudioClose,{timeout:10000});
  const projectAfterCommittedAudioClose=await page.evaluate(() =>
    JSON.stringify(window.__haldoTestStore.get('music_studio_pro_v1')));
  assert.equal(projectAfterCommittedAudioClose,projectBeforeCommittedAudioClose,
    'Closing after the IndexedDB binary commit must not persist a stale project snapshot.');
  await page.evaluate(()=>{
    IDBDatabase.prototype.transaction=window.__haldoNativeDbTransaction;
    window.HalDoServices.music.generateSong=window.__haldoOriginalGenerateSong;
    delete window.__haldoNativeDbTransaction;
    delete window.__haldoOriginalGenerateSong;
    delete window.__haldoHoldNextAudioAssetWrite;
    delete window.__haldoAudioAssetWriteCommitted;
    delete window.__haldoReleaseAudioAssetWrite;
  });
  pass('Music Studio: Fensterschluss nach abgeschlossenem IndexedDB-Binärschreibvorgang führt zum Audio-Rollback; Projekt und Medienbestand bleiben unverändert.');



  // Removing an arrangement clip must roll back in-memory state when the
  // persistent project store rejects the write.
  await reopenedWithAudio.locator('[data-tab="arrangement"]').click();
  const clipsBeforeRejectedRemoval=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').audioClips);
  assert.ok(clipsBeforeRejectedRemoval.length>0);
  await page.evaluate(()=>{
    window.__haldoOriginalSetOrThrowForRemoval=window.HalDo.Store.setOrThrow;
    window.HalDo.Store.setOrThrow=function(key,value){
      if(key==='music_studio_pro_v1')throw new Error('Injected project write rejection');
      return window.__haldoOriginalSetOrThrowForRemoval.call(window.HalDo.Store,key,value);
    };
  });
  try {
    await reopenedWithAudio.locator('[data-clip-remove]').first().click();
    await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Speichern fehlgeschlagen: Injected project write rejection'}).waitFor();
    assert.match(await reopenedWithAudio.locator('#hdms-save').innerText(),/Nicht gespeichert/);
    const clipsAfterRejectedRemoval=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1').audioClips);
    assert.deepEqual(clipsAfterRejectedRemoval,clipsBeforeRejectedRemoval,
      'A rejected removal must leave the persisted arrangement unchanged.');
    assert.equal(await reopenedWithAudio.locator('[data-clip-remove]').count(),clipsBeforeRejectedRemoval.length,
      'A rejected removal must rerender the original clip controls.');
  } finally {
    await page.evaluate(()=>{
      if(window.__haldoOriginalSetOrThrowForRemoval)window.HalDo.Store.setOrThrow=window.__haldoOriginalSetOrThrowForRemoval;
      delete window.__haldoOriginalSetOrThrowForRemoval;
    });
  }
  pass('Music Studio: abgewiesenes Speichern beim Entfernen stellt den vorherigen Audio-Clip-Zustand wieder her; Arrangement und Clip-Steuerung bleiben erhalten.');

  // A same-origin audio URL must not be allowed to redirect the browser to an
  // unrelated host. The remote route below records whether the redirect was followed.
  let externalRedirectRequested = false;
  await page.route('**/haldo-audio-redirect-test', route => route.fulfill({
    status:302,
    headers:{location:'https://outside.invalid/redirected-song.wav'}
  }));
  await page.route('https://outside.invalid/**', route => {
    externalRedirectRequested = true;
    return route.fulfill({status:200,contentType:'audio/wav',body:Buffer.from('redirect-target-should-never-be-requested')});
  });
  const beforeRedirectAttempt = await page.evaluate(() => {
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {assets:project.audioAssets.length,clips:project.audioClips.length};
  });
  await page.evaluate(() => {
    window.HalDoServices.music.generateSong = async () => ({
      audioUrl:new URL('/haldo-audio-redirect-test',window.location.href).href,
      mimeType:'audio/wav'
    });
  });
  await reopenedWithAudio.locator('[data-tab="song"]').click();
  await reopenedWithAudio.locator('#hdms-song-generate').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Song-Generierung fehlgeschlagen'}).waitFor();
  const afterRedirectAttempt = await page.evaluate(() => {
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {assets:project.audioAssets.length,clips:project.audioClips.length};
  });
  assert.equal(externalRedirectRequested,false,
    'The music import must reject redirects before requesting a foreign origin.');
  assert.deepEqual(afterRedirectAttempt,beforeRedirectAttempt,
    'A rejected audio redirect must not create an asset or arrangement clip.');
  await page.unroute('**/haldo-audio-redirect-test');
  await page.unroute('https://outside.invalid/**');
  pass('Music Studio: gleich-origin Audio-URLs folgen keinen Weiterleitungen zu fremden Origins und erzeugen bei Ablehnung keine Audio-Assets/Clips.');

  // A large provider response is rejected at the HTTP boundary before the
  // complete body can be materialized as a Blob or imported into IndexedDB.
  const oversizedAudioBytes=Buffer.alloc(20*1024*1024+1);
  await page.route('**/haldo-audio-oversize-test', route => route.fulfill({
    status:200,
    headers:{'content-type':'audio/wav'},
    body:oversizedAudioBytes
  }));
  const beforeOversizedResponse = await page.evaluate(() => {
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {assets:project.audioAssets.length,clips:project.audioClips.length};
  });
  await page.evaluate(() => {
    window.HalDoServices.music.generateSong = async () => ({
      audioUrl:new URL('/haldo-audio-oversize-test',window.location.href).href,
      mimeType:'audio/wav'
    });
  });
  await reopenedWithAudio.locator('#hdms-song-generate').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Song-Generierung fehlgeschlagen: Audiodatei zu groß'}).waitFor();
  const afterOversizedResponse = await page.evaluate(() => {
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {assets:project.audioAssets.length,clips:project.audioClips.length};
  });
  assert.deepEqual(afterOversizedResponse,beforeOversizedResponse,
    'An oversized provider response must not create an asset or arrangement clip.');
  await page.unroute('**/haldo-audio-oversize-test');
  pass('Music Studio: Provider-Audio über 20 MiB wird bereits beim Download abgewiesen, bevor es als Blob oder Projekt-Asset gespeichert wird.');

  // A failed HalDo project write must roll back both the IndexedDB binary and
  // the in-memory asset/arrangement references; no orphan generated track is allowed.
  const beforeFailedImport=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const mediaCount=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {mediaCount,assets:project.audioAssets.length,clips:project.audioClips.length};
  });
  await page.evaluate(()=>{
    const original=window.HalDo.Store.setOrThrow.bind(window.HalDo.Store);
    window.__haldoOriginalStoreSetOrThrow=original;
    window.HalDo.Store.setOrThrow=function(key,value){
      if(key==='music_studio_pro_v1')throw new Error('Injected generated-audio project write rejection');
      return original(key,value);
    };
  });
  await reopenedWithAudio.locator('[data-tab="song"]').click();
  await reopenedWithAudio.locator('#hdms-song-generate').click();
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Song-Generierung fehlgeschlagen'}).waitFor({timeout:20000});
  const failedImportStatus=await reopenedWithAudio.locator('#hdms-status').textContent();
  assert.match(failedImportStatus,/Song-Generierung fehlgeschlagen/,
    'The action-specific audio-generation failure must remain visible after a project persistence failure.');
  assert.match(failedImportStatus,/Speichern fehlgeschlagen: Injected generated-audio project write rejection/,
    'The status must also retain the exact persistent-store failure cause.');
  const afterFailedImport=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('haldo_music_media_v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const mediaCount=await new Promise((resolve,reject)=>{
      const request=db.transaction('assets','readonly').objectStore('assets').count();
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    db.close();
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    return {mediaCount,assets:project.audioAssets.length,clips:project.audioClips.length};
  });
  assert.deepEqual(afterFailedImport,beforeFailedImport,
    'A failed project write must delete the imported binary and must not persist a dangling asset or clip.');
  await page.evaluate(()=>{
    if(window.__haldoOriginalStoreSetOrThrow)window.HalDo.Store.setOrThrow=window.__haldoOriginalStoreSetOrThrow;
    delete window.__haldoOriginalStoreSetOrThrow;
  });
  const strictStoreWriterUsable=await page.evaluate(()=>{
    const key='media-studio-store-restoration-probe';
    try {
      const result=window.HalDo.Store.setOrThrow(key,{verified:true});
      const value=window.HalDo.Store.get(key,null);
      window.HalDo.Store.remove(key);
      return result===true&&!!value&&value.verified===true;
    } catch (error) {
      return false;
    }
  });
  assert.equal(strictStoreWriterUsable,true,'Media failure injections must leave a usable HalDo.Store.setOrThrow function.');
  pass('Music Studio: fehlgeschlagenes Projektspeichern rollt generierte Audio-Binärdatei, Asset-Metadaten und Arrangement-Clip vollständig zurück; der Store-Schreibvertrag bleibt danach nutzbar.');

  // A 181-second source must pass through the real segmented WAV renderer.
  // The source is intentionally small (11.025-kHz mono PCM) so the browser
  // test exercises a >180-second timeline without a giant test fixture.
  await reopenedWithAudio.locator('[data-tab="audio"]').click();
  const longAudioSeconds = 181;
  const longAudioRate = 11025;
  const longAudioFrames = longAudioSeconds * longAudioRate;
  const longAudioFixture = Buffer.alloc(44 + longAudioFrames * 2);
  longAudioFixture.write('RIFF',0,'ascii');
  longAudioFixture.writeUInt32LE(36 + longAudioFrames * 2,4);
  longAudioFixture.write('WAVE',8,'ascii');
  longAudioFixture.write('fmt ',12,'ascii');
  longAudioFixture.writeUInt32LE(16,16);
  longAudioFixture.writeUInt16LE(1,20);
  longAudioFixture.writeUInt16LE(1,22);
  longAudioFixture.writeUInt32LE(longAudioRate,24);
  longAudioFixture.writeUInt32LE(longAudioRate * 2,28);
  longAudioFixture.writeUInt16LE(2,32);
  longAudioFixture.writeUInt16LE(16,34);
  longAudioFixture.write('data',36,'ascii');
  longAudioFixture.writeUInt32LE(longAudioFrames * 2,40);
  for(let i=0;i<longAudioFrames;i++)longAudioFixture.writeInt16LE(Math.round(Math.sin(2*Math.PI*440*i/longAudioRate)*12000),44+i*2);
  await reopenedWithAudio.locator('#hdms-audio-file').setInputFiles({
    name:'haldo-longform-181s.wav',mimeType:'audio/wav',buffer:longAudioFixture
  });
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'Audio importiert und lokal gespeichert'}).waitFor({timeout:30000});
  const longAudioName='haldo-longform-181s.wav';
  const longAudioMeta=await page.evaluate(name=>{
    const project=window.HalDo.Store.get('music_studio_pro_v1');
    return project.audioAssets.find(asset=>asset.name===name)||null;
  },longAudioName);
  assert.ok(longAudioMeta&&longAudioMeta.duration>180.9&&longAudioMeta.size<20*1024*1024,
    'The long-form WAV fixture must be fully imported under the 20-MiB file limit: '+JSON.stringify(longAudioMeta));
  await reopenedWithAudio.locator('[data-audio-add]').last().click();
  const longClipPlacement=await page.evaluate(name=>{
    const project=window.HalDo.Store.get('music_studio_pro_v1');
    const asset=project.audioAssets.find(item=>item.name===name);
    const clip=asset&&project.audioClips.find(item=>item.assetId===asset.id);
    return clip?{bar:clip.bar,bpm:project.bpm,trimStart:clip.trimStart,trimEnd:clip.trimEnd}:null;
  },longAudioName);
  assert.ok(longClipPlacement&&longClipPlacement.trimEnd>180.9,
    'The entire imported source must be represented by an arrangement clip: '+JSON.stringify(longClipPlacement));
  await reopenedWithAudio.locator('[data-tab="master"]').click();
  const longWavPromise=page.waitForEvent('download',{timeout:180000});
  await reopenedWithAudio.locator('#hdms-export').click();
  const longWavDownload=await longWavPromise;
  const longWav=await fs.readFile(await longWavDownload.path());
  assert.equal(longWav.toString('ascii',0,4),'RIFF');
  assert.equal(longWav.toString('ascii',8,12),'WAVE');
  assert.equal(longWav.length,44+longWav.readUInt32LE(40),'Segmented WAV must have a consistent RIFF/data length header.');
  const longWavDuration=longWav.readUInt32LE(40)/(44100*2*2);
  const longClipStart=longClipPlacement.bar*(60/longClipPlacement.bpm*4);
  assert.ok(longWavDuration>180.9&&longWavDuration>=longClipStart+longClipPlacement.trimEnd,
    'The WAV mixdown must retain the complete 181-second source beyond the former 180-second ceiling: '+longWavDuration);
  const longSignalStart=Math.floor((longClipStart+175)*44100);
  const longSignalEnd=longSignalStart+Math.floor(.1*44100);
  let longSignalReal=0,longSignalImag=0;
  for(let i=longSignalStart;i<longSignalEnd;i++){
    const sample=longWav.readInt16LE(44+i*4)/32768;
    const phase=2*Math.PI*440*(i-Math.round(longClipStart*44100))/44100;
    longSignalReal+=sample*Math.cos(phase);longSignalImag+=sample*Math.sin(phase);
  }
  const longTailAmplitude=2*Math.hypot(longSignalReal,longSignalImag)/Math.max(1,longSignalEnd-longSignalStart);
  assert.ok(longTailAmplitude>.08,'A 440-Hz source sample in the final 6 seconds must survive chunk boundaries: '+longTailAmplitude);
  await reopenedWithAudio.locator('#hdms-status').filter({hasText:'WAV erfolgreich gerendert'}).waitFor({timeout:30000});
  pass('Music Studio: 181-Sekunden-Audio wird ohne 180-Sekunden-Abbruch in Segmenten als vollständiger PCM-WAV-Mixdown exportiert; Audiosignal bleibt auch im letzten Abschnitt erhalten.');

  // Expand a complete 10-minute arrangement at 40 BPM, verify pagination,
  // and persist a late audio clip beyond the former 64-bar ceiling.
  await reopenedWithAudio.locator('#hdms-bpm').fill('40');
  await reopenedWithAudio.locator('#hdms-bpm').dispatchEvent('change');
  await reopenedWithAudio.locator('[data-tab="arrangement"]').click();
  for(let i=0;i<11;i++){
    const addBars=reopenedWithAudio.locator('#hdms-arrangement-add-bars');
    assert.equal(await addBars.isEnabled(),true,'Timeline add must remain enabled until the tempo-specific 10-minute limit.');
    await addBars.click();
  }
  const longArrangementState=await page.evaluate(()=>window.__haldoTestStore.get('music_studio_pro_v1'));
  assert.equal(longArrangementState.bpm,40);
  assert.equal(longArrangementState.arrangement.length,100,
    'At 40 BPM, 100 four-beat bars represent exactly ten minutes.');
  assert.equal(await reopenedWithAudio.locator('#hdms-arrangement-add-bars').isDisabled(),true,
    'The arrangement must stop at its tempo-derived 10-minute boundary.');
  assert.equal(await reopenedWithAudio.locator('[data-arrangement-bar]').count(),4,
    'The final page should show only the remaining four bars instead of rendering all 100.');
  assert.match(await reopenedWithAudio.locator('#hdms-arrangement-page-label').innerText(),/Takte 97–100 · Seite 4\/4/);
  await reopenedWithAudio.locator('#hdms-arrangement-page-prev').click();
  assert.equal(await reopenedWithAudio.locator('[data-arrangement-bar]').count(),32,
    'A full intermediate arrangement page must render 32 bars.');
  assert.match(await reopenedWithAudio.locator('#hdms-arrangement-page-label').innerText(),/Takte 65–96 · Seite 3\/4/);
  await reopenedWithAudio.locator('#hdms-arrangement-page-next').click();
  await reopenedWithAudio.locator('[data-arrangement-bar="98"]').selectOption({index:1});
  await reopenedWithAudio.locator('[data-clip-bar]').last().fill('69');
  await reopenedWithAudio.locator('[data-clip-bar]').last().dispatchEvent('change');
  const lateClipState=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    const asset=project.audioAssets.find(item=>item.name==='haldo-longform-181s.wav');
    const clip=project.audioClips.find(item=>item.assetId===asset?.id);
    return {bars:project.arrangement.length,bpm:project.bpm,lastPattern:project.arrangement[98],lateClipBar:clip?.bar,lateClipDuration:asset?.duration};
  });
  assert.deepEqual({bars:lateClipState.bars,bpm:lateClipState.bpm,lateClipBar:lateClipState.lateClipBar},{bars:100,bpm:40,lateClipBar:68});
  assert.ok(lateClipState.lastPattern,'The final timeline page must retain its selected pattern.');
  assert.ok(lateClipState.lateClipDuration>180.9);
  // Moving the clip from page 4 to page 3 schedules a render/rebind. Wait for
  // that real UI transition before issuing another edit through the new input.
  await reopenedWithAudio.locator('#hdms-arrangement-page-label')
    .filter({hasText:'Takte 65–96 · Seite 3/4'}).waitFor({timeout:5000});
  const lateClipInput=reopenedWithAudio.locator('[data-clip-bar]').last();
  assert.equal(await lateClipInput.inputValue(),'69',
    'The clip moved to bar 69 must be displayed on the newly rendered page before the next edit.');
  await lateClipInput.fill('70');
  await lateClipInput.dispatchEvent('change');
  const withinLimitClip=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    const asset=project.audioAssets.find(item=>item.name==='haldo-longform-181s.wav');
    const clip=project.audioClips.find(item=>item.assetId===asset?.id);
    return {bar:clip?.bar,endSeconds:(clip?.bar||0)*(240/project.bpm)+(clip?.trimEnd-clip?.trimStart)};
  });
  assert.equal(withinLimitClip.bar,69,'A clip ending before the ten-minute boundary must remain movable.');
  assert.ok(withinLimitClip.endSeconds<600);
  await lateClipInput.fill('71');
  await lateClipInput.dispatchEvent('change');
  const rejectedLateMove=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    const asset=project.audioAssets.find(item=>item.name==='haldo-longform-181s.wav');
    const clip=project.audioClips.find(item=>item.assetId===asset?.id);
    return {bar:clip?.bar};
  });
  assert.equal(rejectedLateMove.bar,69,'A clip that would exceed ten minutes must roll back to its last valid position.');
  assert.equal(await lateClipInput.inputValue(),'70','The rejected UI edit must restore the previous visible bar value.');
  assert.match(await reopenedWithAudio.locator('#hdms-status').innerText(),/über 10 Minuten verlängern/);
  await reopenedWithAudio.locator('#hdms-arrangement-page-label').filter({hasText:/Takte 65–96 · Seite 3\/4/}).waitFor({timeout:5000});
  assert.match(await reopenedWithAudio.locator('#hdms-arrangement-page-label').innerText(),/Takte 65–96 · Seite 3\/4/);

  await page.evaluate(() => window.__haldoTestWindows.at(-1)?.remove());
  await reopenedWithAudio.waitFor({state:'detached'});
  await page.evaluate(() => HalDo.MusicStudio.open());
  const longTimelineRoot=page.locator('.hdms-root').last();
  await longTimelineRoot.waitFor({state:'visible'});
  await longTimelineRoot.locator('#hdms-pattern-select').waitFor({state:'attached'});
  await longTimelineRoot.locator('[data-tab="arrangement"]').click();
  assert.equal(await longTimelineRoot.locator('[data-arrangement-bar]').count(),32,
    'Reopening must restore the paginated first page without dropping the remaining arrangement.');
  const restoredLongTimeline=await page.evaluate(()=>{
    const project=window.__haldoTestStore.get('music_studio_pro_v1');
    const asset=project.audioAssets.find(item=>item.name==='haldo-longform-181s.wav');
    const clip=project.audioClips.find(item=>item.assetId===asset?.id);
    return {bars:project.arrangement.length,bpm:project.bpm,finalPattern:project.arrangement[98],lateClipBar:clip?.bar};
  });
  assert.deepEqual({bars:restoredLongTimeline.bars,bpm:restoredLongTimeline.bpm,lateClipBar:restoredLongTimeline.lateClipBar},{bars:100,bpm:40,lateClipBar:69},
    'The full 100-bar sequence and a clip positioned after bar 64 must survive close/reopen.');
  await longTimelineRoot.locator('#hdms-arrangement-page-next').click();
  await longTimelineRoot.locator('#hdms-arrangement-page-next').click();
  assert.match(await longTimelineRoot.locator('#hdms-arrangement-page-label').innerText(),/Takte 65–96 · Seite 3\/4/);
  assert.equal(await longTimelineRoot.locator('[data-clip-bar]').last().inputValue(),'70');
  assert.equal(await longTimelineRoot.locator('[data-arrangement-bar="98"]').count(),0,
    'The last page must remain outside the visible range when page three is active.');
  await longTimelineRoot.locator('#hdms-arrangement-page-next').click();
  assert.equal(await longTimelineRoot.locator('[data-arrangement-bar="98"]').count(),1,
    'The fourth page must retain the final pattern cell after restoring the project.');
  pass('Music Studio: 100-bar/10-minute arrangement at 40 BPM is paginated in 32-bar pages; pattern and audio clip after bar 64 survive save, close and reopen.');

  await page.evaluate(() => window.__haldoTestWindows.at(-1)?.remove());
  await longTimelineRoot.waitFor({state:'detached'});

  // VIDEO STUDIO — generate a deterministic source clip, decode it in Chromium,
  // send it through the real production importer, then verify both failure recovery
  // and a successful MediaRecorder/Canvas WebM export.
  fixtureDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haldo-native-media-'));
  const sourcePath = path.join(fixtureDir, 'haldo-source.webm');
  execFileSync('ffmpeg', [
    '-hide_banner','-loglevel','error','-y',
    '-f','lavfi','-i','testsrc2=size=320x180:rate=12',
    '-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=1.2',
    '-map','0:v:0','-map','1:a:0','-t','1.2',
    '-c:v','libvpx','-deadline','realtime','-cpu-used','8',
    '-b:v','500k','-pix_fmt','yuv420p','-g','12',
    '-c:a','libopus','-b:a','64k','-f','webm',sourcePath
  ], {stdio:'pipe'});
  const sourceBytes = await fs.readFile(sourcePath);
  assert.ok(sourceBytes.length > 1000);
  assert.equal(sourceBytes.readUInt32BE(0), 0x1A45DFA3, 'WebM/EBML-Header fehlt.');

  const decodeCheck = await page.evaluate(async bytes => {
    const blob = new Blob([new Uint8Array(bytes)], {type:'video/webm'});
    const url = URL.createObjectURL(blob);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    const result = await new Promise(resolve => {
      const timeout = setTimeout(() => resolve({ok:false, reason:'decoder timeout'}), 10000);
      probe.onloadedmetadata = () => {
        clearTimeout(timeout);
        resolve({ok:true, duration:probe.duration, width:probe.videoWidth, height:probe.videoHeight});
      };
      probe.onerror = () => {
        clearTimeout(timeout);
        resolve({ok:false, code:probe.error?.code, message:probe.error?.message});
      };
      probe.src = url;
      probe.load();
    });
    URL.revokeObjectURL(url);
    probe.removeAttribute('src');
    probe.load();
    return result;
  }, Array.from(sourceBytes));
  assert.equal(decodeCheck.ok, true, 'Testclip kann Chromium nicht decodieren: ' + JSON.stringify(decodeCheck));
  assert.equal(decodeCheck.width, 320);
  assert.equal(decodeCheck.height, 180);
  pass('Video-Testfixture ist unabhängig per Chromium-Decoder geprüft.');

  await page.evaluate(() => HalDo.VideoStudio.open());
  const videoRoot = page.locator('.hdvs-root').last();
  await videoRoot.waitFor({state:'visible'});
  await page.waitForFunction(root => root && root.getAttribute('data-hdvs-ready') === 'true', await videoRoot.elementHandle());
  const videoWorld = videoRoot.locator('[data-live-production-world="video"]');
  await videoWorld.waitFor({state:'visible'});
  const initialVideoProviderConnected=await page.evaluate(()=>{
    const api=window.HalDoServices&&window.HalDoServices.video;
    return !!(api&&typeof api.generateVideo==='function');
  });
  assert.equal(await videoWorld.getAttribute('data-hldp-phase'),initialVideoProviderConnected?'ready':'not-configured',
    'The Video Live Stage must reflect whether the native test harness has registered a real video capability.');
  assert.equal(await videoWorld.locator('[data-hldp-persona]').count(),6,'Video Live Stage must expose the same six shared HalDo identities.');
  assert.equal(await videoWorld.locator('[data-hldp-persona="cyborg"] img').getAttribute('src'),'assets/avatars/personal/haldo-three-quarter-profile.webp');
  const videoCyborgPhoto = videoWorld.locator('[data-hldp-role-card="cyborg"] img[data-avatar-photo]');
  await videoCyborgPhoto.waitFor({state:'attached'});
  assert.equal(await videoCyborgPhoto.getAttribute('data-avatar-app'),'video-studio');
  assert.equal(await videoCyborgPhoto.getAttribute('data-hldp-photo-synced'),'video-studio');
  const photoSyncCalls = await page.evaluate(()=>window.__hldpPhotoSyncCalls);
  assert.ok(photoSyncCalls.some(call=>call.appId==='music-studio'&&call.count===1));
  assert.ok(photoSyncCalls.some(call=>call.appId==='video-studio'&&call.count===1));
  pass('Video Live Stage: persönliche Cyborg-Identität verwendet das bestehende appbezogene Video-Studio-Fotoprofil.');
  // The host window is inserted before the production module's 60 ms listener setup.
  await page.waitForTimeout(140);
  await videoRoot.locator('#hdvs-title-text').fill('HalDo Testfilm');
  await videoRoot.locator('#hdvs-title-position').selectOption('bottom');
  assert.equal(await videoRoot.locator('#hdvs-overlay').innerText(), 'HalDo Testfilm');
  assert.ok((await videoRoot.locator('#hdvs-overlay').getAttribute('class')).includes('bottom'));
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-source.webm', mimeType:'video/webm', buffer:sourceBytes
  });
  await videoRoot.locator('.hdvs-clipname').filter({hasText:'haldo-source.webm'}).waitFor();
  await videoWorld.locator('[data-hldp-status]').filter({hasText:'Videoquelle importiert'}).waitFor();
  assert.equal(await videoWorld.getAttribute('data-hldp-phase'),'imported');


  try {
    await videoRoot.locator('#hdvs-status').waitFor({state:'visible', timeout:5000});
    await page.waitForFunction(() => {
      const roots = Array.from(document.querySelectorAll('.hdvs-root'));
      const status = roots.length ? roots[roots.length - 1].querySelector('#hdvs-status') : null;
      return status && /Video importiert|kann dieser Browser nicht decodieren|Projektinformationen konnten nicht dauerhaft gespeichert werden/.test(status.textContent);
    }, null, {timeout:20000});
  } catch (error) {
    const diagnostic = await videoRoot.evaluate(root => ({
      status:root.querySelector('#hdvs-status')?.textContent || null,
      clips:Array.from(root.querySelectorAll('.hdvs-clipname')).map(node=>node.textContent),
      preview:{readyState:root.querySelector('#hdvs-preview')?.readyState, error:root.querySelector('#hdvs-preview')?.error?.message || null},
      persisted:window.HalDo?.Store?.get?.('haldo_video_studio_pro_v1', null) || null
    }));
    throw new Error('Video import did not settle into a known state: '+JSON.stringify(diagnostic)+'; '+error.message);
  }
  const importStatus = await videoRoot.locator('#hdvs-status').innerText();
  assert.match(importStatus, /Video importiert/, 'Produktiver Videoimport fehlgeschlagen: ' + importStatus);
  // Video Studio controls must expose accessible names and progress semantics.
  // Reorder must remain keyboard-operable rather than being a pointer-only action.
  await videoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-second.webm', mimeType:'video/webm', buffer:sourceBytes
  });
  await videoRoot.locator('.hdvs-clipname').filter({hasText:'haldo-second.webm'}).waitFor();
  const videoAccessibility=await videoRoot.evaluate(root=>{
    const preview=root.querySelector('#hdvs-preview');
    const status=root.querySelector('#hdvs-status');
    const progress=root.querySelector('#hdvs-progress');
    const moveButtons=Array.from(root.querySelectorAll('button[data-action="up"],button[data-action="down"]'));
    return {
      previewLabel:preview?.getAttribute('aria-label')||'',
      statusRole:status?.getAttribute('role')||'',
      statusLive:status?.getAttribute('aria-live')||'',
      progressRole:progress?.getAttribute('role')||'',
      progressLabel:progress?.getAttribute('aria-label')||'',
      progressMin:progress?.getAttribute('aria-valuemin'),
      progressMax:progress?.getAttribute('aria-valuemax'),
      progressNow:progress?.getAttribute('aria-valuenow'),
      moveButtons:moveButtons.map(button=>({
        action:button.dataset.action,
        name:button.getAttribute('aria-label')||'',
        disabled:button.disabled
      }))
    };
  });
  assert.equal(videoAccessibility.previewLabel,'Videovorschau');
  assert.equal(videoAccessibility.statusRole,'status');
  assert.equal(videoAccessibility.statusLive,'polite');
  assert.equal(videoAccessibility.progressRole,'progressbar');
  assert.equal(videoAccessibility.progressLabel,'Videoexport-Fortschritt');
  assert.deepEqual([videoAccessibility.progressMin,videoAccessibility.progressMax,videoAccessibility.progressNow],['0','100','0']);
  assert.deepEqual(videoAccessibility.moveButtons.map(button=>button.name),[
    'Clip haldo-source.webm nach oben verschieben',
    'Clip haldo-source.webm nach unten verschieben',
    'Clip haldo-second.webm nach oben verschieben',
    'Clip haldo-second.webm nach unten verschieben'
  ]);
  assert.equal(videoAccessibility.moveButtons[0].disabled,true);
  assert.equal(videoAccessibility.moveButtons[1].disabled,false);
  assert.equal(videoAccessibility.moveButtons[2].disabled,false);
  assert.equal(videoAccessibility.moveButtons[3].disabled,true);
  const keyboardMoveDown=videoRoot.locator('.hdvs-clip').first().locator('[data-action="down"]');
  await keyboardMoveDown.focus();
  assert.equal(await keyboardMoveDown.evaluate(button=>document.activeElement===button),true,
    'Clip reorder control must be keyboard focusable.');
  await keyboardMoveDown.press('Enter');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.hdvs-root .hdvs-clipname'))
    .map(node=>node.textContent).join('|').includes('haldo-second.webm') &&
    Array.from(document.querySelectorAll('.hdvs-root .hdvs-clipname'))[0]?.textContent.startsWith('1. haldo-second.webm'));
  const reorderedNames=await videoRoot.locator('.hdvs-clipname').allTextContents();
  assert.ok(reorderedNames[0].includes('haldo-second.webm')&&reorderedNames[1].includes('haldo-source.webm'),
    'Enter must move the focused clip down into the next timeline position.');
  await videoRoot.locator('.hdvs-clip').first().locator('[data-action="remove"]').click();
  await page.waitForFunction(()=>document.querySelectorAll('.hdvs-root .hdvs-clip').length===1);
  assert.match(await videoRoot.locator('.hdvs-clipname').first().innerText(),/haldo-source\.webm/);
  pass('Video Studio: Videovorschau, Live-Status und Exportfortschritt haben Screenreader-Semantik; Clip-Sortierung ist benannt und per Enter-Taste bedienbar.');
  // Import probes metadata in a detached media element; the visible preview loads
  // only when the user selects the clip, matching the actual editor workflow.
  await videoRoot.locator('.hdvs-clipname').first().click();
  await page.waitForFunction(() => {
    const preview = document.querySelector('.hdvs-root #hdvs-preview');
    return preview && preview.readyState >= 1 && preview.videoWidth > 0;
  }, null, {timeout:15000});
  const importedMetadata = await videoRoot.locator('#hdvs-preview').evaluate(video => ({
    width:video.videoWidth, height:video.videoHeight, duration:video.duration
  }));
  assert.equal(importedMetadata.width, 320);
  assert.equal(importedMetadata.height, 180);
  assert.ok(importedMetadata.duration > 0);
  const clipVolumeControl=videoRoot.locator('.hdvs-clip').first().locator('[data-audio="volume"]');
  const clipMuteControl=videoRoot.locator('.hdvs-clip').first().locator('[data-audio="muted"]');
  assert.equal(await clipVolumeControl.getAttribute('min'),'0');
  assert.equal(await clipVolumeControl.getAttribute('max'),'200');
  await clipVolumeControl.evaluate(node=>{node.value='150';node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.equal(await videoRoot.locator('.hdvs-clip').first().locator('[data-audio-volume-value]').innerText(),'150 %');
  assert.equal(await clipMuteControl.isChecked(),false);
  await clipMuteControl.check();
  assert.equal(await clipMuteControl.isChecked(),true);
  await clipMuteControl.uncheck();
  assert.equal(await clipMuteControl.isChecked(),false);
  pass('Video Studio: pro Clip gibt es einen zugänglichen 0–200-%-Audio-Regler und eine echte Stummschaltung.');
  pass('Video Studio: echten WebM-Clip über die aktive Importoberfläche laden und Metadaten lesen.');
  await videoRoot.locator('#hdvs-play-clip').click();
  await videoWorld.locator('[data-hldp-status]').filter({hasText:'Videovorschau läuft'}).waitFor();
  assert.equal(await videoWorld.getAttribute('data-hldp-phase'),'preview');
  await videoRoot.locator('#hdvs-stop').click();
  await videoWorld.locator('[data-hldp-status]').filter({hasText:'Wiedergabe gestoppt'}).waitFor();
  assert.equal(await videoWorld.getAttribute('data-hldp-phase'),'stopped');
  pass('Video Studio: Live Production World folgt dem tatsächlichen Start und Stopp der Videovorschau.');

  // Export setup previously constructed MediaStream before entering try/finally.
  // This deterministic failure verifies that the visible UI is always recoverable.
  await page.evaluate(() => {
    window.__haldoOriginalMediaStream = window.MediaStream;
    window.MediaStream = function () { throw new Error('Injected MediaStream setup failure'); };
  });
  await videoRoot.locator('#hdvs-export').click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Videoexport fehlgeschlagen: Injected MediaStream setup failure'}).waitFor();
  assert.equal(await videoRoot.locator('#hdvs-export').isDisabled(), false,
    'Export button must be restored after MediaStream setup throws.');
  await page.evaluate(() => { window.MediaStream = window.__haldoOriginalMediaStream; });
  pass('Video Studio: MediaStream-Setupfehler wird angezeigt und Export-Schaltfläche zuverlässig wieder aktiviert.');

  // Test the real clip mixer before encoding a non-muted WebM export.
  await clipVolumeControl.evaluate(node=>{node.value='50';node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}));});
  await clipMuteControl.uncheck();
  assert.equal(await clipVolumeControl.inputValue(),'50');
  // Test a real export from the imported source clip.
  const realExport = page.waitForEvent('download', {timeout:30000})
    .then(download => ({download}))
    .catch(error => ({error:error.message}));
  await videoRoot.locator('#hdvs-export').click();
  await page.waitForFunction(() => {
    const status = document.querySelector('.hdvs-root #hdvs-status');
    return status && /Export abgeschlossen|Videoexport fehlgeschlagen/.test(status.textContent);
  }, null, {timeout:20000});
  const exportState = await videoRoot.evaluate(root => ({
    status:root.querySelector('#hdvs-status')?.textContent || '',
    currentTime:root.querySelector('#hdvs-preview')?.currentTime || 0,
    duration:root.querySelector('#hdvs-preview')?.duration || 0,
    paused:root.querySelector('#hdvs-preview')?.paused,
    readyState:root.querySelector('#hdvs-preview')?.readyState,
    progress:root.querySelector('[data-progress]')?.style.width || ''
  }));
  assert.match(exportState.status, /Export abgeschlossen/,
    'Produktiver Videoexport nicht abgeschlossen: ' + JSON.stringify(exportState));
  const downloadResult = await realExport;
  assert.ok(downloadResult.download, 'Kein Download nach erfolgreichem Export: ' + String(downloadResult.error || 'unbekannt'));
  const videoDownload = downloadResult.download;
  const videoPath = await videoDownload.path();
  const videoBytes = await fs.readFile(videoPath);
  assert.ok(videoBytes.length > 1000, 'Videoexport hat keine verwertbaren Mediendaten erzeugt.');
  assert.equal(videoBytes.readUInt32BE(0), 0x1A45DFA3, 'Export enthält keinen gültigen WebM/EBML-Header.');
  console.log('DEBUG Video export state: ' + JSON.stringify(exportState) + ' · bytes=' + videoBytes.length);
  // Count video frames without asking ffprobe to decode Opus packets. Audio is
  // validated separately by strict FFmpeg decoding and a PCM non-silence check.
  const videoProbeJson = execFileSync('ffprobe', [
    '-v','error','-select_streams','v:0','-count_frames','-show_streams','-show_format','-of','json',videoPath
  ], {encoding:'utf8'});
  const videoProbe = JSON.parse(videoProbeJson);
  assert.match(videoProbe.format.format_name, /matroska|webm/);
  const videoStream = (videoProbe.streams || []).find(stream => stream.codec_type === 'video');
  assert.ok(videoStream, 'Der WebM-Export enthält keinen Videostream: ' + videoProbeJson);
  const decodedVideoFrames = Number(videoStream.nb_read_frames || 0);
  assert.ok(decodedVideoFrames >= 3,
    'Der WebM-Export enthält nicht mindestens drei decodierbare Videoframes ('+decodedVideoFrames+'). ' + videoProbeJson);

  const audioProbeJson = execFileSync('ffprobe', [
    '-v','error','-select_streams','a:0','-show_streams','-show_format','-of','json',videoPath
  ], {encoding:'utf8'});
  const audioProbe = JSON.parse(audioProbeJson);
  const audioStream = (audioProbe.streams || []).find(stream => stream.codec_type === 'audio');
  assert.ok(audioStream, 'Der WebM-Export enthält keinen Audiostream: ' + audioProbeJson);

  // Ask ffprobe only for video packets. Audio packet parsing can emit
  // codec-header warnings even when the complete audio stream decodes to PCM;
  // audio validity is verified below by strict decoding and measured signal.
  const packetJson = execFileSync('ffprobe', [
    '-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pts_time,duration_time','-of','json',videoPath
  ], {encoding:'utf8'});
  const videoPackets = JSON.parse(packetJson).packets || [];
  const lastVideoTime = videoPackets.reduce((last, packet) => Math.max(last,
    Number(packet.pts_time) + Math.max(0, Number(packet.duration_time) || 0)), 0);
  assert.ok(videoPackets.length >= 3 && lastVideoTime >= 0.1,
    'Der WebM-Export enthält nicht mindestens drei Videopakete über mindestens 100 ms ('+videoPackets.length+' Pakete, '+lastVideoTime.toFixed(3)+' s). ' + packetJson);

  // Decode the complete file with fatal decoder-error handling, then extract
  // the audio to PCM and confirm that the exported track contains real signal.
  execFileSync('ffmpeg', ['-v','error','-xerror','-i',videoPath,'-map','0:v:0','-map','0:a:0','-f','null','-'], {stdio:'pipe'});
  const pcmBytes = execFileSync('ffmpeg', [
    '-v','error','-xerror','-i',videoPath,'-map','0:a:0',
    '-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','pipe:1'
  ], {maxBuffer:8*1024*1024});
  assert.ok(pcmBytes.length >= 48000,
    'Der exportierte Audiostream enthält weniger als 0,5 Sekunden decodierbare PCM-Daten.');
  let pcmEnergy = 0;
  let pcmSamples = 0;
  for (let offset=0;offset+1<pcmBytes.length;offset+=2) {
    const sample = pcmBytes.readInt16LE(offset);
    pcmEnergy += sample*sample;
    pcmSamples += 1;
  }
  const pcmRms = pcmSamples ? Math.sqrt(pcmEnergy/pcmSamples) : 0;
  assert.ok(pcmRms > 100,
    'Der exportierte Audiostream ist stumm oder nahezu stumm (PCM RMS '+pcmRms.toFixed(2)+').');
  console.log('DEBUG WebM verification: '+JSON.stringify({
    bytes:videoBytes.length,
    decodedVideoFrames,
    videoPackets:videoPackets.length,
    videoTimelineSeconds:Number(lastVideoTime.toFixed(3)),
    audioPcmBytes:pcmBytes.length,
    audioPcmRms:Number(pcmRms.toFixed(2))
  }));
  await videoRoot.locator('#hdvs-status').filter({hasText:'Export abgeschlossen'}).waitFor();
  await videoWorld.locator('[data-hldp-status]').filter({hasText:'WebM-Export abgeschlossen'}).waitFor();
  assert.equal(await videoWorld.getAttribute('data-hldp-phase'),'exported');
  assert.equal(await videoRoot.locator('#hdvs-export').isDisabled(), false);
  pass('Video Studio: realer WebM-Export ist nicht leer und durch FFprobe als abspielbare Datei lesbar.');

  // A muted clip must remain silent in the actual exported audio stream, not
  // only show a checked control in the editor.
  await clipMuteControl.check();
  const mutedExportPromise=page.waitForEvent('download',{timeout:30000});
  await videoRoot.locator('#hdvs-export').click();
  await videoRoot.locator('#hdvs-status').filter({hasText:'Export abgeschlossen:'}).waitFor({timeout:20000});
  const mutedDownload=await mutedExportPromise;
  const mutedVideoPath=await mutedDownload.path();
  const mutedPcm=execFileSync('ffmpeg',[
    '-v','error','-xerror','-i',mutedVideoPath,'-map','0:a:0',
    '-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','pipe:1'
  ],{maxBuffer:8*1024*1024});
  let mutedEnergy=0,mutedSamples=0;
  for(let offset=0;offset+1<mutedPcm.length;offset+=2){
    const sample=mutedPcm.readInt16LE(offset);mutedEnergy+=sample*sample;mutedSamples++;
  }
  const mutedRms=mutedSamples?Math.sqrt(mutedEnergy/mutedSamples):0;
  assert.ok(mutedPcm.length>=48000,'The muted WebM must still contain a decodable audio stream.');
  assert.ok(mutedRms<100,'A muted clip must export near-silence (PCM RMS '+mutedRms.toFixed(2)+').');
  pass('Video Studio: Clip-Stummschaltung verändert das tatsächliche WebM-Audio; FFmpeg misst nahezu Stille.');

  // Project files preserve per-clip gain and mute settings, while version-1
  // projects created before the mixer default safely to 100 percent/unmuted.
  const mixerProjectDownloadPromise=page.waitForEvent('download',{timeout:10000});
  await videoRoot.locator('#hdvs-save').click();
  const mixerProjectDownload=await mixerProjectDownloadPromise;
  const mixerProjectPath=await mixerProjectDownload.path();
  const mixerProject=JSON.parse(await fs.readFile(mixerProjectPath,'utf8'));
  assert.equal(mixerProject.version,1,'The audio mixer must preserve the existing video project format version.');
  assert.equal(mixerProject.clips[0].volume,0.5);
  assert.equal(mixerProject.clips[0].muted,true);
  await videoRoot.locator('#hdvs-project-file').setInputFiles({
    name:'haldo-video-mixer-project.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(mixerProject))
  });
  await videoRoot.locator('#hdvs-status').filter({hasText:'Projekt geöffnet.'}).waitFor();
  assert.equal(await videoRoot.locator('.hdvs-clip').first().locator('[data-audio="volume"]').inputValue(),'50');
  assert.equal(await videoRoot.locator('.hdvs-clip').first().locator('[data-audio="muted"]').isChecked(),true);
  const legacyProject={format:'haldo-video-project',version:1,projectName:'Legacy',title:'',titlePosition:'center',clips:[{name:'legacy-video.webm',start:0,end:1,duration:1}]};
  await videoRoot.locator('#hdvs-project-file').setInputFiles({
    name:'haldo-video-legacy-project.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacyProject))
  });
  await videoRoot.locator('#hdvs-status').filter({hasText:'Projekt geöffnet.'}).waitFor();
  assert.equal(await videoRoot.locator('.hdvs-clip').first().locator('[data-audio="volume"]').inputValue(),'100');
  assert.equal(await videoRoot.locator('.hdvs-clip').first().locator('[data-audio="muted"]').isChecked(),false);
  pass('Video Studio: Audio-Mixer-Einstellungen werden im Projekt gespeichert und ältere v1-Projekte bleiben kompatibel.');

  // Closing the owning OS window while MediaRecorder is finishing must not
  // turn the recorder's cleanup onstop event into a downloadable partial movie.
  await page.evaluate(() => window.HalDo.VideoStudio.open());
  const closingVideoRoot = page.locator('.hdvs-root').last();
  await closingVideoRoot.waitFor({state:'visible'});
  await page.waitForTimeout(140);
  await closingVideoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-close-during-export.webm', mimeType:'video/webm', buffer:sourceBytes
  });
  await page.waitForFunction(() => {
    const roots = Array.from(document.querySelectorAll('.hdvs-root'));
    const status = roots[roots.length - 1]?.querySelector('#hdvs-status');
    return status && /Video importiert/.test(status.textContent);
  }, null, {timeout:20000});
  await closingVideoRoot.locator('.hdvs-clipname').first().click();
  await page.waitForFunction(() => {
    const roots = Array.from(document.querySelectorAll('.hdvs-root'));
    const preview = roots[roots.length - 1]?.querySelector('#hdvs-preview');
    return preview && preview.readyState >= 1 && preview.videoWidth > 0;
  }, null, {timeout:15000});
  await page.evaluate(() => {
    window.__haldoNativeMediaRecorderForClose = window.MediaRecorder;
    window.__haldoDeferredRecorderStarted = false;
    window.__haldoDeferredRecorderCompleted = false;
    class DeferredMediaRecorder {
      constructor(stream, options) {
        this.stream = stream;
        this.mimeType = options && options.mimeType || 'video/webm';
        this.state = 'inactive';
        this.ondataavailable = null;
        this.onerror = null;
        this.onstop = null;
      }
      static isTypeSupported() { return true; }
      start() { this.state = 'recording'; }
      requestData() {
        if (this.state !== 'inactive' && typeof this.ondataavailable === 'function') {
          this.ondataavailable({data:new Blob(['haldo-test-webm-segment'], {type:this.mimeType})});
        }
      }
      stop() {
        if (this.state === 'inactive') return;
        this.state = 'inactive';
        window.__haldoDeferredRecorderStarted = true;
        window.setTimeout(() => {
          if (typeof this.ondataavailable === 'function') {
            this.ondataavailable({data:new Blob(['haldo-test-webm-segment'], {type:this.mimeType})});
          }
          window.__haldoDeferredRecorderCompleted = true;
          if (typeof this.onstop === 'function') this.onstop(new Event('stop'));
        }, 900);
      }
    }
    window.MediaRecorder = DeferredMediaRecorder;
  });
  const unexpectedCloseDownload = page.waitForEvent('download', {timeout:2500})
    .then(download => download.suggestedFilename())
    .catch(() => null);
  await closingVideoRoot.locator('#hdvs-export').click();
  await page.waitForFunction(() => window.__haldoDeferredRecorderStarted === true, null, {timeout:20000});
  await closingVideoRoot.evaluate(root => {
    const owner = root.closest('.win-pro, .window, .window-pro');
    if (!owner) throw new Error('The active Video Studio owner window is missing.');
    owner.remove();
  });
  await page.waitForFunction(() => window.__haldoDeferredRecorderCompleted === true, null, {timeout:5000});
  const closeDownloadName = await unexpectedCloseDownload;
  assert.equal(closeDownloadName, null,
    'Closing Video Studio while MediaRecorder is finishing must not download a partial WebM file: ' + String(closeDownloadName));
  await page.evaluate(() => {
    if (window.__haldoNativeMediaRecorderForClose) window.MediaRecorder = window.__haldoNativeMediaRecorderForClose;
    delete window.__haldoNativeMediaRecorderForClose;
    delete window.__haldoDeferredRecorderStarted;
    delete window.__haldoDeferredRecorderCompleted;
  });
  pass('Video Studio: closing the owning OS window during MediaRecorder onstop suppresses partial WebM download.');

  // Closing during a stalled preview play() must abort the export immediately,
  // release its capture tracks and avoid leaving an async render promise hanging.
  await page.evaluate(() => window.HalDo.VideoStudio.open());
  const stalledVideoRoot = page.locator('.hdvs-root').last();
  await stalledVideoRoot.waitFor({state:'visible'});
  await page.waitForTimeout(140);
  await stalledVideoRoot.locator('#hdvs-files').setInputFiles({
    name:'haldo-close-during-play.webm', mimeType:'video/webm', buffer:sourceBytes
  });
  await page.waitForFunction(() => {
    const roots = Array.from(document.querySelectorAll('.hdvs-root'));
    const status = roots[roots.length - 1]?.querySelector('#hdvs-status');
    return status && /Video importiert/.test(status.textContent);
  }, null, {timeout:20000});
  await stalledVideoRoot.locator('.hdvs-clipname').first().click();
  await page.waitForFunction(() => {
    const preview = document.querySelectorAll('.hdvs-root');
    const video = preview[preview.length - 1]?.querySelector('#hdvs-preview');
    return video && video.readyState >= 1 && video.videoWidth > 0;
  }, null, {timeout:15000});
  await stalledVideoRoot.locator('#hdvs-stop').click();
  await page.evaluate(() => {
    const root = Array.from(document.querySelectorAll('.hdvs-root')).pop();
    const video = root?.querySelector('#hdvs-preview');
    if (!video) throw new Error('The active preview video is missing before the stalled-play cancellation test.');
    window.__haldoNativeVideoPlay = video.play.bind(video);
    window.__haldoVideoPlayPending = false;
    video.play = function () {
      window.__haldoVideoPlayPending = true;
      return new Promise(function () {});
    };
    window.__haldoNativeCanvasCaptureStream = HTMLCanvasElement.prototype.captureStream;
    window.__haldoVideoExportCanvasTrack = null;
    HTMLCanvasElement.prototype.captureStream = function () {
      const stream = window.__haldoNativeCanvasCaptureStream.apply(this, arguments);
      window.__haldoVideoExportCanvasTrack = stream.getVideoTracks()[0] || null;
      return stream;
    };
  });
  const stalledExportDownload = page.waitForEvent('download', {timeout:1800})
    .then(download => download.suggestedFilename())
    .catch(() => null);
  await stalledVideoRoot.locator('#hdvs-export').click();
  await page.waitForFunction(() => window.__haldoVideoPlayPending === true, null, {timeout:15000});
  await stalledVideoRoot.evaluate(root => {
    const owner = root.closest('.win-pro, .window, .window-pro');
    if (!owner) throw new Error('The active Video Studio owner window is missing during stalled playback.');
    owner.remove();
  });
  await page.waitForFunction(() => window.__haldoVideoExportCanvasTrack?.readyState === 'ended', null, {timeout:3000});
  const stalledDownloadName = await stalledExportDownload;
  assert.equal(stalledDownloadName, null,
    'Closing Video Studio while the source video play() promise is pending must abort the render and suppress a partial WebM download.');
  await page.evaluate(() => {
    if (window.__haldoNativeCanvasCaptureStream) HTMLCanvasElement.prototype.captureStream = window.__haldoNativeCanvasCaptureStream;
    delete window.__haldoNativeCanvasCaptureStream;
    delete window.__haldoVideoExportCanvasTrack;
    delete window.__haldoVideoPlayPending;
    delete window.__haldoNativeVideoPlay;
  });
  pass('Video Studio: closing during a pending source-video play() aborts the render promise, releases the canvas capture track and prevents a partial WebM download.');

  assert.deepEqual(errors, [], 'Ungefangene JavaScript-Laufzeitfehler: ' + errors.join(' | '));
  pass('Keine ungefangenen JavaScript-Laufzeitfehler während der Music-/Video-Kernabläufe.');
  console.log('RESULT ' + checks.length + '/' + checks.length + ' aktive Media-Studio-Chromium-Checks bestanden.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  if (fixtureDir) await fs.rm(fixtureDir, {recursive:true, force:true});
}

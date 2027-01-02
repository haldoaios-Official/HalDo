import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
assert.match(html, /<\/body>\s*<\/html>\s*$/i,
  'All integrated scripts must remain inside body and the document closing tags must be last');
const welcomeMatch = html.match(/<script id="haldo-v161-global-welcome">([\s\S]*?)<\/script>/);
assert.ok(welcomeMatch, 'Universal Welcome Experience script must exist');
const welcome = welcomeMatch[1];

assert.match(welcome, /document\.title\.match/,
  'Welcome build label must derive from the current document title');
assert.match(welcome, /value\.indexOf\('\.'\)/,
  'Integer build numbers must be normalized consistently');
assert.doesNotMatch(welcome, /H\.Master\.version\s*=\s*BUILD/,
  'Welcome code must not overwrite the core Master version');
assert.doesNotMatch(welcome, /H\.SystemV157\.version\s*=\s*BUILD/,
  'Welcome code must not overwrite System Core version metadata');
assert.doesNotMatch(welcome, /H\.SystemDiagnostics\.version\s*=\s*BUILD/,
  'Welcome code must not overwrite Diagnostics version metadata');
assert.match(welcome, /H\.WelcomeExperience=\{version:BUILD/,
  'Welcome API must expose its own derived version');

assert.match(welcome, /OVERLAY_ID='haldo-v161-welcome'/,
  'The established welcome overlay ID must remain stable');
assert.match(welcome, /PERSONAS=\[/,
  'Welcome must expose the six distinct HalDo persona choices');
for (const persona of ['ai','ki','jarvis','cyborg','robot','hologram']) {
  assert.match(welcome, new RegExp("id:'" + persona + "'"),
    'Welcome persona must include ' + persona);
}
assert.match(welcome, /data-haldo-persona-choice/,
  'Welcome persona choices must be interactive buttons');
assert.match(welcome, /buttonEl=root\.querySelector\('\.h161-button'\)/,
  'The primary launch action must remain the main explicit Welcome action; the skip action is secondary');
assert.match(welcome, /var known=\{'jarvis':'HalDo Jarvis AI Pro Max'/,
  'The existing Jarvis app title contract must remain compatible');
assert.match(welcome, /localStorage\.setItem\('haldo_welcome_persona'/,
  'Welcome persona choice must persist locally');
assert.match(welcome, /var welcomePhoto=H\.PersonalPhotoLibrary&&typeof H\.PersonalPhotoLibrary\.getSelected/,
  'Welcome must read the locally selected personal photo');
assert.match(welcome, /data-personal-photo src="'\+esc\(welcomePhoto\.src\)/,
  'Welcome must render the selected personal photo, not a hardcoded logo image');
assert.match(welcome, /function photoChoiceMarkup\(\)/,
  'Welcome must render a direct four-photo personal selection strip');
assert.match(welcome, /data-personal-photo-choice=/,
  'Welcome photo options must be exposed as accessible, interactive controls');
assert.ok(welcome.includes('<details class="h161-photo-settings">'),
  'Personal photo choices must remain available inside a native, keyboard-accessible disclosure.');
assert.ok(welcome.includes("shortLabel:'AI'") && welcome.includes('esc(item.shortLabel)'),
  'Persona controls must use concise visible labels while retaining the complete persona names.');
assert.ok(welcome.includes("aria-label=\"'+esc(item.label)+' auswählen\""),
  'Compact persona controls must keep descriptive accessible names.');
assert.match(welcome, /H\.PersonalPhotoLibrary\.select\(choice\.getAttribute\('data-personal-photo-choice'\)\)/,
  'Welcome photo selection must use the shared local photo library');
assert.match(welcome, /Tawûsî Melek · goldenes Licht und Frieden/,
  'The welcome must include the explicitly requested Tawûsî Melek greeting');
assert.match(welcome, /greeting=isApp\?'Willkommen bei':'Willkommen, Halil Donma'/,
  'The OS welcome must greet Halil Donma personally while app-specific wording stays generic.');
assert.match(welcome, /class="h161-stage" data-avatar-stage>/,
  'The existing welcome portrait must expose the shared Living Avatar activity state.');
assert.match(welcome, /class="h161-speak"[^>]*aria-pressed="false"/,
  'The welcome must provide an explicit, accessible control for its spoken greeting.');
assert.match(welcome, /voice\.speak\(buildWelcomeSpeech\(\)\)/,
  'The welcome voice action must use the existing shared Voice Hub rather than another TTS engine.');
assert.match(welcome, /H\.VoiceHub\.stop\(\)/,
  'The welcome voice action must be stoppable through the shared Voice Hub.');
assert.match(welcome, /setAttribute\('aria-modal','true'\)/,
  'The welcome overlay must retain modal semantics');
assert.match(html, /prefers-reduced-motion:reduce/,
  'The base welcome styles must respect reduced-motion preferences');
assert.match(welcome, /known=\{[^}]*'arztbuch':'HalDo Arztbuch Pro Max Professionell'/,
  'The Arztbuch must keep its full professional HalDo app name');
assert.match(welcome, /'anatomy':'Farbige Anatomie Pro Max Professionell'/,
  'The 3D Anatomy app must keep its full professional HalDo app name');
assert.match(html, /data-haldo-pinned-app="arztbuch"/,
  'The encrypted Arztbuch must have a visible main-sidebar launch button');
assert.match(html, /data-haldo-pinned-app="anatomy"/,
  'The 3D Anatomy app must have a visible main-sidebar launch button');
assert.match(html, /haldo-pinned-health-app-launchers/,
  'Visible health-app buttons must be wired to the shared HalDo launcher');
assert.match(welcome, /'fahrschule':'HalDo Fahrschule'/,
  'The Fahrschule must keep its explicit HalDo app name');
assert.match(welcome, /openApp:function\(app,callback\)\{return showWelcome\(app,callback\);\}/,
  'App-specific welcome remains available as an explicit opt-in API');
assert.doesNotMatch(welcome, /var previousLaunch=H\.Launch/,
  'The full-screen welcome must not wrap the global app launcher');
assert.doesNotMatch(welcome, /H\.Launch\s*=\s*function\(app\)/,
  'Normal app launches must not be intercepted by the welcome module');
assert.equal((welcome.match(/window\.setTimeout\(openSystem,260\)/g)||[]).length,1,
  'The system welcome must be scheduled exactly once at startup');
assert.match(welcome, /buttonEl\.disabled=true/,
  'The welcome action must prevent duplicate activation');
assert.ok(welcome.includes('var welcomeCompleted=false;')&&welcome.includes('function completeWelcome(){'),
  'Welcome dismissal must use one idempotent completion path.');
assert.ok(welcome.includes("root.addEventListener('transitionend'")&&welcome.includes('window.setTimeout(completeWelcome,520)'),
  'Welcome dismissal must clean up on transitionend and keep a time-based fallback.');
assert.ok(welcome.includes("var skipMarkup=isApp?'<button class=\"h161-skip\" type=\"button\" aria-label=\"App-Begrüßung überspringen und App öffnen\">Überspringen</button>':'';"),
  'Only app-specific Welcome overlays must show an accessible skip action.');
assert.ok(welcome.includes("var skipEl=root.querySelector('.h161-skip');")&&welcome.includes("if(skipEl)skipEl.addEventListener('click',function(){completeWelcome();});"),
  'The skip action must use the same idempotent completion path as the primary launch action.');
assert.ok(welcome.includes('if(skipEl)skipEl.disabled=true;')&&welcome.includes('buttonEl.disabled=true;'),
  'Completing Welcome must disable both actions to prevent duplicate launches.');


const motion = read('js/haldo-welcome-motion.js');
assert.match(motion, /"portrait actions"/,
  'The welcome action row must remain in the shared desktop grid.');
assert.match(motion, /"actions"/,
  'The spoken greeting action row must remain in the mobile welcome grid.');
assert.ok(motion.includes('grid-template-areas:')&&motion.includes('"brand brand"')&&motion.includes('"portrait tawusi"'),
  'The existing shared Welcome motion module must provide the modern desktop split composition.');
assert.ok(motion.includes('@media(max-width:920px)')&&motion.includes('grid-template-columns:minmax(0,1fr)')&&motion.includes('"portrait"'),
  'The same Welcome must collapse into a single-column mobile composition.');
assert.ok(motion.includes('grid-template-columns:repeat(2,minmax(0,1fr))')&&motion.includes('max-width:360px'),
  'Photo and persona controls must remain legible on narrow mobile screens.');
assert.ok(motion.includes('prefers-reduced-motion:reduce'),
  'The modern Welcome layout must keep its reduced-motion support.');
assert.ok(motion.includes('h168-presence')&&motion.includes('h168-orbit'),
  'The welcome motion layer must add a visible presence HUD and orbital portrait rings.');
assert.ok(motion.includes('h168-avatar-breathe')&&motion.includes('h168-presence-pulse'),
  'The personal portrait stage must use natural breathing/perspective and living presence animation.');
assert.ok(motion.includes('PERSONA_PRESENCE')&&motion.includes('h168PresencePersona'),
  'The live presence HUD must reflect the active AI/KI/Jarvis/Cyborg/Robot/Hologram persona.');
assert.ok(motion.includes('details.h161-photo-settings{')&&motion.includes('grid-area:photos;')&&motion.includes('grid-area:auto;width:100%'),
  'The photo disclosure must occupy the Welcome photo row while its inner picker keeps its existing grid.');
assert.ok(motion.includes('min-height:clamp(360px,52vh,520px)'),
  'The desktop portrait stage must be scaled to leave room for the greeting controls.');
assert.ok(motion.includes('details.h161-photo-settings>summary:focus-visible'),
  'The photo disclosure summary must retain a visible keyboard focus state.');
assert.ok(motion.includes("voice.on('state',onVoiceState)")&&motion.includes("document.addEventListener('haldo:identity:activity',onIdentityActivity)"),
  'The live presence HUD must follow the shared Voice Hub and Identity Bridge, not a second speech engine.');
const emblem = read('js/haldo-angel-emblem.js');
const bridge = read('js/haldo-identity-bridge.js');
const photoLibrary = read('js/haldo-personal-photo-library.js');
const liveProductionWorld = read('HalDo/apps/shared/haldo-live-production-world.js');
const appWelcomeRouter = read('js/haldo-app-welcome-router.js');
assert.match(photoLibrary, /function getForPersona\(persona\)/,
  'Studio persona portraits must reuse the Welcome persona photo assignments.');
assert.match(liveProductionWorld, /data-hldp-persona/,
  'Music and Video Live Production World must expose the shared six-role avatar selector.');
assert.match(liveProductionWorld, /H\.LivingAvatar\.open\(persona\)/,
  'Studio persona buttons must launch the canonical shared Living Avatar.');
assert.match(liveProductionWorld, /haldo:identity:activity/,
  'Studio avatars must react to the shared real listening/thinking/speaking activity events.');
assert.match(liveProductionWorld, /prefers-reduced-motion:reduce/,
  'Studio avatar movement must respect reduced-motion preferences.');
assert.ok(html.includes('<script src="./js/haldo-app-welcome-router.js"></script>'),
  'The shared app Welcome router must be loaded into the real shell.');
assert.ok(html.indexOf('haldo-app-welcome-router.js') > html.indexOf('HalDo/apps/developer-workbench/haldo-developer-workbench.js'),
  'The app Welcome router must load after all app modules and their final launcher wrappers.');
assert.ok(appWelcomeRouter.includes("version:'2.0.0'"),
  'The shared App Welcome Router must expose its startup-only policy version.');
assert.ok(appWelcomeRouter.includes("policy:'os-startup-only'"),
  'The full-screen Welcome must be restricted to the single OS startup experience.');
assert.ok(appWelcomeRouter.includes('return directLaunch.apply(this,arguments)'),
  'Normal app launches must delegate immediately to the existing final dispatcher.');
assert.ok(appWelcomeRouter.includes('launch.__haldoDirectLaunch=directLaunch'),
  'The preserved direct dispatcher must remain inspectable for compatibility.');
assert.ok(appWelcomeRouter.includes('H.LaunchDirect=function()'),
  'The original direct dispatcher must remain available through H.LaunchDirect.');
assert.ok(appWelcomeRouter.includes('function canLaunch(app)'),
  'The router must retain a read-only capability probe for app availability.');
assert.ok(appWelcomeRouter.includes("H.SystemV157&&typeof H.SystemV157.canLaunch==='function'"),
  'The capability probe must use the canonical dispatcher.');
assert.doesNotMatch(appWelcomeRouter,/WelcomeExperience\.openApp|data-haldo-app-welcome|request\.dispatched=true/,
  'The app router must not create or mark a per-app full-screen Welcome overlay.');
assert.match(html, /<script src="\.\/js\/haldo-personal-photo-library\.js"><\/script>/,
  'The shared personal photo library must be loaded before the universal welcome');
assert.ok(html.indexOf('haldo-personal-photo-library.js') < html.indexOf('id="haldo-v161-global-welcome"'),
  'The photo library must load before Welcome reads the selected photo');
assert.match(photoLibrary, /src:'logo\.png'/,
  'The unchanged original logo.png must remain the shared photo fallback');
assert.match(photoLibrary, /localStorage\.setItem\(STORAGE_KEY,selectedId\)/,
  'The selected personal photo must persist locally without a remote account');
for (const [id,file] of [
  ['portrait','assets/avatars/personal/haldo-portrait.webp'],
  ['side profile','assets/avatars/personal/haldo-side-profile.webp'],
  ['selfie','assets/avatars/personal/haldo-selfie.webp'],
  ['three-quarter profile','assets/avatars/personal/haldo-three-quarter-profile.webp']
]) {
  const bytes=readFileSync(new URL('../'+file,import.meta.url));
  assert.equal(bytes.subarray(0,4).toString('ascii'),'RIFF',id+' must be a WebP file');
  assert.equal(bytes.subarray(8,12).toString('ascii'),'WEBP',id+' must contain a valid WebP signature');
  assert.ok(bytes.length>1000,id+' personal photo derivative must contain real image data');
}


assert.match(html, /<script src="\.\/js\/haldo-welcome-motion\.js"><\/script>/,
  'The existing welcome-motion module must remain integrated');
assert.match(html, /<script src="\.\/js\/haldo-angel-emblem\.js"><\/script>/,
  'The existing angel-emblem module must remain integrated');
assert.ok(html.indexOf('id="haldo-v161-global-welcome"') < html.indexOf('haldo-welcome-motion.js'),
  'Welcome motion must load after the base welcome implementation');
assert.ok(html.indexOf('haldo-welcome-motion.js') < html.indexOf('haldo-angel-emblem.js'),
  'Angel emblem must load after the welcome motion module');

assert.match(motion, /h163-sun/,
  'The cosmic welcome must include its animated sun');
assert.match(motion, /h163-galaxy/,
  'The welcome must include a dedicated, decorative Milky Way / spiral-galaxy layer');
assert.match(motion, /data-h163-galaxy/,
  'The cosmic galaxy layer must be inserted into the real welcome stage');
assert.match(motion, /conic-gradient\(from 18deg at 50% 50%/,
  'The galaxy layer must render visible spiral-arm lighting rather than only isolated stars');
assert.match(motion, /h163-stars/,
  'The cosmic welcome must include its starfield layer');
assert.match(motion, /h163-wings-alive/,
  'The existing wings must retain their gentle motion');
assert.ok(motion.includes("PERSONA_PHOTO_KEY='haldo_welcome_persona_photos_v1'"),
  'Welcome must persist a separate photo assignment for each persona');
const defaultPhotoMap = motion.split('var DEFAULT_PERSONA_PHOTOS={')[1]?.split('};')[0] || '';
for (const [persona,photo] of [
  ['ai','portrait'],['ki','side-profile'],['jarvis','selfie'],['cyborg','three-quarter-profile']
]) {
  assert.ok(defaultPhotoMap.includes(persona + ":'" + photo + "'"),
    'Welcome must keep the requested distinct default photo for ' + persona);
}
assert.ok(motion.includes('data-h163-photo-status'),
  'Welcome must explain which persona the visible photo is assigned to');
assert.ok(motion.includes('assignments[persona]=photoId'),
  'Choosing a photo must assign it to the currently selected persona');
assert.ok(motion.includes('library.select(photoId)'),
  'Changing persona must load that persona’s assigned photo from the shared local library');

assert.match(motion, /prefers-reduced-motion:\s*reduce/,
  'The motion module must respect reduced-motion preferences');
assert.match(emblem, /h164-peacock-fan/,
  'The welcome emblem must include its separate peacock feather fan layer');
assert.match(emblem, /fan\.setAttribute\("aria-hidden","true"\)/,
  'The decorative feather fan must be hidden from assistive technology');
assert.match(emblem, /portrait\.parentNode\.insertBefore\(wrap,portrait\);\s*stage\.insertBefore\(fan,wrap\)/,
  'The portrait wrapper must be attached before the peacock fan is layered behind it');
assert.match(photoLibrary, /src:'logo\.png'/,
  'The original logo image source must remain unchanged and available as fallback');
assert.match(emblem, /h164-left-wing/);
assert.match(emblem, /h164-right-wing/);
assert.match(emblem, /portrait\.parentNode\.insertBefore\(wrap,portrait\)/,
  'The angel emblem must wrap, not replace, the original portrait');
assert.match(emblem, /prefers-reduced-motion:\s*reduce/);
assert.match(emblem, /h164-emblem-glow/,
  'The emblem glow must animate on the wrapper, not override persona filters');
assert.doesNotMatch(emblem, /h164-portrait-light|animation:[^;]*h164-portrait/,
  'The original portrait must not have a competing filter animation');
assert.match(bridge, /AVATAR_MAP/,
  'The existing identity bridge must remain available');
const livingAvatarStart = html.indexOf("H.LivingAvatar = (() => {");
const livingAvatarEnd = html.indexOf("\n\n  /* ------------------------------------------------------------\n     G. ANATOMIE 3D", livingAvatarStart);
assert.ok(livingAvatarStart >= 0 && livingAvatarEnd > livingAvatarStart,
  'The central LivingAvatar implementation must remain present');
const livingAvatar = html.slice(livingAvatarStart, livingAvatarEnd);
assert.match(livingAvatar, /data-avatar-photo data-personal-photo src="'\+esc\(selectedPhoto\.src\)/,
  'The Living Avatar must render the shared selected personal photo');
assert.match(livingAvatar, /photoLibrary\.list\(\)/,
  'The Living Avatar must provide the four-photo selection gallery');
assert.match(livingAvatar, /photoLibrary\.select\(b\.dataset\.avatarPhotoChoice\)/,
  'The Living Avatar photo gallery must persist the selected photo through the shared library');
for (const persona of ['ai','ki','jarvis','cyborg','robot','hologram']) {
  assert.match(livingAvatar, new RegExp('\\b' + persona + ':' ),
    'The photo avatar must offer the ' + persona + ' identity');
}
assert.match(livingAvatar, /persistPersona\(persona\)/,
  'The selected photo-avatar identity must persist in the existing avatar preferences');
assert.match(livingAvatar, /H\.LivingIdentity\.setAvatarMode/,
  'Photo-avatar roles must synchronize with the shared Living Identity engine');
assert.match(livingAvatar, /H\.VoiceHub\.listen\(\)/,
  'Photo-avatar speech input must delegate to the single shared Voice Hub');
assert.match(livingAvatar, /H\.VoiceHub\.speak\(/,
  'Photo-avatar speech output must delegate to the single shared Voice Hub');
assert.doesNotMatch(livingAvatar, /new SpeechRecognition|new SR\(/,
  'The photo avatar must not create a second speech-recognition engine');
assert.match(livingAvatar, /3D-Gesichtsanimation oder Lippen-Synchronisation/,
  'The interface must disclose that real 3D facial animation and lip sync are not yet integrated');

for (const [name, source] of [
  ['haldo-v161-global-welcome.js', welcome],
  ['haldo-welcome-motion.js', motion],
  ['haldo-angel-emblem.js', emblem],
  ['haldo-identity-bridge.js', bridge],
  ['haldo-app-welcome-router.js', appWelcomeRouter]
]) {
  new vm.Script(source, { filename: name });
}


assert.ok(html.includes('<div id="loader-logo"><img src="logo.png" alt="HalDo Original-Logo"></div>'),
  'The OS loading screen must show the original HalDo logo asset');
assert.ok(html.includes('id="logo-btn" title="Menü öffnen oder schließen" aria-label="Menü öffnen oder schließen" aria-controls="sidebar" aria-expanded="true"><img src="logo.png"'),
  'The OS menu button must show the original HalDo logo asset');
assert.ok(html.includes('id="topbar-title">HalDo AI OS Pro Max Professional</div>'),
  'The shell header must show the complete HalDo product name');
assert.ok(welcome.includes('class="h161-brand-logo" src="logo.png" alt="HalDo Original-Logo"'),
  'The full-screen Welcome must show the original logo separately from the personal portrait');
assert.ok(!html.includes('.window .win-header:before') && !html.includes('.win-pro .win-header-pro:before'),
  'Window headers must not create a second CSS-background portrait beside the shared photo element');
const anatomyRouteStart = html.indexOf('<script id="haldo-anatomy-final-launch-route">');
const anatomyRouteEnd = html.indexOf('</script>', anatomyRouteStart);
assert.ok(anatomyRouteStart >= 0 && anatomyRouteEnd > anatomyRouteStart,
  'The final Anatomy launcher route must remain present');
const anatomyRouteBodyStart = html.indexOf('>', anatomyRouteStart) + 1;
const anatomyRoute = html.slice(anatomyRouteBodyStart, anatomyRouteEnd);
assert.ok(!anatomyRoute.includes('WelcomeExperience.openApp'),
  'Anatomy must not schedule a second full-screen Welcome after the OS startup Welcome');
const dispatcherStart = html.indexOf('  function launch(app){', html.indexOf('REGISTRY + SINGLE ACTIVE LAUNCH DISPATCHER'));
const dispatcherEnd = html.indexOf('  H.Launch=launch;', dispatcherStart);
assert.ok(dispatcherStart >= 0 && dispatcherEnd > dispatcherStart,
  'The canonical final app dispatcher must remain present');
const canonicalDispatcher = html.slice(dispatcherStart, dispatcherEnd);
assert.ok(!canonicalDispatcher.includes('H.Win.open') && !canonicalDispatcher.includes('H.Greeting'),
  'Apps without an implementation must not open a generic fake greeting window');
assert.ok(canonicalDispatcher.includes('kein generisches Begrüßungsfenster geöffnet'),
  'Unimplemented apps must disclose their status without a placeholder window');

const runtimeEvents = [];
const scheduledTimers = [];
const fakeWindow = {
  HalDo: { Launch: function(app) { runtimeEvents.push('launch:' + app.id); return 'opened:' + app.id; } },
  setTimeout: function(callback, delay) { scheduledTimers.push({callback:callback,delay:delay}); return scheduledTimers.length; }
};
const fakeDocument = { title: 'HalDo AI OS Pro Max v999.0.0' };
const fakeConsole = { info:function(){},warn:function(){},error:function(){} };
const runtimeContext = vm.createContext({window:fakeWindow,document:fakeDocument,console:fakeConsole});
vm.runInContext(welcome, runtimeContext, {filename:'haldo-v161-global-welcome-runtime.js'});
assert.equal(fakeWindow.HalDo.Launch({id:'tasks'}), 'opened:tasks',
  'Loading the v161 Welcome core alone must not intercept the app launcher; the separate shared router owns app-specific greetings');
assert.deepEqual(runtimeEvents, ['launch:tasks']);
assert.deepEqual(scheduledTimers.map(timer=>timer.delay), [260],
  'Only the OS bootstrap schedules the one-time system Welcome');
fakeWindow.HalDo.Anatomy3D = {open3D:function(){runtimeEvents.push('anatomy:open3D');return 'anatomy-opened';}};
vm.runInContext(anatomyRoute, runtimeContext, {filename:'haldo-anatomy-final-launch-route.js'});
assert.equal(fakeWindow.HalDo.Launch({id:'anatomy'}), 'anatomy-opened',
  'Anatomy must open its 3D workspace directly');
assert.deepEqual(runtimeEvents, ['launch:tasks','anatomy:open3D'],
  'Anatomy must not re-open the full-screen Welcome');

console.log('Welcome + identity integration contract: PASS');
console.log('Welcome v161 core: one system-start schedule; app-specific launch handling lives in the separately loaded shared router.');

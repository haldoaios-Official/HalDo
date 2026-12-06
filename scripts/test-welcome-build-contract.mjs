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
  'The primary welcome action must remain the only dialog-dismiss control');
assert.match(welcome, /var known=\{'jarvis':'HalDo Jarvis AI Pro Max'/,
  'The existing Jarvis app title contract must remain compatible');
assert.match(welcome, /localStorage\.setItem\('haldo_welcome_persona'/,
  'Welcome persona choice must persist locally');
assert.match(welcome, /src="logo\.png"/,
  'The original HalDo portrait must remain the welcome image');
assert.match(welcome, /setAttribute\('aria-modal','true'\)/,
  'The welcome overlay must retain modal semantics');
assert.match(html, /prefers-reduced-motion:reduce/,
  'The base welcome styles must respect reduced-motion preferences');
assert.match(welcome, /known=\{[^}]*'arztbuch':'HalDo Arztbuch Pro Max Professionell'/,
  'The Arztbuch must keep its full professional HalDo app name');
assert.match(welcome, /'anatomy':'HalDo 3D Anatomie Pro Max Professionell'/,
  'The 3D Anatomy app must keep its full professional HalDo app name');
assert.match(html, /data-haldo-pinned-app="arztbuch"/,
  'The encrypted Arztbuch must have a visible main-sidebar launch button');
assert.match(html, /data-haldo-pinned-app="anatomy"/,
  'The 3D Anatomy app must have a visible main-sidebar launch button');
assert.match(html, /haldo-pinned-health-app-launchers/,
  'Visible health-app buttons must be wired to the shared HalDo launcher');
assert.match(welcome, /'fahrschule':'HalDo Fahrschule'/,
  'The Fahrschule must keep its explicit HalDo app name');
assert.match(welcome, /var previousLaunch=H\.Launch/,
  'The existing launcher must be captured before the welcome wrapper');
assert.match(welcome, /previousLaunch\.apply\(self,args\)/,
  'The original launcher arguments and receiver must be preserved');
assert.match(welcome, /buttonEl\.disabled=true/,
  'The welcome action must prevent duplicate activation');

const motion = read('js/haldo-welcome-motion.js');
const emblem = read('js/haldo-angel-emblem.js');
const bridge = read('js/haldo-identity-bridge.js');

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
assert.match(motion, /h163-stars/,
  'The cosmic welcome must include its starfield layer');
assert.match(motion, /h163-wings-alive/,
  'The existing wings must retain their gentle motion');
assert.match(motion, /prefers-reduced-motion:\s*reduce/,
  'The motion module must respect reduced-motion preferences');
assert.match(emblem, /h164-left-wing/);
assert.match(emblem, /h164-right-wing/);
assert.match(emblem, /portrait\.parentNode\.insertBefore\(wrap,portrait\)/,
  'The angel emblem must wrap, not replace, the original portrait');
assert.match(emblem, /prefers-reduced-motion:\s*reduce/);
assert.match(bridge, /AVATAR_MAP/,
  'The existing identity bridge must remain available');

for (const [name, source] of [
  ['haldo-v161-global-welcome.js', welcome],
  ['haldo-welcome-motion.js', motion],
  ['haldo-angel-emblem.js', emblem],
  ['haldo-identity-bridge.js', bridge]
]) {
  new vm.Script(source, { filename: name });
}

console.log('Welcome + identity integration contract: PASS');

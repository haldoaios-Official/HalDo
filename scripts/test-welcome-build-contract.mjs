import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const match = html.match(/<script id="haldo-v161-global-welcome">([\\s\\S]*?)<\\/script>/);
assert.ok(match, 'Universal Welcome Experience script must exist');
const source = match[1];

assert.match(source, /document\\.title\\.match\\(\\/\\\\bv\\(\\d\+\\(\?:\\\\\.\\d\+\\)\*\\)\\\\b\\/i\\)/,
  'Welcome build label must derive from the current document title');
assert.match(source, /return value\\.indexOf\\('\\.'\\)===-1&&value!=='unknown'\\?value\\+'\\.0\\.0':value;/,
  'Integer build numbers must be normalized consistently');
assert.doesNotMatch(source, /H\\.Master\\.version\\s*=\\s*BUILD/,
  'Welcome code must not overwrite the core Master version');
assert.doesNotMatch(source, /H\\.SystemV157\\.version\\s*=\\s*BUILD/,
  'Welcome code must not overwrite System Core version metadata');
assert.doesNotMatch(source, /H\\.SystemDiagnostics\\.version\\s*=\\s*BUILD/,
  'Welcome code must not overwrite Diagnostics version metadata');
assert.match(source, /H\\.WelcomeExperience=\\{version:BUILD/,
  'Welcome API must expose its own derived version');

new vm.Script(source, { filename: 'haldo-v161-global-welcome.js' });
console.log('Welcome build contract: PASS');

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const modulePath = new URL('../HalDo/apps/arztbuch/haldo-arztbuch.js', import.meta.url);
const moduleSource = readFileSync(modulePath, 'utf8');

assert.match(index, /<script id="haldo-arztbuch-module" src="\.\/HalDo\/apps\/arztbuch\/haldo-arztbuch\.js"><\/script>/,
  'The central HalDo shell must load the canonical Arztbuch module from HalDo/apps.');
assert.doesNotMatch(index, /H\.Arztbuch\s*=\s*\(function\s*\(\)\s*\{/,
  'The canonical Arztbuch implementation must not remain duplicated inline in index.html.');
assert.match(moduleSource, /H\.Arztbuch\s*=\s*\(function\(\)\s*\{/,
  'The module file must register the canonical Arztbuch API.');
assert.match(moduleSource, /version:'154\.3\.0'/,
  'The extraction must preserve the tested Arztbuch module version.');
assert.match(moduleSource, /KEY='v154_arztbuch_encrypted_vault'/,
  'The existing encrypted-vault storage key must remain unchanged.');
assert.match(moduleSource, /AES-GCM-256/);
assert.match(moduleSource, /PBKDF2-SHA-256/);
assert.match(moduleSource, /H\.AppVoice/);
console.log('HalDo Arztbuch module path contract: PASS');
console.log('PASS exactly one active Arztbuch implementation is loaded from HalDo/apps/arztbuch.');
console.log('PASS existing vault version, encryption contract and Voice Hub connection are preserved.');

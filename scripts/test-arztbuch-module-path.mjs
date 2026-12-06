import assert from 'node:assert/strict';
import fs from 'node:fs';

const root=new URL('../',import.meta.url);
const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const modulePath=new URL('../HalDo/apps/arztbuch/haldo-arztbuch.js',import.meta.url);
const moduleSource=fs.readFileSync(modulePath,'utf8');
const anatomy=fs.readFileSync(new URL('../HalDo/apps/anatomy/haldo-anatomy.js',import.meta.url),'utf8');

const scriptTag='<script src="./HalDo/apps/arztbuch/haldo-arztbuch.js"></script>';
assert.equal(index.split(scriptTag).length-1,1,'The root shell must load the canonical Arztbuch module exactly once.');
assert.doesNotMatch(index,/H\.Arztbuch\s*=\s*\(function\s*\(/,
  'The Arztbuch runtime must not remain duplicated inline in index.html.');
assert.match(index,/app\.id\s*===\s*['"]arztbuch['"][\s\S]{0,100}H\.Arztbuch\.open\(\)/,
  'The stable Arztbuch app ID must continue to launch through H.Arztbuch.open().');
assert.equal((moduleSource.match(/H\.Arztbuch\s*=\s*\(function\s*\(/g)||[]).length,1,
  'The canonical module must contain exactly one Arztbuch implementation.');
assert.match(moduleSource,/PBKDF2/,'The module must retain the password-based key derivation.');
assert.match(moduleSource,/AES-GCM/,'The module must retain authenticated vault encryption.');
assert.match(moduleSource,/H\.Store\.get\(/,'The module must use the shared HalDo Store read contract.');
assert.match(moduleSource,/H\.Store\.set\(/,'The module must use the shared HalDo Store write contract.');
assert.match(moduleSource,/H\.ArztbuchLegacyOpen/,'Legacy Anatomy entry points must resolve to the canonical Arztbuch implementation.');
assert.doesNotMatch(anatomy,/H\.Arztbuch\s*=\s*\(/,
  'The Anatomy module must not contain a second Arztbuch implementation.');

console.log('HalDo Arztbuch module-path contract: PASS');
console.log('PASS exactly one canonical module file is loaded once from the root shell.');
console.log('PASS stable app ID and H.Arztbuch API remain in place.');
console.log('PASS encrypted vault and shared Store contract remain in the canonical module.');
console.log('PASS Anatomy has no duplicate Arztbuch implementation.');

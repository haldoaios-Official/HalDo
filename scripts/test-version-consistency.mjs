import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
function scriptBody(id) {
  const match = html.match(new RegExp('<script\\s+id="' + id + '"[^>]*>([\\s\\S]*?)<\\/script>', 'i'));
  assert.ok(match, 'Expected inline script ' + id);
  return match[1];
}

const systemCore = scriptBody('haldo-v157-system-core');
const welcome = scriptBody('haldo-v161-global-welcome');
const title = html.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);
assert.ok(title, 'Page title exists');

assert.match(systemCore, /var BUILD='166\\.0\\.0'/, 'Central System/Update/Backup core uses the current v166 app build');
assert.match(systemCore, /getVersion:function\\(\\)\\{return BUILD;\\}/, 'Central version API returns the same core BUILD constant');
assert.match(systemCore, /H\\.Master\\.version=BUILD/, 'Central Master version comes from the same BUILD constant');
assert.match(systemCore, /H\\.SystemV157=\\{[\\s\\S]*?version:BUILD/, 'Dispatcher version comes from the same BUILD constant');
assert.match(welcome, /BUILD='166\\.0\\.0'/, 'Welcome overlay advertises v166');
assert.match(welcome, /H\\.SystemV157\\.version=BUILD/, 'Welcome and dispatcher metadata are synchronized');
assert.match(welcome, /H\\.Master\\.version=BUILD/, 'Welcome and master metadata are synchronized');
assert.match(title[1], /v166/i, 'Page title advertises v166');
assert.doesNotMatch(systemCore, /BUILD='161\\.0\\.0'/, 'The stale central version is removed');

console.log('HalDo version consistency passed: page title, welcome, core, dispatcher, update center and master metadata all use v166.0.0.');

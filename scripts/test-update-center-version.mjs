import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const core = html.match(/<script\\s+id=["']haldo-v157-system-core["'][^>]*>([\\s\\S]*?)<\\/script>/i);
assert.ok(core, 'v157 System Core script must exist');

const build = core[1].match(/\\bvar\\s+BUILD\\s*=\\s*['"]([0-9]+\\.[0-9]+\\.[0-9]+)['"]/);
assert.ok(build, 'System Core must expose a semantic BUILD version');

const title = html.match(/<title>[^<]*?Master Build\\s+v([0-9]+)<\\/title>/i);
assert.ok(title, 'HTML title must declare the Master Build version');

const buildMajor = Number(build[1].split('.')[0]);
const titleMajor = Number(title[1]);
assert.equal(buildMajor, titleMajor,
  `Update Center BUILD version ${build[1]} must match Master Build v${title[1]}`);

const rawMain = core[1].includes('https://raw.githubusercontent.com/haldoaios-Official/HalDo/main/index.html');
const githubMain = core[1].includes('https://github.com/haldoaios-Official/HalDo/blob/main/index.html');
assert.ok(rawMain && githubMain, 'Update Center release links must target the main branch');

console.log(`Update Center version contract passed: BUILD ${build[1]} ↔ Master Build v${title[1]}`);

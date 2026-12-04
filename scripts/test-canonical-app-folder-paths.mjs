import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
const exists = (relativePath) => fs.existsSync(path.join(ROOT, relativePath));
const shell = read('index.html');
const catalog = JSON.parse(read('project-catalog.json'));
const rootReadme = read('README.md');
const appsReadme = read('HalDo/apps/README.md');

const canonicalModules = [
  ['./HalDo/apps/music-studio-pro/music-studio-portability.js', 'HalDo/apps/music-studio-pro/music-studio-portability.js'],
  ['./HalDo/apps/music-studio-pro/music-studio-pro.js', 'HalDo/apps/music-studio-pro/music-studio-pro.js'],
  ['./HalDo/apps/video-studio-pro/video-studio-pro.js', 'HalDo/apps/video-studio-pro/video-studio-pro.js'],
  ['./HalDo/apps/system-center/haldo-system-center.js', 'HalDo/apps/system-center/haldo-system-center.js'],
  ['./HalDo/apps/jarvis/haldo-jarvis.js', 'HalDo/apps/jarvis/haldo-jarvis.js']
];

for (const [scriptSrc, repositoryPath] of canonicalModules) {
  assert.equal(shell.split(scriptSrc).length - 1, 1, `index.html must load ${scriptSrc} exactly once`);
  assert.ok(exists(repositoryPath), `canonical module file missing: ${repositoryPath}`);
}

assert.ok(exists('HalDo/apps'), 'canonical nested app directory must exist');
assert.ok(!exists('apps'), 'unexpected root /apps directory would create a second path convention');
assert.ok(!exists('HalDo-main'), 'misplaced extracted HalDo-main folder must not reappear');

for (const legacyPath of [
  'music-studio-pro.js',
  'video-studio-pro.js',
  'js/haldo-system-center.js',
  'js/haldo-jarvis.js'
]) {
  assert.ok(!exists(legacyPath), `legacy duplicate source reappeared: ${legacyPath}`);
}

assert.equal(catalog.fileCount, catalog.entries.length, 'project-catalog fileCount must equal entries.length');
assert.equal(
  Object.values(catalog.statusCounts || {}).reduce((sum, count) => sum + count, 0),
  catalog.fileCount,
  'project-catalog statusCounts must sum to fileCount'
);
assert.ok(
  !catalog.entries.some((entry) => entry.path.startsWith('HalDo-main/')),
  'project catalog must not list files under misplaced HalDo-main/'
);

assert.equal(
  (rootReadme.match(/^## Einheitliche A–Z-Plattformintegration$/gm) || []).length,
  1,
  'root README must contain exactly one A–Z integration section'
);
assert.ok(appsReadme.includes('./HalDo/apps/<app-id>/'), 'apps README must explain the real nested script path');

console.log(`Canonical app-folder contract passed: ${canonicalModules.length} shell modules, no misplaced duplicate folder, and consistent project catalog (${catalog.fileCount} files).`);

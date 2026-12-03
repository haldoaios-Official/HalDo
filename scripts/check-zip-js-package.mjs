import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const PACKAGE = '@zip.js/zip.js';
const VERSION = '2.25.1';
const packageRoot = path.resolve('node_modules/@zip.js/zip.js');

const metadata = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'));
assert.equal(metadata.name, PACKAGE, 'Installed package name must match the pinned dependency.');
assert.equal(metadata.version, VERSION, 'Installed package version must match the pinned dependency.');
assert.equal(metadata.license, 'BSD-3-Clause', 'Unexpected package license; do not vendor before reviewing it.');

for (const requiredPath of [
  'LICENSE',
  'index-native.js',
  'lib/zip-fs-native.js',
  'lib/zip-core-native.js'
]) {
  await fs.access(path.join(packageRoot, requiredPath));
}

const packOutput = execFileSync(
  'npm',
  ['pack', '--dry-run', '--json', PACKAGE + '@' + VERSION],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
);
const packs = JSON.parse(packOutput);
assert.ok(Array.isArray(packs) && packs.length === 1, 'npm pack must describe exactly one pinned tarball.');

const pack = packs[0];
assert.equal(pack.id, PACKAGE + '@' + VERSION);
assert.match(pack.shasum || '', /^[a-f0-9]{40}$/i, 'npm pack must report the tarball SHA-1.');
assert.match(pack.integrity || '', /^sha512-[A-Za-z0-9+/]+={0,2}$/, 'npm pack must report a SHA-512 SRI integrity value.');
assert.ok(Array.isArray(pack.files) && pack.files.length > 0, 'npm pack file inventory must be present.');

const fileNames = new Set(pack.files.map(file => file.path));
for (const requiredPath of ['LICENSE', 'index-native.js', 'lib/zip-fs-native.js', 'lib/zip-core-native.js']) {
  assert.ok(fileNames.has(requiredPath), 'npm tarball does not contain required file: ' + requiredPath);
}

console.log('zip.js pinned package verification: ' + JSON.stringify({
  id: pack.id,
  license: metadata.license,
  shasum: pack.shasum,
  integrity: pack.integrity,
  tarballBytes: pack.size,
  unpackedBytes: pack.unpackedSize,
  fileCount: pack.files.length,
  requiredFiles: ['LICENSE', 'index-native.js', 'lib/zip-fs-native.js', 'lib/zip-core-native.js']
}));

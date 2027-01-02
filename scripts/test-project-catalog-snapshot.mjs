import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const catalog = JSON.parse(readFileSync(path.join(root, 'project-catalog.json'), 'utf8'));
const treeRecords = execFileSync('git', ['ls-tree', '-r', '-l', '-z', 'HEAD'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);

const gitBlobSizes = new Map();
const tracked = [];
for (const record of treeRecords) {
  const separator = record.indexOf('\t');
  assert.notEqual(separator, -1, 'Git tree entry must contain a path separator.');
  const header = record.slice(0, separator).trim().split(/\s+/);
  const [, objectType, , objectSize] = header;
  const file = record.slice(separator + 1);
  if (objectType !== 'blob' || file === 'project-catalog.json') continue;
  const size = Number(objectSize);
  assert.ok(Number.isSafeInteger(size) && size >= 0,
    'Git tree entry needs a valid byte size: ' + file);
  tracked.push(file);
  gitBlobSizes.set(file, size);
}
tracked.sort();

const entries = catalog.entries || [];
const entryPaths = entries.map((entry) => entry.path).sort();

assert.equal(catalog.repository, 'haldoaios-Official/HalDo');
assert.match(catalog.generatedFrom?.commit || '', /^[0-9a-f]{40}$/);
assert.equal(catalog.generatedFrom?.ref, 'main');
assert.equal(catalog.fileCount, tracked.length,
  'Project catalog fileCount must equal all committed Git files except the self-referential project-catalog.json.');
assert.equal(entries.length, tracked.length,
  'Every committed repository file must have exactly one Project Explorer catalog entry.');
assert.equal(new Set(entryPaths).size, entryPaths.length,
  'Project catalog must not contain duplicate paths.');
assert.deepEqual(entryPaths, tracked,
  'Project catalog paths must match the committed Git tree exactly.');

const calculatedCounts = Object.create(null);
for (const entry of entries) {
  assert.ok(entry.type && entry.area && entry.status,
    'Catalog entry needs type, area and status: ' + entry.path);
  assert.ok(Number.isInteger(entry.size) && entry.size >= 0,
    'Catalog entry needs a valid byte size: ' + entry.path);
  const actualSize = gitBlobSizes.get(entry.path);
  assert.ok(Number.isSafeInteger(actualSize),
    'Committed Git blob byte size is unavailable: ' + entry.path);
  assert.equal(entry.size, actualSize,
    'Catalog byte size differs from committed Git blob: ' + entry.path);
  calculatedCounts[entry.status] = (calculatedCounts[entry.status] || 0) + 1;
}
assert.deepEqual(
  Object.fromEntries(Object.entries(catalog.statusCounts || {}).sort(([a],[b]) => a.localeCompare(b))),
  Object.fromEntries(Object.entries(calculatedCounts).sort(([a],[b]) => a.localeCompare(b))),
  'Project catalog statusCounts must match the categorized entries.'
);
assert.equal(Object.values(calculatedCounts).reduce((sum, count) => sum + count, 0), entries.length);

console.log('PASS Project Explorer catalog contains every committed Git file exactly once.');
console.log('PASS All catalog byte sizes and status totals match committed Git blobs.');
console.log('Project catalog: ' + entries.length + ' files; statuses: ' + JSON.stringify(calculatedCounts));

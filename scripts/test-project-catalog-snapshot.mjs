import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const catalog = JSON.parse(readFileSync(path.join(root, 'project-catalog.json'), 'utf8'));
const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  .filter((file) => file !== 'project-catalog.json')
  .sort();
const indexTree = execFileSync('git', ['write-tree'], { encoding: 'utf8' }).trim();
const tree = execFileSync('git', ['ls-tree', '-r', '-l', '-z', indexTree], { encoding: 'utf8' });
const gitBlobSizes = new Map();
for (const record of tree.split('\0')) {
  const separator = record.indexOf('\t');
  if (separator < 0) continue;
  const header = record.slice(0, separator);
  const match = header.match(/^\d+\s+blob\s+[0-9a-f]{40}\s+(\d+)$/);
  if (match) {
    gitBlobSizes.set(record.slice(separator + 1), Number(match[1]));
  }
}
const entries = catalog.entries || [];
const entryPaths = entries.map((entry) => entry.path).sort();

assert.equal(catalog.repository, 'haldoaios-Official/HalDo');
assert.match(catalog.generatedFrom?.commit || '', /^[0-9a-f]{40}$/);
assert.equal(catalog.generatedFrom?.ref, 'main');
assert.equal(catalog.fileCount, tracked.length,
  'Project catalog fileCount must equal all tracked files except the self-referential project-catalog.json.');
assert.equal(entries.length, tracked.length,
  'Every tracked repository file must have exactly one Project Explorer catalog entry.');
assert.equal(new Set(entryPaths).size, entryPaths.length,
  'Project catalog must not contain duplicate paths.');
assert.deepEqual(entryPaths, tracked,
  'Project catalog paths must match the current tracked Git tree exactly.');

const calculatedCounts = Object.create(null);
for (const entry of entries) {
  assert.ok(entry.type && entry.area && entry.status,
    'Catalog entry needs type, area and status: ' + entry.path);
  assert.ok(Number.isInteger(entry.size) && entry.size >= 0,
    'Catalog entry needs a valid byte size: ' + entry.path);
  const gitBlobSize = gitBlobSizes.get(entry.path);
  assert.equal(typeof gitBlobSize, 'number',
    'Git blob size unavailable for catalog entry: ' + entry.path);
  assert.equal(entry.size, gitBlobSize,
    'Catalog byte size differs from Git blob: ' + entry.path);
  calculatedCounts[entry.status] = (calculatedCounts[entry.status] || 0) + 1;
}
assert.deepEqual(
  Object.fromEntries(Object.entries(catalog.statusCounts || {}).sort(([a],[b]) => a.localeCompare(b))),
  Object.fromEntries(Object.entries(calculatedCounts).sort(([a],[b]) => a.localeCompare(b))),
  'Project catalog statusCounts must match the categorized entries.'
);
assert.equal(Object.values(calculatedCounts).reduce((sum, count) => sum + count, 0), entries.length);

console.log('PASS Project Explorer catalog contains every tracked repository file exactly once.');
console.log('PASS All catalog byte sizes and status totals match the current checkout.');
console.log('Project catalog: ' + entries.length + ' files; statuses: ' + JSON.stringify(calculatedCounts));

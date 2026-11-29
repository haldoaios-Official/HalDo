import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const categoryBlock = html.match(/const categoryApps = \{([\s\S]*?)\n  \};/);
const labelsBlock = html.match(/const legacyCatalogNames = (\{[\s\S]*?\n  \});/);
assert.ok(categoryBlock, 'The A-Z category assignments exist');
assert.ok(labelsBlock, 'The legacy catalog label map exists');

const categoryIds = new Set(
  [...categoryBlock[1].matchAll(/'([^']+)'/g)].map(match => match[1])
);
const labels = runInNewContext('(' + labelsBlock[1] + ')');
const keys = Object.keys(labels);

assert.equal(keys.length, 45, 'Exactly 45 previously unnamed legacy category IDs receive display names');
assert.equal(new Set(keys).size, keys.length, 'Legacy category labels do not duplicate IDs');

for (const id of keys) {
  assert.ok(categoryIds.has(id), 'Legacy label must belong to an existing A-Z category slot: ' + id);
  const entry = labels[id];
  assert.ok(Array.isArray(entry) && entry.length === 2, 'Legacy label contains a name and icon: ' + id);
  assert.match(entry[0], /^HalDo /, 'Legacy display name carries the HalDo brand: ' + id);
  assert.ok(entry[1].length > 0, 'Legacy display icon is present: ' + id);
}

const catalogStart = html.indexOf('const catalogForCategory =');
const catalogEnd = html.indexOf('\n  H.Master = {', catalogStart);
assert.ok(catalogStart >= 0 && catalogEnd > catalogStart, 'Catalog projection boundaries exist');
const catalogProjection = html.slice(catalogStart, catalogEnd);
assert.match(catalogProjection, /registered:false, catalogOnly:true, nameSource:'legacy-id-label'/, 'Legacy labels remain explicitly catalog-only and unregistered');
assert.match(catalogProjection, /name:'Name noch offen'/, 'Unknown IDs outside the explicit legacy map remain visibly unresolved');

assert.match(catalogProjection, /registered:true, nameSource:'registry'/, 'Registry-backed names keep their distinct source label');

const systemCenter = readFileSync(resolve(root, 'system-center-pro.js'), 'utf8');
assert.match(systemCenter, /legacyCatalogLabels:legacyCatalogLabelIds\.size/, 'Progress counts explicitly labelled legacy entries without counting them as registrations');
assert.match(systemCenter, /catalogOnlyCount:Array\.from\(catalogIds\)\.filter\(function \(id\) \{ return !registryIds\.has\(id\); \}\)\.length/, 'Progress separately counts category IDs that remain outside the core registry');

console.log('HalDo legacy A-Z catalog labels passed: 45 IDs now have clear HalDo display names and remain unregistered/catalog-only.');

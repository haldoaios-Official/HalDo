import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const rootPath = fileURLToPath(root);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const catalog = JSON.parse(read('project-catalog.json'));
const indexHtml = read('index.html');
const systemCenter = read('js/haldo-system-center.js');
const anatomyIntegration = read('js/haldo-anatomy-integration.js');

assert.equal(catalog.schemaVersion, 1, 'Project catalog schema must be version 1');
assert.equal(catalog.repository, 'haldoaios-Official/HalDo');
assert.ok(/^[0-9a-f]{40}$/.test(catalog.generatedFrom?.commit || ''), 'Catalog must pin its source commit');
assert.equal(catalog.fileCount, catalog.entries.length, 'Catalog count must match its entries');
assert.ok(catalog.entries.length >= 700, 'Catalog must cover the real repository inventory');

const trackedFiles = execFileSync('git', ['ls-files', '-z'], { cwd: rootPath, encoding: 'utf8' })
  .split('\0').filter(Boolean).filter((path) => path !== 'project-catalog.json').sort();
const catalogPaths = catalog.entries.map((entry) => entry.path).sort();
assert.deepEqual(catalogPaths, trackedFiles, 'Catalog must list every tracked file except its own self-index file');

const treeLines = execFileSync('git', ['ls-tree', '-rl', 'HEAD'], { cwd: rootPath, encoding: 'utf8' }).trim().split('\n');
const treeFiles = new Map();
for (const line of treeLines) {
  const match = line.match(/^(\d{6}) blob ([a-f0-9]{40})\s+(\d+)\t(.+)$/);
  if (match) treeFiles.set(match[4], { sha: match[2], size: Number(match[3]) });
}

const statusCounts = {};
for (const entry of catalog.entries) {
  assert.ok(entry.path && entry.type && entry.area && entry.status, 'Each catalog entry needs path, type, area and status');
  assert.ok(existsSync(new URL(entry.path, root)), 'Catalog entry must exist in the checkout: ' + entry.path);
  const actual = treeFiles.get(entry.path);
  assert.ok(actual, 'Catalog path must exist in the Git tree: ' + entry.path);
  assert.equal(entry.sha, actual.sha, 'Catalog blob SHA must match Git: ' + entry.path);
  assert.equal(entry.size, actual.size, 'Catalog file size must match Git: ' + entry.path);
  statusCounts[entry.status] = (statusCounts[entry.status] || 0) + 1;
}
assert.deepEqual(catalog.statusCounts, statusCounts, 'Status totals must match the catalog entries');

const localScriptSources = [...indexHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
  .map((match) => match[1].replace(/^\.\//, ''))
  .filter((path) => !/^https?:/i.test(path))
  .sort();
const loadedScripts = catalog.entries.filter((entry) => entry.status === 'loaded-in-shell').map((entry) => entry.path).sort();
assert.deepEqual(loadedScripts, localScriptSources, 'loaded-in-shell must match local script src entries in index.html');

assert.ok(catalog.entries.some((entry) => entry.path === 'anatomie.html' && entry.status === 'standalone-entry'));
assert.ok(catalog.entries.some((entry) => entry.path.startsWith('models/') && entry.type === '3D-Modell (GLB)' && entry.status === 'asset-unverified'));
assert.ok(indexHtml.includes("id:'project-explorer', n:'HalDo Projekt-Explorer'"));
assert.ok(indexHtml.includes("S:['settings','app-registry','system-center','project-explorer'"));
assert.ok(indexHtml.includes('js/haldo-system-center.js'));
assert.ok(systemCenter.includes("window.fetch('project-catalog.json'"));
assert.ok(systemCenter.includes('function renderProject()'));
assert.ok(systemCenter.includes("['project','Projekt']"));
assert.ok(systemCenter.includes("entry.id === 'project-explorer'"));

// The app audit must distinguish static launcher dispatch from module presence.
// Extract every explicit dispatch branch from the three active launch sources.
const launchMarker = 'HalDo.Launch = (app) => {';
const launchChunks = [];
let launchCursor = 0;
while ((launchCursor = indexHtml.indexOf(launchMarker, launchCursor)) !== -1) {
  const end = indexHtml.indexOf('};', launchCursor);
  assert.notEqual(end, -1, 'Every HalDo.Launch wrapper must have a closing boundary');
  launchChunks.push(indexHtml.slice(launchCursor, end + 2));
  launchCursor = end + 2;
}
assert.ok(launchChunks.length >= 5, 'The legacy launcher chain must be scanned, not just the first wrapper');
const discoveredLaunchIds = new Set();
for (const chunk of launchChunks) {
  for (const match of chunk.matchAll(/app\\.id\\s*===\\s*['"]([^'"]+)['"]/g)) discoveredLaunchIds.add(match[1]);
}
for (const match of anatomyIntegration.matchAll(/entry\\.id\\s*===\\s*['"]([^'"]+)['"]/g)) discoveredLaunchIds.add(match[1]);
for (const match of systemCenter.matchAll(/entry\\.id\\s*===\\s*['"]([^'"]+)['"]/g)) discoveredLaunchIds.add(match[1]);
const declaredLaunchBlock = systemCenter.match(/var EXPLICIT_LAUNCH_IDS = \\[([\\s\\S]*?)\\];/);
assert.ok(declaredLaunchBlock, 'System Center must declare the explicit launch audit inventory');
const declaredLaunchIds = [...declaredLaunchBlock[1].matchAll(/['"]([^'"]+)['"]/g)].map((match) => match[1]);
assert.deepEqual([...declaredLaunchIds].sort(), [...discoveredLaunchIds].sort(),
  'The live app audit route inventory must match all explicit launcher dispatch branches');

const featuredStart = indexHtml.indexOf('const featured = [');
const categoriesStart = indexHtml.indexOf('const categories =', featuredStart);
assert.ok(featuredStart !== -1 && categoriesStart > featuredStart, 'The featured registry block must remain discoverable');
const featuredIds = [...indexHtml.slice(featuredStart, categoriesStart).matchAll(/\\{\\s*id\\s*:\\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);
assert.ok(featuredIds.length >= 70, 'The audit must include the complete named core registry, not a short sample');
assert.ok(systemCenter.includes('function renderFunctionAudit('), 'System Center must render the app function audit');
assert.ok(systemCenter.includes("['audit','Funktion & Abhängigkeiten']"), 'System Center must expose the audit tab');
assert.ok(systemCenter.includes('data-audit-query') && systemCenter.includes('data-audit-status'),
  'The app audit must provide live search and status filtering');
assert.ok(systemCenter.includes('statischer Quellcode-Inventur') || systemCenter.includes('statische Quellcode-Inventur'),
  'The audit must identify itself as static source inspection');
assert.ok(systemCenter.includes('kein erfolgreicher Klick-') || systemCenter.includes('kein erfolgreicher'),
  'The audit must not claim browser acceptance from source inspection');

console.log('HalDo Project Catalog + App Function Audit contract: PASS');

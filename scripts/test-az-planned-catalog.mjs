#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.join(__dirname, '..', 'az-planned-catalog-pro.js'), 'utf8');
const existing = [{id:'already-there', name:'HalDo Existing App', icon:'📦', registered:true}];
const master = {getCategoryCatalogApps(letter) { return letter === 'A' ? existing.slice() : []; }};
const context = {window:{HalDo:{Master:master}}, console:{info(){}}};
vm.runInNewContext(source, context);

const H = context.window.HalDo;
const all = H.Master.getPlannedCatalog();
const summary = H.Master.getPlannedCatalogSummary();
assert.equal(all.length, 227, 'exactly 227 planned app slots');
assert.equal(summary.count, 227);
assert.equal(summary.registered, false);
assert.equal(summary.status, 'planned-only');
assert.equal(new Set(all.map(app => app.id)).size, 227, 'all planned IDs are unique');
assert.ok(all.every(app => app.id.startsWith('planned-') && app.name.startsWith('HalDo ') && app.planned === true && app.registered === false));
assert.equal(Object.values(summary.categories).reduce((a,b)=>a+b,0), 227);
assert.equal(H.Master.getCategoryCatalogApps('A')[0].id, 'already-there', 'existing catalog entries are preserved');
assert.equal(H.Master.getCategoryCatalogApps('A').filter(app=>app.planned).length, 12);
assert.equal(H.Master.getCategoryCatalogApps('B').filter(app=>app.planned).length, 31);
assert.equal(H.Master.getCategoryCatalogApps('M').filter(app=>app.planned).length, 0);
assert.equal(H.Master.getCategoryCatalogApps('S').filter(app=>app.planned).length, 11);
assert.equal(H.Master.getCategoryCatalogApps('Z').filter(app=>app.planned).length, 10);
console.log('A–Z planned catalog contract: 227 named slots, unique IDs, category counts and planned-only status verified.');

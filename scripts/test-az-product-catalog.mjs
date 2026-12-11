import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'haldo-az-product-catalog.json'),'utf8'));
const productDoc=fs.readFileSync(path.join(root,'docs/HALDO_AZ_PRODUCT_CATALOG.md'),'utf8');
assert.equal(catalog.schemaVersion,1);
assert.equal(catalog.product,'HalDo AI OS Pro Max Professional');

const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
assert.deepEqual(catalog.categories.map(c=>c.code),letters);
assert.equal(catalog.categories.length,26);
assert.equal(catalog.categories.reduce((sum,c)=>sum+c.plannedSlots,0),375);
assert.equal(catalog.verifiedSnapshot.plannedCapacity,375);

assert.equal(catalog.runtimeRegistry.baseFeaturedApps.length,72);
assert.equal(catalog.runtimeRegistry.dynamicModuleApps.length,21);
assert.equal(catalog.verifiedSnapshot.dynamicRegistryApps,21);
assert.equal(catalog.runtimeRegistry.baseFeaturedApps.length+catalog.runtimeRegistry.dynamicModuleApps.length,93);
const registryIds=catalog.runtimeRegistry.baseFeaturedApps.concat(catalog.runtimeRegistry.dynamicModuleApps).map(a=>a.id);
assert.equal(new Set(registryIds).size,93,'Registry IDs must be unique.');
assert.equal(catalog.verifiedSnapshot.runtimeRegistryApps,93);

const staticIds=catalog.categories.flatMap(c=>c.staticIds);
assert.equal(staticIds.length,123);
assert.equal(new Set(staticIds).size,123,'Static A-Z app IDs must not repeat.');
const moduleIds=catalog.categories.flatMap(c=>c.moduleOwnedIds);
const systemIds=catalog.categories.flatMap(c=>c.systemOwnedIds);
assert.equal(moduleIds.length,10);
assert.equal(systemIds.length,1);
const mappedIds=staticIds.concat(moduleIds,systemIds);
assert.equal(mappedIds.length,134);
assert.equal(new Set(mappedIds).size,134,'All category assignments must be unique.');
assert.equal(catalog.verifiedSnapshot.allMappedCategoryIds,134);
assert.equal(catalog.verifiedSnapshot.mappedCategoryDuplicates,0);

const unresolved=catalog.unresolvedPlannedIds.map(a=>a.id);
const sectionStart=productDoc.indexOf('## 7. Offene 41 A–Z-Plan-IDs');
const sectionEnd=productDoc.indexOf('\n## 8.',sectionStart);
assert.ok(sectionStart>=0&&sectionEnd>sectionStart,'Markdown must contain the current 41-ID unresolved section.');
const openSection=productDoc.slice(sectionStart,sectionEnd);
const documentedUnresolved=[...openSection.matchAll(/^\| \`([^\`]+)\` \|/gm)].map(match=>match[1]);
assert.deepEqual(documentedUnresolved,unresolved,'Markdown unresolved IDs must exactly match the canonical JSON list in order.');
assert.ok(productDoc.includes('| \`fitness\` | HalDo Fitness Pro | D |'), 'Fitness must appear as a registered module, not an unresolved plan.');
assert.ok(productDoc.includes('| \`api-tester\` | HalDo API Tester Pro | Z |'), 'API Tester must remain registered, not an unresolved plan.');
assert.ok(productDoc.includes('93 Registry-Apps')&&productDoc.includes('41** offene Plan-IDs'));
assert.equal(registryIds.filter(id=>id==='api-tester').length,1,'The existing API Tester must be registered exactly once.');
const zCategory=catalog.categories.find(c=>c.code==='Z');
const dCategory=catalog.categories.find(c=>c.code==='D');
assert.equal(zCategory.registeredApps.filter(app=>app.id==='api-tester').length,1);
assert.equal(zCategory.registeredApps.find(app=>app.id==='api-tester').registrationSource,'conditional-runtime-extension');
assert.ok(catalog.runtimeRegistry.dynamicModuleApps.find(app=>app.id==='api-tester').source.includes('existing inline handler'));
assert.ok(!zCategory.unresolvedPlannedApps.some(app=>app.id==='api-tester'));
assert.ok(!unresolved.includes('api-tester'));
assert.equal(registryIds.filter(id=>id==='fitness').length,1,'Fitness must be registered exactly once.');
assert.equal(dCategory.registeredApps.filter(app=>app.id==='fitness').length,1);
assert.ok(!dCategory.unresolvedPlannedApps.some(app=>app.id==='fitness'));
assert.ok(catalog.runtimeRegistry.dynamicModuleApps.find(app=>app.id==='fitness').source.includes('canonical HalDo/apps/fitness'));
assert.equal(unresolved.length,41);
assert.equal(new Set(unresolved).size,41);
assert.equal(unresolved.filter(id=>registryIds.includes(id)).length,0);
assert.deepEqual(registryIds.filter(id=>!mappedIds.includes(id)),[],
  'Every runtime Registry app must have exactly one primary A-Z category.');
assert.equal(catalog.verifiedSnapshot.unresolvedPlannedIds,41);
assert.equal(catalog.verifiedSnapshot.registeredAppsMapped,93);
assert.equal(catalog.verifiedSnapshot.unnamedPlanSlots,241);

assert.equal(catalog.historicalCoreRequestedApps.declaredCountInMasterplan,75);
assert.equal(catalog.historicalCoreRequestedApps.normalizedNames.length,75);
assert.equal(new Set(catalog.historicalCoreRequestedApps.normalizedNames).size,75);

for(const app of catalog.explicitlyRequestedNewApps){
  assert.ok(app.name&&app.status&&app.note,'Every additional requested app needs a name, status and scope.');
}
for(const category of catalog.categories){
  assert.equal(new Set(category.staticIds.concat(category.moduleOwnedIds,category.systemOwnedIds)).size,
    category.identifiedIds,'Category-local entries must be unique.');
  for(const app of category.registeredApps)assert.ok(registryIds.includes(app.id));
  for(const app of category.unresolvedPlannedApps)assert.ok(unresolved.includes(app.id));
}
console.log('HalDo A-Z product catalog and Markdown/JSON unresolved-ID agreement: PASS');
console.log('26 categories / 375 planned slots / 93 runtime app IDs / 134 unique category mappings / 41 unresolved plans / 241 unspecified slots.');

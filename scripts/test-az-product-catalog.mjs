import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'haldo-az-product-catalog.json'),'utf8'));
const catalogMarkdown=fs.readFileSync(path.join(root,'docs/HALDO_AZ_PRODUCT_CATALOG.md'),'utf8');
assert.equal(catalog.schemaVersion,1);
assert.equal(catalog.product,'HalDo AI OS Pro Max Professional');

const fitnessSource=fs.readFileSync(path.join(root,'HalDo/apps/fitness/haldo-fitness.js'),'utf8');
const professionalSuite=fs.readFileSync(path.join(root,'HalDo/apps/professional/haldo-professional-app-suite.js'),'utf8');
const dataVault=fs.readFileSync(path.join(root,'HalDo/apps/shared/haldo-data-vault.js'),'utf8');
const travelSource=fs.readFileSync(path.join(root,'HalDo/apps/travel/haldo-travel-planner.js'),'utf8');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const meetingNotes=fs.readFileSync(path.join(root,'HalDo/apps/work/haldo-meeting-notes.js'),'utf8');
const anatomyAudit=catalog.anatomyProfileAudit;
assert.equal(anatomyAudit.auditedCommit,'fd8e4a63ef48a16632b072c0794f30b1c631126e');
assert.equal(anatomyAudit.workflow.runId,49651332356);
assert.equal(anatomyAudit.workflow.artifactId,16930179502);
assert.equal(anatomyAudit.auditRef,'fix/anatomy-179-female-provenance-sync-20261215');
assert.equal(anatomyAudit.inventory.femaleNamedMetadataInspected,179);
assert.equal(anatomyAudit.inventory.babyDirectoryGeometryCompared,178);
assert.equal(anatomyAudit.workflow.result,'success');
assert.equal(anatomyAudit.workflow.decodedModelFiles,536);
assert.equal(anatomyAudit.workflow.decodeErrors,0);
assert.equal(anatomyAudit.workflow.comparisonPairs,357);
assert.ok(fs.existsSync(path.join(root,anatomyAudit.report)));
assert.ok(fs.existsSync(path.join(root,anatomyAudit.geometryComparisonReport)));
const femaleAudit=anatomyAudit.profiles.find(profile=>profile.id==='adult_female');
assert.equal(femaleAudit.status,'partial');
assert.equal(femaleAudit.scope,'bones_only');
assert.equal(femaleAudit.validation,'not_independently_validated');
assert.equal(femaleAudit.geometryComparison.localVertexPointCloudMatches,179);
assert.equal(femaleAudit.geometryComparison.localTriangleSurfaceSignatureMatches,179);
assert.equal(femaleAudit.geometryComparison.worldGeometryIdentical,59);
assert.equal(femaleAudit.geometryComparison.worldGeometryChangedByStoredTransforms,120);
assert.equal(femaleAudit.geometryComparison.independentFemaleMorphometryEstablished,false);
assert.match(femaleAudit.label,/adult_male adaptiertes Knochenprofil/);
const neonateAudit=anatomyAudit.profiles.find(profile=>profile.id==='neonate');
assert.equal(neonateAudit.status,'not_provided');
assert.equal(neonateAudit.available,false);
assert.equal(neonateAudit.geometryComparison.localVertexPointCloudMatches,178);
assert.equal(neonateAudit.geometryComparison.localTriangleSurfaceSignatureMatches,178);
assert.equal(neonateAudit.geometryComparison.worldGeometryIdentical,0);
assert.equal(neonateAudit.geometryComparison.worldGeometryChangedByStoredTransforms,178);
assert.equal(neonateAudit.geometryComparison.ageAppropriateNeonatalMorphologyEstablished,false);
assert.match(anatomyAudit.status,/no full-body, age-appropriate pediatric or cross-profile anatomical registration certification/);

const normalAudit=anatomyAudit.normalWindingAudit;
assert.equal(normalAudit.modelFilesDecoded,536);
assert.equal(normalAudit.trianglePrimitives,539);
assert.equal(normalAudit.triangles,1027767);
assert.equal(normalAudit.windingNormalAgreement,1027491);
assert.equal(normalAudit.windingNormalDisagreement,177);
assert.equal(normalAudit.ambiguousNormalAgreement,99);
assert.equal(normalAudit.filesWithWindingNormalDisagreement,96);
assert.equal(normalAudit.uniqueAffectedBasenames,32);
assert.deepEqual(normalAudit.disagreementTrianglesByProfile,{
  adult_male_reference:59,
  adult_female_named_folder:59,
  baby_named_directory:59
});
assert.equal(normalAudit.missingNormalAttribute,0);
assert.equal(normalAudit.nonTrianglePrimitives,0);
assert.equal(normalAudit.degenerateTriangles,0);
assert.equal(normalAudit.invalidIndexTriangles,0);
assert.equal(normalAudit.nonUnitNormals,0);
assert.equal(normalAudit.negativeDeterminantMeshNodes,225);
assert.equal(normalAudit.sourceLocalOnly,true);
assert.equal(normalAudit.worldTransformParityApplied,false);
assert.equal(normalAudit.identicalMismatchCountsAcrossProfileCopies,true);
assert.equal(normalAudit.automaticRepairApplied,false);
assert.equal(normalAudit.auditedCommit,'fd8e4a63ef48a16632b072c0794f30b1c631126e');
assert.equal(normalAudit.workflowRunId,49651332356);
assert.equal(normalAudit.artifactId,16930179502);
assert.ok(fs.existsSync(path.join(root,normalAudit.evidenceFile)));



const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
assert.deepEqual(catalog.categories.map(c=>c.code),letters);
assert.equal(catalog.categories.length,26);
assert.equal(catalog.categories.reduce((sum,c)=>sum+c.plannedSlots,0),375);
assert.equal(catalog.verifiedSnapshot.plannedCapacity,375);

assert.equal(catalog.runtimeRegistry.baseFeaturedApps.length,70);
assert.equal(catalog.runtimeRegistry.dynamicModuleApps.length,29);
assert.equal(catalog.verifiedSnapshot.dynamicRegistryApps,29);
assert.equal(catalog.runtimeRegistry.baseFeaturedApps.length+catalog.runtimeRegistry.dynamicModuleApps.length,99);
const registryIds=catalog.runtimeRegistry.baseFeaturedApps.concat(catalog.runtimeRegistry.dynamicModuleApps).map(a=>a.id);
assert.equal(new Set(registryIds).size,99,'Registry IDs must be unique after alias consolidation and canonical Meeting Notes registration.');
assert.equal(catalog.verifiedSnapshot.runtimeRegistryApps,99);

const staticIds=catalog.categories.flatMap(c=>c.staticIds);
assert.equal(staticIds.length,117);
assert.equal(new Set(staticIds).size,117,'Static A-Z app IDs must not repeat.');
const moduleIds=catalog.categories.flatMap(c=>c.moduleOwnedIds);
const systemIds=catalog.categories.flatMap(c=>c.systemOwnedIds);
assert.equal(moduleIds.length,14);
assert.equal(systemIds.length,1);
const mappedIds=staticIds.concat(moduleIds,systemIds);
assert.equal(mappedIds.length,132);
assert.equal(new Set(mappedIds).size,132,'All category assignments must be unique.');
assert.equal(catalog.verifiedSnapshot.allMappedCategoryIds,132);
assert.equal(catalog.verifiedSnapshot.mappedCategoryDuplicates,0);

const unresolved=catalog.unresolvedPlannedIds.map(a=>a.id);
const systemCategory=catalog.categories.find(c=>c.code==='S');
assert.ok(systemCategory.staticIds.includes('backup-recovery'));
assert.ok(!systemCategory.staticIds.includes('backup'));
assert.ok(!systemCategory.unresolvedPlannedApps.some(app=>app.id==='backup'));
assert.ok(index.includes("'backup':'BackupRecovery'"), 'Legacy backup must dispatch to the canonical Backup & Recovery module.');
assert.equal(fs.existsSync(path.join(root,'backup.js')),false, 'The unreferenced backup.js source must be removed.');
assert.equal(registryIds.filter(id=>id==='devtools').length,1,'The canonical developer Workbench must be registered exactly once.');
assert.equal(registryIds.filter(id=>id==='api-tester').length,0,'API Tester remains a Workbench subtool, not a standalone Registry app.');
const zCategory=catalog.categories.find(c=>c.code==='Z');
assert.equal(zCategory.registeredApps.filter(app=>app.id==='devtools').length,1);
assert.equal(zCategory.staticIds.length,1);
assert.equal(zCategory.staticIds[0],'devtools');
assert.equal(zCategory.identifiedIds,1);
for(const id of ['code-editor','terminal','api-tester','debugger']) {
  assert.ok(!zCategory.staticIds.includes(id));
  assert.ok(!zCategory.registeredApps.some(app=>app.id===id));
  assert.ok(!zCategory.unresolvedPlannedApps.some(app=>app.id===id));
  assert.ok(!unresolved.includes(id));
}
assert.equal(zCategory.registeredApps.find(app=>app.id==='devtools').registrationSource,'HalDo/apps/developer-workbench/haldo-developer-workbench.js');
assert.ok(catalog.runtimeRegistry.dynamicModuleApps.find(app=>app.id==='devtools').source.includes('developer-workbench'));
assert.ok(!catalog.runtimeRegistry.dynamicModuleApps.some(app=>app.id==='api-tester'));
assert.ok(!zCategory.unresolvedPlannedApps.some(app=>app.id==='api-tester'));
assert.ok(!unresolved.includes('api-tester'));
assert.equal(unresolved.length,33);
assert.equal(new Set(unresolved).size,33);
assert.equal(unresolved.filter(id=>registryIds.includes(id)).length,0);
assert.ok(!registryIds.includes('stats2')&&!registryIds.includes('workout'),
  'Statistics 2 and Workout must be compatibility aliases, not separate Runtime Registry apps.');
assert.ok(!staticIds.includes('stats2')&&!staticIds.includes('workout'),
  'Statistics 2 and Workout must not occupy duplicate static A-Z slots.');
assert.ok(registryIds.includes('stats')&&registryIds.includes('fitness'),
  'Canonical Statistics and Fitness apps must remain registered.');
assert.ok(index.includes("'stats2':'Stats'")&&index.includes("'workout':'Fitness'"),
  'Legacy Statistics 2 and Workout IDs must keep their canonical dispatcher routes.');
const resolvedAliases=new Map((catalog.resolvedAliases||[]).map(alias=>[alias.id,alias.canonicalId]));
assert.equal(resolvedAliases.get('stats2'),'stats');
assert.equal(resolvedAliases.get('workout'),'fitness');
assert.equal(registryIds.filter(id=>id==='fitness').length,1);
assert.ok(index.includes('./HalDo/apps/fitness/haldo-fitness.js'));
assert.match(fitnessSource,/H\.Fitness\s*=\s*\{/);
assert.match(fitnessSource,/haldo_fitness_v1/);
const dCategory=catalog.categories.find(c=>c.code==='D');
assert.equal(dCategory.registeredApps.filter(app=>app.id==='fitness').length,1);
assert.equal(dCategory.registeredApps.find(app=>app.id==='fitness').registrationSource,'dynamic-module');
assert.ok(!dCategory.unresolvedPlannedApps.some(app=>app.id==='fitness'));
assert.ok(!unresolved.includes('fitness'));
const eCategory=catalog.categories.find(c=>c.code==='E');
assert.ok(eCategory.staticIds.includes('meeting'),'Meeting remains in its existing E-category static primary mapping.');
assert.equal(eCategory.registeredApps.filter(app=>app.id==='meeting').length,1);
assert.equal(eCategory.registeredApps.find(app=>app.id==='meeting').name,'HalDo Meeting Notes Pro');
assert.equal(eCategory.registeredApps.find(app=>app.id==='meeting').registrationSource,'dynamic-module');
assert.ok(!eCategory.unresolvedPlannedApps.some(app=>app.id==='meeting'));
assert.ok(!unresolved.includes('meeting'));
assert.ok(registryIds.includes('meeting'));
assert.equal(registryIds.filter(id=>id==='meeting').length,1);
const meetingRecord=catalog.runtimeRegistry.dynamicModuleApps.find(app=>app.id==='meeting');
assert.equal(meetingRecord.source,'HalDo/apps/work/haldo-meeting-notes.js');
assert.match(meetingNotes,/var KEY = 'meetings_v1'/);
assert.match(meetingNotes,/H\.MeetingNotizen\s*=\s*\{/);
assert.match(index,/\.\/HalDo\/apps\/work\/haldo-meeting-notes\.js/);

assert.equal(registryIds.filter(id=>id==='trip').length,1);
assert.equal(registryIds.filter(id=>id==='packing').length,1);
assert.ok(index.includes('./HalDo/apps/travel/haldo-travel-planner.js'));
assert.ok(travelSource.includes('H.TripPlanner ='));
assert.ok(travelSource.includes('H.Packing ='));
assert.match(travelSource,/haldo_trips_v1/);
assert.match(travelSource,/haldo_packing_v1/);
const kCategory=catalog.categories.find(c=>c.code==='K');
assert.ok(kCategory.staticIds.includes('emoji-pro'));
assert.ok(kCategory.moduleOwnedIds.includes('keyboard-pro'),
  'Keyboard Studio must retain its single module-owned K assignment.');
assert.equal(kCategory.registeredApps.filter(app=>app.id==='emoji-pro').length,1);
assert.equal(kCategory.registeredApps.find(app=>app.id==='emoji-pro').registrationSource,'dynamic-module');
assert.ok(!kCategory.unresolvedPlannedApps.some(app=>app.id==='emoji-pro'));
assert.equal(registryIds.filter(id=>id==='emoji-pro').length,1);
assert.ok(index.includes('./HalDo/apps/emoji-pro/haldo-emoji-pro.js'));
const tCategory=catalog.categories.find(c=>c.code==='T');
assert.deepEqual(tCategory.registeredApps.map(app=>app.id),['trip','packing']);
assert.deepEqual(tCategory.unresolvedPlannedApps.map(app=>app.id),['phrasebook','wonders']);
assert.deepEqual(registryIds.filter(id=>!mappedIds.includes(id)),[],
  'Every runtime Registry app must have exactly one primary A-Z category.');
assert.equal(catalog.verifiedSnapshot.unresolvedPlannedIds,33);
assert.equal(catalog.verifiedSnapshot.registeredAppsMapped,99);
assert.equal(catalog.verifiedSnapshot.unnamedPlanSlots,243);

for (const [categoryCode,id,name] of [
  ['A','anwaelte-pro','HalDo Anwälte App Pro'],
  ['D','data-vault','HalDo DataVault Pro'],
  ['G','gesetze-pro','HalDo Gesetze App Pro'],
  ['L','logo-patent-pro','HalDo Logo & Patent App Pro']
]) {
  const category=catalog.categories.find(c=>c.code===categoryCode);
  assert.ok(category.moduleOwnedIds.includes(id),id+' must have a module-owned A-Z category.');
  assert.equal(category.registeredApps.filter(app=>app.id===id).length,1);
  assert.equal(category.registeredApps.find(app=>app.id===id).registrationSource,'dynamic-module');
  assert.ok(!category.unresolvedPlannedApps.some(app=>app.id===id));
  assert.ok(catalog.runtimeRegistry.dynamicModuleApps.some(app=>app.id===id));
  assert.ok((id==='data-vault'?dataVault:professionalSuite).includes(id),'The owning module source must register '+id);
}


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

// The human-readable inventory table must not drift from the single JSON source of truth.
const markdownCategoryRows=catalogMarkdown.split(/\r?\n/).filter(line=>/^\| [A-Z] \|/.test(line));
assert.equal(markdownCategoryRows.length,catalog.categories.length,
  'The Markdown A-Z table must contain exactly one row for every JSON category.');
for(const category of catalog.categories){
  const expected='| '+category.code+' | '+category.name+' | '+category.plannedSlots+' | '+
    category.registeredApps.length+' | '+category.unresolvedPlannedApps.length+' |';
  assert.ok(markdownCategoryRows.includes(expected),
    'Markdown category row must match JSON for '+category.code+': '+expected);
}
const currentMarkdownSummary=[
  '| A–Z-Kategorien | **'+catalog.verifiedSnapshot.categoryCount+'** |',
  '| Geplante Kapazität | **'+catalog.verifiedSnapshot.plannedCapacity+'** |',
  '| Basis-Registry | **'+catalog.verifiedSnapshot.baseFeaturedRegistryApps+'** |',
  '| Dynamische Registry-IDs | **'+catalog.verifiedSnapshot.dynamicRegistryApps+'** |',
  '| Laufzeit-Registry gesamt | **'+catalog.verifiedSnapshot.runtimeRegistryApps+'** |',
  '| Statische Kategorie-IDs | **'+catalog.verifiedSnapshot.staticCategoryIds+'** |',
  '| Modul-eigene zusätzliche Kategorien | **'+catalog.verifiedSnapshot.moduleOwnedCategoryIds+'** |',
  '| System-Center-Zuordnung | **'+catalog.verifiedSnapshot.systemOwnedCategoryIds+'** |',
  '| Eindeutige Kategorie-Zuordnungen | **'+catalog.verifiedSnapshot.allMappedCategoryIds+'** |',
  '| Registrierte Apps mit Kategorie | **'+catalog.verifiedSnapshot.registeredAppsMapped+'** |',
  '| Benannte Plan-IDs ohne Runtime-Registry-Eintrag | **'+catalog.verifiedSnapshot.unresolvedPlannedIds+'** |',
  '| Noch nicht einzeln benannte Sollplätze | **'+catalog.verifiedSnapshot.unnamedPlanSlots+'** |'
];
for(const row of currentMarkdownSummary){
  assert.ok(catalogMarkdown.includes(row),'Markdown summary must match JSON verifiedSnapshot: '+row);
}
assert.match(catalogMarkdown,/Historischer Kandidaten-Snapshot des damaligen PR #146/,
  'The dated 92-app candidate snapshot must not be presented as current.');
console.log('HalDo A-Z Markdown inventory: 26 category rows and 12 summary metrics match the JSON snapshot.');
console.log('HalDo A-Z product catalog: PASS');
console.log('26 categories / 375 planned slots / 99 runtime app IDs / 132 unique category mappings / 33 unresolved plans / 243 unspecified slots.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'haldo-az-product-catalog.json'),'utf8'));
const fitness=fs.readFileSync(path.join(root,'HalDo/apps/fitness/haldo-fitness.js'),'utf8');
assert.equal(catalog.schemaVersion,1);
assert.equal(catalog.product,'HalDo AI OS Pro Max Professional');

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
assert.equal(registryIds.filter(id=>id==='api-tester').length,1,'The existing API Tester must be registered exactly once.');
const zCategory=catalog.categories.find(c=>c.code==='Z');
assert.equal(zCategory.registeredApps.filter(app=>app.id==='api-tester').length,1);
assert.equal(zCategory.registeredApps.find(app=>app.id==='api-tester').registrationSource,'conditional-runtime-extension');
assert.ok(catalog.runtimeRegistry.dynamicModuleApps.find(app=>app.id==='api-tester').source.includes('existing inline handler'));
assert.ok(!zCategory.unresolvedPlannedApps.some(app=>app.id==='api-tester'));
assert.ok(!unresolved.includes('api-tester'));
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
console.log('HalDo A-Z product catalog: PASS');
assert.ok(fitness.includes('H.Fitness = {'),'Fitness must expose its canonical module API.');
assert.ok(fitness.includes("version: '2.0.0'"),'Fitness module version must be explicit.');
assert.ok(fitness.includes('haldo_fitness_v1'),'Fitness must retain its legacy-data migration key.');
assert.ok(catalog.runtimeRegistry.dynamicModuleApps.some(app=>app.id==='fitness'&&app.source.includes('dynamische Registry-Registrierung')),'Fitness must be catalogued as a runtime module.');
assert.ok(catalog.categories.find(c=>c.code==='D').registeredApps.some(app=>app.id==='fitness'&&app.registrationSource==='dynamic-module'),'Fitness must be listed under its existing D category.');
assert.ok(!catalog.categories.find(c=>c.code==='D').unresolvedPlannedApps.some(app=>app.id==='fitness'),'Registered Fitness must no longer be unresolved.');
assert.ok(!unresolved.includes('fitness'));
console.log('26 categories / 375 planned slots / 93 runtime app IDs / 134 unique category mappings / 41 unresolved plans / 241 unspecified slots.');

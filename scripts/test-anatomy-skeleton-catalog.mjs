import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root=new URL('../',import.meta.url);
const catalog=JSON.parse(readFileSync(new URL('../models/skeleton-catalog.json',import.meta.url),'utf8'));
const runtime=readFileSync(new URL('../HalDo/apps/anatomy/skeleton-atlas.js',import.meta.url),'utf8');

assert.equal(catalog.schemaVersion,1);
assert.equal(catalog.status,'partial');
assert.equal(catalog.profile.id,'adult_male_bone_reference');
assert.equal(catalog.profile.status,'partial');
assert.equal(catalog.entries.length,179,'The catalog must list all 179 direct adult-male GLB files.');
assert.equal(new Set(catalog.entries.map(x=>x.id)).size,179,'Anatomy model IDs must be unique.');
assert.equal(catalog.source.license,'CC BY-SA 4.0');
assert.match(catalog.source.sourceFile,/human-body-simulator\/blob\/main\/public\/models\/overview-skeleton\.glb/);
assert.equal(catalog.source.originalAttribution,'Open3Dmodel');
assert.match(catalog.source.attributionSource,/anatomytool\.org\/open3dmodel-create/);
assert.match(catalog.source.licenseUrl,/creativecommons\.org\/licenses\/by-sa\/4\.0/);
assert.match(catalog.source.embeddedMetadataNote,/does not resolve/);
assert.match(catalog.source.metadataSourceSha256,/^[a-f0-9]{64}$/);
assert.match(catalog.source.modifications,/mirrored/i);

const expectedRegions=['skull','spine','thorax','shoulder','arm','hand','pelvis','leg','foot'];
const regionCounts=Object.fromEntries(expectedRegions.map(region=>[region,catalog.entries.filter(x=>x.region===region).length]));
for(const region of expectedRegions)assert.ok(regionCounts[region]>0,'Missing model region: '+region);
assert.equal(catalog.entries.filter(x=>!expectedRegions.includes(x.region)).length,0);
for(const entry of catalog.entries){
 assert.ok(entry.id&&entry.path,'Each model needs an ID and local path.');
 const fileUrl=new URL('../'+entry.path.replace(/^\.\//,''),import.meta.url);
 assert.ok(fs.existsSync(fileUrl),'Missing local GLB: '+entry.path);
 assert.ok(entry.bytes>0,'Missing file-size evidence for '+entry.id);
 assert.match(entry.fileSha,/^[a-f0-9]{40}$/,'Missing Git blob SHA-1 for '+entry.id);
 const bytes=readFileSync(fileUrl);
 assert.equal(bytes.byteLength,entry.bytes,'Catalog byte count differs from the local GLB: '+entry.id);
 assert.equal(bytes.subarray(0,4).toString('ascii'),'glTF','Invalid GLB magic header: '+entry.id);
 assert.equal(bytes.readUInt32LE(8),bytes.byteLength,'GLB header length differs from the local file size: '+entry.id);
 const actualGitBlobSha=createHash('sha1')
  .update('blob '+bytes.byteLength+'\\0')
  .update(bytes)
  .digest('hex');
 assert.equal(entry.fileSha,actualGitBlobSha,'Catalog Git blob SHA-1 does not match the actual GLB bytes: '+entry.id);
}
for(const missing of ['muscles','organs','skin','blood_vessels','nerves','connective_tissue']){
 assert.ok(catalog.coverage.missingSystems.includes(missing),'Missing-system disclosure required: '+missing);
}
assert.match(runtime,/state\.regionGroups\[entry\.region\]\.add\(gltf\.scene\)/,
 'Loaded bone scenes must be assembled in their original shared source space.');
assert.doesNotMatch(runtime,/gltf\.scene\.scale\.set|gltf\.scene\.position\.set/,
 'Individual source bones must not be independently centered or scaled.');
assert.match(runtime,/state\.loaded\+'\/'\+total/,'The viewer must expose its live loaded/total part count.');
assert.match(runtime,/H\.Anatomy3D\.open3D=function\(\)\{return H\.AnatomySkeleton\.open\(\);\}/,
 'The main Anatomy launcher must open the assembled skeleton viewer.');
console.log('HalDo source-space skeleton catalog: PASS');
console.log('PASS 179 unique local GLB references; 9 bone regions; all paths exist.');
console.log('PASS source/license metadata and missing-tissue boundaries are present.');
console.log('PASS viewer preserves per-bone source transforms and overrides the main Anatomy launch route.');
console.log('Region counts:',JSON.stringify(regionCounts));

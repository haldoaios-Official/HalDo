import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { PROFILE_CATALOG, profileCatalog, modelPath } from '../models/catalog.js';

const directGlbs = (path) => readdirSync(path,{withFileTypes:true}).filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith('.glb')).map(entry => entry.name);
const nestedGlbs = (path) => {
  const result=[];
  for(const entry of readdirSync(path,{withFileTypes:true})){
    const full=path+'/'+entry.name;
    if(entry.isDirectory())result.push(...nestedGlbs(full));
    else if(entry.name.toLowerCase().endsWith('.glb'))result.push(full);
  }
  return result;
};

assert.deepEqual(Object.keys(PROFILE_CATALOG),['adult_male','adult_female','infant','neonate']);
assert.equal(profileCatalog('adult_male').available,true);
assert.equal(profileCatalog('adult_male').status,'partial');
assert.equal(profileCatalog('adult_male').assetCount,179);
assert.equal(profileCatalog('adult_male').units,'m');
assert.match(profileCatalog('adult_male').note,/Khronos glTF 2\.0 §3\.4/);
assert.match(profileCatalog('adult_male').note,/keine unabhängige anatomische Größenkalibrierung/);
assert.equal(profileCatalog('adult_female').available,true);
assert.equal(profileCatalog('adult_female').status,'partial');
assert.equal(profileCatalog('adult_female').assetCount,179);
assert.equal(profileCatalog('adult_female').validation,'not_independently_validated');
assert.equal(profileCatalog('adult_female').scope,'bones_only');
assert.match(profileCatalog('adult_female').provenance,/179\/179/);
assert.match(profileCatalog('adult_female').note,/Alle 179\/179 direkten GLB-2\.0-JSON-Dateien/);
assert.match(profileCatalog('adult_female').note,/adapted_from adult_male/);
assert.match(profileCatalog('adult_female').note,/PROFILE_PROVENANCE_AUDIT_2026-12-15\.md/);
assert.match(profileCatalog('adult_female').note,/separate weibliche Rig-Körper bleibt unregistriert/);
assert.match(profileCatalog('adult_female').label,/aus adult_male adaptiertes Knochenprofil/);
assert.match(profileCatalog('adult_female').note,/179\/179 mit den entsprechenden adult_male-Dateien überein/);
assert.match(profileCatalog('adult_female').note,/59\/179 Welt-Geometrien identisch und 120\/179/);
assert.match(profileCatalog('adult_female').note,/PROFILE_GEOMETRY_COMPARISON_AUDIT_2026-12-15\.md/);
assert.match(profileCatalog('neonate').note,/profileId neonate/);
assert.match(profileCatalog('neonate').note,/adapted_from adult_male/);
assert.match(profileCatalog('neonate').note,/178\/178 Dateien dieselbe lokale Vertex-Punktwolke/);
assert.match(profileCatalog('neonate').note,/alle 178 Welt-Geometrien unterscheiden sich/);
assert.match(profileCatalog('neonate').note,/PROFILE_GEOMETRY_COMPARISON_AUDIT_2026-12-15\.md/);

assert.doesNotMatch(profileCatalog('adult_female').note,/Drei geprüfte Stichproben|nicht auf alle Dateien verallgemeinert/);
assert.equal(modelPath('adult_male','c1_atlas'),'./models/adult_male/c1_atlas.glb');
assert.equal(modelPath('adult_female','left_coxal'),'./models/adult_male/adult_female/left_coxal.glb');

assert.equal(profileCatalog('infant').available,false);
assert.equal(profileCatalog('infant').root,null);
assert.equal(profileCatalog('infant').status,'not_provided');
assert.equal(profileCatalog('neonate').available,false);
assert.equal(profileCatalog('neonate').root,null);
assert.equal(profileCatalog('neonate').status,'not_provided');
assert.throws(()=>modelPath('infant','skull'),/keine verfügbaren lokalen GLB-Assets/);
assert.throws(()=>modelPath('neonate','skull'),/keine verfügbaren lokalen GLB-Assets/);
assert.throws(()=>profileCatalog('unknown-profile'),/Unbekanntes HalDo-Anatomieprofil/);
assert.throws(()=>modelPath('adult_male','../skull'),/Ungültige anatomische Struktur-ID/);

assert.equal(directGlbs('models/adult_male').length,179);
assert.equal(directGlbs('models/adult_male/adult_female').length,179);
assert.equal(statSync('models/adult_male/adult_female/baby.glb').isDirectory(),true);
assert.equal(nestedGlbs('models/adult_male/adult_female/baby.glb').length,178);
assert.equal(existsSync('models/infant'),false);
assert.equal(existsSync('models/neonate'),false);

console.log('HalDo anatomy profile provenance and path contract: PASS');
console.log('Male and female-named folders are bone-only partial profiles; infant/neonate are unavailable and fail closed.');

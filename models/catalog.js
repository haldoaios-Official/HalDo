export const PROFILE_CATALOG = Object.freeze({
  adult_male: Object.freeze({
    label: 'Erwachsenes männliches Knochen-Referenzprofil',
    root: './models/adult_male',
    status: 'partial',
    available: true,
    assetCount: 179,
    scope: 'bones_only',
    units: 'm',
    coordinateFrame: 'shared_source_body_coordinates',
    provenance: 'Open3Dmodel source split into individual Bone_ID GLBs; see GLB_SOURCE_SPACE_AUDIT_2026-12-05.md',
    note: 'Lokaler Knochensatz. Die 179 einzeln gepinnten GLB-2.0-Dateien verwenden Meter nach Khronos glTF 2.0 §3.4; das ist Format-Einheiten-Evidenz, keine unabhängige anatomische Größenkalibrierung. Kein vollständiger Ganzkörper-, Organ-, Muskel-, Gefäß-, Nerven- oder Weichteilatlas.'
  }),
  adult_female: Object.freeze({
    label: 'Weiblich bezeichnetes Knochenprofil (nicht unabhängig validiert)',
    root: './models/adult_male/adult_female',
    status: 'partial',
    available: true,
    assetCount: 179,
    scope: 'bones_only',
    units: 'not_verified',
    coordinateFrame: 'profile_specific_source_body_coordinates',
    provenance: 'All 179/179 direct GLB 2.0 JSON files declare Blender visual adaptations from adult_male; see models/PROFILE_PROVENANCE_AUDIT_2026-12-15.md',
    validation: 'not_independently_validated',
    note: '179 gleichnamige GLB-Teile vorhanden. Alle 179/179 direkten GLB-2.0-JSON-Dateien wurden einzeln geprüft und deklarieren Blender-Exporte mit profileId adult_female, adapted_from adult_male, visueller Proportionsanpassung und einem eingebetteten CC BY-SA 4.0-Metadatenanspruch; siehe models/PROFILE_PROVENANCE_AUDIT_2026-12-15.md. Dies belegt die dateiweise Herkunft als visuelle Ableitung, keine unabhängige weibliche Morphometrie oder klinisch validierte Anatomie. Die Mesh-Geometrie ist noch nicht vollständig dekodiert und verglichen; der separate weibliche Rig-Körper bleibt unregistriert.'
  }),
  infant: Object.freeze({
    label: 'Säuglingsprofil (keine bestätigten Assets vorhanden)',
    root: null,
    status: 'not_provided',
    available: false,
    assetCount: 0,
    scope: 'not_provided',
    note: 'models/infant/ existiert nicht. models/adult_male/adult_female/baby.glb ist ein Verzeichnis mit 178 separaten GLB-Dateien, kein einzelnes Ganzkörper-GLB und kein abgenommenes Säuglingsprofil.'
  }),
  neonate: Object.freeze({
    label: 'Neugeborenenprofil (keine bestätigten Assets vorhanden)',
    root: null,
    status: 'not_provided',
    available: false,
    assetCount: 0,
    scope: 'not_provided',
    note: 'models/neonate/ existiert nicht. Zwei geprüfte GLBs im baby.glb-Verzeichnis tragen zwar profileId neonate, dokumentieren aber zugleich adapted_from adult_male und eine visuelle Blender-Proportionsanpassung; das ist kein unabhängig modellierter oder validierter Neugeborenen-Datensatz.'
  })
});

export function profileCatalog(profileId) {
  if (typeof profileId !== 'string' || !Object.prototype.hasOwnProperty.call(PROFILE_CATALOG, profileId)) {
    throw new RangeError('Unbekanntes HalDo-Anatomieprofil: ' + String(profileId));
  }
  return PROFILE_CATALOG[profileId];
}

export function modelPath(profileId, boneId) {
  const profile = profileCatalog(profileId);
  if (!profile.available || !profile.root) {
    throw new Error('Das HalDo-Anatomieprofil "' + profileId + '" besitzt keine verfügbaren lokalen GLB-Assets.');
  }
  const id = String(boneId || '');
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) {
    throw new TypeError('Ungültige anatomische Struktur-ID: ' + id);
  }
  return profile.root + '/' + id + '.glb';
}

export const PROFILE_CATALOG = Object.freeze({
  adult_male: Object.freeze({
    label: 'Erwachsenes männliches Knochen-Referenzprofil',
    root: './models/adult_male',
    status: 'partial',
    available: true,
    assetCount: 179,
    scope: 'bones_only',
    units: 'not_verified',
    coordinateFrame: 'shared_source_body_coordinates',
    provenance: 'Open3Dmodel source split into individual Bone_ID GLBs; see GLB_SOURCE_SPACE_AUDIT_2026-12-05.md',
    note: 'Lokaler Knochensatz. Kein vollständiger Ganzkörper-, Organ-, Muskel-, Gefäß-, Nerven- oder Weichteilatlas. Die Quelleinheiten sind nicht formal deklariert.'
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
    provenance: 'sampled_glbs_include_blender_exports; at least the inspected left coxal declares adapted_from adult_male',
    validation: 'not_independently_validated',
    note: '179 gleichnamige GLB-Teile vorhanden. Gleiche Dateinamen belegen keine unabhängige weibliche Stichprobe oder validierte Morphometrie. Der geprüfte Coxal-GLB dokumentiert eine visuelle Proportionsanpassung aus adult_male; diese Aussage darf ohne Einzelprüfung nicht auf alle Dateien verallgemeinert werden.'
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
    note: 'models/neonate/ existiert nicht. Es gibt keinen freigegebenen Neugeborenen-Ganzkörperdatensatz.'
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

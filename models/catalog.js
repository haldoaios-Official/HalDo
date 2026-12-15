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
    label: 'Weiblich bezeichnetes, visuell aus adult_male adaptiertes Knochenprofil (nicht unabhängig validiert)',
    root: './models/adult_male/adult_female',
    status: 'partial',
    available: true,
    assetCount: 179,
    scope: 'bones_only',
    units: 'not_verified',
    coordinateFrame: 'profile_specific_source_body_coordinates',
    provenance: 'All 179/179 direct GLB 2.0 JSON files declare Blender visual adaptations from adult_male; see models/PROFILE_PROVENANCE_AUDIT_2026-12-15.md',
    validation: 'not_independently_validated',
    note: '179 gleichnamige GLB-Teile vorhanden. Alle 179/179 direkten GLB-2.0-JSON-Dateien deklarieren profileId adult_female, adapted_from adult_male, visuelle Proportionsanpassung und einen eingebetteten CC BY-SA 4.0-Metadatenanspruch; siehe models/PROFILE_PROVENANCE_AUDIT_2026-12-15.md. Der vollständige Cross-Profile-Geometrievergleich dekodierte alle 179/179 passenden weiblich bezeichneten Dateien: lokale Vertex-Punktwolken und Dreiecksflächen-Signaturen stimmen bei 179/179 mit den entsprechenden adult_male-Dateien überein (Koordinatenquantisierung 1e-6 m). Nach vollständigen glTF-Eltern-/Kindtransformationen sind 59/179 Welt-Geometrien identisch und 120/179 durch gespeicherte Node-Transformationen verändert. Das belegt keine unabhängig modellierten weiblichen Meshes, keine validierte Morphometrie oder klinisch geprüfte Anatomie. Geometriebericht: models/PROFILE_GEOMETRY_COMPARISON_AUDIT_2026-12-15.md. Der separate weibliche Rig-Körper bleibt unregistriert.'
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
    note: 'models/neonate/ existiert nicht. Das Verzeichnis models/adult_male/adult_female/baby.glb enthält 178 Einzeldateien, kein Ganzkörpermodell. Der vollständige Geometrievergleich zeigt für 178/178 Dateien dieselbe lokale Vertex-Punktwolke und Dreiecksflächen-Signatur wie beim gleichnamigen adult_male-Asset (1e-6-m-Quantisierung); alle 178 Welt-Geometrien unterscheiden sich ausschließlich durch gespeicherte Node-Transformationen. Stichproben deklarieren profileId neonate und adapted_from adult_male. Das ist kein unabhängig modellierter, altersgerechter oder validierter Neugeborenen-Datensatz; der Status bleibt not_provided. Geometriebericht: models/PROFILE_GEOMETRY_COMPARISON_AUDIT_2026-12-15.md.'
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

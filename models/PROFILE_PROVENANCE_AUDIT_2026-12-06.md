# HalDo Anatomy Profile and Provenance Audit — 2026-12-06

**Repository:** `haldoaios-Official/HalDo`  
**Audited main commit:** `121a9ffdfce1251aeb502ed0fa57ab8a2abd0b64`  
**Scope:** Repository path inventory, model-profile metadata and the existing read-only GLB source-space audit. This document does not certify full anatomical registration.

## 1. Verified local asset paths

| Path | Direct GLB files | What the path represents | Release status |
|---|---:|---|---|
| `models/adult_male/` | 179 | Adult-male bone-part source set | Partial; bone-only |
| `models/adult_male/adult_female/` | 179 | Female-named/adapted bone-part source set | Partial; not independently validated |
| `models/adult_male/adult_female/baby.glb/` | 178 nested GLBs | Directory containing separately stored child/baby bone parts | Not a single infant body GLB; not released |
| `female-base-mesh-base_female.glb` | 1 | Separate female rigged body reference | Reference asset only; not registered to all separate bones |
| `models/infant/` | 0 | Does not exist | Not provided |
| `models/neonate/` | 0 | Does not exist | Not provided |

The string `baby.glb` is a directory name in this repository. It must not be treated as one GLB body asset. The directory's 178 GLBs do not by themselves prove a complete, age-correct infant skeleton or body.

## 2. Male profile

The direct `models/adult_male/` folder contains 179 individual GLB bone files. The assembled local skeleton catalogue references these source files and describes them as an adult-male bone reference set. The 179-part browser test verifies that all entries in that catalogue can be loaded in the assembled skeleton viewer.

This is not a full body atlas. The source catalogue explicitly lists muscles, organs, skin, vessels, nerves and connective tissue as missing. Coordinate units are not formally declared; the audit records a meter-like scale but does not certify the unit.

## 3. Female-named profile

The nested `models/adult_male/adult_female/` folder contains 179 direct GLB files whose filenames pair with the male folder. Different file blobs and matching names do not prove independent specimens, validated morphology or correct registration.

The earlier GLB source-space audit inspected representative files and recorded an explicit `adapted_from: adult_male` plus a visual proportional adaptation note in the sampled female left coxal asset. This is valid evidence for that inspected asset only; it must not be generalized to every file without per-file metadata review. The separate `female-base-mesh-base_female.glb` rig is an additional reference, not a proof that the bone GLBs are registered to it.

Therefore the UI/profile label is now deliberately **“Weiblich adaptiertes Knochenprofil (nicht unabhängig validiert)”**, not “validierter weiblicher Ganzkörper”.

## 4. Infant and neonatal profiles

There are no `models/infant/` or `models/neonate/` directories. The existing nested `baby.glb/` directory has 178 GLB parts, but it does not supply a certified infant full-body GLB or a profile manifest. No infant or neonatal model is exposed as available.

The canonical profile catalog now uses `root: null`, `available: false`, and `status: not_provided` for both age profiles. `modelPath()` rejects these profile IDs rather than returning a URL to a non-existent path. Unknown profile IDs also fail rather than silently falling back to the adult-male model.

## 5. Runtime and registration boundary

The current 179-part skeleton viewer preserves the original GLB scene transforms and loads the adult-male bone reference in its shared source-space group. The 11-model spine inspector is a separate single-model detail tool; its independent fit/centering routine is not suitable for assembling multiple bones together.

The existing `models/loader.js` remains a dormant package loader. Its required `models/manifest.json` and `models/sources.json` are absent, so package readiness and a full model-source registry remain unclaimed. Human-Atlas packed binary data requires its own decoder/adapter; it must not be sent through GLTFLoader as though it were GLB.

## 6. Required next validation sequence

1. Build a per-file provenance manifest for all 179 male and 179 female-named bone assets, including source hashes, license, generator and embedded extras.
2. Decode and independently validate the relevant Draco payloads; do not treat accessor bounds alone as recomputed vertex bounds.
3. Confirm unit declarations, orientation and coordinate-frame semantics for each profile.
4. Extract named anatomical landmarks from actual source meshes and/or manually annotate them with independent review. Store source hashes, landmark IDs, transforms, residuals and reviewers.
5. Register one region at a time in a shared root frame. Preserve each GLB's node hierarchy; do not center, scale or reflect individual bones to force a match.
6. Only after a region's geometry, articulation, provenance and browser behavior pass their tests should the region be listed as integrated.

**Status:** profile-path safety is implemented; 179 male bone-part assembly is browser-tested; female-named bone profile remains unvalidated; infant/neonate are unavailable; anatomical registration and full-body coverage remain uncertified.


## 7. Repository-weit verifiziertes GLB-Inventar (06.12.2026)

Der GitHub-Git-Tree für Main-Commit `a7f41879d0ac1695e8a7b0e33f188d41275ce27b` und Git-Tree-SHA `282a09909fe659e6768ff2ad0388fdf8604f8c8f` wurde rekursiv und ohne Trunkierung gelesen. Er enthält 537 GLB-Dateien: 179 direkte Dateien im männlichen Referenzordner, 179 im weiblich benannten Unterordner, 178 Dateien im Unterverzeichnis `baby.glb/` sowie ein separates Root-Body-/Rig-Referenzasset.

Die daraus erzeugte `models/asset-inventory.json` enthält für alle 537 Einträge Git-Blob-SHA, Byte-Größe und vollständigen Pfad. Die 179 männlichen Einträge wurden beim Aufbau einzeln gegen das bestehende `models/skeleton-catalog.json` verglichen; Pfad, SHA, Größe, Region und Seite stimmten 179/179 überein. Das neue `scripts/test-anatomy-asset-inventory.mjs` wiederholt diese Prüfung in CI gegen den echten Git-Checkout und prüft alle 537 Pfade/Größen/Blob-IDs.

**Was der Test beweist:** vollständige, reproduzierbare Git-Datei-Inventarisierung und Konsistenz des vorhandenen männlichen 179er-Knochensatzkatalogs mit dem aktuellen Git-Tree.

**Was er nicht beweist:** GLB-JSON-/Draco-Geometrieinhalt, neu berechnete Vertex-Bounds, Koordinateneinheiten, anatomische Korrektheit, weibliche Unabhängigkeit, Baby-/Säuglingsalter, Lizenzgültigkeit für jede Einzeldatei, Gelenk-Artikulation oder Registrierung zur separaten weiblichen Rig-Figur.

Die beiden offenen Paketdateien `models/manifest.json` und `models/sources.json` bleiben unberührt. Es wird keine ready-Freigabe erzeugt und der bestehende Haupt-Viewer wird nicht ersetzt.


## 8. Eingebettete GLB-Provenienz – sechs direkt untersuchte Stichproben (06.12.2026)

Die nachstehenden Beobachtungen stammen aus dem JSON-Chunk der jeweiligen GLB-2.0-Datei. Der Binär-/Geometrie- und gegebenenfalls Draco-Payload wurde dabei **nicht** dekodiert. Die Aussagen gelten jeweils nur für die sechs ausdrücklich genannten Dateien.

| Asset | Git-Blob-SHA | Generator | Eingebettete Beobachtung |
|---|---|---|---|
| `models/adult_male/left_coxal.glb` | `6174d3c4ecab542eb42f4e592d0b3f787cc853c5` | Osteo3D Open3Dmodel extractor | `mirrored_from_right: true`; `license: CC BY-SA 4.0`; Quell- und Modifikationsfelder vorhanden |
| `models/adult_male/adult_female/left_coxal.glb` | `79ed296c924c479bf1ce39108480ab9766a5225e` | Khronos glTF Blender I/O v5.2.40 | `profileId: adult_female`, `adapted_from: adult_male`, visuelle Proportionsanpassung |
| `models/adult_male/adult_female/right_femur.glb` | `f4a1f25e909d85621e06f3934995d8c93adbc1c7` | Khronos glTF Blender I/O v5.2.40 | gleiche adult-female-/adult-male-Adaptationsmetadaten |
| `models/adult_male/adult_female/left_clavicle.glb` | `80891b4d38c16d7b09083fc9794d8f99aa192a95` | Khronos glTF Blender I/O v5.2.40 | gleiche adult-female-/adult-male-Adaptationsmetadaten |
| `models/adult_male/adult_female/baby.glb/c2.glb` | `3cc5c4f46654d18dec406474edf4c7f8a8473a2c` | Khronos glTF Blender I/O v5.2.40 | `profileId: neonate` und zugleich `adapted_from: adult_male`, visuelle Proportionsanpassung |
| `models/adult_male/adult_female/baby.glb/left_coxal.glb` | `17bc4705db52f1764a024d2ef6c11be0cc359904` | Khronos glTF Blender I/O v5.2.40 | `profileId: neonate` und zugleich `adapted_from: adult_male`, visuelle Proportionsanpassung |

### 8.1 Konsequenz für das weiblich benannte Profil

Drei voneinander verschiedene Stichproben (Hüftbein, Femur, Schlüsselbein) tragen dieselben relevanten Generator-/Node-Extras: Blender-Export, `profileId: adult_female`, `adapted_from: adult_male`, Version `blender-adaptation-1.0.0`, CC BY-SA 4.0 und den wörtlichen Hinweis, dass es eine visuelle Proportionsanpassung und kein validiertes Präparat oder morphometrisches Modell ist.

Damit ist die Adaptationsherkunft für diese drei Dateien belegt. Sie wird weiterhin **nicht** auf die übrigen 176 Dateien verallgemeinert. Das Profil bleibt `partial` und `not_independently_validated`.

### 8.2 Konsequenz für das baby.glb-Verzeichnis und neonate

Zwei untersuchte Dateien im Verzeichnis `baby.glb/` tragen zwar explizit `profileId: neonate`, beide tragen jedoch gleichzeitig `adapted_from: adult_male` sowie denselben Blender-Hinweis auf eine visuelle Proportionsanpassung und fehlende Validierung.

Der Dateipfad ist weiterhin eine Verzeichnisbezeichnung und kein einzelnes Ganzkörper-GLB. Die zwei Stichproben belegen ein eingebettetes Profil-Label, aber keine unabhängige neonatale Quelle, altersmedizinische Validierung oder vollständige Neugeborenenanatomie. Das Neonatenprofil bleibt deshalb `not_provided` / nicht freigegeben. Die restlichen 176 Dateien wurden in diesem Schritt nicht inhaltlich ausgelesen.

### 8.3 Männliche Quellmetadaten und Spiegelung

Die untersuchte männliche Datei `left_coxal.glb` benennt den Generator `Osteo3D Open3Dmodel extractor`, führt ein CC-BY-SA-4.0-Lizenzfeld und dokumentiert in Node-Extras `mirrored_from_right: true`. Der zugehörige Mesh-Node hat die Skalierung `[-1, 1, 1]`. Dies belegt die Spiegelungskennzeichnung für genau diese Datei und erklärt, warum eine linke/rechte Instanz nicht automatisch als unabhängige Quelle gelten kann.

Das GLB-Extra nennt `source_commit: e6570d72bc74f044439798e8503d02e91b87b1ea` und einen SHA-256-Metadatenwert. Der Katalog nennt als später geprüfte Upstream-Revision `e4d76fbb424d15e1364963528a082a78fa359161`. Diese beiden Revisionsangaben werden nicht gleichgesetzt; der Unterschied und der nicht unabhängig neu berechnete SHA-256-Wert bleiben als offene Quellenklärung markiert.

### 8.4 Reproduzierbarkeit

Der CI-Inventartest liest jetzt für die sechs oben genannten Stichproben den GLB-2.0-Header und JSON-Chunk direkt aus dem Checkout und prüft Git-Blob-SHA, Byte-Größe, Generator sowie die relevanten Node-Extras erneut. Dies ist ein reproduzierbarer Metadaten-Stichprobentest, kein vollständiger Inhaltstest aller 537 GLBs.

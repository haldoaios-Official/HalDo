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

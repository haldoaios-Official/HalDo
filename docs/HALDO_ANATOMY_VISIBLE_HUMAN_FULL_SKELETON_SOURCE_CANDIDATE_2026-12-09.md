# HalDo 3D Anatomie Pro Max – Visible Human Voll-Skelett: externer Quellenkandidat

**Prüfdatum:** 09.12.2026  
**Status:** Separater CT-Skelett-Kandidat dokumentiert; **keine Meshes importiert, registriert oder in ein HalDo-Profil gemischt**.  
**Ziel:** Unabhängige männliche und weibliche Knochenreferenzen für Skelettabdeckung und spätere Registrierung evaluieren, ohne die Herkunftsgrenzen von Human-Atlas/BodyParts3D/HRA aufzuheben.

## 1. Quelle und dauerhafte Referenzen

- Dataset: [BoneHub – Visible Human Full-Skeleton 3D Bone Models](https://huggingface.co/datasets/BoneHub/visible-human-3d-models)
- Dataset DOI: [10.57967/hf/10464](https://doi.org/10.57967/hf/10464)
- **Immutable repository HEAD pin checked 09.12.2026:** `9cdfccfc74a42ea657c2adf055513e6371239f49` (commit message “Document NURBS conversion settings”, 06.11.2026).
- **Mesh subtree data pin:** `53bd62452ae3fc34ba0fa6188517cd8ca9bf4a10` (commit “Clean up meshes with MeshFix-Rhino3D and update NURBS conversion for mesh2nurbs-rhino3d v2.0”, 28.10.2026). The later HEAD commit documents NURBS settings; the inspected mesh folder history shows the geometry-cleanup commit.
- Pinned dataset file tree: https://huggingface.co/datasets/BoneHub/visible-human-3d-models/tree/9cdfccfc74a42ea657c2adf055513e6371239f49/visible_human_3d_models/CT
- Dataset card: https://huggingface.co/datasets/BoneHub/visible-human-3d-models/blob/9cdfccfc74a42ea657c2adf055513e6371239f49/README.md
- Exposed specimen metadata: https://huggingface.co/datasets/BoneHub/visible-human-3d-models/resolve/9cdfccfc74a42ea657c2adf055513e6371239f49/visible_human_3d_models/CT/metadata.json
- Original source paper: Andreassen et al. (2023), *Three Dimensional Lower Extremity Musculoskeletal Geometry of the Visible Human Female and Male*, Scientific Data 10, 34. https://doi.org/10.1038/s41597-022-01905-2
- Repository licence: Creative Commons Attribution 4.0 International (CC BY 4.0).
- The dataset authors require attribution to both the 2023 source paper and the 2026 derivative dataset.

## 2. Dataset scope and genuine coverage

The 2026 dataset card describes:
- **142 individually labelled male bone models**;
- **143 individually labelled female bone models**;
- source data from aligned whole-body CT volumes of the two NLM Visible Human subjects;
- per-bone voxel segmentation labels, STL surface meshes, and NURBS CAD surfaces (IGES and STEP);
- total published repository size about 5.33 GB; the CT/Mesh subtree is listed at about 546 MB.

The file layout is:
`visible_human_3d_models/CT/Mesh/01_Male/<ANATOMY>/<BONE>.stl`  
`visible_human_3d_models/CT/Mesh/02_Female/<ANATOMY>/<BONE>.stl`

Anatomy folders include `SKULL`, `SPINAL_COLUMN`, `THORAX`, `UPPER_EXTREMITY_LEFT/RIGHT`, `LOWER_EXTREMITY_LEFT/RIGHT`, `HAND_LEFT/RIGHT` and `FOOT_LEFT/RIGHT`. Hand and foot are stored separately from the arm/leg folders for file organization.

### Representative file-inventory spot checks (male CT mesh tree)

The folder tree is grouped by anatomical region, so no single limb-folder listing is a complete extremity inventory. At the inspected revision, the public tree exposes these concrete examples:

| Folder | Spot-checked STL files | Published folder size | What this demonstrates |
|---|---|---:|---|
| `LOWER_EXTREMITY_LEFT` | `FEMUR_LEFT.stl`, `FIBULA_LEFT.stl`, `HIP_LEFT.stl`, `PATELLA_LEFT.stl`, `TIBIA_LEFT.stl` | 32.6 MB | Five named left lower-limb proximal/leg bone meshes; foot remains separate |
| `FOOT_LEFT` | 15 files including calcaneus, cuboid, three cuneiforms, metatarsals 1–5, navicular, talus and `PHALANGE_FOOT_1–5_LEFT.stl` | 9.61 MB | Five grouped digit labels are not individual proximal/middle/distal phalanges |
| `SPINAL_COLUMN` | `VERTEBRA_C1–C7`, `VERTEBRA_T1–T12`, `VERTEBRA_L1–L5`, plus `SACRUM.stl` | 43.7 MB | Individually named cervical/thoracic/lumbar vertebral meshes; sacrum/coccyx remain one grouped label |

The full CT subtree is listed at **5.33 GB**. The top-level male CT mesh folder is listed at about **242 MB**; the male `SPINAL_COLUMN` mesh folder is **43.7 MB**, the male `LOWER_EXTREMITY_LEFT` folder **32.6 MB**, and the male `FOOT_LEFT` folder **9.61 MB**. These are repository page size indicators, not independently verified downloaded-file sizes or integrity hashes.

The pinned source metadata JSON is **276 bytes** and contains only demographic/reference fields for the two subjects. It does not expose a voxel-to-world affine, STL unit declaration, axis convention, mesh-to-segmentation transform or anatomical landmark registration. The repository card lists 142 male and 143 female labels; the female has one extra label because she has a sixth lumbar vertebra (`VERTEBRA_L6`).

### First immutable file-path and remote-hash anchors

| Exact source path (male) | Listed file size | Remote SHA-256 shown on the Hugging Face file page | What is established |
|---|---:|---|---|
| `visible_human_3d_models/CT/Mesh/01_Male/SPINAL_COLUMN/VERTEBRA_C1.stl` | 948 kB | `0f55b03c2a9159fd4807b7cdd84bc4e74df93fce3f8d15c94843990dc6c8cae5` | File exists as a distinct C1 mesh in the spinal-column folder |
| `visible_human_3d_models/CT/Mesh/01_Male/LOWER_EXTREMITY_LEFT/FEMUR_LEFT.stl` | 10.9 MB | `b20aaef389d7548e17646ce91416bc8537d51bd6b7da22dda2fc77175f073902` | File exists as a distinct left femur mesh in the lower-extremity folder |

These SHA-256 values are copied from the repository's Xet file-page metadata (mesh folder history shows commit `53bd624…`); they have **not** yet been independently recomputed from downloaded local bytes by HalDo. Treat them as upstream reference hashes, not as a completed HalDo integrity test.

The male spinal-column folder spot-check lists `VERTEBRA_C1–C7`, `VERTEBRA_T1–T12`, `VERTEBRA_L1–L5` and `SACRUM.stl`: 24 separately named vertebrae plus one grouped sacrum/coccyx file. The male left foot folder lists 15 meshes: calcaneus, cuboid, three cuneiforms, metatarsals 1–5, navicular, talus and five grouped digit phalanx files. The male left lower-extremity folder lists five meshes (femur, fibula, hip, patella and tibia); the separate left-foot folder must be added to build the full left lower limb. These are path-level inventory spot checks, not a complete 142/143 file-manifest audit.

This source is a potentially useful **separate full-skeleton reference**, particularly for checking individually labelled vertebrae, ribs, carpals, metacarpals, tarsals and metatarsals against existing HalDo bone collections. It is not a soft-tissue or complete joint model.

## 3. Specimen metadata

The accessible `CT/metadata.json` contains demographic/reference fields only:

| Subject | Sex | Age | Height | Weight | BMI |
|---|---|---:|---:|---:|---:|
| `01_Male` | Male | 39 | 1.80 m | 90 kg | 27.8 |
| `02_Female` | Female | 59 | 1.57 m | 88 kg | 35.7 |

This metadata file does **not** by itself define mesh units, coordinate axes, voxel-to-world affine, STL transforms, anatomical landmarks or a registration matrix.

## 4. Segmentation and mesh-processing provenance

According to the dataset card and mesh README:
- The source is aligned whole-body CT data obtained via the University of Denver's redistribution of the NLM Visible Human CT release.
- The CT volumes were loaded in 3D Slicer and converted to NIfTI.
- Segmentation was performed by two trained human annotators using the nnInteractive promptable segmentation framework through the SlicerNNInteractive extension. The authors describe this as model-assisted and human-verified, not fully automatic.
- Surface meshes were exported from the segmentations in 3D Slicer with smoothing factor 0.5.
- MeshFix-Rhino3D was used to remove isolated islands and inner shells. The cleanup retains only the largest connected piece in each STL.
- NURBS IGES/STEP files were generated from the cleaned STL meshes using Rhino 8 and Mesh2NURBS-Rhino3D v2.0.

**Consequence for HalDo:** the cleaned STL may omit detached mesh islands that could represent disconnected bone fragments or segmentation artefacts. Preserve the source segmentation labels and, where needed, compare them to the cleaned surface rather than assuming the cleaned STL is a lossless representation of every labelled voxel.

## 5. Explicit known limitations – do not call this a complete skeleton

The dataset card explicitly lists:
- **Elbow:** the source CT acquisition is incomplete at the elbow level; distal humerus and proximal radius/ulna are truncated/incomplete, so the elbow joint cannot be fully reconstructed.
- **Phalanges:** proximal/middle/distal phalanges are not individually segmented; each finger/toe uses one combined label.
- **Skull:** cranium and maxilla are combined; mandible is separate.
- **Sacrum/coccyx:** coccyx is included in the sacrum label, not separate.
- **Sternum:** manubrium/body/xiphoid are one label.
- **Hyoid:** not included.
- **Sesamoids:** patella is included, but other sesamoids are not segmented.
- **Costal cartilage:** not included; only bone is segmented, so ribs do not geometrically connect to sternum through costal cartilage.
- **Regional grouping:** hands and feet are stored separately from their corresponding upper/lower extremity folders; a full extremity inventory must join the corresponding folders.
- **Annotator variability:** segmentation is based on annotator judgement; no inter-rater reliability figures are supplied.

It also contains no muscle, tendon, ligament, articular cartilage, meniscus, fascia, skin, vessel, nerve or organ mesh. The README says future soft-tissue segmentations may be added from other modalities; no such assets are currently included in this repository snapshot.

## 6. Coordinate, identity and version gates before HalDo import

1. **Pin an immutable dataset revision.** Current metadata/doc references are pinned to full HEAD `9cdfccfc74a42ea657c2adf055513e6371239f49`; the inspected mesh subtree's last geometry/cleanup update is `53bd62452ae3fc34ba0fa6188517cd8ca9bf4a10`. Re-fetch the file tree by these immutable SHAs before any download/import and preserve per-file hashes.
2. **Enumerate every bone file.** Build a machine-readable list of all 142 male and 143 female STL paths and matching segmentation label IDs. The three spot-checked male folders above are not a full inventory; verify exact counts against the pinned tree and card.
3. **Resolve units and coordinate systems.** Inspect the aligned CT NIfTI affine, voxel spacing, orientation codes, segmentation geometry, STL coordinate scale/axes and any offsets. The 276-byte demographics JSON is not a coordinate manifest.
4. **Validate representative bones.** Start with skull, vertebrae, ribs, pelvis, femur, tibia, fibula, patella, humerus, radius/ulna, hand and foot. Record vertex/triangle counts, bounds, connected components, watertightness and degenerate faces.
5. **Compare source forms.** For selected bones, compare STL bounds/surfaces to the segmentation labelmaps and NURBS exports. Quantify any mesh-cleanup differences.
6. **Register as a distinct source edition.** Compare anatomical landmarks with existing male/female HalDo sources. Keep transforms separate and reproducible; do not infer alignment from a similar body height or visual overlay.
7. **Preserve limitations in the viewer.** Missing elbow details, grouped phalanges, absent hyoid, non-segmented sesamoids and costal cartilages must be visibly labelled. Do not invent missing bones or joint components.
8. **Run Chromium proof only after registration.** Test source IDs, selection, isolation, layer restoration, and coexistence with the intended body profile.
9. **Attribution and release review.** Preserve CC BY 4.0 attribution to both Alavi & Asseln (2026) and Andreassen et al. (2023), and document HalDo modifications.

## 7. Decision

**Candidate accepted for source-manifest and coordinate investigation only. Not accepted for integration yet.**

This dataset can potentially improve independently labelled male/female bone coverage, but it does not replace the current soft-tissue source or resolve cartilage/ligament gaps. It has documented acquisition/segmentation limitations, and no registration with HalDo's current Human-Atlas, BodyParts3D, HRA or 179 local GLB source frames has been demonstrated. Keep the candidate separate until its complete file inventory, full source revision, coordinate metadata and representative meshes are verified.

**Ein HalDo. Ein Körper. Echte Geometrie. Saubere Koordinaten. Nachweis vor Freigabe.**

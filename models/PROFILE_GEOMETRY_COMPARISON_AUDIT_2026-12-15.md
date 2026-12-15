# HalDo Anatomy cross-profile geometry comparison — 2026-12-15

**Repository:** haldoaios-Official/HalDo  
**Audited branch:** fix/anatomy-179-female-provenance-sync-20261215  
**Audited commit:** 533977c40db3b4a1e5bbe6a64a9d0c3e13a48d76  
**Workflow:** [Audit HalDo Anatomy GLB Assets — run 49644947837](https://github.com/haldoaios-Official/HalDo/actions/runs/49644947837)  
**Artifact:** haldo-anatomy-glb-audit (artifact ID 16927289950)

## 1. Scope and method

This report records a read-only comparison of the separately stored adult-male, female-named and baby-directory GLB bone assets.

The workflow structurally checked all 537 repository GLB files. The geometry audit decoded all 536 GLB files below models/ and reported zero decode errors. The separate root-level female-base-mesh-base_female.glb rigged-body reference is included in the 537-file structural inventory, but not in the 536-file static-bone geometry comparison.

For each matched filename, the audit compared:

- local POSITION vertex point clouds after sorting coordinates and rounding to 1e-6 m;
- local triangle surface signatures formed from the three POSITION coordinates of each triangle, independently of vertex order and winding;
- vertex and triangle counts;
- world-space vertex point clouds after composing every active default-scene glTF parent/child matrix;
- world-space bounds and per-mesh-node world transforms, including determinant, scale and translation.

This is a geometry-provenance comparison. It does not infer a sex, age, specimen identity, clinical correctness or anatomical registration from a file name or transform.

## 2. Exhaustive comparison counts

| Comparison | Local vertex point cloud equal | Local triangle surface signature equal | World geometry equal after stored transforms |
|---|---:|---:|---:|
| Adult male vs female-named folder | 179/179 | 179/179 | 59/179 |
| Adult male vs baby directory | 178/178 | 178/178 | 0/178 |
| **Total matched comparisons** | **357/357** | **357/357** | **59/357** |

All 357 same-name comparisons also had matching decoded vertex counts and triangle counts.

### Adult-female-named folder

Every one of the 179 female-named files has the same local POSITION point cloud and triangle surface signature as its same-named adult-male file at the audit's 1e-6 m coordinate quantization.

After the full stored node hierarchy is applied:

- 59/179 world-space vertex sets remain identical to the adult-male counterpart.
- 120/179 world-space vertex sets differ because of stored node transformations.
- The compared female-named transforms include axis-wise proportional scales. Examples include left_coxal at [1.18, 1.08, 0.96] and left_clavicle at [0.92, 0.96, 1.0].

The geometry payloads therefore do not establish independently modeled female bone surfaces. The measurable differences are in the stored transforms applied to the male-matching local geometry.

### Baby-named directory

Every one of the 178 baby-directory files has the same local POSITION point cloud and triangle surface signature as its same-named adult-male file at the same coordinate quantization.

After the full stored node hierarchy is applied:

- 0/178 world-space vertex sets are identical to the adult-male counterpart.
- 178/178 world-space vertex sets differ because of stored node transformations.
- Many stored transforms use scales around 0.62, with additional region-specific axis scales. The path baby.glb is a directory; it is not one complete baby-body GLB.

The result is consistent with adult-male-derived bone geometry scaled through node transforms. It is not evidence of independently modeled or age-validated neonatal/infant bone morphology.

## 3. Transform and source-frame cautions

The world-space calculation includes the complete active glTF node ancestry. For the matched female-named and baby-directory assets, the audit found axis-aligned scale transforms and no off-diagonal rotation terms in the audited mesh-node world matrices. One skull file in each compared profile also carries a nonzero translation:

- translation [-0.219447, 0.103309, -0.004891];
- female-named skull Z scale 0.98;
- baby-directory skull Z scale 1.3132.

**This does not register the skull anatomically.** The adult-male skull.glb remains local-unregistered in the canonical skeleton catalogue. A same-name comparison and a stored translation are not landmark correspondences, a reviewed rigid transform, or anatomical approval. The skull must remain isolated until real landmarks, source frames and independent review are available.

The separate rigged female body female-base-mesh-base_female.glb was not merged into these comparisons and remains unregistered to the individual bone files.

## 4. Release interpretation

The evidence requires these boundaries to remain in the HalDo profile catalogue:

- adult_female: partial, bones_only, not_independently_validated. The 179 female-named GLBs are visual adaptations of the adult-male local geometry, not an independently modeled/validated female bone specimen.
- infant and neonate: not_provided. The 178 files below baby.glb/ are not a complete baby body, and their local geometry matches same-named adult-male assets.
- The separate female rig is not automatically registered to the bone parts.
- No anatomical landmark fit, joint articulation review, independent female morphometry, pediatric age validation, clinical validation, or qualified anatomical sign-off is established by this audit.

The 179-file embedded-metadata audit is documented separately in models/PROFILE_PROVENANCE_AUDIT_2026-12-15.md. Its per-file CC BY-SA 4.0 values remain metadata claims, not independent legal clearance.

**Conclusion:** local vertex geometry and triangle surface signatures are identical across all 357 same-name adult-male-to-female-named/baby comparisons. Profile differences observed in world geometry come from stored glTF node transforms. These assets must not be presented as independent female or pediatric anatomy. Keep the release status partial and fail closed.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

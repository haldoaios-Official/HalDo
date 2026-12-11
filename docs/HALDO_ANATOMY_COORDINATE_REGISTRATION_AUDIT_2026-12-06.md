# HalDo Anatomy coordinate-space coexistence audit — 2026-12-06

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


## Status

**Two source pipelines are technically loadable in their own viewers. A shared anatomical coordinate registration between them is NOT established. No cross-source transform is approved.**

This audit records the code and CI evidence for PR #99. The latest verified code head is `d60e2861751f48d5962b128622050d90173c5d63` against base `68b52bf6d28190fb8d7da317d83b81019a4c9315`; PR #99 remains open, Draft and unmerged. The 08.12.2026 Human-Atlas source manifest workflow [#143 / run 47981423241](https://github.com/haldoaios-Official/HalDo/actions/runs/47981423241) and HalDo App Inventory / A–Z workflow [#788 / run 47981423191](https://github.com/haldoaios-Official/HalDo/actions/runs/47981423191) completed successfully against this code head. The Human-Atlas workflow completed all 12 steps successfully; the A–Z workflow completed with no failing steps and the push-only GitHub Pages deployment smoke test skipped for this pull request. This is a technical source review, not an anatomical or clinical certification.

## 1. Source A — assembled 179-GLB bone reference

The current `models/skeleton-catalog.json` declares:

- profile: `adult_male_bone_reference`, status `partial`;
- coordinate frame: shared source-body coordinates, with a specific instruction not to center or scale individual bones;
- unit: metres (m) under Khronos glTF 2.0 §3.4 for all 179 individually Git-Blob-pinned GLB 2.0 assets; the format-unit evidence does not independently calibrate anatomical size;
- registration: a common source-space arrangement is recorded, while anatomical articulation still requires review.

The catalog pins the source to Open3Dmodel's `overview-skeleton.glb` in `yamz8/human-body-simulator`, reviewed at commit `e4d76fbb424d15e1364963528a082a78fa359161`. The HalDo inventory is a separated derivative: source meshes are split into individual Bone_ID GLBs, while source coordinates and per-file transforms are retained; left-side instances are represented as separate assets in the HalDo catalog.

The 179-part browser test confirms that all 179 local GLBs are loaded into the visible WebGL skeleton, that per-bone source transforms are retained, and that search, selection, isolation, show-all, region visibility and camera reset work. The catalog contains nine regions (skull, spine, thorax, shoulder, arm, hand, pelvis, leg and foot).

**Runtime detail:** `skeleton-atlas.js` loads each catalog GLB and adds its loaded scene to a region group. The assembly root is not assigned the global scale/translation from the upstream Body Atlas project. Its `fitCamera()` measures the assembly bounds and moves the camera/controls only. Thus the current HalDo skeleton viewer preserves the stored per-file transforms but does not apply the separate upstream body-skin registration described below.

This proves a technical assembly in the stored source coordinate arrangement. It does **not** prove that every joint articulates correctly, that every bone is present, or that the source has an independently calibrated anatomical scale, formally audited axes, handedness and origin.

The earlier read-only `models/GLB_SOURCE_SPACE_AUDIT_2026-12-05.md` records a further boundary: sampled skull GLBs use a separate local source space from torso/spine bones; the C1 and mandible samples are already near the body-space Y range around 1.5, while sampled skull bounds are near Y 0–0.253. A skull must therefore not be placed by simply matching bounding-box centres. Foramen-magnum and occipital-condyle landmarks, paired with corresponding atlas/vertebral landmarks, are candidates; actual mesh coordinates still require extraction or reviewed annotation.

### 1.1 Upstream alignment code exists — but it is a different registration target

At the pinned upstream commit, `src/anatomy/SkeletonAsset.js` loads the same `overview-skeleton.glb`, records its initial world bounds, builds the bone group and mirrored left-side structures, then applies one global transform to the skeleton root using `detailedSkeletonTransform(initialBox)`.

The upstream `src/anatomy/alignment.js` defines that transform against measured BodyParts3D **version 3.0 skin** bounds:

- skin bounds: min `(-1.33905, -3.534865, -0.187946)`, max `(1.33396, 3.183290, 0.971386)`;
- target height: approximately `6.718155` source/runtime units;
- target floor: Y = `-3.48`;
- target depth reference: Z = `0.4`;
- the skin/organ package gets a Y translation of `+0.054865`, while the skeleton root gets a uniform scale derived from its measured height and a root translation to the target bounds.

The upstream alignment test uses a skeleton-bounds fixture with Y min `-0.89` and max `0.835` (height `1.725`) and asserts the resulting scale from `6.718155 / 1.725`. This is a concrete, source-controlled **application-specific fit to that project's BodyParts3D v3 skin reference**. It is not a universal source coordinate declaration, not a landmark-reviewed transform between the current HalDo 179-part package and Human-Atlas v4/HRA, and not a transform currently applied by HalDo's 179-part viewer.

Do not copy this v3 skin fit into HalDo's Human-Atlas v4 pipeline. The datasets, preprocessing and rest-stage contracts differ; any reuse would require a new version-pinned audit and actual mesh/landmark checks.

## 2. Source B — Human-Atlas packed geometry

The pinned Human-Atlas revision is `slorksmo/Human-Atlas@5bb5713aab18d7fe9380c3339eb09f173491ea06`. Its source attribution and conversion scripts document the coordinate preparation of the packed assets:

- **Male BodyParts3D 4.0:** original positions are converted from millimetres/Z-up to metres/Y-up by the exact pinned converter expression `[x_mm * 0.001, z_mm * 0.001 + 0.0781112, -y_mm * 0.001 - 0.1]`. The packed positions already include this axis/unit conversion and the fixed Y/Z placement offsets; the HalDo adapter must not repeat them.
- **Female Human Reference Atlas v1.10:** source coordinates are already metres/Y-up. The pinned converter composes each glTF node's world transform into the vertices, computes full-assembly bounds, then applies the single stage shift `[-(lowX + highX)/2, -lowY, -(lowZ + highZ)/2]` before packing. The node transforms and this assembly shift are already baked into the packed positions.
- **Female donor-muscle group:** 76 lower-limb muscles from a second female donor are converted from millimetres to metres. The pinned upstream script searches the 24 proper axis-permutation rotations (determinant +1), chooses one from the centres of twelve shared bones, then fits each muscle group against shared hip/femur/patella/tibia/fibula anchors using a uniform scale and translation. Upstream attribution reports scales 0.98–1.01, common-bone residuals of 17–36 mm, and additional anatomical placement checks. These are upstream processing records, not independent HalDo measurements.
- **Female borrowed-bone group:** 180 male-derived bones are used where the female reference lacks skull, ribs, shoulder/arm or foot bones. The upstream converter fits regions against structures both bodies model and applies limb posture corrections; these remain separately labelled and provenance-tagged. They are not an independent complete female skeleton.

The pinned source manifests contain a male BodyParts3D 4.0 edition (2,234 parts, 15 chunks) and a female HRA edition (1,220 parts, 15 chunks). The female taxonomy keeps groups such as `borrowed`, `donor-muscle` and `pregnancy` separate.

The HalDo adapter reads these already-prepared XYZ positions into `Float32Array`, validates finite values and declared source bounds, and passes the positions directly to Three.js `BufferGeometry`. It does not itself apply another axis/unit conversion or a transformation to the 179-GLB coordinate frame. The staged isolated male C1 package now records a machine-readable `coordinateFrame` contract: prepared metres/+Y, original millimetres/+Z, the exact row-major affine source-to-prepared matrix, pinned source revision and converter expression. `handedness` remains explicitly `not-independently-verified`; the metadata does not claim a cross-source registration. The full upstream male/female manifests remain source manifests and are validated without injecting this C1 package's frame declaration into them.

The staged C1 fixture `FJ3176 / FMA12519` has the following BodyParts3D 4.0 bounds:

- X: `-0.0413646 … 0.0402307`
- Y: `1.5403212 … 1.5595412`
- Z: `-0.0594042 … -0.0123558`

The previous GLB source-space audit records the corresponding sampled C1 Y interval approximately `1.533 … 1.552`. Those Y intervals overlap by about 11.7 mm. This is a useful **candidate diagnostic lead only**. One overlapping axis-aligned interval does not establish a common origin, scale, handedness, full 3D correspondence, correct orientation, or anatomical landmark alignment. No registration matrix is inferred from it.

### 2.1 Viewer behaviour is not cross-source registration

When a selected Human-Atlas system is shown, `haldo-anatomy.js` builds one parent group from the decoded parts and calls `fitModel(group)`. That function changes the selected group with a uniform scale and translation so the chosen system fills the current viewer. It preserves relative positions within that selected group, but it is a display-fit transform, not a validated transform into the 179-GLB frame.

The single-model viewer replaces its current object when another GLB or Human-Atlas system is loaded. It does not currently overlay the Human-Atlas group and the assembled 179-GLB skeleton in one common scene. Consequently, successful rendering of both sources in separate viewer routes is **not** evidence that their coordinate frames coincide.


### 2.2 HalDo prepared-frame metadata (staged C1 package)

The isolated `HalDo/apps/anatomy/models/human-atlas/atlas.json` now carries `coordinateFrame` schema `haldo-coordinate-frame/v1` with status `source-prepared-not-cross-registered`. Its row-major, column-vector matrix is:

```text
[0.001, 0,     0,      0]
[0,     0,     0.001,  0.0781112]
[0,    -0.001, 0,     -0.1]
[0,     0,     0,      1]
```

This records the already-applied BodyParts3D conversion only. `transformApplied: true` prevents a second conversion; `registrationTarget: null` and the required status prevent the metadata from being mistaken for a transform to the 179-GLB skeleton. The adapter validates the schema, axes, units, all 16 matrix entries against the pinned BodyParts3D 4.0 conversion, the exact source revision and the exact converter expression. Tests reject a mathematically affine but source-inconsistent matrix, a mismatched revision or converter, a malformed matrix, and a status that claims `registered-to-179-glb`. The handedness declaration remains unverified. This is a staged C1 package contract, not a new measurement of anatomical landmarks and not proof of a shared coordinate frame.
## 3. What the current PR #99 CI proves — 08.12.2026

The latest PR #99 verified code head is `d60e2861751f48d5962b128622050d90173c5d63` (base `main` at `68b52bf6d28190fb8d7da317d83b81019a4c9315`; PR remains open, Draft and unmerged). Both required workflows completed successfully against this code head:

- [Human-Atlas source manifest contract run #143 / 47981423241](https://github.com/haldoaios-Official/HalDo/actions/runs/47981423241)
- [HalDo App Inventory / A–Z contract run #788 / 47981423191](https://github.com/haldoaios-Official/HalDo/actions/runs/47981423191)

The Human-Atlas job completed 12/12 steps. The A–Z job completed with no failing steps; the push-only GitHub Pages deployment smoke test was skipped on this PR and remains a post-publication check.

The source-manifest contract reports:

- male manifest: 2,234 parts, 3,432 concepts, 15 chunks;
- female manifest: 1,220 parts, 1,439 concepts, 15 chunks;
- all 3,454 source mesh parts decoded: 3,202,918 vertices and 5,053,756 triangles;
- all decoded parts checked for finite positions, valid indices and containment within their declared source bounds;
- maximum observed bounds overshoot: approximately 0.00000005946 source units, within the adapter's 0.0001 bounds-check tolerance;
- all 30 raw chunks and 30 gzip chunks audited; every gzip chunk expands byte-for-byte to its corresponding raw chunk, with SHA-256 digests checked.

The current Chromium Anatomy regression reports **27/27 checks passed** and verifies:

- canonical launcher access to the assembled skeleton viewer and reachability of the separate single-model viewer;
- real C1 structure `FJ3176 / FMA12519` loaded through the existing Three.js viewer;
- all 15 male source systems and all 18 female reference/provenance groups independently loadable with pinned manifest counts and SHA-256 verification;
- male skeletal system: 296 structures / 9 verified chunks; female skeletal: 65 structures / 2 chunks; donor-muscle: 76 structures / 2 chunks; borrowed bones: 180 structures / 1 chunk;
- source-ID search, selection, isolation and restoration; FMA concept membership and loaded-system reporting;
- browser-tested source concepts: heart (83 meshes), both lungs (280 unique meshes), stomach/small/large intestine (64 unique meshes, shared part `FJ2599` deduplicated), brain (283), liver (60) and kidney (50); the concept checks include provenance, SHA-256 verification and interaction checks;
- female pregnancy reference group loading; switching local GLBs; visible rejection of an invalid GLB and recovery with a valid model; no uncaught page errors.

The A–Z workflow also passed the assembled skeleton browser: **179/179 local GLB parts loaded** with source-space transforms retained, plus search, selection, isolation, region visibility and camera reset.

The same assembled-skeleton browser regression also exercises the skull-to-C1 landmark editor: it captures real Three.js Raycaster surface hits on the isolated `skull.glb` source and the `c1_atlas.glb` target in their respective coordinate frames, exports and re-imports the JSON, rejects tampered unit metadata and malformed surface-hit semantics, and confirms that raw hits remain separate from solver landmark coordinates. This is a verified annotation-workflow capability, not a set of anatomically identified landmark centres; all solver coordinates remain empty until independently derived and reviewed. Its other independent browser checks include System Center (10/10), Jarvis (9/9), AI Memory (10/10) and Foto-Galerie Pro (10/10). The registry contract reports 91 unique registered apps; this is not app-by-app acceptance of all 91 apps.

The same A–Z run confirms the registry and launcher contracts: 91 registered apps, 26 categories, 134/134 configured references, 91/91 visible placements and zero registry apps without a category. A separate release-evidence gate remains intentionally conservative: 0 apps fully accepted, 3 partially browser-tested and 88 awaiting app-specific acceptance; 43 unresolved planned/orphan raw references are not displayed. Passing the registry contract therefore does not mean all 91 apps are functionally complete.

The regional geometry audit now handles regular accessors, sparse accessors and `KHR_draco_mesh_compression` with a real Draco decoder. It successfully decodes and validates the actual triangle geometry in all 20 exact catalog-pinned GLBs listed by the pelvis/hip, shoulder-girdle and lower-extremity plan. The check verifies non-empty decoded geometry, finite vertex positions, valid triangle indices and agreement with per-primitive accessor bounds (using a quantization-aware tolerance for Draco data). This is mesh-integrity evidence only: it does not identify a clinical landmark or infer a joint centre.

The same test pins all 20 asset paths, byte lengths and Git blob SHAs against the skeleton catalog and verifies that all 36 candidate landmarks remain `coordinate: null`, with no measurement method, mesh annotation or reviewer. The plan status stays `annotation_pending_no_coordinates_or_registration`, `applicationAllowed` remains false and no transform is solved or applied. Manual mesh annotation and independent anatomical review are still required.

The expanded unit contract verifies all 179 GLB files in `models/skeleton-catalog.json` individually: container version 2, first JSON chunk, `asset.version: 2.0`, declared byte length, complete chunk layout and exact catalogue Git blob SHA-1. Under glTF 2.0 §3.4, the linear coordinate unit is metres (m) for these exact 179 files. The catalogue records the format-unit statement and its Khronos specification reference; the regional plan pins the updated catalogue blob and carries the same statement into raw-observation exports. This does not independently calibrate anatomical size, prove a common coordinate origin or orientation, or validate the anatomical meaning of any surface hit.

The male nervous-system manifest count is 139 parts. The current browser run confirms that the complete male nervous system loads with SHA-256 verification; the separate 139 count comes from the pinned manifest contract, not from an independent claim that all 139 structures have been individually reviewed anatomically.

The 0.0001 tolerance above is a binary bounds-containment tolerance; it is **not** an anatomical registration tolerance. This evidence proves pinned-source integrity, mesh decoding, selected-system loading and the stated browser interactions. It does not prove a unified coordinate frame, clinical completeness, or a full-body anatomical certification. The GitHub Pages live deployment smoke test is not established by these PR workflow results; the workflow's live smoke step is push-only and was not executed for this PR.

### 3.1 Earlier strict coordinate-contract regression — 06.12.2026 (historical)

On PR #84 head `c1a2514522cd30d97688c73bf9790854cc01a35b`, both required workflows completed successfully:

- [Human-Atlas source manifest contract #47655842559](https://github.com/haldoaios-Official/HalDo/actions/runs/47655842559): adapter syntax, both complete pinned source manifests, and SHA-256 plus raw/gzip byte-equivalence for all 30 source chunks passed.
- [HalDo inventory, Anatomy and browser regression #47655842567](https://github.com/haldoaios-Official/HalDo/actions/runs/47655842567): all 25 workflow steps passed, including registry/A–Z contracts, fail-closed acceptance evidence, source-backed plan triage, System Center Chromium, Human-Atlas real-source mesh adapter, 179-part catalog, Anatomy launcher/GLB integration, 179-part skeleton browser, Jarvis and AI Memory regressions.

The coordinate-frame tests additionally require the complete 16-value matrix, exact converter expression and exact pinned source revision. They reject altered-but-affine matrices and verify that the validated frame metadata survives decoded part data and Three.js geometry creation. These are source-contract and integration checks; they do not establish a transform to the 179-GLB source frame, nor do they complete the anatomy product acceptance.

## 4. What is still unknown or unproven

1. A consolidated source-coordinate provenance record for the 179-GLB package is still incomplete. The physical linear unit is now established by GLB 2.0 format evidence for all 179 exact Git-Blob-pinned catalogue files. Still missing are a fully audited source axis convention, handedness, origin, original hierarchy-to-export transform history and anatomical size calibration independent of the file-format convention.
2. A verified relationship between the 179-GLB source-body frame and the already-prepared BodyParts3D 4.0/HRA stage-rested frames. The upstream BodyParts3D v3 skin fit is not a replacement for this check. The isolated HalDo C1 package now records the BodyParts3D v4 axis/offset expression and source revision; the HRA stage shift and the 179-GLB source frame still require their own independently pinned metadata and audit.
3. Landmark identities that are anatomically homologous across the two current HalDo source packages, with XYZ coordinates measured on actual source meshes and their provenance.
4. A reviewed transformation and its residual/error report. No matrix, scale factor, translation, or reflection between the two current packages is inferred or supplied by this audit.
5. Joint-surface contact and regional articulation after registration, including the head-to-trunk connection.
6. A browser test that overlays both sources in the same scene using an approved matrix.
7. Full system and age-profile coverage, mobile/performance acceptance and expert anatomical review.

## 5. Required next registration protocol

1. Pin and extract the original `overview-skeleton.glb` hierarchy and exact 179-part derivatives; determine exactly which source node/local/world transforms were baked into each exported GLB.
2. Record coordinate metadata for each source independently: axis directions, handedness, origin and all global/per-region transforms. Treat metres as the glTF 2.0 format unit only for the 179 exact audited catalogue assets; separately establish anatomical calibration and provenance. For Human-Atlas, preserve the exact BodyParts3D v4 conversion formula `[x*0.001, z*0.001+0.0781112, -y*0.001-0.1]`, the HRA assembly shift derived from the full transformed bounds, and the distinct donor-muscle/borrowed-bone fitting operations.
3. Do not reuse the upstream BodyParts3D v3 skin alignment transform as a v4/HRA registration. Treat it as a reference implementation only; compare source versions, hashes, bounds and actual geometry first.
4. Select a small, unambiguous anatomical landmark set shared by both current source packages. For head-to-trunk registration, the foramen-magnum centre and bilateral occipital-condyle centres can be investigated alongside corresponding atlas superior articular facets. These are candidates, not yet measured points.
5. Extract or annotate actual XYZ coordinates on both source meshes. Record source revision/hash, mesh/part ID, landmark definition, annotator and uncertainty for every point.
6. Only after unit and correspondence checks, solve the transform appropriate to the evidence (rigid rotation + translation if units/scales agree; otherwise investigate the scale discrepancy separately and justify it). Report the full matrix, determinant, point residuals, orientation checks and out-of-sample landmark errors. Do not use per-bone scaling or reflection to force a fit.
7. Define acceptance tolerances from landmark extraction/review uncertainty before accepting a matrix. Do not reuse binary bounds tolerance as an anatomical threshold.
8. Store each accepted transform beside source identifiers and a test fixture. Add a browser regression that overlays the actual source meshes and asserts the recorded landmarks and residuals.

**Release rule:** until source frames, landmarks and transformation are independently evidenced, keep the 179-GLB skeleton and Human-Atlas systems separate. Do not display them as one anatomically registered body and do not describe the anatomy as complete.

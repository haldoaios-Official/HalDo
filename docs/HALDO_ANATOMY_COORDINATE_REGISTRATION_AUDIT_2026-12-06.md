# HalDo Anatomy coordinate-space coexistence audit — 2026-12-06

## Status

**Two source pipelines are technically loadable in their own viewers. A shared anatomical coordinate registration between them is NOT established. No cross-source transform is approved.**

This audit records the code and CI evidence on integration commit `42d05fcc421970e446341bde8d92e75e72d2fede`. It is a technical source review, not an anatomical or clinical certification.

## 1. Source A — assembled 179-GLB bone reference

The current `models/skeleton-catalog.json` declares:

- profile: `adult_male_bone_reference`, status `partial`;
- coordinate frame: shared source-body coordinates, with a specific instruction not to center or scale individual bones;
- unit: source units with meter-like accessor bounds, but no formally verified unit declaration;
- registration: a common source-space arrangement is recorded, while anatomical articulation still requires review.

The 179-part browser test confirms that all 179 local GLBs are listed and loaded into the visible WebGL skeleton, that per-bone source transforms are retained, and that search, selection, isolation, show-all, region visibility and camera reset work. The catalog contains nine regions (skull, spine, thorax, shoulder, arm, hand, pelvis, leg and foot).

This proves a technical assembly in the source coordinate arrangement. It does **not** prove that every joint articulates correctly, that every bone is present, or that the source unit has been formally established.

The earlier read-only `models/GLB_SOURCE_SPACE_AUDIT_2026-12-05.md` records an additional important boundary: the sampled skull GLBs use a separate local source space from the torso/spine; the C1 and mandible samples are already near the body-space Y range around 1.5, while the sampled skull bounds are near Y 0–0.253. A skull must therefore not be placed by simply matching bounding-box centres. Foramen-magnum and occipital-condyle landmarks, paired with corresponding atlas/vertebral landmarks, are candidate constraints; their actual mesh coordinates still require extraction or reviewed annotation.

## 2. Source B — Human-Atlas packed geometry

The pinned Human-Atlas editions are separate source packages:

- male BodyParts3D 4.0 manifest: 2,234 parts, 15 chunks;
- female Human Reference Atlas manifest: 1,220 parts, 15 chunks;
- the female taxonomy retains separate provenance groups such as `borrowed` and `donor-muscle`.

The HalDo adapter reads source XYZ positions into `Float32Array`, validates finite values and manifest bounds, and passes those positions directly to the injected Three.js `BufferGeometry`. It does not currently implement a GLB-to-Human-Atlas axis conversion, unit conversion, origin conversion, or cross-source registration matrix. The staged one-part C1 fixture has min/max XYZ bounds and original source offsets, but does not declare a HalDo coordinate-frame ID, formal physical unit, or transform matrix.

When a selected Human-Atlas system is shown, `haldo-anatomy.js` creates one parent group and the viewer's `fitModel(group)` applies a uniform display scale and translation to that group to frame it in the camera. This preserves relative positions inside the loaded group. It is a camera-fitting operation, not a scientifically validated transform into the 179-GLB skeleton frame. The single-model viewer replaces its current model; it does not currently overlay that Human-Atlas group and the assembled 179-GLB skeleton together.

Therefore, the fact that both sources render successfully in their respective HalDo viewers is **not** evidence that their coordinate frames coincide.

## 3. What the current CI actually proves

The two successful Actions runs on PR #84 head `42d05fcc421970e446341bde8d92e75e72d2fede` are:

- [Human-Atlas source manifest contract #47596183986](https://github.com/haldoaios-Official/HalDo/actions/runs/47596183986)
- [HalDo inventory, Anatomy and browser regression #47596183996](https://github.com/haldoaios-Official/HalDo/actions/runs/47596183996)

The source-manifest contract run reports:

- all 3,454 source mesh parts decoded: 3,202,918 vertices and 5,053,756 triangles;
- all decoded parts checked for finite positions, valid indices and containment within their declared source bounds;
- maximum observed bounds overshoot: approximately 0.00000005946 source units, within the adapter's 0.0001 bounds-check tolerance;
- 30 raw chunks (118,300,992 bytes) and 30 gzip chunks (70,039,911 bytes) audited;
- every gzip chunk expands byte-for-byte to its corresponding raw chunk, with SHA-256 digests computed and recorded.

The browser regression run reports:

- Anatomy integration: **14/14 checks passed**;
- real C1 structure `FJ3176 / FMA12519`: 1,114 vertices and 1,514 triangles;
- selected browser-loaded systems: male urinary (6 structures), male skeletal (296), female skeletal (65), female donor-muscle (76), female borrowed (180); the pregnancy group remains selectable but was not browser-loaded in this test;
- invalid local GLB input is visibly rejected and recovery by loading a valid GLB is checked;
- separate assembled skeleton browser: **179/179 GLB parts loaded**, source-space transforms retained, interaction checks passed, and no uncaught browser page errors.

These checks prove binary integrity, data decoding, selected-system loading and the stated viewer interactions. The 0.0001 tolerance above is a binary bounds-containment tolerance; it is **not** an anatomical registration tolerance.

## 4. What is still unknown or unproven

1. A formally sourced unit, axis convention, handedness and origin for each source pipeline, captured as machine-readable manifest metadata.
2. A verified relationship between the GLB source-body frame and the BodyParts3D/HRA frame.
3. Landmark identities that are anatomically homologous across both datasets, with coordinates measured on the actual source meshes and their provenance.
4. A reviewed rigid transformation and its residual/error report. No matrix, scale factor, translation, or reflection is inferred or supplied by this audit.
5. Joint-surface contact and regional articulation after registration.
6. A browser test that overlays both sources in the same scene using an approved matrix.
7. Full system and age-profile coverage, mobile/performance acceptance and expert anatomical review.

## 5. Required next registration protocol

1. Obtain and pin the authoritative coordinate-system, units, axis and orientation documentation for each source. Do not infer units from the apparent size of a model.
2. Preserve each source dataset and all native per-part transforms. Do not independently recenter or scale individual bones.
3. Select a small, unambiguous anatomical landmark set shared by both sources. For head-to-trunk registration, the foramen-magnum centre and bilateral occipital-condyle centres can be investigated alongside the corresponding atlas superior articular facets. These are candidates, not yet measured points.
4. Extract or annotate the actual XYZ coordinates on both source meshes. Record the source revision/hash, mesh/part ID, landmark definition, annotator and uncertainty for every point.
5. Only after unit and correspondence checks, solve a rigid rotation-plus-translation fit. Report the full matrix, determinant, point residuals, orientation checks and out-of-sample landmark errors. Do not introduce per-bone scaling or reflection to force a fit.
6. Define acceptance tolerances from landmark extraction/review uncertainty before accepting a matrix. Do not reuse the adapter's binary bounds tolerance as an anatomical threshold.
7. Store each accepted transform beside its source identifiers and test fixture. Add a browser regression that overlays the actual source meshes and asserts the recorded landmarks and residuals.

**Release rule:** until the source frames, landmarks and transformation are independently evidenced, keep the 179-GLB skeleton and Human-Atlas systems separate. Do not display them as one anatomically registered body and do not describe the anatomy as complete.

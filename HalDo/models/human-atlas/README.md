# HalDo Human Atlas data package

## Source pin

- Repository: https://github.com/slorksmo/Human-Atlas
- Reviewed revision: `5bb5713aab18d7fe9380c3339eb09f173491ea06`
- Original attribution: [ATTRIBUTION.md](./ATTRIBUTION.md)
- Application code in the source project is MIT-licensed; anatomical datasets are separately licensed CC BY 4.0 / CC0 as detailed in ATTRIBUTION.md.

## Important scope and provenance

- The male reference is BodyParts3D 4.0 adult male anatomy, not every possible human structure.
- The female reference is a separate Human Reference Atlas assembly, not a complete independent female skeleton and muscle model.
- The female package includes 180 male-derived bones and 76 lower-limb muscles from a second female donor. Those groups remain independently identifiable, labelled, and toggleable.
- This is educational anatomy, not a diagnostic or surgical tool.
- Personal HalDo photos can inform a separate external avatar identity layer only. They cannot provide medically accurate internal bones, muscles, organs, vessels, or nerves. Private personal photos must not be copied into this public data folder.

## Current integration status — selected systems implemented and CI-verified

A HalDo-owned packed-binary adapter is implemented in `HalDo/apps/anatomy/human-atlas-adapter.js` and connected to the existing HalDo Three.js single-model viewer. The integration does not copy the source React viewer or create a second OS launcher.

The adapter:
- validates part IDs, concept references, edition-specific system taxonomy, chunk indices, typed-array alignment, byte ranges, triangle counts and finite XYZ bounds;
- decodes the source Float32 position, normalized Int16 normal and Uint32 index arrays;
- fetches selected source chunks once per system, checks pinned SHA-256 entries and verifies decoded geometry against declared source bounds;
- builds Three.js BufferGeometry through the existing HalDo viewer, without changing the source vertex coordinates in the adapter itself.

The female `borrowed`, `donor-muscle` and `pregnancy` groups remain separate. The pregnancy group is selectable but has not been browser-tested as a loaded 3D system.

## Source-integrity and decode evidence

The successful [Human-Atlas source manifest contract run #47596183986](https://github.com/haldoaios-Official/HalDo/actions/runs/47596183986), on PR #84 head `42d05fcc421970e446341bde8d92e75e72d2fede`, reports:

- male manifest: 2,234 parts, 3,432 concepts, 15 chunks;
- female manifest: 1,220 parts, 1,439 concepts, 15 chunks;
- full source decode: 3,454 parts, 3,202,918 vertices and 5,053,756 triangles;
- decoded coordinates checked for finite values, valid indices and containment within manifest bounds for all 3,454 parts;
- maximum observed bounds overshoot: approximately 0.00000005946 source units, within the 0.0001 binary bounds-check tolerance;
- 30 raw chunks (118,300,992 bytes) and 30 gzip variants (70,039,911 bytes) audited;
- SHA-256 computed for all raw and gzip chunks; every gzip chunk expands byte-for-byte to its corresponding raw chunk.

The digest and length records are pinned in [source-chunk-sha256.json](./source-chunk-sha256.json). A GitHub blob identifier is not used as a substitute for SHA-256.

## Runtime browser evidence

The successful [HalDo inventory and browser run #47596183996](https://github.com/haldoaios-Official/HalDo/actions/runs/47596183996) reports 14/14 Anatomy browser checks passed. It loaded:

- BodyParts3D C1 fixture `FJ3176 / FMA12519`: 1,114 vertices and 1,514 triangles;
- male urinary system: 6 structures / 1 verified chunk;
- male skeletal system: 296 structures / 9 verified chunks;
- female skeletal system: 65 structures / 2 verified chunks;
- female donor-muscle group: 76 structures / 2 verified chunks;
- female borrowed-bones group: 180 structures / 1 verified chunk.

The same run reports invalid local GLB rejection, recovery by reloading a valid model, and no uncaught browser page errors. The test explicitly identifies C1 as one isolated structure and the selected systems as partial datasets, not a whole-body atlas.

## Local packaging boundary

The local `HalDo/apps/anatomy/models/human-atlas/` proof package contains a reduced 38,220-byte C1 geometry sample, a one-part manifest and its attribution. It is not the original full 4,000,292-byte source chunk.

The complete 30 raw/gzip source chunks are audited and their hashes are pinned, but they are not all copied into HalDo's production asset tree as a full offline package. Selected systems are fetched through the pinned upstream source paths at runtime. Offline completeness and full-package deployment remain separate work.

## Coordinate-space boundary — not registered to the 179-GLB skeleton

The pinned upstream conversion code records the actual prepared source conventions:
- BodyParts3D 4.0 raw millimetre/Z-up positions are packed as `[x * 0.001, z * 0.001 + 0.0781112, -y * 0.001 - 0.1]` (metres/Y-up plus fixed stage-placement offsets).
- HRA female source positions are already metres/Y-up; glTF node world transforms are baked into vertices, then one assembly-level stage shift derived from the transformed full-body bounds is applied.
- The 76 donor-muscle parts and 180 borrowed bones have their own recorded upstream anchor-fitting and posture-correction operations; they are not simply raw source-space meshes.

The HalDo adapter carries these already-prepared positions and source bounds into Three.js without applying a second axis/unit conversion. It does not currently expose the complete source-frame and transformation provenance as a machine-readable HalDo contract, and it does not apply a transform into the 179-GLB skeleton's coordinate frame.

The viewer's `fitModel(group)` applies one uniform scale and one translation to the selected system group to frame it in the camera. This preserves relative positions inside the group, but it is a display-fit transform, not anatomical registration to another data source.

The 179-GLB reference has a separately recorded shared source-body coordinate arrangement, while its formal unit declaration and anatomical articulation review remain open. No common transformation or overlay of the two sources is approved. See [the coordinate registration audit](../../../docs/HALDO_ANATOMY_COORDINATE_REGISTRATION_AUDIT_2026-12-06.md).

## Still not certified

- Anatomical landmark correspondences and a reviewed rigid transform between Human-Atlas and GLB source frames.
- Overlay of both datasets in one scene with landmark residual and orientation checks.
- Full whole-body rendering and every source system as a browser-loaded layer.
- Complete skin, soft tissue, all muscle, organ, vessel, nerve and connective-tissue coverage.
- Independent complete adult-female profile; child, infant and neonatal reference profiles.
- Mobile/performance and accessibility acceptance; expert anatomical or clinical review.

Binary integrity and selected-system loading do not establish anatomical correctness. Keep the datasets separate until the source frames, units, landmarks and transformation are independently evidenced.

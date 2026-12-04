# HalDo Human Atlas data package

This folder is the staged, attribution-preserving integration area for the Human-Atlas anatomical datasets.

## Source pin

- Repository: https://github.com/slorksmo/Human-Atlas
- Reviewed revision: `5bb5713aab18d7fe9380c3339eb09f173491ea06`
- Original attribution: [ATTRIBUTION.md](./ATTRIBUTION.md)
- Application code in the source project is MIT-licensed; anatomical datasets are separately licensed CC BY 4.0 / CC0 as detailed in ATTRIBUTION.md.

## Important scope and limitations

- The male reference is BodyParts3D 4.0 adult male anatomy, not every possible human structure.
- The female reference is a separate Human Reference Atlas assembly, not a complete independent female skeleton and muscle model.
- The female package includes 180 male-derived bones and 76 lower-limb muscles from a second female donor. Those groups must remain independently identifiable, labelled, and toggleable.
- This is educational anatomy, not a diagnostic or surgical tool.
- Personal HalDo photos can inform a separate external avatar identity layer only. They cannot provide medically accurate internal bones, muscles, organs, vessels, or nerves. Private personal photos must not be copied into this public data folder.

## Integration status

**Binary structure: initial validation passed. Runtime integration: NOT YET IMPLEMENTED OR RELEASED.**

The source viewer uses packed binary geometry chunks and its own rendering/data pipeline. HalDo's existing anatomy loader is GLTF/GLB-oriented; copying the source application folder alone would not make these datasets load in HalDo.

The read-only validation report is [BINARY_FORMAT_VALIDATION_2026-12-04.md](./BINARY_FORMAT_VALIDATION_2026-12-04.md). It records successful byte-length, typed-array alignment/range, finite-position, index-reference, and manifest consistency checks for all 30 raw chunks at the pinned source revision.

Still required before runtime release:
1. Independently recompute SHA-256 digests and compare them with trusted source metadata where available; GitHub blob identifiers are recorded source identifiers, not a substitute for SHA-256.
2. Validate gzip variants and their decompressed equivalence to the raw chunks.
3. Recompute geometric bounds and verify coordinate transforms, anatomical placement, normals/orientation, and visual fidelity in a real renderer.
4. Implement a small HalDo-owned adapter for the packed format, without copying unrelated React UI or dependencies.
5. Keep original source identifiers and full attribution alongside adapted assets.
6. Run unit, integration, and real browser tests for male/female switching, layer visibility, search, selection, isolation, camera controls, and mobile layouts.
7. Only then consider promoting the tested implementation to `main`.

No binary anatomy assets or working viewer are certified by this documentation file alone.

## Adapter implementation update — 2026-12-04

A first HalDo-owned adapter slice is now implemented in `HalDo/apps/anatomy/human-atlas-adapter.js`. It handles the source's packed data layout without importing the source React viewer or duplicating the HalDo launcher.

A real test fixture was extracted from the pinned BodyParts3D 4.0 male source:
- part `FJ3176`, name “Atlas”, concept `FMA12519`;
- source chunk `body-12.bin`, original byte offsets retained in fixture metadata;
- 1,114 vertices and 1,514 triangles;
- source revision `5bb5713aab18d7fe9380c3339eb09f173491ea06`;
- CC BY 4.0 attribution retained in the fixture.

The adapter test is added to `scripts/test-human-atlas-adapter.mjs` and the existing GitHub Actions anatomy workflow. CI has not yet been observed for this change.

This is a **single-structure adapter test fixture**, not a production model package. The main viewer is not yet wired to this adapter, and none of the 30 complete source chunks has been staged in the production asset tree. Rendering fidelity, complete data pipeline, full profile coverage, browser/mobile performance and anatomical review remain open.

## Isolated viewer proof asset

The feature branch now stages one source-backed 38,220-byte raw geometry slice under `HalDo/apps/anatomy/models/human-atlas/`, with its own one-part manifest and an adjacent attribution file. The slice is BodyParts3D 4.0 Atlas/C1, part `FJ3176` / `FMA12519`, with 1,114 vertices and 1,514 triangles.

The existing Anatomy runtime has a separate test action to load this one part into the same Three.js viewer through the adapter. The test is explicitly labelled as one isolated vertebra, not a whole-body atlas. Browser acceptance for this new runtime flow is pending the current GitHub Actions run.

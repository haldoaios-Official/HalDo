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

**NOT YET INTEGRATED OR RELEASED.**

The source viewer uses packed binary geometry chunks and its own rendering/data pipeline. HalDo's existing anatomy loader is GLTF/GLB-oriented; copying the source application folder alone would not make these datasets load in HalDo.

Before any runtime integration:
1. Fetch the exact source revision and all required geometry chunks.
2. Verify each chunk's byte length and SHA-256 against source metadata where available.
3. Validate every mesh buffer range, index range, transform, bounding box, and concept/system mapping.
4. Implement a small HalDo-owned adapter for the packed format, without copying unrelated React UI or dependencies.
5. Keep original source identifiers and full attribution alongside adapted assets.
6. Run unit, integration, and real browser tests for male/female switching, layer visibility, search, selection, isolation, camera controls, and mobile layouts.
7. Only then consider promoting the tested implementation to `main`.

No binary anatomy assets or working viewer are certified by this documentation file alone.

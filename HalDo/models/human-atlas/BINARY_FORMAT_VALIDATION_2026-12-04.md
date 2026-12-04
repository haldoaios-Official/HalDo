# Human-Atlas binary format validation

**Date:** 2026-12-04  
**Source repository:** https://github.com/slorksmo/Human-Atlas  
**Pinned source revision:** `5bb5713aab18d7fe9380c3339eb09f173491ea06`  
**Scope:** Read-only validation of the two source manifests and all 30 uncompressed geometry chunks. No source or HalDo runtime files were changed by the validation.

## Result

The packed binary format is structurally readable and its manifest offsets are consistent with the raw chunk payloads fetched from the pinned source revision.

| Dataset | Mesh parts | Concepts | Chunks | Raw bytes | Vertices | Triangles |
|---|---:|---:|---:|---:|---:|---:|
| BodyParts3D 4.0 male | 2,234 | 3,432 | 15 | 59,546,744 | 1,782,519 | 2,288,268 |
| Human Reference Atlas female v1.10 assembly | 1,220 | 1,439 | 15 | 58,754,248 | 1,420,399 | 2,765,488 |
| **Total** | **3,454** | **4,871** | **30** | **118,300,992** | **3,202,918** | **5,053,756** |

## Checks performed

- Parsed both source manifests at the pinned revision.
- Retrieved all 15 male raw chunks (`body-0.bin` … `body-14.bin`) and all 15 female raw chunks (`female-0.bin` … `female-14.bin`).
- Decoded the GitHub base64 responses and compared every decoded byte length with the corresponding manifest `bytes` value: all 30 matched.
- Checked every part's position, normal, and index offsets for the required typed-array alignment (4, 2, and 4 bytes respectively).
- Checked every part's position, normal, and index buffer end against the actual byte length of its referenced chunk.
- Read position data as `Float32Array` and confirmed all position values are finite.
- Read index data as `Uint32Array` and confirmed every index is less than that part's vertex count.
- Checked manifest inventory consistency: no duplicate part IDs, no empty concepts, no concept references to missing part IDs, and no unknown system IDs.
- Recomputed total triangle counts from all manifest index counts; both totals match their manifest values.

The source viewer's implementation confirms the intended interpretation: positions are float32 triples, normals are normalized signed-int16 triples, and indices are uint32 values. It creates per-part Three.js buffer geometries and merges render geometry by anatomical system. The source also has a gzip-response decoder; the validation above intentionally covered the raw `.bin` chunks only.

## Important boundaries — not yet verified

This is a binary-layout and manifest-consistency check, **not** a complete anatomical or rendering certification.

Still open:
1. Independently recompute SHA-256 digests for every downloaded chunk and compare them with trusted source metadata, if supplied. The GitHub blob identifiers returned during retrieval are source identifiers, not a substitute for this SHA-256 check.
2. Validate gzip variants and their decompressed equivalence to the raw chunks.
3. Recompute each mesh's geometric bounds from its position array and compare them with manifest bounds.
4. Verify coordinate transforms, anatomical placement, normals/orientation, and visual fidelity in a real renderer.
5. Implement a HalDo-owned packed-binary adapter. HalDo's current GLTF/GLB loader cannot consume these chunks directly.
6. Run unit, integration, and real browser tests inside HalDo 3D Anatomie Pro Max, including male/female switching, layer visibility, selection, search, isolation, camera controls, and mobile layouts.

## Integration status

**Binary structure: initial validation passed. Runtime integration: NOT YET IMPLEMENTED OR RELEASED.**

No Human-Atlas binary chunk has been copied into HalDo's runtime by this validation. Do not mark the anatomy app complete or expose these models as working until the adapter and the tests above pass.

## Format notes for the adapter

- Each manifest part identifies a chunk index and byte offsets for positions, normals, and indices.
- Positions: `vertexCount * 3` float32 values.
- Normals: `vertexCount * 3` signed int16 values, interpreted as normalized vertex attributes.
- Indices: `indexCount` uint32 values.
- Each part also carries a name, concept ID, anatomical system, vertex/index counts, and bounds.
- Preserve original part IDs and source-specific system labels. In particular, keep the female assembly's male-derived bones and donor leg muscles visibly distinct and independently toggleable.

## Implementation follow-up — 2026-12-04

A HalDo-owned adapter has since been added at `HalDo/apps/anatomy/human-atlas-adapter.js`. Its first vertical slice is tested against one source-backed BodyParts3D mesh, `FJ3176` / `FMA12519` (“Atlas”), with 1,114 vertices and 1,514 triangles. The small fixture preserves the pinned source revision, original chunk offsets, source blob identifier and CC BY 4.0 attribution.

The corresponding Node test is `scripts/test-human-atlas-adapter.mjs` and is included in the repository's existing anatomy/inventory workflow. This report does not claim that CI has passed until the run is inspected.

This follow-up does not change the original validation scope: no full atlas chunks have been installed in production assets, the app runtime does not yet invoke the adapter, and browser rendering or full anatomy coverage remains unverified.

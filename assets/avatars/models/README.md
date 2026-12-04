# HalDo 3D Avatar Models

This folder is the canonical home for **licensed, complete, rigged avatar models** and their acquisition record. It is intentionally separate from `models/`, which holds anatomy-learning pieces such as individual bones.

## Primary human base candidate

**Male base mesh – Innerscene / MakeHuman CC0**

- Source page: https://www.innerscene.com/tools/library/3d-parts/male-base-mesh-3d-person-rigged-a-pose-380e6d89
- Direct download: https://www.innerscene.com/api/library/male-base-mesh-3d-person-rigged-a-pose-380e6d89/download
- Licence stated on the source page: CC0 1.0 Universal.
- Source: Innerscene, adapted from MakeHuman CC0 assets.
- Described asset: adult male, neutral A-pose, matte grey, body/fingers/face skin rig with 163 bones, embedded materials, approximately 109k triangles, approximately 1.79 m tall.
- Important limitation: no animation clips, no hair or clothing, and no HalDo personal facial likeness yet.
- Planned untouched source path after download: `assets/avatars/models/source/male-base-mesh-base_male.glb`.
- Current status: **source and licence checked; binary download pending**. The download endpoint was not retrievable from the current build environment, so no placeholder or fabricated GLB has been added.

The model is a starting mesh, not a finished HalDo human avatar. Before any public app integration, add suitable clothing/hair, validate its appearance, confirm the rig in the actual Three.js r128 viewer, and separately build the personal face layer from the user's approved reference material. Never describe the base mesh as already resembling the user.

## Existing female base file – reference only

The root file `female-base-mesh-base_female.glb` is an actual GLB, not a complete animation set. Its binary header and JSON chunk were inspected: glTF 2.0, 4,497,424 bytes, two mesh nodes, one skin with 163 joints, skin weights, and **zero animation clips**. Its embedded copyright string identifies Innerscene and CC0 1.0. The source page is:

https://www.innerscene.com/tools/library/3d-parts/female-base-mesh-3d-person-rigged-a-pose-dba97ed5

This is kept as a provenance/structure reference only. It is not the selected male HalDo avatar and is not wired into the engine.

## Avatar-family plan

All variants should derive from one validated human rig where possible; do not create competing avatar engines.

| Variant | Planned canonical path | Status |
|---|---|---|
| HalDo Human | `assets/avatars/models/source/male-base-mesh-base_male.glb` | Quelle und Lizenz geprüft; Binärdatei ausstehend |
| HalDo Cyborg | `assets/avatars/models/haldo-cyborg.glb` | Not created; derive after human-base validation |
| HalDo Android | `assets/avatars/models/haldo-android.glb` | Not created; derive after human-base validation |
| HalDo Robot | `assets/avatars/models/haldo-robot.glb` | Not created; derive after human-base validation |

The full source URLs, expected GLB structure and explicit statuses live in `manifest.json`.

## Release gate

A model is not "integrated" merely because a path or manifest entry exists. Require: real file in Git, source and licence record, GLB header/JSON validation, successful GLTFLoader load, visible mesh and skeleton, orbit/zoom/resize tests, successful animation/pose test (or explicit no-animations status), disposal on close, and a real launcher test from the HalDo main shell.

The original `logo.png` and personal source photos remain untouched. No private photo or biometric derivative is included in this model-source register.

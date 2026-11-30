# HalDo Living Creative Studios

This folder is the durable product and engineering reference for:

- **HalDo Musik Studio Pro Professional** — a full music-production environment.
- **HalDo Video Studio Pro Professional** — a full film and video-production environment.
- **HalDo Live Production World** — the shared, animated virtual production crew.
- **HalDo Living Identity** — the HalDo-branded human / android / cyborg / hologram identity system.

## Source of truth

Start with [the masterplan](./HALDO-LIVING-STUDIOS-MASTERPLAN.md), then read:

1. [Visual and interaction design](./VISUAL-DESIGN.md)
2. [Engineering architecture and acceptance criteria](./ENGINEERING-PLAN.md)
3. [Asset guide](./assets/ASSET-GUIDE.md)

## Status policy

Documentation and concept art do **not** mean a feature is implemented. Every capability must be tracked as one of:

- **PLANNED** — specified, not implemented.
- **IN PROGRESS** — implementation has started, not accepted.
- **IMPLEMENTED / UNVERIFIED** — code exists, but acceptance tests are incomplete.
- **VERIFIED** — acceptance criteria passed on supported devices.
- **BLOCKED** — dependency, licensing, model, or platform limitation prevents delivery.

Do not mark AI singing, video generation, photorealistic avatars, real-time lip sync, professional mastering, or 4K export as available merely because a UI control exists.

## Existing project integration

Before changing production code, inspect the current default branch and all open pull requests. Preserve existing app IDs, registry entries, routes, storage formats, and working behavior. Treat references to existing files such as `music-studio-pro.js`, `video-studio-pro.js`, `logo.png`, and the Living Identity modules as paths to verify against the current tree before editing.

The original `logo.png` is a protected source asset: never overwrite, crop destructively, recolor destructively, or replace it. Create derivative avatar assets separately and retain attribution/consent records where applicable.

## Current implementation snapshot

**Status: IMPLEMENTED / UNVERIFIED (initial browser integration).**

The current working branch embeds the existing native modules directly in the end of `index.html`:

- The Music Studio module provides a step sequencer, arrangement, piano roll, mixer, master controls, local project persistence/import, WAV rendering/export, and MIDI export.
- The Video Studio module provides local video import, clip selection and trim points, preview, title overlays, project metadata save/open, and browser-dependent WebM recording/export.
- The two former external script tags for `music-studio-pro.js` and `video-studio-pro.js` are removed from the page tail so these modules are loaded inline from `index.html`.
- The central `HalDo.Launch` route map explicitly dispatches the existing `music-studio` and `video-studio` registry IDs to their inline module APIs, with a guarded not-ready message.



### Live Production World integration

The shared `HALDO LIVE PRODUCTION WORLD` panel is now embedded in `index.html` as an initial integrated UI:

- Adds a dedicated App Registry entry and launcher route.
- Presents Human, Android, Cyborg, and Hologram identity-mode controls.
- Presents illustrated role cards for singer, musician, producer, composer, director, actor, camera operator, editor, and HalDo AI Cyborg.
- Provides shared production status controls (ready, composition, recording, mixing, rendering, finished) persisted locally through the existing HalDo Store.
- Provides launch actions for the existing Music Studio and Video Studio modules.
- Includes optional browser SpeechRecognition commands when supported and permission is granted.

The portraits are inline SVG concept illustrations, not photorealistic images or rigged 3D avatars. Status changes are currently user-driven preview state; they are not yet automatically emitted by every internal audio/video job. SpeechRecognition is browser-dependent and is not an external AI voice service. Natural animation, facial blendshapes, lip sync, generated image galleries, and real AI Director orchestration remain planned/unverified.

This snapshot does **not** certify device/browser compatibility or a complete professional DAW/NLE feature set. No browser acceptance run is claimed here. AI image generation, photorealistic living crew/avatar animation, AI video generation, multitrack audio recording, advanced color grading, and cross-device project/media management remain separate implementation and verification work unless proven elsewhere in the codebase.

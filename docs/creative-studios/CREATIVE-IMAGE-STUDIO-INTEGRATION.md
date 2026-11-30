# HalDo Creative Image Studio — Integration Contract

## Current implementation status

| Area | Status | Notes |
|---|---|---|
| Six image worlds and prompt presets | IMPLEMENTED / UNVERIFIED | Music, Video, Human, Android, Cyborg, Hologram |
| Local image import | IMPLEMENTED / UNVERIFIED | PNG, JPEG, WebP, GIF, AVIF; 15 MB per file |
| Session gallery | IMPLEMENTED / UNVERIFIED | Browser-session only; not a persistent asset library |
| Browser-to-server request | IMPLEMENTED / UNVERIFIED | POST /api/creative-images/generate |
| Provider/backend | NOT IMPLEMENTED | No provider credentials or server adapter are included |
| App launcher integration | VERIFIED IN DESKTOP CHROMIUM | Full production `index.html` boot, unique registry IDs, and all four real launcher routes passed in CI run #46408716363 |
| Browser/device acceptance | DESKTOP CHROMIUM SHELL + MODULE TESTS PASSED | Isolated workflow checks plus full production-shell boot and launcher smoke test; no mobile/device acceptance claim |

## Test evidence and limits

The GitHub Actions run [#46408716363](https://github.com/haldoaios-Official/HalDo/actions/runs/46408716363) completed successfully on 2026-11-30 (commit `184708f003e34e3b319516354edbae4c0092125e`). It passed syntax checks for all 28 inline JavaScript blocks, the isolated studio workflow tests in `scripts/test-media-studios.mjs`, and the full production-shell smoke test in `scripts/test-full-shell.mjs`.

The isolated harness extracts the exact Music Studio and Video Studio inline modules from `index.html`; Creative Image Studio is loaded from its production external script and the HalDo window/store boundary is simulated. It verifies Creative Image Studio world switching, local PNG import, and honest missing-backend messaging; Music Studio Web Audio start/stop, a non-empty 44.1-kHz PCM WAV file, and MIDI `MThd`/`MTrk` headers; and Video Studio title/project flows plus deterministic export-setup failure recovery (the test injects a `MediaStream` construction error and verifies that the status is reported and the export button is re-enabled). The video failure-path test uses synthetic metadata to isolate cleanup behavior; it is not a real video decoder or successful WebM-render acceptance test.

The full-shell harness serves and boots the actual `index.html`, verifies no duplicate registry IDs and exactly one entry for Music Studio, Video Studio, Creative Image Studio, and Live Production World, then opens all four through the real `H.Launch` chain. Music and Video follow the existing welcome gate; the later Creative Image and Live Production handlers open directly. The run passed all 10 isolated Chromium checks and all 6 full-shell checks with no uncaught JavaScript errors. This is desktop Chromium coverage only: it does not establish iPhone Safari/device acceptance, physical microphone recording, successful real-source video decode/WebM export, or AI-provider acceptance.

## Required browser integration

Load `creative-image-studio.js` exactly once, after the HalDo core has initialized `window.HalDo`, `H.Win`, and the central launcher. The module registers one featured app entry and wraps the existing launcher for the `creative-image-studio` id. Do not add a second registry or a second launcher implementation.

The current `index.html` is larger than the GitHub file reader can return in this workflow. Do not replace it with a partial copy. Integration must use a verified patch against the complete current file and preserve every existing section.

## Backend API contract

The browser calls:

- Method: `POST`
- Same-origin path: `/api/creative-images/generate`
- Credentials: same-origin session credentials
- Request JSON: `{ "prompt": "…", "world": "music|video|human|android|cyborg|hologram", "output": "image" }`
- Successful response JSON: `{ "imageUrl": "https://…" }`

The current browser module accepts only an HTTPS `imageUrl`. A production adapter must additionally validate the provider response server-side and return a URL hosted on an approved, controlled origin.

## Mandatory server-side controls before enabling a provider

1. Keep provider API keys and secrets exclusively in server-side secret storage.
2. Authenticate the user and enforce authorization for every generation request.
3. Apply request-size, prompt-length, per-user rate, concurrency, and cost limits.
4. Validate the selected world and normalize the prompt; never trust browser-supplied values.
5. Apply provider policy checks and content moderation before generation.
6. Restrict outbound provider calls to configured endpoints; protect against SSRF and arbitrary URL fetching.
7. Validate MIME type, file size, image dimensions, and actual image bytes; do not trust extensions.
8. Store generated assets with private-by-default access, ownership metadata, retention controls, and deletion support.
9. Avoid logging raw sensitive prompts or uploaded image contents; document retention and consent.
10. Return a short-lived or access-controlled HTTPS asset URL and a stable asset identifier.

## Acceptance checklist

- [x] Static integration check confirms the script is loaded exactly once after the HalDo shell markup.
- [x] Launcher opens the module without duplicate registry entries (desktop Chromium full-shell smoke test).
- [ ] All six worlds switch correctly and preserve user-edited prompts.
- [ ] Invalid MIME types and files over 15 MB are rejected.
- [ ] Removing an imported image revokes its object URL.
- [x] Missing backend displays a clear disconnected state, not a fake success (isolated Chromium workflow test).
- [ ] Authenticated backend tests cover success, 401/403, 413, 429, 5xx, malformed JSON, and invalid URLs.
- [ ] Generated image URLs are verified against the approved asset host.
- [ ] Gallery persistence, asset ownership, and deletion are tested before being advertised.
- [ ] Desktop and iPhone Safari acceptance tests pass.

## Important scope boundary

This module is an initial image-workspace shell. It is not a complete image editor, does not yet generate images without a configured server, and does not provide photorealistic/rigged 3D characters. Those capabilities must be delivered and tested as separate implementation stages.

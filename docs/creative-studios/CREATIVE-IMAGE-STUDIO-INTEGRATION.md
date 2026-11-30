# HalDo Creative Image Studio — Integration Contract

## Current implementation status

| Area | Status | Notes |
|---|---|---|
| Six image worlds and prompt presets | IMPLEMENTED / UNVERIFIED | Music, Video, Human, Android, Cyborg, Hologram |
| Local image import | IMPLEMENTED / UNVERIFIED | PNG, JPEG, WebP, GIF, AVIF; 15 MB per file |
| Session gallery | IMPLEMENTED / UNVERIFIED | Browser-session only; not a persistent asset library |
| Browser-to-server request | IMPLEMENTED / UNVERIFIED | POST /api/creative-images/generate |
| Provider/backend | NOT IMPLEMENTED | No provider credentials or server adapter are included |
| App launcher integration | IMPLEMENTED / UNVERIFIED | index.html loads the module once after the HalDo shell; stable app-ID handler is exposed |
| Browser/device acceptance | LIMITED CHROMIUM HARNESS PASSED (CI run #350) | `scripts/test-media-studios.mjs` exercises the real studio modules with a simulated HalDo host boundary; this is not full production-shell or device acceptance |

## Test evidence and limits

The GitHub Actions run [#350](https://github.com/haldoaios-Official/HalDo/actions/runs/46367236992) completed successfully on 2026-11-30. It passed syntax checks and the Chromium workflows listed in `scripts/test-media-studios.mjs`. The harness extracts the exact Music Studio and Video Studio inline modules from `index.html`; Creative Image Studio is loaded from its production external script. The HalDo window/store host boundary is stubbed. It does not boot the complete `index.html` application and does not establish iPhone Safari, desktop-device, real audio/video media, export, or AI-provider acceptance. Those remain separate acceptance tasks.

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
- [ ] Launcher opens the module without duplicate registry entries.
- [ ] All six worlds switch correctly and preserve user-edited prompts.
- [ ] Invalid MIME types and files over 15 MB are rejected.
- [ ] Removing an imported image revokes its object URL.
- [ ] Missing backend displays a clear disconnected state, not a fake success.
- [ ] Authenticated backend tests cover success, 401/403, 413, 429, 5xx, malformed JSON, and invalid URLs.
- [ ] Generated image URLs are verified against the approved asset host.
- [ ] Gallery persistence, asset ownership, and deletion are tested before being advertised.
- [ ] Desktop and iPhone Safari acceptance tests pass.

## Important scope boundary

This module is an initial image-workspace shell. It is not a complete image editor, does not yet generate images without a configured server, and does not provide photorealistic/rigged 3D characters. Those capabilities must be delivered and tested as separate implementation stages.

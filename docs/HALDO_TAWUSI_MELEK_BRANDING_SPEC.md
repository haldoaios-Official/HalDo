# HalDo Living Brand — Tawûsî Melek-Inspired Art Direction

**Project:** HalDo AI OS Pro Max Professional  
**Brand owner:** Halil Donma · HalDo  
**Status:** Teilweise implementiert und durch Welcome-/Avatar-Browserläufe verifiziert (13.12.2026)  
**Target:** Shared identity used by the OS welcome and every HalDo app

## 1. Purpose

Create one recognizable, respectful HalDo visual identity that can appear consistently in the operating-system welcome, app launch welcomes, and selected in-app identity surfaces.

The visual direction is a personal, artistic HalDo interpretation inspired by the user's reference to **Tawûsî Melek**. It must not be presented as an authoritative religious icon, a canonical depiction, or a claim that the HalDo avatar is Tawûsî Melek.

## 2. Core visual language

- A golden, luminous angelic figure with elegant wings and peacock-feather details.
- The user's approved portrait may be used as the face reference for a personal HalDo avatar. Do not invent facial features or substitute a generic face.
- A refined gold **HALDO** wordmark integrated as a separate brand element.
- A radiant sun, warm light rays, stars, and a restrained Milky Way / cosmic background.
- Earth, water, air, and fire may appear as four understated nature motifs. Treat sunlight / light as a separate visual-symbolic layer rather than replacing one of the four elements.
- The overall result should feel dignified, calm, welcoming, and premium—not like a religious ceremony or a literal sacred icon.

## 3. Original asset protection

- Keep the repository's original `logo.png` unchanged.
- Do not overwrite, crop destructively, recolor, or replace the original file.
- Store all new artwork, derivatives, animation frames, and 3D assets as separate, clearly named files in a dedicated brand-assets directory.
- Keep source artwork and generated derivatives distinguishable in documentation.
- Use only portrait references approved by the project owner.

## 4. Shared welcome behavior

There must be one shared welcome implementation, not a separate competing splash screen in every app.

### Operating-system welcome

Suggested greeting:

> Willkommen, Halil Donma – bei HalDo AI OS Pro Max Professional.  
> Präsentiert von Halil Donma · HalDo.

### App-specific welcome

Use the same identity and visual system, changing only the app name and relevant greeting, for example:

> Willkommen bei HalDo 3D Anatomie Pro Max.

The welcome must not block the actual app indefinitely. The user's explicit launch action opens the real app. Provide a clear close / continue path and handle failed app launches honestly.

## 5. Living animation requirements

Possible motion layers, introduced progressively:

1. Gentle light pulse and subtle star movement.
2. Slow, natural wing movement with no abrupt or distracting motion.
3. Subtle floating / breathing motion for the avatar.
4. Distinct listening, thinking, and speaking states.
5. Voice greeting and synchronized mouth movement only when a real voice / animation pipeline supports it.

A static image or CSS effect must never be described as a fully rigged 3D avatar, real facial animation, or lip-sync.

## 6. Integration rules

Before changing runtime code, inspect and reuse the current main-branch components:

- `js/haldo-living-identity.js`
- `js/haldo-identity-bridge.js`
- the existing universal welcome implementation in `index.html`
- `splash.js`, only after checking whether it is loaded and whether it duplicates the existing welcome

Keep one source of truth for identity settings and app-specific greeting data. Do not add a second splash overlay or duplicate identity state store.

## 7. Accessibility, performance, and privacy

- Respect `prefers-reduced-motion`; provide a still version.
- Keep animation efficient on mobile and allow it to be disabled.
- Ensure text contrast, readable type, keyboard operation, and touch-friendly controls.
- If the avatar uses a personal portrait, keep the source image local to the repository / user-controlled assets unless a separately approved secure service is required.
- Do not expose API keys, personal data, or private credentials in client-side code.
- Handle missing assets, blocked storage, and failed voice playback without false success messages.

## 8. Acceptance gates

Do not mark this work complete until all applicable checks pass:

- Original `logo.png` remains byte-for-byte unchanged.
- Exactly one OS welcome is shown; no duplicate splash / overlay appears.
- Each tested app receives the correct app-specific greeting and opens its real app.
- Portrait and derivative assets load from verified paths.
- Wing / light / avatar motion works, and reduced-motion mode is genuinely static.
- Mobile layout, keyboard access, close / continue behavior, and asset-failure fallback are tested.
- Voice and lip-sync claims are made only after real end-to-end tests.
- Browser console has no new uncaught errors.
- GitHub Actions and Pages deployment are checked separately before calling the change published.

## 9. Current implementation status

This document records both the approved direction and the verified partial implementation. The universal Welcome, four local personal-photo derivatives, a shared 2D photo avatar, gold wing motion, solar/light effects and a peacock-feather emblem are present on `main`. It does **not** claim a complete personal 3D body, a fully rigged 3D angel, a personal voice model or real lip-sync.

The existing Living Identity Engine and welcome experience remain the single shared starting point to extend. The motto remains:

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## 10. Main-Branch Technical Audit — 2026-12-10

Files inspected directly from `main`:

- `index.html` — blob SHA `83b6bb4acdd083739e5890108cf62b76c8789d55` at audit time.
- `js/haldo-living-identity.js` — blob SHA `6d31bd7db57b924c9926d3bdf12d3f32e826828d`.
- `js/haldo-identity-bridge.js` — blob SHA `4c1f43a7963f3cbd441a831294c3569fd6c1781f`.
- `js/haldo-welcome-motion.js` — blob SHA `75afd208ad6943c1f0de11647ddc4d468612e34c`.
- `js/haldo-angel-emblem.js` — blob SHA `30d9eff6796282c0a52048ed84c698351cec7837`.
- `splash.js` — blob SHA `5c821b6df44fbc73e451782dab6755276b90b6e6`.

### Confirmed observations

1. The active v161 welcome in `index.html` creates the `#haldo-v161-welcome` overlay and wraps the real app launch through `HalDo.Launch`. It includes the original `logo.png`, a gold SVG wing pair, app-specific copy, persona buttons, and a user action to continue.
2. v163 decorates that same overlay with a radiant sun, particles, animated wing / portrait movement, and a reduced-motion fallback.
3. v164 decorates the same portrait as a golden emblem with aura, light ring, glints, and feather-like wing movement. It does not create a full 3D character or a peacock-tail fan.
4. The v161 persona choices (AI, KI, Jarvis, Cyborg, Robot, Hologram) currently apply CSS filters to the same portrait. The source itself explicitly says photorealistic 3D figures and speaking avatars are not yet integrated.
5. The Living Identity Engine currently provides synthetic CSS avatar faces and state controls. The Identity Bridge synchronizes settings and events; it does not provide a facial rig, 3D mesh, or lip-sync engine.
6. `splash.js` contains a separate animated peacock / sun intro. The inspected v161 section of `index.html` loads the v161, v162, v163, and v164 modules but does not show a `splash.js` include. Keep it inactive unless a later complete script inventory proves it is intentionally used elsewhere.
7. Both v163 and v164 already include reduced-motion CSS. Any new animation must preserve that behavior and avoid competing transforms on the same SVG / portrait elements.

### Next implementation sequence

- First make a complete script / welcome lifecycle inventory and verify the actual order and launch paths; do not activate `splash.js` as a second overlay.
- Then extend the existing v161 welcome markup with a separately layered, accessible peacock-feather fan / halo behind the portrait, using unique IDs and CSS that does not overwrite `logo.png` or conflict with v163/v164 transforms.
- Keep the user's portrait, original brand image, and generated decorative artwork as separate assets / layers.
- Add browser tests for single-overlay behavior, app-specific greetings, app launch, reduced-motion mode, missing-image fallback, mobile layout, and no new console errors before calling the visual integration verified.
- Treat a real 3D personal avatar, facial rig, voice greeting, and lip-sync as later independent deliverables requiring appropriate assets and end-to-end tests.

**Audit boundary:** This is a source inspection, not a browser execution test. No runtime code, image asset, or splash behavior was changed by this audit.


## 11. Follow-up Source Audit — 2026-12-10

Additional source-level inspection of the complete current index.html script tail and the v164 emblem module confirmed:

- The v161 welcome is defined before the v162 identity scripts, v163 motion script, and v164 emblem script. The v163 and v164 files are loaded once in the inspected tail.
- The welcome is created by the v161 script after a short timeout; the v164 module observes DOM changes and decorates that same overlay. This is a single shared overlay path in the inspected code, not a reason to activate a second splash.
- The current index.html tail continues to include application scripts after the welcome modules. The existing welcome build-contract test explicitly asserts that </body> and </html> are the final document closers.
- The v164 module wraps the existing portrait in .h164-emblem; it does not replace the image source. The outer emblem has its own float animation while the portrait has a separate brightness/saturation animation.
- **New interaction concern:** v161 persona styles set filter on .h161-portrait, while the v164 @keyframes h164-portrait-light animation also animates filter on that same element. CSS animations take precedence over the underlying filter declaration while active, so persona-specific color filters may not be reliably visible. This requires a runtime/browser test and likely a separation of responsibilities (for example, animate a wrapper/light overlay rather than the portrait's filter).
- The existing scripts/test-welcome-build-contract.mjs checks script ordering, asset preservation contract, reduced-motion declarations, module syntax, and other source contracts. It does not currently test persona-filter rendering, visual overlap, actual app launch, or browser console output.
- The inspected v161–v164 script tail contains no splash.js include. Repository code search did not surface a second active include in the default-branch results. Do not activate it without a complete runtime dependency check.

### Required next correction / proof

1. Preserve persona filters while keeping the portrait's breathing/light effect on a separate wrapper or pseudo-element.
2. Add a contract assertion preventing simultaneous competing filter animations on the portrait and persona styles.
3. Add browser coverage for all six persona selections, one-overlay behavior, app launch after confirmation, and reduced-motion behavior.
4. Only then add the peacock-feather fan as a distinct background layer behind the portrait, with no change to logo.png.

**Verification boundary:** Source inspection only. No runtime patch was made; no browser test or GitHub Actions run was observed for this documentation-only follow-up.


## 12. Verified implementation update — 2026-12-13

### Present on `main`
- The existing universal Welcome v161 remains the single OS welcome path. The current build contract keeps the script tail inside the document and prevents a competing splash from being activated.
- Four approved personal photo derivatives are stored under `assets/avatars/personal/`. The shared `js/haldo-personal-photo-library.js` exposes them to Welcome, Living Avatar and shared app companions. The selection is local to the browser; `logo.png` remains unchanged as fallback.
- `js/haldo-welcome-motion.js` supplies the animated gold sun/light ring, drifting particles and subtle wing movement.
- `js/haldo-angel-emblem.js` supplies the gold aura, orbiting light and stylized peacock-feather fan around the selected personal portrait.
- The requested Tawûsî Melek wording is present in the Welcome as an artistic, respectful reference. The artwork is a personal HalDo interpretation, not a canonical religious image.

### Current verification
- Welcome Experience browser workflow: [run 49146407763](https://github.com/haldoaios-Official/HalDo/actions/runs/49146407763).
- Living Personal Photo Avatar browser workflow: [run 49146407737](https://github.com/haldoaios-Official/HalDo/actions/runs/49146407737).
- These checks prove the tested desktop/browser behaviors, image decoding, photo selection and fallback contracts. They do not prove successful publication/cache refresh on every user's live GitHub Pages session.

### Still open — do not imply completion
- A complete photorealistic personal body or independently rigged 3D Golden Angel.
- Distinct full-body Android, robot, cyborg and hologram variants based on approved source assets.
- Facial/eye blend shapes, validated body rigging and real phoneme-level lip synchronization.
- A verified personal voice model, broad multilingual speech coverage and end-to-end app-specific greetings in every A–Z app.
- A runtime review of the historical persona-filter/portrait-light animation interaction described in section 11.

**Status rule:** The gold winged Welcome artwork and shared 2D photo avatar are implemented; the full living 3D identity and voice experience remain separate work items requiring their own browser and asset evidence.

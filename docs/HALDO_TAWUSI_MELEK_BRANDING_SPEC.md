# HalDo Living Brand — Tawûsî Melek-Inspired Art Direction

**Project:** HalDo AI OS Pro Max Professional  
**Brand owner:** Halil Donma · HalDo  
**Status (22.12.2026):** Die gemeinsame Welcome-/Fotoidentität, vier freigegebene lokale Fotoansichten, persona-spezifische Zuordnungen und das separate goldene Pfauenfächer-Emblem sind auf `main`. PR [#328](https://github.com/haldoaios-Official/HalDo/pull/328) ergänzt auf einem noch nicht gemergten Branch einen gemeinsamen App-Start-Router sowie einen zugänglichen „Überspringen“-Weg für App-Begrüßungen. Die PR-CI ist zum dokumentierten Prüfzeitpunkt noch nicht abgeschlossen. Ein vollständiger persönlicher 3D-Körper, Gesichtsrig, eine verifizierte persönliche Stimme und echte Lippen-Synchronisation sind nicht vorhanden.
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

The welcome must not block the actual app indefinitely. The user's explicit launch action must open the real app exactly once. Provide a clear primary continue action and an accessible secondary skip action for app-specific greetings; both must use the same idempotent completion path. The OS startup welcome remains distinct and does not receive the app-only skip control. A single shared router must dispatch only apps with a real implementation, avoid stacked overlays, and report failures honestly. PR #328 currently implements this contract on its branch; it is not yet a `main` feature until the PR is validated and merged.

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

This document records the approved direction and the verified partial implementation. The shared v161 Welcome, four local personal-photo derivatives, persona-specific photo assignment, animated gold light/wing treatment and the separate peacock-feather emblem are present on `main`. The shared Living Identity / Identity Bridge services provide identity-state and event synchronization; they do not provide a complete 3D body, a facial rig, a verified personal voice model or real lip-sync.

The next work must extend the same shared identity source rather than introduce a competing splash, photo store or voice engine. The motto remains:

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

1. The active v161 welcome in `index.html` creates the `#haldo-v161-welcome` overlay and wraps the real app launch through `HalDo.Launch`. It displays the selected local image from `HalDo.PersonalPhotoLibrary`; `logo.png` remains the unchanged fallback. The overlay contains the gold SVG wing pair, app-specific copy, persona buttons and an explicit continue action.
2. v163 decorates that same overlay with a radiant sun, particles, animated wing / portrait movement, and a reduced-motion fallback.
3. v164 decorates the selected portrait with a golden aura, light ring, glints and wing movement. It also creates a distinct `.h164-peacock-fan` SVG layer behind the portrait. This remains a 2D/SVG composition, not a fully rigged 3D character.
4. The Welcome supports six persona choices (AI, KI, Jarvis, Cyborg, Robot and Hologram) with locally stored photo assignments under `haldo_welcome_persona_photos_v1`. The defaults use four approved photo derivatives; each persona can retain its own selected view. These are still 2D photo/presentation modes, not six independent 3D bodies.
5. The shared Living Avatar uses the personal-photo library, while Living Identity and the Identity Bridge synchronize identity modes and permitted events. They do not provide a facial rig, independently modeled body mesh, or lip-sync engine.
6. `splash.js` contains a separate animated peacock / sun intro. The inspected v161 section of `index.html` loads the v161, v162, v163, and v164 modules but does not show a `splash.js` include. Keep it inactive unless a later complete script inventory proves it is intentionally used elsewhere.
7. Both v163 and v164 already include reduced-motion CSS. Any new animation must preserve that behavior and avoid competing transforms on the same SVG / portrait elements.

### Next implementation sequence

- First make a complete script / welcome lifecycle inventory and verify the actual order and launch paths; do not activate `splash.js` as a second overlay.
- Preserve the implemented peacock-feather SVG as a separate background layer and keep the original `logo.png` byte-unchanged as the fallback asset.
- Continue testing all six persona selections, their independent local photo assignments, decoded image paths, reduced-motion behavior, mobile layout and missing-image fallback.
- Audit every A–Z app launch route separately; do not infer universal app-Welcome coverage from the shared shell test alone.
- Treat a personal 3D body, facial rig, verified voice greeting and lip-sync as later independent deliverables requiring appropriate assets, permissions and end-to-end tests.

**Audit boundary:** This is a source inspection, not a browser execution test. No runtime code, image asset, or splash behavior was changed by this audit.


## 11. Follow-up Source Audit — 2026-12-10

Additional source-level inspection of the complete current index.html script tail and the v164 emblem module confirmed:

- The v161 welcome is defined before the v162 identity scripts, v163 motion script, and v164 emblem script. The v163 and v164 files are loaded once in the inspected tail.
- The welcome is created by the v161 script after a short timeout; the v164 module observes DOM changes and decorates that same overlay. This is a single shared overlay path in the inspected code, not a reason to activate a second splash.
- The current index.html tail continues to include application scripts after the welcome modules. The existing welcome build-contract test explicitly asserts that </body> and </html> are the final document closers.
- The v164 module wraps the existing portrait in .h164-emblem; it does not replace the image source. The outer emblem has its own float animation while the portrait has a separate brightness/saturation animation.
- **Historical interaction concern — corrected in current source:** v163's portrait float animates only `transform`, and v164 places the glow animation on the emblem wrapper instead of animating `filter` on `.h161-portrait`. The photo-avatar browser test proves image assignment and decoding, but a dedicated computed-style regression for all persona filter states is still a useful follow-up.
- The existing scripts/test-welcome-build-contract.mjs checks script ordering, asset preservation contract, reduced-motion declarations, module syntax, and other source contracts. It does not currently test persona-filter rendering, visual overlap, actual app launch, or browser console output.
- The inspected v161–v164 script tail contains no splash.js include. Repository code search did not surface a second active include in the default-branch results. Do not activate it without a complete runtime dependency check.

### Required next correction / proof

1. Keep portrait light/glow effects on the emblem wrapper and preserve the persona-specific appearance on the actual photo.
2. Add a computed-style browser assertion for persona filters and reduced-motion behavior so the source-level separation remains protected.
3. Extend launch-path coverage across the registered apps; the shared welcome test does not by itself prove every app-specific greeting.
4. Keep any later 3D avatar, facial rig, voice or lip-sync work separate, source-backed and independently accepted.

**Historical verification boundary (10.12.2026):** The two source audits above did not themselves run a browser test. The later browser/CI evidence is recorded in section 12.


## 12. Verified implementation update — 16.12.2026

### Present on `main`
- The universal v161 Welcome uses the shared `js/haldo-personal-photo-library.js` and displays one of four approved local WebP derivatives under `assets/avatars/personal/`. The original `logo.png` is unchanged and remains the image fallback.
- `js/haldo-welcome-motion.js` stores separate persona-photo assignments locally under `haldo_welcome_persona_photos_v1`. AI, KI, Jarvis, Cyborg, Robot and Hologram have independent assignment slots; the default views use the four approved photographs.
- `js/haldo-angel-emblem.js` creates the gold aura, orbiting light and the separate `.h164-peacock-fan` SVG layer behind the selected portrait.
- The shared Living Avatar and app-window photo companion use the same local photo library. This is a shared 2D photo identity, not an independently rigged body.

### Browser and CI evidence
- [Welcome Experience — run 49672950258](https://github.com/haldoaios-Official/HalDo/actions/runs/49672950258): successful static Welcome / motion / identity / syntax contract.
- [Living Personal Photo Avatar — run 49672950283](https://github.com/haldoaios-Official/HalDo/actions/runs/49672950283): successful Chromium regression for the real shell photo avatar, photo selection, image decoding, fallback and shared Voice Hub contract.
- [Shared app-window portrait / Experience regression — run 49450901026](https://github.com/haldoaios-Official/HalDo/actions/runs/49450901026): successful browser regression for the shared Experience / window / personal-photo integration.
- The runs above were on the immediately preceding `main` code; the subsequent Glass Preset merge did not change the Welcome, photo-library or Living Avatar files.

### Still open — do not imply completion
- A full personal photorealistic 3D body or independently rigged Golden Angel.
- Distinct full-body Android, Robot, Cyborg and Hologram models.
- Validated facial rigging, eye/mouth blend shapes and phoneme-level lip synchronization.
- A verified personal voice model and end-to-end multilingual TTS/STT coverage.
- Browser proof for every A–Z app-specific welcome route, not just the shared shell.


## 12. App-Welcome launch router — PR #328 status (22.12.2026)

The open implementation PR [#328](https://github.com/haldoaios-Official/HalDo/pull/328) reuses the existing v161 welcome and its personal photo / persona layers. It does not create a second splash screen or identity store.

- `js/haldo-app-welcome-router.js` wraps the canonical launcher only after the app modules and their final route adapters have loaded.
- The router checks `H.SystemV157.canLaunch(appId)`; registry entries without a real route or handler do not receive a false app welcome.
- Repeated requests reuse one pending overlay. The original direct dispatcher remains available as `H.LaunchDirect` for explicitly internal flows.
- The primary app-welcome button closes through the existing transition and then dispatches the original launcher once.
- The secondary `Überspringen` button exists only on app-specific welcomes. It closes immediately and invokes the same idempotent completion callback once. It does not add a skip control to the one-time OS startup welcome.
- Chromium regression coverage checks confirmation and skip, including the real app workspace, exactly one dispatch and no duplicate overlay. The general Experience-System test covers primary confirmation and keyboard activation of Skip; the real Anatomy launch test uses app-only Skip with Enter, while the Arztbuch launch test confirms its own app welcome and the real encrypted vault UI.
- The A–Z runtime audit applies the same handler-backed Welcome contract to all 100 live AppStore entries at desktop and mobile viewports.

**First CI correction:** The initial run identified the malformed v161 Skip markup inside the Welcome HTML string. That was corrected and the Welcome/Identity integration contract then passed. Follow-up CI exposed stale tests that expected Anatomy and Arztbuch to open without their new app-specific welcome; those test paths were updated. The real Anatomy test reached the extensive 3D checks but timed out waiting for the animated primary CTA's overlay detachment; its real-app launch now exercises the immediate keyboard-accessible Skip path instead.

**Release boundary:** The current PR head is `298d6f37394347d36b767f6b439437711eeb3292`. Its CI runs have restarted and must finish successfully on this exact head. This is still a branch implementation, not a feature shipped on `main`, and not visual acceptance of every A–Z app. Do not mark the router as shipped until all required checks pass and the post-merge GitHub Pages deployment is separately verified.

## 13. Spoken OS welcome and live identity update — 24.12.2026

The OS-start welcome now greets the project owner personally with **„Willkommen, Halil Donma“** and identifies the selected HalDo role. The new **„Begrüßung anhören“** control is an explicit user action; it delegates speech to the existing shared Voice Hub and can stop playback through that same API. There is no automatic microphone access or autoplay. The welcome portrait stage reflects the shared listening, thinking, speaking and idle states with restrained light / waveform movement and respects reduced-motion preferences.

Normal app launches remain direct under the OS-startup-only policy introduced by the merged Experience menu work. This avoids stacking a second full-screen greeting over each app window. The same compact identity and help belong inside the relevant app workspace.

The Music and Video Live Production World now exposes six compact photo-backed role shortcuts (AI, KI, Jarvis, Cyborg, Robot and Hologramm). Each shortcut opens the canonical HalDo.LivingAvatar window, and the same Identity Bridge activity events drive its visible presence state. Persona images reuse the saved local Welcome photo assignments from HalDo.PersonalPhotoLibrary; no face is fabricated and no duplicate avatar engine is introduced.

**Boundary remains unchanged:** these are living 2D personal-photo presentations with light / breathing / state effects. They are not independent photorealistic 3D bodies, a facial rig or phoneme-accurate lip-sync. A validated personal voice model and a real singing-voice provider remain separate future deliverables.

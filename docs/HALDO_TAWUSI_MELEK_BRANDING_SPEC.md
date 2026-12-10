# HalDo Living Brand — Tawûsî Melek-Inspired Art Direction

**Project:** HalDo AI OS Pro Max Professional  
**Brand owner:** Halil Donma · HalDo  
**Status:** Design specification / implementation not yet verified  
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

This document records the approved direction only. It does **not** mean that new artwork, a 3D model, voice greeting, lip-sync, or runtime integration has already been created or tested.

The existing Living Identity Engine and welcome experience are starting points to audit and extend. The motto remains:

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

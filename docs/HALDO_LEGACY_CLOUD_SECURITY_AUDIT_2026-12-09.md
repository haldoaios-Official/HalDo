# HalDo legacy cloud credential and avatar storage audit — 2026-12-09

## Scope

The seven legacy pages `ai.html`, `holo.html`, `human.html`, `robot.html`, `cyborg.html`, `avatar-test.html` and `bild-studio.html` were reviewed for embedded JSONBin credentials, remote chat/avatar synchronization, and local data dependencies.

## Finding and correction

The five AI/avatar chat pages shared a public JSONBin master-key header and remote create/read/write functions. The remote payload included chat history and the Groq provider key. `avatar-test.html` had a separate cloud-bin contract and could upload chat/avatar state. `bild-studio.html` carried the same master-key header and displayed a false cloud-connected state even though its gallery uses local IndexedDB.

The current-main security candidate removes the embedded credential, JSONBin URL/header references and active cloud network functions from all seven pages. Compatibility no-op functions retain existing event call-sites but only show `Lokal · Sync aus`. Old local bin identifiers are removed from localStorage; this only removes the browser-side pointer and does not delete or revoke any remote resource.

The five shared avatar pages continue to store preferences, chat history and photo references locally under the existing keys. The legacy `groqKey` field is ignored during migration and omitted from every subsequent local save. `avatar-test.html` keeps `haldo_photo_v6` for local chat/avatar data but omits the provider key. Bild Studio keeps its IndexedDB gallery and image store.

## Required verification

- `scripts/test-legacy-cloud-safety.mjs`: no embedded credential, endpoint or master-key header; inline script syntax; local-only status; provider-key exclusion; local photo/chat/IndexedDB contracts.
- `scripts/test-legacy-cloud-safety-browser.mjs`: real Chromium startup for all seven pages; local chat/photo retention; legacy-key sanitization; stale pointer removal; no JSONBin network requests; no uncaught page errors; IndexedDB gallery round-trip.

## Security boundary

The exposed master credential was present in the public Git history. Removing it from the current files does not invalidate it or erase past Git objects. The provider-side credential must be revoked/rotated independently. Existing remote bins are not deleted by this patch. The browser-only pages remain standalone legacy interfaces and are not promoted to full HalDo app acceptance by this security fix.

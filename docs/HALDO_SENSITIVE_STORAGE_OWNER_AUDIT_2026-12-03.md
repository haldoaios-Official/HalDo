# HalDo sensitive storage owner audit — 2026-12-03

Status: read-only audit of the current `main` snapshot at `c6f13b08c864b6c84f34e41e3921cceb7ca417fe`. No app code, data keys, schemas, or stored records were changed by this audit.

## Scope and evidence

Reviewed the active main-shell implementations in `index.html` for AI Memory, Voice Memos, Budget, and HalDo Documents Pro. The purpose is to trace each app's actual persistence boundary before changing it.

## Findings

### 1. AI Memory — high priority

Active owner: `HalDo.Memory` in the main-shell `index.html`, key `haldo_memory_v1`.

- The save adapter returns the boolean from `HalDo.Store.set`, but add/delete handlers ignore it and continue with success feedback or a re-render.
- Add currently re-renders after a failed write, which discards the unsaved text.
- Saved `m.text` is interpolated directly into `root.innerHTML`. Memory text is user-controlled and must be rendered as text, not interpreted as HTML. This is a stored DOM-injection risk.
- Existing records use objects with `text` and `ts`; preserve that shape and key.

Required correction and tests:
1. Render memory text through `textContent` or a context-safe escaping helper.
2. Use `setOrThrow` or explicitly check `set() === true`.
3. On quota failure, keep the draft visible, do not play success feedback, and do not mutate the visible list as if saved.
4. Verify create/delete failure, successful retry, legacy record read, and a payload containing HTML/script-like text rendered literally.

### 2. Voice Memos — high priority

Active owner: `HalDo.VoiceMemos` in the main-shell `index.html`, key `haldo_voicememos_v1`.

- Audio is converted to a Base64 data URL and stored in localStorage. This is subject to localStorage quota limits and duplicates the binary payload as text.
- The recording completion callback ignores the result of `save(arr)`; the UI re-renders as if the memo was persisted.
- Delete also ignores the write result and re-renders regardless.
- The MediaRecorder lifecycle is local to the render closure. Re-rendering while recording can replace controls and handlers; close/cancel lifecycle and recorder cleanup need explicit testing.
- No evidence in this audit establishes encryption. Audio is sensitive personal content and should not be described as encrypted.

Required correction and tests:
1. Test quota failure on recording completion and delete; never report success unless persistence completes.
2. Preserve recoverable recording data and present a clear retry/export path when persistence fails.
3. Ensure microphone tracks stop on completion, failure, and window close.
4. Evaluate a dedicated IndexedDB Blob store as a separate migration proposal; do not silently change the current key or discard existing Base64 records.
5. Verify playback and legacy Base64 records remain readable.

### 3. Budget — high priority

Active owner: `HalDo.Budget` in the main-shell `index.html`, key `haldo_budget_v1`.

- Add and delete handlers ignore the boolean result of `HalDo.Store.set`.
- Add clears the form by re-rendering and plays success feedback even if storage returns false.
- The amount check uses `!a`, so zero is rejected but negative values and non-finite edge cases are not explicitly validated. Validate a finite positive amount before writing.
- Entry titles are interpolated into `innerHTML`; user-controlled titles should be escaped or rendered as text.
- Existing record shape is `{title, amount, type, ts}`; preserve it and the key.

Required correction and tests:
1. Validate finite positive amounts and accepted transaction types.
2. Check storage success before clearing inputs, rendering a new balance, or playing success feedback.
3. Keep the form and persisted balance unchanged on injected quota failure.
4. Verify add/delete retry, legacy record loading, and literal rendering of HTML-like titles.

### 4. HalDo Documents Pro — separate persistence boundary

Active owner: `H.DokumentePro` in the v156 main-shell module. Database: IndexedDB `haldo_documents_v156`, object store `documents`, key path `id`.

- This app does not use the shared localStorage record store for file blobs. It has a dedicated IndexedDB transaction wrapper and stores original `Blob` objects.
- Uploads are sequenced; the success notification occurs after the upload chain and refresh complete. A failed operation is surfaced as an error and the list is refreshed.
- The current implementation must retain its database name, version, object-store schema, Blob values, and existing records. Do not migrate Documents to `HalDo.Store`.
- Metadata CSV export is not a full document backup; the UI already distinguishes this from downloading original files.

Required tests before changing this owner:
1. IndexedDB open/blocked/error behavior.
2. Transaction abort on put/delete/favorite/rename.
3. Multi-file upload where one file fails; report partial success accurately and refresh actual persisted records.
4. Verify Blob bytes and original downloads after reload.
5. Verify existing database records remain readable.

## Cross-app acceptance rules

- No key rename, schema change, record deletion, or automatic storage migration in this audit.
- Use the existing `HalDo.Store` contract for localStorage apps: `setOrThrow` for must-succeed writes, or check the boolean result of `set`.
- Build next state separately; only publish it to UI/in-memory state after persistence succeeds.
- Do not claim encryption, cloud sync, or secure backup unless those properties are independently implemented and tested.
- Test the actual `index.html` shell in Chromium with injected storage failures, then verify successful retry and legacy data compatibility.
- Passing this storage audit is not full app acceptance.

## Next implementation order

1. AI Memory: safe text rendering and transactional save/delete.
2. Budget: input validation, safe title rendering, and transactional save/delete.
3. Voice Memos: quota-failure recovery and recorder lifecycle; separately assess IndexedDB Blob migration.
4. Documents: retain IndexedDB architecture and add transaction-level regression coverage.

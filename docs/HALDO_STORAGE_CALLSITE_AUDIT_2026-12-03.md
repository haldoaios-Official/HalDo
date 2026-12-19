# HalDo storage call-site audit — 03.12.2026

Status: read-only inventory plus a targeted migration batch on branch `fix/active-app-storage-failure-handling-2026-12-03`. No files are being removed.

## 1. Active main-shell boundary

The current `index.html` has exactly one active `HalDo.Store` object assignment. Its write contract is documented in [HALDO_STORAGE_CONTRACT.md](./HALDO_STORAGE_CONTRACT.md).

The shell loads a small set of external scripts directly: Three.js support, the identity/welcome modules, Music Studio portability and Music Studio, Video Studio, System Center and Jarvis. The rest of the current application surface is largely registered by inline scripts in `index.html`.

A source scan found 47 write-call expressions in `index.html` at the audit snapshot. This is a source-call count, **not** a count of 47 distinct live apps: the file contains historical/overwritten module blocks, including an earlier Notes implementation which is shadowed by the later active Notes module. Each call site must be mapped to its final owner and launch route before migration.

The separately present root files `apps.js`, `app-manager.js`, `runtime.js`, `router.js`, `storage.js`, `store.js`, and the many standalone root app scripts are not directly included as script sources by the current `index.html`. This does not prove that they are unused by every legacy HTML page or test. They are retained; they are not deletion candidates on this evidence.

## 2. Targeted high-risk corrections in this branch

| Area | Data / impact | Correction in this branch | Verification required |
|---|---|---|---|
| Notes | Personal text; create, edit and delete | Uses `setOrThrow`; failed actions keep the editor open and show an error | Quota failure, unchanged old data, successful retry |
| Journal | Private journal entries and mood | Uses `setOrThrow`; failed create/delete is reported and the draft remains visible | Quota failure, unchanged old data, successful retry |
| API-Key Manager | Provider credentials | Uses `setOrThrow`; failed save/delete is reported. UI now says localStorage is unencrypted and JSON export contains plaintext keys | Injected write failure, retained input, correct successful retry |
| Camera | Photo data URLs in localStorage | Uses `setOrThrow`; no success feedback after failure | Failed photo write plus successful retry |
| v165 Bibliothek | User-created library records | Checks `Store.set` boolean; failed form submission does not clear the form | Failure keeps values; retry persists exactly one item |
| v166 Haushaltsmanager | Household tasks and assignments | Checks `Store.set` boolean; failed form submission does not clear the form | Failure keeps values; retry persists exactly one task |

The test harness is `scripts/test-native-media-studios-main-shell.mjs`, which loads the real `index.html` and injects browser storage failures. This branch is not accepted until its GitHub Actions run passes the new cases and the existing Music, Video, Jarvis, ZIP-portability, Arztbuch, System Center and Anatomy regressions.

## 3. Remaining main-shell groups — migration backlog

The scan also identified these writer families. The table records the next audit priority, not an assertion that every entry is presently broken.

| Priority | Main-shell area / keys | Why it needs owner-level review |
|---|---|---|
| High | Budget/Finanzen, Fitness, Water, Sleep, Mood, Memory, Documents, voice memos | Personal, financial or health-related records; callers often use helper functions that return the `Store.set` result but UI handlers may ignore it |
| High | v153 Reminders, v155 Tasks/Calendar, v156 Contacts/Documents | Some `storeSet` / `writeStore` wrappers only catch thrown exceptions. The active compatibility `Store.set` returns `false` instead of throwing, so those wrappers must explicitly inspect the result or verify a read-back |
| Medium | generic List/Text/Fallback apps, Projects, Time Tracking, Sticky Notes, Bookmarks, Clipboard, Flashcards, Trip Planner, Packing | CRUD and status changes must not clear user input or show success when persistence failed |
| Low | Theme, Avatar mode, language, accent palette and visual preferences | Lower data-loss impact, but should still restore the prior selection or display a save error |

The v154 helper performs a JSON read-back comparison and is a useful temporary compatibility guard. The v153/v155/v156 helpers that call `H.Store.set(...); return true;` are not sufficient under the boolean contract and remain migration targets.

The generic `store.set` calls inside app modules are not assumed to be the same implementation as `HalDo.Store.set`. Their factory/owner must be traced before any code changes.

## 4. Separate legacy storage implementations

The repository also contains a versioned `HalDo.Storage` layer in `storage.js` (prefix `haldo_v150_`) and a standalone `store.js` adapter. They are separate interfaces and key spaces from the active `index.html` `HalDo.Store` contract. The legacy runtime, router, registry and app-manager need a separate dependency audit, including which legacy HTML pages load them.

No adapter, standalone page, old version snapshot or data key should be removed or renamed as part of this migration without a reference and data-compatibility audit.

## 5. Rules for subsequent batches

1. Trace the final active owner and the real launcher path.
2. Identify the data key, sensitivity, current format and any legacy reader.
3. Preserve the existing schema and key unless a migration is separately designed.
4. Use `setOrThrow` for transactions and `set` only when the caller checks `true/false`.
5. Do not clear the form, replace current in-memory state, or show success until the write succeeds.
6. Inject quota/serialization failures in the real main shell and verify rollback/retry.
7. Update the acceptance evidence only for the tested scope. A passing storage regression is not full app acceptance.

## 6. API-Key-Manager – sicherer Zielpfad und Legacy-Abgrenzung

| Bereich | Aktueller Befund | Ziel / nächster Nachweis |
|---|---|---|
| API-Key Manager | Bisherige lokale Provider-Schlüssel liegen unverschlüsselt in Browser-LocalStorage; JSON-Export gibt Klartext aus. | Der Branch feat/haldo-account-api-platform-20261217 ersetzt das Eingabe-/Exportformular durch einen fail-closed Providerkatalog. Alt-Key-Namen werden angezeigt, geheime Werte nicht. Löschen nur nach Bestätigung. |
| Multi-User-/Tenant-Auth | In main nicht implementiert; Worker gibt für Login-/Chat-Provider-Grundlage 503 aus. | Serverseitige Auth-/Tenant-Prüfung ist nötig; Browser-LocalStorage und DataVault-Namespaces sind keine Mandantengrenze. |

Die lokalen Key-Einträge werden nicht automatisch gelöscht oder beim externen Anbieter widerrufen. Neue Schlüssel dürfen erst nach dem Auth-/Vault-Backend verbunden werden.

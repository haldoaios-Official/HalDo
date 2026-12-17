# HalDo storage write contract

Status: strict API merged into `main` on 03.12.2026 via PR #58 (`c6f13b08c864b6c84f34e41e3921cceb7ca417fe`). Further app-by-app migration remains ongoing.

## API

The active `HalDo.Store` in `index.html` exposes two explicit write paths:

- `HalDo.Store.set(key, value)` returns `true` after a successful write and `false` when serialization or browser storage fails. It logs the failure for diagnostics and preserves compatibility with older modules that do not yet handle exceptions.
- `HalDo.Store.setOrThrow(key, value)` returns `true` after a successful write and throws on serialization or storage failure. The original browser error name is preserved, including `QuotaExceededError`.

`HalDo.Store.remove(key)` returns `true` or `false` according to whether removal succeeded.

## Required usage

Use `setOrThrow` for operations where a caller must not continue unless the new state is durable, especially multi-step imports:

1. Validate and prepare the complete next state without replacing the active state.
2. Persist it with `setOrThrow`.
3. Only after the write succeeds, switch the in-memory state and render the imported project.
4. If the write fails, keep the previous active state and roll back any staged assets.

For ordinary interactive settings, callers may use `set`, but must check its boolean result before showing a success message or discarding an unsaved value.

Do not claim that a project, preference, or record was saved merely because serialization completed or a write function returned without an exception. Use the result of the actual storage operation.

## Migration note

The compatibility method `set` is retained because many existing apps still use it without checking a return value. Those older call sites are not thereby considered fully migrated. Critical apps should move to the strict contract and add failure-path tests before being marked accepted.


## Active-shell migration note — 03.12.2026

The main shell has one active `HalDo.Store` implementation in `index.html`. The current contract is shared by the inline app modules and the separately loaded Music Studio, Video Studio, System Center and Jarvis modules.

A first targeted migration batch is being prepared for:
- Notes and Journal: strict writes; failed create/edit/delete actions stay in the editor and display an error.
- API-Key Manager: strict writes; failed save/delete actions are not reported as successful. The interface now warns that browser localStorage is not encrypted and JSON export contains plaintext keys.
- Camera: strict photo add/delete writes; no success sound or success message after a failed write.
- v165 Bibliothek and v166 Haushaltsmanager: check the boolean result and keep an unsaved form visible on failure.

These changes are not considered accepted until the main-shell Chromium regression verifies both the injected storage-error path and a successful retry for each migrated app.

Older inline app families and the separate legacy module framework still need their own owner-by-owner migration. Do not change their storage adapters simply because they use a similarly named `store.set` function.

## API-Key Manager und Mehrbenutzer-Sicherheitsgrenze – 17.12.2026

Der bisherige API-Key-Manager wird durch die neue API & Provider Center-Oberfläche auf einen fail-closed Status-/Katalogmodus umgestellt. Sie nimmt keine Provider-Schlüssel entgegen, speichert keine neuen Secrets und bietet keinen Klartext-JSON-Export. Der alte Speicher haldo_haldo_api_keys_v1 kann noch vorhandene Klartextwerte enthalten; die UI zeigt nur Providernamen und erlaubt nach ausdrücklicher Bestätigung das Löschen dieser lokalen Kopie. Das Löschen widerruft keinen Provider-Key beim externen Anbieter. Diese Korrektur ist auf einem Draft-Branch und noch nicht auf main.

Ziel: BYOK und HalDo-Betreiber-Secrets serverseitig verschlüsseln; HalDo-interne API-Tokens nur gehasht, scopebegrenzt und widerrufbar speichern. Der lokale DataVault ist weiterhin ein persönlicher gerätegebundener Tresor, kein Multi-User- oder Tenant-Backend.

# HalDo storage write contract

Status: introduced on `fix/core-storage-window-lifecycle-2026-12-03`; pending browser CI and review.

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

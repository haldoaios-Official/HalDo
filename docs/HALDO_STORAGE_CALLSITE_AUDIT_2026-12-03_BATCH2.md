# HalDo storage call-site audit — batch 2

Date: 2026-12-03  
Scope: active main-shell modules v153, v155, and the Contacts module in v156. This is a targeted audit, not a declaration that all HalDo apps have been migrated.

## Findings before this batch

The shared HalDo.Store contract returns false for a failed legacy write and exposes setOrThrow() for callers that must stop immediately. Several active app adapters wrapped Store.set() in try/catch and returned true without inspecting the boolean result. Because Store.set() reports failures as false rather than throwing, these adapters could report success after quota or storage failures.

The affected active modules were:

- v153 Reminders and Shopping List: create paths checked the adapter result, but the adapter ignored false; edit, delete, completion, and list-clear paths also continued to render or show success without consistently checking persistence.
- v155 Tasks and Calendar: the adapter ignored false; task completion/edit/delete and calendar deletion had paths that rendered or announced success after an unsuccessful write.
- v156 Contacts: the adapter ignored false; the module mutated its in-memory contact array before confirming the new state was stored. This affected create/edit, favorite, delete, and import operations.
- v154 Driving School already serializes and reads back the stored progress to verify the write. v154 encrypted Arztbuch vault and v156 Documents use separate persistence mechanisms and were not changed in this batch.

## Changes in this batch

- Moved v153/v155/v156 preference and record writes to setOrThrow() with a compatibility fallback that treats Store.set() === false as failure.
- v153 Reminder notifications are emitted only after the notified marker is successfully stored. Reminder and Shopping edit, toggle, delete, and clear paths stop on failure and re-render the last persisted state.
- v155 Tasks and Calendar now stop the success path when persistence fails. A failed task state update, edit, or delete restores the last persisted rendering.
- v156 Contacts now build a separate next-state array, persist it, and only then replace the in-memory array. A failed write leaves existing contacts and the active form intact. Language preference changes are also committed only after the preference write succeeds.
- No localStorage keys, schemas, or record formats were renamed. No files or historical app versions were removed.

## Verification

A new Playwright regression runs the actual index.html in Chromium and injects QuotaExceededError at the underlying browser storage boundary. It exercises failed writes and successful retries for the five app surfaces, including form retention, task/reminder/shopping status rollback, calendar delete behaviour, and contact create/favorite/delete transaction boundaries.

The batch is not considered accepted until its GitHub Actions run passes on the exact branch head. The results are recorded in the associated pull request; this audit file itself does not claim that a test passed before the workflow has completed.

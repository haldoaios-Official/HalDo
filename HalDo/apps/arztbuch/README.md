# HalDo Arztbuch Pro Max Professional

## Canonical runtime module

- Active source: `haldo-arztbuch.js`
- OS entry: the central `index.html` shell loads this module once from `./HalDo/apps/arztbuch/haldo-arztbuch.js`
- Stable app entry: `window.HalDo.Arztbuch.open()`
- Version retained: `154.3.0`
- Encrypted vault key retained: `haldo_v154_arztbuch_encrypted_vault`

The module was extracted from the active v154 Arztbuch implementation in the main shell. The legacy root-level `arztbuch.js` is not used as the new active module; it remains untouched to avoid changing legacy consumers or silently replacing its contents.

## Preserved capabilities

The extraction preserves the existing encrypted browser vault, AES-GCM-256 encryption, PBKDF2-SHA-256 key derivation, passphrase validation, encrypted import/export, legacy vault compatibility, patient and case records, linked medical records, field validation, rollback on failed writes, and lock/unlock lifecycle.

No second Arztbuch engine or new storage namespace is introduced. Existing encrypted records stay at the same key and retain their existing schema. The app remains a personal browser vault; this migration does not add a backend, multi-user access, practice authentication, or medical certification.

## Verification

The Arztbuch workflow runs:
- canonical module path and source-uniqueness contract
- JavaScript syntax validation
- encrypted vault browser regression
- security/error-edge browser regression
- legacy vault compatibility regression
- patient and case management browser regression

All browser fixtures use synthetic test records. Do not treat the tests as authorization to store real patient data in an unreviewed deployment.

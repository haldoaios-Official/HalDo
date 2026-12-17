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

## Zusatznachweis 16.12.2026 – Dokumente, Einwilligungen und Überweisungen

Die aktive Arztbuch-Haupt-Shell zeigt getrennte Bereiche für Dokumente, Überweisungen und Einwilligungen. Die Chromium-Regressionssuite `scripts/test-arztbuch-documents-consents-referrals-browser.mjs` bestand am 16.12.2026 mit **10/10 Prüfungen** im Inventar-Workflow [#49838859614](https://github.com/haldoaios-Official/HalDo/actions/runs/49838859614), geprüft auf PR-Head `cfde3d6e9eb430e24067082af1307ba5bc6fa91d` mit dem damaligen Main-Code als Basis.

Nachgewiesen sind synthetische PDF-/Bild-/Textanhänge im bestehenden AES-GCM-Tresor, Dateisignatur-/Größenvalidierung, bytegenaue entschlüsselte Downloads, interne Druckhinweise, bestätigte Einwilligungen mit begründetem Widerruf, unveränderliche widerrufene Einwilligungen, klar nicht-offizielle Überweisungsentwürfe, Löschschutz für verknüpfte Patienten/Fälle und Rollback fehlgeschlagener Tresorschreibvorgänge.

**Grenze:** Dies ist ein technischer Teilnachweis mit Testdaten, keine Freigabe für echte Patientendaten, keine elektronische Signatur, keine offizielle Übermittlung/Überweisung, keine Praxis-/Krankenkassenanbindung und kein Mehrbenutzer-Backend. Alle neun individuellen Arztbuch-Release-Gates bleiben offen.

**Snapshot-Herkunft:** Dieser Dokumentationszweig wurde auf `main`-Commit `51de71ae26634850c1f64f60ef1cc080a0faff76` aufgebaut. Der zusätzliche 10/10-Browsernachweis stammt aus dem früheren CI-Commit `cfde3d6e9eb430e24067082af1307ba5bc6fa91d`; Arztbuch-Laufzeitdatei und Testskript sind in beiden Ständen inhaltlich identisch. Der Projektkatalog weist auf den genannten Main-Ausgangscommit.


## Getrennte App-Einstiegspunkte (17.12.2026)

Die Haupt-Shell stellt zwei getrennte, kanonische Einstiege bereit:

- `window.HalDo.Arztbuch.open()` öffnet den eigenständigen Arztbuch-Tresor mit Passphrase-Sperrbildschirm, AES-GCM-Speicherung und den persönlichen Dokumentationsbereichen.
- `window.HalDo.Anatomy3D.open('overview')` öffnet die Anatomie-Arbeitsfläche mit der Übersichtskarte **Farbige Anatomie**.
- `window.HalDo.Anatomy3D.open('anatomy')` öffnet direkt den Farbige-Anatomie-/Human-Atlas-Arbeitsbereich.
- `window.HalDo.Anatomy3D.open3D()` bleibt der eigene Start für die zusammengesetzte 179-GLB-Knochenreferenz.

**Wichtig für Integrationen und Tests:** `H.Arztbuch` und `H.Anatomy3D` sind keine austauschbaren APIs. Die Anatomy-Runtime stellt eine ältere Kompatibilitätszuordnung bereit; das danach geladene kanonische Arztbuch-Modul belegt `H.Arztbuch` mit dem echten verschlüsselten Tresor. Tests müssen deshalb den Tresor über `H.Arztbuch.open()` und die Farbige Anatomie über `H.Anatomy3D.open()` starten. Ein Rückschluss auf die jeweils andere App über denselben Funktionsnamen ist nicht zulässig.

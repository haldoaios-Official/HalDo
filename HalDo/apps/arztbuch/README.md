# HalDo Arztbuch Pro Max Professionell

## Kanonische App-Integration

- Stabile App-ID: `arztbuch`.
- Aktive Implementierung: `haldo-arztbuch.js`.
- Die Root-Hauptshell `index.html` lädt dieses Modul genau einmal über `./HalDo/apps/arztbuch/haldo-arztbuch.js`.
- Der bisherige Inline-v154-Arztbuchcode wurde in dieses Modul ausgelagert. Der App-Einstieg `H.Arztbuch.open()`, die Zusammenfassungs-API und das bestehende Tresor-/Legacy-Schema bleiben erhalten.
- Der gemeinsame HalDo-Kernel, die Fensterverwaltung, Benachrichtigungen und `H.Store` werden weiterverwendet; es gibt keine zweite Shell und keinen zweiten Tresor.

## Im Browservertrag geprüfte Funktionen

- Verschlüsselten lokalen Tresor anlegen, sperren, entsperren und nach Reload wieder öffnen.
- Passwortvalidierung und Fehlerbehandlung bei falschem Passwort, ungültigen oder beschädigten Tresordaten.
- AES-GCM-256 für Tresordaten und PBKDF2-SHA-256 zur Schlüsselableitung; die Browserprüfungen bestätigen, dass Patientendaten nicht im Klartext im gemeinsamen Store abgelegt werden.
- Bestehende Legacy-v1-Datensätze einlesen und in den neuen Tresor übernehmen; die ursprüngliche Legacy-Kopie bleibt für die Kompatibilität erhalten.
- Patienten und Fälle, Termine, Medikamente, Allergien, Labor- und Vitalwertdokumentation, Pflegeeinträge, Dokumente, Überweisungen, Einwilligungen, Impfungen und Notizen.
- Validierung von Pflichtfeldern und Eingabewerten, sichere Textdarstellung und nachvollziehbare Fehlerzustände.
- Speicherfehler und beschädigte Daten führen nicht zu einer vorgetäuschten erfolgreichen Speicherung.

## Medizinische Grenzen

- Vitalwerte sind Dokumentation. HalDo Arztbuch diagnostiziert keine Krankheiten und bewertet Vitalwerte nicht als medizinische Diagnose.
- Die Anwendung ersetzt keine ärztliche Beratung, Behandlung oder Notfallversorgung.
- Daten bleiben im lokalen Browserprofil und werden nicht automatisch in eine Cloud übertragen.
- Die 3D-Anatomie ist eine eigenständige App; Arztbuch-Karten oder Links sind kein Nachweis eines vollständigen Anatomieatlases.

## Verbindliche Tests

- `scripts/test-arztbuch-vault-browser.mjs`: Tresor anlegen, entsperren, Kernfunktionen und Reload-Persistenz.
- `scripts/test-arztbuch-vault-edge-cases.mjs`: fehlerhafte Passwörter, beschädigte Daten, ungültige Einträge, Klartext-/Speichergrenzen.
- `scripts/test-arztbuch-legacy-vault-compat.mjs`: Legacy-v1-Kompatibilität und sichere Migration.
- `scripts/test-arztbuch-patient-case-browser.mjs`: Patienten-/Fallabläufe und Browserdarstellung.
- `scripts/test-arztbuch-module-path.mjs`: kanonischer Modulpfad und eindeutiger Shell-Import.

**Status:** eigenständiges, browsergetestetes Arztbuch-Modul mit lokal verschlüsseltem Tresor. Eine vollständige Produktabnahme über alle geplanten medizinischen Funktionen, Mobile-/Barrierefreiheit und klinische Freigabe ist damit noch nicht behauptet.

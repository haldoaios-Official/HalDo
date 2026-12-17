# HalDo Fitness Pro

## Kanonische Integration

- Aktives Haupt-Shell-Modul: `HalDo/apps/fitness/haldo-fitness.js`.
- Die Root-`index.html` lädt dieses Modul separat; die alte Inline-Implementierung ist aus der Haupt-Shell entfernt.
- Die bestehende A–Z-ID `fitness` und ihre statische Kategorie-D-Zuordnung bleiben erhalten. Das Modul macht diese vorhandene ID genau einmal in der dynamischen Live-Registry sichtbar; es entsteht weder eine zweite ID noch eine zweite Kategorie-Platzierung.
- Der historische Root-Eintrag `fitness.js` bleibt für den alten Runtime-/Registry-Einstieg erhalten; er wird von der aktuellen Root-`index.html` nicht als zweite Fitness-Implementierung geladen.

## Kernfunktionen

- Übersicht mit heutigen Schritt-, Wasser- und Trainingseinträgen.
- Trainingseinheiten mit Plan, Dauer und Notiz protokollieren; Verlauf anzeigen.
- Schritte manuell erfassen und Tagesziel speichern.
- Wasser-Gläser manuell erfassen und Tagesziel speichern.
- Gewichtseinträge mit Verlauf, Löschen und Bereichsvalidierung.
- BMI-Rechenwert mit Eingabevalidierung und sichtbarem Hinweis, dass er keine Diagnose darstellt.
- Versionierter JSON-Backup-Export und sichere JSON-Wiederherstellung als nicht-destruktives Zusammenführen; identische Datensätze werden übersprungen, ID-/Tageswertkonflikte blockieren den Import.
- CSV-Aktivitätsexport mit Neutralisierung formelartiger Notiztexte.
- Migration alter `haldo_fitness_v1`-Trainingseinträge in den neuen app-scoped Speicher. Die alte Quelle bleibt als Sicherheitskopie erhalten.

## Daten- und Funktionsgrenzen

- Schritt- und Wassermengen sind manuelle Eingaben; die App misst keine Sensoren oder Wearables.
- Fitnessdaten bleiben im lokalen HalDo-Browserprofil; es gibt keine Cloud-Synchronisierung.
- JSON-Backups sind unverschlüsselt, werden beim Import lokal geprüft und vor dem Speichern nur nach ausdrücklicher Bestätigung zusammengeführt. Der Import ersetzt keine vorhandenen Datensätze und führt keine automatische Konfliktauflösung durch.
- Das Modul ist ein Trainings-/Dokumentationswerkzeug und keine Diagnose-, Therapie- oder medizinische Empfehlung.
- Der dokumentierte Status ist **Teilnachweis (`partial`), nicht freigegeben**. Der Haupt-Shell-Browserlauf bestand 13/13 Prüfungen auf dem aktuellen Main-Commit `f57b2d6e4677bced655ed5fe1cfabe2e2020cbda` ([CI-Lauf](https://github.com/haldoaios-Official/HalDo/actions/runs/49815325549)). Belegt sind Registry/Launcher, Migration, Kernabläufe, Fehlerbehandlung beim Speichern, JSON-/CSV-Export, Reload-Persistenz und 390-px-Layout. Alle neun individuellen Release-Gates (Registry, Launcher, Kernabläufe, Datenlebenszyklus, Fehlerbehandlung, Sicherheit/Datenschutz, Responsive/Barrierefreiheit, Dokumentation und Release-CI) bleiben offen; der Browserlauf ist nur ein begrenzter technischer Teilnachweis.

## Tests

`scripts/test-fitness-browser.mjs` prüft den echten Haupt-Shell-Launcher, Registry/A–Z-Eindeutigkeit, Migration alter Einträge, Training, Schritte, Wasser, Gewicht, ungültige Werte, BMI-Hinweis, JSON-/CSV-Export, Reload-Persistenz, 390-px-Layout und Browserfehler.

`scripts/test-fitness-json-import-browser.mjs` prüft die versionierte Backupdatei, Vorschau ohne Schreibzugriff, Schreibfehler/Retry, Rückleseprüfung, idempotenten Import, Konfliktstopp, Schema-2-Kompatibilität sowie ungültige und zu große Dateien im echten Chromium-Haupt-Shell-Kontext.

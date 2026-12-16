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
- JSON-Datensicherung und CSV-Aktivitätsexport.
- Migration alter `haldo_fitness_v1`-Trainingseinträge in den neuen app-scoped Speicher. Die alte Quelle bleibt als Sicherheitskopie erhalten.

## Daten- und Funktionsgrenzen

- Schritt- und Wassermengen sind manuelle Eingaben; die App misst keine Sensoren oder Wearables.
- Fitnessdaten bleiben im lokalen HalDo-Browserprofil; es gibt keine Cloud-Synchronisierung.
- Das Modul ist ein Trainings-/Dokumentationswerkzeug und keine Diagnose-, Therapie- oder medizinische Empfehlung.
- Der Gesamtstatus ist **Teilweise browsergetestet (13/13 Chromium-Szenarien)** auf Main-Commit `4aaa6b4400b999bc5ce295cf07fafc99d703f464` ([Actions #49710106157](https://github.com/haldoaios-Official/HalDo/actions/runs/49710106157)). Der Test belegt den Launcher, Migration, Speicherfehler-Rollback, Training, manuelle Schritte-/Wassererfassung, Gewicht, BMI-Hinweis, Export, Reload-Persistenz und das 390-px-Layout. Alle neun individuellen Release-Gates sind weiterhin offen; dies ist keine vollständige Freigabe. Sensor-/Wearable-Messung und Cloud-Synchronisierung sind nicht implementiert.

## Tests

`scripts/test-fitness-browser.mjs` prüft den echten Haupt-Shell-Launcher, Registry/A–Z-Eindeutigkeit, Migration alter Einträge, Training, Schritte, Wasser, Gewicht, ungültige Werte, BMI-Hinweis, JSON-/CSV-Export, Reload-Persistenz, 390-px-Layout und Browserfehler.

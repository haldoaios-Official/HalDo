# HalDo Fitness Pro

## Kanonische Integration

- Aktives Haupt-Shell-Modul: `HalDo/apps/fitness/haldo-fitness.js`.
- Die Root-`index.html` lädt dieses Modul separat; die alte Inline-Implementierung ist aus der Haupt-Shell entfernt.
- Die stabile App-ID `fitness` und die bestehende A–Z-Platzierung in Kategorie D bleiben erhalten. Es wird keine neue Registry-ID erzeugt.
- Der historische Root-Eintrag `fitness.js` bleibt für den alten Runtime-/Registry-Einstieg erhalten; er wird von der aktuellen Root-`index.html` nicht als zweite Fitness-Implementierung geladen.

## Bedienoberfläche

- Links: Bereichsnavigation, JSON-Sicherung und CSV-Export.
- Mitte: aktiver Arbeitsbereich mit Übersicht, Training, Schritte, Wasser, Gewicht oder BMI.
- Rechts: Tageswerte, letzte Aktivität und Hinweise zu manueller Erfassung und medizinischen Grenzen.
- Bei schmalen Viewports werden die Bereiche in derselben Reihenfolge untereinander angeordnet; horizontaler Überlauf ist nicht vorgesehen.
- Es wird keine zusätzliche obere oder untere App-Werkzeugleiste aufgebaut.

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
- Der Gesamtstatus bleibt **Nicht nachgewiesen**, bis die neun individuellen Release-Gates vollständig belegt sind. Der separate Browserlauf ist nur ein begrenzter Kernfunktionsnachweis.

## Tests

`scripts/test-fitness-browser.mjs` prüft den echten Haupt-Shell-Launcher, Registry/A–Z-Eindeutigkeit, Migration alter Einträge, Training, Schritte, Wasser, Gewicht, ungültige Werte, BMI-Hinweis, JSON-/CSV-Export, Reload-Persistenz sowie Desktop-Dreizonen- und mobiles 390-px-Layout.

# HalDo Fitness Pro

Kanonischer Quellordner der Fitness-App in HalDo AI OS Pro Max Professional.

## Laufzeit

- `fitness-pro.js` – aktive Fitness-Oberfläche, lokaler Session-Zähler und Fehlerbehandlung beim Speichern
- stabile App-ID: `fitness`
- bestehender Speichervertrag: `haldo_fitness_v1` (der gemeinsame HalDo Store ergänzt intern den Prefix)

Die Haupt-Shell lädt das Modul aus diesem Ordner. Es gibt keine zweite Inline-Implementierung mehr.

Die speicherbezogene Modulregression liegt in `scripts/test-fitness-module-unit.mjs`; der echte Haupt-Shell-/Chromium-Test liegt in `scripts/test-fitness-app-browser.mjs`. Der Unit-Test ersetzt keinen Browser- oder vollständigen App-Abnahmelauf.

Die Root-Datei `fitness.js` ist ein älterer Einstieg für die separate `HalDo.Runtime`-/`HalDoApp`-Architektur. Die aktuelle Repository-Hauptseite `/index.html` bindet diese Datei nicht ein. Sie bleibt vorerst als Legacy-Datei erhalten und wird nicht parallel in der aktuellen Fitness-App ausgeführt. Eine Entfernung erfolgt erst nach einer eigenen Prüfung aller alten Einstiegspunkte.

## Vorhandene Funktionen

- drei Session-Zähler: Push-ups, Squats und Sit-ups
- jede Betätigung speichert eine Session mit Zeitstempel und zehn Wiederholungen
- Anzeige der Summen und der letzten 20 Sessions
- lokale Speicherung im Browser und Weiterverwendung des bestehenden Speicherschlüssels
- Fehler beim Speichern werden angezeigt; die Oberfläche meldet keinen falschen Erfolg und zählt nicht weiter, wenn der Schreibvorgang fehlschlägt

## Grenzen

Dies ist ein einfacher lokaler Trainings-Session-Zähler. Noch nicht umgesetzt oder abgenommen sind Trainingspläne, eigene Übungen, Wiederholungs-/Gewichtsziele, Wochenstatistiken, Geräte-/Wearable-Synchronisierung, Cloud-Sync, medizinisches Monitoring oder fachliche Trainingsberatung. Die App wertet keine Vitaldaten aus und stellt keine Diagnose.

**Abnahmestatus:** Browser-Regression auf der echten HalDo-Haupt-Shell ist für Launcher, Session-Speicherung, Fehlerfall und Retry erforderlich. Ein sichtbarer Kachel-/Registry-Eintrag allein ist keine Freigabe.

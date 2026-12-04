# HalDo Fitness Pro

Kanonischer Quellordner der Fitness-App in HalDo AI OS Pro Max Professional.

## Laufzeit

- `fitness-pro.js` – aktive Fitness-Oberfläche, lokaler Session-Zähler und Fehlerbehandlung beim Speichern
- stabile App-ID: `fitness`
- bestehender Speichervertrag: `haldo_fitness_v1` (der gemeinsame HalDo Store ergänzt intern den Prefix)

Die Haupt-Shell lädt das Modul aus diesem Ordner. Es gibt keine zweite Inline-Implementierung mehr.

## Vorhandene Funktionen

- drei Session-Zähler: Push-ups, Squats und Sit-ups
- jede Betätigung speichert eine Session mit Zeitstempel und zehn Wiederholungen
- Anzeige der Summen und der letzten 20 Sessions
- lokale Speicherung im Browser und Weiterverwendung des bestehenden Speicherschlüssels
- Fehler beim Speichern werden angezeigt; die Oberfläche meldet keinen falschen Erfolg und zählt nicht weiter, wenn der Schreibvorgang fehlschlägt

## Grenzen

Dies ist ein einfacher lokaler Trainings-Session-Zähler. Noch nicht umgesetzt oder abgenommen sind Trainingspläne, eigene Übungen, Wiederholungs-/Gewichtsziele, Wochenstatistiken, Geräte-/Wearable-Synchronisierung, Cloud-Sync, medizinisches Monitoring oder fachliche Trainingsberatung. Die App wertet keine Vitaldaten aus und stellt keine Diagnose.

**Abnahmestatus:** Browser-Regression auf der echten HalDo-Haupt-Shell ist für Launcher, Session-Speicherung, Fehlerfall und Retry erforderlich. Ein sichtbarer Kachel-/Registry-Eintrag allein ist keine Freigabe.

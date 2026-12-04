# HalDo System Center Pro

Kanonischer Quellordner des aktiven System-Center-Moduls.

## Laufzeitdatei
- `haldo-system-center.js` – App-Inventar, A–Z-Navigation, Qualitätsfreigabe, Funktions-/Abhängigkeitsansicht und technische Systemdiagnose.

## Einbindung und Abhängigkeiten
Die Haupt-Shell bleibt die Repository-Root-Datei `index.html`. Auf GitHub Pages im Projektpfad `/HalDo/` lädt sie das Modul über `./HalDo/apps/system-center/haldo-system-center.js`. Die Evidenzmatrix und der Projektkatalog werden weiterhin relativ zur Hauptseite geladen (`app-acceptance-evidence.json`, `project-catalog.json`); diese Datenpfade wurden bewusst nicht verschoben.

## Abgrenzung
Das System Center zeigt Registry- und Nachweisdaten transparent an. Sichtbarkeit, Diagnosebereiche und Registry-Einträge stellen keine fachliche Abnahme der jeweiligen Apps dar. Das Modul darf keine offenen A–Z-Einträge als fertige Apps darstellen.

**Regel:** Dies ist die einzige aktive Quelle für System Center; keine parallele Kopie unter `js/` behalten.

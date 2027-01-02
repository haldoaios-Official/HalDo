# HalDo Developer Workbench

Die Developer Workbench ist die kanonische Entwickler-App der HalDo-Haupt-Shell und verwendet ausschließlich die stabile Registry-ID `devtools`.

## Umfang

- Projektdatei-Inventur aus dem öffentlichen `project-catalog.json` (lesend, mit Pfad- und Statusfiltern).
- Prüfung auf doppelte Registry-IDs, mehrfache A–Z-Zuordnungen, doppelte Katalogpfade und ungültige Katalogeinträge.
- Gemeinsamer Einstieg in die vorhandenen Code-Editor-, Terminal-, API-Tester-, Debugger-, System-Center-, Update-Center- und Backup-&-Recovery-Werkzeuge.
- Versionierter JSON-Export und -Import ausschließlich für eigene Workbench-Notizen.

## Keine versteckten Schreibrechte

Die Workbench kann keine Dateien des GitHub-Repositories committen, löschen oder deployen. Projektinventur und Quelllinks sind lesend. Quelländerungen erfolgen über überprüfte Commits und Pull Requests. Erkannte Duplikate werden gemeldet, aber niemals automatisch entfernt.

Der vorhandene Code-Editor bleibt ein separates Sandbox-Frame mit Worker und seinen vorhandenen Laufzeitgrenzen. Die Workbench implementiert keinen zweiten Editor und speichert keine API-Schlüssel. Notizen liegen unverschlüsselt im lokalen Browser-Speicher; dort dürfen keine Passwörter, Schlüssel oder sensiblen Fachdaten abgelegt werden. Die JSON-Sicherung umfasst nur diese Notizen und ist kein vollständiges Betriebssystem-Backup.

## Einbindung und Prüfung

- Runtime: `haldo-developer-workbench.js`
- App-ID: `devtools`
- A–Z: genau ein Eintrag unter Z; Code-Editor, Terminal, API-Tester und Debugger bleiben Unterwerkzeuge.
- Browser-Test: `scripts/test-developer-workbench-browser.mjs`
- Zentrale Inventur und formale App-Abnahme verbleiben im HalDo System Center.


## Gesamtprüfung und Masterplan

Die Registerkarte **Gesamtprüfung & Masterplan** lädt den aktuellen, versionierten Bericht aus **docs/HALDO_SYSTEM_AUDIT_MASTERPLAN_2026-12-21.md**. Dort werden Ist-Stand, Welcome-/Fenster-/Bildbefunde, A–Z-Funktionsklassifikation, Duplikatregeln und Release-Prioritäten zusammengeführt. Das Dokument wird innerhalb der Workbench ausschließlich lesend angezeigt.

Der Bericht unterscheidet technische Registry-Präsenz, Prototypen, partielle Browsernachweise und vollständige Produktfreigaben. Er löscht oder ändert keine App und ersetzt nicht das zentrale Acceptance Gate.

## Arbeitsprotokoll und Live-Repository-Status

Die Registerkarte **Arbeitsprotokoll** zeigt direkt in HalDo den aktuellen öffentlichen Repository-Stand:
- bis zu 30 zuletzt geänderte offene Pull Requests inklusive Draft-Status und Branch-Ziel,
- bis zu 100 der neuesten GitHub-Actions-Läufe; sichtbare Läufe werden anhand des exakten Head-SHA dem PR zugeordnet und pro PR mit Workflow-Namen, Zustand und direktem Prüflauf-Link angezeigt,
- die letzten fünf Commits auf main.

Die Daten werden beim ersten Öffnen der Registerkarte und danach nur auf ausdrücklichen Klick auf **Aktualisieren** gelesen. Die Abfrage ist ein anonymer, öffentlicher HTTP-GET auf die GitHub-API. Es werden keine Tokens, Passwörter oder Provider-Schlüssel verwendet und keine Schreiboperationen ausgelöst. GitHub-Titel und Commit-Nachrichten werden als Text, nicht als HTML, angezeigt.

**Wichtige Grenze:** Der Bereich zeigt nachvollziehbare Repository-Aktivität, nicht private Chat-Nachrichten, ungespeicherte Entwürfe oder Arbeiten, die noch nicht als Commit/PR im Repository dokumentiert sind. Die angezeigten maximal 100 Workflow-Läufe sind ein Ausschnitt; ein fehlender Lauf ist kein Beweis, dass kein Lauf existiert. Die Anzeige ersetzt weder den Stable PR Gate noch eine vollständige PR-/App-Freigabe. main bleibt bis zu einer ordnungsgemäßen PR-Prüfung unverändert.

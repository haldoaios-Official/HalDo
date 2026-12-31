# HalDo Stable PR Gate

## Zweck

Der Stable PR Gate liefert einen einzigen, gleichbleibenden GitHub-Status für Pull Requests nach `main`. Sein `pull_request`-Trigger besitzt bewusst weder `paths` noch `paths-ignore`: Änderungen an Dokumentation, Apps, Workflows oder Katalogen dürfen den Pflichtcheck nicht überspringen.

## Was der Gate nachweist

1. Die zentrale HTML-Shell besitzt gültige Dokumentgrenzen, korrekt platzierte Skripte und eindeutige statische IDs.
2. Das aktive App-Registry-/A–Z-Inventar und die app-spezifischen Acceptance-/Fail-closed-Verträge bleiben konsistent.
3. A–Z-Triage-Einträge bleiben quellenbasiert.
4. Geänderte JavaScript-/JSON-Dateien bestehen Syntax- bzw. JSON-Parsing-Prüfungen.
5. Bestehende pfad-gefilterte Workflows werden anhand der **Basisversion** ihrer Trigger und des echten PR-Diffs ausgewählt. Der Gate wartet auf genau diese Workflow-Läufe und akzeptiert sie nur mit erfolgreichem Abschluss.
6. YAML-Konfigurationen werden geparst. Push- und PR-Pfadfilter werden in beide Richtungen abgeglichen; doppelte Einträge in `push.paths` und `pull_request.paths` werden jeweils fail-closed abgewiesen und durch einen eingebauten Regressionstest abgesichert. Dokumentierte, reine Willkommensplan-Dokumentationspfade bleiben als explizite Ausnahme notiert.
7. Der Gate wartet bis zu 50 Minuten auf erwartete Spezialworkflow-Läufe. Der Job hat 60 Minuten Gesamtzeit für Setup, Polling und Abschluss. Läuft ein erforderlicher Spezialworkflow innerhalb des Zeitbudgets nicht erfolgreich durch, schlägt der Gate fehl (fail-closed), statt einen Erfolg vorzutäuschen.

## Sicherheitsgrenzen

- Der Workflow verwendet ausschließlich `actions: read` und `contents: read`.
- Checkout-Zugangsdaten werden nicht persistiert.
- Das GitHub-Token hat ausschließlich `actions: read` und `contents: read`. `actions/checkout` verwendet es zum Lesen des exakten PR-Commits; der Aggregationsschritt verwendet es zum Lesen der Actions-Läufe. `persist-credentials: false` verhindert, dass Checkout-Zugangsdaten im Git-Setup verbleiben. Das Token besitzt keine Schreibrechte.
- Es wird kein Self-hosted Runner verwendet.
- npm-Hilfsbibliotheken sind exakt versioniert und werden mit `--ignore-scripts` installiert.

## Aktivierung als Required Check

Nach dem Merge dieses PR muss das Ruleset **HalDo – main schützen** den stabilen Job-Status **Stable PR Gate** als verpflichtenden Statuscheck verlangen. Die konkrete Auswahl erfolgt im Ruleset unter Required status checks. Erst nach dieser separaten Ruleset-Konfiguration ist der Gate tatsächlich merge-blockierend.

## Grenzen

Der Gate führt die spezialisierten App-Workflows nicht noch einmal selbst aus. Er wählt die Workflows aus, die anhand ihrer vertrauenswürdigen Basis-Trigger zum PR-Diff gehören, und wartet auf deren GitHub-Actions-Ergebnisse. Er ersetzt keine unabhängige Code-Review-Freigabe; diese bleibt ein eigener Schutzmechanismus.

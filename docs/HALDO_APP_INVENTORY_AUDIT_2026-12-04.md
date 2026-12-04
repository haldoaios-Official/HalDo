# HalDo A–Z / Registry audit — 04.12.2026

**Arbeitsstand:** Branch `feat/fitness-app-migration-current-main-20261204`, abgeleitet von `main` auf `810d7cbd0564f88d041527dc31fb992eefc39a8c`. Dieser Stand wurde vom aktuellen `main` nach PR #69 abgeleitet. PR #72 ist als Draft geöffnet und nicht gemergt. Der aktuelle Branch-Head hat 23 statische Quell-/Strukturprüfungen bestanden; GitHub hat dafür jedoch weder PR- noch Push-Actions-Läufe angelegt. Der Fitness-Chromium-Test und die vollständigen Pflichtläufe sind deshalb auf diesem Head noch nicht ausgeführt.

## Registry und Kategorien

| Kennzahl | Ergebnis | Bedeutung |
|---|---:|---|
| Geplante A–Z-Kapazität | 375 | Zielplätze aus 26 Kategorien, keine Zahl fertig gebauter Apps |
| A–Z-Kategorien | 26 | A bis Z |
| Registry-Apps | 87 | 72 Basis-IDs plus 15 dynamische IDs einschließlich System Center und Jarvis |
| Sichtbare Registry-Apps | 87/87 | Jede aktive Registry-App besitzt eine A–Z-Primärzuordnung |
| Konfigurierte Kategorie-IDs | 130 | 122 statische Zuordnungen plus 7 modulverwaltete IDs plus System Center |
| Noch nicht registrierte A–Z-Referenzen | 43 | Planplätze; keine sichtbaren oder fertigen Apps |
| Registry-Apps ohne Kategorie | 0 | Kein aktiver Registry-Eintrag bleibt unzugeordnet |
| Doppelte statische A–Z-Platzierungen | 0 | Jede statische ID kommt nur einmal vor |

Die verringerte Zahl von 44 auf 43 offenen A–Z-Referenzen entsteht durch die Korrektur eines echten Doppelverweises: In Kategorie D gab es bereits `fitness`, während Kategorie G zusätzlich `workout` führte. Die App hatte tatsächlich ein Modul `HalDo.Fitness`, aber keinen passenden Registry-Eintrag für `fitness`; `workout` fiel auf eine generische Hülle zurück. Der kanonische Eintrag ist jetzt `fitness` und der überflüssige `workout`-Eintrag ist entfernt.

## Fitness-Migration

- Einzige aktive Quelle: `HalDo/apps/fitness-pro/fitness-pro.js`.
- Die Root-Datei `fitness.js` gehört zur früheren `HalDo.Runtime`-/`HalDoApp`-Architektur und wird von der aktuellen `/index.html` nicht geladen. Sie bleibt bis zur Prüfung der alten Shell-Einstiege als Legacy-Datei bestehen.
- Haupt-Shell: `index.html` lädt das Modul über die bestehende Pages-Relative-App-Pfadstruktur.
- Launcher-ID: `fitness`; A–Z-Kategorie: D.
- Der bisherige lokale Speichervertrag `haldo_fitness_v1` bleibt erhalten.
- Vorhandene Funktionen: Push-ups, Squats und Sit-ups als lokale Sessions mit jeweils zehn Wiederholungen, Summen, letzte 20 Sessions, Speichern und Wiederöffnen.
- Speicherfehler werden sichtbar gemacht; ein fehlgeschlagener Schreibvorgang darf weder den angezeigten Zähler noch den gespeicherten Stand erhöhen.
- Der frühere Inline-Modulblock ist aus `index.html` entfernt. Es gibt keine zweite aktive Fitness-Implementierung.

**Grenze:** Dies ist ein Basis-Session-Zähler, kein vollständiger Trainingsplaner, kein Wearable-/Cloud-Dienst und kein medizinisches Monitoring. Eine Registry-Kachel oder ein bestandener einzelner Browser-Test ist keine vollständige App-Freigabe.

## Bereits vorhandene Nachweise aus dem vorherigen main-Prüfstand

Auf PR #66 liefen sechs Workflows erfolgreich. Dazu gehörten die Browser-Regressionen für Arztbuch-Tresor/Legacy-Kompatibilität/Patientenfälle, Speicherfehler auf der echten Shell, App-Inventar, System Center, Anatomy-Launcher/GLB und Safe Math. PR #68 migrierte Musik- und Videostudio in eigene Ordner und seine Storage-/Media-Workflows waren erfolgreich.

Diese Nachweise gelten nur für die konkret getesteten Abläufe und den jeweiligen Commit; sie ersetzen keine vollständige Einzelabnahme der Apps.

## Neuer Nachweis für Fitness

Der Branch ergänzt `scripts/test-fitness-module-unit.mjs` für die isolierte Speicher-/Fehler-/Retry-Regression und `scripts/test-fitness-app-browser.mjs` für den echten Haupt-Shell-/Chromium-Test. Beide werden in `.github/workflows/validate-app-inventory-audit.yml` eingebunden. Der Browser-Test deckt Registry-/A–Z-Zuordnung, Launcher, normale Speicherung, `QuotaExceededError`, Retry und Wiederöffnen ab. Zusätzlich besteht `scripts/test-fitness-module-unit.mjs` lokal auf dem exakten Repository-Blob 8/8 Node-Checks mit simulierten HalDo-Schnittstellen (Registrierung, Session-Speicherung, Fehleranzeige, unveränderter Zustand, Retry und Wiederöffnen). Dieser Unit-Test ersetzt keinen echten Browserlauf. **Der Chromium-Test der Haupt-Shell und die GitHub-Actions-Läufe sind auf dem aktuellen PR-Head weiterhin nicht ausgeführt; der Branch bleibt Draft und wird nicht freigegeben.**

## Qualitätsfreigabe

Der aktuelle Nachweisbestand bleibt fail-closed. Die neun Freigabegates je eigenständiger App bleiben maßgeblich: Registry, Launcher, Kernabläufe, Datenlebenszyklus, Fehler-/Wiederherstellung, Sicherheit/Datenschutz, Responsive/Barrierefreiheit, Dokumentation und Release-CI.

**Status dieses Audits:** Strukturänderung und statische Prüfung vorbereitet (23/23); der isolierte Node-Unit-Test besteht lokal 8/8. Browser-/CI-Nachweis für die neue Fitness-Integration bleibt ausstehend, weil GitHub keine Läufe erzeugt hat. Der Pages-Deploy des Main-Basisstands `810d7c…` ist erfolgreich, enthält aber noch nicht die Fitness-Migration. PR #72 bleibt Draft; für diesen Branch gibt es keinen Deployment-Nachweis und keine Behauptung, dass alle 375 Planplätze umgesetzt sind.

# HalDo Repository Structure Audit – 04.12.2026

**Repository:** `haldoaios-Official/HalDo`  
**Hauptbranch:** `main`  
**Scope:** Repository-Ordner, kanonische App-Quellen, Script-Pfade, Katalog und zugehörige Ordner-Migrations-PRs.  
**Status:** Geprüfte Struktur- und Katalogkorrektur; ein dynamischer CI-Vertragstest prüft alle aktuell aus `HalDo/apps/` geladenen Shell-Module. Nicht migrierte A–Z-Module sind weiterhin nicht pauschal als fertig oder bereits umgezogen eingestuft.

## 1. Verbindliche Strukturregel

- Die einzige Haupt-Shell bleibt die Repository-Root-Datei `index.html`.
- Die bereits migrierten eigenständigen App-Quellen liegen unter `HalDo/apps/<app-id>/`.
- Deshalb lauten die aktuellen Script-Pfade in `index.html` relativ zum Repository-Root `./HalDo/apps/<app-id>/<datei>.js`, nicht `./apps/<app-id>/...`.
- Gemeinsame Root-Dateien wie `project-catalog.json` und `app-acceptance-evidence.json` bleiben im Repository-Root. Sie werden nicht in einen App-Unterordner verschoben.
- Die Ordner unter `HalDo/apps/` sind kanonische Ablageorte für migrierte Apps. Ein Ordner allein ist keine App-Fertigstellung. Nicht migrierte Root-/Inline-Module bleiben erhalten, bis ihre tatsächliche Laufzeitreferenz geprüft und eine sichere Migration abgeschlossen ist.

## 2. Auf main bestätigte kanonische App-Quellen

| App/Dienst | Kanonischer Repository-Pfad | Script-Pfad in der Haupt-Shell |
|---|---|---|
| HalDo Musik Studio Pro Max | `HalDo/apps/music-studio-pro/` | `./HalDo/apps/music-studio-pro/music-studio-pro.js` |
| Musik-Projekt-Portabilität | `HalDo/apps/music-studio-pro/` | `./HalDo/apps/music-studio-pro/music-studio-portability.js` |
| HalDo Video Studio Pro | `HalDo/apps/video-studio-pro/` | `./HalDo/apps/video-studio-pro/video-studio-pro.js` |
| HalDo System Center Pro | `HalDo/apps/system-center/` | `./HalDo/apps/system-center/haldo-system-center.js` |
| HalDo Jarvis AI Pro Max | `HalDo/apps/jarvis/` | `./HalDo/apps/jarvis/haldo-jarvis.js` |
| HalDo Device Hub | `HalDo/apps/device-hub/` | `./HalDo/apps/device-hub/haldo-device-hub.js` |
| AI Device Bridge | `HalDo/apps/device-hub/` | `./HalDo/apps/device-hub/haldo-ai-device-bridge.js` |
| HalDo Router Network Core | `HalDo/apps/router-ai-pro/` | `./HalDo/apps/router-ai-pro/network-core.js` |
| HalDo Router AI Pro Max | `HalDo/apps/router-ai-pro/` | `./HalDo/apps/router-ai-pro/haldo-router-ai-pro.js` |
| HalDo Car K.I.T.T. AI Pro Max | `HalDo/apps/car-kitt/` | `./HalDo/apps/car-kitt/haldo-car-kitt.js` |
| HalDo Security Camera AI Pro Max | `HalDo/apps/security-camera-ai-pro/` | `./HalDo/apps/security-camera-ai-pro/haldo-security-camera-ai-pro.js` |

Damit sind aktuell elf externe App-/Service-Script-Einbindungen unter `./HalDo/apps/` in der Haupt-Shell festgestellt. Diese Zahl beschreibt Einbindungen, nicht elf vollständig abgenommene Produkte.

## 3. Nachgewiesene Strukturfehler und Korrekturen

### 3.1 Falsch benannter Doppelordner entfernt

Der Pfad `HalDo-main/js/haldo-human-3d-engine.js` war eine einzelne, falsch verschachtelte Kopie. Sein Git-Blob-SHA war bytegenau identisch mit der kanonischen Datei `js/haldo-human-3d-engine.js`:

`2068e3c9c6c8538bf163fdf7dcc35434cdfed26c`

Die Kopie unter `HalDo-main/` war keine aktive Script-Quelle; eine Suche nach diesem Pfad fand nur den Eintrag im `project-catalog.json`. Die fehlerhaft verschachtelte Kopie wurde gelöscht. Die kanonische Datei `js/haldo-human-3d-engine.js` wurde nicht verändert.

Der Projektkatalog wurde gleichzeitig aktualisiert:
- Eintrag `HalDo-main/js/haldo-human-3d-engine.js` entfernt;
- `fileCount` von 832 auf 831 reduziert;
- `repository-source` von 171 auf 170 reduziert;
- Anschließend wurden fünf zuvor fehlende, aber tatsächlich vorhandene Dokumentations-/Testdateien in den Katalog aufgenommen; der aktuelle Snapshot enthält 836 Einträge.
- Im vollständigen Git-Tree-Abgleich waren danach keine fehlenden oder veralteten Katalogpfade mehr vorhanden. Die Größenfelder von 18 bestehenden Katalogeinträgen wurden mit den tatsächlichen Git-Blob-Größen synchronisiert.

### 3.2 Veraltete Script-Pfade in App-Readmes berichtigt

Die Musikstudio-, System-Center- und Jarvis-Readmes beschrieben irrtümlich `./apps/...`. Tatsächlich lädt `index.html` die Module unter `./HalDo/apps/...`. Die Readmes wurden an die reale Haupt-Shell angepasst. Die Video-Studio-README nennt nun ebenfalls den tatsächlichen Script-Pfad.

`HalDo/apps/README.md` dokumentiert jetzt ausdrücklich die verschachtelte Pfadregel und trennt sie von gemeinsam genutzten Root-Dateien.

### 3.3 Veraltete Test-Erwartung korrigiert

`scripts/test-visual-assets-contract.mjs` erwartete ebenfalls `./apps/system-center/haldo-system-center.js`. Die Assertion wurde auf den tatsächlich verwendeten Pfad `./HalDo/apps/system-center/haldo-system-center.js` korrigiert. Diese Korrektur passt den Testvertrag an die bereits existierende Haupt-Shell an; sie fügt keine neue Laufzeitfunktion hinzu.

### 3.4 Doppelte README-Sektion entfernt

Die Root-`README.md` enthielt dieselbe Überschrift „Einheitliche A–Z-Plattformintegration“ zweimal mit identischem Inhalt. Eine Kopie wurde entfernt. Der Verweis auf den gemeinsamen Plattform-Masterplan bleibt genau einmal erhalten.

## 4. Ordner-Migrations-PRs – geprüfter Status

- **PR #68:** Medien-Apps in `HalDo/apps/`, gemergt mit `27e6edd450176c939fdeb0807b527dcb3e21eb9d`.
- **PR #69:** System Center und Jarvis nach `HalDo/apps/`, gemergt mit `810d7cbd0564f88d041527dc31fb992eefc39a8c`.
- **PR #71:** ältere alternative Jarvis-Migration, geschlossen und nicht gemergt; durch PR #69 ersetzt. Nicht erneut zusammenführen.
- **PR #70:** ältere Fitness-Migration auf veraltetem Main-Stand, geschlossen und nicht gemergt; durch PR #72 ersetzt. Nicht erneut zusammenführen.
- **PR #72:** Fitness-Migration als Draft offen. Die PR-Beschreibung dokumentiert 23/23 statische Quell-/Strukturprüfungen und 8/8 isolierte Unit-Prüfungen, aber keinen abgeschlossenen Chromium-/GitHub-Actions-Lauf. Daher bleibt sie Draft und darf nicht als in main integriert oder deployed dargestellt werden.

Branch-Namen wie `refactor/haldo-app-folders-core-pair-20261204` oder alte Test-/Work-Branches sind keine aktive Haupt-Shell. Maßgeblich sind allein der tatsächlich gemergte Stand auf `main` und die dort vorhandenen Dateien.

## 5. Persönliche Bilder und Living Identity

Die gespeicherten persönlichen Referenzansichten sind im Projektkontext dokumentiert, aber nicht als öffentliche Binärdateien in GitHub vorhanden. `logo.png` bleibt unverändert. Persönliche Rohbilder werden nicht ohne ausdrückliche Freigabe in ein öffentliches Repository kopiert. Die gemeinsame Welcome-/Identity-Integration bleibt ein dokumentierter Plattformauftrag; Bilddateien, 3D-Avatare, persönliche Stimme und die App-weite Nutzung sind nicht allein durch Ordner- oder README-Änderungen fertiggestellt.

## 6. Was bewusst nicht pauschal verschoben oder gelöscht wurde

Viele ältere HalDo-App-Module liegen weiterhin im Root, in `js/` oder inline in `index.html`. Das ist ein laufender Migrationsbestand und nicht automatisch ein defekter Doppelordner. Vor jeder Migration müssen tatsächliche Script-/Worker-/Asset-Referenzen, Registry-ID, Datenvertrag, Storage-Key, Tests und die einzige aktive Quelle geprüft werden. Keine Root-/Legacy-Datei wird allein aufgrund ihres Namens gelöscht.

## 7. Nächste technische Prüfschritte

1. Der automatisierte Vertragstest `scripts/test-canonical-app-folder-paths.mjs` liest sämtliche Script-Tags aus `index.html` und prüft jedes aktuell unter `./HalDo/apps/` eingebundene Modul: eindeutiger Startpfad, reale Datei und genau ein `loaded-in-shell`-Eintrag im Projektkatalog. Er prüft zusätzlich gemischte `./apps/`-Pfade, Duplikatordner, README-Doppelungen sowie Katalogsummen. Er ist in `validate-app-inventory-audit.yml` für Push- und Pull-Request-Änderungen an `HalDo/apps/**` eingebunden.
2. Für jede weitere App die aktiven Laufzeitreferenzen ermitteln, erst dann einen kanonischen Unterordner anlegen und die alte aktive Quelle im selben getesteten Schritt entfernen.
3. Root-/Legacy-Module, die weiterhin gebraucht werden, mit ihrem Status inventarisieren; nicht verwendete Duplikate erst nach Referenz- und Datenprüfung entfernen.
4. App-Registry, Projektkatalog, Acceptance-Evidence, Workflow-Pfadfilter, Browser-Tests und Readmes bei jeder Migration gemeinsam aktualisieren.

**Leitsatz:** Eine klare Quelle pro App. Richtige Pfade. Kein blindes Verschieben. Keine halbfertige Freigabe.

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


## 8. Identische Spiegel- und Backup-Dateien – Ausgangsbefund

Der erste Git-Blob-Vergleich vor der Anatomie-Bereinigung fand sieben identische Anatomie-Root-/models-Paare sowie zwei identische historische HTML-Kopien. Die sieben Root-Kopien wurden inzwischen entfernt; die historischen HTML-Backups bleiben aus Aufbewahrungsgründen bestehen.

| Gruppe | Historisch identische Pfade | Gemeinsamer Blob-SHA | Aktueller Status |
|---|---|---|---|
| Anatomie-Bones | base-bones.js / models/base-bones.js | f87c95f8bed13cbcdfb4e499bd502023f0bf0f0a | Root-Kopie entfernt; models/-Quelle bleibt |
| Anatomie-Katalog | catalog.js / models/catalog.js | 462a7017c08c75abe66012fad4facf1554f86204 | Root-Kopie entfernt; models/-Quelle bleibt |
| Anatomie-Custom-Loader | custom-loader.js / models/custom-loader.js | 396968e753bfa9536f8149a30007d97297e35cd0 | Root-Kopie entfernt; models/-Quelle bleibt |
| Erweiterte Knochen | extended-bones.js / models/extended-bones.js | 7546b9d197138038ae6845178ea5f4f97107dd39 | Root-Kopie entfernt; models/-Quelle bleibt |
| Anatomie-Loader | loader.js / models/loader.js | 3bb0df33dd635e5fbccece062b3e3eef3149d829 | Root-Kopie entfernt; models/-Quelle bleibt |
| Anatomie-Paketvertrag | package.js / models/package.js | 3a29cb78d9c695fb886ff503ca979f74deedba23 | Root-Kopie entfernt; models/-Quelle bleibt |
| Prozedurale Anatomie | procedural.js / models/procedural.js | e9f001362a825046d6b1091d410f468bbbd3bd02 | Root-Kopie entfernt; models/-Quelle bleibt |
| Historische HTML-Kopie | haldo-index-v1.html / haldo-phase2-backup.html | e44c27aeac5b8898f41d548684a2173ab0f5d381 | Beide Dateien bleiben vorerst erhalten; Aufbewahrungsentscheidung offen |

Die aktiven Modelle-Helper sind nicht direkt in index.html eingebunden. Der aktuelle Haupt-Viewer bleibt ein eigener Inline-Codepfad mit elf ausgewählten Wirbelsäulen-GLBs. models/manifest.json und models/sources.json fehlen weiterhin; die vorhandenen models/-Module belegen daher noch keine vollständige Anatomie-App.

### Noch offene saubere Migration

Der Zielordner HalDo/apps/anatomy/ ist noch nicht angelegt. Vor dessen Einrichtung müssen Inline-Viewer, Modellkatalog, Worker, Asset-Pfade, Daten-/Lizenzregister und Tests in einer gemeinsamen Migration zusammengeführt werden. Die historischen HTML-Backups werden separat gegen eine dokumentierte Aufbewahrungsregel geprüft. Der aktuelle Status und die Entfernungsnachweise der sieben Root-Kopien stehen in Abschnitt 11.
**Zusätzlicher Befund:** `js/haldo-human-3d-engine.js` existiert als einzelne Root-`js/`-Quelldatei und ist im aktuellen `index.html`-Hauptpfad nicht eingebunden. Ihre referenzierten GLB-Avatarpfade sind nicht als vorhandene Dateien bestätigt. Sie bleibt bis zur vollständigen Clone-/Living-Identity-Migration als nicht aktive Legacy-/Entwurfsquelle erhalten.



## 9. Verwaister Visual-Asset-Test entfernt

Der frühere Test `scripts/test-visual-assets-contract.mjs` wurde zunächst geprüft, aber nicht als CI-Vertrag übernommen. Der erste Probeaufruf in Actions endete mit `ENOENT`, weil `visual-assets.json` im Repository fehlte. Die weitere statische Prüfung zeigte zusätzliche nicht vorhandene Abhängigkeiten:
- `js/haldo-visual-experience.js`;
- `js/haldo-anatomy-integration.js`.

Eine Suche über den Repository-Code fand keine weiteren Benutzer dieser drei fehlenden Pfade; der Test verwies nur selbst darauf. Die fehlenden Dateien wurden daher nicht als Scheinimplementierung erzeugt. Stattdessen wurde der verwaiste Test aus `scripts/` gelöscht, sein Katalogeintrag entfernt und der CI-Aufruf samt Pfadfilter zurückgenommen.

Die tatsächlich vorhandenen Funktionen bleiben durch die bestehenden passenden Verträge geprüft:
- Welcome-/Golden-Angel-Build-Vertrag und die vorhandenen Module `js/haldo-welcome-motion.js` und `js/haldo-angel-emblem.js`;
- dynamischer `scripts/test-canonical-app-folder-paths.mjs` für alle elf aktuell eingebundenen `HalDo/apps/`-Scripts;
- App-Inventar-, Launcher-, Anatomie- und Jarvis-/Memory-Browserprüfungen im `validate-app-inventory-audit.yml`-Workflow.

Der zwischenzeitliche fehlgeschlagene Run [#47273463197](https://github.com/haldoaios-Official/HalDo/actions/runs/47273463197) ist damit als behobener Test-Infrastrukturfehler einzuordnen, nicht als Fehler der elf App-Script-Pfade. Der nachfolgende CI-Lauf muss die Entfernung noch auf dem neuen `main`-Commit bestätigen.



## 10. Umfang der noch offenen Root-/A–Z-Ordnermigration

Der aktuelle Git-Tree-Snapshot nach den Korrekturen zeigt weiterhin einen größeren, noch nicht migrierten Alt-/Root-Bestand:

- **8 kanonische App-Unterordner** unter `HalDo/apps/`: `car-kitt`, `device-hub`, `jarvis`, `music-studio-pro`, `router-ai-pro`, `security-camera-ai-pro`, `system-center`, `video-studio-pro`.
- **11 externe App-/Service-Script-Tags** der Haupt-Shell zeigen aktuell auf diese Unterordner; alle elf Pfade existieren und sind im Projektkatalog genau einmal als `loaded-in-shell` eingetragen.
- **149 JavaScript-Dateien** liegen weiterhin direkt im Repository-Root.
- **24 HTML-Dateien** liegen weiterhin direkt im Repository-Root (einschließlich `index.html`, Standalone-Einstiegen, Testseiten und historischen Versions-/Backup-Dateien).
- Der aktuelle Root-Dateibaum umfasst außerdem gemeinsam genutzte Konfiguration, Kataloge, Modelle, Assets und Dokumentation.

Diese Zahlen beweisen keine 149 fehlerhaften Ordner. Ein Teil der Root-JavaScript-Dateien sind gemeinsame Plattform-/Kernel-/Systemdienste, andere sind ältere App-Module oder noch aktive Shell-Abhängigkeiten. Sie dürfen nicht alle in `HalDo/apps/` kopiert werden: Das würde eine zweite Implementierung erzeugen und könnte relative Imports, Daten-/Storage-Keys oder Script-Reihenfolgen brechen.

### Neu kanonisch integriert am 04.12.2026

- **HalDo 3D Anatomie Pro Max:** Die einzige aktive v151-Laufzeitquelle liegt jetzt unter `HalDo/apps/anatomy/haldo-anatomy.js` und wird an der bisherigen Position genau einmal von `index.html` synchron geladen. Der Arztbuch-Einstieg bleibt als Legacy-Kompatibilitätsalias im selben Runtime-Modul. Die Quellordner-Migration ist keine Vollständigkeitsfreigabe: 11 einzelne Wirbelsäulen-Knochenmodelle sind nachgewiesen; vollständiger Körper, Organe, Weichteile, altersgerechte Profile, Manifest und Lizenzregister bleiben offen.

### Noch nicht kanonisch als eigene App-Unterordner auf main nachgewiesen

- **HalDo Arztbuch Pro Max:** aktive Hauptfunktion befindet sich nach aktuellem Bestandsplan im Inline-Arztbuch-Block von `index.html`; `arztbuch.js` liegt als Root-Datei. Ein eigener kanonischer App-Quellordner ist noch nicht nachgewiesen.
- **HalDo Clone Pro Max Professional:** `haldo-clone.html` bleibt ein Legacy-Standalone-Einstieg; keine abgenommene eigene Registry-App.
- **HalDo Fitness:** ein möglicher Ordnerumzug ist in [PR #72](https://github.com/haldoaios-Official/HalDo/pull/72) als Draft offen. Die ältere PR #70 ist geschlossen/unmerged. Ohne abgeschlossene Browser-/CI-Prüfung ist kein Merge erfolgt.

### Sichere Reihenfolge für die verbleibende Migration

1. Root-Dateien in **Plattformkern**, **gemeinsame Dienste**, **App-spezifische Laufzeitmodule**, **Standalone-Einstiege**, **Testseiten** und **historische Backups** einteilen.
2. Für jede App genau eine kanonische `appId`, einen Startweg und eine primäre Quelle festlegen.
3. Alle Script-, dynamischen Import-, Worker-, CSS-, Asset- und Fetch-Pfade samt relativen Pfaden und Daten-Keys erfassen.
4. App-Ordner und Abhängigkeitsstruktur in einem atomaren Änderungsschritt migrieren; keine zweite Kopie stehen lassen.
5. Registry, Projektkatalog, Acceptance-Evidence, Workflow-Pfadfilter, README und Launcher-/Browser-Tests gemeinsam aktualisieren.
6. Den echten Haupt-Shell-Browserlauf, betroffene Fach-App, Rückwärtskompatibilität und Deployment prüfen.
7. Erst nach bestandener Prüfung die alte Root-Quelle entfernen.

**Aktueller Migrationsstatus:** Die acht bereits eingerichteten App-Unterordner und elf Script-Pfade sind strukturell konsistent. Die A–Z-weite Migration des übrigen Root-Bestands ist offen und wird appweise fortgesetzt; die Strukturprüfung darf nicht als vollständige A–Z-Ordnermigration ausgegeben werden.

## 11. Anatomie-Spiegelmodule auf eine Quelle reduziert

Die sieben byteidentischen Root-/models-Paare wurden nach Prüfung ihrer Verbraucher auf eine einzige Quelle reduziert. Die Root-Kopien wurden gelöscht; die models/-Varianten bleiben bestehen. Details, SHA-Nachweise und Abgrenzung zur noch offenen Haupt-Viewer-/App-Ordner-Migration stehen im 3D-Anatomie-Masterplan, Abschnitt 13.

Dies ist eine begrenzte Duplikatbereinigung, keine Fertigstellung der Anatomie-App. Der Haupt-Viewer nutzt weiterhin elf ausgewählte GLB-Dateien inline in index.html; models/manifest.json, models/sources.json und HalDo/apps/anatomy/ fehlen weiterhin. Die anatomischen Ganzkörper- und Gewebeschichten bleiben offen.

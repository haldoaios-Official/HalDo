# HalDo AI OS Pro Max — Projektstatus & Änderungsübersicht

**Stand:** 29.11.2026  
**Repository:** [haldoaios-Official/HalDo](https://github.com/haldoaios-Official/HalDo)  
**Hauptbranch:** `main`  
**Aktiver Arbeitsbranch:** `feature/haldo-system-center-pro-20261128`  
**Aktiver Entwicklungs-PR:** [#7 — HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7)

> Diese Seite ist die sichtbare Einstiegskarte für den tatsächlichen Entwicklungsstand. „Im PR vorhanden“ bedeutet nicht „in main übernommen“ und auch nicht „auf GitHub Pages veröffentlicht“. Fertig, getestet, gemergt und veröffentlicht sind getrennte Zustände.

## Aktueller Audit-Snapshot – 29.11.2026 (nach Run #333)

- **PR #7:** offen, nicht gemergt und nicht als GitHub-Pages-Veröffentlichung bestätigt. Arbeitsbranch: `feature/haldo-system-center-pro-20261128`.
- **Branch-Abstand nach diesem Dokumentations-Update:** 415 Commits voraus und 0 Commits hinter `main`; geprüfte Main-Basis: `9962153e1459fb2d23c25c6e08b06dbeaa493827`. Der vollständig geprüfte Anwendungscode-Head vor diesem reinen Dokumentations-Commit lag 414 Commits vor `main`.
- **Letzter vollständig erfolgreicher Anwendungscode-Prüflauf:** [GitHub Actions Run #333](https://github.com/haldoaios-Official/HalDo/actions/runs/46287946504), erfolgreich auf dem exakt geprüften Anwendungscode-Commit [`fb4fcfb4ad450590e085d4eafab9f39c348f32ce`](https://github.com/haldoaios-Official/HalDo/commit/fb4fcfb4ad450590e085d4eafab9f39c348f32ce). Darin enthalten: Syntax-, Vertrags-, Frontend-Sicherheits-, Provider-, Versions-, HTML-/Script-Integritäts- und Chromium-System-Center-Prüfungen. Die Browserabnahme bestätigte die VRM-1.0-Roadmap als nicht implementierten Architekturvorschlag.
- **Dokumentationsnachweis:** Dieser anschließende Commit aktualisiert ausschließlich die Status-, Masterplan- und Audit-Dokumentation. Er verändert den mit Run #333 geprüften Anwendungscode nicht.
- **Hauptdatei:** Alle 40 Script-Tags in `index.html` stehen vor dem einzigen abschließenden `</body>` und `</html>`. Ein Integritätstest verhindert nachträglich angehängten Code.
- **Welcome / Identität:** Das Welcome verwendet das unveränderte `logo.png`, goldene animierte SVG-/CSS-Flügel, Hologramm-/Sonnenlicht und den Footer „Präsentiert von Halil Donma · HalDo“. Das ist eine animierte Grafik, kein echter 3D-Flügel-Rig.
- **Living Avatar:** Das originale `logo.png` wird im HalDo-AI-/Cyborg-Fenster als animierte 2D-Porträt-Hologramm-Ansicht verwendet. Der Browser-Test bestätigt PNG-Decode und CSS-Fallback bei fehlgeschlagenem Bildabruf. Der Glow reagiert auf Browser-Sprachzustände; das ist keine echte 3D-Gesichtsanimation oder Lippen-Synchronisation.
- **Sichere Backend-Eingabe:** Der optionale Avatar-Endpunkt akzeptiert HTTPS oder Loopback-HTTP für lokale Entwicklung, blockiert URL-Benutzerinfos/Fragmente und hat einen 20-Sekunden-Abbruch. Das ersetzt keine Backend-Authentifizierung, Quoten, CORS-Prüfung oder Provider-Schlüssel-Verwaltung.
- **A–Z-Ist-Zahlen im geprüften System-Center:** 375 geplante Kategorie-Plätze in 26 Kategorien, 342 eindeutige IDs und 33 Mehrfachzuordnungen; 227 ausdrücklich benannte Einträge bleiben geplant und nicht registriert. Die Browserprüfung zeigte 87 Kern-Registry-Apps und 359 sichtbare Inventareinträge; Katalog-/Registrierungsstatus wird getrennt ausgewiesen.
- **Abnahme-Reife:** 13 App-Profile vollständig dokumentiert, 346 noch offen; 1.870 app-spezifische Abnahmekriterien sind nicht als bestanden belegt und im frischen Browserlauf waren 0 manuelle Einzeltest-Nachweise vorhanden. Ein grüner CI-Lauf ist keine Funktionsabnahme aller Apps.
- **KI-/3D-Grenze:** `ai-core.js`, `ai-engine.js` und `js/haldo-human-3d-engine.js` sind weiterhin nicht als zusammenhängende Provider-/Offline-/Human3D-Runtime in `index.html` integriert. Die vier rigged Avatar-GLBs fehlen, echte Viseme-/Phonem-Lip-Sync und physische ROS-/Aktuator-Anbindung sind nicht vorhanden. Die neu recherchierte VRM-1.0-Zielarchitektur ist im System Center und Vollaudit sichtbar, aber ausdrücklich noch nicht implementiert.
- **Kritische Sicherheitsgrenze:** Der aktuelle `main`-Branch enthält in acht öffentlichen Dateien denselben nicht-leeren JSONBin-`CLOUD_KEY`-Wert: `cyborg.html, robot.html, human.html, holo.html, avatar-test.html, haldo-clone.html, ai.html und bild-studio.html`. Sieben Avatar-/KI-Seiten verwenden ihn in aktiven `X-Master-Key`-JSONBin-Requests. `bild-studio.html` enthält den Wert und einen nicht verwendeten Header-Helfer, hat aber keinen JSONBin-Endpunkt; die Galerie wird lokal betrieben. Die Gültigkeit beim Anbieter wurde nicht durch einen Testzugriff verifiziert; wegen der öffentlichen Einbettung sind die Werte als kompromittiert zu behandeln. Im PR-Branch sind die nicht-leeren Werte aus allen acht Demos entfernt. Sieben Avatar-/KI-Seiten brechen die Cloud-Initialisierung bei leerem Schlüssel vor einem Netzwerkaufruf ab; `bild-studio.html` hat keine Cloud-Credential-Verdrahtung mehr. Die Schlüsselrotation und Prüfung der zugehörigen Cloud-Bins bleibt eine manuelle Aktion im JSONBin-Konto.
- **Avatar-Roadmap:** Das System Center zeigt nun `HalDo Living Avatar – researched VRM 1.0 roadmap` mit dem Versionskonflikt Three.js r128/r180, Lizenzprüfung, vier getrennten Asset-Profilen und echter Audio-zu-Viseme-Steuerung. Diese Karte ist eine Forschungs-/Planungsanzeige und keine verfügbare Avatar-Funktion.
- **Bilddatei:** `haldo-face.jpg` hat im Datei-Header HEIC-Kennung (`ftypheic`), obwohl der Dateiname auf JPEG hindeutet. Sie wird deshalb nicht als JPEG eingebunden. Für die aktuelle Living-Avatar-Ansicht bleibt `logo.png` die getestete Originalquelle.

> Der PR-Branch ist nicht automatisch live. Es wurde weder nach `main` gemergt noch ein neuer Pages-Deploy behauptet. Für Live-Sicherheit sind PR-Freigabe, Schlüsselrotation und anschließend erfolgreicher Pages-Deploy getrennte Schritte.

## 1. Warum neue Funktionen bisher nicht auf der Live-Seite erscheinen

- Die neuen System-Center- und Dependency-Monitor-Dateien liegen im Arbeitsbranch und werden über PR #7 vorgeschlagen.
- PR #7 ist offen. Die Änderungen sind deshalb noch nicht automatisch Bestandteil von `main`.
- Die dokumentierte Pages-Adresse lautet [haldoaios-official.github.io/HalDo](https://haldoaios-official.github.io/HalDo/). Solange ein PR nicht gemergt und der Pages-Deploy nicht erfolgreich abgeschlossen ist, darf eine neue Funktion dort nicht als veröffentlicht gelten.
- Die bisherige Root-`README.md` beschrieb noch das alte kosmische Grundgerüst und verlinkte zwar den Masterplan, zeigte aber keinen aktuellen PR-, Test- oder Release-Überblick. Diese Einstiegskarte und der README-Einstieg beheben genau diese Dokumentationslücke im Arbeitsbranch.

## 2. So findest du alles direkt in GitHub

1. **Gesamte aktuelle Arbeitsänderung:** [PR #7 öffnen](https://github.com/haldoaios-Official/HalDo/pull/7).
2. **Welche Dateien geändert wurden:** Im PR den Reiter **Files changed** öffnen. Dort stehen alle Dateien und der genaue Code-Diff.
3. **Einzelne Entwicklungsschritte:** Im PR **Commits** öffnen; jeder Commit ist einzeln einsehbar.
4. **Automatische Prüfungen:** Im PR **Checks** oder [Actions](https://github.com/haldoaios-Official/HalDo/actions) öffnen. Fehlgeschlagene Schritte zeigen die konkrete Fehlerstelle.
5. **Code des Arbeitsbranches:** Im Repository unter **Code** im Branch-Auswahlfeld `feature/haldo-system-center-pro-20261128` auswählen.
6. **Live-Version:** Die Pages-Adresse ist getrennt vom Feature-Branch. Ein sichtbarer Code-Diff ist noch kein Live-Release.

## 3. PR- und Release-Übersicht

| PR | Thema | Live-Status / Draft | Mergebarkeit und Checks (letzter Abruf) |
|---|---|---|---|
| [#1](https://github.com/haldoaios-Official/HalDo/pull/1) | v182 Permission Lifecycle, DataVault und medizinische Module | Offen · Draft | GitHub meldet `dirty` / nicht mergebar; Branch ist gegenüber `main` divergiert (294 Commits voraus, 1 zurück). E2E-Check erfolgreich; Branchbasis/Konflikte zuerst klären |
| [#2](https://github.com/haldoaios-Official/HalDo/pull/2) | Anatomie 3D Pro Max, GLB-Manifest, Draco und Browser-Smoke-Test | Offen · Draft | GitHub meldet `dirty` / nicht mergebar; Branch ist gegenüber `main` divergiert (134 voraus, 2 zurück). Zwei Anatomy-Checks erfolgreich; Branchbasis/Konflikte zuerst klären |
| [#3](https://github.com/haldoaios-Official/HalDo/pull/3) | AppStore Pro Max, Anwälte, Gesetze, Logo & Patent und Avatar-Lip-Sync-Arbeit | Offen · Draft | GitHub meldet `clean` nur gegenüber seiner Basis PR #1; der Branch ist gegenüber `main` divergiert (356 voraus, 1 zurück). Check erfolgreich, bleibt Draft und ist gestapelt; nicht unabhängig in `main` übernehmen |
| [#4](https://github.com/haldoaios-Official/HalDo/pull/4) | Update-Center-Versionsabgleich v161/v166 | Offen | GitHub meldet `clean`; Branch ist 5 Commits voraus und 1 zurück gegenüber `main`. Versionsvertragstest und Inline-Script-Kompilierung erfolgreich (Run #3); kein Live-Browser-/Deployment-Test |
| [#5](https://github.com/haldoaios-Official/HalDo/pull/5) | Native Music Studio Pro Max – erste Studio-Grundlage | Offen | GitHub meldet `dirty` / nicht mergebar; Branch divergiert von `main` (5 voraus, 1 zurück). Keine Check-Runs am PR-Head; noch keine vollständige DAW |
| [#6](https://github.com/haldoaios-Official/HalDo/pull/6) | Music Studio Pro und Video Studio Pro in v166 | **Gemergt** | Übernommener PR |
| [#7](https://github.com/haldoaios-Official/HalDo/pull/7) | System Center, A–Z-Inventar, Diagnostik, Dependency Monitor, Human3D, HTML-Strukturprüfung und app-spezifische Qualitätsnachweise | Offen · nicht gemergt | Nach diesem Dokumentations-Update 409 Commits voraus, 0 hinter `main`. Letzter vollständig erfolgreicher Lauf vor dem Update: Run #326 auf Anwendungscode-Commit `ac093229f685740ae430eaf36444cf8e3f1c35a3`; Chromium-System-Center-Abnahme erfolgreich. 37 geänderte Dateien |

**Wichtig:** Die PRs #1–#5 und #7 sind getrennte Vorschläge. Ein offener PR wird nicht automatisch in einen anderen offenen PR oder in `main` übernommen. PR #6 ist als gemergt auffindbar.

## 4. Was PR #7 enthält

- `system-center-pro.js`: HalDo System Center Pro mit A–Z-App-Inventar, Suche, Status-/Profilfiltern, Kategoriezuordnung und CSV-Export.
- `app-dependency-monitor-pro.js`: Prüfung von Script-Referenzen, doppelten Einbindungen, Registry-IDs, Dispatcher-Routen und App-zu-Modul-Verbindungen.
- `js/haldo-human-3d-engine.js`: strukturelle Erkennung von Meshes, SkinnedMeshes, Skelettknochen, Morph-Targets und Animationsclips. Das ist noch keine vollständige Avatar-Animation oder Lip-Sync.
- `index.html`: Integration der neuen Module in den bestehenden HalDo-Aufbau.
- `scripts/test-*.mjs`: Vertrags-, Integritäts-, Abhängigkeits-, Laufzeit- und Browserprüfungen.
- `.github/workflows/validate-media-studios.yml`: zentrale CI-Prüfkette.

## 5. Aktuelle CI-Prüfung und gefundener Fehler

**Run #135:** [GitHub Actions öffnen](https://github.com/haldoaios-Official/HalDo/actions/runs/46097817863)  
**Ergebnis:** fehlgeschlagen — nicht alle Tests wurden ausgeführt.

Bereits erfolgreich in diesem Lauf:
- JavaScript-Syntax für Music Studio, Video Studio, System Center, Dependency Monitor und Human3D Engine
- Human3D-Fähigkeits-Vertragstest
- System-Center-Vertragstest
- System Diagnostics / App Health Monitor

Fehlgeschlagen:
- `scripts/test-app-dependency-monitor.mjs`, Zeile 47
- Erwartet wurden 5 App-Modul-Abhängigkeiten, tatsächlich waren es 6.

**Ursache:** Das Dependency-Monitor-Modul registriert sich beim Laden selbst in `H.Registry.featured`. Der anschließende Test analysiert diese Registry inklusive des Monitors, hatte aber noch mit dem alten Wert 5 gerechnet. Die Selbstregistrierung ist Teil des beabsichtigten Registry-Verhaltens; die Test-Erwartung war veraltet.

**Korrektur:** Der Test wurde angepasst, um den sechsten Eintrag und die eigene direkte Modulverbindung des Monitors ausdrücklich zu prüfen. Korrektur-Commit: `1f2babdbeba6acf520c0589e88d7ebed70b4de97`.

**Weitere Korrektur:** Im Folgelauf #136 bestand der Dependency-Monitor-Test, aber das Script-Load-Order-Testfixture enthielt nicht alle Skripte, deren Reihenfolge geprüft wurde. Danach wurden die fehlenden Fixture-Skripte ergänzt und die async/defer-Positionsprüfungen korrigiert (Commits `91edde8e60fe297342bcb88df3738cbd56521b6b` und `a17f245e11ba5838a314438c30193ee79f8de104`).

**Aktueller Nachweis:** Die Testannahme im Browser-Test wurde korrigiert: Das produktive Inventar enthielt kein natürliches Profil mit Status `partial`. Der Test fügt deshalb ein temporäres Teilprofil nur während des Browserlaufs hinzu und entfernt es danach wieder. Das verändert keine produktiven App-Daten.

- [Actions Run #143](https://github.com/haldoaios-Official/HalDo/actions/runs/46159330659): **success** – vollständige Prüfkette einschließlich Chromium-System-Center-Browserabnahme.
- [Actions Run #144](https://github.com/haldoaios-Official/HalDo/actions/runs/46159378698): **success** – vollständige Prüfkette auf dem nachfolgenden Status-Dokumentations-Commit.
- Historischer Nachweis: frühere erfolgreiche Runs #143/#144 und #168/#169 bleiben im Verlauf erhalten. Neuester vollständig erfolgreicher Lauf vor diesem Dokumentations-Update: [Run #307](https://github.com/haldoaios-Official/HalDo/actions/runs/46279929050) auf `009ca26b9b8f021260e80dde17e013e00292574d`; die Abnahme umfasst jetzt zusätzlich die Abschluss-Tag-Reihenfolge in `index.html` und die Projektchronik im Chromium-System-Center-Test.
- Die erfolgreichen Browserläufe belegen die getesteten System-Center-Abläufe, nicht die vollständige manuelle Abnahme aller 375 geplanten Apps.

## 6. A–Z-Ziel und tatsächlicher Fertigstellungsgrad

- Zielumfang laut Masterplan: **375 geplante App-Plätze in 26 Kategorien**.
- 375 Plätze sind ein Planungsziel, keine Behauptung, dass 375 Apps fertig sind.
- System Center soll zwischen vorhandenem Modul, generischem Platzhalter, aufgelöster Route, fehlender Route und fehlendem Modul unterscheiden.
- Jede App muss separat implementiert, getestet und abgenommen werden. Ein Registry-Eintrag allein ist keine fertige App.
- Medizinische, rechtliche, Kommunikations- und KI-Funktionen behalten ihre im Masterplan dokumentierten fachlichen, technischen und Datenschutz-Grenzen.

## 7. Verbindliche Statusbegriffe

- **Geplant:** im Masterplan vorgesehen, noch nicht implementiert.
- **Im Code:** Datei/Funktion im angegebenen Branch vorhanden.
- **Test hinzugefügt:** automatisierter Test existiert, wurde aber noch nicht zwingend ausgeführt.
- **Test bestanden:** konkreter GitHub-Actions- oder lokaler Lauf für den betreffenden Commit erfolgreich.
- **Gemergt:** Änderung ist in `main` übernommen.
- **Veröffentlicht:** Pages-/Release-Deployment für den entsprechenden Stand erfolgreich bestätigt.

## 8. Nächste Schritte

1. PR #7 ist mit erfolgreicher CI und sauberem Merge-Status bereit für einen menschlichen Review; nicht ohne ausdrückliche Freigabe mergen.
2. PRs #1, #2 und #5 melden derzeit `dirty`; ihre Branch-Basen und Konflikte müssen zuerst sauber aufgelöst werden.
3. PR #3 ist auf seiner Basis PR #1 sauber, aber gestapelt und gegenüber `main` divergiert; erst PR #1-Basis synchronisieren und danach die PR-Kette gemeinsam prüfen. PR #3 bleibt Draft.
4. PR #4 besitzt einen erfolgreichen Versionsvertragstest (Run #3) und meldet `clean`, ist aber gegenüber `main` einen Commit zurück. Vor einer Übernahme Basis aktualisieren und Review durchführen.
5. Nach jeder freigegebenen Zusammenführung Pages-Deployment separat prüfen; erst dann als veröffentlicht kennzeichnen.

**Arbeitsregel:** Keine Funktion als fertig oder live bezeichnen, wenn nur Code geschrieben wurde. Jeder Status braucht einen konkreten Datei-, Commit-, Test- oder Deployment-Nachweis.


## 9. Branch-Synchronisationsaudit nach dem v166-Media-Merge (28.11.2026)

**Aktueller main-Stand:** 9962153e1459fb2d23c25c6e08b06dbeaa493827  
**Letzter gemeinsamer Vorgänger für PR #1 und PR #5:** 4ab7b6c164d7bc28359e500a47322e378f0ca44d.

Der inzwischen gemergte PR #6 hat seit diesem gemeinsamen Vorgänger genau einen Commit ergänzt. Dieser Commit fügt music-studio-pro.js, video-studio-pro.js und .github/workflows/validate-media-studios.yml hinzu und ändert den Medien-Launcher sowie die Script-Einbindungen in index.html.

### Geprüfte Abstände zu main

| Branch / PR | Commits voraus | Commits zurück | Gemeinsamer Vorgänger | Befund |
|---|---:|---:|---|---|
| work-v167-medical-apps / #1 | 294 | 1 | 4ab7b6c164d7bc28359e500a47322e378f0ca44d | index.html bearbeitet dieselbe Medien-Launcher-Zeile wie PR #6; Integration muss inhaltlich zusammengeführt werden. |
| work-anatomy-3d-integration / #2 | 134 | 2 | 908cdfab1ca173c5df7aeea329b06c5bac12df9d | Zusätzlich zum Media-Commit ist die Archivdatei aaawichtig-index-archiv.html auf main entfernt worden. PR #2 bearbeitet ebenfalls index.html; GitHub meldet weiterhin dirty. |
| work-v183-professional-appsuite / #3 | 356 | 1 | 4ab7b6c164d7bc28359e500a47322e378f0ca44d | Gestapelt auf PR #1; enthält dessen Änderungen plus weitere App-/Avatar-Arbeit. Nicht unabhängig gegen main behandeln. |
| feature/native-music-studio-pro-20261127 / #5 | 5 | 1 | 4ab7b6c164d7bc28359e500a47322e378f0ca44d | index.html und HALDO_MASTERPLAN.md überlappen mit dem Media-Merge bzw. der dort ergänzten Dokumentation. |

### Konkrete Integrationspunkte

- **PR #1:** Die medizinische Branch-Version hat den alten Musik-Studio-Aufruf factory.text(...); PR #6 hat denselben Medien-Einstieg auf HalDo.MusicStudio.open() umgestellt und den professionellen Musik-/Video-Studio-Aufruf ergänzt. Die v167–v182-Module und deren Änderungen dürfen dabei nicht verloren gehen.
- **PR #2:** Der Anatomie-Branch ergänzt Registry- und Dispatcher-Einträge an einem anderen Abschnitt der index.html; zusätzlich müssen die beiden neuen Media-Studio-Scripts aus main erhalten bleiben. Das Archiv-Delete aus main ist separat zu berücksichtigen. GitHubs dirty-Meldung ist ein Blocker, bis ein aktualisierter Merge-Status und vollständige Checks vorliegen.
- **PR #5:** Der Studio-Branch enthält music-studio.js und ändert den Musik-Launcher; main enthält bereits music-studio-pro.js und video-studio-pro.js. Vor einer Integration muss fachlich entschieden und getestet werden, ob PR #5 als eigenständige Studio-Implementierung ersetzt, zusammengeführt oder als weitere Ausbaustufe übernommen wird. Keine doppelte HalDo.MusicStudio-Registrierung zulassen.
- **PR #3:** Da PR #3 auf PR #1 basiert, würde eine Änderung der Basis von PR #1 auch die gemeinsame Review-Kette betreffen. Erst PR #1 sauber synchronisieren, dann PR #3 neu gegen seine aktualisierte Basis prüfen.

### Sicherheitsentscheidung

Es wurde in diesem Audit kein Branch verschoben, kein Commit neu geschrieben, kein PR umgebased und nichts gemergt. Die GitHub-API bestätigt die Abstände und die geänderten Dateien; sie liefert hier aber keinen geprüften Konflikt-Resolution-Diff. Daher erfolgt keine automatische Überschreibung von index.html und kein Force-Push. Der nächste sichere Schritt ist eine gezielte, nachvollziehbare Merge-Auflösung auf einem separaten Integrationsbranch, gefolgt von Browser-/CI-Tests, bevor die ursprünglichen PR-Branches aktualisiert werden.


### Nachprüfung PR #1: Launcher-Differenz und vorhandener E2E-Nachweis (28.11.2026)

- Der aktuelle PR-#1-Head `45473e41158e988b21e3774721596d9a4986e6f9` hat einen erfolgreichen Lauf des Workflows **HalDo v167 Medical Apps Browser Tests**, Run **#279**: https://github.com/haldoaios-Official/HalDo/actions/runs/45946403337.
- Der erfolgreiche Lauf ist ein belastbarer Nachweis für die dort enthaltenen medizinischen Browserprüfungen, aber kein Nachweis für die Integration der nach PR #1 gemergten Media-Studio-Dateien aus PR #6.
- Direkter Dateivergleich der beiden Branches bestätigt: `main` hat im Medien-Menü die Aufrufe `HalDo.MusicStudio.open()` und `HalDo.VideoStudio.open()` sowie am Dateiende die Script-Tags `music-studio-pro.js` und `video-studio-pro.js`. PR #1 hat an derselben Menüposition noch den generischen `factory.text(..., 'music_studio', ...)`-Platzhalter und enthält die beiden Media-Studio-Script-Tags nicht.
- Der PR-#1-Branch enthält dagegen weiterhin seine v167–v182-Modul-Script-Tags. Eine sichere Integration muss also beides kombinieren: den medizinischen Script-Ladeblock aus PR #1 behalten und die zwei Media-Studio-Aufrufe samt Script-Einbindungen aus `main` ergänzen.
- Der Datei-Patch-Endpunkt liefert für die sehr große `index.html` keinen Patch (`patch: null`). Deshalb wurde keine automatisierte oder pauschale Dateiüberschreibung vorgenommen. Vor dem Synchronisieren ist ein vollständiger, gezielter Merge-Diff bzw. eine echte Browserabnahme des kombinierten Zustands erforderlich.

**Nächster konkreter Test:** Nach einer separaten Integrationsbranch-Erstellung muss der Chromium-Test mindestens bestätigen: (1) alle v167–v182-Scripts werden weiterhin geladen, (2) Music Studio Pro öffnet genau einmal, (3) Video Studio Pro öffnet genau einmal, (4) die 375er-Katalog-/Launcher-Registry bleibt konsistent und (5) keine doppelten MusicStudio-Registrierungen entstehen.


### Nachprüfung PR #2 und PR #5: Testnachweise und offene Integrationslücken (28.11.2026)

**PR #2 – Anatomie 3D Pro Max**
- Aktueller Head: `d3d63aa25a241caefc0ea8c961b37cb392300f78`.
- Der Workflow **Anatomy 3D validation** hat für diesen Head einen erfolgreichen Lauf **#222**: https://github.com/haldoaios-Official/HalDo/actions/runs/45719991521.
- Geänderte Dateien umfassen `anatomie.html`, `index.html`, `models/catalog.js`, `models/loader.js`, `models/manifest.json`, `models/package.js`, `models/sources.json` sowie Browser-/Asset-Validierung.
- Der erfolgreiche Anatomie-Lauf belegt nur die dort ausgeführten Asset-/Browserprüfungen. Er hebt den aktuellen GitHub-Mergeblocker (`mergeable: false`) nicht auf. Die zwei Commits Rückstand gegenüber `main`, einschließlich des dortigen Media-Merges und der Archivdatei-Entfernung, bleiben vor einer Übernahme zu klären.

**PR #5 – Native Music Studio Pro Max**
- Aktueller Head: `78f8c5c9d332e67fe2ddbe2cc65da1186a04095c`.
- Geänderte Dateien: `music-studio.js`, `index.html` und `HALDO_MASTERPLAN.md`.
- Für den aktuellen PR-Head wurden über die Commit-Workflow-Abfrage keine PR-Workflow-Runs zurückgegeben. Daher wird hier kein bestandener CI-Nachweis behauptet.
- `main` enthält bereits die separate v166-Integration über `music-studio-pro.js` und `video-studio-pro.js`. PR #5 bringt ein anderes Modul `music-studio.js` mit eigener `HalDo.MusicStudio`-Bridge. Vor einer Zusammenführung muss durch einen expliziten Vertragstest geklärt werden, welche Implementierung der kanonische Launcher aufruft und dass nicht beide Module dieselbe globale API überschreiben.

**Sicherheitsentscheidung:** PR #2 bleibt bis zur Klärung seiner Branchbasis und Mergebarkeit offen. PR #5 erhält vor einer Integration zuerst einen reproduzierbaren CI-/Browser-Test für den tatsächlichen Audio-Lifecycle, Fensteröffnung/-schließung, Projekt-Speicherung, WAV-Export und die eindeutige `HalDo.MusicStudio`-Registrierung. Kein PR wurde gemergt oder umgeschrieben.


### Frühe Fehlererfassung vor dem Runtime Monitor (28.11.2026)

- index.html enthält jetzt direkt vor dem ersten externen Three.js-Script einen kleinen Early-Capture-Bootstrap.
- Er puffert maximal 50 frühe error- und unhandledrejection-Ereignisse im Arbeitsspeicher; die Werte werden vor dem Puffern heuristisch redigiert.
- Sobald der bestehende HalDo Runtime Error Monitor Pro initialisiert wird, übernimmt er die gepufferten Ereignisse und entfernt die frühen Listener. Dadurch sollen Ereignisse nicht doppelt gezählt werden.
- Die bestehende Runtime-Monitor-Oberfläche, der begrenzte 100-Ereignis-Speicher, Export und Launcher bleiben erhalten.
- Der Vertragstest prüft jetzt frühe Ereignisse vor dem Monitorstart, Übergabe, Queue-Leerung, Redigierung und Entfernung der frühen Listener.
- Grenze: Der Bootstrap kann keine Parserfehler oder Ressourcenfehler erfassen, die vor seiner eigenen Ausführung entstehen. Er ersetzt keine Browser-Telemetrie und sendet keine Daten an einen Server.
- Einführung des Early-Capture-Bootstraps und sein Vertragstest wurden in [Run #157](https://github.com/haldoaios-Official/HalDo/actions/runs/46163712283) erfolgreich geprüft. Die spätere vollständige Prüfkette einschließlich dieser Tests war erneut in Run #168 und #169 erfolgreich.


### CI-Nachprüfung Early Error Capture (28.11.2026)

- Die ersten CI-Läufe für den neuen Test deckten zwei Test-Fixture-Probleme auf: zunächst die Extraktion des Inline-Script-Blocks, danach die Vermischung der zwei frühen Testereignisse mit den bestehenden Zwei-Ereignis-Assertions.
- Die Extraktionsregex wurde korrigiert; anschließend wurde der Test so isoliert, dass die beiden frühen Ereignisse nach Prüfung der Übergabe gelöscht werden, bevor der ursprüngliche Monitor-Vertrag weiterläuft.
- Korrekturcommit: 03105fc91c9f42c70489a968e48a935acbb55b83.
- GitHub-Actions-Lauf #157 ist erfolgreich abgeschlossen. Alle Syntax-, Vertrags-, Abhängigkeits-, Script-Order-, Runtime-Error-Monitor- und Chromium-Browserabnahmeschritte waren erfolgreich: https://github.com/haldoaios-Official/HalDo/actions/runs/46163712283.
- Der aktuelle Branch-Head enthält danach nur noch die Statusdokumentation; der getestete Code-Stand ist unverändert.

### System Center: sichtbare Projektarbeiten und CI-Nachweis (28.11.2026)

- Die Projektübersicht im System Center führt jetzt zusätzlich HalDo App Dependency Monitor Pro, HalDo Human3D Capability Audit und HalDo Early Error Capture auf.
- Ein eigener Nachweisbereich zeigt den vollständigen CI-/Chromium-Lauf #166, den exakt geprüften Code-Commit `40a65544a097f05be0e5e8e371e8e6baa0cdd3b4` und den direkten Link zu GitHub Actions.
- Die Oberfläche kennzeichnet ausdrücklich, dass der Testnachweis nur für den genannten Code-Commit gilt und keine manuelle Vollabnahme aller Apps oder Fertigstellung aller 375 Planplätze bedeutet.
- system-center-pro.js, scripts/test-system-center-contract.mjs und scripts/test-system-center-browser.mjs wurden dafür erweitert.
- Die vollständige Prüfkette einschließlich Chromium-System-Center-Browserabnahme war für den zugrunde liegenden Code-Commit in [Run #166](https://github.com/haldoaios-Official/HalDo/actions/runs/46167265815) erfolgreich. Run #167 schlug nur fehl, weil sein Checkout zwischen zwei aufeinanderfolgenden Datei-Commits noch die alte Browser-Testassertion enthielt (Run-Nummer #157 statt #166). Nach dem abgeschlossenen Browser-Testupdate bestand die vollständige Prüfkette in [Run #168](https://github.com/haldoaios-Official/HalDo/actions/runs/46167432727).

### Sichtbarkeit des Early Error Capture in der Systemzentrale (28.11.2026)

- Die Übersicht „Was bisher in HalDo gebaut wurde“ führt Early Error Capture jetzt als eigenen Baustein auf.
- Die Beschreibung nennt sowohl die Übergabe an den vorhandenen Runtime Error Monitor als auch die Grenzen: keine Serverübertragung; Parser- und frühe Ressourcenfehler sind nicht abgedeckt.
- Neue Regressionstests sichern die sichtbare Kachel, die ehrliche Grenzbeschreibung und die Position des Bootstrap-Scripts vor dem ersten externen Three.js-Script.
- Die sichtbare Kachel, Grenzbeschreibung und Bootstrap-Position wurden in Run #168 erfolgreich geprüft: https://github.com/haldoaios-Official/HalDo/actions/runs/46167432727.

### Branch-Abgleich nach Main-Änderung (28.11.2026)

- `main` erhielt Commit `7af5fac66fb9f810e4fc5d5f9dcd420afa04dc24` („Delete Astronaut.glb“), nachdem der PR-#7-Code-Testlauf #160 gestartet wurde.
- PR #7 ist beim letzten Vergleich 202 Commits voraus und 1 Commit hinter `main`. Die GitHub-Pull-Request-API meldete `mergeable: true`, `mergeable_state: unstable`; der Branch ist also nicht als sauber synchronisiert zu behandeln.
- Die Main-Änderung betrifft ausschließlich die Datei Astronaut.glb. Der Entwicklungsbranch wurde nicht automatisch rebased oder verändert; der Testlauf #160 prüft den Branch-Stand vor einer möglichen Synchronisierung.
- Vor einem Merge ist die Entfernung der GLB-Datei gegen die Anatomie-/Avatar-Asset-Verwendung zu prüfen. Es wurde weder gemergt noch rebaset.

### Nachweisreferenz im System Center aktualisiert (28.11.2026)

- Die System-Center-Karte verweist jetzt auf den vollständigen erfolgreichen Lauf #166 und den getesteten Code-Commit `40a65544a097f05be0e5e8e371e8e6baa0cdd3b4`. Run #168 bestätigt die Aktualisierung der Referenzkarte und der Browserprüfung.
- Vertrags- und Chromium-Browserprüfungen kontrollieren die Run- und Commit-Referenzen sowie die direkten GitHub-Links.
- [Run #168](https://github.com/haldoaios-Official/HalDo/actions/runs/46167432727) bestätigt die Referenzkarten- und Chromium-Browserprüfung erfolgreich. [Run #169](https://github.com/haldoaios-Official/HalDo/actions/runs/46167456620) bestätigt den nachfolgenden Branch-Stand einschließlich Statusdokumentation.


### A–Z-Fortschritt: sichtbare Kategorie-Abdeckung und JSON-Bericht (28.11.2026)

- Die Systemzentrale zeigt für jede der 26 Kategorien einen eigenen Abdeckungsbalken: Katalog-IDs im Verhältnis zu den geplanten Plätzen dieser Kategorie.
- Zusätzlich wird die Modul-Erkennung separat ausgewiesen. Diese Kennzahl bedeutet nur, dass ein natives, eigenständiges oder aufgelöstes Routenziel erkannt wurde; sie ist ausdrücklich keine Funktions- oder Qualitätsabnahme.
- Die Oberfläche zeigt weiterhin die einzelnen Zahlen für geplante Plätze, Kategorie-Zuordnungen, eindeutige Katalog-IDs, Mehrfachzuordnungen, registrierte Kern-Apps, Katalog-IDs ohne Namen, Dokumentationsprofile und Planplätze ohne Katalog-ID.
- Der neue JSON-Export `HalDo-AZ-Entwicklungsfortschritt.json` enthält Zusammenfassung, alle Kategorieberichte und die Inventareinträge. Nicht zugeordnete Planplätze werden nur gezählt; es werden keine erfundenen App-IDs oder Namen erzeugt.
- Der Browser-Test kontrolliert jetzt alle 26 zugänglichen Fortschrittsbalken, den JSON-Download, 375 geplante Zielplätze, die 26 Kategorieberichte und die Kennzeichnung, dass nicht zugeordnete Plätze keine erfundenen Apps sind.
- Die Kategorie-Abdeckungsberechnung wurde mit Testfällen für 40 % (A) und 17 % (S) gegen die jeweiligen geplanten Kategoriegrößen abgesichert.
- Vertragstests und vollständige Chromium-Browserabnahme waren erfolgreich: [Run #177](https://github.com/haldoaios-Official/HalDo/actions/runs/46168625762) und [Run #178](https://github.com/haldoaios-Official/HalDo/actions/runs/46168769164).
- Geprüfter Code-Commit: `10276e41f434a98108e4d20ebddc7d1fb74ad315`.
- PR #7 bleibt offen; weder Merge noch Veröffentlichung auf `main` oder GitHub Pages wurden ausgeführt.


## 10. Aktualisierter Branch- und PR-Abgleich (28.11.2026, 18:15 Uhr MEZ)

Die Branch-Abstände wurden erneut direkt gegen den aktuellen `main`-Branch verglichen. Diese Zahlen ersetzen ältere Abstandsangaben in den vorherigen Abschnitten, sobald sich `main` weiterbewegt.

| PR | Arbeitsbranch | Voraus | Zurück | Technischer Befund |
|---|---|---:|---:|---|
| [#1](https://github.com/haldoaios-Official/HalDo/pull/1) | `work-v167-medical-apps` | 294 | 2 | Divergiert; große Änderungen an `index.html`, medizinische Module und v168–v182. Nicht direkt mergen. |
| [#2](https://github.com/haldoaios-Official/HalDo/pull/2) | `work-anatomy-3d-integration` | 134 | 3 | Divergiert; Anatomie-Integration und Launcher-Änderung in `index.html`. Separat gegen aktuelle Shell prüfen. |
| [#3](https://github.com/haldoaios-Official/HalDo/pull/3) | `work-v183-professional-appsuite` | 356 | 2 | Divergiert und auf medizinischer Entwicklung gestapelt. Nicht unabhängig von PR #1 integrieren. |
| [#4](https://github.com/haldoaios-Official/HalDo/pull/4) | `fix/haldo-v166-update-version-20261127` | 5 | 2 | Kleiner Versionsfix; `index.html` überlappt mit anderen Launcher-/Shell-Änderungen. |
| [#5](https://github.com/haldoaios-Official/HalDo/pull/5) | `feature/native-music-studio-pro-20261127` | 5 | 2 | Native Musikstudio-Grundlage; `index.html` und Masterplan überlappen mit dem bereits gemergten Medien-PR #6. |
| [#7](https://github.com/haldoaios-Official/HalDo/pull/7) | `feature/haldo-system-center-pro-20261128` | 211 | 1 | System Center / Dependency Monitor; GitHub-Suchstand führt PR offen. Der Statusbericht und CI-Nachweise sind im Branch sichtbar. |

**Zusätzliche Branch-Erkennung:** `feature/haldo-music-studio-native-20261127` liegt 17 Commits voraus und 2 zurück. Er enthält bereits die in PR #6 gemergten Dateien `music-studio-pro.js` und `video-studio-pro.js`; er ist daher kein zusätzlicher unabhängiger Funktions-PR und darf nicht doppelt integriert werden.

### Konsequenz für die Integrationsreihenfolge

1. Keine PRs aufgrund bloßer Commit-Zahlen mergen. Die Branches sind divergiert; insbesondere PR #1, #2 und #3 enthalten umfangreiche Änderungen an derselben Hauptdatei.
2. PR #1 zuerst als medizinische Integrationsbasis analysieren; die beiden fehlenden `main`-Commits müssen inhaltlich berücksichtigt werden. Konflikte in `index.html` sind manuell zu lösen und anschließend mit den vorhandenen Browser- und Tresortests zu prüfen.
3. PR #3 bleibt abhängig von PR #1 und wird erst danach als gestapelte Erweiterung erneut verglichen.
4. PR #2 wird separat integriert, damit Anatomie-Assets, Modellpfade und Launcher nicht mit medizinischen Änderungen vermischt werden.
5. PR #4 und #5 erst nach dem Abgleich ihrer Änderungen mit dem gemergten Medienstand #6 behandeln.
6. PR #7 bleibt als sichtbare System-/Qualitätszentrale erhalten; seine Statusseite dokumentiert den tatsächlichen Branch- und Teststand.

**Sicherheits- und Release-Regel:** Dieser Abgleich hat ausschließlich gelesen. Es wurde kein Branch aktualisiert, kein PR gemergt, kein Commit auf `main` geschrieben und kein GitHub-Pages-Deployment ausgelöst. Die Abstände sind eine Integrationswarnung, keine Freigabe. Vor jedem Merge sind der konkrete PR-Head, Merge-Konfliktstatus und die Checks erneut live zu prüfen.


## 11. Live-Prüfung der offenen Pull Requests und CI-Nachweise (28.11.2026)

Diese Tabelle ersetzt ältere Merge-/Check-Angaben in den Abschnitten 3, 8 und 10, sobald sie voneinander abweichen. Die Branch-Abstände wurden direkt mit GitHub gegen den aktuellen `main`-Stand verglichen. Ein erfolgreicher Check macht einen divergierten PR nicht automatisch mergebar.

| PR | Head-Branch / geprüfter Commit | Abstand zu `main` | GitHub-Merge-Status | Aktueller Check-Nachweis |
|---|---|---:|---|---|
| [#1 Medizinische Basis v182](https://github.com/haldoaios-Official/HalDo/pull/1) | `work-v167-medical-apps` · `45473e41158e988b21e3774721596d9a4986e6f9` | 294 voraus / 2 zurück | **dirty – nicht mergebar** | [Encrypted vault end-to-end tests – erfolgreich](https://github.com/haldoaios-Official/HalDo/actions/runs/45946403337) |
| [#2 Anatomie 3D Pro Max](https://github.com/haldoaios-Official/HalDo/pull/2) | `work-anatomy-3d-integration` · `d3d63aa25a241caefc0ea8c961b37cb392300f78` | 134 voraus / 3 zurück | **dirty – nicht mergebar** | [Anatomy validation – erfolgreich](https://github.com/haldoaios-Official/HalDo/actions/runs/45719991521) und [zweiter erfolgreicher Lauf](https://github.com/haldoaios-Official/HalDo/actions/runs/45719980924) |
| [#3 AppStore / Professional App Suite](https://github.com/haldoaios-Official/HalDo/pull/3) | `work-v183-professional-appsuite` · `07af57b24e962a991b42ab6f8fde47dbb074b6fd` | 356 voraus / 2 zurück | **clean nur gegen PR #1 als Basis**; weiterhin Draft und gestapelt | [Professional App Suite – erfolgreich](https://github.com/haldoaios-Official/HalDo/actions/runs/46070037239) |
| [#4 Update Center v166](https://github.com/haldoaios-Official/HalDo/pull/4) | `fix/haldo-v166-update-version-20261127` · `7428d80860cafcd562c5fb668b588ab76491eed3` | 5 voraus / 2 zurück | **clean / mergebar** | [Update-Center-Versionstest – erfolgreich](https://github.com/haldoaios-Official/HalDo/actions/runs/46159910044) |
| [#5 Native Music Studio Pro Max](https://github.com/haldoaios-Official/HalDo/pull/5) | `feature/native-music-studio-pro-20261127` · `78f8c5c9d332e67fe2ddbe2cc65da1186a04095c` | 5 voraus / 2 zurück | **dirty – nicht mergebar** | Für diesen PR-Head wurden **keine Check-Runs** zurückgegeben. |
| [#6 Music & Video Studio v166](https://github.com/haldoaios-Official/HalDo/pull/6) | Gemergt am 27.11.2026 | – | **gemergt** | Übernommene Media-Studio-Basis in `main`. |
| [#7 System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7) | `feature/haldo-system-center-pro-20261128` · `7b7515976e814be17ac4c964f9fb8eef5004015f` | 216 voraus / 1 zurück | `mergeable: true`, `mergeable_state: unstable`; PR weiterhin offen | [Run #185 – vollständige Syntax-, Vertrags-, Abhängigkeits- und Chromium-Prüfung erfolgreich](https://github.com/haldoaios-Official/HalDo/actions/runs/46170321608) |

### Was daraus folgt

- **PR #1 bleibt die medizinische Integrationsbasis**, aber der erfolgreiche Vault-/Browser-Test ist kein Merge-Freigabesignal. GitHub meldet weiterhin `dirty`; der Branch enthält große Änderungen an `index.html`, `models/catalog.js` und `models/loader.js`. Die zwei inzwischen auf `main` vorhandenen Commits müssen vor einer Übernahme inhaltlich berücksichtigt werden.
- **PR #2 bleibt separat blockiert.** Sein eigener Asset-/Browser-Test ist erfolgreich, aber der Branch liegt drei Commits hinter `main` und GitHub meldet `dirty`. Anatomie-Manifest, Modellpfade und Änderungen an gemeinsam genutzten Model-Dateien müssen konfliktfrei erhalten bleiben.
- **PR #3 ist kein unabhängiger Mainline-PR.** `clean` bezieht sich auf seine Basis `work-v167-medical-apps`, nicht auf `main`. Er bleibt Draft und folgt erst nach einer stabilen medizinischen Basis.
- **PR #4 ist der kleinste derzeit sauber mergebare offene PR.** Sein erfolgreicher Test prüft den Versionsvertrag und die Syntax des betroffenen Inline-Scripts; er ist kein vollständiger Browser-/Release-Nachweis.
- **PR #5 wird nicht blind zusätzlich integriert.** `main` enthält bereits PR #6 mit `music-studio-pro.js` und `video-studio-pro.js`; PR #5 bringt ein weiteres `HalDo.MusicStudio`-Modul. Vor einer späteren Entscheidung sind API-/Launcher-Vertrag, Audio-Lifecycle und Export in einem reproduzierbaren Browser-Test gegeneinander abzugleichen.
- **PR #7 hat für den aktuellen Branch-Head einen erfolgreichen CI-Nachweis.** GitHub meldet beim letzten Abruf `mergeable: true`, aber `mergeable_state: unstable`; deshalb wird der Status nicht als uneingeschränkt freigegeben oder bereits gemergt dargestellt. Der PR bleibt offen und ist noch nicht in `main` oder auf GitHub Pages veröffentlicht.

### Nächster sicherer Integrationsschritt

Für PR #1 wird zuerst eine isolierte Integrationslösung auf Basis des aktuellen `main` vorbereitet. Dabei müssen die v167–v182-Script-Einbindungen und die medizinischen Funktionen erhalten bleiben; gleichzeitig müssen die bereits gemergten Music-/Video-Studio-Aufrufe und deren Script-Tags aus `main` erhalten bleiben. Danach folgen mindestens der medizinische Chromium-/Vault-Test, Script-Load-Order- und Registry-Prüfungen. Erst nach einem sauberen Merge-Status und grünen Tests darf der PR erneut zur Merge-Entscheidung vorgelegt werden.

**Nicht ausgeführt:** In dieser Aktualisierung wurde kein PR gemergt, kein Branch rebased oder force-gepusht und kein GitHub-Pages-Release ausgelöst. Die Änderung betrifft ausschließlich diese Statusdokumentation auf dem PR-#7-Feature-Branch.


**Nachtrag zum PR-#7-Status:** Der Status-Audit wurde in Commit `0140cbcfa6ee343bd1af61d121cf5a79e7b5719d` auf `HALDO_STATUS.md` gespeichert. GitHub Actions hat den aktualisierten Branch-Head in [Run 46170047568](https://github.com/haldoaios-Official/HalDo/actions/runs/46170047568) erfolgreich geprüft. Die PR-API meldete danach weiterhin `mergeable: true`, aber `mergeable_state: unstable`; vor einer Merge-Entscheidung ist dieser Zustand erneut zu prüfen. Der Commit ändert nur die Statusdokumentation.


## 12. Medizinische Tresore: Datenhaltung und sichere Integrationsgrenze (28.11.2026)

Die Quellmodule wurden direkt auf dem medizinischen PR-#1-Branch geprüft. **Derzeit existieren zwei getrennte verschlüsselte Speicherlösungen; sie sind noch kein gemeinsamer Arztbuch-Tresor.**

| Bereich | v167 Medical Vault (Laborwerte / Medikamentenplan) | v180 HalDo DataVault |
|---|---|---|
| Speicher | Browser-`localStorage`, je App ein eigener Schlüssel | Browser-`IndexedDB`, Datenbank `haldo_datavault_v180` |
| Verschlüsselung | AES-GCM-256, PBKDF2-SHA-256, 310.000 Iterationen | AES-GCM-256, PBKDF2-SHA-256, 310.000 Iterationen |
| Schlüssel | Entsperrter CryptoKey im jeweiligen App-Arbeitsspeicher | Sitzungsschlüssel im Arbeitsspeicher |
| Export | Eigenes verschlüsseltes JSON-Backup je Medical-Vault-App | Eigenes `.hdvault`-Backup |
| Schnittstelle | `H.MedicalVault` bietet aktuell Registrierung und Öffnen; Entschlüsselungs-/Speicherfunktionen bleiben im v167-Modul intern | `H.DataVault` bietet u. a. `create`, `unlock`, `put`, `get`, `list`, `deleteRecord`, Backup-Import/-Export und Status |
| Automatische Migration | Nicht vorhanden | Im Modultext und in der Oberfläche ausdrücklich ausgeschlossen |

### Konsequenz für die medizinische Integration

- Die Medical-Vault-Daten der beiden Apps liegen in getrennten `localStorage`-Einträgen (`haldo_v167_laborwerte_vault` und `haldo_v167_medication_vault`). Ein angelegter v180-DataVault verschiebt diese Daten nicht automatisch.
- Gleiche KDF-/Verschlüsselungsparameter bedeuten **nicht**, dass die Tresore austauschbar sind: Format, Schlüssel-Salz, Nonce, Speicherort, API und Datenumschlag unterscheiden sich.
- Die v167-Datensatz-IDs werden mit dem Präfix `h167-` erzeugt. Die aktuelle v180-`put(value, existingId)`-Schnittstelle validiert über eine engere ID-Regel (Hex-Zeichen und Bindestriche). Eine Migration darf daher alte IDs nicht ungeprüft als v180-ID wiederverwenden. Eine Quell-ID kann bei einer geplanten Migration als normales Payload-Feld erhalten bleiben.
- v180 akzeptiert serialisierbare JSON-Payloads, beschränkt einen Datensatz auf 2 MB und den Tresor auf 5.000 Datensätze. Die Migration muss diese Grenzen vor dem Schreiben prüfen.
- Der v167-UI-Backup-Export und der v180-`exportEncryptedBackup`-Export sind unterschiedliche Backup-Formate. Keiner darf als Import des jeweils anderen ausgegeben werden.

### Vorgeschriebener Migrationsablauf – noch nicht implementiert

1. Vor dem Start beide vorhandenen Medical-Vault-Backups und den v180-Tresorstatus getrennt erfassen; niemals einen bestehenden Tresor automatisch überschreiben.
2. Beide Quell-Vaults mit der Nutzer-Passphrase entsperren und die Datensätze über eine ausdrücklich implementierte, eng begrenzte Export-/Migrationsschnittstelle entschlüsseln.
3. Jedes Ziel-Payload schema-validieren, Feldgrößen und Gesamtanzahl prüfen sowie die ursprüngliche Quell-App-ID und Quell-Datensatz-ID als Migrationsmetadaten bewahren.
4. Im Ziel-DataVault schreiben und anschließend jeden Datensatz zurücklesen und inhaltlich vergleichen; Fehler/Abbrüche müssen wiederaufnehmbar und idempotent sein.
5. Einen vollständigen Migrationsbericht mit Anzahl gelesen, geschrieben, verifiziert und fehlgeschlagen anzeigen. Keine sensiblen Inhalte in Logs oder Statusdateien schreiben.
6. Erst nach Nutzerprüfung und separat exportiertem, erfolgreich geprüften Backup darf eine spätere Lösch-/Archiventscheidung über den alten Speicher überhaupt angeboten werden. Die erste Migration löscht niemals Quelldaten.

**Integrationsentscheidung:** v167 und v180 bleiben bis zur Implementierung und zum erfolgreichen Browser-E2E-Nachweis getrennt. Es wurden in diesem Schritt keine Gesundheitsdaten gelesen, entschlüsselt, migriert oder gelöscht; geändert wurde ausschließlich die technische Statusdokumentation.

### Live-Nachprüfung PR #7 nach dem Dokumentationscommit

- Status-Audit-Commit: `9d3ae3d0ad995961809e70be1a8c8bd45361fa25`.
- [GitHub Actions Run #46170147023](https://github.com/haldoaios-Official/HalDo/actions/runs/46170147023): Syntax-, Vertrags- und Chromium-System-Center-Prüfung **erfolgreich**.
- Die zuletzt abgerufene PR-API meldete `mergeable: true` und `mergeable_state: clean`; PR #7 ist weiterhin offen. Das ist kein Merge- oder Pages-Release-Nachweis.


### Aktualisierung nach v180-/v167-Tresorprüfung (28.11.2026)

- Neuester PR-#7-Head: `e887e4eab2a17cc998d96300169c29629db4b872`.
- Dieser Commit ändert ausschließlich `HALDO_STATUS.md`; der vorherige Code-/System-Center-Stand wurde dadurch nicht verändert.
- Für den vorherigen PR-#7-Head `9d3ae3d0ad995961809e70be1a8c8bd45361fa25` ist [Run #46170147023](https://github.com/haldoaios-Official/HalDo/actions/runs/46170147023) erfolgreich abgeschlossen. Für den reinen Dokumentationscommit `e887e4e` wurde bei der Live-Abfrage kein eigener Check-Run zurückgegeben.
- Die aktuelle PR-API meldet `mergeable: true`, `mergeable_state: clean`; PR #7 bleibt offen und ist nicht gemergt. GitHub Pages wurde nicht neu veröffentlicht.
- Der v167-/v180-Speicherabgleich ist ein dokumentierter Integrationsblocker für eine spätere Vereinheitlichung, kein bereits umgesetzter Migrationscode.


## 13. Live-Nachprüfung und nächste App-Paarung (28.11.2026, 22:xx CET)

### PR #7 – aktueller GitHub-Stand
- Aktueller PR-Head: `7b7515976e814be17ac4c964f9fb8eef5004015f`.
- Branchvergleich gegen `main` (`7af5fac66fb9f810e4fc5d5f9dcd420afa04dc24)): **216 Commits voraus, 1 Commit zurück**.
- Der einzige Commit Rückstand entfernt `Astronaut.glb` aus `main`. Die Datei ist auf dem PR-Branch noch vorhanden. In der `index.html` beider Branches wurde kein direkter Verweis auf `Astronaut.glb` gefunden; weitere mögliche HTML-/Asset-Referenzen müssen vor einer Entscheidung vollständig geprüft werden. Deshalb wird das Asset nicht automatisch gelöscht oder überschrieben.
- GitHub meldet `mergeable: true`, aber `mergeable_state: unstable`. PR #7 bleibt offen; kein Merge und kein Pages-Release.
- [GitHub Actions Run #185](https://github.com/haldoaios-Official/HalDo/actions/runs/46170321608) wurde für den aktuellen PR-Head erfolgreich abgeschlossen. Alle 19 Prüfschritte einschließlich Chromium-System-Center-Browserabnahme waren erfolgreich.
- Dieser Test belegt den geprüften System-Center-/Runtime-Vertrag, nicht die manuelle Fertigstellung aller 375 geplanten Apps.

### Nächste App-Paarung – Bestandsabgleich
- `arztbuch.js` enthält bereits einen einfachen Abschnitt „Krankenkasse & Überweisungen“ sowie allgemeine Sexualaufklärungsinhalte. Das ist kein Nachweis eigenständiger, vollständiger Apps.
- PR #1 enthält bereits HalDo Arzttermine & Überweisungen Pro (v173) sowie Krankheits- und Medikamentenlexika (v174). Diese bestehenden Module dürfen nicht dupliziert werden.
- In den geprüften Modulen wurde keine eigenständige HalDo Krankenkasse Pro und keine eigenständige HalDo Sexualbildung Pro nachgewiesen.
- Nächste geplante Paarung: **HalDo Krankenkasse Pro** und **HalDo Sexualbildung Pro**. Vor der Implementierung sind Registry-/Kategorie-IDs, Speicher- und Datenschutzgrenzen, fachliche Inhalte, App-Fensterintegration und Browser-Vertragstests festzulegen.
- Krankenkassen-App: zunächst Dokumenten-/Kontakt-/Versicherungsdaten-Organisation und Fristenübersicht; keine erfundene direkte Kassenanbindung oder Leistungszusage.
- Sexualbildungs-App: altersangemessene, sachliche Gesundheitsbildung mit Quellen, Privatsphäre und klaren Grenzen; keine Diagnose und keine individualisierte Behandlung.

**Änderungsumfang dieses Nachtrags:** Nur diese Statusdatei. Keine App-Datei, Registry, Launcher-Integration, Branchbasis oder Live-Version wurde verändert.



## 14. Live-Status nach den medizinischen v184-Tests (28.11.2026)

Dieser Nachtrag hält die zuletzt direkt bei GitHub bestätigten Stände fest. Er ersetzt ältere Statusangaben, sobald diese abweichen.

### System Center Pro – PR #7
- PR: [#7 – HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7)
- Branch: `feature/haldo-system-center-pro-20261128`
- Geprüfter Head: `d574e05f0738064646a01b9f35db8fccf9b79373`
- GitHub-Status beim Abruf: offen, nicht Draft, `mergeable: true`, `mergeable_state: clean`.
- Umfang laut PR-API: 17 geänderte Dateien, 2.917 Additionen und 104 Löschungen.
- [Actions Run 46192604640](https://github.com/haldoaios-Official/HalDo/actions/runs/46192604640): **success** für den aktuellen Head; der Workflow „Validate HalDo Media and System Modules“ wurde vollständig abgeschlossen.
- Das ist ein erfolgreicher automatisierter Prüfnachweis. PR #7 ist dadurch noch nicht gemergt und nicht auf GitHub Pages veröffentlicht.

### Medizinische Erweiterung – PR #8 und PR #9
- [PR #8 – HalDo Medical Vault Migration Pro](https://github.com/haldoaios-Official/HalDo/pull/8): offen, Draft; Basis `work-v167-medical-apps`, Head-Branch `feature/haldo-medical-vault-migration-20261128`. Der zugehörige Medical-Vault-Migration-Workflow [Run 46190667458](https://github.com/haldoaios-Official/HalDo/actions/runs/46190667458) wurde erfolgreich abgeschlossen.
- [PR #9 – HalDo Krankenkasse Pro und Sexualbildung Pro](https://github.com/haldoaios-Official/HalDo/pull/9): offen, Draft; baut auf dem Branch von PR #8 auf. Head: `a05fae46ecc8778e64103dd6c1f824d820fd3923`.
- Der erste PR-#9-Lauf hatte eine veraltete feste Modulerwartung (95 statt des inzwischen tatsächlichen Registerbestands) im Browser-Regressionstest. Die Anwendung selbst wurde dadurch nicht als fehlerhaft nachgewiesen.
- Der Test wurde so geändert, dass die Modulanzahl dynamisch gegen die App-Anzahl geprüft wird und Krankenkasse/Sexualbildung ausdrücklich als Module sowie in den A–Z-Kategorien K und S geprüft werden.
- [Actions Run 46194726448](https://github.com/haldoaios-Official/HalDo/actions/runs/46194726448) und [Run 46194722439](https://github.com/haldoaios-Official/HalDo/actions/runs/46194722439): beide **success** für den korrigierten Commit.
- PR #8 und PR #9 bleiben gestapelt. Ihre Reihenfolge und Basis müssen bei der späteren Integration erhalten bleiben; ein grüner Testlauf allein ist keine Merge-Freigabe.

### Nächste sichere Arbeit
1. Die bestehende Systemzentrale als zentrale Fortschrittsanzeige beibehalten; keine zweite parallele Inventar-App anlegen.
2. Nach Integration der medizinischen Branch-Kette die dynamische Erkennung und die App-Profile in System Center gegen die neuen Module erneut prüfen.
3. Vor jeder Zusammenführung Branchbasis, tatsächlichen Head, Konfliktstatus und alle zugehörigen Checks erneut abrufen.
4. Nach einem Merge Pages-Deployment gesondert kontrollieren. Bis dahin bleibt der Veröffentlichungsstatus **nicht veröffentlicht**.

**Änderungsumfang dieses Nachtrags:** ausschließlich diese Statusdokumentation auf dem PR-#7-Branch. Keine App-Funktion, kein medizinischer Datensatz und keine bestehende Registry wurde verändert. Es wurde kein PR gemergt und kein Deployment ausgelöst.


## 15. Live-Nachprüfung System Center – 28.11.2026

- PR [#7 – HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7) bleibt offen und ist nicht gemergt oder auf GitHub Pages veröffentlicht.
- Branch-Head zum geprüften Stand: `0c582fa39286fca2bbe801061c732a2abe3614a6`.
- [GitHub Actions Run #46196199298](https://github.com/haldoaios-Official/HalDo/actions/runs/46196199298): **success**. Alle Schritte einschließlich Chromium-System-Center-Browserabnahme sind erfolgreich.
- Der System-Center-Nachweis zeigt jetzt diesen konkreten geprüften Code-Commit und Run; Vertrags- und Browser-Test kontrollieren dieselben Referenzen.
- Vergleich gegen `main`: 221 Commits voraus, 1 Commit zurück. Der Rückstand ist der Main-Commit `7af5fac66fb9f810e4fc5d5f9dcd420afa04dc24` („Delete Astronaut.glb“). Die Datei ist im PR-Branch vorhanden, fehlt in `main`; sie erscheint nicht in der PR-Änderungsliste. In den geprüften Avatar-/Anatomie-HTML- und JS-Dateien wurde kein Verweis auf den Dateinamen gefunden. Sie wird nicht automatisch wiederhergestellt oder gelöscht.
- GitHub meldet für PR #7 `mergeable: true`; der Branch ist dennoch einen Commit hinter `main`. Vor einer späteren Merge-Entscheidung bleibt ein frischer Vergleich erforderlich.
- Dieser Stand belegt die automatisierten System-Center- und Runtime-Tests, nicht die vollständige manuelle Abnahme aller geplanten Apps.

**Änderungsumfang:** System-Center-Nachweiskarte und die dazugehörigen Vertrags-/Browserassertions werden auf den zuletzt vollständig geprüften Code-Commit referenziert. Keine bestehenden Apps wurden entfernt; kein Merge, Rebase oder Pages-Deployment wurde ausgeführt.


## 16. Live-Nachweis System Center – Run #190 (28.11.2026)

- Geprüfter PR-#7-Branch: `feature/haldo-system-center-pro-20261128`.
- Exakter getesteter Head: `c62dfde489d1e5bfaa655112c96829127230afa4`.
- [GitHub Actions Run #46196409240](https://github.com/haldoaios-Official/HalDo/actions/runs/46196409240): **success**. Der vollständige Workflow einschließlich „Run System Center browser acceptance“ und Chromium wurde abgeschlossen.
- GitHub meldet PR #7 weiterhin offen, nicht Draft und `mergeable: true`. Der PR ist nicht gemergt und nicht auf GitHub Pages veröffentlicht.
- Der System-Center-Nachweis und sein Vertragstest wurden auf genau diesen erfolgreichen Lauf und den getesteten Commit aktualisiert. Der nächste Workflow prüft diese Nachweisaktualisierung erneut.
- PR #7 liegt laut Vergleich gegen `main` weiterhin 1 Commit zurück (Main-Commit `7af5fac66fb9f810e4fc5d5f9dcd420afa04dc24`, „Delete Astronaut.glb“). Kein automatischer Rebase oder Merge.

**Änderungsumfang:** ausschließlich Aktualisierung der sichtbaren CI-Nachweiskarte, der dazugehörigen Vertragsassertions und dieses Statusnachtrags. Keine bestehenden Apps entfernt oder umgebaut; kein Merge und kein Deployment.


## 17. Korrektur des Browser-Abnahmetests – 28.11.2026

- [Actions Run #46197227601](https://github.com/haldoaios-Official/HalDo/actions/runs/46197227601) wurde abgeschlossen und schlug ausschließlich im Schritt „Run System Center browser acceptance“ fehl.
- Ursache laut Job-Log: `scripts/test-system-center-browser.mjs` erwartete noch Run `46196199298` und Commit `0c582fa...`, während die sichtbare Nachweiskarte bereits korrekt Run `46196409240` und Commit `c62dfde...` anzeigte. Der Browsertest prüfte somit veraltete Referenzen.
- Korrektur: Browser-Abnahmetest auf die tatsächlich angezeigte erfolgreiche Nachweiskarte (Run #190 / Commit `c62dfde489d1e5bfaa655112c96829127230afa4`) aktualisiert.
- Korrektur-Commit: `3f63eedb827e7b3557a95f7ff3f4583ad9d488bc`.
- Die vorherigen Syntax-, Registry-, Diagnostik-, Dependency-, Human3D- und Runtime-Tests waren in Run #191 erfolgreich. Die erneute vollständige Browserabnahme muss nach dem Korrektur-Commit noch erfolgreich abgeschlossen werden.
- PR #7 bleibt offen; kein Merge, Rebase oder Pages-Deployment wurde ausgeführt.

**Änderungsumfang:** ausschließlich die beiden alten Referenzen im System-Center-Browser-Abnahmetest wurden auf den aktuellen Nachweis umgestellt. Keine App-Funktion wurde verändert.


## 18. Dynamische CI-Nachweisprüfung – Run #196 (28.11.2026)

- [GitHub Actions Run #46197720444](https://github.com/haldoaios-Official/HalDo/actions/runs/46197720444): **success** für den PR-#7-Head `1f3b811c44a4dbe8545089d47facd4ca30e063d3`.
- Der vollständige Workflow „JavaScript syntax, runtime contracts and Chromium acceptance“ wurde erfolgreich abgeschlossen. Der Job enthält Syntax-, Registry-, Diagnostik-, Dependency-, Human3D-, Runtime- und Chromium-System-Center-Prüfungen.
- Die Browser- und Vertragsprüfungen sind nun dynamisch: Sie lesen Run-Nummer und vollständige Commit-ID aus der sichtbaren CI-Nachweiskarte und prüfen, ob die zugehörigen GitHub-Links genau auf diese Werte zeigen. Alte, fest codierte Run-/Commit-Referenzen werden damit nicht mehr als dauerhafte Sollwerte verwendet.
- GitHub meldet PR #7 weiterhin offen und `mergeable: true`. Der PR ist nicht gemergt und nicht auf GitHub Pages veröffentlicht.
- Der Nachweis bestätigt den automatisierten Testvertrag des aktuellen PR-Heads. Er bestätigt ausdrücklich nicht, dass alle 375 geplanten App-Plätze als vollständige Fach-Apps implementiert oder manuell abgenommen sind.

**Änderungsumfang:** Dieser Statusnachtrag dokumentiert den erfolgreichen Run #196 und die dynamische Nachweisprüfung. Keine App-Funktion, Registry, Branchbasis oder Live-Version wurde durch diesen Dokumentationsnachtrag verändert. Kein Merge, Rebase oder Deployment wurde ausgeführt.


## 19. Getrennte App-Abnahme- und Auslieferungsnachweise – Run #202 (28.11.2026)

- System Center unterscheidet im App-Inventar jetzt ausdrücklich zwischen technischer Modulerkennung, dokumentiertem Profil, app-spezifischer funktionaler Abnahme und Auslieferungsstatus.
- Für jeden App-Eintrag lautet der Abnahmestatus zunächst **„Keine app-spezifische Funktionsabnahme dokumentiert“**. Ein allgemeiner Repository-/CI-Lauf wird nicht als individuelle App-Abnahme ausgegeben.
- Merge und Veröffentlichung werden nicht aus Modul- oder Registry-Status abgeleitet, sondern separat auf Pull-Request- bzw. Release-Ebene nachgewiesen.
- Die beiden neuen Nachweisfelder sind in der App-Detailansicht und im CSV-Export sichtbar. Der JSON-Fortschrittsbericht enthält explizite Interpretationsregeln, damit weder CI-Erfolg noch Katalogmitgliedschaft als Fertigstellung missverstanden werden.
- Browser-Abnahmetest prüft die neuen Angaben in der echten System-Center-Detailansicht. Der Vertrags-/Inventartest prüft die Statusfelder und die getrennte PR-/Release-Ebene.
- [GitHub Actions Run #46200209898](https://github.com/haldoaios-Official/HalDo/actions/runs/46200209898): **success** für den PR-#7-Head `fe40bf7dbf3ae5d5c1b52373399a99077de25d95`. Alle Schritte einschließlich Chromium-System-Center-Browserabnahme waren erfolgreich.
- [Vorheriger Browser-Abnahmelauf #201](https://github.com/haldoaios-Official/HalDo/actions/runs/46200109711) bestätigte bereits die neuen Detailfelder; Run #202 prüfte zusätzlich den bereinigten Vertragstest ohne doppelte Assertions.
- PR [#7 – HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7) bleibt offen und mergebar. Kein Merge, Rebase oder GitHub-Pages-Deployment wurde ausgeführt.

**Änderungsumfang:** System-Center-Inventar, Detailansicht, CSV-/JSON-Nachweise und zugehörige Vertrags-/Chromium-Tests. Keine bestehende App wurde entfernt oder als fertig markiert, ohne app-spezifischen Nachweis.


## 20. App-spezifische Abnahmepläne – Run #211 (28.11.2026)

- Jede App im System-Center-Inventar erhält jetzt einen eigenen, zunächst offenen Abnahmeplan.
- Der Plan umfasst den Start über den HalDo-Launcher, einzelne Kriterien aus dem dokumentierten Funktionsumfang sowie Fehler-/Grenzfälle, Daten-/Speicher-/Exportverhalten und Bedienbarkeit/Browserkompatibilität.
- Wenn ein App-Profil dokumentierte Kernfunktionen enthält, werden diese einzeln in Prüfkriterien überführt. Wenn kein Funktionsumfang dokumentiert ist, bleibt ein ausdrücklich offenes Kriterium zur Festlegung und Prüfung des Fachumfangs bestehen.
- Bei Apps ohne erkanntes Startziel weist das Launcher-Kriterium auf das fehlende Modul hin. Ein vorhandener Platzhalter wird nicht als funktionsfähige Fach-App behandelt.
- Alle Kriterien starten mit `not-tested`. Die Checkliste ist ausdrücklich **kein Testergebnis** und kein Kriterium wird ohne konkreten Nachweis als bestanden markiert.
- Die App-Detailansicht zeigt die vollständige Prüfliste. Der CSV-Export enthält eine Spalte zur Zahl der offenen Kriterien. Der JSON-Fortschrittsbericht verwendet Schema-Version 2 und zählt App-Pläne sowie offene Kriterien.
- Vertrags- und Chromium-Browsertests prüfen sowohl die Kriterien je App als auch die Darstellung in der Detailansicht und den JSON-Export.
- [GitHub Actions Run #46201295523](https://github.com/haldoaios-Official/HalDo/actions/runs/46201295523): **success** für den Code-Commit `a926877e1c6296c2171fb8d1c74c967d4db1ff0d`, einschließlich Chromium-System-Center-Abnahme.
- Die sichtbare CI-Nachweiskarte im System Center wurde anschließend auf Run #211 und den dazugehörigen getesteten Code-Commit aktualisiert (Dokumentations-/Nachweis-Commit `5da0f20df6a10a502deac73db556843297df5d05`).
- [GitHub Actions Run #46201414912](https://github.com/haldoaios-Official/HalDo/actions/runs/46201414912): **success** für den Nachweis-Karten-Commit `5da0f20df6a10a502deac73db556843297df5d05`. Dieser Lauf bestätigte auch, dass die sichtbaren Run-/Commit-Links dynamisch zur aktualisierten Nachweiskarte passen.
- PR [#7 – HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7) bleibt offen. Kein Merge, Rebase oder Deployment wurde ausgeführt.

**Änderungsumfang:** Abnahmeplan-Generator, App-Detailansicht, offene Kriterien im Dashboard, CSV-/JSON-Export sowie Vertrags- und Browserabnahmetests. Die Kriterien sind ein Prüfplan; die Apps selbst sind dadurch nicht automatisch funktional abgenommen.

## 21. App-spezifisches Abnahmenachweis-Register (lokaler Browser-Speicher)

- Das System Center besitzt jetzt in jeder App-Detailansicht ein Formular zum Erfassen konkreter Abnahmenachweise: Tester, Testdatum, getestete Version/Commit, Ergebnis (bestanden/fehlgeschlagen/blockiert), optionaler Reviewer, Ticket-/Issue-Referenz und reproduzierbare Testnotizen.
- Pflichtfelder werden vor dem Speichern geprüft. Eingaben werden begrenzt und als strukturierte Datensätze im Browser-localStorage unter einem versionierten HalDo-Schlüssel gespeichert.
- Die Oberfläche zeigt vorhandene Nachweise je App an. Der CSV-Export enthält zusätzlich die Anzahl der erfassten Nachweise; der JSON-Fortschrittsbericht verwendet inzwischen Schema v4 und kennzeichnet den lokalen Speicherumfang.
- **Wichtige Grenze:** Diese Datensätze bleiben auf dem jeweiligen Browserprofil/Gerät. Sie werden nicht automatisch an GitHub oder einen Server übertragen und sind kein zentral synchronisiertes Qualitätsregister.
- Ein erfasster Nachweis setzt die App nicht automatisch auf „abgenommen“. Die individuellen Kriterien bleiben „Noch nicht geprüft“, bis ein eigener kriteriumsbezogener Prüfablauf und belastbare Belege vorliegen. Ein allgemeiner CI-Lauf ersetzt keine manuelle App-Abnahme.
- Browser- und Vertragstests prüfen Formular, Pflichtfelder, lokale Speicherung, Abruf, Export-Schema und ausdrücklich, dass ein positiver Einzel-Nachweis die Kriterien nicht automatisch als bestanden markiert.
- Während der schrittweisen Einführung wurden zwei Testhürden sichtbar und korrigiert: eine veraltete CSV-Header-Erwartung im Vertragstest und ein doppelter Schließen-Klick im neuen Browser-Test. Zusätzlich behandelt der Modulvertrag Umgebungen ohne localStorage ausdrücklich, ohne unnötige Konsolenfehler.
- **CI-Nachweis:** Run #220 erfolgreich (JavaScript-/Vertragsprüfungen und Chromium-Browserabnahme) auf Commit `71e881333e08852db0c4a9cf09057f42848f926f`: https://github.com/haldoaios-Official/HalDo/actions/runs/46202454477.

## 22. Portables Abnahmenachweis-Backup (Export / Import)

- Das System Center bietet jetzt zwei sichtbare Aktionen: „Abnahmenachweise sichern“ und „Sicherung importieren“.
- Der Export erstellt eine eigenständige JSON-Datei mit Bundle-Kennung, Schema-Version, Exportzeitpunkt, App-IDs und Nachweisdatensätzen. Der Dateiinhalt enthält keine Zugangstoken oder GitHub-Geheimnisse.
- Der Import akzeptiert nur das bekannte Bundle-Format und die Schema-Version 1, begrenzt die Dateigröße auf 2 MB, prüft bekannte App-IDs, Pflichtfelder, Ergebniswerte und echte Kalenderdaten.
- Importierte Datensätze werden bereinigt, anhand ihrer stabilen Nachweis-ID dedupliziert und mit vorhandenen lokalen Nachweisen zusammengeführt. Wiederholter Import derselben Datei erzeugt keine Duplikate.
- Der Import ist bewusst keine automatische Cloud-Synchronisierung: Die JSON-Datei kann manuell auf ein anderes Gerät übertragen werden. Der lokale Browser-Speicher bleibt der aktuelle Speicherort; ein zentraler, authentifizierter Serverdienst ist noch nicht vorhanden.
- Vertragstests prüfen Schema, ungültige Formate und fehlenden Browser-Speicher. Chromium-Tests prüfen Download, Wiederherstellung nach lokalem Löschen und idempotenten Doppelimport.
- Der erste CI-Lauf nach der Schema-Erweiterung meldete eine veraltete Erwartung „Schema v3“ im Browser-Test. Diese Test-Erwartung wurde auf Schema v4 aktualisiert.
- **CI-Nachweis:** GitHub Actions Run #226 erfolgreich auf Code-Commit `cd06a68940225d6c4130893279c9b6ed3255fc6d`; Vertragstests und Chromium-Browserabnahme einschließlich Download, Wiederherstellung und idempotentem Doppelimport bestanden: https://github.com/haldoaios-Official/HalDo/actions/runs/46203439108.
- Die sichtbare CI-Nachweiskarte im System Center wurde auf diesen konkreten erfolgreichen Lauf aktualisiert. **Run #228** hat anschließend auch die aktualisierte Nachweiskarte, deren GitHub-Links und den gesamten Chromium-Test erneut erfolgreich geprüft: https://github.com/haldoaios-Official/HalDo/actions/runs/46203560282.
- Die Karte zeigt bewusst den letzten vollständig geprüften Funktions-Commit aus Run #226; Run #228 bestätigt, dass die Karte selbst korrekt auf diesen Testlauf und Commit verweist.



## 23. Sichere Zielarchitektur für zentrale Qualitäts-Synchronisierung

- Neue Architekturentscheidung dokumentiert in [`docs/HALDO_QUALITY_SYNC_ARCHITECTURE.md`](docs/HALDO_QUALITY_SYNC_ARCHITECTURE.md).
- Die Bestandsaufnahme bestätigt den aktuellen Veröffentlichungsweg über statische GitHub Pages. Der vorhandene Deploy-Workflow stellt keinen API-Server bereit. Im untersuchten Arbeitsbranch wurden keine Backend-/Serverless-Konfigurationen oder ein vorhandener Identity-Provider gefunden.
- Deshalb wurde **keine** scheinbare Cloud-Synchronisierung eingebaut und kein GitHub-Zugriffstoken in den Browser gelegt.
- Der Entwurf beschreibt getrennte Komponenten für Web-Client, OIDC-Identität, Quality-Sync-API, Datenbank, unveränderliche Nachweisrevisionen und Audit-Log; außerdem Rollen, Projektgrenzen, idempotente Synchronisierung, Konfliktbehandlung, Sicherheitskontrollen und Abnahmekriterien.
- Die bestehende lokale JSON-Sicherung bleibt als Offline-Fallback bestehen. Medizinische/persönliche Gesundheitsdaten sind ausdrücklich vom Qualitätsregister ausgeschlossen.
- **Noch nicht implementiert:** Backend, Login, Datenbank, zentrale API, Serverbetrieb und Cloud-Synchronisierung. Diese Funktionen dürfen im System Center nicht als aktiv dargestellt werden.
- **Änderung in diesem Schritt:** Architektur- und Bestandsdokumentation; keine Laufzeitfunktion und kein Deployment.
- PR [#7 – HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7) bleibt offen und ungemergt.


## 24. Maschinenlesbarer Quality-Sync-API-Vertrag (OpenAPI 3.1)

- Neuer API-Vertrag: [`docs/haldo-quality-sync.openapi.json`](docs/haldo-quality-sync.openapi.json). Er beschreibt Identitätskontext, Projektübersicht, Nachweis-Lese-/Schreibzugriffe, unveränderliche Nachweisrevisionen, Batch-Synchronisierung und Operationsbelege.
- Der Vertrag definiert Bearer-JWT als Authentifizierungsmechanismus (serverseitige Tokenprüfung), Idempotency-Key, Rollen, Default-Deny, serverseitige Projektgrenzen, Fehlerantworten sowie explizite Konflikt-/Payload-/Validierungsstatus.
- Datenschemata begrenzen Felder und Größen, verbieten unbekannte Eigenschaften und schließen Patientendaten, Diagnosen, Medikamente, Laborwerte und Gesundheitsdokumente ausdrücklich aus.
- Die Serveradresse endet absichtlich auf `example.invalid`: Es ist ein Platzhalter und kein produktiver Dienst.
- Neuer Vertragstest: `scripts/test-quality-sync-contract.mjs`. Er prüft OpenAPI-Version, Endpunkte, Authentifizierung, Idempotenz, Konfliktantworten, Revisionen, Rollenregeln, Datenschutzgrenzen und das Fehlen typischer Secret-Muster.
- Der Workflow `.github/workflows/validate-media-studios.yml` führt diesen Test bei Änderungen am API-Vertrag oder Testskript aus.
- **Noch nicht implementiert:** API-Server, Identity-Provider, Datenbank, Token-Ausstellung/-Validierung, Laufzeit-Autorisierung und Synchronisierung. Ein OpenAPI-Vertrag ist keine aktive API.
- **CI-Nachweis:** wird nach Abschluss des Workflows auf diesem Commit ergänzt.

- **CI-Nachweis:** GitHub Actions Run #237 erfolgreich auf Test-Commit `6725afa474d4513a02c46c0de2df3f0bac03a2e8`: [Run #237](https://github.com/haldoaios-Official/HalDo/actions/runs/46265680871). Der neue Quality-Sync-Vertragstest, sämtliche bestehenden JavaScript-/Vertragstests und die Chromium-System-Center-Abnahme waren erfolgreich.
- Der erste Lauf fand eine zu streng escaped Regex-Erwartung im Test für die absichtliche `example.invalid`-Platzhalteradresse. Die Testassertion wurde auf einen direkten Suffixvergleich vereinfacht; der vollständige Folgelauf #237 bestand.


## 12. A–Z Planned Catalog Pro – 227 fehlende Planplätze benannt (29.11.2026)

- Neue Datei: `az-planned-catalog-pro.js`. Sie ergänzt **227 eindeutig benannte HalDo-Plan-Apps** als ausdrücklich geplante, nicht registrierte Katalogeinträge.
- Einbindung in `index.html`: nach den v165/v166-Kategorie-Erweiterungen und vor `system-center-pro.js`. Das System Center liest diese Einträge über die vorhandene `H.Master.getCategoryCatalogApps()`-Schnittstelle ein.
- Die neuen Einträge werden nicht in die Kern-Registry aufgenommen, erhalten keine Launcher-Route und werden nicht als implementiert ausgegeben. Im System Center bleiben sie Katalog-only / planned-only und ohne erkanntes Modul.
- Verteilung der 227 neuen Plan-Apps nach Kategorie: A 12, B 31, C 19, D 13, E 10, F 6, G 9, H 10, I 10, J 8, K 10, L 8, M 0, N 6, O 0, P 6, Q 4, R 7, S 11, T 8, U 12, V 6, W 6, X 3, Y 2, Z 10.
- Zusammen mit dem zuvor dokumentierten Katalog ergeben sich rechnerisch 375 Kategorie-Zuordnungen, 342 eindeutige Katalog-IDs und 33 Mehrfachzuordnungen. Die Kern-Registry wird dadurch nicht vergrößert.
- Neue Prüfung: `scripts/test-az-planned-catalog.mjs` prüft 227 Einträge, eindeutige IDs, HalDo-Namensgebung, planned-only-Metadaten und den Erhalt vorhandener Katalogeinträge.
- `scripts/test-system-center-browser.mjs` prüft zusätzlich 375 Zuordnungen, 342 IDs, 33 Mehrfachzuordnungen, null unbenannte Planplätze sowie alle 227 geplanten Einträge als catalog-only / planned-only / missing.
- Der erste CI-Lauf [#242](https://github.com/haldoaios-Official/HalDo/actions/runs/46266239141) bestand den Syntax-Check des neuen Katalogs, scheiterte aber im neuen Test, weil die `.mjs`-Testdatei CommonJS-`require` verwendete, obwohl das Repository ES-Module nutzt. Der Test wurde auf native ES-Module-Imports umgestellt (Commit `c122e21194ca75db25da44faebea52f67b78e746`). Danach wurde der Browser-Test um die vollständige 227er-Integrationsprüfung ergänzt (Commit `f8ad379dcad9f743d2b9ef42654b13bfcc6c9a8e`). Die erste Chromium-Abnahme [Run #245](https://github.com/haldoaios-Official/HalDo/actions/runs/46266503395) fand eine reale Überbelegung in Kategorie S (21 von 20 Plätzen). Die Planung wurde um einen Eintrag reduziert und ein Test ergänzt, der jede Kategorie exakt gegen ihre Sollgröße prüft. **Run #249** ist anschließend vollständig erfolgreich abgeschlossen: Syntax, Katalogvertrag, System-Center-Verträge, Abhängigkeiten, Runtime-Prüfungen und Chromium-Browserabnahme. Nachweis: https://github.com/haldoaios-Official/HalDo/actions/runs/46266974148. Geprüfter Commit: 37097f53ab808f8baca75c87a57e3ef73aaf1ac2.
- Die direkte Branch-Gegenüberstellung meldet aktuell `diverged`, 300 Commits voraus und 1 zurück. Das ersetzt keine PR-Mergeprüfung. `main` wurde nicht geändert; es wurde nichts gemergt oder veröffentlicht.

| Kategorie | Neue geplante Einträge | Kategorie | Neue geplante Einträge | Kategorie | Neue geplante Einträge |
|---|---:|---|---:|---|---:|
| A | 12 | J | 8 | S | 12 |
| B | 31 | K | 10 | T | 8 |
| C | 19 | L | 8 | U | 12 |
| D | 13 | M | 0 | V | 6 |
| E | 10 | N | 6 | W | 6 |
| F | 6 | O | 0 | X | 3 |
| G | 9 | P | 6 | Y | 2 |
| H | 10 | Q | 4 | Z | 10 |
| I | 10 | R | 7 | **Summe** | **227** |


### Korrektur der A–Z-Ausgangszählung nach Chromium-Abnahme (29.11.2026)

Die erste Browsermessung zeigte, dass der vorhandene Katalog vor dem neuen Backlog **148 Kategorie-Zuordnungen und 115 eindeutige IDs** enthielt – nicht 147/114 wie in der vorherigen Zusammenfassung dokumentiert. Kategorie S hatte bereits 9 vorhandene Einträge statt der angenommenen 8. Deshalb wurde der neue Planbestand von 228 auf **227** reduziert; Kategorie S erhält 11 neue Einträge. Damit sind alle Kategorien exakt gefüllt: **375/375 Kategorie-Zuordnungen, 342 eindeutige Katalog-IDs, 33 Mehrfachzuordnungen, 0 Planplätze ohne ID**. Die 227 neuen Einträge bleiben planned-only, nicht registriert und ohne Modul.

**Abnahme:** [GitHub Actions Run #249 – success](https://github.com/haldoaios-Official/HalDo/actions/runs/46266974148), Commit 37097f53ab808f8baca75c87a57e3ef73aaf1ac2. Der Chromium-Test bestätigt die exakte Kapazität jeder der 26 Kategorien und prüft alle 227 neuen Einträge als catalog-only / planned-only / missing.


## 13. System Center Pro – Planstatus, Projektübersicht und CI-Nachweis sichtbar gemacht (29.11.2026)

- Die 227 neuen Katalogeinträge erhalten im Live-Inventar jetzt eigene Felder: `plannedOnly`, `planStatus: planned-only`, die sichtbare Kennzeichnung **Geplant · nicht registriert** sowie einen Hinweis, dass Implementierung und Funktionsabnahme noch fehlen.
- Der Detailbereich gibt für diese Einträge einen passenden nächsten Schritt aus: fachlichen Umfang und Priorität festlegen, dann eigenständig implementieren und prüfen, erst danach registrieren.
- Der Fortschritts-JSON-Export zählt die 227 Plan-Apps separat über `plannedOnlyCatalogEntries`; der CSV-Export enthält eine eigene Spalte `Planstatus`.
- Die Projektübersicht „Was bisher in HalDo gebaut wurde“ enthält jetzt die Kachel **A–Z Planned Catalog Pro** und beschreibt die 227 Einträge ausdrücklich als nicht registriert und nicht implementiert.
- Der sichtbare CI-Nachweis im System Center verweist auf **Run #262** und den geprüften System-Center-Code-Commit `179403544a3ebd0870b28fb9be67fddee78b947a`. Die Browserprüfung kontrolliert die Run-Nummer, den vollständigen Commit-SHA und die tatsächlichen GitHub-Links.
- **Run #263 – success**: vollständige Prüfkette einschließlich System-Center-Vertragstest und Chromium-Browserabnahme; der Lauf bestätigt auch, dass die sichtbare Nachweiskarte korrekt auf Run #262 und dessen Code-Commit verweist. [Run #263 öffnen](https://github.com/haldoaios-Official/HalDo/actions/runs/46268061255). Der Browser-Test-Commit lautet `a686b7f081b592a0ae68be485d82012c9d71d5c8`.
- Die Zwischenläufe #253, #255 und #260 deckten veraltete Test-Fixtures bzw. eine falsche Annahme über Run-Nummer versus Run-ID auf. Die Fixtures, CSV-Vertragsprüfung und Browser-Assertions wurden angepasst; #262 und #263 sind danach erfolgreich.
- **Branch-Abgleich:** direkt vor diesem Statusupdate `diverged`, 322 Commits voraus und 1 zurück. Kein Merge, kein Rebase und keine Veröffentlichung; `main` bleibt unverändert.

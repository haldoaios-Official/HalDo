# HalDo AI OS Pro Max – Bestandsaudit für main



## Professional Suite / DataVault – Integrationskandidat 19.12.2026

Auf aktuellem Main (`0c09c34da724648caa12f4c41b8054b560317388`) werden PR #288s vier neue dynamische Module ergänzt: DataVault, Anwälte, Gesetze und Logo/Patent. Die bestehende AppStore-/Registry-ID `app-registry` bleibt die einzige Store-ID.

Geprüfter PR-Kandidaten-Head: `2f54cc2d21bf1d50dbbe1876161598b8a7f1b263`. Erwarteter Snapshot: 72 Basis-Registry-IDs + 28 dynamische IDs = 100 Apps; 124 statische IDs + 14 modulverwaltete + 1 System-Center-ID = 139 eindeutige Kategorie-Zuordnungen; 39 offene Plan-IDs; 236 unbenannte Sollplätze. Der echte Haupt-Shell-/Chromium-Test für Professional Suite und DataVault bestand 31/31. Die vier neuen Module sind deshalb im Kandidaten als `partial` erfasst, nicht als vollständig freigegeben. Der PR-Kandidat weist jetzt 0 vollständig akzeptierte Apps, 14 teilweise browsergeprüfte Apps und 86 Apps mit offener individueller Abnahme aus. Alle neun Freigabe-Gates bleiben für die vier neuen Apps offen.

**Sicherheitsgrenze:** Der DataVault ist ein gemeinsamer Same-Origin-Dienst. Namespace-Filter schützen vor versehentlichen Zugriffen vertrauenswürdiger Module, aber nicht vor bösartigem/kompromittiertem JavaScript im selben Origin. Es gibt noch keine produktive User-/Tenant-Authentifizierung oder serverseitige Autorisierung. Neue Legal-/IP-Module behaupten keine Rechtsberatung, Markenfreigabe oder amtliche Einreichung.

## PR #288 – aktueller Browser- und Evidenzstand (19.12.2026)

- **PR-Head:** `2f54cc2d21bf1d50dbbe1876161598b8a7f1b263`; alle **19/19 CI-Workflows** erfolgreich, 0 fehlgeschlagen, 0 aktiv.
- **Professional Suite / DataVault:** **31/31** echte Haupt-Shell-/Chromium-Assertions. Die vier IDs erhalten getrennte `partial`-Einträge in `app-acceptance-evidence.json`; die gemeinsame Suite wird nicht viermal als unabhängige Testserie ausgegeben.
- **Kandidaten-Abnahme:** 0 vollständig akzeptiert, 14 partial, 86 Apps mit individueller Abnahme offen. Für jede der 14 Apps bleiben alle neun Freigabe-Gates offen.
- **3D-Anatomie:** 34/34 Browserprüfungen; zusammengesetzter Skelett-Viewer mit 179/179 lokalen GLB-Teilen ([Run #50546441274](https://github.com/haldoaios-Official/HalDo/actions/runs/50546441274)). Keine klinische Validierung.
- **NVDA:** 29/29 reale Sprachansagen, 30/30 Gesamtprüfungen über acht Apps ([Run #50546441146](https://github.com/haldoaios-Official/HalDo/actions/runs/50546441146)). Der physische Hörtest über private Lautsprecher/Kopfhörer ist dadurch nicht nachgewiesen.
- **Read-only Live-Smokes:** Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6 prüfen ausschließlich die bereits veröffentlichte `main`-Seite. Sie testen nicht den PR-Kandidaten und sind kein Deployment.
- **Freigabe:** PR #288 bleibt Draft und ungemergt. Der PR-Branch wurde nicht deployed; `main` und GitHub Pages wurden durch diesen PR-Lauf nicht verändert.

## Aktueller Main-Prüfstand – 17.12.2026

**Geprüfter Main-Commit:** `3871ce5485600397a3512a0022b386666274152d` (PR #283; aktualisierte Evidenz-/Qualitätsdokumentation, keine Laufzeit- oder Registryänderung).

- **95 aktive Registry-Apps** und **95/95 sichtbare Apps / Platzierungen**.
- **26 A–Z-Kategorien**, **134 eindeutige A–Z-Zuordnungen**, **39** geplante Kategorie-IDs ohne Registry-Eintrag, **0** registrierte Apps ohne Kategorie.
- **0 vollständig freigegeben**, **8 teilweise browsergeprüft**, **87** Apps mit offener individueller Abnahme. Die acht Teilnachweise sind Anatomie, Arztbuch, Fitness, Music Studio, QR Studio, QR Sticker, System Center und Video Studio; alle neun Release-Gates bleiben für die acht Teilnachweis-Apps offen.

**Nachweisstand:** Der aktuelle Main-Push nach PR #283 auf dem exakten Commit `3871ce5485600397a3512a0022b386666274152d` bestand in [Run #49960842489](https://github.com/haldoaios-Official/HalDo/actions/runs/49960842489) vollständig mit **77/77 Schritten und 0 Fehlern**. Verifiziert wurden 95 Registry-Apps, 95/95 sichtbare Platzierungen, 134 A–Z-Zuordnungen, 39 ungeklärte Planreferenzen, 0 unzugeordnete Apps, 8 teilweise geprüfte Apps, 87 offene Einzelabnahmen und der bytegenaue Projektkatalog mit 1.003/1.003 Einträgen. Enthalten waren u. a. Fitness 13/13, System Center 10/10, QR Studio 9/9, QR Sticker 6/6, Documents Pro 8/8 und Arztbuch 10/10 sowie Live-Smoke-Tests der veröffentlichten Anatomie- und QR-Seiten. GitHub Pages Build/Deployment bestand separat mit [#49960841377](https://github.com/haldoaios-Official/HalDo/actions/runs/49960841377); Router AI/System Center bestand mit 16/16 in [#49960842331](https://github.com/haldoaios-Official/HalDo/actions/runs/49960842331), Shared Control mit 10/10 in [#49960842262](https://github.com/haldoaios-Official/HalDo/actions/runs/49960842262).

**Veröffentlichte Farbige Anatomie:** Der aktuelle Live-Pages-Smoke-Test in Run #49960842489 bestand mit **7/7 Assertions**. Bestätigt wurden die veröffentlichte Hauptseite, der Live-Anatomiekatalog mit 179 Einträgen, der echte Launcher, das dekodierte persönliche 2D-Porträt, der Landmarken-Editor mit sichtbarer 3D-Canvas, der kanonische Arztbuch-Sperrbildschirm und die separate Übersicht „Farbige Anatomie“ mit funktionierendem Startweg. Diese Nachweise belegen Darstellung und Startpfad, aber keine Umwandlung des Porträts in ein vollständiges 3D-Modell. Der spezialisierte Workflow [#49940602038](https://github.com/haldoaios-Official/HalDo/actions/runs/49940602038) bestand ebenfalls.

**Fitness:** **13/13** Haupt-Shell-Prüfungen im aktuellen Main-Lauf #49960842489 bestanden. **Arztbuch:** Die Dokument-/Einwilligungs-/Überweisungsregression bestand auf dem aktuellen Main-Commit mit **10/10**; auch dies ist keine Freigabe für echte Patientendaten oder einen Mehrbenutzerbetrieb.

**System Center:** **10/10** Main-Shell-Assertions; AppStore-/Systembereiche, die aktuelle 95/95-A–Z-Sichtbarkeit, Evidenzmatrix, Funktionsaudit, Diagnosen, Geo-Quiz und Atemübungs-Start/-Stopp geprüft.

**QR Studio / QR Sticker:** **9/9** und **6/6** Haupt-Shell-Checks bestanden; die beiden veröffentlichten Live-Pages-Smokes bestanden ebenfalls. Lokal gerenderte QR-Payloads, PNG-Download, Grenzen/Sicherheitsfälle, Sticker-Validierung, Drucken und responsives Layout sind geprüft.

**Documents Pro:** **8/8** IndexedDB-/Blob-Szenarien bestanden, einschließlich Preview, bytegenauem Download, fehlgeschlagenem Upload, Schreibfehler-Rollback, Retry und Wiederherstellung nach Reload.

**Music Studio:** Der Main-CI-Lauf [#49860829090](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829090) bestand **18/18** explizite Media-Core-Assertions, **15/15** Haupt-Shell-/Storage-Assertions und **12/12** ZIP-Portabilitätsassertions. Belegt sind echte Mikrofonaufnahme mit Stream-Freigabe, WAV-Import/-Wiedergabe, PCM-WAV- und MIDI-Export, Audio-Clips mit Trim/Gain/Pan, ZIP-Import/-Export mit SHA-256, Abbruch, Quota-Rollback und Wiederherstellung. Der getestete Commit c66dd0d65d4a7c553ffda98ef4defe13e424f0c8 enthält dieselben Musik-/Portabilitätsmodule, Tests und dieselbe index.html wie der Main-Prüfstand nachfolgend; PR #282 hat sie nicht verändert. MIDI-Import, Hardware-I/O, freie Mehrspur-Timeline, vollständige Instrument-/Effektkette, KI-Musik und echte Vocals bleiben offen. Music Studio bleibt partial.

**Video Studio:** Im selben erfolgreichen Main-CI-Lauf [#49860829090](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829090) bestanden die gemeinsamen **18/18** Media-Core- und **15/15** Haupt-Shell-/Storage-Assertions. Belegt sind WebM-Import und Metadaten-Decodierung, Fehler-Recovery beim MediaStream-Setup, ein per Chromium/FFprobe überprüfter WebM-Export mit Video- und Audiostream sowie das Freigeben temporärer Blob-URLs beim Schließen. Die Mehrspur-Timeline, Übergänge, Titel-/Untertitelspuren, Keyframes/Effekte, Farbkorrektur, Audio-Mixer und persistentes Medien-Relinking sind noch offen. Video Studio bleibt partial.


**Anatomie-Grenze:** Die 179 lokalen GLB-Skelettteile und ihre Quellraum-/SHA-Prüfungen sind technisch belegt. Vollständige Muskel-, Organ-, Nerven- und Gefäßlayer, vollständige pädiatrische Ganzkörpermodelle sowie fachliche/klinische Validierung sind dadurch nicht nachgewiesen.

**Worker-Grenze:** PR #282 ergänzt statische Asset-Ausschlüsse und einen CI-Dry-Run. Der Worker bleibt absichtlich fail-closed; kein produktiver Worker-Deploy und kein aktives KI-Backend sind nachgewiesen.

> Die nachfolgenden Abschnitte behalten ihre ursprünglichen Datums- und Commit-Angaben als historische Prüf-Snapshots. Frühere Kennzahlen wie 85/90/91/93 Apps sowie ältere Einzelteststände vor Run #49960842489 dürfen nicht als aktueller Main-Bestand gelesen werden. Musik-/Videostudio-Nachweise #49860829090 bleiben für die dort separat geprüften Media-Suites maßgeblich.

Historischer Ausgangsprüfstand: 30.11.2026
Historischer Hauptzweig-Snapshot: main
Historischer Ausgangs-Commit: b505ae264ea1d6d9e79d8b2060403d30b17f66b7
index.html Blob-SHA: a306d2a659969e612e9fe574f7e2c1f5b1f559a7
System-Center-Modul: HalDo/apps/system-center/haldo-system-center.js – Blob-SHA 3081e37f1ff9ef3cbd5a3380fb3c1a06d8ace146

Prüfart: statische Quellcode-/Registry-Auswertung plus Chromium-Smoke-Test für das System Center auf der echten main-Shell. Das ist keine vollständige Einzelabnahme aller 85 Apps, kein vollständiger Mobil-/Gerätetest und keine klinische oder externe Sicherheitsprüfung.

## 1. Verifizierter Registry- und A–Z-Bestand

| Kennzahl | Ergebnis | Einordnung |
|---|---:|---|
| Geplante A–Z-Kapazität | 375 | Summe der Sollplätze aus 26 Kategorien, keine Zahl fertig gebauter Apps |
| Basis-Registry in index.html | 71 | Statische featured-Ausgangsliste |
| Dynamische Zusatz-IDs aus index.html | 13 | Werden später im Hauptskript registriert |
| System-Center-Registry-ID | 1 | Wird vom geladenen Modul HalDo/apps/system-center/haldo-system-center.js zur Laufzeit ergänzt |
| Erwartete Registry nach Modulstart | **85** | 71 + 13 + 1; im Chromium-Test auf der Haupt-Shell sichtbar bestätigt |
| A–Z-Kategorien | 26 | A bis Z |
| Basis-Zuordnungen aus categoryApps | 140 | Statische Master-Zuordnungen in index.html |
| Unterschiedliche IDs in der Basis-Zuordnung | 107 | Nach Entfernen wiederholter IDs |
| Wiederholte Basis-Platzierungen | 33 | Mehrfachzuordnungen derselben ID |
| Zusätzliche System-Center-Platzierung | 1 | Laufzeitergänzung in Kategorie S |
| Live-Zuordnungen im System Center | **141** | 140 Basis-Platzierungen + System Center |
| Unterschiedliche Live-Kategorie-IDs | **108** | 107 Basis-IDs + system-center |
| Kategorie-IDs ohne Registry-Eintrag | 45 | Noch nicht als Registry-App aufgelöst |
| Registry-Einträge ohne A–Z-Zuordnung | 22 | Registriert, aber im aktuellen A–Z-Mapping nicht zugeordnet |

Die 13 dynamischen IDs aus der bestehenden Hauptdatei sind: chat-pro, documents, update-center, backup-recovery, language-voice, ai-voice-core, system-diagnostics, bibliothek, inventar, mindmap, haushalt, keyboard-pro und datei-konverter. Das System Center ergänzt system-center selbst, also insgesamt 85 Registry-IDs nach dem Modulstart.

**Wichtige Abgrenzung:** 85 Registry-Einträge sind weder 85 vollständig entwickelte Apps noch 85 fachlich abgenommene Funktionen. Der Registry-Eintrag, eine Kachel oder ein vorhandener open()-Handler beweist nicht, dass sämtliche App-Abläufe, Speicherung, Berechtigungen, Fehlerzustände und Mobilansichten vollständig funktionieren.

## 2. App-Browser – korrigierter Befund

In index.html existieren mehrere Entwicklungsstände des App-Browsers:

- Eine ältere Implementierung verwendet statische Beispielkarten (CAT_APPS) und begrenzt die Featured-Ausgabe auf 20 Einträge.
- Eine spätere Implementierung überschreibt H.AppBrowser. Diese aktive Version liest die Liste aus H.Registry.featured, bietet Suche und Kategorien und rendert die vollständige gefilterte Registry-Liste.
- Die Kategorieansicht nutzt namedForCategory() aus dem A–Z-Master-Mapping.

Die ältere 20er-Implementierung bleibt im Quelltext, ist aber nicht die zuletzt zugewiesene aktive App-Browser-Version. Der Registry-Vertragstest prüft diese Reihenfolge und die Live-Registry-Quelle.

## 3. System Center Pro – jetzt in main

PR #27 hat das System Center als eigenständiges Modul in die aktuelle Haupt-Shell portiert und erfolgreich in main integriert.

- Modul: HalDo/apps/system-center/haldo-system-center.js
- Einbindung: index.html lädt das Modul nach den bestehenden Musik-/Videomodulen.
- Registry: Das Modul ergänzt system-center in H.Registry.featured.
- A–Z: Es erweitert H.Master.getCategoryApps('S'), ohne die geplante Gesamtkapazität von 375 zu verändern.
- Launcher: H.Launch öffnet die System-Center-Oberfläche über die stabile App-ID.
- Diagnose: Die Oberfläche liest die tatsächlich laufende Registry, die A–Z-Kategorien, den Launcher und die verfügbaren technischen Schnittstellen.

Die fünf geprüften Bereiche sind:
1. Übersicht
2. Apps
3. A–Z
4. Funktion & Abhängigkeiten
5. Systemprüfung

Der Chromium-Smoke-Test scripts/test-system-center-main.mjs läuft gegen die echte index.html auf einer lokalen Test-Shell. Er prüft den Modulstart, Registry-/Launcher-/S-Zuordnung, alle fünf Tabs, alle 26 Kategorien, die 85 sichtbaren Registry-Einträge, den Funktionsaudit und die neun technischen Diagnosepunkte.

**Abnahme:** PR #27 wurde mit Commit b505ae264ea1d6d9e79d8b2060403d30b17f66b7 gemergt. Der abschließende PR-Testlauf #46454300390 war erfolgreich; auch die Update-Center- und Welcome-Regressionstests #46454300428 und #46454300389 waren erfolgreich. Der erste Chromium-Lauf hatte einen mehrdeutigen Testselektor, nicht einen Produktfehler; der Selektor wurde präzisiert und der vollständige zweite Lauf bestand.

**Grenze:** „Modul vorhanden“ oder „Route gefunden“ bleibt ein statischer Nachweis. Das Funktionsaudit kennzeichnet ausdrücklich, dass App-Klicks und die vollständige fachliche Funktionsabnahme je App separat erfolgen müssen. Die neun Systemprüfungen sind technische Verfügbarkeitsprüfungen, keine externe Sicherheitsprüfung.

PR #24 bleibt als eigener PR auf der v183-Arbeitskette. Das System Center aus PR #27 wurde unabhängig davon direkt auf aktuellem main integriert; PR #24 als Ganzes wurde nicht in main gemergt.

## 4. Arztbuch und 3D-Anatomie

Unterschiedliche Anatomie-Einstiege müssen weiterhin getrennt betrachtet werden:

- index.html lädt die einzige aktive Anatomie-Laufzeitquelle synchron aus `HalDo/apps/anatomy/haldo-anatomy.js`; der Arztbuch-Einstieg bleibt als Legacy-Kompatibilitätsalias über denselben Viewer verbunden.
- Die eigenständige anatomie.html lädt im zuvor geprüften Hauptstand das GLB über eine externe raw.githubusercontent.com-Quelle.
- Ein eigenständiges HTML-Dokument, ein Viewer-Modul und ein lokaler Modellbestand sind nicht automatisch dieselbe startbare und validierte Funktion.
- Anatomie-GLBs dürfen nicht als Avatar-Assets umgedeutet werden. Modellquelle, Lizenz-/Rechtekette, Profilzuordnung, Kamera/Bounds, Fehlerzustand und mobile Bedienung sind getrennt zu prüfen.

PR #21 für lokale Anatomieprofile liegt auf einer gestapelten Feature-Basis und ist nicht Teil dieser main-Integration. Quellen-/Lizenzprüfungen und Teile der Profilanpassung waren als offen gekennzeichnet. Die lokale Anatomie-Funktion darf deshalb nicht allein aufgrund eines vorhandenen Modells als vollständig veröffentlicht gezählt werden.

## 5. Musik- und Videostudio

PR #6 „Integrate native HalDo Music & Video Studio Pro into v166“ ist in main gemergt. Das ist die Basisintegration der nativen Studio-Module.

PR #25 „HalDo Living Music & Video Studios“ ist weiterhin Draft und nicht gemergt. Sein erfolgreicher CI-Lauf ersetzt nicht die offenen realen Medienabnahmen. Die PR-Beschreibung hält unter anderem fest:
- erfolgreicher Export echter importierter Quellvideos zu WebM ist noch nicht abgenommen;
- der KI-Bildgenerierungs-Endpunkt und Provider-Adapter sind nicht implementiert;
- die Galerie ist nur sitzungsbezogen;
- die Live-Production-World-Statusanzeige ist noch eine manuelle Vorschau.

PR #25 bleibt daher außerhalb von main, bis die realen Import-/Export- und Integrationsfälle geprüft sind.

## 6. Aktueller Integrations- und Veröffentlichungsstand

Zum geprüften Zeitpunkt sind mindestens diese PRs in main bestätigt:
- PR #4 – Update Center v166
- PR #6 – native Music & Video Studio Pro
- PR #11 – Welcome Experience Build-Metadaten
- PR #26 – aktualisiertes Registry-/Projekt-Audit plus reproduzierbarer Vertragstest
- PR #27 – System Center Pro auf der aktuellen Haupt-Shell

Aktueller main-Head: b505ae264ea1d6d9e79d8b2060403d30b17f66b7.

**GitHub Pages:** Nach PR #27 waren sowohl der eigene Deploy-Workflow #46454468838 als auch der verwaltete Pages-Build-/Deployment-Lauf #46454467232 erfolgreich. Das Deployment dieses main-Commits ist damit bestätigt. Ein früherer eigener Deploy-Lauf direkt nach PR #26 hatte einen Artefakt-Metadatenfehler, während der verwaltete Pages-Lauf erfolgreich war; der anschließende PR #27-Deploy lief vollständig erfolgreich durch.

PR #12 enthält Änderungen aus dem Welcome-Fix, der inzwischen durch PR #11 in main liegt. Sein gesamter Diff ist deshalb kein geeigneter Merge-Kandidat; nur unabhängige noch benötigte Änderungen dürfen separat übertragen werden.

## 7. Verbindliche nächste Arbeitsschritte

1. Die 45 Kategorie-IDs ohne Registry-Eintrag einzeln fachlich prüfen: existiert ein Modul, ist es nur geplant oder fehlt eine Start-/Registrierungsverknüpfung?
2. Die 22 registrierten Apps ohne A–Z-Zuordnung den passenden Kategorien zuordnen oder bewusst als System-/Sondermodule kennzeichnen.
3. Das System Center als zentrale Inventaransicht nutzen und pro App den Status Geplant, In Arbeit, Modul vorhanden – Test offen oder Benutzbar / konkret geprüft ausweisen.
4. App-Launcher für als benutzbar markierte Apps mit eigenen reproduzierbaren Browserabläufen nachweisen.
5. Arztbuch und Anatomie über einen kanonischen Startweg verbinden, Modellquellen und Rechte prüfen und Avatar-/Anatomie-Assets strikt getrennt halten.
6. Musik-/Videostudio getrennt abnehmen: reale Quelldatei importieren, dekodieren, Vorschau, Audio, Export, Fehler- und Ressourcen-Cleanup testen.
7. Nach jeder Integration den neuen main-Commit, CI-Status und den veröffentlichten Pages-Stand separat kontrollieren.

## 8. Reproduzierbarkeit

Die Prüfungen liegen in:
- scripts/test-app-inventory-audit.mjs – Registry-, A–Z- und aktive App-Browser-Vertragsprüfung einschließlich der System-Center-Erweiterung.
- scripts/test-system-center-main.mjs – Chromium-Smoke-Test des System Centers auf der aktuellen main-Shell.
- .github/workflows/validate-app-inventory-audit.yml – Syntax-, Inventar- und Browserprüfung bei Pull Requests mit betroffenen Dateien.

Die Zählwerte beschreiben Registry-/Kategorie-Code und den nachgewiesenen Browser-Snapshot, nicht den fachlichen Fertigstellungsgrad aller Apps. Browser-, Geräte-, Medien-, Sicherheits- und medizinische Fachabnahmen bleiben getrennte Freigabeschritte.


## 9. A–Z-Abdeckung ohne doppelte App-Zuordnungen – in `main` integriert (02.12.2026)

**Geltungsbereich:** Diese Ergänzung dokumentiert die A–Z-/Registry-Korrektur aus PR #40. PR #40 wurde in `main` gemergt; der aktuelle Main-Commit ist `928f6a4f772e01adee8e298010fcefcdfb47b426`. Der GitHub-Pages-Build und das Deployment dieses Commits waren erfolgreich ([Actions #46733493715](https://github.com/haldoaios-Official/HalDo/actions/runs/46733493715)).

### Befund und Korrektur

Vor der Korrektur hatten 22 tatsächlich registrierte Apps keine A–Z-Kategorie. Die 44 übrigen A–Z-Kennungen ohne Registry-Eintrag sind geplante Masterplan-Plätze. Sie bleiben geplant und werden nicht durch leere Registry-Einträge oder Attrappen künstlich aufgefüllt.

Die 22 bestehenden Registry-Apps wurden anhand ihres Funktionsbereichs zugeordnet:

| A–Z-Bereich | Neue Zuordnungen |
|---|---|
| B – Bildung | bibliothek |
| G – Zuhause & Familie | inventar, haushalt |
| I – Wissen | analyzer |
| K – Keyboard | keyboard-pro |
| L – Lernen | translator |
| M – Medien | camera |
| N – Notizen | documents |
| O – Online | contacts |
| P – Kreativität | mindmap |
| Q – Wissenschaft | calculator |
| S – System | utilities, update-center, backup-recovery, system-diagnostics |
| V – Voice | language-voice, ai-voice-core |
| X – Explorer | datei-konverter |
| Y – Your Life | reminders, calendar, timer, datecalc |

`system-center` bleibt über die vorhandene Laufzeit-Erweiterung des System-Center-Moduls der Kategorie S zugeordnet; es wird nicht doppelt in das statische Mapping aufgenommen.

Anschließend wurde jede App auf genau eine primäre Kategorie reduziert. Die 33 vorherigen Mehrfachzuordnungen im statischen Katalog wurden entfernt. Zusätzlich wurden sechs Apps, die bereits von den nachladenden v165-/v166-Modulen einer Kategorie zugeordnet werden, aus der statischen Liste herausgenommen. Diese sechs Kategoriezuordnungen bleiben ausschließlich bei ihren eigenen Modulen; insbesondere liegt `inventar` unter I und `mindmap` unter M. Es wurden keine Registry-Module oder Datenbestände gelöscht.

### Neuer Soll-/Ist-Abgleich

| Kennzahl | Vorher | Nachher |
|---|---:|---:|
| Statische A–Z-Platzierungen | 140 | **123** |
| Unterschiedliche statische Kategorie-IDs | 107 | **123** |
| Wiederholte statische Platzierungen | 33 | **0** |
| Modul-eigene dynamische Platzierungen (v165/v166) | 0 | **6** |
| Live-Platzierungen einschließlich System Center | 141 | **130** |
| Unterschiedliche Live-Kategorie-IDs | 108 | **130** |
| Aktive Registry-Einträge | 86 | **86** |
| Aktive Registry-Einträge ohne Kategorie | 22 | **0** |
| Geplante Kategorie-IDs ohne Registry-Eintrag | 44 | **44** |

Die 86 aktiven Registry-Apps müssen alle mindestens einer Kategorie zugeordnet sein. Die 44 noch nicht implementierten Plan-IDs bleiben sichtbar als Umsetzungsbedarf, nicht als installierte Apps.

### Reproduzierbare Abnahme

- `scripts/test-app-inventory-audit.mjs` prüft 123 statische Hauptzuordnungen, sechs moduleigene Zuordnungen (v165/v166), einen System-Center-Eintrag, 130 eindeutige Live-/Plan-IDs, null doppelte Zuordnungen, 44 noch nicht registrierte Plan-IDs und null unzugeordnete Live-Registry-Apps.
- `scripts/test-system-center-main.mjs` prüft zusätzlich in Chromium zur Laufzeit, dass alle 86 registrierten Apps genau einmal über `H.Master.getCategoryApps()` zugeordnet sind, 130 eindeutige Gesamtplatzierungen inklusive dynamischen Modulen und System Center existieren und weder Kategorie- noch Registry-IDs doppelt auftreten.
- `.github/workflows/validate-app-inventory-audit.yml` führt den statischen Registry-Vertrag, den System-Center-Browserlauf und den 3D-Anatomie-Launcher-/GLB-Test aus.

**Freigabegrenze:** Die A–Z-Abdeckung bestätigt nur Registry-/Kategorie-Sichtbarkeit. Sie beweist weder, dass jede App alle Fachfunktionen besitzt, noch dass jede Route, Speicherung, Berechtigung und mobile Ansicht vollständig abgenommen ist. PR #40 ist gemergt; alle fünf zugehörigen PR-Validierungsworkflows waren erfolgreich. Weitere Produkt-/Geräteprüfungen und app-spezifische Release-Gates bleiben davon unabhängig offen.


## 10. Aktualisierung des Bestands durch main-Stand 02.12.2026

Dieser Abschnitt ergänzt und **überholt die älteren Momentaufnahmen in den Abschnitten 1 bis 8**. Die verbindliche Qualitäts-/Evidenzquelle ist `docs/HALDO_APP_ACCEPTANCE_GATE.md`.

- Aktueller dokumentierter `main`-Commit: `928f6a4f772e01adee8e298010fcefcdfb47b426` (PR #40 integriert).
- 86 aktive Registry-Apps; 130 eindeutige konfigurierte A–Z-Primärzuordnungen einschließlich geplanter Verweise; 86 registrierte Apps sind in der A–Z-Ansicht sichtbar; 44 zusätzliche A–Z-Kennungen bleiben nicht registrierte Planplätze.
- 0 Apps sind vollständig freigegeben; 3 Apps sind teilweise browsergetestet (System Center, 3D-Anatomie und Arztbuch); 83 Apps haben noch keine individuelle Funktionsabnahme.
- Alle 86 registrierten Apps besitzen eine primäre A–Z-Zuordnung; 0 registrierte Apps sind ohne Kategorie.
- Die Anatomie hat Teilnachweise für Launcher-/GLB-/WebGL-Smoke-Prüfungen. Das ersetzt keine vollständige anatomische Struktur-, Quellen-, Lizenz- oder klinische Fachprüfung.
- Das Arztbuch besitzt Teilnachweise für Vault-, Edge-Case-, Migration- sowie Patienten-/Fall-Abläufe mit synthetischen Testdaten. Die vollständige Freigabe und produktive Nutzung echter Patientendaten bleiben offen.
- Musik-/Videostudio: PR #6 ist als native Basisintegration in `main` dokumentiert. PR #25 Living Music & Video Studios ist in der geprüften Bestandsdokumentation ein Draft; insbesondere echte Video-Render-/Exportabnahme, KI-Bildprovider und persistente Asset-Galerie bleiben offene Punkte.

**Quellen und Vorrang:** [HALDO_APP_ACCEPTANCE_GATE.md](./HALDO_APP_ACCEPTANCE_GATE.md), [Merge-Commit 928f6a4](https://github.com/haldoaios-Official/HalDo/commit/928f6a4f772e01adee8e298010fcefcdfb47b426), [GitHub Pages Actions #46733493715](https://github.com/haldoaios-Official/HalDo/actions/runs/46733493715).

Diese Zahlen sind ein dokumentierter Snapshot und müssen vor späteren Releases erneut aus dem aktuellen Repository und der Laufzeit abgeleitet werden. Sie beschreiben Sichtbarkeit und Teststatus, nicht die Vollständigkeit jeder Funktion.


## 11. Aktualisierung 03.12.2026 — HalDo Jarvis AI Pro Max

Dieser Nachtrag ergänzt die älteren Momentaufnahmen. Die frühere 86-App-Zählung wird mit der eigenen Jarvis-Registry-ID aktualisiert:

- **87** aktive Registry-Apps nach dem Laden aller Module.
- **131** eindeutige A–Z-Primärzuordnungen: 123 statische Zuordnungen, 7 moduleigene Apps einschließlich Jarvis und 1 System-Center-Erweiterung.
- **87** sichtbare registrierte Apps; die 44 weiteren Kategorie-Kennungen bleiben geplante, noch nicht registrierte Plätze. 0 registrierte Apps sind ohne A–Z-Zuordnung.
- **0 vollständig freigegebene**, 3 teilweise browsergetestete und 84 Apps ohne individuelle Funktionsabnahme. Jarvis bleibt ausdrücklich „Nicht nachgewiesen“, bis seine eigenen neun Freigabegates erfüllt sind.

### Jarvis-Bestandsbefund

`HalDo/apps/jarvis/haldo-jarvis.js` registriert `jarvis` als eigenständige App in A und stellt eine eigene Oberfläche mit Übersicht, Befehlen, Fähigkeiten, Sitzungsaktivität und Einstellungen bereit. Der erste lokale Kern nutzt den vorhandenen Voice Hub, den zentralen App-Launcher und den gemeinsamen Fenster-/Speicherdienst. Lokale Befehle und die Skill-Risikostufen safe/confirm/blocked werden separat getestet. Das beweist weder ein vollständiges KI-Backend noch Langzeitgedächtnis, autonome Agenten, Smart-Home-/IoT-Steuerung oder Windows-Admin-Zugriffe.

**Daten- und Verantwortungsgrenze:** Bestehende HalDo-Apps bleiben Eigentümer ihrer Fachdaten. Jarvis leitet freigegebene Aktionen weiter und baut keine konkurrierende Kopie von Tasks, Kalender, Arztbuch oder Medienprojekten. API-Geheimnisse gehören nicht in die öffentliche Frontend-Datei. Ein konfigurierter HTTPS-Endpunkt ist kein Nachweis seiner Erreichbarkeit.

**Detailplan:** [HALDO Jarvis AI Pro Max A–Z Masterplan](./HALDO_JARVIS_APP_MASTERPLAN.md).  
**Test:** `scripts/test-jarvis-app-browser.mjs` im Workflow `.github/workflows/validate-app-inventory-audit.yml`.

 
## Nachtrag 04.12.2026 – HalDo Router AI Pro Max Professional

Die eigenständige Router-AI-App wurde in `HalDo/apps/router-ai-pro/` angelegt und über zwei Script-Tags in die bestehende Haupt-Shell integriert. Die bisherige Router-Navigationsdatei wurde nicht überschrieben.

- **88** aktive Registry-Apps nach dem Laden aller Module: 72 Basis-IDs plus 16 dynamische Modul-IDs einschließlich Jarvis, System Center und Router AI.
- **132** eindeutige A–Z-Primärzuordnungen: 123 statische IDs, 8 moduleigene Apps einschließlich Router AI und 1 System-Center-Erweiterung.
- **88** sichtbare registrierte Apps; 44 weitere Kategorie-Kennungen bleiben nicht registrierte Planplätze; 0 registrierte Apps ohne A–Z-Zuordnung.
- Router AI ist unter der stabilen ID `router-ai-pro` in Kategorie N registriert.
- Die Browser-Stufe verwaltet ein lokales, nutzergepflegtes Inventar eigener Router, Mesh-Knoten, Repeater und Netzwerkadapter. JSON-Import/-Export ermöglicht eine manuelle Übertragung zwischen Installationen. Live-Synchronisierung und native Fern-/Hardwaresteuerung sind noch nicht vorhanden.
- Der eigene Haupt-Shell-Playwright-Lauf bestand mit 13/13 Prüfungen auf Commit `d6b693e229c908f715d324c88ec69383f3891a0e` ([Actions #47246096493](https://github.com/haldoaios-Official/HalDo/actions/runs/47246096493)). Dieser begrenzte Browsernachweis ist keine native Geräte- oder vollständige App-Abnahme.

**Freigabegrenze:** Router AI bleibt in der Qualitätsübersicht „Nicht nachgewiesen“, bis native Adapter, echte Router-/Mesh-Integrationen, plattformbezogene Berechtigungs- und Fehlerprüfungen, Datenschutz- und Regressionstests abgeschlossen sind.


## Nachtrag 04.12.2026 – Router AI, Haupt-Shell-Pfade und Live-Nachweis

Code-Test-Commit: `e636f33eb865fe0ac355945e3d3fea2406712730`.

- Router AI ist als 88. Registry-App sichtbar und gehört zu Kategorie N.
- Aktueller Live-Bestand: 88 Registry-Apps, 132 eindeutige A–Z-Primärzuordnungen, 88 sichtbare Apps und 0 Registry-Apps ohne Zuordnung. 44 rohe Kategorie-Planverweise bleiben ohne eigene Registry-App.
- Der lokale Geräte-Hub verwaltet manuell eingetragene eigene Geräte, Router, Mesh-Knoten und Endgeräte. Er unterstützt Geräte-Metadaten, übergeordnete Beziehungen, Zyklusvermeidung, sicheres Entfernen von Elternzuordnungen sowie JSON-Import/-Export mit Positivlisten-Normalisierung.
- Router-AI-Browserprüfung: **18/18 bestanden**. Der Test umfasst Haupt-Shell-Start, Router-/Mesh-/Laptop-Inventar, Topologie, URL-Geheimnisprüfung, Import/Export, manipulierte LocalStorage-Felder, Profile, Capability-Grenzen, keine ungefragte GPS-Abfrage und den Adaptervertrag. [Actions #47248488811](https://github.com/haldoaios-Official/HalDo/actions/runs/47248488811)
- Live GitHub Pages-Smoke-Test: Hauptseite und beide Router-AI-Skripte geladen, Registry-/N-Kategorie-/Launcher-Integration nachgewiesen, App-Fenster geöffnet. [Pages Deployment #47248489229](https://github.com/haldoaios-Official/HalDo/actions/runs/47248489229)
- System-Center-Regression berechnet die sichtbaren A–Z-Platzierungen jetzt aus der aktuellen Registry-/Master-API, statt für Live-Zahlen den alten historischen Evidenz-Snapshot weiterzuverwenden.
- Die sieben ausgelagerten Modul-Scriptpfade in `index.html` zeigen jetzt auf den kanonischen Repository-Pfad `./HalDo/apps/...`; dadurch werden Musikstudio, Videostudio, System Center, Jarvis und Router AI nicht mehr über die fehlende Wurzel `./apps/...` angefordert.

**Freigabegrenze bleibt unverändert:** Die Router-AI-App ist technisch integriert und begrenzt browsergetestet, aber keine native Netzwerksteuerung und keine vollständig freigegebene App. Automatische Geräteerkennung, Live-Pairing, verschlüsselte geräteübergreifende Synchronisation, native Mobilfunk-/SIM-Steuerung und Router-/Mesh-Fernkonfiguration bleiben offen.


## 12. Aktualisierung 04.12.2026 – HalDo Central Device Hub / K.I.T.T. / Kamera AI

Die nachfolgenden Zahlen ergänzen die historischen Inventar-Snapshots in den Abschnitten 1 bis 11. Für den aktuellen Quellstand ist die live geladene Haupt-Shell maßgeblich.

### Aktueller main-Bestand

- **90 aktive Registry-Apps**
- **134 eindeutige A–Z-Primärzuordnungen**
- **90 sichtbare Apps** / **90 Platzierungen (90 unterschiedliche Apps)**
- **0 Registry-Apps ohne A–Z-Zuordnung**
- **44 Kategorie-Planverweise** ohne eigene Registry-App
- **0 vollständig freigegebene**, 3 vorhandene historische Teilnachweise und 87 Apps ohne individuelle Funktionsabnahme

### Neue eigenständige Module

| Modul | Registry-ID | A–Z | Tatsächlich implementierter Browserumfang |
|---|---|---|---|
| HalDo Shared Device Hub | Dienst / kein eigener App-Kachel-Eintrag | gemeinsamer Kern | Modul-/Adapterregistrierung, Status-Snapshot, Ereignisabonnement und bestätigungspflichtiger Aktionsvertrag |
| HalDo Router AI Pro Max Professional | `router-ai-pro` | N | lokales Router-/Mesh-/Endgeräteinventar, Profile, JSON-Portabilität, Gerätegraph und WLAN/Hotspot-Fähigkeitsstatus |
| HalDo Car K.I.T.T. AI Pro Max | `car-kitt-ai-pro` | C | lokale Fahrzeugprofile und Wartungs-/Servicehistorie; keine Fahrzeugtelemetrie |
| HalDo Überwachungskamera AI Pro Max | `security-camera-ai-pro` | R | autorisierte Kamerametadaten, Hersteller/Modell/Standort und Protokollnotizen; keine Streams/Recordings |

Die Device-Hub-Brücke registriert read-only Jarvis-Skills für den Status und verbundene App-Module. Generische Gerätefernsteuerung ist über den Assistenten gesperrt, bis passende, authentifizierte native Adapter, Rechte und Aktionsprüfungen vorliegen.

### WLAN-Client + eigener Hotspot gleichzeitig

Die Netzwerk-Capability `wifiStationHotspotConcurrency` ist getrennt von Mobilfunk-Hotspot und WLAN-Clientstatus. Die Browser-App meldet sie als nicht verfügbar. Nur ein nativer Geräteadapter darf Unterstützung für STA/AP-Konkurrenz anhand des realen WLAN-Chips, der Firmware und der vom Betriebssystem bereitgestellten Schnittstellen melden. Bei nicht unterstützter Hardware ist ein separater mobiler Router die Alternative. K.I.T.T. zeigt denselben Capability-Status statt einen universellen Parallelbetrieb zu behaupten.

### Freigabegrenze

Die neuen Module sind über die echte `index.html` auf `main` eingebunden. Das Vorhandensein im Registry- und App-Browser belegt noch keine native Verbindung oder vollständige Funktionsabnahme. Noch offen bleiben echte Geräte-Paarung, verschlüsselte Synchronisierung, plattformnative Netzwerkadapter, Router-/Mesh-Fernverwaltung, OBD-/OEM-Fahrzeugdaten, Android Auto/CarPlay-Freigaben, ONVIF-/RTSP-Stream-Gateway, Kameraaufzeichnung und die neun App-spezifischen Release-Gates.


## 13. Nachweis 04.12.2026 – Device Hub, Living Identity und Fahrzeug-/Kameramodule

**Geprüfter Code-Commit:** `4affa5c19009fa9cffcba77e63096453138e7639`.

- **25/25** app-spezifische Browserprüfschritte erfolgreich: [Router-AI-CI #47254109564](https://github.com/haldoaios-Official/HalDo/actions/runs/47254109564).
- **GitHub Pages Build und Deployment erfolgreich:** [Pages #47254108966](https://github.com/haldoaios-Official/HalDo/actions/runs/47254108966).
- Live-Pages-Smoke bestätigt HTTP 200 für Network Core, Device Hub, Jarvis Bridge, K.I.T.T. und Security Camera sowie das Öffnen der drei Geräte-Apps über den echten HalDo-Launcher.
- System Center bestätigt **90 sichtbare Apps**, **90/90 eindeutige Registry-Zuordnungen**, **0 unzugeordnete Registry-Apps** und **44 rohe Planverweise ohne Registry-App**.
- Die neue Cyborg-Prüfung bestätigt die tatsächliche `H.LivingIdentity.setActivity()`-Verbindung, erlaubt nur definierte visuelle Zustände und weist unbekannte Zustände ab. Router AI und K.I.T.T. steuern die vorhandene Avatar-Visualisierung direkt aus der App; Jarvis erhält hierfür einen begrenzten Status-/Aktivitätsskill.
- Die gemeinsame Device-Hub-Aktionsschnittstelle weist unbestätigte Aktionen zurück und blockiert die generische Gerätefernsteuerung.
- Die K.I.T.T.-Prüfung speichert Fahrzeugprofil und Wartungshistorie, ohne Telemetrie vorzutäuschen.
- Die Kamera-Prüfung speichert autorisierte Kamerametadaten, verwirft Management-URLs mit Zugangsdaten/Token und meldet weder Stream noch Aufzeichnung als aktiv.

**Aktuelle Registry:** 90 Apps · **A–Z:** 134 eindeutige Primärzuordnungen · **sichtbar:** 90/90 · **ohne Zuordnung:** 0 · **geplante/verwaiste Kategorie-IDs:** 44.

**Freigabegrenze:** Die 25/25 Browserchecks sind keine native Hardwareabnahme. STA/AP-Parallelnutzung, mobile Hotspot-Steuerung, Router-/Mesh-Fernkonfiguration, Live-Gerätepaarung/-Synchronisierung, OBD-/OEM-Fahrzeugdaten, Android Auto/CarPlay, ONVIF-Live-Streams und Kameraaufzeichnung bleiben offen.


## 14. Nachtrag 04.12.2026 – Android-WLAN-Fähigkeitsadapter (kein neues Registry-App-Modul)

Auf \`main\` wurde unter \`HalDo/native/android/wifi-capability-adapter/\` ein Android-Library-Modul für die lesende STA/AP-Fähigkeitsabfrage hinzugefügt.

- Öffentliche Android-Abfrage: \`WifiManager.isStaApConcurrencySupported()\`, nur ab API 30.
- Router-Capability: \`wifiStationHotspotConcurrency\`.
- Statuszuordnung: \`supported\`, \`unavailable\`, \`permission-required\` und \`restricted\`.
- CI-Nachweis: [#47256766174](https://github.com/haldoaios-Official/HalDo/actions/runs/47256766174) – \`testDebugUnitTest\` und \`assembleDebug\` erfolgreich.
- Das Library-Modul hat keine eigene Registry-ID, keine zusätzliche A–Z-Kachel und ist kein eigenständiges Endnutzerprodukt.

Der Nachweis gilt ausschließlich für Unit-Test-Mapping und Android-Bibliothekskompilierung. Es gibt noch keinen ausgelieferten Android-Host, keine sichere JavaScript-Brücke, keinen Test auf einem bestimmten Smartphone/Auto und keine Bestätigung, dass WLAN-Uplink und Hotspot tatsächlich gleichzeitig laufen. Das Browser-/GitHub-Pages-Modul bleibt unverändert \`unavailable\`.

**Bestandswirkung:** Keine Änderung an der Registry- oder A–Z-Zählung. Der vorher dokumentierte Stand von 90 aktiven Registry-Apps / 90 sichtbaren Apps / 134 eindeutigen A–Z-Primärzuordnungen / 0 unzugeordneten Registry-Apps bleibt von diesem Infrastrukturmodul unberührt. Die 44 planmäßigen Kategorieverweise ohne Registry-App bleiben Planung und dürfen nicht als fertige Apps gezählt werden.

Die vollständigen Anforderungen für Router, K.I.T.T., Kamera, WLAN-/Hotspot-Parallelbetrieb und die weiteren geplanten Apps stehen in [HALDO_MASTERPLAN.md](../HALDO_MASTERPLAN.md) Abschnitt 16 sowie [HALDO_PRODUCT_ROADMAP_BACKLOG.md](./HALDO_PRODUCT_ROADMAP_BACKLOG.md) Abschnitt 17.


## 15. Nachtrag 04.12.2026 – Anatomie-Modellpfade, Welcome-Identity und Musikstudio

### HalDo 3D Anatomie
- Im aktiven \`H.Anatomy3D\` in \`index.html\` sind 11 GLB-Pfade enthalten; alle betreffen aktuell Halswirbel-/Wirbelsäulen-Knochenmodelle.
- \`organInfo\` sind statische Lernkarten, keine zusätzlichen 3D-Organmodelle.
- \`anatomie.html\` lädt ein einzelnes externes \`body.glb\`.
- Rekursiver GitHub-Baumbefund: 536 GLB-Einzeldateien unter \`models/adult_male/\`, aufgeteilt in 179 Dateien direkt unter \`adult_male\`, 179 unter dem verschachtelten \`adult_female\`-Ordner und 178 im Unterverzeichnis \`adult_female/baby.glb/\`.
- Das vermeintliche \`baby.glb\` ist ein Ordner mit Einzelteilen, kein einzelnes Ganzkörpermodell.
- \`models/manifest.json\` und \`models/sources.json\` fehlen; die Modell-/Lizenzvalidierung bleibt deshalb offen.
- Korrektur: Der weibliche Profilpfad ist im einzigen Katalog models/catalog.js auf ./models/adult_male/adult_female gesetzt. Die sieben identischen Root-Spiegelmodule wurden entfernt; models/loader.js bleibt die einzige Helper-Loader-Datei. Mangels Manifest/Quellenregister ist dieser Loader noch keine vollständige Haupt-Viewer-Integration.
- Neuer Test: \`scripts/test-anatomy-model-catalog-paths.mjs\`; wird vor dem Anatomy-Launcher- und Browser-Test ausgeführt.

### Welcome / Golden Angel / Persönliche Bildreferenzen
- Die Haupt-Shell lädt bereits v161 Welcome, v163 Welcome Motion und v164 Golden Angel Emblem.
- Der Gold-Engel ist aktuell SVG-/CSS-Flügel/Aura um \`logo.png\`, kein vollständiger 3D-Engel.
- Die vier persönlichen Referenzansichten sind im Avatar-README dokumentiert; echte JPEG-Dateien sind noch nicht im Repo-Dateibaum. Keine Änderungen am Original \`logo.png\`.

### Musikstudio
- Das aktive Musikstudio hat acht programmierte Synth-/Drum-Spuren, Sequencer, Piano Roll, 8-Takt-Arrangement, Mixer, Delay/Reverb, Audioimport und geprüfte JSON-/ZIP-Portabilität.
- MIDI wird exportiert; MIDI-Import und echtes Mikrofon-/Line-Recording sind im aktiven Modul nicht nachgewiesen.
- KI-Musik-Provider, vollständige Instrumenten-/Sample-Bibliothek und echte Vocal-/Voice-Generierung sind nicht vorhanden.
- Der stale UI-Hinweis zum späteren ZIP-Transfer wurde korrigiert; der aktuelle ZIP-Weg ist bereits implementiert.

### Kanonische Fachdokumente
- \`docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md\`
- \`docs/HALDO_3D_ANATOMY_MASTERPLAN.md\`
- \`docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md\`
- \`docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md\` Abschnitte 18–21

**Bestandswirkung:** Keine neue Registry-App oder A–Z-Kachel. Die 90 aktiven Registry-Apps / 90 sichtbaren Apps / 134 eindeutigen A–Z-Primärzuordnungen / 0 Registry-Apps ohne Zuordnung bleiben unverändert. Die Begrenzungen in der Qualitätsfreigabe bleiben bestehen.


## 16. Nachtrag 04.12.2026 – Open Anatomy 3D als Ganzkörper-Startkandidat

Das externe Repository [MervinR07/open-anatomy-3d](https://github.com/MervinR07/open-anatomy-3d) wurde als Modellkandidat geprüft, noch nicht in HalDo integriert:
- männliches und weibliches GLB-Modell, ca. 7.6 MB / 8.1 MB;
- 147 benannte Strukturgruppen, 140 männlich und 145 weiblich;
- sieben Layergruppen (Haut, Skelett, Muskeln, Organe, Gefäße, Nerven) plus Gelenk-Hotspots;
- Modelle/Katalog CC BY 4.0 mit Attribution, Code MIT;
- \`EXT_meshopt_compression\` wird verwendet und erfordert MeshoptDecoder.

Die Projektbeschreibung nennt als Quellen BodyParts3D, HuBMAP/HRA-Organe und MakeHuman. Das weibliche Modell ist aus einer MakeHuman-Oberfläche und angepassten Anatomie-Meshes aufgebaut. Es ist eine sehr gute Startbasis für eine sichtbare Körperdarstellung, aber kein vollständiger A–Z-Anatomieatlas. Individuelle Knochen, Muskeln und Organe sind teilweise zu Gruppen zusammengefasst. Pädiatrische Modelle fehlen.

**Repository-Wirkung:** kein neues Registry-Modul, kein neues GLB in \`models/\`, keine Änderung der A–Z-Zählung. Der Kandidat steht unter Prüfung in [HALDO_3D_ANATOMY_MASTERPLAN.md](./HALDO_3D_ANATOMY_MASTERPLAN.md) Abschnitt 9.


## 17. Nachtrag 04.12.2026 – Human-Atlas als bevorzugte Detailquelle für männliche Anatomie

Die aktuelle Recherche erweitert Abschnitt 16 um einen detaillierteren Quellkandidaten:
- [slorksmo/Human-Atlas](https://github.com/slorksmo/Human-Atlas) liefert einen männlichen BodyParts3D-4.0-Atlas mit 2.234 Meshes, 3.432 FMA-Konzepten, 15 Systemen und 15 GZIP-Chunks.
- Die weibliche Referenz umfasst 964 HRA/HuBMAP-Meshes plus 180 männlich abgeleitete Knochen und 76 Muskeln aus einer weiteren weiblichen Referenz; diese Zusätze sind getrennt markiert.
- Modell-/Katalogdaten CC BY 4.0, Code MIT, Attribution muss bei jeder Übernahme mitgeführt werden.
- Ein Import in HalDo hat noch nicht stattgefunden; keine dieser Dateien ist Bestandteil der aktiven App und es gibt keinen HalDo-Viewer-Test dafür.

Dieser Kandidat wird als primäre Quelle für einen detaillierten männlichen Körper evaluiert. Die weibliche Abdeckung bleibt ein eigenes, sichtbares Teilprojekt; pädiatrische Modelle sind dadurch nicht nachgewiesen. Vollständiger Daten-/Renderer-Plan: [HALDO_3D_ANATOMY_MASTERPLAN.md](./HALDO_3D_ANATOMY_MASTERPLAN.md), Abschnitt 10.


## 18. Nachtrag 04.12.2026 – aktueller erfolgreicher Haupt-Shell-/Anatomie-/Jarvis-Testlauf

- [CI #47263191723](https://github.com/haldoaios-Official/HalDo/actions/runs/47263191723) – kompletter 17-Schritte-Inventar-/Anatomie-/System-Center-/Jarvis-/Memory-Workflow erfolgreich.
- Enthalten sind die neue Anatomie-Modellpfadprüfung, der Anatomy-Launcher-Vertrag, der 3D-Viewer-Browsertest und die aktualisierte Jarvis-Risikoprüfung.
- Die Jarvis-Prüfung identifiziert die zwei zentral gesperrten Skills über deren IDs und nicht über allgemeine Statusbeschriftungen.
- Die Registry-/A–Z-/System-Center-Zählung bleibt beim letzten geprüften Bestand von 90 aktiven Registry-Apps / 134 eindeutigen A–Z-Zuordnungen / 90 sichtbaren Apps / 0 unzugeordneten Registry-Apps / 44 noch nicht registrierten Planverweisen.

Die Anatomie-Pfadprüfung ändert den Umfang des aktiven Viewers nicht: Er zeigt weiterhin die bisherige Auswahl aus 11 Wirbelsäulen-Knochenmodellen. Die größeren Human-Atlas-/Open-Anatomy-Kandidaten sind nur dokumentiert, nicht in HalDo integriert.


## 19. Nachtrag 04.12.2026 – HalDo Clone Pro Max Professional / Legacy-Voice-Seite

- haldo-clone.html ist im project-catalog.json als standalone-entry gelistet.
- Die Legacy-Seite enthält Foto-Upload, lokalen 2D-Canvas-Avatar mit einfachen Effekten, Chat, eine deutsche Spracherkennung/TTS-Fallback-Einstellung und eine feste Voice-ID.
- Eine aktive eigene Registry-/A–Z-App mit dem Zielnamen HalDo Clone Pro Max Professional ist durch den bisherigen Inventar-/Registry-Suchlauf nicht nachgewiesen. Die Datei darf nicht als vollständig integrierte oder abgenommene App gezählt werden.
- Die Canvas-Mundbewegung nutzt Audiopegel und ist keine phonembasierte Lip-Sync. Der Avatar ist kein rigged 3D-Human.
- Die Legacy-Seite enthält ein credential-artiges Cloud-Masterfeld und Provider-Key-Flows im öffentlichen Frontend. Sie synchronisiert Chatverlauf in einen externen Cloud-Bin-Dienst. Das ist vor produktiver Nutzung sicherheitskritisch; es müssen Schlüssel geprüft/widerrufen/rotiert und die Cloud-/Key-Architektur ersetzt werden.
- Die vier persönlichen Referenzansichten sind als gespeicherte Bildreferenzen dokumentiert; Original-JPEG-Binärdateien sind nicht als vier Dateien im Avatar-Ordner nachgewiesen. haldo-face.jpg ist im Dateikatalog als asset-unverified aufgeführt und der gelesene Dateiheader passt nicht zur JPEG-Endung.

**Kanonischer Plan:** [docs/HALDO_CLONE_PRO_MAX_MASTERPLAN.md](./HALDO_CLONE_PRO_MAX_MASTERPLAN.md).  
**Bestandswirkung:** keine neue Registry-App, keine neue A–Z-Kachel und keine Änderung an der vorhandenen Registry-Zählung. Der künftige App-/ID-Entscheid folgt erst nach Sicherheits-, Duplikat- und Launcher-Audit.


## 20. HalDo Foto-Galerie Pro – eigener App-Pfad und A–Z-Registrierung (06.12.2026)

**Prüfstatus dieses Branches:** `feature/gallery-indexeddb-pro-20261206`, abgeleitet vom `main)-Baseline-Commit `2d13e21d18dcfe66104130627f47d8d8419f6105`. Bis zum Merge ist dies ein PR-Kandidat; die öffentliche GitHub-Pages-Seite und `main` bleiben unverändert.

Der Kandidat ergänzt eine echte Foto-Galerie unter `HalDo/apps/gallery/haldo-gallery.js` und lädt sie über die Root-`index.html`. Die vorhandene A–Z-ID `gallery` steht bereits im M-Bereich; die neue Laufzeit registriert dieselbe ID genau einmal unter dem Namen **HalDo Foto-Galerie Pro**. Es entsteht keine zweite Gallery-ID und kein zweiter Launcher.

**Kandidaten-Inventar:** **91 aktive Registry-Apps**, **134 eindeutige A–Z-IDs**, **91 sichtbare Apps**, **43 noch nicht registrierte A–Z-Planverweise** und **0 registrierte Apps ohne A–Z-Zuordnung**. Die geplante Produktkapazität bleibt 375 Plätze und ist keine Fertigstellungszahl.

**Nachgewiesene Gallery-Kernabläufe im neuen Chromium-Test:**
- Import von JPEG/PNG/WebP/GIF/AVIF mit echter Signatur- und Größengrenzenprüfung (maximal 20 MB je Datei)
- Speicherung als Blob in IndexedDB des aktuellen Browserprofils, Suche, Raster-/Detailvorschau, Download und bestätigtes Löschen
- Migration alter `photos_v1`-Daten-URLs aus HalDo Camera; der Legacy-Speicher wird erst nach erfolgreicher Übernahme bereinigt, externe URLs werden nicht importiert
- Freigabe von Object-URLs beim Schließen und persistente Daten nach vollständigem Seiten-Reload

**Grenzen:** lokale Speicherung ausschließlich in diesem Browserprofil, keine Cloud-Synchronisierung und kein geräteübergreifendes Backup. Die Galerie bleibt im konservativen Status **Nicht nachgewiesen**, bis die Release-Gates und die vollständige CI-Suite auf dem endgültigen Commit bestanden sind. Sie wird nicht durch ihren Registry-Eintrag als fertig oder vollständig freigegeben gezählt.

**Bilderbestand:** Die Galerie verwendet das unveränderte Root-`logo.png` als HalDo-Markenbild. Die vier persönlichen Foto-Referenzen sowie die zwei im Bildbriefing genannten 16:9-Welcome-Referenzen liegen weiterhin nicht als Binärdateien unter den vorgesehenen Repository-Pfaden. Diese Bildfamilien werden nicht mit den vom Nutzer später importierten Galerie-Fotos verwechselt.


## 21. GLB-Dateiinventar der Anatomie – Git-Blob-Nachweis (06.12.2026)

Ein vollständiger rekursiver Git-Tree-Snapshot von Main-Commit `a7f41879d0ac1695e8a7b0e33f188d41275ce27b` und Git-Tree-SHA `282a09909fe659e6768ff2ad0388fdf8604f8c8f` enthält 537 GLB-Dateien: 179 männliche Knochenreferenzteile, 179 weiblich benannte Knochenordner-Teile (nicht unabhängig validiert), 178 Teile in einem Verzeichnis namens `baby.glb/` (keine Altersfreigabe) und eine separate weibliche Rig-Referenzdatei. Das Inventar `models/asset-inventory.json` erfasst Pfad, Größe und Git-Blob-SHA für jeden Eintrag.

Der neue Test `scripts/test-anatomy-asset-inventory.mjs` prüft alle 537 Git-Blob-SHAs und Dateigrößen auf dem echten Checkout und vergleicht die 179 männlichen Teile mit dem vorhandenen Skelettkatalog (Pfad/Größe/SHA/Region/Seite: 179/179). Er wird in der Anatomy-/Inventar-CI nach den Profile-/Skelett-Katalogverträgen ausgeführt.

**Freigabegrenze:** Dies ist ein reproduzierbarer Repository-Datei-Inventarnachweis. Er ist keine GLB-Geometrieprüfung, keine Lizenzprüfung jeder Datei, keine medizinische Validierung und keine Vollkörperfreigabe. Der weiblich benannte Ordner, der baby.glb-Unterordner und die separate Rig-Datei bleiben als verschiedene Quellen-/Profilklassen erkennbar. `models/manifest.json` und `models/sources.json` werden erst auf Basis einer assetgenauen Provenienzprüfung erstellt.


## 22. Anatomie: sechs eingebettete GLB-Provenienzstichproben (06.12.2026)

Der GLB-JSON-Chunk wurde für sechs Dateien ausgelesen und wird im vorhandenen Anatomy-Inventar-CI reproduzierbar geprüft:

- drei Dateien im weiblich benannten Ordner deklarieren Blender-Visualadaptionen aus `adult_male`, nicht validierte unabhängige weibliche Präparate;
- zwei Dateien im `baby.glb/`-Verzeichnis deklarieren `profileId: neonate`, dokumentieren aber zugleich `adapted_from: adult_male` und eine visuelle Anpassung, die ausdrücklich kein validiertes Präparat oder morphometrisches Modell ist;
- die männliche `left_coxal.glb`-Stichprobe dokumentiert `mirrored_from_right: true`.

Der Befund bleibt auf die sechs Proben begrenzt. Die übrigen 531 GLBs sind nicht im JSON-Chunk geprüft; die Geometrie-/Draco-Payload wurde nicht dekodiert. Das weibliche Profil bleibt nicht unabhängig validiert; Neonate bleibt nicht bereitgestellt. Kein neues Koordinaten- oder Anatomie-Release wird hieraus abgeleitet.


## 23. Nachtrag 10.12.2026 – aktueller main-Bestand und commit-genaue Abnahmegrenzen

**Aktueller Prüfstand:** `main` Commit `78b9e59707b79f88f0a97878e3c2fd7ceeaea4b6`  
**Hauptprüfung:** [Validate HalDo App Inventory Audit #48651119856](https://github.com/haldoaios-Official/HalDo/actions/runs/48651119856)  
**Deployment:** [GitHub Pages #48651116806](https://github.com/haldoaios-Official/HalDo/actions/runs/48651116806)

### Aktuelle Registry- und A–Z-Zahlen

Der echte Haupt-Shell-Vertrag meldet auf diesem Commit:

| Kennzahl | Ergebnis | Bedeutung |
|---|---:|---|
| Basis-Registry | 72 | Statische Ausgangseinträge |
| Dynamische IDs | 19 | Module einschließlich System Center und Jarvis |
| Eindeutige Live-Registry | **91** | Tatsächlich registrierte App-IDs |
| A–Z-Kategorien | 26 | A bis Z |
| Geplante A–Z-Kapazität | 375 | Sollplätze, keine Fertigstellungszahl |
| Konfigurierte A–Z-IDs | 134 | 123 statische plus 11 modulverwaltete Zuordnungen |
| Sichtbare registrierte Apps | **91** | 91 von 91 Registry-Apps werden in A–Z angezeigt |
| Noch nicht in der Registry implementierte Planreferenzen | **43** | Jeweils mit eigenem Quellen-/Triage-Eintrag dokumentiert |
| Registry-Apps ohne Kategorie | **0** | Alle 91 Live-IDs besitzen eine Kategoriezuordnung |
| Doppelte A–Z-Platzierungen | **0** | Die 134 konfigurierten IDs sind eindeutig |

Die 43 fehlenden Planreferenzen sind nicht 43 versteckte oder fertige Anwendungen. Sie werden über `haldo-az-id-triage.json` und `docs/HALDO_AZ_ID_TRIAGE.md` einzeln nach Quellfund, Implementierungsklasse und nächstem Schritt eingeordnet. Der aktive A–Z-Browser zeigt nur Apps mit einem echten Registry-Eintrag.

### App-spezifische Abnahme

Die Abnahmeprüfung auf demselben Commit ergibt:

- **0 vollständig abgenommene Apps**;
- **3 teilweise browsergeprüfte Apps:** Anatomie, Arztbuch und System Center;
- **88 Apps mit noch offener app-spezifischer Abnahme**.

Die neun Pflicht-Gates bleiben unverändert: Registry, Launcher, Kernabläufe, Datenlebenszyklus, Fehlerbehandlung, Sicherheit/Datenschutz, Responsive-/Accessibility-Prüfung, Dokumentation und reproduzierbare CI. Ein Registry-Eintrag oder `.open()`-Handler ist kein Funktionsnachweis.

Die Datei `app-acceptance-evidence.json` enthält weiterhin den ausdrücklich historischen Registry-Snapshot vom 04.12.2026 (87 sichtbare Apps / 131 konfigurierte IDs / 44 offene Verweise). Dieser historische Evidenzstand wird nicht stillschweigend überschrieben. Die aktuellen Werte oben stammen separat aus dem erfolgreichen Hauptlauf #48651119856; der Acceptance-Gate-Test prüft beide Stände getrennt.

### Im aktuellen Hauptlauf erfolgreich geprüfte Abläufe

Der Lauf #48651119856 enthält unter anderem folgende konkrete Browsernachweise:

| Bereich | Ergebnis | Grenze |
|---|---:|---|
| Display-/Fenster-/Living-Avatar-Regression | erfolgreich | Prüft die getesteten Oberflächenpfade, nicht jede einzelne App |
| System Center in der Haupt-Shell | 10/10 | UI, Registry, A–Z und Diagnosebereiche |
| 3D-Anatomie-Hauptviewer | 8/8 | Begrenzter Viewer- und GLB-Wechseltest |
| Zusammengesetztes Skelett | 179/179 GLBs | Geladene Skelettteile, keine vollständige Weichteil-/Organabdeckung |
| Jarvis | 9/9 | lokale Befehle, Skills, Risikostufen und Voice-Hub-Anbindung |
| AI Memory | 10/10 | lokale Speicherung, Fehlerbehandlung und Klartext-/Injection-Schutz |
| Notes – gespeicherte Inhalte | 6/6 | Altbestand, Suche, Erstellen, Bearbeiten und Löschen ohne HTML-Ausführung |
| Legacy AI-/Avatar-Seiten | 7/7 Seiten | lokale Datenpfade, kein JSONBin-Sync im aktuellen Quellstand |
| HalDo Clone | 4/4 | lokale Chat-/Foto-Persistenz, keine JSONBin-Anfragen |
| Foto-Galerie | 10/10 | Import, Signaturprüfung, IndexedDB, Suche, Download und Löschen |
| Documents Pro | 8/8 | IndexedDB-Blobs, Vorschau, Download, Retry und Wiederherstellung |

Ein erfolgreicher Testlauf gilt nur für die konkret ausgeführten Pfade und den geprüften Commit. Er überträgt keinen Abnahmestatus auf andere Apps.

### Anatomie: bestätigte Grenzen – aktualisiert 12.12.2026

Der aktuelle Anatomy-Stand ist größer als der frühere reine Skelett-Smoke-Test, bleibt aber eine **partielle und quellengetrennte** Integration:

- Der kanonische Launcher startet den zusammengesetzten lokalen Skelettviewer: **179/179 GLBs**, davon 178 im gemeinsamen Körper-Referenzrahmen und ein separat isolierter, nicht registrierter Schädel. Suche, Auswahl, Isolation, Regions-Layer, Reset, Vollbild und Quell-Transform-Erhalt wurden geprüft.
- Der Einzelmodell-/Human-Atlas-Viewer bleibt über die bestehende Anatomy-App erreichbar. Der männliche Profilaufbau lädt **15/15 Quellsysteme / 2.234 Meshes / 2.288.268 Dreiecke**. Der weibliche Basisaufbau lädt **17/17 Gruppen / 1.212 Meshes**; die zusätzlichen borrowed-/donor-muscle-Gruppen bleiben getrennte Herkunftslayer.
- Die optionale Schwangerschaftsgruppe hat 8 Meshes und ist kein vollständiges Schwangerschafts-/Fetusmodell. Die pädiatrischen Zugänge öffnen nur Lern-/Quellenstatus; freigegebene Baby-/Kinder-Ganzkörpermodelle fehlen.
- Browsergeprüfte Human-Atlas-Konzepte umfassen Herz (83 Meshes), Lungen (280), Verdauung (64) sowie Gehirn, Leber und Niere. Konzeptladung ist keine vollständige Organabnahme.
- Human-Atlas- und lokaler 179-GLB-Referenzrahmen sind nicht kreuzregistriert. Die weibliche Referenz ist kein unabhängig vollständiges weibliches Ganzkörperpräparat.
- `anatomie.html` bleibt ein älterer Standalone-Einstieg mit einem externen einzelnen `body.glb`; er ist nicht der kanonische Anatomy-Launcher.
- `models/manifest.json` und `models/sources.json` fehlen weiterhin für den separaten dormant package-loader. Diese Paketfreigabe bleibt offen; die bereits integrierten Human-Atlas- und Skelettviewer besitzen eigene geprüfte Quellen-/Ladeverträge.
- PR #153 / [Actions #48850867652](https://github.com/haldoaios-Official/HalDo/actions/runs/48850867652), PR #164 / [Human-Atlas Actions #48893587654](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587654) (27/27 Browserprüfschritte) und [Inventar-/Skelett Actions #48893587693](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587693) waren erfolgreich. Pages-Live-Smoke war in den PR-Läufen übersprungen.
- **Abnahmestatus: partial.** Vollständige weibliche Abdeckung, alle Weichteil-/Gelenksysteme, pädiatrische Profile, gemeinsame Quellraumregistrierung, Mobil-/Offline-/Performance-/Barrierefreiheit und klinische Fachprüfung bleiben offen.


### Sicherheits- und Notes-Nachträge

- [Commit 357922ae](https://github.com/haldoaios-Official/HalDo/commit/357922aefa2c6243f0a988f1407eaec1369db0b2) entfernt die öffentlichen JSONBin-Zugangsdaten und aktiven Sync-Pfade aus den acht geprüften Legacy-Seiten. **Die alte Zugangsdatenhistorie bleibt öffentlich:** Der Anbieterzugang muss separat widerrufen/rotiert werden; dieser GitHub-Commit löscht keine alten Git-Objekte und keine Remote-Bins.
- [Commit 350d1e32](https://github.com/haldoaios-Official/HalDo/commit/350d1e32ae68630865cc2c88c8fdfa3f3eda36da) maskiert gespeicherte Notes-Inhalte in der Haupt-Shell. Die Chromium-Prüfung auf dem aktuellen main meldet 6/6 erfolgreiche Szenarien; der bestehende Notes-Storage-Key und das Datensatzformat bleiben erhalten.
- [Commit 386a5d39](https://github.com/haldoaios-Official/HalDo/commit/386a5d3934dd9d8ebcec9aa8e711410be540523b) ersetzt die irreführende Meldung „Apps funktional“ durch die korrekte Anzeige erkannter Launcher-Startpunkte.

**Fazit (aktualisiert 12.12.2026):** Der aktuelle Hauptzweig hat **92 eindeutig registrierte Apps**, **92/92 sichtbare Apps**, **134 eindeutige A–Z-Primärzuordnungen**, **42 nicht registrierte A–Z-Planverweise** und **0 Registry-Apps ohne Kategorie**. Das ist keine vollständige App-Suite: **0 Apps vollständig freigegeben**, **3 teilweise browsergeprüft**, **89 mit offener individueller App-Abnahme**. Frühere Zählungen in den datierten Auditabschnitten sind historische Momentaufnahmen und nicht der aktuelle Stand.


## 20. Nachtrag 11.12.2026 – vorhandenen API-Tester in Live-Registry aufgenommen

Der bestehende `HalDo.ApiTester.open()`-Handler war bereits implementiert, über den zentralen Dispatcher erreichbar und als Unterpunkt von Entwickler Pro verknüpft. Die statische Z-Kategorie enthielt ebenfalls `api-tester`, aber die ID fehlte in der Live-Registry. Dadurch filterte der Live-A–Z-Browser den Eintrag aus. Die Haupt-Shell registriert nun genau eine Registry-ID `api-tester` für den bestehenden Handler; die bestehende Route und der DevTools-Untermenüpunkt bleiben auf dieselbe Funktion gerichtet. Kein zweiter Handler, kein zweiter Storage-Key und keine neue HTTP-Implementierung.

**Aktueller Inventarstand nach CI-Prüfung:** **93 aktive Registry-Apps**, **134 eindeutige A–Z-Primärzuordnungen**, **92 sichtbare Apps / 92 Platzierungen (92 unterschiedliche Apps)**, **42** noch nicht registrierte A–Z-Planverweise und **0** Registry-Apps ohne Kategorie.

Der API-Tester bleibt ein browserseitiger HTTP-Client ohne Backend-Proxy. Die Sicherheitsgrenzen und die bestehende 15-Punkte-Chromium-Regressionssuite aus PR #134 bleiben maßgeblich. Die Registry-Aufnahme ist ein Sichtbarkeits-/Zuordnungsfix, keine vollständige App-Abnahme: **0 vollständig freigegeben**, **3 teilweise browsergeprüft**, **89 mit offener individueller App-Abnahme**.


## Nachführung — 16.12.2026

Der aktuelle `main`-Stand enthält **93 aktive Registry-IDs**: 72 Basis-Apps plus 21 dynamische Module. Der A–Z-Katalog enthält weiterhin 134 eindeutige Kategorie-Zuordnungen; 41 geplante IDs besitzen noch keinen Registry-Eintrag.

**Fitness Pro** ist jetzt als kanonisches Modul unter `HalDo/apps/fitness/haldo-fitness.js` eingebunden. Die bestehende ID `fitness` und Kategorie-D-Platzierung bleiben bestehen; es gibt keine zweite ID und keine zweite Kategorie-Zuordnung. Der alte Inline-Block in `index.html` wurde entfernt. Der bisherige lokale Legacy-Datenschlüssel bleibt als Migrationsquelle erhalten. Die neun app-spezifischen Release-Gates sind weiterhin offen; die Registry-Zählung ist keine App-Abnahme.

## Historischer Kandidaten-Snapshot vor Merge PR #248 – 16.12.2026

Der damalige Kandidaten-Branch `feat/travel-planner-packing-current-main-20261216` ergänzte die beiden bereits im T-Kategorieplan vorhandenen IDs `trip` und `packing` über eine gemeinsame kanonische Runtime-Quelle. PR #248 wurde am 16.12.2026 um 08:39:47 UTC in `main` übernommen (Merge-Commit `d3a10c58ee51d0481f9289b60b3f2d3493810865`).

- **95 aktive Registry-Apps** im Kandidaten: 72 Basis-IDs + 23 dynamische IDs.
- **95/95 sichtbare Platzierungen**, 134 eindeutige Kategoriezuordnungen und 0 Registry-Apps ohne Kategorie.
- **39** benannte A–Z-Plan-IDs bleiben offen; 241 unbenannte Sollplätze bleiben ausdrücklich unbenannt.
- `trip` und `packing` erscheinen je einmal in der T-Kategorie. Die Inline-Doppelimplementierungen in `index.html` wurden durch `HalDo/apps/travel/haldo-travel-planner.js` ersetzt.
- Das Inventar muss Project-Catalog-Bytes, A–Z-Triage, Produktkatalog, System-Center-Registry, Modul-Syntax und den Playwright-Test für Legacy-Migration, CRUD, Speicherfehler, XSS-Ausgabe, Reload und Mobilbreiten erneut nachweisen.
- Die letzte Zeile beschreibt den Status vor dem Merge. `trip` und `packing` sind inzwischen in `main`; beide bleiben bis zur app-spezifischen Freigabe ohne vollständige Produktfreigabe. Der Main-Inventarlauf [49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061) bestätigte ihre Browserregression mit 17/17 Prüfungen.

## Aktueller Main-Prüfstand – 16.12.2026, 14:14 UTC

Geprüfter Main-Commit: `f57b2d6e4677bced655ed5fe1cfabe2e2020cbda`. Der Push-Inventarlauf [49815325549](https://github.com/haldoaios-Official/HalDo/actions/runs/49815325549) endete erfolgreich mit **73/73 Schritten**.

- 95 eindeutige aktive Registry-Apps: 72 Basis-Apps und 23 dynamische Module.
- 26 Kategorien, 134 eindeutige A–Z-Zuordnungen und 95/95 sichtbare Apps.
- 39 geplante Kategorie-IDs ohne Registry-Eintrag, 0 unzugeordnete Registry-Apps und 0 doppelte Platzierungen.
- Die Fitness-Browserregression bestand im selben Lauf mit **13/13** Prüfungen einschließlich historischer Datenmigration, Fehler-Recovery, JSON-Backup, CSV-Aktivitätsexport, Reload und 390-px-Layout. Ein Datei-Import wurde in dieser Suite nicht nachgewiesen.
- Die Aufnahme als `partial` in `app-acceptance-evidence.json` dokumentiert ausschließlich diesen technischen Teilnachweis. Alle neun individuellen Fitness-Freigabegates bleiben offen.

## QR Studio / QR Sticker – Main-Integration PR #268 (16.12.2026)

PR [#268](https://github.com/haldoaios-Official/HalDo/pull/268) wurde in `main` gemergt (Merge-Commit `c66dd0d65d4a7c553ffda98ef4defe13e424f0c8`). Die vorhandenen Registry-IDs `qr` und `qr-sticker` verwenden das gemeinsame kanonische Modul `HalDo/apps/qr/haldo-qr-apps.js`; es wurden keine neuen A–Z-IDs angelegt. Der lokale Renderer `qrcode-generator 2.0.4` liegt mit MIT-Lizenz im Repository.

Der Main-Commit `c66dd0d65d4a7c553ffda98ef4defe13e424f0c8` bestand den vollständigen Haupt-Shell-Inventarlauf **75/75** ([Run 49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061)). Die QR-Browserregression bestand im selben Main-Lauf **8/8 QR Studio** und **6/6 QR Sticker**. Project-Catalog-Pfade/Bytegrößen, Akzeptanz-Gates, A–Z-Produktkatalog und kanonische Modulpfade waren ebenfalls erfolgreich.

**Grenze:** `qr` und `qr-sticker` erhalten getrennte `partial`-Einträge und Suites (8/8 bzw. 6/6); beide verwenden dieselbe Testdatei und denselben lokalen Renderer. QR-Scanning, persistente QR-Sammlung, Sync/Backup, reale Drucker-/Kamera-/Hardwaretests und Produktfreigabe sind nicht nachgewiesen. Alle neun app-spezifischen Release-Gates bleiben offen. Die Anzahl vollständig freigegebener Apps bleibt 0.

**Acceptance-Zählung im aktuellen Main:** 95 aktive Registry-IDs, 0 vollständig freigegeben, 6 teilweise browsergeprüfte IDs (einschließlich `qr` und `qr-sticker`) und 89 IDs mit offenen individuellen Abnahmepunkten. Die QR-Suites teilen sich die Datei `scripts/test-qr-apps-browser.mjs`, werden aber separat gezählt.

## Aktualisierter Main-Prüfstand nach Travel-, Fitness-, Arztbuch- und QR-Merges – 16.12.2026, 17:34 UTC

Geprüfter Main-Commit: `c66dd0d65d4a7c553ffda98ef4defe13e424f0c8`. Der vollständige Inventar-/Haupt-Shell-Lauf [49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061) endete erfolgreich mit **75/75 Schritten**.

- **95 aktive Registry-Apps:** 72 Basis-Apps und 23 dynamische Module.
- **26 A–Z-Kategorien**, **134 eindeutige A–Z-Zuordnungen** und **95/95 sichtbare Apps**.
- **39 geplante IDs** ohne Registry-Eintrag, 0 unzugeordnete Registry-Apps und 0 doppelte Platzierungen.
- **Acceptance:** 0 vollständig freigegeben, 6 teilweise browsergeprüfte Apps und 89 Apps mit offenen individuellen Abnahmepunkten. Alle neun Release-Gates bleiben für jede nur teilweise nachgewiesene App offen.
- **QR Studio:** 8/8 Chromium-Prüfungen; **QR Sticker:** 6/6. Beide IDs sind getrennt als `partial` erfasst.
- **Reiseplaner/Packliste:** 17/17 Browserprüfungen im selben Main-Lauf; Altbestandsmigration, CRUD, Speicherfehler, Export, Reload und 390/360/320-px-Layout bestanden.
- **Project Explorer:** 1.001 getrackte Dateien; jede Katalogdatei genau einmal, sämtliche Bytegrößen und Statussummen stimmen mit dem Git-Checkout überein.
- **GitHub Pages:** Build/Deployment [49860826497](https://github.com/haldoaios-Official/HalDo/actions/runs/49860826497) erfolgreich; der Live-Anatomie-Smoke-Test bestand im Inventarlauf.

Die Merges PR #248 (Travel/Packliste), #265 (Fitness-Evidenz), #267 (Arztbuch-Evidenz) und #268 (QR Studio/Sticker) sind damit im aktuellen Main enthalten. Kein App-Teilnachweis ist eine vollständige Produktfreigabe.

## PR #271 – zusätzliche QR-vCard-Sicherheitsregression (16.12.2026)

Der QR-Studio-Feature-Branch auf Main-Basis `c5e4130bc5d18ee1dd123b31e99db934b4dac764` normalisiert in vCard-Feldwerten jetzt CRLF, einzelnes CR und LF. Der vollständige Inventarworkflow auf PR-Head `ac0ba451365c836c6320184cb98dec27994e8025` bestand **75/75** Schritte ([Run 49922212790](https://github.com/haldoaios-Official/HalDo/actions/runs/49922212790)); QR Studio **9/9**, QR Sticker **6/6**. Die neue Negativprüfung ruft den produktiven Encoder direkt auf, damit kein Browser-Sanitizing des Eingabefelds das Resultat verfälscht. Dies ist ein technischer Teilnachweis; QR-Apps bleiben `partial` und alle neun Release-Gates je ID bleiben offen.


## Aktueller Feature-Branch-Snapshot – Chat Pro / Emoji Pro Max (17.12.2026)

**Branch:** feat/haldo-chat-emoji-pro-max-20261217 · **Draft-PR:** [#289](https://github.com/haldoaios-Official/HalDo/pull/289) · **nicht gemergt**

- 72 Basis-Registry-IDs und 24 dynamische Registry-IDs ergeben **96 eindeutige aktive Registry-Apps**.
- Die statische A–Z-Karte enthält **124 eindeutige IDs**; elf weitere Kategoriezuordnungen werden weiterhin von ihren Modulen verwaltet. Damit sind **135 eindeutige A–Z-Zuordnungen** konfiguriert.
- **39** geplante Kategorie-IDs bleiben ohne Live-Registry-Eintrag; 0 vorhandene Registry-Apps bleiben ohne Kategorie.
- emoji-pro wird als Registry-App in der neuen Emoji-Pro-Max-Datei registriert und genau einmal unter **K** geführt.
- keyboard-pro bleibt außerhalb der statischen K-Liste und wird weiterhin von v166 dynamisch unter **K** zugeordnet; dadurch entsteht keine doppelte Keyboard-Kachel.
- Die A–Z-Vertragstests test-app-triage.mjs und test-app-inventory-audit.mjs wurden auf 124 statische IDs / 96 aktive Registry-Apps angepasst.

**Freigabegrenze:** Diese Zahlen beschreiben den PR-Branch. Sie sind kein Nachweis für eine Veröffentlichung in main oder auf GitHub Pages. Der Draft-PR muss die A–Z-, Projektkatalog-, Chromium- und Inventarprüfungen erfolgreich bestehen, bevor die Änderungen freigegeben werden.

## PR-Kandidat #289 – Emoji Pro Max und Kandidatenabgleich (17.12.2026)

Der offene Draft-Branch `feat/haldo-chat-emoji-pro-max-20261217` ergänzt `emoji-pro` unter Kategorie K. Der Branch-Teststand enthält dadurch 96 Registry-Apps, 124 statische A–Z-IDs, 11 modulverwaltete Zuordnungen und 135 eindeutige A–Z-Platzierungen. 39 Kategorie-Plan-IDs bleiben offen, 0 Live-Apps sind ohne Kategorie. Diese Werte beschreiben ausschließlich den PR-Kandidaten; der veröffentlichte Main-Stand in der Kopfzusammenfassung bleibt bis zum Merge bei 95 Registry-Apps.

Die A–Z-Triage entfernt die bereits kanonisch als Modul registrierten IDs `fitness`, `trip` und `packing` aus den offenen 39 Plan-IDs. Emoji Pro wird nicht als fertig bewertet: es bietet lokale Szenenerstellung und Stickerexport; Provider-Bildgenerierung bleibt adapterabhängig.



### AppStore-Katalogabgleich PR #289 (17.12.2026)

Der kanonische `haldo-az-product-catalog.json` führt `emoji-pro` nun ausdrücklich als registrierten Eintrag unter K. Die K-Kategorie enthält damit Emoji Pro Max sowie das weiterhin modulverwaltete Keyboard Studio. Der PR-Kandidat weist 96 registrierte Apps, 135 eindeutige A–Z-Zuordnungen, 39 offene benannte Plan-IDs und 240 unbenannte Sollplätze aus. Die Projekt-/AppStore-Katalogprüfung muss diese Werte gegen die Runtime-Registry und die 26 Kategorien verifizieren. Der Stand bleibt auf PR #289 beschränkt und ist nicht in `main` gemergt.


## PR #289 – abschließender Prüfstand nach CI (17.12.2026)

Geprüfter Branch-Head: `9bf580aa447b808d1fee798a283c5efd82ad1efe`. Alle **19/19 Actions-Workflows** für diesen Commit endeten erfolgreich. Wesentliche Haupt-Shell-/Chromium-Ergebnisse: Inventar 79/79, Experience 14/14, Musik-/Video-Studio 23/23, Router AI 16/16, Arztbuch 13/13, farbige Anatomie 10/10, A–Z-Katalog 7/7 und NVDA 12/12. Weitere Storage-, Avatar-, Wallpaper-, Welcome-, Update-Center-, Cloudflare-, Jarvis-, Anatomy-GLB- und Shared-Control-Workflows waren ebenfalls erfolgreich.

Der Project-Catalog-Abgleich innerhalb des Inventarlaufs bestätigte die getrackten Dateien, Pfade und Byte-Größen. Der PR-Kandidat enthält 72 Basis- und 24 dynamische Registry-IDs = **96 Apps**, 124 statische, 10 modulverwaltete und 1 System-Center-A–Z-Zuordnung = **135 eindeutige Platzierungen**, 39 offene benannte Plan-IDs, 240 unbenannte Sollplätze und 0 nicht zugeordnete Registry-Apps.

**Unverändert:** PR #289 ist Draft und nicht gemergt; `main` wurde durch diesen Branch nicht verändert. CI-Erfolg ist kein App-Acceptance-Erfolg: 0 vollständig freigegebene Apps, 8 teilweise browsergeprüfte Apps und 88 Apps mit offenen individuellen Abnahmepunkten; alle neun Release-Gates bleiben offen.


## PR #289 – Chat Pro und Emoji Pro Max als Teilnachweise erfasst (17.12.2026)

Der Experience-System-Lauf auf Code-Test-Commit `9bf580aa447b808d1fee798a283c5efd82ad1efe` ([Run #50024044383](https://github.com/haldoaios-Official/HalDo/actions/runs/50024044383)) endete mit 14/14 erfolgreichen GitHub-Actions-Schritten und weist darin **5/5 app-spezifische Chat-Pro-Prüfblöcke** sowie **3/3 Emoji-Pro-Max-Prüfblöcke** nach. Beide IDs sind daher im PR-Kandidaten neu als `partial` in `app-acceptance-evidence.json` aufgenommen. Die neun individuellen Freigabe-Gates bleiben für beide Apps offen. Chat Pro hat noch keinen produktiven Chatserver und keine Ende-zu-Ende-Verschlüsselung; Emoji Pro hat keine produktive KI-Bildgenerierung und speichert Szenen noch unverschlüsselt lokal.

**PR-Kandidatenstand:** 96 Registry-Apps, 135 eindeutige A–Z-Zuordnungen, 0 vollständig freigegeben, **10 teilweise browsergeprüft und 86 Apps mit offenen individuellen Abnahmepunkten**. Der veröffentlichte Main-Stand bleibt davon getrennt bei 95 Registry-Apps / 8 Teilnachweisen / 87 offenen Apps, bis ein Merge und neuer Main-CI-Lauf erfolgt.


## PR #289 – aktueller Experience-Lauf Chat Pro / Emoji Pro Max (17.12.2026)
Der erfolgreiche Code-Test-Commit `25f8497277f5ffabe042b4360d0d5b4978b8cad2` besteht den Experience-System-Workflow **14/14** ([Run #50030049869](https://github.com/haldoaios-Official/HalDo/actions/runs/50030049869)). Darin sind 5/5 Chat-Pro- und 3/3 Emoji-Pro-Max-Prüfblöcke ausdrücklich erfolgreich. Die strukturierte Abnahme verankert beide Teilnachweise nun auf diesem aktuellen Commit. Die Reifegrade bleiben `partial`, alle neun App-Release-Gates bleiben offen; dies ist keine Freigabe des gesamten PR und keine Änderung an `main`.


## PR #289 – Musikstudio-Teilnachweis: Liedtext wirkt auf Piano-Roll-Melodie (17.12.2026)

Der Musikstudio-Evidenzeintrag enthält zusätzlich die gezielte Regression `music-studio-lyrics-driven-local-melody`: 1/1 app-spezifischer PASS-Block auf Code-Test-Commit `9f968e95e2a52b7632fd4a1284be0a7a6696eecf` ([Media-Workflow 23/23](https://github.com/haldoaios-Official/HalDo/actions/runs/50030428230)). Zwei unterschiedliche Liedtexte bei gleicher Songidee erzeugen unterschiedliche lokale Piano-Roll-Notenfolgen; vorhandene Song-Patterns bleiben erhalten, und das Ersetzen der aktuellen Anordnung erfordert Bestätigung. Der Nachweis betrifft keine KI-Musik oder menschliche Gesangsstimme; alle neun Musikstudio-Release-Gates bleiben offen.


## PR #289 – Provenienz der aktuellen Teilnachweise (17.12.2026)

- Chat Pro / Emoji Pro Max: Experience-Run `50030049869` auf Commit `25f8497277f5ffabe042b4360d0d5b4978b8cad2` ist erfolgreich; app-spezifische Browser-PASS-Blöcke 5/5 bzw. 3/3.
- Music Studio: Media-Run `50030428230` auf Commit `9f968e95e2a52b7632fd4a1284be0a7a6696eecf` ist erfolgreich (23/23 Workflow-Schritte); der zusätzliche Text-abhängige lokale Melodietest ist 1/1 bestanden.
- Die unterschiedlichen Test-Commits werden in `currentPrCandidateVerification` getrennt ausgewiesen. Dies ist kein Nachweis, dass der aktuelle PR-Head bereits alle 19 Workflows bestanden hat.


## PR #289 – Feldbeschriftungs-Regressionen und vollständiger CI-Nachweis (17.12.2026)

**Geprüfter PR-Kopf:** `fe1e27f62a9600a650b78454b746a765c0051b12` · **GitHub Actions:** 19/19 Pull-Request-Workflows erfolgreich · PR #289 bleibt Draft, offen und ungemergt.

- Experience System [Run #50081077419](https://github.com/haldoaios-Official/HalDo/actions/runs/50081077419): **36/36 Chromium-Checks**. Die neu ergänzte Emoji-Pro-Max-Prüfung bestätigt für jedes Textfeld, Auswahlfeld und Textarea ein sichtbares zugeordnetes Label oder einen zugänglichen Namen sowie eindeutige Feld-IDs (**1/1 neuer expliziter Accessibility-PASS-Block**).
- Media Studios [Run #50081077027](https://github.com/haldoaios-Official/HalDo/actions/runs/50081077027): **27/27 aktive Media-Studio-Chromium-Checks**, **15/15 echte Haupt-Shell-Integrationschecks** und **12/12 Musikprojekt-ZIP-Portabilitätschecks**. Die neue Song-Studio-Prüfung bestätigt Beschriftungen für Songidee, Lyrics, Sprache, Genre, Stimmung, Gesang, Dauer, Tempo und Instrumentwünsche sowie eindeutige Feld-IDs (**1/1 neuer expliziter Accessibility-PASS-Block**).
- App-Inventar/A–Z [Run #50081077123](https://github.com/haldoaios-Official/HalDo/actions/runs/50081077123): erfolgreich; Projektkatalog, Dateigrößen, Registry, A–Z-Kategorien und die sequenzierten Chromium-Regressionen wurden geprüft.
- 3D-Anatomie [Run #50081075653](https://github.com/haldoaios-Official/HalDo/actions/runs/50081075653): **34/34 Anatomy-Browserchecks**; der zusammengesetzte Skelett-Viewer lädt **179/179 lokale GLB-Teile**. Dieser Geometrie-/Viewer-Nachweis ist keine klinische Vollständigkeitsfreigabe.
- NVDA, Arztbuch-Tresor sowie die übrigen 14 Workflows sind für denselben PR-Head ebenfalls erfolgreich abgeschlossen.

Die strukturierte Evidenz führt die zwei neuen Feldbeschriftungsprüfungen als getrennte 1/1-Teilsuites und pinnt ihre jeweiligen erfolgreichen Workflows auf den exakten PR-Head. Die bestehenden Reifegrade werden ausdrücklich nicht hochgestuft: **0 Apps vollständig akzeptiert, 10 teilweise browsergeprüft, 86 mit offenen individuellen Abnahmepunkten**. Alle neun Release-Gates pro Teilnachweis bleiben offen. Insbesondere bestehen weiterhin die dokumentierten Grenzen: Emoji-Szenen liegen separat in einem lokalen PBKDF2/AES-GCM-256-Tresor; es gibt keinen Passwort-Reset oder Recovery-Key und keinen produktiven Bildprovider. Das Musikstudio besitzt keinen produktiven KI-Musik-/Gesangsprovider; Chat Pro besitzt keinen produktiven Server-/E2E-Dienst. Ein erfolgreicher CI-Lauf ist weder Produktfreigabe noch Merge oder GitHub-Pages-Deploy. `main` und die veröffentlichte Website wurden durch diesen PR-Lauf nicht verändert.


## PR #289 – aktueller bytegenau geprüfter Inventar- und CI-Stand (18.12.2026)

**Branch-Head:** `de5daef6c56027fa9194e958db61b0991b0453ad` · [App Inventory Audit Run #50301940455](https://github.com/haldoaios-Official/HalDo/actions/runs/50301940455) · Workflow erfolgreich. Der aktuelle PR-Kandidat enthält **96 registrierte Apps**, **135 eindeutige A–Z-Platzierungen**, **39 benannte offene Plan-IDs**, **240 unbenannte Sollplätze** und 0 Registry-Apps ohne Kategorie.

- Project Explorer: **1.009/1.009 getrackte Dateien**, Pfade und Git-Blob-Byte-Größen stimmen überein.
- Haupt-Shell-Dokumentvertrag: 3/3 Strukturprüfungen; genau ein HTML5-DOCTYPE, ein html/head/body-Gerüst, Script-Platzierung vor `</body>` und eindeutige statische IDs.
- App-Inventory-Workflow: **320 PASS-markierte Logzeilen** und erfolgreich abgeschlossene Registry-, A–Z-, Akzeptanz- und Browserverträge.
- Read-only-Smokes prüfen die bereits veröffentlichte `main`-Website: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6. Kein PR-Branch-Deploy wurde ausgelöst.

Der Produktabnahmestand bleibt **0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten**; alle neun individuellen Release-Gates pro Teilnachweis bleiben offen. PR #289 bleibt Draft/unmerged; `main` und GitHub Pages bleiben unverändert.


## PR #289 – bytegenauer Inventar- und Browsernachweis (18.12.2026)

**Geprüfter Code-Head:** `7914469590ff0b289088ac7ba192acb49932dc6a` · [Inventory Audit – Run 50305408600](https://github.com/haldoaios-Official/HalDo/actions/runs/50305408600) · Workflow erfolgreich.

- 1.009/1.009 getrackte Dateien sind im Project Explorer genau einmal vorhanden; die Katalog-Byte-Größen stimmen mit den Git-Blobs überein.
- Haupt-Shell-Vertrag: 3/3 – ein HTML5-DOCTYPE, genau ein Dokumentgerüst, 68 Scripts vor `</body>`, 31 eindeutige statische IDs.
- App-Inventar, A–Z-Katalog und die app-spezifischen Acceptance-Datensätze bestanden.
- Read-only Live-Smokes: veröffentlichte Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6. Diese Prüfungen betreffen ausschließlich die bereits veröffentlichte `main`-Website, nicht den PR-Branch.
- Separater Anatomy-Workflow [50305409119](https://github.com/haldoaios-Official/HalDo/actions/runs/50305409119) bestätigt 34/34 kanonische Browserprüfungen, 11/11 Skelett-/Quellraumprüfungen und 179/179 geladene lokale GLB-Teile.

Der Kandidatenabnahmestand bleibt **0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte und 86 mit individuellen Abnahmepunkten offene Apps**; alle neun Release-Gates je Teilnachweis bleiben offen. Dieser Nachtrag selbst ist eine neue Dokumentations-/Evidenzänderung und muss im nachfolgenden PR-Head erneut durch Inventar- und Gesamt-CI geprüft werden.


## PR #289 – aktueller bytegenauer Inventar- und Browsernachweis (18.12.2026)

**Geprüfter Code-Head:** `6ada7fd41cb368fabc1f3e45f68219b94e11ae96` · [Inventory Audit – Run 50309549923](https://github.com/haldoaios-Official/HalDo/actions/runs/50309549923) · Workflow erfolgreich.

- 1.009/1.009 getrackte Repository-Dateien sind im Project Explorer genau einmal vorhanden; die Katalog-Byte-Größen stimmen mit den Git-Blobs überein.
- Haupt-Shell-Vertrag: 3/3 – ein HTML5-DOCTYPE, genau ein Dokumentgerüst, 68 Scripts vor `</body>`, 31 eindeutige statische IDs.
- App-Inventar, A–Z-Katalog und app-spezifische Acceptance-Datensätze bestanden; 320 PASS-markierte Logzeilen.
- Read-only Live-Smokes: veröffentlichte Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6. Diese Prüfungen betreffen ausschließlich die bereits veröffentlichte `main`-Website, nicht den PR-Branch.
- Separater Anatomy-Workflow [50309550009](https://github.com/haldoaios-Official/HalDo/actions/runs/50309550009) bestätigt 34/34 kanonische Browserprüfungen und 179/179 geladene lokale GLB-Teile; vier Beckenmodelle bleiben quellgetrennt.

Der Kandidatenabnahmestand bleibt **0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte und 86 mit individuellen Abnahmepunkten offene Apps**; alle neun Release-Gates je Teilnachweis bleiben offen. Dieser Nachtrag selbst ist eine neue Dokumentations-/Evidenzänderung und muss im nachfolgenden PR-Head erneut durch Inventar- und Gesamt-CI geprüft werden.


## Neuester Prüfstand PR #289 – 18.12.2026

**Geprüfter Branch-Head:** `78d81067a5377b27235f4ab9f3f60e8fa809d78e` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) bleibt offen, Draft und ungemergt. **19/19 GitHub-Actions-Workflows erfolgreich.** Keine Änderung an `main` oder dem veröffentlichten GitHub-Pages-Stand.

Der aktuelle Kandidat enthält **96 eindeutig registrierte Runtime-Apps**, **135 eindeutige A–Z-Zuordnungen**, **96/96 sichtbare Apps**, **39 benannte Planreferenzen ohne Runtime-Registry-Eintrag**, **240 unbenannte Sollplätze** und **0 registrierte Apps ohne Kategorie**. Die geplante Produktkapazität bleibt 375 Plätze und ist keine Fertigstellungsquote.

Der aktuelle Inventarworkflow [Run 50324964831](https://github.com/haldoaios-Official/HalDo/actions/runs/50324964831) bestand mit 80/80 Workflow-Schritten und prüfte den bytegenauen 1.009-Dateien-Project-Catalog, Registry/A–Z-Vertrag, App-Abnahme-Gates, Anatomie-Asset-Referenzen sowie zahlreiche reale Chromium-Regressionen. Read-only Live-Smokes betrafen ausschließlich den bereits veröffentlichten Main-Stand: Anatomie 7/7, QR Studio 9/9 und QR Sticker 6/6.

**Funktionale Teilnachweise:** Experience [50324964766](https://github.com/haldoaios-Official/HalDo/actions/runs/50324964766) 38/38 + dynamische Accessibility 43/43 + Autofill 5/5; Media Studios [50324964667](https://github.com/haldoaios-Official/HalDo/actions/runs/50324964667) 33/33 + Haupt-Shell 15/15 + ZIP 12/12; NVDA [50324965259](https://github.com/haldoaios-Official/HalDo/actions/runs/50324965259) 16/16 echte Sprachausgaben über acht Apps; Colorful Anatomy [50324964801](https://github.com/haldoaios-Official/HalDo/actions/runs/50324964801) 34/34 kanonische Browserprüfungen und 179/179 geladene lokale GLB-Teile. Die zehn teilgeprüften Apps bleiben `partial`; 0 Apps sind vollständig freigegeben und alle neun Freigabe-Gates je Teilnachweis bleiben offen.

**Datenschutz-/Funktionsgrenzen:** Emoji-Motive liegen lokal in einem separaten PBKDF2/AES-GCM-256-Tresor; ohne Passphrase gibt es keinen Reset oder Recovery-Key. Chat Pro besitzt keinen produktiven Server-/E2E-Dienst. Das Musikstudio kann lokale Song-Entwürfe erzeugen, hat aber noch keinen produktiven KI-Lyrics-/Audio-Provider oder KI-Gesang. Diese Grenzen sind nicht durch erfolgreiche Tests aufgehoben.

---

## PR #289 – aktueller Inventar-/Browsernachweis nach Video-Studio-Accessibility-Fix – 18.12.2026

**Exakter PR-Code-Head:** `921aec096c8d1740e2586c4e77a79a5d00519c51` · [Inventory Audit – Run 50375236035](https://github.com/haldoaios-Official/HalDo/actions/runs/50375236035) · Workflow erfolgreich. PR #289 bleibt Draft und ungemergt.

- **80/80** Workflow-Schritte erfolgreich; **320** eindeutige PASS-markierte Logzeilen.
- **1.009/1.009** getrackte Dateien vorhanden; alle Katalog-Byte-Größen stimmen mit den Git-Blobs überein.
- Haupt-Shell-Vertrag 3/3; Registry-/A–Z-/Acceptance-Verträge bestanden; Acceptance-Gate `PASS`.
- Notes 8/8, Habits 8/8, Goals 8/8, Journal 6/6, K.I.T.T., Foto-Galerie, Fitness, Breathing, Travel, QR, Documents Pro und Arztbuch-Regressionen in diesem Lauf bestanden.
- Read-only-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6.
- Separater Anatomy-Lauf [50375235898](https://github.com/haldoaios-Official/HalDo/actions/runs/50375235898): 34/34 kanonische Browserchecks, 179/179 geladene lokale GLB-Teile, Becken-Quellgruppe getrennt.

Der Kandidatenabnahmestand bleibt **0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten**; alle neun individuellen Release-Gates pro Teilnachweis bleiben offen. Die Live-Smokes belegen keinen Deploy des PR-Branches; `main` und GitHub Pages blieben unverändert.


## PR #289 – aktueller bytegenauer Inventar- und Browsernachweis – 18.12.2026

**Exakter geprüfter PR-Head:** `b07af61fa9ffa7523f3dacd310424b6c43a1c7af` · [Inventory Audit – Run 50381289674](https://github.com/haldoaios-Official/HalDo/actions/runs/50381289674) · Workflow erfolgreich. PR #289 bleibt Draft und ungemergt.

- **80/80 Workflow-Schritte** erfolgreich; **320 PASS-markierte Logzeilen**.
- **1.009/1.009** getrackte Repository-Dateien vorhanden; Projektkatalog-Pfade und Byte-Größen sind exakt.
- Registry-/A–Z-/Acceptance-Verträge bestanden; Acceptance-Gate `PASS`. Der PR-Kandidat enthält **96 Registry-Apps**, **135 eindeutige A–Z-Platzierungen**, **39 offene benannte Planreferenzen** und **240 unbenannte Sollplätze**.
- Haupt-Shell-Struktur: **3/3**. Reale Chromium-Regressionen umfassen unter anderem System Center 10/10, API Tester 15/15, Jarvis 13/13, Assistant Core 18/18, Fitness 13/13 plus JSON-Restore 11/11, Travel/Packing 17/17, QR Studio 9/9 und QR Sticker 6/6.
- Arztbuch-Dokumente/Einwilligungen/Überweisungen: **10/10**; Documents Pro IndexedDB Blob/Recovery: **8/8**.
- Read-only-Smokes betreffen ausschließlich die bereits veröffentlichte Main-Website: Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6**. Kein Beleg für einen PR-Branch-Deploy.
- Separater Colorful-Anatomy-Workflow [50381289741](https://github.com/haldoaios-Official/HalDo/actions/runs/50381289741): **34/34** kanonische Browserprüfungen; **179/179** lokale GLB-Teile im sichtbaren 3D-Skelett-Viewer.

Der Produktabnahmestand bleibt **0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten**; alle neun individuellen Release-Gates je Teilnachweis bleiben offen. `main` und GitHub Pages wurden nicht verändert.

---

## PR #289 – aktueller Inventory-/Browsernachweis auf 66de20a (18.12.2026)

**Exakter PR-Head:** `66de20ac1ee376531377d1dee561a4c45a85c662` · [App Inventory Audit – Run 50384026147](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026147) · Workflow erfolgreich. PR #289 bleibt Draft und ungemergt.

- **80/80 Workflow-Schritte** erfolgreich; **320 PASS-markierte Logzeilen**.
- **1.009/1.009** getrackte Repository-Dateien vorhanden; Projektkatalog-Pfade und Byte-Größen sind exakt.
- Haupt-Shell-Struktur **3/3**; Registry-/A–Z-/Acceptance-Verträge bestanden; Acceptance-Gate `PASS`.
- System Center 10/10, API Tester 15/15, Jarvis 13/13, Assistant Core 18/18, Fitness 13/13 plus JSON-Restore 11/11, Travel/Packing 17/17, QR Studio 9/9, QR Sticker 6/6, Documents Pro 8/8 und Arztbuch-Dokumente/Einwilligungen/Überweisungen 10/10.
- Read-only-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website: Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6**.
- Separater Colorful-Anatomy-Workflow [50384026092](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026092): **34/34** aktuelle Browserprüfungen, **179/179** lokale GLB-Teile im sichtbaren 3D-Skelett-Viewer sowie **11/11** Skelett-/Becken-Quellraumchecks.

Der Kandidatenabnahmestand bleibt **0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten**; alle neun individuellen Release-Gates bleiben offen. Die Live-Smokes belegen keinen Deploy des PR-Branches; `main` und GitHub Pages blieben unverändert.

---

## PR #289 – aktueller Inventory-/Browsernachweis auf d93a7fe (18.12.2026)

**Exakter PR-Head:** `d93a7fe90708567720bb5efdf8fc680a9aa15822` · [App Inventory Audit – Run 50387989094](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989094) · Workflow erfolgreich. PR #289 bleibt Draft und ungemergt.

- **80/80 Workflow-Schritte** erfolgreich; **320 PASS-markierte Logzeilen**.
- **1.009/1.009** getrackte Repository-Dateien vorhanden; Projektkatalog-Pfade und Byte-Größen sind exakt.
- Haupt-Shell-Struktur **3/3**; Registry-/A–Z-/Acceptance-Verträge bestanden; Acceptance-Gate `PASS`.
- System Center 10/10, API Tester 15/15, Jarvis 13/13, Assistant Core 18/18, Fitness 13/13 plus JSON-Restore 11/11, Travel/Packing 17/17, QR Studio 9/9, QR Sticker 6/6, Documents Pro 8/8 und Arztbuch-Dokumente/Einwilligungen/Überweisungen 10/10.
- Read-only-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website: Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6**.
- Separater Colorful-Anatomy-Workflow [50387989101](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989101): **34/34** aktuelle Browserprüfungen, **179/179** lokale GLB-Teile im sichtbaren 3D-Skelett-Viewer sowie **11/11** Skelett-/Becken-Quellraumchecks.

Der Kandidatenabnahmestand bleibt **0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten**; alle neun individuellen Release-Gates bleiben offen. Die Live-Smokes belegen keinen Deploy des PR-Branches; `main` und GitHub Pages blieben unverändert.


## PR #289 – aktueller Voll-CI-/Chat-Pro-Auditstand auf 2705a23 (19.12.2026)

**Exakter CI-Head:** `2705a230dde6c6ebd9ac7dff2159173e1ff29b5f` · PR #289 offen, Draft und ungemergt · **19/19 Workflows erfolgreich**.

- Experience [Run 50407592906](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592906): 40/40 Haupt-Chromium-, 45/45 dynamische Accessibility-, 3/3 Basis-Accessibility- und 5/5 native Autofillchecks. Chat Pro 3/3 Kernblöcke und 2/2 Adapterverträge.
- NVDA [Run 50407593005](https://github.com/haldoaios-Official/HalDo/actions/runs/50407593005): 29/29 echte Sprachansagen über acht Apps, 30/30 Gesamtprüfungen.
- Media Studios [Run 50407592772](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592772): 34/34 Core, 15/15 Haupt-Shell, 12/12 ZIP-Portabilität.
- Colorful Anatomy [Run 50407592961](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592961): 34/34 aktuelle Browserchecks, 11/11 Skelett-/Beckenprüfungen, 179/179 lokale GLB-Teile.
- Inventory [Run 50407592872](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592872): 80/80 Schritte, 320 PASS-markierte Logzeilen, 1.009/1.009 getrackte Dateien mit bytegenauen Projektkataloggrößen; Acceptance-Gate PASS. Live-Smokes betreffen nur die bereits veröffentlichte Main-Seite: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6.

Der Produkt-Code-Head ist `1824611a8bc5c39806a354ed576ec43abaa03706`; die zehn Commits bis zum CI-Head ändern nur Regressionstests, Testnachweise, Chat-Dokumentation, Worklog und Katalog. **Produktabnahme:** 0 vollständig akzeptiert, 10 teilweise browsergeprüft, 86 individuelle Abnahmen offen. Alle neun Release-Gates pro Teilnachweis bleiben offen. Kein Merge und kein PR-Branch-Deploy; `main` und Pages unverändert.

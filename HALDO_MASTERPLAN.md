# HALDO AI OS PRO MAX — MASTERPLAN & PROJEKTGEDÄCHTNIS

**Projektverantwortlicher:** Halil Donma (HalDo)  
**Repository:** https://github.com/haldoaios-Official/HalDo  
**Hauptbranch:** `main`  
**Live:** https://haldoaios-official.github.io/HalDo/  
**Hauptdatei:** `index.html`  
**Dokumentstatus:** Arbeitsplan und Bestandsinventar; kein Versprechen, dass jede aufgeführte Moduldatei bereits eine vollständig fertige App ist.
**Letzte vollständige System-Gesamtprüfung:** 21.12.2026 – [docs/HALDO_SYSTEM_AUDIT_MASTERPLAN_2026-12-21.md](./docs/HALDO_SYSTEM_AUDIT_MASTERPLAN_2026-12-21.md). Der Bericht bleibt die letzte vollständige A–Z-Systemprüfung und ist direkt in HalDo Entwickler Pro Max (devtools) lesbar.
**Aktueller Main-/A–Z-Abgleich:** 29.12.2026 – Main-Basis `ee7c6d605113968534e10f698919ef219bd781f4` nach PR #409. Der Kandidatenbranch `chore/consolidate-legacy-backup-alias-20261229` bereinigt den doppelten Backup-Planplatz; bis zum Merge bleibt `main` unverändert.

### Aktueller Kandidatenstand – 02.01.2027 (PR #437, noch nicht in main)

**Geprüfte Basis:** `main` · `1662a67c04af95e5a8d151b3a0d07e1112acb819`  
**Arbeitsbranch:** `feat/meeting-notes-workspace-20270102` · Draft PR #437.

- **Runtime-Registry:** 70 Basis-IDs + 29 dynamische IDs = **99 eindeutige Apps**.
- **A–Z:** 26 Kategorien und **132 eindeutige A–Z-Zuordnungen**.
- **Offene Planung:** **33 benannte IDs** ohne eigenen Runtime-Registry-Eintrag sowie **243 unbenannte Sollplätze** bei 375 geplanten Plätzen.
- **Meeting Notes:** Das vorhandene `meeting`-Planungsziel in Kategorie E ist jetzt mit einem strukturierten Arbeitsbereich belegt. Es entsteht keine zweite Meeting-ID und kein zusätzlicher Sollplatz.
- **Laufzeit-Soll im Kandidaten:** **99 Platzierungen für 99 eindeutige Registry-Apps**, 0 Kategorieeinträge ohne Registry-ID und 0 Registry-Apps ohne Laufzeit-Kategorie.
- **Browser-Inventarprüfung:** Der Registry-Launcher-Audit hat alle 99 Apps auf Desktop und Mobil geöffnet; 0 Launch-Ausnahmen, 0 Startfehler, 0 fehlende Menüs und 0 Seitenfehler. Das ist ein technischer Startnachweis, keine vollständige Funktionsabnahme.
- **Freigabegrenze:** Meeting bleibt fachlich `unverified`, bis die app-spezifischen Acceptance-Gates und unabhängige Review vorliegen. PR #437 bleibt Draft; `main` und GitHub Pages sind durch diesen Kandidaten nicht verändert.

Diese Werte sind der Kandidatenstand zu PR #437 und keine Fertigstellungsquote. Historische Zahlen darunter bleiben als datierte Prüfsnapshots erhalten.

### Historischer Konsolidierungs-Prüfstand – 01.01.2027 (PR #433, vor Meeting Notes; nicht in main)

**Exakt geprüfte Basis:** `main` · `a6e776eb6b0b5967bb2d20a29e2f481f24ba58d9`  
**Prüfbranch:** `fix/consolidate-stats-workout-aliases-20270101` · gemeinsamer main-basierter Draft PR #433.

- **Runtime-Registry:** 70 Basis-IDs + 28 dynamische IDs = **98 eindeutige Apps**.
- **A–Z:** 26 Kategorien; 117 statische IDs + 14 modulverwaltete + 1 systemverwaltete Zuordnung = **132 eindeutige A–Z-IDs**.
- **Offene Planung:** 34 benannte Kategorie-IDs ohne eigenen Registry-Eintrag und **243 unbenannte Sollplätze** bei 375 geplanten Plätzen.
- **Daten-/Startweg-Konsolidierung:** `stats2` → `stats` und `workout` → `fitness`. Die alten Dispatcher-Routen bleiben für Rückwärtskompatibilität erhalten; die doppelten Registry-Kacheln und A–Z-Platzierungen entfallen. Kein Statistik-/Fitness-Handler und keine lokalen Nutzerdaten werden gelöscht.
- **AppBrowser:** Der geprüfte Cleanup verankert eine einzige zentrale Browser-/Registry-Implementierung; der veraltete Doppelpfad wird nicht weitergeführt.
- **Abnahmegrenze:** 0 vollständig freigegebene Apps, 11 teilweise browsergeprüfte Apps und 87 App-Abnahmen im aktuellen Kandidatenbestand offen. Alle neun Pflichtgates je teilweise geprüfter App bleiben offen. 98 Registry-Einträge sind ausdrücklich keine Fertigstellungsquote.

Dieser Kandidatenstand ist **nicht** der veröffentlichte Main-Stand. PR #433 bündelt die AppBrowser-Bereinigung und die Alias-Konsolidierung gegen `main`; die früheren Drafts #431 und #432 sind geschlossen und nicht gemergt. Erst nach vollständiger grüner CI darf ein Integrationsschritt erfolgen.


> Dieses Dokument ist die dauerhafte Arbeitsgrundlage für zukünftige HalDo-Entwicklungssitzungen. Vor jeder Änderung zuerst dieses Dokument, den aktuellen GitHub-Stand und die tatsächliche App-Registry prüfen und danach dieses Dokument aktualisieren.

### Aktueller Arbeitscheckpoint – 29.12.2026

**Verifizierte Main-Basis:** `ee7c6d605113968534e10f698919ef219bd781f4` nach den gemergten PRs #408 und #409. Der folgende A–Z-Schritt ist ein eigener Kandidat und wird erst nach seinen Tests in `main` übernommen.

- **A–Z-Inventar auf Main-Basis:** 26 Kategorien, 375 Sollplätze, 100 aktive Registry-Apps und 135 A–Z-Zuordnungen. Der Kandidat reduziert die eindeutigen statischen IDs von 120 auf 119, die A–Z-Zuordnungen von 135 auf 134 und offene benannte Pläne von 35 auf 34; unbenannte Sollplätze steigen von 240 auf 241. Das sind Inventarwerte, keine Fertigstellungs- oder Freigabequote.
- **Issue #162:** Im Kandidaten bleiben 34 offene Plan-IDs plus vier historische Entwickler-Triage-Datensätze unter `devtools`. Der frühere Backup-Planplatz ist separat als gelöster Alias `backup` → `backup-recovery` dokumentiert. Alle 39 aktiven/aufgelösten Quellmarker liegen jetzt in `index.html` und der Entwickler-Workbench; `backup.js` ist keine Laufzeitquelle mehr. Die fachliche Einzelabnahme der 34 offenen Einträge bleibt ausstehend; Issue #162 bleibt offen.
- **Chat-Befund:** Der frühe Inline-Chat ist ein regelbasierter Prototyp. Rechenausdrücke verwenden `HalDo.SafeMath.evaluate()`; in diesem Handler wird kein `eval()` verwendet. Ein echter KI-Provider-Aufruf und persistenter Gesprächsverlauf sind weiterhin nicht nachgewiesen.
- **Budget-Befund:** Der lokale Ledger validiert Titel, positive endliche Beträge und erlaubte Buchungsarten. Speichern und Löschen verlangen bestätigte `HalDo.Store.setOrThrow()`-Schreibvorgänge; ein Fehler wird nicht als Erfolg dargestellt. Kategorien, Konten, Zeiträume und Import/Export bleiben offen.
- **PR #409 CI:** Alle 6 PR-Prüfungen waren erfolgreich; der Main-Push-Lauf auf `ee7c6d6` endete mit 6/6 Workflows und 172/172 erfolgreichen Schritten.
- **Musik-KI PR #406:** Der synchronisierte PR-Head `30f9b90abed471b5fa720c61186872fa72b489f2` liegt auf aktuellem Main (0 Commits zurück) und hat 8/8 Workflows, 209/209 Schritte bestanden. Die 29/29 Musik-Smoke-Szenarien verwenden aber lokale Mock-/FFmpeg-Fixtures; echte ACE-Step-Modellinferenz, eine tatsächlich generierte MP3 und manuelle Hörprüfung fehlen weiterhin. PR #406 bleibt offen und ungemergt.

### Aktueller Arbeitscheckpoint – 24.12.2026, 18:40 Uhr MEZ

Der gemeinsame Experience-/A–Z-Stand ist bereits in `main` integriert: [PR #362](https://github.com/haldoaios-Official/HalDo/pull/362), Merge-Commit `5cb7e32416289c0e122fb7216b16bcf317274057`. Er nutzt die vorhandene Experience-/Window-Engine, bietet pro App ein durchsuchbares und nach echten Aktionen gruppiertes ☰-Menü, lokale Fotoauswahl pro App und den direkten App-Start ohne ein zweites Vollbild-Welcome. Leere Kategorien, doppelte DOM-Aktionsziele und Raster-/Einzelschritt-Buttons werden nicht als künstliche Menüaktionen aufgeführt. Die Post-Merge-Workflows für Experience-System, persönliche Foto-Avatare und Welcome-Integration liefen auf diesem Merge-Commit erfolgreich durch (Actions #2013, #2196 und #2585).

Das OS-Welcome bleibt das einmalige Start-Erlebnis. Es begrüßt mit „Willkommen, Halil Donma“; die Begrüßung kann ausdrücklich über den bestehenden Voice Hub angehört oder gestoppt werden. Es gibt kein automatisches Abspielen und keinen automatischen Mikrofonzugriff. AI, KI, Jarvis, Cyborg, Roboter und Hologramm verwenden die gemeinsame PersonalPhotoLibrary und LivingAvatar-Engine. Der sichtbare Avatar ist derzeit eine bewegte 2D-Fotodarstellung mit Zuständen für Zuhören/Denken/Sprechen – kein photorealistischer 3D-Körper, kein Gesichts-Rig und keine phonemgenaue Lippen-Synchronisation.

Der letzte Musikstudio-Sicherheitsfix ist ebenfalls in `main`: [PR #368](https://github.com/haldoaios-Official/HalDo/pull/368), Merge-Commit `4aa696a51753151d8c7ac053c625b5c2581d699e`. Lyrics- und Audio-Aufträge erhalten ein AbortSignal; beim Schließen des zugehörigen Fensters werden Aufträge und laufende same-origin Audio-Downloads abgebrochen. Späte Providerantworten dürfen weder Projekt noch IndexedDB verändern. Die sechs relevanten Actions-Workflows bestanden auf dem exakten PR-Head vor dem Merge.

[PR #367 – KI-Videoproduktionsarbeitsbereich](https://github.com/haldoaios-Official/HalDo/pull/367) bleibt zum Prüfzeitpunkt Draft. Text-zu-Video, Bild-zu-Video und Audio-zu-Video verwenden die bestehende Video-Timeline und verlangen fertige, decodierbare Medienbytes. Ohne sicheren Provider bleibt die Generierung deaktiviert; die Media-Studio-CI auf dem PR-Head war bei der letzten Abfrage noch in Arbeit. Kein Provider wurde produktiv verbunden, kein API-Schlüssel gespeichert und keine Referenzdatei übertragen.

**Verbindliche Architekturregel:** Ein HalDo, eine Window-/Experience-Engine, ein App-Menü pro Fenster, eine PersonalPhotoLibrary und eine gemeinsame Live-Production-World. Lokale Musikskizze, KI-Lyrics, KI-Song-Audio, KI-Video, TTS und KI-Gesang bleiben getrennte Fähigkeiten. Ein Testadapter oder eine sichtbare Auswahl ist kein Nachweis für einen produktiven Modellanbieter. Für echte KI-Produktion fehlen weiterhin Authentifizierung/CSRF, Mandanten- und Quota-Prüfung, persistente Jobverwaltung, private Medienablage, serverseitige Provider-Secrets, kontrollierter Ergebnisdownload und echte End-to-End-Abnahme.

Details und Nachweise: [Experience-System](./docs/HALDO_EXPERIENCE_SYSTEM.md), [Welcome-/Identity-Masterplan](./docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md), [Musikstudio-Masterplan](./docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md), [Musik-KI-Adaptervertrag](./docs/HALDO_MUSIC_AI_ADAPTER.md) und [Media-AI-Providerarchitektur](./docs/HALDO_MEDIA_AI_PROVIDER_ARCHITECTURE.md).

---

## 1. Verbindliche Arbeitsregeln

1. Immer im bestehenden Repository `haldoaios-Official/HalDo` und grundsätzlich auf `main` weiterarbeiten.
2. Die vorhandene vollständige `index.html` ist die zentrale Hauptdatei. Sie darf nicht durch ein neues Demo-Projekt, eine alte ZIP oder einen Parallelbau ersetzt werden.
3. Vor jeder Änderung den aktuellen Branch, Commit, Datei-SHA, App-Registry, Dateibaum und betroffene Module erneut aus GitHub lesen.
4. Bestehende Apps, Funktionen, IDs, Daten, Bilder, Styles und Integrationen erhalten. Vorhandene Funktionen nicht blind duplizieren.
5. Für jeden regulären App-Release werden zwei neue, eigenständige und sinnvoll vollständige HalDo-Apps gebaut. Beide müssen im Manifest/Registry, Launcher/AppStore und Start-/Fenstersystem korrekt integriert sein.
6. Reine System-, Wartungs-, Branding- oder Fehlerbehebungs-Releases zählen nicht als App-Paar und dürfen zusätzlich erfolgen.
7. Keine App nur als Namen, Attrappe oder leeren Bildschirm veröffentlichen. Funktionen, Zustände, Speicherung, Fehlerfälle und mobile Darstellung prüfen.
8. Nach jedem GitHub-Write die geänderten Dateien erneut von GitHub abrufen und Commit-SHA/Datei-SHA kontrollieren.
9. GitHub Actions und Pages-Deployment separat prüfen. Nur bei erfolgreichem Workflow als veröffentlicht bezeichnen.
10. In der Übergabe immer Version, Commit-Link, vollständigen Raw-Link der `index.html`, geänderte Dateien, Funktionsumfang, Tests und Deploymentstatus nennen.
11. Vor einer Änderung eine sichere Basis behalten; niemals einen alten Backup-Stand über die aktuelle Hauptdatei schreiben.
12. Keine geheimen Schlüssel, Passwörter oder privaten API-Tokens in öffentliche Dateien committen. Externe KI-Dienste nur mit sicherer Backend-/Proxy-Architektur oder vom Nutzer selbst konfigurierten Schlüsseln anbinden.

## 2. Produktidentität und Willkommenserlebnis

### HalDo-Markenidentität
- Vollständiger Produktname: **HalDo AI OS Pro Max**.
- Entwickler-/Markenhinweis: **Präsentiert von Halil Donma · HalDo**.
- Das originale Repository-Bild **`logo.png` ist Eigentum/Markenbild des Projekts und muss erhalten bleiben**.
- `logo.png` bei passenden Stellen als echtes HalDo-Profil-/Markenbild einbinden. Nicht durch ein fremdes Gesicht, ein generisches KI-Porträt oder ein neu generiertes Logo ersetzen.
- Das Engel-/Sonnen-/Milchstraßenmotiv ist eine zusätzliche visuelle Inszenierung. Es ersetzt das Original-Logo nicht.

### Gewünschter lebendiger Empfang
- Kosmischer Hintergrund mit Milchstraße, Sternen, leuchtender goldener Sonne und volumetrischem Licht.
- Ein schöner Engel mit Flügeln; Flügel öffnen sich sichtbar und fließend. Sanfte Schwebe-/Atembewegung, Lichtstrahlen, Sternenstaub und dezente Partikel.
- Goldene, elegante, gut lesbare Willkommensschrift mit ruhiger Einblendung.
- Originales `logo.png` sichtbar als HalDo-Markenbild integrieren.
- Begrüßung nennt immer die richtige Identität, z. B. „Willkommen bei HalDo Fahrschule“ oder „Willkommen bei HalDo Arztbuch“.
- Schaltfläche „Jetzt öffnen“ startet erst danach die jeweilige App. Begrüßung darf nicht das eigentliche App-Fenster blockieren.
- Systemstart und App-Start unterscheiden: ein besonderer OS-Empfang und ein individueller App-Empfang.
- Animationen performant und mobilfreundlich; `prefers-reduced-motion`, Lade-Fallback und Fehlerbehandlung beachten.
- Engelmotiv und Original-Logo nicht verwechseln: das Engelmotiv ist Artwork, `logo.png` bleibt das Original.

### Bereits im Repository gefundene Empfangs-/Identitätsbausteine
- `index.html`: v161 Universal Welcome Experience, App-spezifische Begrüßung, Launch-Wrapper, Sprachbefehl und animierte SVG-Flügel laut Quelltext.
- `js/haldo-living-identity.js`: Living Identity Engine mit Avatar-, Logo-, Emotions- und Animations-Einstellungen; Standard-Logo-Pfad `logo.png`.
- `js/haldo-identity-bridge.js`: verbindet Identitätszustände und Ereignisse.
- `splash.js`: separater Splash-Ansatz mit Pfau, Sonne, Flügelanimation und Begrüßung. Vor einer Aktivierung erst prüfen, ob er geladen wird und wie er sich mit v161 überschneidet. Keine doppelten Splash-Screens erzeugen.
- `theme.js`: Theme-Engine und App-Themes vorhanden; tatsächliche App-Abdeckung prüfen.

## 3. UI-/UX-Standard für alle HalDo-Apps

- Jede App bekommt ihren vollständigen eigenen Namen, Icon, Kurzbeschreibung, Akzentfarbe und passenden Begrüßungstext.
- Moderne, responsive Oberfläche: hochwertige Glass-/Card-Layouts, klare Typografie, konsistente Abstände, gute Kontraste und mobile Touch-Ziele.
- Unterschiedliche Kartenarten passend zur Aufgabe: Dashboard-Karten, Listen, Tabellen, Timeline, Kanban, Chatblasen, Medienkarten, Formulare, Diagramme, Detailansichten und Seitenleisten.
- Chat-Oberflächen nicht überall identisch kopieren: Layout und Werkzeuge sollen zur jeweiligen App passen.
- Einheitliche Grundkomponenten und Fensterbedienung, aber eigene visuelle Persönlichkeit je App.
- Einheitliche HalDo-AI-/Voice-Integration, wenn fachlich sinnvoll: Zuhören, Vorlesen, Sprachbefehle, Hilfe und App-Kontext. KI muss transparent als KI bezeichnet werden.
- Persistenz mit nachvollziehbaren Speicherregeln, Export/Import und Backup-Kompatibilität.
- Barrierefreiheit, Tastaturbedienung, reduzierte Animation, responsive Ansichten und verständliche Fehlermeldungen.
- Medizinische, finanzielle und sicherheitsrelevante Funktionen müssen Grenzen klar darstellen; keine erfundenen Diagnosen, Rechts- oder Finanzgarantien.

## 4. Bestandsaufnahme — bekannte Dateien und App-Familien

Die folgenden Einträge sind aus dem aktuellen Repository-Dateibaum und den zuletzt geprüften Manifest-/Registry-Dateien abgeleitet. **Eine vorhandene JS-Datei ist noch kein Beweis für eine fertige, im Launcher erreichbare App.** Vor jedem Release Registry, Launcher, Runtime und Funktionsumfang kontrollieren.

### System, Plattform und Verwaltung
- `index.html`, `README.md`, `apps.js`, `registry.js`, `app-manager.js`, `appstore.js`, `appstore-erweitert.js`
- `boot.js`, `init.js`, `kernel.js`, `runtime.js`, `shell.js`, `desktop.js`, `window-manager.js`, `router.js`, `menu-system.js`
- `settings.js`, `theme.js`, `display.js`, `diagnostics.js`, `system-center.js`, `update.js`, `recovery.js`, `security.js`, `storage.js`, `notifications.js`, `analytics.js`

### KI, Chat, Identität und Sprache
- `ai.js`, `ai-core.js`, `ai-engine.js`, `haldo-ai.js`, `haldo-ai-chat.js`, `chat.js`, `prompt.js`, `memory.js`, `avatar.js`, `voice.js`, `language.js`, `i18n.js`, `uebersetzer.js`, `sprachen.js`, `vokabeln.js`, `woerterbuch.js`, `voice-kurdisch.js`
- `js/haldo-living-identity.js`, `js/haldo-identity-bridge.js`, `js/haldo-human-3d-engine.js`

### Kommunikation und persönliche Organisation
- `email.js`, `posteingang.js`, `phone.js`, `videocall.js`, `comm.js`, `kontakte.js`, `aufnahme.js`, `voicememos.js`
- `tasks.js`, `todo.js`, `notes.js`, `sticky-notes.js`, `kalender.js`, `gewohnheiten.js`, `projekte.js`, `produktiv.js`, `pomodoro.js`, `arbeitszeit.js`, `statistik.js`

### Gesundheit, Medizin und Pflege
- arztbuch.js, gesundheit.js, labor.js, fitness.js, bmi.js, atem.js, schlaf.js, wasser.js, stimmung.js, notfall.js, spiegel.js, models/base-bones.js, models/extended-bones.js, models/ und js/haldo-human-3d-engine.js
- Fachliche Vollständigkeit, Datenschutz, sichere Speicherung und medizinische Grenzen müssen gesondert geprüft werden.

### Alltag, Finanzen, Mobilität und Zuhause
- `fahrschule.js`, `blitzer.js`, `navigation.js* `, `verkehr.js`, `auto.js`, `reisen.js`, `welt.js`, `wetter.js`, `weltuhr.js`
- `finanzen.js`, `kredit.js`, `einkauf.js`, `rezept.js`, `kueche.js`, `zuhause.js`, `geraete-info.js`, `netzwerk-info.js`, `passwort.js`

### Medien, Kreativität, Wissen und Werkzeuge
- `musik.js`, `haldo-audio.js`, `video.js`, `medien.js`, `kamera.js`, `photos.js`, `bild.js`, `kreativ.js`, `spiele.js`, `games.js`
- `wissen.js`, `wissenschaftlich.js`, `periodensystem.js`, `mathe.js`, `lerne.js`, `lernen.js`, `flashcards.js`, `leseliste.js`, `ezidi.js`
- `rechner.js`, `umrechner.js`, `datum-rechner.js`, `waehrung.js`, `qr.js`, `barcode.js`, `lupe.js`, `taschenlampe.js`, `timer.js`, `random.js`, `text-analyse.js`, `filemanager.js`

`navigation.js` ist hier als mögliche Modulbezeichnung notiert, nicht als bestätigter Dateifund. Den tatsächlichen Bestand immer über den aktuellen Git-Baum verifizieren.

## 5. Bisherige Releases — bestätigte Historie

| Version | Inhalt |
|---|---|
| v153 | gemeinsame Hauptdatei-/Arbeitsbasis |
| v154 | HalDo Fahrschule Pro + HalDo Arztbuch Pro |
| v155 | HalDo Aufgaben Pro + HalDo Kalender Pro |
| v156 | HalDo Kontakte Pro + HalDo Dokumente Pro |
| v157 | HalDo Update Center + HalDo Backup & Recovery |
| v158 | Sprach-/Stimmenstudio und Mehrsprachigkeit |
| v159 | gemeinsamer HalDo AI Voice Core Pro |
| v160 | System Diagnostics und Versions-/Metadatenabgleich |
| v161 | universeller goldener Galaxie-Willkommensauftritt und App-Branding |
| v162 | Living Identity + Identity Bridge eingebunden |
| v163 | Lebendiger kosmischer Welcome-Auftritt: goldene Sonne, Lichtkranz, Partikel, Flügelbewegung und App-spezifische Identität |
| v164 | Originales `logo.png` als lebendiges goldenes Engel-Emblem mit Lichtkranz, Glanzreflexen, Sternen und subtiler Flügelbewegung |
| v165 | Drei neue A–Z-Apps: HalDo Bibliothek Pro, HalDo Inventar Pro und HalDo Mindmap Pro; lokale Speicherung, Suche, Status-/Bestandsverwaltung und JSON-Export |

### Zuletzt bestätigter GitHub-Stand
- v163 Hauptdatei-Commit: `d678bede14e9990f6ea17d75ffc5ddef2eff8cbe` (Titel/BUILD auf v163, Motion-Modul eingebunden).
- v163 Motion-Modul-Commit: `ddaaa184f88422d21e5c4b64a508021a089c60f3`; anschließende Cleanup-Verbesserung: `7f297f965a0f8bfa9d036db1d3a87bfef089c513`.
- Projektgedächtnis: `HALDO_MASTERPLAN.md`; README-Verweis-Commit: `5ea20ef140be8167afc309a54888d5f86353c60b`.
- Hauptdatei zuletzt geprüft: `index.html` v163; 925.755 Zeichen; 13.158 Zeilen beim Audit am 24.11.2026.
- Der v163 Deployment-Workflow war bei der letzten Abfrage noch in Bearbeitung; erst nach erfolgreichem Abschluss als veröffentlicht bezeichnen.
- Diese Angaben sind ein Audit-Snapshot und müssen vor jeder späteren Änderung erneut live geprüft werden.

## 6. A–Z Zielkatalog — geplante HalDo-App-Landschaft

Dies ist der langfristige Produktkatalog. Er ist absichtlich breiter als der aktuelle Codebestand. Ein Eintrag wird erst dann als **fertig** markiert, wenn Code, Registry, Launcher, Persistenz, Tests und Dokumentation geprüft wurden.

- **A — Alltag & Administration:** HalDo Alltag, Adressbuch/Kontakte, Arztbuch, Aufgaben, Audioaufnahme, Auto, Anatomie 3D Pro.
- **B — Bildung & Beruf:** HalDo Bildung, Bibliothek, Bewerbungen, Beruf & Karriere, Buchhaltung, Budget, Büro.
- **C — Creator & Kommunikation:** HalDo Chat, Community, Creator Studio, Cyborg, Clips/Video, Cloud-Dateien.
- **D — Dokumente & Daten:** HalDo Dokumente, Datenbank-Verwaltung, Datenanalyse, Diktat, Druck-/PDF-Center.
- **E — Energie & Ernährung:** HalDo Energie, Ernährung, Einkauf, Erinnerungen, E-Mail, Eltern-/Familienorganisation.
- **F — Fahrschule & Finanzen:** HalDo Fahrschule, Fahrtenbuch, Finanzen, Fitness, Foto-/Medienstudio.
- **G — Gesundheit & Geräte:** HalDo Gesundheit, Geräte-Center, Gewohnheiten, Gruppen, Gebäude-/Smart-Home-Steuerung.
- **H — Home & Haushalt:** HalDo Home, Haushalt, Hotspot-/Netzwerk-Center, Hilfe-Center, Human 3D.
- **I — Identität & Information:** HalDo Identity, Informations-Center, Inventar, Ideen-/Notizbuch.
- **J — Journal & Jobs:** HalDo Journal, Job-Center, Jahresplanung.
- **K — Kalender & Kommunikation:** HalDo Kalender, Kontakte, KI-Chat, KI-Lerncoach, Küche, Kreativstudio.
- **L — Lernen & Labor:** HalDo Lernen, Laborwerte, Laborbuch, Lebenslauf, Leseassistent, Lagerverwaltung.
- **M — Medizin & Medien:** HalDo Medizin, Medikamente/Medikamentenplan, Musikstudio, Mediencenter, Mindmap.
- **N — Notizen & Navigation:** HalDo Notizen, Navigation, Netzwerk, Nachrichten, Notfall-Center.
- **O — Organisation & Office:** HalDo Organizer, Office, Online-Speicher, OCR/Dokumentenscan.
- **P — Pflege & Projekte:** HalDo Pflege, Pflegedokumentation, Patientenverwaltung, Projekte, Passwortmanager, Präsentationen.
- **Q — Qualität & QR:** HalDo Qualitätsmanagement, QR-/Barcode-Center, Quiz.
- **R — Reisen & Rezepte:** HalDo Reisen, Rezepte, Ressourcenplanung, Recovery, Rechnungen.
- **S — Sicherheit & System:** HalDo Sicherheit, System-Center, Smart Home, Schlaf, Sprache/Stimmenstudio, Statistik.
- **T — Termine & Training:** HalDo Termine, Training, Timer, Textstudio, Übersetzung.
- **U — Umwelt & Universität:** HalDo Umwelt, Universität, Umrechner, Update Center, Unternehmensverwaltung.
- **V — Video & Verkehr:** HalDo Video Studio, Videoanrufe, Verkehr, Vokabeltrainer, Verträge.
- **W — Wissen & Wissenschaft:** HalDo Wissen, Wissenschaft, Welt, Wetter, Wörterbuch, Workflow.
- **X — X-Lab & Experimente:** HalDo X-Lab, experimentelle KI-/XR-/3D-Werkzeuge.
- **Y — Your Life:** HalDo Your Life, persönliche Lebensplanung, Ziele, Gewohnheiten.
- **Z — Zuhause & Zeit:** HalDo Zuhause, Zeit-/Weltuhr, Zeiterfassung, zentrale Geräte-Steuerung.

### Medizin-/Pflege-Fachkatalog als eigener Ausbaupfad
- Krankheiten und Symptome A–Z; Notfälle und Warnzeichen.
- Medikamente A–Z, Wirkstoff-/Präparat-Information, Interaktionen nur mit geprüften Datenquellen.
- Laborwerte A–Z mit Einheiten, Referenzbereichen, Alter-/Geschlechts-/Labor-Kontext und verständlicher Erklärung.
- Anatomie 3D Pro: Organe, Knochen, Muskeln, Gefäße, Nerven und Körpersysteme.
- Patientenaufnahme, Anamnese, Patientenverträge und Einwilligungen, Termin- und Behandlungsdokumentation.
- Pflegeplanung, Pflegeberichte, Betreuung, Vitalwerte, Übergabe, Medikamentenplan und Medikationsdokumentation.
- Datenschutz, Rollen/Rechte, Audit-Protokolle, Verschlüsselung, Export und sichere Backups.
- Keine erfundenen medizinischen Daten oder Dosierungen. Fachinhalte benötigen verlässliche Quellen und professionelle Prüfung.

## 7. Release v165 — drei neue A–Z-Apps

- **HalDo Bibliothek Pro (B):** Bücher/Medien erfassen, Autor und Kategorie pflegen, Lesestatus verwalten, suchen und JSON exportieren.
- **HalDo Inventar Pro (I):** Artikel, Kategorie, Standort, Menge und Mindestbestand erfassen; Bestände erhöhen/verringern, Warnstatus erkennen, suchen und JSON exportieren.
- **HalDo Mindmap Pro (M):** Gedanken/Knoten mit Thema, Details und Status erfassen, filtern, Status fortschreiben und JSON exportieren. Diese erste Version ist eine strukturierte Knotenverwaltung; grafische Verbindungslinien und Drag-and-drop sind ausdrücklich noch nicht enthalten.
- Alle drei Apps verwenden das bestehende HalDo-Fenstersystem und `HalDo.Store`; ihre IDs werden als Featured-Apps sowie in den A–Z-Kategorien B, I und M ergänzt.
- Lokale Browser-Speicherung bedeutet keine automatische Cloud-Synchronisierung. Export regelmäßig sichern.

## 8. Prioritäten für die nächsten Entwicklungsschritte

1. **v163 — Masterplan und Bestandsinventar:** dieses Dokument im Repository verankern, README verlinken, App-Registry und Modulstatus künftig nachvollziehbar pflegen.
2. **v164 — Living Golden Angel Emblem:** das originale `logo.png` im vorhandenen Welcome als golden leuchtendes, schwebendes Engel-Emblem mit Glanzreflexen, Lichtkranz, Sternpunkten und sanft bewegten SVG-Flügeln darstellen; Originalbild nicht ersetzen.
3. **Welcome/Identity-Audit:** v161-Begrüßung, `splash.js`, `logo.png`, Living Identity und Identity Bridge auf doppelte Startsequenzen, tatsächliche Einbindung und App-Startverhalten prüfen.
4. **App-Designsystem:** gemeinsame hochwertige Komponenten für Karten, Chat, Tabellen, Formulare, Seitenleisten und Fenster; pro App eigener Akzent und Begrüßung.
5. **App-Inventar vervollständigen:** jede App mit ID, Anzeigename, Kategorie, Entry-Datei, Launcher-Ziel, Status (fertig/in Arbeit/geplant), Funktionen, Speicher und Tests dokumentieren.
6. **Nächster regulärer App-Release:** erst nach dem Inventar zwei noch nicht vorhandene Apps auswählen und vollständig integrieren.

## 9. Release-Checkliste

- [ ] Aktuellen `main`-Commit und Datei-SHAs frisch abgerufen.
- [ ] Bestehende App-IDs und Module geprüft; keine Duplikate.
- [ ] Neue App(s) vollständig implementiert und im Manifest/Registry.
- [ ] Launcher, AppStore, Router und Fenster-Manager getestet.
- [ ] App-spezifischer Welcome-Text und Markenbild korrekt.
- [ ] `logo.png` unverändert erhalten und korrekt eingebunden.
- [ ] Responsive Desktop-/Tablet-/Mobilansicht geprüft.
- [ ] Speicherung, Export/Import und Fehlerfälle geprüft.
- [ ] JavaScript-/HTML-Syntaxprüfung durchgeführt.
- [ ] GitHub-Dateien nach Commit erneut abgerufen und Inhalt verifiziert.
- [ ] GitHub Actions und Pages-Deployment erfolgreich.
- [ ] Dieses Dokument und README aktualisiert.
- [ ] Übergabe mit Commit, Raw-Link, Änderungen und ehrlichem Teststatus erstellt.

---

**Arbeitsregel:** Bei jeder neuen Sitzung zuerst dieses Dokument und den aktuellen GitHub-Stand lesen. Keine alten Versionsstände als aktuelle Basis behandeln. Keine Veröffentlichung als erfolgreich bezeichnen, bevor GitHub Actions dies bestätigt.


# Verbindliche korrigierte Master-Spezifikation (Nutzerstand 24.11.2026)

Dieser Abschnitt ergänzt die bisherige Release-Historie und ist ab diesem Stand die maßgebliche Produkt- und Architekturplanung. Er ersetzt keine Prüfung des tatsächlich implementierten Codes. **Planung, Codebestand, technische Abhängigkeiten und getesteter Live-Status sind getrennt auszuweisen.**

## 1. Projektziel und Wahrheitsregeln

HalDo AI OS Pro Max ist eine responsive Browser-/PWA-Plattform für iPhone, iPad, Laptop und weitere Geräte. Die Zielshell bleibt `index.html`; eigenständige App-Logik gehört bevorzugt in eigenständige Module. Vor Änderungen sind IDs, Assets, Pfade, Abhängigkeiten, Script-Versionen und bestehende Funktionen zu inventarisieren. Nichts blind löschen oder überschreiben. Eine Funktion gilt erst nach tatsächlichem Code- und Geräte-/Browser-Test als fertig. Browser-/OS-Grenzen und fehlende Backend-Dienste müssen sichtbar ausgewiesen werden.

Die Oberfläche folgt dem holografischen HalDo-Design (Cyan `#00e5ff`, Blau `#4da8ff`, Purple `#b478ff`; Cyborg Pink/Violett; Glassmorphism, goldener Außen- und blauer Innenrahmen, Touch-/Safe-Area-Unterstützung). Vorhandenes `logo.png` bleibt erhalten. Top-Bar, Sidebar, Desktop-Fenster, Bottom-Bar [Chat]/[AI]/[CYBORG], App-Begrüßung und konfigurierbare Themes sind Teil des Zielbilds. Z-Index-Zielordnung: Fenster 200/250, Floating Panels 900, Toasts 1000, Modals 1100, Alerts 1200, Fenster-Aktionsbuttons 999999. Alte Störer-Selektoren nur nach Abhängigkeitsprüfung ändern.

## 2. Core-Architektur

Einheitliche Dienste: Boot/Version, App-Registry und Router, App-Lifecycle, Window Manager, Event Bus, Storage mit Namespaces/Migration/Export/Import/Backup, Settings, Localization/RTL, Permissions/Capabilities, Fehlerdiagnose, Offline/PWA und Update/Rollback. App-IDs müssen stabil und dedupliziert sein. Jede App braucht UI, Logik, State, Validierung, Fehler-/Leerzustände, Speicherverhalten, Touch-/Tastaturbedienung und Hilfe. API-Schlüssel und Provider-Geheimnisse gehören niemals in öffentliches Frontend-JavaScript oder `localStorage`.

Ziel-Globals und Funktionsverträge aus der Nutzerspezifikation (u. a. Memory, Journal, Goals, Habits, Tasks, Reminders, Calendar, Weather, Contacts, Notes, Finance, Music, Calculator, Recipes, Shopping, Timer, Translator, Workout, Utilities, QR, Random, Password, Analyzer, Date, Clipboard, Sleep, Mood, Bookmarks, Reading, Vocabulary, Flashcards, Periodic Table, Math, Statistics, Geo, Êzîdî und UI118) sind bei der Bestandsaufnahme gegen vorhandene APIs abzugleichen. Keine parallelen doppelten Services erzeugen.

## 3. 26 Kategorien – Sollumfang 375

| Code | Kategorie | Soll |
|---|---|---:|
| A | HalDo AI & Assistant Pro | 17 |
| B | HalDo Bildung Pro | 39 |
| C | HalDo Fahrschule Pro | 22 |
| D | HalDo Gesundheit Pro | 24 |
| E | HalDo Arbeit Pro | 18 |
| F | HalDo Finanzen Pro | 13 |
| G | HalDo Zuhause & Familie Pro | 13 |
| H | HalDo World Pro | 14 |
| I | HalDo Wissen Pro | 17 |
| J | HalDo Kultur & Religion Pro | 9 |
| K | HalDo Keyboard Pro | 11 |
| L | HalDo Lernen Pro | 11 |
| M | HalDo Medien Pro | 12 |
| N | HalDo Notizen Pro | 11 |
| O | HalDo Online Pro | 9 |
| P | HalDo Kreativität Pro | 11 |
| Q | HalDo Wissenschaft Pro | 11 |
| R | HalDo Sicherheit Pro | 10 |
| S | HalDo System Pro | 20 |
| T | HalDo Travel Pro | 14 |
| U | HalDo Universität Pro | 18 |
| V | HalDo Voice Pro | 9 |
| W | HalDo Windows Pro | 8 |
| X | HalDo Explorer Pro | 7 |
| Y | HalDo Your Life Pro | 12 |
| Z | HalDo Entwickler Pro | 15 |
| | **Gesamt** | **375** |

375 ist das Registry-/Planungsziel, kein Beleg für 375 fertige Apps. Unbenannte Plätze bleiben „Name/Funktion zu spezifizieren“. Die Kernliste hat eine Zählungsinkonsistenz (71 angekündigt, Einträge bis 75); Namen/IDs müssen dedupliziert werden. Tasks/ToDo, Statistics/Statistics 2, Utilities/QR sowie Avatar/Living Avatar sind fachlich abzugrenzen oder zusammenzuführen. Navigation und Connectivity sind als App/Systemdienst/Systemfähigkeit einzuordnen.

## 4. Explizite Kern-Apps

Die 75 Einträge der Nutzerspezifikation sind die Ausgangsliste für die Registry-Inventur: App-Registry, AI Memory, Journal, Goals, Habits, Tasks, Reminders, Dashboard, Avatar, Calendar, Fahrschule, Traffic/Fahrzeug-Modus, Weather LIVE, Contacts, Notes, Finance, Music Player, Calculator, Recipes, Shopping List, Timer, Translator, Workout, Utilities, QR Generator, Random, Password, Text Analyzer, Date Calculator, Clipboard, ToDo, Pomodoro, Water Tracker, Breathing, Statistics, Scientific Calc, Unit Converter, Currency Live, Health Calculator, Emergency Info, World Clock, Voice Memos, Camera, File Manager, Habit Heatmap, Sticky Notes, QR Sticker, Network Info, Device Info, Loan Calculator, Science Lab, Sleep Tracker, Mood Tracker, Bookmarks, Reading List, Vocabulary, Flashcards, Periodic Table, Math Solver, Statistics 2, Geo Quiz, Êzîdî Wissen, Recipe Scaler, UI-Revolution, UI-Reset, Holo UI, Musik Studio, Video Studio, API Key, Einstellungen, Arztbuch sowie E-Mail, Chat, Video Calls und Phone. Diese Liste ist nicht gleichbedeutend mit abgeschlossener Implementierung. Navigation Pro, WLAN/Bluetooth/Hotspot Center, Living AI Avatar und Cosmic World sind zusätzlich gewünschte Systemmodule/-fähigkeiten.

## 5. Einstellungen Pro – 26 Bereiche

Account & Profil; Benachrichtigungen; CYBORG & KI-Design; Display & Anzeige; Energie & Akku; Farbsystem & Themes; Geräte & Hardware; Hintergrund & Kosmos; Info & Über; Journal & persönliche Daten; KI & Assistant; Lautstärke & Töne; Mitteilungen & Datenschutz; Netzwerk & Internet; Online & Cloud; Passwörter & Sicherheit; Qualität & Leistung; Region & Sprache; Speicher & Daten; Tastatur & Eingabe; Updates & Software; Verbindung & Schnittstellen; Weltraum & Kosmos-Details; X-Faktor/Erweiterte Einstellungen; Your Life; Zeit & Datum. Jede Option erhält einen ehrlichen Funktionsstatus: aktiv, Browser-/Hardware-eingeschränkt, Backend/Native-App erforderlich oder nicht implementiert. Eine Website darf keine systemweiten Fähigkeiten vortäuschen.

## 6. Großsysteme und besondere Anforderungen

- **Fahrschule Pro Max:** Klassen AM, A1, A2, A, B, B96, BE, C1, C1E, C, CE, D1, D1E, D, DE, L, T; Sitzungsgrößen 15/20/30/45/50/60/90/120; Lern-, Themen-, Fehler-, Wiederholungs- und Prüfungsmodus, Feedback/Erklärungen, Statistik, Sprache/Voice. Amtliche/lizenzierte Fragen und Medien nur mit geklärten Rechten.
- **Arztbuch Pro:** medizinisches Dashboard, Krankheiten, Medikamente, Labor, Patientendokumentation/-verträge, Pflege, Notfall, IoT und 3D-Anatomie. Keine Diagnose-/Therapieentscheidung vortäuschen; klinische Daten nur mit geeigneter Zugriffskontrolle, Einwilligung und sicherem Backend. 3D-Viewer muss im Arztbuchfenster mounten, vorhandene GLB-Assets katalogisieren, Three.js-Versionen vereinheitlichen, Resize/Timeout/Fehler/Dispose korrekt behandeln. Details siehe `docs/ARZTBUCH_MASTERKATALOG_A-Z.md` und `database/arztbuch-schema-v1.sql`.
- **Êzîdî Wissen Pro:** eigenständige, quellengeprüfte Plattform für Êzîdî-Kultur, Religion, Geschichte, Orte, Traditionen und Sprachmaterial. Keine fremden Glaubensinhalte als Bestandteil der Glaubensdarstellung; Unsicherheiten/Quellen sichtbar.
- **Living HalDo AI/Jarvis/Cyborg:** eine gemeinsame Avatar-/Assistentenplattform mit Zuständen idle/listening/thinking/speaking/answering/error, kontrollierbarer Mimik/Gesten, TTS/STT soweit unterstützt, echter audio-gebundener Lip-Sync, Einwilligungs-Gedächtnis und bestätigungspflichtigen sensiblen Systemaktionen.
- **Cosmic World:** Sonne, die zwölf vom Nutzer benannten Himmelskörper (Merkur, Venus, Erde, Mars, Jupiter, Saturn, Uranus, Neptun, Pluto, Xena, Sedna, Eris), Erde/Mond, Sterne/Nebel/Sternschnuppen und konfigurierbare Performance.
- **Navigation Pro:** Karten-/Routenprovider, Orts-/Namenssuche, Standort nur nach Zustimmung, verifizierte Daten.
- **WLAN/Bluetooth/Hotspot Center:** Diagnose und unterstützte Browser-APIs; systemweite Funksteuerung benötigt native Companion-App/OS-Integration.

## 7. Kommunikation – vier eigenständige Apps

Die am 24.11.2026 ergänzte Communication Suite besteht aus **HalDo E-Mail Pro**, **HalDo Chat Pro**, **HalDo Video Calls Pro** und **HalDo Phone Pro**. Sie teilen Identität, Kontakte, Benachrichtigungen, Berechtigungen und Upload-Dienste, bleiben aber eigenständige Registry-Apps. HalDo-AI-Unterhaltungen bleiben ein separater Datenraum. Zuordnung: O (E-Mail/Chat), V (Video Calls/Phone); keine Erhöhung der 375 Sollplätze ohne deduplizierte Registry-Prüfung.

### E-Mail Pro
Mehrkontenclient, gemeinsamer Posteingang, Gmail/Outlook/Yahoo/iCloud und weitere Provider nur über tatsächlich unterstützte OAuth-/IMAP-/SMTP-Verbindungen; Ordner/Labels, Suche/Filter, Compose/Reply/Forward, CC/BCC, Anhänge, Signaturen, Vorlagen, Entwürfe, geplantes Senden, Offline-Entwürfe und Benachrichtigungen. `Halil@haldo.ai` ist Wunschadresse, nicht aktiv bis Domain, MX, SPF, DKIM, DMARC, Mailserver und Postfachzustellung eingerichtet/getestet sind. Keine Zugangsdaten/Tokens im Frontend oder localStorage.

### Chat Pro
Einzel-/Gruppen-/Team-Chats und Kanäle, Nachrichtenstatus, Antworten/Reaktionen/Bearbeiten/Löschen, Dateien/Bilder/Sprachnachrichten, Suche/Archiv, Blockieren/Melden, Push und Gerätesynchronisierung. E2EE erst nach geprüftem Protokoll und Schlüsselmanagement behaupten. Keine automatische AI-Einsicht in private Kommunikation.

### Video Calls Pro
1:1/Gruppen-Meetings, Räume/Links, Geräteprüfung, Kamera/Mikrofon, Galerie/Sprecher, Bildschirmfreigabe, Chat, Reaktionen/Handheben, Warteraum/Hostrechte, Untertitel/Übersetzung mit Einwilligung. Erfordert HTTPS, WebRTC, Signalisierungsserver und STUN/TURN. Aufzeichnung standardmäßig aus und nur mit ausdrücklicher Zustimmung aller Beteiligten.

### Phone Pro
Wählfeld, Kontakte/Favoriten/Anrufliste, HalDo-zu-HalDo-VoIP und externe PSTN-Telefonie nur über Provider/SIP-Gateway, Backend-Tokens und regulatorische Prüfung. Providerfunktionen wie Mailbox/Weiterleitung nur ausweisen, wenn unterstützt. `tel:` ist kein integriertes VoIP. Notruffähigkeit niemals ohne zugelassenen und getesteten Prozess behaupten; mobile Hintergrundtelefonie kann native Companion-App erfordern.

### Gemeinsame Kommunikationsdienste
Ziel-APIs: `HalDo.Email.accounts/connectAccount/createMailbox/send/draft/search/sync`; `HalDo.Chat.conversations/sendMessage/editMessage/deleteMessage/search/openConversation`; `HalDo.VideoCalls.createRoom/join/leave/mute/toggleCamera/shareScreen`; `HalDo.Phone.dial/answer/decline/hangup/hold/mute/history`. Jede Funktion zeigt ehrlichen Status (bereit, Provider verbinden, Backend fehlt, Browser nicht unterstützt, Berechtigung erforderlich, Fehler). AI-Zugriff nur nach expliziter kontextbezogener Freigabe.

## 8. Sprachen, Warnungen und Qualität

Lokalisierung zentral über Übersetzungsschlüssel, Fallback, RTL, Zahlen-/Datum-/Währungs-/Einheitenformat. Gewünschte Sprachen u. a. Deutsch, Englisch, Kurmanji, Sorani, Gorani, Türkisch, Arabisch, Persisch, Hebräisch, Russisch, Französisch, Spanisch, Italienisch, Chinesisch, Japanisch, Usbekisch und Latein; Êzîdî ist keine pauschale Sprachcode-Bezeichnung. Übersetzungsqualität kennzeichnen. Warnungen müssen Quelle, Aktualität und Unsicherheit zeigen.

## 9. Abnahmekriterien je App

1. Stabile deduplizierte Registry-ID, Name, Icon, Kategorie, Version, Beschreibung.
2. HalDo-Willkommen und responsives Layout.
3. Echte UI und Kernlogik; keine Scheinbuttons.
4. State/Speicherung über Schließen und Wiederöffnen.
5. Validierung, Bearbeiten, Löschen, Suche/Filter soweit passend.
6. Lade-, Leer-, Erfolgs- und Fehlerzustände.
7. Window Manager, Fokus/Z-Index, Touch/Tastatur.
8. Localization, Berechtigungen, Datenschutz.
9. AI/Voice nur bei echter Anbindung.
10. Desktop-/Mobile-/Medien-/3D-Tests und Regressionstests.
11. Nach Commit Raw-Datei erneut prüfen und GitHub Actions/Pages abwarten.

## 10. Umsetzungsphasen

0. Bestand/Backup/IDs/Assets/Abhängigkeiten inventarisieren.
1. Core und UI stabilisieren.
2. Arztbuch-3D-Viewer und Three.js-/GLB-Ladepfad reparieren.
3. Living AI/Jarvis/Cyborg.
4. Êzîdî Wissen Pro.
5. Apps A–Z in deduplizierten, testbaren Paketen.
6. Cosmic World, Fahrschule und Navigation.
7. Integration, Regression, Performance, Barrierefreiheit, Mobile/PWA, Backup/Migration und Release.

## 11. Inventarlücken

- 375 Sollplätze, aber nicht alle Namen/Funktionen eindeutig spezifiziert.
- Kernliste als 71 Apps bezeichnet, nummeriert bis 75.
- Tasks/ToDo, Statistics/Statistics 2, Utilities/QR, Avatar/Living Avatar abgrenzen.
- Systemmodule gegenüber Apps klassifizieren.
- Browser-/OS-Funktionen mit Status und echter Capability versehen.
- Kommunikations-IDs und bestehende Module vor Integration deduplizieren.
- `Halil@haldo.ai` bleibt Zieladresse bis erfolgreicher Mailserver-/DNS-/Zustellkonfiguration.

**Verbindlicher Grundsatz:** Diese Spezifikation beschreibt das Soll. Der jeweilige Ist-Stand wird separat anhand der aktuellen Repository-Dateien und realer Tests ausgewiesen.


## HALDO v166 – zusätzliche A–Z-Apps (25.11.2026)

Die folgenden drei Apps wurden als benannte Implementierungen innerhalb der bereits geplanten 375 App-Plätze ergänzt. Die Kategorien-Sollzahlen bleiben unverändert.

- **G – HalDo Haushaltsmanager Pro** (haushalt): lokale Haushaltsaufgaben mit Bereich, Zuständigkeit, Fälligkeitsdatum, Statuswechsel, Löschen und JSON-Export. Familien-/Cloud-Synchronisierung ist noch nicht vorhanden.
- **K – HalDo Keyboard Studio Pro** (keyboard-pro): virtuelles Eingabefeld mit Deutsch, Englisch, Kurmancî und Soranî, Einfügen, Löschen und Kopieren. Es ersetzt ausdrücklich nicht die systemweite iOS-/Android-/Windows-Tastatur.
- **X – HalDo Datei-Konverter Pro** (datei-konverter): lokale Textverarbeitung und Konvertierung TXT/CSV/JSON, Datei-Vorschau und Download. Unterstützt einfache CSV-Tabellen sowie JSON-Arrays von Objekten; PDF-/Office-/Bildkonvertierung ist nicht enthalten.

**Integration:** Die drei Apps werden in der bestehenden HalDo-App-Registry registriert und über H.Master.getCategoryApps() in G, K und X einsortiert. Die bestehende Fensterverwaltung und der lokale HalDo-Store werden weiterverwendet. Keine zusätzliche Kategorie und keine Erhöhung der 375 geplanten Plätze.

**Status:** JavaScript-Syntax des v166-Blocks geprüft. GitHub-Pages-Workflow nach dem korrigierten Commit noch in Ausführung; Veröffentlichung erst nach erfolgreichem Workflow bestätigen.

## Welcome-/Identity-Audit 29.11.2026

Der aktuelle main-Stand wurde direkt geprüft: index.html trägt den Titel **Master Build v166**. Die v161-Welcome-Experience ist tatsächlich eingebunden und enthält bereits logo.png, eine goldene Halo-/Lichtinszenierung, SVG-Flügel, App-spezifische Überschriften, einen expliziten Öffnen-Button sowie prefers-reduced-motion.

### Gefundene Integritätskorrektur
- Der Welcome-Code hatte intern BUILD='164.0.0' fest codiert, obwohl der Seitentitel v166 ausweist.
- Der Welcome-Code schrieb diese Modulversion außerdem in H.Master.version, H.SystemV157.version und H.SystemDiagnostics.version. Das koppelte die Versionsanzeige eines einzelnen UI-Moduls fälschlich an mehrere Core-/Diagnosemodule.
- PR #11 korrigiert dies: Welcome liest die Versionsnummer aus dem Seitentitel, normalisiert ganzzahlige Builds zu x.0.0 und veröffentlicht die eigene Modulversion ausschließlich über H.WelcomeExperience.version.

### Bestehende Gestaltung – präzise Abgrenzung
- logo.png wird im zentralen Welcome-Porträt und in Fensterköpfen referenziert; das Originalbild bleibt unverändert.
- Die Flügel sind derzeit ein SVG-Motiv mit sanfter Gesamtbewegung. Eine anatomisch getrennte Öffnungs-/Schließanimation der Flügel ist noch nicht implementiert.
- Die Sonne ist im vorhandenen Welcome eine CSS-Licht-/Halo-Inszenierung, keine eigenständige animierte Sonnenscheibe.
- App-Begrüßungen werden über Registry-Namen und ID-Heuristiken erzeugt. Fachlich passende, redaktionell definierte Texte und App-Farbprofile sind noch nicht für jede registrierte App einzeln hinterlegt.
- Das globale Chat-/Karten-Styling verbessert die gemeinsame Shell. Es ist noch kein vollständiges, app-spezifisches Komponenten- und Chat-Designsystem für sämtliche Apps.
- Die alte HalDo.Greeting-Fallback-Funktion bleibt im Bestand. Der zentrale H.Launch-Wrapper zeigt die neue Welcome-Experience vor dem vorherigen Launcher; direkte App-Einstiege und Sonderrouten müssen im Browser systematisch gegengetestet werden.

### Nächste Umsetzungsschritte
1. Welcome-Launch-Abdeckung mit echten Launcher-/Sonderrouten testen; keine zweite Splash-Engine aktivieren.
2. Eigenständige Sonnenscheibe und echte, sanfte Flügel-Öffnungsbewegung ergänzen, ohne logo.png zu ersetzen.
3. Zentrales App-Branding-Manifest mit App-ID, offiziellem Namen, Begrüßungstext, Kurzbeschreibung, Akzentfarbe und Kartenprofil einführen.
4. Unterschiedliche Chat-/Kartenkompositionen anhand des App-Zwecks bereitstellen; gemeinsame Accessibility-, Responsive- und Fehlerzustände beibehalten.
5. Das App-Inventar im System Center mit tatsächlichen Entry-Dateien, Launcher-Routen, Speicher, Funktionen und Teststatus abgleichen.

**Status (30.11.2026):** PR #11 wurde am 30.11.2026 in main gemergt. Der Metadaten-/Integritätsfix ist damit Bestandteil der Hauptversion. Eine vollständige visuelle Browserabnahme des Welcome-Auftritts und aller App-Routen bleibt ein eigener, noch offener Schritt; ein erfolgreicher Merge ist kein Pages- oder Geräteabnahmenachweis.


---

## Verifizierter Registry- und Integrationsstand 30.11.2026 – nach PR #27

Geprüfter main-Commit: b505ae264ea1d6d9e79d8b2060403d30b17f66b7.

- In main sind PR #4 (Update Center v166), PR #6 (native Music & Video Studio Pro), PR #11 (Welcome Experience Build-Metadaten), PR #26 (Registry-Audit und reproduzierbarer Prüftest) und PR #27 (System Center Pro) bestätigt gemergt.
- Der Laufzeitbestand nach Laden der Haupt-Shell umfasst 85 eindeutige Registry-Apps: 71 Basis-Einträge, 13 dynamische Ergänzungen aus index.html und den neuen System-Center-Eintrag.
- Die 26 A–Z-Kategorien behalten eine geplante Kapazität von 375 Plätzen. Das Basis-Mapping enthält 140 Platzierungen und 107 unterschiedliche IDs; System Center erweitert es unter S auf 141 Platzierungen und 108 unterschiedliche IDs. 33 Platzierungen sind Wiederholungen, 45 Kategorie-IDs haben noch keinen Registry-Eintrag und 22 Registry-Einträge sind noch keiner A–Z-Kategorie zugeordnet.
- System Center Pro ist in index.html eingebunden, liest die Live-Registry und bietet Übersicht, Apps, A–Z, Funktion & Abhängigkeiten sowie Systemprüfung. Der main-basierte Chromium-Smoke-Test hat alle 8 Prüfpunkte bestanden.
- Die GitHub-Pages-Build- und Deploy-Läufe für diesen main-Commit waren erfolgreich.
- PR #24 bleibt ein separater v183-Arbeitszweig; nur das geprüfte System-Center-Modul wurde über PR #27 auf main portiert. PR #25 (Living Music & Video Studios) bleibt Draft, bis echte Medien-Import-/Exportfälle und offene Provider-/Galerie-Funktionen abgenommen sind.
- Registry-Sichtbarkeit, Launcher und vorhandene open()-Handler sind kein Ersatz für die fachliche Funktionsabnahme jeder einzelnen App.

Der aktualisierte Detailbericht liegt in docs/HALDO_APP_INVENTORY_AUDIT.md. Die reproduzierbaren Registry- und Chromium-Tests liegen in scripts/test-app-inventory-audit.mjs und scripts/test-system-center-main.mjs. Der Workflow .github/workflows/validate-app-inventory-audit.yml prüft die Registry, Syntax und den Start des System Centers. Vor jeder neuen Integration werden der aktuelle main-Commit, die betroffenen Dateien, die Actions-Läufe und das Pages-Deployment erneut kontrolliert.


---

## A–Z-Abdeckung der Live-Registry – Arbeitsstand 01.12.2026

**Integration:** PR #40 wurde am 01.12.2026 in `main` gemergt. Aktueller main-Commit: `928f6a4f772e01adee8e298010fcefcdfb47b426`. Der GitHub-Pages-Build und das Deployment für diesen Commit waren erfolgreich: [Actions #46733493715](https://github.com/haldoaios-Official/HalDo/actions/runs/46733493715).

Die A–Z-Prüfung hat 22 tatsächlich registrierte Apps ohne Kategorie gefunden. Diese wurden funktionsbezogen zugeordnet: B/bibliothek; G/inventar und haushalt; I/analyzer; K/keyboard-pro; L/translator; M/camera; N/documents; O/contacts; P/mindmap; Q/calculator; S/utilities, update-center, backup-recovery und system-diagnostics; V/language-voice und ai-voice-core; X/datei-konverter; Y/reminders, calendar, timer und datecalc. `system-center` bleibt über die vorhandene S-Kategorie-Erweiterung eingebunden.

**Neuer Registry-Vertrag:** 162 statische A–Z-Platzierungen / 129 eindeutige Kategorie-IDs; mit System Center 163 / 130. Die 86 aktiven Registry-Einträge sind vollständig kategorisiert. 44 weitere Kategorie-Kennungen bleiben geplante, noch nicht registrierte Plätze. Sie dürfen nicht als fertige Apps gezählt werden.

**Regression:** `scripts/test-app-inventory-audit.mjs` prüft die exakten Zuordnungen und `scripts/test-system-center-main.mjs` prüft die Abdeckung aller 86 Registry-Einträge zur Laufzeit im Chromium-Browser. Die Freigabe bleibt an erfolgreiche CI-Läufe auf dem aktuellen PR-Head gebunden. Ein Kategorie-Eintrag allein ist keine fachliche App-Abnahme.


## 10. App-Fertigstellungs- und Qualitätsfreigabe – Arbeitsstand 01.12.2026

- Die zentrale Nachweismatrix liegt in `app-acceptance-evidence.json`; die sichtbare Qualitätsfreigabe befindet sich im **System Center → Qualitätsfreigabe**.
- Jede App benötigt neun getrennte Freigabebelege: Registry, Launcher, Kernabläufe, Datenlebenszyklus, Fehlerbehandlung, Sicherheit/Datenschutz, Responsive/Barrierefreiheit, Dokumentation und Release-CI.
- Im aktuellen `main`-Stand (`928f6a4f772e01adee8e298010fcefcdfb47b426`, integriert über PR #40) bestehen 86 Registry-Apps, 130 eindeutige konfigurierte A–Z-Primärzuordnungen, 86 sichtbare registrierte App-Zuordnungen, 44 noch nicht registrierte Planverweise und 0 Registry-Apps ohne Kategorie.
- Die Evidenz weist 0 vollständig freigegebene, 3 teilweise browsergetestete (System Center, 3D-Anatomie und Arztbuch) und 83 noch nicht individuell abgenommene Apps aus. Modulpräsenz, A–Z-Sichtbarkeit und allgemeine CI-Läufe gelten ausdrücklich nicht als vollständige App-Freigabe.
- Die Korrekturen sind in `main` integriert. Der Pages-Build und das Deployment des Merge-Commits waren erfolgreich ([Actions #46733493715](https://github.com/haldoaios-Official/HalDo/actions/runs/46733493715)). Die A–Z-Sichtbarkeit bleibt trotzdem ausdrücklich von der fachlichen Funktionsabnahme jeder einzelnen App getrennt.


## 11. Arztbuch v154.3.0 – Patienten- und Fallverwaltung (in `main` integriert, 02.12.2026)

- Aktive Implementierung bleibt ausschließlich `H.Arztbuch` in `index.html`; kein zweites Arztbuch-Modul und kein neuer Speicherpräfix wurden angelegt.
- Der bestehende AES-GCM-Tresor `v154_arztbuch_encrypted_vault` wurde additiv um `patients` und `cases` erweitert. Alte V1-Tresore erhalten leere neue Arrays über dieselbe `validData`-Migration; bestehende Einträge bleiben erhalten.
- Patientenstamm: Name, Geburtsdatum, optionales lokal vergebenes Aktenzeichen, Telefon, E-Mail, Adresse, Krankenkassenfeld und Notiz. Das lokale Aktenzeichen ist ausdrücklich keine amtliche Patienten-/Versicherten-ID.
- Behandlungsfälle: verbindliche Patientenauswahl, Fallart, Status, Einrichtung, verantwortliche Person, Beginn/Ende und Notiz. Die Datenvalidierung prüft eindeutige lokale Aktenzeichen, existierende Patient-IDs und die chronologische Fallzeitfolge. Ein Patient mit verknüpften Fällen kann nicht gelöscht werden.
- Verifizierter Code-/Testcommit: `79113387464e50d307821526e0b9ed2f952c9d2d`. GitHub Actions: Arztbuch 7/7 Vault + 4/4 Edge-Cases + 5/5 Legacy-V1-Migration + 6/6 Patienten-/Fall-Browserprüfungen; System Center/A–Z/Anatomie ebenfalls erfolgreich. Die neuen Patient-/Falltests verwenden nur synthetische Daten.
- Zentrale Evidenzmatrix: 86 Apps, 0 vollständig freigegeben, 3 teilweise browsergetestet (System Center, Anatomie, Arztbuch), 83 individuelle Funktionsabnahmen offen. Die neun Freigabe-Gates des Arztbuchs bleiben sämtlich offen.
- **Offen:** Verträge/Einwilligungen und Widerrufe, Überweisungen/Arztbriefe/Entlassunterlagen, Dokumentenablage, Identitätsprüfung, Rollen/Rechte, Mehrbenutzer-Backend, vollständiger Pflege-/Medikationsplan, fachlich geprüfte Quellen und rechtliche/Datenschutz-Freigabe. Keine Verwendung echter Patientendaten in dieser statischen GitHub-Pages-Ausführung.
- Dieser Entwicklungsstand wurde mit PR #40 in `main` integriert (`928f6a4f772e01adee8e298010fcefcdfb47b426`) und anschließend erfolgreich über GitHub Pages veröffentlicht ([Actions #46733493715](https://github.com/haldoaios-Official/HalDo/actions/runs/46733493715)). Die offenen Arztbuch-Funktionen und alle noch nicht bestandenen Release-Gates bleiben weiterhin offen; die Veröffentlichung ist keine medizinische oder datenschutzrechtliche Produktfreigabe.


## 12. Produkt-Roadmap und fortlaufendes Ideenregister – Nutzeranforderung 02.12.2026

Die fortlaufende Anforderungs- und Recherchebasis liegt ab sofort in **[docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md](./docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md)**. Sie dokumentiert den Ausbau von 3D Anatomie, Arztbuch, Musikstudio und Videostudio, die gemeinsame HalDo-AI-/Cyborg-Schicht sowie neue geplante App-Ideen.

### Verbindliche neue Planungsregeln
- Neue Ideen werden vor Umsetzung recherchiert, mit dem vorhandenen App-Inventar abgeglichen und mit Quellen, Status, Priorität und Abnahmekriterien dokumentiert.
- Eine besondere HalDo-Kombination darf als innovative Produktidee bezeichnet werden; eine weltweite Erstmaligkeit wird ohne belastbare Prior-Art-Prüfung nicht behauptet.
- Geplante Apps bleiben im Masterplan gekennzeichnet und werden nicht als fertige Registry-Apps oder Fake-Kacheln registriert.
- Bestehende Apps werden erweitert, statt für dieselbe Funktion konkurrierende IDs, Speicher oder Launcher anzulegen.
- Die zentrale KI-/Cyborg-Integration soll Apps über eine kontrollierte gemeinsame Schnittstelle verbinden. Berechtigungen, Datensparsamkeit, Nutzerbestätigung und serverseitige Provider-Schlüssel sind Pflicht.

### Neue geplante Einträge – noch nicht registriert
- **C – `creator-asset-hub`: HalDo Creator Asset Hub Pro.** Gemeinsame, versionierte Medienbibliothek für Bild, Audio, Video, 3D, Prompts und Projekte; mit Quell-, Lizenz- und Rechteinformationen.
- **I – `ai-context-hub`: HalDo AI & Cyborg Context Hub Pro.** Kontrollzentrum für Provider, App-Kontext, Berechtigungen, Voice-/Avatar-Verbindung, Ereignisse und transparente Ausfallzustände.
- **W – HalDo Evidence Graph als geplanter Funktionsausbau der vorhandenen Wissens-/Wissenschafts- und Arztbuchbereiche.** Quellen, Versionen, Zusammenhänge und Herkunft medizinischer bzw. allgemeiner Wissensinhalte verknüpfen; vorerst keine zusätzliche parallele App-ID.
- **Cross-Studio Scene Graph** als Funktionsidee innerhalb des Creator-/Medienbereichs: gemeinsame Szenen, Figuren, Audio, Video, Bild, 3D und KI-Aufträge in einem versionierten Projektmodell; keine zusätzliche Kachel.

### Schwerpunktreihenfolge
1. Anatomische Strukturabdeckung und Modell-/Lizenzprüfung.
2. Arztbuch-Fachkataloge, Pflege-/Dokumentationsabläufe und sichere Datenarchitektur.
3. Musikstudio: echte Audio-/MIDI-/Mikrofonabläufe und überprüfbare Projekt-/Exportkette.
4. Videostudio: reale Quelldateien, Timeline, Rendering und geprüfte Exporte.
5. Gemeinsame HalDo-AI-/Cyborg-Schnittstelle und danach Creator Asset Hub/Cross-Studio.

Die detaillierten Anforderungen, Browser-API-Quellen, medizinischen Standards und Abnahmekriterien sind in der verlinkten Roadmap festgehalten. Der Inhalt ist Planung, kein Fertigstellungsnachweis.


### Living Identity und Performer Stage – Nutzerwunsch 02.12.2026
Die lebendige HalDo-Identität wird als gemeinsamer, geplanter Plattformbaustein **HalDo Living Cast Engine** für Arztbuch, Anatomie, Musik- und Videostudio ausgebaut. `logo.png` bleibt als Original unverändert; berechtigte Bildableitungen, sprechende 2D-/2.5D-Porträts und rigged 3D-Human-/Android-/Cyborg-Performer werden getrennte Assets. Musikstudio soll einzeln oder gruppenweise Sängerinnen/Sänger, Duette, gemischte Gruppen, Chöre und Instrumentalisten mit eigenen Audio-/MIDI-/Animationsspuren unterstützen; Lippen- und Instrumentbewegungen müssen zum echten Audio-/Noten-Timecode passen. Videostudio verwendet denselben Performer-Katalog für Darsteller, Dialog, Szenen und Kameraeinstellungen. Arztbuch/Anatomie erhalten optional einen sprechenden Lernbegleiter, aber Avatar-, Anatomie- und Patientendaten bleiben strikt getrennt.

**Ist-Befund:** `haldo-living-identity.js` und `haldo-identity-bridge.js` sind eingebunden, liefern jedoch Identitäts-/Emotionszustände und Ereignisse, keine nachgewiesene 3D-Gesichts-/Gesangssynchronisation. `haldo-human-3d-engine.js` ist im aktuellen `index.html` nicht eingebunden; die darin referenzierten Avatar-GLBs konnten auf `main` nicht als Dateien bestätigt werden. Die vollständige Spezifikation und die Abnahmekriterien stehen in Abschnitt 13 von `docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md`. Dieses Ziel ist geplant und nicht implementiert/freigegeben.


## 9. Ergänzung – Bildmaterial und Visual Identity (02.12.2026)

Die vorbereitende Ordner- und Dokumentationsstruktur wurde auf `main` angelegt und anschließend erneut von GitHub gelesen:
- `assets/images/README.md` – Regeln für Originale, Webvarianten, Rechte und Fallbacks.
- `assets/avatars/README.md` – getrennte Avatar-Familien und Schutz des Original-Logos.
- `docs/visual-identity/README.md` – zentrale Visual-Identity-Dokumentation.
- `docs/HALDO_IMAGE_BRIEF_AND_ASSET_REGISTER.md` – Bildbriefing, Motivregister, Dateinamen-Vorschläge und Freigabecheck.

Die Unterordner für einzelne Bildfamilien werden erst mit den tatsächlich freigegebenen Dateien angelegt. Persönliche Referenzbilder sind noch nicht vorhanden und wurden nicht hochgeladen. Das Original `logo.png` bleibt unverändert. Vor jeder öffentlichen Veröffentlichung persönlicher Porträts ist eine ausdrückliche Freigabe erforderlich.

**GitHub-Nachweis:** letzter Struktur-Commit `a5df7c61dd43d231b30916469f6ce521edf14ace`; GitHub Pages Build/Deployment #46901257098 erfolgreich. Dieser Nachweis bestätigt das Deployment des Dokumentationsstands, nicht die Fertigstellung einer App oder die Integration noch nicht gelieferter Bilder.


## 10. HalDo Jarvis AI Pro Max — eigenständige A–Z-App (03.12.2026)

Der eigenständige Jarvis-Assistent erhält die stabile Registry-ID `jarvis` und wird in der A-Kategorie geführt. Der verbindliche A–Z-Zielumfang, die Skill-/Rechtearchitektur, Browsergrenzen, Phasenplanung und Abnahmekriterien stehen in [docs/HALDO_JARVIS_APP_MASTERPLAN.md](./docs/HALDO_JARVIS_APP_MASTERPLAN.md).

**Produktgrenze:** Jarvis ist die Assistenten-/Skill-Zentrale. Der gemeinsame Voice Hub bleibt der Sprachtransport, AI Voice Core verwaltet Stimmeinstellungen und Living Cyborg ist die visuelle Präsenz. Diese Bausteine werden verbunden und nicht dupliziert. Der erste lokale Jarvis-Kern ist nicht gleichbedeutend mit einer vollständigen autonomen KI, Smart-Home-Steuerung oder Betriebssystem-Administration.

**Freigabe:** Jarvis bleibt im Qualitätsinventar zunächst „Nicht nachgewiesen“. Ein bestandener Browser-Test weist nur die tatsächlich getesteten lokalen Befehle, App-Start- und Skill-Sicherheitsregeln nach; freie KI-Antworten, externe Provider, Automationen und Gerätezugriffe bleiben abhängig von sicheren Backends/Adaptern und eigenen Abnahmetests.


## 14. Kanonische App-Ordner unter `HalDo/` – Start der Migration (04.12.2026)

Der Hauptzweig wurde erneut inventarisiert. Der tatsächliche Startpunkt nach PR #66 ist Merge-Commit `b8412ed682a207a864f6ec0756c086f1eca08304`; PR #66 wurde am 03.12.2026 um 22:40 UTC integriert. Alle sechs PR-Validierungsworkflows auf Head `a040b8411ab46098709c7b4d972e80d12271033c` waren erfolgreich. Die erneute Safe-Math-Chromium-Regressionsprüfung bestand 7/7 Prüfpunkte; der zuvor beobachtete `appendChild`-Fehler ließ sich in diesem Lauf nicht reproduzieren.

**A–Z-Stand (technische Sichtbarkeit, keine Produktfreigabe):** 87 Registry-Apps sind im aktiven AppBrowser sichtbar; 44 zusätzliche A–Z-Planverweise haben noch keinen Registry-Eintrag. Der Qualitätsgate-Snapshot weist 0 vollständig freigegebene Apps, 3 teilweise browsergetestete Apps und 84 Apps mit offenen individuellen Abnahmen aus. Diese Werte dürfen nicht als 87 fertige Apps kommuniziert werden.

**Struktur-Befund:** Vor dieser Migration existierte im Repository-Root kein Verzeichnis `HalDo/`. Viele aktive App-Module lagen im Root, in `js/` oder inline in `index.html`; zusätzlich gibt es Legacy-/Prototypdateien. Ein pauschales Kopieren würde konkurrierende Implementierungen schaffen. Darum wird jede aktive App schrittweise und ohne doppelte Endquellen in `HalDo/apps/<app-id>/` verschoben. Die Haupt-Shell und bestehenden Daten-IDs bleiben erhalten.

**Erster Migrationsblock – in main und auf GitHub Pages veröffentlicht:**
- PR #68 wurde am 03.12.2026 per Squash-Merge integriert; Main-Commit: `27e6edd450176c939fdeb0807b527dcb3e21eb9d`.
- `HalDo/apps/music-studio-pro/` enthält Musikstudio, Projekt-Portabilitätsservice und ZIP-Worker; `HalDo/apps/video-studio-pro/` enthält das eigenständige Videostudio.
- Die alte Root-Quellkopie und der alte Worker-Pfad wurden entfernt. `index.html`, Worker-/ZIP-Assetpfade, Chromium-Testserver und CI-Pfadfilter verwenden die kanonischen Quellen.
- Alle sechs PR-Workflows sowie die zwei Push-Regressionsworkflows für Medien und Storage waren erfolgreich. GitHub Pages Build und Deploy des Merge-Commits waren erfolgreich.
- Die Migration ändert nicht den Funktionsumfang und erklärt Musik-/Videostudio nicht als vollständig fertig. Die dokumentierten offenen DAW-/Video-Editor-Funktionen und Release-Gates bleiben bestehen.

**Migrationsregel:** Keine App wird als fertig bezeichnet, nur weil sie in `HalDo/apps/` liegt. Für jede weitere App werden vorab alle Script-/Worker-/Asset-/Testreferenzen gesucht, der Datenvertrag beibehalten, eine einzige aktive Quelle hergestellt und anschließend die echte Haupt-Shell im Browser geprüft. Arztbuch und 3D-Anatomie bleiben jeweils eigene Apps und werden nicht in Studio-Module zusammengelegt.

## 15. Zweiter App-Ordnerblock – System Center und Jarvis (04.12.2026, aktueller Main-Bestand)

Der frühere Arbeitszweig-Hinweis in diesem Abschnitt ist überholt. Die kanonischen Ordner für System Center und Jarvis sind inzwischen Bestandteil des aktuellen Repository-Baums auf `main`; der tatsächliche Stand ist bei jeder weiteren Änderung erneut anhand von Branch, Datei-SHAs und Laufzeiteinbindung zu prüfen.

- System Center: `HalDo/apps/system-center/haldo-system-center.js`.
- Jarvis: `HalDo/apps/jarvis/haldo-jarvis.js`.
- Musikstudio: `HalDo/apps/music-studio-pro/`; Videostudio: `HalDo/apps/video-studio-pro/`.
- Router AI: `HalDo/apps/router-ai-pro/`; gemeinsamer Device Hub: `HalDo/apps/device-hub/`.
- K.I.T.T.: `HalDo/apps/car-kitt/`; Sicherheitskamera: `HalDo/apps/security-camera-ai-pro/`.
- Die zentrale `index.html` bleibt die Haupt-Shell. Module werden nicht als neue Demo-Shell parallel gestartet.
- Die Ordnerstruktur allein ist kein Beweis der Vollständigkeit. Die individuelle App-Abnahme bleibt ausschließlich durch `docs/HALDO_APP_ACCEPTANCE_GATE.md` bestimmt.

## 16. HalDo Gesamtökosystem – verbindliche Nutzeranforderung und Projektgedächtnis (04.12.2026)

### 16.1 Verbindlicher Nutzerauftrag

Der Nutzer hat den gemeinsamen Produktauftrag ausdrücklich so festgelegt:

> „Wir bauen nicht nur drei neue Apps. Wir bauen ein gemeinsames HalDo-Ökosystem, in dem AI, Jarvis, Cyborg, Router, Auto und Kameras zusammenarbeiten – aber jede Verbindung muss technisch bewiesen sein.“

Zusätzlich gilt dauerhaft der Grundsatz:

**Ein HalDo. Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.**

Alle in Unterhaltungen geäußerten Wünsche, App-Ideen, Anforderungen, Korrekturen und offenen Fragen müssen in den verlinkten GitHub-Projektdokumenten dauerhaft eingetragen werden. Neue Anforderungen dürfen nicht nur im Chat stehen. Vorhandene Anforderungen bleiben erhalten; Ergänzungen werden datiert und mit Quelle/Status gekennzeichnet. Die zentrale App-Landschaft bleibt in diesem Masterplan, die fachlichen Detailanforderungen in der Produkt-Roadmap bzw. in den jeweils verlinkten Fach-Masterplänen.

### 16.2 Kanonische Dokumentationsstruktur – keine konkurrierende App-Liste

- **Dieses Dokument – `HALDO_MASTERPLAN.md`:** Gesamtvision, vollständige A–Z-App-Landschaft, verbindliche Regeln, aktuelle Plattformarchitektur und Reihenfolge.
- **`docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md`:** detaillierte Produktanforderungen, neue Ideen, technische Recherchen, Status und App-spezifische Abnahmekriterien.
- **`docs/HALDO_JARVIS_APP_MASTERPLAN.md`:** Jarvis A–Z-Funktionsplan, Skill-Vertrag, Rollen- und Rechtearchitektur.
- **`docs/HALDO_APP_INVENTORY_AUDIT.md`:** tatsächliche Registry-/A–Z-Zählung und Zuordnung im geprüften Commit.
- **`docs/HALDO_APP_ACCEPTANCE_GATE.md`:** einzige verbindliche Quelle für Produkt-Abnahmestatus.
- **`HalDo/README.md` und `HalDo/apps/README.md`:** kanonische Code-Pfade der eigenständigen App-Module.
- **`HalDo/apps/device-hub/README.md` und `NETWORK_CONCURRENCY_AND_CONNECTED_DEVICES.md`:** gemeinsamer Gerätevertrag, Plattformgrenzen und Netzwerkparallelbetrieb.
- **`HalDo/apps/router-ai-pro/DEVICE_HUB_ARCHITECTURE.md`:** Netzwerk-/Router-/Mesh-Architektur und Adapter-Roadmap.
- **`HalDo/native/android/wifi-capability-adapter/README.md`:** erster Android-Nativadapter und dessen nachgewiesene/noch offene Grenzen.

Die Masterliste und der Qualitätsstatus sind nicht dasselbe: geplante Apps erscheinen im Plan, aber nicht als Fake-Kacheln in der aktiven Registry. Aktive Registry-Einträge werden mit dem Inventaraudit synchronisiert; fertig ist eine App erst nach dem Acceptance Gate.

### 16.3 Gemeinsame Ökosystem-Architektur

**HalDo AI / KI** ist die gemeinsame intelligente Diensteebene. Sie soll verfügbare, ausdrücklich freigegebene App-Kontexte und Werkzeuge nutzen, Quellen bzw. Datenherkunft offenlegen und bei fehlenden Verbindungen klar ausfallen.

**HalDo Jarvis AI Pro Max** ist die persönliche Assistenten-, Befehls- und Skill-Zentrale. Jarvis orchestriert vorhandene Apps und gemeinsame Dienste über stabile IDs und dokumentierte Adapter. Er kopiert nicht die Datenbanken der Apps und behauptet keine Fähigkeiten, die nicht verbunden sind.

**HalDo Living AI / Cyborg / Living Identity** ist die visuelle, sprachliche und interaktive Präsenz. Mimik und erlaubte Avatar-Zustände dürfen mit App-Ereignissen synchronisiert werden. Der Avatar erhält dadurch keine zusätzlichen Rechte auf Netzwerk, Fahrzeuge, Kameras, Patientendaten oder Betriebssystem.

**HalDo Voice Hub / AI Voice Core** bleibt der gemeinsame Sprachtransport und die gemeinsame Verwaltung von Stimmeinstellungen. Sprachsteuerung, Diktat und Vorlesen werden nicht pro App dupliziert.

**HalDo Device Hub** ist der gemeinsame Modul- und Adaptervertrag für Router, Auto, Kameras und weitere berechtigte Geräte. Jede App bleibt ein eigenes Produkt und Eigentümer ihrer Fachdaten. Gemeinsame Status-/Ereignisabfragen laufen über klar begrenzte Schnittstellen. Der Hub ist weder ein Cloud-Pairingdienst noch ein automatischer Gerätefinder.

**HalDo JavaScript / Runtime** stellt versionierte, dokumentierte und testbare Modul-Schnittstellen bereit. Fremder Code wird nicht ungeprüft ausgeführt. Native Fähigkeiten werden ausschließlich über vertrauenswürdige Plattformadapter bereitgestellt.

### 16.4 Bestehende Geräte-Apps und ihre eigenständigen Rollen auf main

| Produkt | Stabile ID | A–Z | Aktueller Codepfad auf main | Verifizierter Umfang / klare Grenze |
|---|---|---|---|---|
| HalDo Router AI Pro Max Professional | `router-ai-pro` | N | `HalDo/apps/router-ai-pro/` | Browser-Geräteinventar, Profile, JSON-Portabilität, Gerätegraph und Capability-Modell; keine native Router-/Funksteuerung oder Live-Gerätesuche |
| HalDo Car K.I.T.T. AI Pro Max | `car-kitt-ai-pro` | C | `HalDo/apps/car-kitt/` | lokale Fahrzeugprofile und Wartungshistorie; keine bestätigte OBD-/CAN-Telemetrie oder Fahrzeugsteuerung |
| HalDo Überwachungskamera AI Pro Max | `security-camera-ai-pro` | R | `HalDo/apps/security-camera-ai-pro/` | autorisiertes Kamera-Metadateninventar und sichere Protokollnotizen; keine bestätigten Live-Streams, Aufzeichnungen, Erkennung oder PTZ-Steuerung |
| HalDo Shared Device Hub | Dienst, keine eigene App-Kachel | gemeinsam | `HalDo/apps/device-hub/` | Modul-/Adapterregistrierung, Status-Snapshot, Ereignisse und bestätigungspflichtiger Aktionsvertrag |
| HalDo Jarvis AI Pro Max | `jarvis` | A | `HalDo/apps/jarvis/` | eigener lokaler Assistentenkern und kontrollierte Skills; externe Provider und Gerätezugriffe bleiben adapterabhängig |

Die Tabelle beschreibt den belegten Code-Bestand, nicht die vollständige Zielausstattung.

### 16.5 Router-, WLAN- und Hotspot-Zielanforderungen

Die Router-App soll als zentrales Netzwerk- und Gerätezentrum ausgebaut werden. Die Nutzeranforderung umfasst ausdrücklich:
- WLAN, Mobilfunk/Hotspot, Router, Mesh, Access Points, Repeater, Switches, Modems, NAS, Computer, Smartphones/Tablets, Drucker, Smart-TV, IoT und weitere eigene/autorisiert verwaltete Geräte.
- Verbindungsübersicht und Diagnose mit tatsächlicher Quelle, Einheit und Zeitstempel; Internet-Erreichbarkeit getrennt vom lokalen Netzwerkstatus.
- Eigene Geräte und Router manuell verwalten können; tatsächliche automatische Erkennung und Live-Messwerte erst nach einem geeigneten nativen oder Herstelleradapter.
- Parallelbetrieb **WLAN-Client + eigener Hotspot (STA/AP)** prüfen und – nur bei bestätigter Gerätefähigkeit – nutzen können.
- Mehrere autorisierte Endgeräte über den jeweils tatsächlich verfügbaren Uplink verbinden können. WLAN-Backhaul, Mobilfunk-Uplink, Ethernet und andere Wege müssen getrennt erkannt werden.
- Router, Smartphone/Hotspot, K.I.T.T.-Fahrzeug und autorisierte Kameras als ein gemeinsames Netzwerkszenario darstellen, ohne aus einer Inventarliste eine physische Verbindung abzuleiten.
- Bei nicht unterstützter Hardware eine nachvollziehbare Alternative, z. B. einen geeigneten separaten mobilen Router/Access Point, anzeigen.
- Keine stillen Änderungen von WLAN, Routing, SIM, Routerkonfiguration oder Hotspot. Änderungen benötigen einen nativen Adapter, konkrete Rechte, Vorschau, Nutzerbestätigung, Ergebnis und – soweit verfügbar – Rücknahme.

### 16.6 K.I.T.T.- und Kamera-Zielanforderungen

**K.I.T.T.** bleibt eine eigenständige Auto-App. Sie soll Jarvis-/Voice-/Cyborg-Interaktion und Router-/Device-Hub-Kontext nutzen, aber nur tatsächlich angeschlossene Fahrzeugdaten anzeigen. Live-Diagnose, OBD-II/CAN/OEM-Telemetrie und Fahrzeugaktionen sind eigene spätere Adapter- und Sicherheitsprojekte. Sicherheitskritische Fahrzeugfunktionen dürfen nicht aus einem Browserfenster oder über unbestätigte KI-Befehle gesteuert werden. Interaktionen mit komplexen Anzeigen und Medien müssen Ablenkung während der Fahrt vermeiden.

**Überwachungskamera AI Pro Max** bleibt eine eigenständige App für eigene oder ausdrücklich autorisierte Kameras. Zielausbau umfasst echte Verbindung und Live-Bild nur über sichere, getestete Wege (z. B. geeignete ONVIF-/RTSP-/HLS-/WebRTC-/Hersteller-Gateway-Adapter). Zugangsdaten gehören in einen geeigneten sicheren Dienst/Schlüsselspeicher, niemals in öffentliche URLs, Quellcode oder LocalStorage. Aufzeichnung, Benachrichtigung, Bewegungserkennung, PTZ und Analytik sind nur nach eigener Implementierung, Rechtemodell und Tests verfügbar. Keine heimliche Überwachung oder unautorisierte Kamerazugriffe.

### 16.7 Android-WLAN-Fähigkeitsadapter – dokumentierter Zwischenstand

Der erste native Android-Baustein liegt auf `main` unter `HalDo/native/android/wifi-capability-adapter/`. Er verwendet die öffentliche Abfrage `WifiManager.isStaApConcurrencySupported()` auf Android API 30 oder höher und ordnet die Antwort der Router-Capability `wifiStationHotspotConcurrency` zu.

**CI-Nachweis:** [Android-Adapter-Workflow #47256766174](https://github.com/haldoaios-Official/HalDo/actions/runs/47256766174) – Gradle-Testtask `testDebugUnitTest` und `assembleDebug` erfolgreich. Die JVM-Tests prüfen die Zuordnung von Gerätefähigkeit, Nichtverfügbarkeit, Berechtigungsfehlern und Laufzeitfehlern.

**Was dieser Nachweis ausdrücklich nicht beweist:** keine konkrete Smartphone-/Auto-Hardware, keinen laufenden WLAN-Uplink, keinen laufenden Hotspot, keine aktuelle gleichzeitige Datenübertragung, kein Routing/Internet-Sharing, keine Verbindung eines K.I.T.T.-Systems oder einer Kamera und keine Live-Geräteclients. Das Modul ist noch nicht mit einer ausgelieferten Android-Host-App bzw. einer abgesicherten JavaScript-Brücke verbunden. In GitHub Pages bleibt die Fähigkeit daher `unavailable`.

### 16.8 Bedienung durch Blick, Gesicht, Kopf und Hände

Als gemeinsame, geplante Bedienebene für HalDo AI OS und seine A–Z-Apps ist die Steuerung über Blickrichtung, Gesichtsausdruck, Kopfbewegung und Handgesten festgehalten. Der gewünschte Umfang umfasst:
- Apps und Fenster auswählen/öffnen/schließen sowie zwischen ihnen wechseln.
- Interaktion und Unterhaltung mit Jarvis/Cyborg.
- Text diktieren bzw. schreiben, Eingaben bestätigen und – wenn das Gerät es unterstützt – per Gesten bearbeiten.
- Inhalte näher/ferner zoomen, Ansichten bewegen und zurücksetzen.
- Zeiger-/Fokussteuerung und barrierearme Bedienung, inklusive Alternativen per Tastatur, Touch und Sprache.

Dies bleibt ein plattform- und sensorabhängiger Ausbau. Kamera-/Mikrofon-/Eye-Tracking-Zugriff erfordert explizite Freigabe, lokale Datenminimierung, sichtbaren Aktivstatus, Stop-/Widerrufsweg sowie Tests für Fehlauslösungen und schlechte Licht-/Sensorbedingungen. Die Browser-App darf keine universelle Gesichts-/Blick-/Handsteuerung behaupten, solange die konkreten Sensoradapter nicht vorhanden und geprüft sind.

### 16.9 Weitere ausdrücklich gewünschte eigenständige Apps

Zusätzlich zu den bereits bestehenden Apps sind folgende Produktideen aus Nutzerwünschen dauerhaft in der Planung zu führen; sie sind nicht automatisch registriert oder implementiert:
- **HalDo Anwälte App Pro** – geplante eigenständige Rechts-/Anwalts-App; keine Rechtsberatung oder Vertretung als vorhanden darstellen.
- **HalDo Gesetze App Pro** – geplante Gesetzes-/Rechtsquellen-App mit Version, Geltungsbereich, Quelle und Änderungsverlauf.
- **HalDo Logo und Patent App Pro** – geplante Marken-/Logo-/Patent-Recherche und Dokumentations-App; keine Patentierbarkeit oder Markenfreigabe ohne rechtliche Prüfung behaupten.
- **HalDo AppStore App Pro** – geplanter Ausbau des zentralen HalDo-AppStore-/Installations-/Update-Erlebnisses; die vorhandene App-Registry und AppStore-Funktionen zuerst prüfen und erweitern, statt einen zweiten Store anzulegen.

Die endgültigen App-IDs und A–Z-Kategorien werden erst nach Prüfung der aktuellen A–Z-Zuordnungen und der aktiven Registry festgelegt. Bis dahin bleiben dies geplante Anforderungen ohne Fake-Kacheln.

### 16.10 Arbeitsablauf für jedes künftige Gespräch und jede Änderung

1. Vor dem Coding dieses Masterdokument, die verknüpfte Fach-Roadmap, das Qualitätsgate und den aktuellen `main`-Stand lesen.
2. Neue Nutzerwünsche wörtlich bzw. sinngenau mit Datum, betroffener App, gewünschtem Verhalten, Status und Abnahmekriterien ergänzen.
3. Vorhandene App, Registry, A–Z-Zuordnung, Launcher, Module, Speicherverträge, Tests und offene PRs vergleichen; keine Doppel-App anlegen.
4. Architektur-/Machbarkeitsprüfung für Browser, Android, iOS, Windows, Linux, Router, Fahrzeug und Kamera nach Bedarf durchführen.
5. Anforderungen zuerst als Planung markieren, dann in kleine echte Funktionen implementieren.
6. Jede Funktion mit positivem und negativem Ablauf, Berechtigungen, Speicher-/Wiederöffnungsfall und Fehlerbehandlung testen.
7. App-spezifische Browser-, CI-, Haupt-Shell- und – wenn Hardware erforderlich ist – echte Gerätetests durchführen.
8. Erst nach bestandenen Nachweisen Status aktualisieren. Nicht bestandene oder nicht gelaufene Tests bleiben sichtbar offen.
9. Nach jedem GitHub-Write die Datei erneut lesen und Commit-/Blob-SHA kontrollieren.
10. A–Z-Liste, App-Inventar, README und Acceptance Gate synchron halten, ohne geplante Ideen als aktive/fertige Apps auszugeben.

**Nächste Priorität im gemeinsamen Geräteökosystem:** zuerst einen sicheren Android-Host und eine eng begrenzte, authentifizierte JavaScript-Brücke für lesende Statusdaten definieren; danach echte Geräte-/Netzwerkzustände auf einem konkreten Gerät testen. Erst anschließend K.I.T.T.-, Kamera- und Router-Liveadapter einzeln ergänzen.



## 17. Welcome, goldener Engel und persönliche HalDo-Identität (04.12.2026)

Die verbindlichen Welcome-/Bild-/Voice-Anforderungen stehen in [docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md](./docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md). Der aktuelle Bildstatus steht in [docs/HALDO_IMAGE_BRIEF_AND_ASSET_REGISTER.md](./docs/HALDO_IMAGE_BRIEF_AND_ASSET_REGISTER.md).

**Bereits auf main vorhanden:**
- \`index.html\` v161 zeigt einen universellen System-Welcome und dynamische App-Begrüßungen mit App-Name/Beschreibung und dem unveränderten Original \`logo.png\`.
- Die SVG-Flügel-/Halo-/Goldtypografie sind Bestandteil des Welcome-Kerns.
- \`js/haldo-welcome-motion.js\` v163 ergänzt goldene Sonne, Lichtkranz, Partikel und animierte Flügel.
- \`js/haldo-angel-emblem.js\` v164 ergänzt eine goldene Aura/den Emblem-Ring um das Original-Porträt.
- \`H.Launch\` wird über den Welcome-Wrapper geleitet; direkte interne Fensteraufrufe müssen separat geprüft werden.

**Noch offen:** vier persönliche Referenzfotos sind im Avatar-Register als gespeicherte Referenzen dokumentiert, aber die Original-JPEG-Binärdateien sind noch nicht im öffentlichen GitHub-Dateibaum. \`logo.png\` ist weiterhin das einzige öffentliche Originalporträt im Welcome. Ein fotorealistischer, persönlicher Engel-/Human-/Android-/Cyborg-Avatar, echte 3D-Rigging-/Lippensynchronisation, persönliche Stimme sowie ein vollständiger mehrsprachiger TTS/STT-Dienst sind nicht freigegeben.

**Verbindliche Regel:** \`logo.png\` nicht überschreiben. Persönliche Referenzfotos, 2D-/3D-Ableitungen und Webvarianten bleiben getrennte Assets mit Quelle, Freigabe und Einsatzort. Private Voice- und Porträt-Rohdaten werden nicht ohne geschützte Ablage öffentlich gespeichert.

## 18. HalDo 3D Anatomie Pro Max Professional – Ausbauziel und aktueller Status (12.12.2026)

Der vollständige anatomische Ausbau ist in [docs/HALDO_3D_ANATOMY_MASTERPLAN.md](./docs/HALDO_3D_ANATOMY_MASTERPLAN.md) spezifiziert. Die Quellen- und Integrationsroadmap steht in [docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md](./docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md), Abschnitt 19. Die Qualitätsfreigabe wird ausschließlich in [docs/HALDO_APP_ACCEPTANCE_GATE.md](./docs/HALDO_APP_ACCEPTANCE_GATE.md) und `app-acceptance-evidence.json` geführt.

**Aktueller verifizierter Ist-Stand auf main (12.12.2026):**
- Die kanonische Anatomy-App hat zwei getrennte 3D-Ansichten: Der Launcher öffnet den zusammengesetzten Skelett-Viewer aus `HalDo/apps/anatomy/skeleton-atlas.js`; die Schaltfläche „Einzelmodell-Viewer“ öffnet den separaten `H.Anatomy3D`-/Human-Atlas-Viewer aus `HalDo/apps/anatomy/haldo-anatomy.js`.
- Die lokale Knochenreferenz lädt **179/179 GLBs**: 178 Teile im gemeinsamen Körper-Referenzrahmen und einen separat isolierten, nicht registrierten Schädel. Suche, Auswahl, Isolation, Regions-Layer, Reset und Vollbild sind browsergeprüft; Quell-Transforms bleiben unverändert.
- Der Human-Atlas-Adapter lädt im männlichen Profil **15/15 Systeme, 2.234 Meshes und 2.288.268 Dreiecke**. Das weibliche Basisprofil lädt **17/17 Gruppen und 1.212 Meshes**; weitere Herkunftsgruppen bleiben getrennt. Einschließlich dieser zusätzlichen Referenz-/Herkunftsgruppen sind 18 Gruppen / 1.220 Meshes vorhanden.
- Eine optionale weibliche Schwangerschafts-Quellgruppe mit 8 Meshes ist separat ladbar. Sie bildet kein vollständiges Schwangerschafts- oder Fetusmodell.
- Ausgewählte echte Human-Atlas-Konzepte für Herz (83 Meshes), Lungen (280), Verdauung (64), Gehirn, Leber und Niere wurden im Browser getestet. Das ist Konzept-/Quellnachweis, keine Vollständigkeits- oder klinische Fachfreigabe.
- Arbeitsoberfläche: zentrale WebGL-Fläche, linke/rechte Seiten-Rails, unabhängig einklappbar und tauschbar, vier Farbpaletten (System, Pastell, Kontrast, neutral), Voice-Hub-Strukturkontext.
- Kinder-/Säuglings-/Neugeborenen-Einträge zeigen nur den Lern-/Quellenstatus. Es gibt keine freigegebenen altersgerechten pädiatrischen Ganzkörpermodelle.
- Human-Atlas-Referenzrahmen und lokaler 179-GLB-Knochenrahmen sind nicht kreuzregistriert. Die weibliche Referenz enthält getrennte männlich abgeleitete und Spender-Muskel-Gruppen und ist kein unabhängig vollständiges weibliches Präparat.
- `anatomie.html` bleibt ein älterer Standalone-Einstieg mit einem externen einzelnen `body.glb`; er ist nicht der kanonische Hauptviewer.
- Der dormant lokale Paket-Loader unter `models/loader.js` erwartet weiterhin `models/manifest.json` und `models/sources.json`. Diese Dateien fehlen; daher bleibt dieser zusätzliche GLB-Paketpfad ausdrücklich nicht freigegeben. Das beeinträchtigt nicht die separat integrierten und getesteten 179-GLB-/Human-Atlas-Viewer.

**CI-Nachweise:**
- PR #153: Merge-Commit `65586ecc2d4600e48d9c14424cde6d1343ff6dbb`; Inventar-/Chromium-Workflow [#48850867652](https://github.com/haldoaios-Official/HalDo/actions/runs/48850867652) erfolgreich.
- PR #164: Merge-Commit `d947922d8ce598fa9c08779c5b63b6287607c70d`; Human-Atlas-/Browser-Workflow [#48893587654](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587654) erfolgreich mit 27/27 Anatomy-Browserprüfschritten; Inventar-/Skelett-Workflow [#48893587693](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587693) erfolgreich mit 179/179 GLBs und regionaler Quell-/Importregression.
- Die PR-Läufe übersprangen den Pages-Live-Smoke-Test. Sie beweisen den dokumentierten Browser-/Quellumfang, nicht den aktuellen Live-Deploy, klinische Eignung oder vollständige Anatomie.

**Noch offen:** unabhängig vollständige weibliche Anatomie; lückenlose regionale Haut-/Unterhaut-/Faszien-/Muskel-/Gelenk-/Band-/Knorpelabdeckung; vollständige Organ-, Gefäß-, Nerven- und Lymphsystemabnahme; pädiatrische Ganzkörperprofile; Schwangerschaft/Fetus-Vollmodell; Quellraumregistrierung zwischen getrennten Editionen; FPS-/Frame-Time-/RAM-/Mobilgeräte-/Offline-Abnahme; vollständige Tastatur-/Screenreader-Freigabe; unabhängige fachliche Prüfung.

**Abnahmestatus bleibt PARTIAL.** Kein erfolgreicher Einzeltest wird als vollständige Anatomie-Freigabe ausgegeben.

**Ziel:** vollständige erwachsene männliche und weibliche Körper mit Haut/ohne Haut, Schichten, Faszien, Fett, oberflächlicher/tiefer Muskulatur, Skelett, Gelenken, Organen, Gefäßen, Nerven und relevanten Organsystemen; separate Neugeborenen-/Baby-/Kleinkind-/Kinderprofile nur mit passenden altersgerechten Quellen. Die persönliche HalDo-Männerfigur erhält eine separate Gesicht-/Avatar-Schicht auf einem anatomisch geprüften Modell und wird nicht als individueller medizinischer Körperscan dargestellt.

**Quellenrecherche:** BodyParts3D 4.0/DBCLS, Human Reference Atlas/HuBMAP, Z-Anatomy und gesonderte pädiatrische Quellenkandidaten werden pro Asset, Edition, Lizenz, Referenzraum und Änderungsstatus geprüft. Eine Datenbanklizenz gilt nicht automatisch für eingebettete Fremdassets.
## 19. HalDo Musik Studio Pro Max Professional – KI-Songproduktion und vollständige DAW (04.12.2026)

Der vollständige Funktionsplan, aktuelle Ist-Stand, Sprach-/Instrumentenmatrix und Modellkandidat sind in [docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md](./docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md) sowie im Produkt-Roadmap-Backlog, Abschnitte 5, 15, 17 und 20 dokumentiert.

**Aktuell auf main vorhanden:** acht Synth-/Drum-Spuren, 16-Step-Sequencer, Piano Roll, Patternverwaltung, acht Takte Arrangement, Web Audio Wiedergabe, Mixer, Delay/Reverb, Audio-Dateiimport in IndexedDB, WAV- und MIDI-Export, Autosave und ZIP-Projekttransfer mit Audiodateien. Ein veralteter Hinweis im Audio-Dateien-Tab, dass ZIP-Transfer erst später käme, wurde korrigiert.

**Noch nicht vorhanden/nicht nachgewiesen:** KI-Song-Generierung, umfassende Sample-/Soundfont-Instrumente, Mikrofon-/Line-Aufnahme, echtes MIDI-Input, MIDI-Import, echte Gesangsspuren, persönliche Voice-Generation, Duett/Chor, professionelle EQ-/Kompressor-/Automation-/Masteringkette und vollständige Sprachen-/Dialektabnahme.

**Recherchierter KI-Kandidat:** ACE-Step 1.5 (Modellkarte nennt MIT-Lizenz, Text-to-Music und 50+ Sprachen; separate Diffusers-Dokumentation nennt 48-kHz-Stereo und mehrsprachige Lyrics). Das ist ein Modellkandidat, kein bereits angeschlossener HalDo-Provider. Kurmanji, Sorani, Badini, Gorani/Hawrami, Hebräisch und Latein müssen mit realen Lyrics-/Audio-Tests separat nachgewiesen werden. Das Modell muss über ein sicheres Backend/lokalen Inferenzdienst laufen, nicht im öffentlichen Pages-Frontend.

## 20. Gemeinsame HalDo-Sprachen- und Voice-Ziele (04.12.2026)

Die gemeinsamen Sprachen-/Voice-Regeln werden in [docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md](./docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md) und Abschnitt 21 von [docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md](./docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md) geführt.

Sprachen sollen in allen relevanten A–Z-Apps verfügbar sein: Deutsch, Englisch, Kurmanji, Sorani, Badini, Gorani/Hawrami, Hebräisch, Arabisch, Persisch, Chinesisch, Japanisch, Koreanisch, Latein und weitere. Êzîdî-Kontext und Terminologie werden separat als Kultur-/Wissensprofil gepflegt; nicht automatisch als ein allgemeiner Sprachcode behandelt.

UI-Übersetzung, Wissensinhalte, STT, TTS, Live-Übersetzung, Songtexte, KI-Gesang und persönliche Stimme sind eigene Capability-Zeilen. Die Verfügbarkeit eines Modells für 50+ Sprachen beweist nicht, dass jede Dialekt-/Gesangs-/TTS-Funktion funktioniert. Die gemeinsame HalDo-Voice- und AI-Schicht zeigt Quelle/Provider, getestete Sprache, Rechte und Offline-Status. Private Stimmproben bleiben geschützt und dürfen nicht in öffentliche Frontenddateien gelangen.



### 18.1 Open Anatomy 3D – leichter sekundärer Körpermodell-Kandidat

Am 04.12.2026 wurde [MervinR07/open-anatomy-3d](https://github.com/MervinR07/open-anatomy-3d) als konkreter Startkandidat für den ersten zusammenhängenden männlichen/weiblichen Ganzkörper-Viewer geprüft (Source-Commit \`c050aa7b1bc56ceed668199b01ea017341928d7b\`). Das Paket enthält ein männliches GLB von ca. 7.6 MB, ein weibliches GLB von ca. 8.1 MB und einen Katalog mit 147 Strukturgruppen über Haut, Skelett, Muskeln, Organe, Gefäße, Nerven und Gelenk-Hotspots. Code ist MIT, Modelle/Katalog sind CC BY 4.0; Attribution muss übernommen werden.

**Grenze:** Dies ist kein vollständiger A–Z-Strukturatlas. Gruppen wie Muskeln/Organe sind teilweise zusammengefasst. Das weibliche Modell kombiniert MakeHuman-Oberfläche, angepasste BodyParts3D-Geometrie und weibliche HuBMAP-Organe; es ist kein vollständig unabhängig gescannter weiblicher Körper. Keine Kinder-/Neugeborenenmodelle. Beide GLBs nutzen Meshopt-Kompression, die in HalDo korrekt geladen und getestet werden muss.

**Status:** Recherche/Kandidat, nicht heruntergeladen oder integriert. Wegen der 147 Strukturgruppen bleibt es eine einfach zu integrierende sekundäre GLB-Alternative; die detailliertere Human-Atlas-Datenbasis aus Abschnitt 18.2 ist für männliche Anatomie zu priorisieren. Vollständiger Vergleich in [docs/HALDO_3D_ANATOMY_MASTERPLAN.md](./docs/HALDO_3D_ANATOMY_MASTERPLAN.md).


## 18.2 Human-Atlas – priorisierte detaillierte Datenbasis für den ersten männlichen Ganzkörper (04.12.2026)

Die Recherche von [slorksmo/Human-Atlas](https://github.com/slorksmo/Human-Atlas) hat eine deutlich detailliertere Basis als die beiden GLB-Körperkandidaten geliefert:
- männliche Referenz: 2.234 einzelne BodyParts3D-Meshes, 3.432 benannte FMA-Konzepte, 15 Systeme, 15 Binär-Chunks;
- weibliche Referenz: 1.220 auswählbare Gruppen und 1.439 Konzepte, aber eine ausdrücklich unvollständige Zusammenstellung;
- Daten CC BY 4.0 mit vollständiger Attribution, Viewer-Code MIT.

Der männliche Datensatz ist als erster detaillierter Körper zu priorisieren. Der weibliche Datensatz enthält 180 klar gekennzeichnete männlich abgeleitete Knochen und 76 Beinmuskeln aus einer zweiten weiblichen Referenz; seine eigentliche HuBMAP-Quelle enthält keinen vollständigen Schädel/Rippen-/Arm-/Hand-/Fußknochen- und Muskelbestand. Diese Strukturen müssen separat markiert bleiben und dürfen nicht als ursprüngliche weibliche Anatomie gelten.

Die Daten sind ein Bildungs-/Visualisierungsatlas, kein klinisches Diagnosesystem. Das Quellprojekt verwendet React/TypeScript und einen eigenen Chunk-/Three.js-Renderer; HalDo soll nur geprüfte Daten/Attribution und den nötigen Renderer-Vertrag in die bestehende Haupt-Shell überführen, keine parallele App-Shell. Die 15 Chunks je Profil müssen lokal und lazy geladen werden. Vollständiger Import-/Testplan: [docs/HALDO_3D_ANATOMY_MASTERPLAN.md](./docs/HALDO_3D_ANATOMY_MASTERPLAN.md), Abschnitt 10.

**Status:** geprüftes Datenkandidat-Projekt, nicht heruntergeladen oder in HalDo integriert. Die bestehende 11-Wirbel-Teilansicht bleibt bis zu einer erfolgreich getesteten neuen Viewer-Integration unverändert verfügbar.

## 21. HalDo Clone Pro Max Professional – eigene Stimme, persönliche Bilder und lebendige HalDo-Identität (04.12.2026)

**Fach-Masterplan:** [docs/HALDO_CLONE_PRO_MAX_MASTERPLAN.md](./docs/HALDO_CLONE_PRO_MAX_MASTERPLAN.md)

Der Nutzer wünscht ausdrücklich eine eigenständige **HalDo Clone Pro Max Professional App**. Sie soll seine gespeicherten persönlichen Bilder und – nach sicherer Aufnahme/Verifizierung – seine eigene Stimme als persönliche HalDo-Identität verwalten. Zielvarianten sind menschlich, goldener Engel, Android/Roboter, Cyborg, Musik-Performer, Video-Darsteller und Lernbegleiter. Die lebendige Präsenz soll mit HalDo AI/KI und Jarvis sprechen, zuhören, antworten, unterhalten und freigegebene Anweisungen umsetzen.

### Verifizierter Ausgangsbestand

- haldo-clone.html existiert als alte eigenständige HTML-Seite; project-catalog.json führt sie als standalone-entry. Sie ist keine nachgewiesene vollständige App-Registry-/A–Z-Integration.
- Der Legacy-Code erlaubt Foto-Upload und einfache Canvas-Bewegungen. Das ist noch kein echter 3D-Avatar und keine phonembasierte Lip-Sync.
- Die alte Spracherkennung ist fest auf Deutsch ausgelegt; der TTS-Fallback nutzt deutsche Browserstimmen. Eine vollständige Sprach-/Dialektmatrix ist nicht vorhanden.
- Eine fest hinterlegte Voice-ID ist vorhanden, aber ihre Zuordnung zu einer verifizierten eigenen Stimme ist nicht bewiesen.
- Legacy-Chat-/Cloud-/Provider-Key-Pfade weisen Sicherheitsrisiken auf. Sie dürfen nicht produktiv weiterverwendet werden, bevor Schlüssel-/Cloudpfade geprüft, widerrufen/rotiert und durch eine sichere Backend- oder lokale Architektur ersetzt sind.

### Verbindliche Architektur

- Clone Pro Max verwaltet persönliche Bild-/Stimmprofile, Trainings-/Freigabeinformationen und Tests.
- HalDo Voice Hub / AI Voice Core bleibt der gemeinsame STT-/TTS-Transport für alle Apps; keine separate Sprachengine pro App.
- Jarvis bleibt Assistent/Skill-Router, Living Identity bleibt Avatar-Präsenz. Gemeinsame Schnittstellen statt konkurrierender Systeme.
- Gesungene Vocals werden in einer eigenen KI-Musik-/Singing-Engine erzeugt; normale TTS-Voice-Clones sind nicht automatisch Gesangsstimmen.
- Die eigene HalDo-Identität kann in Welcome, Jarvis, Musik, Video, Anatomie/Arztbuch, Router, K.I.T.T., Kamera und weiteren Apps auftreten. Sie erhält keine fremden App-/Geräterechte.

### Sprachziele und Grenzen

Deutsch, Englisch, Kurmanji, Sorani, Badini, Gorani/Hawrami, Êzîdî-Kontext, Hebräisch, Chinesisch, Japanisch, Latein und weitere Sprachen werden als Zielmatrix geführt. UI-Übersetzung, STT, TTS, Voice Clone, Lyrics und KI-Gesang sind getrennte Fähigkeiten. Die derzeit recherchierten Providerlisten bestätigen nicht alle gewünschten Dialekte: Gorani/Hawrami und Latein bleiben bei den aktuell geprüften TTS-Kandidaten offen; die Professional-Voice-Clone-Erstellung bei ElevenLabs schließt Sorani derzeit aus. Jede Sprache wird einzeln getestet.

**Status:** Geplant mit vorhandener Legacy-Seite als Migrationsgrundlage. Keine neue Registry-Kachel und keine App-Freigabe, bevor ID-/Duplikatprüfung, Sicherheitsbereinigung, echte Sprach-/Stimmtests und Haupt-Shell-Integration bestanden sind. Persönliche Rohbilder und Voice-Daten werden nicht öffentlich ins Repository kopiert.


---

## 22. Gemeinsame A–Z-Integration: Welcome, persönliche Identität, Voice, AI, Jarvis und Fach-Apps (04.12.2026)

Der verbindliche Integrationsmasterplan wurde ergänzt: [docs/HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md](./docs/HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md).

**Ziel:** Jede geplante A–Z-App bleibt eigenständig und wird über denselben geprüften HalDo-Vertrag mit Welcome, Identity/Living Identity, Voice Hub, AI Core und Jarvis/Skill-Router verbunden. Es gibt keine doppelten Voice-, Welcome-, Jarvis- oder Identity-Kerne. Fachliche Daten bleiben in ihrer jeweiligen App, und nicht verbundene Geräte-/Provideraktionen bleiben als nicht verfügbar markiert.

**Welcome und persönliche Bilder:** v161/v163/v164 und `logo.png` bleiben die vorhandene Grundlage. Das aktuelle goldene Engelmotiv ist SVG/CSS und noch keine persönliche fotorealistische Engel- oder 3D-Ganzkörpervariante. Die gespeicherten Referenzansichten liegen noch nicht als öffentliche Bilddateien im Repository. Original-`logo.png` wird nicht überschrieben; private Rohbilder werden nicht ungefragt veröffentlicht.

**HalDo 3D Anatomie:** Der aktuelle Haupt-Viewer umfasst elf Wirbelsäulen-/Halswirbel-GLBs. Der detaillierte männliche Human-Atlas mit 2.234 Meshes/3.432 FMA-Konzepten ist der erste Integrationskandidat, noch nicht in HalDo importiert. Die weibliche Referenz hat bekannte Lücken und gemischte Datenherkunft; Kinderprofile benötigen eigene altersgerechte Modelle. Die persönliche HalDo-Gesichtsschicht bleibt getrennt vom anatomischen Datensatz.

**HalDo Musik Studio:** Sequencer, Piano Roll, 8-Takt-Arrangement, Mixer, Audioimport, WAV-/MIDI-Export und Projektportabilität sind vorhanden. KI-Songgenerierung, Vocal-/Singing-Engine, eigene Stimme, Mikrofon-/Line-Aufnahme, MIDI-Import und weitergehende professionelle DAW-Funktionen bleiben offen. ACE-Step 1.5 ist ein recherchierter, nicht verbundener Backend-Kandidat. Der geplante Ablauf ist Text/Songidee → Sprache/Genre/Stimmung/Instrumente → AI-Audio → editierbare DAW-Tracks → Mix/Export.

**Reihenfolge:** 1) App-Vertrag und Start-/Welcome-Tests; 2) sichere persönliche Bild-/Identity-Integration; 3) männlichen Anatomieatlas importieren und validieren; 4) KI-Musikgenerator als separaten Dienst testen und mit der DAW verbinden; 5) Clone/Voice/Jarvis sowie weitere A–Z-Apps über dieselben Schnittstellen anbinden; 6) Sprach-, Mobile-, Sicherheits- und Regressionstests für jede App.

Keine dieser Planergänzungen ist ein Nachweis, dass die genannten offenen Funktionen bereits implementiert sind. Maßgeblich bleibt das [App Acceptance Gate](./docs/HALDO_APP_ACCEPTANCE_GATE.md).


---

## 22. Gemeinsame A–Z-Integration: Welcome, persönliche Identität, Voice, AI, Jarvis und Fach-Apps (04.12.2026)

Der verbindliche Integrationsmasterplan wurde ergänzt: [docs/HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md](./docs/HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md).

**Ziel:** Jede geplante A–Z-App bleibt eigenständig und wird über denselben geprüften HalDo-Vertrag mit Welcome, Identity/Living Identity, Voice Hub, AI Core und Jarvis/Skill-Router verbunden. Es gibt keine doppelten Voice-, Welcome-, Jarvis- oder Identity-Kerne. Fachliche Daten bleiben in ihrer jeweiligen App, und nicht verbundene Geräte-/Provideraktionen bleiben als nicht verfügbar markiert.

**Welcome und persönliche Bilder:** v161/v163/v164 und `logo.png` bleiben die vorhandene Grundlage. Das aktuelle goldene Engelmotiv ist SVG/CSS und noch keine persönliche fotorealistische Engel- oder 3D-Ganzkörpervariante. Die gespeicherten Referenzansichten liegen noch nicht als öffentliche Bilddateien im Repository. Original-`logo.png` wird nicht überschrieben; private Rohbilder werden nicht ungefragt veröffentlicht.

**HalDo 3D Anatomie:** Der aktuelle Haupt-Viewer umfasst elf Wirbelsäulen-/Halswirbel-GLBs. Der detaillierte männliche Human-Atlas mit 2.234 Meshes/3.432 FMA-Konzepten ist der erste Integrationskandidat, noch nicht in HalDo importiert. Die weibliche Referenz hat bekannte Lücken und gemischte Datenherkunft; Kinderprofile benötigen eigene altersgerechte Modelle. Die persönliche HalDo-Gesichtsschicht bleibt getrennt vom anatomischen Datensatz.

**HalDo Musik Studio:** Sequencer, Piano Roll, 8-Takt-Arrangement, Mixer, Audioimport, WAV-/MIDI-Export und Projektportabilität sind vorhanden. KI-Songgenerierung, Vocal-/Singing-Engine, eigene Stimme, Mikrofon-/Line-Aufnahme, MIDI-Import und weitergehende professionelle DAW-Funktionen bleiben offen. ACE-Step 1.5 ist ein recherchierter, nicht verbundener Backend-Kandidat. Der geplante Ablauf ist Text/Songidee → Sprache/Genre/Stimmung/Instrumente → AI-Audio → editierbare DAW-Tracks → Mix/Export.

**Reihenfolge:** 1) App-Vertrag und Start-/Welcome-Tests; 2) sichere persönliche Bild-/Identity-Integration; 3) männlichen Anatomieatlas importieren und validieren; 4) KI-Musikgenerator als separaten Dienst testen und mit der DAW verbinden; 5) Clone/Voice/Jarvis sowie weitere A–Z-Apps über dieselben Schnittstellen anbinden; 6) Sprach-, Mobile-, Sicherheits- und Regressionstests für jede App.

Keine dieser Planergänzungen ist ein Nachweis, dass die genannten offenen Funktionen bereits implementiert sind. Maßgeblich bleibt das [App Acceptance Gate](./docs/HALDO_APP_ACCEPTANCE_GATE.md).


## 23. Repository-Struktur- und Pfad-Audit (04.12.2026)

Der konkrete Ordner-/Script-Pfad-Audit ist in [docs/HALDO_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md](./docs/HALDO_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md) dokumentiert. Die Haupt-Shell bleibt die Root-`index.html`; migrierte App-Quellen liegen unter `HalDo/apps/<app-id>/` und werden von ihr über `./HalDo/apps/<app-id>/...` geladen. Gemeinsam genutzte Katalog-/Acceptance-Dateien bleiben im Repository-Root.

Am 04.12.2026 wurde eine byteidentische Fehlkopie unter `HalDo-main/js/` entfernt, der Projektkatalog konsistent auf 831 Einträge angepasst, falsche `./apps/...`-Verweise in App-Readmes/Testvertrag berichtigt und die doppelte A–Z-Integrationssektion in der Root-README bereinigt. PR #68 und #69 sind die tatsächlich gemergten Medien-/Core-Ordner-Migrationen. Die ältere Jarvis-Migration PR #71 und die ältere Fitness-Migration PR #70 bleiben geschlossen/unmerged; PR #72 bleibt bis zu einem echten Chromium-/CI-Nachweis Draft. Nicht migrierte Root-/Inline-Apps werden nicht pauschal verschoben oder gelöscht.


## 24. Zentraler A–Z-Produktkatalog und dauerhaftes Projektgedächtnis (06.12.2026)

Der verbindliche, vollständige Navigationsindex für alle geplanten, gewünschten, registrierten und noch offenen Apps liegt ab sofort in [docs/HALDO_AZ_PRODUCT_CATALOG.md](./docs/HALDO_AZ_PRODUCT_CATALOG.md). Das maschinenlesbare Gegenstück liegt in [haldo-az-product-catalog.json](./haldo-az-product-catalog.json). Das JSON wird durch [scripts/test-az-product-catalog.mjs](./scripts/test-az-product-catalog.mjs) und den Workflow `Validate HalDo A-Z Product Catalog` auf Kategorien, Zielkapazität, App-IDs und Duplikate geprüft.

Die Liste hält 26 Kategorien und 375 Sollplätze von den tatsächlich registrierten Apps getrennt. Im geprüften Quellstand ergeben sich 72 statische Basis-Apps und 19 dynamische Registry-Apps (91 Runtime-IDs), 134 eindeutige Kategorie-Zuordnungen, 43 geplante IDs ohne Runtime-Registry-Eintrag und 241 noch nicht einzeln benannte Sollplätze. Diese Kennzahlen sind keine Fertigstellungsquote.

**Verbindliche Pflegepflicht:** Jede neue Nutzeridee, App, Funktion, Umbenennung, ID-Änderung, Modul-Migration und Abnahme wird im Markdown- und JSON-Katalog aktualisiert. Der Katalog ersetzt weder die technischen Detail-Roadmaps noch die commitgenauen Abnahmebelege; er verlinkt sie und verhindert konkurrierende App-Listen. Unbenannte Sollplätze bleiben unbenannt, bis eine echte Anforderung vorliegt.


## 25. Nutzerauftrag 06.12.2026 – vollständiges A–Z-Projektgedächtnis und lebendige persönliche Identität

Der Nutzer verlangt, dass alle bekannten geplanten und gewünschten Apps, die ursprüngliche Kern-App-Liste, Zusatzideen, Detailanforderungen, offenen Punkte und Statusinformationen dauerhaft im HalDo-Projekt gespeichert und für jede weitere Entwicklung vorliegen. Die kanonische Übersicht ist [docs/HALDO_AZ_PRODUCT_CATALOG.md](./docs/HALDO_AZ_PRODUCT_CATALOG.md); ihr maschinenlesbares Gegenstück ist [haldo-az-product-catalog.json](./haldo-az-product-catalog.json). Es wird keine konkurrierende App-Liste angelegt. Die 26 Kategorien und 375 Sollplätze bleiben vom tatsächlich registrierten Runtime-Bestand getrennt; die 241 noch nicht einzeln benannten Plätze werden nicht mit erfundenen Ideen aufgefüllt.

Die sechs persönlichen Identitätsrollen sind HalDo AI, HalDo KI, HalDo Jarvis, HalDo Cyborg, HalDo Roboter und HalDo Hologramm – jeweils mit dem vollständigen Produktnamen „HalDo … Pro Max Professional“. PR #92 (Welcome-Rollenwahl) und PR #93 (persönliches Foto-Layer im Living Avatar, gemeinsamer Voice Hub, Identity-Zustände) sind auf main integriert. Der Foto-Avatar-Browserablauf bestand mit 10/10 Prüfschritten. Das ist ein 2D-Foto-Layer mit Rollenprofilen, keine vollständigen 3D-Avatare oder echte Lippen-Synchronisation.

**Ziel für die weitere Interaktion:** natürliche Ansprache wie „HalDo“/„Hallo HalDo“, nutzerfreigegebene Spracheingabe, Intent-/Kontextverarbeitung, Antworten, Bearbeitung unterstützter App-Inhalte und Ausführung klar berechtigter Aktionen. Der gemeinsame Voice Hub übernimmt STT/TTS; Jarvis routet nur registrierte Skills; Fach-Apps bleiben Eigentümer ihrer Daten. Wake-Word/Listening muss ausdrücklich aktiviert sein und sichtbar bleiben. Sensible, externe oder destruktive Aktionen brauchen Vorschau/Bestätigung; keine beliebige Shell-/Code-Ausführung und kein heimliches Dauerhören.

Vor jedem weiteren Entwicklungsschritt werden aktueller main-Stand, offene PRs, A–Z-Katalog, Fach-Roadmap, Inventar, Acceptance Gates und betroffene App-Pläne gelesen. Danach werden Markdown und JSON gemeinsam aktualisiert. Der Status „fertig“ bleibt ausschließlich dem vollständigen Funktions- und Abnahmenachweis vorbehalten.

**Nächste Produktprioritäten bleiben:** P0 HalDo 3D Anatomie Pro Max Professional und HalDo Arztbuch Pro Max Professional; danach der Ausbau von Living Identity/Jarvis/Voice, Musik Studio Pro Max und Video Studio Pro Max, gefolgt von den übrigen konkret benannten A–Z-Plan-IDs und den weiteren ausdrücklich gewünschten Apps.


## Fitness Pro — kanonischer Modul-Port auf aktuellem main (16.12.2026)

Der bisherige Inline-Fitness-Block wird in den Integrationsbranch durch das kanonische Modul `HalDo/apps/fitness/haldo-fitness.js` ersetzt. Die bestehende A–Z-ID `fitness` in Kategorie D bleibt dieselbe ID und wird genau einmal dynamisch registriert. Der alte Inline-Code wird entfernt; dadurch gibt es nur eine Quelle für die App-Implementierung.

Die lokale Datensicherheit bleibt begrenzt und nachvollziehbar:
- Der Legacy-Schlüssel `haldo_haldo_fitness_v1` bleibt lesbar und wird als Migrationsquelle nicht gelöscht.
- Die neue App verwendet den app-scoped Schlüssel `haldo_fitness:state`.
- Es gibt keine automatische Cloud-Synchronisierung und keine Übertragung an einen externen Dienst.
- Ein Erfolgston wird nur nach bestätigtem lokalem Speichern ausgelöst; fehlgeschlagene Speicherungen dürfen keinen Phantom-Eintrag erzeugen.
- Der Fitness-Browsertest prüft Launcher, Training, Schritte, Wasser, Gewicht, Verlauf, Export, Reload und 390-px-Layout.

**Statusgrenze:** Die Registry wird auf 93 Apps erhöht und die Zahl der noch unregistrierten A–Z-IDs sinkt auf 41. Das ist keine Fertigmeldung. Fitness bleibt unfreigegeben, bis alle neun app-spezifischen Release-Gates mit echten Tests belegt sind.

## Arbeitsstand 17.12.2026 – Kommunikation, Emoji und Song Studio

Der folgende Ausbau liegt ausschließlich im Feature-Branch \`feat/haldo-chat-emoji-pro-max-20261217\`; er ist noch kein Bestandteil des öffentlichen \`main\`-/Pages-Stands.

- Chat Pro erweitert die vorhandene Messenger-Shell um separate Unterhaltungsfenster, Unterhaltungssuche, Gesprächsexport und Emoji-Sticker-Einbettung. Ohne Chat-Serveradapter wird lokal gespeichert und ausdrücklich nicht als zugestellt markiert.
- Emoji Pro Max verwendet die freigegebenen HalDo-Porträts, mehrstufige Handlungsfolgen, Gedankenblasen, lokale Bibliothek und SVG-/PNG-Export mit eingebetteten Fotos. Die natürliche Textzuordnung ist noch kein KI-Bildmodell.
- Musikstudio erhält eine neue Song-Composer-Ansicht; Songidee, Lyrics, Sprache, Genre, Stimmung, Gesangsform und Instrumente werden im bestehenden Projektentwurf gespeichert. Ein sicherer Adaptervertrag für Lyrics- und Audioerzeugung ist vorgesehen.
- Der produktive KI-Musikprovider ist noch nicht angeschlossen. Der aktuelle Chromium-Testadapter beweist ausschließlich die technische Service-zu-DAW-Importkette, keine echte Songgenerierung oder Sängerstimme.
- Die funktionierende native DAW, Mikrofonaufnahme, Audiodecodierung, lokale IndexedDB-Medienablage, WAV-/MIDI-Export und ZIP-Projektportabilität bleiben die Basis; keine zweite Musik-Engine wird angelegt.

**Release-Regel:** Erst nach bestandenen PR-Workflows und geprüften echten Browserabläufen darf dieser Arbeitsstand nach \`main\` übernommen und auf Pages als verfügbar bezeichnet werden.

### Musikstudio-Nachtrag 17.12.2026 – Text zu lokaler Instrumental-Skizze
- Der Song-Composer erstellt aus der Beschreibung/Lyrics einen lokalen, editierbaren Acht-Takt-Instrumental-Entwurf aus Intro, Strophe, Refrain und Bridge.
- Die Noten/Patterns werden im vorhandenen Musikprojekt gespeichert, über die vorhandene Web-Audio-Engine abgespielt und als WAV/MIDI ausgegeben.
- Der Ablauf produziert keine menschliche oder KI-Gesangsstimme und verwendet noch keine Original-Samples der gewählten traditionellen Instrumente.
- Ein echter KI-Lyrics-/Audio-Provider bleibt backendseitig offen; ohne Adapter bleiben KI-Tasten gesperrt.



## PR #289 – aktueller verifizierter Kandidatenstand (18.12.2026)

Der aktuelle Feature-Branch `feat/haldo-chat-emoji-pro-max-20261217` wurde auf dem exakten Commit `de5daef6c56027fa9194e958db61b0991b0453ad` geprüft. Alle **19/19 PR-Workflows** sind erfolgreich; 0 fehlgeschlagen. Der Branch liegt 382 Commits vor und 0 hinter `main`.

- Chat Pro: app-spezifische Mehrfenster-/lokale Nachrichtenprüfungen bestehen; Zustellung bleibt lokal, solange kein echter Chat-Serveradapter vorliegt.
- Emoji Pro Max: persönliche HalDo-Porträts, Handlungssequenz, Gedankenblase, portabler SVG-/PNG-Sticker, lokaler AES-GCM-Szenen-Tresor und Fehler-/Migrationspfade geprüft. Die lokale Wortzuordnung ist keine Bild-KI.
- Musikstudio: bestehende DAW bleibt erhalten; Songidee/Lyrics erzeugen lokal editierbare Instrumentalpatterns und Piano-Roll-Melodien, WAV/MIDI und ZIP-Projekte wurden geprüft. Keine KI-Singstimme oder produktive Text-to-Music-Engine ohne Backend.
- NVDA: 13/13 echte Sprachausgaben über acht Apps; darin die neuen Emoji- und Song-Composer-Felder.
- Anatomie: 34/34 Browserchecks und 179/179 geladene GLB-Teile; die Quellraum-/Viewer-Tests sind keine klinische Freigabe.

**Release-Grenze:** 0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte und 86 Apps mit offenen individuellen Abnahmepunkten; alle neun Release-Gates pro Teilnachweis bleiben offen. PR #289 bleibt Draft und ungemergt. `main` und GitHub Pages wurden nicht geändert.


## PR #289 – aktueller verifizierter Code- und Abnahmestand (18.12.2026)

Der Feature-Branch `feat/haldo-chat-emoji-pro-max-20261217` bestand auf Code-Head `7914469590ff0b289088ac7ba192acb49932dc6a` alle **19/19 GitHub-Actions-Workflows**. Der PR lag beim Abruf 399 Commits vor und 0 hinter `main`; er blieb Open · Draft · ungemergt.

Die aktuellen Browsernachweise umfassen:
- Anatomy: 34/34 kanonische Browserprüfungen; 11/11 Skelett-/Quellraumprüfungen; 179/179 lokale GLB-Teile im sichtbaren WebGL-Viewer.
- Experience: 38/38 Chromium-, 31/31 dynamische Accessibility-, 3/3 Shell-Accessibility- und 5/5 native Autofill-Prüfungen; Chat Pro und Emoji Pro Max sind als getrennte Teilnachweise erfasst.
- Media Studios: 33/33 Kern-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätsprüfungen; kein produktiver KI-Song-/Stimmprovider.
- NVDA: 13/13 echte Sprachausgaben über acht Apps.
- Inventory: 1.009/1.009 Dateien und Byte-Größen; index.html Strukturprüfung 3/3; Live-Pages-Smokes prüfen ausschließlich die bereits veröffentlichte `main`-Website.

**Keine Freigabehoch stufung:** 0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte und 86 Apps mit offenen individuellen Abnahmepunkten; alle neun Release-Gates je Teilnachweis bleiben offen. Diese Dokumentations-/Evidenzaktualisierung benötigt einen eigenen frischen 19-Workflow-Lauf. PR #289 bleibt Draft und ungemergt; `main` und GitHub Pages bleiben unverändert.


## PR #289 – aktueller vollständig geprüfter Code- und Abnahmestand (18.12.2026)

Der Feature-Branch `feat/haldo-chat-emoji-pro-max-20261217` bestand auf Code-Head `6ada7fd41cb368fabc1f3e45f68219b94e11ae96` alle **19/19 GitHub-Actions-Workflows**; 0 fehlgeschlagen, 0 aktiv. Der PR lag beim Abruf 401 Commits vor und 0 hinter `main`; er blieb Open · Draft · ungemergt.

Die aktuellen Nachweise umfassen:
- Anatomy: 34/34 kanonische Browserprüfungen; 179/179 lokale GLB-Teile im sichtbaren WebGL-Viewer. Vier Becken-GLBs bleiben separat und quellgetreu; 36 regionale Kandidaten sind SHA-gepinnt und lösen keine unbelegten Landmark-Koordinaten aus.
- Experience: 38/38 Chromium-, 31/31 dynamische Accessibility-, 3/3 Shell-Accessibility- und 5/5 native Autofill-Prüfungen; Chat Pro und Emoji Pro Max sind als getrennte Teilnachweise erfasst.
- Media Studios: 33/33 Kern-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätsprüfungen; der IndexedDB-Fensterschluss-Rollback ist jetzt deterministisch reproduzierbar. Ein produktiver KI-Song-/Stimmprovider ist weiterhin nicht angeschlossen.
- NVDA: 13/13 echte Sprachausgaben über acht Apps.
- Inventory: 1.009/1.009 Katalogdateien und Byte-Größen; index.html Strukturprüfung 3/3; Live-Pages-Smokes prüfen ausschließlich die bereits veröffentlichte `main`-Website.
- Arztbuch: Tresor 7/7, Sicherheitsrandfälle 4/4, Legacy-V1-Kompatibilität 5/5; Patienten-/Fall- und Dokumentenprüfungen bestanden.

**Keine Freigabehoch stufung:** 0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte und 86 Apps mit offenen individuellen Abnahmepunkten; alle neun Release-Gates je Teilnachweis bleiben offen. Diese Dokumentations-/Evidenzaktualisierung benötigt einen eigenen frischen 19-Workflow-Lauf. PR #289 bleibt Draft und ungemergt; `main` und GitHub Pages bleiben unverändert.

## 26. HalDo Multi-User-, Account-, API- und Providerplattform (17.12.2026)

### Verbindlicher Nutzerauftrag
HalDo soll nach Fertigstellung von vielen unabhängigen Menschen genutzt werden können. Ein zentrales HalDo-Konto, eine sichere Sitzung und mandantengetrennte Daten gelten für die gesamte A–Z-App-Familie. Nutzer können später eigene Drittanbieter-Schlüssel verbinden; HalDo kann zusätzlich zentral betriebene Provider bereitstellen. Jede Person erhält eigene private Fotos, Avatar-Profile und – nach ausdrücklicher Einwilligung und Verifizierung – eine eigene Stimme. Halils persönliche Referenzbilder und eine etwaige eigene Stimme bleiben sein privates Profil, nicht der automatische Standard für alle anderen Nutzer.

### Drei getrennte Schlüsselklassen
1. BYOK: Nutzer-eigene Provider-Schlüssel, im externen Provider-Konto erstellt und danach mit dem eigenen HalDo-Konto verbunden.
2. Betreiber-Secrets: von HalDo betriebene Provider-Konten, ausschließlich serverseitig im Secret Store.
3. HalDo-interne API-Tokens: von HalDo ausgegebene Entwickler-/Integrations-Tokens mit Scopes, Ablauf, Quoten, Rotation und Widerruf.

Normale Endnutzer benötigen nicht für jede App einen separaten Schlüssel. Die Apps verwenden einen gemeinsamen authentifizierten Plattformdienst und nur ihre erforderlichen Berechtigungen.

### Identität, Mandanten und Schutz
Zentrales Auth-Gateway, kurzlebige widerrufbare Sitzungen, sichere Cookies, CSRF-/Origin-Prüfung, MFA/Passkeys und Recovery. Serverzugriffe prüfen User, Tenant, Mitgliedschaft, Rolle, App, Scope und Zweck; Client-IDs gewähren keine Rechte. Private Medien liegen in einem zugriffskontrollierten Speicher mit kurzlebigen signierten URLs. Provider-Geheimnisse werden verschlüsselt, nie in Frontend, LocalStorage, URLs oder Logs abgelegt.

### A–Z-Integration
Keine App erhält ein eigenes konkurrierendes Login. Jede App nutzt zentral Auth, Permissions, Provider Registry, Secret Vault, API Gateway, Usage/Billing und Privacy/Audit. Ihre Fachlogik und eigenen Daten bleiben getrennt. Musikgesang, TTS, Voice Clone, Video, Bildgenerierung und STT sind eigene Fähigkeiten mit eigenen Provider-/Sprachtests.

### Priorisierte Phasen
P0 Daten-/Rollen-/Scope-/Threat-Modell; P1 Auth und Sessions; P2 Tenant- und Datenspeicherisolation; P3 BYOK-/Betreiber-Secret-Vault und HalDo-API-Tokens; P4 Plattform-SDK und Account-/Privacy-/Provider-Center; P5 echte Referenz-App mit AI/Jarvis/Voice; P6 A–Z-Migration; P7 Security Review und bewusster Produktionsdeploy.

Ausführlicher Vertrag: docs/HALDO_MULTI_USER_API_PLATFORM_MASTERPLAN.md. Aktueller Ist-Stand: Login, Mandantentrennung und produktiver Provider-Vault sind nicht vorhanden; der Worker bleibt fail-closed.

### Branch-Fortschritt 17.12.2026 – D1-Identitäts-/Provider-Schema
Der Feature-Branch `feat/haldo-account-api-platform-20261217` enthält die erste D1-/SQLite-kompatible Entwurfsmigration `migrations/0001_identity_sessions.sql` plus `scripts/test-identity-schema.py`. Der Entwurf umfasst Accounts, Tenants/Memberships, Sessions/CSRF-Hash, Passkeys/Challenges, Consents, BYOK-Ciphertext mit Envelope-Metadaten, Operator-Secret-Referenzen, Hash-only HalDo-API-Tokens, private Media-Metadaten, Usage und Audit. Der Worker-CI-Vertrag testet das Schema. Die Migration bleibt unapplied, Wrangler hat keine D1-Bindung und kein Auth-/Provider-Endpunkt wird dadurch live.

### Persönliche Identity-/Voice-Profile – Schemafortschritt 17.12.2026
Die Entwurfsmigration enthält jetzt `identity_profiles` für persönliche Porträts und Android-/Cyborg-/Roboter-/Hologramm-/Golden-Angel-/2D-/3D-Varianten sowie `voice_profiles` für getrennte Sprach-, Gesangs-, Dubbing- und Live-Assistant-Profile. Private Medien, Nutzer-Einwilligungen und optionale Provider-Verbindungen sind über Composite Foreign Keys an denselben User-/Tenant-Besitzer gebunden. Profilfreigaben benötigen eine gesonderte Sharing-Einwilligung. Das ist Schema- und Testgrundlage, keine bereits aktive Medien- oder Voice-Clone-Funktion.

### 27. Identity-/Tenant-Schema – Owner- und Consent-Invarianten (17.12.2026)

Die neue D1-Schemamigration ist im Feature-Branch weiter gehärtet: Tenant-Erstellung erzeugt automatisch die aktive Owner-Mitgliedschaft, Tenant-Owner können nicht stillschweigend transferiert/herabgestuft werden, tenant-gebundene Einwilligungen benötigen echte Mitgliedschaft und Identitäts-/Voice-Sharing verlangt jeweils einen gesonderten Zweck-Consent. Widerruf der Profil-Einwilligung deaktiviert das Profil; Widerruf der Share-Einwilligung entfernt die öffentliche/freigegebene Sichtbarkeit. Bei Kontosperre werden aktive Sessions widerrufen. Der Schema-Vertragstest prüft diese Fälle.

**Statusgrenze:** Nur Migration/SQLite-Testvertrag im Draft-Branch. Keine angewendete D1-Migration, kein echter Login, keine laufende Tenant-Autorisierung, keine private Medien-API und kein Provider-Vault. Worker bleibt fail-closed.

### 28. Irreversible Identitäts- und Sicherheitszustände (17.12.2026)

Die Auth-/Identity-Migration schützt nun auch vor Rückgängigmachung sicherheitskritischer Zustände: Challenge-Einmalverbrauch, Passkey-/Session-Identität, Consent-Zweck, Provider-/API-Token-Identität, private Medienbesitzer und Profilquellen bleiben fest. Widerrufe und Löschmarkierungen können nicht einfach zurückgesetzt werden. Änderungen wie Schlüsselrotation, Kontowiederherstellung oder Profil-Neuanlage müssen als neue auditierte Workflows umgesetzt werden.

**Abgrenzung:** Datenbank-Constraints/Trigger und negative SQLite-Tests sind noch kein produktiver Login, keine D1-Bindung, keine Laufzeit-Autorisierung und kein privater Medienservice.

### 29. D1-Migrationspfad – lokaler Wrangler-Test ohne Produktionsbindung (17.12.2026)

Die Identitätsmigration wird nicht mehr nur über Python/SQLite geprüft: Der Worker-CI-Workflow wendet sie auch mit Wrangler auf einer kurzlebigen lokalen D1-Testdatenbank an und führt anschließend PRAGMA foreign_key_check aus. Die Workflow-Testkonfiguration benutzt eine synthetische Datenbank-ID und wird nach dem Lauf entfernt. SQL-Dateien sind über .gitattributes auf LF festgelegt.

**Statusgrenze:** Das ist ein lokaler Migrations-/Schema-Nachweis. Es ist weiterhin keine D1-Produktionsdatenbank, keine aktive Worker-Auth, kein Login und kein Deployment.


## 2026-12-21 – Gesamtprüfung und Entwickler-Werkstatt

Die aktuelle Gesamtprüfung ist als einzelnes versioniertes Dokument unter **docs/HALDO_SYSTEM_AUDIT_MASTERPLAN_2026-12-21.md** geführt und innerhalb von **HalDo Entwickler Pro Max** im Bereich „Gesamtprüfung & Masterplan“ verfügbar. Sie aktualisiert die frühere Welcome-/Living-Identity-, Experience-System-, AI-/Voice- und A–Z-Planung anhand des tatsächlichen main-Quellstands. Historische Abschnitte bleiben nachvollziehbar und werden nicht als aktueller Live-Status missverstanden.

Die neue Prüfung stellt Vollbild-Welcome-Aufrufe, generische Launcher-Fallbacks, Foto-/Logo-Darstellung, mehrschichtige Launch-Hooks, offene A–Z-Prototypen und veraltete Acceptance-Snapshots gegenüber. Laufzeitkorrekturen werden anschließend in getrennten, gezielt getesteten Pull Requests durchgeführt.


### 2026-12-24 – Utility-Workspaces und fünf wiederhergestellte A–Z-Startwege (Draft-Branch)

Die fünf zuvor in der Runtime als nicht startbar erkannten Registry-Einträge `unitconv`, `science-lab`, `heatmap`, `utilities` und `wlan-bt` besitzen jetzt eine gemeinsame Implementierung unter `HalDo/apps/personal/haldo-utility-workspaces.js`. Die Haupt-Shell lädt diese Datei nach dem bestehenden World-Clock-Modul. Die Implementierung verwendet ausschließlich den vorhandenen `H.Win`-Fenstermanager und `H.Store`; der alte, nicht geladene `HalDo.Runtime`-Prototyp wird nicht zusätzlich gestartet.

- **Unit Converter:** lokale Umrechnungen für Länge, Masse, Volumen, Fläche, Zeit, Geschwindigkeit, binäre Datenmengen und Temperatur. Eingaben/Ergebnisse werden auf endliche Zahlen geprüft; Temperaturformeln verwenden Celsius als Zwischenbasis.
- **Science Lab:** 20 lokale Formeln für Mechanik, Wärme, Stoffe, Elektrizität, Geometrie, Optik und Mathematik. Divisionen und positive Größen prüfen ihre Eingaben vor der Berechnung.
- **Habit Heatmap:** read-only Aggregation der vorhandenen `haldo_habits_v1`-Check-ins über `H.Habits.all()` bzw. den vorhandenen HalDo-Store. Es wird nicht mehr ungezielt fremder App-LocalStorage durchsucht.
- **Utilities:** Browser-Netzwerkstatus, Zeitzone, Storage Estimate, Persistenzstatus und Clipboard-Verfügbarkeit. Die optionale Storage-Persistenzanfrage erfolgt nur nach explizitem Nutzerklick.
- **WLAN/Bluetooth:** Browser-Online-Status und unterstützte Network-Information-/Web-Bluetooth-Funktionen. Ein Bluetooth-Geräteauswahldialog wird ausschließlich nach Nutzerklick geöffnet. Die Web-App behauptet weder WLAN-Schaltung noch SSID-/Passwortzugriff. Der Android-Wi-Fi-Fähigkeitsadapter ist weiterhin nicht mit einem ausgelieferten nativen Host verbunden.

Die neue Haupt-Shell-Regression `scripts/test-utility-workspaces-main-shell.mjs` prüft die fünf echten Registry-Starts, die gemeinsamen A–Z-Menüs, Unit-/Temperaturumrechnung, Science-Lab-Eingabegrenzen, die Lesesicht der echten Habits-Check-ins, Browserfähigkeiten, WLAN-/Bluetooth-Grenzen, 390-px-Layout und ungefangene Browserfehler. Der CI-Workflow `.github/workflows/validate-app-inventory-audit.yml` führt Syntax- und Browserprüfung aus; der Registry-weite Desktop-/Mobile-Startaudit verlangt zusätzlich alle fünf IDs als echte geöffnete Fenster.

Die gemeinsame A–Z-Engine unterstützt zusätzlich `data-hde-menu-ignore` für dichte Zellraster. Die Heatmap-Tagesfelder sowie Music-Studio-Sequencer-/Piano-Roll-Zellen bleiben direkt im Editor bedienbar, werden aber nicht als hunderte Einzelaktionen in das gemeinsame Menü aufgenommen. Die Experience- und Media-Studio-Regressionen kontrollieren diese Grenze; echte Export- und Arbeitsbereichsaktionen bleiben auffindbar.

**Statusgrenze:** Die Implementierung und Regression liegen im Draft-Branch `feat/app-menu-startup-welcome-repair-current-main-20261224`. Bis die CI-Läufe auf dem exakten aktuellen PR-Commit abgeschlossen sind, gelten diese fünf Apps als integrierte Testkandidaten, nicht als freigegebene Releases. Es werden keine nativen Funk-/Betriebssystemsteuerungen oder externen KI-Fähigkeiten behauptet.

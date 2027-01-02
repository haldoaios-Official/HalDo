# HalDo A–Z – offene Prüfungen und konsolidierte Entwicklerwerkzeuge

Prüfstand: 02.01.2027 · isolierter Kandidat für strukturierte Meeting-Notizen  
Geprüfte Basis: `main` · `1662a67c04af95e5a8d151b3a0d07e1112acb819` · Branch `feat/meeting-notes-workspace-20270102`  
Quelldateien: `index.html`, `HalDo/apps/work/haldo-meeting-notes.js` und `HalDo/apps/developer-workbench/haldo-developer-workbench.js`  
Maschinenlesbarer Prüfbestand: `haldo-az-id-triage.json`

## Aktueller Kandidatenabgleich – 02.01.2027 (noch nicht in main)

- **Registry:** 70 Basis-IDs + 29 dynamische IDs = **99 eindeutige Runtime-Apps**.
- **A–Z:** 117 eindeutige konfigurierte IDs; 15 eindeutige Laufzeit-Zuordnungen ergänzen die statische Liste, insgesamt **132 eindeutige Kategorie-IDs**.
- **Offene Planung:** **33 IDs** in der Live-Registry weiterhin nicht registriert; zusätzlich bleiben **243 unbenannte Sollplätze** bei 375 geplanten Plätzen.
- **Laufzeit-Soll im Kandidaten:** **99 Platzierungen, 99 eindeutige Registry-Apps**, 0 Kategorieeinträge ohne Registry-ID und 0 Registry-Apps ohne Laufzeit-Kategorie.
- **15 Registry-IDs** erhalten genau eine modul-/systemeigene A–Z-Zuordnung; Meeting bleibt als statische E-Kategorie-ID eingetragen und wird nicht doppelt zugeordnet.
- **Meeting Notes:** Der frühere generische Text-Handler wird durch `HalDo/apps/work/haldo-meeting-notes.js:159` ersetzt. Der neue Arbeitsbereich verwendet dieselbe Registry-ID `meeting`, den bestehenden Speicher `meetings_v1` und das gemeinsame HalDo-Fenstersystem. Alte `body`-Notizen erscheinen weiterhin als Agenda. Neue Felder sind Datum/Zeit, Ort, Teilnehmer, Agenda, Beschlüsse, Aufgaben, Status und Nachverfolgung; Einzel-TXT- und Gesamt-JSON-Export sind vorgesehen.
- Der Meeting-Nachweis bleibt ein technischer Teilnachweis. Kein Cloudversand, keine Kalender-Synchronisierung und kein Mehrbenutzerbetrieb werden behauptet. Die neun individuellen Acceptance-Gates und unabhängige Review bleiben offen.
- **Kompatibilitätsrouten:** `stats2` → `stats` in `index.html:14653`; `workout` → `fitness` in `index.html:14655`.

Diese Kandidatenzahlen beschreiben Registry-/Planungsbestand, keine App-Fertigstellungsquote. Der Branch ist nicht gemergt und hat `main` oder GitHub Pages nicht verändert.

## Historischer Kandidatenabgleich – 01.01.2027

Prüfstand: 01.01.2027 · gestapelter Alias-Konsolidierungskandidat  
Geprüfte Basis: `main` · `a6e776eb6b0b5967bb2d20a29e2f481f24ba58d9` · Prüfbranch `fix/consolidate-stats-workout-aliases-20270101`  
Quelldateien: `index.html` und `HalDo/apps/developer-workbench/haldo-developer-workbench.js`  
Quellprüfung: **41/41 dokumentierte Quellmarker** bestätigt; zusätzlich sind die Kompatibilitätsrouten `stats2` → `stats` und `workout` → `fitness` eindeutig belegt.  
Maschinenlesbarer Prüfbestand: `haldo-az-id-triage.json`

## Ergebnis und Abgrenzung

### Historische Alias-Konsolidierung – 01.01.2027 (nicht aktueller Snapshot)

Die beiden doppelten Produktidentitäten werden im Prüfbranch `fix/consolidate-stats-workout-aliases-20270101` zusammengeführt: `stats2` → `stats` und `workout` → `fitness`. Beide alten IDs riefen jeweils denselben kanonischen Funktionsbaustein auf. Nur die parallelen Registry-Kacheln und A–Z-Platzierungen entfallen; die alten Dispatcher-Routen bleiben erhalten.

- **Registry:** 70 Basis-IDs + 28 dynamische IDs = 98 eindeutige Runtime-Apps.
- **A–Z:** 117 eindeutige konfigurierte IDs; 15 eindeutige Laufzeit-Zuordnungen ergänzen die statische Liste, insgesamt 132 eindeutige Kategorie-IDs.
- **Offene Planung:** 34 benannte IDs ohne Runtime-Registry und 243 unbenannte Sollplätze bei 375 geplanten Plätzen.
- **Laufzeit-Soll im Kandidaten:** 98 Platzierungen, 98 eindeutige Registry-Apps, 0 Kategorieeinträge ohne Registry-ID und 0 Registry-Apps ohne Laufzeit-Kategorie.
- **Kompatibilitätsrouten:** `stats2` → `stats` in `index.html:14653`; `workout` → `fitness` in `index.html:14655`.

Diese Zahlen sind ein Kandidaten-Inventar, keine Freigabe der Apps. Die historische 75er-Wunschliste bleibt erhalten; die beiden Namen werden dort als zusammengeführte Alias-Wünsche verstanden.


**Laufzeitprüfung:** Der Chromium-Test des System Centers lädt die echte Haupt-Shell und prüft nach allen Modulregistrierungen 26 Kategorien, 100 Platzierungen, 100 eindeutige Registry-Apps, 0 Kategorieeinträge ohne Registry-ID und 0 Registry-Apps ohne Laufzeit-Kategorie. Die 14 Modul-Erweiterungen aus Jarvis, v165/v166, Router AI, K.I.T.T., Security Camera AI, DataVault sowie Anwälte, Gesetze und Logo & Patent ergänzen die 119 statischen IDs; zusätzlich kommt der System-Center-Eintrag hinzu. Damit ergeben sich 15 eindeutige Laufzeit-Zuordnungen und 134 eindeutige A–Z-IDs; 34 davon sind bewusst noch nicht als eigenständige Registry-Apps registriert.

Im Main-Snapshot vor diesem Kandidaten standen 34 offene IDs in der A–Z-Kategorisierung. Im aktuellen Meeting-Notes-Kandidaten ist `meeting` durch das strukturierte Modul geklärt; 33 Plan-IDs bleiben ohne eigenen Registry-Eintrag. Vier frühere Entwickler-Triage-Datensätze bleiben unter der kanonischen Workbench-ID `devtools` zusammengeführt: `code-editor`, `terminal`, `debugger` und der alte `devtools`-Launcher. **Ein vorhandener Codebaustein ist nicht automatisch eine fertige App.** Inline-Module, einfache Listen, Link-Sammlungen und Prototypen erhalten keinen Fertigstatus allein durch Datei, `open()`-Methode oder Launcher-Zweig.

Die Tabelle erhält 38 technische Datensätze: 33 offene Kategorie-IDs, einen durch das kanonische Meeting-Modul geklärten Eintrag und vier ausdrücklich als konsolidiert markierte Entwickler-Werkzeuge. Ein ehemaliger Backup-Planplatz wird separat als gelöster Alias `backup` → `backup-recovery` dokumentiert. Sie ist keine vollständige Browser-/Funktionsabnahme aller Einträge.

**Main-Basis vor dem Meeting-Notes-Kandidaten (1662a67):** Die Haupt-Shell enthält 70 Basis-IDs und 28 dynamische Registry-IDs (98 eindeutige Registry-Apps). Die A–Z-Konfiguration umfasst 26 Kategorien und 117 eindeutige statische IDs; 15 weitere IDs kommen über genau eine Modul-Erweiterung hinzu. Damit gibt es 132 eindeutige A–Z-Zuordnungen, davon 34 ohne eigenen Registry-Eintrag. Die vier ehemaligen Entwickler-Triage-IDs `code-editor`, `terminal`, `debugger` und `devtools` sind als zusammengeführte Unterwerkzeuge markiert; `api-tester` bleibt als bestehender Handler/Kompatibilitätsroute verfügbar, wird aber nicht als eigene Registry-App geführt. Der Chromium-Vertrag bestätigt im Main-Bestand 98 Laufzeit-Platzierungen für 98 Registry-Apps und 0 unzugeordnete Registry-Apps. Die Summe von 375 ist die geplante A–Z-Kapazität, nicht die Zahl vorhandener oder fertiger Apps.


**Main-Kennzahlen nach Workbench-Konsolidierung (vor Meeting Notes):** Die 26 Kategorien enthalten 117 eindeutige konfigurierte IDs. Davon fehlten 34 IDs in der Live-Registry; 15 Registry-IDs werden über ihre Module dynamisch genau einer Kategorie zugeordnet. Die vier ehemaligen Entwickler-Einträge sind nicht mehr offene Einzel-Apps, sondern über die eine Registry-ID `devtools` erreichbar. Der separate Kandidatenabgleich oben dokumentiert den neuen Stand mit 99 Apps und 33 offenen Plan-IDs.

**Gelöster Legacy-Altfall (29.12.2026):** `backup` besitzt keinen eigenen Registry-Eintrag und bleibt nicht als zweiter A–Z-Planplatz bestehen. Die vorhandene App `backup-recovery` ist die kanonische Backup-Anwendung. Die frühere `backup.js` wurde im Kandidaten nach vollständiger Referenzprüfung entfernt; der zentrale Dispatcher erhält `backup` als Rückwärtsroute auf `BackupRecovery`. Bestehende lokale Speicher- und Backup-Daten werden durch diese Quellcodebereinigung nicht gelöscht.

**Weitere Alias-Konsolidierung (01.01.2027):** `stats2` wird als kompatible Rückwärtsroute auf `stats` (`H.Stats.open()`) geführt; `workout` wird auf `fitness` (`H.Fitness.open()`) geführt. Beide alten Registry-IDs hatten keinen eigenständigen Funktionskern und erzeugten doppelte AppStore-/A–Z-Einträge. Die ursprünglichen Wünsche bleiben in der historischen 75er-Kernliste erhalten; es werden keine Handler, Fitness-Daten oder Statistik-Daten gelöscht.

- `stats2` → `stats`: Kompatibilitätsroute in `index.html:14653`; keine eigene Registry-ID oder A–Z-Platzierung.
- `workout` → `fitness`: Kompatibilitätsroute in `index.html:14655`; keine eigene Registry-ID oder A–Z-Platzierung.

| ID | Kategorie | Quellbefund | Aktueller Stand | Nächster verbindlicher Schritt |
|---|---|---|---|---|
| `chat` | A · Chat | `index.html:1267` | Der frühe Inline-Chat nutzt feste Schlüsselwort-Antworten und Browser-Sprachfunktionen. Ein einfacher Rechenausdruck läuft über `HalDo.SafeMath`; dieser Handler verwendet kein `eval()`. Ein echter KI-Backendaufruf und persistenter Gesprächsverlauf sind nicht nachgewiesen. | Als regelbasierten Prototyp kennzeichnen; `chat` und `chat-pro` ohne Duplikat kanonisch zuordnen und für echte KI einen sicheren Provider-Adapter mit Streaming, Zeitlimits, Abbruch, Datenschutz und Fehlerfällen testen. |

| `symptom` | D · Symptom-Checker | `index.html:8061` | Kleine fest codierte Schlüsselwort-/Symptomzuordnung. Das ist keine diagnostische KI und die medizinischen Aussagen sind nicht als geprüfter Fachinhalt nachgewiesen. | Bis zur fachlichen Prüfung nicht als medizinische Entscheidungsfunktion freigeben. Warnzeichen, Notfallpfad, Quellen, Datenschutz und Fehlklassifikationen testen. |
| `meds` | D · Medikamente | `index.html:8099` | Enthält nur eine kleine fest codierte Auswahl mit Dosierungs-/Anwendungshinweisen. Eine aktuelle, geprüfte Wirkstoff- und Interaktionsdatenbank ist nicht vorhanden. | Ungeprüfte Dosierungshinweise aus der Anzeige entfernen bzw. fachlich absichern; BfArM/EMA-Quellen, Produkt-/Wirkstoffdaten, Warnungen und Quellenstände definieren. |
| `nutrition` | D · Ernährung | `index.html:8208` | Berechnet BMR/TDEE aus wenigen Eingaben. Plausibilitätsgrenzen, robuste Fehlerzustände und fachliche Kontextinformationen sind nicht belegt. | Eingaben und Grenzwerte validieren, Rechenformel/Einheiten dokumentieren, Ergebnisse als Schätzung erklären und Browserfälle ergänzen. |
| `impfungen` | D · Impfungen | `index.html:8249` | Zeigt eine fest codierte Liste mit allgemeinen Impfterminen. Alters-, Risiko-, Indikations- und Aktualisierungskontext fehlen. | STIKO-/RKI-Quellen und Aktualisierungsdatum festlegen; individuelle Empfehlung nicht simulieren; fachliche Prüfung und Regressionstests ergänzen. |
| `lab` | D · Laborwerte | `index.html:8272` | Zeigt wenige feste Grenzwerte mit Einheiten. Labor-, Alters-, Geschlechts- und Methodenabhängigkeit der Referenzbereiche wird nicht abgebildet. | Laborwertschema mit Einheit, Kontext, Referenzquelle und Datum entwickeln; keine universellen Referenzbereiche behaupten; Tests für Einheiten und Grenzfälle erstellen. |
| `mental` | D · Mental Health | `index.html:8299` | Stellt eine 4-7-8-Atemübung und statische Tipps dar. Es ist kein Krisen-, Therapie- oder klinisches Assessment-Modul; Timer-Cleanup beim Schließen muss geprüft werden. | Timer-Lifecycle und Abbruch testen; Krisenhinweise fachlich prüfen und klar von Therapie/Diagnose abgrenzen. |
| `job-search` | E · Job-Suche | `index.html:9911` | Öffnet externe Jobportale. Es gibt keine integrierte Suche, Suchfilter, gespeicherten Treffer oder Bewerbungsstatus-Verknüpfung. | Entscheiden, ob bewusst Portal-Verzeichnis oder echte Jobsuche. Bei echter Suche Anbieter-/API-Anbindung, Datenschutz, Filter und gespeicherte Suchen entwickeln. |
| `bewerbung` | E · Bewerbung | `index.html:9925` | Erzeugt einen generischen Anschreibentext aus wenigen Prompt-Eingaben. Keine Vorlagenverwaltung, Dokumentexport oder sichere Speicherung der Bewerbungsdaten ist belegt. | Formular statt prompt(), Vorlagen/Anlagen, sichere Speicherung, Export und Eingabe-/Ausgabeverifikation ergänzen. |
| `zeiterfassung` | E · Zeiterfassung | `index.html:9956` | Startet/stoppt einen einfachen Timer und speichert Laufzeiten. Pausen, Projektzuordnung, Tages-/Wochenberichte, Rundung und Fenster-Schließen-Verhalten sind offen. | Timer-Race-/Schließen-/Reload-Tests, Zeitformat, Zeitzone, Projektzuordnung und Export ergänzen. |
| `projekte` | E · Projekte | `index.html:10025` | Einfaches Todo/In-Arbeit/Fertig-Board für Textkarten. Bearbeitung, Fälligkeit, Verantwortliche, Projekte und Synchronisation sind nicht belegt. | Kernanforderungen festlegen; Bearbeiten, stabile IDs, Filter, Export und Speicher-Fehler testen. |
| `meeting` | E · Meeting-Notizen | `HalDo/apps/work/haldo-meeting-notes.js:159` | Der neue Kandidat ersetzt die generische Text-Hülle durch lokalen Meeting-CRUD, Agenda, Teilnehmer, Beschlüsse, Aufgaben, Status, Suche und TXT-/JSON-Export. Der vorhandene `meetings_v1`-Schlüssel und alte `body`-Notizen bleiben lesbar. | Browser-/Speicher-/Fehler-/Mobiltests auf dem exakten PR-Head ausführen und die neun individuellen Acceptance-Gates samt unabhängiger Review nachweisen. Keine Cloud-, Kalender- oder Mehrbenutzersynchronisierung vortäuschen. |
| `report` | E · Berichte | `index.html:10121` | Nimmt Titel und Text entgegen und lädt eine TXT-Datei herunter. Es gibt keine Berichtsvorlagen, Datenquellen, persistente Historie oder PDF-Ausgabe. | Vorlagen, sichere Textverarbeitung, Dateinamen-/Blob-Cleanup, Exporttests und klare Funktionsbeschreibung ergänzen. |
| `absence` | E · Abwesenheit | `index.html:10139` | Nur allgemeine Listenhülle mit lokalem Schlüssel; Zeitraum, Art, Genehmigung und Kalenderintegration fehlen. | Eigenes Abwesenheitsmodell mit Zeitraum/Typ/Status und Kalenderverknüpfung definieren; CRUD- und Grenzfalltests ergänzen. |
| `gehalt` | E · Gehalt-Rechner | `index.html:10079` | Schätzt Netto über pauschale Prozentsätze; Sozialabgaben, Bundesland, Steuerjahr und individuelle Abzüge fehlen. Kein belastbarer Gehaltsrechner. | Rechenmodell fachlich neu spezifizieren, gültige Rechts-/Steuerdaten und Aktualisierungsdatum festlegen; Ergebnisse ausdrücklich als Schätzung kennzeichnen. |
| `budget` | F · Budget | `index.html:8370` | Einfacher lokaler Einnahmen-/Ausgaben-Ledger. Positive endliche Beträge und erlaubte Buchungsarten werden geprüft; bestätigte Storage-Schreibvorgänge sind Voraussetzung für Erfolg. Konten, Kategorien, Mehrwährungen, Zeiträume und Import/Export sind nicht belegt. | Storage-Fehlerbehandlung erhalten; Kategorien, Zeiträume und Import/Export gezielt spezifizieren und mit Positiv-/Negativfällen prüfen. Keine vollständige Finanzverwaltung behaupten. |
| `crypto` | F · Krypto | `index.html:8422` | Ruft Preisdaten über einen externen API-Endpunkt ab. Cache, API-Ausfall, Ratenlimit, Herkunft/Stand der Werte und Datengültigkeit müssen weiter geprüft werden. | Netzwerk-/Ratenlimit-/Offline-Tests, Zeitstempel und Quellenhinweis ergänzen; keine Anlageempfehlung oder Handelsfunktion vortäuschen. |
| `aktien` | F · Aktien | `index.html:8460` | Die Anzeige bezeichnet ihre Werte als Beispieldaten und nicht als Live-Börse. Das ist keine aktuelle Aktienübersicht. | Entweder deutlich als Demo führen oder seriöse Marktdatenquelle, Zeitstempel, Ausfallstatus und Datenlizenz einbinden. |
| `tax` | F · Steuern | `index.html:8486` | Die Oberfläche nennt Einkommensteuer 2024 und nutzt statische Schwellen/vereinfachte Steuerklassenfaktoren. Für den aktuellen Einsatz ist das nicht ausreichend. | Steuerjahr und offizielle Rechtsgrundlage neu aufsetzen; Berechnung mit Referenzfällen testen und bis dahin als veraltet/Beispiel markieren. |
| `video` | M · Video Player | `index.html:10168` | Lädt eine eingegebene Video-URL in ein HTML5-Videoelement. Dateiimport, Codecfehler, Untertitel, Playlist, Audioausgabe und Cleanup sind nicht belegt. | Lokale Datei und URL-Import, Wiedergabe/Pause/Seek, Codec-/Netzwerkfehler, Untertitel und Ressourcenfreigabe testen. |
| `podcasts` | M · Podcasts | `index.html:10194` | Ist aktuell eine Linkliste zu Podcast-Plattformen und kein Podcast-Player mit Feed-/Aboverwaltung. | Entscheiden zwischen Portal-Verzeichnis und echtem Podcast-Client; bei Client RSS, Wiedergabe, Fortschritt, Downloads und Datenschutz bauen. |
| `radio` | M · Radio | `index.html:10183` | Listet externe Radiostationen; kein integrierter Streamplayer, Senderstatus oder Favoritensystem ist nachgewiesen. | Stream-URLs/Lizenzen prüfen, Audio-Player mit Fehlerzuständen und Favoriten bauen oder Produkt klar als Linkverzeichnis benennen. |
| `mediathek` | M · Mediathek | `index.html:10207` | Öffnet Drittanbieter-Webseiten; keine einheitliche Mediensuche oder Wiedergabe wird angeboten. | Entscheiden, ob ein kuratiertes Portal oder ein integrierter Mediensuch-/Playerdienst gemeint ist. |
| `streaming` | M · Streaming | `index.html:10232` | Nur Link-Sammlung zu Streaming-Anbietern. Keine Kontoverknüpfung, Katalogsuche oder Wiedergabe innerhalb HalDo. | Als Portal transparent benennen oder mit rechtmäßigen Provider-Schnittstellen und klarer Anbietertrennung neu spezifizieren. |
| `playlists` | M · Playlists | `index.html:10159` | Speichert einfache Listeneinträge; keine Anbindung an Musik-/Video-Wiedergabe, Tracks, Reihenfolge oder Playlist-Import ist belegt. | Mit HalDo Music/Video Player verbinden, Medien-IDs/Sortierung/Export definieren und echte Wiedergabetests ergänzen. |
| `karaoke` | M · Karaoke | `index.html:10162` | Ist eine Liste für Liednamen, nicht eine Karaoke-Funktion. Kein lizenzierter Katalog, Text-Synchronisierung oder Audio-Playback vorhanden. | Vor weiterer Implementierung Rechte/Lizenzen klären; Playback, Lyrics-Synchronisierung und Geräteausgabe nur mit legalen Quellen testen. |
| `browser` | O · Browser | `index.html:10368` | Öffnet eine URL in einem sandboxed iframe. Viele Seiten blockieren Einbettung; URL-Prüfung, Navigation, Downloads, Popups und Isolation sind nicht abgenommen. | Sicherheitsmodell und CSP/Sandbox prüfen; erlaubte Navigation, Fehler-/Blockierungszustände und mobile Bedienung testen. |
| `cloud` | O · Cloud | `index.html:10390` | Ist eine Auswahl externer Cloud-Webseiten, kein integrierter Dateispeicher oder Sync-Client. | Provider-Verknüpfung, OAuth, Rechte, Upload/Download, Konfliktbehandlung und Verschlüsselung als eigenes Projekt spezifizieren oder Linkverzeichnis benennen. |
| `downloads` | O · Downloads | `index.html:10413` | Bietet Links zu Download-Webseiten, keinen lokalen Download-Manager oder Dateiverlauf. | Produktgrenze umbenennen oder Browser-Download-API, Berechtigungen, Verlauf und Quellprüfung implementieren. |
| `search` | O · Suche | `index.html:10402` | Leitet Suchanfragen zu externen Suchmaschinen weiter. Keine HalDo-interne Suche, Indexierung oder Ergebnisdarstellung ist umgesetzt. | Interne Suche und Websuche als unterschiedliche Funktionen benennen; Datenschutz, Ziel-URL und Tastaturtests ergänzen. |
| `social` | O · Social Media | `index.html:10441` | Ist eine Link-Sammlung zu Drittplattformen; keine integrierte Nachrichten-, Konto- oder Feed-Funktion. | Als Linkhub kennzeichnen oder Integrationen nur mit offiziellen APIs, OAuth und Datenschutzkonzept entwickeln. |
| `news` | O · News | `index.html:10430` | Öffnet Nachrichtenseiten per Link, lädt aber keine Nachrichten-Feeds in HalDo. | Entscheiden zwischen Nachrichten-Linkhub und Newsreader; bei Newsreader Quellen-/Lizenzhinweise, Veröffentlichungszeit und Feedtests ergänzen. |
| `phrasebook` | T · Sprachführer | `index.html:8618` | Enthält eine kleine feste Phrasenliste in mehreren Sprachen; keine freie Übersetzung, Aussprachequalitätsprüfung oder Offline-Sprachpakete. | Sprachdaten/Übersetzungsquellen, Sprachcodes, Browserstimmen, Offline-/Fallbackverhalten und Suchfunktion prüfen. |
| `wonders` | T · Weltwunder | `index.html:8665` | Stellt eine feste Liste von Sehenswürdigkeiten ohne Suche, Quellenangaben, Karte oder Detaildaten dar. | Als Wissens-/Katalog-App spezifizieren, Quellen/Ortsdaten prüfen und Suche, Filter sowie Karten-/Detailansicht testen. |
| `code-editor` | Z · Code-Editor | `index.html:8709` | Bestehendes Unterwerkzeug der Workbench, keine eigenständige A–Z-Registry-App. Der Dedicated Worker bleibt nur so sicher wie sein isolierter iframe/CSP-Vertrag; Netzwerk-/IndexedDB-Freigaben benötigen eigene Abnahme. | Worker-Netzwerk, externe Skripte, IndexedDB, Abbruch, Timeout und Cleanup als eigene Sandbox-Freigabe testen. |
| `terminal` | Z · Terminal-Unterwerkzeug | `index.html:8970` | Die vorhandene Befehls-Whitelist bleibt über die Workbench erreichbar (`help`, `ls`, `date`, `echo`, `calc`, `clear`, `whoami`, `version`, `apps`, `theme`, `reload`). `calc` nutzt `HalDo.SafeMath`; es gibt keine echte Betriebssystem-Shell. | Sichtbar als Terminal-Simulator kennzeichnen. Whitelist und Nebenwirkungen insbesondere `reload`/`theme` testen; keine Shell-Ausführung vortäuschen. |
| `debugger` | Z · Debugger-Unterwerkzeug | `index.html:9192` | Bleibt als vorhandenes Werkbank-Unterwerkzeug erhalten. Es kann Daten exportieren und nach Bestätigung sämtliche localStorage-Schlüssel mit haldo_-Präfix löschen; dieser umfassende Löschpfad benötigt Schutz- und Recovery-Prüfung. | Exportdaten minimieren/sensibles Material ausschließen; Löschumfang und Rückfrage präzisieren; Backup/Restore vor destruktiver Aktion automatisiert testen. |
| `devtools` | Z · HalDo Entwickler Pro Max | `HalDo/apps/developer-workbench/haldo-developer-workbench.js:14` | Kanonische Registry-ID der Workbench. Sie prüft Projektkatalog und Registry read-only und öffnet die bestehenden Code-, Terminal-, API- und Debug-Werkzeuge. Lokale Notizen sind unverschlüsselt; direkter GitHub-Schreibzugriff und automatisches Deployment sind nicht implementiert. | Später nur mit authentifizierter Serverfreigabe, minimalen Rechten, Diff, Backup, Tests und menschlicher PR-Freigabe echte Quellcodeänderungen ermöglichen. |

## API-Tester – Sicherheitsstatus aktualisiert

Der API-Tester wurde mit PR [#134](https://github.com/haldoaios-Official/HalDo/pull/134) abgesichert und in `main` übernommen. Der dedizierte Chromium-Test prüft URL-/Protokollregeln, Credentials-/Cookie-Ausschluss, Request-/Response-Grenzen, HTTP-Fehler, HTML-Textausgabe und Timeout. Der bestandene App-Inventar-Lauf auf dem PR-Commit ist [Actions #48658357172](https://github.com/haldoaios-Official/HalDo/actions/runs/48658357172).
Am 11.12.2026 wurde der vorhandene `HalDo.ApiTester.open()`-Handler zusätzlich als stabile Registry-ID `api-tester` in die Live-Registry aufgenommen. Der vorhandene Z-Kategorieeintrag und die bestehende Dispatcher-Route werden damit sichtbar; es wurde weder ein zweiter Handler noch eine zweite App-Implementierung angelegt. Der DevTools-Untermenüeintrag bleibt auf denselben Handler gerichtet.

Mit PR #296 wird die frühere eigenständige Registry-ID `api-tester` wieder aus der A–Z-Liste entfernt, weil der API-Tester als Unterwerkzeug in `HalDo Entwickler Pro Max` geführt wird. `HalDo.ApiTester.open()` und die vorhandene Kompatibilitätsroute bleiben erhalten; die Funktion wurde nicht gelöscht oder neu dupliziert.
Die Funktion bleibt ein direkter Browser-HTTP-Client; CORS-/Browsergrenzen bleiben bestehen und es gibt keinen Backend-Proxy oder Credential-Tresor. Die Registry-Aufnahme ist keine vollständige App-Abnahme.

## Auffällige Freigabeblocker aus dem Quellbefund

- **Medizin:** Symptom-Checker, Medikamente, Impfungen und Laborwerte enthalten fest codierte Beispiele bzw. Hinweise. Sie benötigen fachlich geprüfte Quellen, klare Grenzen und app-spezifische Tests. Medizinische Inhalte dürfen nicht durch UI-Präsenz als geprüft gelten.
- **Finanzen:** Aktien zeigt explizite Beispielwerte; Steuern nennt einen Steuerstand 2024; Gehalt verwendet pauschale Abzüge. Diese Module dürfen nicht als aktuelle Finanz-/Steuerberatung erscheinen.
- **Sicherheit und KI-Identität:** Der Code-Editor führt Code in einem separaten Web Worker aus und verändert nicht das globale `console.log`; Worker-Code hat keinen direkten DOM-, window-, localStorage- oder HalDo-Globalzugriff. Netzwerk- und IndexedDB-APIs können weiterhin verfügbar sein; bis diese Zugriffe begrenzt oder per Berechtigung freigegeben sind, ist der Editor keine vollständige Sandbox für nicht vertrauenswürdigen Code. Der Chat ist aktuell ein regelbasierter Schlüsselwort-Prototyp und kein nachgewiesener KI-Backenddienst. Der API-Tester besitzt inzwischen geprüfte URL-/Request-Grenzen, bleibt aber ein Browser-Client ohne Backend-Proxy. Der Debugger kann HalDo-Speicherschlüssel löschen.
- **Nur Links statt App-Funktion:** Job-Suche, Podcasts, Radio, Mediathek, Streaming, Cloud, Downloads, Social und News sind derzeit überwiegend Verzeichnisse externer Seiten. Das ist als Linkhub zulässig, aber nicht als integrierter Dienst zu zählen.
- **Generische Hüllen:** Meeting-Notizen, Abwesenheit, Playlists und Karaoke verwenden allgemeine Text-/Listen-Factorys. Die fachlichen Datenmodelle bzw. Hauptabläufe fehlen.
- **Erledigte doppelte Produktidentität:** `backup` wird nur noch als Kompatibilitätsroute auf `backup-recovery` geführt. Die nicht geladene und unreferenzierte `backup.js`-Altdatei ist im Kandidaten entfernt; es gibt keine zweite Backup-Registry-ID.

## Umsetzung in Reihenfolge

1. IDs mit vorhandenen Inline-Modulen und fehlendem Registry-Eintrag sauber einer kanonischen App-ID zuordnen. Keine neuen Duplikate für bereits bestehende Module erzeugen.
2. Externe Linkhubs bewusst als solche kennzeichnen oder zu echten integrierten Diensten ausbauen.
3. Medizinische, finanzielle und sicherheitskritische Blocker zuerst fachlich und technisch absichern.
4. Für jede eigenständige App Browserabläufe erstellen: Öffnen, Kernfunktion, ungültige Eingaben, Speichern/Wiederöffnen, Fehler/Abbruch, Mobilansicht und Regression.
5. Erst nach bestandener Qualitätsfreigabe aus `docs/HALDO_APP_ACCEPTANCE_GATE.md` einen vollständigen Freigabestatus vergeben.

Die Zahlen zur Registry und A–Z-Abdeckung werden durch `scripts/test-app-triage.mjs` gegen den tatsächlichen Kategoriecode und die referenzierten Quelldateien geprüft.



## Stand nach kanonischer Fitness-, Reiseplaner- und Packlisten-Registrierung — 16.12.2026

- Die Live-Registry enthält **100 Platzierungen, 100 eindeutige Registry-Apps**.
- **39 IDs** aus dem A–Z-Plan sind weiterhin nicht in der Live-Registry.
- Die bestehenden IDs `fitness`, `trip` und `packing` sind aus der offenen Triage-Liste entfernt worden. Fitness wird in D, Reiseplaner und Packliste in T jeweils genau einmal durch ihr kanonisches Modul registriert. `emoji-pro` ist neu unter Kategorie K aufgenommen und erhöht die statische A–Z-Karte im Kandidatenbranch auf 124 IDs. Damit enthält PR #289 96 Registry-Apps und 135 eindeutige A–Z-Platzierungen; `main` bleibt bis zum Merge beim letzten geprüften Stand von 95 Apps.
- Die neue Registrierung beweist nicht die vollständige Freigabe der Fitness-App. Alle neun app-spezifischen Release-Gates bleiben offen.
- Quellenzeilen in `index.html` wurden nach Entfernung des alten Fitness-, Reiseplaner- und Packlisten-Inline-Codes korrigiert. Reiseplaner und Packliste werden aus `HalDo/apps/travel/haldo-travel-planner.js` geladen; die alten Store-Schlüssel bleiben zur Migration erhalten.

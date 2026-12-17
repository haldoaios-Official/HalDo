# HalDo Pro Max – Produktlücken- und Duplikat-Audit der vier Kern-Apps

**Prüfdatum:** 02.12.2026  
**Aktueller Stand:** `main` · `928f6a4f772e01adee8e298010fcefcdfb47b426` (PR #40 gemergt; GitHub Pages erfolgreich veröffentlicht, [Actions #46733493715](https://github.com/haldoaios-Official/HalDo/actions/runs/46733493715))  
**Ausgangsbasis der Analyse:** `main` · `68331bd3841fd0d0dc4d87573b1b67de54085a28`  
**Status:** Bestands- und Anforderungsanalyse mit Umsetzungsnachweis für die erste Patienten-/Fallverwaltungsstufe; keine der vier Apps ist damit vollständig abgenommen.
**Arztbuch-Code-/Teststand:** `79113387464e50d307821526e0b9ed2f952c9d2d`; letzter PR-Prüfstand `ab90cf924eae06aa0113637ff90fee3761f9be2c`; PR #40 ist gemergt.

## 1. Verbindliche Produktregel

Eine App ist erst eigenständig und fertig, wenn es genau eine kanonische Produktidentität, einen nachvollziehbaren Startweg, eine klare Datenverantwortung und getestete Kernabläufe gibt. Ein zweites altes Modul, eine Kachel, ein HTML-Dokument, ein Screenshot oder ein Syntaxcheck ist kein Funktionsnachweis.

**Wichtig:** HalDo Arztbuch und HalDo 3D Anatomie bleiben zwei eigenständige Apps. Sie dürfen eine gemeinsame, kanonische 3D-Engine verwenden, aber nicht denselben Produktzweck, dieselbe Startidentität oder dieselbe Datenoberfläche erhalten. Ebenso bleiben Musikstudio und Videostudio getrennte Produktionswerkzeuge.

## 2. Ergebnisübersicht

| Produkt | Aktive Hauptimplementierung | Was derzeit nachweisbar vorhanden ist | Wesentliche offene Produktbereiche |
|---|---|---|---|
| HalDo Arztbuch Pro Max | `index.html`, aktives v154-Arztbuchmodul v154.3.0, `H.Arztbuch.open` | Verschlüsselter lokaler Tresor, Übersicht, Patienten- und Fallverwaltung, Termine, Medikamente, Allergien, Laborwerte, Vitalwerte, Pflege & Betreuung, Notizen, verschlüsselte Sicherung | Dokumente, Verträge/Einwilligungen, Überweisungen, Krankenkassen-/Praxisintegration, strukturierter Medikationsplan, Quellenmedizin, Rollen/Backend, Identitätsprüfung und Fach-/Datenschutzfreigabe |
| HalDo 3D Anatomie Pro Max | kanonische Anatomy-App mit `HalDo/apps/anatomy/skeleton-atlas.js` + `haldo-anatomy.js` | 179/179 lokale Knochen-GLBs im zusammengesetzten Viewer; Human-Atlas männlich 15/15 Systeme / 2.234 Meshes, weiblich 17/17 Basisgruppen / 1.212 Meshes; ausgewählte Herz-/Lungen-/Verdauungs-/Gehirn-/Leber-/Nierenkonzepte; responsive 3D-Arbeitsfläche, Quellintegrität, Suche/Isolation und vier Farbpaletten browsergeprüft | unabhängige vollständige weibliche Anatomie; regionale Haut-/Unterhaut-/Faszien-/Muskel-/Gelenk-/Band-/Knorpelabdeckung; vollständige Organsystemabnahme; pädiatrische Ganzkörperprofile; Schwangerschaft/Fetus-Vollmodell; Quellraum-Kreuzregistrierung; Offline-/Mobil-/FPS-/RAM-/Barrierefreiheits- und fachliche/klinische Prüfung |
| HalDo Music Studio Pro | `HalDo/apps/music-studio-pro/music-studio-pro.js` | 8-Spur-Step-Sequencer, Piano Roll, Patternverwaltung, 8-Takt-Arrangement, Mixer, Web Audio Wiedergabe, WAV-/MIDI-Export, Projekt-JSON, lokales Autosave, Audioimport und manuelle Mikrofonaufnahme mit lokaler IndexedDB-Übernahme | Line-/Audiointerface, Mehrfach-Takes/Comping, echte Audio-Track-Timeline/Wellenformen, MIDI-Import, Automation, Undo/Redo, echte Instrument-/Effektketten, Time-Stretch/Slicing, Latenz-/Geräteworkflow |
| HalDo Video Studio Pro | `HalDo/apps/video-studio-pro/video-studio-pro.js` | Mehrfachimport browserkompatibler Clips, Clip-Reihenfolge/Trim, Einzel-/Playlist-Vorschau, Titel-Overlay, WebM-Export, Projektdatei; reale WebM-Quelle wurde in Chromium importiert und erfolgreich mit Video- und Audiostream exportiert (CI 12/12 Gesamtchecks, Commit `44838652`) | echte Mehrspur-Timeline, Übergänge, Titel-/Untertitelspuren, Effekte/Keyframes, Crop/Transform, Farbkorrektur, Audio-Mixer/Wellenformen, Proxy/Relink, Ausgabeprofile |

Diese Einordnung beschreibt Code und nachgewiesene Tests, nicht den gewünschten Endzustand.

## 3. HalDo Arztbuch Pro Max – Soll/Ist

### Aktiver Bestand

Der tatsächlich gestartete Bereich ist in `index.html` eingebettet. Er verwendet weiterhin denselben Speicherbereich `v154_arztbuch_encrypted_vault` und den vorhandenen Passphrase-geschützten AES-GCM-Tresor. Im in `main` integrierten Stand aus PR #40 trägt das Modul die interne Version v154.3.0 und zeigt zehn Bereiche:

1. Übersicht
2. Patienten
3. Behandlungsfälle
4. Arzttermine
5. Medikamente
6. Allergien
7. Laborwerte
8. Vitalwerte
9. Pflege & Betreuung
10. Notizen

Am 01.12.2026 wurden Vitalwerte und Pflege & Betreuung additiv in denselben verschlüsselten Tresor aufgenommen. Vitalwerte erfassen Messgröße, Messwert, Einheit, Messdatum, Quelle/Gerät und einen optionalen Kontext; die Anwendung stellt daraus keine Diagnose oder automatische medizinische Bewertung her. Pflegeeinträge erfassen Thema, Datum, dokumentierende Person, Ziel, Status, Beobachtung und Maßnahmen-/Betreuungsnotiz. Die `validData`-Migration ergänzt bei älteren entschlüsselten Daten fehlende `vitals`- und `care`-Arrays als leere Listen, ohne vorhandene Datensätze zu entfernen.

Die GitHub-CI auf Codecommit `79113387464e50d307821526e0b9ed2f952c9d2d` belegt: Vault-Browserregression 7/7 Gruppen, Sicherheits-/Edge-Tests 4/4, Rückwärtskompatibilität großer Legacy-V1-Tresore 5/5 und Patienten-/Fallverwaltung 6/6. Die neue Suite verwendet ausschließlich synthetische Testdaten. Sie prüft Patientenstammsätze anlegen/bearbeiten, doppelte lokale Aktenzeichen ablehnen, Fälle mit stabiler Patienten-ID verknüpfen, ungültige Datumsfolgen abweisen, verknüpfte Patienten vor Löschen schützen und den AES-GCM-Speicherzustand kontrollieren. Die Tests belegen genau diese Abläufe, nicht die komplette Arztbuch-Spezifikation oder eine Freigabe für echte Patientendaten.

### Verbindliche Ausbaubereiche

**A. Patienten- und Fallakte – erste Stufe integriert:** Lokaler Patientenstamm mit Name, Geburtsdatum, optionaler lokaler Aktenkennung, Telefon, E-Mail, Adresse und Krankenkassenfeld; Behandlungsfälle mit Patientenzuordnung, Fallart, Status, Einrichtung, Verantwortlichkeit, Zeitraum und Notiz. Die aktive Browser-Suite prüft CRUD, doppelte lokale Kennungen, Patient-Fall-Fremdschlüssel, Datumsreihenfolge, Löschschutz und Verschlüsselung. **Weiter offen:** verifizierte Identität, Dublettenabgleich über amtliche/zulässige Quellen, Chronologie über Dokument-/Termin-/Fallereignisse, Rollen/Rechte, Fallhistorie/Audit und Backend-/Mehrbenutzerbetrieb.

**B. Medizinische Wissensbibliothek:** Krankheiten A–Z mit Synonymen und versionsgebundenen Klassifikationen; Wirkstoffe getrennt von Arzneimittelprodukten; Laborstammdaten getrennt von konkreten Laborergebnissen. Jeder Artikel benötigt Quelle, Version, Prüfstatus, Datum und verantwortliche medizinische Redaktion.

**C. Medikation:** Verordnung/Plan, Wirkstoff und Präparat, Stärke/Form/Applikationsweg, Einnahmezeiten, Bedarfsmedikation, Medikationsabgleich, Gabe, ausgelassene/verweigerte Einnahme, Nebenwirkungen und nachvollziehbare Änderungsereignisse. Keine Dosierung aus einer Diagnose ableiten.

**D. Pflege und Betreuung:** Assessment, Pflegeprobleme/Ressourcen, Ziele, Maßnahmen, Zuständigkeit, Fälligkeit, Durchführung, Abweichung, Evaluation, Wund-/Sturz-/Schmerz-/Ernährungs-/Flüssigkeitsdokumentation, Übergabe und Pflegebericht.

**E. Dokumente und Verwaltung:** Befunde, Arztbriefe, Überweisungen, Entlassberichte, Patientenverträge, Einwilligungen/Widerrufe, Vertretungsnachweise, Versionierung, Signaturstatus, PDF-Import/-Export, Scan-/Druckablauf und Aufbewahrung.

**F. Gesundheitsverlauf und Geräte:** Vitalwerte mit Quelle/Einheit/Zeit/Qualität; Verlaufskurven; Gerätekompatibilität, sichere Kopplung, Importstatus, Hersteller-/Firmwaredaten. Hotspot-, WLAN- oder medizinische Gerätesteuerung darf nicht als pauschale Browserfunktion versprochen werden.

**G. Betrieb und Sicherheit:** Rollen, Berechtigungen, MFA, Sitzungsverwaltung, Mandantentrennung, Audit, Schlüsselverwaltung, Backup-/Restore, Export/Löschung, Sicherheitsmodell und Datenschutzprüfung. Der heutige lokale Browser-Tresor ist keine Mehrbenutzer-Patientenakte und kein Praxis-Backend.

### Medizinische Sicherheitsgrenze

Gesundheitsdaten zählen nach DSGVO Artikel 9 zu besonderen Kategorien personenbezogener Daten. Vor Nutzung mit echten Patientendaten sind die passende Rechtsgrundlage, Verantwortlichkeiten, technische/organisatorische Maßnahmen, Zweckbindung, Berechtigungen, sichere Backend-Verarbeitung und eine fachliche Rechts-/Datenschutzprüfung zu klären. Die statische GitHub-Pages-Anwendung darf nicht als freigegebenes Produktivsystem für echte Patientenakten ausgegeben werden.

### Arztbuch-Datenmodell

Ein vorhandener PostgreSQL-Entwurf liegt unter `database/arztbuch-schema-v1.sql` auf der Masterplan-/Acceptance-Spur. Er ist ausdrücklich ein Architekturstart, kein produktionsreifes klinisches System. Tabellen für Patient, Fall, Quellen, Krankheit, Medikamente, Labor, Dokumente, Einwilligung, Verordnung, Pflegeplan, Geräte und Audit sind ein Ausgangspunkt; Isolation, Row-Level-Security, Verschlüsselung/Key-Management und Migrationen müssen separat entwickelt und getestet werden.

## 4. HalDo 3D Anatomie Pro Max – Soll/Ist

Die aktive Desktop-App startet über eine eigene Registry-ID `anatomy` und den dedizierten `H.Anatomy3D.open3D()`-Pfad. Der Modellkatalog referenziert lokale GLB-Dateien. Der bestehende Chromium-Test hat den Launcher, den Anatomie-Tab, den Modellselektor, das Laden eines lokalen GLB und das WebGL-Canvas nachgewiesen.

### Ein kanonischer Motor, zwei Produkte

- `H.Anatomy3D` ist die einzige aktive 3D-Viewer-Engine.
- `anatomy` ist die eigenständige 3D-Lern-/Explorer-App.
- `arztbuch` bleibt die medizinische Akte und kann den Viewer als eingebetteten Fachbereich öffnen.
- Anatomie-Modelle und Avatar-Modelle bleiben strikt getrennte Asset-Klassen.

Am 01.12.2026 wurde auf dem Prüfzweig ein zuvor vorhandener, später ohnehin überschreibender zweiter Inline-`H.Anatomy3D`-Block entfernt. Die vorherige Legacy-Referenz des Arztbuchs blieb erhalten. Ein neuer Vertragstest erzwingt genau eine Zuweisung und schützt damit vor dem erneuten Einführen einer zweiten Engine.

### Offene Anforderungen

1. Modellmanifest für jede Datei: anatomischer Umfang, Geschlecht/Altersprofil soweit sachlich relevant, Detailgrad, Koordinaten-/Einheitenkonvention, Kompression, Ladegröße, Quelle, Lizenz, Prüfer und Version.
2. Klick-/Touch-Auswahl mit Raycasting, Hervorhebung, eindeutigen Strukturbezeichnungen, Suchfeld, Breadcrumbs und strukturierten Detailkarten.
3. Schicht-/Systemsteuerung (Haut, Muskeln, Skelett, Organe, Gefäße, Nerven usw.) nur für tatsächlich im Modell vorhandene und geprüfte Strukturen.
4. Schnitt-/Querschnittsansichten, Explosions-/Isolationsansichten, Seitenvergleich, Kamera-Presets, Reset und Vollbild.
5. Lernmodus, beschriftete Quizfragen, Fortschritt und Quellenbezug; keine ungeprüften medizinischen Beschreibungen.
6. Ladefortschritt, Zeitlimit, Retry, verständlicher Fehler, Abbruch, Speicher-/GPU-Cleanup und Umgang mit ungültigen oder zu großen GLBs.
7. Mobile Touch-Bedienung, Tastatur-/Screenreader-Basics, reduzierte Bewegung und Performanceprüfungen.

### Doppelte/parallel gepflegte Anatomiequellen

- Der stabilisierte Viewer liegt als einzige aktive Quelle unter `HalDo/apps/anatomy/haldo-anatomy.js`; `index.html` lädt ihn synchron am bisherigen Runtime-Slot. Der frühere Inline-Quelltext wird nicht als zweite Implementierung behalten.
- `anatomie.html` ist eine separate ältere Seite und lädt im geprüften main-Snapshot ein GLB von einer externen `raw.githubusercontent.com`-Adresse. Sie ist nicht der aktive dedizierte Startweg aus dem OS. Nicht blind löschen: erst ihre Direktnutzung prüfen und sie danach entweder als dünne Weiterleitung auf die kanonische App umbauen oder kontrolliert aus der Produktnavigation entfernen.
- Die lokale GLB-Bibliothek ist ein Assetbestand, kein Beweis, dass alle Modelle anatomisch vollständig, korrekt zugeordnet oder lizenziert sind.

## 5. HalDo Music Studio Pro – Soll/Ist

Der aktive Code in `HalDo/apps/music-studio-pro/music-studio-pro.js` ist bereits ein echter browserbasierter MIDI-/Synth-Sequencer und kein reines Bildschirmmodell. Der aktuelle Umfang: acht Synth-/Drum-Spuren, 16-Step-Sequencer, Piano Roll, bis zu 32 Patterns, Acht-Takt-Arrangement, Lautstärke/Pan/Mute/Solo/Sends, Master/Reverb/Delay, Web-Audio-Wiedergabe, WAV- und MIDI-Export, Projekt-JSON und lokales Autosave.

### Fehlende DAW-Kernbereiche

1. Audio-Spuren und Import gängiger Audioformate mit Dekodierung, Wellenform, Scrubbing, Loop, Trim und nicht-destruktiver Bearbeitung.
2. Mikrofon-/Line-Aufnahme mit Geräteauswahl, Berechtigungsstatus, Monitoring, Count-in, Metronom, Latenz-/Pufferkontrolle und sauberem Stop/Abbruch.
3. MIDI-Import und -Export round-trip; Tempi, Taktarten, Quantisierung, Swing, Snap, Loop-/Punch-Bereiche und Timecode.
4. Automation für Spur-/Plugin-/Send-/Masterparameter mit Breakpoints und Aufzeichnung.
5. Instrument- und Effektarchitektur: austauschbare Instrumente, EQ, Kompressor, Limiter, Filter, Chorus, Distortion, Sends/Returns und Presets.
6. Undo/Redo, Verlauf, Projektversionierung, Crash-Recovery und sichere Relink-/Assetverwaltung.
7. Mehrere Spuren mit echter Timeline, Gruppen, Busse, Metronom, Solo-/Cue-Routing, MIDI-Controller-/Tastaturmapping.
8. Exportprofile, Samplerate/Bit-Tiefe/Kanäle, Peak-/Clippinghinweise, Renderfortschritt, Offline-Render und reproduzierbare Qualitätskontrolle.

Die offizielle Ableton-Live-Dokumentation dient als Funktionsreferenz, nicht als Kopiervorlage: Audio-/MIDI-Aufnahme, MIDI-Import, Automation, Comping/Take-Lanes sowie konsolidierte Clips und Export sind typische fortgeschrittene DAW-Arbeitsabläufe. HalDo muss diese Fähigkeiten selbstständig und in einem für den Browser realistischen Umfang umsetzen.

## 6. HalDo Video Studio Pro – Soll/Ist

Der aktive Code in `HalDo/apps/video-studio-pro/video-studio-pro.js` bietet Dateiimport, Clipliste, Reihenfolge, In-/Out-Trim, Einzelclip-/Playlist-Vorschau, Titel-Overlay, WebM-Export via Canvas Capture/MediaRecorder und Projekt-JSON. Die Quelldateien werden nicht in das Projekt eingebettet und müssen beim späteren Öffnen erneut importiert werden.

### Fehlende NLE-Kernbereiche

1. Mehrspur-Timeline für Video, Audio, Titel/Untertitel und Overlays mit getrennten Spuren, Sperren, Stummschalten und Sichtbarkeit.
2. Nicht-destruktives Schnittmodell mit Split, Ripple/Roll/Slip/Slide, Lückenmanagement, Snap, Marker, Undo/Redo und Timeline-Zoom.
3. Übergänge, Compositing, Blend-Modi, Masken, Keyframes, Titelvorlagen, Untertitelimport/-export und Transkriptionsworkflow.
4. Transform/Crop/Position/Rotation, Seitenverhältnisse, Stabilisierung und Geschwindigkeits-/Reverse-Funktionen.
5. Farbkorrektur mit Scopes/Grundkorrektur, Look-Presets und klarer SDR-/HDR-/Farbraum-Unterstützung.
6. Audio-Mixer mit mehreren Spuren, Waveform, Lautstärke-Automation, Ducking, Fades, Synchronisation und Effekten.
7. Medienbibliothek, Thumbnails, Proxy/Cache, fehlende Quelldateien relinken, Metadaten und robuste Projektwiederherstellung.
8. Exportprofile für Auflösung, Seitenverhältnis, FPS, Codec/Container, Qualität/Bitrate und Audio; verständliche Browser-Kompatibilitäts- und Speichergrenzen.
9. Erfolgreicher Export realer, lizenzierter Testclips über den gesamten Import-/Dekodier-/Vorschau-/Audio-/Exportpfad.

Die offiziellen DaVinci-Resolve-Referenzen strukturieren professionelle Postproduktion in Medienverwaltung, Schnitt, Effekte, Color, Audio und Delivery. Für HalDo ist das eine Orientierung für den Produktumfang, kein Versprechen, dass alle High-End-Funktionen im Browser 1:1 realisierbar sind.

## 7. Duplikat- und Quellcode-Inventar

| Pfad/Modul | Befund | Entscheidung |
|---|---|---|
| `index.html` v154-Arztbuch | Tatsächlich aktiver Arztbuch-Start und verschlüsselter Tresor | Vorhandene Produktquelle; erweitern, nicht durch Standalone-Datei ersetzen |
| `arztbuch.js` | Separate/ältere Arztbuch-Implementierung mit anderem Datenmodell und eigenem Speicherpräfix; nicht als Script in der aktiven main-Shell eingebunden | Als Legacy/Prototyp markieren; keine zweite Registry-App; Datenmigration nur mit explizitem Schema-/Kompatibilitätsplan |
| `index.html` stabilisierter `H.Anatomy3D`-Block | Kanonischer Inline-Viewer | Einzige aktive Anatomy3D-Engine |
| alter Inline-`H.Anatomy3D`-Block | Doppelzuweisung, wurde im aktuellen Branch entfernt | Entfernung durch Vertragstest geschützt |
| `anatomie.html` | Separater Standalone-Viewer; externe GLB-Quelle im main-Snapshot | Parallel-/Legacy-Einstieg; nach Verwendungsprüfung auf kanonischen Viewer umleiten |
| `HalDo/apps/music-studio-pro/music-studio-pro.js` | Aktives natives Musikstudio, in `index.html` eingebunden | Kanonische Music-Studio-App |
| `HalDo/apps/video-studio-pro/video-studio-pro.js` | Aktives natives Videostudio, in `index.html` eingebunden | Kanonische Video-Studio-App |
| `blitzer.js` | Enthält einfache `viewMusic`-/`viewVideo`-Platzhalter in einer separaten älteren Shell; nicht als Script in der aktiven main-Shell eingebunden | Nicht in die Haupt-Apps integrieren; als separate Legacy-Anwendung dokumentieren und ihre eigenen Nutzer-/Direktlinks prüfen, bevor sie entfernt wird |

**Duplikat-Regel:** Keine App wird nur anhand eines ähnlichen Namens gelöscht. Vor jeder Entfernung: alle HTML-/JS-Imports, Registry-IDs, Launcher-Routen, direkten URLs, Daten-Schlüssel, localStorage-/IndexedDB-Schemata, Tests und Nutzer-Bookmarks suchen. Erst danach wird ein Legacy-Modul als Weiterleitung stillgelegt oder kontrolliert gelöscht. Historische Daten niemals stillschweigend verwerfen.

## 8. Verbindliche App-Abnahme – Mindesttests

Jede der vier Apps benötigt eine eigene, deterministische Chromium-Suite (plus reale Geräte-/Mobilprüfung, soweit die Funktion es verlangt):

- Launcher aus der echten HalDo-Haupt-Shell, Identität, Fenster-Singleton und fehlendes Modul.
- Hauptablauf mit gültigen und ungültigen Daten.
- Persistenz: Speichern, Fenster schließen, erneut öffnen, Export und Import.
- Fehler: Datei beschädigt, zu groß, falscher Typ, Abbruch, Berechtigungsverweigerung, Speicherlimit, Offline/CDN-Fehler, fehlende Ressource.
- Cleanup: Fenster schließen stoppt Timer, Audio, Animation, MediaStream, WebGL, Object-URLs und Worker.
- Responsive: Desktop, schmale Mobilansicht, Touch, Tastatur, Fokus, Kontrast, reduzierte Animation.
- Sicherheit/Privatsphäre: keine eingebauten Demo-Geheimnisse oder falschen echten Daten, Kontextgrenzen, robuste Eingabevalidierung.
- Die CI muss den exakt geprüften Commit benennen und alle referenzierten Tests auf eben diesem Commit erfolgreich ausführen.

Ein grüner Test für einen einzelnen Ablauf hebt nur diesen Ablauf auf „bestanden“. Fehlende Prüfpunkte bleiben offen.

## 9. Reihenfolge der nächsten Umsetzung

1. **Arztbuch zuerst:** v154-Datenmodell und UX modularisieren; Dashboard/Termine/Medikamente/Allergien/Labor/Notizen stabil halten; danach Dokumente/Überweisungen/Verträge/Einwilligungen, Pflege und sichere Rollen-/Backend-Architektur. Klinische Inhalte nur quellen- und fachgeprüft.
2. **3D-Anatomie:** kanonischen Viewer ausbauen, Modellmanifest und Rechteketten erstellen, Auswahl/Filter/Suche/Lernmodus entwickeln; Arztbuch bindet denselben Viewer nur als Fachansicht ein.
3. **Music Studio:** Audioimport und Mikrofonaufnahme als nächste konkrete Produktionsschritte; danach Audio-Track-Timeline, MIDI-Import, Automation und echte Effektketten.
4. **Video Studio:** reale Quelldatei als Testfixture importieren, dekodieren, trimmen, Audio mitführen und erfolgreich zu WebM exportieren; danach Mehrspur-Timeline, Titel/Untertitel, Übergänge, Farb- und Audiofunktionen.
5. Nach jeder App wird die Abnahmeevidenz aktualisiert. Keine Zusammenführung in `main` ohne vollständige Prüfung des betroffenen Diffs und eine getrennte Freigabe.

## 10. Offizielle Referenzen

- [DSGVO – Verordnung (EU) 2016/679, insbesondere Artikel 9](https://eur-lex.europa.eu/eli/reg/2016/679/) – Gesundheitsdaten als besondere Kategorie personenbezogener Daten.
- [Ableton Live 12 – Recording, Audio/MIDI, Automation und Comping](https://www.ableton.com/en/live-manual/12/) – Referenz für professionelle DAW-Arbeitsabläufe.
- [Ableton – Audio in Live committen](https://help.ableton.com/hc/en-us/articles/22998838817820-Committing-Audio-in-Live) – nicht-destruktive und gerenderte Clip-/Trackabläufe.
- [Blackmagic Design – DaVinci Resolve Edit](https://www.blackmagicdesign.com/products/davinciresolve/edit) – Schnitt, professionelle Trimmwerkzeuge und Multicam.
- [Blackmagic Design – Fairlight](https://www.blackmagicdesign.com/products/davinciresolve/fairlight) – Audioaufnahme, Bearbeitung, Mixing und Mastering.

---
**Konservativer Status zum Prüfzeitpunkt (aktualisiert 02.12.2026):** Arztbuch: teilweise browsergetestet (Tresor 7/7, Edge-Cases 4/4, Legacy-Migration 5/5, Patienten-/Fallverwaltung 6/6 auf synthetischen Daten); Anatomie: teilweise browsergetestet (Start und ein lokales Modell); Musik: 7 konkrete Kernabläufe in der aktiven Chromium-Suite bestanden (Sequencer/Arrangement, Wiedergabe, WAV, MIDI, Projekt-Export/-Import, Autosave/Wiederöffnung), aber keine vollständige DAW-Abnahme; Video: 5 konkrete Browserabläufe bestanden, darunter Import eines echten WebM-Testclips, Fehler-Recovery und Export mit nachgewiesenem Video- und Audiostream sowie FFmpeg-Decodierung. Die CI-Suite meldete 12/12 Checks erfolgreich auf Commit `44838652`. Mehrspur-/Produktionsfunktionen bleiben offen. Keine der vier Apps wird als vollständig freigegeben markiert. Der lokale Arztbuch-Tresor ist nicht als produktionsfähige Mehrbenutzer-Patientenakte freigegeben.


## 11. Abgleich mit den ausdrücklich festgehaltenen HalDo-Wunschpunkten

Dieser Abschnitt hält die konkreten Produktwünsche aus dem HalDo-Projektkontext fest. Er ist der Soll-Maßstab für die weitere Abnahme; ein Eintrag hier bedeutet **nicht**, dass die Funktion im aktuellen Code vorhanden ist.

### HalDo Arztbuch – verbindliche Wunschliste

| Wunschbereich | Erwartetes Ergebnis | Status im aktiven v154-Arztbuch |
|---|---|---|
| Kommandozentrale | Persönliches Dashboard mit Gesundheitsübersicht und nachvollziehbaren Tagesaktionen | Teilweise: Tresor-Übersicht, aber noch kein vollständiges Gesundheitscockpit |
| Medizinischer Tageshinweis | Tipp nach Wochentag/Datum, reproduzierbar und mit Quelle; nicht zufällig und nicht ohne Beleg | Offen |
| Gesundheitswerte | Blutzucker, Blutdruck, Puls, Gewicht und weitere Vitalwerte mit Datum, Einheit, Messquelle und Verlauf | Teilweise: generische verschlüsselte Vitalwert-Einträge mit Datum/Einheit/Quelle; noch kein Verlauf/Graph und keine automatische Geräteintegration |
| Alltag | Medikamenteneinnahme und Wasseraufnahme mit Verlauf/Erinnerung | Medikamente als Datensätze vorhanden; Einnahme-Tracking und Wasserprotokoll weiterhin offen |
| Notfall | Notfallinformationen und eindeutig benannter Notruf-Ablauf, keine stillen/falschen Anrufe | Offen; Anruf nur nach bewusster Nutzeraktion und Gerätefreigabe, für Deutschland Notruf 112 |
| Symptomhilfe | Strukturierte Symptomaufnahme, Dringlichkeitshinweise, geprüfte Quellen und sichere Eskalation | Offen; keine Diagnose-Automatik versprechen |
| Krankheiten A–Z | Durchsuchbares, synonymisiertes Krankheitslexikon mit Fachquellen, Stand/Version und medizinischem Prüfstatus | Offen |
| Medikamente A–Z | Wirkstoff-/Präparatdaten, Darreichungsform, Stärke, Interaktionen/Nebenwirkungen mit Quellen und Aktualisierungsdatum | Offen |
| Laborwerte A–Z | Laborstammdaten getrennt von individuellen Ergebnissen, Einheit, Referenzbereich mit Kontext und Verlauf | Individuelle Ergebnis-Datensätze vorhanden; vollständiger Katalog und Verlauf offen |
| Pflege & Betreuung | Pflegeplanung, Ziele/Maßnahmen, Durchführung, Abweichungen, Übergabe, Pflegebericht und Medikamentengabe | Teilweise: grundlegende verschlüsselte Pflege-/Betreuungsprotokolle mit Ziel, Status, Person und Beobachtung; vollständige Pflegeplanung, Assessment, Übergabe, Medikamentengabe und Evaluation offen |
| Patientenunterlagen | Patienten-/Fallakte, Patientenverträge, Einwilligungen/Widerruf, Überweisungen, Arztbriefe und Entlassunterlagen | Teilweise: verschlüsselter lokaler Patientenstamm und verknüpfte Behandlungsfälle sind im aktiven v154.3.0-Modul integriert und mit synthetischen Chromium-Daten getestet; Verträge, Einwilligungen/Widerrufe, Überweisungen, Arztbriefe und Entlassunterlagen bleiben offen |
| Krankenkasse | Versicherungsdaten, Bescheide, Kosten-/Erstattungsdokumente und sichere Ablage | Offen |
| Drucken/Scannen | Druckansichten/PDF-Export; Datei-/Kamera-Import mit verständlicher Berechtigungs- und Gerätebegrenzung | Offen |
| Sexualaufklärung | Eigenständiger, sachlicher, alters-/zielgruppengerechter Gesundheitsbildungsbereich mit fachlich geprüften Inhalten | Offen |
| IoT/Hotspot | Geräteübersicht, sichere Kopplung, Messwertimport und Berechtigungs-/Verbindungsstatus; keine unautorisierte Netzwerksteuerung | Offen |
| Lebendiger KI-Avatar | Eigenständiger KI-Begleiter mit eigener rigged/animated Avatar-Assetklasse und klarer Trennung von Anatomie-Modellen | Separater Projektbereich; nicht als Arztbuch-/Anatomie-Ersatz umgesetzt |

Der Tageshinweis darf nicht frei erfundene medizinische Behauptungen ausgeben. Symptomhilfe und medizinische Lexika brauchen fachlich geprüfte Quellen, Aktualitätshinweise und klare Grenzen. Gesundheitsdaten sind besonders schutzbedürftig; der heutige lokale Browser-Tresor ist nicht automatisch eine produktionsfreigegebene Mehrbenutzer-Patientenakte.

### HalDo 3D Anatomie – Vollausstattung als eigenständige App

Der gewünschte Anatomie-Bereich ist ein eigenständiges Lern-/Explorationstool und nicht der KI-Avatar. Die Zielabnahme umfasst mindestens: Knochen und Gelenke, Muskelgruppen, Organe, Herz-Kreislauf, Nerven, Gehirn, Atemwege, Verdauung, Urogenitalsystem, Sinnesorgane, Haut und relevante anatomische Schichten – jeweils nur soweit reale, fachlich geprüfte Assets/Strukturen dafür vorhanden sind. Erwartet werden außerdem Struktur-Suche, Klickauswahl, Hervorhebung, Systemfilter, Schichten, Querschnitte, Kamera-Presets, Lernmodus, Quellen, Modellprovenienz, Mobilbedienung und zuverlässiger Fehler-/Retry-/Cleanup-Pfad.

Die 11 derzeit getesteten lokalen GLB-Pfade sind ein funktionierender Startbestand, nicht der Nachweis dieser vollständigen Systemabdeckung. Die größere GLB-Sammlung muss Datei für Datei inventarisiert und mit Inhalt, Qualität, Lizenz, Struktur-Metadaten und Ladeverhalten validiert werden. Kein Modell wird nur aufgrund seines Dateinamens als korrektes Organ-/Knochenmodell ausgegeben.

### HalDo Music Studio Pro – gewünschte Produktionswelt plus echte DAW

Dein Wunsch nach mehreren unterschiedlichen Studio-Bildmotiven und lebendigen Ansichten (Musiker, Sänger, Produzenten; Mensch-, Android- und Cyborg-Varianten) wird als eigenes Creative-World-/Avatar-Designziel geführt. Es darf nicht mit dem Audio-Produktionskern verwechselt werden. Der Kern muss echte Audio-/Sample-Spuren, Aufnahme, Import, MIDI, Piano-Roll, Arrangement, Automation, Mixer, Effekt-/Instrumentketten, Monitoring, Latenz-/Gerätesteuerung, Undo/Redo, Projektwiederherstellung und überprüfbare Exporte tragen.

### HalDo Video Studio Pro – gewünschte Filmwelt plus echtes Schnittsystem

Die gewünschten Film-/Video-Studio-Welten (Regie, Kamera, Darsteller; unterschiedliche Menschen-/Android-/Cyborg-/Hologramm-Ansichten) sind ein eigenes Präsentations-/Creative-World-Ziel. Das eigentliche Videosystem muss unabhängig davon eine robuste Medienbibliothek, Mehrspur-Timeline für Video/Audio/Titel/Untertitel, präzise Schnittmodi, Übergänge, Keyframes/Effekte, Transform/Crop, Farbkorrektur, Audio-Mixing/Synchronisation, Projekt-/Quelldatei-Wiederverknüpfung und reale Exportprofile zuverlässig umsetzen.

### Duplikat- und Eigenständigkeitsregel für alle HalDo-Apps

Jedes Produkt erhält genau eine kanonische Registry-ID, einen klaren primären Startweg, ein verantwortliches Modul und einen eindeutigen Besitzer für Daten und Persistenz. Gemeinsame Engines (z. B. 3D-Viewer, Medienbibliothek, Identität/Avatar-Runtime) sind erlaubt, aber nicht mehrere parallel startbare Vollversionen derselben App. Alte HTML-/JS-Dateien dürfen erst stillgelegt oder gelöscht werden, nachdem direkte Links, Nutzer-Bookmarks, Datenpräfixe, Migration und Tests überprüft sind. Ein Eintrag im App-Launcher oder im Masterplan zählt nicht als umgesetzte Funktion.

### Verbindliche Fertigstellungsstufen

1. **Geplant:** Soll-Beschreibung liegt vor, aber kein nutzbares Modul.
2. **Modul vorhanden:** Start-/UI-Code ist vorhanden; Kernablauf noch nicht durchgängig getestet.
3. **Funktional geprüft:** Die konkret benannten Kernabläufe funktionieren in reproduzierbaren Tests.
4. **Fachlich/technisch abgenommen:** Quellen, Sicherheit, Datenmigration, Geräte-/Mobile-Verhalten, Fehlerfälle und fachliche Kriterien sind geprüft.
5. **Freigegeben:** Version und geprüfter Commit sind dokumentiert, alle maßgeblichen Tests sind grün und eine Veröffentlichung ist ausdrücklich freigegeben.

Keine der vier Kern-Apps wird allein wegen sichtbarer Launcher-Kacheln oder erfolgreicher Teiltests auf Stufe 5 gesetzt.


## 12. Living Identity, lebendige Performer und Foto-zu-Avatar – Soll/Ist 02.12.2026

### Tatsächlicher Ist-Befund

- `js/haldo-living-identity.js` wird aus `index.html` geladen und verwaltet Logo-/Avatar-Auswahl, Emotions-/Aktivitätszustände und eine `logoPath`-Einstellung. Die API enthält `startSpeaking()`, `stopSpeaking()`, `startListening()`, `startThinking()` und `setActivity()`. Die aktuelle Datei beweist eine Identity-/UI-Schicht, nicht einen vollständig animierten Menschen, Audio-Lip-Sync oder eine 3D-Sängerbühne.
- `js/haldo-identity-bridge.js` überträgt Identity-/Emotions-/Aktivitätszustände als Ereignisse. Eine Ereignisbrücke ist noch keine Gesichts-/Körperanimation.
- `js/haldo-human-3d-engine.js` enthält getrennte Three.js-r128-/GLTFLoader-/AnimationMixer-Ansätze. Sie wird in der geprüften `index.html` nicht eingebunden. Die konfigurierten Dateien `assets/avatars/haldo-human.glb`, `haldo-cyborg.glb`, `haldo-android.glb` und `haldo-robot.glb` konnten über den GitHub-Dateizugriff auf `main` nicht bestätigt werden.
- Der aktuelle Hauptstand lädt `HalDo/apps/music-studio-pro/music-studio-pro.js` und `HalDo/apps/video-studio-pro/video-studio-pro.js`; ein gemeinsamer Performer-/Cast-Katalog, Sänger-/Chorbesetzung, Vocal-Track-to-viseme-Zuordnung oder MIDI-to-instrument-performer-Animation ist in der aktuellen Code-Recherche nicht nachgewiesen.

### Zielbild

Ein gemeinsamer Performer-Katalog soll freigegebene `logo.png`-/Porträt-Ableitungen und separate rigged Avatar-Assets für mehrere Apps verfügbar machen. Originale werden niemals überschrieben. Das Musikstudio erhält eine frei konfigurierbare Besetzung (Einzelsänger, Duett, Gruppen/Chor, Instrumentalisten/Band) mit getrennten Vocal-/Instrumentspuren, Performer-IDs und gemeinsamem Timecode. Das Videostudio nutzt dieselben Darsteller in Szenen, Dialogen, Kameraeinstellungen und synchronisierten Exports. Arztbuch und Anatomie erhalten einen optionalen sprechenden Lernbegleiter; anatomische Modelle bleiben separate fachliche Assets und werden nicht als Avatar missbraucht.

### Wichtige technische Unterscheidung

- Ein Foto kann als animiertes Portrait (2D/2.5D) sprechen/singen. Ein einzelnes Foto liefert jedoch nicht zuverlässig einen vollständigen fotorealistischen 3D-Körper mit korrekter Seiten-/Rückansicht und Körper-Rig. Dafür wird ein vorhandenes rigged Modell, ausreichendes Multi-View-/Video-Material oder ein transparenter, geprüfter 3D-Erstellungsdienst benötigt.
- Rigged GLB/VRM-Modelle brauchen tatsächlich vorhandene Bones, Morphs/Expressions und AnimationClips. Die Dateiendung .glb allein reicht nicht.
- Face Landmarker kann optionale Gesichtslandmarken/Blendshape-Scores für Motion Capture liefern; dies generiert weder eine Stimme noch eine komplette Körperanimation.
- Gesangslippen synchronisieren sich zu einer real vorhandenen Audio-/Phonem-/Visemspur. Eine statische Bilddatei erzeugt selbst keinen Song. Instrumentalisten brauchen eine konkrete MIDI-/Audio-Spur und ein getestetes Bewegungs-/Notenmapping.
- Externe Bild-/Video-/Voice-Provider, synthetische Stimmen und persönliche Abbildungen verlangen transparente Rechte-/Einwilligungs- und Providerregeln. Kamera und Mikrofon starten nicht ohne Nutzeraktion und Browserberechtigung.

### Abnahmegrenze

Original-`logo.png`-Hash unverändert; Import/Export/Löschen berechtigter Fotos; 2.5D-Gesichtsausdrücke; rigged 3D-Modell mit Bones/Expressions/Animationclips; Audio-Lip-Sync mit Seek/Pause/Tempo; Einzel-/Duett-/Gruppen-Performance; Instrumentanimation synchron zur realen MIDI-/Audiotimeline; Mehrdarsteller-Videoexport und Reimport; Rechte-/Consent-Prüfung; Browser-/GPU-/Mobiltests; sicherer Cleanup sämtlicher Kamera-/Mikrofon-/Audio-/WebGL-Ressourcen.

**Status:** Geplant. Die aktuelle Identity-/Bridge-Implementierung bleibt erhalten und ist die Integrationsbasis; eine parallele konkurrierende Avatar-Engine oder falsche Fertigmeldung wird nicht angelegt.

Die detaillierte Produktanforderung steht in [HALDO_PRODUCT_ROADMAP_BACKLOG.md – Abschnitt 13](./HALDO_PRODUCT_ROADMAP_BACKLOG.md).


## 13. Media-Studio-Nachweis – Audio-Trim und Browser-Kernabläufe (02.12.2026)

### Geprüfter Stand
- Chromium-CI-Lauf: [#46940425119](https://github.com/haldoaios-Official/HalDo/actions/runs/46940425119), Commit `a92a7f0a793a2f1d80bf7cd95fc8db7a6b5f69e4).
- Ergebnis im Jobprotokoll: **16/16 aktive Music-/Video-Studio-Chromium-Checks bestanden**.
- Music Studio: echter WAV-Import, Binärspeicherung in IndexedDB, Audition, erneutes Öffnen, Arrangement-Clip, Gain/Pan, Trim-Offset 0,02 s und Trim-Dauer 0,06 s, nachweisbares 440-Hz-Signal im WAV-Export sowie keine ungefangenen Laufzeitfehler in den geprüften Abläufen.
- Video Studio: WebM-Import/Metadaten, Fehlerbehandlung beim MediaStream-Setup, nichtleerer WebM-Export und Lesbarkeit durch FFprobe.
- Pages-Build/Deployment für denselben getesteten Code-Commit: [#46940423792](https://github.com/haldoaios-Official/HalDo/actions/runs/46940423792), Versuch 2 erfolgreich.

### Einordnung und offene Lücken
- Diese Ergebnisse belegen konkrete Browser-Kernabläufe, nicht eine vollständige DAW oder ein vollständiges Videoschnittsystem.
- Musikprojekt-JSON transportiert die Audio-Binärdateien noch nicht. Die Assets bleiben browserlokal in IndexedDB; ZIP-Paket und Wiederherstellung in einem frischen Browser sind offen.
- Weiter offen bleiben unter anderem Mikrofon-/Line-Aufnahme, MIDI-Import, umfangreiche Instrument-/Vocal-Engines, Undo/Redo, Automationen und professionelle Produktions-/Masteringfunktionen.
- Video-Mehrspur-Timeline, präzise Schnitt-/Keyframe-/Farbkorrektur-Workflows und umfassende Projekt-/Medienportabilität sind durch diesen Test nicht abgenommen.

**Status:** Die getesteten Flows sind auf Stufe 3 „Funktional geprüft“ einzuordnen. Musik- und Videostudio bleiben insgesamt unvollständig; keine Freigabe auf Stufe 4 oder 5 aus diesen Teiltests ableiten.


## 14. Aktualisierter Media-Studio-CI-Nachweis – ZIP-Prototyp (03.12.2026)

- **Node.js-Prototyp:** [Workflow #46968442646](https://github.com/haldoaios-Official/HalDo/actions/runs/46968442646) – **success**, 7 Assertions: ZIP-Signatur, Schreiben/Lesen, Unicode-Pfad, Manifest, bytegenaue Audio-Nutzdaten, ungültige Archive und Dekompressionslimit.
- **Chromium-Browser-Prototyp:** [Workflow #46980929877](https://github.com/haldoaios-Official/HalDo/actions/runs/46980929877) – **success**, 8 Assertions: Browser-ESM-Import, Blob-Schreiben/Lesen, Deflate-Rundreise, Unicode-Pfad, Manifest, bytegenaue synthetische 32-KiB-Audiodaten, ungültige Archive, Eintragsgrößenlimit und Traversal-Zurückweisung.
- **Music-/Video-Studio-Regression:** Im Chromium-Lauf **16/16 aktive Checks bestanden**.
- **ZIP-Negativtest-Suite:** Commit [b194d80c7cb0f0b68874a4fb96c07282257d282d](https://github.com/haldoaios-Official/HalDo/commit/b194d80c7cb0f0b68874a4fb96c07282257d282d) ergänzt fünf Gruppen: exakte Duplikate im Writer, case-only-Kollisionen, Unicode-NFC/NFD-Kollisionen, manipulierte lokale Dateigröße gegenüber dem Central Directory und Archivgrößenlimit. [Workflow #46996947767](https://github.com/haldoaios-Official/HalDo/actions/runs/46996947767) – **success**, alle fünf Gruppen bestanden.
- **GitHub Pages:** Build/Deployment für den Chromium-Code-Commit [#46980927623](https://github.com/haldoaios-Official/HalDo/actions/runs/46980927623) – **success**. Der Test- und Dokumentationsfortschritt ist nicht gleichbedeutend mit einer neuen App-Funktion.
  
- **Chromium-Speicherprofil:** [Workflow #46997675131](https://github.com/haldoaios-Official/HalDo/actions/runs/46997675131) – 10-/20-/80-MiB-Pakete erfolgreich mit gleicher Länge und Prüfsumme zurückgelesen. Renderer-RSS: Ausgang/Spitze 81,8/132,1 MiB (+50,4 MiB) bei 10 MiB; 83,0/173,0 MiB (+90,0 MiB) bei 20 MiB; 82,1/357,4 MiB (+275,3 MiB) bei 80 MiB. Die Messung ist ein synthetischer Chromium-RSS-Peak und keine exakte exklusive Tab-RAM-Messung; der Anstieg ist dennoch ein Warnsignal gegen unbeschränkte In-Memory-Projektpakete.
- **Nächster Vergleich:** `@zip.js/zip.js@2.25.1` wurde anhand der offiziellen Streaming-API-Dokumentation als Vergleichskandidat aufgenommen, ist aber noch nicht im Repository installiert oder getestet. Sicherheitsanforderung: nicht auf deklarierte ZIP-Größen vertrauen; tatsächliche entpackte Bytes begrenzen und Worker-/WASM-Assets lokal prüfen.
- **Streaming-zip.js-Prototyp:** [Workflow #46998486628](https://github.com/haldoaios-Official/HalDo/actions/runs/46998486628) – 6 Assertion-Gruppen bestanden: native ESM, TransformStream-Ausgabe, striktes Lesen, zählender WritableStream, CRC32 und Manifest. Eine 256-KiB-Datei wurde beim tatsächlichen 1-KiB-Ausgabelimit korrekt abgebrochen.
- **ZIP-Speichervergleich im selben CI-Lauf:** Bei 80 MiB lag zip.js bei +222,9 MiB Renderer-RSS gegenüber JSZipp +274,6 MiB; bei 10/20 MiB war zip.js höher (+109,3/+128,8 MiB gegenüber +50,0/+90,0 MiB). ZIP-Lesezeit für 80 MiB: zip.js 2.515 ms; JSZipp 436 ms. Dies sind synthetische Chromium-RSS-Screeningwerte mit unterschiedlichen Ausgabewegen. zip.js ist daher nur ein besserer Streaming-Prototyp-Kandidat für größere Pakete, keine Produktionsfreigabe.
- **Gesamt-CI:** [#46998486628](https://github.com/haldoaios-Official/HalDo/actions/runs/46998486628) – alle Schritte erfolgreich; zusätzlich **16/16 aktive Media-Studio-Chromium-Checks bestanden**.
- **OPFS-Dedicated-Worker:** [CI #46999390510](https://github.com/haldoaios-Official/HalDo/actions/runs/46999390510) – OPFS-Staging über `createSyncAccessHandleTempStream` mit 2/2/5 Tempstreams bei 10/20/80 MiB und bytegenauem Readback bestanden. Renderer-RSS-Zunahme im aktuellen Cleanup-Lauf: +86,3 / +88,8 / +135,1 MiB; beim 80-MiB-Test Renderer-Ausgang 175,6 MiB und Spitze 310,6 MiB. Im selben CI-Lauf zip.js ohne OPFS: +316,1 MiB, JSZipp: +274,8 MiB. Das ist ein synthetischer Chromium-Vergleich, keine App-Integration.
- **OPFS-Cleanup:** Die zusätzliche Prüfung [CI #47000543811](https://github.com/haldoaios-Official/HalDo/actions/runs/47000543811) ist erfolgreich: In allen drei Szenarien wurden nach dem ZIP-Lauf keine temporären OPFS-Dateien zurückgelassen.
- **Vendortes zip.js-Bundle:** Die lokale Datei `assets/vendor/zipjs/zip-fs-native.min.js` plus BSD-Lizenz wurde gegen die Upstream-Git-Blobs des Tags `v2.25.1` geprüft. Der Browser-Test [#47001731110](https://github.com/haldoaios-Official/HalDo/actions/runs/47001731110) bestand 7 Assertion-Gruppen: Bundle-/Lizenz-SHA, UMD-API, klassischer Dedicated Worker, OPFS-Staging, bytegenaues Readback, OPFS-Cleanup und keine CDN-/Fremd-Origin-Anfragen. Kein separater WASM- oder CDN-Aufruf ist für diesen Ein-Datei-Bundle-Prototyp erforderlich.
- **Paket-/Lizenzprüfung:** Derselbe Lauf bestätigt `@zip.js/zip.js@2.25.1`, BSD-3-Clause und npm-SRI/Tarball-SHA-1.
- **OPFS-Memory-Profil im selben Lauf:** OPFS-Renderer-RSS-Zunahme +86,7 / +88,7 / +139,0 MiB für 10/20/80 MiB Testpakete; normales zip.js ohne OPFS +109,0 / +132,2 / +223,0 MiB; JSZipp +50,4 / +89,8 / +274,7 MiB. Synthetische Chromium-RSS-Messung, keine RAM-Garantie.
- **WebM-Timingkorrektur:** `HalDo/apps/video-studio-pro/video-studio-pro.js` verwendet jetzt `canvas.captureStream(30)` statt einer manuellen `captureStream(0)`-/`requestFrame()`-Folge. Im Lauf [#47001247950](https://github.com/haldoaios-Official/HalDo/actions/runs/47001247950) bestätigte FFprobe den WebM-Export; der nachfolgende vollständige Lauf [#47001731110](https://github.com/haldoaios-Official/HalDo/actions/runs/47001731110) bestand erneut mit **16/16** aktiven Music-/Video-Checks.
- **Pages:** Build/Deployment des Stands mit vendortem Bundle und vollständigem CI [#47001730169](https://github.com/haldoaios-Official/HalDo/actions/runs/47001730169) – **success**.
- **Music Studio – vollständiger ZIP-Projekttransfer:** [CI #47002979424](https://github.com/haldoaios-Official/HalDo/actions/runs/47002979424) – **8/8** neue End-to-End-Prüfungen bestanden. Das aktive Musikstudio exportiert jetzt Projekt-JSON plus separat gespeicherte Audio-Binärdateien in ein ZIP und kann das Paket in einem separaten frischen Browserkontext wiederherstellen.
- **Sicherheits-/Rollback-Nachweise:** Ein veränderter Audioinhalt mit neu berechnetem ZIP-CRC, aber falschem Manifest-SHA-256 wird abgewiesen. Ein simulierter Fehler beim Speichern des neuen Projektzustands löst den Rollback der zuvor gestagten IndexedDB-Audio-Assets aus und erhält den bisherigen Projektzustand. Bereits vorhandene lokale Assets werden nicht überschrieben; Asset-IDs werden beim Restore neu vergeben und Clip-Verweise angepasst.
- **Funktionsnachweis:** Die wiederhergestellte Audio-Datei wird als Blob in IndexedDB abgelegt, in der Musikstudio-Oberfläche abgespielt und ihr 440-Hz-Signal wird erneut im WAV-Render nachgewiesen. Der alte JSON-Export ist weiterhin verfügbar und bleibt ein Metadaten-/Projektzustandsexport ohne Audio-Binärdaten.
- **Integration:** `index.html` lädt `HalDo/apps/music-studio-pro/music-studio-portability.js` vor `HalDo/apps/music-studio-pro/music-studio-pro.js`; die UI bietet getrennte JSON- und ZIP-Aktionen. ZIP-Bibliothek und Worker werden lokal aus dem Repository geladen, nicht von einem CDN.
- **IndexedDB-QuotaExceeded:** Der neueste Lauf [#47003452774](https://github.com/haldoaios-Official/HalDo/actions/runs/47003452774) injiziert einen echten `DOMException('QuotaExceededError')` am `IDBObjectStore.add`-Aufruf. Die Write-Transaktion wird atomar abgebrochen, kein importiertes Asset bleibt zurück und der bisherige Projektzustand bleibt unverändert.
- **Aktualisierter Gesamt-End-to-End-Lauf:** [#47003452774](https://github.com/haldoaios-Official/HalDo/actions/runs/47003452774) – **9/9** Musikprojekt-Portabilitätsprüfungen sowie **16/16** aktive Music-/Video-Studio-Regressionstests bestanden.
- **Aktueller Pages-Stand:** [#47003451508](https://github.com/haldoaios-Official/HalDo/actions/runs/47003451508) – **success** für den aktuellen Code-Commit.
- **Grenzen:** Der End-to-End-Test nutzt ein einzelnes 4-Sekunden-WAV und einen Arrangement-Clip. Worker-Abbruch mitten im Schreiben, Window-Close während OPFS-Schreiben, explizite Cancel-Funktion, Multi-Asset-Projekte an den 80-MiB-Grenzen, Cross-Browser-Verhalten und Neustart/Restore nach Browser-Neustart bleiben offen.
- **Pages:** Build/Deployment für denselben Code-Commit [#47002978621](https://github.com/haldoaios-Official/HalDo/actions/runs/47002978621) – **success**.
**Grenze des Nachweises:** Die ZIP-Tests verwenden synthetische Dateien; Browser-Testgröße 32 KiB. Es ist weder ein echtes Musikstudio-Projektpaket noch die Wiederherstellung in einem frischen Browserprofil nachgewiesen. Große Audio-Projekte, Spitzen-Speicherverbrauch, Worker-Integration, ein zweiter Browser und weitere manipulierte Archivformen bleiben offen. JSZipp ist nicht in `index.html` eingebunden und keine freigegebene Runtime-Abhängigkeit. Der JSON-Projektexport enthält weiterhin keine Audio-Binärdateien.


## 15. Media-Studio-ZIP: kooperativer Abbruch und OPFS-Cleanup – 03.12.2026

Dieser Abschnitt aktualisiert und ersetzt die älteren offenen Abbruch- und Cleanup-Aussagen in Abschnitt 14 für den getesteten Chromium-Pfad.

- **Implementierung:** Der Worker verarbeitet Cancel-Nachrichten für Export und Import, meldet sichere Fortschritts-Checkpoints und wirft `AbortError`, sobald der aktuelle asynchrone ZIP-Schritt beendet ist. Ein Abbruch mitten in einem ZIP-Eintrag ist kooperativ, nicht gewaltsam.
- **OPFS-Cleanup:** Der Export verwendet ein an die Request-ID gebundenes temporäres Verzeichnis. Die von zip.js zurückgegebenen Tempstreams werden explizit per `.dispose()` geschlossen/freigegeben; anschließend wird das Verzeichnis entfernt. Ein Cleanup-Fehler verhindert einen erfolgreichen Status.
- **UI:** HalDo Music Studio Pro zeigt während einer ZIP-Verarbeitung einen Abbrechen-Knopf, deaktiviert parallele ZIP-Aktionen und fordert beim Schließen des Studi-Fensters ebenfalls den Abbruch an.
- **CI-Nachweis:** [#47005022623](https://github.com/haldoaios-Official/HalDo/actions/runs/47005022623) – kompletter Workflow **success**; **12/12** Music-Project-Portability-Chromium-Checks und **16/16** Music-/Video-Studio-Regressionen bestanden.
- **Konkrete Abbruchprüfungen:** Export-Abbruch liefert kein Archiv und entfernt das OPFS-Verzeichnis; der echte UI-Knopf wird sichtbar, geklickt und nach Abschluss wieder verborgen; ein Download bleibt aus. Import-Abbruch gibt kein Projekt zurück und verändert weder IndexedDB noch den bisherigen Projektzustand. Die normale ZIP-Restore-Probe spielt anschließend den Blob wieder ab und weist das 440-Hz-Signal im WAV-Render nach.
- **Grenze:** Der Test belegt kooperative Cancellation und regulären Cleanup in Chromium, nicht Firefox/Edge, einen abrupten Prozessabsturz oder die Recovery nach erzwungener Worker-Terminierung.

**Weiter offen:** integrierte reale Multi-Asset-Projekte an den 20-MiB-/80-MiB-Grenzen, Cross-Browser-Prüfung, Browser-Neustart/Restore sowie Crash-Recovery. Der synthetische Speichervergleich bis 80 MiB ist kein Ersatz für diese App-End-to-End-Prüfungen. HalDo Musik Studio bleibt hinsichtlich DAW-Vollständigkeit auf einer geprüften Teilfunktionsstufe.
## 16. Verifizierter Main-Stand und Port-Entscheidung – 16.12.2026

**Geprüfter Main-Commit:** `ea21f692f44bea4913048e290cf28e000933e973`.  
**Leitregel:** Änderungen aus älteren Branches werden nur nach einem datei- und funktionsbezogenen Abgleich portiert. Ein alter PR-Branch wird nicht als Ganzes über den heutigen Main-Stand gelegt. Alle nachfolgenden Zahlen beziehen sich auf diesen ausdrücklich genannten Commit bzw. den jeweils genannten PR-Head.

### 16.1 Aktuell in Main nachgewiesene Integrationen

- **PR #242 – Fitness:** am 16.12.2026 gemergt (Merge-Commit `4aaa6b4400b999bc5ce295cf07fafc99d703f464`). Der Main-Inventarlauf **#49766286037** auf dem Vorgängerstand `b97ffca` endete erfolgreich mit **73/73 Schritten**. Darin: Fitness Chromium **13/13**, Documents Pro IndexedDB Blob-Wiederherstellung **8/8**, Arztbuch-Dokumente/Einwilligungen/Überweisungen **10/10** und der Live-Pages-Anatomie-Smoke-Test. Die Fitness-App verwendet eine kanonische Registry-ID und wird aus `HalDo/apps/fitness/haldo-fitness.js` geladen.
- **PR #243 – K.I.T.T.-Fenster-Sicherheitsvertrag:** gemergt (Merge-Commit `78eeeb482ab8fb986ba3f7cae31c834d07fcd977`). Übernommen wurden Sicherheits-/Fähigkeitsspezifikation und statischer Vertragstest. Das ist **keine ausführbare Fahrzeug- oder Fenstersteuerung**; es wurde kein OBD-/CAN-Schreibpfad und kein Fahrzeug-Aktor ergänzt.
- **PR #244 – gemeinsame obere Fenstersteuerung:** gemergt (Merge-Commit `b8c4f60bdbc64a71a3dbaed99f6818c7924afddc`). Die Experience-Browserregression bestand mit **14/14 Schritten**. Vorhandene Shell- und App-Stile blieben erhalten; die gemeinsame Steuerung funktioniert für Pro- und Legacy-Fenster.
- **PR #245 – Anatomie Source-Space/Beckenlandmarken-CI:** gemergt (Merge-Commit `993ce5dd3947e5f6aaecfa80227d661c8f1da82f`). Der Source-Space-Workflow bestand mit **15/15 Schritten**; der darin ausgeführte reale 3D-Anatomie-Browserlauf meldete **34/34 Prüfungen bestanden**. Der Lauf prüfte unter anderem die vier originalen Becken-GLBs, Quelltransformationen, Landmark-Grenzen, SHA-geprüfte Human-Atlas-Systeme und den kanonischen Launcher. Die separate Farb-Anatomie-/Portrait-Prüfung bestand mit **10/10 Schritten**. Der Main-Inventarlauf #49766286037 bestätigte außerdem den Live-Pages-Smoke-Test: veröffentlichter 179-Einträge-Anatomiekatalog, Anatomie-Launcher, sichtbarer 3D-Canvas und Landmark-Editor mit manuell einzutragenden Punktpaaren. Das ist kein Nachweis eines vollständigen klinischen Ganzkörpermodells.
- **PR #252 – Atemtrainer Ready-Vertrag:** am 16.12.2026 gemergt (Merge-Commit `ea21f692f44bea4913048e290cf28e000933e973`). Die bestehende Registry-ID `breathing` bleibt erhalten. Das Workspace-Root setzt `data-breathing-ready="true"` erst nach Rendern von Verlauf und Ansicht; der Browser wartet auf diesen expliziten Zustand. Der PR-Inventarlauf **#49768008470** endete mit **72 erfolgreichen Schritten**, wobei der Pages-Smoke-Test im PR-Lauf bewusst übersprungen war; der Atemtrainer-Chromiumtest bestand mit **8/8**. Die nach dem Merge gestartete Main-Inventarprüfung **#49772764204** und der Pages-Build/Deploy **#49772762810** waren beim Erstellen dieses Audits noch in Ausführung; ihr Ergebnis wird nicht vorweggenommen.

### 16.2 PR #67 – v167–v182: kein Gesamt-Merge

PR #67 (`integration/haldo-v167-v182-main-20261203`) ist zum Prüfzeitpunkt **weiterhin offen und Draft**, nicht gemergt. Sein exakter Head ist `b62318b2579b2377d195673719ee01f2a87e4681`; der geprüfte Main-Stand ist `ea21f692f44bea4913048e290cf28e000933e973`. GitHub vergleicht den Branch als **diverged: 25 Commits voraus und 826 Commits zurück**. Der PR umfasst 34 geänderte Dateien mit **13.362 Additionen und 53 Löschungen**; GitHub meldet `mergeable: false`. Für den exakten PR-Head wurden keine Pull-Request-Workflow-Läufe gefunden. Ein grüner Teststand des alten Branches ist daher nicht belegt.

Der alte Port enthält zehn App-IDs, die nicht als aktive IDs in der heutigen Haupt-Shell nachgewiesen sind:
`laborwerte-pro`, `medikamentenplan-pro`, `pflegeprotokoll-pro`, `arzttermine-pro`, `krankheitslexikon-pro`, `medikamentenlexikon-pro`, `pdf-center`, `document-scanner`, `privacy-center`, `data-vault`.

Diese zehn IDs werden **nicht pauschal zusätzlich registriert**. Der aktuelle A–Z-Katalog besitzt bereits die kanonischen Soll-IDs `lab` und `meds`; die aktive App `documents` deckt den zentralen Dokumentenbereich ab. Arztbuch enthält bereits Patienten-/Fallverwaltung, Termine, Medikamente, Allergien, Laborwerte, Vitalwerte, Pflege und Notizen. Für jede fehlende Funktion ist deshalb zuerst zu entscheiden, ob sie eine eigenständige Produktidentität braucht oder als sauber integrierter Bereich der bestehenden App umgesetzt werden muss. Gleiche Daten dürfen nicht in zwei Kacheln mit getrennten Speicherverantwortungen landen.

### 16.3 Speicher- und Plattformkonflikte im alten Port

- Das alte Modul `js/haldo-v167-medical-apps.js` speichert seine Tresorumschläge in zwei getrennten `localStorage`-Schlüsseln (`haldo_v167_laborwerte_vault` und `haldo_v167_medication_vault`) mit eigener Passphrase-/Schlüsselableitung. Es ist nicht an den bestehenden Arztbuch-Tresor angebunden.
- Der aktuelle Arztbuch-Code verwendet den rückwärtskompatiblen AES-GCM-Tresor `v154_arztbuch_encrypted_vault`. Das alte `js/haldo-v180-datavault-core.js` führt zusätzlich eine separate IndexedDB-Datenbank `haldo_datavault_v180` ein. Ohne klare Datenverantwortung, Migrationsvertrag sowie Wiederherstellungs- und Rollbacktests darf daraus kein zweiter konkurrierender Gesundheitsdatenspeicher entstehen.
- Die v173-Pflege-/Terminmodule hängen vom alten `H.MedicalVault` ab. Sie können daher nicht separat geladen werden, bevor ein kompatibler Adapter an die heutige Arztbuch-Datenhaltung getestet ist.
- Die v179/v181/v182-Permission-Module fehlen in der heutigen Main-Shell. Sie müssen gegen die aktuellen System-Center-, Assistant-, Jarvis- und Storage-Verträge geprüft werden. Der alte Permission-Kern wird nicht als bereits vorhandene zentrale Berechtigungsplattform dargestellt.
- Die v175-Dokumentmodule dürfen nicht parallel zum bestehenden Documents-Pro-Speicher importiert werden, bevor Blob-/Datei-, Export-, Wiederherstellungs- und Verschlüsselungsgrenzen abgeglichen sind.
- Die Anatomie bleibt auf dem kanonischen `HalDo/apps/anatomy`-Viewer. Die alten `models/catalog.js`-/`models/loader.js`-/`models/skeleton.js`-Bausteine werden nur portiert, wenn sie einen nachgewiesenen Zusatznutzen liefern und keine zweite Viewer-, Modell- oder Koordinatenquelle erzeugen.

### 16.4 Verbindliche Port-Reihenfolge

1. **Bestehende Bereiche zuerst vervollständigen:** Arztbuch und Documents Pro anhand ihrer aktuellen Datenmodelle erweitern; keine zweite Labor-, Medikations- oder Dokumentenablage.
2. **Kanonische IDs wiederverwenden:** vorhandene `lab`, `meds` und `documents` vor jeder neuen Registry-ID prüfen. Zusätzliche IDs nur nach Duplikat-, Launcher-, Datenverantwortungs- und Abnahmetest anlegen.
3. **Medizinisches Wissen separat prüfen:** Krankheiten-/Medikamentenkataloge nur mit nachvollziehbaren Quellen, Versions-/Prüfdatum, klaren Grenzen und fachlicher Review übernehmen. Der alte statische Beispielkatalog ist kein vollständiges A–Z-Wissenswerk und keine medizinische Freigabe.
4. **Plattformdienste einzeln portieren:** DataVault und Permission-Lifecycle zunächst als technische Adapter-/Vertragsarbeit, mit Migrations-, Sperr-, Widerrufs-, Fehler- und Wiederherstellungstests. Bestehende Benutzer- und Tresordaten müssen erhalten bleiben.
5. **Jeder Port erhält einen neuen Branch auf dem aktuellen Main**, einen eigenen Browser-/Sicherheitsworkflow und einen Abnahmenachweis auf genau diesem Commit. Erst danach wird gemergt.

**Freigabeentscheidung:** PR #67 bleibt ein historischer Quellpool. Seine Module sind Kandidaten für gezielte Ports, aber der gesamte PR ist nicht mergefähig und nicht deployed. Kein Status „fertig“ wird aus der alten Draft-Auditdatei übernommen.

## 17. Travel Planner und Packliste – kanonischer Port (16.12.2026)

PR #248 führt die bestehenden Registry-IDs `trip` und `packing` in ein gemeinsames, kanonisches Modul `HalDo/apps/travel/haldo-travel-planner.js` über. Die alten Inline-Implementierungen werden aus `index.html` entfernt; die Shell lädt genau eine Modulquelle. Die vorhandenen lokalen Store-Schlüssel `haldo_trips_v1` und `haldo_packing_v1` bleiben als Migrations-/Kompatibilitätsgrenze bestehen. Reiseeinträge, Stopps, Budget und Packlisten sind lokale Browserdaten; die Listen können miteinander verknüpft und als JSON exportiert werden.

Der Modulumfang umfasst außerdem Verzeichnisse externer Flug- und Hotelanbieter. Diese Links öffnen HTTPS-Websites direkt beim jeweiligen Anbieter; HalDo behauptet weder aktuelle Verfügbarkeit/Preise noch eine Buchung oder Zahlung über die HalDo-Shell. Es gibt in diesem Port keine Live-Karte, keinen Buchungs-API-Adapter und keine Übermittlung einer Reisebuchung.

Die zugehörige Chromium-Regressionsdatei `scripts/test-travel-planner-browser.mjs` prüft die Legacy-Datenübernahme, XSS-sichere Darstellung untrusted Reisedaten, CRUD und Speicherfehler, Reise-/Stop-/Budgetdaten, Packlisten-Vorlagen/Mengen/Status, Export, HTTPS-Link-Schutz, Reload-Persistenz sowie die Breiten 390/360/320 px. PR #248 wurde am 16.12.2026 um 08:39 UTC mit Merge-Commit `d3a10c58ee51d0481f9289b60b3f2d3493810865` in `main` übernommen. Der PR-Inventarlauf #49749886818 war erfolgreich; der Reiseplaner-/Packlisten-Chromiumtest bestand **17/17**, Fitness **13/13** und der Arztbuch-Dokumenten-/Einwilligungs-/Überweisungstest **10/10**. Jarvis-Erweiterungen verwenden jetzt feste Permission-IDs; unbekannte Skill-IDs und Rechteerhöhungen werden im Browser-Test abgewiesen. Der GitHub-Pages-Build/Deploy für den Merge-Commit lief unter #49755534091 erfolgreich. Der separate Main-Push-Inventarlauf #49755535679 war zum Zeitpunkt dieser Dokumentationsaktualisierung noch in Ausführung; sein Ergebnis wird nicht vorweggenommen.

Die Haupt-Shell lädt `HalDo/apps/travel/haldo-travel-planner.js` genau einmal. Die bestehenden Registry-IDs `trip` und `packing` und Store-Schlüssel `haldo_trips_v1`/`haldo_packing_v1` bleiben erhalten. Externe Flug-/Hotelverzeichnisse öffnen Anbieter-Websites; HalDo behauptet keine Verfügbarkeit, Buchung, Zahlung oder Live-Kartenintegration. Registry-Präsenz allein ist keine App-Freigabe.

## 18. Älterer Music-Studio-PR #5 – kein zusätzlicher Port (16.12.2026)

PR #5 (`feature/native-music-studio-pro-20261127`) fügt die separate Root-Datei `music-studio.js` mit einem 7-Spur-/16-Step-Sequencer hinzu und ändert den Launcher der Medienkachel auf `HalDo.MusicStudio.open()`. Der PR hat keinen zugehörigen Pull-Request-Workflow-Lauf und keinen eigenen Chromium-Audio-/Lifecycle-Test. Sein eigener Änderungsbericht grenzt den Umfang außerdem ausdrücklich von einer vollständigen DAW ab.

Der aktuelle `main` besitzt bereits die kanonische, eingebundene Implementierung `HalDo/apps/music-studio-pro/music-studio-pro.js` (69.335 Bytes beim geprüften Snapshot) und lädt sie zusammen mit `music-studio-portability.js` aus `index.html`. Die bestehende Produktdokumentation weist für diese Runtime unter anderem acht Spuren, Piano Roll, Patternverwaltung, Acht-Takt-Arrangement, Web-Audio-Wiedergabe, WAV-/MIDI-Export, Projekt-JSON und ZIP-Projekttransfer mit lokaler Audio-Portabilität aus. Der ältere 7-Spur-Port wäre daher eine zweite Musikstudio-Engine und ein zweiter Persistenzbereich statt einer Erweiterung der kanonischen App.

**Entscheidung:** Keine Datei aus PR #5 zusätzlich einbinden und keinen zweiten `HalDo.MusicStudio`-Namespace anlegen. Noch offene DAW-Funktionen (insbesondere Mikrofon-/Line-Aufnahme, Audio-Track-Timeline, Automation, Undo/Redo und umfangreiche Instrument-/Effektketten) werden direkt im kanonischen `HalDo/apps/music-studio-pro/`-Modul geplant und mit der bestehenden Media-Studio-Browser-Suite geprüft. PR #5 bleibt ein historischer Referenz-Branch, nicht eine freigegebene Main-Integration.

**Verifikationsgrenze:** Der PR-Branch wurde auf aktuellem `main` verglichen (5 Commits ahead, 975 behind); für seinen Head wurden keine Pull-Request-Workflow-Läufe gefunden. Die Entscheidung stützt sich auf den nachgewiesenen aktuellen Runtime-Pfad und den vorhandenen Produktumfang, nicht auf einen erfolgreichen Test des alten Branches.

## 19. Berechtigungen und Fähigkeiten – Prüfstand 17.12.2026

**Prüfgrundlage:** `main` nach PR #280, Commit `34e8feffd40aeba743f9c6734e27408c29f2c532`. Dieser Abschnitt dokumentiert eine Quellprüfung; er behauptet keine neue Laufzeitfreigabe.

### 19.1 Tatsächlich geladene Dienste in der aktuellen Shell

- `index.html` lädt `js/haldo-control.js` und `HalDo/apps/shared/haldo-assistant-core.js`. Der gemeinsame Assistant ist `H.AssistantCore` (Sprache, Voice-/Jarvis-Brücke und Status), kein `H.AICore`-Berechtigungsdienst.
- `js/haldo-control.js` stellt `H.Control` v1.0.0 bereit. Der Dienst verwaltet App-Profile, Eingabeereignisse und ausdrücklich freizugebende Sensor-Modi (Blick, Blinzeln, Gesicht, Kopf und Hände). Er stoppt laufende Sensorstarts bei App-/Einwilligungswechseln. Die bestehende Chromium-Regression prüft unter anderem, dass beim Seitenstart keine Kamera angefordert wird und dass kein öffentlicher Consent-Bypass existiert.
- Jarvis hat zusätzlich eine feste Skill-Berechtigungsrichtlinie. Sie begrenzt, welche Skills registriert werden dürfen; sie ist kein allgemeiner Browser-Berechtigungsdienst.
- `security.js`, `app-manager.js` und `init.js` liegen zwar im Repository, sind aber keine Script-Einstiegspunkte der aktuellen `index.html`-Shell. `security.js` speichert in seiner alten v150-Implementierung Grants dauerhaft im Storage-Namespace `security` und fragt Browserzugriffe direkt an. Dieser Code darf deshalb nicht mit dem geladenen `H.Control`-Vertrag gleichgesetzt werden.

### 19.2 Noch nicht zentralisierte aktive Browserzugriffe

Die aktuelle Shell enthält weiterhin direkte, app-eigene Zugriffe, die nicht über einen gemeinsamen `H.PermissionCore` laufen:

- Router AI ruft nach einer Benutzeraktion `navigator.geolocation.getCurrentPosition` direkt auf.
- Erinnerungen fragen `Notification.requestPermission()` direkt aus ihrer Schaltfläche an.
- Music Studio fordert das Mikrofon über `navigator.mediaDevices.getUserMedia` beim Start einer Aufnahme an.

Das ist kein Nachweis einer unautorisierten Anfrage beim Seitenstart; die genannten Stellen sind an Aktionen in der jeweiligen App gebunden. Es fehlt aber ein gemeinsamer App-Manifest-, Sitzungsgrant-, Widerrufs- und Statusvertrag für diese Fähigkeiten.

### 19.3 Prüfung der alten Kandidaten aus PR #67

Die Dateien `js/haldo-v179-permission-core.js`, `js/haldo-v181-permission-policy.js` und `js/haldo-v182-permission-lifecycle.js` sind sinnvolle Quellkandidaten, aber **nicht direkt in `main` integriert**:

- v179 führt App-Manifeste, einen sichtbaren Einwilligungsdialog und nur sitzungsgebundene HalDo-Grants für Kamera, Mikrofon, Standort und Benachrichtigungen ein. Browser-Websiteberechtigungen werden getrennt angezeigt; die Anwendung behauptet nicht, diese selbst widerrufen zu können.
- v181 widerruft HalDo-Grants, wenn ein App-Manifest Fähigkeiten entfernt.
- v182 beendet offene HalDo-Einwilligungsanfragen bei einer Manifestverkleinerung und verhindert, dass ein später eintreffendes Browserergebnis noch einen HalDo-Sitzungsgrant erzeugt.
- Die alte Implementierung bindet Audit und den Berechtigungsadapter an `H.AICore`, überschreibt dort `permissions` und erwartet dessen Ereignis-/Statusvertrag. PR #67 führt zusätzlich v178-AI-Core ein. Die aktuelle Shell verwendet dagegen `H.AssistantCore` und `H.Control`. v179–v182 isoliert zu kopieren, ohne die Adaptergrenzen neu festzulegen, wäre daher kein sauberer Main-Port.
- Ein konkreter Punkt muss vor einem Port geändert werden: Die alte Standortprüfung ruft `getCurrentPosition` auf, um eine Berechtigung zu testen, verwirft dabei aber die zurückgegebenen Koordinaten. Der eigentliche App-Aufruf benötigt danach einen zweiten Standortzugriff. Die zentrale Einwilligung muss den echten, vom Benutzer angeforderten Standortvorgang bedienen oder eine geeignete Statusabfrage verwenden; sie darf keinen Standort nur als Probe erfassen und verwerfen.
- Kamera/Mikrofon sind außerdem bereits Teil des `H.Control`-Sensorlebenszyklus. Ein zusätzliches, unabhängiges Consent-Fenster kann sonst doppelte Zustimmungen und unklare Zuständigkeiten erzeugen.

### 19.4 Freigabeentscheidung und nächste technische Gates

PR #67 bleibt ein historischer Quellpool; der veraltete, stark divergierte Branch wird nicht als Ganzes gemergt. Vor einem neuen Permission-Port auf aktuellem `main` sind folgende Punkte Pflicht:

1. Einen einzigen Capability-Vertrag festlegen: App-ID, deklarierte Fähigkeiten, sitzungsgebundene HalDo-Grants, Manifestvalidierung, Widerruf bei Manifestverkleinerung und Abbruch offener Anfragen.
2. `H.Control` als Besitzer des Sensor-/Kameralebenszyklus einbinden oder die Zuständigkeit eindeutig trennen. Keine zweite, konkurrierende Kamera-/Mikrofonfreigabe neben dem bestehenden Sensor-Consent.
3. Jarvis-Skill-Richtlinien und die Fähigkeiten der aktiven Apps auf dieselben kanonischen IDs abbilden, statt einen zweiten Berechtigungsbestand aufzubauen.
4. Router AI (Standort), Erinnerungen (Benachrichtigungen) und Music Studio (Mikrofon) einzeln integrieren. Standortdaten dürfen weder für Logs noch für einen bloßen Berechtigungstest unnötig erhoben werden.
5. Chromium-Nachweise auf genau dem neuen Commit verlangen: keine Browseranfrage beim Boot, Freigabe nur nach sichtbarer Benutzeraktion, Ablehnung ohne Grant, Widerruf nach Manifestverkleinerung, Abbruch offener/verspäteter Anfragen, keine dauerhaften HalDo-Grants nach Neuladen und unveränderte Control-/Assistant-/Jarvis-Regressionen.

**Status:** In `main` existiert aktuell kein geladenes `H.PermissionCore`. Die vorhandenen Sensor-Einwilligungen von `H.Control` sind real, aber kein vollständiger systemweiter Berechtigungsmanager. Kein Permission-Port aus PR #67 gilt damit als fertig oder deployed.

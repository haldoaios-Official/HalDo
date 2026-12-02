# HalDo AI OS Pro Max – Produkt-Roadmap, Ideenregister und Ausbauplan

**Stand:** 02.12.2026  
**Basis:** `main` / `928f6a4f772e01adee8e298010fcefcdfb47b426`  
**Status dieses Dokuments:** Geplante Anforderungen und Recherche – keine Behauptung, dass die beschriebenen Funktionen bereits implementiert oder freigegeben sind.  
**Zweck:** Dauerhaftes Projektgedächtnis für neue Ideen, App-Erweiterungen, technische Recherche, Quellen, Prioritäten und nachweisbare Fertigstellung.

## 1. Verbindliche Regel für neue Ideen und Recherche

Jede neue Idee wird im HalDo-Projektgedächtnis als Datensatz festgehalten und vor einer Implementierung geprüft:

1. **Idee erfassen:** Name, Problem, Nutzerwert, betroffene App(s), A–Z-Kategorie und vorgeschlagene stabile ID.
2. **Bestand abgleichen:** vorhandene Registry, Launcher, Module, Datenhaltung, Masterplan und offene Pull Requests prüfen.
3. **Recherche durchführen:** technische Machbarkeit, Browser-/Geräteunterstützung, Standards, Sicherheitsgrenzen, Datenquellen, Lizenz- und Rechtefragen sowie relevante vorhandene Lösungen untersuchen.
4. **Neuheitsgrad ehrlich bewerten:** eine besondere Kombination oder HalDo-spezifische Umsetzung darf als Konzept beschrieben werden. „Weltweit noch nie erfunden“ wird nicht behauptet, solange keine belastbare Neuheits-/Prior-Art-Prüfung existiert.
5. **Status setzen:** Geplant, In Arbeit, Implementiert – Test offen, Teilweise getestet oder Vollständig freigegeben.
6. **Abnahmekriterien festlegen:** reale Nutzerabläufe, Speicherung/Wiederöffnung, Fehlerfälle, Berechtigungen, Responsive-Verhalten und passende CI-/Browsernachweise.
7. **Projektgedächtnis aktualisieren:** Masterplan, diese Roadmap, passende Fachkataloge und – erst nach tatsächlicher Integration – Registry/App-Liste synchron halten.

Neue Ideen erzeugen **keine Fake-Kacheln und keine leeren Registry-Einträge**. Ein geplantes Vorhaben bleibt als Planung sichtbar, bis ein echtes Modul mit Startweg und Abnahmetests existiert.

## 2. Statusbegriffe

| Status | Bedeutung |
|---|---|
| Geplant | Als Anforderung und Roadmap-Eintrag dokumentiert; nicht als fertige App nutzbar |
| In Arbeit | Es existiert ein konkreter Implementierungszweig oder eine klar abgegrenzte Entwicklungsaufgabe |
| Implementiert – Test offen | Code vorhanden, App-spezifische Nutzung noch nicht ausreichend geprüft |
| Teilweise getestet | Nur der ausdrücklich dokumentierte Testumfang wurde bestanden |
| Vollständig freigegeben | Alle App-spezifischen Freigabekriterien sind auf dem geprüften Commit nachgewiesen |

Die verbindliche Freigabe bleibt `docs/HALDO_APP_ACCEPTANCE_GATE.md`.

## 3. Priorität P0 – HalDo 3D Anatomie Pro Max vollständig ausbauen

**Bestehende App:** `anatomy` / HalDo 3D Anatomie Pro Max  
**A–Z-Zuordnung:** D – Dokumente & Daten bzw. aktuelle Registry-Zuordnung gemäß Live-Mapping; vor einer Änderung immer die tatsächliche Kategorie aus dem aktuellen Repository lesen.  
**Status:** Bestehende Teilintegration; Vollständigkeit der anatomischen Abdeckung und Modellherkunft offen.

### 3.1 Gewünschte anatomische Abdeckung

Die App soll den menschlichen Körper systematisch und nicht nur mit einigen sichtbaren Knochen abbilden:

- **Skelett:** Schädel mit Neuro- und Viszerokranium, Gehörknöchelchen und Zungenbein; Wirbelsäule mit Hals-, Brust- und Lendenwirbeln, Kreuz- und Steißbein; Rippen und Brustbein; Schultergürtel; Ober- und Unterarm; Handwurzel-, Mittelhand- und Fingerknochen; Becken; Oberschenkel, Kniescheibe, Schien- und Wadenbein; Fußwurzel-, Mittelfuß- und Zehenknochen.
- **Gelenk- und Stützsystem:** Gelenkflächen, Gelenkkapseln, Knorpel, Menisken, Bandscheiben, Bänder, Sehnen und Faszien.
- **Muskelsystem:** oberflächliche und tiefe Muskelschichten; Kopf-/Gesichtsmuskeln, Hals, Rücken, Brust, Bauch, Beckenboden, Schulter, Arme, Hände, Hüfte, Beine und Füße; jeder Muskel mit eindeutiger Struktur-ID.
- **Nervensystem:** Gehirnregionen, Hirnhäute, Rückenmark, Hirnnerven, Spinalnerven, Plexus, periphere Nerven und autonomes Nervensystem.
- **Herz-Kreislauf-System:** Herzräume, Klappen, Erregungsleitung, große und regionale Arterien und Venen sowie – soweit das lizenzierte Modell dies hergibt – kleinere Gefäßstrukturen.
- **Lymphatisches und immunologisches System:** Lymphgefäße, Lymphknotenregionen, Milz, Thymus und weitere zuordenbare Strukturen.
- **Atmungssystem:** Nase, Nasennebenhöhlen, Rachen, Kehlkopf, Luftröhre, Bronchialbaum und Lungenlappen.
- **Verdauungssystem:** Mundhöhle, Zähne, Zunge, Speiseröhre, Magen, Dünn-/Dickdarm, Leber, Gallenblase, Pankreas und zugehörige Strukturen.
- **Harnsystem:** Nieren, Nierenbecken, Harnleiter, Harnblase und Harnröhre.
- **Fortpflanzungssystem:** weibliche und männliche innere und äußere Strukturen in fachlich passenden Profilen.
- **Endokrines System und Sinnesorgane:** Schilddrüse, Nebenschilddrüsen, Hypophyse, Nebennieren, Augen, Ohren, Gleichgewichtsorgan und weitere zuordenbare Strukturen.
- **Haut und Gewebe:** Hautschichten, Unterhaut, Faszien, Fett- und Bindegewebe sowie ausgewählte histologische Lernansichten, sofern geeignete Datenquellen und Modelle vorliegen.
- **Profile:** erwachsene männliche und weibliche Profile sowie pädiatrische/Neugeborenenprofile nur mit klarer Alters- und Modellkennzeichnung. Ein visuell adaptiertes Profil darf nicht als klinisch vermessene Anatomie ausgegeben werden.

### 3.2 Viewer-Funktionen

- Vollständiges 3D-Modell mit stabiler Kamera, Zentrierung, Zoom, Drehung und Reset.
- Organsysteme und Gewebeschichten einzeln ein-/ausblenden, isolieren, transparent schalten und zurücksetzen.
- Struktur anklicken; Name, Synonyme, lateinische Bezeichnung, Region, Funktion, Lage, Nachbarstrukturen und Quelle anzeigen.
- Suche über deutsche, lateinische und – soweit verfügbar – internationale Bezeichnungen.
- Ansichten für Vorder-/Rückseite, links/rechts, Schnittebenen und ausgewählte Querschnitte.
- Lernmodus, Quiz und geführte anatomische Touren; Lerninhalte getrennt von klinischen Diagnosewerkzeugen halten.
- Verknüpfung aus dem Arztbuch: eine Anatomie-Struktur kann aus einem passenden Wissensartikel geöffnet werden, ohne Patientendaten unkontrolliert an den Viewer zu übergeben.

### 3.3 Vollständigkeitsnachweis – entscheidend

Die Anzahl der GLB-Dateien, Meshes oder Szenenknoten ist **kein** Nachweis für eine vollständige Anatomie. Für jede Struktur wird ein Datensatz mit stabiler ID, System, Region, Seite, Hierarchie, Modell-/Mesh-Referenz, Quelle, Lizenz, Sprache, Qualitätsstatus und Prüfdatum benötigt.

Eine sichtbare Abdeckungsmatrix muss z. B. zeigen:
- erwartete Strukturen,
- im Modell vorhandene Strukturen,
- fehlende Strukturen,
- nicht eindeutig zuordenbare Strukturen,
- nur schematisch dargestellte Strukturen,
- Quellen-/Lizenzprüfung offen oder abgeschlossen.

Fehlende Knochen, Muskeln oder Organe dürfen nicht stillschweigend durch Platzhaltergeometrie ersetzt werden. Die App muss klar sagen, welche Bereiche geladen und welche noch nicht verfügbar sind.

### 3.4 Asset- und Integrationsregeln

- Alle bestehenden GLB-Dateien bleiben unverändert, bis Herkunft, Lizenz, Profil und Verwendung geprüft wurden.
- Pro Modell vollständige Inventarisierung von GLB-Version, Generator, Erweiterungen, Meshes, Materialien, Knoten, Transformationen, Bounds und Decodieranforderungen.
- Draco-Assets benötigen einen passenden Decoder und einen nachgewiesenen Fehler-/Fallback-Pfad.
- Quellen und Lizenznachweise werden je Asset erfasst; eine Lizenz eines Katalogs wird nicht pauschal auf alle vorhandenen Dateien übertragen.
- Anatomie-Assets bleiben strikt von Avatar-/Cyborg-Assets getrennt.
- Die eigenständige `anatomie.html` und der Viewer im Arztbuch müssen denselben geprüften Katalog und dieselben Quellenmetadaten verwenden, statt getrennte, widersprüchliche Anatomie-Bestände zu erzeugen.

### 3.5 Abnahmetests

Für jedes Profil: Modell vollständig laden; erwartete Struktur-IDs gegen Manifest abgleichen; Sichtbarkeit pro System schalten; mehrere repräsentative Strukturen anklicken; Treffer und Detailkarte prüfen; Suchtreffer isolieren; Reset; Modellwechsel; fehlende Datei/Decoder/Netzwerkverbindung; Größenänderung; Mobilansicht; Browser-Neustart. Zusätzlich muss die anatomische Benennung und Zuordnung fachlich geprüft werden.

## 4. Priorität P0 – HalDo Arztbuch Pro Max erweitern

**Bestehende App:** `arztbuch`  
**Status:** Patienten-/Fallverwaltung und verschlüsselter lokaler Tresor sind teilweise getestet; die veröffentlichte statische GitHub-Pages-Ausführung ist keine freigegebene Mehrbenutzer-Patientenakte.

### 4.1 Wissensbereiche

- Krankheiten A–Z: Definition, Ursachen, Risikofaktoren, Symptome, Warnzeichen, Diagnostik, Differenzialdiagnosen, Behandlung und Prävention – stets quellen- und versionsgebunden.
- Medikamente A–Z: Wirkstoffe getrennt von konkreten Arzneimittelprodukten, Stärken und Darreichungsformen; Warnhinweise, Gegenanzeigen, Nebenwirkungen, Interaktionen und offizielle Gebrauchsinformationen.
- Laborwerte A–Z: Material, Methode, Einheiten, labor-/methodenabhängige Referenzbereiche, Präanalytik, Ergebnisverlauf und Quellen.
- Diagnostik, Impfungen, Vorsorge, medizinische Fachgebiete, Anatomie und Gesundheitsbildung.
- Pflegewissen: Assessment, Pflegeziele, Maßnahmen, Evaluation, Übergabe, Pflegebericht und Betreuung.
- Medizinische Begriffe und Abkürzungen mit Such- und Querverweisen.

### 4.2 Patientenversorgung und Dokumente

- Patienten- und Fallakte; Anamnese, Allergien, Diagnosen, Befunde und Vitaldaten.
- Medikamentenplan mit sauber getrennten Zuständen: verordnet, geplant, bereitgestellt, verabreicht, ausgelassen, verweigert, abgesetzt und tatsächlich eingenommen (nur wenn belegt).
- Pflegeplanung, Pflegebericht, Aufgaben, Übergabe, Wund-/Sturz-/Schmerz-/Flüssigkeitsdokumentation.
- Dokumente, Einwilligungen, Widerrufe, Behandlungsverträge, Vertretungsnachweise, Überweisungsentwürfe, Arztbriefe und Entlassunterlagen.
- Krankenkasseninformationen, Fristen, Kontakt- und Antragsunterlagen; keine erfundene Leistungszusage und keine nicht vorhandene Kassen-API vortäuschen.
- Druck-/PDF-Export mit Vorschau, Versionsstand und nachvollziehbarem Status.
- Notfallübersicht und Rollen-/Zugriffsmodell; Notfallaktionen müssen tatsächlich angeschlossen oder deutlich als nicht verfügbar markiert sein.

### 4.3 HalDo AI im Arztbuch

- Artikel und Dokumente verständlich erklären und zusammenfassen; Quellen und Versionsstand unmittelbar zeigen.
- Unsicherheit, fehlende Daten und widersprüchliche Quellen sichtbar machen.
- Patientenkontext nur nach aktiver Berechtigung und notwendiger Zweck-/Einwilligungsprüfung übergeben.
- Keine automatische Diagnose, Verordnung, Dosierung oder Therapieentscheidung.
- KI-Antworten sind Hilfestellung und kein Ersatz für ärztliche Prüfung.
- Jede KI-Aktion mit App-Kontext, verwendeter Quelle, Zeitpunkt und ausgeführter Aktion nachvollziehbar machen.

### 4.4 Daten- und Sicherheitsgrenzen

Eine statische GitHub-Pages-Seite mit lokalem Browserspeicher darf nicht als sichere produktive Praxis-/Klinik-Mehrbenutzerplattform für echte Patientendaten freigegeben werden. Echte Patientennutzung verlangt ein dafür konzipiertes Backend, Identitäts- und Rechteverwaltung, sichere Schlüsselverwaltung, Mandantentrennung, Audit, Backup/Restore, Datenschutz- und Rechtsprüfung sowie geeignete Verträge und Betriebsprozesse.

## 5. Priorität P1 – HalDo Musik Studio Pro Max zur echten DAW ausbauen

**Bestehende App:** `music-studio`  
**Status:** Native Basisintegration in `main`; weitergehende Living-Studio-Erweiterungen aus PR #25 sind nicht automatisch Teil von `main`.

### 5.1 Produktionsoberfläche

- Mehrspur-Projekt mit Audio-, MIDI-, Instrumenten-, Vocal-, Drum-, Sample- und Bus-Spuren.
- Arrange-/Clip-Timeline mit Zoom, Raster, Snap, Loop, Marker, Takt-/Tempoanzeige und präzisem Schneiden/Verschieben.
- Piano-Roll, MIDI-Noten, Velocity, Quantisierung, Controller und MIDI-Dateiimport/-export.
- Drum-Sequencer, Step-Pattern, Songstruktur, Loop-Bibliothek und virtuelle Instrumente.
- Live-Aufnahme von Mikrofon und – soweit unterstützt – externen Audioquellen; Geräte-/Berechtigungsstatus sichtbar.
- Monitoring, Metronom, Count-in, Punch-in/out, Latenz-/Pufferanzeige und Aufnahmeabbruch.
- Mixer mit Kanalzügen, Bus-/Send-Routing, Lautstärke, Panorama, Equalizer, Kompressor, Gate, Reverb, Delay und Mastering-Kette.
- Automationsspuren für Lautstärke, Panorama, Filter und unterstützte Effektparameter.
- Undo/Redo, Versionshistorie, Autosave, Wiederherstellung und Projekt-Backup.
- Export von WAV/PCM mit wählbarer Samplerate, Bittiefe und Kanalzahl; später weitere Formate nur nach realer Codec-/Browserprüfung.

### 5.2 Song- und KI-Werkzeuge

- Songtext-, Reim-, Struktur-, Akkord- und Melodieassistent.
- KI-Vorschläge für Genre, Tempo, Stimmung, Arrangement und Instrumentierung.
- Generierung von Musik/Audio erst nach Anschluss eines tatsächlich verfügbaren Providers oder eines lokalen Modells; Providerstatus, Nutzungsrechte, Kosten und Grenzen sichtbar.
- Stems-/Spurentrennung und Vocal-Werkzeuge nur bei angebundenem, getestetem Dienst oder lokalem Modell.
- Ergebnisse als eigene, bearbeitbare Projektspuren mit Herkunfts-/Lizenzmetadaten speichern.
- Kein vorgetäuschter KI-Export und keine zufällig erzeugte Audiodatei als fertiger Song deklarieren.

### 5.3 Technische Leitlinien

- Web Audio API als Audio-Routing-/Effekt-Grundlage; AudioWorklet für geeignete Echtzeitprozesse außerhalb des Hauptthreads.
- Web MIDI nur nach Feature Detection, HTTPS-/Berechtigungsprüfung und expliziter Nutzerfreigabe. Datei-basierter MIDI-Workflow bleibt als Fallback erhalten.
- Mikrofon-/Audioaufnahme über unterstützte Media-Capture-/MediaRecorder-Abläufe, einschließlich Berechtigungsabbruch und Geräteverlust.
- AudioContext erst auf Nutzeraktion starten; beim Schließen/Stoppen alle Streams, Nodes, Worklets und Ressourcen sauber freigeben.
- Echte Hardware-/Mobiltests sind zusätzlich zu isolierten Browser-Tests erforderlich.

### 5.4 Abnahmetests

Reales Audio importieren und abspielen; mindestens mehrere Spuren arrangieren; MIDI-Datei importieren/exportieren; Aufnahme mit echter Eingabe starten/stoppen; Berechtigung verweigern; Audio-Gerät trennen; Projekt speichern und wieder öffnen; Undo/Redo; WAV-Export mit überprüfbarem Header, Dauer und nichtstummen Samples; Ressourcen-Cleanup; Mobil-/Desktop-Test.

## 6. Priorität P1 – HalDo Video Studio Pro Max zum echten NLE ausbauen

**Bestehende App:** `video-studio`  
**Status:** Native Basisintegration in `main`; echte Quellvideo-Import-/Render-/Export-Abnahme und mehrere Produktionswerkzeuge bleiben offen.

### 6.1 Schnitt- und Medienwerkzeuge

- Projekt-Bin für Videos, Bilder, Audio, Untertitel, Grafiken und 3D-/Avatar-Assets.
- Mehrspur-Timeline mit Video-, Audio-, Bild-, Text-, Untertitel- und Effektebenen.
- Schneiden, Trimmen, Ripple-Edit, Split, Verschieben, Duplizieren, Übergänge, Marker und präzise Zeitcode-Steuerung.
- Vorschau mit Scrubbing, Wiedergabesteuerung, Proxy-/Thumbnail-Erzeugung und Audio-Wellenformen.
- Crop, Resize, Position, Rotation, Geschwindigkeit, Freeze-Frame, Stabilisierung (nur bei implementiertem Verfahren) und Bild-in-Bild.
- Farbkorrektur, Weißabgleich, Belichtung, Kontrast, Kurven und LUT-Unterstützung mit klaren Import-/Lizenzregeln.
- Keyframes, Titel, Untertitel, Texteinblendungen, Masken, Greenscreen/Chroma-Key und Compositing.
- Tonmischung, Voice-over, Musik, Synchronisation und Audio-Fades.
- Exportprofile mit Auflösung, Seitenverhältnis, Framerate, Codec und Qualitätsangabe.
- Autosave, Versionen, Wiederherstellung, Projekt- und Medien-Relinking.

### 6.2 KI- und Bildfunktionen

- Storyboard aus Text; Szenenliste und Shot-Plan.
- Bildgenerierung und echte Bildbearbeitung als eigenes Werkzeug oder integrierte Creative-Image-Funktion.
- Video-Generierung nur mit real angebundenem Provider/Modell; Status und Nutzungsrechte offenlegen.
- Untertiteltranskription, Sprecher-/Szenenmarkierung und Übersetzung nur mit tatsächlichem Dienst bzw. lokalem Modell.
- KI-Schnittvorschläge bleiben überprüfbare, editierbare Vorschläge; Originalmedien nicht destruktiv überschreiben.
- Render- und Asset-Herkunft sowie Provider-Lizenz-/Nutzungsbedingungen speichern.

### 6.3 Technische Leitlinien

- WebCodecs für frame-orientiertes Decoding/Encoding prüfen und nur nach Browser-/Codec-Feature-Detection verwenden.
- MediaRecorder ist für unterstützte Aufnahmeströme geeignet, ersetzt aber nicht automatisch einen vollständigen Timeline-Renderer.
- Für Verarbeitung großer Medien Worker-/Offscreen-Strategien, Speicherlimits, Abbruch, Fortschritt, temporäre Dateien und Bereinigung planen.
- Fallbacks dürfen keine falschen Export-Erfolgsmeldungen erzeugen; unterstützte Ausgabeformate müssen nach tatsächlichem Test angezeigt werden.

### 6.4 Abnahmetests

Reale lokale MP4-/WebM- und Bild-/Audiodateien importieren; Metadaten dekodieren; Vorschau und Timeline tatsächlich abspielen; Schnitte und Übergänge rendern; exportiertes Video erneut öffnen und Dauer/Framerate/Audio/Bild prüfen; Abbruch und Speicherfehler simulieren; große Dateien, fehlende Codecs, Berechtigungen und Mobilansicht testen.

## 7. Gemeinsame KI-/Cyborg-Schicht für alle HalDo-Apps

**Ziel:** Nicht 86 voneinander getrennte KI-Chatbots bauen, sondern eine gemeinsame, kontrollierte HalDo-AI-/Cyborg-Plattform bereitstellen, die Apps über eindeutige Fähigkeiten verwenden.

### 7.1 Gemeinsamer Dienstvertrag

Konzeptionelle Schnittstellen – vor Implementierung an die tatsächliche HalDo-Runtime anpassen:

- `HalDo.AI.assist({ appId, task, context, permissions })`
- `HalDo.AI.generate({ appId, outputType, prompt, parameters, permissions })`
- `HalDo.Cyborg.present({ appId, state, message, voice })`
- `HalDo.Events.publish({ appId, event, payload })`
- `HalDo.Assets.register({ appId, asset, provenance, rights })`

Dies ist eine Architekturidee, noch kein Nachweis vorhandener Runtime-APIs. Vor Implementierung müssen Dateipfade, Versionen und vorhandene AI-/Voice-/Identity-Module erneut geprüft werden.

### 7.2 Regeln für jede App

- Jede App kann die gemeinsame HalDo-KI kontextbezogen aufrufen, wenn diese Funktion für ihre Aufgabe sinnvoll ist.
- Die App übergibt nur erforderliche Daten; medizinische, finanzielle und private Inhalte werden standardmäßig nicht pauschal an KI-Provider weitergegeben.
- Vor externen Aktionen, kostenpflichtigen Generierungen, Senden/Teilen/Löschen und sensiblen Datenzugriffen sind passende Bestätigungen und Berechtigungen erforderlich.
- Provider-API-Schlüssel bleiben serverseitig oder in einer sicheren, vom Nutzer kontrollierten Infrastruktur; niemals fest codiert in `index.html` oder öffentlichen GitHub-Dateien.
- Provider nicht verfügbar: verständliche Offline-/Nicht-verbunden-Meldung und weiterhin benutzbare Kernfunktionen, soweit möglich.
- Jede Antwort unterscheidet KI-generierten Inhalt, Nutzerinhalt, importierte Daten und verifizierte Quelle.
- Cyborg-/Avatar-Ansicht und Stimme sind eine Bedienoberfläche; sie erhalten nicht automatisch Zugriff auf Dateien, Mikrofon, Kamera, Patientendaten oder Systemeinstellungen.
- Voice-/Avatar-Ereignisse müssen mit den realen App-Zuständen verbunden sein. Keine manuelle Statusvorschau als Live-Integration ausgeben.

### 7.3 Cyborg-Erlebnis

- Getrennte Human-, Android-, Cyborg- und Hologramm-Profile.
- Eigene 2D-/3D-Identität, Sprech-/Lipsync-Status, Blickrichtung, Gesten und barrierearme Textalternative.
- Rollen-/Aufgabenprofile: Assistent, Moderator, Musikproduzent, Videoeditor, Anatomie-Lernbegleiter und Arztbuch-Erklärhilfe.
- Avatar-Assets benötigen eigene Rigging-/Animations- und Rechteprüfung; anatomische GLBs dürfen nicht für Avatare verwendet werden.
- Ein gemeinsamer Eventbus kann sichtbare Produktions-/App-Zustände anzeigen, aber echte Jobs müssen die Ereignisse auslösen.

## 8. Neue geplante App-Ideen für die A–Z-Planliste

Die folgenden Vorschläge sind **geplant und noch nicht als Registry-Apps implementiert**. Sie dürfen nicht als fertige App-Kacheln angezeigt werden.

| A–Z | Vorgeschlagene App-ID | Name | Eigenständiger Nutzen |
|---|---|---|---|
| C | `creator-asset-hub` | HalDo Creator Asset Hub Pro | Gemeinsame Medienbibliothek und Projektablage für Bild, Audio, Video, 3D und Cyborg-Assets |
| I | `ai-context-hub` | HalDo AI & Cyborg Context Hub Pro | Zentrale Steuerung von KI-Providern, App-Kontext, Berechtigungen, Aktionen, Voice-/Avatar-Brücke und Status |

### 8.1 HalDo Creator Asset Hub Pro

- Gemeinsame Bibliothek für Bild-, Audio-, Video-, 3D-, Text-, Prompt- und Projektdateien.
- Tags, Suche, Sammlungen, Thumbnails, Metadaten, Versionierung und nicht-destruktive Derivate.
- Lizenz-/Rechteinformationen, Urheber, Quelle, Erstellungswerkzeug, Provider und Nutzungsgrenzen.
- Assets aus Musik-, Video-, Bildstudio, Anatomie und Cyborg-Projekten kontrolliert wiederverwenden.
- Dateityp-/Größenprüfung, Import-Quarantäne, Duplikat-Erkennung per Hash, Backup, Export/Import und beschädigte Datei-Wiederherstellung.
- Lokale Bibliothek zunächst klar von späterer sicherer Cloud-Synchronisierung trennen.

### 8.2 HalDo AI & Cyborg Context Hub Pro

- Sichtbares Kontrollzentrum für konfigurierte KI-Provider, Verbindungstests, Modell-/Fähigkeitslisten und Ausfallstatus.
- App-übergreifende Berechtigungen und klare Datenfreigabe je App/Arbeitsablauf.
- Kontextübergabe mit minimal erforderlichen Daten und Herkunftsnachweis.
- Einwilligungs-/Bestätigungsprotokoll für Aktionen; keine geheimen API-Schlüssel im Browser.
- Voice-/Cyborg-Präsenz mit echter Laufzeitverbindung statt rein manueller Vorschau.
- Testlabor für „KI verbunden“, „Provider nicht verfügbar“, „Berechtigung abgelehnt“, „Aktion abgebrochen“ und „Daten dürfen nicht geteilt werden“.

### 8.3 Neue besondere Funktionsidee: HalDo Cross-Studio Scene Graph

Dies ist zunächst eine **Funktionsidee**, keine weitere App-Kachel: Ein gemeinsames Projektmodell verbindet Szenen, Zeitachsen, Medien, Figuren, Texte, Audio, Video, 3D und KI-Aufträge. Ein Nutzer kann z. B. eine Szene im Bildstudio entwerfen, sie mit einer Cyborg-Figur besetzen, Musik zuordnen und daraus eine Video-Timeline aufbauen. Jedes Element hat eine stabile Projekt-ID, Version, Quelle, Rechteangabe und Rückgängig-/Wiederherstellungsbezug. Dadurch entsteht ein echter durchgängiger Produktionsablauf statt isolierter App-Demos.

## 9. Gemeinsame Projekt- und Datenarchitektur

- Einheitliche App-/Projekt-IDs und klare Besitz-/Zugriffskontexte.
- Gemeinsamer Asset-Metadatensatz: Typ, Dateiformat, Größe, Hash, Quelle, Lizenz, Erstellungsdatum, App, Projekt, Version und Status.
- Projekt- und Asset-Referenzen bleiben stabil, auch wenn ein Asset in mehreren Apps verwendet wird.
- Jede App definiert ihre Datentypen, Speichergrenzen, Export-/Importformate und Migrationsregeln.
- Autosave ist nicht gleich Backup; Backups müssen exportierbar und Wiederherstellungen testbar sein.
- Echtzeit-/Cloud-Funktionen benötigen ein sicheres Backend und nachvollziehbare Synchronisationskonflikte.
- Ereignisse sind versioniert, begrenzt und validiert; kein ungeprüfter HTML-/Script-Import aus Projekt-Assets.
- System Center zeigt geplante, implementierte und getestete Funktionen getrennt.

## 10. Recherche- und Standardquellen

Diese Quellen bilden die Ausgangsbasis der technischen Recherche. Sie müssen bei konkreter Implementierung erneut auf Version, Gültigkeit und Lizenz geprüft werden.

### 3D und Anatomie
- Khronos glTF Registry und glTF 2.0: https://registry.khronos.org/glTF/ und https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html
- Khronos Draco-Kompressionserweiterung: https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_draco_mesh_compression
- Z-Anatomy Projekt und Lizenzhinweise: https://github.com/Z-Anatomy/Unity-app_Z-Anatomy (CC BY-SA 4.0 laut Projekt-Lizenzdatei; konkrete Assets und Credits einzeln prüfen)
- Anatomie-Referenzbenchmark: https://github.com/Grypa-JJ/anatomy-atlas-3d (öffentliches Projekt mit vielen einzeln auswählbaren Strukturen; Benchmark für Funktionsumfang, keine automatische Freigabe oder Übernahme von Assets)

### Musik, Audio und Video
- Web Audio API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- AudioWorklet: https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet
- Web MIDI API und Berechtigungen: https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API
- MediaStream Recording API: https://developer.mozilla.org/en-US/docs/Web/API/MediaStream_Recording_API
- WebCodecs API: https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API

### Medizinische Daten und Herkunftsnachweis
- BfArM ICD-10-GM: https://www.bfarm.de/DE/Kodiersysteme/Klassifikationen/ICD/ICD-10-GM/_node.html
- BfArM OPS: https://www.bfarm.de/DE/Kodiersysteme/Klassifikationen/OPS-ICHI/OPS/_node.html
- HL7 FHIR R5 Provenance: https://hl7.org/fhir/R5/provenance.html

### Recherchebefunde vom 02.12.2026
- glTF 2.0 beschreibt ein interoperables Format für Szenen, Nodes, Meshes, Materialien, Skins und Animationen; die Existenz einer GLB-Datei belegt aber nicht, dass ihr Inhalt ein vollständiger menschlicher Körper ist.
- Draco-komprimierte Primitive benötigen passende Decodierung; der Loader muss die Erweiterung tatsächlich unterstützen.
- Web Audio API ist eine breit verfügbare Browsergrundlage; AudioWorklet ermöglicht geeignete Audioverarbeitung außerhalb des Hauptthreads.
- Web MIDI ist nicht in allen verbreiteten Browsern verfügbar und verlangt sicheren Kontext sowie Nutzerberechtigung. Der MIDI-Editor muss daher auch ohne angeschlossenes MIDI-Gerät funktionieren.
- WebCodecs bietet kontrollierte Audio-/Video-Decodierung und -Kodierung, benötigt aber Feature-/Codec-Erkennung und einen getesteten Fallback.
- MediaRecorder kann unterstützte Audio-/Videoströme aufnehmen; das ist nicht dasselbe wie ein vollständiger nichtlinearer Timeline-Renderer.
- BfArM führt versionierte amtliche Klassifikationen wie ICD-10-GM und OPS; medizinische Codes dürfen daher nicht als dauerhaft unveränderliche, manuell gepflegte Listen behandelt werden.
- FHIR Provenance bietet ein Modell, um Entstehung und Einfluss auf Ressourcen nachvollziehbar zu dokumentieren.

## 11. Bekannte Repository-Basis und offene Punkte

- Die aktuelle Qualitätsdokumentation auf `main` weist 86 Registry-Apps, 0 vollständig freigegebene Apps, 3 teilweise browsergetestete Apps und 83 offene individuelle Funktionsabnahmen aus. Maßgeblich ist `docs/HALDO_APP_ACCEPTANCE_GATE.md`; bei jeder Aktualisierung ist der Live-Stand neu zu lesen.
- Die 44 geplanten A–Z-IDs sind nicht registriert und dürfen nicht als vorhandene Apps gezählt werden.
- Die aktuelle Anatomie hat eine Teilintegration und Browser-Smoke-Nachweise. Die genaue anatomische Strukturabdeckung, Quellen-/Lizenzvollständigkeit und fachliche Richtigkeit müssen unabhängig nachgewiesen werden.
- PR #6 ist als native Musik-/Videostudio-Basis in `main` dokumentiert.
- PR #25 „HalDo Living Music & Video Studios“ ist in der geprüften Bestandsdokumentation ein Draft. Seine Teiltests belegen nur die ausdrücklich genannten Abläufe; fehlende Provider, session-only Galerie und erfolgreiche echte Video-Render-/Exportabnahme bleiben offene Punkte.
- Arztbuch-Patienten- und Fallverwaltung ist teilweise integriert und getestet. Weitere Dokument-, Einwilligungs-, Überweisungs-, Pflege-, Rollen-/Backend- und medizinische Datenbereiche sind nicht vollständig freigegeben.
- Keine Änderung an bestehenden Apps darf parallel eine zweite Registry-ID, einen zweiten Vault oder einen konkurrierenden Launcher für dieselbe Funktion erzeugen.

## 12. Entwicklungsreihenfolge

1. **Projektgedächtnis und Roadmap dokumentieren** – dieser PR.
2. **Anatomie-Audit vervollständigen** – tatsächlichen Haupt-Viewer, alle GLB-Manifeste, Strukturabdeckung, Quellen-/Lizenzregister und Profile vergleichen.
3. **Anatomie-Abdeckungslücken priorisieren** – zuerst Skelett, Muskelgruppen, Nervensystem, Organe und Gefäße; Modelle erst nach Herkunfts-/Qualitätsprüfung zuordnen.
4. **Arztbuch-Fachkataloge und Datenlebenszyklus** – getrennte, quellenbasierte Datensätze für Krankheiten, Medikamente, Labor und Pflege; sichere Architektur vor echter Patientennutzung.
5. **Musikstudio real abnehmen** – reale Geräte, MIDI, Mikrofon, Mehrspurprojekt, Import, Speicherung, WAV-Export und Ressourcen-Cleanup.
6. **Videostudio real abnehmen** – Quelldatei importieren, dekodieren, schneiden, Timeline rendern, exportieren und Ergebnis erneut öffnen.
7. **Shared AI/Cyborg Bridge** – API-Vertrag, Rechte, Backend-Provider, App-Kontext, Voice-/Avatar-Events und Ausfallpfade in einem gemeinsamen Modul umsetzen.
8. **Creator Asset Hub** – erst nach Klärung gemeinsamer Asset-Metadaten und Persistenz bauen.
9. **Cross-Studio Scene Graph** – nach stabiler Asset-Bibliothek und echten Studio-Workflows integrieren.
10. Nach jeder Phase Qualitätsfreigabe, Dokumentation und CI auf dem geprüften Commit aktualisieren.

---

**Arbeitsregel für künftige Sitzungen:** Vor einer neuen Idee oder Umsetzung zuerst dieses Dokument, `HALDO_MASTERPLAN.md`, `docs/HALDO_APP_ACCEPTANCE_GATE.md`, die Live-Registry und die betroffenen offenen PRs prüfen. Eine neue Idee wird hier mit Recherche und Status dokumentiert. Bestehende Apps bleiben die maßgebliche Basis; neue Kacheln werden erst nach echter Implementierung registriert.

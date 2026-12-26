# HalDo AI OS Pro Max – Produkt-Roadmap, Ideenregister und Ausbauplan

**Stand:** 04.12.2026  
**Basis:** aktueller `main`-Stand; Commit/SHA wird vor jeder Änderung neu aus GitHub gelesen  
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
**A–Z-Zuordnung:** D – Dokumente & Daten (bestehende Zuordnung laut Integrationshistorie); vor jeder Änderung den aktuellen Live-Mapping-Test erneut ausführen.  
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
**Status:** Native Basisintegration in `main`; ein echter WebM-Quellclip wurde in Chromium importiert und als WebM mit Video- und Audiostream exportiert (12/12 Media-Studio-CI-Checks auf Commit `44838652` bestanden). Mehrspur-Timeline und weitere Produktionswerkzeuge bleiben offen.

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
- PR #25 „HalDo Living Music & Video Studios“ ist in der geprüften Bestandsdokumentation ein Draft. Seine Teiltests belegen nur die ausdrücklich genannten Abläufe; fehlende Provider und session-only Galerie bleiben offene Punkte. Unabhängig davon ist der aktuelle aktive Video-Studio-WebM-Import-/Exportpfad inzwischen durch die Media-Studio-CI auf Commit `44838652` nachgewiesen.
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


## 13. HalDo Living Identity, Living Human, Performer Stage und echte Lippen-/Instrumentensynchronisation

**Nutzeranforderung vom 02.12.2026:** Die vorhandene HalDo-Marke `logo.png` und vom Nutzer ausdrücklich ausgewählte/berechtigte persönliche Bilder sollen nicht nur als statische Bilder erscheinen. In den Apps soll daraus – soweit das Quellmaterial und die Technik es erlauben – eine lebendige, realistisch wirkende 2D-/2.5D- oder rigged 3D-Identität werden. Diese Identität soll sprechen, singen, spielen, schauen, sich bewegen und in Szenen auftreten können. Der Nutzer soll einzelne Sänger, Duette, gemischte Gruppen, Frauen-/Männergruppen, Chöre sowie Instrumentalisten und ganze Bands nach Anzahl und Besetzung zusammenstellen können.

**Status:** Geplante Produkterweiterung. Die vorhandenen Identity-/Avatar-Dateien sind nur teilweise integrierte technische Ansätze. Diese Spezifikation ist kein Nachweis einer bereits vorhandenen Sänger-/Darstellerfunktion.

### 13.1 Das Original bleibt geschützt – lebendige Ableitungen separat

- Das originale `logo.png` bleibt unverändert erhalten und weiterhin das offizielle HalDo-Markenbild. Es wird niemals beim Animieren, Zuschneiden, Retuschieren, Generieren oder Export überschrieben.
- Innerhalb des Studios kann der Nutzer eine **abgeleitete HalDo-Living-Identity** auswählen: animiertes Markenporträt, stilisierte 2.5D-Figur oder separat erstelltes rigged 3D-Human-/Cyborg-Modell.
- Persönliche Fotos/Videos werden nur importiert, wenn der Nutzer sie bewusst auswählt und die nötigen Rechte bzw. Einwilligungen für alle erkennbaren Personen hat. Fremde Gesichter und Stimmen werden nicht ohne Zustimmung als nachgebildete Darsteller oder Stimmen ausgegeben.
- Quelldatei, unveränderte Originalkopie, Ableitungen, Projektzuordnung, Herkunft, Einwilligung, Provider, Bearbeitungen und Löschstatus sind getrennt dokumentiert.
- Standard ist lokale Verarbeitung und lokale Speicherung, soweit praktikabel. Vor einer Übertragung an einen externen Generierungs-/Avatarprovider muss der Nutzer die zu übertragenden Daten, den Anbieter und den Zweck ausdrücklich sehen und bestätigen.
- Eine animierte Darstellung ist eine digitale Figur/Medienproduktion, keine echte lebende Person. Die App kennzeichnet KI-generierte oder synthetische Stimmen/Bilder als solche, wenn sie exportiert oder geteilt werden.

### 13.2 Drei klar getrennte Animationsstufen

1. **Living Portrait (2D/2.5D):** Ein berechtigtes Porträt wird mit Gesichtslandmarken und Ebenenanimation zum sprechenden/singenden Porträt. Augenblinzeln, Blickrichtung, Kopfneigung, Mimik und Mundbewegungen sind möglich, soweit das Quellbild die Region sichtbar enthält. Das Bild bleibt die Originalquelle; die Animation wird als separate Ableitung gespeichert.
2. **Rigged 3D Human/Android/Cyborg:** Ein echtes humanoides 3D-Asset mit Körper-Skelett, Haut/Mesh, Materialien, Gesichts-Rig, Ausdrücken und Animationen. Das Modell muss über geprüfte Knochen-/Morph-/Expression-Kanäle verfügen; eine bloße GLB-Datei oder ein Foto reicht dafür nicht.
3. **Live Capture:** Optional Webcam-/Kamera-Tracking für Gesicht, Kopf und – mit geeignetem Motion-Capture-Setup – Körperbewegung. Die Kamera startet nie automatisch; Berechtigung, Vorschau, Aufnahmestatus, lokaler/Cloud-Verarbeitungsweg und Stopp sind sichtbar.

Ein einzelnes statisches Foto kann eine glaubwürdige sprechende Porträtanimation ermöglichen, aber nicht verlässlich einen vollständigen, fotorealistischen, frei beweglichen 3D-Körper mit korrekter Seiten-/Rückansicht, Händen, Kleidung und vollständigem Rig liefern. Dafür braucht HalDo ein passendes rigged Modell, mehrere Ansichten/Video-Scan oder einen ausdrücklich angebundenen und überprüften 3D-Erstellungsdienst mit anschließender Qualitäts- und Rechteprüfung. Die Anwendung darf keine nicht vorhandene 3D-Geometrie als echte Modellierung vortäuschen.

### 13.3 Gemeinsamer Live-Performer-Baukasten

Geplant ist eine gemeinsame Runtime (Arbeitsname: **HalDo Living Cast Engine**) und ein gemeinsamer Performer-Katalog, den mehrere Apps verwenden können. Das ist zunächst ein Plattformbaustein, keine weitere App-Kachel und noch keine existierende Runtime-API.

Jedes Performer-Profil benötigt mindestens:
- stabile Performer-ID und Version,
- Quelle (HalDo-Logo-Ableitung, Nutzerfoto, selbst erstelltes Modell, lizenzierter Avatar oder KI-generiertes Asset),
- Assetklasse (Porträt, 2.5D, rigged 3D, Android, Cyborg, Hologramm),
- Rechte-/Einwilligungsstatus und Nutzungsgrenzen,
- Modell-/Rig-Version, Gesichts-Expressionskanäle und Körper-Bones,
- Stimme/Voice-Profil getrennt vom Bild, Herkunft und Freigabe,
- Sprach-/Lippen-Sync-Zuordnung,
- Bewegungs-/Gestenbibliothek und verfügbare Animationen,
- App-/Projektfreigaben, lokale Asset-Referenz und Export-Provenienz.

Ein gemeinsamer Performer darf zwischen Musikstudio und Videostudio wiederverwendet werden, ohne das Quellbild, die Stimme oder die ursprüngliche Asset-Datei zu kopieren oder zu verändern. Rechte, Aufnahmeeinwilligungen und Projektzugriffe bleiben pro Nutzer/Projekt kontrollierbar.

### 13.4 Lippen, Gesang, Sprache und Mimik

- **Audio-Lip-Sync:** Eine tatsächlich vorhandene Gesangs-/Sprachspur steuert die Mund-/Kiefer- und Visem-Bewegungen des Performers. Für rigged Avatare werden, wo vorhanden, standardisierte Mund-/Gesichtsausdrücke (A/I/U/E/O, Jaw Open, Blink und Emotionen) genutzt.
- **Text-/Phonem-Sync:** Wenn ein Gesangs-/Sprachdienst Text, Zeitstempel oder Phoneme ausgibt, werden diese auf eine editierbare Visem-/Lippen-Timeline übertragen. Der Nutzer kann die Synchronisation korrigieren.
- **Face Capture:** Optional kann eine berechtigte Kameraerfassung die Mimik eines Darstellers in Blendshape-/Expression-Werte umsetzen. Face Capture und Audio-Lip-Sync sind zwei getrennte Quellen; sie dürfen nicht unkontrolliert gegeneinander arbeiten.
- **Mimik und Verhalten:** Blinzeln, Blick, Kopfbewegung, lächeln, nachdenken, singen, zuhören und Bühnenreaktionen werden mit editierbaren Intensitäten/Keyframes gesteuert.
- **Synchronität:** Audio- und Animationsspuren verwenden denselben Projekt-Timecode. Latenz, Versatz und Korrekturmöglichkeit sind sichtbar.
- Es gibt keine Lippenbewegung ohne passende Audio-/Phonemquelle, außer einer ausdrücklich als Vorschau gekennzeichneten Demoanimation. Vorhandene Musik wird nicht als Stimme ausgegeben.

### 13.5 HalDo Musik Studio – Sänger, Gruppen, Band und Instrumentalisten

Der Nutzer soll innerhalb des bestehenden Musikstudio-Projekts eine Besetzung erstellen und bearbeiten können:

- Einzelsängerin oder Einzelsänger, Duett, Trio, mehrstimmige Gruppe, gemischte Gruppe oder Chor.
- Frei wählbare Anzahl von Performern; die UI zeigt eine durch Browser-/GPU-Leistung begrenzte Empfehlung statt unbegrenzte Figuren zu versprechen.
- Je Performer Rolle: Lead Vocal, zweite Stimme, Backing Vocal, Chor, Rap, Sprecher oder Instrumentalist.
- Frei wählbare, respektvoll beschriebene Geschlechtspräsentation und Stimmart (z. B. weiblich/männlich/neutral bzw. nutzerdefiniertes Profil), Stimmumfang, Klangcharakter und Sprache. Das Aussehen wird nicht automatisch aus der Stimme oder umgekehrt abgeleitet.
- Bandbesetzung: Piano/Keyboard, Gitarre, Bass, Schlagzeug, Percussion, Geige und weitere auswählbare Instrumente; die konkrete Instrumentbibliothek wird separat nach Lizenz und Browserfähigkeit festgelegt.
- Jeder Sänger und Instrumentalist erhält eine eigene Performer-ID, Bühnenposition, Bewegungs-/Animationsspur und – sofern vorhanden – zugehörige Audio-/MIDI-/Stem-Spur.
- Instrumentbewegungen müssen tatsächlich auf die Noten/Audioereignisse der zugehörigen Instrumentenspur abgestimmt sein. Eine Figur, die nur zufällig auf einem Instrument gestikuliert, zählt nicht als spielender Musiker.
- Sänger bewegen Mund und Gesicht passend zum eigenen Vocal-Stem; Background-Chor kann eigene zeitversetzte/stimmige Spuren haben.
- Bühnenbild, Licht, Kamerawinkel, Kleidung/Look, Animation und Performerpositionen können als Presets gespeichert und später bearbeitet werden.
- Audio-Spuren und Figuren werden unabhängig bearbeitet: Stimme ersetzen, Figur wechseln, Instrumentenspur ändern, Bewegungsintensität anpassen und Takes vergleichen, ohne andere Projektspuren zu zerstören.
- Live-Mikrofonaufnahme und tatsächlich angeschlossene/generierte Vocal-Stems können eine Performance steuern. Eine synthetische Gesangsstimme benötigt einen real angebundenen, lizenzierten Provider oder ein lokal verfügbares Modell; der Performer allein erzeugt keine Gesangsaufnahme.
- Export: Songmaster und auf Wunsch ein synchronisiertes Performance-Video. Beide Ausgaben werden aus demselben Projekt-Timecode erzeugt.

### 13.6 HalDo Video Studio – lebendige Darsteller und virtuelle Filmproduktion

- Wiederverwendung des gleichen Living-Cast-Katalogs und derselben freigegebenen Performer-Profile wie im Musikstudio.
- Besetzung: Hauptdarsteller, Nebenrollen, Moderator, Sprecher, Statisten und Cyborg-/Android-/Hologramm-Figuren.
- Szeneneditor mit Umgebung, Bühne/Set, Positionen, Blickrichtung, Gesten, Laufwegen, Animation, Requisiten und Kamera-/Licht-Presets.
- Szenen-/Shot-Timeline mit Kameraperspektiven, Close-up, Totalen, Wechseln und Übergängen.
- Voice-over/Dialogszenen mit Audio-Lip-Sync, Untertiteln, mehreren Darstellern und editierbaren Takes.
- Reale Kamera-/Videoclips und digitale Figuren können getrennt aufgenommen und anschließend in der Timeline kombiniert werden.
- Render- und Exportpfad muss den echten Video-/Audioinhalt erzeugen und das Ergebnis erneut importier-/abspielbar prüfen. Eine hübsche Szenenvorschau ist kein fertiger Videoexport.
- Alle synthetischen Darsteller und KI-generierten Medien erhalten Herkunfts-/Nutzungsmetadaten und werden auf Wunsch des Nutzers als KI-generiert erkennbar gekennzeichnet.

### 13.7 HalDo 3D Anatomie und HalDo Arztbuch – lebendige Lernbegleitung, aber getrennte Anatomie

**3D-Anatomie:**
- Eine fotorealistisch wirkende menschliche Guide-Figur kann als optionaler Sprecher/Lernbegleiter neben dem Modell stehen, Inhalte vorlesen und eine anatomische Tour führen.
- Zusätzlich kann ein anatomisches Ganzkörpermodell mit Haut, Muskulatur, Skelett, Organen, Gefäßen und Nerven als getrenntes anatomisches Asset durch Schichten-/Schnitt-/Isolationsfunktionen erkundet werden.
- Das menschliche Guide-Modell ist **nicht** das anatomische Körpermodell. Avatar-Skelett/Mesh, Anatomie-Meshes und medizinische Struktur-IDs bleiben getrennte Assetklassen.
- Bewegte Muskel-/Gelenk-/Kreislaufdarstellungen werden nur dort gezeigt, wo die zugrundeliegenden Modelle und fachlichen Bewegungs-/Physiologiedaten validiert sind. Keine klinische Funktion aus einer künstlerischen Animation ableiten.

**Arztbuch:**
- Ein lebendig wirkender Arztbuch-Lernbegleiter kann medizinische Begriffe, Befunde, Labor-Erklärungen, Anatomie-Touren und Pflege-Lerninhalte vorlesen/erläutern.
- Bei einer Anatomie-Erklärung kann der Begleiter eine Struktur im kanonischen 3D-Viewer hervorheben; die Auswahl und Erklärung bleiben getrennte, nachvollziehbare Aktionen.
- Patientendaten werden nicht automatisch an das Avatar-System, externe KI-Provider oder Voice-Dienste übertragen. Zugriff nur über die bestehenden Rechte-/Zweck-/Einwilligungsprüfungen und nur auf notwendige Daten.
- Der Avatar ist keine Ärztin/kein Arzt und stellt keine Diagnose oder Therapieentscheidung dar. Medizinische Inhalte bleiben quellengebunden und fachlich prüfpflichtig.

### 13.8 Technische Architektur und Integrationsgrenzen

Vorgesehene Bausteine (Namen sind Architekturvorschläge, nicht als bereits vorhandene APIs zu verstehen):
- `HalDo.LivingCast`: Performer-Katalog, Profile, Instanzen, Stage und gemeinsame Ereignisse.
- `HalDo.AvatarRig`: Modellimport, Rig-/Bone-/Expression-Mapping, AnimationMixer und Ressourcenverwaltung.
- `HalDo.LipSync`: Audio-/Phonem-/Visem-Timeline, manuelle Korrektur und Audio-Zeitbasis.
- `HalDo.MotionCapture`: optionale Face-/Body-Capture-Eingänge, Berechtigungsprüfung und lokaler Verarbeitungsstatus.
- `HalDo.Stage`: Bühnen-/Szenenlayout und Performance-Spuren für Musik-/Videoprojekte.
- `HalDo.AssetProvenance`: Original, Derivat, Lizenz, Einwilligung, Quelle, Hash und Version.

**Wichtig:** Der aktive `H.Launch`-/App-Fensterpfad, das vorhandene `H.Store`, die Musik-/Videostudio-Module und die Identitätsmodule müssen zuerst vollständig verstanden werden. Neue Runtime-APIs dürfen nicht neben bestehenden APIs ungetestet eingeführt werden. Jede Engine wird genau einmal geladen; jede App verwendet denselben gemeinsamen Dienst, aber behält ihre eigene Produktoberfläche und Datenverantwortung.

### 13.9 Recherchierte technische Grundlage

- **glTF/Three.js Animation:** Rigged Bones, Morph Targets, Material-/Transformanimationen und AnimationClips können über den Three.js-Animationsmotor gesteuert und überblendet werden. Das funktioniert nur, wenn das importierte Modell entsprechende Bones, Morph Targets und Clips tatsächlich enthält.
- **VRM:** Der Avatar-Standard ergänzt glTF um humanoide Knochen, LookAt, Expressions, SpringBone und Avatar-Metadaten/Rechte. Die Expressions umfassen standardisierte Mimik und Mundformen für Lip-Sync.
- **MediaPipe Face Landmarker:** Optionaler Face-Capture-Eingang; die Web-Dokumentation beschreibt 478 3D-Gesichtslandmarken und – bei Aktivierung – 52 Blendshape-Koeffizienten. Das ist Gesichts-/Mimiktracking, keine komplette 3D-Körpergenerierung und keine Gesangsproduktion.
- **Kamera/Mikrofon:** `getUserMedia()` benötigt sicheren Browserkontext und explizite Medienberechtigung. MediaRecorder kann unterstützte Streams aufnehmen, ersetzt aber keinen vollständigen Mehrspur-Renderer.
- **Audio:** Web Audio/AudioWorklet können Audioverarbeitung und Echtzeit-Routing unterstützen. Für die Musikerbewegung muss die Audio-/MIDI-Quelle zusätzlich auf die Performer-Animation abgebildet werden.
- **Video:** WebCodecs erlaubt frame-orientiertes Decoding/Encoding in unterstützten Browsern. Feature-/Codec-Erkennung, Speichergrenzen, Abbruch und ein getesteter Fallback bleiben erforderlich.

Referenzen:
- Three.js Animation System: https://threejs.org/manual/pages/animation-system.html
- VRM 1.0 Specification / expressions: https://github.com/vrm-c/vrm-specification/tree/master/specification/VRMC_vrm-1.0
- VRM Features: https://vrm.dev/en/vrm/vrm_features/
- MediaPipe Face Landmarker: https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker
- `getUserMedia()`: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- MediaRecorder: https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder
- AudioWorklet: https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet
- WebCodecs: https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API

### 13.10 Tatsächlicher Ist-Befund im aktuellen main-Code (02.12.2026)

- `js/haldo-living-identity.js` ist in `index.html` geladen. Es bietet Avatar-Modus-/Logo-Modus-/Emotions-/Aktivitätszustände, eine `logoPath`-Einstellung und sprech-/hör-/denkbezogene UI-Zustände. Das Modul ist aktuell keine nachgewiesene rigged 3D-Gesichts- oder Audio-Lip-Sync-Engine.
- `js/haldo-identity-bridge.js` ist ebenfalls geladen und synchronisiert Identitäts-/Emotions-/Aktivitätsereignisse. Das allein animiert weder einen vollständigen 3D-Körper noch eine Gesangsperformance.
- `js/haldo-human-3d-engine.js` enthält eine separate Three.js-r128-Engine mit GLTFLoader-/AnimationMixer-Ansatz und Modellpfad-Konfigurationen. Diese Datei wird in der aktuellen `index.html` nicht eingebunden; die referenzierten Pfade `assets/avatars/haldo-human.glb`, `haldo-cyborg.glb`, `haldo-android.glb` und `haldo-robot.glb` konnten über die GitHub-Dateiabfrage auf `main` nicht bestätigt werden. Sie werden deshalb nicht als vorhandene Avatar-Assets gezählt.
- Die aktuelle `index.html` lädt hingegen `HalDo/apps/music-studio-pro/music-studio-pro.js` und `HalDo/apps/video-studio-pro/video-studio-pro.js`. Die Gap-Analyse beschreibt den derzeit nachgewiesenen Sequencer-/Projekt-/Import-/Vorschau-/Exportumfang und die noch offenen Produktionsfunktionen.
- Im geprüften Quellcode wurde keine aktive Zuordnung von Gesangs-Audiospuren zu Avatar-Visemen, keine Mehrpersonen-/Chor-Bühne und keine Note-/Instrument-zu-Handanimationsspur nachgewiesen.

**Konsequenz:** Vor einer Live-Performer-Implementierung müssen Asset-Status, tatsächliche Script-Reihenfolge, Three.js-Versionen, Voice-/Audioquelle, Render-Lifecycle und Berechtigungen geprüft werden. Die vorhandene LivingIdentity- und IdentityBridge-Implementierung bleibt erhalten; sie wird kontrolliert erweitert und nicht durch einen Parallelbau ersetzt.

### 13.11 Abnahmekriterien für Living Cast

1. Originaldatei `logo.png` bleibt bytegenau unverändert; abgeleitete Porträts/Modelle werden separat versioniert.
2. Import eines berechtigten Porträts, explizite Vorschau, Speicherung, Wiederöffnung, Export und Löschung funktionieren ohne Änderung der Quelle.
3. 2D-/2.5D-Porträt zeigt Augen-/Mund-/Kopfbewegungen; fehlende Gesichtsbereiche oder ungünstige Fotos werden verständlich gemeldet.
4. Ein rigged 3D-Avatar lädt mit geprüften Bones, Gesichts-Expressions, Animationclips, Kamera-/Bounds-Setup und sichtbarem Lade-/Fehlerstatus.
5. Audio-/Phonem-Lip-Sync folgt einer tatsächlich vorhandenen Gesangsspur und bleibt bei Projektseek, Pause, Tempoänderung und erneutem Start zeitlich synchron.
6. Musikstudio: Einzelstimme, Duett und vom Nutzer konfigurierte Gruppe; jede Figur hat die richtige eigene Vocal-Spur und synchronisierte Animation.
7. Musikstudio: gewählte Band-/Instrumentalistenrollen bewegen Hände/Körper zur tatsächlich zugeordneten MIDI-/Audioinstrumentenspur; fehlende Noten-/Rig-Mappings werden als nicht unterstützt angezeigt.
8. Video Studio: mindestens zwei Darsteller in einer Szene, getrennte Dialog-/Voice-Spuren, synchronisierte Lippen, mehrere Kameraeinstellungen, Timeline-Export und erneutes Öffnen des Ergebnisses.
9. Anatomie/Arztbuch: Lernbegleiter spricht eine geprüfte Erklärung und hebt die zugehörige Struktur im separaten, kanonischen Anatomie-Viewer hervor; keine Verwechslung von Avatar- und Anatomie-Assets.
10. Kamera-/Mikrofonberechtigung verweigert, Gerät getrennt, Provider nicht verfügbar, Audio fehlt, Rig/Clip fehlt, Modell beschädigt, Speicherlimit und Exportabbruch werden sicher behandelt.
11. Schließen eines Fensters stoppt MediaStreams, AudioNodes, AnimationLoops, Worker, Renderers und ObjectURLs; erneutes Öffnen hinterlässt keine doppelten Engines oder EventListener.
12. Desktop-/Mobil-/Tastatur-/Reduced-Motion-Tests sowie Browser-/GPU-Lasttests mit mehreren Performern bestehen. Der zulässige Performerumfang richtet sich nach gemessener Geräteperformance.
13. Jede synthetische/extern generierte Stimme und jedes generierte Bild hat nachvollziehbare Provider-/Lizenz-/Herkunftsmetadaten und wird nicht als echte Live-Aufnahme ausgegeben.

**Fertigstellungsstatus:** Geplant. Kein Performer-Cast, keine vollständige rigged 3D-Avatar-Pipeline, kein Gesangs-Lip-Sync und keine Instrumentalisten-Performance werden derzeit als abgenommen gezählt.


## 12. Fortschritt – Bildstruktur und nächste Medien-Studio-Prüfung (02.12.2026)

### Bild-/Avatarstruktur
- [x] `assets/images/README.md` angelegt und erneut von GitHub abgerufen.
- [x] `assets/avatars/README.md` angelegt und erneut von GitHub abgerufen.
- [x] `docs/visual-identity/README.md` angelegt und erneut von GitHub abgerufen.
- [x] `docs/HALDO_IMAGE_BRIEF_AND_ASSET_REGISTER.md` angelegt und erneut von GitHub abgerufen.
- [ ] Persönliche Referenzbilder vom Projektverantwortlichen erhalten und für konkrete Einsatzzwecke freigegeben.
- [ ] Avatarvarianten aus freigegebenen Referenzen erstellen, Originaldateien getrennt erhalten und Darstellung testen.

Der letzte Struktur-Commit lautet `a5df7c61dd43d231b30916469f6ce521edf14ace`; der GitHub-Pages-Build/Deployment-Lauf #46901257098 ist erfolgreich. Das ist ein Deploymentnachweis für die Dokumentationsänderung, kein App-Funktionsnachweis.

### Nächster Arbeitsblock: Musikstudio und Videostudio
Die aktuelle Gap-Analyse bleibt maßgeblich: `HalDo/apps/music-studio-pro/music-studio-pro.js` und `HalDo/apps/video-studio-pro/video-studio-pro.js` sind eigenständige aktive Module. Musik besitzt bereits Sequencer, Piano-Roll, Arrangement, Mixer, Web-Audio-Wiedergabe, WAV-/MIDI-Export und Projekt-JSON/Autosave. Offen sind insbesondere Audio-/Sample-Import, Aufnahme, Audio-Tracks/Wellenformen, MIDI-Import, Automation, Undo/Redo und erweiterte Instrument-/Effektketten.

Video besitzt bereits Clip-Import, Reihenfolge/Trim, Vorschau, Titel-Overlay, WebM-Export und Projektdatei. Offen sind insbesondere echte Mehrspur-Timeline, Übergänge, Titel-/Untertitelspuren, Effekte/Keyframes, Transform/Crop, Farbkorrektur, Audio-Mixer/Wellenformen und belastbare Exportabnahme mit realen Quellclips.

**Arbeitsregel:** Vor einer Funktionsänderung die aktuellen Module und den bestehenden Browser-Test vollständig prüfen. Eine Erweiterung muss den vorhandenen Projekt-/Speichervertrag erhalten, eine gezielte Regression ergänzen und darf nicht als vollständige DAW bzw. NLE bezeichnet werden, solange die jeweiligen Produktionsabläufe fehlen.

### Nachweis – Media-Studio-CI auf main (02.12.2026)
- [x] Workflow `.github/workflows/validate-media-studios.yml` so erweitert, dass Änderungen an den aktiven Studio-Modulen, `index.html`, dem Regressionstest und dem Workflow selbst auch bei Push auf `main` geprüft werden.
- [x] Commit `44838652e202acb38314422f83b3b1ff4c4e701f`: Syntaxprüfungen für Musik- und Videomodul bestanden; FFmpeg und Playwright/Chromium erfolgreich eingerichtet; aktiver Chromium-Regressionstest erfolgreich.
- [x] Musikstudio: Groove/Arrangement mit acht Takten, Start/Stopp der Web-Audio-Wiedergabe, valider 44,1-kHz-PCM-WAV-Export, MIDI-Header, Projekt-Export/-Import und Wiederöffnung mit persistierter BPM-Einstellung geprüft.
- [x] Videostudio: generierten WebM-Testclip unabhängig im Chromium-Decoder geprüft, über den aktiven Import geladen, Vorschau-Metadaten gelesen, MediaStream-Setupfehler mit wiederhergestellter Export-Schaltfläche geprüft und echten WebM-Export mit Video-/Audiostreams sowie FFmpeg-Decodierung verifiziert.
- [x] Ergebnis: 12/12 benannte Chromium-Checks erfolgreich; keine ungefangenen JavaScript-Laufzeitfehler in diesen Testabläufen.
- [ ] Noch nicht abgenommen: vollständige DAW-/NLE-Funktionalität, reale Mikrofon-/Line-Aufnahme, Audio-/Sample-Import in das Musikprojekt, MIDI-Import, Mehrspur-Audio-/Video-Timeline, Automation, Undo/Redo, professionelle Instrument-/Effektketten und umfangreiche Exportprofile. Der erfolgreiche Test gilt nur für die konkret genannten Abläufe.
- [ ] Nächster Umsetzungsschritt: Musikstudio-Audioimport und Aufnahmefähigkeit getrennt technisch prüfen; vor Implementierung vorhandene Projekt-/Speicherverträge und Browserberechtigungs-/Cleanup-Pfade absichern. Keine neue parallele App oder Registry-ID anlegen.

## 14. Technische Vorprüfung – Music Studio Audioimport (02.12.2026)

### Befund im aktiven `HalDo/apps/music-studio-pro/music-studio-pro.js`
- Das Projektmodell ist derzeit auf acht fest definierte Synth-/Drum-Spuren und deren Step-/Piano-Noten-Daten ausgelegt. Pattern und Arrangement referenzieren diese festen Track-IDs.
- Die vorhandene Schaltfläche „Projekt öffnen“ liest ausschließlich HalDo-Projekt-JSON (`HalDoMusicStudioPro`, Formatversion 1). Sie ist kein Audio-/Sample-Import.
- Der aktuelle Echtzeit- und WAV-Renderpfad plant Synth-/Drum-Noten über Web Audio; ein importiertes `AudioBuffer`, Sample-Track oder Audio-Clip-Modell ist im geprüften Modul nicht vorhanden.
- `H.Store` speichert derzeit den strukturierten Projektzustand. Binäre Audio-Dateien gehören nicht als Base64 in dieses JSON: das würde Größe, Performance und Zuverlässigkeit verschlechtern.
- Beim Schließen des Studiofensters stoppt der bestehende AudioContext/Timer; neue Audio-Buffer-/Object-URL-/IndexedDB-Ressourcen müssen denselben sicheren Cleanup- und Fehlerpfad erhalten.

### Sichere Implementierungsreihenfolge
1. Versioniertes Medien-Asset-Schema und IndexedDB-Repository mit atomarem Schreiben/Lesen/Löschen, Fehlerbehandlung bei gesperrtem/vollständigem Speicher und klarer Projektzuordnung entwerfen.
2. Begrenzten Audioimport ergänzen: Browser-Decodierung über `decodeAudioData`, erlaubte/erkannte Audio-MIME-Typen, Größen-/Dauergrenzen, verständliche Fehlermeldungen und Abbruch ohne beschädigten Projektzustand.
3. Ein echtes Sample-/Audio-Clip-Modell mit stabiler Asset-ID und Track-/Clip-Parametern ergänzen; Metadaten im Projekt speichern, Binärdaten separat halten.
4. Sample zunächst in einer isolierten Vorschau/Audition testen; danach in Echtzeit-Arrangement und Offline-WAV-Render integrieren. Mute/Solo/Gain/Pan, Startposition, Trim und Projekt-Wiederöffnung müssen dieselbe Quelle verwenden.
5. Export/Import-Portabilität definieren: JSON-Projekte müssen fehlende Assets klar anzeigen; ein transportables Projektpaket muss Medien mitführen und beim Import validiert wiederherstellen. Kein stiller Verweis auf Object-URLs oder nur browserlokale IDs.
6. Regressionstests ergänzen: gültige Datei, ungültiger Typ, beschädigte Datei, übergroße Datei, Decode-Fehler, IndexedDB nicht verfügbar/voll, doppelter Import, Fenster schließen während Import/Wiedergabe, Projekt schließen/öffnen, WAV-Render mit hörbar/nachweisbar nichtstummen Sample-Daten und Asset-Relink.

### Abgrenzung
Mikrofon-/Line-Aufnahme ist ein eigener Folgeschritt nach stabiler Asset-/Clip-Pipeline: Nutzeraktion und Browserberechtigung, Gerätewechsel/-verlust, Aufnahmeabbruch, Audio-Input-Monitoring, Track-Erstellung, WAV-Export und garantiertes Stoppen aller MediaStreams beim Schließen. Aufnahme wird nicht durch einen bloßen `getUserMedia()`-Button als fertig bewertet.

**Status (02.12.2026, aktualisiert):** Audioimport, IndexedDB-Speicherung, Audition, Audio-Clips im Arrangement, Echtzeit-/WAV-Wiedergabe, Clip-Gain/Pan und Trim-Parameter sind implementiert. Der Chromium-CI-Lauf #46940425119 auf Commit `a92a7f0a793a2f1d80bf7cd95fc8db7a6b5f69e4` meldet **16/16 Checks bestanden**. Der Test prüft explizit Trim-Start 0,02 s und Trim-Dauer 0,06 s am `AudioBufferSourceNode`, nachweisbares 440-Hz-Signal im WAV-Export sowie keine Laufzeitfehler beim Verlassen der Trim-Felder. Diese Abnahme gilt nur für die konkret getesteten Abläufe. Projektportabilität mit eingebetteten Audiodateien ist weiterhin offen. Bestehende Projektversion 1 und acht Synth-/Drum-Spuren bleiben rückwärtskompatibel; keine vorhandene Spur/Pattern-ID umdeuten und keine zweite Musik-App registrieren.



## 15. Verbindlicher A–Z-Funktionsumfang – HalDo Musik Studio Pro Max (02.12.2026)

### Produktziel
HalDo Musik Studio Pro Max wird als mehrsprachiges, kulturübergreifendes Musik-, Gesangs-, Text-, Aufnahme-, Arrangement-, Mixing- und Produktionsstudio geplant. Die folgende Liste ist ein verbindlicher Produktumfang und keine Behauptung, dass diese Funktionen bereits implementiert sind. Musik Studio und Video Studio bleiben zwei eigenständige Apps.

### A. Musikrichtungen, Traditionen und Stile
Die Bibliothek muss erweiterbar und durchsuchbar sein; Kategorien dürfen nicht auf eine feste Handvoll Presets begrenzt werden.

- **Êzîdî / kurdische Traditionen:** Êzîdî-Musik und religiös-kulturell respektvolle Inhalte; kurdische Musik in unterschiedlichen regionalen Traditionen; Dengbêj, Kilam, Stran, Helbest, Govend und weitere Tanz-/Erzählformen.
- **Regionale und traditionelle Musik:** Volksmusik, Folklore, regionale Gesangs- und Instrumentaltraditionen, türkische Türküler und Şarkılar, arabische Musiktraditionen, hebräische/jüdische Musiktraditionen sowie weitere Länder und Kulturen.
- **Moderne und populäre Genres:** Pop, Rock, Jazz, Blues, Soul, Funk, R&B, Hip-Hop, Rap, Trap, EDM, House, Techno, Trance, Ambient, klassische Musik, Filmmusik, Weltmusik, Singer-Songwriter und weitere Subgenres.
- **Türkische und verwandte Stilfamilien:** Arabesk, Türküler, Şarkılar sowie weitere regionale und zeitgenössische Formen.
- Genrebezeichnungen sind Orientierung, keine starren Schubladen: Nutzer können Mischformen, eigene Stile und regionale Varianten anlegen.

### B. Sprachen, Dialekte und Texte
- Startpriorität: Êzîdî-bezogene Sprach-/Kulturinhalte, Kurdisch (einschließlich Sorani, Kurmanji und Gorani, soweit technisch unterstützt), Hebräisch, Englisch und Deutsch.
- Erweiterbar um Türkisch, Arabisch, Französisch, Italienisch, Latein, Russisch und viele weitere Sprachen und Dialekte.
- Schreibrichtung und Zeichensätze korrekt behandeln (insbesondere RTL für Hebräisch und Arabisch); Unicode, diakritische Zeichen und kurdische Schreibvarianten erhalten.
- Textwerkzeuge: freie Texte, Helbest/Gedichte, Dengbêj-Erzähltexte, Liedtexte, Refrain/Strophe/Bridge, Reimsuche, Silben-/Metrumhilfe, Übersetzung und parallele Sprachfassungen.
- KI-Textvorschläge müssen als Vorschläge gekennzeichnet bleiben; Nutzer behalten Kontrolle über Text, Bedeutung, kulturelle Schreibweisen und Veröffentlichung.
- Sprach-/Dialektunterstützung wird pro Funktion ausgewiesen: Texteingabe, Rechtschreib-/Reimhilfe, Übersetzung, Spracherkennung, synthetische Stimme und Aussprache sind getrennte Fähigkeiten und dürfen nicht pauschal als vollständig unterstützt gelten.

### C. Stimmen, Gesang und Aufnahme
- Solo-Stimme, Duett, mehrstimmiger Gesang, Chor-/Gruppenspuren und Instrumentalversionen.
- Stimmlagen und Klangcharaktere (z. B. tief/hoch, weich/kräftig) als musikalische Parameter, ohne reale Personen ohne ausdrückliche Rechte/Einwilligung zu imitieren.
- Live-Mikrofon-/Line-Aufnahme, Monitoring, Take-Verwaltung, Punch-In/Out, Metronom/Count-in, Latenz-/Geräteprüfung und sichere Freigabe-/Abbruchpfade.
- Vocal-Editing: Spur-Schnitt, Comping, Lautstärke, Panorama, Fades, Timing-Korrektur und unterstützte Tonhöhenbearbeitung.
- KI-Gesang und Sprachsynthese nur über tatsächlich verfügbare, ausdrücklich angebundene Engines/Provider; Sprache, Dialekt, Lizenz, Einwilligung, Herkunft und Grenzen transparent anzeigen. Keine vorgetäuschte Live-Aufnahme.

### D. Instrumente, Melodien und Komposition
- Akustische, traditionelle, elektronische und orchestrale Instrumentfamilien; Beispiele: Saz/Bağlama, Tembûr, Oud, Qanun, Ney, Duduk, Geige, Klavier, Gitarre, Bass, Schlagzeug, Perkussion, Synthesizer, Bläser, Streicher und Chor.
- Instrumentenbibliothek muss nach Region, Spielweise, Artikulation und Klangfamilie erweiterbar sein; ein Eintrag im Katalog gilt noch nicht als spielbares Instrument.
- Melodie-/Kompositionswerkzeuge: Piano-Roll, Notenschrift soweit umsetzbar, MIDI-Import/-Export, Akkorde, Skalen/Maqam-/Modus-Unterstützung als getrennt geprüfte Musiktheorie-Funktionen, Tempo, Taktarten, Quantisierung, Swing, Transposition und Arrangement.
- Audio-Samples, MIDI-Instrumente und live gespielte Eingänge müssen im selben Projektmodell nachvollziehbar sein; echte Instrumentenklänge dürfen nicht durch einen bloßen Namen oder Platzhalter behauptet werden.

### E. HalDo-Kern und Produktionskette
- HalDo AI / HalDo KI: assistierte Ideenfindung, Text-/Kompositionshilfe, Arrangementvorschläge, Suche und erklärbare Aktionen mit Bestätigung bei destruktiven Änderungen.
- HalDo Cyborg: optionale Performer-/Bühnenintegration; sichtbare Performance muss zeitlich an reale Projektspuren gebunden sein und darf keine nicht vorhandene Audiofunktion vortäuschen.
- HalDo JavaScript: modulare, dokumentierte und testbare Engine-/Plugin-Schnittstellen; sichere Sandbox-/Berechtigungsgrenzen, Versions-/Kompatibilitätsprüfung und kein ungeprüftes Ausführen fremden Codes.
- Gemeinsame Produktionskette: Projekt anlegen → Sprache/Stil wählen → Text/Melodie/Instrumente erstellen oder aufnehmen → Spuren arrangieren → editieren → mischen/masterisieren → exportieren → Projekt inklusive benötigter Medien wieder öffnen/übertragen.
- Projektdateien müssen Medienabhängigkeiten, Herkunft/Lizenzen, Engine-Versionen und fehlende Assets nachvollziehbar behandeln.

### F. Abnahme – Funktion vor Optik
Eine Funktion zählt erst als umgesetzt, wenn ihr tatsächlicher Ablauf im Browser getestet und ihr Status dokumentiert ist. Für jede Sprache, Stimme, Instrumentenfamilie und Engine gilt eine konkrete Fähigkeitsmatrix statt eines pauschalen „unterstützt“.

1. Text-/Unicode-Test mit Êzîdî-/kurdischen Schreibweisen, Sorani-/Kurmanji-/Gorani-Beispielen, Hebräisch (RTL), Deutsch und Englisch; Zeichen bleiben beim Speichern, Export und erneuten Öffnen unverändert.
2. Projekt kann mehrere Sprachfassungen und Textabschnitte speichern, bearbeiten, exportieren und wiederherstellen.
3. Instrument ist nur dann „spielbar“, wenn es einen hörbaren, steuerbaren Klang mit nachgewiesenen Parametern liefert; fehlende Soundbibliotheken werden klar gemeldet.
4. Melodie-/MIDI-Test mit Noten, Tempo, Takt, Arrangement, Import/Export und erneutem Öffnen.
5. Audioimport-Test einschließlich binärer Speicherung, Wiedergabe, Fehlerfällen und Wiederöffnung; anschließend Clip-Arrangement und WAV-Render müssen dieselbe Quelle hörbar verwenden.
6. Aufnahme-Test für Berechtigung erteilt/verweigert, Gerätewechsel/-verlust, Abbruch, Monitoring, Take-Speicherung, WAV-Export und vollständiges Stoppen aller MediaStreams beim Schließen.
7. Vocal-Test für Einzelstimme, Duett und Gruppe mit getrennten Spuren; KI-Stimmen nur bei angebundener Engine und geklärter Lizenz/Einwilligung.
8. Genre-/Stilbibliothek: Kategorien und Mischformen können gesucht, kombiniert, gespeichert und projektbezogen wiederhergestellt werden; Auswahl allein beweist keine musikalische Engine.
9. HalDo-AI-/KI-/Cyborg-/JavaScript-Integrationen: jede Aktion hat nachvollziehbare Eingabe, Ausgabe, Fehlerstatus und Berechtigungsgrenze; keine leeren Schaltflächen oder Scheinergebnisse.
10. Exporttest: WAV-Audiodaten sind nachweisbar nicht-stumm, Format/Samplerate stimmen, Projekt kann mit allen erforderlichen Medien wiederhergestellt werden.
11. Regressionstest auf Desktop und Mobilgeräten; bestehende acht Synth-/Drum-Spuren und Projektformat v1 bleiben rückwärtskompatibel.
12. Keine App-/Engine-Duplikate; Musik und Video bleiben getrennt, teilen aber nur bewusst definierte gemeinsame Dienste.

### Status und Reihenfolge
- **Produktumfang:** festgehalten; offen für weitere Sprachen, Dialekte, Länder, Genres und Instrumente.
- **Aktueller Code-Nachweis:** Der Chromium-CI-Lauf [#46968442646](https://github.com/haldoaios-Official/HalDo/actions/runs/46968442646) auf Commit `858c573a25a81e2bf183ccef6b15c54f99ba2fa0` meldet erneut **16/16 aktive Media-Studio-Checks bestanden**. Die ZIP-Prototypprüfung meldet zusätzlich **7 Assertions bestanden** (ZIP-Signatur, Schreiben/Lesen, Unicode-Pfad, Manifest, bytegenaue Audiodaten, ungültiges Archiv und Dekompressionslimit). Diese ZIP-Prüfung läuft bislang in Node.js; sie ist noch kein Browser-/Produktionsnachweis. Die Abnahme gilt nur für die konkret getesteten Flows.
- **Noch nicht abgenommen:** transportables Projektpaket mit Audio-Binärdaten, MIDI-Import, Mikrofon-/Line-Aufnahme, Vocal-Editing, mehrstimmiger Gesang, umfassende Instrumentbibliothek, mehrsprachige KI-/Stimmengenerierung, Automation, Undo/Redo und professionelle Mastering-/Exportprofile.
- **Nächster technischer Schritt:** Projektportabilität als versioniertes Paket aus Projektmanifest, Projektzustand und tatsächlichen Audio-Binärdateien entwickeln und in einem frischen Browserprofil wiederherstellen. Vorher ZIP-Bibliotheks-/Abhängigkeitsstrategie festlegen und Importvalidierung/atomare Speicherung testen.


## 16. Projektportabilität – Musikstudio: ZIP-Paket und sichere Wiederherstellung (02.12.2026)

### Ist-Zustand im aktiven Modul
- Der vorhandene Export erzeugt eine JSON-Datei `*.haldo-music.json` mit Projektzustand und Audio-Asset-Metadaten.
- Die Audio-Binärdaten liegen getrennt in der browserlokalen IndexedDB-Datenbank `haldo_music_media_v1`; sie werden nicht in die JSON-Datei eingebettet.
- Ein JSON-Import stellt den Projektzustand wieder her, importiert aber nicht automatisch die zugehörigen Audio-Binärdaten in IndexedDB. Auf einem anderen Browser/Gerät können daher Clips auf fehlende lokale Assets verweisen.
- Das Root-Projekt verwendet weiterhin keinen Paketmanager-/Buildprozess mit `package.json`/Lockfile. Die lokal gepinnte ZIP-Bibliothek `@zip.js/zip.js@2.25.1` liegt inzwischen als selbstständiges Browser-Bundle unter `assets/vendor/zipjs/`; der tatsächliche Musikstudio-ZIP-Export/Import nutzt den lokalen Dedicated Worker.

### Verbindlicher Paketvertrag
Ein transportables Paket soll eine ZIP-Datei mit versioniertem Manifest, Projekt-JSON und tatsächlichen Medienbytes enthalten. Das Manifest muss mindestens Paketformatversion, App-ID, Projektformatversion, stabile Asset-IDs, sichere relative Dateipfade, MIME-/Dateityp, Byte-Größe, Dauer und Integritätsprüfsumme enthalten. Binärdaten bleiben getrennt von Projektmetadaten und werden beim Import nicht als Base64 in den Projektzustand kopiert.

### Import-Sicherheitsregeln
1. ZIP-Struktur und Manifest vollständig prüfen, bevor bestehender Projektzustand verändert wird.
2. Paketgröße, Anzahl der Einträge, Gesamtgröße und Einzeldateigrößen begrenzen; nur erlaubte relative Medienpfade akzeptieren.
3. Pfad-Traversal, absolute Pfade, doppelte Einträge/Asset-IDs, unbekannte Versionen, fehlende Dateien, falsche Größen und Prüfsummenabweichungen ablehnen.
4. Audioformat und Decodierbarkeit erneut prüfen; Dateiendung oder vom Paket angegebener MIME-Typ allein ist kein Vertrauensbeweis.
5. Alle Medien in einer kontrollierten IndexedDB-Transaktion übernehmen; bei Fehlern keine teilweise importierten Assets oder halb überschriebenen Projekte zurücklassen. QuotaExceededError und blockierte Datenbank verständlich melden.
6. Asset-IDs im importierten Projekt müssen eindeutig auf die übernommenen Binärdaten zeigen. Vorhandene lokale Assets nicht unbemerkt überschreiben; Konflikte deterministisch auflösen oder Import abbrechen.
7. JSON-Import v1 bleibt rückwärtskompatibel und darf nicht als vollständiger Medien-Transfer beworben werden. Fehlende Assets müssen sichtbar und reparierbar bleiben.

### Abnahmetests vor Freigabe
- Export eines Projekts mit echtem WAV-Asset und Clip-Parametern; ZIP-Einträge, Manifest, Asset-ID und Binärdaten bytegenau prüfen.
- Import in frisches Browserprofil ohne vorherige IndexedDB-Daten; Projekt erneut öffnen, Clip abspielen und WAV mit nachweisbarem Signal rendern.
- Negativtests für beschädigtes ZIP, ungültiges/fehlendes Manifest, unbekannte Version, fehlende/zusätzliche Medien, falsche Prüfsumme, doppelte IDs, Traversal-Pfade, zu große Dateien und IndexedDB-Quota-Fehler.
- Fehlerfall muss den vorherigen Projektzustand unverändert lassen; keine Teilspeicherung.
- Browserfenster während Export/Import schließen oder Abbruch auslösen; Ressourcen und Transaktionen sauber beenden.

### Status
- **Paketvertrag:** Versioniertes Manifest, Projekt-JSON, separate Audio-Binärdateien, SHA-256, stabile Asset-IDs und sichere feste relative Medienpfade sind implementiert.
- **Lokale ZIP-Abhängigkeit:** `@zip.js/zip.js@2.25.1`, BSD-3-Clause, als selbstständiges UMD-Browser-Bundle unter `assets/vendor/zipjs/zip-fs-native.min.js`; Lizenz und Provenienz in `assets/vendor/zipjs/LICENSE` und `README.md`. Bundle und Lizenz wurden per Upstream-Git-Blob-SHA geprüft. Kein CDN-Aufruf, kein externes WASM-File erforderlich.
- **Portabilitätsservice:** `HalDo/apps/music-studio-pro/music-studio-portability.js` orchestriert die ZIP-Anfragen; `HalDo/apps/music-studio-pro/workers/music-studio-portability-worker.js` führt ZIP-Lesen/Schreiben in einem Dedicated Worker durch und verwendet OPFS-Tempstreams. `index.html` lädt den Service vor `HalDo/apps/music-studio-pro/music-studio-pro.js`.
- **UI:** HalDo Musik Studio Pro zeigt getrennte Aktionen `Projekt (JSON)`, `JSON laden`, `Projekt + Audio (ZIP)` und `Projekt + Audio laden`. JSON bleibt ein rückwärtskompatibler Export ohne Audio-Binärdaten; ZIP transportiert das vollständige Projekt mit den referenzierten Audiodateien.
- **Paket- und Sicherheitslimits:** höchstens 200 Audio-Assets, 20 MiB pro Datei, 80 MiB Audio-Gesamtgröße und 96 MiB ZIP-Datei; Manifest max. 128 KiB, Projekt-JSON max. 2 MiB. Der Import prüft ZIP-Struktur, Eintragsanzahl, feste Dateipfade, doppelte/kollidierende Pfade, deklarierte und tatsächlich entpackte Größen, CRC32 und SHA-256. Audio-Dateien werden vor der Übernahme erneut decodiert.
- **IndexedDB-Übernahme:** Medien werden zunächst mit neuen IDs in einer kontrollierten IndexedDB-Write-Transaktion hinzugefügt. Erst danach wird der Projektzustand in `H.Store` übernommen. Ein echter `QuotaExceededError` beim Anlegen des Audio-Datensatzes bricht die IndexedDB-Transaktion atomar ab. Schlägt das Speichern des Projektzustands fehl, werden die neu angelegten Medien-IDs wieder aus IndexedDB gelöscht; die bestehenden Assets und der vorherige Projektzustand bleiben erhalten.
- **End-to-End-Test:** [CI #47003452774](https://github.com/haldoaios-Official/HalDo/actions/runs/47003452774) – **9/9 vollständige Portabilitätsprüfungen bestanden**. Getestet wurden ein echter WAV-Import, Clip-Parameter, ZIP-Export aus der aktiven UI, Manifest/Hash, Manipulation eines Audioinhalts, echter IndexedDB-QuotaExceededError mit atomarem Abbruch, H.Store-Fehler mit IndexedDB-Rollback, Restore in einem separaten frischen Browserkontext, ID-Remapping ohne Überschreiben bereits vorhandener lokaler Assets, Wiedergabe der Blob-Datei und erneuter 440-Hz-WAV-Render.
- **Media-Studio-Regression:** Im selben Lauf **16/16 aktive Chromium-Checks bestanden**; die bestehenden Musik-/Videofunktionen bleiben weiterhin Teil desselben CI-Laufs.
- **GitHub Pages:** Deployment/Build für den Main-Stand [#47003451508](https://github.com/haldoaios-Official/HalDo/actions/runs/47003451508) – **success**.
- **Noch offen vor vollständiger Freigabe:** Abbruch mitten im Worker-Schreiben/Lesen, explizite Cancel-Funktion, Window-Close während OPFS-Schreiben und der daraus folgende Tempdatei-Cleanup, Multi-Asset-Projekte an der 20-/80-MiB-Grenze, zweiter Browser und kompletter Neustart-/Restore-Test nach Browser-Neustart. Der aktuelle Ende-zu-Ende-Test verwendet ein einzelnes 4-Sekunden-WAV und einen Arrangement-Clip.
- **Freigabestatus:** Die ZIP-Export-/Importfunktion ist auf `main` integriert und im getesteten Chromium-Ablauf funktionsfähig. Sie ist noch nicht als vollständig freigegeben markiert, bis die offenen Abbruch- und Cross-Browser-Fälle bestanden sind.

### Aktualisierung 03.12.2026 – ZIP-Abbruch und OPFS-Aufräumung

Der frühere offene Abnahmepunkt zu explizitem Abbruch ist für den getesteten Chromium-Pfad jetzt nachgewiesen; dieser Nachtrag ersetzt den obenstehenden Status „Noch offen vor vollständiger Freigabe“ hinsichtlich des kooperativen Abbruchs:

- Der ZIP-Worker unterstützt einen kooperativen Cancel-Befehl sowie Fortschrittsmeldungen für Export und Import.
- Die Studio-Oberfläche zeigt während des Transfers den Knopf **ZIP-Abbrechen**. Export und Import werden bei laufender Aufgabe deaktiviert; das Schließen des Studiofensters fordert ebenfalls den Abbruch an.
- ZIP-Writer-Tempstreams werden explizit freigegeben und das pro Anfrage angelegte OPFS-Verzeichnis wird im Worker-Cleanup entfernt.
- CI [#47005022623](https://github.com/haldoaios-Official/HalDo/actions/runs/47005022623): **12/12** Portabilitätsprüfungen und **16/16** Music-/Video-Regressionen bestanden. Der Browser-Test klickt den echten Studio-Abbrechen-Knopf, bestätigt den Abbruchstatus, keinen Download und keine verbliebenen OPFS-Verzeichnisse. Separat werden Export-Abbruch und Import-Abbruch auf Service-Ebene geprüft; beim Import bleiben IndexedDB und Projektzustand unverändert.
- Abbruch ist kooperativ und kann einen gerade laufenden ZIP-Eintrag erst am nächsten sicheren Checkpoint beenden. Ein harter Browser-/Prozessabsturz ist damit nicht abgedeckt.

**Weiter offen:** integrierte Multi-Asset-Projekte bis an die 20-MiB-/80-MiB-Limits, zweiter Browser (Firefox/Edge), vollständiger Browser-Neustart mit Restore sowie Crash-Recovery. Die synthetischen 10-/20-/80-MiB-Speicherprofile ersetzen keine End-to-End-Prüfung großer realer HalDo-Projekte. Musikstudio und ZIP-Funktion werden nicht als vollständige professionelle DAW freigegeben.


## 12. HalDo Jarvis AI Pro Max — eigenständiger Assistent (03.12.2026)

Jarvis wird als eigene App `jarvis` unter A geführt. Der vollständige A–Z-Zielkatalog, Zuständigkeitsgrenzen und Umsetzungsetappen sind in [docs/HALDO_JARVIS_APP_MASTERPLAN.md](./HALDO_JARVIS_APP_MASTERPLAN.md) ausgelagert. Jarvis soll gemeinsame HalDo-Dienste orchestrieren, statt ihre Funktion oder Daten doppelt zu implementieren.

Der erste Kern deckt nur eine begrenzte lokale Steuerung, App-Routing, Sitzungsaktivität und Skill-Risikostufen ab. Provider-KI, langfristiges Gedächtnis, Smart Home, Kommunikation, Browser-Automation und Gerätezugriffe benötigen jeweils authentifizierte Adapter, Capability-Prüfung, Einwilligung, Bestätigung und eigene Fehler-/Sicherheitstests. Diese Zielpunkte sind geplant, nicht schon verfügbar.


## 17. HalDo Connected Device Ecosystem – gemeinsame AI-, Jarvis-, Cyborg-, Router-, Auto- und Kamera-Anforderungen (04.12.2026)

**Auslöser / verbindlicher Nutzerwunsch:** Das Ziel ist ausdrücklich nicht nur drei weitere App-Kacheln, sondern ein gemeinsames HalDo-Ökosystem, in dem AI, Jarvis, Cyborg, Router, Auto und Kameras zusammenarbeiten. Jede tatsächliche Verbindung muss technisch nachgewiesen sein.

**Leitsatz:** Ein HalDo. Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

### 17.1 Ein gemeinsames Ökosystem, keine vermischten Apps

| Ebene | Zuständigkeit | Darf nicht vortäuschen |
|---|---|---|
| HalDo AI / KI | gemeinsame intelligente Funktionen, Erklärungen, Vorschläge und App-Kontext | kein erreichbarer KI-Provider ohne echte Verbindung |
| HalDo Jarvis AI Pro Max | persönlicher Assistent, Skills, Befehle, App-Orchestrierung und Berechtigungsprüfung | keine Geräte-, OS- oder Cloudrechte ohne passenden Adapter |
| HalDo Living AI / Cyborg | Avatar, Identität, Mimik, visuelle Zustände und optionale Sprachdarstellung | Avatar-Animation ist keine Netzwerk-/Geräteverbindung |
| HalDo Voice Hub / AI Voice Core | gemeinsamer Sprachtransport, Diktat, Vorlesen und Stimmeinstellungen | keine dauerhafte Mikrofonaufnahme ohne Freigabe |
| HalDo Device Hub | gemeinsame Modul-/Adapterregistrierung, Status, Ereignisse und kontrollierte Aktionen | Registrierung ist kein Pairing und nicht automatisch Live |
| HalDo JavaScript / Runtime | versionierte Verträge und kontrollierte Modulaufrufe | kein ungeprüftes Ausführen fremden Codes |
| Eigenständige Fach-Apps | Router, K.I.T.T., Kamera, Arztbuch, Anatomie, Studios usw. halten ihre eigenen fachlichen Daten | keine parallel geführten konkurrierenden Datenspeicher |

Der Device Hub ist eine gemeinsame technische Schnittstelle, aber keine neue App-Kachel und kein Ersatz für die Fach-Apps. Jarvis darf Statusdaten aus dem Hub lesen. Aktionen bleiben standardmäßig gesperrt oder benötigen eine ausdrücklich bestätigte, risikoabhängige Freigabe.

### 17.2 Bereits vorhandene Geräte-Module – Bestand und Grenzen

| App / Dienst | ID | Kategorie | Codepfad auf main | Was derzeit nachweisbar vorhanden ist | Noch nicht nachgewiesen |
|---|---|---|---|---|---|
| HalDo Router AI Pro Max Professional | \`router-ai-pro\` | N | \`HalDo/apps/router-ai-pro/\` | Browser-Inventar, Profile, JSON-Import/-Export, manuelle Geräte-/Mesh-Beziehungen, Capability-Modell | native WLAN-/SIM-/Router-/Mesh-Steuerung, automatische LAN-Erkennung, echte Messwerte und Cross-Device-Sync |
| HalDo Car K.I.T.T. AI Pro Max | \`car-kitt-ai-pro\` | C | \`HalDo/apps/car-kitt/\` | lokale Fahrzeugprofile, Service-/Wartungseinträge, Device-Hub-Registrierung mit inventory-only-Status, read-only Jarvis-Statusskill | OBD-II/CAN/OEM-Livewerte, tatsächliche Fahrzeugverbindung, Fahrzeugsystem-Steuerung und Live-Netzwerkteilung |
| HalDo Überwachungskamera AI Pro Max | \`security-camera-ai-pro\` | R | \`HalDo/apps/security-camera-ai-pro/\` | lokale autorisierte Kamera-Metadaten, Hersteller/Modell/Standort/Protokoll, sichere Verwaltungs-URL-Validierung, read-only Jarvis-Inventarskill | Discovery/Pairing, Stream, Aufnahme, Bewegungserkennung, PTZ, Gesichtserkennung oder Remote-Konfiguration |
| HalDo Shared Device Hub | gemeinsamer Dienst, keine eigene Kachel | – | \`HalDo/apps/device-hub/\` | Modul-/Adapterregistrierung, Status-Snapshot, Event-Abonnement, risk-/confirmation-gated Action Contract | Cloud-Pairing, Authentifizierung über Geräte hinweg und echte Hardware-Telemetrie |
| HalDo Jarvis AI Pro Max | \`jarvis\` | A | \`HalDo/apps/jarvis/\` | eigenständiger lokaler Assistentenkern und kontrollierte Skill-Risikostufen | freie Provider-KI, externe Automationen, Gerätesteuerung und vollständige Jarvis-A–Z-Abnahme |

### 17.3 Router AI – vollständige Zielanforderungen

Die Router-App wird als gemeinsames Netzwerk- und Gerätezentrum ausgebaut. Zielgruppen sind eigene oder ausdrücklich autorisierte Geräte:
- Router, Modems, Gateways, Access Points, Mesh-Knoten, Repeater und Switches.
- Smartphones, Tablets, PCs, Laptops, NAS und Drucker.
- Smart-TVs, IoT-Geräte, Heimgeräte, mobile Geräte und weitere kompatible Hardware.
- K.I.T.T.-Fahrzeug-/Head-Unit-Verbindungen und autorisierte IP-Kameras, sofern der jeweilige Adapter sie tatsächlich erreicht.

Geplante Funktionsgruppen:
1. **Verbindungsstatus:** WLAN, Mobilfunk, Ethernet, VPN und andere vom Betriebssystem bereitgestellte Transportwege; lokale Verbindung und Internet-Erreichbarkeit getrennt anzeigen.
2. **Qualität und Messung:** Durchsatz, Latenz, Jitter, Paketverlust und Verlauf mit Testquelle, Einheit, Zeitstempel, Berechtigung und Datenverbrauch.
3. **Geräteübersicht:** manuelles Inventar und später echte Discovery/Pairing; jedes Gerät bekommt einen Status wie inventory-only, paired, reachable, unreachable, stale oder unsupported.
4. **Router- und Mesh-Integration:** ausschließlich dokumentierte, authentifizierte Hersteller-/Standard-APIs; zuerst nur lesende Abfragen, Änderungen erst nach Preview/Bestätigung.
5. **WLAN-/Mobilfunk-/SIM-Status:** nur über passende native APIs und notwendige Rechte. Keine Behauptung, per Software fehlende Funkhardware oder Frequenzbänder zu erzeugen.
6. **Profile und Regeln:** Zuhause, Unterwegs, Datensparen, Leistung, Sicherheit und Nutzerprofile; eine automatische Umschaltung darf nur ausgeführt werden, wenn Plattform und Nutzerberechtigung es erlauben.
7. **Portabilität und Verlauf:** Daten exportieren, importieren, prüfen und lokal löschen können; vertrauliche Zugangsdaten nicht in öffentliche Dateien oder LocalStorage schreiben.

#### WLAN-Client + eigener Hotspot gleichzeitig (STA/AP)

Der Nutzer möchte WLAN und Hotspot parallel verwenden können, sodass das passende Endgerät seine upstream WLAN-Verbindung behält und autorisierte weitere Geräte über einen eigenen Hotspot verbindet. Dieses Ziel ist geräte- und firmwareabhängig.

Verbindliche Unterscheidungen:
- **STA/AP-Gerätefähigkeit:** Kann das Gerät die Schnittstellenkombination grundsätzlich unterstützen?
- **Laufzeitstatus:** Sind WLAN-Client, Hotspot und ihre Funkinterfaces im Moment tatsächlich aktiv?
- **Routing/Uplink:** Wird der Hotspot-Verkehr wirklich über WLAN, Mobilfunk oder einen anderen Uplink weitergeleitet?
- **Endgeräte:** Welche autorisierten Geräte sind tatsächlich verbunden und erreichbar?
- **Qualität:** Funktionieren gleichzeitige Transfers stabil, und wie sind Latenz, Durchsatz, Datenverbrauch und Temperatur?

Ein einzelner positiver Capabilities-Check beweist nur die Plattformfähigkeit, keine aktuelle Live-Verbindung. Das Pages-/Browser-Modul bleibt ohne nativen Adapter auf unavailable. Wenn die Kombination nicht unterstützt wird, ist ein separater mobiler Router/Travel-Router/Access Point ein möglicher Alternativweg.

**Android-Implementierungsstand:** \`HalDo/native/android/wifi-capability-adapter/\` nutzt \`WifiManager.isStaApConcurrencySupported()\` auf API 30+. Die Testmatrix prüft supported, unavailable, permission-required und restricted. [CI #47256766174](https://github.com/haldoaios-Official/HalDo/actions/runs/47256766174) bestand mit \`testDebugUnitTest\` und \`assembleDebug\`.

**Noch offen:** Der Android-Code ist ein separates Library-Modul, kein ausgeliefertes HalDo-Android-Programm. Keine abgesicherte JavaScript-Brücke, kein tatsächlicher Hotspotstart, kein aktiver Uplink-/Routingnachweis, keine Client-Erkennung und kein Test auf einem realen Smartphone oder Fahrzeug. Dieser Status darf nicht hochgestuft werden, bis Host-App und Hardwaretests vorliegen.

### 17.4 Car K.I.T.T. – Zielintegration

K.I.T.T. bleibt eine eigenständige Auto-App und kann in Zukunft:
- den freigegebenen Jarvis-/Voice-/Cyborg-Assistenten als Bedienoberfläche verwenden;
- den tatsächlichen Netzwerkstatus aus dem Device Hub beziehen;
- das Smartphone, die Head Unit oder einen eigenen mobilen Router als getrennte Netzwerkknoten darstellen;
- Fahrzeugprofile, Servicehistorie und später erlaubte Live-Telemetrie getrennt verwalten;
- nur nachgewiesene Fahrzeugadapter und ausdrücklich autorisierte Datenquellen anzeigen.

Spätere OBD-II-, CAN-, OEM-, Android-Auto-/CarPlay- oder Fahrzeugaktionen sind eigene Integrationsprojekte mit Hardware-, Hersteller-, Plattform- und Sicherheitsprüfung. Die Browser-App darf keine Fahrzeugwerte simulieren. Kritische Fahrzeugfunktionen wie Bremsen, Lenkung, Antrieb oder Fernstart sind nicht Bestandteil einer ungesicherten Browser-/Jarvis-Steuerung. Die Bedienung muss Ablenkung vermeiden; komplexe Tätigkeiten werden während der Fahrt nicht angeboten.

### 17.5 Überwachungskamera – Zielintegration

Die Kamera-App verwaltet ausschließlich eigene bzw. ausdrücklich autorisierte Geräte. Langfristige Anforderungen:
- sichere Kamera-Verbindung und Verbindungsstatus;
- Live-Bild/Stream über einen bewiesenen und geschützten Gateway-Weg;
- unterstützte ONVIF-/RTSP-/HLS-/WebRTC-/Hersteller-Adapter;
- Nutzerkontrolle über Aufnahme, Benachrichtigung, Aufbewahrung und Löschen;
- später getrennt geprüfte Bewegungserkennung, PTZ und Analytik;
- Status/Benachrichtigungen an Jarvis und das Device Hub nur mit passenden Berechtigungen.

Kamerapasswörter, Tokens und RTSP-Zugangsdaten gehören nicht in öffentliche JavaScript-Dateien, URLs oder ungeschützten Browser-Speicher. Heimliche Überwachung, Umgehung von Authentifizierung und Zugriffe auf fremde Kameras sind ausgeschlossen. Ein Kamera-Inventareintrag bedeutet weder Pairing noch einen funktionierenden Stream.

### 17.6 Gemeinsame Bedienung: Blick, Gesicht, Kopf und Hände

Der Nutzer hat zusätzlich gewünscht, HalDo AI OS und seine A–Z-Apps mit Blick, Gesicht, Kopf und Händen bedienen zu können. Geplante Interaktionen:
- auswählen, öffnen, schließen und wechseln von Apps und Fenstern;
- Jarvis/Cyborg ansprechen und Interaktionen auslösen;
- Text diktieren/schreiben und Eingaben bestätigen;
- Inhalte vergrößern/verkleinern, Ansichten bewegen und zurücksetzen;
- Gesten für Zeiger/Fokus/Scrollen/Zoom, sofern Sensor und Plattform die Erkennung unterstützen;
- Alternativbedienung per Tastatur, Touch, Maus und Sprache.

Dies ist eine geplante plattformübergreifende Bedienebene und keine bereits vorhandene universelle Gestensteuerung. Kamera-/Mikrofon-/Eye-Tracking-Berechtigungen müssen einzeln angefragt, sichtbar angezeigt und jederzeit widerrufbar sein. Tests müssen Fehlauslösungen, Lichtverhältnisse, Sensorverlust, Privatsphäre, Barrierefreiheit und reduzierte Bewegung abdecken.

### 17.7 Weitere ausdrücklich gewünschte Apps

Folgende Produktwünsche sind zusätzlich festzuhalten. Sie bleiben geplant und dürfen vor Registry-/A–Z-/Launcher-Prüfung nicht als vorhandene Apps oder Fake-Kacheln ausgegeben werden:

| Gewünschter Name | Vorläufiger A–Z-Bereich | Status | Planungsumfang |
|---|---|---|---|
| HalDo Anwälte App Pro | A – vorbehaltlich Live-Mapping | Geplant, nicht registriert | Fall-/Mandatsorganisation, Dokumente, Recherche und Fristen; keine unlizenzierte Rechtsberatung oder Vertretung vortäuschen |
| HalDo Gesetze App Pro | G – vorbehaltlich Live-Mapping | Geplant, nicht registriert | Gesetzesquellen, Fassungen, Geltungsbereich, Änderungsverlauf, Querverweise und belastbare Quellen |
| HalDo Logo und Patent App Pro | L – vorbehaltlich Live-Mapping | Geplant, nicht registriert | Logo-/Marken-/Patententwürfe, Recherche, Asset-/Versionenregister und Dokumentation; keine Garantie der Schutzfähigkeit |
| HalDo AppStore App Pro | A – vorbehaltlich Live-Mapping | Geplant als Ausbau des bestehenden Stores | bestehende Registry/AppStore-Funktion prüfen und erweitern; keine doppelte Store-/Installationsarchitektur erzeugen |

### 17.8 Gemeinsame Daten-, Rechte- und Fehlerregeln

- Apps bleiben getrennt, besitzen je eine stabile ID und eine kanonische Implementierung.
- Device Hub speichert keine Kopien der Fach-App-Daten; er transportiert nur die minimal notwendigen Status-/Ereignisfelder.
- Jede Beobachtung enthält Quelle, Zeitstempel, Verfügbarkeits-/Vertrauenszustand und – wo sinnvoll – Einheit.
- Zustände unterscheiden klar: geplant, inventory-only, paired, reachable, live, permission-required, restricted, unavailable, stale und error. Die Begriffe werden nicht synonym verwendet.
- Secrets bleiben in geeigneten nativen Secure-Storage-Systemen oder in einem abgesicherten Backend; keine Schlüssel, Tokens, WLAN-PSKs, SIM-PIN/PUK oder Kamera-Zugangsdaten in GitHub/LocalStorage/URLs/Logs.
- Lesezugriff ist Standard. Aktionen erhalten safe/confirm/blocked, Vorschau, Bestätigung, Ergebnis und Rollback-Plan, sofern technisch verfügbar.
- Nutzer kann jedes Pairing, jede Berechtigung und jeden verbundenen Adapter widerrufen.
- Fehler, Offline-Zustand, Timeout, beschädigte Daten, fehlende Berechtigung und Geräteverlust erhalten sichtbare Meldungen; keine Erfolgsmeldung, solange der Host den Erfolg nicht bestätigt hat.

### 17.9 Konkrete Umsetzungsetappen

1. **Dokumentation/Bestand:** Masterplan, diese Roadmap, Device-Hub-Vertrag, A–Z-Inventar und Acceptance Gate synchron halten.
2. **Android Host:** native Host-App/Buildziel und Origin-/Frame-begrenzte Brücke konzipieren; keine pauschale JavaScript-Interface-Freigabe an beliebige Inhalte.
3. **Read-only Networking:** aktive Network-/Uplink-/Hotspotzustände getrennt erfassen, mit Berechtigungs- und Fehlerfällen testen.
4. **Echtes STA/AP:** Plattformfähigkeit, Laufzeitbetrieb, Routing und reale parallele Datenübertragung getrennt auf konkreter Hardware prüfen.
5. **Router-/Mesh-Adapter:** zuerst konkret vorhandene und autorisierte Modelle; offizielle Protokolle/Hersteller-APIs und sichere Zugangsdatenbehandlung.
6. **K.I.T.T.-Adapter:** nur auf tatsächlich verfügbare Auto-/Head-Unit-/OBD-/OEM-Schnittstellen aufbauen.
7. **Kamera-Adapter:** zuerst geschützte Discovery/Statusabfrage, dann Stream-Gateway, danach optionale Aufnahme-/Eventfunktionen.
8. **Jarvis/Cyborg:** read-only App-/Device-Kontext erweitern; risikoreiche Aktionen bleiben separat gesichert.
9. **Multimodale Bedienung:** Blick-/Kopf-/Hand-/Gesichtsadapter mit expliziter Einwilligung und eigener Sensor-Testmatrix.
10. **Release:** jede App einzeln durch das zentrale Acceptance Gate führen; keine pauschale Ökosystem-Freigabe wegen eines erfolgreichen Einzeltests.

### 17.10 Abnahmekriterien für echte Verbindungen

Eine Verbindung zählt erst als bewiesen, wenn:
1. der Adapter auf der Zielplattform installiert/geladen und eindeutig identifiziert ist;
2. Berechtigungen und Scope geprüft sind;
3. echte Quelle, Gerät und Zeitstempel vorliegen;
4. ein wiederholbarer Lese-/Verbindungstest erfolgreich ist;
5. Offline-, Permission-denied-, Timeout- und Disconnect-Fälle korrekt behandelt werden;
6. Nutzerstatus und Messwerte keine erfundenen Daten enthalten;
7. Datenminimierung, Secret-Schutz und Widerruf geprüft sind;
8. das Verhalten im echten Zielgerät/Netz reproduziert wurde;
9. CI-/Browser-/Native-Testberichte auf genau den geprüften Commit verweisen.

**Status dieses Abschnitts:** Produktwünsche und Architektur sind dokumentiert. Die Geräte-Apps haben begrenzte Browser-Grundfunktionen; der Android-Fähigkeitsadapter hat einen bestandenen Build-/Mapping-Test. Eine echte, durchgängige Router–Telefon/Hotspot–Auto–Kamera-Verbindung ist noch nicht nachgewiesen und daher nicht freigegeben.


## 18. HalDo Welcome, goldener Engel und persönliche Living Identity (04.12.2026)

**Vollständiger Detailplan:** [HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md](./HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md)  
**Bild-/Assetregister:** [HALDO_IMAGE_BRIEF_AND_ASSET_REGISTER.md](./HALDO_IMAGE_BRIEF_AND_ASSET_REGISTER.md)

### Verifizierter Ist-Zustand
- \`index.html\` v161 enthält den universellen Willkommens-Overlay, den App-Namen, eine App-Beschreibung, \`logo.png\`, einen SVG-Flügelbogen, Halo, goldene Typografie und den Enter-Button.
- Der zentrale \`H.Launch\`-Hook zeigt die Begrüßung vor dem normalen App-Start und startet die App nach Nutzerklick.
- \`js/haldo-welcome-motion.js\` v163 fügt goldene Sonne, Stern-/Lichtpartikel und bewegte Flügel hinzu.
- \`js/haldo-angel-emblem.js\` v164 ergänzt die goldene Aura/den Ring um das unveränderte Original-\`logo.png\`.
- \`js/haldo-living-identity.js\` und \`js/haldo-identity-bridge.js\` sind eingebunden.

**Begrenzung:** Dies ist die bereits laufende stilisierte Gold-Engel-/Logo-Inszenierung, keine vollständige 3D-Engelperson und keine Gesichtsnachbildung aus allen Referenzfotos. Interne App-Aufrufe, die direkt \`H.Win.open\` statt \`H.Launch\` verwenden, müssen separat geprüft werden.

### Persönliche Fotos
Vier persönliche Referenzansichten (Portrait, Seitenprofil, Selfie und Dreiviertelprofil) sind als Bildreferenzen gespeichert und in \`assets/avatars/README.md\` aufgeführt. Die Original-JPEG-Dateien sind noch nicht als Binärdateien im öffentlichen GitHub-Repository vorhanden. \`logo.png\` bleibt die derzeitige öffentlich eingebundene Originaldarstellung. Die gewünschten menschlichen, goldenen Engel-, Android-, Roboter-, Cyborg- und Studio-Performer-Varianten bleiben eigene Ableitungen.

### Nächste Schritte
1. Alle A–Z-App-Launcher und direkte interne App-Übergänge auf Begrüßung/Fehler/Fallback prüfen.
2. Begrüßung mit jeweiligem App-Logo/Name/Beschreibung und korrekter Sprache rendern.
3. Persönliche Referenzfotos in separaten Original-/Ableitungspfaden verwalten; Originale niemals überschreiben.
4. Eine gesichtskonsistente goldene Engel-/Human-/Android-/Cyborg-Variante aus dem freigegebenen Referenzmaterial erstellen und prüfen.
5. Persönlichen 3D-Performer riggen und nur als visuelle Identität verwenden; echte Stimme, TTS, STT und Lip-Sync separat verbinden.
6. Welcome- und App-Begrüßung auf Desktop/Mobil, Reduced Motion, Fehler-/Lade-Fallback und Haupt-Shell testen.

## 19. HalDo 3D Anatomie Pro Max – vollständiger Körper statt Knochen-Auswahl (04.12.2026)

**Vollständiger Detailplan:** [HALDO_3D_ANATOMY_MASTERPLAN.md](./HALDO_3D_ANATOMY_MASTERPLAN.md)

### Exakter Ist-Befund – Stand 12.12.2026
- Der Anatomy-Launcher öffnet den zusammengesetzten Knochenviewer aus `HalDo/apps/anatomy/skeleton-atlas.js`: 179/179 lokale GLBs geladen, davon 178 im gemeinsamen Körperrahmen und ein separater nicht registrierter Schädel-Quellraum. Suche, Auswahl, Isolation, Regions-Layer, Reset und Vollbild sind browsergeprüft.
- Der separate Einzelmodell-/Human-Atlas-Viewer bleibt innerhalb derselben Anatomy-App über „Einzelmodell-Viewer“ erreichbar; dessen Runtime liegt in `HalDo/apps/anatomy/haldo-anatomy.js`. Die dortige 11-Pfad-Auswahl bleibt ein einzelner GLB-Inspektor, ist aber nicht mehr die gesamte sichtbare Anatomy-Hauptansicht.
- Der gepinnte Human-Atlas-Adapter hat den männlichen Profilaufbau mit 15/15 Quellsystemen und 2.234 Meshes sowie den weiblichen Basisaufbau mit 17/17 Gruppen und 1.212 Meshes im Chromium getestet. Die weiblichen borrowed-/donor-muscle-Gruppen bleiben getrennte Herkunftslayer; einschließlich Herkunftsgruppen sind 18 Gruppen / 1.220 Meshes vorhanden.
- Die optionale weibliche Schwangerschaftsgruppe besitzt 8 Meshes. Sie ist kein vollständiges Schwangerschafts- oder Fetusmodell.
- Browsergeprüfte Konzepte: Herz 83 Meshes, Lungen 280, Verdauung 64, außerdem Gehirn, Leber und Niere. Das sind konkrete Quellkonzept-Ladebelege, keine Vollständigkeits-/klinische Freigabe.
- Die 179-GLB-Knochenreferenz und die Human-Atlas-Editionen haben keine nachgewiesene Kreuzregistrierung. Die weibliche Referenz ist aufgrund getrennter borrowed-/donor-muscle-Quellen kein unabhängig vollständiges weibliches Präparat.
- Neugeborene, Baby/Säugling, Kleinkinder und Kinder öffnen nur Lern-/Quellenstatus. Keine freigegebenen pädiatrischen Ganzkörpermodelle.
- `anatomie.html` ist ein älterer Standalone-Einstieg mit einem externen einzelnen `body.glb`; nicht als kanonischen Hauptviewer behandeln.
- Der separate GLB-Paketloader `models/loader.js` bleibt mangels `models/manifest.json` und `models/sources.json` nicht freigegeben. Diese Begrenzung ist nicht mit der separat integrierten Human-Atlas- und Skelett-Laufzeit gleichzusetzen.
- CI: PR #153 / [#48850867652](https://github.com/haldoaios-Official/HalDo/actions/runs/48850867652) erfolgreich; PR #164 / [Human-Atlas #48893587654](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587654) erfolgreich (27/27 Anatomie-Browserprüfschritte); [Inventar-/Skelett #48893587693](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587693) erfolgreich. Pages-Live-Smoke wurde in den PR-Läufen übersprungen.
- **Abnahmestatus: partial.** Vollständige weibliche Muskel-/Skelettabdeckung, systematische Haut-/Faszien-/Weichteil-/Gelenk-/Band-/Knorpelabdeckung, vollständige Organsystemabnahme, pädiatrische Ganzkörperprofile, Schwangerschaft/Fetus-Vollmodell, gemeinsame Quellraumregistrierung, Mobil-/Offline-/Performance-/Barrierefreiheitsprüfung und anatomische Fachabnahme bleiben offen.


### Vollständiges Ziel
Erwachsene männliche und weibliche Körper, intakte Haut, Haut aus, Unterhaut/Fett, Faszien, oberflächliche/tiefe Muskulatur, komplette Skelett- und Gelenkstrukturen, Herz-Kreislauf-/Gefäß-, Nervensystem, Atmung, Verdauung, Harn, Reproduktion, endokrine, lymphatische und Sinnesorgane. Kinder-/Säuglings-/Neugeborenenmodelle sind separate Altersprofile und dürfen nicht aus einem Erwachsenenmesh skaliert und als anatomisch korrekt bezeichnet werden.

### Eigene männliche HalDo-3D-Figur
Die persönlichen Gesichtszüge aus den freigegebenen Referenzbildern sollen als optische Human-/Lernbegleiter-Schicht auf ein anatomisch geprüftes Erwachsenen-Männermodell gelegt werden. Das Gesicht ist eine Avatar-Personalisierung, kein medizinischer Körperscan. Anatomie-Meshes bleiben getrennt.

### Quellenkandidaten / Lizenzregeln
- BodyParts3D 4.0/DBCLS: offizieller aktueller Lizenzhinweis CC BY 4.0, mit vorgeschriebener Attribution: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html
- HuBMAP/Human Reference Atlas CCF 3D Reference Objects: https://hubmapconsortium.org/hubmap-data/
- Z-Anatomy: CC BY-SA 4.0, aber die Assetliste weist zusätzliche Fremdmodelle mit abweichenden Lizenzen aus; NC-/NC-SA-Modelle nicht ungeprüft verwenden: https://github.com/Z-Anatomy/Models-of-human-anatomy

### Nächste Schritte
1. Alle existierenden 536 GLBs inklusive Dateigröße, GLB-Header, Knoten/Meshes, Profile, Struktur-ID, Bounds und Herkunft inventarisieren.
2. Je Asset Lizenz und Bearbeitungsrechte prüfen; keine pauschale Lizenzzuweisung.
3. Erst danach ein valides \`manifest.json\` und \`sources.json\` mit stable IDs und partial/ready status erzeugen.
4. Einen vollständigen Erwachsenen-Männerkörper mit Haut, Muskel, Knochen, Gelenken und Organen aus lizenzierten Assets zusammensetzen.
5. Weibliches Profil separat und vollständig aufbauen; anschließend pädiatrische Profile.
6. Viewer auf einen gemeinsamen Körperkoordinaten-/Strukturkatalog umstellen, Layer-/Organ-Toggles, Suche, Detailkarten, Schnitte und Touren implementieren.
7. Alle Strukturen, Pfade, Rechte und Mobile-/Desktop-Abläufe testen.

## 20. HalDo Musik Studio Pro Max – echte Songproduktion und KI-Musik (04.12.2026)

**Vollständiger Detailplan:** [HALDO_MUSIC_STUDIO_MASTERPLAN.md](./HALDO_MUSIC_STUDIO_MASTERPLAN.md)  
**Codepfad:** \`HalDo/apps/music-studio-pro/\`

### Exakter Ist-Befund
- Acht vorhandene Tracks: Kick, Snare, Hi-Hat, Bass, Chords, Lead, Vocal Synth und Piano Roll.
- Sequencer, Piano Roll, Patternverwaltung, paginierte Arrangement-Timeline bis zu 600 tempoabhängigen Takten (10 Minuten), Web Audio Wiedergabe, Track-Mixer und Master-Verarbeitung mit Delay/Reverb.
- Audio-Dateiimport in IndexedDB (UI-Limits: 20 MiB, 600 Sekunden je Asset) und Arrangement-Clips mit Trim, Gain und Pan.
- WAV- und MIDI-Export; MIDI-Import wurde nicht nachgewiesen.
- Projekt-JSON/ZIP mit echten Audiodateien, SHA-256 und Restore-/Rollbacktests ist implementiert.
- Im aktiven Musikstudio-Code sind keine \`getUserMedia\`-/\`MediaRecorder\`-Mikrofonaufnahme und kein \`navigator.requestMIDIAccess\` nachgewiesen.
- Die vorhandene Vocal-Spur ist ein Synth-Track, kein menschlicher oder KI-generierter Gesang. Ein KI-Musikprovider wird im aktiven Modul nicht aufgerufen.

Ein veralteter Hinweis im Audio-Dateien-Tab, dass ZIP-Projekttransfer erst später verfügbar sei, wurde aktualisiert: der vollständige „Projekt + Audio (ZIP)“-Weg ist schon implementiert.

### KI-Modellrecherche
ACE-Step 1.5 ist ein möglicher Text-to-Music-Kandidat mit 50+ Sprachen, mehreren Edit-/Cover-Funktionen und MIT-Modelllizenz. Es ist nicht in HalDo integriert. Vor Auswahl sind Inferenz, GPU-/Speicher, Datenschutz, Lizenz/Outputs, Klangqualität und konkrete Zielsprachen zu testen.
- Modellkarte: https://huggingface.co/ACE-Music/Ace-Step1.5
- Diffusers API/Sprachbeispiele: https://huggingface.co/docs/diffusers/api/pipelines/ace_step
- Projekt: https://github.com/ace-step/ACE-Step-1.5

### Zielausstattung
- Lyrics/Prompt → Genre/Kultur/Stil/Tempo/Tonart/Mood/Instrumentierung → AI-Generierung → getrennte Stems/Vocals → editierbare Timeline → Mixer/FX/Automation → Mastering → Export und vollständiger Projekt-Restore.
- Breite Instrumentfamilien und Sample-/Soundfont-Bibliothek mit Einzel-Lizenz-/Formatprüfung.
- echte Mikrofon-/Line-Aufnahme, Takes, Monitoring, Latenz, MIDI-Import/-Export und Hardware-MIDI falls verfügbar.
- Männer-/Frauenstimmen, Duette, Gruppen/Chöre und persönliche eigene Stimme nur mit Consent und geschütztem Voice-Adapter.
- HalDo-Porträt/Performer/Cyborg als visuelle Bühnenidentität; echte Audio-/Timecode-Synchronisation für Lippen-/Instrumentbewegungen.
- Kurmanji, Sorani, Badini, Gorani/Hawrami, êzîdî-kultureller Kontext, Hebräisch, Deutsch, Englisch, Chinesisch, Japanisch, Latein sowie weitere Sprachen mit separaten UI-/Lyrics-/TTS-/STT-/Singing-Tests.

### Nächste Schritte
1. Ehrliche Feature-Matrix im Studio zeigen; bestehende audio clip workflow und ZIP portabilität erhalten.
2. Audio- und MIDI-Spurenmodell von der aktuellen starren acht-Takt-/Synth-Basis in eine timelinefähige Spurarchitektur erweitern.
3. Mikrofonaufnahme und MIDI-Import mit Permission-/Disconnect-/Cleanuptests integrieren.
4. Sample-/Soundfont-Instrumente und FX-Kette ergänzen.
5. AI-Adapter (ACE-Step oder anderer geprüft lizenzierter Anbieter) als separaten Dienst integrieren und echte Songausgaben prüfen.
6. Mehrsprachige Lyrics, STT/TTS und gesungene Vocals pro Sprache/Dialekt testen.
7. Persönliche Stimme/Portrait mit geschützter Ablage und expliziter Einwilligung ergänzen.

## 21. Mehrsprachigkeit und persönliche Stimme – gemeinsame A–Z-Anforderung (04.12.2026)

Sprachen sind für alle HalDo-Apps ein gemeinsamer Plattformdienst, aber Funktionsunterstützung wird pro Aufgabe getrennt gemessen:
- UI-/Menüübersetzung;
- Wissens-/Dokumentinhalte;
- STT/Diktat;
- TTS/Vorlesen;
- Live-Dolmetschen;
- Songtexte;
- KI-Gesang;
- persönliche Stimme/Voice Clone;
- Schrift-/RTL-/Unicode-Layout.

Zielsprachen: Kurmanji, Sorani, Badini, Gorani/Hawrami, Êzîdî-Kultur-/Terminologiekontext, Hebräisch, Arabisch, Persisch, Deutsch, Englisch, Chinesisch, Japanisch, Koreanisch, Latein, Französisch, Italienisch, Spanisch, Türkisch, Russisch und weitere. Jede Sprache erhält einen Status pro Aufgabe: geplant, getestet, eingeschränkt, verfügbar oder nicht verfügbar. „50+ Sprachen“ eines Modellkandidaten bedeutet nicht, dass alle genannten Dialekte, TTS und Gesang gleichermaßen funktionieren.

Für die Êzîdî-Gemeinschaft soll die gewünschte kulturelle Terminologie erhalten bleiben; ein Kulturkontext ist nicht automatisch ein eigener universeller Sprachcode. Kurmanji/Sorani/Badini/Gorani werden als konkrete Sprach-/Dialektprofile getrennt geführt.

Persönliche Stimme ist ein eigener, geschützter Nutzer-Adapter. Es dürfen nur eigene oder ausdrücklich autorisierte Stimmen verwendet werden. Private Sprachaufnahmen/Voice-Modelle gehören nicht in öffentliche GitHub-Dateien oder LocalStorage.


### 19.1 Sekundärer leichter GLB-Kandidat – Open Anatomy 3D (04.12.2026)

Eine zusätzliche Recherche hat einen konkreten, technisch passenden Modellkandidaten ergeben: [MervinR07/open-anatomy-3d](https://github.com/MervinR07/open-anatomy-3d), geprüft auf Source-Commit \`c050aa7b1bc56ceed668199b01ea017341928d7b\`.

- Zwei lokale Browser-GLBs: männlich ca. 7.6 MB, weiblich ca. 8.1 MB.
- Strukturkatalog: 147 benannte Gruppen; 140 männliche und 145 weibliche Einträge.
- Sieben Gruppensysteme (Haut, Skelett, Muskeln, Organe, Gefäße, Nerven, Gelenk-Hotspots) sowie Hover-/Klick-Labels und Schalter.
- Die Modellpakete und der Strukturkatalog sind CC BY 4.0; der Code ist MIT. Die erforderliche Herkunfts-/Lizenzkette ist in \`ATTRIBUTION.md\` und \`LICENSE-MODELS.md\` des Quellprojekts beschrieben.
- Das männliche Modell basiert auf BodyParts3D; der weibliche Körper ist aus einer MakeHuman-CC0-Oberfläche, angepassten BodyParts3D-Strukturen und HuBMAP/HRA-Organen zusammengesetzt.

**Begrenzung:** 147 benannte Gruppen sind keine vollständige Einzelstrukturabdeckung. Einige Muskel-/Organ-/Knochenbereiche sind zusammengefasst. Das weibliche Modell ist ein angepasstes Referenzmodell, kein eigenständiger vollständig segmentierter Körperscan. Es gibt keine Kinder-/Säuglingsmodelle. Meshopt-Kompression benötigt einen Decoder.

**Empfehlung:** Als leichtere, lokale GLB-Alternative oder unabhängige Vergleichsbasis prüfen. Vor Integration beide GLBs und die Katalog-Node-Übereinstimmung validieren, Lizenz/Attribution in HalDo erhalten und die fehlenden anatomischen Detailbereiche sichtbar weiterführen. Noch nicht in HalDo eingebaut und kein Abnahmenachweis. Vollständige Prüfliste: [HALDO_3D_ANATOMY_MASTERPLAN.md](./HALDO_3D_ANATOMY_MASTERPLAN.md), Abschnitt 9.


### 20.1 ACE-Step 1.5 – technische Grenzen nach offizieller Dokumentation

Die offizielle [ACE-Step-1.5-Modellkarte](https://huggingface.co/ACE-Music/Ace-Step1.5) nennt MIT-Lizenz, Text-to-Music und 50+ Lyrics-Sprachen. Sie zeigt zugleich, dass das Modell derzeit bei Hugging Face Inference Providers **nicht deployed** ist. Für HalDo ist also ein eigener lokaler oder selbst gehosteter Inferenzdienst erforderlich; ein fertiger HF-Provider-Endpunkt kann nicht vorausgesetzt werden.

Die offizielle [Diffusers-Pipeline-Dokumentation](https://huggingface.co/docs/diffusers/api/pipelines/ace_step) beschreibt:
- 48-kHz Stereo-Audio und variable Songlänge von 10 Sekunden bis 10 Minuten;
- Lyrics und Sprachcode über \`vocal_language\`;
- Beispiele für Englisch, Chinesisch, Japanisch, Koreanisch, Französisch, Deutsch, Spanisch, Italienisch, Portugiesisch und Russisch;
- Tasks \`text2music\`, \`cover\`, \`repaint\`, \`extract\`, \`lego\` und \`complete\`, darunter Audioabschnitt neu erstellen sowie einzelne Spuren wie Vocals/Drums extrahieren oder ergänzen;
- Referenz-Audio kann Timbre-Conditioning unterstützen. Das allein ist kein Nachweis eines reproduzierbaren, persönlichen HalDo-Voice-Clones.

**HalDo-Prüfpflicht:** lokaler/self-hosted Test, GPU-/Speicher-/Latenzmessung, echte Songausgaben, Voice-/Vocal-Prüfung, Lizenz-/Output-/Datenschutzprüfung und individuelle Tests für Kurmanji, Sorani, Badini, Gorani/Hawrami, Hebräisch und Latein. Erst danach wird ein Provider als angeschlossen oder Sprache als unterstützt angezeigt.


### 19.2 Human-Atlas – detaillierter männlicher Ganzkörper und unvollständige weibliche Referenz (04.12.2026)

**Quellprojekt:** [slorksmo/Human-Atlas](https://github.com/slorksmo/Human-Atlas)  
**Lizenznachweis:** [public/ATTRIBUTION.md](https://github.com/slorksmo/Human-Atlas/blob/main/public/ATTRIBUTION.md).

Der aktuelle Atlas-Katalog hat:
- **männlich:** 2.234 source meshes, 3.432 benannte FMA-Konzepte, 15 Systemgruppen, 15 Binär-Chunks, ca. 2.288.268 renderbare Dreiecke;
- **weiblich:** 1.220 auswählbare Mesh-Gruppen, 1.439 Konzepte, 15 Chunks, ca. 2.765.488 Dreiecke. Die weibliche Originalquelle umfasst 964 Meshes/1.173 Konzepte; weitere 180 männlich abgeleitete Knochen und 76 weibliche Unterkörpermuskeln aus einer zweiten Referenz füllen Lücken.

Der männliche Datensatz kommt aus BodyParts3D 4.0/DBCLS, die weibliche Referenz aus dem Human Reference Atlas/HuBMAP v1.10. Die 76 weiblichen Beinmuskeln stammen aus Visible Human Female / Andreassen et al. 2023. Modelle und Katalog sind CC BY 4.0; Viewer-Code MIT. Die vollständige Attribution und alle Modellanpassungen müssen mit HalDo ausgeliefert werden.

**Weibliche Abdeckung – wichtige Grenze:** Die eigentliche weibliche Referenz enthält keine Schädel-, Rippen-, Schultergürtel-, Arm-, Hand- oder Fußknochen und kaum Muskeln. 180 dieser Knochen werden aus dem männlichen BodyParts3D-Modell ergänzt, farblich in einem eigenen System geführt und standardmäßig ausgeblendet. Die 76 Beinmuskeln stammen aus einem zweiten weiblichen Datensatz und stehen in einer eigenen, standardmäßig deaktivierten Gruppe. Sie sind nicht die ursprüngliche Anatomie der weiblichen Hauptreferenz. HalDo muss diese Herkunft jederzeit kenntlich machen und weiter nach vollständigen weiblichen Einzelmodellen suchen.

**Technik:** Atlas-JSON plus 15 GZIP-binäre Geometrie-Chunks pro Profil; Geometrien werden über Byte-Offsets in Positionen, Normalen und Indizes rekonstruiert. Ein HalDo-JavaScript-Renderer muss den vorhandenen Three.js-Vertrag portieren und GZIP/DecompressionStream, Fortschritt, Abbruch, Speicher-/GPU-Cleanup sowie Profilwechsel testen. Das externe React-/Next-/Vite-Frontend darf nicht als zweite HalDo-Haupt-Shell eingebettet werden.

**Priorität:** Erste detaillierte männliche Ganzkörperansicht als lokaler, lazy geladener Datensatz; danach weibliche Referenz mit expliziten Herkunfts-/Fehlstellen-Layern; danach weitere vollständig weibliche, pädiatrische und individuelle anatomische Quellen. Die persönlichen HalDo-Gesichtszüge können später als separate Avatar-Schicht auf den männlichen Lernkörper gesetzt werden.

**Status:** stärkster recherchierter Kandidat für einen detaillierten männlichen Ganzkörper, noch nicht in HalDo heruntergeladen oder integriert. Es ist kein klinisches Diagnosemodell und kein vollständiger Atlas aller möglichen menschlichen Varianten.

## 22. HalDo Clone Pro Max Professional – persönliche Voice-, Avatar- und Living-AI-App (04.12.2026)

**Verbindlicher Detailplan:** [HALDO_CLONE_PRO_MAX_MASTERPLAN.md](./HALDO_CLONE_PRO_MAX_MASTERPLAN.md)

### Produktziel

Eine eigenständige HalDo Clone Pro Max Professional App verwaltet die persönliche HalDo-Identität: eigene Fotos, konsistente Gesichts-/Avatarvarianten, eigene verifizierte Stimme, mehrsprachige Sprachprofile und die Freigabe zur appübergreifenden Nutzung. Ziel ist eine lebendige Präsenz, die zuhört, versteht, antwortet, sich unterhält und nach bestätigten Berechtigungen geeignete HalDo-Anweisungen ausführt.

### Legacy-Fund und Migrationsregel

- haldo-clone.html liegt im Repository und ist im project-catalog.json als standalone-entry erfasst.
- Foto-Upload, lokale Bildspeicherung und Canvas-Effekte wie Blinzeln/Atem-/Kopfbewegung sind vorhanden. Diese 2D-Inszenierung ist keine echte 3D-Gesichtsanimation.
- Die Mundbewegung basiert auf grobem Audiopegel, nicht auf Phonemen/Visemen.
- SpeechRecognition/TTS-Fallback ist auf Deutsch eingestellt.
- Eine fest eingetragene Voice-ID ist vorhanden, aber nicht als persönliche Eigentümerstimme verifiziert.
- Legacy-Code speichert Schlüssel im Browser, überträgt einen Speech-Key über einen URL-Query-Parameter an einen Worker und enthält einen credential-artigen Cloud-Masterwert im öffentlichen HTML. Chatverlauf wird an einen externen Cloud-Bin-Dienst übertragen.
- Diese Pfade sind vor weiterer Produktnutzung sicherheitskritisch zu prüfen und zu ersetzen. Anbieter-Schlüssel, die öffentlich hinterlegt waren, müssen vom Eigentümer widerrufen/rotiert werden. Der konkrete Schlüsselwert wird nicht in Dokumentation oder Logs kopiert.

Keine zweite Legacy-Kopie anlegen. Bestehende Seite kontrolliert migrieren oder ersetzen, erst nach Vergleich mit Voice Hub, AI Voice Core, Living Identity, Jarvis und vorhandenen Sprachmodulen. Eine neue stabile App-ID/A–Z-Zuordnung bleibt bis zum abgeschlossenen Duplikat- und Registry-Audit vorläufig.

### Zielumfang

1. **Persönliche Bildfamilie:** Originalportrait, goldener Engel, menschlicher Avatar, Android, Roboter, Cyborg, Produzent/Sänger, Video-Darsteller und männlicher HalDo-Anatomie-Lernbegleiter. Original-logo.png bleibt unverändert; jede Ableitung ist eine eigene versionierte Datei.
2. **Lebendige Animation:** Blick-/Augen-/Blinken-/Gesichts-/Mund-/Kopf-/Körperzustände; später rigged 3D, echte Audio-/Phonem-Lip-Sync und Gesten. Animation darf keinen Live-Mikrofon-/Kamera-/KI-Status vortäuschen.
3. **Eigene Stimme:** Aufnahme, Audioqualität, Sprach-/Dialektprofile, Verifizierung/Einwilligung, Providerverknüpfung, TTS-Test, Speicherung/Widerruf und geschützter Datenlebenszyklus.
4. **Mehrsprachigkeit:** Deutsch, Englisch, Kurmanji, Sorani, Badini, Gorani/Hawrami, Hebräisch, Chinesisch, Japanisch, Latein und weitere. UI, STT, TTS, Clone, Songlyrics und Gesang erhalten getrennte Status-/Testzeilen.
5. **App-übergreifende Identität:** gemeinsamer Voice Hub/AI Voice Core und Living Identity; Jarvis orchestriert nur deklarierte Skills. Musikstudio braucht eine eigene Singing-Engine; TTS allein ist kein Gesang.
6. **Rechte:** nur eigene Stimme bzw. ausdrücklich zulässige eigene Daten; keine fremden Stimmen-/Gesichtsprofile imitieren. Private Rohbilder, Audiodateien, Embeddings und Schlüssel nicht in GitHub/LocalStorage/öffentliche URLs.

### Aktuelle Providerbefunde

- Kurdish TTS & STT dokumentiert Sorani, Kurmanji, Badini und weitere 23 TTS-Sprachen sowie 100 Upload-STT-Sprachen. Live-Streaming-STT ist in der aktuellen Dokumentation auf die drei kurdischen Dialekte begrenzt; Gorani/Hawrami und Latein stehen nicht in der TTS-Liste. https://www.kurdishtts.com/docs/api
- ElevenLabs Professional Voice Clone ist auf die eigene Stimme mit Verifizierung begrenzt; Sorani ist für die Erstellung dieses Clone-Typs aktuell ausgeschlossen und Professional Voice Clones unterstützen derzeit keinen Gesang. https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/professional-voice-cloning
- Web Speech API und Systemstimmen hängen von Browser/Gerät ab; SpeechRecognition ist nicht überall verfügbar und kann serverbasierte Verarbeitung verwenden. https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
- Es darf keine pauschale Sprachunterstützung beworben werden. Der aktive Provider, seine Version, Sprache, Dialekt, Funktion und Einschränkungen müssen sichtbar sein.

### Nächste Schritte und Status

1. Legacy-Sicherheitsrisiken und Schlüssel-/Cloudpfade bereinigen.
2. Bestehende Voice-/Avatar-/Jarvis-Module und Registry-IDs gegenprüfen; Duplikate vermeiden.
3. Persönliche Bildvarianten auf Grundlage der gespeicherten Referenzansichten erstellen und Gesichtskonsistenz prüfen.
4. Gemeinsamen VoiceProvider-Vertrag mit serverseitigem Secret-Handling entwickeln.
5. Eigene Stimme aufnehmen/verifizieren und Sprache für Sprache testen.
6. 2D-/2.5D-Avatar stabilisieren, danach 3D-Rig und echte Lip-Sync.
7. App-Verbindungen einzeln testen; Clone-App, Voice Hub, Musikstudio und Video bleiben getrennte Produkte/Dienste.

**Status:** Geplant / Legacy-Migration offen. Noch keine vollständige Clone-/Voice-/Living-AI-Freigabe.


---

## 23. Gemeinsame A–Z-Plattformdienste und vertikale End-to-End-Reihenfolge (04.12.2026)

Der zentrale, verbindliche Architekturplan liegt jetzt in [HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md](./HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md). Er konkretisiert den Wunsch, alle A–Z-Apps über dieselben HalDo-Dienste zu verbinden, ohne die fachlichen Apps zu Duplikaten oder zu einer einzigen unübersichtlichen Oberfläche zusammenzuführen.

### Gemeinsame Basis

- Ein kanonischer Welcome-Dienst für Betriebssystem und jede App.
- Ein Identity Profile/Living Identity-Dienst für freigegebene persönliche Bild-/Avatarvarianten und echte Präsenzzustände.
- Ein zentraler Voice Hub für Spracheingabe, Sprachausgabe und Transkription.
- Ein AI Core für Verständnis, Übersetzung, Planung und Generierung.
- Ein Jarvis-/Skill-Router mit Berechtigungsprüfung, Bestätigung und nachvollziehbarem Ergebnis.
- Ein einheitlicher App-Vertrag (ID, Start, Datenverantwortung, benötigte Dienste, Fähigkeiten, Berechtigungen, Sprachstatus und Tests).

Eine App ist über gemeinsame Schnittstellen verbunden, aber nur ihre tatsächlich vorhandenen Funktionen werden angeboten. Die App- und Fachdaten bleiben getrennt. Unverbundene Geräte und nicht eingerichtete Provider bleiben gesperrt/offen.

### Vorrangige vertikale Produktstrecken

1. **Welcome/Identity:** bestehendes goldenes Welcome erhalten; persönliche Bilder sicher ableiten; anschließend Avatar-/Voice-Zustände in der Shell testen.
2. **3D Anatomie:** detaillierten männlichen Human-Atlas als ersten vollständigen Körper importieren und systemweise validieren; weibliche Referenz mit expliziter Herkunfts-/Fehlstellenanzeige danach; Kinderprofile nur aus echten altersgerechten Datensätzen.
3. **Musikstudio:** Text-/Songidee-Assistent, Genre-/Stil-/Sprachoptionen, ACE-Step- oder Alternative im Backend, echte Audioausgabe, importierbare DAW-Tracks und Vocal-/Sprachabnahme.
4. **Clone/Jarvis/Voice:** persönliche Bild-/Stimmprofile, Consent und Schutz; gemeinsame Voice-/AI-/Skill-Verträge statt doppelter Engine.
5. **Weitere A–Z-Apps:** App-spezifische Skills und passende Welcome-/Identity-/Sprachintegration; jede App separat testen und freigeben.

### Wahrheitsregel

Die Recherche von Human-Atlas, ACE-Step oder TTS-/STT-Anbietern macht keine App-Funktion aktiv. Eine App wird erst nach Codeintegration, echter Browser-/Providerprüfung, Fehler- und Sicherheitstest, Nachweis in der Registry und Acceptance Gate hochgestuft.


---

## 23. Gemeinsame A–Z-Plattformdienste und vertikale End-to-End-Reihenfolge (04.12.2026)

Der zentrale, verbindliche Architekturplan liegt jetzt in [HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md](./HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md). Er konkretisiert den Wunsch, alle A–Z-Apps über dieselben HalDo-Dienste zu verbinden, ohne die fachlichen Apps zu Duplikaten oder zu einer einzigen unübersichtlichen Oberfläche zusammenzuführen.

### Gemeinsame Basis

- Ein kanonischer Welcome-Dienst für Betriebssystem und jede App.
- Ein Identity Profile/Living Identity-Dienst für freigegebene persönliche Bild-/Avatarvarianten und echte Präsenzzustände.
- Ein zentraler Voice Hub für Spracheingabe, Sprachausgabe und Transkription.
- Ein AI Core für Verständnis, Übersetzung, Planung und Generierung.
- Ein Jarvis-/Skill-Router mit Berechtigungsprüfung, Bestätigung und nachvollziehbarem Ergebnis.
- Ein einheitlicher App-Vertrag (ID, Start, Datenverantwortung, benötigte Dienste, Fähigkeiten, Berechtigungen, Sprachstatus und Tests).

Eine App ist über gemeinsame Schnittstellen verbunden, aber nur ihre tatsächlich vorhandenen Funktionen werden angeboten. Die App- und Fachdaten bleiben getrennt. Unverbundene Geräte und nicht eingerichtete Provider bleiben gesperrt/offen.

### Vorrangige vertikale Produktstrecken

1. **Welcome/Identity:** bestehendes goldenes Welcome erhalten; persönliche Bilder sicher ableiten; anschließend Avatar-/Voice-Zustände in der Shell testen.
2. **3D Anatomie:** detaillierten männlichen Human-Atlas als ersten vollständigen Körper importieren und systemweise validieren; weibliche Referenz mit expliziter Herkunfts-/Fehlstellenanzeige danach; Kinderprofile nur aus echten altersgerechten Datensätzen.
3. **Musikstudio:** Text-/Songidee-Assistent, Genre-/Stil-/Sprachoptionen, ACE-Step- oder Alternative im Backend, echte Audioausgabe, importierbare DAW-Tracks und Vocal-/Sprachabnahme.
4. **Clone/Jarvis/Voice:** persönliche Bild-/Stimmprofile, Consent und Schutz; gemeinsame Voice-/AI-/Skill-Verträge statt doppelter Engine.
5. **Weitere A–Z-Apps:** App-spezifische Skills und passende Welcome-/Identity-/Sprachintegration; jede App separat testen und freigeben.

### Wahrheitsregel

Die Recherche von Human-Atlas, ACE-Step oder TTS-/STT-Anbietern macht keine App-Funktion aktiv. Eine App wird erst nach Codeintegration, echter Browser-/Providerprüfung, Fehler- und Sicherheitstest, Nachweis in der Registry und Acceptance Gate hochgestuft.


---

## HalDo Êzîdî Pro Max Professional – erste integrierte Wissensfassung (15.12.2026)

**Kanonische App-ID:** `ezidi` – die bestehende App wird erweitert; keine zweite Registry-ID.  
**Modul:** `HalDo/apps/ezidi/haldo-ezidi-pro-max.js`  
**Tastatur:** separates Werkzeug unter `HalDo/apps/keyboard-pro/keyboard-studio-pro.js`.

### Bereits integrierte Grundlage
- Sechs Fachbereiche: Glaube, Geschichte, Sprache, Regionen, Feste und Bücher.
- Ein gemeinsamer A–Z-Korpus mit 26 Themenartikeln. Die erste Fassung ordnet Artikel mehreren Fachbereichen zu; sie ist ausdrücklich noch keine vollständige 26-Artikel-Abdeckung in jedem Fachbereich.
- Vorhandener Wortschatz mit 86 Wörtern/Phrasen bleibt über die bisherige App-Kompatibilität erhalten.
- Êzîdî-Schrift: 42 reguläre Unicode-Buchstaben, zwei historische Buchstaben, zwei kombinierende Zeichen und ein Trennzeichen.
- Quellenbibliothek mit elf ausgewiesenen Unicode-, Fachliteratur- und institutionellen Quellen; Überlieferung, wissenschaftlicher Befund und offene Fragen werden redaktionell getrennt.
- Lokale Wissenssuche, HalDo Assistant Core / Voice Hub-Adapter und appbezogene Vorlese-/Sprachschnittstellen.
- HalDo-Emblem und drei Flaggenvarianten sind als eigene Entwürfe gekennzeichnet, nicht als offiziell verabschiedete Gemeinschaftszeichen.

### Verbindliche offene Abnahme
- Alle sechs Fachbereiche benötigen eine eigene, vollständige A–Z-Erweiterung mit ausführlichen, fachlich belegten Artikeln.
- Religiöse Aussagen und regionale Varianten benötigen zusätzliche fachkundige Prüfung und Quellenabgleich.
- Reale Mikrofon-/Lautsprecherprüfung sowie iOS/Safari-, Android- und Huawei-Geräteprüfungen stehen aus.
- Die Tastatur ist eine In-App-Eingabehilfe und ersetzt keine systemweite Windows-/iOS-/Android-Tastatur.
- Die App wird erst nach frischem Chromium-/CI-Lauf auf dem aktuellen `main` und dokumentierter Inhaltsprüfung als abgenommen geführt.

## Integrationscheckpoint 17.12.2026 – Chat, Emoji und Musikstudio

Arbeitszweig: \`feat/haldo-chat-emoji-pro-max-20261217\` – noch nicht in \`main\`.

- **Chat Pro:** Mehrfenster-Unterhaltungen, Suchfeld, Antworten/Reaktionen, Gesprächsexport und direkte Emoji-Sticker-Übergabe sind in die vorhandene Messenger-Ansicht integriert. Ohne \`HalDoServices.chat\` bleiben Nachrichten lokal; ein Serverzustellstatus wird nicht vorgetäuscht.
- **Emoji Pro Max:** Mehrfachaktionen aus natürlicher Sprache, Gedankenblasen, zwei Personen/Identitäten, HalDo-Porträts aus der lokalen PersonalPhotoLibrary und portable SVG-/PNG-Sticker sind ergänzt. Die Szenen-Zuordnung bleibt lokale Regelverarbeitung; echte Bild-KI benötigt einen explizit verbundenen Dienst.
- **Musikstudio:** Die vorhandene DAW erhält einen Song-Composer mit Songidee, Liedtext, Sprache, Genre, Stimmung, Gesangsform und Instrumenten. Der Projektentwurf wird in der vorhandenen Musikprojektdatei gespeichert.
- **Musik-KI bleibt offen:** Die UI stellt den Vertrag \`HalDoServices.music.generateLyrics\` und \`generateSong\` bereit. Ein produktiver Modell-/Backenddienst ist nicht verbunden. ACE-Step 1.5 bleibt zu prüfender selbst betriebener Kandidat; die Chromium-Testimplementierung ist nur ein deterministischer Adaptertest.
- **Persönliche Fotos:** Die bereits freigegebenen HalDo-Bilder werden für Emoji-Szenen und Musikerprofil lokal referenziert. Für portable Sticker werden ausgewählte Fotos im SVG/PNG eingebettet.

Die Änderungen werden nicht als Live-/Main-Fertigstellung gezählt, bevor die bestehenden Chromium-, Inventar-, Musik-/Video- und Shell-Tests auf dem PR-Head erfolgreich sind.

### Update zu Abschnitt 22 – lokale Instrumental-Komposition

- Lokaler Text-zu-Instrumental-Button ist im Arbeitszweig ergänzt: Intro, Strophe, Refrain und Bridge als vier eigenständige Patterns mit Piano-Roll-Noten und Drum-/Synth-Sequenzen.
- Der lokale Ablauf füllt acht Takte und verwendet den vorhandenen Audio-/WAV-/MIDI-Motor. Bereits vorhandene Patterns/Audio bleiben im Projekt; das aktive Arrangement wird nur nach Rückfrage ersetzt.
- Die Instrumentauswahl beschreibt derzeit Providerwünsche. Es gibt noch keine originalen Tembûr-/Daf-/Duduk-Samplebibliothek und keine KI-Singstimme.
- Die erweiterte Chromium-Regressionssuite prüft die lokalen Pattern-/Noten-/Takt-Daten sowie einen nichtleeren WAV-Export. Ein Testadapter prüft separat die Lyrics-/Audio-Übergabekette, nicht die Qualität eines KI-Modells.

## HalDo Plattform P0–P7 – Mehrbenutzerkonten, API-Keys und persönliche Identität (17.12.2026)

### Zielarchitektur
- Ein zentraler HalDo-Account statt Login je App; zentrale Session, Rollen, Scopes und Berechtigungen.
- Mandantentrennung muss serverseitig anhand authentifizierter User-/Tenant-Mitgliedschaft durchgesetzt werden. Browser-ID, LocalStorage-Namespace und DataVault-App-Namespace sind keine Tenant-Sicherheitsgrenze.
- Drei Schlüsseltypen: BYOK-Provider-Schlüssel je Nutzer; vom HalDo-Betreiber verwaltete Server-Secrets; von HalDo ausgestellte interne API-Tokens mit engen Scopes, Ablauf, Quota, Rotation und Widerruf.
- API & Provider Center zeigt Anbieter, Fähigkeiten, Status, Kosten-/Quotenhinweise und Einwilligung; der vollständige Schlüssel ist nach der Eingabe nie erneut sichtbar.
- Eigene Fotos, Avatarableitungen und Stimmprofile je Konto; private Originale/Embeddings nicht in öffentliche Assetpfade oder Repository-Dateien schreiben.
- TTS, STT, persönlicher Voice-Clone, Musikgesang, Bildgenerierung und Video sind getrennte Fähigkeiten und werden je Sprache/Provider getestet.

### Umsetzungsreihenfolge
P0 Datenmodell/Threat Model; P1 Registrierung/Login/Sessions/CSRF/Recovery/MFA; P2 Tenant-/Objektisolation; P3 verschlüsselter Secret-Vault und API-Tokens; P4 SDK/Account-/Privacy-Center; P5 AI/Jarvis/Voice-Referenz-App; P6 A–Z-Migration; P7 Security Review und bewusster Release.

Der verbindliche Masterplan liegt in docs/HALDO_MULTI_USER_API_PLATFORM_MASTERPLAN.md. Keine dieser Backend-Funktionen ist durch die reine Planung bereits verfügbar.

### Private HalDo Identity Library – Schemaentwurf 17.12.2026
Der gemeinsame Account-/Provider-Entwurf enthält nun `identity_profiles` und `voice_profiles`. Originalbilder und gerenderte Varianten werden getrennt vom öffentlichen Website-Assetbestand einem Benutzer/Mandanten zugeordnet. Die Profiltypen decken menschliches Porträt, Android, Cyborg, Roboter, Hologramm, Golden Angel sowie 2D-/3D-Avatar ab. Voice-Profile unterscheiden Sprechen, Gesang, Dubbing und Live-Assistent. Cross-Owner-Medien-/Provider-Referenzen, doppelte Standardprofile und fehlende Consent-Verknüpfungen werden durch die SQLite-Schema-Prüfung abgewiesen. Die Laufzeit (private Uploads, Verifizierung, Generierung, Sync und Provider-Anbindung) bleibt offen.

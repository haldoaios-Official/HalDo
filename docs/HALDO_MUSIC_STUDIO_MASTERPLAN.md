# HalDo Musik Studio Pro Max Professional – vollständiger DAW- und KI-Musik-Masterplan

**Produkt-ID:** \`music-studio\`  
**Codepfad:** \`HalDo/apps/music-studio-pro/\`  
**Haupt-Shell:** \`index.html\`  
**Stand:** 17.12.2026  
**Status (25.12.2026):** Die Browser-DAW wurde um Song-Composer, kulturellen A–Z-Katalog, lokalen Instrumental-Entwurf, gemeinsamen ACE-Step-1.5-Provideradapter, Loopback-Bridge und Foto-Performer erweitert. PR #378 ist nach 20/20 erfolgreichen CI-Workflows auf `main` integriert. Der ACE-Step-Modellserver ist auf dem Nutzerrechner noch nicht nachweislich installiert, gestartet und mit geladenem Modell geprüft; ein echter KI-Song von diesem Gerät ist daher noch nicht bestätigt. Das Musikstudio ist weiterhin keine vollständige professionelle DAW.

## Aktueller Integrationsstatus nach PR #378

**Auf `main` vorhanden:**
- Der Song-Composer speichert Songidee, Lyrics, Sprache, Genre, Stimmung, Gesangsform, Tempo, Tonart, Takt, Dauer und Instrumentwünsche im bestehenden Musikprojekt.
- Der kulturelle A–Z-Katalog trennt Instrumente, Genres, Lied-/Gesangsformen, Tanz-/Musikformen, Modalsysteme und Ensembletraditionen.
- Der lokale Instrumental-Entwurf baut editierbare Patterns und Piano-Roll-Noten; er bleibt eine generische HalDo-Synth-/Drum-Skizze und ist kein KI-Gesang.
- Browseradapter und lokale Loopback-Bridge nutzen denselben ACE-Step-Submit-/Poll-/Download-Providerkern. Die Bridge prüft echte Modellbereitschaft und übergibt nur validierte Audio-Bytes an die bestehende Importstrecke.
- Persönliche Künstlerbilder und der Foto-Performer verwenden `PersonalPhotoLibrary` und `LivingAvatar`; die Bühne bleibt eine animierte 2D-Fotoidentität, kein vollständiger 3D-Gesichts-Rig.

**Noch notwendige Nachweise / offene Funktionen:**
- ACE-Step 1.5 und ein passendes DiT-Modell müssen auf dem Zielrechner installiert, gestartet und geladen sein. Erst ein erfolgreicher lokaler Healthcheck und eine echte erzeugte Audiodatei beweisen die nutzbare KI-Song-Produktion.
- Ein separater Lyrics-Dienst ist optional und muss lokal oder über einen ausdrücklich gewählten externen Dienst konfiguriert werden.
- Echte Gesangsstimmen, Duette/Chöre, persönliche Stimmgenerierung und Sprachqualität (insbesondere kurdische Dialekte) sind noch nicht durch echte Hör-/Muttersprachtests freigegeben.
- Hardware-MIDI/MIDI-Import, Original-Samplebibliothek, unbegrenzte Timeline, Automation, professionelle FX-Kette und Undo/Redo bleiben weitere Ausbauziele.

## 1. Nutzerziel – verbindlich

Der Nutzer soll einen Song von der Idee bis zum fertigen, wiedereröffnungsfähigen Projekt produzieren können:
1. Text oder Songidee schreiben/eingeben.
2. Sprache und Dialekt auswählen.
3. Genre, Kultur/Stil, Stimmung, Tempo, Takt, Tonart und Songlänge festlegen.
4. Instrumente, Stimmen, Sänger, Duette, Gruppen/Chöre und Arrangement auswählen.
5. Mit HalDo AI/KI Songtext, Akkorde, Melodie, Struktur und Produktionsvorschläge erzeugen.
6. Eine echte Musik-KI-Engine für Song-/Audioerzeugung nutzen, wenn sie tatsächlich verbunden und erreichbar ist.
7. generierte oder eigene Audio-/MIDI-Spuren bearbeiten, arrangieren, mischen und mastern.
8. Song, Einzelspuren und vollständiges Projekt inklusive Audio-Dateien exportieren und später wieder öffnen.

Eine Auswahlbox „Genre“ oder „KI erzeugen“ ist kein Beweis, solange die Audio-Engine keine hörbare, überprüfbare Ausgabe erzeugt.

## 2. Verifizierter Ist-Zustand auf main

Die aktive Implementierung ist \`HalDo/apps/music-studio-pro/music-studio-pro.js\`. Die UI hat folgende Tabs:
- Sequencer;
- Arrangement;
- Piano Roll;
- Mixer;
- Master & Export;
- Audio-Dateien.

### Bereits vorhanden

- Acht programmierte Synth-/Drum-Spuren: Kick, Snare, Hi-Hat, Bass, Chords, Lead, Vocal Synth und Piano Roll.
- 16-Step-Sequencer und Pattern-Verwaltung.
- Piano Roll mit Noten, Velocity und Dauer.
- Acht-Takt-Arrangement, das Patterns und importierte Audio-Clips verbinden kann.
- Web Audio Engine mit Oszillatoren, einfacher Drum-Synthese, Track-Gain/Pan, Mute/Solo und Master-Routing.
- Master-Verarbeitung mit Delay und Convolution-Reverb.
- Audio-Dateiimport in IndexedDB mit Datei-/Zeitlimits; Clips können im Arrangement mit Trim-Start/Ende, Gain und Pan verwendet werden.
- Projekt-JSON- und ZIP-Portabilität mit separaten Audio-Binärdateien, SHA-256, Importvalidierung und Rollback. Die Portabilitäts- und Regressionstests sind in den verlinkten CI-Berichten dokumentiert.
- WAV- und MIDI-Export. MIDI ist derzeit ein Exportweg für die Sequencer-/Piano-Roll-Daten.

### Noch offen im aktiven Musikstudio-Code auf main

Die Mikrofonaufnahme ist inzwischen im kanonischen Audio-Dateien-Tab vorhanden: getUserMedia/MediaRecorder, ausdrückliche Nutzerfreigabe, Start/Stop/Verwerfen und lokale Übernahme nach IndexedDB. Es gelten weiterhin 20 MiB und maximal 600 Sekunden pro Audio-Asset. Der WAV-Mixdown wird bis zu 600 Sekunden in 12-Sekunden-Segmenten mit 3,5 Sekunden Vorlauf gerendert; die Regression auf PR #264 hat den Browser-MediaRecorder-Ablauf geprüft.

Weiterhin nicht vorhanden sind:
- Hardware-MIDI über navigator.requestMIDIAccess und MIDI-Dateiimport; aktuell ist MIDI-Export vorhanden.
- Eine umfassende gesampelte Instrumentenbibliothek und echte Original-Samples für Tembûr, Daf und Duduk.
- Eine menschliche oder KI-generierte Singstimme, echtes Mehrspur-Vocal-Comping oder eine fertige Vocal-Engine. „Vocal Synth“ ist eine Synthesizer-Spur.
- Ein auf dem Zielrechner laufender ACE-Step-Modellserver ist noch nicht nachgewiesen. Der Song-Composer, der gemeinsame ACE-Step-Provideradapter und die lokale Loopback-Bridge sind seit PR #378 Bestandteil von `main`; ohne installiertes und geladenes Modell bleibt die tatsächliche Audio-Erzeugung gesperrt.
- Vollständige DAW-Funktionen wie unbegrenzte Timeline, Automation, Undo/Redo, Geräte-/Latenzverwaltung und umfassende Sample-/Plugin-Unterstützung.

Die vorhandene Audio-Engine, Mikrofonaufnahme, IndexedDB-Ablage, WAV-/MIDI-Export und ZIP-Portabilität bleiben die Basis. Fehlende Funktionen dürfen nicht durch UI-Auswahlfelder oder Testadapter als fertig ausgegeben werden.

## 3. Zielumfang eines professionellen Musikstudios

### 3.1 Produktion und Arrangement
- Mehrspur-Timeline ohne starres 8-Takt-Limit, Takte/Timecode, Marker, Loops, Snap, Tempo- und Taktwechsel.
- Audio-, MIDI-, Instrument-, Drum-, Sample-, Vocal-, Gruppen-, Bus- und Effektspuren.
- Piano Roll mit quantisieren, Velocity, Note-Länge, Expression/Controller, Skalen-/Akkordhilfe und MIDI-Import/-Export.
- Drum-/Percussion-Sequencer, Pattern-Browser, Sample-Library und Songstruktur.
- Waveform-/Spectrogramm-Anzeige, Clip-Trim, Split, Fade, Stretch (nur wenn echt implementiert), Gain, Pan, Reverse und Non-Destructive-Edit.
- Echtzeit-Monitoring, Metronom, Count-in, Punch-in/out, Latenz-/Bufferanzeige und Input-/Output-Geräteauswahl.
- Undo/Redo, Autosave, Projektversionen, Crash-Recovery und vollständiger Projekt-Backup-/Restore.
- Mixer mit Kanalzügen, Bus-/Send-Routing, EQ, Kompressor, Gate, Limiter, Reverb, Delay, Chorus, Flanger, Saturation, Filter, Automation, Master-Bus und Metering.
- Export von WAV/PCM mit Samplerate, Bittiefe, Stereo/Mono und optional Stems; weitere Codecs erst nach realen Tests.

### 3.2 Instrumente und Musikstile
Eine durchsuchbare, erweiterbare Instrumentbibliothek soll enthalten:
- westliche Orchesterinstrumente, Streicher, Holz-/Blechbläser, Klavier/Keyboard, Gitarre/Bass, Schlagzeug und Percussion;
- elektronische Synthesizer, Pads, Leads, Sequenzen, Drum Machines und Sounddesign;
- akustische, traditionelle und regionale Instrumente aus kurdischen, êzîdî-/mesopotamischen, nahöstlichen, europäischen, asiatischen und weiteren Musikkulturen;
- Samples, Soundfonts und Plug-in-/Instrumentformate, sofern Lizenz, Codec und Browser-/Native-Unterstützung nachgewiesen sind.

Genre- und Stilbibliothek soll u. a. Pop, Rock, Rap/Hip-Hop, Trap, EDM, House, Techno, Trance, Ambient, Klassik, Jazz, Blues, Folk, Country, Filmmusik, Kirchen-/Chormusik, traditionelle kurdische/êzîdî Musik, türkische, arabische, persische, hebräische, lateinische und asiatische Einflüsse sowie Mischstile abbilden. Genre-Auswahl erzeugt allein noch keinen Klang; jeder Stil braucht eine echte musikalische Engine bzw. hörbare Instrument-/Arrangementausgabe.

### 3.3 Songtext und kreative KI
- Texte schreiben, umschreiben, übersetzen, Reime, Versmaß und Songstruktur prüfen.
- Verse, Pre-Chorus, Chorus, Bridge, Intro, Outro und instrumentale Abschnitte mit Songmarker verwalten.
- Genre-/Stilvorschläge, Tempo, Tonart, Akkordfolgen, Melodie-/Bass-/Drumideen und Arrangementvorschläge.
- Änderungen als editierbare Projektinhalte speichern; Nutzertext wird niemals ohne Bestätigung überschrieben.
- Herkunft von Text, Referenz, KI-Ausgabe und externem Provider kennzeichnen.
- Urheberrechtlich geschützte Lyrics oder konkrete Künstlerimitationen nicht als lizenzfrei ausgeben.

### 3.4 KI-Musikgenerierung – recherchierter Modellkandidat

ACE-Step 1.5 ist ein möglicher selbst gehosteter Text-to-Music-Dienst, aber kein mit HalDo verbundener Provider. Die aktuelle offizielle REST-API dokumentiert Prompt, Lyrics, vocal_language, Audioformat, BPM und audio_duration. Der Ablauf ist asynchron (Task starten, Status abfragen, fertige Audiodatei herunterladen); das Modell muss serverseitig betrieben werden.

Wichtige Grenzen der Recherche:
- Eine allgemeine Marketingangabe zu vielen Sprachen ist kein Nachweis für Kurmancî, Soranî, Badînî, Goranî/Hawramî, Hebräisch oder Latein. Jede Sprache und Gesangsform braucht reale Hör- und Muttersprachtests.
- Die dokumentierte Route format_input verbessert/formatiert übergebene Lyrics und Prompts; sie ist kein eindeutig dokumentierter allgemeiner Lyrics-Writer. HalDos generateLyrics benötigt daher einen separaten LLM-Dienst oder einen klar geprüften Generierungsablauf.
- Die offiziellen Installationsunterlagen nennen konkrete VRAM-/RAM-/Speicher- und Python-Anforderungen. Der passende Checkpoint darf erst nach Messung des tatsächlich verfügbaren GPU-/RAM-/Speicherbudgets gewählt werden.
- Die Jobqueue des offiziellen API-Servers liegt im Speicher; für den dokumentierten Einzelserverbetrieb wird ein Worker empfohlen. Ein skalierter Mehr-Worker-Betrieb braucht eine separate persistente Queue.
- Repository-Lizenzhinweise ersetzen keine Prüfung der tatsächlich eingesetzten Modellgewichte und Drittanbieterkomponenten.

Der vollständige Parameterabgleich, die asynchrone Task-/Audio-Pipeline, die Sicherheitsanforderungen und die Deployment-Gates stehen in [HALDO_MUSIC_AI_ADAPTER.md](./HALDO_MUSIC_AI_ADAPTER.md). ACE-Step 1.5 ist als lokaler Provideradapter in HalDo eingebunden; das Modell selbst ist auf dem Zielrechner noch nicht nachweislich installiert, gestartet oder mit einem geladenen Checkpoint geprüft.

## 4. Sprachen, Dialekte, Stimmen und persönliche HalDo-Identität

Die Sprachunterstützung wird als Matrix und nicht als pauschales „alle Sprachen“ verwaltet. Getrennte Prüfdimensionen:
- Benutzeroberfläche;
- Songtext/KI-Text;
- Aussprache/Phoneme;
- Spracherkennung (STT);
- Sprachsynthese (TTS);
- KI-Gesang;
- Gesangs-/Stimmenklonen;
- Untertitel und Metadaten.

### Priorisierte Sprachen und Varianten

- Deutsch und Englisch;
- Kurmanji/Kurmancî, Sorani/Soranî, Badini/Behdînî und Gorani/Hawrami, mit Unicode-/Schriftvarianten;
- Êzîdî-/Êzîdî-Gemeindekontext als eigene Kultur-/Wissens- und Terminologieebene, nicht fälschlich als ein einziger universeller Sprachcode;
- Hebräisch (RTL bei Text), Arabisch und Persisch (RTL);
- Chinesisch (vereinfachte/traditionelle Schrift), Japanisch, Koreanisch;
- Latein (klassisch/rekonstruiert und liturgisch getrennt, soweit erforderlich);
- Französisch, Italienisch, Spanisch, Türkisch, Russisch und weitere Sprachen nach geprüfter Engine-Unterstützung.

### Voice- und Performer-Modi

- männliche/weibliche Stimmen, mehrere Klangfarben, Alters-/Stimmcharaktere, Duett und Gruppen/Chor;
- reale Nutzeraufnahme für Gesang/Voiceover, mehrere Takes, Comping und Pitch/Timing-Werkzeuge;
- persönliche HalDo-Stimme nur mit explizit freigegebenen eigenen Aufnahmen und geschützter Verarbeitung;
- keine Stimmen anderer Personen ohne ihre ausdrückliche Zustimmung nachbilden;
- private Voice-Referenzen bleiben in geschütztem lokalem Speicher oder einem abgesicherten Backend, nicht in öffentlichen GitHub-Assets.

Die öffentliche Dokumentation soll Funktionsstatus pro Sprache/Voice anzeigen: \`not-tested\`, \`text-tested\`, \`tts-tested\`, \`stt-tested\`, \`singing-tested\` und \`released\`. Eine Sprache ist nicht automatisch für jede Form von Gesang, TTS und STT geeignet.

### Recherchierter Sprachdienst als möglicher Adapter

Die dokumentierte Kurdish TTS & STT API listet Sorani, Kurmanji und Badini für kurdische TTS-/STT-Modi sowie u. a. Deutsch, Englisch, Hebräisch, Japanisch, Chinesisch und weitere Sprachen. Sie verlangt getrennte API-Schlüssel für TTS und STT und weist darauf hin, dass Schlüssel serverseitig bleiben müssen. Live-STT ist in der Dokumentation für die drei genannten kurdischen Dialekte beschrieben; Upload-STT nennt 100 Sprachen. Das ist nur ein Provider-Kandidat; weder Verbindung noch Qualität oder Nutzungsbedingungen sind für HalDo freigegeben.

- API-Dokumentation: https://www.kurdishtts.com/docs/api

## 5. Gemeinsame HalDo-Verbindungen

- HalDo AI/KI erzeugt Songideen, Lyrics, Arrangementvorschläge und kreative Bearbeitungen.
- HalDo Jarvis kann Projekte öffnen, Kommandos entgegennehmen und Status/Exportfortschritt lesen; keine KI-Generierung behaupten, wenn der Provider nicht verfügbar ist.
- HalDo Voice Hub stellt Diktat, Vorlesen und Spracheingabe bereit; Audioaufnahme ist eine eigene, explizit erlaubte Studiofunktion.
- Living HalDo/Cyborg kann als Produzent/Sänger/Performer sichtbar werden; Lippenbewegungen müssen mit einem echten Audio-/Lyrics-Timecode verbunden sein.
- Der persönliche HalDo-Avatar und freigegebene eigene Bilder können den Performer optisch darstellen. Sie erzeugen nicht automatisch eine echte Stimme oder Gesangsspur.
- HalDo Video Studio kann denselben, freigegebenen Performer-Katalog verwenden; Musik- und Video-Projektdateien bleiben eigenständig, teilen nur klar definierte Asset-/Identity-Dienste.

## 6. Umsetzung in Etappen

1. Aktuellen Kern und Portabilitätsweg erhalten; irreführende UI-Hinweise und veraltete Readme-Aussagen korrigieren.
2. Audio-Clips als vollwertige arrangebare Wellenform-/Spurobjekte ausbauen.
3. Browser-Mikrofonaufnahme ist als lokaler MediaRecorder-Workflow umgesetzt; danach Line-/Audiointerface-Aufnahme, Monitoring, Latenz, Geräteverlust und Mehrfach-Take-Verwaltung implementieren.
4. MIDI-Import und Web-MIDI nach Feature Detection/Permissions hinzufügen.
5. Sample-/Soundfont-Instrumente und lizenzierte Preset-Bibliothek einführen.
6. Mixer/FX/Automation/Undo/Redo/Projekt-Recovery auf professionelle Spurstruktur erweitern.
7. AI-Provider-Adapter (z. B. ACE-Step) isoliert und gesichert anbinden; echte Songgenerierung/Audio-Stems mit Samples und Testberichten beweisen.
8. Songtext-/Stil-/Sprach-Matrix für Kurmanji, Sorani, Badini, Hebräisch, Deutsch, Englisch, Chinesisch, Japanisch, Latein u. a. testen.
9. eigene Stimme und Bild/Performer-Personalisierung mit consent- und datenschutzgerechter Speicherung.
10. Vollständige Tests und Release-Gates für Musikstudio getrennt vom Videostudio.

## 7. Abnahmekriterien

- Mikrofonaufnahme: echte Browserberechtigung, Start/Stop, decodiertes Audio in IndexedDB, Verwerfen und Stream-Cleanup testen;
- Line-/Audiointerface, Geräteschwund während laufender Aufnahme, Monitoring und Mehrfach-Takes separat abnehmen;
- MIDI-Import/Export auf Referenzdateien round-trip geprüft;
- alle Instrumente erzeugen einen hörbaren, steuerbaren Sound; keine Dummy-Presets;
- mehrere Audio-/MIDI-/Vocal-/Drum-Spuren lassen sich im selben Projekt arrangieren und mischen;
- echte AI-Musikgenerierung erzeugt hörbares Audio mit nachvollziehbarer Provider-/Modellversion und Prompt/Language-Metadaten;
- Spracherzeugung, Gesang und Voiceover pro Zielsprache separat geprüft; keine pauschalen Sprachenclaims;
- WAV/Stems werden erneut geöffnet und technisch geprüft (Header, Dauer, Samplerate, Kanäle, Nicht-Stille);
- Projekt ZIP/Restore bleibt mit realen Medien und mehreren Assets rückwärtskompatibel;
- Ressourcen, Workers, AudioContexts und MediaStreams werden nach Stop/Schließen freigegeben;
- keine API-Schlüssel oder private Voice-Referenzen im Repository/Frontend.

**Aktueller Abnahmestatus auf `main` (25.12.2026):** Browser-DAW mit Audioimport, lokaler Mikrofonaufnahme, Projekt-/Audio-ZIP-Portabilität, WAV-/MIDI-Export, Song-Composer, Kulturkatalog, lokalem Vier-Abschnitts-Instrumental-Entwurf sowie ACE-Step-1.5-Adapter und lokaler Bridge (PR #378). Die Provider-/Bridge-Vertragsstrecken sind automatisiert geprüft. Noch offen ist der echte Praxistest auf dem Zielrechner: ACE-Step installieren, Modell laden, eine Audiodatei erzeugen, anhören und im HalDo-Arrangement speichern/wieder öffnen. Echte Gesangsstimmen, Hardware-MIDI/MIDI-Import, Original-Samplebibliothek, unbegrenzte Timeline, Automation und Undo/Redo bleiben offen.


## 8. Vertiefte Prüfung ACE-Step 1.5 – 17.12.2026

Die aktuellen offiziellen ACE-Step-1.5-Unterlagen wurden erneut geprüft. Die REST-API ist asynchron: POST /release_task gibt eine task_id zurück, POST /query_result meldet 0=queued/running, 1=succeeded und 2=failed, und erst bei Erfolg wird die Datei über GET /v1/audio geladen.

Dokumentierte Parameter umfassen prompt, lyrics, thinking, vocal_language, audio_format, bpm und audio_duration. HalDos Browserparameter müssen im sicheren Backend übersetzt werden: language → vocal_language und durationSeconds → audio_duration. ACE-Step unterstützt laut API-Auskunft mehrere Audioformate, darunter MP3; HalDos aktueller Importweg bleibt dennoch auf 20 MiB und 600 Sekunden pro Audio-Asset begrenzt. Der Browser-WAV-Mixdown unterstützt bis zu 600 Sekunden durch segmentweises Rendering.

Die Installation nennt Python 3.11–3.12, mindestens 4 GB VRAM für DiT-only bzw. 6 GB für LLM+DiT sowie ungefähr 10 GB Speicher für Kernmodelle. Das XL-4B-DiT-Modell nennt mindestens 12 GB VRAM mit Offloading und 20 GB Empfehlung. Vor einer Modellwahl müssen die tatsächliche GPU, der nutzbare VRAM, RAM und freie Speicherkapazität des Zielsystems gemessen werden.

Die API-Route format_input formatiert/verbessert vorhandene Prompts und Lyrics. Sie ist kein eindeutig dokumentierter allgemeiner Lyrics-Writer. Ein eigener Lyrics-Dienst oder ein geprüfter LLM-Schritt bleibt daher erforderlich. Die Basis-API garantiert zudem nicht automatisch weibliche/männliche Stimmen, Duett, Chor oder die Qualität kurdischer Dialekte. Diese Fähigkeiten müssen mit realen Outputs separat geprüft werden.

Die offizielle API-Server-Implementierung verwendet eine In-Memory-Queue und In-Memory-Jobverwaltung und empfiehlt dafür einen Worker. Ein produktiver HalDo-Backendadapter benötigt daher serverseitiges Task-Polling, Timeouts/Abbruch, Queue-Limits, Nutzerkontingente, Secret-Verwaltung und einen kontrollierten Audio-Download. Die aktuelle Cloudflare-Worker-Basis von HalDo ist bewusst fail-closed und besitzt noch keine produktive Auth-/CSRF-/Provideranbindung.

Referenzen und genaue Prüfdetails: [sicherer HalDo-Musik-KI-Adaptervertrag](./HALDO_MUSIC_AI_ADAPTER.md), [ACE-Step API](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md), [Installation](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md) und [API-Server](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api_server.py).

**Freigabestatus (25.12.2026):** Der lokale ACE-Step-Adapter und die HalDo-Loopback-Bridge sind in `main` integriert und durch deterministische Vertrags- sowie Chromium-Regressionen geprüft. ACE-Step selbst ist auf dem Nutzerrechner noch nicht als laufender Modellserver bestätigt. Die automatisierten Fixtures beweisen weder echte Modellinferenz noch Klangqualität, Gesang oder Sprachunterstützung. Erst ein echter lokaler Song-Output mit anschließendem Import-/Wiedergabetest schließt diese Lücke.

## 9. Bestehende Media-Studio-CI (04.12.2026)

Der vorherige erfolgreiche Media-Studio-Hauptlauf [#47261532865](https://github.com/haldoaios-Official/HalDo/actions/runs/47261532865) prüft den bestehenden Musik-/Videostudio-Browserumfang sowie den Projekt-/Audio-ZIP-Portabilitätsweg. Der Nachweis bezieht sich nur auf die vorhandenen und getesteten Abläufe. Der KI-Musik-Kandidat ACE-Step 1.5 ist nicht Teil dieses Runs und wird dadurch nicht als verbunden/funktionsfähig gewertet.


---

## 10. Nutzerpräzisierung 04.12.2026 – vom geschriebenen Text zum fertigen KI-Song

Der zentrale Nutzerablauf soll ohne technisches Vorwissen funktionieren: Text eingeben, Musikrichtung festlegen und daraus eine tatsächlich hörbare Songversion erzeugen. Das Studio muss dafür einen geführten Assistenten und anschließend eine vollwertige Bearbeitungsoberfläche bieten.

### 10.1 Song-Erstellungsassistent

Pflichtfelder und bearbeitbare Optionen:

- **Ausgangspunkt:** eigene Lyrics, Thema, Gedicht, Geschichte oder kurze Songidee; HalDo AI darf einen Entwurf erzeugen, überschreibt vorhandenen Text aber nie ohne Bestätigung.
- **Sprache:** Deutsch, Englisch, Kurmanji, Sorani, Badini, Gorani/Hawrami, Hebräisch, Arabisch, Persisch, Chinesisch, Japanisch, Koreanisch, Latein, Französisch, Italienisch, Spanisch, Türkisch, Russisch und weitere.
- **Genre/Subgenre:** Pop, Rock, Rap/Hip-Hop, Trap, EDM, House, Techno, Trance, Ambient, Klassik, Jazz, Blues, Folk, Country, Film-/Orchestermusik, Chor-/Kirchenmusik, traditionelle kurdische/Êzîdî-/mesopotamische Musik, türkische, arabische, persische, hebräische, lateinische, europäische und asiatische Einflüsse sowie Mischstile.
- **Musikalische Eigenschaften:** Stimmung, Energie, Tempo/BPM, Tonart, Takt, Dauer, Songstruktur, Dynamik und Instrumentierung.
- **Klangbesetzung:** Instrumental, akustische Band, Orchester, elektronische Instrumente, regionale Instrumente, männliche/weibliche Leadstimme, Duett, Gruppe/Chor, instrumentale Antwortstellen und Backing Vocals.
- **Lyrics-Struktur:** Intro, Verse, Pre-Chorus, Chorus, Bridge, Solo, Breakdown, Outro und instrumentale Abschnitte.
- **Generierung:** mindestens zwei vergleichbare Entwürfe/Varianten, nachvollziehbare Warte-/Fehlerzustände, Abspielen, Bewerten, Regenerieren und Import in ein editierbares Projekt.

Die Auswahl muss sich in hörbaren Unterschieden niederschlagen. Eine Genre-Auswahl, die nur einen Textwert ändert, ist keine funktionierende Musikgenerierung.

### 10.2 KI-Engine und DAW als getrennte, verbundene Komponenten

ACE-Step 1.5 ist inzwischen als selbst gehosteter Providerpfad integriert. Der gemeinsame Adapter `worker/providers/ace-step.js` kapselt Submit, Polling, Ergebnisprüfung und Download. Die lokale Loopback-Bridge unter `tools/haldo-music-ai-bridge/server.mjs` verwendet denselben Providerkern; sie implementiert keine zweite Submit-/Poll-Logik. Die offizielle API dokumentiert Prompt, Lyrics, `vocal_language`, BPM, Key/Scale, Time Signature, Dauer und Aufgaben wie Text-to-Music, Cover, Repaint, Extract, Lego und Complete: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md

Kein API-Key gelangt in den Browser oder das öffentliche Repository; Modellgewichte bleiben außerhalb der GitHub-Pages-Shell. Die Code-/Schnittstellenintegration ist nachgewiesen. Die tatsächliche Generierung auf einem Zielgerät ist jedoch erst belegt, wenn ACE-Step dort installiert ist, das DiT-Modell geladen wurde und eine echte Audiodatei erfolgreich empfangen, gespeichert und decodiert wurde.

Für Windows-Geräte ohne ausreichende lokale GPU gibt es zusätzlich den sicheren Remote-Pfad `start-haldo-music-ai-remote.ps1`: ACE-Step 1.5 kann auf einem separat betriebenen GPU-Server mit HTTPS-Origin und serverseitiger API-Authentifizierung laufen, während die HalDo-Bridge auf dem Windows-Gerät ausschließlich an `127.0.0.1` gebunden bleibt. Der Schlüssel wird interaktiv verdeckt abgefragt, nur an den Bridge-Prozess übergeben und nicht in Dateien, Kommandozeilenargumente oder den Browser geschrieben. RunPod-Secrets sind in der Pod-Vorlage über die offizielle `{{ RUNPOD_SECRET_... }}`-Referenz in die ACE-Step-Umgebungsvariable `ACESTEP_API_KEY` zu injizieren; ein Klartextschlüssel gehört weder in das Image noch in eine eingecheckte Konfiguration. Der Remote-Starter verlangt eine HTTPS-Origin ohne Pfad oder eingebettete Credentials; seine Windows-CI prüft gültige Konfiguration, Ablehnung unverschlüsselter Endpunkte und fehlender Schlüssel. Er provisioniert oder mietet keinen Server und löst keine Kosten aus. TLS, API-Gateway, Firewall, Datenschutz und Gebühren des Remote-Hosts müssen vor der Nutzung vom Betreiber geprüft werden.

**Zielgeräte-Priorität 27.12.2026 – Laptop lokal zuerst:** Für die aktuelle Windows-Installation wird zuerst ein lokaler CPU-only-Versuch mit DiT-only betrachtet. ACE-Step dokumentiert CPU-Inferenz, warnt aber vor deutlich geringerer Geschwindigkeit; CPU-Training wird nicht empfohlen. Die offizielle Intel-XPU-Erprobung nennt einen Core Ultra 9 285H, nicht ältere Intel-UHD-Generationen. Das Windows-Portable-Paket benötigt CUDA 12.8 und ist daher nicht als Standardweg für den vorhandenen Intel-UHD-Laptop anzusehen. Vor jeder Modellinstallation werden Python 3.11–3.12, freier RAM und verfügbarer Speicher gemessen. Erst bei ausreichendem freien RAM wird das kleinste sinnvolle DiT-only-Profil mit `ACESTEP_INIT_LLM=false`, Batch 1 und 30 Sekunden Instrumental ausprobiert. Eine funktionsfähige Generierung ist nicht garantiert; ein echter MP3-/Decode-/Hörnachweis bleibt Gate. Ein Remote-GPU-Anbieter ist nur eine spätere, ausdrücklich freizugebende Alternative und keine Voraussetzung für die nächste Laptop-Prüfung.

Die dokumentierte Referenzbereitstellung nutzt das offizielle ACE-Step-1.5-Docker-Compose auf einem NVIDIA-GPU-Server. Die offiziellen Hostport-Variablen `API_PORT` und `GRADIO_PORT` müssen auf `127.0.0.1` gebunden werden; der öffentliche Zugriff erfolgt ausschließlich über einen TLS-Reverse-Proxy mit gültigem Zertifikat und unverändert weitergegebenem Bearer-Header. Der ACE-Step-API-Schlüssel wird serverseitig über `ACESTEP_API_KEY` gehalten. Für den ersten Instrumentaltest ist `ACESTEP_INIT_LLM=false` als DiT-only-Ausgangspunkt dokumentiert; Funktionen, die das 5Hz-Language-Model benötigen, bleiben dann gesperrt. Die genaue Compose-/Reverse-Proxy-Anleitung und Kosten-/Sicherheitsgrenzen stehen in `tools/haldo-music-ai-bridge/README.md`.

Als alternative HTTPS-Anbindung für einen kurzen GPU-Pilot wurde der RunPod-Pod-HTTP-Proxy technisch geprüft. Nur der ACE-Step-API-Port 8001 darf exponiert werden; der API-Prozess muss innerhalb des Pods an `0.0.0.0:8001` lauschen und `ACESTEP_API_KEY` zwingend als Bearer-Authentifizierung prüfen. Der Anbieter-Proxy liefert HTTPS, ist aber öffentlich erreichbar und begrenzt einzelne HTTP-Anfragen auf 100 Sekunden. HalDo verwendet bereits den asynchronen Taskablauf `/release_task` → `/query_result` → `/v1/audio`; die reale Ende-zu-Ende-Verbindung bleibt jedoch erst nach einem echten GPU-Test nachgewiesen. Der aktuell gelistete RTX-A5000-Pilotpreis und die genaue RunPod-Konfiguration stehen in der Bridge-README. RunPod ist noch nicht ausgewählt oder gemietet; eine Bereitstellung und jede Zahlung benötigen vorherige Freigabe.

Die KI-Engine liefert Audio und Metadaten; die vorhandene HalDo-DAW importiert und bearbeitet die Ergebnisse als echte Audio-/MIDI-/Vocal-Spuren. Erzeugte Musik muss danach normal arrangiert, geschnitten, gemischt, gemastert und als Projekt exportiert werden können.

### 10.3 Sprache, Kultur und Gesang

Die Angabe „50+ Lyrics-Sprachen“ eines Modells reicht nicht für eine Freigabe. Für jede Sprache sind Textverständlichkeit, Aussprache, Gesang, Stimmtrennung, Untertitel und Export einzeln zu testen. Besonders Kurmanji, Sorani, Badini, Gorani/Hawrami, Hebräisch und Latein brauchen echte Hörproben und fachliche Sprachprüfung.

Êzîdî-Musik-/Kulturkontext ist eine eigene kuratierte Kategorie und kein vereinfachter Sprachcode. Instrumente, Modi, Rhythmen und Texte sollen fachlich und respektvoll beschrieben werden. Geschützte Künstlerstimmen oder konkrete geschützte Aufnahmen dürfen nicht als frei nutzbare Klangvorlagen behandelt werden.

Persönliche HalDo-Bild-/Performer-Identität wird über den gemeinsamen Identity-Dienst bereitgestellt. Normale TTS-Stimme, persönliche Voice-Clone-Stimme und KI-Gesang sind drei getrennte Dinge. Eine TTS-Stimme darf nicht als eigene Gesangsstimme ausgegeben werden.

### 10.4 Vertikale Abnahmetests

- Eine eigene deutsche Lyrics-Eingabe erzeugt einen hörbaren Song mit gewähltem Genre.
- Dasselbe Projekt kann mit englischen Lyrics erzeugt und wieder geöffnet werden.
- Kurmanji, Sorani, Badini, Hebräisch, Chinesisch, Japanisch und Latein werden separat mit Muttersprach-/Fachprüfung bewertet; nicht bestandene Sprachen bleiben als offen markiert.
- Instrumentalmodus, Solo-Vocal, Duett/Chor und eigene Aufnahme haben jeweils einen echten Daten-/Audioablauf oder sind klar als nicht verfügbar markiert.
- BPM/Key/Time/Dauer werden in der resultierenden Audiodatei bzw. Projektmetadaten geprüft.
- Repaint/Extract/Stem-Funktionen liefern tatsächliche Audiosegmente, nicht nur UI-Status.
- KI-Ergebnisse lassen sich als importierbare Tracks bearbeiten, exportieren und nach ZIP-Restore wieder öffnen.
- Fehler, Timeouts, Provider-Trennung und Ressourcen-Cleanup sind getestet.

**Aktueller Status:** DAW-Grundkern, Song-Composer und lokale ACE-Step-Bridge sind implementiert. Die KI-Songgenerierung ist auf dem Zielgerät erst verfügbar, wenn ACE-Step installiert, gestartet und ein DiT-Modell tatsächlich geladen ist. Eine echte Vocal-Engine und verifizierte Gesangsqualität sind weiterhin offen. Dieser Abschnitt bleibt Soll-/Abnahmespezifikation, keine Qualitätsfreigabe für nicht gehörte Outputs.


---

## Integrationscheckpoint 17.12.2026 – Song Studio, Chat Pro und Emoji Pro Max

**Historischer Arbeitszweig (17.12.2026):** \`feat/haldo-chat-emoji-pro-max-20261217\`. Der Song-Composer wurde später zusammen mit der bestehenden nativen DAW weitergeführt und über PR #378 am 25.12.2026 nach `main` übernommen. Die native DAW bleibt der einzige kanonische Musikstudio-Einstieg.

### Musikstudio – neu sichtbarer Song-Composer

Die vorhandene Musikstudio-App bekommt einen zusätzlichen Tab „Song erstellen“. Der Formularentwurf wird im vorhandenen Projekt gespeichert und umfasst:
- Songidee und bearbeitbaren Liedtext;
- Sprache (u. a. Deutsch, Englisch, Kurmancî, Soranî, Badînî, Goranî/Hawramî, Hebräisch und Arabisch);
- Genre, Stimmung, Gesangsform (weiblich/männlich, Duett, Chor, instrumental), Dauer und Instrumentauswahl;
- lokale HalDo-Porträtansicht als Künstlerdarstellung.

Der UI-Bereich ruft nur einen bewusst verbundenen \`window.HalDoServices.music\`-Adapter auf. Der Vertrag lautet \`generateLyrics(payload)\` und \`generateSong(payload)\`. Das Audio-Ergebnis muss als Blob oder same-origin URL zurückkommen; danach durchläuft es die vorhandene Audio-Decodierung, IndexedDB-Speicherung und Arrangement-Clip-Pipeline. Die bereits bestehenden Größen-/Dauergrenzen bleiben in Kraft.

**Einordnung des historischen Stands:** Zum damaligen Dokumentationszeitpunkt war noch kein Provideradapter angebunden. Inzwischen sind ACE-Step-1.5-Provideradapter und Loopback-Bridge über PR #378 in `main` integriert. Weiterhin nicht behaupten: Der Code allein bedeutet nicht, dass ACE-Step auf dem Nutzerrechner installiert oder gestartet ist. Deterministische Tests beweisen den Schnittstellenvertrag, nicht echte Modellgenerierung, Gesang oder Sprachqualität.

### Chat Pro und Emoji Pro Max

- Chat Pro: getrennte Unterhaltungsleiste, aktive Unterhaltung, Datenschutz-/Kontextleiste, mehrere Gespräche gleichzeitig in separaten HalDo-Fenstern, Suchfeld, Antworten/Reaktionen, Gesprächsexport und Sticker-Übergabe.
- Emoji Pro Max: mehrere Handlungen in einer natürlichen Textbeschreibung, Gedankenblase, zwei Figuren, HalDo-Identitäten, ausgewählte Originalporträts, Speichern sowie portable SVG-/PNG-Sticker.
- Chat-Nachrichten bleiben lokal, solange kein vertrauenswürdiger \`HalDoServices.chat\`-Serveradapter verbunden ist. „Lokal“ wird nicht als zugestellt angezeigt.
- Persönliche Fotos bleiben im Browser und werden für portable Sticker beim Export eingebettet. Eine Bild-KI wird nur bei explizit verbundenem Dienst angesprochen.

### Release-Gates

Die Abnahme läuft gegen die echte Shell und bestehende native Medien-/Erlebnisregressionen. Keine Übernahme nach \`main\`, solange JavaScript-Syntax, Desktop-/Tablet-/Phone-Layouts, Chat-Mehrfenster, Stickerfoto-Export, Audio-Decode/IndexedDB und die bestehenden WAV-/MIDI-/ZIP-/Mikrofonabläufe nicht erfolgreich geprüft sind.

### Nachtrag – lokale Songskizze und WAV-Abnahme

- Der Song-Composer enthält nun einen ausdrücklich lokalen Button „Instrumental-Entwurf lokal bauen“.
- Aus Songidee/Lyrics entstehen die vier editierbaren Abschnitte Intro, Strophe, Refrain und Bridge; jeder Abschnitt enthält echte Piano-Roll-Noten und passende Drum-/Synth-Patterns.
- Die acht Takte werden in der vorhandenen Arrangementstruktur angeordnet und lassen sich über die bestehende Web-Audio-Engine wiedergeben und als WAV/MIDI exportieren.
- Vorhandene Patterns und importierte Medien bleiben im Projekt erhalten. Bei bereits vorhandenen Inhalten fragt der Composer vor dem Ersetzen der aktiven Acht-Takt-Anordnung nach.
- Die lokale Skizze ist keine KI-Generierung und kein KI-Gesang. Original-Samples für Tembûr, Daf und Duduk sind noch nicht Teil des lokalen Instrumentsystems.

**App-Menü-Integration (Arbeitsstand 24.12.2026; mit PR #378 am 25.12.2026 nach `main` übernommen):**

- Der Arbeitsbereich „Master & Export“ stellt nun sowohl den WAV-Mixdown als auch den Standard-MIDI-Export sichtbar bereit. Der MIDI-Button bleibt zusätzlich im Piano Roll erreichbar. Beide Ansichten binden denselben vorhandenen `exportMidi()`-Exporter; die Regression öffnet den Bereich über das gemeinsame A–Z-Menü und prüft `MThd`/`MTrk` der heruntergeladenen Datei. Der gemeinsame ☰-Eintrag des Musikfensters bietet den lokalen Instrumental-Entwurf, Wiedergabe/Stop, Audio-/Projektimport, JSON-/ZIP-/WAV-/MIDI-Export sowie die KI-Buttons mit ihrem tatsächlichen Verfügbarkeitsstatus. Der Menüeintrag „Instrumental-Entwurf lokal bauen“ führt denselben vorhandenen DAW-Button aus; es wird kein zweiter Composer implementiert. Ohne HalDoServices.music.generateLyrics bzw. generateSong bleiben KI-Lyrics und KI-Audio deaktiviert.
- Die Native-Media-Chromium-Suite prüft nun Songparameter, vier Pattern, acht Arrangement-Takte und einen nichtleeren PCM-WAV-Export aus der lokalen Skizze. Der Testadapter für KI-Lyrics-/Audio ist eine deterministische Schnittstellen-Fixture und kein produktiver Provider.



### Nachtrag – textabhängige lokale Melodie-Regressionsprüfung – 17.12.2026

- Der lokale Song-Composer verwendet nun nachweisbar den tatsächlich eingegebenen Liedtext (oder ersatzweise die Songidee), Genre und Stimmung als Eingaben für die deterministische Piano-Roll-Skizze.
- Die Native-Media-Chromium-Suite setzt zwei unterschiedliche Liedtexte bei gleicher Songidee, vergleicht die vier erzeugten Piano-Roll-Patterns und verlangt, dass die Notenfolgen sich unterscheiden.
- Beim Ersetzen einer vorhandenen Acht-Takt-Anordnung muss die App ausdrücklich nachfragen; die zuvor vorhandenen vier Song-Patterns bleiben als bearbeitbare Projekt-Patterns erhalten.
- Der Nachweis betrifft eine lokale, regelbasierte Instrumental-/Melodieskizze, keine KI-Generierung, keinen realistischen Gesang und keine automatische Sprach-/Aussprache- oder Silbenanalyse. Der produktive KI-Lyrics-/Audio-Provider bleibt getrennt und nicht angeschlossen.
- Der neue Test ist in `scripts/test-native-media-studios.mjs` ergänzt; CI-Abnahme auf dem neuen Commit steht noch aus.


### CI-Nachweis – textabhängige lokale Melodie-Regressionsprüfung – 17.12.2026

- Der Test in `scripts/test-native-media-studios.mjs` wurde auf Commit `9f968e95e2a52b7632fd4a1284be0a7a6696eecf` erfolgreich ausgeführt: Der Media-Workflow bestand 23/23 Schritte, die aktive Media-Studio-Chromium-Suite 26/26 Checks; der neue Textabhängigkeitsfall meldete seinen eigenen PASS-Block.
- Run: https://github.com/haldoaios-Official/HalDo/actions/runs/50030428230.
- Der Nachweis bleibt eine lokale, regelbasierte Instrumental-/Melodieskizze; KI-Gesang, echte Vocals und ein produktiver Text-to-Music-Provider sind damit nicht nachgewiesen.

## 11. Implementierungsstand 23.12.2026 – Künstlerprofil und Langform-Composer

**Status:** Auf `main` übernommen durch [PR #354](https://github.com/haldoaios-Official/HalDo/pull/354), Merge-Commit `4dc7a319e4564b9cff97adae55fff5d8abb52682`.

Der vorhandene Musikstudio-Code wurde erweitert, nicht durch eine zweite Musik-App ersetzt:

- Projektbezogenes Künstlerprofil: Name, Slogan, Biografie, Avatar-Rolle und ein ausgewähltes persönliches Porträt aus der vorhandenen `PersonalPhotoLibrary`.
- Die Künstlerdaten werden im bestehenden `music_studio_pro_v1`-Projekt gespeichert. Der Profilbereich zeigt einen Speicherfehler an, statt eine fehlgeschlagene Speicherung als Erfolg auszugeben.
- Benannte Produktionsprofile: Êzîdî/Kurdish Fusion, Pop/Vocal, Cinematic und Electronic; ein eigenes Profil kann gespeichert und wieder angewendet werden.
- Zusätzliche Songwünsche für Entstehungsweg, Stil/Region, Gesangsbesetzung, Stimmlage, Klangfarbe, Gesangstechnik, Songabschnitt, Songstruktur, Tonart, Taktart und Instrumente.
- Songziel und Audio-Asset-Dauer: 30 bis 600 Sekunden je Asset. Die Dateiobergrenze bleibt 20 MiB.
- Audio-Clips können vollständig über die acht Pattern-Takte hinaus abgespielt werden. Der ursprüngliche Audio-Asset kann separat heruntergeladen werden.
- ZIP-Projekttransfer prüft die Langform-Dauer und die Binärdatei; der Medienworkflow testet einen real dekodierten 185-Sekunden-WAV-Import und die Wiederherstellung des ZIP-Projekts in einem frischen Browser.
- Persönliche Künstleransicht und gemeinsamer HalDo-Living-Avatar bleiben in der zentralen Foto-/Avatar-Architektur; es entsteht keine app-eigene Avatar-Engine.

### Nachgewiesene Grenzen

- Der lokale Instrumentalentwurf ist weiterhin eine editierbare Acht-Takt-Skizze und erzeugt keine KI-Singstimme.
- Ohne einen sicher verbundenen Musikprovider bleiben KI-Lyrics- und KI-Audio-Aufrufe gesperrt. Auswahlfelder für Sprache, Stimme, Stil und Instrumente beschreiben Produktionswünsche, aber garantieren keine entsprechende Audioausgabe.
- Der browserbasierte WAV-Mixdown rendert bis zu 10 Minuten in 12-Sekunden-Segmenten mit 3,5 Sekunden Vorlauf. Die Pattern-/Arrangement-Timeline unterstützt bis zu 600 Takte, wird in 32-Takt-Seiten angezeigt und begrenzt die Länge tempoabhängig auf 10 Minuten. Längere Audio-Clips zählen zur selben Zeitgrenze. Stems, echte KI-Vocals und eine professionelle Langform-DAW sind weiterhin eigene Ausbaustufen.
- Der 185-Sekunden-Test belegt Audio-Decodierung, lokale Speicherung, ZIP-Übertragung und Wiederherstellung – nicht die Qualität oder Existenz eines KI-Musikproviders.

## 12. A–Z-Produkt-Roadmap und verbindliche Freigabekriterien

Die folgenden Punkte sind Produktziele. Eine Metadatenauswahl gilt nicht als abgeschlossene Funktion, solange das Studio keine echte, prüfbare Ausgabe und einen wiederherstellbaren Projektzustand liefert.

#### 1. Songstart und Generierungswege

- Beschreibung zu Song; eigener Text zu Song; Instrumental zuerst; Gesang zuerst; Summen/Humming als Melodievorlage; einzelne Instrumentenspur als Ausgangspunkt; MIDI/Noten als Ausgangspunkt.
- Vorhandenen Song weiterentwickeln; nur Intro, Strophe, Pre-Chorus, Refrain, Bridge, Solo, Break oder Outro neu erzeugen; Stilvarianten vergleichen; Karaoke/Begleitversion; Song gezielt verlängern oder kürzen.
- Songteile, vorhandene Takes und Nutzertext müssen erhalten bleiben, sofern der Nutzer sie nicht ausdrücklich ersetzt. Vor destruktiven Ersetzungen immer Vorschau/Bestätigung und Undo-/Versionspfad bereitstellen.

#### 2. Gesang und Stimmen

- Instrumental; weibliche oder männliche Lead-Stimme; gemischte, gleichgeschlechtliche Duette; Gruppen; Frauen-, Männer- und gemischter Chor; Lead plus Background; Call-and-response; wechselnde Hauptstimmen; mehrstimmige Harmonien.
- Geschlecht/Rollen, Stimmlage, Umfang, Klangfarbe, Ausdruck, Gesangstechnik, Stimmenanzahl, Rollenverteilung, Lautstärke, Timing und Stereoposition getrennt modellieren.
- Rap, Sprechgesang, Rezitation, Summen, Jodeln, Rufgesang und traditionelle Verzierungen als separate Darstellungswünsche anbieten.
- Kein Provider darf eine UI-Auswahl als garantierte Stimme ausgeben. Jede Kombination wird mit realen Hörproben und Sprach-/Gesangsprüfungen einzeln freigegeben.

#### 3. Eigene Stimme, Aufnahme und Berechtigungen

- Mikrofonaufnahme ist vorhanden; offen sind Mehrfach-Takes, Vergleich, Comping, Punch-in/out, Timing-/Pitch-Korrektur, Rauschminderung, Atembearbeitung und sichere Stimmprofilverwaltung.
- Voice-Vorlagen nur nach konkreter Einwilligung und Identitäts-/Rechteprüfung. Herkunft, Nutzungszweck, Modell-/Providerbindung, Widerruf, Deaktivierung und Löschung nachvollziehbar speichern.
- Eigene Stimme, generische KI-Stimme, TTS und Voice-Clone klar voneinander unterscheiden. Fremde reale Stimmen und Künstlerstimmen nicht ohne passende Erlaubnis nachbilden.

#### 4. Lyrics und Songwriting

- Songtexte schreiben, überarbeiten, kürzen, verlängern, übersetzen und auf Bedeutung, Reim, Silben, Betonung und Aussprache abstimmen.
- Intro, Verse/Strophe, Pre-Chorus, Hook, Chorus/Refrain, Bridge, Solo, Break und Outro als editierbare Songmarker führen.
- Mehrsprachige Zeilen, Dialekte, Aussprachehilfen, Alternativzeilen und Varianten vergleichen. Nutzereigene Lyrics nicht ohne Bestätigung überschreiben.

#### 5. Musikalische Parameter und Struktur

- BPM, Tempoverlauf, Taktart, Tonart, Skala, Groove, Swing/Shuffle, Quantisierung, menschliches Timing, Dynamik und Abschnittslängen steuerbar machen.
- Akkorde, Melodie, Gegenmelodie, Bass, Drum-/Percussion-Groove und Übergänge als getrennte musikalische Ebenen bearbeiten.
- Regionale Modi, Skalen, Intonation, Verzierungen und ungerade/wechselnde Takte nicht auf westliche Standardtonleitern reduzieren.

#### 6. Genre-, Regional- und Kulturatlas

- Türkische/Anatolische Formen: Türküler, Arabesk, Halay, Zeybek, Horon, Bar, Karşılama, Uzun Hava, Kırık Hava, Bozlak, Hoyrat, Gurbet Havası, ağıt, ninni, deyiş, semah, Çiftetelli, Oyun Havası, Teke Zortlatması, Makam, Fasıl, Taksim, Peşrev und regionale Varianten.
- Kurdische Musik: regionale Volks-/Tanz-/Hochzeitsmusik, Dengbêj, Kilam, Stran, Govend; Kurmancî, Soranî und weitere Dialekte getrennt prüfen.
- Êzîdî-Musik: weltliche und gemeinschaftliche Musik separat von sakralem Repertoire halten. Qewl und Beyt sind geschützte sakrale Formen und benötigen kulturelle Prüfung sowie angemessene Zustimmung; keine automatische Generierung sakraler Inhalte aus beliebigen Prompts.
- Arabische Regionen: Maqam/Maqamat, Tarab, Muwashshah, Qudud Halabiya, Mawwal, Shaabi, Baladi, Dabke, Zajal, Iraqi Maqam, Khaleeji, Malouf, Raï, Chaabi, Gnawa sowie regionale Pop-/Rap-/Elektronikformen.
- Weitere Atlasfamilien: Persisch/Kaukasus/Mugham; Südasien (Hindustani, Carnatic, Ghazal, Qawwali, Bhangra); Ost-/Südostasien (Gagaku, Min'yō, Pansori, Gugak, K-Pop, Gamelan, Dangdut); Balkan (Sevdalinka, Kolo, Čoček, Iso-Polyphonie); Europa (Flamenco, Fado, Folk); Afrika (Highlife, Mbalax, Soukous, Amapiano); Lateinamerika/Karibik (Salsa, Son Cubano, Cumbia, Samba, Tango, Mariachi, Reggae, Dancehall, Calypso, Soca, Kompa).
- Katalogfilter nach Region, lokaler Tradition, Epoche, Rhythmus, Sprache, Instrumenten, Gesang, Stimmung und Verwendungszweck. Gemeinschaften und Fachleute müssen Inhalte ergänzen und prüfen können. Ein Name im Katalog ist noch kein authentischer Klang.

#### 7. Instrumente, Samples und Beats

- Akustische, elektrische und elektronische Instrumente; Orchester, Keyboards, Gitarre/Bass, Drums, Percussion, Sampler, Synthesizer, Drumcomputer und Sounddesign.
- Regionale Instrumente wie Tembûr, Saz/Bağlama, Daf, Bilûr, Kaval, Zurna, Oud, Kanun, Ney, Darbuka, Tabla, Erhu, Koto, Kora und Gamelan als eigene Instrument-/Sampleprofile verwalten.
- Quellen, Lizenz, Region, Originalaufnahme, Sample-Rate und Nutzungsrechte pro Asset dokumentieren; Einzelinstrumente austauschen und Stems/Spuren separat neu erzeugen können.

#### 8. Professionelle DAW-Bearbeitung

- Langform-Mehrspur-Timeline ohne starres Acht-Takt-Limit; Audio-, MIDI-, Vocal-, Gruppen-, Bus-, Instrument- und Effektspuren mit Markern, Loops, Snap und Tempo-/Taktwechseln.
- Waveform/Spektrum; Schneiden, Splitten, Fade, Trim, Verschieben, Loopen und nichtdestruktive Bearbeitung; MIDI-Import, Controller, Velocity und Automation.
- Monitoring, Latenz, Ein-/Ausgabegeräte, externe MIDI-Geräte, Metronom, Count-in, Mehrfach-Takes, Comping, Undo/Redo, Autosave, Crash-Recovery und Projektversionen.

#### 9. Mixing, Mastering und Export

- Mixer mit Kanälen, Gruppen, Sends, EQ, Kompressor, Gate, Limiter, Reverb, Delay, Chorus, Flanger, Saturation, Filter, Automation, Metering und Master-Bus.
- Vergleichbare Mix-/Master-Versionen; Export von Song, Instrumental, Vocal-/Karaoke-Version, Stems und MIDI; Format, Samplerate, Bittiefe, Stereo/Mono und Dateiname.
- KI-Mix-/Mastering-Vorschläge dürfen nur Vorschläge sein und müssen manuell änderbar bleiben.

#### 10. Geräte, Rechte und Nutzeroberfläche

- Ohne Studio-Hardware nutzbar; Mikrofon, Audiointerface, Kopfhörer, Monitore und MIDI-Controller erweitern die Möglichkeiten, dürfen aber kein Zwang sein.
- Samples, Modellgewichte, Voice-Vorlagen, Lyrics, Beiträge und KI-Bearbeitung mit Herkunft, Einwilligung und Rechtehinweisen versehen.
- Einsteiger-/Profi-Ansicht, mehrsprachige Oberfläche, RTL-Schrift, Katalogsuche, Vorhören, Projektordner, Versionsvergleich, Notizen, Teilen, Kommentare, Tastatur- und Barrierefreiheit.

### Freigabe-Checkliste

- Ein kompletter Song aus Beschreibung und einer aus eigenem Text lässt sich als echtes, hörbares Audio generieren.
- Instrumental, Voice-first, eigene Mikrofonaufnahme und mindestens ein Importweg (MIDI/Audio) funktionieren auf echten Geräten oder bleiben sichtbar als offen gekennzeichnet.
- 5- und 10-Minuten-Audio kann importiert, lokal gespeichert, im Arrangement vollständig abgespielt, als Original exportiert und über ZIP wiederhergestellt werden.
- Ein Abschnitt kann unabhängig neu generiert werden, ohne unbeteiligte Spuren/Abschnitte zu überschreiben.
- Stimmen-, Sprach- und regionale Ausgaben werden durch echte Audioproben und menschliche Prüfer bewertet; keine bloßen Metadatenfreigaben.
- Datenschutz, Einwilligung, Provider-Sicherheit, Fehler, Abbruch, Timeout, Offlinezustand und Ressourcen-Cleanup bestehen positive und negative Tests.

## 13. Gemeinsame Live Production World

Musik- und Videostudio verwenden dieselbe Status- und Crew-Architektur. Der kanonische Dienst, die Rollen, Ereignisgrenzen und nächste Ausbauphasen sind im [gemeinsamen Live-Production-Masterplan](HALDO_LIVE_PRODUCTION_WORLD_MASTERPLAN.md) beschrieben. Es gibt keine zweite Live-World- oder Avatar-Engine.

## 14. Künstleridentität und Foto-Avatar

Das Musikstudio speichert die Künstleridentität im Projekt und verwendet die gemeinsame Foto-Bibliothek für die Bildauswahl. Der Künstlerprofil-Button öffnet die zentrale `H.LivingAvatar`-Engine mit der gewählten Rolle und dem ausgewählten Foto. Das Foto selbst wird dadurch nicht zu einem geriggten 3D-Kopf; Gesichts-Morphs, phonemgenaue Lippen-Synchronisation und ein personalisiertes 3D-Modell sind noch nicht nachgewiesen.

## Nachtrag – Kulturübergreifender A–Z-Katalog im Song Composer – 24.12.2026

**Implementierungszweig:** `feat/music-cultural-instrument-genre-catalog-20261224`

Der Katalog aus den Regionen Êzîdî/Mesopotamien, kurdische Regionen, Anatolien/Türkei, Balkan, Arabische Welt, Iran, Afrika, Südasien, Ostasien, Europa und Lateinamerika ist kein separater Informationsbildschirm: Er wird in den bestehenden Song-Composer eingebunden.

- `music-cultural-catalog.js` ist die gemeinsame Datenquelle für Instrumente, Genreprofile, regionale Formen, Kulturen und Regionen.
- Instrumente sind alphabetisch sortiert und durchsuchbar; ein Regionsfilter schränkt die Auswahl ein, ohne die restlichen Optionen aus dem Projekt zu entfernen.
- Genre- und Formauswahl werden aus dem Katalog gerendert. Die Form-Auswahl kennzeichnet Tanzformen, Sängerrollen, Liedformen, Modalsysteme und Ensembletraditionen ausdrücklich.
- Der bestehende Songentwurf speichert weiter stabile Instrument-IDs. Historische Auswahl-IDs aus bestehenden Profilen bleiben als kompatible Einträge vorhanden.
- Der Provider-Payload erhält `musicCatalogVersion`, `instrumentProfiles`, `musicGenreProfile` und `regionalFormProfile`, ohne die vorhandene Projekt-/Audio-Importstrecke zu ersetzen.
- Qewl/Qawl, Beyt und weitere kulturell geschützte Formen werden gekennzeichnet. Bei Auswahl einer geschützten Form muss die Person vor lokaler Skizze oder Provideraufruf die bewusste Nutzung für genau diese Form bestätigen; diese technische Schutzabfrage ist keine religiöse oder gemeinschaftliche Freigabe.
- Unklare Namen wie Cevara, Czele, Čampara und Şimşal werden mit `needs-community-review` gekennzeichnet und nicht als verifizierte Instrumente ausgegeben.

**Verfügbarkeitsgrenze:** Ein Eintrag im Katalog installiert kein Sample. Die bestehende lokale DAW verwendet weiterhin geprüfte generische Synth-/Drum-Spuren. Traditionelle Originalklänge werden erst als verfügbar gewertet, wenn Sampledaten, ein authentisches Syntheseinstrument oder ein getesteter Provider tatsächlich angeschlossen sind. Der ACE-Step-1.5-Provideradapter und die lokale Loopback-Bridge sind inzwischen integriert. Damit ist der Produktionspfad im Code vorhanden, aber keine lokale Generierung auf dem Zielgerät automatisch bestätigt; dafür muss dort ein reales Modell geladen und eine echte Audiodatei erzeugt und geprüft werden.

**Prüfplan vor Freigabe:** Syntax beider Musikmodule, genau einmalige Einbindung in der Haupt-Shell, vollständige Instrument-IDs und zugängliche Controls, Such-/Regionsfilter, Genre-/Formauswahl, Persistenz in Songentwurf und ZIP-Projekt, geschützte Form ohne/mit ausdrücklicher Bestätigung, vollständige Provider-Metadaten und bestehende 43+ Media-Studio-Browserregression.

Der lokale Entwurfsalgorithmus berücksichtigt inzwischen auch Genres und regionale Formen für unterschiedliche generische Step-Sequencer-Profile. Der Chromium-Test prüft die konkreten Rhythmusmuster für Halay und Afrobeat. Das ist eine sicht- und messbare lokale Wirkung der Auswahl, aber ausdrücklich keine authentische Reproduktion traditioneller Rhythmen oder Instrumentklänge.

**Duduk/Qernête-Trennung:** Die drei Typen sind getrennt auswählbar: armenischer Duduk (Doppelrohrblatt-Kurzoboe), Balkan-Duduk/Duduče (Block-/Schnabelflöte) und kurdisches Qernête (eigenständiger Doppelrohrblatt-Eintrag mit Prüfhinweis).

## Lokale Instrumentfamilien-Klangprofile

Die Instrumentauswahl steuert jetzt auch die generischen Web-Audio-Stimmen des vorhandenen Sequencers: Tembûr/Laute/Zither → pluck-artige Synth-Hüllkurve, Duduk/Qernête/Flöten → weiche Bläser-Synth-Stimme mit dezenter Vibrato-Modulation, Erhu/Gadulka/Kemençe → langsamere gestrichene Synth-Stimme und Klavier/Tasten → eigene kurze Tasten-Hüllkurve. Dieselbe Auswahl wirkt bei Echtzeit-Wiedergabe und WAV-Mixdown.

**Grenze:** Diese Profile sind algorithmische Synthese-Näherungen. Sie liefern keine authentischen Aufnahmen, Samples oder kulturell verifizierten Performances der genannten Instrumente. Auch ausgewählte Percussion-Typen steuern inzwischen unterschiedliche generische Drum-Parameter (Kick-Frequenz/Decay, Noise-Länge und Filter). Das bleibt eine synthetische Annäherung, kein authentischer Klang von Daf, Tabla, Darbuka oder Davul.

## MIDI-Instrumentangaben

Der MIDI-Export schreibt jetzt GM-Program-Changes entsprechend dem aktiven Instrumentfamilien-Profil, UTF-8-Tracknamen und Textmetadaten mit der ausgewählten Instrumentbezeichnung. Daff/Frame Drum, Tabla, Darbuka und Großtrommel bekommen unterschiedliche Percussion-Map-Noten. Alle GM-Patch-Zuordnungen sind ausdrücklich Annäherungen für externe DAWs und ersetzen keine authentischen Instrument-Samples.


## Opt-in-Nachweis einer echten lokalen KI-Audioausgabe – 27.12.2026

`scripts/check-haldo-music-ai-generation.mjs` stellt einen lokalen Ende-zu-Ende-Smoke-Test bereit. Der Standardlauf prüft nur Bridge und geladenes DiT-Modell und sendet keinen Songauftrag. Erst `--confirm-generation` löst ausdrücklich einen einzelnen 30-Sekunden-Instrumentalauftrag aus (Dauer konfigurierbar von 30 bis 600 Sekunden). Der Test spricht ausschließlich die Loopback-Bridge, verwendet den vorhandenen ACE-Step-Adapter und decodiert die vollständige MP3-Antwort vor dem Speichern zwingend mit FFmpeg; FFprobe prüft ergänzend die tatsächliche Dauer. Die dekodierte Dauer wird sowohl mit der Providerangabe als auch mit der ursprünglich angeforderten Songlänge abgeglichen (10-%-Toleranz, mindestens 2 Sekunden). Der Erfolgsbericht nennt angeforderte und dekodierte Dauer getrennt. Die lokale Generierungsregression umfasst aktuell 29 Szenarien. Neben den Audio- und Provider-Fehlergrößenlimits prüfen vier zusätzliche Fälle, dass Antworten mit ungültigem MIME-, Origin-, Provider- oder Dauer-Header sofort abgebrochen werden, ohne den Response-Body zu lesen oder unbeschränkt zu puffern. Ohne FFmpeg/FFprobe oder bei Decoder-/Dauerfehlern wird keine Ausgabedatei geschrieben.

Der gemeinsam verwendete `worker/providers/ace-step.js`-Adapter begrenzt die JSON-Metadaten von `/release_task` und `/query_result` ebenfalls auf **512 KiB**. Der Größencheck wertet zuerst `Content-Length` aus und zählt anschließend die tatsächlichen Stream-Bytes. Nicht-streambare, übergroße, nicht erfolgreiche HTTP- und ungültige MIME-Antworten werden abgebrochen, ohne `response.json()` aufzurufen. Abort-/Timeout-Signale während des Stream-Lesens bleiben als Abbruch erhalten. Dieser Providerkern wird von lokaler Bridge und Cloudflare-Worker gemeinsam genutzt; seine Regression umfasst jetzt **9/9 Vertragsgruppen**. Der optionale lokale 5Hz-Language-Model-Start (`POST /v1/init`) nutzt dieselbe 512-KiB-Grenze für die ACE-Step-Metadatenantwort. Ungültiger MIME-Typ, fehlerhaftes JSON, HTTP-Fehler und deklarierte oder tatsächlich gestreamte Übergrößen werden vor einer Erfolgsbestätigung abgewiesen; erst danach bestätigt ein separater Healthcheck das geladene Modell.

Der CI-Test verwendet ausschließlich einen lokalen Mock-Bridge-Server und beweist nur die Sicherheit und das Verhalten des Diagnosewerkzeugs. Eine tatsächliche Modellgenerierung bleibt bis zum erfolgreichen Lauf auf dem Nutzergerät offen. Ein erfolgreicher Instrumental-Smoke-Test ist noch keine Abnahme von KI-Gesang, Sprache/Dialekt, authentischen regionalen Instrumenten, Mehrspur-Stems oder menschlicher Hörqualität.


## Nachtrag – Kostenfreier ACE-Step-Weg mit 0 € – 30.12.2026

**Ziel:** Einen echten Song mit ACE-Step 1.5 erstellen und danach im bestehenden HalDo Musik Studio weiterbearbeiten, ohne lokale Modellgewichte, gemietete GPU, API-Credits oder ein kostenpflichtiges Abo.

### Offizieller kostenloser Browserweg

ACE Music stellt **ACE-Step v1.5 XL** in seiner Browseroberfläche auch im Free-Tarif bereit. Laut offizieller Produkt- und Hilfeseite benötigt die Generierung mit genau diesem Modell keine Generierung-Credits; unterstützte MP3-Downloads sind im Free-Tarif verfügbar.

1. Bei [ACE Music](https://acemusic.ai/ace-step/) anmelden und bei einer Tarifauswahl ausdrücklich den Free-Tarif wählen. Die einmalige Begrüßung abschließen, aber keine kostenpflichtige Funktion starten.
2. In „Create“ den Modellwähler öffnen und ausdrücklich **ACE-Step v1.5 XL** auswählen. Die Auswahl nach dem Eintragen der Eingaben erneut kontrollieren.
3. Für den kostenlosen Grundweg nur eine neue Songidee oder eigene Lyrics mit einem Stiltext verwenden. Keine Melodie-/Notenreferenz, kein Video und keine kostenpflichtige Zusatzfunktion anhängen.
4. Vor „Generate“ sowohl den Modellnamen als auch die angezeigte Kostenangabe prüfen. Nur fortfahren, wenn ACE-Step v1.5 XL ausgewählt ist und die Generierung mit **0 Credits** angezeigt wird. Bei einer anderen Modellwahl, einem positiven Creditpreis oder einer Upgrade-/Zahlungsaufforderung abbrechen.
5. Das fertige Ergebnis in der Bibliothek öffnen und als **MP3** herunterladen. Laut ACE Music ist dieser Download für ACE-Step im Free-Tarif verfügbar.
6. Die heruntergeladene MP3-Datei lokal in HalDo Musik Studio importieren. Arrangement, Wiedergabe, Projekt-Speicherung und ZIP-Projektsicherung bleiben auf der vorhandenen HalDo-Strecke.

### Strikte Trennung von Browser-Free-Tarif und Entwickler-API

- Die [ACE Music API](https://acemusic.ai/music-api/) wird offiziell als **Pay-as-you-go** beschrieben. API-Anfragen verbrauchen aufgeladenes API-Guthaben. Deshalb wird unter dem 0-€-Kostenlimit weder ein API-Schlüssel erstellt noch diese API in HalDo konfiguriert oder aufgerufen.
- Die kostenlose Browsergenerierung ist nicht gleichbedeutend mit einer kostenlosen Entwickler-API. Ein API-Key, ein Credit-Top-up oder eine kostenpflichtige API-Anfrage ist kein zulässiger Ersatz.
- Die separate Hugging-Face-ZeroGPU-Space-Demo verwendet ein kontogebundenes GPU-Zeitkontingent. Sie wird für diesen 0-€-Arbeitsweg nicht als HalDo-Provider aktiviert.
- Es wird kein privater Browser-Endpunkt nachgebaut und kein Nutzer-Login-Token aus dem Browser abgegriffen. Bis ein offiziell dokumentierter und ausdrücklich kostenloser Integrationsweg verfügbar ist, bleibt der Übergang manuell: Browser-Erzeugung → MP3-Download → lokaler HalDo-Import.

### Abnahme- und Kostenregel

**Kostenlimit: 0 €.** Keine gemietete GPU, kein API-Guthaben, kein Upgrade, kein kostenpflichtiger Anbieter und keine automatische Ausweichroute. Bei unklarer Modellwahl oder nicht eindeutig angezeigten 0 Credits wird nicht generiert. Die Browsergenerierung ist ein externer kostenloser Übergangsweg und kein Nachweis einer nativen ACE-Step-Generierung innerhalb von HalDo.

Quellen: [ACE-Step 1.5 online](https://acemusic.ai/ace-step/), [ACE Music – kostenlos generieren und MP3 herunterladen](https://acemusic.ai/help/articles/make-songs-for-free/), [ACE Music API – Abrechnungsmodell](https://acemusic.ai/music-api/), [ACE Music – Nutzungsbedingungen](https://acemusic.ai/terms/).

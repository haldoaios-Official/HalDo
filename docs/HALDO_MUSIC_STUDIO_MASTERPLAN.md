# HalDo Musik Studio Pro Max Professional – vollständiger DAW- und KI-Musik-Masterplan

**Produkt-ID:** \`music-studio\`  
**Codepfad:** \`HalDo/apps/music-studio-pro/\`  
**Haupt-Shell:** \`index.html\`  
**Stand:** 17.12.2026  
**Status:** Browser-DAW-Grundlage mit 8 Synth-/Drum-Spuren, Piano Roll, 8-Takt-Arrangement, Mixer, Audioimport und geprüfter Projektportabilität. Keine vollständige professionelle DAW und keine angeschlossene KI-Musikgenerierungs-Engine.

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

### Nachweislich noch nicht im aktiven Musikstudio-Code

Die aktive Datei enthält derzeit keine \`getUserMedia\`-/\`MediaRecorder\`-Mikrofonaufnahme und keine \`navigator.requestMIDIAccess\`-Hardware-MIDI-Anbindung. Ein MIDI-Import wurde nicht gefunden; es gibt einen MIDI-Export. Die acht Instrumentenspuren erzeugen mit Web-Audio-Oszillatoren/Noise grundlegende Klänge; es existiert keine umfassende gesampelte Instrumentenbibliothek. Die Stimme-/Vocal-Spur ist ein Synth-Track, keine echte oder KI-generierte Gesangsstimme. Ein Musikgenerierungs-Provider/Modell wird vom aktiven Modul nicht aufgerufen.

Daher ist die aktuelle App noch kein vollständiges Song-/Vocal-/AI-Produktionstudio. Die Grundlage darf weiterverwendet werden, aber fehlende Funktionen müssen wirklich implementiert werden.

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

**ACE-Step 1.5** ist am 04.12.2026 als Open-Source-Kandidat recherchiert:
- Hugging Face Model Card nennt MIT-Lizenz, Text-to-Music, 50+ Sprachen und Funktionen wie Cover/Remix/Repaint/Vocal-to-BGM.
- Die Hugging Face Diffusers-Dokumentation beschreibt 48-kHz-Stereo-Generierung, variable Längen von 10 Sekunden bis 10 Minuten und Lyrics-Unterstützung. Genannte Sprachbeispiele umfassen Englisch, Chinesisch, Japanisch, Koreanisch, Französisch, Deutsch, Spanisch, Italienisch, Portugiesisch und Russisch.
- Das Modell ist eine Backend-/GPU-Inferenzkomponente, kein Browser-JavaScript-Plugin. Es muss über einen separaten lokalen Dienst oder abgesicherten HalDo-Backend-Adapter betrieben werden; keine Modellgewichte in die öffentliche GitHub-Pages-Shell laden.
- Die Modelllizenz allein ersetzt keine Prüfung von Providerbetrieb, Trainingsdatenhinweisen, Ausgabe-/Nutzungsbedingungen, Urheberrecht, Voice-Consent und Datenschutz.

Quellen:
- Modellkarte und MIT-Lizenz: https://huggingface.co/ACE-Music/Ace-Step1.5
- Diffusers-Integration, Audioformat, Songlänge und Sprachliste: https://huggingface.co/docs/diffusers/api/pipelines/ace_step
- Originalprojekt: https://github.com/ace-step/ACE-Step-1.5

ACE-Step 1.5 ist ein **Kandidat**, kein bereits ausgewählter oder verbundener HalDo-Provider. Vor einer Entscheidung sind lokaler Inferenz-Build, Speicher-/GPU-Anforderungen, mehrere reale Musikproben, getrennte Gesangsspuren, Mehrsprachigkeit und Latenz/Kosten zu testen. Speziell Kurmanji, Sorani, Badini, Hebräisch und Latein müssen mit echten Lyrics geprüft werden; die allgemeine Angabe „50+ languages“ ersetzt keinen Sprachtest.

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

**Aktueller Abnahmestatus:** teilweise funktionsfähiger browserbasierter Produktionskern mit Audioimport und Projektportabilität. Professionelle DAW, KI-Songgenerierung, echte Gesangs-/Mikrofonaufnahme, MIDI-Import und breite Instrumentenbibliothek sind noch offen.


## 8. Vertiefte Prüfung ACE-Step 1.5 – 04.12.2026

Die offizielle Hugging Face Modellkarte bestätigt:
- \`License: MIT\`;
- \`Text-to-Audio\`/Text-to-Music und 50+ unterstützte Lyrics-Sprachen laut Modellprojekt;
- Modellkarte nennt kommerzielle Nutzung der generierten Musik und behauptet eine lokale Ausführung mit weniger als 4 GB VRAM (Modell-/Projektangabe, noch nicht von HalDo reproduziert);
- Die Modellkarte zeigt derzeit, dass das Modell bei Hugging Face Inference Providers **nicht deployed** ist. HalDo kann daher nicht einfach einen bereits verfügbaren HF-Inference-Provider aufrufen; es wäre ein eigener lokaler oder selbst gehosteter Inferenzdienst nötig.

Die offizielle Diffusers-Dokumentation konkretisiert:
- variable Länge 10 Sekunden bis 10 Minuten;
- 48-kHz Stereo-Audio;
- Lyrics-Parameter und \`vocal_language\`;
- Beispiele für Englisch, Chinesisch, Japanisch, Koreanisch, Französisch, Deutsch, Spanisch, Italienisch, Portugiesisch und Russisch;
- Aufgaben \`text2music\`, \`cover\`, \`repaint\`, \`extract\`, \`lego\` und \`complete\` (u. a. Vocals/Drums extrahieren, vorhandene Abschnitte neu generieren und zusätzliche Spuren vervollständigen);
- für Referenz-Audio wird Timbre-Conditioning dokumentiert. Das ist noch kein Nachweis eines präzisen, stabilen und consent-gerechten Klonens der persönlichen HalDo-Stimme.

Offizielle technische Quellen:
- Modellkarte: https://huggingface.co/ACE-Music/Ace-Step1.5
- Diffusers Pipeline: https://huggingface.co/docs/diffusers/api/pipelines/ace_step

**HalDo-Abnahmepunkt:** Vor der Providerentscheidung einen minimalen lokalen/selbst gehosteten Probelauf mit deutschem und englischem Text sowie Kurmanji, Sorani, Hebräisch und Latein durchführen; Lyrics-Aussprache, Gesang, Segmentierung, Vocal-/Drum-Extraktion, Dauer, Klang und Wiederholbarkeit dokumentieren. Eine allgemeine 50+-Sprachen-Angabe ist kein Dialekt-/Vocalnachweis.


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

ACE-Step 1.5 bleibt ein aussichtsreicher Kandidat für einen selbst gehosteten Musikgenerierungsdienst. Die aktuelle offizielle API dokumentiert Prompt, Lyrics, `vocal_language`, BPM, Key/Scale, Time Signature, Dauer und Aufgaben wie Text-to-Music, Cover, Repaint, Extract, Lego und Complete: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md

Die HalDo-Architektur soll einen neutralen `HalDo.MusicAIProvider`-Adapter nutzen, sodass ein lokaler ACE-Step-Dienst später gegen einen anderen geprüften Anbieter austauschbar ist. Kein API-Key im Browser oder öffentlichen Repository. Keine Modellgewichte in die GitHub-Pages-Shell. Vor Anschluss: genaue Modell-/Checkpoint-Lizenz, lokale Inferenz, GPU-/RAM-Bedarf, Kosten, Audioformat, Sicherheit und reale Ausgaben prüfen.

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

**Aktueller Status:** Der DAW-Grundkern ist vorhanden. KI-Songgenerierung und Vocal-Engine sind weiterhin nicht verbunden. Dieser Abschnitt ist Soll-/Abnahmespezifikation und keine Implementierungsfreigabe.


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

ACE-Step 1.5 bleibt ein aussichtsreicher Kandidat für einen selbst gehosteten Musikgenerierungsdienst. Die aktuelle offizielle API dokumentiert Prompt, Lyrics, `vocal_language`, BPM, Key/Scale, Time Signature, Dauer und Aufgaben wie Text-to-Music, Cover, Repaint, Extract, Lego und Complete: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md

Die HalDo-Architektur soll einen neutralen `HalDo.MusicAIProvider`-Adapter nutzen, sodass ein lokaler ACE-Step-Dienst später gegen einen anderen geprüften Anbieter austauschbar ist. Kein API-Key im Browser oder öffentlichen Repository. Keine Modellgewichte in die GitHub-Pages-Shell. Vor Anschluss: genaue Modell-/Checkpoint-Lizenz, lokale Inferenz, GPU-/RAM-Bedarf, Kosten, Audioformat, Sicherheit und reale Ausgaben prüfen.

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

**Aktueller Status:** Der DAW-Grundkern ist vorhanden. KI-Songgenerierung und Vocal-Engine sind weiterhin nicht verbunden. Dieser Abschnitt ist Soll-/Abnahmespezifikation und keine Implementierungsfreigabe.

## Integrationscheckpoint 17.12.2026 – Song Studio, Chat Pro und Emoji Pro Max

**Arbeitszweig:** \`feat/haldo-chat-emoji-pro-max-20261217\`  
**Freigabe:** noch nicht nach \`main\` übernommen; die vorhandene native DAW bleibt der einzige kanonische Musikstudio-Einstieg.

### Musikstudio – neu sichtbarer Song-Composer

Die vorhandene Musikstudio-App bekommt einen zusätzlichen Tab „Song erstellen“. Der Formularentwurf wird im vorhandenen Projekt gespeichert und umfasst:
- Songidee und bearbeitbaren Liedtext;
- Sprache (u. a. Deutsch, Englisch, Kurmancî, Soranî, Badînî, Goranî/Hawramî, Hebräisch und Arabisch);
- Genre, Stimmung, Gesangsform (weiblich/männlich, Duett, Chor, instrumental), Dauer und Instrumentauswahl;
- lokale HalDo-Porträtansicht als Künstlerdarstellung.

Der UI-Bereich ruft nur einen bewusst verbundenen \`window.HalDoServices.music\`-Adapter auf. Der Vertrag lautet \`generateLyrics(payload)\` und \`generateSong(payload)\`. Das Audio-Ergebnis muss als Blob oder same-origin URL zurückkommen; danach durchläuft es die vorhandene Audio-Decodierung, IndexedDB-Speicherung und Arrangement-Clip-Pipeline. Die bereits bestehenden Größen-/Dauergrenzen bleiben in Kraft.

**Nicht behaupten:** Auf diesem Stand ist noch kein produktiver KI-Lyrics- oder Text-to-Music-Provider angeschlossen. ACE-Step 1.5 bleibt ein Kandidat für einen selbst betriebenen Backendtest. Ein deterministischer Chromium-Testadapter beweist ausschließlich den Übergabevertrag und die lokale Audio-Importstrecke, nicht echte Modellgenerierung, Gesang oder Sprachqualität.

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
- Die Native-Media-Chromium-Suite prüft nun Songparameter, vier Pattern, acht Arrangement-Takte und einen nichtleeren PCM-WAV-Export aus der lokalen Skizze. Der Testadapter für KI-Lyrics-/Audio ist eine deterministische Schnittstellen-Fixture und kein produktiver Provider.


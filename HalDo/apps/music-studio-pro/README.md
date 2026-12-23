# HalDo Musik Studio Pro Max Professional

Kanonischer Quellordner der eigenständigen Musikstudio-App im HalDo-Projekt.

## Laufzeitdateien

- \`music-studio-pro.js\` – aktive Musikstudio-Oberfläche und Browser-DAW-Grundkern
- \`music-studio-portability.js\` – Projekt-JSON-/ZIP-Portabilität
- \`workers/music-studio-portability-worker.js\` – ZIP-Verarbeitung im Dedicated Worker

Die Haupt-Shell bleibt die Repository-Root-Datei \`index.html\`. Auf GitHub Pages im Projektpfad \`/HalDo/\` lädt sie die Module relativ über \`./HalDo/apps/music-studio-pro/...\`; die Dateien liegen im Repository unter \`HalDo/apps/music-studio-pro/\`. Die ZIP-Bibliothek wird lokal aus dem Repository geladen, nicht von einem CDN.

## Arbeitslayout (23.12.2026)

Die Musikstudio-Oberfläche nutzt einen gemeinsamen dreizonigen Arbeitsbereich im bestehenden HalDo-Fenster: links die einmalige Navigation zwischen Song, Sequencer, Arrangement, Piano Roll, Mixer, Master und Audio-Dateien; in der Mitte den jeweils aktiven Editor samt Visualizer; rechts Projektname, Tempo/Takte, Projekttransfer und Transportstatus. Bei schmalen Viewports werden die Bereiche gestapelt. Die bestehenden Editor-IDs und Aktionen bleiben einmalig erhalten; es entsteht kein zweiter Fenster-, Audio- oder Speicher-Dienst.

Die linken Editor-Schaltflächen sind native Tastatur-Buttons und weisen ihren aktuellen Bereich über `aria-pressed` aus. Die Hauptshell-Browserprüfung wechselt Sequencer/Arrangement per Maus sowie per Leertaste und Enter und kontrolliert, dass immer genau der aktive Bereich markiert ist.

Die Chromium-Hauptshell-Prüfung misst die drei Desktop-Bereiche, prüft die einmalige Zuordnung der Projekt-/Transportaktionen und kontrolliert das 390-px-Mobile-Layout ohne horizontale Überbreite. Zusätzlich bleiben die bestehenden Speicherfehler-, Web-Audio-, Fenster-Cleanup-, ZIP-Portabilitäts- und Audio-Bibliotheksprüfungen aktiv.

## Tatsächlich vorhandener Funktionsumfang auf main

- Acht Synth-/Drum-Spuren: Kick, Snare, Hi-Hat, Bass, Chords, Lead, Vocal Synth und Piano Roll.
- 16-Step-Sequencer mit Pattern-Verwaltung.
- Piano Roll mit Noten, Velocity und Dauer.
- Acht-Takt-Arrangement und Pattern-Zuordnung.
- Web Audio Wiedergabe mit programmierter Oszillator-/Drum-Synthese.
- Track-Mixer mit Volume, Pan, Mute, Solo und Effekt-Sends.
- Master-Routing mit Delay und Convolution-Reverb.
- Import einzelner Audio-Dateien bis zu den UI-Grenzen von 20 MB und 180 Sekunden; lokale IndexedDB-Speicherung, Vorschau und Arrangement-Clips mit Trim/Gain/Pan.
- Browser-Mikrofonaufnahme über getUserMedia/MediaRecorder mit manueller Start-/Stop-/Verwerfen-Steuerung; Aufnahmen werden nach dem Stoppen decodiert und lokal als Audio-Asset gespeichert (kein Upload).
- WAV-Export des aktuell unterstützten 8-Takt-Arrangements.
- MIDI-Export der vorhandenen Piano-Roll-/Pattern-Daten.
- Projekt-JSON, Autosave und ZIP-Projekttransfer mit tatsächlichen Audio-Binärdateien, SHA-256, Importvalidierung und Rollback.

**Projekttransfer:** Im Audio-Dateien-Tab liegen Medien lokal in IndexedDB. Der Befehl „Projekt + Audio (ZIP)“ exportiert Projekt und referenzierte Audiodateien zusammen und stellt sie über den ZIP-Import wieder her. JSON allein enthält weiterhin keine Audio-Binärdaten.

## Was noch nicht implementiert ist

- KI-Song-/Audio-Generierung über einen tatsächlich verbundenen Provider oder ein lokales Modell.
- Line-/Audiointerface-Aufnahme, Mehrfach-Takes, Comping, Monitoring und latenzarmes Vocal-Recording.
- Echte Vocal-Spuren, KI-Gesang, Duette, Gruppen/Chöre und persönliche Stimmgenerierung.
- MIDI-Import und echtes externes MIDI-Hardware-I/O.
- Vollständige Instrumenten-/Sample-/Soundfont-Bibliothek.
- Mehrspurige Audio-/MIDI-Timeline ohne starres 8-Takt-Limit.
- EQ, Kompressor, Gate, Limiter, Automation, umfassende Mastering-Kette und Undo/Redo.
- Individuelle Sprach-/Dialektabnahme für Kurmanji, Sorani, Badini, Gorani, Hebräisch, Latein und weitere Sprachen.

Der bestehende „Vocal Synth“-Kanal ist eine programmierte Synth-Spur, keine echte oder KI-generierte menschliche Gesangsstimme. Die vorhandene MIDI-Funktion ist Export, kein Import.

## Vollständiger Produktplan

Die fachlichen Anforderungen, Sprachen-/Voice-Matrix, KI-Modellrecherche, Umsetzungsetappen und Release-Kriterien stehen in [HALDO_MUSIC_STUDIO_MASTERPLAN.md](../../../docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md), [HALDO_PRODUCT_ROADMAP_BACKLOG.md](../../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md) und im [sicheren KI-Song-Adaptervertrag](../../../docs/HALDO_MUSIC_AI_ADAPTER.md).

**Regel:** Das Musikstudio darf erst als vollständige professionelle DAW oder KI-Musikstudio bezeichnet werden, wenn Aufnahme, MIDI, Instrumente, KI-Generierung, Voice/Vocal und Export auf echten End-to-End-Abläufen getestet sind. Musik und Videostudio bleiben zwei eigenständige Apps.

## Song Studio – UI und Adaptervertrag (Arbeitsstand 17.12.2026)

Im Integrationszweig `feat/haldo-chat-emoji-pro-max-20261217` wird die vorhandene DAW um den Tab **„Song erstellen“** ergänzt. Der Entwurf gehört zum bestehenden Projekt `music_studio_pro_v1` und wird gemeinsam mit diesem gespeichert.

- Songidee und eigener Liedtext (editierbar, bis 30.000 Zeichen).
- Auswahl im gespeicherten Songentwurf für Deutsch, Englisch, Kurmancî, Soranî, Badînî, Goranî/Hawramî, Hebräisch, Arabisch, Französisch, Türkisch, Spanisch, Italienisch, Latein und Russisch. Diese Auswahlwerte sind Sprachwünsche/Metadaten und keine Provider- oder Qualitätsfreigabe.
- Genre, Stimmung, weibliche/männliche Stimme, Duett, Chor oder Instrumental sowie Instrumentenauswahl (u. a. Tembûr, Daf und Duduk).
- Projektbezogene Porträtauswahl aus `PersonalPhotoLibrary.list()` / `getAsset()` mit `getForApp('music-studio')` als Fallback.
- Bearbeitbares Künstlerprofil mit Künstlername, Slogan, Biografie und HalDo-Avatar-Rolle (AI, KI, Jarvis, Cyborg, Roboter oder Hologramm). Die Felder und die separate Foto-ID werden im Projekt `music_studio_pro_v1` gespeichert und beim Projekttransfer mitgeführt.
- Vollständig bearbeitbares Künstlerprofil mit Name, Slogan, Biografie und Avatar-Rolle (AI, KI, Jarvis, Cyborg, Roboter, Hologramm). Diese Werte und die Foto-ID werden im Projekt `music_studio_pro_v1` gespeichert und über den Projekttransfer mitgeführt.
- Ohne Adapter sind beide KI-Schaltflächen deaktiviert. Es wird keine lokale Song- oder KI-Simulation als echte Generierung ausgegeben.

### Sicherer Backend-Vertrag

Die öffentliche GitHub-Pages-App enthält keine Zugangsschlüssel. Ein vertrauenswürdiger, separat bereitgestellter Dienst kann `window.HalDoServices.music` bereitstellen:

- `generateLyrics(payload)` → Liedtext als String oder `{ lyrics: string }`.
- `generateSong(payload)` → `{ audioBlob: Blob, fileName?: string }` oder `{ audioUrl: string, mimeType?: string }`. Eine URL muss denselben Origin wie HalDo verwenden.

Der Adapter erhält die Songidee, Lyrics, Sprache, Genre, Stimmung, Gesangsform, Dauer, Tempo und Instrumente. Generiertes Audio wird durch dieselbe geprüfte Import-/Decode-Strecke wie normale Audiodateien verarbeitet und – wenn alle Prüfungen erfolgreich sind – als lokales Audio-Asset gespeichert und in das Arrangement eingefügt. Es gelten weiterhin die Importgrenzen von 20 MB, 180 Sekunden und maximal 64 Audio-Clips. Die URL-Variante wird ausschließlich same-origin geladen.

**Wichtig:** Im Arbeitsstand ist noch kein produktiver Lyrics-/Audio-Provider verbunden. ACE-Step 1.5 bleibt ein zu prüfender selbst betriebener Modellkandidat. Ein Testadapter in Chromium ist ausschließlich ein deterministischer Prüfdienst und kein echter KI-Provider. Kurmancî, Soranî, Badînî, Goranî/Hawramî und weitere Zielsprachen gelten erst nach echten Hör- und Muttersprachprüfungen als unterstützt.

### Lokaler Text-zu-Instrumental-Entwurf

Der Button **„Instrumental-Entwurf lokal bauen“** erzeugt aus Songbeschreibung und Lyrics vier editierbare Patterns: Intro, Strophe, Refrain und Bridge. Daraus wird ein Acht-Takt-Arrangement mit Piano-Roll-Noten und Drum-/Synth-Patterns aufgebaut. Tempo, Melodie und rhythmische Muster werden reproduzierbar aus dem Entwurf abgeleitet und können anschließend im vorhandenen Sequencer, Piano Roll, Mixer und WAV-/MIDI-Export bearbeitet werden.

Diese lokale Funktion erzeugt **keinen KI-Gesang** und nutzt keine echten Tembûr-/Daf-/Duduk-Samples. Die ausgewählten Instrumentnamen sind derzeit Produktionswünsche für einen verbundenen Musikprovider; die lokale Skizze nutzt die vorhandenen HalDo Synth-/Drum-Spuren. Vorhandene Patterns und Audio-Clips bleiben im Projekt erhalten; das Ersetzen des aktiven Acht-Takt-Arrangements wird bei vorhandenen Inhalten bestätigt.

Der genaue Backendvertrag und die notwendigen Sicherheits-/Release-Gates sind in [HALDO_MUSIC_AI_ADAPTER.md](../../../docs/HALDO_MUSIC_AI_ADAPTER.md) dokumentiert.


## Feature-Branch-Erweiterung 23.12.2026

**Branch:** feature/music-studio-longform-ai-workflow-20261223  
**Basis:** main SHA 71e8c70218de540aca458c60df5f4eb9287ff41f  
**Freigabe:** noch nicht nach main übernommen; nicht live veröffentlicht.

Dieser Zweig ergänzt den bestehenden Song-Composer und das lokale DAW-Projekt um:

- Songziel-Auswahl von 0:30 bis 10:00 Minuten sowie Audioimport, Mikrofonabschluss und ZIP-Metadatenvalidierung bis maximal 600 Sekunden pro Datei (20 MiB pro Datei bleiben als Größenlimit bestehen).
- Einmalige Langform-Wiedergabe über die acht Pattern-Takte hinaus; der vollständige lange Audio-Clip wird nicht am Acht-Takt-Ende neu gestartet.
- Originaldatei-Download für importierte und generierte Audio-Assets.
- Bearbeitungsprofile (Êzîdî/Kurdish Fusion, Pop/Vocal, Cinematic, Electronic) und speicherbares eigenes Profil.
- Erweiterte Erstellungswege, regionale Musikformen, getrennte Stimmlage/Klangfarbe/Gesangstechnik, Gesangsbesetzungen, Abschnittsauswahl und Musikparameter.
- Persönliches Künstlerporträt auswählbar aus den vier freigegebenen PersonalPhotoLibrary-Profilen, ergänzt um dezente Atem-/Lichtringanimation und Reduced-Motion-Unterstützung. Eine eigene Schaltfläche übernimmt die ausgewählte Fotoansicht in die gemeinsame Bibliothek und öffnet `H.LivingAvatar` (Foto-Avatar mit Status-/Sprachwellenbewegung); die ältere synthetische `LivingIdentity`-Ansicht wird nicht als persönliches Foto-Avatar ausgegeben.

**Grenzen:** Der lokale Text-zu-Instrumental-Entwurf bleibt eine editierbare Acht-Takt-Skizze. Der Browser-WAV-Mixdown bleibt aus Speicherschutzgründen auf höchstens 180 Sekunden begrenzt; längere Audio-Clips können als unveränderte Originaldatei heruntergeladen werden. Name, Künstler-Slogan, Biografie, Avatar-Rolle und Fotoauswahl bleiben im Projekt erhalten. Die Fotopräsentation ist noch keine geriggte Animation des eigenen Fotos und keine Audio-Lippensynchronisation. Der zentrale `H.LivingAvatar` verwendet das ausgewählte persönliche Foto mit vorhandenen Atem-/Licht- und Sprachstatus-Animationen; echte Gesichts-Morphs und phonemgenaue Lippen-Synchronisation bleiben offen.

**KI-Status:** Es ist weiterhin kein produktiver Lyrics-/Text-to-Music-Provider verbunden. Die KI-Schaltflächen bleiben ohne den sicheren Serveradapter deaktiviert. Der Chromium-Testadapter prüft nur das Schnittstellenverhalten und ist kein echter KI-Musikdienst. Keine Provider-Verbindung, Deployment oder Live-Veröffentlichung wird durch diesen Zweig behauptet.


## HALDO LIVE PRODUCTION WORLD – erste gemeinsame Integration (23.12.2026)

Der Song-Composer zeigt dieselbe zentrale `H.LiveProductionWorld`-Crew wie das Videostudio. Komponist, Sänger/in, Musiker, Produzent und HalDo Cyborg erhalten Zustände aus echten Studioaktionen: Lyrics-Auftrag, lokale Songskizze, laufender KI-Provider-Aufruf, Mikrofonaufnahme, Web-Audio-Wiedergabe, WAV-Rendering, Erfolg oder Fehler. Die Crew ist eine gemeinsame Statusansicht und wird nicht als fotorealistische 3D-Simulation beworben.

Der HalDo-Cyborg-Eintrag verwendet das freigegebene persönliche Porträt aus der gemeinsamen Foto-Bibliothek und zeigt `logo.png` als separates Original-Logo-Zeichen. Der Avatar-Button öffnet den zentralen foto-basierten `H.LivingAvatar`; es wird keine zweite Avatar- oder Voice-Engine gebaut.

**Abgrenzung:** Die Crew ist in dieser Ausbaustufe eine statusgebundene 2D-Studioansicht, keine fotorealistischen 3D-Mitarbeiter. Es gibt noch keine Musiker-/Sänger-Rigs, Motion Capture, Gesichts-Morphs oder phonemgenaue Lippen-Synchronisation. Die lokale Acht-Takt-Skizze bleibt deterministisch und ist keine KI-Singstimme; ein produktiver Musik-Provider muss weiterhin separat bereitgestellt und real geprüft werden.


### KI-Provider-Vorauswahl (23.12.2026)

Erster Integrationskandidat ist Eleven Music `music_v2_5`: Die Anbieter-API dokumentiert eine maximale Songlänge von 10 Minuten und strukturierte Abschnittspläne. Google Lyria 4 ist ein möglicher zweiter Kandidat, liegt laut Modellkarte aber bei ungefähr fünf Minuten je Track. ACE-Step bleibt bis zur Prüfung der konkret eingesetzten Modellgewichte und Lizenzrevisionen eine lokale Forschungsoption. **Keiner der Anbieter ist derzeit mit HalDo verbunden**; der Worker bleibt aus Sicherheitsgründen `backend_not_configured`. Vollständige Quellen-, Lizenz- und Integrationsprüfung: [HALDO_MUSIC_AI_ADAPTER.md](../../../docs/HALDO_MUSIC_AI_ADAPTER.md).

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
- Erweiterbares Arrangement mit bis zu 600 Takten, tempoabhängig auf maximal 10 Minuten begrenzt. Die Oberfläche zeigt 32 Takte pro Seite; Erweiterung in 8-Takt-Schritten, der letzte Schritt kann kleiner sein. Ältere 8-Takt-Projekte bleiben unverändert kompatibel.
- Web Audio Wiedergabe mit programmierter Oszillator-/Drum-Synthese.
- Track-Mixer mit Volume, Pan, Mute, Solo und Effekt-Sends.
- Master-Routing mit Delay und Convolution-Reverb.
- Import einzelner Audio-Dateien bis zu den UI-Grenzen von 20 MiB und 600 Sekunden (10 Minuten); lokale IndexedDB-Speicherung, Vorschau und Arrangement-Clips mit Trim/Gain/Pan.
- Browser-Mikrofonaufnahme über getUserMedia/MediaRecorder mit manueller Start-/Stop-/Verwerfen-Steuerung; Aufnahmen werden nach dem Stoppen decodiert und lokal als Audio-Asset gespeichert (kein Upload).
- WAV-Export aller angezeigten Arrangement-Takte und Audio-Clips bis zu 10 Minuten. Der Mixdown wird in 12-Sekunden-Segmenten mit 3,5 Sekunden Vorlauf gerendert, damit kein einzelner 10-Minuten-Offlinepuffer im Browser angelegt wird.
- MIDI-Export aller vorhandenen Piano-Roll-/Pattern-Daten über die vollständige Arrangement-Länge.
- Audio-Clips können per Taktzahl an jeder Position innerhalb der vollständigen Timeline platziert werden; beim Speichern, Wiederöffnen, Abspielen und Export bleibt ihre Taktposition auch über Seite 1 hinaus erhalten.
- Projekt-JSON, Autosave und ZIP-Projekttransfer mit tatsächlichen Audio-Binärdateien, SHA-256, Importvalidierung und Rollback.

**Projekttransfer:** Im Audio-Dateien-Tab liegen Medien lokal in IndexedDB. Der Befehl „Projekt + Audio (ZIP)“ exportiert Projekt und referenzierte Audiodateien zusammen und stellt sie über den ZIP-Import wieder her. JSON allein enthält weiterhin keine Audio-Binärdaten.

## Was noch nicht implementiert ist

- Echter KI-Song-/Audio-Output auf dem Zielrechner: Der gemeinsame ACE-Step-1.5-Adapter und die Loopback-Bridge sind integriert; ACE-Step-Modellserver und DiT-Modell müssen auf dem Rechner noch installiert, gestartet und per Healthcheck bestätigt werden.
- Line-/Audiointerface-Aufnahme, Mehrfach-Takes, Comping, Monitoring und latenzarmes Vocal-Recording.
- Echte Vocal-Spuren, KI-Gesang, Duette, Gruppen/Chöre und persönliche Stimmgenerierung.
- MIDI-Import und echtes externes MIDI-Hardware-I/O.
- Vollständige Instrumenten-/Sample-/Soundfont-Bibliothek.
- Eine unbegrenzte Timeline über die 600-Takt-/10-Minuten-Grenze hinaus.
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
- HalDo-Porträt aus `PersonalPhotoLibrary.getForApp('music-studio')` als lokale Künstlerdarstellung.
- Ohne Adapter sind beide KI-Schaltflächen deaktiviert. Es wird keine lokale Song- oder KI-Simulation als echte Generierung ausgegeben.

### Sicherer Backend-Vertrag

Unter Windows lassen sich ACE-Step und die lokale HalDo-Bridge mit `start-haldo-music-studio.bat` gemeinsam in zwei getrennten Konsolen starten; Anleitung und Voraussetzungen stehen im [lokalen Bridge-Handbuch](../../../tools/haldo-music-ai-bridge/README.md#einmalstart-unter-windows). Der Starter installiert keine Modellgewichte. Die KI-Schaltfläche wird erst nach dem tatsächlichen Modell-Healthcheck freigegeben.

Die öffentliche GitHub-Pages-App enthält keine Zugangsschlüssel. Ein vertrauenswürdiger, separat bereitgestellter Dienst kann `window.HalDoServices.music` bereitstellen:

- `generateLyrics(payload)` → Liedtext als String oder `{ lyrics: string }`.
- `generateSong(payload)` → `{ audioBlob: Blob, fileName?: string }` oder `{ audioUrl: string, mimeType?: string }`. Eine URL muss denselben Origin wie HalDo verwenden.

Der Adapter erhält die Songidee, Lyrics, Sprache, Genre, Stimmung, Gesangsform, Dauer, Tempo und Instrumente. Generiertes Audio wird durch dieselbe geprüfte Import-/Decode-Strecke wie normale Audiodateien verarbeitet und – wenn alle Prüfungen erfolgreich sind – als lokales Audio-Asset gespeichert und in das Arrangement eingefügt. Es gelten weiterhin die Importgrenzen von 20 MB, 10 Minuten und maximal 64 Audio-Clips. Die URL-Variante wird ausschließlich same-origin geladen.

**Aktueller Verbindungsstand (25.12.2026):** ACE-Step 1.5 ist nicht mehr nur ein Kandidat im Code: Der gemeinsame Provideradapter ist über die lokale HalDo-Loopback-Bridge integriert. Der Browser speichert nur die Bridge-Adresse; API-Schlüssel bleiben als Umgebungsvariablen im lokalen Bridge-Prozess. Der Adapter prüft `/health`, `/v1/models` und den tatsächlich geladenen DiT-Modellzustand, bevor er Audio freigibt. ACE-Step selbst ist damit aber nicht automatisch auf dem Nutzerrechner installiert oder gestartet. Ohne erfolgreichen lokalen Healthcheck bleiben KI-Song-Audio und ein fehlender Lyrics-Dienst entsprechend gesperrt. Die deterministischen Chromium-Fixtures prüfen den Vertrag, nicht die Klangqualität oder echte Modellinferenz. Kurmancî, Soranî, Badînî, Goranî/Hawramî und weitere Zielsprachen gelten erst nach echten Hör- und Muttersprachprüfungen als unterstützt. Die Song-Schaltfläche prüft zusätzlich den gewählten Erstellungsweg: Ein Song nur aus der Idee ohne eigene Lyrics benötigt das optionale 5Hz-Language-Model. Eigene Lyrics und Instrumentalstücke bleiben mit einem geladenen DiT-Modell möglich. Ohne das Zusatzmodell wird nur der Sample-Modus blockiert; dieselbe Prüfung erfolgt erneut unmittelbar vor dem Provideraufruf.

### Lokaler Text-zu-Instrumental-Entwurf

Der Button **„Instrumental-Entwurf lokal bauen“** erzeugt aus Songbeschreibung und Lyrics vier editierbare Patterns: Intro, Strophe, Refrain und Bridge. Daraus wird ein Acht-Takt-Arrangement mit Piano-Roll-Noten und Drum-/Synth-Patterns aufgebaut. Tempo, Melodie und rhythmische Muster werden reproduzierbar aus dem Entwurf abgeleitet und können anschließend im vorhandenen Sequencer, Piano Roll, Mixer und WAV-/MIDI-Export bearbeitet werden.

Diese lokale Funktion erzeugt **keinen KI-Gesang** und nutzt keine echten Tembûr-/Daf-/Duduk-Samples. Die ausgewählten Instrumentnamen sind derzeit Produktionswünsche für einen verbundenen Musikprovider; die lokale Skizze nutzt die vorhandenen HalDo Synth-/Drum-Spuren. Vorhandene Patterns und Audio-Clips bleiben im Projekt erhalten; das Ersetzen des aktiven Acht-Takt-Arrangements wird bei vorhandenen Inhalten bestätigt.

Der genaue Backendvertrag und die notwendigen Sicherheits-/Release-Gates sind in [HALDO_MUSIC_AI_ADAPTER.md](../../../docs/HALDO_MUSIC_AI_ADAPTER.md) dokumentiert.



## Erweiterter Song-Composer und Künstlerprofil – Prüfzweig 23.12.2026

- Künstlerprofil mit Name, Slogan, Biografie und auswählbarer HalDo-Rolle (AI, KI, Jarvis, Cyborg, Roboter oder Hologramm). Die Auswahl eines der vier persönlichen Porträts bleibt projektbezogen und wird zusammen mit dem Musikprojekt gespeichert.
- Gespeicherte Produktionsprofile: Êzîdî/Kurdish Fusion, Pop/Vocal, Cinematic und Electronic. Ein eigenes Profil kann benannt, gespeichert und wieder angewendet werden.
- Erweiterte Auswahl für Entstehungsweg, Stilrichtung, regionale Musikform, Gesangsbesetzung, Stimmlage, Klangfarbe, Gesangstechnik, Songabschnitt, Songstruktur, Tonart, Taktart und Instrumente. Diese Werte werden im Songprojekt gespeichert und an den integrierten Adapter übergeben; sie sind Produktionswünsche, keine Zusage für authentische Samples, Gesangsform oder Qualität.
- KI-Zieldauer und Audio-Asset-Dauer: 0:30 bis 10:00 Minuten; maximal 20 MiB pro importierter Datei. Der ZIP-Portabilitätsvertrag validiert dieselbe 600-Sekunden-Grenze. Längere Audio-Clips können über die acht Pattern-Takte hinaus abgespielt werden.
- Der Browser-WAV-Mixdown rendert bis zu 10 Minuten in 12-Sekunden-Segmenten mit 3,5 Sekunden Vorlauf. Die Arrangement-Timeline bleibt auf 64 Takte begrenzt; längere Audio-Clips können die exportierte Gesamtdauer bis zur 10-Minuten-Grenze erweitern. Echte KI-Vocals bleiben eine separate Ausbaustufe.

**Wichtige Grenze:** Der lokale Text-zu-Instrumental-Entwurf bleibt eine editierbare Acht-Takt-Skizze und erzeugt keine KI-Singstimme. Solange kein sicherer Musikprovider verbunden und getestet ist, bleiben die KI-Generierungsschaltflächen gesperrt. Der persönliche Studio-Avatar ist eine foto-basierte Ansicht; keine geriggte 3D-Person und keine phonemgenaue Lippensynchronisation.

## Live Identity Stage (24.12.2026)

The shared Live Production World exposes six compact personal role shortcuts: HalDo AI, HalDo KI, Jarvis, Cyborg, Robot and Hologramm. Each role uses its saved local Welcome photo assignment from the single PersonalPhotoLibrary and opens the existing HalDo.LivingAvatar window. Listening, thinking and speaking highlights follow the shared Identity Bridge activity events. The studio does not create its own avatar engine or speech service.

**Music generation boundary:** the local Instrumental-Entwurf, editable patterns, Web Audio playback, WAV and MIDI export are real local functions. AI lyrics and complete AI-song audio still require a separately secured, connected provider; the public GitHub Pages app does not contain provider secrets and does not simulate a generated song.

## A–Z-Katalog für Instrumente, Genres und Kulturen (24.12.2026)

Der Song Composer lädt `music-cultural-catalog.js` vor dem Musikstudio-Modul. Der zentrale Katalog wird damit im vorhandenen Tab „Song erstellen“ als Auswahl bereitgestellt:

- Instrumente alphabetisch, mit Suchfeld und Kultur-/Regionsfilter.
- Genres alphabetisch sowie eigenständige Auswahl für regionale Lied-/Gesangsformen, Tanzformen, Modalsysteme und Ensembletraditionen.
- Angezeigte Instrumentfamilie, Kultur/Region, Beschreibung und Prüfhinweise.
- Stabile Legacy-IDs für ältere Songprofile bleiben erhalten; die Katalogauswahl wird mit dem vorhandenen Songentwurf gespeichert.
- Der Provider-Payload enthält Katalogversion, Instrumentprofile, Genreprofil und Formprofil.

**Kulturelle Einordnung:** Qewl/Qawl und Beyt sind keine gewöhnlichen Pop-Genres. Geschützte sakrale Formen verlangen eine ausdrückliche Bestätigung, bevor sie lokal skizziert oder an einen Musikdienst übermittelt werden. Die Bestätigung ersetzt keine Prüfung oder Zustimmung durch die jeweilige Gemeinschaft. Choro ist korrekt als brasilianische Musikform zugeordnet; Maqam wird als Modalsystem, Gamelan als Ensembletradition und Kemençe in klassische und Schwarzmeer-Typen getrennt. Unklare Instrumentbezeichnungen tragen einen fachlichen Prüfhinweis statt einer erfundenen Beschreibung.

**Echte Klangquellen:** Die Auswahl eines Instruments bedeutet zunächst einen gespeicherten Produktionswunsch. Nur die bereits existierenden generischen Synth-/Drum-Funktionen sind lokal spielbar. Die Originalklänge von Tembûr, Daff, Duduk, Oud, Kora und den weiteren traditionellen Instrumenten sind nicht automatisch installiert. Ohne verbundenen, sicheren Musikprovider bleiben KI-Lyrics und KI-Song-Audio gesperrt.

Der vollständige Katalog, die fachlichen Abgrenzungen und die Quellen stehen in [HALDO_MUSIC_CULTURAL_CATALOG.md](../../../docs/HALDO_MUSIC_CULTURAL_CATALOG.md).

**Lokale Rhythmuswirkung:** Der vorhandene Text-zu-Instrumental-Entwurf berücksichtigt nun auch die gewählte Genregruppe und regionale Formen (z. B. Halay/Govend/Horon oder Afrobeat/Highlife). Dadurch unterscheiden sich generische Kick-, Snare-, Hi-Hat- und Bass-Step-Patterns. Das sind editierbare HalDo-Startarrangements, keine authentischen Transkriptionen traditioneller Rhythmen und keine Originalsamples der gewählten Instrumente.

**Duduk/Qernête-Trennung:** Die drei Typen sind getrennt auswählbar: armenischer Duduk (Doppelrohrblatt-Kurzoboe), Balkan-Duduk/Duduče (Block-/Schnabelflöte) und kurdisches Qernête (eigenständiger Doppelrohrblatt-Eintrag mit Prüfhinweis).

**Lokale Klangprofile pro Instrumentfamilie:** Die aktive Auswahl wird zusätzlich auf die vorhandenen Web-Audio-Stimmen abgebildet. Gezupfte Saitenfamilien erhalten kurze, pluck-artige Synth-Hüllkurven; Streichinstrumentfamilien eine langsamere Sägezahn-/Vibrato-Synthese; Blasinstrumentfamilien eine weichere Sinus-Synthese mit leichtem Vibrato; Tasteninstrumente eine eigene Hüllkurve. Das verändert Wiedergabe und WAV-Export tatsächlich. Es bleiben generische Synthese-Näherungen und keine authentischen Instrument-Samples.

**Auch Percussion-Auswahl wirkt lokal:** Daff/Def/Rahmentrommel verwenden ein anderes generisches Drum-Profil als Tabla oder Darbuka; Großtrommel-Einträge wie Davul/Tapan bekommen eine längere, tiefere Hüllkurve. Das verändert die vorhandenen Kick-/Noise-Oszillatoren und Filter. Es sind weiterhin algorithmische Drum-Näherungen, keine Daff-/Tabla-/Darbuka-Aufnahmen.

**MIDI-Export:** Die Songauswahl wird auch in Standard-MIDI mitgenommen: General-MIDI-Program-Changes für Lead, Chords, Bass, Voice und Piano sowie Drum-Map-Noten für die ausgewählte Percussion-Familie. UTF-8-Tracknamen und Track-Textmetadaten bewahren den Instrumentnamen und benennen GM-Zuordnungen ausdrücklich als Näherungen. Externe DAWs können diese Patches mit ihren eigenen Soundfonts wiedergeben; HalDo behauptet nicht, dass dadurch ein authentischer Originalklang entsteht.

## ACE-Step 1.5 – Async Provider Adapter (24.12.2026)

Die erste serverseitige Provider-Implementierung liegt in `worker/providers/ace-step.js`. Sie trennt Song-Submission, Status-Polling und Ergebnis-Download und darf eine Task-ID niemals als fertigen Song melden. Die finale Datei wird erst nach erfolgreichem Task-Status, Same-Origin-Prüfung, MIME-/Dateisignatur-Check und Größenbegrenzung an den späteren Audio-Import übergeben.

Der gemeinsame Provider nutzt Sprache, Tempo, Tonart, Takt, gewünschte Instrumente und bestehende Lyrics und führt den asynchronen Submit-/Poll-/Download-Ablauf aus. Bei einer reinen Songidee ohne eigene Lyrics kann ACE-Step seinen Sample-Workflow verwenden; dafür muss das 5Hz-Language-Model tatsächlich initialisiert sein. Ein eigenständiger Lyrics-Schreibdienst ist nicht im Repository enthalten, kann aber separat über die lokale Bridge konfiguriert werden.

**Aktueller Verbindungsstand:** Der gemeinsame ACE-Step-Providervertrag ist jetzt zusätzlich an die lokale HalDo Music AI Bridge angebunden. Das Browsermodul speichert nur die Loopback-Adresse; Anbieter-Schlüssel bleiben als Umgebungsvariablen im lokalen Bridge-Prozess. Die Bridge verwendet denselben Submit-/Poll-/Download-Providerkern wie der Worker und gibt erst validierte Audio-Bytes an die bestehende Audio-Importstrecke weiter. Der Code allein installiert oder startet ACE-Step 1.5 nicht: Solange auf dem Rechner kein Modellserver erreichbar ist und kein eigener Healthcheck erfolgreich war, bleiben die Generierungs-Schaltflächen gesperrt. Der öffentliche GitHub-Pages-Betrieb erhält keine Provider-Schlüssel.

## HalDo Foto-Performer – gemeinsame Live Stage

Die Musik-Live-Stage enthält sechs getrennte Rollen: Mikrofon/Gesang, **HalDo Foto-Performer**, Musiker, Komposition, Produktion und Cyborg-Koordination. Das persönliche Bühnenporträt wird über die zentrale `PersonalPhotoLibrary` mit der App-Zuordnung `music-studio` geladen. Es gibt keine zweite Foto- oder Avatar-Bibliothek.

Der Foto-Performer wechselt nur dann in den sichtbaren Zustand **„Musiziert“**, wenn das Projekt ein als `ai-audio` markiertes, gespeichertes Audio-Asset besitzt, dessen Asset-ID tatsächlich in einem Arrangement-Clip vorkommt, und die Wiedergabe gestartet wird. Stoppen oder das Ende der Langform-Wiedergabe setzt den Avatar auf `idle` zurück. Lokale Synth-/Drum-Patterns aktivieren diesen KI-Performer ausdrücklich nicht.

Die Performer-Bühne ist eine animierte 2D-Fotoidentität mit Licht-, Bewegungs- und Statusanimation. Sie ist kein 3D-Gesichts-Rig, keine phonemgenaue Lippen-Synchronisation und erzeugt keine eigene Gesangsstimme. Original-Logo, gemeinsamer Fenster-Manager, Voice Hub, LivingAvatar und PersonalPhotoLibrary bleiben die einzigen gemeinsamen Systeme.


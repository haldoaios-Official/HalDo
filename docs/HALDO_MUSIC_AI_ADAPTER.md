# HalDo Musikstudio – sicherer KI-Song-Adaptervertrag

**Stand:** 19.12.2026  
**Aktives Modul:** HalDo/apps/music-studio-pro/music-studio-pro.js  
**Status:** Lokaler Text-zu-Instrumental-Entwurf vorhanden. Ein produktiver KI-Lyrics-/Audio-Provider ist noch nicht verbunden.

## 1. Was im Browser bereits funktioniert

- Songidee, Lyrics, Sprache, Genre, Stimmung, Gesangsform, Tempo, Dauer und Instrumentwünsche werden im vorhandenen Projekt music_studio_pro_v1 gespeichert.
- Der lokale Button „Instrumental-Entwurf lokal bauen“ erzeugt vier editierbare Patterns (Intro, Strophe, Refrain und Bridge), eine Acht-Takt-Anordnung und Piano-Roll-Noten aus dem eingegebenen Text.
- Die neue Anordnung nutzt die vorhandene Web-Audio-Engine und lässt sich über den bestehenden WAV-/MIDI-Workflow wiedergeben und exportieren.
- Vorhandene Patterns und importierte Medien bleiben im Projekt erhalten. Wenn bereits Musik-/Audioinhalt existiert, wird vor dem Ersetzen der aktiven Acht-Takt-Anordnung gefragt.
- Vom Backend erzeugtes Audio kann die vorhandene Audio-Decodierung, IndexedDB-Bibliothek, Arrangement-Clip- und ZIP-Projekttransfer-Pipeline übernehmen.

**Funktionsgrenze:** Der lokale Text-zu-Instrumental-Weg ist eine deterministische Kompositionshilfe. Er erzeugt keine singende menschliche oder KI-Stimme. Die Spur „Vocal Synth“ bleibt ein Synthesizer. Die Wünsche Tembûr, Daf und Duduk sind noch keine installierten Original-Samples; sie werden als Parameter an einen späteren Provider übergeben.

## 2. Browser-Schnittstelle

Die Musikstudio-App prüft optional window.HalDoServices.music. Ohne diese Funktionen bleiben die KI-Schaltflächen deaktiviert.

```js
window.HalDoServices = window.HalDoServices || {};
window.HalDoServices.music = {
  async generateLyrics(request) {
    // Promise<string> oder Promise<{ lyrics: string }>
  },
  async generateSong(request) {
    // Promise<{ audioBlob: Blob, fileName?: string, mimeType?: string }>
    // alternativ: { audio: Blob | ArrayBuffer | TypedArray, fileName?, mimeType? }
    // alternativ: { audioUrl: string, mimeType? } auf demselben Origin
  }
};
```

### generateLyrics(request)

Der Browser übergibt:
- prompt: Songidee
- lyrics: vorhandener Entwurf, falls vorhanden
- language, genre, mood, voice: gewählte kreative Parameter
- duration, durationSeconds, bpm, instruments: gewünschte Songparameter
- projectName: aktueller Projektname

Rückgabe ist ein nichtleerer String oder ein Objekt { lyrics: string }. Der Browser begrenzt gespeicherte Lyrics auf 30.000 Zeichen.

### generateSong(request)

Der Browser übergibt dieselben kreativen Parameter sowie profile, creationMode, style, regionalForm, customStyle, structure, editSection, voiceRange, voiceTone, voiceDelivery, voiceCount, keyScale, timeSignature, autoArrange, instrumental und audioFormat: 'mp3'. Die Wunschdauer liegt im UI zwischen 30 und 600 Sekunden (0:30 bis 10:00 Minuten). Die ausgewählten Instrumente werden als Liste stabiler IDs übergeben. Diese Parameter beschreiben Nutzerwünsche; eine Gesangsbesetzung oder ein regionaler Stil gilt erst nach realen Ausgaben und Hörprüfungen als unterstützt.

Zulässige Antworten:
- { audioBlob: Blob, fileName?: string }
- { audio: Blob | ArrayBuffer | TypedArray, fileName?: string, mimeType?: string }
- { audioUrl: string, mimeType?: string }, wobei die URL denselben Origin wie die HalDo-Seite haben muss.

Der Dienst muss die Generierung und das serverseitige Warten/Polling abschließen und fertige Audio-Bytes zurückgeben. Eine Task-ID, ein Fortschrittsobjekt oder ein „queued“-Status ist kein fertiger Song und darf nicht als Erfolg gemeldet werden.

Die Browser-App prüft Audio-MIME-Type und verwendet danach die vorhandene Decode-/Importstrecke. Audio-URLs werden mit `redirect: 'error'` geladen; auch die finale Response-URL muss denselben Origin behalten. Weiterleitungen werden vor einem Abruf des fremden Ziels abgewiesen. Die 20-MiB-Grenze wird über `Content-Length` und zusätzlich beim Stream-Lesen durchgesetzt, bevor der vollständige Download als Blob materialisiert wird. Die aktuelle Audio-Asset-Grenze beträgt 20 MiB und maximal 600 Sekunden pro Datei; Mikrofonaufnahmen stoppen spätestens nach 10 Minuten. Erfolgreich decodierte Audiodateien werden lokal in IndexedDB abgelegt und als vollständiger Audio-Clip in das Arrangement eingefügt. Die Langform-Wiedergabe darf nicht nach acht Pattern-Takten erneut von vorne beginnen. Ein fehlgeschlagener Import darf keinen Erfolg melden oder einen halbfertigen Clip hinterlassen. Die vorhandene Browser-WAV-Mischung bleibt aus Speicherschutzgründen auf höchstens 180 Sekunden beschränkt; längere generierte Songs bleiben als Originaldatei vollständig herunterladbar.

## 3. Backend-Pflichten

1. Provider-URL, Zugangsdaten und API-Schlüssel bleiben ausschließlich serverseitig. Keine Secrets in index.html, App-JavaScript, LocalStorage, öffentlichen Branches oder Projekt-JSON.
2. Prompts und Liedtexte werden nur nach explizitem Klick an einen sichtbaren, verbundenen Dienst übermittelt.
3. Task-IDs serverseitig bis succeeded oder failed verfolgen. Timeout, Abbruch, Providerfehler und leere Audiodaten müssen als Fehler sichtbar bleiben.
4. Eine fertige Audiodatei mit korrekten Bytes, MIME-Type, Länge und Dauer zurückgeben. Die HalDo-Importgrenzen von 20 MiB und 600 Sekunden respektieren; bei Größen-/Dauerüberschreitung sichtbar fehlschlagen, niemals still schneiden.
5. Nutzerdaten und Outputs nicht ohne ausdrückliche Zustimmung für Voice-Training, Voice-Cloning oder andere Zwecke wiederverwenden.
6. Sprachunterstützung separat messen. Eine Modellangabe „50+ Sprachen“ ist kein Beweis für Kurmancî, Soranî, Badînî oder Goranî/Hawramî. Gesangsform (weiblich, männlich, Duett, Chor) ist zunächst eine Anforderung, keine garantierte Ausgabe.

## 4. ACE-Step 1.5 – geprüfter, aber noch nicht integrierter Kandidat

Der offizielle ACE-Step-1.5-Repository-Stand beschreibt einen lokalen Text-to-Music-Generator mit REST-API. Das Projekt-Repository zeigt eine MIT-Lizenz; vor einer Verteilung oder kommerziellen Nutzung müssen zusätzlich die tatsächlich eingesetzten Modellgewichte und alle Drittanbieterkomponenten separat auf ihre Lizenzbedingungen geprüft werden.

### 4.1 Technische Voraussetzungen – vor Deployment messen

Die offizielle Installationsdokumentation nennt:
- Python 3.11–3.12 als stabile Versionen.
- mindestens 4 GB VRAM für DiT-only und mindestens 6 GB für den LLM+DiT-Modus.
- ungefähr 10 GB Speicherplatz für die Kernmodelle.
- CUDA als bevorzugte GPU, daneben MPS, ROCm, Intel XPU und CPU mit jeweils eigener Leistungs-/Kompatibilitätsprüfung.

Das XL-Modell mit 4B-Parameter-DiT wurde am 02.04.2026 angekündigt; die Modellnotiz nennt mindestens 12 GB VRAM mit Offloading und 20 GB als Empfehlung. Für den gewählten Rechner/Server darf deshalb kein Modell vorausgewählt werden, bevor GPU-Modell, nutzbarer VRAM, RAM, freier Speicher und unterstütztes Backend tatsächlich gemessen sind. Insbesondere bedeutet „läuft auf CPU“ nicht, dass die Generierung für einen interaktiven Chat-Workflow schnell genug ist.

### 4.2 Offizielle API – asynchroner Ablauf

Die dokumentierte REST-API arbeitet nicht wie ein synchroner generateSong()-Aufruf:

1. POST /release_task sendet Prompt/Lyrics und gibt eine task_id zurück; die Antwort kann zunächst nur queued/Queueposition enthalten.
2. POST /query_result fragt die Task ab. Der Status ist 0 = queued/running, 1 = succeeded, 2 = failed.
3. Erst nach Status 1 wird der finale file-Pfad aus dem Ergebnis geholt und über GET /v1/audio?path=... heruntergeladen.

Die JSON-Antwort nutzt einen äußeren data-/code-/error-Wrapper; das Ergebnisfeld der Query kann selbst nochmals JSON-Text sein und muss sicher geparst/validiert werden. Der Backend-Adapter darf niemals einen Task-ID- oder queued-Response als Audioerfolg an den Browser weitergeben.

Die ACE-Step-API dokumentiert unter anderem:
- prompt, lyrics, thinking, vocal_language und audio_format (MP3 ist eine dokumentierte Option);
- bpm mit einem dokumentierten Bereich 30–300;
- audio_duration/duration mit einem dokumentierten Bereich 10–600 Sekunden;
- optionales use_format zur Verbesserung/Formatierung von Prompt/Lyrics;
- optionale API-Key-Authentifizierung, die ausschließlich serverseitig konfiguriert werden darf.

**Wichtige Übersetzung:** HalDo-internes language muss im Backend auf ACE-Step vocal_language abgebildet werden. durationSeconds muss auf audio_duration abgebildet werden. BPM und gewünschtes Audioformat müssen bewusst übernommen werden. HalDos Song-Composer wählt 30–600 Sekunden; der Browserimport nimmt maximal 600 Sekunden und 20 MiB an. Ein Provider-Ergebnis über 20 MiB oder 10 Minuten muss kontrolliert abgewiesen werden. Ein gerendertes WAV-Master aus dem acht-taktigen Pattern-Mixdown bleibt derzeit auf höchstens 180 Sekunden beschränkt; das ist nicht dieselbe Grenze wie für importierte vollständige KI-Audiodateien.

### 4.3 Lyrics-Generierung und Stimme – keine falsche Gleichsetzung

Die dokumentierte ACE-Step-Route /format_input beschreibt das Verbessern/Formatieren eines bereits übergebenen Prompts und Liedtexts. Sie ist kein eindeutig dokumentierter, allgemeiner „schreibe ein vollständiges Lied zu einem leeren Prompt“-Endpunkt. Deshalb benötigt HalDos generateLyrics() entweder einen gesonderten, gesicherten LLM-Lyrics-Dienst oder einen klar getesteten Modellablauf, der tatsächlich neue Lyrics zurückgibt. format_input darf nicht als vollständiger Lyrics-Writer ausgegeben werden.

Die dokumentierten Basisparameter nennen vocal_language, aber keine verlässliche Garantie für weibliche/männliche Stimme, Duett oder Chor. HalDo darf diese Auswahl zunächst als Stilwunsch in Prompt/Metadaten übergeben; sie gilt erst nach echten Hörtests als unterstützt. Auch Kurmancî, Soranî, Badînî und Goranî/Hawramî müssen unabhängig mit Beispielen getestet werden.

### 4.4 Betriebsarchitektur

Der offizielle API-Server weist ausdrücklich auf eine In-Memory-Queue und In-Memory-Jobverwaltung hin und empfiehlt dafür uvicorn mit workers=1. Für eine erste selbst gehostete HalDo-Instanz ist daher ein einzelner API-Worker mit separater Authentifizierung, Queue-Limits, Nutzerkontingenten, Abbruch/Timeout und kontrolliertem Audio-Download vorzusehen. Ein skalierter Mehr-Worker-Betrieb braucht eine separate persistente Queue/Jobverwaltung oder eine dafür ausgelegte Architektur; mehrere unkoordinierte In-Memory-Worker dürfen nicht als zuverlässige gemeinsame Taskqueue behandelt werden.

### Offizielle Referenzen

- Projekt und Repository-Lizenzhinweis: https://github.com/ACE-Music/ACE-Step-1.5
- REST-API, Parameter, Taskstatus und Audio-Download: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md
- Installations-/Python-/VRAM-Anforderungen: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md
- GPU-Kompatibilität: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/GPU_COMPATIBILITY.md
- API-Server-Hinweis zur In-Memory-Queue / workers=1: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api_server.py

ACE-Step 1.5 bleibt ein Kandidat, kein in HalDo eingebundener oder laufender Dienst. Diese Prüfung ist eine Architekturgrundlage, keine Deployment- oder Qualitätsfreigabe.
## 5. Vorhandene Worker-Grenze – fail-closed (19.12.2026)

Der Cloudflare-Worker enthält nun die getrennten Routen:

- GET /api/haldo/music/v1/health
- POST /api/haldo/music/v1/lyrics
- POST /api/haldo/music/v1/songs

Die Health-Route antwortet absichtlich mit HTTP 503 und backend_not_configured. Lyrics- und Song-POSTs akzeptieren nur einen exakten same-origin Origin-Header; fehlender oder fremder Origin wird mit HTTP 403 abgewiesen. Auch bei same-origin antwortet der Worker weiterhin mit HTTP 503. Die Request-Bodies werden nicht gelesen und es erfolgt kein Provider-Aufruf. Nicht unterstützte Methoden liefern 405, unbekannte API-Pfade 404; API-Anfragen fallen nicht auf statische Assets zurück.

Wichtige Grenze: Diese Routen sind noch keine Authentifizierung und kein produktiver Provider. Der Worker hat weiterhin keine Benutzer-Sitzungen, CSRF-Ausgabe/-Prüfung, Identitätsprüfung, Rate-Limits, Kontingente, persistente Task-Queue, Audio-Download oder Secret-gebundene ACE-Step-/LLM-Anbindung. window.HalDoServices.music wird durch diese Änderung nicht bereitgestellt. Die Song-Studio-KI-Schaltflächen bleiben daher weiterhin deaktiviert; es werden keine Prompts oder Liedtexte übertragen. Es wurde nichts deployed und keine Provider-Zugangsdaten wurden eingerichtet.

## 6. Freigabegates vor einem echten KI-Provider

- [ ] Geschütztes Backend mit Authentifizierung, CORS, Rate-Limits, Kontingenten und Secret-Verwaltung.
- [ ] Asynchrones Task-Polling, Abbruch, Timeout und Providerfehler nachgewiesen.
- [ ] Fertige Audio-Bytes, Audio-MIME-Type, Dateigröße und Dauer im Browser geprüft.
- [ ] Import in IndexedDB, Arrangement-Clip, WAV-/MIDI-Export und Projekt-ZIP-Restore nachgewiesen.
- [ ] Männliche/weibliche Stimme, Duett, Chor und Instrumental mit echten Ausgaben bewertet; UI-Wünsche werden nicht als Garantie ausgegeben.
- [ ] Kurmancî, Soranî, Badînî, Deutsch, Englisch und weitere Zielsprachen mit tatsächlichen Lyrics-/Audio-Ausgaben getrennt geprüft.
- [ ] Persönliche Stimmgenerierung und Voice-Cloning bleiben bis zu gesonderter Einwilligungs-/Identitätsprüfung deaktiviert.

Bis diese Gates erfüllt sind, bleibt der Status sichtbar „KI-Audio-Dienst nicht verbunden“. Der lokale Instrumental-Entwurf bleibt als eigenständige, ehrliche Funktion verfügbar.

## 7. Song Studio Erweiterung: lange Songs, Profile und Künstleridentität (23.12.2026)

Die UI auf dem Arbeitszweig ergänzt den bestehenden music_studio_pro_v1-Entwurf um:

- **Erstellungswege:** automatisch aus einer Idee, Beschreibung/Text zu Song, zuerst Instrumental, zuerst Stimme, gesummte Melodie, Einzelspur-/MIDI-Vorlage, vorhandenen Song weiterentwickeln, einen Abschnitt ersetzen, Stilvarianten, Karaoke/Begleitung und Song verlängern/kürzen.
- **Musikbrief:** Stilrichtung, regionale Form, benutzerdefinierte Stilbeschreibung, Songaufbau, Abschnitt, Tonart, Taktart, Tempo und automatische Arrangement-Wünsche.
- **Gesangswünsche:** Lead, Duett, Gruppen-/Chorvarianten, Call-and-response, Lead/Backing; Stimmlage, Klangfarbe, Technik und Stimmenanzahl sind separate Felder. Diese Felder sind kreative Metadaten und keine Garantie, dass ein Provider alle Varianten erzeugt.
- **Regionale Katalogstruktur:** u. a. Arabesk, Türküler, Halay, Zeybek, Horon, Uzun Hava, Bozlak, Makam, Fasıl, Dengbêj, Kilam, Govend, Dabke, Tarab, Maqam, Sevdalinka und weitere globale Beispiele. Weltliche êzîdî-/gemeinschaftliche Musik ist als eigene Form getrennt; Qewl und Beyt sind ausdrücklich als sakral/geschützt markiert und benötigen angemessene fachliche Prüfung und Nutzungserlaubnis. Ein Katalogeintrag ist keine akustische Qualitäts- oder Authentizitätsfreigabe.
- **Bearbeitungsprofile:** vorhandene Presets für Êzîdî/Kurdish Fusion, Pop/Vocal, Cinematic und Electronic; Nutzer können die aktuelle Auswahl unter eigenem Namen speichern, erneut anwenden und im Projekt mitführen.
- **Künstlerbild:** wählbares persönliches Porträt aus PersonalPhotoLibrary mit dezenter Atem-/Lichtringanimation und Reduced-Motion-Unterstützung; der Studio-Button startet zusätzlich die gemeinsame `HalDo.LivingIdentity`-Engine mit animierter Human-/Cyborg-Figur (Atmung, Blinzeln, Sprechmund). Das Originalfoto selbst ist noch keine geriggte Gesichtsanimation und erhält keine Audio-/Phonem-Lippensynchronisation.

Die Audio-Import-/ZIP-Strecke akzeptiert im Arbeitszweig Audiodateien bis 20 MiB und 600 Sekunden. Die Langform-Wiedergabe behandelt den vollständigen Audio-Clip als einmaligen Abspielvorgang über die acht Pattern-Takte hinaus; sie startet einen fünf- oder zehnminütigen Song nicht nach acht Takten neu. Die lokale acht-taktige Synth-/Drum-Skizze bleibt dagegen begrenzt. Der Browser-WAV-Master-Render bleibt vorerst auf höchstens 180 Sekunden begrenzt; längere Songs können in der Audio-Bibliothek als unveränderte Originaldatei heruntergeladen werden.

**Nicht implementiert / nicht freigegeben:** Ein produktiver KI-Provider, echte neue KI-Gesangs- und Instrumental-Ausgaben, vollständige regionale Instrument-Samples, Abschnitts-/Instrument-Stem-Neugenerierung, MIDI-Import, Echtzeit-Voice-Conversion, Comping und echte Mehrspur-DAW-Automation. Die Provider-Schaltflächen bleiben ohne window.HalDoServices.music deaktiviert. Die Cloudflare-Worker-Routen bleiben im aktuellen Repository-Stand backend_not_configured; keine KI-Verbindung oder Veröffentlichung wird durch diese UI-Arbeit vorgetäuscht.

Vor einer echten Stimmvorlage/Voice-Cloning-Funktion sind konkrete Einwilligung, Herkunft, widerrufbare Speicherung, sicherer Zugriff und Löschpfad erforderlich. Eine reale Stimme einer anderen Person oder einer bekannten Sängerin/eines bekannten Sängers darf nicht ohne passende Erlaubnis nachgebildet werden.

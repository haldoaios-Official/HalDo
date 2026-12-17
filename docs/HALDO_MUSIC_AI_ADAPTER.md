# HalDo Musikstudio – sicherer KI-Song-Adaptervertrag

**Stand:** 17.12.2026  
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

Der Browser übergibt dieselben kreativen Parameter sowie instrumental und audioFormat: 'mp3'. Die Dauer liegt im UI zwischen 10 und 180 Sekunden. Die ausgewählten Instrumente werden als Liste stabiler IDs übergeben.

Zulässige Antworten:
- { audioBlob: Blob, fileName?: string }
- { audio: Blob | ArrayBuffer | TypedArray, fileName?: string, mimeType?: string }
- { audioUrl: string, mimeType?: string }, wobei die URL denselben Origin wie die HalDo-Seite haben muss.

Der Dienst muss die Generierung und das serverseitige Warten/Polling abschließen und fertige Audio-Bytes zurückgeben. Eine Task-ID, ein Fortschrittsobjekt oder ein „queued“-Status ist kein fertiger Song und darf nicht als Erfolg gemeldet werden.

Die Browser-App prüft Audio-MIME-Type und verwendet danach die vorhandene Decode-/Importstrecke. Die aktuelle Grenze bleibt 20 MiB und maximal 180 Sekunden. Erfolgreich decodierte Audiodateien werden lokal in IndexedDB abgelegt und als Audio-Clip in das Arrangement eingefügt. Ein fehlgeschlagener Import darf keinen Erfolg melden oder einen halbfertigen Clip hinterlassen.

## 3. Backend-Pflichten

1. Provider-URL, Zugangsdaten und API-Schlüssel bleiben ausschließlich serverseitig. Keine Secrets in index.html, App-JavaScript, LocalStorage, öffentlichen Branches oder Projekt-JSON.
2. Prompts und Liedtexte werden nur nach explizitem Klick an einen sichtbaren, verbundenen Dienst übermittelt.
3. Task-IDs serverseitig bis succeeded oder failed verfolgen. Timeout, Abbruch, Providerfehler und leere Audiodaten müssen als Fehler sichtbar bleiben.
4. Eine fertige Audiodatei mit korrekten Bytes, MIME-Type, Länge und Dauer zurückgeben. Die vorhandenen Grenzen 20 MiB und 180 Sekunden respektieren.
5. Nutzerdaten und Outputs nicht ohne ausdrückliche Zustimmung für Voice-Training, Voice-Cloning oder andere Zwecke wiederverwenden.
6. Sprachunterstützung separat messen. Eine Modellangabe „50+ Sprachen“ ist kein Beweis für Kurmancî, Soranî, Badînî oder Goranî/Hawramî. Gesangsform (weiblich, männlich, Duett, Chor) ist zunächst eine Anforderung, keine garantierte Ausgabe.

## 4. Modellkandidat – noch nicht integriert

ACE-Step 1.5 bleibt ein möglicher selbst gehosteter Text-to-Music-Kandidat, aber kein in HalDo eingebundener oder laufender Dienst. Vor einem Deployment müssen die offizielle API-Version, Modelllizenz, Hardware-/Speicherbedarf, Task-Polling, MP3-Ausgabe und die tatsächliche Sprach-/Vocalqualität geprüft werden.

- https://github.com/ACE-Music/ACE-Step-1.5
- https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md
- https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INFERENCE.md
- https://huggingface.co/docs/diffusers/api/pipelines/ace_step

## 5. Freigabegates vor einem echten KI-Provider

- [ ] Geschütztes Backend mit Authentifizierung, CORS, Rate-Limits, Kontingenten und Secret-Verwaltung.
- [ ] Asynchrones Task-Polling, Abbruch, Timeout und Providerfehler nachgewiesen.
- [ ] Fertige Audio-Bytes, Audio-MIME-Type, Dateigröße und Dauer im Browser geprüft.
- [ ] Import in IndexedDB, Arrangement-Clip, WAV-/MIDI-Export und Projekt-ZIP-Restore nachgewiesen.
- [ ] Männliche/weibliche Stimme, Duett, Chor und Instrumental mit echten Ausgaben bewertet; UI-Wünsche werden nicht als Garantie ausgegeben.
- [ ] Kurmancî, Soranî, Badînî, Deutsch, Englisch und weitere Zielsprachen mit tatsächlichen Lyrics-/Audio-Ausgaben getrennt geprüft.
- [ ] Persönliche Stimmgenerierung und Voice-Cloning bleiben bis zu gesonderter Einwilligungs-/Identitätsprüfung deaktiviert.

Bis diese Gates erfüllt sind, bleibt der Status sichtbar „KI-Audio-Dienst nicht verbunden“. Der lokale Instrumental-Entwurf bleibt als eigenständige, ehrliche Funktion verfügbar.

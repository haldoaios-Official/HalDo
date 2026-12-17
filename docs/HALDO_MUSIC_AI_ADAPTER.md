# HalDo Music Studio — KI-Song-Adaptervertrag

**Stand:** 17.12.2026  
**Aktives Studio-Modul:** \`HalDo/apps/music-studio-pro/music-studio-pro.js\`  
**Status:** UI und lokaler Instrumental-Kompositionsweg vorhanden; ein echter KI-Musikprovider ist noch nicht verbunden.

## 1. Was der Browser bereits kann

- Songidee und eigene Lyrics bearbeiten und gemeinsam mit Sprache, Genre, Stimmung, Gesangswunsch, Instrumenten, BPM und Länge im lokalen HalDo-Projekt speichern.
- Einen lokalen, deterministischen Instrumental-Entwurf aus dem Text ableiten: vier editierbare Patterns (Intro, Strophe, Refrain, Bridge), einen vollständigen Acht-Takt-Ablauf und Piano-Roll-Noten.
- Den Entwurf mit der vorhandenen Web-Audio-Engine abspielen und über den bestehenden WAV-/MIDI-Workflow exportieren.
- Eine vom KI-Backend gelieferte Audiodatei über dieselbe bestehende Audio-Import-, IndexedDB-, Arrangement- und Projekt-ZIP-Kette übernehmen.

**Wichtig:** Der lokale Text-zu-Instrumental-Weg erzeugt keine gesungene Stimme. Die bestehende Spur „Vocal Synth“ ist ein Synthesizer und kein KI-Sänger. KI-Lyrics und KI-Audio sind nur aktiv, wenn ein sicherer Dienstadapter verbunden ist.

## 2. Browser-Adapter

Der aktive Code prüft ausschließlich diese Schnittstelle:

\`\`\`js
window.HalDoServices = window.HalDoServices || {};
window.HalDoServices.music = {
  async generateLyrics(request) {
    // Promise<string> oder Promise<{ lyrics: string }>
  },
  async generateSong(request) {
    // Promise<{ audioBlob: Blob, fileName?: string, mimeType?: string }>
  }
};
\`\`\`

### \`generateLyrics(request)\`

Eingabe:

- \`prompt\`: Songidee des Nutzers
- \`genre\`, \`language\`, \`mood\`, \`voice\`: gewünschte kreative Parameter

Rückgabe: nichtleerer Liedtext als String oder als \`{ lyrics }\`. Der Browser begrenzt gespeicherte Lyrics auf 12.000 Zeichen.

### \`generateSong(request)\`

Eingabe:

- \`prompt\`, \`lyrics\`, \`genre\`, \`language\`, \`mood\`, \`voice\`, \`instruments\`
- \`bpm\`, \`durationSeconds\` (30–180), \`instrumental\`
- \`audioFormat: "mp3"\`

Rückgabe: eine fertige Audiodatei als \`audioBlob\` (Blob) oder \`audio\` (Blob/ArrayBuffer), optional mit \`fileName\` und \`mimeType\`.

Der Adapter muss die Generierung und das serverseitige Warten/Polling abschließen, bevor er die Audiodatei zurückgibt. Der Browser akzeptiert nur ein fertiges Audio-Blob/ArrayBuffer, importiert es über die bestehende Decode-/Prüfpipeline und legt es lokal in IndexedDB ab. Eine Server-Task-ID allein ist kein fertiger Song und darf nicht als Erfolg gemeldet werden.

## 3. Backend-Pflichten

1. Provider-URL, Zugangsdaten und API-Schlüssel ausschließlich serverseitig halten. Keine Secrets in \`index.html\`, App-JavaScript, LocalStorage, öffentlichen Branches oder Projekt-JSON.
2. Generierung nur nach explizitem Klick auf „KI-Song mit Gesang generieren“ starten. Songidee und Lyrics sind private Inhalte; Übermittlung muss sichtbar und dem Nutzer zurechenbar sein.
3. Task-IDs serverseitig bis zum Status \`succeeded\` oder \`failed\` verfolgen. Bei Fehler, Timeout oder leerem Audio darf kein Erfolg vorgetäuscht werden.
4. Eine Audiodatei mit korrektem MIME-Type und vollständigen Bytes zurückgeben. Die bestehende Browser-Importgrenze ist aktuell 20 MiB und maximal 180 Sekunden.
5. Nutzerdaten, Prompts und Outputs nicht ohne ausdrückliche Zustimmung für Voice-Training, Cloning oder andere Zwecke wiederverwenden.
6. Zielsprachen getrennt bewerten. Eine Modellangabe „50+ Sprachen“ ist kein Beweis für Kurmancî, Soranî, Badînî oder Gorani/Hawrami.

## 4. ACE-Step 1.5 als prüfbarer Kandidat

ACE-Step 1.5 ist ein möglicher selbst gehosteter Text-to-Music-Kandidat, aber **kein in HalDo eingebundener oder laufender Dienst**. Die offizielle API dokumentiert die Einreichung und Abfrage asynchroner Generationstasks sowie Eingaben für Musikbeschreibung, Lyrics, Sprache, Tempo und Audioformat:

- Projekt-API: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md
- Inferenzparameter: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INFERENCE.md
- Diffusers-Pipeline: https://huggingface.co/docs/diffusers/api/pipelines/ace_step

Die ACE-Step-API-Beispiele verwenden je nach bereitgestelltem Server unter anderem \`POST /release_task\` und \`POST /query_result\`; die Diffusers-Pipeline beschreibt Textprompts und optionale Lyrics. Die HalDo-Integration darf deshalb nicht annehmen, dass ein Task-Request sofort Audiodaten enthält. Der Serveradapter muss die konkrete installierte ACE-Step-API-Version prüfen und das fertige Ergebnis herunterladen.

**Längen-/Formatgrenze:** ACE-Step kann längere 48-kHz-Stereo-Ergebnisse erzeugen; das aktive HalDo-Studio importiert derzeit jedoch nur Audio bis 180 Sekunden und 20 MiB. Deshalb fordert der UI-Adapter zunächst MP3 und maximal 180 Sekunden an. Für längere Songs braucht HalDo zuerst eine geprüfte Erweiterung seiner Audio- und ZIP-Grenzen.

## 5. Freigabegates vor einem echten KI-Provider

- [ ] Backend-Deployment/URL und Secret-Verwaltung vorhanden.
- [ ] Authentifizierung, CORS, Rate-Limits, Nutzerkontingente und Missbrauchsschutz geprüft.
- [ ] Asynchrones Task-Polling, Abbruch, Timeout und Providerfehler getestet.
- [ ] Fertige Audiodaten mit echten Bytes, MIME-Type, Länge und Dauer verifiziert.
- [ ] Männliche/weibliche Stimme, Duett, Chor und Instrumental als Qualitätswunsch geprüft; keine Garantie aus UI-Auswahl ableiten.
- [ ] Kurmancî, Soranî, Badînî, Deutsch, Englisch und weitere Zielsprachen mit tatsächlichen Lyrics-/Audio-Ausgaben einzeln bewertet.
- [ ] Lokaler WAV-/MIDI-Export, Audioimport, Projekt-ZIP-Export und Restore nach KI-Audioimport erneut ausgeführt.

Solange diese Gates nicht bestanden sind, bleibt der Status sichtbar **„KI-Audio-Dienst nicht verbunden“**. Der lokale Instrumental-Entwurf bleibt als eigenständige, ehrliche Funktion verfügbar.

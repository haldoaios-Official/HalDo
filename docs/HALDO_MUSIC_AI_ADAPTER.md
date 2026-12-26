# HalDo Musikstudio – sicherer KI-Song-Adaptervertrag

**Stand:** 25.12.2026  
**Aktives Modul:** HalDo/apps/music-studio-pro/music-studio-pro.js  
**Status (25.12.2026):** Song-Composer, gemeinsamer ACE-Step-1.5-Provideradapter und lokale HalDo-Loopback-Bridge sind über PR #378 in `main` integriert. Die Browser-/Bridge-Vertragsstrecke ist automatisiert geprüft. Der Modellserver ist auf dem Nutzerrechner jedoch noch nicht als installiert, gestartet und mit geladenem DiT-Modell bestätigt; deshalb ist dort noch kein echter KI-Song nachgewiesen. Ein separater Lyrics-Dienst ist optional und nicht standardmäßig vorkonfiguriert.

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

### Abbruch und Fensterschluss

Jeder Aufruf erhält zusätzlich `request.signal` als standardkonformes `AbortSignal`. Der Provider soll bei `signal.aborted === true` den laufenden Auftrag abbrechen, Remote-Tasks nach Möglichkeit serverseitig stornieren und Ressourcen freigeben. Der Browser bricht Lyrics- und Audio-Aufträge beim Schließen des zugehörigen Musikstudiofensters ab. Der same-origin Audio-Download erhält dasselbe Signal; ein laufender Stream wird bei Abbruch beendet.

Ein Provider muss trotzdem verspätete Antworten sicher behandeln: Der Browser ignoriert jedes Ergebnis nach Fensterschluss oder Abbruch und speichert dann weder Lyrics noch Audio-Assets/Arrangement-Clips. Abort ist kooperativ; der Backend-Dienst muss die Abbruchanforderung an seine Jobverwaltung weiterreichen. Ein Browser-Abort allein garantiert nicht, dass ein externer Modelljob bereits beendet wurde.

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

Die Browser-App prüft Audio-MIME-Type und verwendet danach die vorhandene Decode-/Importstrecke. Audio-URLs werden mit `redirect: 'error'` geladen; auch die finale Response-URL muss denselben Origin behalten. Weiterleitungen werden vor einem Abruf des fremden Ziels abgewiesen. Die 20-MiB-Grenze wird über `Content-Length` und zusätzlich beim Stream-Lesen durchgesetzt, bevor der vollständige Download als Blob materialisiert wird. Die aktuelle Audio-Asset-Grenze beträgt 20 MiB und maximal 600 Sekunden pro Datei. Der Browser-WAV-Mixdown rendert bis zu 600 Sekunden in 12-Sekunden-Segmenten mit 3,5 Sekunden Vorlauf; die Pattern-Timeline unterstützt bis zu 600 tempoabhängige Takte in 32-Takt-Seiten. Erfolgreich decodierte Audiodateien werden lokal in IndexedDB abgelegt und als Audio-Clip in das Arrangement eingefügt. Ein fehlgeschlagener Import darf keinen Erfolg melden oder einen halbfertigen Clip hinterlassen.

## 3. Backend-Pflichten

1. Provider-URL, Zugangsdaten und API-Schlüssel bleiben ausschließlich serverseitig. Keine Secrets in index.html, App-JavaScript, LocalStorage, öffentlichen Branches oder Projekt-JSON.
2. Prompts und Liedtexte werden nur nach explizitem Klick an einen sichtbaren, verbundenen Dienst übermittelt.
3. Task-IDs serverseitig bis succeeded oder failed verfolgen. Timeout, Abbruch, Providerfehler und leere Audiodaten müssen als Fehler sichtbar bleiben.
4. Eine fertige Audiodatei mit korrekten Bytes, MIME-Type, Länge und Dauer zurückgeben. Die Grenzen von 20 MiB und 600 Sekunden pro Audio-Asset respektieren; der lokale WAV-Mixdown darf bis zu 600 Sekunden lang sein und wird segmentweise gerendert.
5. Nutzerdaten und Outputs nicht ohne ausdrückliche Zustimmung für Voice-Training, Voice-Cloning oder andere Zwecke wiederverwenden.
6. Sprachunterstützung separat messen. Eine Modellangabe „50+ Sprachen“ ist kein Beweis für Kurmancî, Soranî, Badînî oder Goranî/Hawramî. Gesangsform (weiblich, männlich, Duett, Chor) ist zunächst eine Anforderung, keine garantierte Ausgabe.

## 4. ACE-Step 1.5 – integrierter lokaler Provideradapter (Modellserver separat)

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

**Wichtige Übersetzung:** HalDo-internes language muss im Backend auf ACE-Step vocal_language abgebildet werden. durationSeconds muss auf audio_duration abgebildet werden. BPM und gewünschtes Audioformat müssen bewusst übernommen werden. HalDos Browserimport akzeptiert maximal 600 Sekunden pro Audio-Asset und 20 MiB; der lokale WAV-Mixdown unterstützt bis zu 600 Sekunden durch segmentweises Rendering. Die Pattern-Timeline unterstützt bis zu 600 Takte, wird in 32-Takt-Seiten angezeigt und ist bei jedem Tempo auf höchstens 10 Minuten begrenzt. Längere oder größere ACE-Step-Ausgaben müssen serverseitig begrenzt oder vor Übergabe kontrolliert abgewiesen werden.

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

ACE-Step 1.5 ist über den gemeinsamen Provideradapter in HalDo eingebunden. Ein laufender lokaler Modellserver ist davon getrennt: Auf dem Zielrechner ist er noch nicht nachweislich installiert, gestartet oder mit geladenem Modell geprüft. Diese Recherche ist keine Deployment- oder Qualitätsfreigabe.
## 5. Vorhandene Worker-Grenze – fail-closed (19.12.2026)

Der Cloudflare-Worker enthält nun die getrennten Routen:

- GET /api/haldo/music/v1/health
- POST /api/haldo/music/v1/lyrics
- POST /api/haldo/music/v1/songs

Die Health-Route antwortet absichtlich mit HTTP 503 und backend_not_configured. Lyrics- und Song-POSTs akzeptieren nur einen exakten same-origin Origin-Header; fehlender oder fremder Origin wird mit HTTP 403 abgewiesen. Auch bei same-origin antwortet der Worker weiterhin mit HTTP 503. Die Request-Bodies werden nicht gelesen und es erfolgt kein Provider-Aufruf. Nicht unterstützte Methoden liefern 405, unbekannte API-Pfade 404; API-Anfragen fallen nicht auf statische Assets zurück.

Wichtige Grenze: Diese Routen sind noch keine Authentifizierung und kein produktiver Provider. Der Worker hat weiterhin keine Benutzer-Sitzungen, CSRF-Ausgabe/-Prüfung, Identitätsprüfung, Rate-Limits, Kontingente, persistente Task-Queue, Audio-Download oder Secret-gebundene ACE-Step-/LLM-Anbindung. window.HalDoServices.music wird durch diese Änderung nicht bereitgestellt. Die Song-Studio-KI-Schaltflächen bleiben daher weiterhin deaktiviert; es werden keine Prompts oder Liedtexte übertragen. Es wurde nichts deployed und keine Provider-Zugangsdaten wurden eingerichtet.

## 6. Freigabegates für produktive Cloud-/Hosted-Provider

- [ ] Geschütztes Backend mit Authentifizierung, CORS, Rate-Limits, Kontingenten und Secret-Verwaltung.
- [ ] Asynchrones Task-Polling, Abbruch, Timeout und Providerfehler nachgewiesen.
- [ ] Fertige Audio-Bytes, Audio-MIME-Type, Dateigröße und Dauer im Browser geprüft.
- [ ] Import in IndexedDB, Arrangement-Clip, WAV-/MIDI-Export und Projekt-ZIP-Restore nachgewiesen.
- [ ] Männliche/weibliche Stimme, Duett, Chor und Instrumental mit echten Ausgaben bewertet; UI-Wünsche werden nicht als Garantie ausgegeben.
- [ ] Kurmancî, Soranî, Badînî, Deutsch, Englisch und weitere Zielsprachen mit tatsächlichen Lyrics-/Audio-Ausgaben getrennt geprüft.
- [ ] Persönliche Stimmgenerierung und Voice-Cloning bleiben bis zu gesonderter Einwilligungs-/Identitätsprüfung deaktiviert.

**Lokaler Betrieb:** Der Adapter und die Loopback-Bridge sind vorhanden. Bis ACE-Step 1.5 auf dem Zielrechner installiert, gestartet und mit geladenem DiT-Modell durch den HalDo-Healthcheck bestätigt wurde, bleibt die KI-Audio-Schaltfläche gesperrt. Die Browser-Fixtures simulieren Providerantworten und erzeugen keinen echten Song.

**Cloud-/Hosted-Betrieb:** Die Gates oben bleiben zusätzlich erforderlich, bevor ein gemeinsamer öffentlicher oder entfernter KI-Dienst produktiv bereitgestellt wird. Die lokale Bridge ist kein Ersatz für Benutzer-Authentifizierung, Kontingente und Secret-Verwaltung eines Cloud-Dienstes.

## ACE-Step Async API Adapter (24.12.2026)

Der serverseitige Adapter `worker/providers/ace-step.js` setzt den offiziellen asynchronen Taskablauf um: Auftrag einreichen, Task-Status abfragen und finale MP3-Bytes erst nach Status succeeded herunterladen. Der Browser bleibt vom Provider getrennt; der Adapter nutzt nur Worker-Environment-Secrets.

Ein Song ohne vom Nutzer eingegebene Lyrics verwendet den ACE-Step Sample-Workflow für die Songdaten. Das darf nicht mit einer separaten Funktion `generateLyrics()` gleichgesetzt werden. Ein dedizierter Lyrics Writer bleibt eine gesonderte, noch offene Providerfähigkeit.

Der Vertragstest `scripts/test-ace-step-provider.mjs` prüft Feldmapping, Submission, laufende/fehlgeschlagene/erfolgreiche Tasks, verschachteltes Ergebnis-JSON, Same-Origin-Dateipfade, Redirect-Ablehnung, Audio-MIME, Dateisignatur, Größenbegrenzung und Abort.

**Status nach PR #378:** Gemeinsamer ACE-Step-Async-Adapter, lokale Loopback-Bridge, Browserclient und deterministische Vertrags-/Chromium-Tests sind in `main` integriert. Auf dem Zielrechner ist kein laufender ACE-Step-Server mit geladenem Modell bestätigt; echte Songgenerierung und Klang-/Sprachqualität bleiben deshalb vor Ort abzunehmen. Der Cloudflare-Worker bleibt unabhängig davon fail-closed und ist kein produktiver Musikdienst.



## Authenticated Music job API groundwork (26.12.2026)

The Worker now has a code-level Music job API in `worker/media-job-api.js`, routed through the existing shared job ledger/outbox:

- `POST /api/haldo/music/v1/songs`: active session + CSRF, same-origin, bounded request, approved provider connection/model, encrypted prompt/lyrics, idempotency and tenant estimated-budget/daily/active-job limits.
- `GET /api/haldo/music/v1/jobs/{jobId}`: owner-scoped status.
- `GET /api/haldo/music/v1/jobs/{jobId}/result`: owner-scoped private MP3 stream after the consumer has persisted a successful private-media record. Read-only GETs still require the active session; they allow a missing Origin header and reject an explicitly foreign one.

This supersedes the older Section 5 description that every Music route was only a static 503 stub: the `/songs` and job routes now delegate to the new module when a D1 binding is present. With the current repository Wrangler configuration, D1 is not bound, so the route remains unavailable and returns 503 without consuming a submission body. The Health route remains 503 and `/lyrics` remains unavailable; ACE-Step's song sample mode is not represented as a separate Lyrics Writer.

Protected cultural forms require a server-owned `HALDO_CULTURAL_FORM_POLICY_JSON` policy; a browser flag cannot approve a form. Cost is a conservative estimated reservation, not the provider's final cost or billing reconciliation. The API also enforces a rolling per-user/per-tenant window of five successfully persisted jobs per 60 seconds by default, configurable through `HALDO_MEDIA_USER_PER_MINUTE_JOB_LIMIT` (1–30). This does not rate-limit IPs or failed login/request attempts; IP-level abuse controls and failed-attempt throttling remain separate work.

**Release boundary:** This API is not yet connected to `window.HalDoServices.music`, no reviewed login/session issuer or CSRF bootstrap exists, the D1/Queue/Cron/private-R2 bindings and Worker Secrets are not provisioned, and no live ACE-Step inference or real output round-trip has been proven. `scripts/test-media-job-api.mjs` uses synthetic fixtures only. Do not enable the Song button or report live AI generation until a real authenticated end-to-end song has been created and imported into the existing Music Studio project/Arrangement flow.


The API now also requires two explicit operator gates, `HALDO_MEDIA_GENERATION_ENABLED=true` and `HALDO_MEDIA_QUEUE_DISPATCH_ENABLED=true`, in addition to the Worker bindings and secrets. They are intentionally absent from the repository configuration and must remain off until the complete authenticated dispatch path is reviewed and tested.

Prompt-only sample jobs and non-instrumental requests with explicit `thinking=true` additionally require `ACE_STEP_5HZ_ADDON_READY=true`; without it, the API rejects the request before creating a job. User-supplied lyrics with `thinking=false` and instrumental-only requests remain on the DiT path and do not require the add-on. The provider adapter suppresses the thinking flag for instrumentals. This setting is an operator assertion, not automatic model detection, and may be enabled only after the add-on is installed, loaded and independently health-checked.

## Lokale Bridge: tabübergreifende Songjob-Begrenzung (26.12.2026)

Die lokale Loopback-Bridge akzeptiert jetzt höchstens **einen aktiven Song-Audiojob pro laufendem Bridge-Prozess**. Die Sperre wird serverseitig vor dem Lesen des zweiten Song-Request-Bodys gesetzt. Ein weiterer Request erhält HTTP `429`, den stabilen Fehlercode `song_generation_in_progress` und `Retry-After: 5`; er wird nicht an ACE-Step weitergeleitet.

Die Slot-Freigabe erfolgt in einem `finally`-Pfad, also auch bei ungültigem JSON, Modell-/Providerfehler, Timeout oder Abbruch. Das schützt vor parallelen Aufträgen aus mehreren Browserfenstern; die UI-Sperre allein wäre dafür kein ausreichender Schutz.

**Grenze:** Der Zähler ist absichtlich pro lokalem Node-Prozess. Er ist weder ein mandantenfähiger Cloud-Quota-Dienst noch eine verteilte Sperre über mehrere Bridge-Prozesse oder Rechner. Für Hosted-Jobs bleibt ausschließlich die gemeinsame atomare D1-Job-/Outbox-Architektur zuständig. `scripts/test-haldo-music-ai-bridge.mjs` hält einen synthetischen ACE-Step-Submit künstlich offen und prüft, dass ein zweiter Request mit 429 stoppt, genau ein Providerjob angelegt wird und der erste Song weiterhin regulär als Audio-Bytes zurückkommt.

## Lokale 5Hz-Modellinitialisierung: Parallelstarts blockiert (26.12.2026)

Das Herunterladen und Initialisieren eines ACE-Step-5Hz-Language-Models ist ein speicher- und GPU-intensiver Vorgang. Die lokale Bridge erlaubt deshalb nur eine aktive Initialisierung pro Node-Prozess. Die Sperre greift vor dem Einlesen eines zweiten Request-Bodys und gilt über alle Tabs/Fenster, die dieselbe Loopback-Bridge verwenden.

Ein paralleler `POST /api/music/language-model/init` erhält HTTP `429`, den stabilen Code `acestep_lm_initialization_in_progress` und `Retry-After: 10`; er löst keinen zweiten `/v1/init`-Aufruf gegen ACE-Step aus. Der lokale Browser-Adapter übersetzt den Status in einen verständlichen Hinweis, dass das Modell bereits in einem anderen HalDo-Fenster geladen wird.

Die Slot-Freigabe erfolgt mit `finally`, auch wenn Body-Parsing, Modellinitialisierung, Healthcheck oder Provideraufruf fehlschlagen. Ein Erfolg wird weiterhin nur gemeldet, wenn ein anschließender Healthcheck exakt das gewünschte geladene 5Hz-Modell bestätigt.

**Grenze:** Der Guard gilt pro Bridge-Prozess. Er ist keine verteilte Sperre zwischen mehreren lokalen Bridge-Prozessen, Windows-Benutzern oder Rechnern und ersetzt keine Cloud-Quota. `scripts/test-haldo-music-ai-bridge.mjs` verzögert den synthetischen ACE-Step-`/v1/init`-Aufruf und beweist, dass ein zweiter Browser-Request mit 429 abgewiesen wird, während der erste Init-Aufruf genau einmal erfolgreich verifiziert wird. Der Test prüft zusätzlich den Fehlerpfad: Nach einem HTTP-502, weil der Provider das geladene Modell nicht bestätigt, wird ein zweiter Init zugelassen, erreicht ACE-Step genau einmal und gilt erst nach erfolgreichem Healthcheck als bereit.


## Einheitliche Musikdienst-Auswahl im Studio (26.12.2026)

Das native Musikstudio löst Lyrics- und Audiofähigkeiten getrennt auf. `window.HalDoServices.music` ist der gemeinsame HalDo-Dienst und erhält Vorrang, wenn er die angeforderte Methode tatsächlich anbietet. `window.HalDoServices.musicLocal` bleibt ein capability-spezifischer Fallback für Funktionen, die der gemeinsame Dienst noch nicht bereitstellt. Der lokale Adapter darf sich aus Legacy-Gründen weiterhin als `music` aliasieren, solange kein gemeinsamer Dienst registriert ist. Die 5Hz-Modellinitialisierung und lokale Bridge-Diagnose bleiben ausdrücklich an `musicLocal` gebunden.

Der native Chromium-Vertragstest hält jetzt absichtlich zwei verschiedene Dienste gleichzeitig registriert: einen unified Dienst und einen lokalen Fallback, dessen Generierungsfunktionen bei versehentlicher Auswahl sofort fehlschlagen. Lyrics und Audio müssen den unified Dienst aufrufen; die Testassertion verlangt null lokale Fallback-Aufrufe. Das ist ein Provider-Routing-Vertragsnachweis, kein Nachweis einer aktiven Anmeldung oder eines echten Cloud-Provideraufrufs. Die authentifizierte Cloud-Job-API wird weiterhin erst nach einem vollständigen Session-/CSRF-Lifecycle eingebunden.


## Lokale Lyrics-Bridge: Parallelstarts und Provider-Timeout geschützt (26.12.2026)

Der lokale Lyrics-Endpunkt erlaubt pro laufendem Bridge-Prozess höchstens eine aktive Provideranfrage. Ein zweiter paralleler `POST /api/music/lyrics` erhält HTTP `429`, den Fehlercode `lyrics_generation_in_progress` und `Retry-After: 5`; die Ablehnung erfolgt vor dem Lesen eines weiteren Request-Bodys und damit vor einem zweiten Provideraufruf. Der Guard gilt über Browser-Tabs/Fenster, die dieselbe Loopback-Bridge verwenden.

Die Lyrics-Anfrage nutzt dasselbe konfigurierte Bridge-Zeitlimit wie die übrigen lokalen Generierungsjobs. Bei Ablauf wird der Provider-Fetch abgebrochen und HTTP `504 lyrics_generation_timeout` geliefert. Ein Browserabbruch wird als `499 lyrics_generation_aborted` behandelt, soweit die Antwortverbindung noch besteht. Die Sperre wird in `finally` nach Erfolg, fehlerhaftem JSON, Providerfehler, Timeout oder Abbruch freigegeben.

`scripts/test-haldo-music-ai-bridge.mjs` verzögert den synthetischen Lyrics-Provider, prüft den parallelen 429-Pfad ohne zweiten Provideraufruf und weist anschließend nach, dass auch ein Provider-HTTP-500 den Slot freigibt und der unmittelbar folgende Retry wieder erfolgreich ist. Dies sind lokale Bridge-Vertragstests mit synthetischen Antworten, kein Nachweis eines realen Lyrics-Anbieters oder echter Songproduktion.

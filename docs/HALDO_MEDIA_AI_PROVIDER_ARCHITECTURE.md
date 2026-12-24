# HalDo Media AI – Provider- und Generierungsarchitektur

**Stand:** 24.12.2026  
**Geltungsbereich:** HalDo Musik Studio Pro, HalDo Video Studio Pro, gemeinsamer Cloudflare Worker und vorhandene Medien-/Timeline-Importe  
**Status:** Adapterverträge und UI-Grundlagen vorhanden; produktive Modell-/Provider-Anbindung noch nicht freigegeben.

## 1. Leitregel

**Ein HalDo. Eine gemeinsame Medienarchitektur. Echte Medienbytes.**

Musik-KI, gesungene Vocals, normale Text-to-Speech-Ausgabe, Video-KI und klassischer Timeline-Export sind unterschiedliche Funktionen. Keine davon darf eine andere vortäuschen:

- TTS spricht eine Begrüßung; es erzeugt keinen KI-Gesang.
- Der lokale Musik-Komponist baut editierbare Synth-/Drum-Patterns; er ist kein vollständiger KI-Songgenerator.
- Der vorhandene Video-Editor importiert, schneidet und rendert lokale Quellen; ein erfolgreicher WebM-Export ist keine KI-Videogenerierung.
- Ein Provider-Job mit Status `queued` oder einer Task-ID ist kein fertiges Medium. Ein Erfolg wird erst gemeldet, wenn die finalen Audio-/Videodaten abgerufen, validiert, decodiert und in die bestehende App-Pipeline übernommen wurden.

## 2. Gemeinsame Produktionspipeline

1. **Kreative Eingabe:** Prompt, Sprache, Stil, Dauer, Format, Referenzbild/-ton und Einwilligung werden im Studio bearbeitbar festgehalten.
2. **Authentifizierter Auftrag:** Der Browser sendet nach ausdrücklichem Klick an den HalDo-Worker. Sessions, Origin, CSRF, Tenant-Rechte, Limits und Quotas werden serverseitig geprüft.
3. **Private Medienablage:** Referenzen werden größen-/MIME-geprüft und tenantgebunden privat gespeichert. Öffentlich zugängliche Provider-Dateipfade sind nicht zulässig.
4. **Provider-Job:** Der Worker hält die Anbieter-Secrets serverseitig, startet den Auftrag und führt Status-Polling, Timeout, Abbruch, Idempotenz und Fehlerbehandlung durch.
5. **Finale Medienbytes:** Nur ein erfolgreich abgeschlossener Job liefert Audio-/Video-Bytes. Diese werden auf tatsächlichen Inhalt, MIME, Größe, Dauer, Container und erlaubten Download-Origin geprüft.
6. **Bestehender HalDo-Import:** Musik wird über den vorhandenen Audio-Decoder, IndexedDB-Medienbestand und Arrangement-Clip-Pfad übernommen. Video wird über `VideoStudio.probeFile()` decodiert und als Clip in die vorhandene Timeline eingesetzt.
7. **Projekttransfer:** Projekte behalten die vorhandenen JSON-/ZIP-Transferverträge. Medienbytes müssen bei einem Export ausdrücklich eingebettet und beim Restore verifiziert werden.

Es entsteht kein zweiter Fenster-Manager, keine zweite Timeline und keine zweite Medienbibliothek.

## 3. Video-KI – aktueller Browservertrag

Das Video Studio bietet jetzt Text-zu-Video, Bild-zu-Video und Audio-zu-Video als UI-Modi. Der gemeinsame Browser-Vertrag lautet:

```js
window.HalDoServices = window.HalDoServices || {};
window.HalDoServices.video = {
  async generateVideo(request) {
    // Request: mode, prompt, durationSeconds, aspectRatio, resolution,
    // synchronizedAudio, optional referenceImage/referenceAudio Files, AbortSignal
    // Resolve only with { videoBlob: Blob, fileName?, mimeType? }
    // or { videoUrl: same-origin URL, fileName?, mimeType? }
  }
};
```

Der Request enthält `mode`, `prompt`, `durationSeconds`, `aspectRatio`, `resolution`, `synchronizedAudio`, optional `referenceImage: File` oder `referenceAudio: File` und ein `AbortSignal`. Die UI sendet diese Angaben ausschließlich nach ausdrücklichem Klick. Die App akzeptiert nur fertige Video-Bytes oder eine same-origin Video-URL. Ein Job-Identifier oder `queued`-Status ist niemals ein fertiger Clip.

Fertige Medien werden mit MIME-Prüfung, Origin-Prüfung und Größenbegrenzung heruntergeladen, vom vorhandenen Videoelement decodiert und anschließend über denselben Importpfad als normaler Clip in die bestehende Timeline eingefügt. Der Clip kann danach verschoben, geteilt, getrimmt, stummgeschaltet und gemeinsam mit dem Projekt exportiert werden. Referenzmedien sind auf 25 MiB, generierte Videoausgaben auf 100 MiB begrenzt.

### Worker-Grenze (noch nicht produktiv)

Reservierte Routen:

- `GET /api/haldo/video/v1/health`
- `POST /api/haldo/video/v1/generate`
- `GET /api/haldo/video/v1/jobs/{id}`
- `GET /api/haldo/video/v1/jobs/{id}/result`

Die Routen antworten absichtlich mit `503 backend_not_configured`, solange Authentifizierung, CSRF, Quotas, persistente Jobverwaltung, private Medienablage und Provider-Secrets fehlen. Fremde/Origin-lose Requests werden vor dem Lesen des Request-Bodys abgewiesen. Es wurde kein Provider-Key gespeichert und nichts zu einem Anbieter hochgeladen.

## 4. Video-Modellkandidat: LTX-2.5

Die aktuelle offizielle LTX-Dokumentation beschreibt `ltx-2-5-fast` für schnelle Iterationen und `ltx-2-5-pro` für höhere Ausgabefidelity. Die Modelldokumentation nennt Text-, Bild- und Audio-zu-Video, Quer-/Hoch-/Quadrat-/weitere Seitenverhältnisse und Auflösungen bis 4K. Die verfügbaren Dauer-/FPS-Kombinationen sind modell- und auflösungsabhängig; die HalDo-Auswahl darf Providergrenzen deshalb nicht als feste Garantie ausgeben.

Die gehostete LTX-API arbeitet asynchron: Auftrag abschicken, Job-ID speichern, Status pollen und erst nach `completed` die Result-URL abrufen. Die API nutzt Bearer-Token-Authentifizierung und wird separat über die LTX Console abgerechnet. LTX-2.5 Audio-zu-Video kann eine Audioquelle als primäres Timing-/Inhaltssignal nutzen und synchronisierte Bildsequenzen erzeugen.

Offizielle Referenzen (Abruf 24.12.2026):

- Modell und Parameter: https://docs.ltx.io/models/ltx-2-5
- API-Übersicht und Jobmodell: https://docs.ltx.io/welcome/
- Bild-zu-Video: https://docs.ltx.io/api-documentation/api-reference/async-video-generation/submit-image-to-video/
- Audio-zu-Video: https://docs.ltx.io/api-documentation/api-reference/async-video-generation/submit-audio-to-video/
- Open-Source / lokale Ausführung: https://docs.ltx.io/open-source-model/getting-started/overview

Vor dem Einsatz sind Kosten, Aufbewahrung/Verarbeitung von Referenzmedien, Modell-/Gewichtslizenz, Provider-Nutzungsbedingungen, regionale Verfügbarkeit, Inhaltsfilter und die tatsächliche HalDo-Ausgabequalität separat zu prüfen. Der Anbieter liefert signierte Result-URLs; HalDo muss die Datei serverseitig kontrolliert herunterladen und in die private same-origin Ablage übernehmen, statt einen fremden Download-Origin im Browser zu erlauben.

## 5. Musik-KI – ACE-Step 1.5 Kandidat

ACE-Step 1.5 stellt eine asynchrone REST-Schnittstelle bereit:

1. `POST /release_task` erzeugt einen Auftrag und eine `task_id`.
2. `POST /query_result` fragt Status ab (`0` queued/running, `1` succeeded, `2` failed).
3. Erst nach `succeeded` wird über `GET /v1/audio?path=...` die fertige Audio-Datei heruntergeladen.

Die Dokumentation nennt optionale API-Key-Authentifizierung. Der offizielle API-Server weist ausdrücklich auf seine In-Memory-Queue und In-Memory-Jobverwaltung hin und empfiehlt dafür `uvicorn workers=1`. Für skalierte Produktion braucht HalDo deshalb eine persistente, koordinierte Queue und ein dauerhaftes Job-Ledger. Die neue SQLite/D1-Schema-Grundlage mit transaktionaler Outbox und verschlüsseltem Request-Payload liegt in [HALDO_MEDIA_JOB_LEDGER.md](./HALDO_MEDIA_JOB_LEDGER.md). Sie ist durch Migration und SQLite-Vertragstest abgedeckt, aber noch nicht an eine produktive D1-Datenbank oder einen Queue-Consumer angeschlossen. Ein beliebiger Mehr-Worker-Betrieb mit getrennten In-Memory-Queues ist keine robuste HalDo-Jobverwaltung.

ACE-Step-Referenzen:

- REST-API und Taskstatus: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md
- Server und In-Memory-Queue-Hinweis: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api_server.py
- Repository/Lizenzhinweise: https://github.com/ACE-Music/ACE-Step-1.5

Ein sauberer Lyrics-Writer ist separat zu verifizieren; das Formatieren bestehender Lyrics darf nicht als vollständiger Lyrics-Writer bezeichnet werden. Auch Gesangsstimmen, Duett, Chor und Kurmancî/Soranî/Badînî/Goranî gelten erst nach echten Hörtests und dokumentierter Qualitätsabnahme als unterstützt. Modellgewicht-/Drittkomponentenlizenzen müssen separat geprüft werden.

## 6. Noch offene Sicherheits- und Betriebs-Gates

- [ ] Authentifizierte Benutzer-Sitzungen, Tenant-Mitgliedschaft, Origin-/CSRF-Schutz.
- [ ] Serverseitige Request-Validierung, Quotas, Rate-Limits, Idempotenz und Kostenobergrenzen.
- [ ] Provider-Geheimnisse ausschließlich als Worker Secrets / Secret Store; keine Keys in Browser, Git, Logs oder Projektdateien.
- [ ] Private, kurzlebige Referenz-/Result-Ablage mit Eigentümerprüfung und Lösch-/Widerrufsweg.
- [x] Schema-Grundlage für verschlüsselte Medienjobs, Idempotenz, Statusübergänge und transaktionale Outbox erstellt und mit SQLite getestet (noch nicht produktiv angewendet).
- [ ] D1-Binding, Queue-Binding/Consumer, Polling, Abbruch, Retry-Ausführung, Timeout und Providerfehler im Worker produktiv implementieren.
- [ ] Ergebnis-Bytes vollständig und sicher downloaden; MIME, Container, Dauer, Dimensionen und tatsächliche Decodierung prüfen.
- [ ] Tests für Cross-Tenant-Zugriff, Replay, falschen Origin, CSRF, Quotas, große Dateien, Redirects, Providerfehler, abgebrochene/verspätete Jobs und Browser-Fensterschluss.
- [ ] Lizenz-, Kosten- und Datenschutzprüfung des gewählten Modells / Providers.
- [ ] Echte End-to-End-Abnahme mit Hör-/Sichtprüfung und Browserimport in Musik-/Video-Timeline.

**Release-Regel:** Solange ein Gate offen ist, bleibt der Providerstatus sichtbar „nicht verbunden“ und die Generierung deaktiviert. Lokale Musik-/Videofunktionen bleiben eigenständig verfügbar. Keine Veröffentlichung und kein „KI generiert“-Status ohne fertige, überprüfte Medienbytes.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## ACE-Step 1.5 – serverseitiger Async-Adapter (24.12.2026)

Ein erster provider-spezifischer Adapter liegt jetzt unter `worker/providers/ace-step.js`. Er implementiert absichtlich getrennte Methoden für `submit`, `query` und `download`:

- `POST /release_task`: Songauftrag übermitteln und nur die opake Task-ID übernehmen.
- `POST /query_result`: Status 0 bleibt running, 2 wird failed, nur 1 darf als succeeded weiterverarbeitet werden.
- `GET /v1/audio`: erst nach erfolgreichem Status die Audiodatei auf demselben Provider-Origin herunterladen.
- Die Antwort wird auf erlaubten Audio-MIME-Type, Dateisignatur, 20-MiB-Grenze und höchstens 600 Sekunden geprüft.

Der Adapter liest ausschließlich serverseitige Werte `ACE_STEP_API_URL`, `ACE_STEP_API_KEY` und optional `ACE_STEP_MODEL`. HTTPS-Origin, Bearer-Header, Redirect-Verbot und Provider-URL-Bindung werden erzwungen. Keine Zugangsdaten gelangen in Browser-JavaScript oder in den Song-Entwurf.

Wenn nur eine Songidee ohne Lyrics eingegeben wird, kann ACE-Step seinen Sample-/Song-Workflow verwenden. Das ist keine unabhängige Lyrics-Writer-Funktion. Kurdische Ziel-Dialekte werden vorläufig auf den allgemeinen Provider-Code `ku` abgebildet; echte Qualitätsunterstützung für Kurmancî, Soranî, Badînî und Goranî/Hawramî ist noch nicht nachgewiesen. Gesangsbesetzungen und traditionelle Instrumente sind kreative Wünsche, keine garantierten Ergebnisse.

**Nicht produktiv verbunden:** Es gibt weiterhin keinen ACE-Step-Modellserver, keine Worker-Secrets, keine D1-Bindung, keinen Queue-Consumer und keinen authentifizierten Medienjob-Endpunkt. Der Adaptervertrag wird mit deterministischen Fetch-Mocks getestet; CI sendet weder Prompts noch Lyrics an einen echten Provider. Die Musikstudio-KI-Schaltflächen bleiben gesperrt, bis der gemeinsame authentifizierte Media-Job-Consumer integriert und deployed ist.


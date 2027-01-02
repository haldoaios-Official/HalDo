# HalDo Musik-KI lokal verbinden (ACE-Step 1.5)

**Status:** Lokaler Adapter und Browser-Vertrag vorhanden. Eine echte Generierung ist erst verfügbar, wenn ACE-Step 1.5 auf dem eigenen Rechner installiert und der lokale Modellserver gestartet ist.

**Modellbereitschaft:** Der Button „Verbindung prüfen“ verlangt sowohl eine erfolgreiche Antwort von `/health` als auch mindestens ein verfügbares Modell aus `/v1/models`. Wenn `ACE_STEP_MODEL` gesetzt ist, muss genau dieses Modell dort aufgeführt sein. Ein laufender HTTP-Server ohne verfügbares oder passendes Modell schaltet die Audio-Generierung nicht frei.
Zusätzlich wird geprüft, ob das DiT-Modell tatsächlich geladen ist (`models_initialized` / `is_loaded`); ein bloß heruntergeladenes Checkpoint-Verzeichnis reicht nicht. Das 5Hz-Language-Model wird unabhängig über `llm_initialized` erkannt. Eigene Lyrics und Instrumentalstücke verwenden standardmäßig den normalen DiT-Pfad ohne 5Hz-LM. Eine Songidee ohne Lyrics (ACE-Step-Sample-Modus) benötigt dagegen ein initialisiertes 5Hz-LM. Die App blockiert diesen Fall vor dem Task-Submit, statt einen Auftrag als Erfolg zu melden.
Der separate Lyrics-Dienst wird ebenfalls nur freigegeben, wenn sein konfigurierter Modellname exakt in der Antwort von `/models` enthalten ist. Ein erreichbarer OpenAI-kompatibler Endpunkt mit einem anderen Modell reicht nicht aus.

### 5Hz-Language-Model direkt im Musikstudio laden

Nach einem erfolgreichen **Verbindung prüfen** zeigt das Musikstudio unter der lokalen KI-Verbindung die Auswahl **ACE-Step 5Hz Language-Model**. Wähle eine unterstützte Größe und klicke **5Hz-Modell herunterladen & laden**. Unterstützt sind derzeit:

- `acestep-5Hz-lm-0.6B` (kleinste der drei angebotenen Varianten)
- `acestep-5Hz-lm-1.7B`
- `acestep-5Hz-lm-4B`

Wenn die Modellgewichte noch nicht im ACE-Step-Checkpoint-Ordner liegen, kann ACE-Step sie im Rahmen der Initialisierung herunterladen. Download und Initialisierung laufen auf dem Rechner, auf dem ACE-Step installiert ist. Die passende Größe hängt von GPU, verfügbarem VRAM/RAM und der ACE-Step-Konfiguration ab. Ein größerer Modellname ist keine Garantie, dass die lokale Hardware ihn laden kann.

Technisch ruft das Musikstudio ausschließlich den lokalen Bridge-Endpunkt `/api/music/language-model/init` auf. Die Bridge prüft zuerst das geladene DiT-Modell, begrenzt die Auswahl auf bekannte 5Hz-Modellnamen und ruft mit lokalen, serverseitig gehaltenen Zugangsdaten den offiziellen ACE-Step-Endpunkt `POST /v1/init` auf (`init_llm: true`, `lm_model_path`). Danach liest sie den Modellstatus erneut über Healthcheck und Modellinventar. Die Browser-App erhält nie den ACE-Step-API-Schlüssel. Der Button meldet Erfolg erst dann, wenn der Healthcheck das gewählte Language-Model als geladen bestätigt.

Während des Ladens bleibt der Button gesperrt. Bei einem Fehler zeigt das Musikstudio eine konkrete Meldung; prüfe zusätzlich das ACE-Step-Konsolenfenster. Eigene Lyrics und Instrumentalstücke bleiben auch ohne 5Hz-LM nutzbar. Nur Sample-Modus / Songideen ohne eigenen Liedtext benötigen das initialisierte Zusatzmodell.

### Optionales ACE-Step-5Hz-Language-Model laden

Der API-Server lädt das 5Hz-LM nicht in jeder Konfiguration automatisch. Falls Sample-Modus (Songidee ohne eigene Lyrics) verwendet werden soll, zuerst in `/v1/models` den Namen eines vorhandenen `lm_models`-Eintrags ablesen und den LM-Handler mit `/v1/init` initialisieren. Beispiel (Modellnamen an die tatsächlich installierten Einträge anpassen):

```bash
curl -X POST http://127.0.0.1:8001/v1/init \
  -H 'Content-Type: application/json' \
  -d '{"model":"acestep-v15-turbo","init_llm":true,"lm_model_path":"acestep-5Hz-lm-0.6B"}'
```

Wenn ACE-Step-API-Key-Schutz aktiviert ist, ergänze `-H 'Authorization: Bearer DEIN_LOKALER_SCHLUESSEL'`. Der Schlüssel gehört ausschließlich in dein lokales Terminal bzw. die lokale Server-Umgebung, niemals in HalDo oder GitHub. Ohne initialisiertes 5Hz-LM kannst du weiterhin eigene Lyrics verwenden oder Instrumentalstücke erstellen; nur Songideen ohne Text/Sample-Modus bleiben gesperrt.

## Was dann wirklich funktioniert

- Songidee, Lyrics, Sprache, Genre, Stimmung, Stil, Tempo, Tonart, Takt, Dauer, Gesangswunsch und Instrumentwünsche werden aus dem vorhandenen Song Composer übergeben.
- ACE-Step erhält einen echten asynchronen Auftrag über `POST /release_task`.
- Die Bridge fragt `POST /query_result` ab und wartet auf den Status `1 = succeeded`; `2 = failed` wird als Fehler ausgegeben. Ein Task-Identifier oder `queued`-Status wird niemals als Songerfolg behandelt.
- Erst nach Abschluss wird die Ergebnisdatei über `GET /v1/audio?path=...` von genau demselben ACE-Step-Origin heruntergeladen.
- Audioformat, Origin, MIME/Signatur, 20-MiB-Dateigröße und Dauer werden vor der Übergabe geprüft. Danach verwendet das Musikstudio seine vorhandene Audio-Decodierung, IndexedDB-Bibliothek und Arrangement-Importstrecke.
- Die eigene HalDo-DAW bleibt bestehen: Arrangement, Piano Roll, Mixer, WAV-/MIDI-Export und ZIP-Projekttransfer werden weiterverwendet.

## Voraussetzungen

1. ACE-Step 1.5 gemäß der offiziellen Installationsdokumentation installieren und ein passendes Modell laden. Die benötigte GPU-/RAM-/Speicherleistung hängt vom tatsächlich gewählten Modell und Backend ab; vor der Installation die aktuelle GPU-Kompatibilität prüfen.
2. Den offiziellen ACE-Step API-Server starten, standardmäßig lokal auf `http://127.0.0.1:8001`. Falls ein API-Schlüssel aktiviert ist, muss er als Umgebungsvariable `ACESTEP_API_KEY` auf dem Rechner gesetzt sein. Ohne Schlüssel ist ACE-Step nur über Loopback erlaubt; entfernte HTTPS-Provider benötigen immer einen serverseitigen Schlüssel.
3. In einem zweiten Windows-Terminal die HalDo-Bridge starten:
   - Im Repository `start-haldo-music-ai.bat` ausführen.
   - Sie bindet ausschließlich an `127.0.0.1` und stellt den lokalen Browseradapter standardmäßig auf Port `8787` bereit.
4. Im Musikstudio unter **Song erstellen → Lokale KI-Musikproduktion** die Verbindung prüfen. Dort wird `http://127.0.0.1:8787` als lokale Bridge-Adresse verwendet.

Die Bridge spricht nur mit der lokalen ACE-Step-Adresse. Sie gibt keine offenen LAN-Ports frei und akzeptiert Browseraufrufe nur von den explizit konfigurierten HalDo-/Entwicklungs-Origin-Adressen.

### CPU-only: explizite DiT-only-Modellvorbereitung

ACE-Step 1.5 unterstützt CPU-Inferenz, sie ist aber deutlich langsamer als GPU-Inferenz. HalDo verwendet für diesen Pfad ausschließlich DiT-Audio ohne 5Hz-Language-Model: ACESTEP_DEVICE=cpu, ACESTEP_LM_BACKEND=pt, ACESTEP_INIT_LLM=false und ACESTEP_COMPILE_MODEL=false. Training, LoRA und 5Hz-/Sample-Modi sind in diesem CPU-Pfad nicht freigegeben.

**Warum ein eigener Download nötig ist:** Das offizielle ACE-Step-Hauptmodellpaket enthält zusätzlich zum DiT, VAE und Qwen3-Textencoder standardmäßig auch das optionale 1,7B-5Hz-Language-Model. Upstreams normale Vollständigkeitsprüfung zählt diesen LM auch dann als Bestandteil des Hauptpakets, wenn init_llm=false gesetzt ist. Ein normaler erster Start kann dadurch mehr als die für DiT-only benötigten Dateien laden.

HalDo vermeidet das mit zwei getrennten, expliziten Schritten:

1. scripts/download-haldo-acestep-cpu-core-models.py lädt nur den fest gepinnten öffentlichen Upstream-Stand 571cee88618ae5ef3d3fcdf79c46068ce4e2d727. Die Allow-Liste umfasst genau die Ordner acestep-v15-turbo/, vae/ und Qwen3-Embedding-0.6B/. Der optionale 1,7B-LM-Ordner wird nicht geladen.
2. haldo-acestep-cpu-dionly-api.py prüft alle erforderlichen DiT-, VAE- und Qwen-Konfigurations-, Gewichts- und Tokenizer-Dateien, bevor es den API-Prozess startet. Fehlt eine Datei, ist leer oder entkommt der Checkpoint-Root über einen symbolischen Link, wird der Start blockiert. Die Upstream-Hauptmodellliste wird nur im laufenden Python-Prozess um den optionalen 5Hz-LM bereinigt; keine ACE-Step-Quelldatei wird verändert.

#### Einmaliger, ausdrücklich ausgelöster Download

Die drei offiziellen Ordner umfassen zusammen ungefähr 6,34 GB: rund 4,79 GB DiT, 337 MB VAE und 1,21 GB Qwen3-Embedding. Der zusätzliche 1,7B-5Hz-LM (rund 3,76 GB) bleibt ausgeschlossen. Die Gesamtgröße des vollständigen Upstream-Modell-Repositorys liegt bei ungefähr 10,1 GB. [DiT-Dateien](https://huggingface.co/ACE-Step/Ace-Step1.5/tree/main/acestep-v15-turbo) · [VAE-Dateien](https://huggingface.co/ACE-Step/Ace-Step1.5/tree/main/vae) · [Qwen3-Dateien](https://huggingface.co/ACE-Step/Ace-Step1.5/tree/main/Qwen3-Embedding-0.6B) · [Upstream-Repository](https://huggingface.co/ACE-Step/Ace-Step1.5/tree/main).

Der Downloader wird **nicht** vom API-Starter aufgerufen. Er benötigt mindestens 8 GiB freien Festplattenspeicher und kann einen unterbrochenen Download fortsetzen. Im HalDo-Repository ausführen (Installationspfad anpassen):

```cmd
set ACE_STEP_HOME=C:\Users\PC\AI\ACE-Step-1.5
"%ACE_STEP_HOME%\.venv\Scripts\python.exe" scripts\download-haldo-acestep-cpu-core-models.py --ace-home "%ACE_STEP_HOME%"
```

Der Download verwendet das öffentliche, MIT-lizenzierte Hugging-Face-Repository. Er verursacht keine GPU-Miete, keine kostenpflichtige API und keine Cloud-Kosten; es wird jedoch ungefähr 6,34 GB Internet-Datenvolumen verbraucht.

#### Lokaler Modellstart und Speichergrenzen

Nach erfolgreichem Modell-Download lädt der HalDo-CPU-Wrapper die geprüften Kernkomponenten beim API-Start, damit der Bridge-Healthcheck den tatsächlich geladenen DiT-Status erkennen kann. Er setzt ACESTEP_NO_INIT=false, aber nur nachdem alle drei Kernkomponenten lokal bestätigt wurden. Dadurch bleibt die Audio-Schaltfläche nicht in einem Zustand hängen, in dem das Modell erst beim ersten Songauftrag geladen werden müsste. Bei fehlenden Dateien endet der Start vorher; es findet kein automatischer Download statt.

ACE-Step setzt beim CPU-Gerätepfad float32. Der Turbo-DiT-Checkpoint ist als BF16-Gewichtsdatei ungefähr 4,79 GB groß; der CPU-Ladevorgang kann durch FP32-Tensoren und zusätzliche Aktivierungen deutlich mehr Arbeitsspeicher benötigen. Die Dateigröße und die HalDo-RAM-Untergrenze sind deshalb kein Beweis, dass eine echte Inferenz durchläuft. Der API-Start kann bei knappem RAM scheitern oder sehr langsam sein. Erst ein erfolgreicher /health- und /v1/models-Healthcheck mit geladenem DiT schaltet die Audiofunktion frei; danach müssen ein echter MP3-Export, Dekodierung/Dauerprüfung und manuelles Anhören separat bestätigt werden.

Im CPU-Modus sperrt die HalDo-Bridge direkte 5Hz-Initialisierungsaufrufe und meldet keine verfügbaren 5Hz-Modelle. Das Musikstudio deaktiviert die dazugehörigen Bedienelemente. Zusätzlich blockiert der CPU-API-Wrapper direkte 5Hz-Initialisierungen über ACE-Steps eigenes /v1/init, bevor der Upstream-Downloader aufgerufen werden kann. Eigene Lyrics und Instrumentalstücke bleiben der vorgesehene DiT-only-Pfad. Für CPU-Inferenz wird kein Remote-GPU-Anbieter vorausgesetzt oder automatisch verbunden.

### Read-only-Lokaldiagnose für ACE-Step

HalDo enthält einen Nur-Lese-Bericht, der die lokale ACE-Step-Installation prüft, ohne ein Modell zu laden:

```bat
node scripts/check-haldo-acestep-local-environment.mjs --ace-home "C:\AI\ACE-Step-1.5" --python "C:\AI\ACE-Step-1.5\.venv\Scripts\python.exe"
```

Optional erzeugt `--json` einen maschinenlesbaren Bericht. Geprüft werden Python-/PyTorch-Paketmetadaten, bekannte Checkpoint-Pfade und -Dateigrößen, freier RAM sowie ausschließlich `127.0.0.1:8787` und `127.0.0.1:8001`. Das Skript importiert PyTorch nicht, startet keine Dienste, lädt keine Modelle, sendet keine Songaufträge und liest oder druckt keine Provider-API-Schlüssel. Dateien mit null Byte werden nicht als Modellgewichte gezählt; ein passender Dateiname allein reicht nicht. Ein gefundener Checkpoint oder ein erreichbarer Port beweist noch keine Modellbereitschaft; dafür bleibt der Bridge-Healthcheck erforderlich.

Die Vorprüfung unterscheidet jetzt das konfigurierte **DiT-Hauptmodell** vom optionalen 5Hz-Language-Model. Sie folgt `ACESTEP_CONFIG_PATH` (Standard: `acestep-v15-turbo`) und erkennt die offiziellen ACE-Step-1.5-DiT-Verzeichnisse nur dann als vorhanden, wenn darin unterstützte Gewichtsdateien liegen. Ein Ordner wie `acestep-5Hz-lm-0.6B` allein kann den DiT-Nachweis nicht erfüllen. Auch eine Datei wie `model.safetensors.index.json` ist nur ein Shard-Manifest und zählt ohne mindestens eine vorhandene Gewichtungsdatei nicht als DiT-Checkpoint. Sobald ein Shard-Manifest vorhanden ist, werden alle darin referenzierten Shard-Dateien geprüft; ein fehlender, leerer, ungültig referenzierter oder nicht lesbarer Shard blockiert den lokalen Vorabcheck. Erreicht der Verzeichnis-Scan sein Datei-/Tiefenlimit oder bleibt ein Kandidatenpfad unlesbar, gilt auch ein bereits gefundener Modellordner nicht als vollständig: Der Vorabcheck wird fail-closed blockiert, statt einen nur teilweise geprüften Ordner freizugeben. Modellgewichte und referenzierte Shards werden außerdem per kanonischem Dateipfad auf das jeweilige konfigurierte Checkpoint-Root begrenzt. Symbolische Links auf Ziele außerhalb dieses Roots werden abgewiesen; interne Blob-Ziele im Hugging-Face-Cache bleiben zulässig. Die begrenzte Prüfung liest nur Index-Metadaten, keine Gewichtsdateien. Werden mehrere konfigurierte Checkpoint-Suchpfade geprüft, darf ein vollständiger DiT-Checkpoint in einem der Pfade einen unvollständigen gleichnamigen Fund in einem anderen Pfad ersetzen. Im CPU-DiT-only-Modus wird die RAM-Untergrenze gegen die größte Datei des ausgewählten DiT-Modells geprüft; ein größeres, deaktiviertes 5Hz-Modell blockiert diesen CPU-Test nicht.

Der Check bestätigt nur das Vorhandensein der ausgewählten DiT-Gewichte und eine konservative Dateigrößen-Untergrenze. Er beweist weder, dass VAE/Text-Encoder vollständig sind, noch dass das Modell bereits im Speicher liegt. Erst der anschließende ACE-Step-/Bridge-Healthcheck bestätigt ein tatsächlich geladenes DiT-Modell. Offizielle Referenzen: [ACE-Step Model Registry und Model Check](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/model_downloader.py) und [Model Settings](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/.env.example).

Der offizielle ACE-Step-Pfad `ACESTEP_CHECKPOINTS_DIR` wird zusätzlich berücksichtigt. `ACESTEP_PROJECT_ROOT` wird ebenfalls ausgewertet; ohne diese Variable wird der explizit angegebene `ACE_STEP_HOME` als Projektwurzel verwendet (der ACE-Step-Windows-Starter wechselt vor dem Serverstart in diesen Ordner). Die Tilde-Schreibweise `~/...` wird wie in ACE-Steps eigener Pfadauflösung auf das Benutzerverzeichnis erweitert. Der Nur-Lese-Bericht listet jetzt jeden tatsächlich geprüften Suchpfad samt Status auf. Einen abweichenden Projekt- oder Modellordner kannst du direkt angeben:

```bat
set ACESTEP_CHECKPOINTS_DIR=D:\HalDo-Modelle
node scripts/check-haldo-acestep-local-environment.mjs --ace-home "C:\AI\ACE-Step-1.5" --project-root "C:\AI\ACE-Step-1.5" --checkpoint-dir "%ACESTEP_CHECKPOINTS_DIR%" --json
```

Der benutzerdefinierte Modellordner wird nur gelesen; vorhandene Dateien werden weder verschoben noch verändert.

## Windows starten

ACE-Step-Server (Terminal 1):

1. ACE-Step 1.5 separat gemäß der [offiziellen Installationsanleitung](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md) installieren. Die offizielle Windows-Version stellt getrennte API-Starter für NVIDIA CUDA (`start_api_server.bat`) und AMD ROCm (`start_api_server_rocm.bat`) bereit.
2. Den Installationsordner als `ACE_STEP_HOME` setzen oder beim Start des HalDo-Starters eingeben:
```bat
set ACE_STEP_HOME=C:\AI\ACE-Step-1.5
```
3. Für AMD ROCm vor dem Start zusätzlich `ACE_STEP_BACKEND=rocm` setzen. NVIDIA CUDA ist der Standard. Anschließend den lokalen API-Schlüssel optional setzen und den HalDo-Starter ausführen:
```bat
set ACE_STEP_BACKEND=cuda
set ACESTEP_API_KEY=DEIN_LOKALER_ACESTEP_SCHLUESSEL
start-acestep-ai.bat
```
Für AMD ROCm stattdessen:
```bat
set ACE_STEP_BACKEND=rocm
start-acestep-ai.bat
```
Wenn `ACE_STEP_BACKEND` nicht gesetzt ist, fragt der HalDo-Starter nach `cuda` oder `rocm`. Er ruft den zum ausgewählten Backend gehörenden offiziellen Windows-API-Starter auf. Fehlt bei CUDA der offizielle Starter, kann er bei einer Quellcode-Installation auf `uv run acestep-api` oder eine bereits eingerichtete Python-Umgebung mit `python acestep/api_server.py` zurückfallen. Für ROCm wird kein CUDA-Ersatz gestartet: Fehlt der ROCm-Starter, meldet HalDo die fehlende Installation ausdrücklich. Der API-Schlüssel ist optional, wenn ACE-Step ohne Schlüssel betrieben wird. Er gehört niemals in eine Datei im Repository oder in die Browser-App.

HalDo-Bridge (Terminal 2):
```bat
set ACE_STEP_API_URL=http://127.0.0.1:8001
set ACE_STEP_API_KEY=DEIN_LOKALER_ACESTEP_SCHLUESSEL
set HALDO_MUSIC_BRIDGE_PORT=8787
start-haldo-music-ai.bat
```

**Wichtig für CPU-DiT-only bei getrennten Terminals:** Die Bridge muss den gleichen Backend-Modus kennen, damit sie 5Hz-/Sample-Funktionen sichtbar sperrt. Vor dem Bridge-Start in Terminal 2 ebenfalls setzen:
```bat
set ACE_STEP_BACKEND=cpu
start-haldo-music-ai.bat
```
Der Einmalstarter `start-haldo-music-studio.bat` übernimmt diese Variable automatisch an beide Kindprozesse.

Beim eigenständigen Start der Bridge kannst du ebenfalls deine portable Node.js-Runtime direkt festlegen. Der Starter akzeptiert Pfade mit Leerzeichen, prüft Node.js 22 oder neuer und verwendet bei gesetztem `HALDO_NODE_EXE` genau diese Datei statt der ersten Node-Version im `PATH`:

```bat
set "HALDO_NODE_EXE=C:\Tools\Node 26\node.exe"
start-haldo-music-ai.bat
```

Wenn ACE-Step ohne API-Key läuft, die Zeile `set ACE_STEP_API_KEY=...` weglassen. Die Bridge verwendet denselben Schlüssel nur serverseitig, um mit dem lokalen ACE-Step-Server zu sprechen.

### Einmalstart unter Windows

Für den einfacheren Start beider lokalen Prozesse gibt es zusätzlich `start-haldo-music-studio.bat`. Es fragt bei Bedarf nach dem ACE-Step-Installationsordner und dem GPU-Backend, öffnet ACE-Step und die HalDo-Bridge in zwei getrennten Konsolen und übernimmt optional gesetzte API-Key-Umgebungsvariablen. Es installiert keine Software oder Modellgewichte und wartet nicht stellvertretend auf das Laden des Modells.

Im Repository-Ordner:

```bat
set HALDO_NODE_EXE=C:\Pfad\zu\portable-node\node.exe
set ACE_STEP_HOME=C:\AI\ACE-Step-1.5
set ACE_STEP_BACKEND=cuda
start-haldo-music-studio.bat
```

Für AMD ROCm `ACE_STEP_BACKEND=rocm` verwenden. Wenn ein API-Key benötigt wird, kann er vor dem Start in der lokalen Terminal-Umgebung als `ACESTEP_API_KEY` gesetzt werden. Der Starter gibt den Schlüssel nicht aus und schreibt ihn nicht in Dateien. Wenn ACE-Step ohne Key auf Loopback läuft, ist keine Key-Variable erforderlich. Wenn du eine portable Node-Installation verwendest, kannst du zusätzlich `HALDO_NODE_EXE` auf die vollständige `node.exe` setzen. Der Starter prüft diese Datei und stellt ihren Ordner an den Anfang des `PATH`, sodass auch die separat gestartete HalDo-Bridge dieselbe Node-Version nutzt. Ohne diese Variable wird weiterhin das erste `node.exe` im `PATH` verwendet.

Warte, bis das DiT-Modell im ACE-Step-Fenster tatsächlich geladen ist. Öffne anschließend HalDo Musik Studio und klicke auf **Verbindung prüfen**. Nur der Healthcheck der Bridge mit `/health`, `/v1/models` und dem geladenen DiT-Modell gibt die Audio-Generierung frei.





## Gemeinsamer Provider-Adapter

Die lokale Bridge implementiert keine zweite ACE-Step-Submit-/Poll-/Download-Logik. Sie verwendet denselben geprüften `worker/providers/ace-step.js`-Adapter wie der spätere Cloudflare-Worker-Queue-Consumer. Damit bleiben Sprach-/Instrument-Mapping, geschützte Kulturfreigaben, asynchrone Task-Zustände, Origin-Prüfung, MIME-/Dateisignatur und Größenlimits in einem gemeinsamen Providerkern. Die lokale Bridge ist nur ein Loopback-Transport und ein optionaler Lyrics-Proxy.

## KI-Lyrics

ACE-Step `/format_input` verbessert vorhandene Eingabe und ist kein garantierter vollständiger Lyrics-Neuschreiber. HalDo kennzeichnet dies deshalb nicht fälschlich als „KI-Lyrics schreiben“.

Für neue Liedtexte kann zusätzlich ein OpenAI-kompatibler Lyrics-Dienst genutzt werden. Dieser wird ausschließlich in der lokalen Bridge über Umgebungsvariablen konfiguriert:

```bat
set HALDO_LYRICS_BASE_URL=http://127.0.0.1:11434/v1
set HALDO_LYRICS_MODEL=DEIN_LOKALES_TEXTMODELL
```

Optional `HALDO_LYRICS_API_KEY` nur als lokale Umgebungsvariable setzen, wenn dein Lyrics-Endpunkt einen Schlüssel verlangt. Bei einem OpenAI-kompatiblen externen HTTPS-Endpunkt werden Songidee und gewählte Textparameter an diesen Anbieter übertragen. Vor der Nutzung dessen Datenschutz- und Nutzungsbedingungen prüfen. Ohne konfigurierten Lyrics-Dienst bleibt die Schaltfläche für neue KI-Lyrics deaktiviert; eigene Lyrics können weiterhin direkt eingegeben werden.

## Sicherheitsgrenzen

- Die Browser-App speichert nur die nicht geheime lokale Bridge-URL. Sie speichert weder ACE-Step-Schlüssel noch Lyrics-API-Schlüssel.
- Der lokale Bridge-Prozess bindet ausschließlich an Loopback (`127.0.0.1`), prüft den exakten Origin und nutzt CORS-Allowlisting.
- Die ACE-Step-Audio-URL muss denselben Origin wie die konfigurierte ACE-Step-Instanz haben; externe Result-URLs werden abgewiesen.
- Die Bridge sendet keine Referenzdateien oder Prompts an einen von HalDo vorgegebenen Cloud-Dienst. Text geht nur an den lokal konfigurierten ACE-Step-/Lyrics-Endpunkt.
- Ein Abbruch im Browser stoppt das Polling und die Dateiübertragung. Der aktuelle ACE-Step-API-Vertrag bietet in diesem Adapter keinen bestätigten Remote-Cancel-Endpunkt; ein bereits gestarteter Modelljob kann deshalb auf dem Modellserver weiterlaufen.
- Keine automatische Hintergrund- oder Cloud-Generierung, keine API-Keys im Git, LocalStorage, Projekt-JSON oder in Browserantworten.
- Der Adapter meldet nur echte fertige Audio-Bytes als Erfolg. Ein Providerfehler, Timeout, leere Datei oder Überschreiten der Importgrenze bleibt ein Fehler.

## Persönlicher Künstler-Avatar

Das Musikstudio verwendet weiterhin die zentrale `PersonalPhotoLibrary` und `LivingAvatar`-Implementierung. Die im Song Composer ausgewählte persönliche Ansicht wird als Musikstudio-spezifische Fotoauswahl gespeichert und an dasselbe Avatar-Fenster übergeben. So kann die Musiker-/Künstleridentität aus den vier freigegebenen persönlichen Porträts ausgewählt werden, ohne die Fotoauswahl anderer Apps zu überschreiben.

Die vorhandene Foto-Avatar-Bühne nutzt echte persönliche Bilddateien mit Atem-/Lichtbewegung und Zuständen aus dem gemeinsamen Voice Hub. Sie ist eine animierte 2D-Fotoidentität, kein vollständiger 3D-Gesichts-Rig und keine präzise phonemgesteuerte Lippen-Synchronisation. Für einen echten 3D-Avatar fehlen weiterhin der riggte, personalisierte GLB-Körper, kompatible Gesichts-/Körperanimationen und geprüfte Lipsync-Daten. Die sechs Rollen (AI, KI, Jarvis, Cyborg, Roboter, Hologramm) verändern die Darstellung des persönlichen Fotos und öffnen denselben gemeinsamen Avatar – es entsteht kein zweites Avatar-System.

## Grenzen der Sprach-/Gesangsausgabe

Die in HalDo ausgewählte Sprache, Stimmlage, Duett-/Chorform und regionale Instrumente sind Generierungswünsche. Ob ACE-Step die gewünschte Sprache, Aussprache, weibliche/männliche Stimme, Duett, Chor oder authentische traditionelle Instrumente wirklich liefert, muss anhand tatsächlicher Dateien separat gehört und geprüft werden. Der Adapter erfindet keine Qualitätsfreigabe und behauptet nicht, dass die Auswahl eines Tembûr-/Daf-/Duduk-Feldes ein Originalsample erzeugt.

## Kurdische Gesangssprachen

HalDo bietet im Song Studio Kurmanji, Sorani, Badini und Gorani/Hawrami als auswählbare kreative Sprachvarianten an. ACE-Steps aktuelle offizielle `VALID_LANGUAGES`-Liste führt Kurdisch (`ku`) jedoch nicht auf. Deshalb wird der Code `ku` nicht ungeprüft an die Generierungs-API gesendet.

- Bei eigenem kurdischem Liedtext bleibt der Text unverändert erhalten. HalDo verwendet für ACE-Step die dokumentierte Fallback-Spracheinstellung `unknown`, damit keine nicht gelistete Sprache erzwungen wird.
- Automatische Sample-Lyrics nur aus einer kurdischen Songidee sind bis zu einer offiziellen ACE-Step-Sprachunterstützung gesperrt. Bitte füge dafür deinen kurdischen Liedtext selbst ein oder lasse ihn über einen separat verbundenen Lyrics-Dienst erstellen und prüfe ihn vor der Vertonung.
- Instrumentalstücke bleiben unabhängig von der Gesangssprache verfügbar.
- Dieser Fallback ist keine Zusicherung korrekter kurdischer Aussprache oder Gesangsqualität. Die tatsächliche Ausgabe muss anhand erzeugter Audiodateien geprüft werden.

Referenz zur offiziellen Sprachliste: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/constants.py

## Kurdische Gesangssprachen

HalDo bietet im Song Studio Kurmanji, Sorani, Badini und Gorani/Hawrami als auswählbare kreative Sprachvarianten an. ACE-Steps aktuelle offizielle `VALID_LANGUAGES`-Liste führt Kurdisch (`ku`) jedoch nicht auf. Deshalb wird der Code `ku` nicht ungeprüft an die Generierungs-API gesendet.

- Bei eigenem kurdischem Liedtext bleibt der Text unverändert erhalten. HalDo verwendet für ACE-Step die dokumentierte Fallback-Spracheinstellung `unknown`, damit keine nicht gelistete Sprache erzwungen wird.
- Automatische Sample-Lyrics nur aus einer kurdischen Songidee sind bis zu einer offiziellen ACE-Step-Sprachunterstützung gesperrt. Bitte füge dafür deinen kurdischen Liedtext selbst ein oder lasse ihn über einen separat verbundenen Lyrics-Dienst erstellen und prüfe ihn vor der Vertonung.
- Instrumentalstücke bleiben unabhängig von der Gesangssprache verfügbar.
- Dieser Fallback ist keine Zusicherung korrekter kurdischer Aussprache oder Gesangsqualität. Die tatsächliche Ausgabe muss anhand erzeugter Audiodateien geprüft werden.

Referenz zur offiziellen Sprachliste: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/constants.py

## Offizielle technische Referenzen

- ACE-Step REST API: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md
- ACE-Step API Server: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api_server.py
- ACE-Step Installation: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md
- GPU-Kompatibilität: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/GPU_COMPATIBILITY.md


## Lokale Bereitschaft prüfen (ohne Musikauftrag)

Nach dem Start des ACE-Step-API-Servers und der HalDo-Bridge kannst du die Verbindung direkt im Windows-Terminal prüfen:

\`\`\`bat
node scripts/check-haldo-music-ai-readiness.mjs
\`\`\`

Der Befehl fragt ausschließlich \`http://127.0.0.1:8787/health\` ab. Er prüft und trennt:
- Erreichbarkeit der lokalen HalDo-Bridge.
- Tatsächlich geladenes ACE-Step-DiT-Audiomodell.
- Optionales 5Hz-Language-Model (nur für Songideen ohne eigenen Liedtext / Sample-Modus erforderlich).
- Separaten Lyrics-Dienst.

Für eine lokale Entwicklungsseite mit anderer freigegebener Origin:

\`\`\`bat
set HALDO_MUSIC_DIAGNOSTIC_ORIGIN=http://127.0.0.1:4173
node scripts/check-haldo-music-ai-readiness.mjs
\`\`\`

Für maschinenlesbare Ausgabe:

\`\`\`bat
node scripts/check-haldo-music-ai-readiness.mjs --json
\`\`\`

Der Check startet weder ACE-Step noch ein Modell, lädt keine Gewichte herunter und erzeugt keinen Song. Er gibt keine API-Schlüssel aus und sendet keine Anfrage an entfernte Bridge-Hosts. Exit-Code \`0\` bedeutet: Der Healthcheck bestätigt das DiT-Audiomodell als bereit. Exit-Code \`1\` bedeutet: Bridge erreichbar, aber Audio-DiT nicht bereit. Exit-Code \`2\` bedeutet: lokale Verbindung, Antwort oder Diagnosekonfiguration fehlerhaft.

**Wichtig:** Ein grüner Bereitschaftscheck ist noch kein Nachweis einer echten Songgenerierung. Dafür muss anschließend ein tatsächlicher Songauftrag mit fertiger Audiodatei, Browser-Decodierung und Projektimport erfolgreich ausgeführt und angehört werden.


## Windows-Doppelklick: lokale Bereitschaft prüfen

Nach dem Start von ACE-Step und der HalDo-Bridge kannst du die Diagnose direkt über diese Datei starten:

\`\`\`text
check-haldo-music-ai-readiness.bat
\`\`\`

Der Starter verwendet \`HALDO_NODE_EXE\`, wenn du diese Variable auf deine portable \`node.exe\` setzt. Der Pfad darf Leerzeichen enthalten. Ohne diese Variable wird das erste \`node.exe\` aus dem \`PATH\` verwendet. Benötigt wird Node.js 22 oder neuer.

Das Fenster zeigt den Status von Bridge, ACE-Step/DiT, optionalem 5Hz-Language-Model und Lyrics-Dienst. Exit-Code \`0\` bedeutet, dass das DiT-Audiomodell laut Healthcheck bereit ist; \`1\` bedeutet, dass die Bridge erreichbar ist, das DiT-Modell aber noch nicht bereit ist; \`2\` steht für einen Konfigurations- oder Verbindungsfehler.

Der Windows-Starter kontaktiert ausschließlich die lokale Loopback-Bridge. Er startet keine Dienste, lädt keine Modellgewichte herunter, startet keinen Songauftrag und zeigt keine API-Schlüssel an.

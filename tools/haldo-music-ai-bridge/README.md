# HalDo Musik-KI lokal verbinden (ACE-Step 1.5)

**Status:** Lokaler Adapter und Browser-Vertrag vorhanden. Eine echte Generierung ist verfügbar, sobald ACE-Step 1.5 mit geladenem DiT-Modell entweder lokal oder auf einem separat betriebenen, kompatiblen HTTPS-GPU-Server erreichbar ist. Der Windows-Laptop muss die Modellgewichte nicht selbst ausführen.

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
- Audioformat, Origin, MIME/Signatur, 20-MiB-Dateigröße und Dauer werden vor der Übergabe geprüft. Fehlerantworten, ungültige Redirects/MIME-Typen, nicht-streambare Bodies und bereits abgebrochene Downloads werden ohne unbeschränktes Buffering verworfen; nicht mehr benötigte Antwortströme werden geschlossen. Danach verwendet das Musikstudio seine vorhandene Audio-Decodierung, IndexedDB-Bibliothek und Arrangement-Importstrecke.
- Die eigene HalDo-DAW bleibt bestehen: Arrangement, Piano Roll, Mixer, WAV-/MIDI-Export und ZIP-Projekttransfer werden weiterverwendet.

## Voraussetzungen

1. ACE-Step 1.5 gemäß der offiziellen Installationsdokumentation installieren und ein passendes Modell laden. Die benötigte GPU-/RAM-/Speicherleistung hängt vom tatsächlich gewählten Modell und Backend ab; vor der Installation die aktuelle GPU-Kompatibilität prüfen.
2. Den offiziellen ACE-Step API-Server starten, standardmäßig lokal auf `http://127.0.0.1:8001`. Falls ein API-Schlüssel aktiviert ist, muss er als Umgebungsvariable `ACESTEP_API_KEY` auf dem Rechner gesetzt sein. Ohne Schlüssel ist ACE-Step nur über Loopback erlaubt; entfernte HTTPS-Provider benötigen immer einen serverseitigen Schlüssel.
3. In einem zweiten Windows-Terminal die HalDo-Bridge starten:
   - Im Repository `start-haldo-music-ai.bat` ausführen.
   - Sie bindet ausschließlich an `127.0.0.1` und stellt den lokalen Browseradapter standardmäßig auf Port `8787` bereit.
4. Im Musikstudio unter **Song erstellen → Lokale KI-Musikproduktion** die Verbindung prüfen. Dort wird `http://127.0.0.1:8787` als lokale Bridge-Adresse verwendet.

Die Bridge spricht nur mit der lokalen ACE-Step-Adresse. Sie gibt keine offenen LAN-Ports frei und akzeptiert Browseraufrufe nur von den explizit konfigurierten HalDo-/Entwicklungs-Origin-Adressen.

### CPU-only: Konfiguration ist möglich, aber Speicher bleibt das Gate

ACE-Step 1.5 kennt upstream die Geräteauswahl `ACESTEP_DEVICE=cpu` und den PyTorch-LM-Backendpfad `ACESTEP_LM_BACKEND=pt`. Für einen reinen DiT-Instrumentaltest kann das optionale 5Hz-Language-Model mit `ACESTEP_INIT_LLM=false` deaktiviert werden. Diese Werte gehören in die ACE-Step-Umgebung bzw. deren nicht eingecheckte `.env`-Konfiguration. HalDo bietet dafür jetzt die ausdrückliche Auswahl `ACE_STEP_BACKEND=cpu` im Windows-Starter. Unabhängig vom Backend verlangt die aktuelle ACE-Step-Installationsanleitung eine stabile Python-Version 3.11–3.12; ROCm 7.2 unter Windows erfordert Python 3.12. HalDos prüft diese Versionsgrenze vor dem lokalen Modellstart und sperrt nicht unterstützte bzw. vorläufige Python-Versionen.

CPU-Unterstützung ist keine Zusage, dass jedes Gerät das Modell laden kann. Allein die offizielle Datei `acestep-v15-turbo/model.safetensors` ist mit 4,79 GB angegeben; beim Modellladen und bei der Inferenz kommen weitere Speicher- und Tensor-Allokationen hinzu. Die Dateigröße ist daher keine ausreichende RAM-Empfehlung und kein verlässlicher Mindestwert. Bei weniger freiem RAM als die Checkpoint-Datei groß ist, fehlenden Checkpoints oder knappem System-RAM den Modellstart nicht auf Verdacht versuchen. Ein erfolgreicher Python-Import oder ein kleiner Torch-/INT8-Kerneltest belegt keine Modellbereitschaft.

Für Geräte mit knappem RAM oder ohne geeignete Beschleunigung ist die Remote-GPU-Topologie weiter unten die vorgesehene Alternative. Sie erfordert einen tatsächlich bereitgestellten, per HTTPS geschützten ACE-Step-Server; diese Dokumentation mietet oder startet keinen Server und löst keine Kosten aus.

Referenzen: [ACE-Step Environment Configuration](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/.env.example), [offizieller Turbo-DiT-Checkpoint](https://huggingface.co/ACE-Music/Ace-Step1.5/blob/main/acestep-v15-turbo/model.safetensors).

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

### Sicherer Vorabcheck vor lokalem Modellstart

`start-haldo-music-studio.bat` führt vor dem Öffnen der ACE-Step- und Bridge-Konsolen eine lokale Nur-Lese-Prüfung aus. Der lokale Start wird blockiert, wenn keine bekannten Modellgewichtungsdateien gefunden werden oder der freie Arbeitsspeicher kleiner als die größte gefundene Checkpoint-Datei ist. Ein CPU-only-PyTorch-Build ist bei der Auswahl `cpu` zulässig; bei `cuda` oder `rocm` wird er als nicht passendes GPU-Backend gesperrt. Der API-Key wird dabei nicht gelesen. Mit `ACE_STEP_PYTHON` kann ein abweichender Python-Interpreter explizit angegeben werden; Standard ist `%ACE_STEP_HOME%\.venv\Scripts\python.exe`.

Der Checkpoint-/RAM-Vergleich ist nur eine konservative Untergrenze und kein Beweis für ausreichenden Arbeitsspeicher, GPU-VRAM oder ein verfügbares Beschleunigergerät. Ein fehlender, negativer, nicht endlicher oder nicht numerischer Wert für den freien RAM wird als „unbekannt“ ausgewiesen und blockiert die Startfreigabe; ein ungültiger Messwert wird nicht stillschweigend in eine erfolgreiche RAM-Prüfung umgewandelt. CPU-Modus ist für langsame DiT-only-Inferenz gedacht; der Starter setzt dafür `ACESTEP_DEVICE=cpu`, `ACESTEP_LM_BACKEND=pt` und `ACESTEP_INIT_LLM=false`. Ein bestandener Vorabcheck garantiert keine erfolgreiche Modellinferenz. Fehlen Gewichte oder reicht der freie RAM nicht, bleibt der lokale Start gesperrt; verwende dann den vorbereiteten HTTPS-Remote-GPU-Pfad. Die Prüfung startet selbst weder Dienste noch Modell, lädt keine Dateien und sendet keinen Songauftrag.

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

Für einen ausdrücklich gewählten CPU-only-Instrumentaltest (nur nach bestandenem Ressourcen-Vorabcheck):
```bat
set ACE_STEP_BACKEND=cpu
start-haldo-music-studio.bat
```
Der HalDo-Starter verwendet dafür den konfigurierten Python-Interpreter direkt und setzt `ACESTEP_DEVICE=cpu`, `ACESTEP_LM_BACKEND=pt` sowie `ACESTEP_INIT_LLM=false`. Dadurch sind 5Hz-abhängige Sample-/Thinking-Modi nicht verfügbar. Fehlende Modellgewichte oder zu wenig freier RAM blockieren den lokalen Start weiterhin.
Wenn `ACE_STEP_BACKEND` nicht gesetzt ist, fragt der HalDo-Starter nach `cuda`, `rocm` oder `cpu`. Für CUDA und ROCm ruft er den zum ausgewählten Backend gehörenden offiziellen Windows-API-Starter auf. Fehlt bei CUDA der offizielle Starter, kann er bei einer Quellcode-Installation auf `uv run acestep-api` oder eine bereits eingerichtete Python-Umgebung mit `python acestep/api_server.py` zurückfallen. Für ROCm wird kein CUDA-Ersatz gestartet: Fehlt der ROCm-Starter, meldet HalDo die fehlende Installation ausdrücklich. CPU verwendet den in `ACE_STEP_PYTHON` ausgewählten Interpreter direkt mit `acestep/api_server.py`, `ACESTEP_DEVICE=cpu`, `ACESTEP_LM_BACKEND=pt` und deaktiviertem 5Hz-Language-Model. Die Nur-Lese-Vorprüfung verlangt im CPU-Modus zusätzlich, dass genau diese API-Datei im angegebenen `ACE_STEP_HOME` vorhanden ist; CUDA-/ROCm-Installationen mit eigenem offiziellen Starter werden dadurch nicht eingeschränkt. Der API-Schlüssel ist optional, wenn ACE-Step ohne Schlüssel betrieben wird. Er gehört niemals in eine Datei im Repository oder in die Browser-App.

HalDo-Bridge (Terminal 2):
```bat
set ACE_STEP_API_URL=http://127.0.0.1:8001
set ACE_STEP_API_KEY=DEIN_LOKALER_ACESTEP_SCHLUESSEL
set HALDO_MUSIC_BRIDGE_PORT=8787
start-haldo-music-ai.bat
```

Beim eigenständigen Start der Bridge kannst du ebenfalls deine portable Node.js-Runtime direkt festlegen. Der Starter akzeptiert Pfade mit Leerzeichen, prüft Node.js 22 oder neuer und verwendet bei gesetztem `HALDO_NODE_EXE` genau diese Datei statt der ersten Node-Version im `PATH`:

```bat
set "HALDO_NODE_EXE=C:\Tools\Node 26\node.exe"
start-haldo-music-ai.bat
```

Wenn ACE-Step ohne API-Key läuft, die Zeile `set ACE_STEP_API_KEY=...` weglassen. Die Bridge verwendet denselben Schlüssel nur serverseitig, um mit dem lokalen ACE-Step-Server zu sprechen.

### Windows: Remote-GPU-Server verwenden (ohne Modell auf dem Laptop)

Wenn der Windows-PC keine geeignete GPU oder zu wenig Arbeitsspeicher besitzt, kann ACE-Step 1.5 auf einem eigenen oder gemieteten GPU-Server laufen. HalDo behält die Bedienoberfläche und die Bridge auf dem Windows-PC; nur die Modellinferenz läuft auf dem separaten Server.

**Voraussetzungen auf dem GPU-Server**

1. ACE-Step 1.5 installieren und den offiziellen REST-API-Server im API-Modus mit einem geladenen DiT-Modell starten. Die offizielle ACE-Step-Docker-Konfiguration stellt die REST-API standardmäßig auf Port 8001 bereit: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/Dockerfile
2. Auf dem Server einen eigenen API-Schlüssel über die ACE-Step-Servervariable `ACESTEP_API_KEY` konfigurieren. Der HalDo-Client sendet den Schlüssel als Bearer-Token; die Authentifizierung muss am ACE-Step-Server oder an einem gleichwertig geschützten API-Gateway geprüft werden.
3. Den Dienst ausschließlich über eine gültige HTTPS-Adresse mit TLS und Authentifizierung erreichbar machen. Port 8001 nicht ungeschützt direkt ins öffentliche Internet freigeben. Firewall, Reverse Proxy, Zugriffskontrolle, Updates und Kosten des GPU-Anbieters liegen in der Verantwortung des Serverbetreibers.

**Konkretes Beispiel: offizielles ACE-Step-Docker-Compose auf einem NVIDIA-GPU-Server**

Das offizielle ACE-Step-Repository liefert eine Docker-Compose-Konfiguration mit GPU-Zuweisung, persistenten Checkpoint-/Cache-Verzeichnissen und REST-API-Port 8001. Die Compose-Datei bindet die Hostports über `GRADIO_PORT` und `API_PORT`; für einen Remote-Betrieb müssen diese Hostports auf Loopback beschränkt werden. Referenz: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docker-compose.yml

1. Auf dem GPU-Server Docker Engine, das NVIDIA Container Toolkit und das offizielle ACE-Step-Repository gemäß dessen aktueller Installationsanleitung einrichten. Die offizielle Compose-Datei baut das Image aus dem geklonten Quellcode; verwende einen geprüften Release-/Commitstand und nicht ungeprüft einen fremden Image-Fork.
2. Im offiziellen ACE-Step-Repository die ignorierte lokale Datei `.env` aus `.env.example` erstellen. Sie darf nicht committet oder hochgeladen werden. Für den ersten HalDo-Instrumentaltest sind diese Einstellungen der sichere Ausgangspunkt:

```dotenv
ACESTEP_MODE=api
ACESTEP_INIT_SERVICE=true
ACESTEP_INIT_LLM=false
ACESTEP_CONFIG_PATH=acestep-v15-turbo
API_PORT=127.0.0.1:8001
GRADIO_PORT=127.0.0.1:7860
ACESTEP_API_KEY=HIER_EIN_LANGES_ZUFAELLIGES_GEHEIMNIS_EINTRAGEN
```

Erzeuge den API-Schlüssel serverseitig mit einem kryptografischen Zufallsgenerator (z. B. `openssl rand -hex 32`) und speichere ihn nur im privaten Secret-Store bzw. in der zugriffsbeschränkten `.env`-Datei. Setze Dateirechte auf den Serverbenutzer. Niemals den Beispieltext als echten Schlüssel verwenden. Das offizielle Compose lädt `.env` als Container-Umgebung; die API liest `ACESTEP_API_KEY` serverseitig und prüft den Bearer-Token. Die optionale 5Hz-Language-Model-Initialisierung bleibt zunächst deaktiviert: Ein Instrumentaltest benötigt in HalDo nur das geladene DiT-Modell. Für Songideen ohne eigene Lyrics kann das 5Hz-Modell später gezielt aktiviert werden.

3. Die Werte `API_PORT=127.0.0.1:8001` und `GRADIO_PORT=127.0.0.1:7860` begrenzen beide Docker-Hostports auf den Server selbst. Veröffentliche Port 8001 und die Gradio-Oberfläche nicht direkt im öffentlichen Internet.
4. Richte auf dem GPU-Server einen TLS-Reverse-Proxy mit gültigem DNS-Namen und Zertifikat ein (z. B. Caddy als Hostdienst). Beispiel für die Caddyfile auf demselben Host:

```caddyfile
music-ai.example.net {
    reverse_proxy 127.0.0.1:8001
}
```

Caddy terminiert HTTPS und leitet die API-Anfrage einschließlich des Authorization-Headers intern an Loopback weiter. Alternativ kann ein vom GPU-Anbieter betriebener HTTPS-Ingress genutzt werden, sofern er den Bearer-Header unverändert an ACE-Step weitergibt. Nur HTTPS-443 (sowie bei automatischer Zertifikatsausstellung HTTP-80) am öffentlichen Server-Firewall-Eingang freigeben. Direkten Internetzugriff auf 8001/7860 sperren.
5. Im ACE-Step-Repository starten: `docker compose up --build -d`; die Logs mit `docker compose logs -f acestep` kontrollieren und warten, bis der DiT-Modellstatus geladen ist. Ein laufender Container oder ein erfolgreicher einfacher HTTP-Healthcheck allein belegt noch keine Modellbereitschaft. Danach vom Windows-Client die öffentliche HTTPS-Origin und den geheimen API-Schlüssel verdeckt in den HalDo-Remote-Starter eingeben.

**Hinweis zu Modellfunktionen:** Mit `ACESTEP_INIT_LLM=false` ist der erste Instrumentaltest ohne 5Hz-Language-Model vorgesehen. Das deaktiviert ACE-Step-Funktionen, die zwingend das Language-Model benötigen (beispielsweise Sample-Modus/Thinking); HalDo darf diese Modi nicht als verfügbar anzeigen. Eigene Lyrics und Instrumentalaufträge bleiben die erste Freigabestufe. Der echte Healthcheck muss das geladene DiT-Modell melden.

### Lokaler CPU-Test: aktueller Windows-Laptop bleibt gesperrt

**Gemessener Stand 28.12.2026:** Auf dem getesteten Windows-Laptop sind 8 GB RAM installiert, zuletzt waren 2,13 GiB frei; ACE-Step verwendet PyTorch 2.7.1+cpu. Es wurde kein DiT-Checkpoint `acestep-v15-turbo` gefunden. Die zusätzliche Suche unter `C:\\AI` prüfte 90 Verzeichnisse ohne Treffer, ohne Lesefehler und ohne Erreichen des Suchlimits (virtuelle Umgebungen und Paket-/Build-Verzeichnisse waren bewusst ausgeschlossen). Die zuvor geprüften ACE-Step- und Hugging-Face-Standardpfade waren ebenfalls leer.

**Entscheidung für dieses Gerät:** Kein lokaler Modellstart und kein Modell-Download auf Verdacht. Die folgende CPU-Konfiguration bleibt eine allgemeine technische Referenz für ein künftig ausreichend ausgestattetes System; sie ist keine Freigabe für den aktuell gemessenen Laptop. Der vorbereitete HTTPS-Remote-GPU-Weg ist die nächste technische Option, wird aber erst nach ausdrücklicher Auswahl und Freigabe eines eigenen oder gemieteten GPU-Hosts eingerichtet. Es wurde kein Server provisioniert und keine Zahlung ausgelöst.

### Allgemeine CPU-only-Referenz für ein geeignetes Gerät

Die folgenden Hinweise sind eine allgemeine technische Referenz für ein anderes, ausreichend ausgestattetes System. Sie heben die oben dokumentierte Sperre für den aktuell gemessenen Laptop nicht auf. Für dieses Gerät bleibt der vorbereitete HTTPS-Remote-GPU-Weg die nächste Option; er wird nicht automatisch eingerichtet.

**Hardwaregrenze vor dem Download beachten:**
- ACE-Step 1.5 dokumentiert CPU-only-Inferenz als unterstützt, weist aber ausdrücklich auf deutlich geringere Geschwindigkeit hin. CPU-Training wird nicht empfohlen.
- Die offizielle Intel-GPU-Erprobung nennt ein Windows-Gerät mit Intel Core Ultra 9 285H. Daraus folgt keine bestätigte XPU-Unterstützung für ältere Intel-UHD-Generationen.
- Das offizielle Windows-Portable-Paket nennt CUDA 12.8 als Voraussetzung und ist deshalb nicht der richtige Startweg für einen Intel-UHD-Laptop ohne NVIDIA-CUDA-GPU.
- Die Installationsanleitung nennt Python 3.11–3.12 und rund 10 GB Speicher für die Kernmodelle. Sie veröffentlicht dort keine garantierte Mindestgröße des System-RAMs für CPU-only. Bei einem Rechner mit 8 GB RAM kann das Laden scheitern oder durch Auslagerung sehr langsam werden; erst freien RAM und vorhandene Python-/uv-Version prüfen, dann über den Download entscheiden.

**Sichere lokale Erstkonfiguration, sofern der Vorabcheck genug freien RAM zeigt:**
- CPU-only / Inferenz, keine Trainings- oder LoRA-Jobs.
- Nur DiT, zunächst `ACESTEP_INIT_LLM=false`; dadurch sind 5Hz-abhängige Sample-/Thinking-Funktionen nicht verfügbar.
- Ein Auftrag gleichzeitig, Batchgröße 1, erster Hörtest 30 Sekunden, Instrumental ohne Lyrics.
- Kein Modell wird geladen, bevor die Laufzeitumgebung und der freie RAM überprüft sind. Modellgewichte bleiben lokal im vereinbarten Speicherort.

Offizielle Referenzen: [Installation und CPU-only mode](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md), [Intel-GPU- und CPU-Hinweise](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md#intel-gpus), [CPU-Profilmodus](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/BENCHMARK.md).

### Alternative für einen ersten Pilot: RunPod-Pod mit HTTPS-HTTP-Proxy

Für einen zeitlich begrenzten Test ist auch ein RunPod-Pod möglich. RunPod stellt für freigegebene HTTP-Ports eine HTTPS-URL im Format `https://<POD_ID>-<INTERNAL_PORT>.proxy.runpod.net` bereit. Dafür ist kein eigener DNS-Name und kein separater Caddy-Host nötig. Die RunPod-Dokumentation beschreibt automatische HTTPS-Terminierung und einen Proxy-Timeout von 100 Sekunden: https://docs.runpod.io/pods/configuration/expose-ports

**Getrennte Netzwerkkonfiguration – nicht mit dem Caddy-Compose-Beispiel mischen:**

1. Verwende einen Pod/Container, der aus dem offiziellen ACE-Step-1.5-Dockerfile gebaut wurde oder dessen unveränderte API-Startkonfiguration verwendet. Starte den REST-API-Modus mit `ACESTEP_MODE=api`, `ACESTEP_API_HOST=0.0.0.0`, `ACESTEP_API_PORT=8001`, `ACESTEP_INIT_SERVICE=true`, `ACESTEP_INIT_LLM=false` und `ACESTEP_CONFIG_PATH=acestep-v15-turbo`.
2. Hinterlege den geheimen Wert nicht als Klartext in einer Template-Datei oder im Container-Image. Erstelle in RunPod unter **Credentials → Secrets** ein Secret, dessen Name mit `RUNPOD_SECRET_` beginnt (z. B. `RUNPOD_SECRET_HALDO_ACESTEP_KEY`). Setze in der Pod-Vorlage die Umgebungsvariable `ACESTEP_API_KEY` auf die RunPod-Secret-Referenz `{{ RUNPOD_SECRET_HALDO_ACESTEP_KEY }}`. RunPod injiziert den geheimen Wert beim Start als Umgebungsvariable `ACESTEP_API_KEY`. Der API-Server muss den Bearer-Header wirklich erzwingen; die RunPod-Proxy-URL selbst ist öffentlich erreichbar und fügt keine eigene Anmeldung hinzu. Offizielle Anleitung: https://docs.runpod.io/get-started/credentials und https://docs.runpod.io/pods/templates/environment-variables.
3. Gib in den RunPod-Pod-Einstellungen ausschließlich den internen HTTP-Port `8001` frei. Port `7860` (Gradio) bleibt unveröffentlicht. Der ACE-Step-Prozess muss innerhalb des Pods an `0.0.0.0:8001` lauschen; die Loopback-Hostport-Einstellung `API_PORT=127.0.0.1:8001` aus dem Caddy-Beispiel ist für diesen Proxy-Pfad nicht zu verwenden.
4. Die resultierende Origin lautet `https://<POD_ID>-8001.proxy.runpod.net`. Genau diese Origin kann in den HalDo-Remote-Starter eingegeben werden; keine Portnummer, keinen Pfad und keine Zugangsdaten anhängen. Nach Neu-Erstellung oder Migration des Pods kann sich die Pod-ID und damit die Origin ändern.
5. Kontrolliere die Region und Datenschutz-/Speicherbedingungen vor einer Bereitstellung. Checkpoint-Daten können auf einem persistenten Volume abgelegt werden, wenn ein erneuter Modell-Download vermieden werden soll. Beende und entferne den Pod nach dem Test, wenn keine weitere GPU-Nutzung geplant ist; Speicher kann separat berechnet werden.

**Warum der 100-Sekunden-Proxy für HalDo grundsätzlich passt:** Der gemeinsame ACE-Step-Adapter hält die Generierung nicht als minutenlangen HTTP-Aufruf offen. Er sendet `POST /release_task`, erhält eine Task-ID, fragt `POST /query_result` wiederholt ab und lädt erst nach abgeschlossenem Task die Audiodatei über `GET /v1/audio`. Diese asynchrone Vertragsstrecke ist im HalDo-Code vorhanden und durch Mock-Regressionen geprüft; die reale Laufzeit und eine echte MP3 über den RunPod-Proxy sind noch nicht getestet. Der finale Audio-Download muss ebenfalls innerhalb des Proxy-Limits bleiben.

**Pilot-GPU als Preisorientierung (Stand 27.12.2026):** RunPod listet die RTX A5000 mit 24 GB VRAM auf der GPU-Modellseite mit 0,27 USD/GPU-Stunde für Secure Cloud On-Demand und 0,16 USD/GPU-Stunde für Community Cloud; die Verfügbarkeit hängt von der Region ab. Für einen ersten Test würde ich Secure Cloud als Vergleichsbasis verwenden, nicht automatisch das billigste Community-Angebot auswählen. ACE-Step nennt mindestens 4 GB VRAM für DiT-only und ungefähr 10 GB für die Kernmodelle; 24 GB bieten daher für den ersten DiT-only-Instrumentaltest Reserve. Container-/Volume-Speicher und gegebenenfalls weitere Ressourcen kommen hinzu. Vor dem Deploy ist die vollständige Preiszusammenfassung in der RunPod-Konsole zu kontrollieren. Quellen: https://www.runpod.io/gpu-models/rtx-a5000, https://www.runpod.io/pricing, https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md sowie https://docs.runpod.io/accounts-billing/billing

**Keine Bereitstellung erfolgt:** Diese Option ist nur technisch vorgeprüft. Es wurde kein RunPod-Konto eingerichtet, kein Pod erstellt, kein Secret gespeichert, kein Guthaben aufgeladen und keine Zahlung ausgelöst. Die Bereitstellung benötigt eine ausdrückliche Entscheidung und Freigabe.

**Bridge auf Windows starten**

Im geklonten HalDo-Repository in CMD ausführen:

```bat
powershell -NoProfile -ExecutionPolicy Bypass -File .\start-haldo-music-ai-remote.ps1
```

Das Skript fragt nach der HTTPS-Origin des ACE-Step-Servers und nach dem API-Schlüssel. Die Schlüsseleingabe ist verdeckt. Der Schlüssel wird nur als Prozess-Umgebungsvariable an die lokale Bridge übergeben und weder in eine Datei noch in Startargumente oder den Browser geschrieben. Bei gesetztem `HALDO_NODE_EXE` wird genau diese portable Node.js-Datei verwendet. Die Bridge bindet weiterhin ausschließlich an `127.0.0.1`; Standardport ist `8787`. Optional kannst du `HALDO_MUSIC_BRIDGE_PORT` auf einen freien Port zwischen `1024` und `65535` setzen. Ungültige Werte werden vor dem Start abgewiesen, damit die angezeigte Adresse und der tatsächliche Listener-Port übereinstimmen. Das Musikstudio kommuniziert nicht direkt mit dem entfernten GPU-Server.

Die URL muss nur die Origin enthalten, zum Beispiel `https://music-ai.example.net`, ohne Pfad, Query, Fragment oder eingebettete Zugangsdaten. Das Zertifikat muss für den Host gültig sein. Vor dem Bridge-Start prüft das Skript zusätzlich den API-Schlüsselschutz des Servers: Ein unauthentifizierter GET auf `/v1/models` muss mit HTTP 401 oder 403 abgewiesen werden; danach muss derselbe GET mit dem verdeckt eingegebenen Bearer-Schlüssel HTTP 200 liefern. Erst dann startet die Bridge. HTTP-Redirects werden bei dieser Prüfung nicht verfolgt, damit der Bearer-Schlüssel nicht an ein anderes Ziel weitergereicht wird. Ein ACE-Step-Server ohne aktivierte `ACESTEP_API_KEY`-Prüfung wird damit fail-closed abgewiesen. Beide Authentifizierungsanfragen verwenden `ResponseHeadersRead`; es werden nur Status und Header ausgewertet, Antworttexte werden weder eingelesen noch gepuffert. So kann eine große oder endlose Antwort eines externen Endpunkts den lokalen Vorabcheck nicht durch Body-Pufferung belasten. Der Schlüssel wird nicht ausgegeben. Hintergrund: ACE-Step schützt `/v1/models` über `verify_api_key`; der offizielle Auth-Code deaktiviert die Durchsetzung, wenn `ACESTEP_API_KEY` serverseitig nicht gesetzt ist. Deshalb reicht es nicht, nur lokal einen Bearer-Schlüssel einzutragen. Quellen: [Model-Service-Route](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api/http/model_service_routes.py) und [API-Authentifizierung](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api/http/auth.py). Die Bridge und der gemeinsame ACE-Step-Adapter prüfen weiterhin Modellbereitschaft, Providerantwort, Audio-Origin, Dateityp und Audiodaten. Danach im Musikstudio **Verbindung prüfen** aufrufen. Erst ein erfolgreicher Healthcheck mit geladenem DiT-Modell schaltet die echte Audioerzeugung frei.

`start-haldo-music-ai-remote.ps1 -ValidateOnly` kann die URL-, Schlüssel-, Node- und Bridge-Port-Konfiguration ohne Bridge-Start prüfen, wenn `ACE_STEP_API_URL`, `ACE_STEP_API_KEY` und optional `HALDO_NODE_EXE` sowie `HALDO_MUSIC_BRIDGE_PORT` bereits als Prozess-Umgebungsvariablen gesetzt sind. Ohne gesetzten Port wird `8787` geprüft; erlaubt sind `1024` bis `65535`. Die Vorprüfung prüft nur lokale URL-, Schlüssel-, Node- und Portwerte; sie sendet keine HTTP-Anfrage an den Remote-Server, prüft dessen TLS-/Authentifizierungsverhalten nicht, sendet keinen Songauftrag und gibt den Schlüssel nicht aus. Die aktive Remote-Authentifizierungsprüfung läuft erst beim tatsächlichen Bridge-Start.

**Kosten- und Sicherheitsgrenze:** Dieses Startskript erstellt keinen GPU-Server, mietet keine Hardware, lädt keine Modelle und löst keine Zahlung aus. Vor der Nutzung eines externen Anbieters sind Preis, Datenschutz, Speicher-/Löschregeln, Zugriffsrechte und Serverregion zu prüfen. Niemals Schlüssel in GitHub, Projektdateien, Screenshots oder den Browser kopieren.

### Einmalstart unter Windows

Für den einfacheren Start beider lokalen Prozesse gibt es zusätzlich `start-haldo-music-studio.bat`. Es fragt bei Bedarf nach dem ACE-Step-Installationsordner und dem Backend (CUDA, ROCm oder CPU), öffnet ACE-Step und die HalDo-Bridge in zwei getrennten Konsolen und übernimmt optional gesetzte API-Key-Umgebungsvariablen. Es installiert keine Software oder Modellgewichte und wartet nicht stellvertretend auf das Laden des Modells.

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

Die lokale Bridge implementiert keine zweite ACE-Step-Submit-/Poll-/Download-Logik. Sie verwendet denselben geprüften `worker/providers/ace-step.js`-Adapter wie der spätere Cloudflare-Worker-Queue-Consumer. Damit bleiben Sprach-/Instrument-Mapping, geschützte Kulturfreigaben, asynchrone Task-Zustände, Origin-Prüfung, MIME-/Dateisignatur und Größenlimits in einem gemeinsamen Providerkern. Die lokale Bridge ist nur ein Loopback-Transport und ein optionaler Lyrics-Proxy. Der gemeinsame Adapter begrenzt jetzt auch die JSON-Antworten von `POST /release_task` und `POST /query_result` auf maximal **512 KiB**: `Content-Length` wird vorab geprüft und der tatsächlich gelesene Stream zusätzlich gezählt. Übergroße, nicht-streambare, fehlerhafte HTTP- und MIME-Antworten werden abgebrochen, bevor JSON geparst wird; der Adapter verwendet dafür kein unbeschränktes `response.json()`. Abort-/Timeout-Signale während des Stream-Lesens bleiben als echte Abbrüche erkennbar und werden nicht als ungültiges JSON umgedeutet. Die gemeinsame Provider-Regression prüft diese Fälle und bleibt die maßgebliche Vertragsprüfung für lokale Bridge und Worker. Auch der optionale lokale 5Hz-Sprachmodell-Start über ACE-Step `POST /v1/init` begrenzt die Upstream-JSON-Antwort auf 512 KiB: `Content-Length` und tatsächliche Streamgröße werden geprüft, der MIME-Typ muss JSON sein, fehlerhaftes JSON wird abgewiesen und nicht erfolgreiche HTTP-Antworten werden verworfen. Der Initialisierungspfad meldet Erfolg erst nach gültiger Antwort und anschließendem Healthcheck des geladenen Modells.

## KI-Lyrics

ACE-Step `/format_input` verbessert vorhandene Eingabe und ist kein garantierter vollständiger Lyrics-Neuschreiber. HalDo kennzeichnet dies deshalb nicht fälschlich als „KI-Lyrics schreiben“.

Für neue Liedtexte kann zusätzlich ein OpenAI-kompatibler Lyrics-Dienst genutzt werden. Dieser wird ausschließlich in der lokalen Bridge über Umgebungsvariablen konfiguriert:

```bat
set HALDO_LYRICS_BASE_URL=http://127.0.0.1:11434/v1
set HALDO_LYRICS_MODEL=DEIN_LOKALES_TEXTMODELL
```

Optional `HALDO_LYRICS_API_KEY` nur als lokale Umgebungsvariable setzen, wenn dein Lyrics-Endpunkt einen Schlüssel verlangt. Bei einem OpenAI-kompatiblen externen HTTPS-Endpunkt werden Songidee und gewählte Textparameter an diesen Anbieter übertragen. Vor der Nutzung dessen Datenschutz- und Nutzungsbedingungen prüfen. Die komplette JSON-Antwort des Lyrics-Providers wird vor dem Parsing auf maximal **512 KiB** begrenzt; sowohl ein zu großer deklarierter `Content-Length`-Wert als auch ein übergroßer gestreamter Body werden abgewiesen. Dasselbe 512-KiB-Limit gilt für die vorgelagerten ACE-Step-`/health`-/`/v1/models`- und Lyrics-`/models`-Metadaten. Für alle drei Metadaten-Endpunkte prüfen lokale Regressionen sowohl übergroße deklarierte `Content-Length`-Werte als auch übergroße gestreamte Antworten ohne `Content-Length`. Antworten ohne lesbaren Stream werden fail-closed mit `lyrics_provider_response_stream_unavailable` abgewiesen, ohne auf `arrayBuffer()` auszuweichen. Fehlerhaftes JSON liefert `lyrics_provider_response_invalid_json`; der nächste Auftrag kann nach einem Providerfehler erneut gestartet werden. Erst danach wird der enthaltene Liedtext auf maximal 30.000 Zeichen gekürzt. Ohne konfigurierten Lyrics-Dienst bleibt die Schaltfläche für neue KI-Lyrics deaktiviert; eigene Lyrics können weiterhin direkt eingegeben werden.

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

## Offizielle technische Referenzen

- ACE-Step REST API: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md
- ACE-Step API Server: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api_server.py
- ACE-Step Installation: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md
- GPU-Kompatibilität: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/GPU_COMPATIBILITY.md


## Lokale Bereitschaft prüfen (ohne Musikauftrag)

Nach dem Start des ACE-Step-API-Servers und der HalDo-Bridge kannst du die Verbindung direkt im Windows-Terminal prüfen:

```bat
node scripts/check-haldo-music-ai-readiness.mjs
```

Der Befehl fragt ausschließlich `http://127.0.0.1:8787/health` ab. Er prüft und trennt:
- Erreichbarkeit der lokalen HalDo-Bridge.
- Tatsächlich geladenes ACE-Step-DiT-Audiomodell.
- Optionales 5Hz-Language-Model (nur für Songideen ohne eigenen Liedtext / Sample-Modus erforderlich).
- Separaten Lyrics-Dienst.

Für eine lokale Entwicklungsseite mit anderer freigegebener Origin:

```bat
set HALDO_MUSIC_DIAGNOSTIC_ORIGIN=http://127.0.0.1:4173
node scripts/check-haldo-music-ai-readiness.mjs
```

Für maschinenlesbare Ausgabe:

```bat
node scripts/check-haldo-music-ai-readiness.mjs --json
```

Der Check startet weder ACE-Step noch ein Modell, lädt keine Gewichte herunter und erzeugt keinen Song. Er gibt keine API-Schlüssel aus und sendet keine Anfrage an entfernte Bridge-Hosts. Exit-Code `0` bedeutet: Der Healthcheck bestätigt das DiT-Audiomodell als bereit. Exit-Code `1` bedeutet: Bridge erreichbar, aber Audio-DiT nicht bereit. Exit-Code `2` bedeutet: lokale Verbindung, Antwort oder Diagnosekonfiguration fehlerhaft.

**Wichtig:** Ein grüner Bereitschaftscheck ist noch kein Nachweis einer echten Songgenerierung. Dafür muss anschließend ein tatsächlicher Songauftrag mit fertiger Audiodatei, Browser-Decodierung und Projektimport erfolgreich ausgeführt und angehört werden.


## Windows-Doppelklick: lokale Bereitschaft prüfen

Nach dem Start von ACE-Step und der HalDo-Bridge kannst du die Diagnose direkt über diese Datei starten:

```text
check-haldo-music-ai-readiness.bat
```

Der Starter verwendet `HALDO_NODE_EXE`, wenn du diese Variable auf deine portable `node.exe` setzt. Der Pfad darf Leerzeichen enthalten. Ohne diese Variable wird das erste `node.exe` aus dem `PATH` verwendet. Benötigt wird Node.js 22 oder neuer.

Das Fenster zeigt den Status von Bridge, ACE-Step/DiT, optionalem 5Hz-Language-Model und Lyrics-Dienst. Exit-Code `0` bedeutet, dass das DiT-Audiomodell laut Healthcheck bereit ist; `1` bedeutet, dass die Bridge erreichbar ist, das DiT-Modell aber noch nicht bereit ist; `2` steht für einen Konfigurations- oder Verbindungsfehler.

Der Windows-Starter kontaktiert ausschließlich die lokale Loopback-Bridge. Er startet keine Dienste, lädt keine Modellgewichte herunter, startet keinen Songauftrag und zeigt keine API-Schlüssel an.


## Echte lokale Generierungsprüfung (optional)

Das Skript `scripts/check-haldo-music-ai-generation.mjs` ergänzt den Readiness-Check um einen bewusst opt-in geschalteten Ende-zu-Ende-Test. Es überprüft zuerst Bridge und geladenes DiT-Modell. Ohne `--confirm-generation` wird **kein Songauftrag** gesendet:

```bat
node scripts/check-haldo-music-ai-generation.mjs
```

Für einen echten 30-Sekunden-Instrumentaltest auf dem eigenen ACE-Step-Rechner:

```bat
node scripts/check-haldo-music-ai-generation.mjs --confirm-generation --output "artifacts/haldo-ai-smoke-test.mp3"
```

Wenn du die portable Node-Version verwendest:

```bat
"%HALDO_NODE_EXE%" scripts/check-haldo-music-ai-generation.mjs --confirm-generation --output "artifacts/haldo-ai-smoke-test.mp3"
```

Der Test sendet genau einen Instrumentalauftrag ohne Lyrics und ohne 5Hz-Sample-Modus an `http://127.0.0.1:8787/api/music/songs`. Die Standarddauer beträgt 30 Sekunden; zulässig sind 30 bis 600 Sekunden. Er wartet auf eine MP3-Antwort von ACE-Step, prüft einen vorhandenen `Content-Length`-Header vor dem Lesen und liest den Audio-Body anschließend strikt als Stream mit maximal 20 MiB. Übergrößen im Header oder im tatsächlich gelesenen Stream werden sofort abgebrochen; Antworten ohne lesbaren Stream werden fail-closed abgewiesen, ohne `arrayBuffer()` zur unbeschränkten Vollpufferung zu verwenden. Danach prüft er CORS-Origin, Providerkennung, Dauer, Dateigröße und MP3-Frame-/ID3-Signatur und decodiert die vollständige Datei anschließend zwingend mit FFmpeg; FFprobe prüft zusätzlich die tatsächliche Dateidauer. Die dekodierte Dauer muss sowohl zur Providerangabe als auch zur ursprünglich angeforderten Songlänge passen (10-%-Toleranz, mindestens 2 Sekunden). Die Erfolgsanzeige nennt angeforderte und dekodierte Dauer getrennt. Ohne FFmpeg/FFprobe oder bei einem Decoder-/Dauerfehler wird keine Ausgabedatei geschrieben. Ein vorhandener Ausgabepfad wird standardmäßig nicht überschrieben; dafür ist `--overwrite` erforderlich. Die lokale Generierungsregression umfasst aktuell 29 Szenarien. Sie prüft nicht-streambare und übergroße Audioantworten, zwei 64-KiB-Grenzen für Provider-Fehlerantworten (deklarierter `Content-Length` vor dem Stream-Read sowie tatsächlich zu großer chunked Stream) und vier frühe Body-Abbrüche bei ungültigen Antwort-Headern (MIME, Origin, Providerkennung und Dauer). Bei diesen Headerfehlern wird der Response-Body abgebrochen, ohne ihn zu lesen oder per `arrayBuffer()` zu puffern. Nicht erfolgreiche Audio-Providerantworten werden vor dem Auswerten eines Fehlercodes ebenfalls begrenzt gelesen: `Content-Length` wird vorab geprüft und der tatsächliche Stream auf höchstens 64 KiB begrenzt; übergroße oder nicht-streambare Fehlerkörper werden abgebrochen und liefern nur einen neutralen HTTP-Diagnosecode statt unbeschränkt per `response.json()` eingelesen zu werden.

Optionen sind `--prompt`, `--duration-seconds`, `--timeout-ms`, `--bridge-url`, `--origin` und `--output`. Das Skript liest oder zeigt keine API-Schlüssel an und erlaubt als Bridge-Adresse nur Loopback-HTTP. Der Prompt wird über die lokale Bridge an den auf deinem Rechner konfigurierten ACE-Step-Endpunkt gesendet (Standard: `http://127.0.0.1:8001`). Falls du selbst einen entfernten HTTPS-Endpunkt konfiguriert hast, wird der Prompt dorthin übertragen. Das Skript selbst kontaktiert ausschließlich die Loopback-Bridge; es wählt keinen fremden Cloud-Provider aus.

**Wahrheitsgrenze:** Ein erfolgreicher Test belegt eine echte, vom konfigurierten ACE-Step-Endpunkt gelieferte Audiodatei und deren lokale Prüfung. Er bestätigt noch keine Gesangsqualität, Dialekt-/Sprachqualität, authentische Regionalinstrumente, Mehrspur-Stems oder menschliche Hörabnahme. Diese Prüfungen bleiben separat.


## Windows-Starter für den echten lokalen Generationstest

Der zusätzliche Starter `check-haldo-music-ai-generation.bat` ruft genau dasselbe Node-Diagnoseskript auf und übernimmt alle Argumente. Er verwendet `HALDO_NODE_EXE`, wenn du deine portable `node.exe` einträgst; Leerzeichen im Installationspfad werden unterstützt. Ohne diese Variable wird `node.exe` aus dem `PATH` gesucht. Benötigt wird Node.js 22 oder neuer.

Im Repository-Ordner:

```bat
set "HALDO_NODE_EXE=C:\Tools\Node 26\node.exe"
check-haldo-music-ai-generation.bat
```

Der normale Aufruf ist ausschließlich ein Readiness-Check und sendet keinen Songauftrag. Erst dieser bewusst manuell eingegebene Aufruf startet genau einen 30-Sekunden-Instrumentaltest:

```bat
check-haldo-music-ai-generation.bat --confirm-generation --output "artifacts\haldo-ai-smoke-test.mp3"
```

Voraussetzung für den echten Lauf sind eine gestartete lokale HalDo-Bridge, ein geladenes ACE-Step-DiT-Modell sowie `ffmpeg` und `ffprobe` im `PATH`. Der Starter installiert keine Software, lädt keine Modelle und löst ohne `--confirm-generation` keine Musikgenerierung aus.

### Begrenzter Healthcheck-Body

Die separate Bereitschaftsdiagnose `scripts/check-haldo-music-ai-readiness.mjs` fragt ausschließlich die lokale Loopback-Bridge ab. Ihre `/health`-Antwort wird bereits vor dem JSON-Parsing auf **128 KiB** begrenzt: Ein zu großer deklarierter `Content-Length`-Wert wird vor dem ersten Stream-Read abgebrochen; zusätzlich zählt der Reader die tatsächlich empfangenen Bytes und bricht chunked Antworten beim Überschreiten ab. Ein unlesbarer oder zu großer Antwortstrom wird fail-closed als Diagnosefehler behandelt. Der Check verwendet kein unbeschränktes `response.text()`, sendet keinen Songauftrag und liest keinen Provider-API-Schlüssel.

### Audio-Download: Fehler- und Abbruchpfade

Der gemeinsame ACE-Step-Provider schließt den Antwort-Body auch dann ausdrücklich, wenn der Upstream einen HTTP-Fehler liefert, bevor dem Aufrufer ein Download-Ergebnis übergeben wird oder wenn das Abbruchsignal bereits nach dem Fetch eintrifft. Ein nicht-streambarer Audio-Body wird ebenfalls verworfen; es gibt keinen `arrayBuffer()`-Fallback. So bleibt der begrenzte Stream-Pfad der einzige Weg, über den Audiodaten in den Adapter gelangen.

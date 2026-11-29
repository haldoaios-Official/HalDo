# HalDo AI OS Pro Max – vollständiges Systemaudit

**Audittag:** 29.11.2026  
**Arbeitsbranch:** `feature/haldo-system-center-pro-20261128`  
**PR:** [#7 – HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7)  
**Prüfziel:** Tatsächlichen Codebestand, Integrationen, Sicherheitsgrenzen, Avatar-/Cyborg-Fähigkeiten, Welcome-Auftritt und verbleibende Produktlücken von den geplanten Zielen trennen.

> Dieses Audit ist eine Code- und Repository-Prüfung. Es ist keine Behauptung, dass alle HalDo-Apps bereits vollständig implementiert, auf allen Geräten getestet oder auf GitHub Pages veröffentlicht sind. Fehlende Assets und Backend-Dienste werden ausdrücklich als fehlend ausgewiesen.

## 1. Ergebnis in Klartext

HalDo besitzt bereits eine umfangreiche Browser-OS-Grundlage mit Fensterverwaltung, App-Registry, Kategorien, mehreren Fachmodulen, Welcome-Experience, Sprachfunktionen, Systemdiagnose, App-Inventar, Dependency Monitor und automatisierten Tests.

Der Anspruch „wie ein echter lebendiger Mensch, Roboter oder Cyborg“ ist dagegen noch nicht vollständig erfüllt. Die vorhandenen eigenständigen Avatar-Seiten sind überwiegend animierte Foto-/Canvas-Demos. Der separate Human3D-Engine-Code existiert, aber seine vier vorgesehenen rigged Avatar-GLB-Dateien fehlen im Repository, und die Hauptdatei `index.html` lädt diese Engine derzeit nicht. Ohne passende 3D-Modelle kann das System keinen echten menschlichen/robotischen 3D-Avatar mit Skelett, Animationen und Gesichtsbewegungen anzeigen.

Die wichtigste Sicherheitslücke war ein in mehreren öffentlichen HTML-Dateien eingebetteter JSONBin-Master-Key. Die betroffenen aktuellen Frontend-Dateien wurden auf lokale Speicherung umgestellt und die Cloud-Lese-/Schreibwege deaktiviert. Ein alter Schlüssel, der bereits in öffentlichen Git-Commits stand, muss trotzdem beim Anbieter widerrufen/rotiert werden. Das Entfernen aus dem aktuellen Dateistand löscht keine frühere Git-Historie.

## 2. In diesem Audit-Zyklus korrigierte Punkte

### 2.1 HTML-Dokumentstruktur

- Alle Skripte der Hauptseite stehen vor dem finalen `</body>` und `</html>`.
- Nach `</html>` steht kein nachträglich angehängter App-Code.
- `scripts/test-inline-script-integrity.mjs` prüft die abschließende Reihenfolge, die eindeutigen Script-IDs und genau einen schließenden `</body>`.

### 2.2 Welcome-Experience und Markenbild

- Das Welcome-Bild bleibt `logo.png`; die Datei wurde nicht ersetzt oder überschrieben.
- Die Welcome-Build-Anzeige ist auf `166.0.0` ausgerichtet.
- Unten wird sichtbar „Präsentiert von Halil Donma · HalDo“ angezeigt.
- Die goldenen Flügel haben eine deutlichere Öffnungs-/Schließbewegung. Die CSS-Animation respektiert weiterhin die vorhandene Reduced-Motion-Regel.
- Das Engelmotiv ist ein animierter digitaler Empfangsauftritt – es ist kein Nachweis eines lebenden Menschen oder eines vollständig rigged 3D-Avatars.
- `haldo-face.jpg` liegt als separate Bilddatei im Repository. Ihr Bildinhalt konnte in diesem Audit nicht visuell bestätigt werden. Deshalb wurde sie nicht anstelle von `logo.png` eingesetzt.

### 2.3 Frontend-Sicherheit und Cloud-Synchronisierung

Die folgenden öffentlichen Standalone-Seiten hatten denselben hartcodierten JSONBin-Master-Key und/oder Cloud-Synchronisierung:

- `cyborg.html`
- `robot.html`
- `human.html`
- `holo.html`
- `avatar-test.html`
- `haldo-clone.html`
- `ai.html`
- `bild-studio.html`

Korrektur im aktuellen Branch:

- Die nicht-leeren JSONBin-`CLOUD_KEY`-Werte wurden aus allen acht Dateien entfernt.
- In sieben Avatar-/KI-Demos ist `CLOUD_KEY` leer; die Cloud-Initialisierung bricht vor einem Netzwerkaufruf ab. Cloud-Pull und Cloud-Push besitzen ebenfalls Schlüsselprüfungen und laufen ohne konfigurierten Schlüssel nicht.
- In `bild-studio.html` wurde die nicht verwendete Cloud-Credential-Verdrahtung entfernt; die Galerie bleibt lokal in IndexedDB.
- Die Oberflächen melden lokale Speicherung statt eine nicht vorhandene Cloud-Verbindung vorzutäuschen.
- Das Synchronisieren des Groq-API-Schlüssels in Cloud-Chatdaten wurde entfernt.
- Der generische Einstellungen-Import in `avatar-test.html` schließt `groqKey` explizit aus.
- `scripts/test-frontend-secret-safety.mjs` prüft die acht Seiten gegen erneute eingebettete Geheimnisse und API-Key-Transfers.

**Kritische Veröffentlichungsgrenze:** Die obige Korrektur gilt zunächst nur im offenen PR-Branch. Ein separater direkter Abruf bestätigte am 29.11.2026 denselben nicht-leeren `CLOUD_KEY`-Wert in acht Dateien aus `main`: `cyborg.html`, `robot.html`, `human.html`, `holo.html`, `avatar-test.html`, `haldo-clone.html`, `ai.html` und `bild-studio.html`. Sieben Seiten verwenden ihn in aktiven `X-Master-Key`-JSONBin-Requests. `bild-studio.html` enthält den Wert und einen nicht mehr verwendeten Header-Helfer, hat aber keinen JSONBin-Endpunkt; die Galerie bleibt lokal. Die Gültigkeit beim Anbieter wurde nicht durch einen Testzugriff verifiziert; wegen der öffentlichen Einbettung sind die eingebetteten Werte als kompromittiert zu behandeln. Solange PR #7 nicht freigegeben übernommen und GitHub Pages danach erfolgreich veröffentlicht wurde, ist die öffentliche Hauptversion nicht bereinigt. Frühere Git-Commits können die eingebetteten Werte ebenfalls enthalten.

**Manuelle Sicherheitsaktion bleibt erforderlich:** Die in `main` öffentlich eingebetteten JSONBin-Werte sind als kompromittiert zu behandeln, unabhängig davon, ob sie beim Anbieter noch akzeptiert würden. Widerrufe/rotiere den JSONBin-Master-Key im Anbieter-Konto, erstelle erforderliche neue, eingeschränkte Zugangsdaten ausschließlich serverseitig und prüfe alle zugehörigen Cloud-Bins auf sensible Chat-/Schlüsselwerte. Frühere öffentliche Git-Commits werden durch die PR-Korrektur nicht rückwirkend bereinigt. Die im Browser lokal gespeicherten Nutzer-API-Schlüssel bleiben lokal; sie werden nicht mehr mit den Cloud-Chatdaten übertragen.

### 2.4 Human3D und Identity Bridge

- Die Engine erkennt weiterhin Meshes, echte SkinnedMeshes, Skelettknochen, Animationsclips, Morph-Targets und benannte Gesichts-Morph-Targets.
- Die vier vorgesehenen Modelle `haldo-human.glb`, `haldo-cyborg.glb`, `haldo-android.glb` und `haldo-robot.glb` waren unter `assets/avatars/` nicht vorhanden.
- Diese Modelle werden jetzt im Engine-Code als nicht verfügbar markiert, bis sie ausdrücklich registriert werden. Ein fehlendes Modell erzeugt keinen irreführenden Ladeversuch.
- Die Engine hört jetzt zusätzlich auf `haldo:identity:bridge`, das normalisierte Ereignis der Living Identity Bridge.
- Eine später bereitgestellte, passende GLB-Datei kann über `registerModel()` registriert werden.
- `scripts/test-human3d-capabilities.mjs` prüft die fehlenden Modell-Assets, die Bridge-Verbindung und die Ablehnung eines nicht vorhandenen Modells.

**Wichtig:** Medizinische Anatomie-GLBs werden nicht als Menschen-/Roboter-Avatare missbraucht. Ein anatomisches Modell ist kein rigged Ganzkörper-Avatar.

### 2.5 KI-Provider-Standardmodelle

- Gemini-Standard: `gemini-3.8-flash`.
- Claude-Standard: `claude-haiku-5-5`.
- OpenAI-Standard wurde von `gpt-4o-mini` auf `gpt-6.2-sol` aktualisiert. Die aktuelle OpenAI-Modellübersicht führt GPT-6.2 Sol als Standardmodell für alltägliche Workloads; die Modellseite bestätigt, dass es sowohl Chat Completions als auch Responses unterstützt. GPT-4o mini ist im aktuellen Modellkatalog als deprecated gelistet. `ai-core.js` nutzt derzeit weiterhin Chat Completions.
- Ein Regressionstest prüft die neuen Provider-Defaults und verhindert die Rückkehr der eingestellten Gemini-2.0-Flash- und Claude-3.5-Haiku-IDs.

Diese Änderung aktualisiert nur die Modell-Defaults im separaten `ai-core.js`. Sie integriert den Provider-Core nicht automatisch in `index.html` und stellt keine API-Schlüssel, keinen Server-Proxy und keinen Produktivbetrieb bereit.

### 2.6 Zentrale Build-/Versionskonsistenz

- Das System Center hatte zuvor eine Versionsabweichung gezeigt: Seitentitel/Master-Metadaten v166, aber `H.SystemV157.getVersion()` meldete weiterhin v161.
- Ursache war `BUILD='161.0.0'` im zentralen System-/Dispatcher-/Update-/Backup-Core. Die spätere Welcome-Initialisierung aktualisierte nur das öffentliche Versionsfeld, nicht die geschlossene `getVersion()`-Funktion.
- Die zentrale Build-Konstante ist jetzt ebenfalls `166.0.0`; damit melden Seitentitel, Welcome, Systemkern, Master-Metadaten, Update Center und Backup/Recovery denselben App-Build.
- `scripts/test-version-consistency.mjs` prüft die tatsächlichen Inline-Script-Blöcke und den zentralen Versionsvertrag. Die Chromium-Abnahme prüft zusätzlich die angezeigten Werte.

## 3. Tatsächlicher Avatar-/Cyborg-Stand

| Bereich | Tatsächlicher Status im geprüften Repository |
|---|---|
| Goldenes Welcome-Emblem | Vorhanden; `logo.png` in goldenem Rahmen mit animierten Flügeln |
| Menschliches Foto-Avatar | Standalone Canvas-Demos vorhanden; keine echte Skelettanimation |
| Roboter-/Cyborg-Fotoeffekte | Standalone Canvas-/Overlay-Demos vorhanden; kein nachgewiesenes rigged 3D-Modell |
| Human3D Engine | Quellcode vorhanden; wird aktuell nicht aus der Hauptdatei eingebunden |
| Mensch-GLB | Fehlend unter `assets/avatars/` |
| Cyborg-GLB | Fehlend unter `assets/avatars/` |
| Android-GLB | Fehlend unter `assets/avatars/` |
| Roboter-GLB | Fehlend unter `assets/avatars/` |
| Skelettanimation in echtem Avatar | Erst nach Bereitstellung geeigneter SkinnedMesh-/Rig-Assets nutzbar |
| Gesichtsbewegung/Lip-Sync | Kein vollständiger, durchgängiger AI-Audio-/Viseme-/Morph-Target-Livepfad in der Haupt-App nachgewiesen |
| Identity Bridge | Vorhanden; Human3D hört jetzt auch auf das normalisierte Bridge-Event |
| Physische Roboter-Hardwaresteuerung | Kein durchgängiger Hardware-/ROS-/Aktuatorpfad in der geprüften Haupt-App nachgewiesen |

### 3.1 Was für einen echten digitalen Menschen/Cyborg benötigt wird

Für einen glaubwürdigen 3D-Avatar braucht jedes Modell mindestens:

1. Ein lizenziertes, optimiertes glTF/GLB-Modell.
2. Ein korrektes humanoides Skelett (SkinnedMesh/Skeleton) mit sinnvoll benannten Knochen.
3. Animationsclips für Idle/Atmen, Blick, Kopfbewegung, Winken, Gehen und Gesten.
4. Gesichts-Morph-Targets für Blinzeln, Mimik und Mund-/Visemformen.
5. Eine Laufzeitverbindung zwischen HalDo Identity, KI-Status, Sprache/TTS, Audio-Zeit und den Avatar-Animationen.
6. Ladefortschritt, Abbruch, Fehleranzeige, Fallback, Speicherfreigabe und Performance-Profile für Mobilgeräte/Desktop.

Die glTF-Spezifikation unterstützt Skinning/Animation und Morph Targets; sie liefert jedoch keine fertigen HalDo-Modelle oder automatisch passende Lippen-Synchronisierung. Three.js GLTFLoader lädt glTF-2.0-Assets, deren Inhalte müssen tatsächlich vorhanden und korrekt aufgebaut sein.

## 4. Tatsächlicher KI- und Sprachstand

- `ai-core.js` und `ai-engine.js` sind eigenständige Module, aber nicht Teil der Script-Einbindungen der aktuellen `index.html`. Der Code dieses Audits ändert daran nichts; die Haupt-Shell erhält dadurch noch keinen Provider-Agenten und kein aktives lokales Modell.
- `ai-avatar.js` und `avatar.js` sind weitere separate Avatar-Widgets; sie sind keine rigged Ganzkörper-Avatare und werden nicht als vollständiger Human3D-Laufzeitpfad eingebunden.
- `ai-core.js` verwendet vom Benutzer konfigurierte Provider-Schlüssel und sendet direkte Browser-Anfragen. Der OpenAI-Standard ist jetzt `gpt-6.2-sol`; der alte Standard `gpt-4o-mini` ist deprecated. Der Gemini-Schlüssel wird nicht mehr in den URL-Query-String geschrieben, sondern über `x-goog-api-key` übertragen. Das beseitigt die URL-Log-Leckstelle, macht einen Browser-Schlüssel aber nicht geheim: Der Nutzer kann ihn weiterhin in Browser-/Netzwerkwerkzeugen sehen. Für ein öffentliches Mehrbenutzer-Produktivsystem ist ein serverseitiger Proxy mit serverseitigem Secret-Management erforderlich.
- OpenAI empfiehlt, API-Schlüssel nicht in Browser-/Client-Code offenzulegen und stattdessen auf einem Server zu speichern.
- Für Echtzeit-Sprache kann ein Backend kurzlebige Client-Secrets ausstellen; der permanente API-Hauptschlüssel bleibt serverseitig.
- Web Speech / SpeechRecognition ist browserabhängig und nicht überall verfügbar; ein Browser-Sprachdienst ist nicht automatisch offline oder auf jedem Endgerät gleich.
- WebGPU ist nicht in allen relevanten Browser-/Gerätekonfigurationen verfügbar. GPU-Funktionen brauchen Fallbacks (z. B. WebGL/CPU) und klare Capability-Prüfung.

### Zielarchitektur für HalDo AI ↔ Cyborg ↔ Avatar

`Nutzer-Eingabe → HalDo AI Core → sichere Provider-/Offline-Runtime → Antwort/Tools → TTS/Audio → Zeit-/Viseme-Daten → Human3D/Cyborg/Robot-Rig → Emotions-/Activity-State → UI/Identity Bridge`

Diese Pipeline muss mit echten Laufzeitereignissen und einem echten Modell getestet werden. Die bloße Anzeige eines Chatfensters oder die Änderung einer CSS-Klasse ist kein Nachweis einer vollständigen KI-Person.

## 5. Noch offen – verbindlicher Arbeitsplan

### Kritisch – Sicherheit und Vertrauen

- Den alten JSONBin-Master-Key im Anbieter-Konto rotieren/widerrufen.
- Prüfen, ob alte Cloud-Bins Chatverläufe oder API-Schlüssel enthalten, und sensible Einträge im Anbieter-Konto löschen.
- Server-Proxy für OpenAI/Gemini/Claude/Groq implementieren, bevor Cloud-/Provider-Zugriffe als öffentlich produktiv gelten.
- Keine API-Schlüssel, privaten Tokens oder Patientendaten in Repository, Browser-Logs oder öffentliche Exporte schreiben.

### Hoch – echte Avatar-Runtime

- Vier lizenzierte, rigged Avatar-Assets (Mensch, Cyborg, Android, Roboter) bereitstellen.
- Asset-Manifest mit Dateiname, SHA-256, Lizenz, Rig-/Clip-/Morph-Fähigkeiten, Version und Größe ergänzen.
- Human3D Engine erst nach erfolgreichem Asset-/Dependency-Audit in die Haupt-App integrieren.
- GLTFLoader-Version zentral vereinheitlichen; aktuell existieren im Projekt verschiedene Three.js-Generationen.
- Identity-Bridge-Ereignisse an KI-State, Animations-Controller und Audio-/Viseme-Steuerung anbinden.
- Lip-Sync und Gesichtsausdruck mit echtem TTS-Audio im Browser testen.

### Hoch – KI-Kern

- `ai-core.js` in HalDo Registry/Launcher und die zentrale Runtime integrieren, ohne ein zweites konkurrierendes `HalDo.AI` zu erzeugen.
- Serverseitige Authentifizierung, Quoten, Kostenlimits, Fehlerbehandlung und Provider-Ausfall-Fallbacks implementieren.
- Responses-/Realtime-Architektur (oder passende Provider-Alternativen) mit Text, Bild, Audio und Tool-Aufrufen testen.
- Offline-Modelle nur nach Geräte-/RAM-/GPU-Check laden; WebGPU-Fallback und Modell-Download-Status anzeigen.

### Mittel – Produktabdeckung

- Jede App einzeln implementieren, registrieren, starten, speichern, exportieren und auf Fehler prüfen.
- 375 A–Z-Zielplätze bleiben Planungsumfang; 227 ausdrücklich benannte Vorschläge sind keine fertigen Apps.
- Medizinische, Pflege-, Rechts-, Finanz- und Notfallbereiche benötigen eigene fachliche Prüfung, Datenschutz und klare Grenzen.
- Projektfortschritt muss zwischen geplant, im Code, registriert, gestartet, getestet, abgenommen, gemergt und veröffentlicht unterscheiden.

## 6. Offizielle technische Referenzen

- [OpenAI – API authentication and key security](https://developers.openai.com/api/reference/overview): API-Hauptschlüssel sind geheim und gehören nicht in Browser-/Client-Code.
- [OpenAI – aktuelle Modellübersicht](https://developers.openai.com/api/docs/models): GPT-6.2 Sol ist das empfohlene Standardmodell für alltägliche Anwendungen; GPT-4o mini ist deprecated. [GPT-6.2 Sol – Modelldetails](https://developers.openai.com/api/docs/models/gpt-6.2-sol) bestätigt Chat Completions und Responses API.
- [Google AI Studio – Gemini API keys](https://aistudio.google.com/docs/api-key): API-Schlüssel vertraulich behandeln und in produktiven Client-Apps nicht ausliefern; ein Backend-Proxy soll die Provider-Anfrage übernehmen.
- [OpenAI – Responses API migration guide](https://developers.openai.com/api/docs/guides/migrate-to-responses): Responses API wird für neue Integrationen empfohlen; Chat Completions bleibt unterstützt.
- [OpenAI – Realtime API / voice agents](https://developers.openai.com/api/docs/guides/realtime): Ein serverseitig ausgestelltes kurzlebiges Client-Secret kann an den Browser übergeben werden.
- [Anthropic – current model overview](https://platform.claude.com/docs/en/models/overview): aktuelle Claude-Modelle und API-IDs.
- [Anthropic – model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations): Claude 3.5 Haiku wurde am 19.02.2026 retired; aktuelle Ersatz-IDs sind dort angegeben.
- [Google – Gemini model deprecations](https://ai.google.dev/gemini-api/docs/deprecations): Gemini 2.0 Flash wurde zum 01.06.2026 abgeschaltet; aktuelle Gemini-3.8-Modelle sind gelistet.
- [Three.js – GLTFLoader](https://threejs.org/docs/#examples/en/loaders/GLTFLoader): glTF-2.0-Ladepfad.
- [Khronos – glTF specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html): Skinning, Animation und Morph Targets.
- [MDN – SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition): browserabhängige Unterstützung.
- [MDN – WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU): begrenzte Verfügbarkeit und sichere Kontextanforderung.

## 7. Prüfstatus und Veröffentlichungsgrenze

Dieses Audit-Dokument und seine Regressionstests gehören zum offenen PR #7. [GitHub Actions Run #326](https://github.com/haldoaios-Official/HalDo/actions/runs/46284699096) war erfolgreich auf dem PR-Head [`ac093229f685740ae430eaf36444cf8e3f1c35a3`](https://github.com/haldoaios-Official/HalDo/commit/ac093229f685740ae430eaf36444cf8e3f1c35a3); enthalten waren Frontend-Geheimnisprüfung, aktuelle AI-Modell-Defaults, Build-Versionskonsistenz, System-Center-Verträge, HTML-/Script-Integrität und Chromium-System-Center-Abnahme einschließlich des Originalporträts. Der Lauf bestätigt nur den genannten Commit und die darin enthaltenen automatisierten Tests. Er ersetzt keine manuelle Prüfung aller Apps und ist keine GitHub-Pages-Veröffentlichung. main ist bis zur genehmigten Übernahme noch nicht mit den Sicherheitskorrekturen aktualisiert.

**Aktuelle CI-Prüfung:** [Run #333](https://github.com/haldoaios-Official/HalDo/actions/runs/46287946504) war erfolgreich auf dem Anwendungscode-Commit `fb4fcfb4ad450590e085d4eafab9f39c348f32ce`. Die Prüfkette umfasst `scripts/test-frontend-secret-safety.mjs`, das alle acht öffentlichen Demo-Dateien gegen eingebettete JSONBin-/Provider-Geheimnisse und Schlüsselübertragung prüft, und die Chromium-Browserabnahme, die die korrekte Trennung zwischen sieben aktiven JSONBin-Seiten und dem lokalen Bildstudio sowie die VRM-Roadmap-Anzeige im System Center bestätigt. PR #7 bleibt offen und nicht gemergt; 37 Dateien sind geändert, der Branch ist noch nicht veröffentlicht.

**Nächster echter Meilenstein:** den JSONBin-Master-Key im Anbieter-Konto rotieren/widerrufen, anschließend eine sichere Backend-Proxy-Grundlage und lizenzierte rigged Avatar-Assets bereitstellen, dann Human3D in einer eigenen Browser-Abnahme integrieren. Erst danach kann die digitale Person mit HalDo AI, Sprache, Gesichtsausdruck und Bewegung als funktionsfähige zusammenhängende Avatar-Runtime getestet werden.


## 8. Nachprüfung am 29.11.2026 – AI-/Avatar-Claims und Provider-Defaults

- Der System-Center-Profiltext für den Avatar wurde korrigiert: Das aktive DOM/CSS-Gesicht und Browser-TTS/SpeechRecognition bleiben als vorhandene UI-Funktionen sichtbar; ein Provider-Agent in der Haupt-Shell wird nicht behauptet.
- `ai-core.js` (Gemini/OpenAI/Claude) und `ai-engine.js` (WebLLM/Wllama) bleiben separate, nicht in `index.html` geladene Module. Die Haupt-Shell besitzt damit noch keinen verifizierten KI-Provider-Agenten und kein aktives lokales Modell.
- Human3D `inspectModelCapabilities()` erkennt Mesh-/SkinnedMesh-/Skeleton-/Morph-Target-/Animationsclip-Merkmale. Das ist eine Strukturprüfung; Morph Targets werden nicht anhand von Sprache gesteuert und echte Viseme-/Phonem-Lippensynchronisation ist nicht implementiert.
- OpenAI-Standard in `ai-core.js` ist jetzt `gpt-6.2-sol`. Laut aktueller offizieller OpenAI-Modellübersicht ist GPT-6.2 Sol das Alltags-Standardmodell; GPT-4o mini ist deprecated. Gemini-Standard bleibt `gemini-3.8-flash`, Claude-Standard `claude-haiku-5-5`.
- Die Gemini-API-Key-Übertragung wurde aus der URL-Query in den Header `x-goog-api-key` verlegt. Das verhindert, dass der Schlüssel als URL-Query in typischen URL-Logs auftaucht; die direkte Browser-Anfrage bleibt ein BYOK-Prototyp, weil Nutzer den Schlüssel in den Browser-Netzwerkwerkzeugen sehen können.
- Neuer Regressionstest `scripts/test-ai-provider-model-defaults.mjs` prüft GPT-6.2 Sol, alte OpenAI-/Provider-Defaults und den Gemini-Header.

**Noch notwendige Voraussetzungen für die vollständige lebendige KI-/Cyborg-Runtime:** sichere Backend-Proxy-/Realtime-Client-Secret-Ausgabe, KI-Agent-/Tool-Integration in die Haupt-Shell, vier lizenzierte rigged GLB-Assets, echter Modell-Load-/Render-Test, Audio-/Viseme-/Morph-Controller, Crossfade-/Emotion-State-Verbindung, Browser-/Mobilgeräte-Performanceprüfung. Diese Leistungen sind noch nicht als fertig implementiert oder freigegeben markiert.

Offizielle Referenzen: [OpenAI Models](https://developers.openai.com/api/docs/models), [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol), [OpenAI Realtime API](https://developers.openai.com/api/docs/guides/realtime), [Gemini API key safety](https://aistudio.google.com/docs/api-key), [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html), [Three.js AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html).


## 9. Living-Avatar-Porträt und sichere Backend-Eingabe – 29.11.2026

- Die Hauptseite `index.html` zeigt im Fenster `H.LivingAvatar` (HalDo AI / Cyborg-JARVIS) jetzt das originale `logo.png` als animierte 2D-Hologramm-Porträtansicht. Die Datei wird nicht verändert oder ersetzt.
- Wenn `logo.png` nicht geladen oder dekodiert werden kann, blendet der Avatar das vorhandene CSS-Gesicht als Fallback ein. Der Portrait-Glow ändert seine Lichtdarstellung in den vorhandenen Browser-Sprachzuständen; das ist keine echte Gesichtsanimation und kein Lip-Sync.
- Die Chromium-Abnahme bestätigt den realen PNG-Decode, die Bildquelle `logo.png`, den Fallback über eine tatsächlich fehlgeschlagene Test-Bildanfrage und die URL-Richtlinie.
- Der optionale Backend-Endpunkt akzeptiert nur HTTPS oder HTTP für lokale Loopback-Entwicklung (`localhost`, `127.0.0.1`, `[::1]`). URLs mit Benutzername/Passwort oder Fragment werden abgelehnt. Anfragen haben einen 20-Sekunden-Abbruch. Das schützt nicht vor unsicheren Endpunkten oder fehlender Server-Authentifizierung; der Backend-Server muss Authentifizierung, CORS, Quoten und Provider-Geheimnisse weiterhin serverseitig kontrollieren.
- [GitHub Actions Run #323](https://github.com/haldoaios-Official/HalDo/actions/runs/46284159179) bestätigte den ersten Chromium-Decode und Fehler-Fallback des Originalporträts.
- [GitHub Actions Run #326](https://github.com/haldoaios-Official/HalDo/actions/runs/46284699096) bestätigte auf PR-Head `ac093229f685740ae430eaf36444cf8e3f1c35a3` zusätzlich die neue System-Center-Karte und die dazugehörigen Browser- und Vertragsprüfungen.

**Weiter offen:** rigged 3D-Mensch-/Cyborg-/Android-/Roboter-GLBs, Human3D-Einbindung in die Hauptseite, Audio-zu-Viseme-/Phonem-Morphsteuerung, ein echter Provider-Agent mit Tool-Routing und sicherem Backend, sowie physische Robotik-/Aktuator-Anbindung. Das Foto-Porträt ist eine 2D-Ansicht und darf nicht als vollständiger lebendiger 3D-Mensch bezeichnet werden.


## 10. Recherche: technische Zielarchitektur für den echten HalDo Living Avatar – 29.11.2026

**Status dieser Sektion:** Recherche und Architekturvorschlag. Die VRM-Runtime, die Modelle und die Audio-Lip-Sync-Pipeline sind noch nicht implementiert und dürfen nicht als verfügbar angezeigt werden.

### 10.1 Format und Laufzeit

- **Empfohlenes Ziel-Format:** VRM 1.0 für die humanoiden Profile Mensch, Cyborg und Android. Der VRM-Standard beschreibt Humanoid-Bones, Expressions, LookAt und SpringBone. Seine Update-Reihenfolge führt zuerst Humanoid-Bones und LookAt aus, danach Expressions für Emotionen, Lip-Sync und AutoBlink, dann Constraints und SpringBone.
- **Three.js-Kompatibilität:** Die aktuelle `@pixiv/three-vrm` v3 Dokumentation zeigt eine ESM-Nutzung mit Three.js 0.180.0. Die vorhandene HalDo Human3D-Engine basiert auf Three.js r128. Deshalb darf die neue VRM-Runtime nicht ungetestet in denselben globalen Three.js-Kontext eingefügt werden. Empfehlung: zunächst ein isoliertes, explizit versioniertes VRM-Rendering-Modul mit eigenem Canvas/Renderer und definierter Lifecycle-API; danach kann eine kontrollierte Vereinheitlichung der Three.js-Version geprüft werden.
- **Lizenztrennung:** Die `three-vrm` Bibliothek ist MIT-lizenziert; das verleiht keine Rechte an den geladenen Avatar-Modellen, Texturen, Stimmen oder Animationen. Jedes Asset benötigt eine eigene Herkunfts- und Lizenzprüfung.
- **VRoid-Vorsicht:** Laut pixiv dürfen selbst erstellte VRoid-Modelle grundsätzlich kommerziell genutzt werden, sofern alle Inhalts-/Preset-Lizenzen eingehalten werden. Das Erstellen einer App, die VRoid-basierte modifizierte oder kombinierte Mesh-/Textur-Modelle erzeugt oder ausgibt, benötigt jedoch eine separate Anwendungslizenz von pixiv. Für HalDo sollte deshalb ein eigens beauftragtes Modell mit schriftlich geklärten Nutzungs-, Bearbeitungs- und Weitergaberechten bevorzugt werden; ein VRoid-Asset ist nur nach Einzelprüfung der enthaltenen Presets geeignet.

### 10.2 Zielkomponenten für eine echte digitale Person

1. **Asset-Paket:** Mensch, Cyborg, Android und Roboter als separate, optimierte Modelle. Für jedes Asset: rigged Skeleton, klare Bone-Namen, Idle-/Gesture-/Emotion-Animationen, Gesichts-Expressions, Lizenzmanifest, Dateihash, Quelle und getestete Modellversion. Anatomie-GLBs bleiben davon getrennt.
2. **Model Loader:** VRM-/glTF-Loader mit Ladefortschritt, Zeitlimit, Retry, Fallback, Bounding-Box-Framing, Kamera-Setup, ResizeObserver, WebGL-Verlustbehandlung und vollständigem Dispose aller GPU-Ressourcen.
3. **Identity Adapter:** eindeutige Zustände `idle`, `listening`, `thinking`, `speaking`, `answering`, `error`; verbindet die vorhandene Living Identity Bridge mit Bone-/Expression-/Gaze-Controllern. Keine doppelte zweite Identitätsquelle.
4. **Gesicht und Blick:** VRM-Expressions für Blinzeln, Freude, Trauer, Ärger und Vokale; Blickrichtung und Kopf-/Augenbewegung. Die tatsächlichen vorhandenen Expression-Namen jedes Modells sind beim Import zu validieren.
5. **Echte Lip-Sync:** TTS-Audio oder Realtime-Audio liefert zeitbezogene Phonem-/Viseme-Signale; ein Controller überführt diese in die tatsächlich vom Modell unterstützten Mund-Expressions. Nur ein sprechender Text oder eine pulsierende Glow-Animation ist keine Lip-Sync.
6. **KI-Verbindung:** ein authentifizierter Backend-Proxy kontrolliert Provider-Geheimnisse, Nutzer, Berechtigungen, Quoten, Limits, Tool-Aufrufe, Audit-Logs und Abbruch. Browser-BYOK bleibt als expliziter Einzelbenutzer-Modus mit Warnung getrennt.
7. **Robotik:** die virtuelle Roboterfigur bleibt von realen Aktuatoren getrennt. Physische Geräte benötigen einen eigenen authentifizierten Gateway-Dienst, Netzwerksegmentierung, manuelle Zustimmung für Bewegungen und unabhängige Not-Aus-/Sicherheitslogik.
8. **Qualitätsprüfung:** pro Modell: GLB/VRM-Parse, Bone-/Animation-/Expression-Contract, Screenshot/Framing, Mimik, Blick, Blink, Audio-Viseme-Sync, 30–60-minütiger Lifecycle-/Memory-Test sowie Desktop-/Mobilgeräte-Performance. Erst nach bestandener Einzelprüfung darf ein Profil „startbereit“ heißen.

### 10.3 Umsetzungsreihenfolge

- **Phase A – Grundlage:** Lizenzierte Mensch-Figur, separater VRM-Renderer, Asset-Manifest, deterministischer Loader-/Unload-Test.
- **Phase B – Lebendigkeit:** Idle, Atmung, Blink, Blick, einfache Gesten und Emotionswechsel über den vorhandenen Identity Adapter.
- **Phase C – Stimme:** TTS-/Realtime-Playback mit zeitbezogener Viseme-Steuerung und messbarer Audio-/Mund-Synchronität.
- **Phase D – KI-Agent:** Backend-Proxy, sichere Nutzer-/Provider-Verknüpfung, Tool-Routing, Berechtigungen, Einwilligungs-Gedächtnis und Fehlerbehandlung.
- **Phase E – Cyborg/Android/Roboter:** separate Modelle, Materialien und Animationen; anschließend – nur falls gewünscht – eigenständige Robotik-Gateway-Spezifikation.

**Entscheidung:** Kein fremdes Modell wird ohne nachgewiesene Lizenz und Modellprüfung in den öffentlichen Build aufgenommen. Keine Anatomie-Modelle als Avatar-Ersatz. Das originale `logo.png` bleibt unverändert der Marken-/Willkommensanker, während die digitale Person ein separates, lizenziertes 3D-Asset erhält.

**Offizielle Recherchequellen:** [VRM 1.0 Specification](https://github.com/vrm-c/vrm-specification/tree/master/specification/VRMC_vrm-1.0), [@pixiv/three-vrm – MIT library and Three.js integration](https://github.com/pixiv/three-vrm), [VRoid model commercial-use FAQ](https://vroid.pixiv.help/hc/en-us/articles/4405813333657-Can-I-use-the-models-created-with-VRoid-Studio-Stable-Ver-for-commercial-purposes), [VRoid Studio Guidelines – app creation restrictions](https://vroid.com/en/studio/guidelines), [OpenAI API key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety), [MDN SpeechRecognition support](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

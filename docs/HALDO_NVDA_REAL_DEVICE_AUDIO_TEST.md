# HalDo – NVDA-Screenreader-Prüfung unter Windows

## Zweck und klare Grenze

Der Windows-CI-Lauf installiert die offizielle NVDA-Version, prüft deren SHA-256-Prüfsumme und startet die echte HalDo-Haupt-Shell in Chromium. Auf dem geprüften PR-Head bestätigt NVDA **29 tatsächliche Sprachansagen in acht Apps** und insgesamt **30/30 Checks** (29 Sprachansagen plus Prüfung auf ungefangene Browserfehler).

| App | Sprachansagen | Beispiele / geprüfte Inhalte |
|---|---:|---|
| Arztbuch | 1 | Tresor-Passphrase |
| E-Mail | 1 | Kontoadresse |
| Chat Pro / Chat | 5 | Tresor-Passphrase, Bestätigung, Nachrichtenfeld, Suche, ausdrückliche KI-Datenschutzfreigabe |
| Telefon | 1 | Wählfeld |
| Einstellungen | 1 | Profilname |
| Sprachstudio | 1 | Sprachauswahl |
| Emoji Pro Max | 10 | Tresor, Szenenbeschreibung, Handlungsfolge, Personen-/Porträtfelder, Gedankenblase und dynamische Statusmeldung |
| Musikstudio | 9 | Songidee, Lyrics, Sprache, Genre, Stimmung, Gesang, Dauer, Tempo und Tembûr |
| **Gesamt** | **29** | **8 Apps** |

Der aktuelle Windows-CI-Nachweis für den PR-Head `58b27893d03f8a139ea8f96664229a84e569f96d` ist [Run 50478927148](https://github.com/haldoaios-Official/HalDo/actions/runs/50478927148). Er bestätigt **29/29 NVDA-Sprachansagen** im sichtbaren Speech Viewer und **30/30 Gesamtprüfungen**. Die dynamische Formular-, Tastatur- und Mobil-Accessibility-Suite bestand **45/45 Checks**. Der Profileintrag wird vor dem Fokus mit `NVDA Testprofil` befüllt, damit kein persönlicher Standardwert in CI-Protokolle gelangt. Der Reader-Timeout-Fix wird durch diesen vollständigen Lauf bestätigt. Ein Cloud-Runner bestätigt weiterhin nicht das tatsächliche Hören durch einen Menschen.

## Lokaler Hörtest auf einem echten Windows-PC

Dieser zusätzliche Test ist für einen Windows-PC mit funktionierendem Lautsprecher oder Kopfhörer vorgesehen. Er ist nicht Teil des GitHub-CI-Laufs und verändert weder `main` noch GitHub Pages.

Voraussetzungen:

- Windows 10 oder Windows 11 mit einem aktiven Soundgerät.
- Node.js 22 oder neuer und Playwright.
- Internetzugang, falls NVDA noch nicht im lokalen Testcache liegt.
- Das HalDo-Repository auf dem zu prüfenden PR-Branch.
- PowerShell im Wurzelverzeichnis des Repositorys.

Ausführung:

```powershell
npm install --no-save --package-lock=false playwright
npx playwright install chromium
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\run-nvda-real-device-audio-test.ps1
```

### Schutz der PowerShell-Umgebung

Der Test sichert vor dem Start die bisherigen Prozess-Umgebungswerte von `NVDA_PATH`, `NVDA_CONFIG_PATH`, `NVDA_LOG_PATH` und `HALDO_REAL_DEVICE_AUDIO`. Während des Laufs setzt er die benötigten Testwerte; nach dem Beenden von NVDA stellt ein verschachtelter `finally`-Block die ursprünglichen Werte wieder her. Das gilt auch dann, wenn das Beenden des NVDA-Prozesses selbst einen Fehler auslöst. Bereits vorhandene Werte werden nicht pauschal gelöscht.

Die Regression prüft die Sicherung und Wiederherstellung statisch mit und stellt sicher, dass der Testlauf keine temporären NVDA-Pfade in der aufrufenden PowerShell-Sitzung zurücklässt.

Der Ablauf prüft zuerst, ob Windows ein aktives Soundgerät erkennt. Zu Beginn der sichtbaren Chromium-Sitzung spielt der Test über die Web Audio API einen kurzen 880-Hz-Ton mit 700 ms Dauer auf dem Standard-Audioausgang des Browsers ab. Der Browser muss dafür einen laufenden AudioContext melden; zusätzlich muss der Bediener bestätigen, dass der Ton tatsächlich hörbar war. Das Browserprotokoll hält API, Frequenz und Sample-Rate fest. Danach lädt das Skript bei Bedarf NVDA 2026.3.2 von der offiziellen NV Access Download-Adresse herunter und überprüft die fest hinterlegte SHA-256-Prüfsumme, bevor NVDA gestartet wird.

Die anschließende NVDA-Sitzung führt die 29 Sprachansagen aus. Für das tatsächliche Gerätehören verlangt das Skript zusätzlich acht ausdrücklich bestätigte repräsentative Ansagen:

| App | Hörbestätigung |
|---|---|
| Arztbuch | Passphrase (mindestens 12 Zeichen) |
| E-Mail | E-Mail-Adresse |
| Chat | Nachricht schreiben |
| Telefon | Telefonnummer oder SIP-Adresse |
| Einstellungen | Anzeigename |
| Sprachstudio | Sprache |
| Emoji Pro Max | Beschreibe dein Emoji wie in einem Chat |
| Musikstudio | Beschreibe deinen Song |

Die acht Antworten sind **Geräte-Hörbestätigungen**, nicht die Gesamtzahl der CI-Sprachansagen. Ohne bestätigten Testton, erfolgreichen Browser-/NVDA-Lauf und acht positive Antworten ist der lokale Hörtest **nicht bestanden**. Ein `Nein` darf nicht als Erfolg interpretiert werden.

## Ergebnisdateien

Das Nachweispaket wird hier erstellt:

```text
artifacts/haldo-nvda-real-device-audio-evidence.zip
```

Die strukturierte Bestätigung liegt hier:

```text
artifacts/nvda-real-device-audio/audible-confirmation.json 

```

Das Paket enthält die Geräte-/Versionsangaben, die NVDA-Prüfsumme, die acht Antworten und die Testprotokolle. Verwende ausschließlich synthetische Testdaten und prüfe die Protokolle vor dem Teilen auf versehentlich enthaltene persönliche Informationen.

## Freigaberegel

CI-Sprachereignisse, Speech-Viewer-Text und tatsächlich hörbare Geräteausgabe sind drei getrennte Nachweisstufen. Die ersten beiden werden im Windows-CI-Lauf automatisiert geprüft. Die dritte gilt erst nach dem lokalen Testton und acht positiven Hörbestätigungen auf einem echten Windows-PC mit Lautsprecher oder Kopfhörer als nachgewiesen.

## Aktueller verifizierter Stand – 19.12.2026

**PR #289:** Open · Draft · ungemergt.  
**Exakter aktueller PR-Head vor dieser Dokumentationsaktualisierung:** `f559819aa8d503a9affcd96e7ed843e5457e9071`.  
**Produkt-/Code-Evidenz-Head:** `dae294a8e38be0e9312ed41247a807ce6c5b6515`; die nachfolgenden Commits dieses Prüfstands betreffen NVDA-Testhärtung, Dokumentation und Katalogsynchronisierung, nicht zusätzliche Produktoberflächen.  
**Base / main:** `4522bf73cfea33ce69092a8c99cecef511d6310b`.

### CI auf dem exakten PR-Head

Die vollständige Pull-Request-Runde für `f559819aa8d503a9affcd96e7ed843e5457e9071` ist abgeschlossen: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv/ausstehend**. Alle 19 Läufe wurden anhand des exakten Head-SHA abgefragt.

- **Windows NVDA – [Run 50495300250](https://github.com/haldoaios-Official/HalDo/actions/runs/50495300250):** **29/29 tatsächliche Sprachansagen** im sichtbaren Speech Viewer bestätigt, **30/30 Gesamtprüfungen** und **45/45 dynamische Accessibility-Checks**. NVDA 2026.3.2 wurde anhand der offiziellen SHA-256-Prüfsumme verifiziert. Das ist ein CI-/Speech-Viewer-Nachweis, keine Bestätigung, dass ein Mensch die Ausgabe über private Lautsprecher/Kopfhörer gehört hat.
- **NVDA-CI-Artefakt:** [Sprachprotokoll](https://github.com/haldoaios-Official/HalDo/actions/runs/50495300250/artifacts/17312827279), Artefakt-ID `17312827279`, 15.321 Bytes, SHA-256 `08b85dab6e9e7b4aadd9c79dd58afecbfc31a81fd96f3e55d3dc164ce7f295e7`.
- **Farbige Anatomie – [Run 50495300085](https://github.com/haldoaios-Official/HalDo/actions/runs/50495300085):** **77 PASS-markierte Prüfergebnisse**, **34/34 kanonische Browserchecks** und **179/179 lokale GLB-Teile** sichtbar im zusammengesetzten WebGL-Skelett-Viewer geladen. Vier Becken-GLBs bleiben in einer getrennten Quellgruppe mit erhaltenen Node-Transformationen. Die männlichen 15 Human-Atlas-Systeme (2.234 Teile) bestanden den Kaltstart; 17/17 weibliche Basisgruppen mit 1.212 Meshes sind separat auswählbar/isolierbar. Der Coverage-Report trennt 18 Provenienzgruppen / 1.220 Teile ausdrücklich von tatsächlich geladener Geometrie.
- **Quellraum-/Geometrieprüfung im Anatomie-Lauf:** 4/4 SHA-gepinnte Grenzkomponenten wurden gegen die Laufzeit-GLB-Indizes abgeglichen; 123 Quellpositionen/-Kanten wurden geprüft; 13 manipulierte Datensätze wurden fail-closed abgewiesen. Bilaterale Fibula-, Tibia- und Talus-Topologie-/Nahtprüfungen bestanden; die durchgeführten Talus- und Tibia-Audits meldeten keine nicht benachbarten Dreiecksüberschneidungen. Diese Ergebnisse sind technische Browser-/Geometrieprüfungen, keine medizinische oder klinische Fachfreigabe.
- **App Inventory Audit – [Run 50495300111](https://github.com/haldoaios-Official/HalDo/actions/runs/50495300111):** Workflow erfolgreich; Registry-, A–Z-, Projektkatalog- und Browserregressionen bestanden.
- **Experience System – [Run 50495300143](https://github.com/haldoaios-Official/HalDo/actions/runs/50495300143):** erfolgreich, einschließlich dynamischer Formular-/Tastatur-/Mobil-Accessibility und nativer Chromium-Autofill-Prüfungen.
- **Media Studios – [Run 50495300134](https://github.com/haldoaios-Official/HalDo/actions/runs/50495300134)** und **Arztbuch Encrypted Vault – [Run 50495300132](https://github.com/haldoaios-Official/HalDo/actions/runs/50495300132):** erfolgreich. Die weiteren 13 Workflows desselben Heads sind ebenfalls erfolgreich.

### Offener lokaler NVDA-Hörnachweis

Der separate Windows-Gerätetest ist vorbereitet, aber **noch nicht durchgeführt**. Er verlangt auf einem echten Windows-PC zuerst die hörbare Bestätigung des 880-Hz-/700-ms-Testtons und anschließend acht ausdrücklich positive NVDA-Hörbestätigungen (Arztbuch, E-Mail, Chat, Telefon, Einstellungen, Sprachstudio, Emoji Pro Max und Musikstudio). Ohne alle neun Bestätigungen darf der lokale Test nicht als bestanden gelten. Die Anleitung und der Runner liegen in `docs/HALDO_NVDA_REAL_DEVICE_AUDIO_TEST.md` und `scripts/run-nvda-real-device-audio-test.ps1`.

### Produktabnahme und Freigabe

Der automatisierte CI-Erfolg ist **keine vollständige Produktfreigabe**. Der dokumentierte Gesamtstand bleibt **0 vollständig freigegebene Apps, 10 teilweise browsergeprüfte und 86 Apps mit offenen individuellen Abnahmepunkten**; alle neun individuellen App-Release-Gates bleiben offen.

**Release-Schutz:** PR #289 bleibt Open · Draft · ungemergt. `main` und GitHub Pages wurden durch diesen PR-Prüfstand nicht verändert. Der Umfang des PRs (560 Commits / 38 geänderte Dateien) bleibt ein eigener Review-/Aufteilungsgrund; grüne CI ist keine automatische Merge-Freigabe.


### Bereits veröffentlichter Zwischenrelease auf `main`

- **PR #293** wurde nach **4/4 erfolgreichen PR-Checks** per Squash gemergt. Er enthält nur sechs Dateien für Musikstudio, Video Studio, ihre Tests und `project-catalog.json`; keine `index.html`- oder Chat-/Emoji-Änderungen.
- **Main-Commit:** `4522bf73cfea33ce69092a8c99cecef511d6310b`.
- **GitHub Pages:** [Deployment Run 50478431660](https://github.com/haldoaios-Official/HalDo/actions/runs/50478431660) – Build und Deploy erfolgreich. Pages meldete `Reported success`; Ziel: `https://haldoaios-official.github.io/HalDo/`.
- **Media Studios Push-Test auf `main`:** [Run 50478432587](https://github.com/haldoaios-Official/HalDo/actions/runs/50478432587), **23/23 Schritte erfolgreich**. **Shared Control:** [Run 50478432614](https://github.com/haldoaios-Official/HalDo/actions/runs/50478432614), **10/10 Schritte erfolgreich**. Die breite App-Inventur auf `main` läuft separat weiter.

Der veröffentlichte Song-Composer speichert Songidee, Lyrics und Parameter im bestehenden Projekt; lokale Instrumental-Skizzen sind editierbar, WAV-/MIDI-Export und ZIP-Wiederherstellung wurden geprüft. KI-Lyrics-/Audio-Aktionen bleiben ohne echten Provider gesperrt. Video Studio besitzt zugängliche Vorschau-/Status-/Fortschrittsanzeigen und bricht laufende Exporte beim Fensterschluss ohne Teil-Download ab. Die Video-Projektdatei enthält weiterhin keine Quelldateien; sie müssen beim Restore erneut importiert werden. Dieser Teilrelease ist keine vollständige Produktfreigabe.

Der Windows-CI-Nachweis bestätigt NVDA-Sprachereignisse und deren sichtbare Textausgabe, **nicht** das tatsächliche Hören durch einen Menschen. Der lokale Testton (880 Hz, 700 ms) und die acht positiven Geräte-Hörbestätigungen müssen weiterhin auf einem echten Windows-PC ausgeführt werden. Diese physische Hörprüfung ist offen.

**Produktabnahme für das Gesamtsystem bleibt getrennt:** 0 Apps vollständig akzeptiert, 10 Apps teilweise browsergeprüft, 86 mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates bleiben offen.

**Freigabe:** PR #289 bleibt Open · Draft · ungemergt. Der separate Media-Zwischenrelease PR #293 ist auf `main`; GitHub Pages wurde auf Commit `4522bf73` erfolgreich aktualisiert.

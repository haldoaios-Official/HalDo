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

**PR #289:** Open · Draft · ungemergt. Die nachfolgenden automatisierten Funktionsnachweise beziehen sich auf den ausdrücklich genannten Produkt-/Code-Evidenz-Head und den dazugehörigen Workflow-Lauf; reine Dokumentations-/Katalogsynchronisierungen werden davon getrennt ausgewiesen.  
**Produkt-/Code-Evidenz-Head:** `dae294a8e38be0e9312ed41247a807ce6c5b6515`; `3c8a108b` und `58b27893` enthalten Test-/Reader-Korrekturen und Dokumentationsnachweise, keine zusätzlichen Produktoberflächen-Änderungen.  
**Aktueller `main`-Head nach dem separaten Zwischenrelease:** `4522bf73cfea33ce69092a8c99cecef511d6310b`.

- **Vollständiger Pull-Request-CI-Lauf auf `122d6492c190180bf514abf44bf75f2e40b7a3be`:** [19/19 Workflows erfolgreich](https://github.com/haldoaios-Official/HalDo/actions?query=branch%3Afeat%2Fhaldo-chat-emoji-pro-max-20261217), 0 fehlgeschlagen, 0 aktiv.
- **Windows NVDA:** [Run 50489172060](https://github.com/haldoaios-Official/HalDo/actions/runs/50489172060) auf dem aktuellen PR-Head vollständig erfolgreich. NVDA 2026.3.2 hat **29/29 tatsächliche Sprachansagen in acht HalDo-Apps** ausgegeben; jede Ansage wurde mit dem sichtbaren Speech Viewer abgeglichen. Der Job meldet **30/30 Gesamtprüfungen**. Das Profileingabefeld spricht im Test ausschließlich `NVDA Testprofil`.
- **CI-Nachweisartefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50489172060/artifacts/17310338379), Artefakt-ID `17310338379`, 15.399 Bytes, SHA-256 `d42771254093145ba191be3fead1e70b0b8fcc7fbf58267ff174fc862270dc15`.
- **NVDA-Reader-Korrektur:** Auf dem vorherigen Head `5f3c848d` konnte die wiederholte UI-Automation-Desktop-Suche beim zeitweise leeren nativen Speech-Viewer-Transkript in einen `powershell.exe ETIMEDOUT` laufen. Auf `58b27893` wird der UIA-Fallback nur noch benutzt, wenn die native Fenstererkennung den Speech Viewer nicht findet; nach erfolgreicher Fenstererkennung wird der RichEdit-Text nativ erneut gelesen. Dadurch bestehen wieder alle 29 Sprachansagen.
- **App Inventory Audit:** [Run 50489171984](https://github.com/haldoaios-Official/HalDo/actions/runs/50489171984), **80/80 Workflow-Schritte** erfolgreich, **320 PASS-markierte Logzeilen**, **1.009 getrackte Branch-Dateien** und bytegenau geprüfte Kataloggrößen/Statussummen.
- **Farbige Anatomie / Skelett-Viewer:** [Run 50489171970](https://github.com/haldoaios-Official/HalDo/actions/runs/50489171970) auf dem aktuellen PR-Head vollständig erfolgreich: **34/34** kanonische Anatomie-Browserchecks, **77 PASS-markierte Geometrie-/Anatomieprüfungen** und **179/179 lokale GLB-Teile** im sichtbaren Skelett-Viewer. Vier Becken-GLBs bleiben in einer separaten Quellgruppe; manipulierte Beobachtungsimporte werden fail-closed abgewiesen. Keine medizinische oder klinische Fachfreigabe.
- **Experience System:** [Run 50477202879](https://github.com/haldoaios-Official/HalDo/actions/runs/50477202879): **40/40** Haupt-Shell-/Fenster-/Layout-Chromiumchecks, **45/45** dynamische Accessibilitychecks, **3/3** Shell-Accessibilitychecks und **5/5** native Autofillchecks.

### Neuester Prüfstand auf dem PR-Head – 19.12.2026

- Geprüfter PR-Head: `122d6492c190180bf514abf44bf75f2e40b7a3be`; **19/19 Workflows erfolgreich**, kein fehlgeschlagener oder laufender Workflow.
- Der aktuelle NVDA-Lauf bestätigt 29/29 Sprachansagen und 30/30 Gesamtprüfungen. Das ist weiterhin ein Windows-CI-/Speech-Viewer-Nachweis, keine menschliche Hörbestätigung auf einem privaten PC.
- Der aktuelle Inventurlauf bestätigt 80/80 Schritte; der Anatomie-Lauf bestätigt 34/34 Browserchecks und 179/179 geladene lokale GLB-Teile.
- PR #289 bleibt Open · Draft · ungemergt. Der `main`-Head bleibt `4522bf73cfea33ce69092a8c99cecef511d6310b`; dieser Prüfstand hat `main` nicht verändert.
- Der lokale Windows-Hörtest mit 880-Hz-Testton und acht positiven Hörbestätigungen bleibt offen und muss auf einem echten Windows-PC durchgeführt werden.

### Bereits veröffentlichter Zwischenrelease auf `main`

- **PR #293** wurde nach **4/4 erfolgreichen PR-Checks** per Squash gemergt. Er enthält nur sechs Dateien für Musikstudio, Video Studio, ihre Tests und `project-catalog.json`; keine `index.html`- oder Chat-/Emoji-Änderungen.
- **Main-Commit:** `4522bf73cfea33ce69092a8c99cecef511d6310b`.
- **GitHub Pages:** [Deployment Run 50478431660](https://github.com/haldoaios-Official/HalDo/actions/runs/50478431660) – Build und Deploy erfolgreich. Pages meldete `Reported success`; Ziel: `https://haldoaios-official.github.io/HalDo/`.
- **Media Studios Push-Test auf `main`:** [Run 50478432587](https://github.com/haldoaios-Official/HalDo/actions/runs/50478432587), **23/23 Schritte erfolgreich**. **Shared Control:** [Run 50478432614](https://github.com/haldoaios-Official/HalDo/actions/runs/50478432614), **10/10 Schritte erfolgreich**. Die breite App-Inventur auf `main` läuft separat weiter.

Der veröffentlichte Song-Composer speichert Songidee, Lyrics und Parameter im bestehenden Projekt; lokale Instrumental-Skizzen sind editierbar, WAV-/MIDI-Export und ZIP-Wiederherstellung wurden geprüft. KI-Lyrics-/Audio-Aktionen bleiben ohne echten Provider gesperrt. Video Studio besitzt zugängliche Vorschau-/Status-/Fortschrittsanzeigen und bricht laufende Exporte beim Fensterschluss ohne Teil-Download ab. Die Video-Projektdatei enthält weiterhin keine Quelldateien; sie müssen beim Restore erneut importiert werden. Dieser Teilrelease ist keine vollständige Produktfreigabe.

Der Windows-CI-Nachweis bestätigt NVDA-Sprachereignisse und deren sichtbare Textausgabe, **nicht** das tatsächliche Hören durch einen Menschen. Der lokale Testton (880 Hz, 700 ms) und die acht positiven Geräte-Hörbestätigungen müssen weiterhin auf einem echten Windows-PC ausgeführt werden. Diese physische Hörprüfung ist offen.

**Produktabnahme für das Gesamtsystem bleibt getrennt:** 0 Apps vollständig akzeptiert, 10 Apps teilweise browsergeprüft, 86 mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates bleiben offen.

**Freigabe:** PR #289 bleibt Open · Draft · ungemergt. Der separate Media-Zwischenrelease PR #293 ist auf `main`; GitHub Pages wurde auf Commit `4522bf73` erfolgreich aktualisiert.

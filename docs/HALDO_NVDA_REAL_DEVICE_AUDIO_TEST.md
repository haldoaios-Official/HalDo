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

Der aktuelle Windows-CI-Nachweis für den zuletzt geprüften PR-Head ist [Run 50422803355](https://github.com/haldoaios-Official/HalDo/actions/runs/50422803355). Er belegt, dass NVDA die Ansagen an die Sprachausgabe übergibt und der Speech Viewer geöffnet ist. Ein Cloud-Runner kann nicht bestätigen, dass ein Mensch die Ansage über einen physischen Lautsprecher oder Kopfhörer hört. Das wird ausdrücklich nicht aus einem Log abgeleitet.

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

CI-Sprachereignisse, Speech-Viewer-Text und tatsächlich hörbare Geräteausgabe sind drei getrennte Nachweisstufen. Die ersten beiden werden im Windows-CI-Lauf automatisiert geprüft. Die dritte gilt erst nach dem lokalen Testton und den acht positiven Hörbestätigungen auf einem echten Windows-Gerät als bestanden.


## Aktueller verifizierter Stand – 19.12.2026

- **PR:** [#289](https://github.com/haldoaios-Official/HalDo/pull/289), weiterhin Open · Draft · ungemergt.
- **Exakter geprüfter Branch-Head:** `099fee0c79d6a3da766e9f15403fc9f0953e74eb`.
- **GitHub Actions auf diesem Head:** **19/19 erfolgreich abgeschlossen**, 0 fehlgeschlagen, 0 aktiv und 0 in Warteschlange.
- **NVDA-Workflow:** [Run 50422803355](https://github.com/haldoaios-Official/HalDo/actions/runs/50422803355), vollständig erfolgreich. Der Windows-Job meldet 29/29 echte NVDA-Sprachereignisse über acht Apps und 30/30 Gesamtprüfungen. Zusätzlich bestanden die dynamische Formular-, Tastatur- und Mobil-Accessibility-Regression.
- **CI-Artefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50422803355/artifacts/17281613931), Artefakt-ID `17281613931`, SHA-256 `b9192328fbde22d51555b73021cb657339fc93de238647f9da9eab7cd66ec26c`.
- **Anatomie-Workflow:** [Run 50422803115](https://github.com/haldoaios-Official/HalDo/actions/runs/50422803115), vollständig erfolgreich. Der kanonische Anatomie-Browser bestand **34/34 Checks**; der zusammengesetzte Skelett-Viewer lud **179/179 lokale GLB-Teile**. Vier fix referenzierte Becken-GLBs bleiben in einer separaten Quellgruppe mit ursprünglichen Node-Transforms. 36 regionale Kandidaten sind auf ihre SHA-fixierten GLB-Pfade und Quellrahmen abgebildet; manipulierte Beobachtungsimporte werden abgewiesen. Keine ungefangenen Browserfehler.

Der NVDA-Artefakt-Fingerabdruck identifiziert das hochgeladene CI-ZIP. Er ist kein Nachweis für eine hörbare Wiedergabe. Die acht physischen Hörbestätigungen wurden durch diesen Cloud-Runner nicht ausgeführt und bleiben auf einem echten Windows-Gerät offen. Der lokale Testton und die acht positiven Geräte-Hörbestätigungen sind weiterhin erforderlich. Der PR wurde durch diese Prüfläufe nicht gemergt; `main` und GitHub Pages wurden dadurch nicht verändert.

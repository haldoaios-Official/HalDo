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

Der aktuelle Windows-CI-Nachweis für den zuletzt geprüften PR-Head ist [Run 50420079641](https://github.com/haldoaios-Official/HalDo/actions/runs/50420079641). Er belegt, dass NVDA die Ansagen an die Sprachausgabe übergibt und der Speech Viewer geöffnet ist. Ein Cloud-Runner kann nicht bestätigen, dass ein Mensch die Ansage über einen physischen Lautsprecher oder Kopfhörer hört. Das wird ausdrücklich nicht aus einem Log abgeleitet.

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

Der Ablauf prüft zuerst, ob Windows ein aktives Soundgerät erkennt. Anschließend erzeugt das Skript eine kurze 16-Bit-PCM-WAV-Datei und spielt sie synchron über die Windows-Multimedia-Funktion `PlaySoundW` auf dem aktuell konfigurierten Standard-Wiedergabegerät ab. Ein fehlgeschlagener Audioaufruf bricht den Test ab; zusätzlich muss der Bediener bestätigen, dass der Ton tatsächlich hörbar war. Die WAV-Datei bleibt im Nachweispaket erhalten. Danach lädt das Skript bei Bedarf NVDA 2026.3.2 von der offiziellen NV Access Download-Adresse herunter und überprüft die fest hinterlegte SHA-256-Prüfsumme, bevor NVDA gestartet wird.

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

artifacts/nvda-real-device-audio/system-test-tone.wav
```

Das Paket enthält die Geräte-/Versionsangaben, die NVDA-Prüfsumme, die acht Antworten und die Testprotokolle. Verwende ausschließlich synthetische Testdaten und prüfe die Protokolle vor dem Teilen auf versehentlich enthaltene persönliche Informationen.

## Freigaberegel

CI-Sprachereignisse, Speech-Viewer-Text und tatsächlich hörbare Geräteausgabe sind drei getrennte Nachweisstufen. Die ersten beiden werden im Windows-CI-Lauf automatisiert geprüft. Die dritte gilt erst nach dem lokalen Testton und den acht positiven Hörbestätigungen auf einem echten Windows-Gerät als bestanden.


## Aktueller verifizierter Stand – 19.12.2026

- **PR:** [#289](https://github.com/haldoaios-Official/HalDo/pull/289), weiterhin Open · Draft · ungemergt.
- **Exakter geprüfter Branch-Head:** `3c27322ed461189ce76163874a5f978f881be991`.
- **GitHub Actions auf diesem Head:** 19/19 erfolgreich abgeschlossen, 0 fehlgeschlagen und 0 aktiv.
- **NVDA-Workflow:** [Run 50420079641](https://github.com/haldoaios-Official/HalDo/actions/runs/50420079641), vollständig erfolgreich. Der Windows-Job meldet 29/29 echte NVDA-Sprachereignisse und 30/30 Gesamtprüfungen. Zusätzlich wurde die dynamische Formular-, Tastatur- und Mobil-Accessibility-Regression im selben Job erfolgreich ausgeführt.
- **CI-Artefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50420079641/artifacts/17281497460), Artefakt-ID `17281497460`, SHA-256 `2efc6ebe7d2f9e254269f7b12dd011628238c26045fa2d446f5365e2741d676b`.

Der Artefakt-Fingerabdruck identifiziert das hochgeladene CI-ZIP. Er ist kein Nachweis für eine hörbare Wiedergabe. Die acht physischen Hörbestätigungen wurden durch diesen Cloud-Runner nicht ausgeführt und bleiben auf einem echten Windows-Gerät offen. Der PR wurde durch diesen Prüflauf nicht gemergt; `main` und GitHub Pages wurden dadurch nicht verändert.

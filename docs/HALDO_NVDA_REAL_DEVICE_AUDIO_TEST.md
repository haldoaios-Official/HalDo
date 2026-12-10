# HalDo – echter hörbarer NVDA-Test auf einem Windows-Gerät

## Zweck und Grenze

Der GitHub-Actions-Test prüft, ob NVDA die sechs zugänglichen Feldnamen über seine Sprachausgabe ausgibt. Ein Cloud-Runner ohne Audiogerät kann nicht bestätigen, dass ein Mensch den Ton über Lautsprecher oder Kopfhörer hört.

Dieses lokale Verfahren läuft deshalb auf einem physischen Windows-PC. Zuerst muss ein kurzer Systemton hörbar bestätigt werden. Danach spricht NVDA die sechs HalDo-Felder aus. Der Bediener bestätigt jede Ansage einzeln. Ohne alle sechs Bestätigungen gilt der Test als **nicht bestanden**.

Das ist eine dokumentierte menschliche Hörprüfung, keine automatische akustische Messung. NVDA-Protokolle allein gelten ausdrücklich nicht als Beweis für hörbare Wiedergabe.

## Voraussetzungen

- Windows 10 oder Windows 11 mit funktionierendem Lautsprecher oder Kopfhörer.
- Node.js 22 oder neuer.
- Internetzugang, falls NVDA noch nicht im lokalen Testcache liegt.
- Repository auf dem PR-Branch fix/accessibility-and-launch-routes-current-main-20261210.
- Playwright im Repository installiert.

## Ausführung

PowerShell im Wurzelverzeichnis des Repositorys öffnen und ausführen:

    npm install --no-save --package-lock=false playwright
    npx playwright install chromium
    Set-ExecutionPolicy -Scope Process Bypass
    .\scripts\run-nvda-real-device-audio-test.ps1

Der Test prüft Windows, Node.js und ein erkanntes Soundgerät, spielt einen bestätigungspflichtigen Testton ab, lädt NVDA 2026.3.2 bei Bedarf herunter und verifiziert die offizielle SHA-256-Prüfsumme. Anschließend startet NVDA mit Speech Viewer und normaler Sprachausgabe.

Der vorhandene HalDo-Browser-Test läuft gegen die lokal ausgecheckten PR-Dateien. Er fokussiert die sechs Felder nacheinander. Zwischen den Ansagen bleibt zusätzliche Hörzeit. Danach bestätigt der Bediener jede Ansage einzeln.

## Erwartete sechs Ansagen

| App | Erwarteter zugänglicher Name |
|---|---|
| Arztbuch | Passphrase (mindestens 12 Zeichen) |
| E-Mail | E-Mail-Adresse |
| Chat | Nachricht schreiben |
| Telefon | Telefonnummer oder SIP-Adresse |
| Einstellungen | Anzeigename |
| Sprachstudio | Sprache |

## Ergebnisdateien

Das Nachweispaket wird hier erstellt:

    artifacts/haldo-nvda-real-device-audio-evidence.zip

Die strukturierte Hörbestätigung liegt hier:

    artifacts/nvda-real-device-audio/audible-confirmation.json

Das ZIP bitte nach dem Test als Datei in der PR-Diskussion oder im Chat bereitstellen. Vorher darf niemand behaupten, der hörbare Gerätetest sei bestanden.

## Freigaberegel

PR #126 bleibt Draft und ungemergt, bis das echte Windows-Audiogerät alle sechs Ansagen hörbar bestätigt hat und danach die gesamte PR-Freigabeprüfung erneut erfolgreich durchlaufen wurde. Kein halbfertiger Release und keine Änderung an main oder GitHub Pages durch diesen Test.

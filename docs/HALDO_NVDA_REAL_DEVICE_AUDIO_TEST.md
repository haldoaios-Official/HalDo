# HalDo – NVDA-Screenreader-Prüfung unter Windows

## Zweck und klare Grenze

Der Windows-CI-Lauf installiert die offizielle NVDA-Version, prüft deren SHA-256-Prüfsumme und startet die echte HalDo-Haupt-Shell in Chromium. Für sechs wichtige Formulare kontrolliert der Test sowohl die NVDA-Sprachausgabe-Ereignisse als auch den Text im NVDA Speech Viewer:

| App | Erwarteter zugänglicher Name |
|---|---|
| Arztbuch | Passphrase (mindestens 12 Zeichen) |
| E-Mail | E-Mail-Adresse |
| Chat | Nachricht schreiben |
| Telefon | Telefonnummer oder SIP-Adresse |
| Einstellungen | Anzeigename |
| Sprachstudio | Sprache |

**Wichtig:** Der Windows-CI-Lauf belegt, dass NVDA diese Feldnamen an die Sprachausgabe übergibt und im Speech Viewer anzeigt. Ein Cloud-Runner kann nicht bestätigen, dass ein Mensch die Ansage über einen physischen Lautsprecher oder Kopfhörer hört. Das wird ausdrücklich nicht aus einem Log abgeleitet.

## Lokaler Hörtest auf einem echten Windows-PC

Dieser zusätzliche Test ist für einen Windows-PC mit funktionierendem Lautsprecher oder Kopfhörer vorgesehen. Er ist nicht Teil des GitHub-CI-Laufs und verändert weder `main` noch GitHub Pages.

Voraussetzungen:

- Windows 10 oder Windows 11 mit einem aktiven Soundgerät.
- Node.js 22 oder neuer.
- Internetzugang, falls NVDA noch nicht im lokalen Testcache liegt.
- HalDo-Repository auf dem zu prüfenden Branch.
- PowerShell im Wurzelverzeichnis des Repositorys.

Ausführung:

    npm install --no-save --package-lock=false playwright
    npx playwright install chromium
    Set-ExecutionPolicy -Scope Process Bypass
    .\scripts\run-nvda-real-device-audio-test.ps1

Der Ablauf prüft zunächst, ob Windows ein aktives Soundgerät erkennt, und spielt einen kurzen Testton ab. Der Bediener muss bestätigen, dass dieser Ton hörbar war. Danach lädt das Skript bei Bedarf NVDA 2026.3.2 von der offiziellen NV Access Download-Adresse herunter und überprüft die veröffentlichte SHA-256-Prüfsumme, bevor NVDA gestartet wird.

Anschließend öffnet die HalDo-Browserprüfung die sechs oben genannten Formulare. NVDA liest die Feldnamen vor. Der Bediener bestätigt jede Ansage einzeln. Ohne den bestätigten Testton und sechs bestätigte Ansagen ist der hörbare Test **nicht bestanden**.

## Ergebnisdateien

Das Nachweispaket wird hier erstellt:

    artifacts/haldo-nvda-real-device-audio-evidence.zip

Die strukturierte Bestätigung liegt hier:

    artifacts/nvda-real-device-audio/audible-confirmation.json

Die Datei enthält die vom Bediener bestätigten Ansagen und die verwendete NVDA-Prüfsumme. Das ZIP kann anschließend als Nachweis geteilt werden. Es enthält keine Passphrase oder Gesundheitsdaten aus dem Arztbuch; für den Test wird nur das Tresor-Passwortfeld fokussiert, kein Passwort eingegeben.

## Freigaberegel

CI-Sprachereignisse, Speech-Viewer-Text und tatsächlich hörbare Geräteausgabe sind drei getrennte Nachweisstufen. Nur die erste und zweite werden im Windows-CI-Lauf automatisiert geprüft. Die dritte gilt erst nach der lokalen Bestätigung auf einem echten Windows-Gerät als bestanden.

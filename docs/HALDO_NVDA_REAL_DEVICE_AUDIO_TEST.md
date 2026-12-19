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

Der aktuelle Windows-CI-Nachweis für den vollständig geprüften PR-Head `d54ef83ac3d3cc5e1514084d53ff1eae6b5ed973` ist [Run 50473444567](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444567). Er bestätigt 29/29 NVDA-Sprachansagen im sichtbaren Speech Viewer und 30/30 Gesamtprüfungen. Ein Cloud-Runner kann nicht bestätigen, dass ein Mensch die Ansage über einen physischen Lautsprecher oder Kopfhörer hört. Das wird ausdrücklich nicht aus einem Log abgeleitet.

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

CI-Sprachereignisse, Speech-Viewer-Text und tatsächlich hörbare Geräteausgabe sind drei getrennte Nachweisstufen. Die ersten beiden werden im Windows-CI-Lauf automatisiert geprüft. Die dritte gilt erst nach dem lokalen Testton und den acht positiven Hörbestätigungen auf ein## Aktueller verifizierter Stand – 19.12.2026

**Exakter CI-Head:** `d54ef83ac3d3cc5e1514084d53ff1eae6b5ed973` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) Open · Draft · ungemergt.

- **Vollständiger Pull-Request-CI-Lauf:** [19/19 Workflows erfolgreich](https://github.com/haldoaios-Official/HalDo/actions?query=branch%3Afeat%2Fhaldo-chat-emoji-pro-max-20261217), 0 fehlgeschlagen, 0 aktiv, 0 in Warteschlange.
- **Windows NVDA:** [Run 50473444567](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444567) vollständig erfolgreich. NVDA 2026.3.2 hat **29/29 tatsächliche Sprachansagen in acht HalDo-Apps** ausgegeben; jede Ansage wurde mit dem sichtbaren Speech Viewer abgeglichen. Der Job meldet **30/30 Gesamtprüfungen**. Die vorgelagerte dynamische Formular-, Tastatur- und Mobil-Accessibility-Suite bestand **45/45 Checks**.
- **CI-Nachweisartefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444567/artifacts/17303759234), Artefakt-ID `17303759234`, SHA-256 `7af2f48f290b569667a266827101ec8d7da061d271cf9f3c5f528348e50b7c4a`.
- **App Inventory Audit:** [Run 50473444375](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444375), **80/80 Workflow-Schritte** erfolgreich und **305 PASS-markierte Logzeilen**. Der Project Explorer bestätigt **1.009/1.009 Repositorydateien**, alle Byte-Größen und Statussummen stimmen exakt. Read-only-Smokes gegen die bereits veröffentlichte Main-Website: Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6**.
- **Farbige Anatomie / Skelett-Viewer:** [Run 50473444383](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444383) vollständig erfolgreich: kanonischer Anatomie-Browser **34/34 Checks**, zusätzlich 77 PASS-markierte Anatomie-/Geometrieprüfungen und **179/179 lokale GLB-Teile** im sichtbaren Skelett-Viewer. Die vier Becken-GLBs bleiben in einer getrennten Quellgruppe mit ursprünglichen Node-Transforms. 36 regionale Kandidaten sind SHA-gepinnt; verfälschte Beobachtungsimporte werden abgewiesen. Die Prüfungen sind keine medizinische oder klinische Fachfreigabe.
- **Weitere erfolgreich geprüfte Bereiche:** Media Studios, Arztbuch-Tresor, Experience System, Shared Control, Router AI, Jarvis, Cloudflare-Worker-Grundlage, Live Wallpapers, persönlicher Avatar, Health-/Budget-Speicher, A–Z-Katalog und Update Center.

Der Windows-CI-Nachweis bestätigt NVDA-Sprachereignisse und deren sichtbare Textausgabe, **nicht** das tatsächliche Hören durch einen Menschen. Der lokale Testton (880 Hz, 700 ms) und die acht positiven Geräte-Hörbestätigungen müssen weiterhin auf einem echten Windows-PC mit Lautsprecher oder Kopfhörer ausgeführt werden. Diese physische Hörprüfung ist offen.

**Unveränderte Freigabegrenze:** PR #289 bleibt Open · Draft · ungemergt. `main` blieb auf `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`; GitHub Pages wurden nicht geändert. Die erfolgreichen Live-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website und belegen keinen PR-Branch-Deploy.

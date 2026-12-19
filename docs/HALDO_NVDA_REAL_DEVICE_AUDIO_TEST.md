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

Der aktuelle Windows-CI-Nachweis für den PR-Head `3c8a108b4745457f47c179b5d972541c84670071` ist [Run 50474765861](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765861). Er bestätigt 29/29 NVDA-Sprachansagen im sichtbaren Speech Viewer und 30/30 Gesamtprüfungen. Das Profilfeld wird vor dem NVDA-Fokus mit dem synthetischen Testwert `NVDA Testprofil` befüllt, damit kein persönlicher Profilwert in CI-Protokolle gelangt. Ein Cloud-Runner kann weiterhin nicht bestätigen, dass ein Mensch die Ansage über einen physischen Lautsprecher oder Kopfhörer hört.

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

CI-Sprachereignisse, Speech-Viewer-Text und tatsächlich hörbare Geräteausgabe sind drei getrennte Nachweisstufen. Die ersten beiden werden im Windows-CI-Lauf automatisiert geprüft. Die dritte gilt erst nach dem lokalen Testton und acht positiven Hörbestätigungen auf einem echten Windows-PC mit Lautsprecher oder Kopfhörer als nachgewiesen.

## Aktueller verifizierter Stand – 19.12.2026

**Tatsächlicher PR-Branch-Head:** `3c8a108b4745457f47c179b5d972541c84670071` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) Open · Draft · ungemergt.  
**Produkt-/Code-Evidenz-Head:** `dae294a8e38be0e9312ed41247a807ce6c5b6515`; der Commit `3c8a108b` ergänzt ausschließlich den NVDA-Testschutz für synthetische Profilwerte und ändert keinen Produktcode.  
**Base `main`:** `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`.

- **Vollständiger Pull-Request-CI-Lauf:** [19/19 Workflows erfolgreich](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765861), bestätigt durch alle 19 Workflow-Ergebnisse auf diesem Head; 0 fehlgeschlagen, 0 aktiv.
- **Windows NVDA:** [Run 50474765861](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765861) vollständig erfolgreich. NVDA 2026.3.2 hat **29/29 tatsächliche Sprachansagen in acht HalDo-Apps** ausgegeben; jede Ansage wurde mit dem sichtbaren Speech Viewer abgeglichen. Der Job meldet **30/30 Gesamtprüfungen**. Die vorgelagerte dynamische Formular-, Tastatur- und Mobil-Accessibility-Suite bestand **45/45 Checks**. Der Einstellungen-Test spricht ausschließlich den synthetischen Testprofilwert `NVDA Testprofil` aus.
- **CI-Nachweisartefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765861/artifacts/17304926168), Artefakt-ID `17304926168`, 15.058 Bytes, SHA-256 `0f2e2b68d1ec6e4a2edbe2583b61ddf86667354e50e6770337eedf59770cc3f0`.
- **App Inventory Audit:** [Run 50474765833](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765833), **80/80 Workflow-Schritte** erfolgreich und **320 PASS-markierte Logzeilen**. Der Project Explorer bestätigt **1.009/1.009 Repositorydateien**, alle Byte-Größen und Statussummen stimmen exakt. Read-only-Smokes gegen die bereits veröffentlichte Main-Website: Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6**.
- **Farbige Anatomie / Skelett-Viewer:** [Run 50474765866](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765866) vollständig erfolgreich: kanonischer Anatomie-Browser **34/34 Checks** und **179/179 lokale GLB-Teile** im sichtbaren Skelett-Viewer. Vier Becken-GLBs bleiben in einer getrennten Quellgruppe mit ursprünglichen Node-Transforms; 36 regionale Kandidaten sind SHA-gepinnt, manipulierte Beobachtungsimporte werden abgewiesen. Die Prüfungen sind keine medizinische oder klinische Fachfreigabe.
- **Experience System:** [Run 50474765862](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765862): **40/40** Haupt-Shell-/Fenster-/Layout-Chromiumchecks, **45/45** dynamische Formular-/Tastatur-/Mobil-Accessibilitychecks, **3/3** Shell-Accessibilitychecks und **5/5** native Chromium-Autofillchecks.
- **Weitere erfolgreich geprüfte Bereiche:** Media Studios, Arztbuch-Tresor, Shared Control, Router AI, Jarvis, Cloudflare-Worker-Grundlage, Live Wallpapers, persönlicher Avatar, Health-/Budget-Speicher, A–Z-Katalog und Update Center.

Der Windows-CI-Nachweis bestätigt NVDA-Sprachereignisse und deren sichtbare Textausgabe, **nicht** das tatsächliche Hören durch einen Menschen. Der lokale Testton (880 Hz, 700 ms) und die acht positiven Geräte-Hörbestätigungen müssen weiterhin auf einem echten Windows-PC ausgeführt werden. Diese physische Hörprüfung ist offen.

**Produktabnahme bleibt getrennt:** 0 Apps vollständig akzeptiert, 10 Apps teilweise browsergeprüft, 86 Apps mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates bleiben offen. Erfolgreiche CI ist keine pauschale Produktfreigabe.

**Unveränderte Freigabegrenze:** PR #289 bleibt Open · Draft · ungemergt. `main` blieb auf `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`; GitHub Pages wurden nicht geändert. Die erfolgreichen Live-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website und belegen keinen PR-Branch-Deploy.

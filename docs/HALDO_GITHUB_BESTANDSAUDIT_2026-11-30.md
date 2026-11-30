# HalDo GitHub-Bestandsaudit — 30.11.2026

## Zweck und Prüfgrenze

Dieses Audit hält den tatsächlich abgerufenen GitHub-Stand fest. Es trennt strikt:
- **Hauptbranch / Live-Basis**: was im aktuellen `main` liegt;
- **Arbeitsbranches**: Code, der bereits entwickelt wurde, aber noch nicht in `main` integriert ist;
- **Registry-Eintrag**: eine App ist im Katalog sichtbar;
- **Modul-Handler**: ein `open()`-Einstieg ist vorhanden;
- **Funktionsabnahme**: konkrete Bedienabläufe wurden im Browser getestet;
- **Deployment**: GitHub Pages wurde nach Integration erfolgreich veröffentlicht.

Ein Registry-Eintrag oder `open()`-Handler allein beweist keine vollständige App.

## 1. Branch- und Integrationsbefund

| Stand | GitHub-Befund | Bedeutung |
|---|---|---|
| `main` | `index.html` Blob-SHA `02db8a86aa985fa56b25becffd6cc897d95e6a86`; 71 IDs im ursprünglichen `featured`-Array; 26 Kategorien; 4 lokale Skript-Einbindungen | Dies ist die aktuelle Hauptbranch-Basis. Neuere App-Suiten sind hier nicht automatisch sichtbar. |
| `feature/haldo-project-explorer-20261129` | 74 IDs im ursprünglichen Array; PR #19 und darauf gestapelter PR #22; 88 Apps im Chromium-Test der aktiven Registry | Enthält Projekt-Explorer/System-Center-/A–Z-Arbeit, ist aber nicht in `main` integriert. |
| `work-v167-medical-apps` | 24 lokale Skripteinbindungen; GitHub Actions #279 erfolgreich; Browserprotokoll meldet 94 eindeutige Registry-Apps, 26 Kategorien, 375 geplante Plätze und 94 Modul-Handler | Umfangreiche App-/Medizin-/System-Erweiterung liegt außerhalb von `main`. |
| `work-v183-professional-appsuite` | 25 lokale Skripteinbindungen; PR #3; GitHub Actions #48 erfolgreich, 9/9 Prüfungen | Ergänzt AppStore Pro Max sowie Anwälte-, Gesetze- und Logo-&-Patent-Apps. |
| `integration/haldo-v183-system-center-20261130` | neuer Integrationsbranch und PR #24 | Verbindet System Center Pro mit dem v183-Arbeitsstand; CI-Abnahme steht für diesen Branch noch aus. |

PR #23 wurde wegen einer veralteten Branch-Basis geschlossen und durch PR #24 ersetzt. PR #24 basiert auf dem aktualisierten v183-Branch. Ein früherer Lauf #50 wurde durch eine gemeinsame Workflow-Concurrency-Gruppe abgebrochen; die Concurrency-Gruppe ist jetzt pro Pull Request getrennt, damit parallele PR-Läufe einander nicht abbrechen.

Die Branches sind nicht einfach eine lineare Reihe: PR #1 basiert auf `main`, PR #3 auf `work-v167-medical-apps`, PR #19 gehört zu einer separaten Integrationskette und PR #22 ist auf PR #19 gestapelt. Dadurch sind Funktionen, die in einem Arbeitsbranch existieren, nicht automatisch im anderen oder in `main` vorhanden.

## 2. A–Z-Zahlen richtig lesen

- Die 26 Buchstaben-Kategorien sind die Navigationsstruktur.
- **375** ist die geplante Kapazität aus den Kategorie-Sollwerten, nicht die Anzahl fertig gebauter Apps.
- Der v182-Arbeitsstand meldete **94 eindeutige registrierte Apps** und **94 erkannte Modul-Handler**.
- v183 ergänzt drei eigenständige App-Module: **HalDo Anwälte App Pro**, **HalDo Gesetze App Pro** und **HalDo Logo & Patent App Pro**. Der AppStore-Eintrag selbst wird weiterverwendet.
- PR #22 testet auf seinem anderen Branch 88 sichtbare Registry-Apps. Das ist kein Widerspruch innerhalb derselben Revision, sondern ein anderer Branch-Stand.
- In PR #22 waren E und Z in der dortigen Master-Zuordnung ohne einzeln benannte Apps. Das darf nicht als Aussage über den getrennten v182/v183-Branch verallgemeinert werden.

## 3. Bereits nachgewiesene Browser-Funktionen

### v182-Arbeitsstand — Actions #279

Der Chromium-Lauf war erfolgreich. Das Protokoll enthält 94 erfolgreiche Prüfausgaben. Unter anderem wurden konkrete Abläufe für folgende Bereiche geprüft:
- Weltuhr, Rezepte, Rezeptskalierung, Workout-Planer, Werkzeuge, Textanalyse, Datumsrechner und Geräte-Info;
- Atemtrainer und Wissenschaftsrechner;
- Pflegeprotokoll und Arzttermine/Überweisungen mit verschlüsselter Speicherung;
- Krankheits- und Medikamentenlexikon mit offiziellen Quellen;
- Einheiten-Umrechner und Habit Heatmap;
- QR Studio und QR Sticker;
- PDF-/Druck-Center und Dokumenten-Scanner;
- Wissenschaftslabor und WLAN/Bluetooth-Manager;
- Musikstudio mit Sequencer, Play/Stop, Master-FX und WAV-Export;
- Anatomie-Viewer mit lokalen Modellen, Knochenkatalog und Ressourcenfreigabe;
- Arztbuch-Vitalwerte, Laborwerte und Medikamentenplan mit verschlüsselter Speicherung und Backup-Abläufen.

Die 94 Protokollprüfungen sind **keine** Aussage, dass 94 Apps jeweils alle denkbaren Funktionen vollständig geprüft haben. Die Registry-Health-Ausgabe unterscheidet Modul-Handler; die detaillierten E2E-Prüfungen decken konkrete Teilfunktionen ab.

### v183 Professional App Suite — Actions #48

Erfolgreich: 9/9 Prüfungen. Nachgewiesen wurden:
- vier erwartete Registrierungen im v183-Suite-Status (AppStore plus drei neue Apps);
- Übergabe von Avatar-Auswahl und Emotion an Human3D;
- Schutz gegen verspätete/fehlerhafte GLB-Ladevorgänge;
- Voice-Core-/Visem-Integration einschließlich Pause und Seek;
- Suche im AppStore;
- verschlüsselte Speicherung im Anwälte-Arbeitsbereich;
- amtliche Gesetzesquellen und verschlüsselte Merkliste;
- gültiger SVG-Export im Logo-Studio;
- keine Browser-/JavaScript-Seitenfehler im getesteten Szenario.

**Offen:** Die vier vorgesehenen GLB-Dateien `haldo-human.glb`, `haldo-cyborg.glb`, `haldo-android.glb` und `haldo-robot.glb` fehlen im Asset-Register weiterhin. Die CI meldete 0 verifizierte, 4 fehlende und 0 ungültige Avatar-Assets. Die Human3D-Engine-/Bridge-Tests ersetzen diese echten Modelle nicht.

## 4. Fehler und Korrekturen in Arbeit

### PR #22 — Chromium-App-Browser-Test

Der Lauf #61 scheiterte nicht an der Rechenformel, sondern daran, dass der Test nach dem Aufruf des Rechners sofort `#calc-input` erwartete. Der reale v161-Willkommensdialog kann den App-Start zunächst anhalten. Der Test wurde korrigiert: Er wartet jetzt entweder auf den sichtbaren Willkommensdialog oder auf den tatsächlichen Modulaufruf, bestätigt den Dialog bei Bedarf und prüft danach die Rechenprobe `2+2*3 = 8`.

Der Projektkatalog-Fingerabdruck für das Testskript wurde nach dem Update erneut von GitHub gelesen und stimmt mit Blob-SHA und UTF-8-Bytegröße überein. Für die korrigierte Fassung liegt noch kein bestätigter erfolgreicher Chromium-Lauf vor.

### PR #24 — System Center Pro im v183-Branch

- System Center Pro wird nach den v183-App-Modulen geladen.
- Die A–Z-Ansicht und der Funktionsaudit verwenden die Live-Registry.
- Das Funktionsaudit berücksichtigt den dynamischen v183-Dispatch `HalDo[app.id].open()`; dadurch werden neue IDs nicht fälschlich nur deshalb als routelos markiert, weil sie nicht in einer alten statischen Routenliste stehen.
- Die Projekt-Registerkarte ist vorerst ausgeblendet, weil der v183-Branch noch keinen dazu passenden `project-catalog.json`-Snapshot enthält. Ein Katalog aus einem anderen Branch darf nicht als aktueller v183-Dateibaum ausgegeben werden.
- Ein zusätzlicher Chromium-Test prüft die System-Center-Tabs, die drei v183-Apps, 26 Kategorien, dynamische Launcher-Erkennung und Systemdiagnose.

## 5. Nächste Integrationsschritte

1. PR #23 durch Syntax- und Chromium-CI abnehmen; Fehler anhand echter Logs korrigieren.
2. AppStore und System Center im selben v183-Branch gegen die tatsächliche Live-Registry abgleichen.
3. Ein vollständiges App-Inventar erzeugen: stabile ID, A–Z-Kategorie, Anzeigename, Moduldatei, Launcher-Ziel, Datenhaltung, Berechtigungen, Funktionen und konkrete Testnachweise.
4. Alle Apps sichtbar in getrennte Statusgruppen einordnen: **startbar und getestet**, **Modul vorhanden – Funktionsprüfung offen**, **in Entwicklung**, **geplant – noch nicht installiert**.
5. Die getrennten PR-Ketten in einer dokumentierten Reihenfolge konsolidieren. Vor einem Merge nach `main` ist weiterhin eine ausdrückliche Freigabe erforderlich.
6. Erst nach Merge die GitHub-Pages-Deployment- und Live-Browser-Prüfung separat durchführen.

## 6. Sicherheits- und Fachgrenzen

Medizinische und pflegerische Apps dürfen echte Patientendaten erst nach zusätzlicher Datenschutz-, Sicherheits- und fachlicher Prüfung produktiv verarbeiten. Anatomieprofile bleiben als visuelle Vorschau gekennzeichnet, solange unabhängige Modelle, Quellen-/Lizenzkette und fachliche Validierung fehlen. Avatar-GLBs und Anatomie-GLBs sind getrennte Asset-Klassen. Fehlende Backend-Dienste (z. B. Mailversand, Telefonie, Video-Signalisierung, Cloud-Sync oder externe KI-Provider) dürfen nicht durch UI-Attrappen als verfügbar dargestellt werden.

---

**Stand:** 30.11.2026. Dieses Audit ist eine Momentaufnahme der genannten Branches und Actions-Läufe; vor jedem Merge oder Release müssen Head-SHAs und Checks erneut live geprüft werden.


## 7. Aktueller Integrationslauf

- Aktueller Integrations-PR: [#24](https://github.com/haldoaios-Official/HalDo/pull/24).
- GitHub Actions Run #54: [Workflow ansehen](https://github.com/haldoaios-Official/HalDo/actions/runs/46344832315). Der Lauf ist gestartet; Playwright/Chromium-Installation läuft. Syntax- und Browserabnahme sind noch nicht bestätigt.
- PR #23 wurde als veraltete Branch-Variante geschlossen und nicht gemergt.

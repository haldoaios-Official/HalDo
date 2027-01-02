# HalDo Local Agent – Windows-Prüfläufer

**Status:** Implementierungskandidat in einem eigenen Pull Request. Der Runner ist erst nach lokaler Registrierung und erfolgreicher CI-Prüfung aktiv.

## Zweck

Der Local Agent ergänzt die bestehende, kanonische Developer Workbench mit Registry-ID `devtools`. Er ersetzt weder die Workbench noch deren Code-Editor oder Terminal. Der Browser bleibt schreibgeschützt; der Windows-Prüfläufer ist ein separates GitHub-Actions-`self-hosted`-Runner-Ziel.

Damit können ChatGPT und GitHub einen **fest vorgegebenen Testauftrag** an den Windows-Rechner übergeben. Der Rechner führt ihn in einem isolierten GitHub-Actions-Checkout aus und veröffentlicht den Bericht als PR-Kommentar und Actions-Artefakt. Eine beliebige CMD-/PowerShell-Ausführung ist ausdrücklich nicht vorgesehen.

## Verbindlicher Sicherheitsvertrag

- Nur ein neu erstellter PR-Kommentar mit exakt einem der unten genannten Befehle kann einen Auftrag auslösen.
- Der Kommentar muss vom Repository-Eigentümer `haldoaios-Official` stammen.
- Der PR muss offen sein, gegen `main` laufen und sowohl dem Eigentümer als auch demselben Repository gehören. Forks und PRs anderer Personen werden abgewiesen.
- **Vor jeder Zuweisung an einen selbstgehosteten Runner** prüft ein separater GitHub-gehosteter `ubuntu-latest`-Job den PR über die GitHub-API. Er bestätigt Status, Draft-Flag, Basisbranch, PR-Autor, Head-Eigentümer und Quell-/Ziel-Repository und gibt ausschließlich den geprüften Head-SHA weiter. Bei Abweichung wird der Runner-Job übersprungen.
- GitHub-Ausdrucksvergleiche und `contains()` ignorieren Groß-/Kleinschreibung. Deshalb prüft der gehostete Vorjob vor jeder Runner-Zuweisung zusätzlich mit einem **case-sensitiven Bash-`case`** den vollständigen Kommentartext. Groß-/Kleinschreibungsvarianten, Präfixe und nachgestellte Leerzeichen werden abgewiesen.
- Der Workflow checkt den **exakten Head-Commit** aus und meldet dessen SHA. Es wird nicht mit dem bestehenden OneDrive-Arbeitsordner gearbeitet.
- Der Workflow führt ausschließlich die im YAML fest codierten Testgruppen aus. Kommentartext wird nie als Shell-Befehl interpretiert.
- Der Windows-`self-hosted`-Job hat ausschließlich `contents: read`. GitHub stellt ihm damit nur ein entsprechend lesebeschränktes `GITHUB_TOKEN` bereit; es wird nicht als Shell-Umgebungsvariable oder PR-Kommentar ausgegeben. Der Job besitzt weder `issues: write` noch Pull-Request-Rechte.
- Ein separater GitHub-gehosteter `ubuntu-latest`-Reporter veröffentlicht nach Abschluss den Statuskommentar. Nur dieser Reporter erhält `issues: write`; er führt keinen PR-Code aus. Der Kommentar enthält den zuvor validierten Commit-SHA und den Workflow-Link.
- Der Windows-Parser prüft ausschließlich die drei verbleibenden PowerShell-Blöcke im Runner-Job. Der Ergebnis-Reporter ist Bash auf einem GitHub-gehosteten Runner und wird getrennt validiert.
- Der Workflow erhält keine Repository-Schreib-, Actions-Schreib- oder Deployment-Rechte.
- Der Agent erstellt, ändert oder löscht keine Quelldateien im Benutzerprojekt und führt keine Git-Commit-, Push-, Merge-, Reset- oder Clean-Befehle aus.
- Der GitHub-gehostete Vorprüfungsjob verwendet ein auf `pull-requests: read` begrenztes `GITHUB_TOKEN`; der Windows-Runner-Job erhält ein Token mit ausschließlich `contents: read`; nur der getrennte Reporter erhält `issues: write`. Das Windows-Job-Token wird nicht in Shell-Umgebungsvariablen geschrieben oder in Dateien gespeichert. Es ist kein persönliches Token und kein zusätzlicher API-Schlüssel erforderlich.
- Ergebnisse werden an den PR zurückgemeldet; sie ersetzen weder Review noch App-Abnahme. Kein automatischer Merge.

## Voraussetzungen für den einmaligen Windows-Aufbau

**GitHub CLI (`gh`) ist nicht erforderlich.** Der Windows-Runner verwendet die offizielle GitHub-Actions-Runner-Anwendung. Die Einrichtung erfolgt über GitHub; `gh` muss nicht installiert oder im CMD-PATH verfügbar sein.

**Wichtig: Den Runner niemals direkt auf deinem normalen Windows-Desktop, in deinem OneDrive-Konto oder im bestehenden HalDo-Arbeitsordner betreiben.** Der Workflow führt Browser- und Node-Tests aus dem ausgewählten PR-Commit aus. Auch bei einer festen Befehls-Allowlist kann geänderter Projektcode während der Tests ausgeführt werden. GitHub empfiehlt, selbstgehostete Runner fast nie in öffentlichen Repositories einzusetzen. Unsere Sperre auf PR- und Kommentar-Autor `haldoaios-Official` sowie die Ablehnung von Forks begrenzen, wer den Job starten kann, heben diese Warnung aber nicht auf: Ein kompromittierter Eigentümer-Account, Branch, PR-Inhalt, eine Abhängigkeit oder der Runner-Bootstrap kann weiterhin Code mit dem Runner-Kontext ausführen. Das ist deshalb ein experimenteller Sonderweg und keine Standard-CI-Lösung. Für normale automatisierte Prüfungen soll GitHub-gehostete Windows-CI verwendet werden; den lokalen Runner nur dann erwägen, wenn der tatsächliche Laptop zwingend getestet werden muss und eine frische, wegwerfbare VM/Sandbox vorhanden ist.

1. Der Pull Request mit dieser Implementierung muss geprüft und in `main` integriert sein. Die bestehende Main-Schutzregel bleibt aktiv.
2. Für den lokalen Prüflauf zuerst **Windows Sandbox** (wenn auf deinem Windows verfügbar) oder eine **separate, wegwerfbare Windows-VM mit Snapshot/Rücksetzfunktion** verwenden. Kein Runner auf dem Host-Windows.

**Windows-Sandbox nicht mit Standardeinstellungen starten.** Microsoft dokumentiert, dass die Standard-Sandbox bis zu 4 GB RAM verwenden kann und Netzwerk sowie Zwischenablageumleitung standardmäßig aktiviert sind. Für den späteren Runner ist mindestens eine eigene `.wsb`-Konfiguration erforderlich. Der folgende Konfigurationsentwurf deaktiviert vGPU, Host-Audio/-Video, Drucker und Zwischenablage, aktiviert den geschützten Clientmodus und lässt Netzwerk nur für GitHub Actions eingeschaltet:

```xml
<Configuration>
  <VGpu>Disable</VGpu>
  <Networking>Enable</Networking>
  <AudioInput>Disable</AudioInput>
  <VideoInput>Disable</VideoInput>
  <PrinterRedirection>Disable</PrinterRedirection>
  <ClipboardRedirection>Disable</ClipboardRedirection>
  <ProtectedClient>Enable</ProtectedClient>
</Configuration>
```

In dieser Konfiguration gibt es absichtlich **keinen** `MappedFolders`-Abschnitt: keine Host-Laufwerke, kein OneDrive und keine geteilten Benutzerordner. Netzwerk bleibt für die Verbindung zu GitHub erforderlich; Microsoft weist darauf hin, dass aktiviertes Sandbox-Netzwerk nicht vertrauenswürdige Anwendungen auch dem internen Netzwerk aussetzen kann. Für eine stärkere Trennung ist eine wegwerfbare VM mit ausgehendem Netzwerkzugriff nur auf die benötigten GitHub-Endpunkte vorzuziehen. Der Protected-Client-Modus fügt AppContainer-Isolation hinzu, kann aber die Datei-/Zwischenablagefunktionen zusätzlich einschränken. Diese Runner-Kombination ist noch nicht auf diesem Laptop getestet.

**Noch nicht starten:** Dein zuletzt gemeldeter Host-RAM beträgt 7,8 GB. Die Windows-Sandbox-Standardkonfiguration kann bis zu 4 GB verwenden. Für den gleichzeitigen Betrieb von Windows, Sandbox, Node.js und Chromium warten wir auf mindestens 16 GB Host-RAM. Das ist unsere praktische Empfehlung für diesen Testaufbau, nicht Microsofts Mindestanforderung.

3. Keine Host-Laufwerke, OneDrive-Ordner, persönlichen Browserprofile, Zwischenablage, SSH-Schlüssel, Git-Zugangsdaten oder API-Schlüssel in die Sandbox/VM durchreichen. Die Umgebung darf nach dem Test vollständig verworfen werden.
4. In der isolierten Windows-Umgebung den GitHub-Runner in einem eigenen Ordner einrichten, zum Beispiel `C:\actions-runner`. Netzwerkzugriff wird für GitHub Actions benötigt; deshalb ist die Sandbox weiterhin als potenziell kompromittierbar zu behandeln.
5. Auf der GitHub-Seite **Settings → Actions → Runners → New self-hosted runner → Windows → x64** die aktuellen Registrierungsanweisungen abrufen. Den Runner als **ephemeren Einmal-Runner** konfigurieren (GitHub-Runner-Option `--ephemeral`) und die Labels `haldo-local` sowie `haldo-ephemeral` ergänzen. Das Workflow-Label ist nur ein Auswahlfilter; es beweist nicht selbst, dass ein Runner wirklich ephemer konfiguriert wurde.
6. Den kurzlebigen Registrierungstoken ausschließlich in der Sandbox/VM verwenden. **Niemals hier im Chat, in GitHub-Dateien, Screenshots oder CMD-Protokollen veröffentlichen.**
7. `run.cmd` innerhalb der Sandbox/VM starten. Erst wenn GitHub den Runner als online meldet, einen erlaubten PR-Kommentar absenden. Der ephemere Runner nimmt höchstens einen Job an und wird danach aus GitHub entfernt.
8. Nach dem Job die Windows Sandbox schließen oder die VM auf den sauberen Snapshot zurücksetzen und ausschalten. Für einen weiteren Test eine neue saubere Sitzung und einen neuen kurzlebigen Registrierungstoken verwenden.

**Wenn Windows Sandbox/VM-Isolation auf deinem Laptop nicht verfügbar ist oder der Rechner dafür zu wenig freien Speicher hat, wird kein lokaler Runner installiert.** Dann bleiben GitHub-gehostete CI-Prüfungen und einzeln gestartete lokale CMD-Tests der sichere Weg. Ein separates Standardkonto auf demselben, weiterverwendeten Host ersetzt keine frische, zurückgesetzte VM.

## Gepinnte Browser-Abhängigkeiten

Für Browser-Aufträge installiert der Workflow exakt `playwright@1.66.1` und `draco3dgltf@1.5.9`; es werden keine beweglichen `latest`-Tags verwendet. Eine Versionsänderung muss bewusst im Workflow und im Sicherheitsvertragstest gemeinsam angepasst und durch CI geprüft werden.

## Aufträge

Die Befehle werden als einzelner Kommentar in einem unterstützten PR geschrieben:

| PR-Kommentar | Ausgeführte Arbeit |
|---|---|
| `/haldo-local-agent status` | Node-Version, Checkout-SHA und Git-Status des isolierten Runner-Checkouts |
| `/haldo-local-agent triage` | A–Z-Quellenmarker- und Triage-Vertrag |
| `/haldo-local-agent inventory` | Shell-Struktur, Registry, Acceptance-Gate, Triage, A–Z-Katalog und Project-Catalog-Snapshot |
| `/haldo-local-agent workbench` | Playwright-/Chromium-Regression der bestehenden Developer Workbench |
| `/haldo-local-agent full-safe` | Inventur-Prüfgruppe, Registry-Launch-Audit und Developer-Workbench-Browserprüfung |

Der Workflow kommentiert anschließend den Status, die geprüfte Commit-SHA und den Link zum Lauf. Ein JSON-Bericht wird für sieben Tage als Artefakt gespeichert.

## Was diese erste Stufe nicht macht

- Keine beliebigen Befehle, Skripte oder URLs aus Chat-Kommentaren ausführen.
- Keine automatische Reparatur, Dateilöschung, Dependency-Installation in deinem vorhandenen Projektordner oder Git-Schreiboperation.
- Keine Steuerung deines Desktops, Browsers, persönlicher Dateien oder anderer Programme.
- Keine Arbeit im Hintergrund, wenn der lokale Runner nicht aktiv ist.
- Keine automatische Freigabe oder Zusammenführung in `main`.

Automatische Code-Reparaturen, selektive Branch-Synchronisierung und weitere lokale Aufgaben werden erst nach separater Implementierung, Sicherheitsprüfung und Tests ergänzt.

## Rückbau

Den Runner jederzeit in GitHub unter **Settings → Actions → Runners** deaktivieren oder entfernen und das lokale Runner-Verzeichnis stilllegen. Das entfernt keine HalDo-Quelldateien.

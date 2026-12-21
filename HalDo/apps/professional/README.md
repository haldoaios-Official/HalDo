# HalDo Professional App Suite – Kandidatenstand

## Zweck und Integration

Dieser Kandidaten-Port bündelt den Ausbau des vorhandenen AppStore-Einstiegs und drei Fach-Apps: Anwälte, Gesetze sowie Logo/Patent. Die bestehende Registry-ID `app-registry` bleibt erhalten und öffnet den aktuellen Registry-/AppBrowser-Katalog. Es wird keine zweite AppStore-ID angelegt.

Die neuen Fach-IDs sind:

- `data-vault` – gemeinsamer lokaler DataVault-Einstieg.
- `anwaelte-pro` – lokale Akten-/Mandanten-Notizen und Wiedervorlagen.
- `gesetze-pro` – kuratierter Gesetzesindex mit Verweisen auf amtliche Quellen.
- `logo-patent-pro` – lokale SVG-Entwürfe und Schutzrechtsprojekt-Notizen.

Registry- und Kategorieeintrag bedeuten nur Sichtbarkeit und einen Startweg. Sie sind keine vollständige Funktions- oder Produktfreigabe. Ein historischer Prüfstand auf PR-Head `fa6741435020d22c250909f96b4240b318c7d9f8` bestand den Haupt-Shell-/Chromium-Vertrag mit **40/40 Prüfungen** und den damaligen vollständigen PR-Lauf mit **19/19 Workflows**. Das ist ein commitgebundener Alt-Nachweis, keine Bestätigung für spätere Branch-Änderungen. Jeder neuere PR-Head benötigt seinen eigenen vollständigen CI- und Browsernachweis. Diese automatisierten Ergebnisse ersetzen weder einen unabhängigen Sicherheitsreview noch eine Produktfreigabe. Die vier neuen IDs haben deshalb jeweils einen begrenzten `partial`-Evidenzeintrag; alle neun individuellen Release-Gates bleiben offen.

## Gemeinsamer DataVault

Der gemeinsame DataVault speichert Nutzdaten lokal in IndexedDB und verschlüsselt den Datensatzinhalt mit AES-GCM-256. Der Schlüssel wird aus einer Passphrase mit PBKDF2-SHA-256 abgeleitet und bleibt nur im Arbeitsspeicher. Verschlüsselte Backups können in einem separaten Browserprofil wiederhergestellt werden.

**Wichtige Architekturgrenzen:**

- Die App-ID ist als logisches Namespace-Metadatum sichtbar; der verschlüsselte Payload wird gegen diese Namespace-ID geprüft.
- **Sichtbare technische Metadaten:** In IndexedDB bleiben Datenbankschlüssel, Vault-ID, zufällige Datensatz-ID, App-Namespace, AES-GCM-IV sowie Erstellungs- und Änderungszeitpunkt unverschlüsselt. Der eigentliche Datensatzinhalt liegt im AES-GCM-Chiffretext. Dadurch sind Datensatzanzahl, App-Zuordnung und zeitliche Aktivität ableitbar; die Verschlüsselung ist keine Metadaten-Anonymisierung.
- Die Fach-App-Lese-, Listen- und Einzellöschpfade verlangen in der öffentlichen DataVault-API eine explizite App-Namespace-ID; Aufrufe ohne Namespace werden fail-closed abgewiesen. Ein vorhandener Datensatz darf seinen Namespace nicht wechseln. Die interne Tresorverwaltung behält ihren privaten Gesamtüberblick innerhalb des Moduls.
- Beim öffentlichen `put()` wird die einmal ausgewählte Namespace-ID mit dem tatsächlich serialisierten JSON-Payload abgeglichen. Die `appId` muss als eigenes JSON-Feld vorhanden sein und exakt erhalten bleiben; geerbte, nicht aufzählbare oder durch Getter während der Serialisierung veränderte Werte werden vor dem IndexedDB-Schreiben abgewiesen.
- **Keine harte Sandbox-/Mandantentrennung:** `window.HalDo.DataVault` ist ein gemeinsamer Dienst im selben Browser-Origin. Öffentliche `put()`, `get()`, `list()` und `deleteRecord()` verlangen eine explizite Namespace-ID; Aufrufe ohne Namespace werden fail-closed abgewiesen. Das ist ein Fehlbedienungsschutz, kein Identitäts- oder Berechtigungsnachweis: Beliebiger JavaScript-Code dieses Origins kann eine andere Namespace-ID angeben und die öffentlichen Methoden aufrufen. Nicht vertrauenswürdige Plugins oder unabhängige Mandanten benötigen getrennte Origins bzw. einen authentifizierten Server mit eigener Autorisierung.
- Die Fach-Apps teilen sich einen lokalen Master-Schlüssel. Es sind keine getrennten Schlüssel pro App oder echte Mandantentrennung implementiert.
- Es gibt keine Cloud-Synchronisierung, keinen Online-Schlüssel- oder Kontowiederherstellungsdienst.
- Der Arztbuch-Tresor (`haldo_v154_arztbuch_encrypted_vault`) bleibt vollständig getrennt. Es wird nichts automatisch aus dem Arztbuch importiert.
- Ein globales Löschen des DataVault entfernt die Datensätze aller Fach-Apps in diesem gemeinsamen Tresor.
- Manuelles Sperren und das Löschen des Tresors informieren geöffnete HalDo-Fenster auf derselben Origin; über `BroadcastChannel` wird der Sperrstatus zusätzlich auf andere Tabs desselben Browserprofils übertragen, sofern der Browser diese API unterstützt. Andere Browserprofile oder Geräte werden nicht synchronisiert.
- `pagehide` (z. B. Tab schließen, neu laden oder verlassen) entfernt den Arbeitsschlüssel und entschlüsselte Ansichten **nur im betroffenen Tab**. Es sendet keine Sperrnachricht an andere Tabs; diese behalten ihre eigene tab-lokale Arbeitssitzung.
- Das Schließen eines HalDo-Unterfensters sperrt nicht automatisch den gemeinsamen Tresor. Der Schlüssel bleibt tab-lokal im Arbeitsspeicher, bis er manuell gesperrt oder ein `pagehide`-/Entladeereignis eintritt. Eine ausdrücklich globale Sperre leert bereits geöffnete Fach-App-Ansichten in den verbundenen Tabs.
- Bei Verlust der Passphrase gibt es keine Wiederherstellung. Ein globaler Sperrvorgang leert bereits geöffnete DataVault- und Fach-App-Ansichten; nach erneutem Entsperren müssen die Apps bewusst neu geöffnet werden. Unverschlüsselte Klartext-Exporte werden von diesem Modul nicht als Ersatz angeboten.

Diese Architektur ist ein technischer lokaler Tresor, kein freigegebenes Kanzlei-, Mandanten- oder Gesundheitsdatensystem. Vor echten Mandanten-, Rechts-, Schutzrechts- oder Patientendaten sind ein unabhängiger Sicherheitsreview sowie Datenschutz- und Berufsrechtsprüfung erforderlich.

## Anwälte

Die Anwälte-App ist eine lokale Organisationshilfe für synthetische oder anderweitig ausdrücklich freigegebene Aktennotizen, Mandanten-/Fallbezüge, Status, Fristenfelder und Wiedervorlagen. Einträge werden im Namespace `anwaelte-pro` verschlüsselt gespeichert.

Sie bietet **keine anwaltliche Beratung, Vertretung, Fristenberechnung, Gerichts-/Kanzleiübermittlung oder zertifizierte Kanzleisoftware**. Datumsfelder sind manuelle Notizen und keine rechtlich validierte Fristenkontrolle. Nutzer müssen alle Fristen, Rechtsstände und Inhalte selbst fachlich prüfen.

## Gesetze

Die Gesetze-App ist ein kleiner kuratierter Einstieg zu fünf deutschen Gesetzen und ihren amtlichen Seiten bei „Gesetze im Internet“. Ausgewählte Referenzen können lokal verschlüsselt im Namespace `gesetze-pro` gemerkt werden.

Sie enthält keine vollständige Gesetzesvolltextdatenbank, keine automatische Aktualisierung von Fassungen oder Änderungsverläufen und keine Rechtsauskunft. Vor jeder rechtlichen Verwendung ist die aktuelle amtliche Fassung selbst zu prüfen.

## Logo & Patent

Die Logo/Patent-App erstellt lokale SVG-Entwürfe mit bearbeitbarem Markennamen und Untertitel und speichert Projektnotizen im Namespace `logo-patent-pro`. Verweise zu DPMA, EUIPO und WIPO dienen als Recherche-Einstieg.

Sie führt **keine Marken-Kollisionsprüfung, Patentierbarkeitsbewertung, professionelle Schutzrechtsrecherche oder automatische Marken-/Patentanmeldung** aus. Ein SVG-Entwurf begründet weder Schutzfähigkeit noch Verfügbarkeit oder Rechte an einer Marke.

## AppStore

Der vorhandene `app-registry`-Einstieg zeigt Apps aus der aktuellen HalDo-Live-Registry, Kategorien und vorhandene Startmodule. Er ist kein Remote-Paketmanager: Es werden keine Apps aus dem Internet installiert, aktualisiert oder heruntergeladen. Apps ohne Startmodul dürfen nicht als startbereit angezeigt werden.

## Kandidatenstatus und Tests

- Branch: `feat/professional-suite-secure-main-20261217`
- Ursprüngliche Main-Basis: `0c09c34da724648caa12f4c41b8054b560317388`; danach konfliktbewusst synchronisiert auf Main-Merge `b5e6d7bbf926f7dbc67239cb516439445d20937c` (PR #295).
- Aktueller Kandidatenumfang: 72 Basis-IDs + 28 dynamische IDs = 100 Registry-IDs; 124 statische + 14 modulverwaltete + 1 System-Center-Zuordnung = 139 eindeutige A–Z-Zuordnungen.
- 39 zuvor ungeklärte A–Z-Plan-IDs bleiben offen; es werden keine zusätzlichen Sollplätze erfunden.
- Historische Baseline (20.12.2026, PR-Head `fa6741435020d22c250909f96b4240b318c7d9f8`): 19/19 PR-Workflows erfolgreich; die im Inventar-Audit enthaltene DataVault-/Professional-Suite-Haupt-Shell-/Chromium-Prüfung bestand 40/40 Checks, einschließlich der dokumentierten Sperr-, Lösch-, Backup- und Race-Regressionsfälle. [GitHub Actions – Inventarworkflow](https://github.com/haldoaios-Official/HalDo/actions/runs/50576055757). Dieser Nachweis gehört ausschließlich zum genannten Commit. Die seitdem geänderte öffentliche Namespace-API und weitere Branch-Änderungen sind damit nicht vorweggenommen und benötigen jeweils frische CI-Prüfungen. Die vier neuen IDs bleiben jeweils `partial`; der gemeinsame Test deckt nur die ausgewiesenen Scopes ab und ersetzt keines der neun offenen Release-Gates.
- Nach bestandener Prüfung werden eigene `partial`-Evidenzeinträge ergänzt. Alle neun Freigabe-Gates bleiben dabei offen.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## Aktueller PR-288-Testnachweis – 20.12.2026

- Detaillierter App-/Runtime-Code-Test-Head: `79a78d6d0232ced7138def774c7d279b73bde88d`; Professional Suite/DataVault **65/65**, Anatomie **34/34** und die zugehörigen App-Suites sind an diesen exakten Teststand gebunden.
- Letzter vollständig geprüfter PR-Branch-Head vor diesem Dokumentations-/Testnachtrag: `03f811e380cf4e39a1c5c83e6ec7beecbd43b539`; **19/19 Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv; Inventar-Audit **82/82 Schritte**, Acceptance Gate `PASS`. [Gesamte Check-Suite](https://github.com/haldoaios-Official/HalDo/commit/03f811e380cf4e39a1c5c83e6ec7beecbd43b539/checks).
- Zwischen dem Code-Test-Head und dem vollständigen Branch-CI-Head liegen 14 Commits. Der exakte GitHub-Vergleich umfasst nur Workflow-Konfiguration, dieses README, Acceptance-Evidenz, Gate-Dokumentation, Worklog, Projektkatalog und Acceptance-Gate-Testvertrag; keine App-Runtime-Datei wurde geändert.
- DataVault und Professional Suite: **65/65 echte Haupt-Shell-/Chromiumchecks**. Anwälte, Gesetze und Logo/Patent bestehen Fenster-/Overflowtests bei **390 px, 360 px und 320 px** sowie Tab- und Shift+Tab-Navigation. Alle drei Fach-Apps bleiben `partial`.
- Farbige 3D-Anatomie: **34/34 Browserchecks**, **179/179 lokale GLB-Teile** im sichtbaren WebGL-Skelett-Viewer und persönliches 240×320-Porträt dekodiert. Kein klinischer Vollständigkeits- oder Validierungsnachweis.
- Windows-NVDA: **29/29 echte Sprachansagen**, **31/31 Gesamtprüfungen**. Kein physischer Lautsprecher-/Kopfhörer-Hörtest.
- Experience System: **40/40 Chromiumchecks**, dynamische Formular-Accessibility 45/45, Basis 3/3 und natives Autofill 5/5.
- Media Studios: Musik-/Video-Chromium **34/34**, HalDo-Haupt-Shell **15/15**, Musikprojekt-ZIP-Export und frischer Browser-Restore **12/12**.
- Die PR-Kandidatenabnahme bleibt **0 vollständig akzeptiert, 18 partial und 82 Apps mit individueller Abnahme offen**. Für alle 18 partial-Apps bleiben alle neun Release-Gates offen. Die technischen Tests ersetzen weder unabhängigen Sicherheitsreview noch Produktfreigabe.
- [GitHub Actions – Inventar-/Professional-Suite-Audit](https://github.com/haldoaios-Official/HalDo/actions/runs/50658428851)
- [GitHub Actions – Farbige 3D-Anatomie](https://github.com/haldoaios-Official/HalDo/actions/runs/50658428718)
- [GitHub Actions – Windows NVDA](https://github.com/haldoaios-Official/HalDo/actions/runs/50658428700)
- [GitHub Actions – Experience System](https://github.com/haldoaios-Official/HalDo/actions/runs/50658428680)
- [GitHub Actions – Media Studios](https://github.com/haldoaios-Official/HalDo/actions/runs/50658428686)
- [GitHub Actions – Arztbuch](https://github.com/haldoaios-Official/HalDo/actions/runs/50658428714)
- Dieser Dokumentations-/Acceptance-Test-Nachtrag braucht seine eigene vollständige PR-CI. Bis dahin bleibt der zuletzt vollständig geprüfte Parent `03f811e380cf4e39a1c5c83e6ec7beecbd43b539` der letzte grüne Branch-Stand; PR #288 bleibt **Open / Draft / ungemergt** und wurde nicht auf GitHub Pages veröffentlicht. `main` bleibt unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`. Kein Merge, kein Deployment, keine Produktfreigabe.


## Aktueller CI-Nachtrag 21.12.2026 – PR-Head 52b79b1

Der aktuelle vollständige PR-Lauf auf `52b79b10805ae1b64a98eea02a8ac9a13498d436` ist mit **21/21 Workflows erfolgreich** abgeschlossen. Das Inventory-Audit bestand 82/82 Schritte; der echte DataVault-/Professional-Suite-Chromiumvertrag bestand **68/68 Checks**. Der zusätzliche 5.001-Record-Backupguard und der isolierte Zwei-Tab-Wettlauf um den letzten Platz sind enthalten. Bei 4.999 vorhandenen Einträgen gelingt exakt ein Insert, der zweite wird abgelehnt und beide Tabs sehen 5.000.

Diese 68 Assertions sind ein **gemeinsamer integrierter Suite-Lauf** über die vier Professional-Einträge; sie werden nicht als 68 isolierte Tests pro App dargestellt. Alle vier Apps bleiben `partial`; jedes der neun Release-Gates bleibt offen. Der lokale DataVault ist ein Same-Origin-Dienst mit logischen Namespaces, keine harte Sandbox oder produktive Mandantentrennung. Es dürfen damit keine echten Mandanten-, Rechts- oder Gesundheitsdaten verarbeitet werden.

Der Lauf enthält zudem die aktuellen Atemtrainer-, Travel-/Packing-, QR-, Documents-Pro-, Arztbuch-, Anatomie-, Source-Space- und NVDA-Regressionsprüfungen. Kein Deployment des PR-Branches und keine Produktfreigabe.


## Aktueller CI-Nachtrag 21.12.2026 – PR-Head 5f71e7f

**Exakt geprüfter Code-/Test-Head:** `5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa` · **21/21 Pull-Request-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. [Alle Checks](https://github.com/haldoaios-Official/HalDo/commit/5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa/checks).

- **Inventur / Acceptance Gate:** [Run 50736288480](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480) mit 82/82 Workflow-Schritten. Acceptance-Gate: PASS; Project Explorer prüft 1.018/1.018 getrackte Dateien genau einmal und bestätigt alle Katalog-Bytegrößen.
- **DataVault / Professional Suite:** **68/68 gemeinsame echte Chromium-Checks**. Manipulierte sichtbare `appId`-Metadaten dürfen weder einen fremden Namespace lesen noch einen Record löschen: beide Aufrufe werden abgewiesen; der verschlüsselte Originaldatensatz bleibt erhalten. Das Backup mit 5.001 Records wird vor Schlüsselableitung/IndexedDB-Schreibzugriff abgewiesen; gültiger Import-Retry und atomarer Zwei-Tab-Wettbewerb um den letzten Platz bestehen. Die 68 Checks sind ein integrierter Suite-Lauf und nicht 68 Einzelchecks je App. Alle vier Professional-Apps bleiben `partial`; je App sind neun Release-Gates offen.
- **Farbige Anatomy:** [Run 50736288446](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288446) mit 34/34 kanonischen Browserchecks und dekodiertem persönlichem 240×320-Porträt. Responsive Arbeitsfläche bei 1024×768, 1366×768 und 1920×1080. Der separate Skeleton-Test im selben Workflow bestätigt alle **179/179 lokalen GLB-Teile** im sichtbaren WebGL-Viewer.
- **Anatomy Source-Space:** [Run 50736288606](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288606) mit 15/15 Workflow-Schritten und 34/34 Browserchecks. Vier gepinnte Pelvis-GLBs bleiben in einer separaten Quellgruppe; Quelltransformationen bleiben erhalten und nur der linke ASIS ist für Erfassung aktiviert. PNG-/JSON-Evidenz wurde erzeugt und hochgeladen: [Artefakt 17410822933](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288606/artifacts/17410822933), ZIP 76.543 Bytes.
- **GLB-Asset-Audit:** [Run 50736288417](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288417) bestätigt 537/537 strukturell geprüfte GLB-Dateien; der Auditbericht wurde als Artefakt 17410826550 hochgeladen.
- Weitere Browserregressionen im Inventurjob: Atemtrainer 8/8, Travel Planner + Packing 17/17, QR Studio 9/9, QR Sticker 6/6, Documents Pro 8/8 und Arztbuch-Dokumente/Einwilligungen/Überweisungen 10/10. Die Live-Pages-Smokes sind ausschließlich read-only und prüfen die bereits veröffentlichte main-Website.

**Keine Produktfreigabe:** 0 Apps vollständig akzeptiert, 18 partial und 82 appspezifische Abnahmen offen; alle neun Release-Gates je Partial-App bleiben offen. DataVault bleibt ein Same-Origin-Dienst mit logischen Namespaces, keine harte Sandbox oder produktive Mandantentrennung. `main` bleibt unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`; der getestete PR-Head liegt 321 Commits voraus und 0 dahinter. PR #288 bleibt Open / Draft / ungemergt. Kein Merge, kein Deployment und keine Produktfreigabe.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

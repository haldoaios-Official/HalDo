# HalDo Anatomy – CI-Evidenz und Freigabegrenzen (2026-12-08)

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


## Geltungsbereich

Dieser Bericht dokumentiert die GitHub-Actions-Ergebnisse für den PR-Branch `integration/human-atlas-on-current-main-20261207` am Commit `af97720842ceffe778729a1274c0294b740c44a2`.

- Pull Request: [#99](https://github.com/haldoaios-Official/HalDo/pull/99)
- Basis-Commit von `main`: `68b52bf6d28190fb8d7da317d83b81019a4c9315`
- PR-Status zum Prüfzeitpunkt: offen, Draft, nicht gemergt.
- Diese Ergebnisse belegen den geprüften PR-Branch, nicht die Veröffentlichung dieses Stands auf GitHub Pages.

## Human-Atlas – erfolgreicher Lauf

[GitHub Actions Run 48010960701](https://github.com/haldoaios-Official/HalDo/actions/runs/48010960701) – Job `success`, keine fehlgeschlagenen Schritte.

Nachweis aus dem Jobprotokoll:

- Männliches Quellmanifest: 2.234 Teile, 3.432 Konzepte, 15 Chunks und 2.288.268 Dreiecke – Manifestprüfung erfolgreich.
- Weibliches Referenzmanifest: 1.220 Teile, 1.439 Konzepte, 15 Chunks und 2.765.488 Dreiecke – Manifestprüfung erfolgreich.
- Vollständige Mesh-Dekodierung: 3.454 Teile, 3.202.918 Vertices und 5.053.756 Dreiecke.
- Geometriegrenzen und SHA-256-Integritätsprüfung erfolgreich; Roh-/gzip-Dekodierung erfolgreich.
- Chromium-Integration: 27/27 Prüfungen bestanden.
- Organ-Verbundprüfungen: reales Herz mit 83 Meshes, beide Lungen mit 280 eindeutigen Meshes, Magen/Dünn-/Dickdarm mit 64 eindeutigen Meshes; Gehirn, Leber und Niere mit quellgebundenen Meshes, Editionsherkunft und SHA-256-Prüfung.
- Die 15 männlichen Quellsysteme und 18 weiblichen Referenzgruppen werden getrennt geladen und bleiben separat auswählbar.
- Suche, Auswahl, Isolierung, Wiederherstellung, Wechsel zwischen lokalen GLBs sowie sichtbare Fehlerbehandlung wurden im Browser geprüft.
- Keine ungefangenen Browser-Seitenfehler.

Diese Ergebnisse belegen Quellintegrität, Dekodierung und die getesteten Viewer-Abläufe. Sie belegen weder klinische Vollständigkeit noch medizinische Richtigkeit aller anatomischen Strukturen.

## A–Z-Regressionslauf – erfolgreich

[GitHub Actions Run 48010960717](https://github.com/haldoaios-Official/HalDo/actions/runs/48010960717) – Job `success`, keine fehlgeschlagenen Schritte.

- Anatomie-Viewer: 27/27 Chromium-Prüfungen bestanden.
- Zusammengesetzter Skelett-Viewer: 179/179 katalogisierte lokale GLBs geladen und im sichtbaren WebGL-Viewer geprüft.
- Alle 36 regionalen Landmark-Kandidaten bleiben den exakten SHA-gepinnten GLB-Pfaden, Definitionen und Quellrahmen zugeordnet; Solver-Felder bleiben null.
- Die Browserabläufe für Suche, Auswahl, Isolierung, „Alle zeigen“, Regionssichtbarkeit und Kamera-Reset bestanden.
- Jarvis: 9/9 Browserprüfungen bestanden.
- AI Memory: 10/10 Browserprüfungen bestanden.
- Foto-Galerie: 10/10 Browserprüfungen bestanden.
- Der GitHub-Pages-Smoke-Test wurde in diesem Pull-Request-Lauf übersprungen, weil die Workflow-Bedingung ihn nur für Pushes auf `main` ausführt.

## Unveränderte fachliche Grenzen

1. Die vier gefundenen Quell-Dreieck-Schnittzeugen an den proximalen Tibiofibular- und Sprunggelenk-Paaren sind geometrische Überschneidungen der vollständigen Quell-Meshes. Es ist nicht belegt, dass die betroffenen Dreiecke die anatomisch richtigen Gelenkflächen darstellen.
2. Die übrigen 14 von 18 untersuchten Gelenkpaare haben positive vollständige Dreieck-Oberflächenabstände. Auch diese Abstände sind keine klinisch interpretierbaren Gelenkspaltmessungen.
3. Alle 36 regionalen Landmark-Kandidaten bleiben ungemessen bzw. fachlich unbestätigt. Roh-Oberflächenhits sind keine Landmark-Zentren oder Flächenschwerpunkte.
4. Keine automatische Zentrierung, Spiegelung, Skalierung, Registrierung oder Transformation wird aus diesen Befunden abgeleitet oder angewendet.
5. glTF-2.0-Meter-Einheiten sind ein Formatnachweis, keine unabhängige anatomische Größenkalibrierung, Achsen-/Händigkeitsbestätigung oder klinische Validierung.
6. Der PR-Branch ist nicht auf `main` gemergt. Die Live-GitHub-Pages-Version ist mit diesen PR-Ergebnissen nicht nachgewiesen.

## Freigabestatus

**Technische CI für die oben genannten Läufe: erfolgreich. Anatomische Fachprüfung: offen. Pages-Veröffentlichungsprüfung für diesen PR-Stand: offen. Merge-Freigabe: nicht erteilt.**

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Nachprüfung auf dem dokumentierten Folge-Commit

Die obenstehenden Erstläufe wurden nach dem Dokumentations-Commit erneut auf dem PR-Head
`aeb6e35e18860991796c570faa378c0fc7e66434` ausgeführt. Alle zehn zu diesem Commit
gehörenden GitHub-Actions-Läufe sind mit `success` abgeschlossen; kein Lauf meldet
fehlgeschlagene Schritte.

- [Active Storage Callers – Run 48012695629](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695629): 13/13 Prüfungen bestanden.
- [Human-Atlas Source Manifest – Run 48012695632](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695632): beide gepinnten Manifeste, SHA-256-/Roh-/gzip-Audit und Dekodierung aller 3.454 Mesh-Teile erfolgreich; 27/27 Chromium-Prüfungen bestanden.
- [Live Wallpapers – Run 48012695652](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695652): lokale Szenen, Auswahl/Persistenz, 3D-Canvas und Reduced-Motion-Verhalten bestanden.
- [App Inventory Audit / 3D Anatomy – Run 48012695933](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695933): 3D-Anatomie-Chromium 27/27; zusammengesetzter Skelett-Viewer lädt 179/179 katalogisierte lokale GLBs und besteht die geprüften Such-, Auswahl-, Isolations- und Regionsabläufe. Der separate Smoke-Test der auf GitHub Pages veröffentlichten Anatomie wurde übersprungen; dieser PR-Stand ist damit nicht live verifiziert.
- [Update Center Version Contract – Run 48012695696](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695696): Build-/Master-Versionvertrag bestanden.
- [Welcome Experience – Run 48012695662](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695662): Welcome-/Identity-Integrationsvertrag bestanden.
- [Router AI Pro – Run 48012695752](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695752): 25/25 Router-Browserprüfungen und 10/10 System-Center-Prüfungen bestanden. Der Pages-Smoke-Test dieses Laufs prüfte bereits veröffentlichte Router-/Gerätemodule, nicht die Anatomie-Änderungen aus diesem Draft.
- [Media Studios – Run 48012695743](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695743): 15/15 Haupt-Shell-Integrationsprüfungen und 12/12 Music-Project-Portability-Chromium-Prüfungen bestanden; der ZIP-Test prüft Projekt-/Audio-Import und -Export, nicht die Vollständigkeit einer professionellen DAW oder eines vollständigen Videoeditors.
- [Living Personal Photo Avatar – Run 48012695651](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695651): 10/10 Browserprüfungen bestanden; Originalbild `logo.png` bleibt unverändert.
- [Arztbuch Encrypted Vault – Run 48012695934](https://github.com/haldoaios-Official/HalDo/actions/runs/48012695934): 7/7 Tresor-Gruppen, 4/4 Sicherheits-Edge-Cases und 5/5 Legacy-Kompatibilitätsprüfungen bestanden; zusätzlich Browserprüfung der verschlüsselten Patienten-/Fall-/Dokument-Erweiterung erfolgreich.

Die Wiederholung stärkt den Nachweis, dass diese konkreten automatisierten Regressionen auf
dem aktuellen PR-Head bestehen. Sie ist keine fachärztliche Anatomieprüfung, keine Abnahme
aller 91 sichtbaren Apps, keine vollständige Produktabnahme der Musik-/Video-Studios und
keine Veröffentlichung des PR-Heads auf GitHub Pages.

## Aktueller PR- und Main-Stand nach der Nachprüfung

- PR #99 bleibt offen und Draft; nicht gemergt.
- PR-Head: `aeb6e35e18860991796c570faa378c0fc7e66434`.
- `main` bleibt auf `68b52bf6d28190fb8d7da317d83b81019a4c9315`.
- 27 geänderte Dateien im PR-Diff; der Diff und die offenen fachlichen Prüfungen bleiben vor einer Freigabe zu prüfen.

**Aktualisierter Status:** Die zehn CI-Läufe auf dem Folge-Commit sind erfolgreich. Anatomische
Gelenkflächenvalidierung, fachliche Landmarkenbestätigung und Pages-Veröffentlichungsprüfung
dieses PR-Stands bleiben offen. Kein Merge wurde ausgeführt.


## Historischer Runtime-Code-Audit vor Umsetzung: Gelenk-Schnittzeugen (älterer PR-Head)

Quellcodeprüfung von `HalDo/apps/anatomy/skeleton-atlas.js` auf dem vorherigen PR-Head
`aeb6e35e18860991796c570faa378c0fc7e66434`:

- `createIntersectionWitnessOverlay()` prüft die beiden Asset-SHA-Pins gegen den Katalog,
  endliche gespeicherte Dreieckspunkte, Segmentparameter, baryzentrische Gewichte und die
  Rückrechnung beider gespeicherter Punkte auf dieselbe Koordinate.
- Die Funktion prüft derzeit **nicht** `edgeTriangleIndex`, `faceTriangleIndex` und
  `edgeIndex` erneut gegen die tatsächlich geladenen Three.js-Geometrien. Sie gleicht
  auch die gespeicherten Dreiecksecken nicht direkt mit den Positions-/Indexattributen
  der geladenen Meshes ab.
- Die vier Witness-Datensätze enthalten Asset-IDs und SHA-Pins sowie Dreiecksindizes und
  Quellraum-Punkte, aber keinen eindeutigen GLB-Node-Pfad und keine Primitive-Identität
  für jedes der beiden Dreiecke.
- Die Viewer-Meshes erhalten beim Laden zwar `hsaPartId`, `hsaCoordinateFrame` und
  `hsaSourceNodePath`; diese Node-Pfad-Metadaten werden für die vier gespeicherten
  Kollisionszeugen jedoch noch nicht zur Dreiecksverifikation herangezogen.
- Die Overlay-Erstellung erfolgt vor Abschluss der asynchronen Mesh-Ladevorgänge. Eine
  zusätzliche Prüfung gegen reale Runtime-Geometrie muss deshalb nach dem Laden erfolgen
  und bei fehlender, mehrdeutiger oder abweichender Zuordnung fail-closed abbrechen.

**Folgerung:** Die aktuellen SHA-/Rückrechnungsprüfungen sind nützlich, aber für eine
vollständige Bindung des visuellen Schnittzeugen an die tatsächlich gerenderte Quell-
Dreiecksprimitive noch nicht ausreichend. Das ist eine konkrete offene technische
Prüflücke, keine Aussage, dass die vier geometrischen Berechnungen falsch sind.

### Akzeptanzkriterien für die nächste Implementierung

1. Für jeden Witness müssen beide Quell-Assets, GLB-Node-Pfade, Primitive-Identitäten,
   Dreiecksindizes und die drei tatsächlichen Vertex-Indizes eindeutig aufgelöst werden.
2. Die Laufzeit muss die Dreiecksecken nach den geladenen Node-Transforms in den
   gemeinsamen Körper-Quellrahmen überführen und mit den gespeicherten Witness-Ecken
   innerhalb einer expliziten Float32-Toleranz vergleichen.
3. Der gespeicherte Edge-Index muss genau die beiden gespeicherten Segment-Endpunkte
   des aufgelösten Quell-Dreiecks auswählen; Face-Baryzentrik und Segmentparameter
   müssen erneut auf die gespeicherte Schnittkoordinate zurückgerechnet werden.
4. Fehlende, doppelte oder abweichende Zuordnungen deaktivieren die Anzeige und den Fokus
   dieses Witness. Es dürfen keine Ersatzindizes, Näherungs-Meshes oder automatische
   Transformationen eingesetzt werden.
5. Tests müssen gültige Fixtures sowie absichtlich manipulierte Dreiecksindizes,
   Node-Pfade, Vertex-Indices, Segment-Endpunkte und Face-Baryzentrik abdecken.

Auf dem damals geprüften älteren PR-Head waren diese Akzeptanzkriterien noch nicht implementiert oder getestet. Die Folgeprüfung weiter oben dokumentiert ihre spätere Umsetzung und den erfolgreichen CI-Nachweis. Die vier
Schnittzeugen bleiben geometrische Hinweise, keine bestätigten Gelenkflächen oder
anatomischen Landmarken. Keine Koordinatenkorrektur und keine Registrierung freigegeben.


## Verifizierte Folgeprüfung nach dem Runtime-Test-Hook-Fix – 08.12.2026

Der vorherige A–Z-Lauf auf `1d38f74ce647c719d454daaf14512c7764b9c265` hatte den neuen negativen Witness-Test wegen eines Test-Hook-Scopefehlers abgebrochen: `trustedAssociation is not defined`. Der Fehler lag im Regressionstest-Hook, nicht in einer gemeldeten falschen Geometrie. Der Hook sucht die vertrauenswürdige Zuordnung jetzt direkt über `state.runtimeSourceAssociations.get(candidate) || null`. Die Runtime-Prüfung selbst bleibt fail-closed. Der Browservertrag prüft für den Witness-Pfad manipulierte Node-/Mesh-/Primitive-/Node-Path-Zuordnungen, doppelte und fehlende unveränderliche Zuordnungen, geänderte Dreieckspunkte, falsche positive Dreiecksindizes, abweichende Edge-Indizes und Segmentendpunkte, ungültige baryzentrische Gewichte, Segmentparameter außerhalb `[0,1]`, negative globale Dreiecksindizes sowie manipulierte dekodierte POSITION-Indizes. Zusätzlich werden die gültigen Simplex-Grenzen (Eckpunkte und Kantenmittelpunkt) und ungültige Gewichtsfolgen geprüft. Der Test stellt mutierte Runtime-Indizes anschließend wieder her.

**Geprüfter funktionaler Code-Stand (PR-Head zum Testzeitpunkt):** `5df7c389516685819381c7b08adcaf48074c3a85`  
**Vorgänger:** `1d38f74ce647c719d454daaf14512c7764b9c265`  
**Dokumentationsfolgeänderungen:** Nach dem geprüften Code-Stand wurden ausschließlich diese Evidenzdatei und historische Formulierungen angepasst; es wurde kein Anwendungscode verändert.  
**PR:** [#99](https://github.com/haldoaios-Official/HalDo/pull/99), offen, Draft, nicht gemergt.

### Ergebnis: alle zehn GitHub-Actions-Läufe auf diesem PR-Head erfolgreich

- [A–Z App Inventory Audit – Run 48123463269](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463269): Job success. Die echte Anatomy-Integration besteht mit 27/27 Chromium-Prüfungen; der zusammengesetzte WebGL-Skelettviewer lädt und prüft 179/179 lokale GLBs. Die neue Witness-Testsequenz läuft ohne den vorherigen Scopefehler durch. Jarvis 9/9, AI Memory 10/10, Galerie 10/10, Safe Math 7/7, Code-Editor-Sandbox 13/13 und System Center 10/10 bestanden. Alle 36 regionalen Landmark-Kandidaten bleiben koordinatenleer bzw. Solver-blockiert.
- [Human-Atlas Source Manifest – Run 48123463305](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463305): Job success. Beide vollständigen gepinnten Quellmanifeste bestehen; 3.454 Meshes, 3.202.918 Vertices und 5.053.756 Dreiecke wurden dekodiert. SHA-256-, Geometriegrenzen- und Roh-/gzip-Prüfungen bestehen; Human-Atlas-Browserintegration 27/27.
- [Arztbuch Encrypted Vault – Run 48123463292](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463292): Job success. Tresor 7/7 Gruppen, Sicherheits-Edge-Cases 4/4, Legacy-Kompatibilität 5/5; Patienten-/Fall-/Dokumentabläufe bestanden.
- [Router AI Pro – Run 48123463278](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463278): Job success; Router-Browserabläufe 25/25 und System Center 10/10. Der Pages-Smoke-Test bestand für die bereits auf `main` veröffentlichten Router-, K.I.T.T.- und Kamera-Module; er veröffentlicht oder validiert nicht die Anatomie-Änderungen aus PR #99.
- [Media Studios – Run 48123463607](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463607): Job success. Aktive Music-/Video-Kernabläufe 16/16, echte Haupt-Shell-Integration 15/15 und Music-Projekt-ZIP-Portabilität 12/12. Diese Tests bestätigen die konkret geprüften Kernabläufe und Projektdatei-Portabilität, nicht eine vollständige professionelle DAW oder einen vollständigen professionellen Videoeditor.
- [Active Storage Callers – Run 48123463574](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463574): Job success, 13/13 Speicherfehler-/Retry-/Rollback-Prüfungen bestanden.
- [Living Personal Photo Avatar – Run 48123463348](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463348): Job success, 10/10 Browserprüfungen; Original-`logo.png` unverändert.
- [Live Wallpapers – Run 48123463386](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463386): Job success; lokale Szenen, Auswahl/Persistenz, transparentes 3D-Canvas, Reduced-Motion und importierte persönliche Hintergründe geprüft.
- [Welcome Experience – Run 48123463409](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463409): Job success; Welcome-/Identity-Vertrag bestanden.
- [Update Center Version Contract – Run 48123463595](https://github.com/haldoaios-Official/HalDo/actions/runs/48123463595): Job success; BUILD 166.0.0 ↔ Master Build v166 konsistent.

### Grenzen bleiben ausdrücklich offen

- Der Anatomy-Pages-Smoke-Test im A–Z-PR-Lauf wurde übersprungen, weil diese Workflow-Stufe nur für Pushes auf `main` ausgeführt wird. Die neue PR-Anatomie ist damit nicht live auf GitHub Pages abgenommen.
- Der Registry-/A–Z-Audit meldet weiterhin 91 sichtbare Registry-Apps ohne doppelte Platzierungen, aber 43 geplante Registry-IDs ohne Umsetzung. Die Acceptance-Matrix zählt 0 vollständig abgenommene Apps, 3 teilweise browsergeprüfte und 88 mit offener app-spezifischer Abnahme. Sichtbarkeit ist kein Funktionsnachweis.
- Die Human-Atlas-Konzepte werden quellgebunden aus den gepinnten Editionen geladen. Die vollständigen 30 Quell-Chunks sind weiterhin kein lokal eingechecktes Offline-Paket.
- Die vier geometrischen Schnittzeugen bleiben Vollmesh-Kollisionszeugen und sind keine fachlich bestätigten Gelenkflächen. Linksseitige Quellteile können gespiegelt sein; Links-/Rechtswerte sind daher keine unabhängigen anatomischen Bestätigungen.
- Keine automatische Registrierung, Koordinatenkorrektur, Spiegelung oder Transformation ist freigegeben. Die 36 Landmark-Kandidaten haben weiterhin keine fachlich bestätigten Solver-Koordinaten.
- Die technischen CI-Ergebnisse ersetzen weder fachärztliche Anatomieprüfung noch klinische Validierung oder eine vollständige App-Produktabnahme.

**Aktualisierter Freigabestatus:** Alle zehn automatisierten CI-Läufe auf dem funktionalen Code-Stand `5df7c389516685819381c7b08adcaf48074c3a85` sind erfolgreich. Die nachfolgenden Branch-Commits enthalten ausschließlich Dokumentationskorrekturen in dieser Evidenzdatei und ändern keinen Anwendungscode; dafür wurden durch die Workflow-Pfadfilter keine neuen Läufe gestartet. PR #99 bleibt Draft und nicht gemergt; `main` bleibt auf `68b52bf6d28190fb8d7da317d83b81019a4c9315`. Keine Pages-Veröffentlichung dieses PR-Heads und keine anatomische Fachfreigabe behauptet.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Verifizierte Quellen-Detailanzeige der Grenzkomponenten – 08.12.2026

**Geprüfter PR-Code-Stand:** `00d9e7ab300a2d12dac6eaacb21c21985b0c437f`  
**PR:** [#99](https://github.com/haldoaios-Official/HalDo/pull/99), offen, Draft, nicht gemergt.  
**Basis / main:** `68b52bf6d28190fb8d7da317d83b81019a4c9315`; main wurde durch diese Folgeänderungen nicht verändert.

### Implementierung

Der zusammengesetzte 3D-Skelettviewer zeigt bei explizit aktiviertem Grenzkomponenten-Overlay nun ein Diagnosefenster im 3D-Feld. Für jede aktuell sichtbare, zuvor quell- und laufzeitgeprüfte Komponente werden angezeigt:

- Quell-Asset-ID und GLB-Node-, Mesh- und Primitive-Indizes
- Fokus-Dreieck und Fokus-Kante sowie die technische Klassifikation
- Anzahl POSITION-Indizes, Grenzkanten und inzidente Dreiecke
- die konkreten inzidenten Dreieck-Indizes
- jeder Quell-POSITION-Index mit seiner dokumentierten Quellkoordinate in Metern

Die Einträge werden anhand der tatsächlich sichtbaren Overlay-Komponenten gefiltert. Regionsfilter, Knochen-Isolation, Deaktivierung des Overlays und Wechsel in den separaten Schädel-Quellraum können daher keine ausgeblendeten Grenzkomponenten als sichtbar ausweisen. Das Fenster wird anfangs und bei null sichtbaren Komponenten verborgen. Datensätze werden über DOM-Textknoten ausgegeben, nicht als HTML-Markup interpretiert.

Die sichtbare Kennzeichnung stellt ausdrücklich klar: Es handelt sich um **unklassifizierte Quell-Mesh-Grenzen**, nicht um bestätigte Gelenkflächen, Knorpelgrenzen, fachärztliche Landmarken oder klinische Kontaktflächen.

### Browserregression

Die Datei `scripts/test-anatomy-skeleton-browser.mjs` prüft die Diagnoseanzeige innerhalb des Skelett-Browserlaufs. Die Assertions umfassen:

- anfangs verborgenes Diagnosefenster
- Anzeige aller vier Komponenten und der konkreten Asset-/Node-/Mesh-/Primitive-Identitäten
- Fokus-Dreieck/-Kante, inzidente Dreieck-Indizes und konkrete POSITION-Indizes samt Quellkoordinaten
- Regionsfilter: vier → zwei → null sichtbare Komponenten; nur die sichtbaren Komponenten bleiben im Diagnosefenster
- Isolation von `left_tibia`: genau ein passender Diagnoseeintrag
- erneutes Ausblenden nach Deaktivierung des Overlays

**A–Z Inventory Audit – Run 48175541020:** Job success. Schritt 22 (3D Anatomy Chromium und GLB Integration) erfolgreich; Schritt 23 (zusammengesetzter 179-Teil-Skelettviewer) erfolgreich. Der Job-Log meldet:  
`PASS Runtime boundary topology: 4/4 source components independently matched runtime GLB indices; 13 tampered records rejected fail-closed.`  
`HalDo assembled skeleton browser: all checks passed (179/179 GLBs).`  
Keine ungefangenen Browserfehler. Der Job lief auf dem PR-Merge-Ref `6508c7d71dd27f0ad7bb0c7da69d56e48592348e`, der den oben genannten PR-Head in die unveränderte main-Basis integrierte.

**Human-Atlas Source Manifest – Run 48175540864:** Job success; vollständiger SHA-256-/Geometrie-/Roh-Gzip-Audit und Chromium-Viewerintegration erfolgreich. Browser: 27/27 Checks. Quell-Decode: 3.454 Meshes, 3.202.918 Vertices und 5.053.756 Dreiecke. Diese Kennzahlen sind technische Quell- und Integritätsnachweise, keine klinische oder anatomische Fachabnahme.

**Alle zehn GitHub-Actions-Läufe auf PR-Head `00d9e7ab300a2d12dac6eaacb21c21985b0c437f` erfolgreich (10/10, 0 fehlgeschlagen):**

- A–Z Inventory Audit: [48175541020](https://github.com/haldoaios-Official/HalDo/actions/runs/48175541020)
- Human-Atlas Source Manifest: [48175540864](https://github.com/haldoaios-Official/HalDo/actions/runs/48175540864)
- Arztbuch Encrypted Vault: [48175540951](https://github.com/haldoaios-Official/HalDo/actions/runs/48175540951)
- Media Studios: [48175540927](https://github.com/haldoaios-Official/HalDo/actions/runs/48175540927)
- Router AI Pro: [48175540924](https://github.com/haldoaios-Official/HalDo/actions/runs/48175540924)
- Active Storage Callers: [48175541082](https://github.com/haldoaios-Official/HalDo/actions/runs/48175541082)
- Living Personal Photo Avatar: [48175541007](https://github.com/haldoaios-Official/HalDo/actions/runs/48175541007)
- Live Wallpapers: [48175541000](https://github.com/haldoaios-Official/HalDo/actions/runs/48175541000)
- Welcome Experience: [48175540954](https://github.com/haldoaios-Official/HalDo/actions/runs/48175540954)
- Update Center Version Contract: [48175540711](https://github.com/haldoaios-Official/HalDo/actions/runs/48175540711)

### Weiterhin offene Grenzen

- Der Pages-Live-Smoke-Test ist im A–Z-PR-Lauf Schritt 29 übersprungen worden. Das ist kein Live-Deployment- oder Pages-Abnahmenachweis für diesen PR.
- Die 179 lokalen GLBs bilden eine zusammengesetzte Knochenreferenz, keine vollständige Haut-, Muskel-, Organ-, Gefäß-, Nerven- und Weichteilanatomie.
- Alle 36 regionalen Landmark-Kandidaten bleiben koordinatenleer und Solver-blockiert. Keine Registrierung, Spiegelkorrektur, Transformation oder Quellgeometrieänderung ist freigegeben.
- Die vier Grenzkomponenten sind topologische Mesh-Grenzen. Die bestandenen Laufzeit- und UI-Tests bestätigen ihre Herkunft, Indexzuordnung, Koordinaten und Anzeigeverhalten, nicht ihre medizinische Bedeutung.
- Die 30 vollständigen Human-Atlas-Quell-Chunks bleiben ein gepinntes Laufzeit-Quellpaket und sind weiterhin kein lokal eingechecktes Offline-Paket.
- Keine fachärztliche Anatomieprüfung, klinische Validierung oder vollständige Produktabnahme wird behauptet.

**Freigabestatus:** Der Quellen-Detailfenster-Code und seine Browserregression bestehen in CI auf PR-Head `00d9e7ab300a2d12dac6eaacb21c21985b0c437f`. PR #99 bleibt Draft und nicht gemergt. Die Live-Veröffentlichung und anatomische Fachabnahme bleiben offen.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Nachgewiesene vollständige Quellen-Detail-Assertions – 08.12.2026

**Geprüfter Anwendungscode und Browser-Test:** PR-Head `09e471ef0081104187507f3f0d36a684d7cf60e4`  
**A–Z-Workflow:** [Run 48179128003](https://github.com/haldoaios-Official/HalDo/actions/runs/48179128003), Job `147877030335`.  
**Human-Atlas-Workflow:** [Run 48179128065](https://github.com/haldoaios-Official/HalDo/actions/runs/48179128065), Job `147877030982`.

Der Skelett-Browser-Test enthält nach der Quellen-Detailfenster-Erweiterung zusätzliche Mengen- und Filterassertions. Der A–Z-Job-Schritt 22 **„Run 3D Anatomy Chromium and GLB integration test“** sowie Schritt 23 **„Run assembled 179-part skeleton Chromium test“** wurden auf diesem Head als erfolgreich gemeldet. Die erfolgreiche Ausführung von Schritt 22 bedeutet, dass auch die nachfolgenden Assertions der Testdatei bestanden wurden:

- vier Detailkarten für die vier sichtbaren Grenzkomponenten
- exakt 123/123 angezeigte POSITION-Indizes und 123/123 zugehörige Quellkoordinaten
- vollständige inzidente Dreieck-Indizes, einschließlich des gepinnten linken Tibia-Indexsatzes
- nach Ausblenden der Fußregion verbleiben genau 34 POSITION-Indizes und 34 Koordinaten der beiden tibialen Komponenten
- nach Isolation von `left_tibia` verbleiben genau 17 POSITION-Indizes und 17 Koordinaten
- „Alle zeigen“ stellt wieder exakt 123 POSITION-Indizes und Koordinaten her
- das Diagnosefenster wird beim Deaktivieren des Overlays verborgen

Der konkrete Testcode prüft zusätzlich die Quellidentität (Asset, Node, Mesh, Primitive), Fokus-Dreieck/-Kante und bekannte Koordinatenwerte aus dem SHA-gepinnten Evidenzmanifest. Der Testcode-Commit ist `09e471ef0081104187507f3f0d36a684d7cf60e4`.

Der separate Human-Atlas-Chromium-Schritt 9 ist ebenfalls erfolgreich. Die gepinnten Quellmanifeste und der vollständige Quell-Mesh-Decode waren bereits vor diesem Chromium-Schritt erfolgreich. Die Human-Atlas-Regression prüft die Adapterintegration und System-Ladepfade; sie ersetzt keine anatomische Fachprüfung.

### Stand der übrigen CI-Stufen zum Prüfzeitpunkt

Auf Head `09e471ef0081104187507f3f0d36a684d7cf60e4` waren 9/10 der zehn PR-Workflows erfolgreich, 1 Workflow noch aktiv und 0 fehlgeschlagen. Der noch aktive A–Z-Job lief in der allgemeinen AI-Memory-Regression (Schritt 26), nachdem beide Anatomie-Browser-Schritte bereits erfolgreich abgeschlossen waren. Der Pages-Live-Smoke-Test (Schritt 29) war in diesem noch nicht abgeschlossenen Job noch nicht ausgeführt. Damit ist kein Live-Deployment dieses PR-Heads bestätigt.

**PR-Status:** #99 bleibt Draft, offen und nicht gemergt. Basis/main bleibt `68b52bf6d28190fb8d7da317d83b81019a4c9315`; diese Dokumentationsaktualisierung und der PR-Code haben `main` nicht verändert.

**Interpretationsgrenzen:** 123/123 bedeutet, dass die vier dokumentierten topologischen Mesh-Grenzkomponenten im Viewer mit den verifizierten Quellindizes/-koordinaten gerendert und in der UI vollständig angezeigt werden. Das qualifiziert sie nicht als Gelenkflächen, Knorpelränder oder klinische Landmarken. Die 179 lokalen GLBs bleiben ein Knochen-Referenzmodell, nicht die vollständige Weichteilanatomie. Die 36 geplanten regionalen Landmarken bleiben koordinatenleer und Solver-blockiert. Keine Registrierung, Spiegelkorrektur, Transformation oder klinische Freigabe ist erfolgt.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Abschlussbeleg des vollständigen PR-CI-Laufs – 08.12.2026

**Ausgeführter und protokollierter Anwendungscode:** `09e471ef0081104187507f3f0d36a684d7cf60e4`  
**A–Z Inventory Audit:** [Run 48179128003](https://github.com/haldoaios-Official/HalDo/actions/runs/48179128003), Job `147877030335`.  
**Human-Atlas Source Manifest:** [Run 48179128065](https://github.com/haldoaios-Official/HalDo/actions/runs/48179128065), Job `147877030982`.

Der vollständige A–Z-Lauf ist nun abgeschlossen: **10/10 Workflows erfolgreich, 0 fehlgeschlagen**. Der Human-Atlas-Workflow ist ebenfalls erfolgreich abgeschlossen.

Der abgeschlossene A–Z-Job-Log enthält folgende konkrete PASS-Meldungen:

`PASS Runtime boundary topology: 4/4 source components independently matched runtime GLB indices; 13 tampered records rejected fail-closed.`

`PASS Boundary source diagnostics: 4/4 components, 123/123 POSITION indices and coordinates, full incident-triangle lists, region filtering, isolation, show-all and hide lifecycle.`

`HalDo assembled skeleton browser: all checks passed (179/179 GLBs).`

`HalDo 3D Anatomy browser: 27/27 checks passed.`

Damit sind die vier Quell-Grenzkomponenten gegen die Laufzeit-GLB-Indizes validiert; 13 manipulierte Topologie-Datensätze werden abgewiesen. Das Diagnosefenster besteht die Mengenprüfungen für alle 123 POSITION-Indizes und 123 Quellkoordinaten sowie die Regions-, Isolations-, Show-all- und Hide-Abläufe. Der separate 179-Teil-Skelettbrowser besteht ebenfalls. Im Anatomy-Browser wurden keine ungefangenen Browserfehler gemeldet.

**Pages-Status:** A–Z-Schritt 29 `Smoke-test deployed HalDo Anatomy on GitHub Pages` wurde übersprungen. Der PR wurde nicht auf `main` veröffentlicht; diese CI-Ausführung ist kein Live-Smoke-Test und kein Deployment-Beleg.

**PR- und Branchstatus:** PR #99 bleibt Draft, offen und nicht gemergt. Die geprüften Anwendungscode- und Testdateien sind auf PR-Head `09e471ef0081104187507f3f0d36a684d7cf60e4`; nachfolgende Branch-Commits in dieser Evidenzdatei sind ausschließlich Dokumentationsaktualisierungen. `main` bleibt auf `68b52bf6d28190fb8d7da317d83b81019a4c9315`.

**Weiterhin keine fachliche Freigabe:** Die 123 POSITION-Punkte und 123 Koordinaten belegen ausschließlich technische Quellindizes, Koordinatenübereinstimmung und UI-Anzeige der vier topologischen Mesh-Grenzkomponenten. Sie bestätigen keine Gelenkflächen, Knorpelgrenzen, Anatomie-Landmarken oder klinische Passung. Die 179 lokalen GLBs bilden eine Knochenreferenz, nicht eine vollständige Anatomie einschließlich Haut, Muskeln, Organen, Blutgefäßen, Nerven und Weichteilen. Die 36 geplanten regionalen Landmarken bleiben koordinatenleer und Solver-blockiert. Keine Registrierung, Spiegelkorrektur, Transformation oder medizinische Validierung ist freigegeben.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Regionaler Beobachtungs-JSON-Import: Roundtrip- und Manipulationsprüfung – 09.12.2026

**Geprüfter PR-Test-Head:** `28be6d326141de0cf9486ba2acb48c0898e11dff`  
**PR:** [#99](https://github.com/haldoaios-Official/HalDo/pull/99), offen, Draft, nicht gemergt.  
**Basis/main:** `68b52bf6d28190fb8d7da317d83b81019a4c9315`; `main` wurde nicht verändert.

### Implementierte Funktion

Die regionale Anatomie-Beobachtung kann nun als JSON exportiert und wieder importiert werden. Der Import ist bewusst an den gerade geladenen Plan, den Katalog und die tatsächlichen Laufzeit-Meshes gebunden.

- Schema-Version 3 und Dokumenttyp werden geprüft.
- Der importierte Snapshot muss zum aktuellen Plan passen: Main-Commit, Katalogpfad/-SHA, Profil, Quellrahmen und glTF-Einheitenbeleg.
- Alle 20 Assets werden gegen Pfad, Bytezahl, Git-Blob-SHA und Koordinatenrahmen des aktuellen Plans geprüft.
- Alle drei Regionen und 36 Kandidaten müssen in Identität, Definition und Reihenfolge vollständig vorhanden sein. Kandidatenkoordinaten, Messmethode und Mesh-Evidenz müssen weiterhin `null` sein; Reviewer-Status bleibt `pending_expert_confirmation`.
- Plan- und Dokument-Sicherheitsregeln müssen ausdrücklich verbieten, dass Roh-Oberflächenhits zu Landmark-Zentren oder Solver-Koordinaten werden, und die Anwendungsfreigabe muss `false` bleiben.
- Jeder Rohpunkt braucht eine eigene gültige Dreiecks-Provenienz: Quell-Node-Pfad, Face-Index, drei POSITION-Indizes und Quellrahmen-Vertices, baryzentrische Gewichte, Rückrechnung und dokumentierte Restabweichung.
- Die gespeicherten Dreiecksindizes werden mit dem aktuellen geladenen GLB-Mesh verglichen. Auch die gespeicherten Vertex-Koordinaten werden nach den aktuellen Mesh-/Node-Transforms erneut aus der tatsächlichen Laufzeitgeometrie berechnet.
- Importdateien über 10 MB und Importe während einer aktiven Aufnahme werden abgewiesen.
- Der Import ersetzt den bisherigen Beobachtungszustand erst, nachdem sämtliche Struktur-, Herkunfts-, Dreiecks- und Geometrieprüfungen erfolgreich abgeschlossen wurden. Ein fehlgeschlagener Import lässt vorhandene Beobachtungen unverändert.

### Browserregression und konkrete Manipulationsfälle

Die Browserregression `scripts/test-anatomy-skeleton-browser.mjs` führt zunächst zwei tatsächliche Patch-Oberflächenklicks auf dem isolierten `left_coxal`-Mesh aus und exportiert beide Rohbeobachtungen. Danach prüft sie:

1. Ein absichtlich veränderter POSITION-Index im exportierten Dreieckszeugen wird gegen das aktuell geladene GLB abgewiesen.
2. Ein manipulierter Plan, der `applicationAllowed: true` behauptet, wird abgewiesen.
3. Manipulierte, intern konsistent rekonstruierte Quell-Vertex-Koordinaten werden trotzdem abgewiesen, sobald sie nicht mit den aktuellen geladenen GLB-Vertices übereinstimmen.
4. Bei jedem abgelehnten Import bleiben die zuvor erfassten zwei Patch-Rohpunkte erhalten.
5. Der unveränderte Export lässt sich anschließend erneut importieren; beide Rohpunkte und ihre Dreieckszeugen werden wiederhergestellt.
6. Der Status weist ausdrücklich aus, dass keine Solver-Koordinaten und keine Registrierung verändert wurden.

Der erfolgreiche A–Z-Browserlauf enthält die Meldung:

`PASS Regional observation JSON re-import verifies the current GLB triangle indices and source-frame vertices; tampered imports are rejected without overwriting prior observations.`

Zusätzlich meldet derselbe Job:
- `HalDo 3D Anatomy browser: 27/27 checks passed.`
- `HalDo assembled skeleton browser: all checks passed (179/179 GLBs).`
- Keine ungefangenen Browser-Seitenfehler.

### Zugehörige Code-/Test-Commits

- `af71cb3e174501ab82c4ddc0b5eece415c7eb8ae` – initiale JSON-Importvalidierung mit Prüfung der tatsächlichen Laufzeit-Mesh-Dreiecke.
- `7efc18e46c194b2d706ff6073767b2cf3470d5a4` – zusätzliche explizite Prüfung der Sicherheitsregeln im importierten Plan.
- `ef9c09a05156f6870ae89473378d99874275ab59` – Browserregression für gültigen Roundtrip sowie manipulierte Dreiecksindizes und Planfreigaben.
- `28be6d326141de0cf9486ba2acb48c0898e11dff` – zusätzliche Regression gegen veränderte, intern konsistente, aber nicht mit dem aktuellen GLB übereinstimmende Quellvertex-Koordinaten.

### CI-Abnahme dieses PR-Test-Heads

Alle zehn zu `28be6d326141de0cf9486ba2acb48c0898e11dff` gehörenden GitHub-Actions-Läufe sind erfolgreich abgeschlossen: **10/10 success, 0 failed, 0 active**.

- [A–Z Inventory Audit – Run 48184776955](https://github.com/haldoaios-Official/HalDo/actions/runs/48184776955), Job `147896799048`: Anatomy-Syntax, GLB-Katalog, 179 lokale GLBs, Registrierungsschutz und beide Anatomy-Browserprüfungen erfolgreich.
- [Human-Atlas Source Manifest – Run 48184777113](https://github.com/haldoaios-Official/HalDo/actions/runs/48184777113), Job `147896800134`: beide gepinnten Manifeste, Dekodierung und Integritätsprüfung von 3.454 Meshes sowie Chromium-Viewerintegration erfolgreich.
- Die weiteren acht Workflows (Arztbuch-Tresor, Media Studios, Router AI, Storage Caller, Foto-Avatar, Live Wallpapers, Welcome Experience und Update Center) wurden ebenfalls mit `success` abgeschlossen.

**Pages-Grenze:** Der A–Z-Schritt 29 `Smoke-test deployed HalDo Anatomy on GitHub Pages` wurde übersprungen. Diese Ergebnisse belegen den PR-Teststand und keine Veröffentlichung dieses PR-Heads auf GitHub Pages.

### Unveränderte fachliche Grenzen

Der JSON-Roundtrip beweist Datenformat, Laufzeit-Quellzuordnung, Dreiecks-/Vertex-Übereinstimmung und fail-closed Importverhalten. Er beweist **keine** anatomische Landmark-Bedeutung. Jeder Patchpunkt bleibt ein roher Mesh-Oberflächenhit, kein Zentrum, kein Flächenschwerpunkt und keine Gelenkflächenbestätigung. Alle 36 Kandidaten bleiben solver-blockiert; keine automatische Registrierung, Spiegelung, Skalierung oder Transformation wurde erzeugt oder angewendet. Die 179 lokalen GLBs bleiben eine partielle Knochenreferenz, keine vollständige Weichteilanatomie. Fachanatomische und klinische Validierung bleiben offen.

**Freigabestatus:** Technische CI für den dokumentierten PR-Test-Head erfolgreich. PR #99 bleibt Draft und nicht gemergt; `main` bleibt auf `68b52bf6d28190fb8d7da317d83b81019a4c9315`. Keine Pages-Live-Freigabe und keine medizinische Fachfreigabe behauptet.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Folgeprüfung: Regionalimport-Provenienz und Human-Atlas-Chromium – 09.12.2026

**Geprüfter PR-Head:** `0c27982f39257d46f3b390cedfc93bb6c1d6fb2e`  
**PR:** [#99](https://github.com/haldoaios-Official/HalDo/pull/99), offen, Draft, nicht gemergt.  
**Basis/main:** `68b52bf6d28190fb8d7da317d83b81019a4c9315`; `main` blieb unverändert.

### Ergebnis aller PR-Workflows

Alle zehn GitHub-Actions-Läufe auf diesem Head sind abgeschlossen: **10/10 success, 0 failed, 0 active**.

- [A–Z App Inventory Audit – Run 48186937884](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937884), Job `147904366672`: alle verpflichtenden Schritte erfolgreich. Der separate GitHub-Pages-Anatomie-Smoke-Test in Schritt 29 wurde übersprungen (PR-Bedingung).
- [Human-Atlas Source Manifest – Run 48186937901](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937901), Job `147904366660`: Manifest-, SHA-256-, Roh-/gzip-, Mesh-Dekodierungs- und Chromium-Schritte erfolgreich.
- [Arztbuch Encrypted Vault – Run 48186937890](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937890): success.
- [Media Studios – Run 48186937888](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937888): success.
- [Router AI Pro – Run 48186938041](https://github.com/haldoaios-Official/HalDo/actions/runs/48186938041): success.
- [Active Storage Callers – Run 48186937990](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937990): success.
- [Living Personal Photo Avatar – Run 48186937895](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937895): success.
- [Live Wallpapers – Run 48186937988](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937988): success.
- [Welcome Experience – Run 48186937921](https://github.com/haldoaios-Official/HalDo/actions/runs/48186937921): success.
- [Update Center Version Contract – Run 48186938107](https://github.com/haldoaios-Official/HalDo/actions/runs/48186938107): success.

### Konkrete Anatomy-Browsernachweise

Der A–Z-Job meldet:

- `HalDo 3D Anatomy browser: 27/27 checks passed.`
- `PASS Regional observation JSON re-import verifies the current GLB triangle indices and source-frame vertices; tampered imports are rejected without overwriting prior observations.`
- `PASS Regional observation import rejects forged GLB blob SHAs and non-existent GLB node paths while preserving the previous observation state.`
- `PASS No uncaught browser page errors.`
- `HalDo assembled skeleton browser: all checks passed (179/179 GLBs).`

Die neuen Negativfälle weisen eine manipulierte, nicht zum gepinnten Plan passende Git-Blob-SHA sowie einen erfundenen GLB-Node-Pfad ab. Nach jedem abgelehnten Import bleiben die vorherigen zwei Beobachtungspunkte erhalten. Der unveränderte Export lässt sich weiterhin erfolgreich erneut importieren. Die eigentliche Laufzeit vergleicht die importierten Asset-SHA-Angaben mit dem aktuellen SHA-gepinnten Plan und prüft Node-/Face-/POSITION-Zuordnung und Koordinaten gegen die aktuell geladene Mesh-Geometrie. Der Browserimport berechnet dabei nicht selbst einen neuen Git-Blob-SHA aus den GLB-Bytes; die Quell-Datei-Pfade, Größen und Git-Blob-SHAs werden separat im CI-Katalogaudit geprüft.

Der Human-Atlas-Job bestätigt:

- Männliches Manifest: 2.234 Teile, 3.432 Konzepte, 15 Chunks, 2.288.268 Dreiecke.
- Weibliches Referenzmanifest: 1.220 Teile, 1.439 Konzepte, 15 Chunks, 2.765.488 Dreiecke.
- Vollständige Quellmesh-Dekodierung: 3.454 Teile, 3.202.918 Vertices, 5.053.756 Dreiecke.
- 30 Roh-Chunks (118.300.992 Bytes) und 30 gzip-Chunks (70.039.911 Bytes); jeder gzip-Chunk expandiert bytegenau zum Roh-Chunk.
- Geometriegrenzen und SHA-256-Integritätsaudit erfolgreich.
- Human-Atlas-/Anatomie-Chromium: 27/27 Checks bestanden; keine ungefangenen Browserfehler.

### Freigabegrenzen

Der PR-Pages-Smoke-Test wurde in Schritt 29 übersprungen. Dieser CI-Lauf beweist deshalb keine Veröffentlichung des PR-Heads auf GitHub Pages. Die 179 lokalen GLBs bleiben ein Knochen-Referenzskelett und sind keine vollständige Haut-, Muskel-, Organ-, Gefäß-, Nerven- oder Weichteilanatomie. Die 36 regionalen Landmark-Kandidaten bleiben koordinatenleer und solver-blockiert. Die vier Quellgrenzen sind unklassifizierte Mesh-Topologie und keine bestätigten Gelenkflächen. Keine Registrierung, Spiegelung, Korrektur oder Transformation ist freigegeben; eine fachärztliche oder klinische Validierung ist nicht erfolgt.

**Aktualisierter Stand:** Der funktionale Code auf PR-Head `0c27982f39257d46f3b390cedfc93bb6c1d6fb2e` besteht alle zehn CI-Workflows. PR #99 bleibt Draft, offen und nicht gemergt. `main` bleibt auf `68b52bf6d28190fb8d7da317d83b81019a4c9315`. Der Pages-Live-Nachweis und die anatomische Fachabnahme bleiben offen.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Import-Transaktionssperre: vollständiger Chromium- und CI-Nachweis – 09.12.2026

**Geprüfter funktionaler PR-Head:** `75b7294364fe61c3347ef39fcd7dd9288193ca29`  
**Runtime-Änderung:** `f8552f3effd43fa6d00cc2046297dfaf1146102a`  
**Browser-Test-Änderung:** `c7e3419db0d02282d5dbe215a546dfd31a7de5fa` plus PASS-Meldungscommit `75b7294364fe61c3347ef39fcd7dd9288193ca29`.

### Abgesicherter Ablauf

Während `file.text()` asynchron gelesen und der regionale JSON-Import vollständig validiert wird, setzt die Runtime `regionalImportInProgress`. In diesem Zeitraum werden Kandidatenwahl, Einzel- und Patch-Aufnahme, Export sowie weitere Importe blockiert. Auch die eigentlichen Aufnahmefunktionen prüfen die Sperre erneut, sodass ein künstlich ausgelöster Click auf ein deaktiviertes Steuerelement die Sperre nicht umgehen kann. Die Sperre wird nach Erfolg oder Fehler über `finally` aufgehoben.

### Konkreter Browsernachweis

[A–Z App Inventory Audit – Run 48188789432](https://github.com/haldoaios-Official/HalDo/actions/runs/48188789432), Job `147910829303`, wurde mit success abgeschlossen. Der Job-Log enthält:

- `HalDo 3D Anatomy browser: 27/27 checks passed.`
- `PASS Regional observation JSON re-import verifies the current GLB triangle indices and source-frame vertices; tampered imports are rejected without overwriting prior observations.`
- `PASS Regional observation import rejects forged GLB blob SHAs and non-existent GLB node paths while preserving the previous observation state.`
- `PASS Regional JSON import locks capture, candidate selection and parallel imports during asynchronous file decoding.`
- `PASS No uncaught browser page errors.`
- `HalDo assembled skeleton browser: all checks passed (179/179 GLBs).`

Der Lock-Regressionsfall hält das Dateilesen absichtlich an und prüft dann den sichtbaren Transaktionsstatus, deaktivierte Import-/Kandidaten-/Aufnahme-Steuerelemente, abgewiesene künstliche Aufnahme-Clicks und die Abweisung eines zweiten Dateiimports. Nach Freigabe des Datei-Lesevorgangs muss der gültige Import erfolgreich sein; die zwei zuvor erfassten Patch-Rohpunkte bleiben erhalten und die Sperre wird wieder aufgehoben.

### Vollständiger Workflowstatus dieses Heads

Alle zehn PR-Workflows auf `75b7294364fe61c3347ef39fcd7dd9288193ca29` sind abgeschlossen: **10/10 success, 0 failed, 0 active**.

- [A–Z App Inventory Audit – Run 48188789432](https://github.com/haldoaios-Official/HalDo/actions/runs/48188789432): Anatomy 27/27; Skelett 179/179; Import-Provenienz und Import-Transaktionssperre bestanden.
- [Human-Atlas Source Manifest – Run 48188789812](https://github.com/haldoaios-Official/HalDo/actions/runs/48188789812): Quellmanifest-, Integritäts- und Chromium-Viewerregression erfolgreich.
- Die übrigen acht Workflow-Läufe (Arztbuch-Tresor, Media Studios, Router AI Pro, Active Storage, Live Wallpapers, Welcome, Avatar und Update Center) ebenfalls mit success abgeschlossen.

Der GitHub-Pages-Anatomie-Smoke-Test in A–Z-Schritt 29 wurde übersprungen. Dieser CI-Nachweis bestätigt keinen neuen Live-Deploy auf GitHub Pages.

### Nachfolgender Test-Hook-Commit

Auf dem danach erstellten Commit `492986aecae8c6e00c157d5aee8d6e8740535036` wurde im Browser-Regressionsskript die Interception des Datei-Textlesens explizit auf `Blob.prototype.text` gesetzt. Die Runtime-Funktion wurde dabei nicht geändert. Die zehn Workflows dieses Folge-Commits werden erneut ausgeführt; dieser Abschnitt behauptet für diesen späteren Test-Head noch kein abgeschlossenes CI-Ergebnis.

### Freigabegrenzen und Main-Status

Die Importvalidierung belegt Datenherkunft und Übereinstimmung der importierten Dreiecks-/Vertexdaten mit den geladenen GLB-Meshes. Roh-Oberflächenhits sind weiterhin keine anatomisch bestätigten Landmark-Zentren, keine Flächenschwerpunkte und keine Gelenkflächen. Die 36 Kandidaten bleiben koordinatenleer und solver-blockiert; keine Registrierung, Spiegelung, Korrektur oder Transformation ist freigegeben.

PR #99 bleibt Draft, offen und nicht gemergt. `main` bleibt auf `68b52bf6d28190fb8d7da317d83b81019a4c9315`. Keine Pages-Veröffentlichung und keine medizinische Fachabnahme behauptet.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## Nachtrag: Kamera-Nahansicht der verifizierten Grenzmarker – 09.12.2026

**Geprüfter PR-Head:** `82c35651b7611ca996e8356119e4980e103ef79a`  
**Inventar-/Browserlauf:** [Run 48225680818](https://github.com/haldoaios-Official/HalDo/actions/runs/48225680818), Job `148036671243`  
**Screenshot-Artefakt:** [Artifact 16247163370](https://github.com/haldoaios-Official/HalDo/actions/runs/48225680818/artifacts/16247163370)

### Implementierung

Der Viewer besitzt nun die Aktion **„Randpunkte fokussieren“**. Sie nimmt ausschließlich die aktuell sichtbaren, SHA-gebundenen `THREE.Points`-Positionen der verifizierten Grenzkomponenten, transformiert sie über den jeweiligen Viewer-Weltmatrixpfad und zentriert die Kamera auf deren gemeinsame Begrenzung. „Zoom zurücksetzen“ stellt die Kameraansicht des aktuell isolierten Knochens wieder her.

Die Änderung betrifft die Kamera und die OrbitControls. Sie schreibt weder Vertexdaten noch Quellkoordinaten, GLB-Dateien oder ursprüngliche Knochen-Transformationen um. Das Overlay bleibt tiefengeprüft; es wird nicht durch den Knochen hindurch gezeichnet.

### Konkreter Chromium-Nachweis

Der Browservertrag für die isolierte linke Tibia prüft:

- genau eine sichtbare Quellkomponente mit exakt 17 geprüften POSITION-Markern;
- Kamerafokus auf genau diese 17 Marker und dieselbe Komponenten-ID;
- eine deutlich reduzierte Kameraentfernung gegenüber dem normalen Tibia-Fit;
- unverändert 17 gerenderte Marker während des Zooms;
- die explizite Rückkehr zur vorherigen isolierten Tibia-Ansicht mit einer Kameradistanz-Abweichung von höchstens 0,1 %;
- zwei getrennte PNG-Nachweise: vollständiges Tibia-Layout und vergrößerte 3D-Stage.

Der Job-Log meldet:

- `HalDo 3D Anatomy browser: 27/27 checks passed.`
- `PASS Focused tibia evidence: 17 verified boundary vertices receive a separate camera-only close-up and restore the isolated bone view without changing source geometry.`
- `HalDo assembled skeleton browser: all checks passed (179/179 GLBs).`
- `PASS No uncaught browser page errors.`

Die Nahaufnahme zeigt die 17 magentafarbenen Punkte nun einzeln entlang der distalen Randkontur; die cyanfarbene Randlinie bleibt sichtbar. Das beweist die visuelle Prüfbarkeit dieser geometrischen Quellgrenze, nicht deren anatomische Gelenkfunktion.

### Vollständiger Workflowstatus dieses Heads

Alle zehn PR-Workflows auf `82c35651b7611ca996e8356119e4980e103ef79a` sind abgeschlossen: **10/10 success, 0 failed, 0 active**. Der Human-Atlas-Manifest-/Integritätslauf sowie der A–Z-Inventarvertrag sind beide erfolgreich.

Der GitHub-Pages-Anatomie-Smoke-Test wurde als Schritt 30 übersprungen, weil er nur bei einem Push auf `main` ausgeführt wird. Dieser PR-Lauf behauptet daher keinen neuen Live-Deploy auf GitHub Pages.

### Freigabegrenzen und Main-Status

Die Randkomponenten bleiben topologische Quell-Mesh-Grenzen und sind keine bestätigten Gelenkflächen, Knorpelgrenzen oder klinischen Landmarken. Das Knochenmodell bleibt eine partielle erwachsene männliche Knochenreferenz; der Schädel-Quellraum bleibt separat und nicht registriert. Eine anatomische Gelenkpassung oder klinische Verwendung ist weiterhin nicht validiert.

PR #99 bleibt Draft, offen und nicht gemergt. `main` bleibt auf `68b52bf6d28190fb8d7da317d83b81019a4c9315`. Keine Pages-Veröffentlichung und keine medizinische Fachabnahme behauptet.


## Nachtrag: Tibia-Randkomponenten — Chromium- und Artefaktnachweis, 09.12.2026

**Geprüfter PR-Head:** `11a1f2bee9ba55a30d443e0fdf81558a22310b9c`  
**A–Z-Lauf:** [Run 48410073978](https://github.com/haldoaios-Official/HalDo/actions/runs/48410073978)  
**Job:** `148682917091` · **Ergebnis:** success  
**Artefakt:** [haldo-anatomy-boundary-visual-evidence-48410073978 · Artifact 16339801365](https://github.com/haldoaios-Official/HalDo/actions/runs/48410073978/artifacts/16339801365)

### Tatsächlich ausgeführte Prüfungen

- Schritt 22: `Run 3D Anatomy Chromium and GLB integration test` — `HalDo 3D Anatomy browser: 27/27 checks passed.`
- Schritt 23: `Run assembled 179-part skeleton Chromium test` — alle 179/179 katalogisierten GLBs geladen und im WebGL-Skelett verfügbar.
- Schritt 24: `Upload Anatomy boundary visual evidence` — erfolgreich; sieben Artefaktdateien vorhanden (fünf PNG-Aufnahmen und zwei JSON-Prüfberichte).
- Laufzeitprüfung: 4/4 hinterlegte Grenzkomponenten unabhängig gegen die geladenen GLB-Indizes geprüft; 123/123 POSITION-Punkte und 123/123 Kanten abgeglichen; 13 manipulierte Datensätze fail-closed zurückgewiesen.
- Grenzflächen-Nachbarschaft: für den ausgewählten distalen Tibia-Ring je Seite 17 Randflächen und 29 One-Ring-Dreiecke geprüft; keine degenerierten Flächen oder nicht-mannigfaltigen Kanten im ausgewerteten One-Ring.
- Bilateraler Tibia-Befund: sieben geschlossene Randkomponenten je Tibia, 160 Randkanten je Seite; die ausgewählte Komponente ist Index 4 mit 17 Kanten / 17 Vertices. Die 337 POSITION-Punkte der linken/rechten Quell-Meshes stimmen nach Spiegelung über die Viewer-Sagittalebene mit Residuum 0 überein. Das bestätigt die gespiegelt erzeugte Quellenkorrespondenz, nicht unabhängig erfasste anatomische Symmetrie.

### Korrektur der anatomischen Ortsbezeichnung

Der 17-Punkte-Ring wird in diesem PR-Head als `left-distal-tibia-fibula-region-candidate` bzw. `right-distal-tibia-fibula-region-candidate` geführt. Die isolierte Tibia-Nahaufnahme zeigt ihn am distalen Knochenende. Frühere Dokumentation/Kommunikation als **proximal** wird zurückgenommen. Die Bezeichnung beschreibt nur die Position des Randkandidaten im ausgerichteten Viewer; sie bestätigt weder eine Gelenkfläche noch eine anatomische Artikulation.

### Artefaktinhalt und Freigabegrenzen

Das ZIP enthält:
- `boundary-components-overview.png`
- `boundary-components-layout.png`
- `boundary-components-stage.png`
- `boundary-components-left-tibia-layout.png`
- `boundary-components-left-tibia-stage.png`
- `boundary-face-adjacency-audit.json`
- `bilateral-boundary-component-audit.json`

Der Pages-Live-Smoke-Test wurde in diesem PR-Lauf als PR-bedingter Push-only-Schritt übersprungen. Dieser Nachweis belegt daher keinen neuen Live-Deploy auf GitHub Pages. Der A–Z-Lauf enthält außerdem keinen separaten Lauf des neu hinzugefügten Workflows `Human-Atlas source manifest contract`; dieser wird hier nicht als ausgeführt oder bestanden behauptet.

PR #99 bleibt Draft, offen und nicht gemergt. Keine Mesh-Koordinaten, GLB-Dateien oder Quell-Transformationen wurden verändert. Die Grenzkomponenten bleiben unklassifizierte Quell-Mesh-Grenzen; eine unabhängige anatomische bzw. klinische Freigabe steht aus.

**Nächster technischer Schritt:** alle sieben Randkomponenten je Tibia vollständig mit Quellkoordinaten und Dreieckszeugen exportieren und einzeln visuell prüfen, damit die proximale Knie-Region nicht aus dem bereits belegten distalen Ring abgeleitet oder verwechselt wird.

Leitsatz: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.

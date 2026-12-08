# HalDo Anatomy – CI-Evidenz und Freigabegrenzen (2026-12-08)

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

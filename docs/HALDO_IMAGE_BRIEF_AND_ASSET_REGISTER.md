# HalDo AI OS Pro Max Professional – Bildbriefing und Asset-Register

**Stand:** 04.12.2026  
**Zweck:** Dauerhafte Bild- und Stilvorgaben für HalDo OS und alle eigenständigen A–Z-Apps.

## 1. Verbindliche Markenregeln

- Produktname: **HalDo AI OS Pro Max Professional**.
- Marken-/Entwicklerhinweis: **Halil Donma · HalDo**.
- Das vorhandene \`logo.png\` bleibt als Original unverändert. Keine neu generierte Illustration ersetzt es.
- Vier persönliche Referenzbilder sind bereits als gespeicherte Bildreferenzen für künftige HalDo-Avatar-Bearbeitungen zugeordnet. Die Bilddateien selbst wurden noch nicht als Binärdateien in das öffentliche GitHub-Repository übertragen.
- Die Freigabe zur Verwendung dieser vier Fotos als Avatar-/Bildreferenzen wurde am 03.12.2026 erteilt. Vor einem öffentlichen Upload der unveränderten Originaldateien den vorgesehenen öffentlichen Einsatz und die Ablage nochmals bewusst prüfen.
- Bearbeitete/optimierte Ableitungen bleiben getrennte Dateien; Originale werden nie überschrieben.

## 2. Bestehende Welcome-/Engel-Implementierung auf main

Die goldene Willkommensgestaltung ist nicht nur geplant, sondern hat bereits Code:
- \`index.html\` v161 enthält den universellen Welcome-Overlay-Kern mit dynamischem App-Namen, App-Beschreibung und \`logo.png\` als Porträt.
- Die Funktion \`wingSvg()\` zeichnet goldene Flügel; ein Halo und eine goldene Bühne bilden die Engel-Inszenierung.
- Das System-Welcome wird beim OS-Start einmalig angezeigt. Normale App-Starts werden auf `main` **nicht global** durch das Welcome abgefangen; ein App-Welcome ist nur über die explizite `WelcomeExperience.openApp(app, callback)`-API möglich. Direkte `H.Launch`-Aufrufe starten die App regulär, ohne ein zweites Vollbild-Welcome.
- \`js/haldo-welcome-motion.js\` v163 ergänzt eine goldene Sonne, Lichtkranz, Partikel und animierte Flügel.
- \`js/haldo-angel-emblem.js\` v164 ergänzt einen goldenen Lichtring/Aura um das originale \`logo.png\`.

Die vorhandene Implementierung ist eine animierte SVG-/CSS-Engelgestaltung mit dem originalen Porträt. Sie ist noch kein fotorealistisches, geriggtes 3D-Ganzkörper-Engelmodell oder eine Gesichtssynthese aus allen vier gespeicherten Referenzansichten.

Die gemeinsame Living Identity/Identity Bridge ist in der Shell geladen; echte 3D-Lippenbewegung, Motion Capture, persönliche TTS-Stimme und alle Sprachprofile sind nicht als vollständig implementiert nachgewiesen.

## 3. Persönliche Referenzbilder – erste Serie (Dezember 2026)

| Geplanter Dateiname | Motiv / Ansicht | Status |
|---|---|---|
| \`IMG-001-HalDo-Original-Portrait.jpeg\` | Frontalportrait, dunkler gemusterter Pullover | Gespeicherte Referenz; öffentliche Repository-Dateiübertragung offen |
| \`IMG-002-HalDo-Original-Seitenprofil.jpeg\` | Seitenprofil, heller Hoodie | Gespeicherte Referenz; öffentliche Repository-Dateiübertragung offen |
| \`IMG-003-HalDo-Original-Selfie.jpeg\` | Frontal-Selfie, heller gestreifter Hoodie | Gespeicherte Referenz; öffentliche Repository-Dateiübertragung offen |
| \`IMG-004-HalDo-Original-Dreiviertelprofil.jpeg\` | Dreiviertelprofil, dunkler gemusterter Pullover | Gespeicherte Referenz; öffentliche Repository-Dateiübertragung offen |

Vorgesehener Pfad für spätere Originaldateien: \`assets/avatars/originals/\`. Die vorhandenen gespeicherten Referenzen sind nicht gleichbedeutend mit vier tatsächlich im GitHub-Dateibaum vorhandenen JPEG-Dateien.

## 4. Geplante Bildfamilien

| ID | Bildfamilie | Verwendung | Status |
|---|---|---|---|
| IMG-001 | HalDo Originalportrait | Referenz, Originalidentität | Referenz gespeichert; Binärdatei nicht auf main |
| IMG-002 | Goldener Engel / kosmischer Empfang | OS-Willkommen und App-Begrüßungen | SVG-/CSS-Engel bereits vorhanden; realistische persönliche Ableitung offen |
| IMG-003 | Menschliche 2D-/3D-Avatar-Variante | Profil, Lernbegleiter, persönliche Präsenz | Geplant |
| IMG-004 | Android-/Roboter-Variante | Cyborg-System und technische Apps | Geplant |
| IMG-005 | Cyborg-Variante | HalDo AI-/Cyborg-Präsenz | Visueller Basiszustand vorhanden; 3D-Performer offen |
| IMG-006 | Musikstudio-Performer | Sänger/Produzent/Band | Geplant |
| IMG-007 | Videostudio-Performer | Darsteller/Moderator/Regie | Geplant |
| IMG-008 | Anatomie-HalDo-Human | männlicher anatomischer Lernbegleiter | Geplant; persönliche Gesichtsschicht von medizinischem Modell getrennt halten |
| IMG-009 | App-spezifische Welcome-Bilder | individuelle App-Starts | geplant; vorhandener v161-Welcome nutzt bereits eine dynamische App-Begrüßung |

## 5. Persönlicher Avatar und anatomische Grenze

Für die gewünschte männliche HalDo-3D-Human-Figur kann eine persönliche Gesichtsdarstellung aus den freigegebenen Porträtreferenzen erstellt und als eigenständige Avatar-Schicht auf ein anatomisch geprüftes Erwachsenen-Männermodell gesetzt werden. Das erzeugt eine persönliche Lernbegleiter-Figur. Ein einzelnes Porträtfoto ist kein medizinischer 3D-Körperscan und darf nicht zur Behauptung individueller Schädel-, Muskel-, Organ- oder Körperanatomie verwendet werden.

## 6. Gemeinsame App-Verwendung

Der gemeinsame HalDo-Personenkatalog soll konsistente Identitäten für die Apps bereitstellen, aber jede App bekommt eine rollenbezogene Bildvariante:
- OS/Jarvis: goldener Engel-/Cyborg-Empfang;
- Arztbuch/Anatomie: sachlicher menschlicher Lernbegleiter;
- Musikstudio: Produzent/Sänger/Instrumentalist;
- Videostudio: Darsteller/Moderator;
- Router/K.I.T.T./Kamera: technischer HalDo-Cyborg/Assistent.

Avatar-Assets und anatomische Meshes bleiben getrennte Datenfamilien. Private Fotos und Voice-Referenzen dürfen nicht ohne passenden Schutz in öffentliche Frontend-Pfade gelangen.

## 7. Ablagekonzept

- \`assets/avatars/originals/\` – unveränderte, freigegebene Originalreferenzen
- \`assets/avatars/portraits/\` – abgeleitete 2D-Porträtvarianten
- \`assets/avatars/angel/\` – Engel-/Empfangsvarianten
- \`assets/avatars/android/\` – Android-/Roboter-Varianten
- \`assets/avatars/cyborg/\` – Cyborg-Varianten
- \`assets/avatars/performers/\` – Performer für Musik und Video
- \`assets/images/studios/music/\` – Musikstudio-Szenen
- \`assets/images/studios/video/\` – Videostudio-Szenen

Nur mit tatsächlichen Dateien und nachvollziehbarer Quelle anlegen/als integriert markieren.

## 8. Qualitätscheck

Vor Einbindung:
1. Nutzerfreigabe und Nutzungsrechte dokumentieren.
2. Originaldatei unverändert sichern.
3. Dateiformat, Abmessungen, Dateigröße und Transparenz prüfen.
4. Gesichtskonsistenz gegen die Referenzbilder prüfen.
5. Mobile-/Desktop-Crop, Kontrast, Ladezeit und Fallback testen.
6. App-Zuordnung und barrierefreien Alt-Text dokumentieren.
7. Reduced Motion und Animation-Cleanup prüfen.
8. Status auf **integriert** erst nach tatsächlichem GitHub-Dateinachweis und Haupt-Shell-Test setzen.

**Statussprache:** geplant · Referenz gespeichert · Datei fehlt · freigegeben · integriert · geprüft. Ein dokumentiertes Motiv ist kein bereits vorhandenes Bildasset.


## 9. Nachtrag 04.12.2026 – persönliche Fotoquellen und Clone-/Avatar-Verwendung

Die vier gespeicherten persönlichen Referenzansichten bleiben als Chat-/Projektbildreferenzen dokumentiert. Sie sind noch nicht als vier Original-JPEG-Dateien unter assets/avatars/originals/ nachgewiesen. Das Original logo.png bleibt unverändert.

Der Repository-Dateikatalog führt zusätzlich eine Datei haldo-face.jpg als asset-unverified. Der über GitHub gelesene Dateiinhalt beginnt mit einem HEIC/ISO-BMFF-Dateikopf statt einem üblichen JPEG-Dateikopf. Die Endung .jpg ist daher nicht als verlässlicher Dateitypnachweis zu behandeln. Datei nicht als freigegebenes Welcome-/Avatarbild verwenden, bevor Format, Inhalt, Identität, Rechte und korrekte Konvertierung geprüft sind.

Die gewünschte Avatar-Familie und der sichere Migrationsplan stehen in [HALDO_CLONE_PRO_MAX_MASTERPLAN.md](./HALDO_CLONE_PRO_MAX_MASTERPLAN.md). Private Originalfotos, Stimmproben und biometrische Ableitungen werden nicht automatisch öffentlich in GitHub hochgeladen. Die persönliche männliche Anatomie-Figur bleibt eine separate Avatar-/Gesichtsschicht auf anatomisch geprüfter Geometrie, kein persönlicher Körperscan.


## 10. Neue Bildreferenzen vom Projektverantwortlichen – 04.12.2026

Zwei weitere Bilddateien wurden in der Unterhaltung bereitgestellt und visuell geprüft. Sie definieren ab jetzt die konkrete Referenz für die nächste persönliche HalDo-Bildserie:

| Referenz | Vorgesehener Dateiname | Inhalt / verbindliche Verwendung | Status |
|---|---|---|---|
| HALDO-ART-001 | `assets/images/welcome/haldo-ai-os-overview.webp` | 16:9-Gesamtmotiv: persönlicher HalDo-Cyborg/Engel im Zentrum, goldene Flügel, HalDo AI OS, Anatomie, Musik-/Videostudio, Router/K.I.T.T., Geräte- und Sprachwelt. System-Übersicht und zentraler Welcome-/Marketingbereich. | Im Chat empfangen und geprüft; Binärdatei noch nicht in `main` nachgewiesen |
| HALDO-ART-002 | `assets/images/welcome/haldo-golden-angel-cosmos.webp` | 16:9-Porträtmotiv: persönliches Gesicht, goldene Flügel und Gewand, leuchtende Sonne/Halo, Milchstraße und goldener Horizont. Hauptreferenz für persönliche Welcome-/Avatar-Varianten. | Im Chat empfangen und geprüft; Binärdatei noch nicht in `main` nachgewiesen |

### App-weite Rollenverteilung

- **HalDo AI OS / Jarvis / Clone:** HALDO-ART-002 als goldene persönliche Identitäts-/Welcome-Referenz; HALDO-ART-001 als Systemübersicht.
- **Arztbuch / 3D Anatomie:** dieselbe wiedererkennbare Person als ruhiger, sachlicher Lernbegleiter; die Anatomie-Geometrie bleibt ein separates, medizinisch geprüftes Modell.
- **Musikstudio:** persönliche Sänger-/Produzentenrolle; echte Audio-/Vocal-Spuren und Lip-Sync müssen technisch separat verbunden und getestet werden.
- **Videostudio:** persönliche Moderator-/Darstellerrolle; Szenen, Timeline und Videoexport bleiben echte Studiofunktionen.
- **Router / K.I.T.T. / Kamera / Smart Home / Cyborg Control:** persönliche technische Assistenten-/Cyborg-Rolle; keine Bilddatei darf als Nachweis realer Geräte- oder Hardwaresteuerung gelten.
- **Alle übrigen A–Z-Apps:** ein gemeinsamer Identitätskatalog mit app-spezifischem Rollentext und optionaler Avatarvariante; keine kopierten, voneinander abweichenden Avatar-Engines.

### Integrations- und Datenschutzstatus

Die zwei hochgeladenen Chat-Bilder sind aktuell Referenzmaterial. Sie sind nicht automatisch öffentliche Repository-Dateien und werden in diesem Commit nicht als Binärdateien ausgegeben. Die bestehende Welcome-Experience in `index.html` bleibt die kanonische Implementierung; das Original-`logo.png` bleibt unverändert. Die Bilddateien dürfen erst als in `main` integriert gelten, wenn sie tatsächlich unter den oben genannten Pfaden liegen, Größen-/Format-/Ladeprüfungen bestehen und die echte Welcome-Experience auf Desktop und Mobilgeräten mit Fallback getestet wurde.

**Nächster technischer Integrationsschritt (Stand 22.12.2026):** Die fehlenden HALDO-ART-001/002-WebP-Dateien bleiben offen. Die vorhandene Welcome-Experience wurde nicht durch eine zweite Engine ersetzt. Normale App-Starts bleiben bewusst frei von einem globalen Welcome-Interceptor; die explizite App-Welcome-API muss pro Launcher-Route gesondert abgenommen werden. Die neue programmatische Galaxie-Ebene ist seit PR #326 auf `main`; sie ersetzt keine der beiden fehlenden Bilddateien.


## 11. Foto-Galerie und tatsächlich vorhandene Repository-Bilder (06.12.2026)

Die neue HalDo Foto-Galerie Pro verwendet das unveränderte `logo.png` als HalDo-Headerbild und verwaltet vom Nutzer selbst ausgewählte Bilddateien als lokale IndexedDB-Blobs. Es werden keine Bilder automatisch in GitHub hochgeladen.

Der aktuell geprüfte Root-Dateibaum enthält vier Bilddateien: `logo.png`, `cyborg.png`, `earth.png` und `haldo-face.jpg`. Die Endung von `haldo-face.jpg` ist weiterhin kein verlässlicher JPEG-Nachweis; der dokumentierte Dateiheader ist HEIC/ISO-BMFF-artig, daher bleibt das Asset bis zur Format-/Inhaltsprüfung gesperrt. `logo.png` bleibt das einzige hier verwendete, unverändert übernommene HalDo-Markenbild der Galerie.

Die vier persönlichen Referenzfotos sind als gespeicherte Bildreferenzen dokumentiert, aber nicht als vier JPEG-Binärdateien im öffentlichen Repo vorhanden. Auch die beiden 16:9-Welcome-Referenzen HALDO-ART-001 und HALDO-ART-002 sind bisher nur im Bildbriefing beschrieben; ihre WebP-Binärdateien sind nicht unter `assets/images/welcome/` nachgewiesen. Vorherige Foto-Uploads in HalDo Camera werden von der Galerie nur dann übernommen, wenn sie als valide lokale `data:image/*;base64`-Daten vorliegen; fremde Remote-URLs werden verworfen.

**Abgrenzung:** Die lokale Galerie ist eine echte Bildverwaltungsfunktion. Sie erzeugt nicht automatisch die geplanten persönlichen Engel-/Cyborg-/Performer-Bilder, ersetzt keine freigegebenen Referenzdateien und ist keine KI-Bildgenerierung. Diese Bildfamilien bleiben separate Assets mit eigener Quelle, Freigabe, Alt-Text und Desktop-/Mobilprüfung.


## 12. Aktualisierung nach PR #326 – 22.12.2026

- `js/haldo-welcome-motion.js` enthält jetzt zusätzlich `.h163-galaxy` / `data-h163-galaxy`: eine dekorative, CSS-basierte Spiralgalaxie-Ebene in der vorhandenen Welcome-Bühne. Sie ergänzt Sonne, Sternenfeld und Engel-Emblem; sie ist keine fotorealistische Milchstraßenaufnahme.
- Der Welcome-Build-Vertrag prüft die Existenz und DOM-Einbindung der Galaxie-Ebene sowie die Spirallicht-Darstellung.
- PR [#326](https://github.com/haldoaios-Official/HalDo/pull/326) wurde nach erfolgreichen PR-Prüfungen gemergt. Main-Commit: `0ba854b672da3346733eebb380b7913eef784851`.
- Post-Merge Welcome-Lauf [51115390198](https://github.com/haldoaios-Official/HalDo/actions/runs/51115390198), Foto-Avatar-/Voice-Hub-Lauf [51115390625](https://github.com/haldoaios-Official/HalDo/actions/runs/51115390625) und Pages-Build/Deployment [51115386603](https://github.com/haldoaios-Official/HalDo/actions/runs/51115386603) wurden alle erfolgreich abgeschlossen.
- Weiterhin offen: die tatsächlichen Binärdateien `assets/images/welcome/haldo-ai-os-overview.webp` (HALDO-ART-001) und `assets/images/welcome/haldo-golden-angel-cosmos.webp` (HALDO-ART-002), visuelle Desktop-/Mobilabnahme der gewünschten Bildkomposition und die explizite Abnahme der App-Welcome-Routen. Die Dateien werden nicht als vorhanden ausgegeben, solange sie im Git-Baum fehlen.

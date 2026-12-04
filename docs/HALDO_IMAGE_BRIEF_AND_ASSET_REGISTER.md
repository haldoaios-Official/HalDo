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
- Der Launcher-Hook \`H.Launch\` zeigt vor einem normalen App-Start die entsprechende Welcome-Begrüßung und ruft die eigentliche App erst nach dem Enter-Klick auf.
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

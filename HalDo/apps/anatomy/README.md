# HalDo 3D Anatomie Pro Max Professionell

## Laufzeit und Startwege

- `haldo-anatomy.js` stellt den bestehenden Einzelmodell-Viewer, die ausgewählten lokalen GLBs und die Human-Atlas-Systemintegration bereit.
- `skeleton-atlas.js` stellt den zusammengesetzten Skelettviewer für die 179 lokalen Knochen-GLBs bereit.
- Der kanonische OS-Launcher führt über die App-Begrüßung in `H.Anatomy3D.open3D()`; diese Route öffnet den zusammengesetzten Skelettviewer.
- Der getrennte Einzelmodell-Viewer bleibt über `H.Anatomy3D.openSingleModel('anatomy')` erreichbar. Der Arztbuch-Kompatibilitätseinstieg bleibt an diesen bestehenden Einzelmodell-Viewer gebunden; daraus folgt keine Behauptung, Arztbuch sei bereits ein vollständig eigenständiges App-Modul.
- Beide Ansichten verwenden die bestehende HalDo-Shell und Fensterverwaltung. Es gibt keinen zweiten OS-Launcher.

## In CI nachgewiesene Funktionen

### Zusammengesetzter Skelettviewer

- 179 lokale GLB-Dateien werden im sichtbaren WebGL-Skelett geladen und in neun Regionen gegliedert.
- Die Quellraum-Transformationen der Einzelknochen bleiben erhalten; kein einzelner Knochen wird für die Montage unabhängig zentriert oder skaliert.
- Suche, direkte Auswahl, Isolation, Alle-Teile-anzeigen, Regionssichtbarkeit und Kamera-Reset funktionieren im Browser.
- Der Hinweis zur begrenzten Abdeckung bleibt sichtbar: Der Datensatz ist eine partielle Knochenreferenz, kein vollständiger Körperatlas.

### Einzelmodell-Viewer und Human-Atlas

- Der Einzelmodell-Viewer lädt eines der 11 ausgewählten lokalen Wirbelsäulen-/Halswirbel-GLBs und kann zwischen lokalen Modellen wechseln.
- Der HalDo-eigene Human-Atlas-Adapter ist an diesen bestehenden Three.js-Viewer angeschlossen.
- Ein echtes C1-Mesh `FJ3176 / FMA12519` wird mit 1.114 Vertices und 1.514 Dreiecken sichtbar geladen.
- Ausgewählte Systeme werden edition-aware geladen und ihre Quellchunks werden per SHA-256 geprüft: männlich urinary (6 Strukturen), männlich skeletal (296), weiblich skeletal (65), weiblich donor-muscle (76) und weiblich borrowed (180).
- Ungültige lokale GLB-Dateien werden sichtbar abgewiesen; erneutes Laden eines gültigen GLB stellt den Viewer wieder her.

### Koordinatenvertrag des vorbereiteten C1-Pakets

- Das isolierte männliche C1-Paket enthält `coordinateFrame` (`haldo-coordinate-frame/v1`) mit der dokumentierten BodyParts3D-mm/Z-up-zu-vorbereitet-m/Y-up-Matrix.
- `transformApplied: true`: Die Konvertierung ist bereits in den Positionsdaten enthalten; der Adapter darf sie nicht erneut anwenden.
- `handedness` bleibt ausdrücklich ungeprüft. Der Status lautet `source-prepared-not-cross-registered`; es gibt keine freigegebene Matrix zum 179-GLB-Skelett.
- Adaptertests vergleichen alle 16 Matrixwerte, den Konverterausdruck und die Quellrevision exakt mit dem gepinnten BodyParts3D-4.0-Vertrag; sie lehnen auch eine formal affine, aber inhaltlich abweichende Matrix ab. Zusätzlich prüfen sie, dass die validierten Koordinatenmetadaten bis in die Three.js-Geometrie erhalten bleiben. Eine behauptete 179-GLB-Registrierung wird abgewiesen.
- Dieser maschinenlesbare Vertrag gilt für das isolierte C1-Paket. Er darf nicht als vollständiger Koordinatenvertrag aller 30 Quellchunks oder als anatomische Kreuzregistrierung ausgegeben werden.

## Verifizierte CI-Läufe auf PR #84 Head

- [Human-Atlas source manifest contract #47596183986](https://github.com/haldoaios-Official/HalDo/actions/runs/47596183986): männliches Manifest (2.234 Teile), weibliches Manifest (1.220 Teile), vollständige Dekodierung von 3.454 Mesh-Teilen (3.202.918 Vertices, 5.053.756 Dreiecke), Bounds-Prüfung aller dekodierten Teile, SHA-256-Prüfung aller 30 Raw- und 30 Gzip-Chunks sowie bytegleiche Gzip-Dekompression bestanden.
- [HalDo inventory and browser regression #47596183996](https://github.com/haldoaios-Official/HalDo/actions/runs/47596183996): Anatomie-Browser 14/14 Checks; Skelett-Browser 179/179 GLBs; Haupt-Shell, Launcher, Jarvis und AI Memory ebenfalls erfolgreich.

Die Integritäts- und Bounds-Toleranz des Binäradapters (0,0001 Quell-Einheiten) ist keine anatomische Registrierungstoleranz.

## Abdeckungsgrenzen — ausdrücklich nicht freigegeben

- Die 179 GLBs sind eine partielle erwachsene männliche Knochenreferenz in neun Regionen. Der Katalog beweist nicht, dass jeder Knochen vollständig oder fachlich korrekt artikuliert ist.
- Die ausgewählten Human-Atlas-Systeme sind keine vollständige Ganzkörperintegration. Männliche und weibliche Editionen behalten ihre jeweilige Quellenherkunft; weibliche `borrowed`- und `donor-muscle`-Gruppen bleiben getrennt.
- `pregnancy` ist auswählbar, wurde in diesem Browserlauf jedoch nicht als 3D-System geladen.
- Die vollständigen 30 Human-Atlas-Chunks sind nicht als vollständiges Offline-Assetpaket in HalDo eingecheckt. Die Systemintegration lädt ausgewählte Daten über die gepinnte Quelle; die lokale C1-Fixture ist nur ein reduzierter Testausschnitt.
- Es gibt noch keine nachgewiesene gemeinsame anatomische Registrierung zwischen dem 179-GLB-Quellkörper und den Human-Atlas-Koordinaten. Ein sichtbarer Einzelviewer oder ein erfolgreich geladener Systemsatz beweist keine Überlagerung beider Quellen.
- Vollständige Haut-, Muskel-, Organ-, Gefäß-, Nerven- und Bindegewebeschichten, unabhängige vollständige weibliche Körpermodelle sowie Kinder-, Säuglings- und Neugeborenenprofile sind nicht freigegeben.
- Mobile-/Barrierefreiheitsabnahme, vollständige Ressourcen-/Speicherprofile und fachliche Expertenprüfung sind offen. Keine diagnostische oder chirurgische Verwendung.

Die aktuelle Quellen- und Koordinatenprüfung ist dokumentiert in [HALDO_ANATOMY_COORDINATE_REGISTRATION_AUDIT_2026-12-06.md](../../docs/HALDO_ANATOMY_COORDINATE_REGISTRATION_AUDIT_2026-12-06.md). Bis Einheiten, Achsen, homologe Landmarken und eine geprüfte Transformationsmatrix belegt sind, bleiben die Quellen getrennt.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: Launcher- und Scriptvertrag.
- `scripts/test-anatomy-app-browser.mjs`: kanonischer Start, Einzelmodell-Viewer, C1, ausgewählte Human-Atlas-Systeme, GLB-Fehlerbehandlung und Wiederherstellung.
- `scripts/test-anatomy-skeleton-catalog.mjs`: Katalogpfade, Teilezahl und Profilgrenzen.
- `scripts/test-anatomy-skeleton-browser.mjs`: sichtbare WebGL-Montage von 179 GLBs und Viewer-Interaktionen.
- `scripts/test-human-atlas-adapter.mjs` und `scripts/audit-human-atlas-chunks.mjs`: Manifest-/Geometrie-Dekodierung, Roh-/Gzip-Integrität und SHA-256.

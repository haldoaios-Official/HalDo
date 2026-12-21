# HalDo 3D Anatomie Pro Max Professionell

## Aktueller Funktionsstand in main (12.12.2026)

Die Anatomy-App enthält zwei bewusst getrennte 3D-Ansichten:

- **Zusammengesetzte Knochenreferenz:** 179/179 lokale GLBs geladen, davon 178 im Körper-Referenzrahmen und ein separater, nicht registrierter Schädel-Quellraum. Einzelteile sind such-, auswähl- und isolierbar.
- **Einzelmodell-/Human-Atlas-Arbeitsplatz:** über „Einzelmodell-Viewer“ erreichbar. Der männliche Profilaufbau lädt 15/15 Quellsysteme mit 2.234 Meshes; der weibliche Basisaufbau lädt 17/17 Gruppen mit 1.212 Meshes. Zusätzliche Herkunftsgruppen bleiben getrennt. Die optionale Schwangerschaftsgruppe hat 8 Meshes und ist kein vollständiges Schwangerschafts-/Fetusmodell.
- **Quellenabdeckung:** Die neue Matrix zeigt alle 15 männlichen Systeme (2.234 Teile) und 18 weiblichen Referenz-/Herkunftsgruppen (1.220 Teile). Sie trennt `manifest-only`, `partial` und `loaded`; ein Klick lädt die gewählte Quellgruppe über den bestehenden SHA-256-geprüften 3D-Lader und aktualisiert danach den Status.
- **Arbeitsfläche:** große WebGL-Mitte, zwei einklapp-/tauschbare Seitenleisten, vier Farbpaletten (System, Pastell, Kontrast, neutral) und Anatomie-Kontext für den gemeinsamen HalDo Voice Hub.
- **Transparenz:** Im Human-Atlas-Arbeitsplatz hat jedes geladene Quellsystem einen eigenen Durchsichtigkeitsregler; ein zusätzlicher gemeinsamer Regler setzt alle geladenen Layer gleichzeitig. Die Regler reagieren während des Ziehens. Die 179-GLB-Knochenreferenz ist ein eigener Viewer und besitzt diese Human-Atlas-Layer-Regler nicht.
- **Wichtiger Einstiegshinweis:** Der normale App-Start öffnet zuerst die zusammengesetzte Knochenreferenz. Für die mehrschichtige erwachsene Ganzkörper-Referenz muss dort „Human-Atlas-Profile öffnen“ und anschließend „Erwachsener Mann“ oder „Erwachsene Frau“ gewählt werden. Das Profil lädt die vorhandenen, quellengetrennten Systeme; es ist noch kein durchgehend riggierter, biologisch animierter Mensch.
- **Kinderprofile:** Neugeborene, Baby/Säugling, Kleinkinder und Kinder sind als Lern-/Quellenstatus erreichbar. Es existieren derzeit keine freigegebenen altersgerechten pädiatrischen Ganzkörpermodelle.
- **Pädiatrische Quellenrecherche:** Die Alterskarten zeigen inzwischen altersbezogene externe Modellkandidaten: Duke XCAT, IT’IS THALIA/MARTIN/ATHENA, den Newborn-Brain-3D/dHCP-Gehirnatlas sowie die Basel TotalSegmentator CT-/MRT-Datensätze. Alle Links sind als externe, nicht geladene Quellen markiert. Die Rechte-, Datenschutz-, Alters- und Qualitätsgrenzen stehen im [Quellenregister](../../../docs/HALDO_3D_ANATOMY_PEDIATRIC_SOURCE_REGISTER.md); kein Kindermodell wird als bereits integriertes GLB ausgegeben.

**Aktueller CI-Nachweis (12.12.2026):** Der Human-Atlas-Browserlauf [48963188158](https://github.com/haldoaios-Official/HalDo/actions/runs/48963188158) bestand **33/33 Prüfschritte**. Bestätigt wurden die Quellenabdeckungsmatrix, das direkte Laden des lymphatischen Systems (3 echte Meshes), alle 15 männlichen Systeme, alle 18 weiblichen Herkunfts-/Referenzgruppen, Quellintegrität, die altersbezogenen pädiatrischen externen Quellenkarten sowie die getrennten HDBR-Fetalatlas- und NCI-PHANTOM-Referenzlinks mit sichtbaren Zugangs-/Lizenz-/Datenhinweisen. Die Schwangerschafts- und Fetus-Quellen bleiben externe Lern-/Forschungsreferenzen und werden nicht als integrierte HalDo-Modelle ausgegeben. PR #153 / [48850867652](https://github.com/haldoaios-Official/HalDo/actions/runs/48850867652) und PR #164 / [48893587654](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587654) sowie Inventar-/Skelett-Lauf [48893587693](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587693) bleiben frühere erfolgreiche Nachweise. Der vollständige Inventar- und Pages-Live-Smoke-Lauf [48969437640](https://github.com/haldoaios-Official/HalDo/actions/runs/48969437640) bestand ebenfalls; die veröffentlichte Hauptseite und der Anatomie-Einstieg wurden erfolgreich geladen.

**Wichtig:** Das ist eine partielle, quellengetrennte Anatomie-Integration und keine vollständige anatomische oder klinische Freigabe. Human-Atlas-Editionen sind nicht in den lokalen 179-GLB-Knochenrahmen kreuzregistriert. Die weibliche Referenz ist wegen borrowed-/donor-Muskel-Anteilen nicht unabhängig vollständig. Haut-/Muskel-/Gelenk-/Organabdeckung und pädiatrische Ganzkörperprofile bleiben weiter zu vervollständigen.

## Kanonische Laufzeitintegration

- `haldo-anatomy.js` bleibt der kanonische GLB-Einzelmodell-Inspektor und stellt die bestehende Arztbuch-Kompatibilität bereit.
- `skeleton-atlas.js` ergänzt den Direktstart um die zusammengesetzte 3D-Knochenreferenz; es ist kein zweiter konkurrierender App-Einstieg.
- Die Haupt-Shell `index.html` lädt beide Module jeweils genau einmal. Der Eintrag `anatomy` der App-Registry startet über `H.Anatomy3D.open3D()` die zusammengesetzte Knochenansicht.
- Der bisherige Einzelmodell-Inspektor bleibt über die Schaltfläche „Einzelmodell-Viewer“ erreichbar.
- Die vorhandenen GLBs werden am bestehenden Repository-Pfad geladen; die Quelldateien werden nicht dupliziert oder verschoben.

## Neuer nachgewiesener Funktionsumfang – Knochenreferenz

- `models/skeleton-catalog.json` katalogisiert alle **179 direkten erwachsenen männlichen GLB-Dateien** unter `models/adult_male/`.
- Die Dateien werden unter kontrollierter Parallelität geladen. Jede Datei wird in ihrer eigenen Region-Gruppe angeordnet.
- Die GLTF-Szenen- und Node-Transforms bleiben unverändert. Kein Einzelknochen wird für die Ganzkörperansicht separat zentriert oder skaliert.
- `skull.glb` ist ausdrücklich mit `coordinateFrame: local-unregistered` markiert und wird in eine separate, standardmäßig ausgeblendete Quellraum-Gruppe geladen. Es wird nicht mit dem Körper überlagert, solange keine anatomischen Landmarken und unabhängig geprüfte Registrierungs-Transformation vorliegen.
- `mandible.glb` bleibt im adult-male-Körperreferenzrahmen. Die Schädelvorschau blendet die Körpergruppen exklusiv aus, passt die Kamera nur an den lokalen Schädel an und stellt beim Verlassen die vorherige Sichtbarkeit der Körperregionen wieder her.
- Der Kamera-Fit verwendet nur den aktiven Quellraum und bildet keine gemeinsame Bounding-Box über nicht registrierte Koordinatensysteme.
- Sichtbarkeits-Layer: Unterkiefer im Körperrahmen, Wirbelsäule, Brustkorb, Schultergürtel, Arme, Hände, Becken, Beine und Füße; der separate Schädel hat einen eigenen Quellraum-Schalter.
- Suche und Auswahl nach Einzelstruktur, Hervorhebung, Isolation einer Auswahl, Wiederherstellen aller Teile, Kamera-Reset und Vollbild.
- Fehlerhafte oder nicht ladbare GLBs werden gezählt und sichtbar gemeldet. Die Ansicht wird nur als vollständig geladene **Knochenreferenz** angezeigt, wenn 179/179 Dateien erfolgreich geladen wurden.
- Der Quellenhinweis und die im GLB-Metadaten dokumentierte Lizenz CC BY-SA 4.0 werden in der App angezeigt.

## Weiterhin ausdrücklich unvollständig

Der 179-Dateien-Bestand ist eine partielle erwachsene männliche Knochenreferenz: 178 GLBs gehören zum Körperreferenzrahmen, `skull.glb` bleibt als eigener, nicht registrierter Quellraum getrennt. Es fehlen insbesondere echte Muskel-, Haut-, Organ-, Gefäß-, Nerven- und sonstige Weichteil-Meshes. Ein unabhängig validiertes vollständiges weibliches Profil sowie freigegebene Kinder-, Säuglings- und Neugeborenenprofile liegen nicht vor.

Die 178 Körperrahmen-GLBs stammen aus einem gemeinsamen Referenzkörper; linksseitige Teile wurden in den Quelldaten teilweise gespiegelt. `skull.glb` besitzt einen separaten lokalen Koordinatenrahmen und wird bis zur Landmarkenregistrierung nicht mit dem Körper überlagert. Die gemeinsame Quellraumpositionierung der Körperteile ist in `models/GLB_SOURCE_SPACE_AUDIT_2026-12-05.md` dokumentiert; Gelenkpassung, klinische Maßhaltigkeit und fachliche Vollständigkeit sind damit noch nicht zertifiziert. Die erwachsenen weiblichen GLBs unter `models/adult_male/adult_female/` bleiben ein eigener, teilweise proportional angepasster Kandidat.

Der Human-Atlas unter `HalDo/models/human-atlas/` ist nicht Bestandteil der zusammengesetzten 179-GLB-Knochenreferenz. Ein separater, HalDo-eigener Human-Atlas-Adapter ist an den bestehenden Einzelmodellviewer angeschlossen: Ausgewählte Quellsysteme und Quellkonzepte können bedarfsweise aus der fest gepinnten Upstream-Revision geladen werden. Die 30 vollständigen Roh-/Gzip-Chunks sind weiterhin nicht als lokales Offline-Paket in HalDo eingecheckt. Der 179-GLB-Knochenviewer bleibt davon getrennt und behauptet keine Human-Atlas-, Organ- oder Ganzkörper-Weichteilintegration.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: eindeutige Laufzeitmodule, Hauptshell-Scriptpfade und Launcher-Vertrag.
- `scripts/test-anatomy-model-catalog-paths.mjs`: bestehende GLB-Einzelmodell-Pfade und Profilgrenzen.
- `scripts/test-anatomy-skeleton-catalog.mjs`: 179 eindeutige lokale Dateien, Regionen, Lizenz-/Quellenfelder und Transform-Vertrag.
- `scripts/test-anatomy-app-browser.mjs`: separater Einzelmodell-Inspektor, GLB-Wechsel und Fehler-Recovery.
- `scripts/test-anatomy-skeleton-browser.mjs`: echter Start aus der sichtbaren Hauptnavigation, Laden 179/179, Auswahl, Isolation, Layer und Kamera.

**Status:** Der 179-GLB-Knochenviewer und der separate Human-Atlas-/Einzelmodell-Arbeitsplatz sind in `main` integriert. Die Knochenreferenz bleibt partiell; eine vollständige Anatomie oder klinische Freigabe ist nicht nachgewiesen.


## Schädel-Quellraum – getrennte Vorschau

Die 179 geladenen GLB-Dateien umfassen 178 Teile im Körperreferenzrahmen und eine Schädeldatei in einem separaten, nicht registrierten lokalen Quellraum. `skull.glb` bleibt standardmäßig ausgeblendet. Die Checkbox „Schädel-GLB allein anzeigen (nicht registriert)“ zeigt nur dieses Mesh; alle Körperrahmen-Layer werden währenddessen gesperrt. Es wird keine Transformationsmatrix geschätzt oder angewendet.

Die Registrierung bleibt offen, bis Foramen-magnum- und beidseitige Okzipitalkondylen-Landmarken, ihre Zielkorrespondenzen, eine unabhängig geprüfte starre Transformation und Residuen dokumentiert sind. Der Unterkiefer bleibt getrennt davon im Körperreferenzrahmen.


Der separate Schädel-Schalter befindet sich oben rechts im 3D-Feld. Er bleibt deaktiviert, bis `skull.glb` erfolgreich geladen ist, und kann dann ohne die von der globalen Sidebar überlagerte Seitenleiste bedient werden.


## Schädel-zu-C1-Landmarkenregistrierung – Rechenwerkzeug, keine Freigabe

- Eingabevorlage: `models/registration/skull-c1-landmark-annotations.template.json`. Sie enthält absichtlich keine Koordinaten und keine bestätigten Zielkorrespondenzen.
- Solver: `scripts/solve-anatomy-landmark-registration.mjs`. Er berechnet aus mindestens drei nicht kollinearen, manuell annotierten und fachlich bestätigten Punktpaaren ausschließlich einen starren Transformationskandidaten (Horn-Quaternion-Fit).
- Die Quelleinheiten müssen ausdrücklich belegt und identisch sein. Unbekannte oder unterschiedliche Einheiten, ungeprüfte Korrespondenzen, fehlende Methoden-/Evidenzangaben und kollineare Punktmengen werden abgewiesen.
- Das Ergebnis enthält Matrix, Translation, Determinante, Orthogonalitätsfehler und pro Landmarke den Residualfehler. Es wird nur auf stdout ausgegeben.
- Es gibt keine Skalierung, keine Spiegelung, keine automatische Freigabe, keine Änderung an GLBs und keine Anwendung auf den Viewer. Eine unabhängige fachliche Prüfung bleibt zwingend.

Beispiel nach manueller Befüllung einer Kopie der Vorlage:

`node scripts/solve-anatomy-landmark-registration.mjs models/registration/skull-c1-landmark-annotations.json`

Der 08.12.2026-Einheiten-Audit prüft alle 179 einzeln im Skelettkatalog geführten GLB-Dateien anhand ihrer Container-Version, `asset.version: 2.0`, Dateilänge und exakten Git-Blob-SHA. Für genau diese 179 Dateien gilt die glTF-2.0-Format-Einheit Meter (m) nach §3.4. Dieser Formatbeleg ist keine unabhängige anatomische Größenkalibrierung und bestätigt weder die ursprünglichen Achsen, Händigkeit, den Ursprung noch die Gelenkpassung. Die Schädel- und Körperquellräume bleiben getrennt. Die Vorlage ist weiterhin nicht rechenbereit, weil reale Solver-Landmarkkoordinaten, fachlich bestätigte Zielkorrespondenzen und unabhängige Reviews fehlen. Die CI-Testdaten sind rein synthetisch und belegen ausschließlich den Mathematik-/Sicherheitsvertrag, keine anatomischen Messwerte.

Der vollständige Geometrie-Audit für alle 179 katalogisierten GLBs dekodiert **180 Dreiecks-Primitives, 197.957 Vertices und 343.067 Dreiecke**. Er prüft endliche Positionswerte, gültige Indizes und die dekodierten POSITION-Grenzen gegen Accessor-Metadaten. Zusätzlich wurden 358 Nodes und 180 sichtbare Mesh-Instanzen über alle 179 Hierarchien geprüft. Dabei besitzen 76 Nodes explizite TRS-Werte; 75 linksseitige Mesh-Instanzen haben eine negative Weltmatrix-Determinante. Diese orientierungsumkehrenden Quelltransformationen bleiben erhalten; singuläre Mesh-Transformationen wurden nicht gefunden. CI-Schritt 19 in A–Z-Lauf #806 bestand; synthetische Fixtures prüfen zusätzlich Quaternionrotation, explizite 4×4-Matrizen und node-transformierte Vertex-Grenzen. Diese Prüfung bewahrt und beschreibt gespeicherte Quelltransformationen, sie korrigiert keine anatomische Position. Normale/Winding-Qualität, Topologie, Gelenkpassung und klinische Validierung sind damit nicht abgenommen.


## Live-GitHub-Pages-Abnahme

`scripts/test-anatomy-pages.mjs` prüft nach einem Main-Push separat, ob die öffentliche Pages-Seite den Anatomie-Viewer, den 179-Einträge-Katalog und die leere Landmarken-Vorlage tatsächlich ausliefert. Anschließend öffnet Chromium die echte veröffentlichte Website, startet HalDo 3D Anatomie Pro Max über den angehefteten Launcher und prüft die sichtbare, auswählbare Katalogliste sowie den standardmäßig getrennten Schädel-Quellraum. Dieser Deployment-Smoke-Test ist zusätzlich zu den lokalen Chromium-/GLB-Tests und ersetzt keine fachliche Anatomieabnahme.
## Human-Atlas-Integration – separater Quelladapter und geprüfter Umfang

- Der bestehende HalDo-Three.js-Einzelmodellviewer nutzt den Human-Atlas-Adapter; der vorhandene 179-GLB-Skelettviewer bleibt unverändert.
- Das lokale C1-Testpaket enthält genau eine BodyParts3D-Struktur (Atlas/C1, FJ3176 / FMA12519). Es ist kein Ganzkörpermodell.
- Der Adapter kann ausgewählte männliche und weibliche Quellsysteme editionsgetrennt laden. Die vollständigen Quell-Chunks werden derzeit aus der fest gepinnten Upstream-Revision geladen und anhand des lokalen SHA-256-Manifests geprüft; sie sind nicht als vollständiges Offline-Paket in HalDo gespeichert.
- Der C1-Koordinatenvertrag kennzeichnet die vorbereitete Umrechnung ausdrücklich als noch nicht mit dem 179-GLB-Skelett kreuzregistriert. Eine gemeinsame Transformationsmatrix wird nicht behauptet oder angewendet.
- scripts/test-human-atlas-adapter.mjs und scripts/audit-human-atlas-chunks.mjs prüfen Quellmanifeste, Dekodierung, Grenzen, Roh-/Gzip-Äquivalenz und Prüfsummen. Der Browser-Test prüft die Einbindung in denselben HalDo-Viewer.
- Herkunft und Lizenzangaben stehen in HalDo/apps/anatomy/models/human-atlas/ATTRIBUTION.md. Die Quellenabdeckung und ihre Grenzen sind in docs/HALDO_3D_ANATOMY_SOURCE_COVERAGE_2026-12-05.md dokumentiert.

## Quellkonzept-Ansichten für ausgewählte Organsysteme

Die Organkarten bieten für sechs Bereiche zusätzlich „3D-Quellkonzept laden“. Diese Ansicht ist kein einzelnes, künstlich zusammengefügtes Organ-Mesh: Sie lädt die im gepinnten Quellmanifest aufgeführten Mesh-Mitglieder des FMA-/HRA-Konzepts, gruppiert nach echter Quell-ID. Ein Quellkonzept kann Meshes aus mehreren Quellsystemen enthalten.

- Gehirn: weibliche HRA-Referenz, `HRA:brain` (283 Mesh-Mitglieder).
- Herz: männliche BodyParts3D-Referenz, `FMA7088` (83 Mesh-Mitglieder aus cardiac, muscular, arterial und venous).
- Lunge: `FMA7309` + `FMA7310` (rechte und linke Lunge, zusammen 280 eindeutige Meshes aus respiratory, arterial und venous).
- Leber: `FMA7197` (60 Mesh-Mitglieder aus digestive, arterial und venous).
- Niere: weibliche HRA-Referenz, `HRA:kidney` (50 Mesh-Mitglieder).
- Magen und Darm: `FMA7148`, `FMA7200` und `FMA7201` (64 eindeutige Meshes; die gemeinsame Ileocecal Junction `FJ2599` wird nur einmal dargestellt).

Der Adapter `getHumanAtlasConcept(s)` liest die exakte `concept.elements`-Mitgliedschaft aus dem gepinnten Manifest. `loadHumanAtlasConcept` lädt die benötigten Chunks jeweils nur einmal, prüft die gepinnten SHA-256-Digests und gibt alle tatsächlichen Quellsysteme zurück. Überlappende Konzeptmitgliedschaften werden anhand der originalen Part-ID dedupliziert. Fehlende Konzepte, Quellteile oder Prüfsummen führen zu einem sichtbaren Fehler statt zu einer unvollständigen Erfolgsanzeige.

**Nachweisgrenze:** Die Konzeptzahlen und Quellsystemzuordnungen sind gegen die gepinnten Originalmanifeste geprüft. Der Browser-Abnahmetest für den Herz-Verbund prüft zusätzlich 83 tatsächlich geladene Meshes, 55.930 Dreiecke, zwei SHA-256-geprüfte Chunks sowie Suche, Isolation und Wiederherstellung. Die anderen Organ-Konzepte sind in diesem Stand auf Manifestmitgliedschaft geprüft, aber nicht sämtlich als vollständiger Geometrieverbund im Browser abgenommen. Keine dieser Ansichten ist mit der lokalen 179-GLB-Knochenreferenz kreuzregistriert oder als klinisch vollständiges Organmodell freigegeben.


## Becken-Quellraumprüfung und Landmarken-Entwurf

Der bestehende Einzelmodell- und Human-Atlas-Viewer enthält zusätzlich einen getrennten Becken-Quellraummodus. Er lädt die vier originalen, Git-Blob-gepinnten Dateien left_coxal.glb, right_coxal.glb, sacrum.glb und coccyx.glb aus dem Repository-Root models/adult_male/. Die Pfade werden über einen eigenen Root-Asset-Resolver aufgelöst; der Human-Atlas verwendet weiterhin seinen getrennten Resolver für die verschachtelten HalDo/models/human-atlas/-Assets.

Die vier GLTF-Szenen werden gemeinsam in eine Identitätsgruppe eingefügt. Die lokale Position, Rotation, Skalierung und Matrix jedes Nodes werden als Diagnose-Snapshot offengelegt. Der Ansichts-Fit und die sechs +X/−X/+Y/−Y/+Z/−Z-Schaltflächen bewegen ausschließlich die Kamera. Die importierten Meshes werden weder zentriert noch einzeln skaliert oder registriert.

Das Landmarken-Werkzeug erlaubt aktuell genau einen vorläufigen Erfassungsschritt: linke ASIS. Ein Raycast muss ein tatsächliches Dreieck auf dem erwarteten Quell-Mesh treffen. Gespeichert werden unter anderem die Quellkoordinate, Mesh-Lokalposition, Dreiecksindizes, baryzentrische Gewichte sowie Kamera-/Ray-Evidenz. Ein falsches Mesh, ein fehlender Treffer oder eine degenerierte Dreieckszuordnung erzeugt keinen Punkt.

Wichtige Herkunftsgrenze: left_coxal.glb enthält laut seinen GLB-Extras eine Spiegelung vom rechten Hüftbein (Hip bone.r, Skalierung [-1, 1, 1]). Das ist kein unabhängig beobachtetes linkes Präparat. Alle übrigen ASIS-/PSIS-Punkte und die Flächenregionen bleiben bis zur jeweiligen eigenen Definition und Prüfung gesperrt.

Der JSON-Export bleibt ausdrücklich reviewStatus: unreviewed, registrationStatus: not-registered, transformComputed: false und anatomicalApproval: false. Er wird lokal als Entwurf heruntergeladen; keine Koordinaten werden automatisch in einen Registrierungsplan übernommen. Der Viewer erteilt keine anatomische, klinische oder diagnostische Freigabe.

Prüfnachweise: scripts/test-anatomy-source-space-region.mjs prüft die vier echten GLB-Binärdateien und ihre Git-Blob-SHAs, die Spiegelungsmetadaten, die Kamera-only-Funktionen und die Raycast-/Review-Sperren. Der Chromium-Test scripts/test-anatomy-app-browser.mjs lädt denselben Quellraum im bestehenden Viewer, prüft die vier Antworten, vergleicht den Node-Transform-Snapshot vor/nach den Kameraansichten und stellt sicher, dass ein Hintergrund-/Falsches-Mesh-Klick keinen Landmarken-Entwurf erzeugt.


## Single-Model-/Human-Atlas-Arbeitsplatz – in `main` integriert (PR #164; 11.12.2026)

Der getrennte Einzelmodell-/Human-Atlas-Viewer erhält denselben modernen 3D-Arbeitsplatz wie die zusammengesetzte Knochenreferenz: große mittlere WebGL-Fläche, linke Werkzeug-/Profilleiste, rechte Struktur-/Layer-/Quellenleiste, unabhängig einklappbare Leisten und Seitenwechsel. Das Layout wird vor der Viewer-Initialisierung aufgebaut, damit `ResizeObserver` die tatsächliche zentrale Canvas-Größe misst. Die neue Browserregression prüft Fenstergeometrie, Canvas, Rail-Interaktion und Farbauswahl.

Die Human-Atlas-Layer erhalten vier HalDo-Anzeigemodi (quellsystembasierte Farben, Pastell, Kontrast, neutral). Die Tönung betrifft ausschließlich die im Viewer durch HalDo erzeugten Anzeige-Materialien; sie verändert weder Upstream-Chunkdaten noch Quell-GLBs, Koordinaten, Quell-IDs oder die getrennten Herkunftsgruppen. Systeme bleiben einzeln ein-/ausblendbar und ihre Quellrahmen werden nicht miteinander registriert.

**Schwangerschaft:** Die weibliche HRA-Quelle besitzt eine optionale, separat ladbare Gruppe `pregnancy` mit acht quellgebundenen Meshes. Diese Gruppe ist kein vollständiges schwangeres Körpermodell und kein vollständiges Fetusmodell; sie wird deshalb sichtbar als begrenzte Plazenta-/Nabelschnur-Quellgruppe bezeichnet. Daneben zeigt der Arbeitsbereich den externen [HDBR-Fetalatlas](https://hdbratlas.org/fetal-stages.html) und [NCI PHANTOM](https://ncidose.github.io/manuals/phantom/) mit acht Schwangerschafts-Referenzaltern und Mutter-/Fetus-NIfTI-Labelmaps. NCI-Dateien sind nur über das zugelassene Portal und die jeweiligen STA-/Lizenzbedingungen zugänglich; es gibt noch keine importierten HalDo-GLBs. Forschungsreferenzen sind keine patientenspezifischen klinischen Modelle.

**Baby / Neugeborene / Kleinkinder:** Es gibt weiterhin kein freigegebenes pädiatrisches 3D-Profil. Der Ordner `models/adult_male/adult_female/baby.glb/` enthält 178 einzelne GLB-Dateien und **kein** Ganzkörper-GLB. Der vollständige Cross-Profile-Geometrieaudit vergleicht alle 178 Dateien mit den gleichnamigen `adult_male`-Assets: **178/178** lokale POSITION-Punktwolken und Dreiecksflächen-Signaturen stimmen bei 1e-6-m-Koordinatenquantisierung überein. Nach den gespeicherten glTF-Node-Transformationen unterscheiden sich **178/178** Welt-Geometrien. Das ist kein Alters- oder Präparatnachweis; alle Einträge bleiben `not_age_verified`. Die Neugeborenen-/Säuglingsprofile bleiben `not_provided` und fail-closed. Siehe [vollständigen Geometriebericht](../../../models/PROFILE_GEOMETRY_COMPARISON_AUDIT_2026-12-15.md) und [pädiatrisches Quellenregister](../../../docs/HALDO_3D_ANATOMY_PEDIATRIC_SOURCE_REGISTER.md).

**Integrationsstatus (12.12.2026):** Die Aktualisierung des getrennten Einzelmodell-/Human-Atlas-Viewers, die Systemfarbpaletten und der sichere Becken-Quellraummodus wurden über [PR #164](https://github.com/haldoaios-Official/HalDo/pull/164) am 11.12.2026 in `main` gemergt (Merge-Commit `d947922d8ce598fa9c08779c5b63b6287607c70d`). Die Human-Atlas-Quellmanifestprüfung und der Projektinventar-Workflow liefen für PR #164 erfolgreich ([Actions-Lauf 48893587654](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587654), [Actions-Lauf 48893587693](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587693)). Das belegt die geprüften Integrationsverträge, aber weder einen GitHub-Pages-Live-Smoke-Test noch eine vollständige anatomische oder klinische Freigabe.

**Externe Entwicklungsanatomie-Quelle geprüft (11.12.2026):** Der HDBR Atlas zeigt menschliche Embryo- und Fetalmodelle aus der Entwicklung, unter anderem Fetalmodelle von 8 bis 21 Wochen nach der Empfängnis. Die digitalen 3D-Modelle sind nicht als frei direkt einbindbares Paket gekennzeichnet: HDBR bittet um Kontakt zur Verfügbarkeit. Die veröffentlichten Nutzungsbedingungen nennen CC BY-NC-SA 4.0; kommerzielle Organisationen sollen HDBR direkt kontaktieren. Daher wird aktuell nichts heruntergeladen oder in HalDo kopiert. Ein Fetalmodell ist außerdem kein Neugeborenen-, Baby- oder Kleinkind-Ganzkörpermodell. Quellen: [HDBR 3D Fetal Models](https://hdbratlas.org/3Dmodels.html), [Downloads](https://hdbratlas.org/digital-downloads.html), [Terms of Use](https://hdbratlas.org/terms.html).

## Farbiger Einstieg und persönlicher Porträtkontext (16.12.2026)

Die Arztbuch-/Anatomie-Übersicht bezeichnet den Bereich jetzt als **Farbige Anatomie**. Die Startkarte nennt das freigegebene persönliche Porträt ausdrücklich als **2D-Bild** und die 3D-Inhalte als getrennte Körper- und Human-Atlas-Quelllayer. Die Beschriftung behauptet weder ein persönliches 3D-Gesichtsmesh noch eine bereits vollständig kreuzregistrierte Ganzkörperanatomie. Die 179 lokalen Knochen-GLBs bleiben als Knochenreferenz gekennzeichnet; Human-Atlas-Systeme werden nach Bedarf und in ihren jeweiligen Quellrahmen geladen.

Die Browserregression prüft die tatsächliche Übersichts-Karte, den 2D-Porträtkontext, den neuen Startknopf und weiterhin den Tabwechsel/Renderer-Cleanup. Die Modellabdeckung, Lizenz- und Freigabegrenzen bleiben unverändert.

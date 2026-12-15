# HalDo 3D Anatomie Pro Max Professional – vollständiger Körper- und Modell-Masterplan

**Produkt-ID:** \`anatomy\`  
**Haupt-Shell:** \`index.html\`  
**Standalone-Einstieg:** \`anatomie.html\`  
**Modellverzeichnis:** \`models/\`  
**Stand:** 12.12.2026  
**Status:** Teilintegration mit zusammengesetzter 179-GLB-Knochenreferenz und separatem Human-Atlas-Arbeitsplatz; vollständige weibliche, pädiatrische oder klinische Anatomie ist nicht nachgewiesen.

## Aktueller verifizierter main-Stand (12.12.2026)

Dieser Abschnitt ist der aktuelle Statusanker. Ältere Abschnitte darunter dokumentieren frühere Entwicklungsstände und dürfen nicht als heutiger Laufzeitstatus gelesen werden.

### Kanonische Runtime und zwei getrennte Anatomie-Ansichten

- Die Haupt-Shell lädt die kanonische Runtime aus `HalDo/apps/anatomy/haldo-anatomy.js` und den zusammengesetzten Skelett-Viewer aus `HalDo/apps/anatomy/skeleton-atlas.js`. Die Anatomy-App startet aus dem sichtbaren Launcher mit der 179-GLB-Knochenreferenz.
- Der Skelett-Viewer lädt **179/179** lokale GLBs: 178 Teile im gemeinsamen Körper-Referenzrahmen und einen separat behandelten, nicht registrierten Schädel-Quellraum. Suche, Auswahl, Isolation, Regions-Layer, Reset und Vollbild sind vorhanden. Quell-Transforms bleiben unverändert.
- Der separate Einzelmodell-/Human-Atlas-Viewer bleibt über die Schaltfläche „Einzelmodell-Viewer“ erreichbar. Er ist kein zweiter konkurrierender App-Einstieg, sondern eine zweite Datenansicht derselben Anatomy-App.
- Der alte Standalone-Einstieg `anatomie.html` ist weiterhin eine Legacy-Seite mit einem externen einzelnen `body.glb`; er ist nicht die kanonische Runtime und darf nicht als vollständiger Anatomie-Atlas beworben werden. Eine spätere Vereinheitlichung muss die bestehende Direktnutzung berücksichtigen.

### Lokale Knochenprofile: vollständiger Geometrievergleich (15.12.2026; Draft PR #238)

Der zusätzliche Cross-Profile-Audit ist Bestandteil des noch nicht gemergten Draft-PR #238. Er ist deshalb ein neuer Prüfbeleg auf dem PR-Branch, keine bereits erfolgte Main-Freigabe.

- **Weiblich benannter lokaler Knochenordner:** 179/179 Dateien wurden mit der gleichnamigen adult-male-Quelle verglichen. Lokale POSITION-Punktwolke, Dreiecksflächen-Signatur, Vertex-Anzahl und Triangle-Anzahl stimmen vollständig überein (Punktkoordinaten auf 1e-6 m quantisiert). Nach Anwendung der vollständigen glTF-Eltern-/Kindtransformationen sind 59/179 Welt-Geometrien identisch und 120/179 transformiert verschieden. Die gemessenen Unterschiede stammen aus den gespeicherten Node-Transformationen, nicht aus unabhängig modellierter lokaler Mesh-Geometrie.
- **baby.glb-Verzeichnis:** 178/178 Einzeldateien haben dieselbe lokale Vertex-Punktwolke und Dreiecksflächen-Signatur wie das gleichnamige adult-male-Asset. 0/178 Welt-Geometrien sind nach den gespeicherten Node-Transformationen identisch; 178/178 werden durch die gespeicherten Profil-/Skalierungstransformationen verändert. Das beweist kein altersgerechtes Säuglings- oder Neugeborenenmodell.
- **Profilgrenze:** Das weiblich benannte Profil bleibt partial, bones_only und not_independently_validated. Säuglings-/Neugeborenenprofile bleiben not_provided. Der separate weibliche Rig-Körper bleibt nicht zu den Einzelknochen registriert.
- **Schädelgrenze:** Der adult-male-Schädel bleibt local-unregistered. Die im weiblichen/baby Skull-GLB gespeicherten Verschiebungen sind keine akzeptierte anatomische Registrierung und dürfen nicht als Landmarken-Fit verwendet werden.
- **Nicht verwechseln:** Diese lokalen adult-male-/female-named-/baby-Verzeichnisse sind getrennte GLB-Dateifamilien. Sie sind nicht identisch mit den separaten Human-Atlas-Frauengruppen und den separat attribuierten weiblichen Spender-Muskelquellen weiter unten.
- **Normalen-/Flächenrichtungs-Diagnostik:** 539/539 Dreiecks-Primitives besitzen NORMAL-Attribute. Über 1.027.767 Dreiecke wurden 177 negative Face-Winding-/Vertex-NORMAL-Vergleiche gefunden; sie liegen in 96 GLBs mit 32 wiederkehrenden Dateinamen und treten mit jeweils 59 Fällen pro Profilfamilie identisch auf. Es gibt 0 degenerierte Dreiecke, 0 ungültige Indizes und 0 nicht normierte Normalen; 99 Vergleiche bleiben mehrdeutig. Diese Diagnose arbeitet im Quellraum ohne Eltern-Transforms oder Welt-Determinanten-Parität. Die Auffälligkeiten sind Prüfhinweise, keine pauschale Fehlerklassifikation; keine Normalen oder Quelldreiecke wurden automatisch geändert.

Der vollständige Prüfbericht mit Methodik und Grenzen liegt unter [PROFILE_GEOMETRY_COMPARISON_AUDIT_2026-12-15](../models/PROFILE_GEOMETRY_COMPARISON_AUDIT_2026-12-15.md). Die Prüfung dekodierte 536 Modell-GLBs ohne Fehler; sie ist weder eine klinische Prüfung noch eine Landmarken-/Gelenkregistrierung oder rechtliche Lizenzfreigabe.

### Human-Atlas-Profile und echte geladene Strukturen

- **Erwachsene männliche Referenz:** 15/15 Quellsysteme, **2.234 Meshes** und **2.288.268 Quell-Dreiecke**. Die Systeme bleiben einzeln schaltbar und ihre Meshes werden nur innerhalb derselben gepinnten Edition zusammengebaut.
- **Erwachsene weibliche Referenz:** **17/17 Basisgruppen mit 1.212 Meshes**. Einschließlich der zusätzlich ladbaren Herkunftsgruppen sind 18 Gruppen mit 1.220 Meshes vorhanden. Die Gruppen `borrowed` (männlich abgeleitete Knochen) und `donor-muscle` (separate weibliche Spenderquelle) bleiben als eigene Herkunftslayer gekennzeichnet.
- **Schwangerschaft:** optionale, separat ladbare weibliche Quellgruppe mit 8 Meshes. Sie ist eine begrenzte Plazenta-/Nabelschnur-Quelle, kein vollständiges schwangeres Körper- oder Fetusmodell. Der Arbeitsbereich verlinkt zusätzlich [HDBR-Fetalstadien](https://hdbratlas.org/fetal-stages.html) und [NCI PHANTOM](https://ncidose.github.io/manuals/phantom/) als externe Referenzen. NCI beschreibt acht Schwangerschafts-Referenzalter mit vollständigen mütterlichen NIfTI-Labelmaps und separaten Fetus-Fineboxes (64 Dateien); Zugang über das NCI-Portal und STA-/Lizenzprüfung, keine öffentliche HalDo-Weitergabe oder importierten GLBs ohne ausdrückliche Rechteklärung.
- Der gepinnte Adapter prüft die Quellmanifest- und Chunk-SHA-256-Werte. Die vollständige Laufzeitquelle ist derzeit kein lokales Offline-Paket.
- Bereits browsergeprüfte Quellkonzepte umfassen unter anderem Herz (83 Meshes), beide Lungen (280 Meshes), Magen/Dünn-/Dickdarm (64 Meshes) sowie gehäufte Quellansichten für Gehirn, Leber und Niere. Konzeptmitgliedschaft, Suchbarkeit und geladene Meshes sind nicht gleichbedeutend mit vollständiger anatomischer/fachlicher Abnahme.
- Die Human-Atlas-Editionen und die lokale 179-GLB-Knochenreferenz haben **keine nachgewiesene Kreuzregistrierung**. Sie dürfen nicht als ein gemeinsamer, geometrisch korrekt überlagerter Körper dargestellt werden.

### Quellenabdeckungsmatrix und direktes Layer-Laden (12.12.2026)

- Die Profil-Arbeitsfläche kann das gepinnte Editionsmanifest separat abrufen, ohne beim Öffnen der Matrix alle Geometrie-Chunks vorzuladen.
- Jede Quellgruppe wird mit Edition, Mesh-/Konzeptumfang und Laufzeitstatus angezeigt. `manifest` bedeutet nur im Manifest vorhanden; `partial` und `loaded` beziehen sich auf tatsächlich geladene Geometrie. Ein bloßer Manifest-Eintrag wird nicht als geladen ausgegeben.
- Die Matrix stellt pro verfügbarer Quellgruppe eine Aktion **„3D-Layer laden“** bereit. Sie wählt die Edition/Gruppe und verwendet den vorhandenen SHA-256-geprüften Chunk-Lader; anschließend wird die Matrix mit dem tatsächlichen geladenen Zustand neu aufgebaut.
- Der Browsernachweis lädt das männliche lymphatische System direkt aus seiner Matrix-Zeile (3 echte Meshes), prüft den Statuswechsel zu `loaded` und kontrolliert, dass alle 15 männlichen Systeme (2.234 Meshes) sowie die 18 weiblichen Herkunfts-/Referenzgruppen (1.220 Meshes) korrekt als Quellenumfang erscheinen.
### Pädiatrische Modelle – externe Kandidaten und Rechtegrenze (12.12.2026)

Die Suche hat konkrete Forschungsmodelle gefunden: Duke XCAT beschreibt männliche und weibliche Modelle für Neugeborene sowie 1, 5, 10 und 15 Jahre und weitere 58 Modelle im Alter 2–18; IT’IS bietet THALIA (10 Monate, weiblich, 442 Gewebe-Kompartimente), MARTIN (29 Monate, männlich, 86) und ATHENA (3,5 Jahre, weiblich, 267 laut Beschreibung; 268 laut Versionszeile). Zusätzlich gibt es einen externen Newborn-Brain-3D/dHCP-Atlas mit 40-Wochen-Gehirnvolumen, 3D-Oberflächen und 87 Regionen, jedoch keinen Ganzkörper. TotalSegmentator v3 enthält 291 pädiatrische CT-Fälle (117 Strukturen; 37,4 GB) und 249 pädiatrische MRT-Fälle (50 Strukturen; 15,2 GB), beide mit CC BY 4.0 im Zenodo-Eintrag.

Diese Kandidaten sind **keine bereits integrierten HalDo-Modelle**. Die IT’IS-Lizenzvereinbarungen untersagen die Weitergabe der Originaldaten und abgeleiteter Werke; MARTIN enthält zusätzlich eine Speicher-/GPU-Klausel, die vor Browserintegration schriftlich geklärt werden muss. Die Duke-XCAT-Seite verlinkt auf eine Ressourcenanfrage, nennt aber keine öffentlichen Weitergaberechte. HDBR nennt CC BY-NC-SA 4.0, Kontaktpflicht für Download-Verfügbarkeit und Kontaktpflicht für kommerzielle Organisationen. Der Newborn-Brain-3D-Atlas wird nur extern verlinkt, weil die kombinierte Veröffentlichung CC BY-SA 4.0 und komponentenbezogene Drittanbieter-Lizenzen hat. Die TotalSegmentator-CT-/MRT-Datensätze sind NIfTI-Bild-/Maskendaten, keine GLBs; die klinischen Fälle, Pathologien, Einzelfall-Alter, Scanabdeckung, Anonymisierung und Maskenqualität müssen vor einer Modellableitung geprüft werden. Daher ist aktuell keine externe Datenquelle als fertiges pädiatrisches HalDo-Körpermodell integriert.

Details, Modellalter, Umfang, Quellenlinks und der verbindliche Freigabeweg stehen im [Pädiatrischen Quellenregister](HALDO_3D_ANATOMY_PEDIATRIC_SOURCE_REGISTER.md). Pädiatrische Launcher-Zugänge bleiben bis zur schriftlichen Rechteklärung, tatsächlichen Mesh-Integration und Browserprüfung ein Lern-/Quellenstatus. Forschungsmodelle werden nicht ohne Prüfung als klinisch validierte Referenzkörper dargestellt.
### Bedienoberfläche und Interaktion

- Der Einzelmodell-/Human-Atlas-Arbeitsplatz hat eine große zentrale WebGL-Fläche mit Werkzeug-/Profil-Rail links und Informations-/Quellen-Rail rechts. Die Rails können unabhängig ein-/ausgeblendet und vertauscht werden.
- Vier Anzeige-Paletten sind vorhanden: quellsystembasierte Farben, Pastell, Kontrast und neutral. Sie ändern ausschließlich die Anzeige-Materialien, nicht die Quelldaten/GLBs.
- Der Anatomie-Assistent übergibt den ausgewählten Strukturkontext an den vorhandenen gemeinsamen HalDo Voice Hub. Eine freie externe KI-Antwort setzt weiterhin eine konfigurierte und tatsächlich erreichbare sichere Backend-URL voraus.
- Kinder-/Säuglings-/Neugeborenen-Schaltflächen öffnen ausdrücklich nur den Lern-/Quellenstatus. Sie laden kein Erwachsenenmodell als Kinderkörper.
- Der Becken-Quellraum-Modus erhält Original-Node-Transforms und erlaubt nur die ausdrücklich freigegebene vorläufige linke ASIS-Erfassung. Der JSON-Export bleibt `unreviewed`, `not-registered`, `transformComputed=false` und `anatomicalApproval=false`.

### Verifizierte CI-Nachweise

- [PR #153](https://github.com/haldoaios-Official/HalDo/pull/153) wurde am 11.12.2026 gemergt (Merge-Commit `65586ecc2d4600e48d9c14424cde6d1343ff6dbb`). Der zugehörige Inventar-/Chromium-Workflow [#48850867652](https://github.com/haldoaios-Official/HalDo/actions/runs/48850867652) war erfolgreich; der zusammengesetzte Viewer meldete 179/179 GLBs, erhaltene Quell-Transforms und bestandene Skelett-/Landmarkenregressionen.
- [PR #164](https://github.com/haldoaios-Official/HalDo/pull/164) wurde am 11.12.2026 gemergt (Merge-Commit `d947922d8ce598fa9c08779c5b63b6287607c70d`). Der Human-Atlas-/Browser-Workflow [#48893587654](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587654) und der Inventar-/Skelett-Workflow [#48893587693](https://github.com/haldoaios-Official/HalDo/actions/runs/48893587693) waren erfolgreich. Der Human-Atlas-Browserlauf meldete **27/27 Prüfschritte bestanden**, darunter 15 männliche Systeme, 17 weibliche Basisgruppen, Quellenintegrität, Konzeptansichten, Schwangerschafts-Quellgruppe und Fehler-/Abbruchverhalten.
- **Nachweis der Erweiterung vom 12.12.2026:** Auf `main` wurden die Quellenabdeckungsmatrix mit direktem Layer-Laden, altersbezogene pädiatrische externe Quellenkarten sowie getrennte HDBR-Fetalatlas- und NCI-PHANTOM-Schwangerschaftsreferenzen ergänzt. Der spezialisierte Human-Atlas-Workflow [#48969437640](https://github.com/haldoaios-Official/HalDo/actions/runs/48969437640) bestand **33/33 Browserprüfungen**. Der Lauf bestätigt unter anderem das Matrix-Rendering für 15 männliche Systeme / 2.234 Meshes und 18 weibliche Gruppen / 1.220 Meshes, das direkte SHA-256-verifizierte Laden der drei Meshes des lymphatischen Systems sowie sichere externe Links und sichtbare Lizenz-/Zugangs-/Datenhinweise für Neugeborenen-, Säuglings-, Kleinkind-, Kinder-, Fetal- und Schwangerschaftsreferenzen. Der vollständige Inventar-Workflow [#48969437640](https://github.com/haldoaios-Official/HalDo/actions/runs/48969437640) bestand **52/52 Schritten** und bestätigte zusätzlich den veröffentlichten GitHub-Pages-Smoke-Test. Externe Forschungskandidaten bleiben nicht integrierte Quellenhinweise. Das ist ein Funktions-/Quellenabdeckungsnachweis, keine Vollständigkeits- oder klinische Freigabe.
- Der PR-Lauf hat den GitHub-Pages-Smoke-Test übersprungen. Diese CI-Nachweise belegen die geprüften Browser-/Quellverträge, nicht den aktuellen Live-Deploy und keine vollständige medizinische/klinische Freigabe.

### Branch-Abgleich und Übernahmeentscheidung (12.12.2026)

Die relevanten Anatomie-Branches wurden gegen den aktuellen `main`-Stand verglichen. Es wurde bewusst kein kompletter Merge eines stark veralteten Branches ausgeführt:

- `fix/anatomy-unlock-pediatric-learning-access-20261212`: 9 Commits voraus, 54 zurück. Die einzige abweichende Lernkarten-Ausgabe war ein älterer Platzhaltertext. Der aktuelle `main`-Viewer enthält bereits den erweiterten Lernzugang, die Quellenabdeckungsmatrix, den direkten SHA-256-geprüften Layer-Lader, Lizenzhinweise und die neueren Browserprüfungen. Der Branch enthält keine fehlende Funktion, die übernommen werden müsste.
- `anatomy/pelvis-source-space-inspector`: 83 Commits voraus, 311 zurück. Becken-Landmarken-Protokoll, Review-Protokoll, beide Validatoren und deren Negativtests liegen bereits mit identischen Datei-SHAs auf `main`. Der aktuelle `scripts/test-anatomy-source-space-region.mjs` ist auf `main` weiterentwickelt. Der Branch-spezifische Zusatzworkflow ist nicht erforderlich, weil `.github/workflows/test-human-atlas-contract.yml` die Syntax-, Quellraum-, Hash- und Browserregressionen bereits ausführt.
- `docs/anatomy-source-audit-corpus-current-main-20261211`: Die zwölf historischen Berichte zu A–Z-Abdeckung, Gelenk-/Knorpel-/Bandquellen, Haut/Faszien/Weichteilen, Koordinatenregistrierung, regionalen Grenzen und Tibia-Komponenten sind bereits auf `main`. Jeder Bericht ist ausdrücklich als historischer Auditbeleg gekennzeichnet. Die alte Testdatei und der alte Projektkatalog aus diesem Branch wurden nicht zurückkopiert.
- Die übrigen geprüften Skeleton-, Human-Atlas-, Single-Part- und älteren Integrationsbranches sind gegenüber dem aktuellen `main` deutlich zurückgefallen. Ihre früheren Änderungen sind entweder bereits integriert oder durch die aktuelle Runtime/Testversion überholt. Kein veralteter Branch darf die aktuellere 179-GLB-/Human-Atlas-Integration oder den aktuellen Projektkatalog überschreiben.

**Entscheidung:** Funktionen werden auf Datei-/Commit-Ebene übernommen, nicht durch pauschales Zurücksetzen von `main`. Für jeden weiteren Branch gilt: erst Vergleich, dann gezielte Übernahme, danach Katalogabgleich und Browsernachweis. Das entspricht weiterhin: **FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

### Noch offen – keine Vollfreigabe

1. **Weibliche Anatomie:** die unabhängige vollständige weibliche Muskel-, Skelett- und Ganzkörperabdeckung; vorhandene borrowed-/donor-Muskel-Quellen bleiben separat.
2. **Weichteile und Gelenke:** vollständige regionale Haut-/Subkutis-/Faszienabdeckung, Muskel-Tiefenschichten, Bänder, Menisken, Knorpel und Gelenkflächen; vorhandene Teildatensätze benötigen weitere Struktur- und Fachprüfung.
3. **Pädiatrie:** echte altersgerechte Ganzkörperprofile für Neugeborene, Säuglinge, Kleinkinder und Kinder einschließlich eigener Provenienz, Lizenz, Größen-/Referenzdaten und Browserprüfung.
4. **Schwangerschaft/Fetus:** vollständiges alters-/stadiengerechtes Modell mit belegtem Nutzungsrecht; die vorhandene 8-Mesh-Quellgruppe genügt nicht.
5. **Geometrische Registrierung:** getrennte Quellräume (insbesondere Human-Atlas vs. lokaler 179-GLB-Knochensatz und separater Schädel) erst nach echten Landmarken, Messmethoden, unabhängiger Review und Residuenprüfung zusammenführen.
6. **Performance und Offline:** reale FPS-/Frame-Time-/RAM-Messungen, Mobilgeräte, Touch, Tastatur-/Screenreader, Offline-Paketierung und Cache-/Netzfehler-Wiederholung.
7. **Fachliche Abnahme:** Struktur-für-Struktur-Abdeckung, Anatomieprüfung durch qualifizierte Fachpersonen und klare Grenzen zum klinischen Einsatz.

**Freigabestatus bleibt PARTIAL.** Kein einzelner erfolgreicher Browserlauf macht die gesamte Anatomie-App fertig. Maßgeblich bleibt: FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.

---

## 1. Nutzerziel – verbindlich

HalDo 3D Anatomie Pro Max Professional soll einen vollständigen, interaktiven menschlichen Körper in mehreren fachlich getrennten Profilen zeigen. Die Nutzeranforderung umfasst ausdrücklich:

- einen erwachsenen männlichen und einen erwachsenen weiblichen Körper;
- Körper mit intakter Haut, ohne Haut, mit Unterhaut/Fettgewebe, oberflächlicher und tiefer Muskulatur;
- vollständiges Skelett mit allen Knochen und Gelenkstrukturen;
- innere Organe und Organsysteme, Gefäße, Nerven, Drüsen und Sinnesorgane;
- isolierbare, transparente und ein-/ausblendbare Schichten und einzelne Strukturen;
- zusätzliche Kinder-, Säuglings- und Neugeborenenprofile nur, wenn passende, tatsächlich altersgerechte Modelle vorhanden und entsprechend gekennzeichnet sind;
- Ansichten von außen und innen, Drehen, Zoomen, Verschieben, Schnittebenen, Querschnitte, ausgewählte Explosions-/Schichtansichten, Suche und Beschriftung;
- deutsche, lateinische und weitere anatomische Bezeichnungen;
- eine personalisierte männliche HalDo-Human-Lernfigur, deren Gesichtszüge aus den freigegebenen persönlichen Referenzbildern abgeleitet werden. Diese persönliche Avatar-Schicht darf die anatomisch geprüften Körpermodelle nicht ersetzen oder verändern.

**Nicht akzeptabel:** eine Seite mit nur wenigen Wirbeln, zwei Knochen oder statischen Organ-Karten als „vollständige 3D-Anatomie“ zu bezeichnen.

## 2. Historischer Ausgangszustand auf main (04.12.2026) – durch den aktuellen Statusanker oben ersetzt

### 2.1 Viewer in der Haupt-Shell

Die aktive integrierte Implementierung befindet sich als Inline-Modul \`H.Anatomy3D\` in \`index.html\`. Ihr \`modelPaths\`-Array enthält aktuell **11 lokale GLB-Pfade**:
- acht Dateien unter \`models/adult_male/adult_female/\`: \`c1_atlas.glb\`, \`c2.glb\` bis \`c7.glb\` und \`coccyx.glb\`;
- drei Dateien unter \`models/adult_male/\`: \`c1_atlas.glb\`, \`c2.glb\`, \`c3.glb\`.

Das sind Halswirbel-/Wirbelsäulen-Knochenmodelle, kein vollständiger Skelettaufbau und keine Organe. Die Bedienoberfläche zeigt eine Modellauswahl sowie Drehen/Zoomen/Verschieben und erlaubt ein eigenes GLB zu laden. Das ist ein 3D-Datei-Viewer, aber noch kein vollständiges anatomisches System.

Die \`organInfo\`-Liste im Inline-Modul enthält Lernkarten für Gehirn, Herz, Lunge, Leber, Niere, Verdauung, Skelett und Muskulatur. Diese Karten sind keine geladenen Organ-Meshes und beweisen keine sichtbaren 3D-Organe.

### 2.2 Separates Dokument \`anatomie.html\`

Die Standalone-Seite lädt ein externes einzelnes \`body.glb\` über eine fest eingetragene externe URL. Die Seite klassifiziert Meshes anhand von \`userData.type\` als bones, muscles und organs. Die Oberfläche hat Schalter für Knochen und Muskeln; Organe werden zwar als Mesh-Gruppe gesammelt, haben aber keinen eigenen UI-Schalter. Ein einzelnes externes GLB mit diesen optionalen Tags ist keine strukturierte, versionierte Vollkörperbibliothek. Die externe Quelle und ihre Lizenz sind vor Weiterverwendung separat zu verifizieren.

### 2.3 Modellbestand unter \`models/\`

Der aktuelle GitHub-Baum wurde rekursiv gezählt:
- **536 GLB-Dateien** im untersuchten \`models/adult_male\`-Unterbaum;
- **179 GLB-Dateien direkt in \`models/adult_male/\`**;
- **179 GLB-Dateien in \`models/adult_male/adult_female/\`**;
- **178 GLB-Dateien im Ordner \`models/adult_male/adult_female/baby.glb/\`**.

Die Einträge sind einzelne anatomische Teile bzw. Knochen-Dateien, keine vollständigen Körpermodelle. Der Ordnername \`baby.glb\` ist tatsächlich ein Verzeichnis, keine einzelne Baby-Körperdatei. Ein Top-Level-Ordner \`models/adult_female/\` existiert aktuell nicht. Die weiblichen Einzeldateien liegen verschachtelt unter \`models/adult_male/adult_female/\`.

Die zuvor fehlerhafte Profilkonfiguration zeigte auf einen nicht vorhandenen Top-Level-Pfad ./models/adult_female. Der Profilpfad wurde am 04.12.2026 in der einzigen kanonischen Datei models/catalog.js auf ./models/adult_male/adult_female korrigiert; das weibliche Teilmodellprofil bleibt als partial markiert. Der einzige verbliebene Modell-Loader ist models/loader.js und löst URLs über modelPath() aus models/catalog.js auf. Die identischen Root-Spiegeldateien sind inzwischen entfernt (Abschnitt 13).

### 2.4 Manifest und Quellenregister fehlen

\`models/loader.js\` erwartet standardmäßig:
- \`models/manifest.json\`;
- \`models/sources.json\`.

Beide Dateien sind im aktuellen main-Baum nicht vorhanden. \`models/package.js\` fordert pro bereitgestelltem Modell Quellen-/Lizenzmetadaten. Sie dürfen nicht mit erfundenen Lizenzangaben erzeugt werden. Der Loader kann daher derzeit keinen gültigen vollständigen Profilkatalog samt Quellenregister laden. Die Profile infant/neonate zeigen auf bislang nicht vorhandene Ordner und bleiben ausdrücklich \`schematic\`; das ist kein geladenes Neugeborenenmodell.

## 3. Quellen- und Lizenzstrategie

Quellen sind pro Asset/Modellversion zu dokumentieren; eine Datenbanklizenz gilt nicht automatisch für externe Teile, die Z-Anatomy oder andere Projekte zusätzlich eingebunden haben.

### Vorrangige Quellenkandidaten

1. **BodyParts3D 4.0 (DBCLS):** offizielle Datenbankseite und Download. Der aktuelle Lizenzhinweis vom 25.02.2025 nennt CC BY 4.0 und verlangt die Attribution „BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International“. Vor Übernahme zusätzlich historische Hinweise innerhalb jedes heruntergeladenen Modells und konkrete Asset-Metadaten dokumentieren.
2. **Human Reference Atlas / HuBMAP CCF 3D Reference Objects:** räumlich explizite 3D-Referenzobjekte und standardisierte Anatomiebegriffe; Datenquelle für geeignete Organsysteme und räumliche Referenz, nicht pauschal als vollständiger Körpermesh-Ersatz behandeln. Freigabe und Lizenz je Release/Asset prüfen.
3. **Z-Anatomy:** wertvolle anatomische Taxonomie und 3D-Modelle unter CC BY-SA 4.0. Das Z-Anatomy-Modellregister weist zusätzlich eingebaute Fremdmodelle mit abweichenden Lizenzen aus, darunter CC BY-NC- und CC BY-NC-SA-Teile. Diese dürfen nicht blind in einen kommerziell nutzbaren HalDo-Bestand übernommen werden. Nur einzeln geprüfte Assets mit kompatiblen Rechten verwenden.

### Offizielle Quellen

- BodyParts3D Daten/Download: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html
- BodyParts3D Download: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- BodyParts3D Lizenz: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- Creative Commons BY 4.0: https://creativecommons.org/licenses/by/4.0/
- HuBMAP/HRA Überblick: https://hubmapconsortium.org/hubmap-data/
- HuBMAP FAQ und Human Reference Atlas: https://docs.hubmapconsortium.org/faq.html
- HRA 3D Reference Objects SOP: https://zenodo.org/records/10358858
- Z-Anatomy Human Models / Lizenzhinweise: https://github.com/Z-Anatomy/Models-of-human-anatomy

## 4. Vollständiges anatomisches Zielmodell

Die folgende Matrix beschreibt die angestrebte Abdeckung und muss durch konkrete Struktur-IDs, Modelldateien und Quellen belegt werden.

| Bereich | Zielumfang |
|---|---|
| Haut und Oberfläche | Ganzkörperhaut, regionale Hautflächen, Hautschichten, Unterhaut und Fettgewebe |
| Faszien und Bindegewebe | oberflächliche/tiefe Faszien, Bänder, Sehnen, ausgewählte Bindegewebsstrukturen |
| Skelett | Schädel, Wirbelsäule, Rippen, Brustbein, Schultergürtel, Arme, Hände, Becken, Beine, Füße und alle Knochen/Seiten |
| Gelenke | Gelenkflächen, Kapseln, Knorpel, Menisken, Bänder, Bandscheiben |
| Muskulatur | oberflächliche und tiefe Muskelgruppen von Kopf bis Fuß, links/rechts getrennt |
| Nervensystem | Gehirn, Hirnhäute, Rückenmark, Hirn-/Spinalnerven, Plexus, periphere und autonome Nerven |
| Kreislauf | Herzräume/Klappen, große und regionale Arterien/Venen, Kapillarbäume soweit Daten verfügbar |
| Lymphsystem | Lymphgefäße, Lymphknotenregionen, Milz, Thymus und zuordenbare Strukturen |
| Atmung | obere Atemwege, Kehlkopf, Trachea, Bronchialbaum und Lungenlappen |
| Verdauung | Mund, Zähne, Zunge, Speiseröhre, Magen, Dünn-/Dickdarm, Leber, Gallenblase, Pankreas |
| Harnsystem | Nieren, Nierenbecken, Harnleiter, Blase, Harnröhre |
| Reproduktionssystem | weibliche und männliche Strukturen getrennt, alters- und profilgerecht |
| Endokrinologie | Hypophyse, Schilddrüse, Nebenschilddrüsen, Nebennieren und weitere endokrine Organe |
| Sinnesorgane | Augen, Ohren, Innenohr/Gleichgewicht, Nase und weitere zuordenbare Strukturen |
| Pädiatrie | separate Kinder-, Säuglings- und Neugeborenenprofile nur aus passenden Altersmodellen, keine bloße Skalierung des Erwachsenenmodells |

### Viewer-Funktionen

- Modellprofile: erwachsener Mann, erwachsene Frau, später Kind/Säugling/Neugeborenes, je mit eigener Datenquelle und Alters-/Profilkennzeichnung.
- Haut an/aus; Muskelschichten einzeln; Skelett; Organsysteme; Blutgefäße; Nerven; Lymphsystem; Sinnesorgane und ausgewählte mikroskopische Ebenen.
- Alle Schichten einzeln isolieren, transparent schalten, zurücksetzen und in korrekter Körperposition übereinander anzeigen.
- Struktur auswählen und Karte anzeigen: deutscher Name, lateinischer Name, Synonyme, System, Region, Seite, Funktion, Lage, Nachbarstrukturen, Quelle und Lizenz.
- Suche und Filter; links/rechts, Vorder-/Rückseite, Querschnitt und Schnitt-Ebenen.
- Geführte anatomische Touren, Lernmodus und Quiz; medizinische Lehrinformation bleibt von Diagnosen/Patientenentscheidungen getrennt.
- Mobile Bedienung: Touch-Drehung, Pinch-Zoom, Fokus, Reset und barrierearme Alternative.
- Performance: nur benötigte Systeme laden, Modelle cachen, LOD/Kompression verwenden und Ressourcen beim Profilwechsel sauber freigeben.

## 5. Persönlicher HalDo-Männerkörper und eigenes Gesicht

Der Nutzer wünscht ausdrücklich eine männliche 3D-Human-Figur mit seiner eigenen Gesichtslinie.

Dafür gelten zwei voneinander getrennte Ebenen:
1. **Anatomisch geprüftes Erwachsenen-Männermodell:** Knochen, Muskeln, Organe, Haut und sonstige anatomische Strukturen müssen aus lizenzierten, anatomisch zugeordneten Daten stammen.
2. **Persönliche HalDo-Identität:** Gesicht, Frisur, Bart, Hauttextur und Avatar-Darstellung können aus den freigegebenen persönlichen Referenzbildern als optische Anpassung erzeugt werden. Das ist eine Identitäts-/Lernbegleiter-Schicht und kein medizinischer Scan. Ein Porträtfoto allein belegt weder individuelle Schädel-/Organanatomie noch vollständige Körpermaße.

Das Original \`logo.png\` bleibt unverändert. Persönliche Varianten werden separat versioniert und nicht als Ersatz für das Original gespeichert. Rohporträts und Gesichts-/Stimmendaten gehören nicht in öffentliche Assetpfade, sofern nicht ausdrücklich für die Veröffentlichung gewünscht und freigegeben.

## 6. Manifest und Datenvertrag

Jede anatomische Struktur braucht:
- stabile Struktur-ID und eindeutige Mesh-/GLB-Referenz;
- anatomisches System, Region, Seite, Eltern-/Kindbeziehung;
- Modellprofil und Alters-/Geschlechtskontext, soweit relevant;
- deutsche/lateinische/weitere Bezeichnungen;
- Quelle, Autor/Institution, Release, Download-URL, Lizenz, Lizenz-URL, Prüfsumme und Bearbeitungsnotizen;
- Assetstatus: placeholder, partial oder ready;
- Qualitäts-/Zuordnungsprüfung und Prüfdatum.

Ein Profil wird nur als ready markiert, wenn die erwartete Strukturmatrix und die Quellen-/Lizenzprüfung abgeschlossen sind. Fehlende Assets bleiben sichtbar als fehlend; sie werden nicht durch falsche Meshes oder Dummy-Geometrie ersetzt.

## 7. Umsetzungsreihenfolge

1. Bestehende Modelle und alle 536 GLB-Dateien inventarisieren; Größen, Knoten, Namen, Meshes, Bounds, Kompression, Quellen und Lizenz prüfen.
2. Korrigierte Profilpfade beibehalten; keine Dateien blind verschieben oder duplizieren.
3. \`manifest.json\` und \`sources.json\` erst mit echten, überprüften Asset-Metadaten aufbauen.
4. Eine lizenzrechtlich belastbare BodyParts3D-/HRA-/Z-Anatomy-Auswahl für einen vollständigen Körper erstellen.
5. Erwachsenen-Männermodell mit Skelett, Muskeln, Haut und Organen zunächst vollständig in einer klar begrenzten Abdeckungsmatrix zusammenstellen.
6. Erwachsenen-Frauenprofil getrennt zusammensetzen und anatomisch prüfen.
7. Kind-/Säuglings-/Neugeborenenprofile danach, nicht als umskalierte Erwachsenenmodelle.
8. Viewer auf Manifest umstellen: mehrere Systeme und Strukturen im selben Körperkoordinatensystem, nicht nur einzelnes GLB.
9. Persönlichen HalDo-Männeravatar als getrennte Identitätsschicht ergänzen.
10. Erst nach echten Browser-, Modell-, Quellen-, Lizenz- und Mobiltests freigeben.

## 8. Abnahmekriterien

- Vollständige Abdeckungsmatrix für jedes Profil.
- Kein 404 und keine falschen/verschachtelten Modellpfade.
- Jedes GLB kann geladen, angezeigt und korrekt zugeordnet werden.
- Pro System alle Layer ein-/ausblendbar und einzeln auswählbar.
- Keine Organ-Karte darf als 3D-Organmodell gezählt werden.
- Modelle bleiben bei Profilwechsel korrekt positioniert und vollständig.
- Fehlende/defekte Modelle, Decoderfehler, Offline, Speicherknappheit und Mobile/WebGL-Ausfall zeigen korrekte Meldungen.
- Lizenz-/Quellenkette pro Asset nachgewiesen.
- Fachliche anatomische Zuordnung separat überprüft.
- Persönliche Gesichtsschicht wird als Avatar-Personalisierung, nicht als medizinische Körpermessung gekennzeichnet.

**Aktueller Abnahmestatus:** Nicht vollständig. Der Viewer ist eine begrenzte Knochenmodell-Auswahl; die volle Körper-, Weichteil-, Organ- und Profilabdeckung ist noch offen.


## 9. Sekundärer, leichter GLB-Kandidat – Open Anatomy 3D (04.12.2026)

**Repository:** https://github.com/MervinR07/open-anatomy-3d  
**Geprüfter Source-Commit:** \`c050aa7b1bc56ceed668199b01ea017341928d7b\`  
**Status bei HalDo:** recherchiert und technisch vielversprechend; noch nicht heruntergeladen, eingebaut oder anatomisch unabhängig validiert.

### Lieferumfang des Kandidaten

- Männliches GLB-Modell: 7,614,076 Bytes (ca. 7.6 MB).
- Weibliches GLB-Modell: 8,134,732 Bytes (ca. 8.1 MB).
- Gemeinsamer Strukturkatalog mit 147 benannten Einträgen: 140 für das männliche Profil, 145 für das weibliche Profil (Profileinträge überschneiden sich).
- Kataloggruppen: 12 Gelenk-Hotspots, 41 Muskelgruppen, 2 Nerveneinträge, 41 Organ-/Organbereichsgruppen, 28 Skelettgruppen, 1 Haut-/Oberflächenmodell und 22 Gefäßgruppen.
- Benannte GLTF-Nodes werden unter getrennten System-Gruppenknoten angeordnet. Es gibt Körper-/Geschlechtsumschaltung, Layer-Toggles, Hover-/Klick-Labels und Zoom-/Rotate-Steuerung im mitgelieferten Viewer.
- Die beiden Modelle sind für Browser-WebGL optimiert, ungefähr eine Million Dreiecke pro Körper, und verwenden \`EXT_meshopt_compression\`.

### Lizenz- und Herkunftskette

- Anwendungscode und React-Viewer: MIT.
- Modelle und Strukturkatalog: CC BY 4.0; erforderliche Attribution und Hinweis auf Änderungen stehen in \`ATTRIBUTION.md\`/ \`LICENSE-MODELS.md\`.
- Männliches Modell: gruppierte/angepasste BodyParts3D-4.0-Meshes.
- Weibliche Oberfläche: MakeHuman-CC0-Basis, in eine vergleichbare anatomische Pose gebracht; Körperstrukturen wurden über ca. 600 Landmarken angepasst und mit weiblichen HuBMAP/HRA-Organen ergänzt.
- Die CC-BY-4.0 Attribution muss in HalDo in der Modellansicht oder im About-/Quellenbereich erhalten bleiben. Code-MIT gilt nicht für die 3D-Modelle.

### Grenzen – vor Übernahme beachten

- 147 benannte Mesh-Gruppen sind ein guter Start für einen sichtbaren vollständigen Körper, aber nicht die vollständige Einzelstrukturabdeckung. Beispielsweise werden Muskelgruppen wie Brust, Rücken oder Wade teilweise in wenige Mesh-Gruppen zusammengefasst.
- Nur sieben Systemgruppen plus Gelenk-Hotspots sind im bereitgestellten Modellkatalog vorhanden. Vollständige Hautschichten, jede einzelne Muskel-/Knochenstruktur, Bänder, Knorpel, endokrine/lymphatische Detailstrukturen, Unterhaut/Fett und mikroskopische Ebenen sind damit nicht nachgewiesen.
- Das weibliche Modell ist ein zusammengesetztes, angepasstes Referenzmodell, kein eigenständiger vollständig segmentierter weiblicher Körperscan. Es ist für Bildungs-/Visualisierungszwecke gedacht und keine klinische Entscheidungsgrundlage.
- Es gibt keine Kinder-/Säuglings-/Neugeborenenmodelle in diesem Paket.
- Meshopt-Kompression erfordert \`MeshoptDecoder\`. HalDos neuer \`models/loader.js\` unterstützt den Decoder, aber der aktuelle Inline-Viewer/\`anatomie.html\` nutzt diesen Loader noch nicht vollständig für diese Modelle.
- Der externe React-Viewer wird nicht blind kopiert. HalDo verwendet seine vorhandene Haupt-Shell/Three.js-Struktur und integriert Modelle/Katalog über einen eigenen getesteten Adapter.

### Integrationsentscheidung und Reihenfolge

1. GLB-Dateien und vollständigen Katalog über den freigegebenen Quellstand beziehen; keine CDN-Abhängigkeit im Live-Frontend.
2. Lizenz- und Attributionstext in HalDo übernehmen und die Modell-/Datei-Prüfsummen festhalten.
3. Beide Modelle separat dekodieren/validieren: GLB-Version, Meshopt-Extension, Node-Gruppen, Meshes, Bounds, Materials, Triangle Count und Katalog-Node-Übereinstimmung.
4. Eine isolierte Testseite oder einen abgesicherten Viewer-Prototyp mit den zwei lokalen Modellen starten; bestehenden Viewer nicht ersetzen, bevor der neue funktioniert.
5. Haut, Skelett, Muskeln, Organe, Gefäße, Nerven und Gelenk-Hotspots einzeln ein-/ausblenden und mehrere Strukturen anklicken; Test auf Desktop und Mobil.
6. Fehlende Einzelstrukturen in einer Abdeckungsmatrix sichtbar ausweisen. Für weitergehende Detailtiefe zusätzliche lizenziert geprüfte Quellen/Assets ergänzen.
7. Erst nach bestandenen Tests den neuen Viewer in die HalDo-Haupt-Shell integrieren und die alte 11-Wirbel-Ansicht als Legacy-/Fallback-Route entfernen.

**Fazit:** Dies ist eine einfach zu integrierende, kompakte GLB-Alternative für einen ersten sichtbaren männlichen und weiblichen Körper. Wegen der nur 147 benannten Strukturgruppen wird sie hinter der detaillierteren Human-Atlas-Datenbasis priorisiert und darf nicht als vollständige A–Z-Anatomie ausgegeben werden.


## 10. Hauptkandidat für detaillierte Anatomie – Human-Atlas / BodyParts3D + Human Reference Atlas (04.12.2026)

**Repository:** https://github.com/slorksmo/Human-Atlas  
**Geprüfter main-Source-Commit:** siehe Quellrepository; die HalDo-Übernahme muss später auf einen exakten, unveränderlichen Commit pinnen.  
**Status bei HalDo:** Daten-/Renderer-Kandidat geprüft, noch nicht heruntergeladen oder integriert.

### 10.1 Männliches Modell

Das veröffentlichte \`public/models/atlas.json\` enthält:
- **2.234 einzelne auswählbare Mesh-Strukturen** aus BodyParts3D 4.0;
- **3.432 benannte FMA-Konzepte** (ein Konzept kann mehrere Meshes umfassen);
- 15 Systemgruppen;
- 15 binäre Daten-Chunks;
- ca. 2.288.268 renderbare Dreiecke nach Vereinfachung.

Systemgruppen umfassen Skelett, Sinnesorgane, Nervensystem, Bindegewebe, Muskeln, Arterien, Herz, endokrine Strukturen, Venen, Verdauung, Atmung, Lymphsystem, Haut, Reproduktion und Harnsystem. Reproduktionsstrukturen sind standardmäßig ausgeblendet und können sichtbar gemacht werden.

Der Quellenhinweis des Projekts nennt BodyParts3D 4.0 / DBCLS, die Originalquelle von 2.234 Meshes, die FMA-Hierarchie und CC BY 4.0. Der Projektverfasser dokumentiert Einheiten-/Achsenumrechnung, Meshvereinfachung, Normalenquantisierung und Erhalt der Quellenidentität.

### 10.2 Weibliche Referenz – bewusst begrenzte Abdeckung

Das veröffentlichte \`public/models/atlas-female.json\` umfasst insgesamt:
- 1.220 auswählbare Mesh-Gruppen;
- 1.439 Konzepte;
- 15 Chunk-Dateien;
- ca. 2.765.488 Dreiecke.

Die eigentliche female-v1.10/HuBMAP-Referenz enthält 964 source meshes und 1.173 Konzepte. Zusätzlich wurden 180 männliche Knochen aus BodyParts3D und 76 untere Extremitätenmuskeln aus einer zweiten weiblichen Referenz (Visible Human Female / Andreassen et al. 2023) integriert, weil die originale weibliche Quelle diese Strukturen nicht modelliert.

**Wesentliche Grenze:** Die weibliche Originalquelle enthält Körperoberfläche und ausgewählte Organe, aber kein vollständiges Skelett und kaum Muskulatur. Schädel, Rippen, Arme/Hände und Füße sind als männlich abgeleitete Knochen gesondert gruppiert, farblich unterschieden und standardmäßig deaktiviert. Die 76 donor-Muskeln stammen von einer zweiten Frau und sind in einer separaten, deaktivierten Gruppe. Diese Unterschiede werden im Quellprojekt offen ausgewiesen. HalDo muss diese Hinweise erhalten und darf die fremden Strukturen nicht als weibliche Originalanatomie ausgeben.

### 10.3 Daten- und Lizenzkette

- Männliche Anatomie: BodyParts3D 4.0, DBCLS, CC BY 4.0, mit vorgeschriebener Attribution.
- Weibliche Organ-/Referenzgeometrie: Human Reference Atlas / HuBMAP female v1.10, CC BY 4.0.
- Die acht in der weiblichen Quelle entfernten Beckenstrukturen werden aus v1.5 zurückgeführt; dieser Umstand ist im Quellenregister festgehalten.
- 76 weibliche Unterkörper-Muskeln: Visible Human Female lower-extremity geometry, Andreassen et al. 2023, CC BY 4.0.
- Anwendungs-/Viewer-Code des Quellprojekts: MIT; das ist nicht die Lizenz der Modelle.
- Der vollständige \`public/ATTRIBUTION.md\`-Text muss mit jeder Asset-Übernahme erhalten bleiben und in HalDo in leicht zugänglicher Quellenansicht erscheinen.

Offizielle/Quelllinks:
- Quellrepository und Dokumentation: https://github.com/slorksmo/Human-Atlas
- BodyParts3D License: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- Human Reference Atlas female v1.10: https://humanatlas.io/3d-reference-library
- Visible Human Female lower-limb muscles / publication: https://doi.org/10.1038/s41597-022-01905-2
- Modelllizenz: https://creativecommons.org/licenses/by/4.0/

### 10.4 Technischer Import in HalDo

Die Daten werden nicht als einzelne GLB-Dateien ausgeliefert, sondern als Atlas-JSON plus 15 Binär-Chunks je Profil. \`atlas.json\` enthält pro Struktur System-ID, Chunk-ID, Byte-Offsets für Positionen/Normalen/Indizes, Vertex-/Indexzahlen, Bounds und FMA-Konzeptzuordnungen. Der Renderer lädt Chunks parallel, dekomprimiert GZIP wenn \`DecompressionStream\` verfügbar ist, erzeugt \`THREE.BufferGeometry\`-Objekte, gruppiert sie pro System und setzt \`partIndex\` als Picking-Attribut. Das ermöglicht separate System-Layer und die Auswahl einzelner Teile.

Der Quellviewer ist React/TypeScript und darf nicht als zweite HalDo-Shell kopiert werden. HalDo sollte:
1. Atlas-JSON und Binärchunks lokal unter dem kanonischen \`HalDo/apps/anatomy/models/\` ablegen.
2. Ein natives HalDo-JavaScript-Modul für Atlas-/Chunk-Laden und \`THREE.BufferGeometry\`-Erzeugung bauen.
3. Die bestehende HalDo-Haupt-Shell und den Window Manager nutzen.
4. System-/Structure-/Concept-Daten in den HalDo-Funktionsvertrag integrieren, statt einen zweiten Registry-/Launcher einzubauen.
5. Parallele Ladevorgänge abbrechbar machen und bei Profilwechsel alle Geometrie-/Material-/Buffer-Ressourcen freigeben.
6. GZIP-Kompression nur nach Feature Detection nutzen; bei fehlendem \`DecompressionStream\` einen getesteten Fallback bereitstellen oder die inkompatible Plattform verständlich markieren.

Die Daten sind in 15 Chunks aufgeteilt. Die Quell-README nennt ca. 34 MB männliche und 37 MB weibliche Modellpakete; daher muss die HalDo-Oberfläche ein Profil erst nach Nutzerwahl laden und den Downloadfortschritt anzeigen. Keine automatischen parallelen Downloads beider Körper beim OS-Start.

### 10.5 Priorisierter Umsetzungsentscheid

- **Männlicher Körper:** primärer Kandidat für den ersten detaillierten Ganzkörper-Viewer, da 2.234 source meshes/3.432 FMA-Konzepte und alle im Datensatz modellierten Systeme enthalten sind.
- **Weiblicher Körper:** als separate Referenzansicht integrieren, wenn alle übernommenen männlichen Knochen und donor-Muskeln explizit markiert und standardmäßig getrennt/ausgeschaltet bleiben; parallel nach einer vollständigen, eigenständigen female source suchen.
- **Open Anatomy 3D:** sekundärer leichter GLB-Kandidat für einen ersten einfachen Viewer oder als unabhängige Vergleichs-/Fallback-Datenbasis (147 benannte Gruppen), nicht als primäre Detailquelle.

### 10.6 Abnahme vor Import/Freigabe

- Quellcommit pinnen, alle Lizenz-/Attributionstexte und Checksummen übernehmen.
- Atlas-JSON schema-validieren; jedes FMA-Konzept/Teil eindeutig auflösen; 15 Chunks je Profil einzeln dekomprimieren und Byte-Offsets/Bounds validieren.
- Alle Systeme einzeln anzeigen/ausblenden; mehrere Strukturen wählen, isolieren, transparent schalten, Such-/Konzeptzuordnung kontrollieren.
- Male/Female als zwei verschiedene Datensätze behandeln; weibliche borrowed bones und donor muscles eindeutig sichtbar und mit Hinweis versehen.
- Speicher, GPU-/Mobile-Performance, Downloadabbruch, Offline, WebGL-Verlust und Ressourcen-Cleanup testen.
- Anatomische Bezeichnungen und wissenschaftliche Verwendung fachlich prüfen; die Modelle bleiben Bildungs-/Visualisierungsdaten, kein klinisches Diagnosewerkzeug.
- Erst nach bestandenem Viewer-/Daten-/Lizenztest auf den aktuellen \`H.Anatomy3D\`-Launcher umstellen. Den bisherigen 11-Wirbel-Viewer als Fallback behalten, bis der neue Haupt-Viewer stabil ist.

**Entscheidung:** Human-Atlas ist nach bisheriger Recherche die detaillierteste und klarste offene männliche Ganzkörper-Datenbasis. Die weibliche Referenz ist hilfreich, aber in mehreren Regionen ausdrücklich unvollständig. HalDo muss dies genauso offen zeigen und die fehlenden female-specific Strukturen als offene Arbeit führen.


## 11. HalDo-Pfadkorrektur und CI-Nachweis (04.12.2026)

- Der weibliche Profilpfad ist in der einzigen kanonischen Datei models/catalog.js auf den tatsächlich vorhandenen verschachtelten Ordner ./models/adult_male/adult_female korrigiert.
- Die sieben byteidentischen Root-Spiegeldateien (base-bones.js, catalog.js, custom-loader.js, extended-bones.js, loader.js, package.js, procedural.js) wurden nach Referenzprüfung entfernt. Die sieben kanonischen Module bleiben unter models/.
- scripts/test-anatomy-model-catalog-paths.mjs prüft nun ausschließlich den kanonischen models/-Satz und verhindert die Wiedereinführung der Root-Duplikate.
- Die Inventar-/Anatomie-Hauptprüfung [#47263191723](https://github.com/haldoaios-Official/HalDo/actions/runs/47263191723) wurde erfolgreich mit allen Schritten abgeschlossen. Der neue Pfadtest, der Anatomy-Launcher-Vertrag, der 3D-Viewer-Browsertest, System Center und Jarvis-/Memory-Regressionsprüfungen sind darin enthalten.

**Grenze des Nachweises:** Der erfolgreiche Test belegt die aktuellen Pfade und den bestehenden 11-Modell-Viewer. Er belegt weder die vollständige Körperabdeckung noch den Human-Atlas- oder Open-Anatomy-Import; beide Körperkandidaten sind noch nicht in HalDo geladen.


---

## 12. Nutzerpräzisierung 04.12.2026 – sichtbarer vollständiger menschlicher 3D-Körper

Die Nutzeranforderung wird hier nochmals als konkreter Viewer- und Datenumfang festgehalten. Die bisherige Wirbelsäulenansicht genügt ausdrücklich nicht.

### 12.1 Körperprofile und sichtbare Zustände

Der Viewer soll nachweislich zusammenhängende Körperprofile bereitstellen:

- erwachsener Mann und erwachsene Frau;
- äußere Ganzkörperansicht mit Haut;
- Haut ausgeschaltet bzw. transparent, sodass innere Schichten sichtbar werden;
- Unterhaut/Fett und Faszien, sofern passende Geometrie vorhanden ist;
- oberflächliche und tiefe Muskulatur;
- vollständiges Skelett, einzelne Knochen und Gelenke;
- innere Organe und Organsysteme;
- Blutgefäße, Herz und Kreislauf;
- Gehirn, Rückenmark und Nerven;
- Lymph-, Hormon- und Sinnesorgane;
- reproduktive Anatomie in fachlich passenden Profilen und mit geeigneter Sichtbarkeits-/Privatsphäre-Steuerung.

Die Darstellung muss Schichten korrekt im selben anatomischen Koordinatensystem überlagern. Jede Schicht ist einzeln ein-/ausblendbar, isolierbar, transparent schaltbar und auf die Ausgangsposition zurücksetzbar. Ein bloßes Umschalten zwischen voneinander losgelösten Einzelbildern ist keine vollständige geschichtete Anatomie.

Kinder-, Säuglings- und Neugeborenenmodelle erhalten getrennte, altersgerechte Datensätze. Ein Erwachsenenmodell darf nicht skaliert und als kindliche Anatomie ausgegeben werden.

### 12.2 Der persönliche HalDo-Männerkörper

Gewünschtes Ergebnis ist eine männliche 3D-Lernfigur mit wiedererkennbaren persönlichen Gesichtszügen aus den freigegebenen Referenzfotos. Die technische Umsetzung bleibt zweischichtig:

1. Anatomisch fundierter männlicher Ganzkörper mit dokumentiertem Datenursprung und Lizenz.
2. Getrennte persönliche Kopf-/Gesicht-/Haar-/Bart-Avatar-Schicht.

Die Fotos dürfen die sichtbare Identität des Lernbegleiters beeinflussen, nicht aber innere Organe, Knochenmaße oder andere anatomische Daten erfinden. Der Lernbegleiter ist kein Körperscan und keine persönliche Diagnosegrundlage. `logo.png` bleibt unverändert.

### 12.3 Konkret priorisierte Datenarbeit

Der recherchierte Human-Atlas ist zuerst als isolierter, lokaler Integrationskandidat zu prüfen: 2.234 männliche BodyParts3D-Meshes, 3.432 FMA-Konzepte, 15 Systeme und 15 Chunks laut Quellprojekt. Die männliche Datenbasis ist die erste vertikale Produktstrecke. Die weibliche Human-Atlas-Referenz hat eigene Lücken und gemischte Herkunft einzelner Knochen-/Muskelgruppen; diese Gruppen müssen in der UI getrennt markiert und standardmäßig kontrolliert sichtbar gemacht werden. Keine Vermischung zu einem scheinbar vollständigen Originaldatensatz. Quellen: https://github.com/slorksmo/Human-Atlas und https://humanatlas.io/3d-reference-library

BodyParts3D gibt die Datenlizenz aktuell als CC BY 4.0 an und verlangt Attribution: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html. Die Lizenz muss im übernommenen Assetbestand und in der HalDo-Quellenansicht erhalten bleiben. Jede zusätzliche Quelle wird assetgenau geprüft.

### 12.4 Nächste technische Prüfschritte

1. Unveränderlichen Quellcommit pinnen und alle verwendeten Dateien/Attributionen inventarisieren.
2. Alle Atlas-Metadaten, FMA-IDs, Chunk-Offsets, Bounds, Meshes und Prüfsummen validieren.
3. GZIP-/Mesh-Dekodierung und Speicher-/GPU-Ressourcen testen.
4. Eine isolierte HalDo-Viewer-Strecke mit männlichem Körper, Auswahl, Suche und Layer-Toggles bauen.
5. Haut, Skelett, Muskeln, Organe, Gefäße, Nerven und Gelenke einzeln gegen Strukturmatrix prüfen.
6. Ladefortschritt, Abbruch, Offline, WebGL-Verlust, Profilwechsel und Cleanup prüfen.
7. Erst nach bestandener Browser-/Mobil-/Lizenzprüfung den Haupt-Viewer ersetzen; die aktuelle Teilansicht bis dahin als Fallback erhalten.

**Freigabegrenze:** Eine sichtbare Ganzkörperoberfläche allein genügt nicht. Für jede beworbene Schicht müssen echte, zuordenbare Meshes und eine Quellenkette vorhanden sein. Fehlende Organe/Strukturen bleiben sichtbar als fehlend. Die App bleibt bis zur Strukturabdeckung und fachlichen Prüfung unvollständig.


---

## 12. Nutzerpräzisierung 04.12.2026 – sichtbarer vollständiger menschlicher 3D-Körper

Die Nutzeranforderung wird hier nochmals als konkreter Viewer- und Datenumfang festgehalten. Die bisherige Wirbelsäulenansicht genügt ausdrücklich nicht.

### 12.1 Körperprofile und sichtbare Zustände

Der Viewer soll nachweislich zusammenhängende Körperprofile bereitstellen:

- erwachsener Mann und erwachsene Frau;
- äußere Ganzkörperansicht mit Haut;
- Haut ausgeschaltet bzw. transparent, sodass innere Schichten sichtbar werden;
- Unterhaut/Fett und Faszien, sofern passende Geometrie vorhanden ist;
- oberflächliche und tiefe Muskulatur;
- vollständiges Skelett, einzelne Knochen und Gelenke;
- innere Organe und Organsysteme;
- Blutgefäße, Herz und Kreislauf;
- Gehirn, Rückenmark und Nerven;
- Lymph-, Hormon- und Sinnesorgane;
- reproduktive Anatomie in fachlich passenden Profilen und mit geeigneter Sichtbarkeits-/Privatsphäre-Steuerung.

Die Darstellung muss Schichten korrekt im selben anatomischen Koordinatensystem überlagern. Jede Schicht ist einzeln ein-/ausblendbar, isolierbar, transparent schaltbar und auf die Ausgangsposition zurücksetzbar. Ein bloßes Umschalten zwischen voneinander losgelösten Einzelbildern ist keine vollständige geschichtete Anatomie.

Kinder-, Säuglings- und Neugeborenenmodelle erhalten getrennte, altersgerechte Datensätze. Ein Erwachsenenmodell darf nicht skaliert und als kindliche Anatomie ausgegeben werden.

### 12.2 Der persönliche HalDo-Männerkörper

Gewünschtes Ergebnis ist eine männliche 3D-Lernfigur mit wiedererkennbaren persönlichen Gesichtszügen aus den freigegebenen Referenzfotos. Die technische Umsetzung bleibt zweischichtig:

1. Anatomisch fundierter männlicher Ganzkörper mit dokumentiertem Datenursprung und Lizenz.
2. Getrennte persönliche Kopf-/Gesicht-/Haar-/Bart-Avatar-Schicht.

Die Fotos dürfen die sichtbare Identität des Lernbegleiters beeinflussen, nicht aber innere Organe, Knochenmaße oder andere anatomische Daten erfinden. Der Lernbegleiter ist kein Körperscan und keine persönliche Diagnosegrundlage. `logo.png` bleibt unverändert.

### 12.3 Konkret priorisierte Datenarbeit

Der recherchierte Human-Atlas ist zuerst als isolierter, lokaler Integrationskandidat zu prüfen: 2.234 männliche BodyParts3D-Meshes, 3.432 FMA-Konzepte, 15 Systeme und 15 Chunks laut Quellprojekt. Die männliche Datenbasis ist die erste vertikale Produktstrecke. Die weibliche Human-Atlas-Referenz hat eigene Lücken und gemischte Herkunft einzelner Knochen-/Muskelgruppen; diese Gruppen müssen in der UI getrennt markiert und standardmäßig kontrolliert sichtbar gemacht werden. Keine Vermischung zu einem scheinbar vollständigen Originaldatensatz. Quellen: https://github.com/slorksmo/Human-Atlas und https://humanatlas.io/3d-reference-library

BodyParts3D gibt die Datenlizenz aktuell als CC BY 4.0 an und verlangt Attribution: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html. Die Lizenz muss im übernommenen Assetbestand und in der HalDo-Quellenansicht erhalten bleiben. Jede zusätzliche Quelle wird assetgenau geprüft.

### 12.4 Nächste technische Prüfschritte

1. Unveränderlichen Quellcommit pinnen und alle verwendeten Dateien/Attributionen inventarisieren.
2. Alle Atlas-Metadaten, FMA-IDs, Chunk-Offsets, Bounds, Meshes und Prüfsummen validieren.
3. GZIP-/Mesh-Dekodierung und Speicher-/GPU-Ressourcen testen.
4. Eine isolierte HalDo-Viewer-Strecke mit männlichem Körper, Auswahl, Suche und Layer-Toggles bauen.
5. Haut, Skelett, Muskeln, Organe, Gefäße, Nerven und Gelenke einzeln gegen Strukturmatrix prüfen.
6. Ladefortschritt, Abbruch, Offline, WebGL-Verlust, Profilwechsel und Cleanup prüfen.
7. Erst nach bestandener Browser-/Mobil-/Lizenzprüfung den Haupt-Viewer ersetzen; die aktuelle Teilansicht bis dahin als Fallback erhalten.

**Freigabegrenze:** Eine sichtbare Ganzkörperoberfläche allein genügt nicht. Für jede beworbene Schicht müssen echte, zuordenbare Meshes und eine Quellenkette vorhanden sein. Fehlende Organe/Strukturen bleiben sichtbar als fehlend. Die App bleibt bis zur Strukturabdeckung und fachlichen Prüfung unvollständig.

## 13. Bereinigung identischer Root-Spiegelmodule (04.12.2026)

Ein Git-Blob-Vergleich hat sieben Anatomie-Hilfsmodule im Repository-Root und unter models/ als byteidentische Paare nachgewiesen. Code-/Referenzsuche ergab keine produktive Einbindung der Root-Kopien: index.html lädt sie nicht, und außerhalb der Root-Kopien selbst sowie des alten Pfadtests gab es keine Verbraucher. Die Root-Loader referenzierten jeweils nur die ebenfalls gespiegelte Root-Variante von catalog.js/package.js.

| Entfernte Root-Datei | Kanonische Datei | Identischer Git-Blob-SHA |
|---|---|---|
| base-bones.js | models/base-bones.js | f87c95f8bed13cbcdfb4e499bd502023f0bf0f0a |
| catalog.js | models/catalog.js | 462a7017c08c75abe66012fad4facf1554f86204 |
| custom-loader.js | models/custom-loader.js | 396968e753bfa9536f8149a30007d97297e35cd0 |
| extended-bones.js | models/extended-bones.js | 7546b9d197138038ae6845178ea5f4f97107dd39 |
| loader.js | models/loader.js | 3bb0df33dd635e5fbccece062b3e3eef3149d829 |
| package.js | models/package.js | 3a29cb78d9c695fb886ff503ca979f74deedba23 |
| procedural.js | models/procedural.js | e9f001362a825046d6b1091d410f468bbbd3bd02 |

Die kanonischen Module unter models/ behalten ihre relativen Imports (./catalog.js, ./package.js). Der Anatomy-Pfadtest liest jetzt nur noch diesen Satz und verlangt ausdrücklich, dass die sieben Root-Spiegeldateien nicht wieder auftauchen.

**Wichtige Grenze:** Die Bereinigung vereinheitlicht die Helfermodule, integriert den Modell-Loader aber noch nicht in den Haupt-Viewer. `models/manifest.json` und `models/sources.json` fehlen weiterhin. Der bisherige v151-Laufzeitblock wurde am 04.12.2026 ohne Änderung seiner Implementierung aus `index.html` in die einzige Quelle `HalDo/apps/anatomy/haldo-anatomy.js` verschoben; `index.html` lädt diese Datei genau einmal synchron. Die bisherigen `H.Anatomy3D`- und `H.Arztbuch.open`-Einstiege bleiben erhalten. Dies ist eine Quellordner-/Single-Source-Migration, noch keine Vollständigkeitsfreigabe. Der detaillierte männliche Ganzkörperatlas, weiche Gewebe, Organe sowie vollständige weibliche und altersgerechte Profile bleiben offen.


## 14. Kanonischer Anatomie-App-Quellpfad (04.12.2026)

Der bisherige v151-Stabilisierungslaufzeitblock wurde aus der Hauptdatei herausgelöst und als **eine** klassische JavaScript-Quelle unter `HalDo/apps/anatomy/haldo-anatomy.js` abgelegt. An der bisherigen Stelle im `<head>` lädt `index.html` die Datei mit genau einem parser-blockierenden `<script src>`; dadurch bleiben Script-Reihenfolge, globale HalDo-Abhängigkeiten und relative GLB-Pfade zur Pages-Wurzel unverändert.

Der Runtime-Code wird nicht parallel inline gehalten. Der Arztbuch-Einstieg wird weiterhin über `H.Arztbuch.open = H.Anatomy3D.open` bedient. Das ist nur Rückwärtskompatibilität, keine Fertigmeldung der separaten Arztbuch-Migration.

Der neue Ordner enthält ein README mit Funktionsumfang und Grenzen. Launcher-/Modellpfadtests lesen die kanonische Datei direkt; die echte Chromium-Prüfung lädt weiterhin die Haupt-Shell. Die Teilbibliothek bleibt auf 11 lokale Wirbelsäulen-Knochenmodelle begrenzt, bis ein geprüftes Manifest, Quellen-/Lizenzregister und echte Körper-/Organ-/Weichteilmodelle verfügbar sind.


## 15. Quellraum-erhaltene 179-Teil-Knochenreferenz (05.12.2026)

### Ziel dieses Integrationsschritts

Der direkte HalDo-3D-Anatomie-Start soll nicht länger nur einen einzelnen Halswirbel öffnen. Als nächste reale Datenstufe wird ein zusammengesetztes Knochen-Referenzmodell aus den vorhandenen lokalen GLB-Dateien aufgebaut. Dieses Modell ist bewusst als Knochenbestand gekennzeichnet und ersetzt weder den geplanten Human-Atlas-Adapter noch einen vollständigen Gewebe-/Organatlas.

### Katalog und Quelle

- models/skeleton-catalog.json erfasst 179 direkte GLB-Dateien aus models/adult_male/.
- Die Einträge sind den neun sichtbaren Regionen Schädel, Wirbelsäule, Brustkorb, Schultergürtel, Arme, Hände, Becken, Beine und Füße zugeordnet.
- Die GLB-Extras enthalten einen älteren Quellverweis auf yamz8/human-body-simulator mit source_commit e6570d72bc74f044439798e8503d02e91b87b1ea. Diese Revision ließ sich im aktuellen Upstream-Repository nicht auflösen. Das derzeit erreichbare Upstream-README nennt das Skeleton als Open3Dmodel (Open3Dmodel Create / anatomytool.org) und bestätigt CC BY-SA 4.0. Der neue Katalog verwendet deshalb die tatsächlich erreichbare Upstream-Datei auf main, führt den alten Extras-Wert nur als ungeklärte historische Metadatenangabe und kennzeichnet den darin enthaltenen SHA-256-Wert ausdrücklich als nicht unabhängig neu berechnet.
- Die GLB-Extras dokumentieren getrennte Bone_ID-Meshes, entfernte Normal-Texturen und teilweise gespiegelte linke Strukturen. Die Quellenangabe und Lizenz müssen in der UI und bei jeder Weiterverteilung sichtbar bleiben.

### Technische Integrationsentscheidung

Der neue Laufzeitbaustein HalDo/apps/anatomy/skeleton-atlas.js lädt den Katalog lokal und setzt jede GLTF-Szene unverändert in eine ihrer anatomischen Regionsgruppen ein. Die einzelnen GLB-Szenen werden weder neu zentriert noch einzeln skaliert. Die Kamera wird ausschließlich auf die gemeinsame Gesamtgruppe ausgerichtet. Damit wird der im GLB-Quellraumaudit beschriebene gemeinsame Koordinatenraum respektiert.

Der vorhandene Einzelmodell-Viewer unter HalDo/apps/anatomy/haldo-anatomy.js bleibt als eigener Inspektor erreichbar. Die sichtbare Anatomy-App startet nun über H.Anatomy3D.open3D() die zusammengesetzte Knochenreferenz. Suche, Auswahl, Hervorhebung, Isolation, neun Regions-Layer, Reset und Vollbild sind im neuen Viewer vorgesehen.

### Unveränderte Freigabegrenzen

- Die 179 Dateien sind ein erwachsener männlicher Knochen-Referenzsatz, keine 179 unabhängig validierten Patienten-/Spenderprofile.
- Das Modell ist kein vollständiger Weichteil-, Muskel-, Haut-, Organ-, Gefäß- oder Nervenatlas.
- Die weiblichen GLBs bleiben eine getrennte Referenz. Die bisherige Stichprobe belegt für mindestens einzelne Assets eine proportionale Ableitung aus männlichen GLBs; daraus darf keine unabhängig validierte weibliche Gesamtanatomie abgeleitet werden.
- Kinder-, Säuglings- und Neugeborenenmodelle sind nicht vorhanden und bleiben nicht freigegeben.
- Gemeinsamer Quellraum bedeutet noch keine fachlich bestätigte Gelenkpassung, klinische Maßhaltigkeit oder vollständige Anatomie.

### Abnahme in diesem Schritt

Die Integration erhält eigene Contracts für alle 179 lokalen Pfade, eindeutige IDs, Quellen-/Lizenzfelder, unveränderte Quelltransforms, Launcher-Übergabe, vollständiges Laden, WebGL-Anzeige, Suche, Auswahl, Isolation und Regions-Layer. Der Status bleibt PARTIAL, bis die tatsächlichen Browserläufe grün sind und die zusätzliche fachliche Registrierung überprüft wurde. Der Human-Atlas-Binäradapter, seine 30 Chunks und die vollständige Schicht-/Organabdeckung bleiben separate nächste Arbeitspakete.


## 16. Git-tree-verifiziertes GLB-Dateiinventar (06.12.2026)

**Branch:** `feature/anatomy-glb-asset-inventory-20261206`  
**Inventar:** `models/asset-inventory.json`  
**Prüfskript:** `scripts/test-anatomy-asset-inventory.mjs`

Der unveränderliche GitHub-Git-Tree-Snapshot von Main-Commit `a7f41879d0ac1695e8a7b0e33f188d41275ce27b` und Git-Tree-SHA `282a09909fe659e6768ff2ad0388fdf8604f8c8f` war vollständig (nicht abgeschnitten) und enthält genau **537 GLB-Dateien**. Davon liegen 536 unter `models/`; eine weitere GLB-Datei ist die separate Root-Referenz `female-base-mesh-base_female.glb`.

| Pfadgruppe | Dateien | Tatsächliche Aussage |
|---|---:|---|
| `models/adult_male/` (direkte Dateien) | 179 | Männlicher Knochen-Referenzsatz; nur Knochen |
| `models/adult_male/adult_female/` (direkte Dateien) | 179 | Weiblich benannter Ordner; nicht unabhängig als weibliche Stichprobe validiert |
| `models/adult_male/adult_female/baby.glb/` (verschachtelte Dateien) | 178 | Verzeichnis mit Einzelteilen; Alterszuordnung nicht nachgewiesen |
| `female-base-mesh-base_female.glb` | 1 | Separates weibliches Rig-/Körper-Referenzasset; nicht automatisch zu den Knochen registriert |

Das JSON erfasst für jedes Asset den vollständigen Repository-Pfad, die Dateigröße, den Git-Blob-SHA, den Pfadklassifikator und – ausschließlich beim männlichen Knochensatz – die Region-/Seitenangaben aus dem bestehenden Skelettkatalog. **Alle 179 männlichen Einträge stimmten beim Aufbau exakt mit dem Skelettkatalog überein: Dateipfad, Byte-Größe, Git-Blob-SHA, Region und Seite (179/179).**

Der neue CI-Test prüft im Checkout jede der 537 Dateien gegen den tatsächlichen Dateipfad, die Byte-Größe und `git rev-parse HEAD:<path>`. Er vergleicht zusätzlich die 179 männlichen Datensätze mit dem `skeleton-catalog.json`, prüft die 179 weiblich benannten Dateinamen als Inventarfakt und hält die 178 `baby.glb/`-Einträge ausdrücklich als nicht altersvalidiert fest.

**Begrenzung:** Git-Blob-SHA ist eine Git-Objektkennung (SHA-1), keine neu berechnete SHA-256-Prüfsumme. Dieser Inventarschritt dekodiert keine GLB-Geometrie, liest keine neuen Koordinaten aus, validiert keine Topologie und prüft nicht alle eingebetteten Lizenz-/Generator-Extras. Die weibliche Beispielprovenienz aus `left_coxal.glb` wird nicht auf andere Dateien übertragen. Der Schritt erzeugt bewusst noch keine `models/manifest.json` oder `models/sources.json` und schaltet den Loader nicht in den Haupt-Viewer. Diese Paketfreigabe bleibt blockiert, bis per Datei Herkunft, Lizenz und Profilzuordnung ausreichend geprüft wurden.

**Nächster technischer Schritt:** die 179 weiblich benannten und 178 im `baby.glb/`-Verzeichnis liegenden Assets anhand ihrer einzelnen GLB-Extras/Generatoren/Lizenzen gruppieren; danach eine per-Datei-Provenienzmatrix für die männliche Quelle und echte Herkunftsabstufungen erstellen. Erst auf Basis dieser Matrix wird entschieden, ob und wie ein Manifest samt Quellenregister für einzelne Profile freigegeben werden kann.


## 17. Eingebettete GLB-Provenienz – Stichprobenbefund und Profilgrenzen (06.12.2026)

Die sechs Stichproben in `models/asset-inventory.json` und Abschnitt 8 von `models/PROFILE_PROVENANCE_AUDIT_2026-12-06.md` wurden direkt aus dem GLB-JSON-Chunk ausgelesen und durch `scripts/test-anatomy-asset-inventory.mjs` reproduzierbar abgesichert.

- Drei weiblich benannte Dateien (left_coxal, right_femur, left_clavicle) deklarieren Blender-Visualadaptionen aus `adult_male`, nicht unabhängige Präparate.
- Zwei Teile unter `baby.glb/` tragen `profileId: neonate`, zugleich aber `adapted_from: adult_male` plus den ausdrücklichen Hinweis „not a validated specimen or morphometric model“. Das Neonatenprofil bleibt daher nicht freigegeben.
- Die männliche Stichprobe `left_coxal.glb` deklariert `mirrored_from_right: true`; ihr Mesh-Node enthält eine negative X-Skalierung. Diese konkrete Datei dokumentiert eine Spiegelungsableitung.
- Die eingebettete male-source-Revision `e6570d72...` und die später im Katalog geprüfte Revision `e4d76fbb...` sind unterschiedliche Kennungen und werden nicht gleichgesetzt.

Nur die sechs benannten Dateien wurden in diesem Schritt metadata-seitig geprüft; es gibt daraus keine Aussage über die verbleibenden 531 GLBs. Die Koordinaten-/Draco-/Geometrievalidierung, die per-Datei-Lizenzmatrix und eine unabhängige weibliche oder neonatale anatomische Validierung bleiben offen. Die bestehenden Adult-female- und Neonate-Profile bleiben ausdrücklich `partial` bzw. `not_provided`.


## 18. Schädel-Quellraum vom zusammengesetzten Körperrahmen getrennt (06.12.2026)

### Befund auf main

Der GLB-Quellraum-Audit belegt, dass `models/adult_male/skull.glb` ein separates lokales Koordinatenfenster besitzt (Y ungefähr 0 bis 0,253), während die untersuchten Rumpf-/C1-Knochen um Y ungefähr 1,5 liegen. Der Unterkiefer `mandible.glb` liegt dagegen im Körperrahmen. Ein gemeinsames Anzeigen des Schädel-GLB zusammen mit den 178 übrigen Referenzteilen ohne nachgewiesene Registrierung wäre irreführend.

### Runtime-Änderung

- Der Katalog markiert ausschließlich `skull.glb` mit `coordinateFrame: local-unregistered`.
- Die 179 GLB-Dateien bleiben unverändert und werden weiterhin inventarisiert und geladen.
- 178 Teile bleiben im adult-male-Körperrahmen; die separate Schädeldatei wird in einer eigenen, standardmäßig ausgeblendeten Three.js-Gruppe gehalten.
- Eine eigene Vorschau blendet den Körperrahmen exklusiv aus, sperrt dessen Layer-Steuerung und passt die Kamera ausschließlich an die lokale Schädelgruppe an. Beim Ausschalten werden die vorherigen Körper-Layer wiederhergestellt.
- Der Unterkiefer bleibt im Körperrahmen. Kein geschätzter Offset und keine erfundene Koordinaten-/Transformationsmatrix wird eingesetzt.

### Tests und Grenzen

Die statische Katalogprüfung sichert die einzelne unregistrierte Schädeldatei und den Körperrahmen-Unterkiefer ab. Der Chromium-Test prüft das Laden von 179/179 Dateien, die standardmäßig ausgeschaltete Schädelvorschau, die exklusive Quellraumumschaltung, die Wiederherstellung der Körper-Layer und die bestehende Auswahl-/Isolationsbedienung.

Diese Änderung ist ein Quellraum-Sicherheitsfix, keine anatomische Registrierung und keine Vollkörperfreigabe. Für die spätere Integration bleiben Foramen-magnum- und beidseitige Okzipitalkondylen-Landmarken, ihre Korrespondenzen im Zielatlas, eine unabhängig geprüfte Transformationsmatrix, Residuen und eine fachliche Sichtprüfung erforderlich. Haut, vollständige Muskulatur, Organe, Gefäße, Nerven, Bindegewebe sowie unabhängige weibliche und pädiatrische Profile bleiben offene Arbeit.


## 19. Landmarken-Registrierungswerkzeug – nur Kandidatenrechnung, keine Anatomiefreigabe (06.12.2026)

### Datenvorlage

`models/registration/skull-c1-landmark-annotations.template.json` bindet die Eingabe an die bereits inventarisierten Dateien `models/adult_male/skull.glb` und `models/adult_male/c1_atlas.glb` samt ihren Git-Blob-SHAs. Drei Quelllandmarken sind als leere Annotationsplätze vorgesehen: Foramen-magnum-Zentrum sowie linkes und rechtes Okzipitalkondylen-Zentrum. Die möglichen C1-Zielbeschreibungen sind ausdrücklich Kandidaten; `targetLandmarkId`, Messwerte und Methoden bleiben leer, bis die anatomische Entsprechung unabhängig bestätigt wurde.

### Rechnerischer Vertrag

`scripts/solve-anatomy-landmark-registration.mjs` berechnet nach belegter manueller Eingabe einen starren Least-Squares-Kandidaten nach Horn (Quaternion). Der Solver:
- verlangt mindestens drei nicht kollineare Landmarkenpaare;
- verlangt eindeutige Quell- und Ziel-IDs, dokumentierte Messmethoden und eine fachlich bestätigte Korrespondenz je Paar;
- verlangt explizite, belegte und identische Quelleinheiten; es gibt keine automatische Umrechnung;
- berechnet ausschließlich Rotation und Translation; Skalierung und Spiegelung sind ausgeschlossen;
- berichtet Rotationsdeterminante, Orthogonalitätsfehler, RMS- und Maximalresiduum sowie jedes Einzelresiduum;
- schreibt keine Datei, ändert keine GLB-Datei und wendet keine Matrix auf den Viewer an.

### Testgrenze

`scripts/test-anatomy-landmark-registration.mjs` prüft die Rechnung mit einem rein synthetischen CI-Fixture, dessen bekannte Drehung/Translation wiedergewonnen werden muss. Weitere Fälle prüfen unbekannte oder unterschiedliche Einheiten, nicht bestätigte Korrespondenzen, Kollinearität und doppelte Ziel-IDs. Diese Tests enthalten keine HalDo-Anatomiekoordinaten und sind kein biologischer Mess- oder Registrierungsnachweis.

**Aktueller fachlicher Status:** Die echte Schädelregistrierung bleibt offen. Der bestehende Audit deklariert die GLB-Koordinateneinheiten nicht ausdrücklich; deshalb bleibt die Vorlage leer und der Solver lehnt sie aktuell ab. Erst echte Mesh-/Landmarkenannotation, belegte Einheiten, bestätigte anatomische Korrespondenzen, Residuenprüfung und unabhängige Expertenabnahme können den nächsten Schritt ermöglichen.


## 20. Separater GitHub-Pages-Nachweis für Anatomie (06.12.2026)

Der neue Main-Push-Workflow enthält zusätzlich `scripts/test-anatomy-pages.mjs`. Der Test wartet auf die Veröffentlichung der vier kritischen Dateien (Hauptindex, Anatomie-Laufzeitmodul, 179-Einträge-Katalog und leere Landmarken-Vorlage), prüft deren Inhalt/Struktur und öffnet anschließend die tatsächliche Pages-Website in Chromium. Dort wird der angeheftete Anatomie-Launcher benutzt; die sichtbare 179er-Auswahlliste und der standardmäßig ausgeblendete unregistrierte Schädel werden geprüft.

Der Pages-Smoke-Test läuft nur bei `push` auf `main`, nicht bei Pull Requests, da PR-Code noch nicht Bestandteil der öffentlichen Pages-Veröffentlichung ist. Ein erfolgreicher lokaler CI-/Browser-Test allein wird weiterhin nicht als Deploymentnachweis gewertet.

 
## 21. Interaktive Landmark-Erfassung am echten GLB-Mesh (06.12.2026)

### Runtime

Der zusammengesetzte 3D-Viewer enthält jetzt einen eigenen, zunächst eingeklappten Landmark-Editor. Er arbeitet mit den bereits inventarisierten Dateien `models/adult_male/skull.glb` und `models/adult_male/c1_atlas.glb`; die Vorlagenbindung bleibt an deren festgehaltene Git-Blob-SHAs und Koordinatenrahmen gekoppelt.

- Die Quellaufnahme wird durch einen echten Three.js-Raycaster-Treffer auf Meshes aus `skull.glb` ausgelöst und mit `localSkullGroup.worldToLocal()` in den separaten Schädel-Quellrahmen zurückgeführt.
- Die Zielaufnahme wird auf Meshes aus `c1_atlas.glb` begrenzt und mit `assembly.worldToLocal()` im vorhandenen adult-male-Körperreferenzrahmen gespeichert.
- Im Aufnahmemodus fragt der Raycaster ausschließlich die Meshes des gerade erwarteten Assets ab. Ein Treffer auf einem anderen Körperteil kann daher keine Zielmessung überdecken oder versehentlich als C1-Punkt übernommen werden.
- Jeder Klick wird ausschließlich als Roh-Oberflächenhit gespeichert: eigener 3D-Vektor, Messart `single_surface_hit_not_center_or_centroid`, Mesh-UUID/-Name, Zeitstempel und Quellrahmen. Die Solver-Felder `sourceCoordinate`/`targetCoordinate` bleiben dabei ausdrücklich `null`. Ein einzelner Raycaster-Treffer ist weder Lochzentrum noch Flächenschwerpunkt oder anatomisches Landmarkenzentrum.
- Die drei Landmark-Paare bleiben Kandidaten. Ziel-ID, annotierende Person, Prüferangabe und fachliche Korrespondenz müssen manuell bestätigt werden. Die linearen Einheiten sind nach glTF 2.0 §3.4 auf m festgelegt und in der Oberfläche schreibgeschützt; diese Normeinheit ist keine Prüfung der biologischen Größenkalibrierung.
- JSON-Export und -Import sind vorhanden. Der Import prüft Schema, GLB-Pfad, Quell-SHA, Ziel-SHA, Koordinatenrahmen, Landmark-IDs und endliche 3D-Vektoren. Eine importierte Datei kann niemals `application.allowed: true` setzen.

### Browsernachweis und Grenzen

Der Chromium-Test in `scripts/test-anatomy-skeleton-browser.mjs` nimmt echte Quell- und Ziel-Oberflächenhits auf und prüft ihren JSON-Rundlauf. Er stellt zusätzlich sicher, dass die Solver-Landmarkkoordinaten leer bleiben, Rohhits in separaten Feldern gespeichert werden und manipulierte Einheiten- oder Rohhit-Metadatenimporte abgelehnt werden. Die Normeinheit m ist schreibgeschützt. Eine einzelne Rohhit-Paarung kann den Annotationsstatus nicht auf vollständig setzen; der Browser prüft außerdem die sichtbare 3D-Canvas.

Commit `4187ebb3484fbb27463f573749eaa6d60016f070` begrenzt zusätzlich die Raycast-Wurzeln auf das aktive Quell- oder Zielmesh. Der öffentliche GitHub-Pages-Smoke-Test in `scripts/test-anatomy-pages.mjs` prüft die Veröffentlichung des Editors, drei leere Kandidatenpaare, die schreibgeschützte glTF-Meterangabe und die sichtbare 3D-Canvas. Die Pages-Prüfung des letzten Härtungsschritts bleibt nach dem zugehörigen Main-Push maßgeblich.

**Kein Anatomie-Freigabestatus:** Die Einheiten m sind für die beiden fest gepinnten GLB-2.0-Dateien normativ begründet; die Norm garantiert jedoch nicht, dass die anatomischen Modelle morphometrisch korrekt oder biologisch maßstabsgetreu erstellt wurden. Die Oberflächenpunkte sind technische Mesh-Treffer, ihre anatomische Bedeutung ist damit nicht bewiesen. Es fehlen eine unabhängige Bestätigung der drei anatomischen Korrespondenzen, eine abgeschlossene Residuenbewertung und eine unabhängige Expertenabnahme. Der Solver bleibt deshalb für diese leere Vorlage gesperrt; eine Matrix wird weder auf Quelldateien noch auf den Viewer angewendet.


## 22. Normative Meter-Einheiten für die exakten Schädel-/C1-GLBs (07.12.2026)

### Format- und Assetnachweis

Die fehlende explizite units-Property in den GLB-JSON-Metadaten bedeutete nicht, dass glTF keine definierte Längeneinheit hat. Abschnitt 3.4 der offiziellen Khronos-glTF-2.0-Spezifikation legt normativ fest: Alle linearen Distanzen sind Meter. Die Regel ist Teil des Formatvertrags und kein aus Bounding-Boxen oder einer meter-like-Größenordnung abgeleiteter Schätzwert.

Für die zwei Dateien, die der Schädel-zu-C1-Registrierungsvorlage zugrunde liegen, wurden die vollständigen Dateibytes separat gelesen und geprüft:

| Rolle | Asset | GLB-Container | glTF asset.version | Byte-Länge | Git-Blob-SHA-1 |
|---|---|---:|---|---:|---|
| Quelle | models/adult_male/skull.glb | 2 | 2.0 | 8,959,044 | fc52a209894492a4824bae93b7274070ee89572f |
| Ziel | models/adult_male/c1_atlas.glb | 2 | 2.0 | 9,356 | b8da36b649f7254079a661b18876b58b816fb991 |

Bei beiden Dateien stimmten GLB-Magic, Container-Version, deklarierte Dateilänge, JSON-Chunk und glTF-Assetversion; die SHA-1-Werte stimmen mit den bereits in der Registrierungsvorlage gepinnten Git-Blob-IDs überein. Damit wird für genau diese beiden glTF-2.0-Assets die lineare Koordinateneinheit m verwendet. Die Vorlage hält für Quelle und Ziel denselben Wortlaut des Normnachweises fest.

### Laufzeit- und Importhärtung

- Die Vorlagenfelder source.units und target.units sind auf m gesetzt; der zugehörige Nachweis nennt Khronos glTF 2.0 §3.4 und die exakten Asset-Identitäten.
- Die Einheiten- und Nachweisfelder sind im Landmark-Editor schreibgeschützt.
- Der JSON-Import muss Einheiten und Nachweistext exakt mit der geladenen Vorlage abgleichen. Ein manipuliertes mm-Dokument wird abgewiesen.
- scripts/test-anatomy-registration-unit-evidence.mjs liest beide GLBs im CI-Checkout erneut, prüft Header/JSON/Assetversion und berechnet die Git-Blob-SHA-1 direkt aus den Binärbytes.
- Solver- und Browserregression prüfen weiter, dass Koordinaten und anatomische Korrespondenzen leer bleiben, bis sie manuell erfasst bzw. unabhängig bestätigt sind.

### Fachliche Grenze

Die glTF-Norm bestimmt, wie ein konformes Asset numerische lineare Koordinaten interpretiert. Sie beweist nicht, dass der Urheber die anatomische Vorlage korrekt skaliert hat, dass die Knochen morphometrisch validiert sind oder dass ein Landmark-Treffer tatsächlich das anatomisch richtige Zentrum/Fazettenareal repräsentiert. Die beiden exakten Assets erhalten daher die Einheit m; eine biologische Größenkalibrierung, anatomische Registrierung, klinische Eignung oder Freigabe wird dadurch nicht behauptet. Die restlichen 177 GLB-Teile des Knochenkatalogs werden durch diesen gezielten Schädel-/C1-Nachweis nicht automatisch mitvalidiert.


## 23. Roh-Oberflächenhits strikt von Solver-Landmarken trennen (07.12.2026)

### Korrektur der Messsemantik

Ein Raycaster-Treffer liefert einen Punkt auf der tatsächlich getroffenen Dreiecksoberfläche. Daraus folgt nicht automatisch ein anatomisches Foramen-Zentrum, ein Zentrum eines Wirbelkanals oder ein Flächenschwerpunkt einer Gelenkfläche. Deshalb werden diese Rohbeobachtungen nicht mehr in `sourceCoordinate` oder `targetCoordinate` abgelegt.

Die Registrierungsvorlage und Runtime führen die Daten getrennt:

- `sourceSurfaceHitCoordinate` / `targetSurfaceHitCoordinate` speichern nur die per Raycaster angeklickte Oberfläche einschließlich Typ, Mesh-ID, Mesh-Name, Zeitstempel und Provenienztext.
- `sourceCoordinate` / `targetCoordinate` bleiben ausschließlich für separat abgeleitete und fachlich bestätigte anatomische Landmark-Koordinaten reserviert.
- Der Solver akzeptiert ausschließlich `sourceMeasurementType` und `targetMeasurementType` gleich `expert_derived_landmark_coordinate`. Ein Roh-Oberflächenhit kann nicht direkt in den starren Fit gelangen.
- JSON-Import validiert die Trennung und verlangt für jeden Rohhit die vollständige Provenienz. Ein Rohhit kann nicht als berechnetes Zentrum oder Solver-Landmark umetikettiert werden.
- Die Runtime setzt beim Speichern eines Rohhits keinen abgeschlossenen Annotationszeitpunkt und wertet die Aufnahme nicht als Landmark-Abnahme.

### Regressionsvertrag

`scripts/test-anatomy-skeleton-browser.mjs` prüft echte Quell-/Zielhits, ihren getrennten Export und Reimport sowie die Ablehnung manipulierter Rohhit-Metadaten. `scripts/test-anatomy-landmark-registration.mjs` prüft sowohl das synthetische mathematische Fit-Fixture mit explizit abgeleiteten Koordinaten als auch, dass ein reiner Rohhit den Solver nicht passieren kann. `scripts/test-anatomy-pages.mjs` verlangt denselben semantischen Vertrag in der veröffentlichten Runtime.

**Status:** Die Oberfläche kann reale Mesh-Oberflächenpunkte dokumentieren. Eine Methode zum Bestimmen eines anatomischen Zentrums/Schwerpunktes ist noch nicht implementiert oder fachlich validiert. Deshalb bleiben die Solver-Koordinaten leer, die Registrierung ungeklärt und jede Transformationsanwendung gesperrt.


### CI- und Live-Pages-Abnahme (07.12.2026)

Der Main-Push-Lauf [#688](https://github.com/haldoaios-Official/HalDo/actions/runs/47718220354) ist mit **32/32 Schritten erfolgreich** abgeschlossen. Darin enthalten sind der synthetische Solver-/Fail-closed-Test, der exakte GLB-/Meter-Nachweis, der Browserlauf für die 179 geladenen GLB-Teile, die Rohhit-/JSON-Importregression und der öffentliche GitHub-Pages-Smoke-Test. Die Live-Seite hat den Landmark-Editor mit drei Kandidatenpaaren, schreibgeschützter glTF-Meterangabe und sichtbarer 3D-Canvas bestätigt.

Die Registrierung selbst bleibt ausdrücklich **nicht freigegeben**: Der Browserlauf bestätigt nur, dass echte Roh-Oberflächenhits erfasst und getrennt exportiert/importiert werden. Die drei Solver-Koordinaten und anatomischen Korrespondenzen bleiben leer. Es wurde keine Matrix berechnet oder angewendet.


### Farbige Anatomie und persönliches Profil (15.12.2026)

- Die vorhandene Knochen-Referenzoberfläche heißt in der App nun **Farbige Anatomie Pro Max Professionell**.
- Die Seitenleiste zeigt das persönliche HalDo-Originalporträt aus `assets/avatars/personal/haldo-portrait.webp`. Es ist ein 2D-Profilbild und ausdrücklich kein 3D-Gesichtsmesh.
- Region-, Pastell- und Kontrastmodus färben geklonte Anzeigematerialien der tatsächlich geladenen GLB-Meshes. Der Modus „Originalmaterial“ stellt die unveränderten Quellmaterialien wieder her.
- Die Farbauswahl wird unter `haldo_anatomy_color_palette_v2` gespeichert. Ein alter Farbwunsch wird übernommen, sofern er ein bekanntes Farbschema ist; ein früher gespeicherter „Originalmaterial“-Modus wird nicht als neue Standardansicht übernommen.
- Der Browser-Test prüft die Dekodierung des persönlichen Profilbildes, tatsächlich geladene Meshes und mindestens fünf unterschiedliche Materialfarben nach dem Farbwechsel.
- **Nicht durch diese Änderung abgedeckt:** ein geriggter 3D-Kopf mit dem persönlichen Gesicht, Haut, Muskeln, Faszien, Nerven, Gefäße, Organe sowie vollständige weibliche, schwangere, kindliche, Baby- und Neugeborenenmodelle. Die bestehende 179-GLB-Skelettreferenz bleibt eine Knochenreferenz; daraus wird keine vollständige Körperanatomie abgeleitet.
- **Abnahmestatus:** Diese Änderung bleibt bis zum erfolgreichen Chromium-/GLB- und Inventar-Workflow auf dem exakten PR-Head unfreigegeben. Ein grüner Einzeltest ersetzt weder fachliche Quellenprüfung noch reale Geräteabnahme.


# HalDo 3D Anatomie Pro Max – GLB-Bestandsaudit

**Repository:** `haldoaios-Official/HalDo`  
**Inventar-Basiscommit:** `162fcf71bb1f8bd5219861996725cad57e19a9aa`  
**Prüfdatum:** 03.12.2026  
**Status:** Git-Bestandsaufnahme; kein Nachweis klinischer Vollständigkeit.

## Ergebnis der Pfad- und Dateibestandsaufnahme

Der Git-Baum enthält **537 GLB-Dateien** mit insgesamt 36.41 MiB. Davon liegen 536 unter `models/`; eine weitere GLB-Datei liegt im Repository-Hauptverzeichnis.

| Pfadkandidat | GLB-Dateien | Größe | Status |
|---|---:|---:|---|
| `models/adult_male/` | 179 | 9.62 MiB | Ordnername als Profilkandidat, Inhalt nicht geprüft |
| `models/adult_male/adult_female/` | 179 | 11.27 MiB | verschachtelter Profilkandidat, nicht fachlich bestätigt |
| `models/adult_male/adult_female/baby.glb/` | 178 | 11.23 MiB | verschachtelter Profilkandidat; `baby.glb` ist Teil des Ordnerpfads |
| `female-base-mesh-base_female.glb` | 1 | 4.29 MiB | Root-Datei, Profilzuordnung ungeklärt |

In den drei Profilkandidaten wurden 179 unterschiedliche dateibasierte Strukturkennungen gefunden. Die Namen sind überwiegend Knochenbezeichnungen. **Dateiname bedeutet nicht, dass die GLB-Datei tatsächlich genau diese Anatomie enthält.**

Bei den wiederholten Dateinamen unterscheiden sich die Git-Blob-IDs zwischen den Profilordnern; es handelt sich also nicht um byte-identische Git-Dateiobjekte. Das sagt jedoch nichts darüber aus, ob die Modelle anatomisch richtig, vollständig, lizenziert oder zueinander passend sind.

## Konkrete Pfadprobleme im vorhandenen Katalog

`models/catalog.js` verweist derzeit auf diese Wurzeln:

- `adult_male` → `./models/adult_male`: vorhanden.
- `adult_female` → `./models/adult_female`: **nicht vorhanden**. GLB-Dateien mit diesem Ordnernamen liegen tatsächlich unter `./models/adult_male/adult_female`.
- `infant` → `./models/infant`: **nicht vorhanden**. Der entsprechende Pfadkandidat liegt unter `./models/adult_male/adult_female/baby.glb`.
- `neonate` → `./models/neonate`: **nicht vorhanden**; kein entsprechender GLB-Pfad im geprüften Baum.

Der Modell-Loader verwendet zusätzlich `models/manifest.json` und `models/sources.json`. Beide Dateien fehlen im geprüften Git-Baum. Damit sind der vorgesehene Manifest-/Quellregister-Ladeweg und die zugehörige Validierung nicht einsatzbereit.

## Bedeutung für die derzeitige 3D-Anatomie-App

Der aktive 3D-Viewer in `index.html` zeigt eine Auswahl von nur elf fest eingetragenen GLB-Pfaden. Der bestehende Browser-Test bestätigt, dass ein lokales Modell sichtbar geladen und mit dem Viewer bedient wird. Er bestätigt **nicht**, dass alle 179 Knochen-IDs je Profil geladen werden oder dass das gesamte menschliche Skelett, geschweige denn Muskeln, Organe, Gefäße, Nerven, Haut und Organsysteme, vollständig vorhanden sind.

Die reine Git-Bestandsaufnahme belegt zunächst nur Pfade, Dateigrößen und Git-Blob-IDs. Ergänzend wurde am 03.12.2026 ein separater Binärstruktur-Audit ergänzt:

- `scripts/audit-anatomy-glb-binaries.mjs` liest jede der 537 inventarisierten GLB-Dateien vollständig aus.
- Geprüft werden GLB-Magic, Version 2, deklarierte Dateilänge, Chunk-Grenzen, JSON-Chunk, glTF-Asset-Version, vorhandene Nodes/Meshes, Mesh-Primitive-Listen sowie grundlegende Node-/Child-/BufferView-Verweise und interne Buffer-Größen.
- Erfasst werden außerdem Node-Namen, Meshes, Materialien, Accessors, BufferViews, Buffers, Skins, Animationen, Erweiterungsnamen und Treffer zwischen Dateikennung und Node-Namen.
- Erfolgreicher CI-Nachweis auf Commit `c2dc656082eabb324f328ea2c297d81679741a00`: [App-Inventar-Lauf #249](https://github.com/haldoaios-Official/HalDo/actions/runs/47095971445). Alle **537/537** Dateien bestanden die strukturelle Prüfung.
- Gemessene Zusammenfassung: **1.238 Nodes**, **541 Meshes**, **536/536** Profil-Dateien mit exakter Dateikennung/Node-Namen-Übereinstimmung, keine solchen Abweichungen, **178** Draco-komprimierte Dateien, **1** Datei mit Skin und **0** Dateien mit Animationen. Die einzelne Root-Datei ohne Profilzuordnung ist nicht in den 536 Profil-Dateien enthalten.
- Das Maschineninventar hält diese Grenzen getrennt fest: `glbHeaderValidated` und `meshNodeInventoried` sind bestätigt; `profileMappingValidated`, `sourceAndLicenseValidated`, `geometryValidated`, `anatomicalCorrectnessValidated` und `clinicalReviewCompleted` bleiben ausdrücklich `false`.
- Dieser Test belegt **nur strukturelle Lesbarkeit und Referenzkonsistenz**. Er validiert weder die tatsächliche 3D-Geometrie und Maßeinheiten noch Profilzuordnung, Positionierung, anatomische Korrektheit, Urheber/Lizenz oder klinische Qualität. Ein passender Node-Name ist kein Anatomie-Nachweis.

## Nächste technische Prüfschritte

1. Den GLB-Binärstruktur-Audit in der CI auf dem jeweils aktuellen Commit ausführen; zusätzlich Bounds, Einheiten, Transformationen, Decoderanforderungen und tatsächliche Mesh-Geometrie je Modell prüfen.
2. Jedes der drei verschachtelten Dateisets auf Profilzugehörigkeit, Einheiten, Positionierung und anatomische Passform prüfen. Die Ordnernamen allein gelten nicht als Freigabe.
3. Urheber, Quelle, Lizenz, Version und Nutzungsrechte pro Asset nachweisen; unbekannte Angaben bleiben offen.
4. `models/manifest.json` und `models/sources.json` erst nach der Quellen- und Profilprüfung gemäß dem bestehenden Schema erzeugen.
5. Die vorhandenen Dateipfade des Katalogs korrigieren, anschließend den Loader auf ein ausgewähltes Profil testen und erst danach Modelle kombinieren.
6. Ein anatomisches Soll-/Ist-Inventar für Knochen, Muskeln, Nerven, Gefäße, Organe, Haut und weitere Gewebe aufbauen. Fehlende Systeme werden ausdrücklich als fehlend ausgewiesen.

## Dateien

- Maschinenlesbares Inventar: `models/asset-inventory.json`
- Inventar-Prüfskript: `scripts/test-anatomy-asset-inventory.mjs`
- GLB-Binärstruktur-Audit: `scripts/audit-anatomy-glb-binaries.mjs` (537 Dateien; CI-Nachweis siehe oben)

**Freigabestatus:** Die Anatomie bleibt eine teilweise integrierte 3D-Anwendung. Dieses Audit gibt weder Anatomie-Assets noch das vollständige HalDo 3D Anatomie Pro Max Professional frei.

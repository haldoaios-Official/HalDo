# Human-Atlas Adapter – erster Binärnachweis

**Stand:** 04.12.2026  
**Arbeitszweig:** `feature/human-atlas-binary-adapter`  
**Freigabestatus:** nicht freigegeben; noch nicht in `main` integriert.

## 1. Geprüfte Originalquelle

- Repository: https://github.com/slorksmo/Human-Atlas
- Quellstand der untersuchten Dateien: `5bb5713aab18d7fe9380c3339eb09f173491ea06`
- Manifest: `public/models/atlas.json`
- Manifest-Blob-SHA: `92970937560688ebb6a87684d8794265617cbc2a`
- Binärdatei: `public/models/body-8.bin`
- Binär-Blob-SHA: `0d33357f8ea6e9a50df28bc2bb6eccb9dd23c89b`

Das tatsächlich geparste Manifest enthält 2.234 Parts, 3.432 Concepts, 15 Chunks und 2.288.268 Dreiecke.

## 2. Eine reale Struktur – ausgewählt und aus dem Originalchunk dekodiert

| Feld | Originalwert |
|---|---|
| Part-ID | `FJ2428` |
| Name | Wall of ventricle |
| FMA-Konzept | `FMA13884` – wall of ventricle |
| System | `cardiac` |
| Chunk | 8 – `/models/body-8.bin` |
| Chunk-Größe | 4.028.452 Bytes |
| Vertex-Anzahl | 5.903 |
| Index-Anzahl | 24.708 |
| Dreiecke | 8.236 |

Bytebereiche (Offsets sind Byte-Offsets im unkomprimierten Chunk):

| Attribut | Offset | Länge |
|---|---:|---:|
| Positionen – Float32 × 3 × 5.903 | 3.203.040 | 70.836 Bytes |
| Normalen – Int16 × 3 × 5.903 | 3.273.876 | 35.418 Bytes |
| Indizes – Uint32 × 24.708 | 3.309.296 | 98.832 Bytes |

Alle drei Startoffsets sind 4-Byte-ausgerichtet. Die Bereiche überlappen sich nicht und liegen innerhalb der deklarierten Chunk-Größe.

## 3. Ergebnis der tatsächlichen Binärdatenprüfung

Der Originalchunk wurde als Binärinhalt bezogen und die ausgewählte Struktur anhand der Manifestoffsets ausgelesen.

- Tatsächliche Chunk-Größe entspricht exakt dem Manifest: 4.028.452 Bytes.
- 17.709 Positionswerte wurden als Float32 gelesen; alle sind endlich.
- 17.709 Normalenwerte wurden als Int16 gelesen; Wertebereich: -32.767 bis 32.767.
- 24.708 Indizes wurden als Uint32 gelesen; Wertebereich: 0 bis 5.902. Kein Index überschreitet die 5.903 Vertices.
- Die aus Float32-Positionen berechneten Grenzen weichen wegen der Float32-Darstellung maximal um rund 0,0000301 von den Manifestgrenzen ab; sie liegen innerhalb einer Toleranz von 0,00005.

**Das ist ein echter Nachweis für die Lesbarkeit dieser einen Originalstruktur aus dem Originalchunk.** Es ist noch kein Nachweis für die Darstellung im HalDo-Viewer und keine medizinische Vollständigkeits- oder Qualitätsfreigabe.

## 4. Adapter-Arbeitsstand

Im Arbeitszweig liegen:

- `models/human-atlas-adapter.js`: Manifestprüfung, Chunk-Laden, optionale GZIP-Dekompression, Bereichsprüfung und Dekodierung eines einzelnen Parts.
- `tests/human-atlas-adapter.test.mjs`: synthetische Fixture-Tests für gültige Daten und mehrere Fehlerfälle.

Die Fixture-Tests sind noch nicht in einer CI- oder HalDo-Buildumgebung ausgeführt worden. Der echte Originalchunk-Nachweis oben wurde separat durchgeführt und darf nicht als automatischer Testlauf des GitHub-Moduls ausgegeben werden.

## 5. Noch offen – keine Freigabe

1. Den eingecheckten Adapter in der tatsächlichen HalDo-Laufzeit ausführen.
2. Die Struktur `FJ2428` mit dem HalDo-Three.js-Viewer als auswählbares Mesh darstellen.
3. Sichtbarkeit, Auswahl, Kamera/Fokus, Ressourcenfreigabe und Ladefehler testen.
4. Quelle, Attribution und Lizenz pro eingebundenem Asset im HalDo-Quellenregister dokumentieren.
5. Erst danach weitere Parts und Chunks integrieren.

Bis diese Punkte nachgewiesen sind, bleibt die vollständige 3D-Anatomie ausdrücklich unfertig.

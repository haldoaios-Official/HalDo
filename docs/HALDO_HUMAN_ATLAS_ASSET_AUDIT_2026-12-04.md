# HalDo Human-Atlas – technische Modell- und Quellenprüfung

**Prüfdatum:** 04.12.2026  
**HalDo-Ziel:** HalDo 3D Anatomie Pro Max Professional  
**Quellrepository:** https://github.com/slorksmo/Human-Atlas  
**Geprüfter Quell-Commit:** `5bb5713aab18d7fe9380c3339eb09f173491ea06`  
**Status:** Metadaten-, Katalog-, Lizenz- und Architekturprüfung abgeschlossen; Binärdaten noch nicht lokal heruntergeladen oder byteweise validiert. Keine Integration und keine Freigabe.

## 1. Ergebnis in Kürze

Human-Atlas ist ein ernstzunehmender Kandidat für einen umfangreichen Anatomie-Viewer. Er ist **kein einzelnes GLB-Modell**, sondern ein eigener Datenvertrag aus JSON-Atlas-Katalogen und binären Geometrie-Chunks. HalDos vorhandener `models/loader.js` lädt GLB-Dateien mit Three.js/GLTFLoader und MeshoptDecoder. Er kann diese Atlas-Chunks daher nicht direkt laden. Für eine Übernahme braucht HalDo einen getrennten Atlas-Adapter oder eine bewusste Konvertierung in ein HalDo-eigenes, manifestiertes Format.

**Empfehlung:** Nicht den fremden React-Viewer kopieren. Die anatomischen Daten und die CC-BY-Attribution getrennt übernehmen und über einen eigenen, getesteten Adapter in HalDos bestehende Shell integrieren.

## 2. Kataloginventar (aus den veröffentlichten JSON-Dateien)

### Männliches Referenzprofil

Quelle: BodyParts3D 4.0.

- 2.234 Mesh-Parts, 3.432 anatomische Konzepte, 2.288.268 Dreiecke.
- 15 Systemgruppen:
  - Skeletal 296
  - Sensory 45
  - Nervous 139
  - Connective 40
  - Muscular 402
  - Arterial 639
  - Cardiac 23
  - Endocrine 4
  - Venous 404
  - Digestive 97
  - Respiratory 119
  - Lymphatic 3
  - Integumentary 5
  - Reproductive 12
  - Urinary 6
- Die Quelle bezeichnet dies als erwachsene männliche Referenzanatomie. Sie behauptet nicht, jede menschliche Struktur oder Variation abzudecken.

### Weibliches Referenzprofil

Quelle: Human Reference Atlas female v1.10, ergänzt durch separat gekennzeichnete Datensätze.

- 1.220 Mesh-Parts, 1.439 Konzepte, 2.765.488 Dreiecke.
- 18 System-/Darstellungsgruppen:
  - Integumentary 20
  - Sensory 46
  - Nervous 33
  - Brain 283
  - Muscular 16
  - Pregnancy 8
  - Reproductive 38
  - Digestive 84
  - Urinary 87
  - Cardiac 14
  - Arterial 53
  - Venous 57
  - Respiratory 70
  - Lymphatic 14
  - Skeletal 65
  - Connective 76
  - Borrowed male-derived bones 180
  - Donor lower-limb muscles 76
- Der veröffentlichte Katalog selbst bezeichnet die Skelett- und Muskelabdeckung als partiell.

**Wichtige Kennzeichnung:** 180 Knochenstrukturen stammen aus dem männlichen BodyParts3D-Referenzmodell. Weitere 76 Beinmuskelstrukturen stammen aus dem Visible Human Female / Andreassen-et-al.-Datensatz. Diese Gruppen müssen im HalDo-Viewer separat und sichtbar als übernommene Spenderstrukturen gekennzeichnet und standardmäßig unabhängig schaltbar sein. Das Profil darf nicht als vollständig eigenständiger weiblicher Körperscan oder vollständige weibliche Muskel-/Skelettanatomie bezeichnet werden.

## 3. Datenpaket und Größen

Beide Profile verwenden jeweils 15 binäre Geometrie-Chunks plus JSON-Katalog.

- Männlich: 15 Dateien `body-0.bin` bis `body-14.bin`; unkomprimierte Chunkgrößen laut Katalog insgesamt ca. 59,3 MB, gzip-Varianten insgesamt ca. 33,6 MB.
- Weiblich: 15 Dateien `female-0.bin` bis `female-14.bin`; unkomprimierte Chunkgrößen laut Katalog insgesamt ca. 60,3 MB, gzip-Varianten insgesamt ca. 38,0 MB.
- Die Zahlen sind aus den `bytes`/`gzipBytes`-Feldern der Kataloge aufsummiert, keine eigene Messung der heruntergeladenen Dateien.
- Die Kataloge enthalten pro Mesh u. a. stabile IDs, Namen, Konzept-IDs, Systemzuordnung, Chunkindex, Byte-Offsets, Vertex-/Indexzahlen und Bounds.
- Die Geometrie ist in den veröffentlichten Chunks gepackt; es handelt sich nicht um einzelne GLB-Dateien.

Die veröffentlichten Chunks sind im Quellrepository unter `public/models/` vorhanden. Die GitHub-Connector-Prüfung konnte die Textdateien und Git-Baum-Metadaten lesen, aber keine Binär-Chunks in den lokalen HalDo-Arbeitsbereich herunterladen. Daher wurden weder Binärsignaturen noch Offsets, Buffer-Längen, Indexgrenzen, Hashes oder tatsächliche Dekodierung durch HalDo unabhängig geprüft.

## 4. Lizenz- und Attribution

- Anwendungscode des Quellprojekts: MIT.
- Anatomische Daten: CC BY 4.0; die MIT-Lizenz des Codes lizenziert die Modelle ausdrücklich nicht.
- Männliche Geometrie: BodyParts3D 4.0, Database Center for Life Science.
- Weibliche Referenz: Human Reference Atlas / HuBMAP, 3D Reference Organ Set for Female v1.10; einzelne Strukturen aus v1.5 werden zur Wiederherstellung fehlender Beckenknochen verwendet.
- Weibliche untere Extremitäten: Andreassen et al. (2023), Visible Human Female, CC BY 4.0.
- Weibliche übernommene Knochen: BodyParts3D 4.0, CC BY 4.0.

Bei einer Übernahme muss HalDo die vollständige Attribution, Quell- und Versionsangaben, Anpassungshinweise und Lizenzlinks mit den Modellen ausliefern. Vor Veröffentlichung müssen die konkreten Datensatzbedingungen und jede eingebundene Datei am fest gepinnten Quellstand erneut geprüft werden.

Quellen:
- https://github.com/slorksmo/Human-Atlas
- https://github.com/slorksmo/Human-Atlas/blob/main/public/ATTRIBUTION.md
- https://creativecommons.org/licenses/by/4.0/
- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- https://humanatlas.io/3d-reference-library
- https://doi.org/10.1038/s41597-022-01905-2

## 5. Integrationskompatibilität mit HalDo

Der aktuelle HalDo-Hauptzweig hat:
- kanonischen Viewer: `HalDo/apps/anatomy/haldo-anatomy.js`;
- GLB-orientierten Loader: `models/loader.js`, der Three.js GLTFLoader plus MeshoptDecoder verwendet;
- Profilkatalog: `models/catalog.js`;
- derzeit 11 nachgewiesene lokale Wirbelsäulen-/Halswirbel-GLBs im integrierten Viewer.

Der Human-Atlas verwendet dagegen gepackte binäre Buffer mit Offsets in den JSON-Katalogen. Ein direkter Aufruf von `loadBoneModel()` ist dafür nicht passend.

**Benötigter HalDo-Adapter (noch nicht implementiert):**
1. Gepinnte männliche und weibliche Atlas-Kataloge als Datenquelle einlesen und streng validieren.
2. Binär-Chunks mit Größen-/Hashprüfung laden und die optionalen gzip-Daten sicher dekodieren.
3. Pro Mesh Positionen, Normalen und Indizes anhand der Katalog-Offsets in geprüfte TypedArrays überführen.
4. Mesh- und Konzept-IDs, Systemzuordnung, Bounds und Quellmetadaten unverändert nachvollziehbar halten.
5. Sichtbarkeit und Auswahl pro System und Struktur unterstützen; Spendergruppen als separate Layer kennzeichnen.
6. Speicherverbrauch begrenzen: Chunk-on-demand, Freigabe bei Profilwechsel, Abbruch bei App-Schließen und Fehlerbehandlung.
7. Keine Änderung an der vorhandenen GLB-Laufzeit, bevor der Atlas-Adapter isoliert nachweislich funktioniert.

## 6. Nächste technische Prüfschritte

- [ ] Quellrepository auf exakt gepinnten Commit lokal spiegeln; beide Atlas-JSON-Dateien und alle 30 Binär-Chunks laden.
- [ ] SHA-256-Prüfsummen für alle übernommenen Dateien erstellen und in HalDo-Quellenmanifest eintragen.
- [ ] Originale Chunklängen gegen Katalog-`bytes` prüfen; gzip-Varianten gegen `gzipBytes` prüfen.
- [ ] Alle Katalog-Offets, Vertex-/Indexzahlen, Buffergrenzen und Indizes gegen die realen Binärdaten validieren.
- [ ] HalDo-eigenen Atlas-Decoder isoliert testen, einschließlich kaputter/trunkierter Daten und fehlender Chunks.
- [ ] Ein erstes männliches Referenzprofil im Test-Viewer laden; Systemlayer, Einzelstruktur-Auswahl, Suche und Reset prüfen.
- [ ] Weibliches Profil separat prüfen; Borrowed- und Donor-Muscle-Layer sichtbar getrennt testen.
- [ ] Desktop-, Mobile-, Resize-, Speicher- und Fehlerfälle im Browser testen.
- [ ] Erst nach bestandenem Test den Adapter in die kanonische HalDo-Anatomie-Laufzeit integrieren.

## 7. Definition of Done

Die Quelle gilt erst als HalDo-integriert, wenn alle übernommenen Binärdateien lokal geprüft, gehasht, lizenziert und korrekt geladen werden; die Mesh-Zuordnung vollständig validiert ist; beide Profile im HalDo-Viewer bedienbar sind; die weiblichen Spendergruppen ehrlich gekennzeichnet bleiben; und Browser-/Regressionstests bestehen.

**Status am 04.12.2026:** Katalog- und Quellenprüfung abgeschlossen. Binärvalidierung, lokale Modellintegration, Browserprüfung und fachliche Abnahme sind offen. Keine Freigabe als vollständige A–Z-Anatomie.

**Qualitätsregel:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

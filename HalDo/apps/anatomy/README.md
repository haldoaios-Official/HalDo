# HalDo 3D Anatomie Pro Max Professionell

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
- Kamera-Fit erfolgt nur auf die zusammengestellte Gruppe. Damit bleiben die im GLB-Quellraumaudit dokumentierten gemeinsamen Körperkoordinaten erhalten.
- Sichtbarkeits-Layer: Schädel, Wirbelsäule, Brustkorb, Schultergürtel, Arme, Hände, Becken, Beine und Füße.
- Suche und Auswahl nach Einzelstruktur, Hervorhebung, Isolation einer Auswahl, Wiederherstellen aller Teile, Kamera-Reset und Vollbild.
- Fehlerhafte oder nicht ladbare GLBs werden gezählt und sichtbar gemeldet. Die Ansicht wird nur als vollständig geladene **Knochenreferenz** angezeigt, wenn 179/179 Dateien erfolgreich geladen wurden.
- Der Quellenhinweis und die im GLB-Metadaten dokumentierte Lizenz CC BY-SA 4.0 werden in der App angezeigt.

## Weiterhin ausdrücklich unvollständig

Der neue 179-Dateien-Bestand ist ein erwachsener männlicher Knochen-Referenzsatz, keine vollständige menschliche Anatomie. Es fehlen insbesondere echte Muskel-, Haut-, Organ-, Gefäß-, Nerven- und sonstige Weichteil-Meshes. Es ist kein unabhängig validiertes vollständiges weibliches Profil und es existieren keine freigegebenen Kinder-, Säuglings- oder Neugeborenenprofile.

Die 179 GLB-Teile stammen aus einem gemeinsamen Referenzkörper. Linksseitige Teile wurden in den Quelldaten teilweise gespiegelt. Die gemeinsame Quellraumpositionierung ist in `models/GLB_SOURCE_SPACE_AUDIT_2026-12-05.md` dokumentiert; die anatomische Gelenkpassung, klinische Maßhaltigkeit und fachliche Vollständigkeit sind damit noch nicht zertifiziert. Die erwachsenen weiblichen GLBs unter `models/adult_male/adult_female/` sind als eigener, teilweise proportional angepasster Kandidat getrennt zu behandeln.

Der Human-Atlas unter `HalDo/models/human-atlas/` ist weiterhin nur binär-strukturell geprüft. Seine 30 Chunks sind noch nicht in den Laufzeit-Viewer eingebunden. Der neue Knochen-Viewer behauptet deshalb keine Human-Atlas-, Organ- oder Ganzkörper-Weichteilintegration.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: eindeutige Laufzeitmodule, Hauptshell-Scriptpfade und Launcher-Vertrag.
- `scripts/test-anatomy-model-catalog-paths.mjs`: bestehende GLB-Einzelmodell-Pfade und Profilgrenzen.
- `scripts/test-anatomy-skeleton-catalog.mjs`: 179 eindeutige lokale Dateien, Regionen, Lizenz-/Quellenfelder und Transform-Vertrag.
- `scripts/test-anatomy-app-browser.mjs`: separater Einzelmodell-Inspektor, GLB-Wechsel und Fehler-Recovery.
- `scripts/test-anatomy-skeleton-browser.mjs`: echter Start aus der sichtbaren Hauptnavigation, Laden 179/179, Auswahl, Isolation, Layer und Kamera.

**Status:** zusammengesetzte 179-Teil-Knochenreferenz in der Test-/Integrationsstufe. Keine Freigabe als vollständiger anatomischer Atlas.


## Human-Atlas: erste isolierte C1-Laufzeitstruktur (05.12.2026)

Dieser Integrationsschritt ergänzt den bestehenden Einzelmodell-Viewer um genau eine quellengebundene Human-Atlas-Struktur: Atlas / erster Halswirbel C1 (FJ3176, FMA12519) aus BodyParts3D 4.0.

- Der HalDo-eigene Adapter validiert Manifest-IDs, Konzeptreferenzen, Chunk-Indizes, Bytebereiche, Ausrichtung, Dreiecksindizes und Geometrie-Bounds.
- Die lokale Testdatei wird ohne GLTFLoader decodiert: Float32-Positionen, normalisierte Int16-Normalen und Uint32-Indizes.
- Die Struktur wird im bestehenden Three.js-Viewer als isoliertes Einzelmesh angezeigt. Beim Wechsel zurück zu einem GLB werden Geometrie und Material freigegeben.
- Unit-Tests verwenden die echte, auf die Quelle zurückführbare C1-Testgeometrie; der Chromium-Test lädt zusätzlich das lokale atlas.bin bis in den sichtbaren WebGL-Canvas.

**Harte Grenze:** C1 ist nur eine einzelne Teststruktur. Sie wird nicht in den 179-GLB-Knochenkörper hineingeregistriert; es wird keine gemeinsame Platzierung, Artikulation oder anatomische Äquivalenz behauptet. Das Paket enthält weiterhin keine vollständige Human-Atlas-Menge. Muskeln, Organe, Haut, Gefäße, Nerven, Bindegewebe sowie vollständige weibliche und pädiatrische Profile bleiben offen.

Der Einstieg ist über **Einzelmodell-Viewer → Human-Atlas: einzelne C1-Struktur laden** erreichbar. Der separate 179-GLB-Skelettviewer bleibt unverändert.


Aktuelle, quellengeprüfte Human-Atlas-Systemabdeckung und die nächsten A–Z-Integrationsstufen: [Datensatz-Abdeckungsbericht](../../../docs/HALDO_3D_ANATOMY_SOURCE_COVERAGE_2026-12-05.md). Dieser Bericht ist ein Quellen-/Manifest-Audit und keine Freigabe eines vollständigen Atlas.

# HalDo 3D Anatomie Pro Max Professionell

## Kanonische Laufzeitintegration

- `haldo-anatomy.js` bleibt der kanonische GLB-Einzelmodell-Inspektor für die Anatomie-App. Arztbuch-Funktionen und Tresor sind nicht Bestandteil dieses Moduls; sie liegen eigenständig unter `HalDo/apps/arztbuch/`.
- `skeleton-atlas.js` ergänzt den Direktstart um die zusammengesetzte 3D-Knochenreferenz; es ist kein zweiter konkurrierender App-Einstieg.
- Die Haupt-Shell `index.html` lädt beide Module jeweils genau einmal. Der Eintrag `anatomy` der App-Registry startet über `H.Anatomy3D.open3D()` die zusammengesetzte Knochenansicht.
- Der bisherige Einzelmodell-Inspektor bleibt über die Schaltfläche „Einzelmodell-Viewer“ erreichbar.
- Ein Kompatibilitätsaufruf aus älteren Anatomie-Einstiegen kann die eigenständige Arztbuch-App öffnen; er enthält keine Arztbuch-Datenlogik.
- Die vorhandenen GLBs werden am bestehenden Repository-Pfad geladen; die Quelldateien werden nicht dupliziert oder verschoben.

## Abgrenzung zum Arztbuch

Das Arztbuch ist eine eigenständige App unter `HalDo/apps/arztbuch/`. Die Anatomie-App stellt dafür keine zweite Tresor-, Patienten- oder Falldatenimplementierung bereit.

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

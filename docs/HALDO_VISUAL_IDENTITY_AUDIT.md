# HalDo AI OS Pro Max Professional – Visual Identity & Asset Audit

**Prüfdatum:** 23.12.2026  
**Prüfbasis:** Asset-/Runtime-Stand auf `main` nach PR #340: `f3423cd46825e9bcac7a5ee82da2f9cbdfc7f5bd`; aktueller Evidenzstand auf `main`: `29de75b6ca7337eb78244bee3421263611bad9b5` (PR #342 ändert nur Nachweis-/Dokumentationsdateien, keine der hier geprüften Assets oder Shell-Module).  
**Manifest:** `visual-assets.json`  
**Zweck:** Tatsächlich versionierte Bilddateien und die zugehörigen Haupt-Shell-Module getrennt von geplanten, quarantänisierten oder nicht eingebundenen Motiven erfassen.

## 1. Tatsächlich versionierte Bilddateien

| Gruppe | Bestand | Befund |
|---|---:|---|
| Originales Markenporträt | 1 | `logo.png`, unverändert; wird in der Haupt-Shell und als Fallback verwendet |
| Persönliche Fotoansichten | 4 | WebP-Anzeigederivate, jeweils 240 × 320 px |
| Cyborg-Konzeptbild | 1 | `cyborg.png`, im Git-Baum vorhanden, aber nicht direkt im aktuellen Haupt-`index.html` referenziert |
| Kosmische Hintergrund-SVGs | 4 | Lokale 16:9-SVG-Dateien, als vier auswählbare Motive im gemeinsamen Live-Wallpaper-Dialog integriert |
| Quarantänisierte Dateien | 2 | `earth.png` (JPEG-Signatur trotz PNG-Endung) und `haldo-face.jpg` (ISO-BMFF-/HEIC-ähnlicher Header) – beide nicht im Hauptindex oder in der PersonalPhotoLibrary |

Die vier persönlichen Ansichten sind:
- `assets/avatars/personal/haldo-portrait.webp` – Frontalportrait.
- `assets/avatars/personal/haldo-side-profile.webp` – Seitenprofil.
- `assets/avatars/personal/haldo-selfie.webp` – Frontal-Selfie.
- `assets/avatars/personal/haldo-three-quarter-profile.webp` – Dreiviertelprofil.

Die vier WebP-Dateien sind optimierte Anzeigevarianten. Die hochauflösenden Original-JPEG-Dateien liegen **nicht** als Originaldateien im öffentlichen Repository. Die gemeinsame `js/haldo-personal-photo-library.js` verwaltet die Auswahl appbezogen und lokal unter `haldo_personal_photo_v1`; `logo.png` bleibt der unveränderte Rückfallpfad.

## 2. Root-Konzeptbilder – Dateiinhalt vor Dateiendung prüfen

- `cyborg.png` ist eine getrackte PNG-Konzeptgrafik. Sie wird vom aktuellen `index.html` nicht direkt referenziert und bleibt deshalb ein Repository-only-Asset.
- `earth.png` ist ebenfalls getrackt, aber die Byte-Signaturprüfung in GitHub Actions ergab `FFD8FF` – eine JPEG-Signatur – statt der erwarteten PNG-Signatur. Die Datei ist daher trotz `.png`-Endung **kein verifiziertes PNG** und wurde in `visual-assets.json` quarantänisiert.
- `earth.png` wird nicht im Hauptindex oder in der PersonalPhotoLibrary verwendet. Die Originalbytes bleiben unverändert; eine spätere Korrektur muss als eigener, kontrollierter Rename-/Kopier- und Referenzschritt erfolgen.
- Weder das vorhandene Cyborg-Bild noch `earth.png` werden als Nachweis eines aktiven Cyborg-Avatars oder einer interaktiven 3D-Erde ausgegeben.

## 3. Kosmische Hintergrundmotive

Unter `assets/images/cosmic-wallpapers/` liegen vier selbstenthaltende SVG-Dateien mit dem ViewBox-Verhältnis 1920 × 1080:
- Blaue Galaxie und Erde bei Sonnenaufgang.
- Erde und Galaxie am Horizont.
- Goldene Nebelwelt.
- Milchstraße mit Ringwelt.

Die vier Motive sind in `js/haldo-live-wallpaper.js` als echte Auswahloptionen der gemeinsamen Wallpaper-Galerie registriert. Der unveränderte Standard bleibt `original`: das animierte HalDo-3D-Sonnensystem. Ein Nutzer kann stattdessen eine der vier lokalen Bildwelten auswählen; die Auswahl wird auf diesem Gerät gespeichert. Die Dateien werden daher als integrierte, auswählbare Wallpaper geführt – nicht als automatisch aktives Welcome-Hintergrundbild.

Der Integrity-Test prüft exakte Dateigröße und Git-Blob-SHA sowie SVG-Sicherheit: kein `script`, kein `foreignObject` und keine externen `href`-/Bild-Referenzen. Der vorhandene Playwright-/Chromium-Test für Live Wallpaper prüft zusätzlich, dass alle vier lokalen Dateien geladen werden, alle fünf Optionen (einschließlich Original-Kosmos) einzeln auswählbar sind, die Wahl nach Reload erhalten bleibt, der transparente 3D-Canvas über dem Bildmotiv liegt, `prefers-reduced-motion` greift und ein lokal importiertes Galerie-Bild ebenfalls persistent auswählbar ist.

## 4. Gemeinsame Welcome- und Identitätsmodule

Diese sieben JavaScript-Module werden durch die aktuelle Haupt-`index.html` geladen und sind mit Größe und Git-Blob-SHA im Manifest verankert:

| Modul | Aufgabe | Grenze |
|---|---|---|
| `haldo-welcome-motion.js` | Sonne, Licht, Partikel und programmatische Galaxie | CSS-/SVG-Bewegung; kein eigenes Foto |
| `haldo-angel-emblem.js` | Goldene Aura und Flügel um das Originalporträt | Keine vollständige 3D-Engelfigur |
| `haldo-personal-photo-library.js` | Vier persönliche Fotoansichten und lokale App-Profile | Keine automatische Remote-Übertragung |
| `haldo-living-identity.js` | Identitätsrollen und animierte Avatar-Oberfläche | Kein vollständiger rigged 3D-Körper |
| `haldo-identity-bridge.js` | Gemeinsame Identitätsereignisse | Keine zweite AI-/Voice-Engine |
| `haldo-app-welcome-router.js` | Gemeinsamer App-Welcome-Router | Keine zweite Welcome-Implementierung |
| `haldo-live-wallpaper.js` | Gemeinsamer Live-Wallpaper-Auswahldialog mit vier lokalen Bildwelten und lokalem Galerie-Import | Originaler 3D-Kosmos bleibt Standard; Auswahl bleibt lokal auf dem Gerät |

Die beiden Welcome-Bewegungsmodule und Living Identity enthalten `prefers-reduced-motion`-Rücksichtnahme. Der Test prüft die tatsächliche Referenz aus der Haupt-Shell und nicht nur die Dateiexistenz.

## 5. Ausgeschlossene und noch fehlende Dateien

**Zwei Dateien bleiben gesperrt.** `earth.png` beginnt mit der JPEG-Signatur `FFD8FF`, obwohl die Dateiendung `.png` lautet. `haldo-face.jpg` hat laut früherem Byte-Audit einen ISO-BMFF-/HEIC-ähnlichen Dateiheader trotz `.jpg`-Endung. Beide Dateien werden nicht automatisch als Foto, Wallpaper oder Avatar verwendet, bis Format, Inhalt, korrekte Endung und Herkunft unabhängig geklärt sind. Byte-Längen und Git-Blobs sind im Manifest festgehalten.

Die zwei gewünschten 16:9-Bilder
- `assets/images/welcome/haldo-ai-os-overview.webp`
- `assets/images/welcome/haldo-golden-angel-cosmos.webp`

sind auf dem geprüften Main-Stand nicht im Git-Baum vorhanden. Sie werden nicht als bereits integriert ausgegeben. Ebenso fehlt die geplante männliche rigged GLB-Datei `assets/avatars/models/source/male-base-mesh-base_male.glb`; das Avatar-Quellenmanifest weist sie weiterhin als Download ausstehend aus. Die vorhandene weibliche Base-GLB ist nur eine Referenzdatei und nicht als HalDo-Human-Avatar integriert.

## 6. Prüfumfang und Grenzen

`scripts/test-visual-assets-contract.mjs` prüft:
1. Existenz, exakte Byte-Länge und Git-Blob-SHA für alle aktiven und quarantänisierten Bild- sowie JavaScript-Dateien.
2. PNG-/WebP-Dateisignaturen und 16:9-SVG-Struktur.
3. Das Vier-Foto-Verzeichnis der PersonalPhotoLibrary, seine App-Profile und den unveränderten Logo-Fallback.
4. Die sieben tatsächlichen Script-Referenzen in `index.html`, darunter den registrierten Live-Wallpaper-Auswahlpfad für alle vier SVG-Motive.
5. Reduced-Motion-Regeln und den Ausschluss externer SVG-Referenzen; der separate Live-Wallpaper-Chromium-Test prüft darüber hinaus Auswahl, Persistenz, Galerie-Import und 3D-Hintergrund-Ebenen.
6. Das Quarantäne- und Fehlend-Register für `earth.png`, `haldo-face.jpg`, beide Welcome-Referenzen und die noch fehlende männliche GLB-Datei.

**Nicht behauptet werden:** visuelle Abnahme auf jedem Desktop-/Mobilgerät, perfekte Bildausschnitte in jeder App, ein fertiger persönlicher 3D-Körper, fotorealistische Cyborg-/Android-Modelle oder klinisch geprüfte Anatomie. Der Dateiintegritätstest ersetzt keinen Screenshot- und Bedienungstest.

**Leitlinie:** FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## 7. Main-/Pages-Abgleich nach PR #342 (23.12.2026)

- PR [#342](https://github.com/haldoaios-Official/HalDo/pull/342) wurde am 23.12.2026 gemergt. Der aktuelle `main`-Commit ist `29de75b6ca7337eb78244bee3421263611bad9b5`. Der Merge aktualisiert die Acceptance-Evidenz, die Abnahme-Dokumentation und den Projektkatalog; die oben geprüften Bild-/Shell-Dateien wurden dabei nicht verändert.
- GitHub Pages Build/Deployment [Run #51342781037](https://github.com/haldoaios-Official/HalDo/actions/runs/51342781037) wurde für exakt diesen Commit erfolgreich abgeschlossen. Build, Deploy und Statusbericht meldeten Erfolg; der Deploy-Job bestätigt `pages_build_version=29de75b6ca7337eb78244bee3421263611bad9b5` und die veröffentlichte URL `https://haldoaios-official.github.io/HalDo/`.
- Die zwei gewünschten Welcome-Bühnenbilder und das männliche persönliche rigged GLB-Modell bleiben weiterhin fehlend. Der erfolgreiche Pages-Deploy bestätigt ihre Verfügbarkeit nicht.

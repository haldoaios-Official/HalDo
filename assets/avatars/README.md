# HalDo – Avatar-Assets

Hier werden freigegebene Avatar- und Charaktervarianten organisiert.

## Persönliche Foto-Bibliothek – Dezember 2026

Vier vom Projektverantwortlichen freigegebene Referenzfotos sind nun als WebP-Anzeigedateien in diesem Repository eingebunden. Die hochauflösenden Original-JPEGs bleiben unverändert in den persönlichen Referenzdateien; diese WebP-Dateien sind separat erzeugte, weboptimierte Darstellungsvarianten.

| Referenz | Repository-Datei | Motiv / Ansicht |
|---|---|---|
| IMG-001 | `assets/avatars/personal/haldo-portrait.webp` | Frontalportrait, dunkler gemusterter Pullover |
| IMG-002 | `assets/avatars/personal/haldo-side-profile.webp` | Seitenprofil, heller Hoodie |
| IMG-003 | `assets/avatars/personal/haldo-selfie.webp` | Frontal-Selfie, heller gestreifter Hoodie |
| IMG-004 | `assets/avatars/personal/haldo-three-quarter-profile.webp` | Dreiviertelprofil, dunkler gemusterter Pullover |

Die vier WebP-Anzeigedateien sind auf 240 × 320 Pixel optimiert. Die zentrale Schnittstelle `js/haldo-personal-photo-library.js` stellt sie für Welcome, Living Avatar und die gemeinsamen App-Begleiter bereit. Die Auswahl wird ausschließlich lokal im Browser unter `haldo_personal_photo_v1` gespeichert; es wird kein Foto an einen externen Dienst übertragen. Standardmäßig ist das Frontalportrait ausgewählt. `logo.png` bleibt unverändert als Fallback erhalten.

## Geplante Motivfamilien

- HalDo-Markenavatar auf Basis der freigegebenen persönlichen Fotos
- menschliche Darstellung
- goldener Engel / kosmische Begrüßungsfigur
- Android- und Roboterfigur
- Cyborg-Darstellung
- Rollenvarianten für Musikstudio, Videostudio und weitere Apps

## Regeln

- Das Original `logo.png` bleibt unverändert und separat.
- Die vier hochauflösenden Referenzfotos bleiben unverändert; WebP-Anzeigedateien sind eigenständige Derivate.
- Originale, bearbeitete Varianten und exportierte Webformate klar trennen.
- Für jede Datei Quelle, Freigabe, Version und Einsatzort dokumentieren.
- Persönliche Originalfotos dürfen nur mit ausdrücklicher Freigabe des Projektverantwortlichen veröffentlicht werden. Die Freigabe für diese vier Fotos wurde am 03.12.2026 erteilt.

## Aktueller Welcome-Code

Der universelle Welcome nutzt das aktuell ausgewählte persönliche Foto mit den bereits eingebundenen goldenen SVG-Flügeln. Die Module `js/haldo-welcome-motion.js` (goldene Sonne/Partikel/Flügelbewegung) und `js/haldo-angel-emblem.js` (goldene Aura und Pfauenfeder-Motiv) bleiben aktiv. Das ist eine künstlerische HalDo-Engel-Inszenierung, keine kanonische religiöse Darstellung und keine vollständige 3D-Engelfigur.

Die Foto-Bibliothek stellt echte, freigegebene Fotoansichten bereit; sie erzeugt daraus noch keine vollständigen 3D-Körper, Gesichtsrigger oder präzise Lippensynchronisation. Der Modellquellen-, Lizenz- und Pfadstatus steht in [models/README.md](./models/README.md) und [models/manifest.json](./models/manifest.json). Einzelne Knochen-GLBs werden nicht als vollständige Avatar-Körper gezählt.

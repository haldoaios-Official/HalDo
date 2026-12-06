# HalDo Live Wallpaper — gemeinsame kosmische Hintergrundgalerie

## Zweck

Die HalDo-Hauptshell erhält eine gemeinsame Hintergrundebene. Sie liegt unter Fenstern, Apps, Navigation und Bedienelementen. Dadurch kann die gewählte Bildwelt systemweit genutzt werden, ohne in jeder App einen eigenen Hintergrundmechanismus zu pflegen.

## Verfügbare Motive

- original: bisheriges animiertes HalDo-3D-Sonnensystem ohne zusätzliches Bildmotiv.
- milky-way-ringworld: Milchstraße mit Ringplanet.
- earth-galaxy-horizon: Erde am Galaxienhorizont.
- golden-nebula-world: goldene Nebelwelt.
- blue-galaxy-earthrise: blaue Galaxie und Erde.

Die vier Motive liegen lokal als eigenständige SVG-Bilddateien unter assets/images/cosmic-wallpapers/. Es gibt keine externen Bild-CDNs für diese vier Hintergründe.

## Laufzeitvertrag

- js/haldo-live-wallpaper.js registriert window.HalDo.LiveWallpaper.
- Die Galerie ist über das 🌌-Symbol in der oberen Leiste und über LiveWallpaper.open() erreichbar.
- LiveWallpaper.list(), get(), set(id), setMotion(enabled) und isMotionEnabled() bilden die öffentliche Steueroberfläche.
- Die Auswahl wird auf dem Gerät unter haldo.wallpaper.id.v1 gespeichert; die Bewegungspräferenz unter haldo.wallpaper.motion.v1.
- Unbekannte Motiv-IDs werden abgewiesen.
- prefers-reduced-motion hat Vorrang: bei aktivierter Systempräferenz werden CSS-Bewegungen und die animierte 3D-Ebene ausgeblendet.
- Das bestehende Three.js-Sonnensystem bleibt erhalten. Sein Canvas nutzt Alpha-Transparenz, sodass die Bildwelt dahinter sichtbar bleibt.
- Die Bildwelt ist dekorativ. Fenster, Texte, Menüs und Bedienelemente bleiben darüber und interaktiv.

## Prüfung und Grenzen

node scripts/test-live-wallpaper-browser.mjs prüft die vier lokalen Bilddateien, die fünf Auswahloptionen, die Auswahl und Persistenz nach Neuladen, die transparente Canvas-Ebene, den Bewegungsschalter, reduzierte Bewegung und das Zurücksetzen auf den ursprünglichen 3D-Kosmos.

Die SVG-Motive sind eigenständige HalDo-Grafiken. Weitere fotorealistische Bildpakete, benutzerdefinierte Uploads, app-spezifische Hintergründe und zusätzliche Szenerien sind mögliche Erweiterungen und werden nicht als bereits umgesetzt ausgegeben.

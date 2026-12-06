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


## Eigene Chat- und Galerie-Bilder als Hintergrund

Die Hintergrund-Auswahl liest zusätzlich die Bilder aus **HalDo Foto-Galerie Pro**:
1. Das gewünschte Bild im Chat herunterladen bzw. lokal speichern.
2. In HalDo oben das Symbol 🌌 öffnen.
3. **„Eigene Bilder importieren / verwalten“** wählen; dadurch öffnet sich die HalDo-Foto-Galerie.
4. Das gespeicherte Bild über **„Bilder importieren“** hinzufügen.
5. Die Galerie schließen, erneut 🌌 öffnen und das Bild unter den eingebauten Motiven auswählen.

Die Galerie akzeptiert JPEG, PNG, WebP, GIF und AVIF bis 20 MB pro Datei. Die importierte Originaldatei bleibt in der IndexedDB dieses Browser-Profils auf diesem Gerät; es erfolgt kein Upload in das öffentliche GitHub-Repository und keine Cloud-Synchronisierung. Nach einem Neuladen wird die Hintergrundauswahl aus dem lokalen Galerie-Speicher wiederhergestellt. Wird ein Bild aus der Galerie gelöscht, steht es nach der nächsten Aktualisierung nicht mehr als Hintergrund zur Verfügung.

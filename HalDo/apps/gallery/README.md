# HalDo Foto-Galerie Pro

## Ziel und Integration

Die Foto-Galerie ist ein eigenständiges App-Modul unter `HalDo/apps/gallery/` und wird durch die Haupt-Shell über `index.html` geladen. Die vorhandene A–Z-Kennung `gallery` bleibt ihrer bisherigen Kategorie **M – Medien** zugeordnet; das Modul ergänzt genau einen Registry-Eintrag.

## Echte Funktionen

- Mehrfachimport lokaler JPEG-, PNG-, WebP-, GIF- und AVIF-Dateien.
- Validierung anhand der echten Dateisignatur, nicht nur anhand der Dateiendung oder des vom Browser gemeldeten MIME-Typs.
- Speicherung der Original-Bilddatei als Blob in IndexedDB des aktuellen Browser-Profils.
- Suche nach Dateinamen und Metadaten, Raster-Vorschau, Detailansicht, Download und bestätigtes Löschen.
- Übernahme vorhandener `photos_v1`-Kameraaufnahmen aus dem früheren HalDo-LocalStorage-Bestand. Der Altbestand wird erst entfernt, wenn die Migration erfolgreich abgeschlossen wurde; ungeprüfte externe URLs werden nicht übernommen.
- Object-URLs werden beim Schließen des Galerie-Fensters freigegeben.

## Grenzen und Datenschutz

- Die Bilder bleiben lokal im IndexedDB-Speicher dieses Browsers und dieses Geräts. Es gibt keine Cloud-Synchronisierung, kein Konto-Backup und keinen Upload.
- Die Browser-Speicherquote ist geräte- und browserabhängig. Einzelbilder sind auf 20 MB begrenzt; ein Speicherfehler wird sichtbar gemeldet.
- Dies ist eine lokale Foto-Bibliothek, kein Cloud-Foto-Dienst, kein Bildgenerator und kein professioneller RAW-Entwickler.
- Die App meldet nur Teilabnahme, bis weitere Geräte-, Speicher-, Barrierefreiheits- und Sicherheitsprüfungen abgeschlossen sind.

## Tests

`scripts/test-gallery-browser.mjs` startet die echte `index.html` in Chromium und prüft Launcher/Registry/A–Z, Migration alter Kamera-Fotos, Bildimport, Signaturprüfung, Suche, Vorschau, Download, Löschen, Reload-Persistenz und Browserfehler.


## Eigene Bilder im HalDo-Live-Hintergrund verwenden

ChatGPT-Bilder werden nicht automatisch aus einem Chat in GitHub oder in die HalDo-Webseite kopiert. Für eine private, gerätegebundene Nutzung:
1. Bild im Chat herunterladen.
2. In der HalDo-Hauptoberfläche das Symbol 🌌 öffnen und **„Eigene Bilder importieren / verwalten“** wählen.
3. Das Bild in der Foto-Galerie importieren.
4. Den Galerie-Fenster schließen, das 🌌-Menü erneut öffnen und das importierte Bild als Hintergrund auswählen.

Die Live-Hintergrund-Auswahl liest die importierten Galerie-Dateien direkt aus der lokalen IndexedDB. Die Bilder bleiben auf diesem Browser und Gerät; es gibt keinen automatischen Upload, kein öffentliches Teilen und keine Cloud-Synchronisierung. Das Originalbild in der Galerie bleibt erhalten, wenn es als Hintergrund ausgewählt wird. Wird es aus der Galerie gelöscht, verschwindet es beim nächsten Aktualisieren auch aus der Hintergrund-Auswahl.

## Seitlicher Galerie-Arbeitsplatz (13.12.2026)

Die Galerie verwendet einen dreiteiligen Arbeitsbereich:
- **Links:** HalDo-Galerieidentität, Bilderimport, Aktualisieren, Suche, Bildanzahl, Speicherstatus und lokaler Datenschutz.
- **Mitte:** die filterbare Bildsammlung als Raster.
- **Rechts:** Vorschau, Dateiinformationen sowie Download- und Löschaktionen für das ausgewählte Bild.

Der frühere breite Kopfbereich entfällt. Aktionen werden nicht doppelt angeboten. Die OS-Titelleiste bleibt für Fensterbewegung, Minimieren, Maximieren und Schließen zuständig. Bei schmalen Viewports werden die drei Arbeitsbereiche untereinander angeordnet, statt die Galerie in schmale Spalten zu quetschen.

Die Galerie-Browserprüfung kontrolliert die reale Desktop-Geometrie, die Position der Aktionen, die Bildvorschau rechts und das mobile Layout bei 390 px. Die lokale IndexedDB, Bildsignaturprüfung, Kamera-Altbestandsmigration und Originaldatei-Download bleiben unverändert.


## Kreative Bildwelten und Prompt-Vorlagen (23.12.2026)

Die vorhandene Foto-Galerie enthält zusätzlich sechs auswählbare kreative Bildwelten: Musikstudio, Videostudio, lebendige Menschen, Android-Labor, Cyborg-Welt und Hologramm-Bühne. Jede Welt bringt eine bearbeitbare englische Prompt-Vorlage mit; der Prompt kann über die Browser-Zwischenablage kopiert werden.

Die Bildwelten sind eine Funktion innerhalb derselben Galerie und verwenden keine zweite Registry-ID, keine zusätzliche Galerie und keinen zweiten Bildspeicher. Eigene Bilddateien werden weiterhin über den bestehenden Signatur-Validator in dieselbe lokale IndexedDB importiert.

**KI-Bildgenerierung ist nicht eingerichtet.** Es gibt keinen aktiven `/api/creative-images/generate`-Dienst; die Galerie sendet beim Auswählen oder Kopieren eines Prompts keine Netzwerkanfrage und behauptet keine Bildgenerierung. Eine spätere Aktivierung benötigt einen authentifizierten serverseitigen Anbieteradapter mit Limits, Moderation, Timeouts und sicherer Bildspeicherung.

Der Chromium-Test prüft die sechs Welten, Prompt-Wechsel und -Kopie, keine Anfrage an einen nicht vorhandenen Generator-Endpunkt, isolierten Zustand mehrerer Galerie-Fenster sowie weiterhin Import, Signaturprüfung, IndexedDB-Persistenz, Download, Löschen und das mobile Drei-Zonen-Layout.

# HalDo Dokumente Pro — IndexedDB Browser-Nachweis

**Stand:** 10.12.2026  
**Zielbranch:** `main` · Portierung auf den aktuellen Hauptstand vom 10.12.2026  
**Änderung:** gezielte Fehlerbehandlung in der bestehenden HalDo-Haupt-Shell; keine zweite Dokumenten-App.

## Erhaltener Speichervertrag

Die App verwendet unverändert:

- IndexedDB-Datenbank: `haldo_documents_v156`
- Datenbankversion: `1`
- Object Store: `documents`
- Key Path: `id`
- Originaldateien als `Blob` im bestehenden Record-Feld `blob`

Es gibt keine Umbenennung der Datenbank, keine Schema-Migration, kein Löschen vorhandener Einträge und keinen Wechsel zu `HalDo.Store`. Die Dokumentenablage ist lokal. Sie wird nicht als verschlüsselt oder als vollständiges Backup ausgegeben.

## Konkrete Fehlerkorrekturen

1. Der Startpfad ruft jetzt die vorhandene Event-Bind-Funktion auf, nachdem das Dokumentenfenster erzeugt wurde. Upload, Vorschau, Download, Favoriten, Umbenennen und Löschen erhalten dadurch ihre Klick-/Change-Handler.
2. `render()` widerruft nicht mehr bei jedem Neuzeichnen die aktive Vorschau-URL und leert nicht mehr den Vorschautext. Ein Such- oder Filter-Render zerstört die geöffnete Vorschau nicht mehr.
3. Ein Upload verarbeitet Dateien einzeln weiter. Ein fehlgeschlagener IndexedDB-Schreibvorgang stoppt nicht mehr alle nachfolgenden Dateien. Die Rückmeldung unterscheidet gespeicherte, fehlgeschlagene und wegen Größenlimit übersprungene Dateien.
4. Favoriten- und Umbenennungsänderungen arbeiten mit einem neuen Record-Objekt statt den aktuell angezeigten Record vor dem erfolgreichen Commit zu mutieren.
5. Favoriten, Umbenennen und Löschen melden Speicherfehler, lesen danach den tatsächlichen IndexedDB-Stand erneut ein und zeigen keinen unbestätigten Erfolg an.

## Verbindlicher Chromium-Testumfang

`scripts/test-documents-pro-indexeddb.mjs` startet die echte `index.html` lokal mit Chromium und prüft:

- Start über den HalDo-Launcher und Erhalt eines bereits vorhandenen Blob-Records;
- Textvorschau nach Öffnen und nach erneutem Rendern durch die Suche;
- Download mit bytegenauem Inhalt;
- Abbruch der ersten Datei-Transaktion bei einem Mehrfach-Upload, während die nächste Datei erfolgreich gespeichert wird;
- fehlgeschlagene Favoritenänderung und erfolgreicher Retry;
- fehlgeschlagene Umbenennung und erfolgreicher Retry, ohne den Blob-Inhalt zu verändern;
- fehlgeschlagenes Löschen und erfolgreicher Retry;
- Erhalt der verbleibenden Originaldatei über vollständiges Neuladen und erneuten App-Start;
- keine ungefangenen JavaScript-Seitenfehler.

Die injizierten Abbrüche sind gezielte Browser-Testfehler für IndexedDB-Transaktionen. Sie simulieren keinen realen Festplattenausfall und ersetzen keine Prüfung unter tatsächlichem Browser-Speicherplatzmangel.

## Freigabegrenze

Ein erfolgreicher Test belegt diese konkreten lokalen IndexedDB-Abläufe. Er belegt weder Verschlüsselung, Cloud-Synchronisierung, Mehrbenutzerbetrieb, ein vollständiges Datei-Backup noch die gesamte HalDo-App-Freigabe. Der App-Status bleibt entsprechend der zentralen Abnahme-Evidenz getrennt.

# ADR-0001: ZIP-Bibliothek für portable Musikstudio-Projekte

- **Status:** Bibliotheksentscheidung offen; fflate 0.8.3 als ZIP-Reader verworfen; JSZip 3.10.2 als nächster Prototyp-Kandidat
- **Datum:** 02.12.2026
- **Geltungsbereich:** HalDo Musik Studio Pro Max, Projektformat und Medienpakete

## Kontext

HalDo wird als statische GitHub-Pages-Anwendung ohne vorhandenen Paketmanager-/Buildprozess für das Musikstudio ausgeliefert. Im Repository wurde auf `main` keine vorhandene ZIP-Bibliothek gefunden. Die Anwendung darf beim Projekttransfer nicht von einem zufällig erreichbaren CDN abhängen. ZIP-Dateien sind nicht vertrauenswürdig: Sie können beschädigte Einträge, doppelte Namen, unerwartete Pfade oder übergroße Inhalte enthalten.

## Prüfung 1: fflate 0.8.3 – nicht freigegeben

Die offiziellen Paketmetadaten weisen Version 0.8.3, MIT-Lizenz, Browser-/UMD-Ausgabe und ZIP-Lese-/Schreib-API aus. Bei der Sicherheitsprüfung wurde jedoch ein konkretes offenes Problem bekannt: Issue #298 beschreibt, dass `unzipSync` bei manipulierten ZIP64-Größenfeldern einen ungefähr 4-GiB-Puffer anzufordern versucht, obwohl der tatsächliche Eintrag deutlich kleiner ist. Zusätzlich listet eine öffentliche, noch nicht überprüfte Sicherheitsmeldung fflate bis 0.8.3 als betroffen; deren Aussage ist nicht als bestätigter CVE-Befund zu behandeln, verstärkt aber die Notwendigkeit einer konservativen Entscheidung.

**Entscheidung:** fflate 0.8.3 wird nicht als Reader für vom Benutzer gelieferte Projektpakete eingebunden. Eine spätere Version darf erst nach Prüfung des konkreten Fixes und reproduzierbaren Regressionstests neu bewertet werden.

Quellen:
- https://github.com/101arrowz/fflate/issues/298
- https://github.com/advisories/GHSA-3xf2-c6c2-98qc
- https://github.com/101arrowz/fflate
- https://raw.githubusercontent.com/101arrowz/fflate/master/package.json

## Prüfung 2: JSZip 3.10.2 – nächster Prototyp-Kandidat

Die aktuelle npm-Paketbeschreibung nennt Version 3.10.2, Browser-API, vier Abhängigkeiten und duale Lizenzierung MIT oder GPL-3.0-or-later. Der Changelog dokumentiert, dass Dateinamen-Sanitizing gegen Zip-Slip seit Version 3.8.0 enthalten ist. Sicherheitsdatenbanken führen für 3.10.2 derzeit keine bekannten direkten Paket-Sicherheitslücken; das ist keine Garantie für Fehlerfreiheit.

**Status:** Kandidat für einen isolierten Prototyp, nicht automatisch für Produktion freigegeben. Die konkrete Browser-Distribution, alle Runtime-Abhängigkeiten, Lizenzdateien, SHA-256 und das Verhalten bei manipulierten Archiven sind vor dem Einbau zu prüfen.

Quellen:
- https://www.npmjs.com/package/jszip
- https://stuk.github.io/jszip/CHANGES.html
- https://security.snyk.io/package/npm/jszip

## Sicherheitsregeln unabhängig von der Bibliothek

- ZIP-Parser nie als alleinige Sicherheitsgrenze behandeln.
- Manifest, erlaubte Dateipfade, Eintragsanzahl, komprimierte und entpackte Größen, Duplikate, erlaubte Dateitypen und Prüfsummen selbst streng validieren.
- Alle Größenlimits vor und während der Dekompression durchsetzen; keine unbeschränkte Voll-Extraktion.
- Importdaten zunächst vollständig in temporärem Speicher prüfen. Erst nach erfolgreicher Gesamtvalidierung Medien und Projekt in einer kontrollierten IndexedDB-Transaktion übernehmen.
- Fehler- und Abbruchtests müssen nachweisen, dass vorhandene Projekte und Assets unverändert bleiben.
- Bibliothek lokal versioniert ausliefern, niemals als unversionierte oder externe Laufzeit-CDN-Abhängigkeit.

## Nicht-Ziele / offene Fragen

- Diese ADR implementiert weder ZIP-Export noch ZIP-Import.
- Noch nicht festgelegt sind Paketlimits, Manifest-Schema, Prüfsummenformat und konkrete Release-Artefakt-Prüfsummen.
- Die JSZip-Prototypprüfung muss nachweisen, dass alle Runtime-Abhängigkeiten und die gewählte MIT-Lizenzoption korrekt und vollständig mitgeliefert werden können.

## Nächster Schritt

Einen nicht produktiven JSZip-3.10.2-Prototyp erstellen und in Chromium testen: Unicode-Dateinamen, bytegenaue WAV-Rundreise, beschädigte Archive, doppelte Pfade, Traversal-Versuche, manipulierte Größenfelder, übergroße komprimierte/entpackte Inhalte und Abbruch. Erst nach bestandenem Test wird die Bibliothek ausgewählt und die eigentliche Projektportabilität implementiert.

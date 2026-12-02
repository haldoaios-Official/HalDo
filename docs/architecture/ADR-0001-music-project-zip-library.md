# ADR-0001: ZIP-Bibliothek für portable Musikstudio-Projekte

- **Status:** Kandidat für technische Erprobung; noch nicht für Produktionscode freigegeben
- **Datum:** 02.12.2026
- **Geltungsbereich:** HalDo Musik Studio Pro Max, Projektformat und Medienpakete

## Kontext

HalDo wird als statische GitHub-Pages-Anwendung ohne vorhandenen Paketmanager-/Buildprozess für das Musikstudio ausgeliefert. Im Repository wurde auf `main` keine vorhandene ZIP-Bibliothek gefunden. Die Anwendung darf beim Projekttransfer nicht von einem zufällig erreichbaren CDN abhängen. Die ZIP-Datei ist außerdem nicht vertrauenswürdig: Sie kann beschädigte Einträge, doppelte Namen, unerwartete Pfade oder übergroße Inhalte enthalten.

## Kandidat: fflate 0.8.3

Die Prüfung der offiziellen Paketmetadaten und Dokumentation ergab:

- Paket: `fflate`, Version `0.8.3`
- Lizenz laut Paketmetadaten: MIT
- Keine Runtime-Abhängigkeiten laut Paketbeschreibung
- Browser- und UMD-Ausgabe sind im Paket ausgewiesen
- ZIP-Erzeugung und ZIP-Lesen sind Teil der dokumentierten API
- Das Projekt beschreibt Typed-Array-basierte Browserunterstützung; asynchrone APIs verwenden Worker

Quellen:
- https://github.com/101arrowz/fflate
- https://raw.githubusercontent.com/101arrowz/fflate/master/package.json
- https://raw.githubusercontent.com/101arrowz/fflate/master/LICENSE
- https://www.npmjs.com/package/fflate

## Entscheidung

`fflate@0.8.3` ist der **bevorzugte Kandidat für einen isolierten Prototyp**, aber noch keine freigegebene Runtime-Abhängigkeit.

Begründung:
1. Browser-/UMD-Ausgabe passt grundsätzlich zur aktuellen klassischen Script-Architektur.
2. ZIP-Lese- und Schreibfunktionen sind in derselben Bibliothek verfügbar.
3. MIT-Lizenz und keine Runtime-Abhängigkeiten sind für die statische Auslieferung günstig.
4. Eine lokal versionierte Vendor-Datei kann später CDN-unabhängig ausgeliefert werden.

## Voraussetzungen vor einer Produktionsfreigabe

- Exakte Release-Datei aus dem offiziellen Release/Paket beziehen und SHA-256 dokumentieren.
- MIT-Lizenz und Copyright-Hinweis unverändert mitliefern.
- Vendor-Datei lokal im Repository ablegen; kein Laufzeit-CDN.
- Tatsächliche Browser-API und UMD-Global in Chromium sowie mindestens einem zweiten Browser prüfen.
- Keine Bibliotheksfunktion als Sicherheitsgrenze behandeln: HalDo muss Manifest, Pfade, Eintragsanzahl, komprimierte und entpackte Größen, Duplikate, erlaubte Dateitypen und Prüfsummen selbst streng validieren.
- ZIP-Inhalt zunächst vollständig in temporären Speicher prüfen; erst nach erfolgreicher Gesamtvalidierung Medien und Projekt in einer kontrollierten IndexedDB-Transaktion übernehmen.
- Fehler- und Abbruchtests müssen nachweisen, dass vorhandene Projekte und Assets unverändert bleiben.

## Nicht-Ziele / offene Fragen

- Diese ADR implementiert weder ZIP-Export noch ZIP-Import.
- Noch nicht festgelegt sind Paketlimits, Manifest-Schema, Prüfsummenformat und konkrete Release-Artefakt-Prüfsumme.
- Die Bibliothek wird nicht eingebunden, solange die genaue Datei, Lizenzbeilage und Browserintegration nicht reproduzierbar geprüft wurden.

## Nächster Schritt

Einen kleinen, nicht produktiven ZIP-Prototyp mit der exakt geprüften Vendor-Datei erstellen. Er muss Unicode-Dateinamen, Byte-genaue WAV-Rundreise, beschädigte Archive, doppelte Pfade, Traversal-Versuche und Größenlimits testen. Erst danach wird die Bibliothek endgültig ausgewählt und die eigentliche Projektportabilität implementiert.

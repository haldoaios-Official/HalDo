# ADR-0001: ZIP-Bibliothek für portable Musikstudio-Projekte

- **Status:** JSZipp 1.0.8 als bevorzugter Prototyp-Kandidat; isolierter Node.js-Prototyp bestanden; noch keine Runtime-Abhängigkeit freigegeben
- **Datum:** 02.12.2026
- **Geltungsbereich:** HalDo Musik Studio Pro Max, Projektformat und Medienpakete

## Kontext

HalDo wird als statische GitHub-Pages-Anwendung ohne vorhandenen Paketmanager-/Buildprozess für das Musikstudio ausgeliefert. Im Repository wurde auf `main` keine vorhandene ZIP-Bibliothek gefunden. Die Anwendung darf beim Projekttransfer nicht von einem externen Laufzeit-CDN abhängen. ZIP-Dateien sind nicht vertrauenswürdig und können beschädigte Einträge, doppelte Namen, unerwartete Pfade oder übergroße Inhalte enthalten.

## Kandidat 1: fflate 0.8.3 – verworfen

Die offiziellen Paketmetadaten weisen Version 0.8.3, MIT-Lizenz, Browser-/UMD-Ausgabe und ZIP-Lese-/Schreib-API aus. Ein dokumentiertes offenes Problem beschreibt jedoch, dass manipulierte ZIP64-Größenfelder bei `unzipSync` eine sehr große Speicherallokation auslösen können. Deshalb wird diese Version nicht als Reader für Benutzerdateien eingebunden.

Quelle: https://github.com/101arrowz/fflate/issues/298

## Kandidat 2: JSZip 3.10.2 – nicht bevorzugt

JSZip ist etabliert und enthält seit Version 3.8.0 Pfadbereinigung gegen Zip-Slip. Die Prüfung der offiziellen Dokumentation zeigt jedoch, dass `loadAsync` und `generateAsync` das vollständige Ergebnis im Speicher halten. Für ein DAW-Projekt mit größeren Audiodateien ist das ein erheblicher Nachteil und erschwert harte Speicherlimits. Die Dokumentation empfiehlt Streaming-Alternativen, weist aber darauf hin, dass diese nicht denselben einfachen Browser-Blob-Workflow abdecken.

Quellen:
- https://stuk.github.io/jszip/documentation/api_jszip/load_async.html
- https://stuk.github.io/jszip/documentation/limitations.html
- https://stuk.github.io/jszip/CHANGES.html

## Kandidat 3: JSZipp / web-jszipp 1.0.8 – bevorzugter Prototyp

Die Paketmetadaten nennen Version 1.0.8, MIT-Lizenz, keine Runtime-Abhängigkeiten und Browser-Ausgaben (ESM, CJS, UMD). Die Projekt-Dokumentation beschreibt:
- standardmäßig abgelehnte unsichere Pfade und einen strengeren `strict-package`-Modus,
- Archive- und Eintragsgrößenlimits, wobei die Eintragsgrenze während der Dekompression durchgesetzt werden soll,
- ZIP64-Unterstützung und Web-Streams-Schnittstellen,
- Browserausgabe als Blob, Stream oder Byte-Array.

**Wichtige Einschränkung:** Das sind Herstellerangaben, keine unabhängige Sicherheitszertifizierung. **Wichtige zusätzliche Einschränkung aus der aktuellen Projekt-README:** Auch die stream-förmigen APIs puffern derzeit den jeweiligen Entry-Payload, das Kompressionsergebnis und das gelesene Archiv im Speicher, bevor die nächste ZIP-Struktur ausgegeben wird. Die Stream-API allein garantiert daher keine speicherschonende Verarbeitung großer DAW-Projekte. Ein Prototyp muss Spitzen-RAM, Abbruchverhalten und realistische Projektgrößen messen; ohne diesen Nachweis ist JSZipp keine Produktionsentscheidung für große Medienpakete. Das Repository stellt im geprüften Quellpfad noch keine unmittelbar verwendbare Release-Distribution bereit; die exakte npm-Artefaktdatei und deren Prüfsumme müssen vor dem Vendoring geprüft werden.

Quellen:
- https://github.com/JSZipp/JSZipp
- https://www.npmjs.com/package/web-jszipp
- https://jszipp.github.io/JSZipp/pages/

## Vorläufige Entscheidung

`web-jszipp@1.0.8` bleibt ausschließlich ein Kandidat für isolierte Browser-/API-Prototypen. Wegen der dokumentierten In-Memory-Verarbeitung der Entry-Payloads ist es noch keine bevorzugte Produktionslösung für große DAW-Projekte. Der CI-Lauf [#46968442646](https://github.com/haldoaios-Official/HalDo/actions/runs/46968442646) hat den Node.js-Prototyp mit 7 Assertions erfolgreich ausgeführt (ZIP-Signatur, Schreiben/Lesen, Unicode, Manifest, bytegenaue Nutzdaten, ungültiges Archiv, Dekompressionslimit). Dies bestätigt noch keine Browser-/Worker-Integration oder Sicherheit gegen gezielt manipulierte Archive. Es wird noch nicht in `index.html` eingebunden und ist keine freigegebene Runtime-Abhängigkeit. JSZip bleibt Vergleichskandidat, aber sein vollständiges In-Memory-Verhalten ist für größere Audio-Projekte ungünstig. fflate 0.8.3 bleibt verworfen.

## Sicherheitsregeln unabhängig von der Bibliothek

- ZIP-Parser nie als alleinige Sicherheitsgrenze behandeln.
- Manifest, erlaubte Dateipfade, Eintragsanzahl, komprimierte und entpackte Größen, Duplikate, erlaubte Dateitypen und Prüfsummen selbst streng validieren.
- Größenlimits vor und während der Dekompression durchsetzen; keine unbeschränkte Voll-Extraktion.
- Importdaten zunächst vollständig in kontrolliertem temporärem Speicher prüfen. Erst nach erfolgreicher Gesamtvalidierung Medien und Projekt in einer kontrollierten IndexedDB-Transaktion übernehmen.
- Fehler- und Abbruchtests müssen nachweisen, dass vorhandene Projekte und Assets unverändert bleiben.
- Bibliothek lokal versioniert ausliefern, niemals als unversionierte oder externe Laufzeit-CDN-Abhängigkeit.

## Offene Freigabepunkte

- Exakte npm-Tarball-/Release-Datei, SHA-256 und Lizenzbeilage verifizieren.
- Browser-/Worker-Integration in Chromium und einem zweiten Browser testen; aktuelle 7-Assertion-Prüfung ist nur ein Node.js-Prototyp.
- Tatsächliche Browser-API, Worker-Pfade und ESM-Integration in Chromium und einem zweiten Browser testen.
- Bytegenaue WAV-Rundreise, Unicode-Dateinamen, beschädigte Archive, doppelte Pfade, Traversal-Versuche, manipulierte Größenfelder, übergroße Inhalte und Abbruch prüfen.
- Maximal erlaubte Paketgröße und maximale Einzel-/Gesamtentpackgröße anhand gemessener Browser-Speichernutzung festlegen.
- Spitzen-Speicherverbrauch beim Schreiben und Lesen großer Audio-Assets messen; prüfen, ob eine echte inkrementelle/workerbasierte Alternative nötig ist.

## Nächster Schritt

Einen nicht produktiven Prototyp mit dem exakt gepinnten `web-jszipp@1.0.8`-Artefakt erstellen. Erst nach bestandenen Positiv- und Negativtests wird die Bibliothek vendored und die eigentliche Projektportabilität implementiert. Bis dahin bleibt der vorhandene JSON-Export ausdrücklich ohne Audio-Binärdaten.

# ADR-0001: ZIP-Bibliothek für portable Musikstudio-Projekte

- **Status:** JSZipp 1.0.8 als isolierter Prototyp-Kandidat; Node.js- und Chromium-Smoke-Tests bestanden; Sicherheits-Negativtest-Erweiterung läuft; keine Runtime-Abhängigkeit freigegeben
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

`web-jszipp@1.0.8` bleibt ausschließlich ein Kandidat für isolierte Browser-/API-Prototypen. Wegen der dokumentierten In-Memory-Verarbeitung der Entry-Payloads ist es noch keine Produktionsentscheidung für große DAW-Projekte. Es wird noch nicht in `index.html` eingebunden und ist keine freigegebene Runtime-Abhängigkeit. JSZip bleibt Vergleichskandidat, aber sein vollständiges In-Memory-Verhalten ist für größere Audio-Projekte ungünstig. fflate 0.8.3 bleibt verworfen.

### Nachgewiesene Tests

- Node.js-Prototyp, Lauf [#46968442646](https://github.com/haldoaios-Official/HalDo/actions/runs/46968442646): **7 Assertions bestanden** (ZIP-Signatur, Schreiben/Lesen, Unicode, Manifest, bytegenaue Nutzdaten, ungültiges Archiv, Dekompressionslimit).
- Echter Chromium-Browser, Lauf [#46980929877](https://github.com/haldoaios-Official/HalDo/actions/runs/46980929877): **8 Assertions bestanden** (ESM-Import, Blob-Schreiben/Lesen, Deflate-Rundreise, Unicode-Pfad, Manifest, bytegenaue synthetische 32-KiB-Audiodaten, ungültige Archive, Eintragsgrößenlimit und Traversal-Zurückweisung).
- Im selben Chromium-Lauf: **16/16 aktive Music-/Video-Studio-Regression-Checks bestanden**.
- Die neuen Negativtests in `scripts/test-zip-portability-security.mjs` prüfen fünf Gruppen: exakte Duplikate im Writer, case-only-Kollisionen, Unicode-NFC/NFD-Kollisionen, lokale/Central-Directory-Größenabweichung und Archivgrößenlimit. Lauf [#46996947767](https://github.com/haldoaios-Official/HalDo/actions/runs/46996947767) ist zum Stand dieser Änderung noch **in Arbeit**; diese Gruppen gelten nicht als bestanden.

**Grenze des Nachweises:** Die Tests benutzen synthetische Fixtures. Sie belegen weder ein vollständiges Projektpaket aus der Musikstudio-Oberfläche noch Wiederherstellung in einem frischen Browserprofil, Speicherverhalten bei großen Medien, Worker-Integration oder Sicherheit gegen alle ZIP-Manipulationen. Ein Chromium-Smoke-Test ist außerdem noch keine Prüfung in einem zweiten Browser.

## Sicherheitsregeln unabhängig von der Bibliothek

- ZIP-Parser nie als alleinige Sicherheitsgrenze behandeln.
- Manifest, erlaubte Dateipfade, Eintragsanzahl, komprimierte und entpackte Größen, Duplikate, erlaubte Dateitypen und Prüfsummen selbst streng validieren.
- Größenlimits vor und während der Dekompression durchsetzen; keine unbeschränkte Voll-Extraktion.
- Importdaten zunächst vollständig in kontrolliertem temporärem Speicher prüfen. Erst nach erfolgreicher Gesamtvalidierung Medien und Projekt in einer kontrollierten IndexedDB-Transaktion übernehmen.
- Fehler- und Abbruchtests müssen nachweisen, dass vorhandene Projekte und Assets unverändert bleiben.
- Bibliothek lokal versioniert ausliefern, niemals als unversionierte oder externe Laufzeit-CDN-Abhängigkeit.

## Offene Freigabepunkte

- Exakte npm-Tarball-/Release-Datei, SHA-256 und Lizenzbeilage verifizieren.
- Browser-/Worker-Integration und ESM-Import in Chromium sind mit dem 8-Assertion-Smoke-Test teilweise nachgewiesen; Worker-Integration und ein zweiter Browser bleiben offen.
- Tatsächliche Browser-API, Worker-Pfade und ESM-Integration in Chromium und einem zweiten Browser testen.
- Bytegenaue WAV-Rundreise, Unicode, beschädigte Archive und Traversal wurden in synthetischen Node-/Chromium-Prototypen teilweise geprüft. Case-only-/NFC-/NFD-Kollisionen, lokale/Central-Directory-Größenmanipulation, Abbruch, Duplikat-IDs und reale ZIP-Archive müssen weiter geprüft werden; der neue Negativtest-Lauf ist noch offen.
- Maximal erlaubte Paketgröße und maximale Einzel-/Gesamtentpackgröße anhand gemessener Browser-Speichernutzung festlegen.
- Spitzen-Speicherverbrauch beim Schreiben und Lesen großer Audio-Assets messen; prüfen, ob eine echte inkrementelle/workerbasierte Alternative nötig ist.

## Nächster Schritt

Die laufende ZIP-Negativtest-Suite abschließen. Danach das exakt gepinnte `web-jszipp@1.0.8`-Artefakt, SHA-256 und Lizenzbeilage prüfen sowie Spitzen-Speicherverbrauch mit realistischen großen Medien messen. Erst nach bestandenen Positiv-, Negativ- und Speichertests wird eine Runtime-Integration erwogen. Bis dahin bleibt der vorhandene JSON-Export ausdrücklich ohne Audio-Binärdaten.

# ADR-0001: ZIP-Bibliothek für portable Musikstudio-Projekte

- **Status:** JSZipp 1.0.8 als isolierter Prototyp getestet; Negativtests und Chromium-Rundreisen bestanden; Speichermessung zeigt deutlichen Peak bei 80 MiB Testdaten; keine Runtime-Abhängigkeit freigegeben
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

## Kandidat 4: `@zip.js/zip.js 2.25.1` – Streaming-Vergleichskandidat

Die offizielle Paketmetadaten- und API-Prüfung nennt Version 2.25.1, BSD-3-Clause, keine Runtime-Abhängigkeiten sowie Browser-ESM- und native ESM-Ausgaben. Die Dokumentation zeigt inkrementelles ZIP-Schreiben über `TransformStream` und das Auslesen von Einträgen über `ZipReader` in einen `WritableStream`. Das macht die Bibliothek zu einem sinnvollen Vergleichskandidaten für große Medienpakete, nicht automatisch zu einer sicheren oder speichersparenden Lösung im HalDo-Kontext.

**Sicherheitsgrenze:** Die offizielle Dokumentation weist darauf hin, dass Größenangaben im ZIP-Header nicht vor dem Lesen automatisch als vertrauenswürdig behandelt werden dürfen. Vor einer Extraktion muss die deklarierte `uncompressedSize` geprüft werden; außerdem muss ein eigener begrenzender WritableStream die tatsächlich ausgegebenen entpackten Bytes zählen und bei Überschreitung abbrechen. Die in der Dokumentation erwähnte `Uint8ArrayWriter`-Allokation kann sich an deklarierten Größen orientieren und wird deshalb nicht ungeprüft für fremde ZIP-Dateien eingesetzt. Pfad-, Duplikat-, Eintragsanzahl-, Manifest- und Integritätsprüfungen bleiben eigene HalDo-Aufgaben.

Quellen:
- https://www.npmjs.com/package/@zip.js/zip.js
- https://gildas-lormeau.github.io/zip.js/
- https://gildas-lormeau.github.io/zip.js/api/index.html

**Status:** Isolierter Chromium-Smoke-Test und Stream-Rundreise bestanden; drei Speicherszenarien unter CI gemessen. Keine Runtime-Abhängigkeit freigegeben. Vor einer Produktionsentscheidung müssen lokale Worker-/WASM-Dateien, Lizenzbeilage, Paket-Prüfsumme sowie Worker-/OPFS-Integration und echte Projekt-Restore-Transaktionen geprüft werden.

### Chromium-Speicherprofil – JSZipp 1.0.8

Der CI-Lauf [#46997675131](https://github.com/haldoaios-Official/HalDo/actions/runs/46997675131) hat drei synthetische Browser-Rundreisen erfolgreich ausgeführt und Byte-Länge plus Prüfsumme geprüft. Gemessen wurde die RSS-Summe der Chromium-Prozesse sowie der Renderer-Prozess separat:

| Testpaket | Renderer-RSS Ausgang | Renderer-RSS Spitze | Renderer-Zunahme | Chromium-Prozesssumme-Zunahme |
|---|---:|---:|---:|---:|
| 1 × 10 MiB | 81,8 MiB | 132,1 MiB | +50,4 MiB | +76,0 MiB |
| 1 × 20 MiB | 83,0 MiB | 173,0 MiB | +90,0 MiB | +125,6 MiB |
| 4 × 20 MiB = 80 MiB | 82,1 MiB | 357,4 MiB | +275,3 MiB | +371,8 MiB |

Die Gesamtsumme umfasst Browser-/Renderer-Prozesse und RSS ist keine Messung des exklusiv von der Seite belegten physischen Speichers; gemeinsam genutzte Seiten können in Prozesssummen mehrfach auftauchen. Die Renderer-Messung ist ebenfalls ein grober RSS-Peak aus einem synthetischen Testlauf, keine Browser-unabhängige Garantie. Trotzdem ist die starke Zunahme beim 80-MiB-Test ein klarer Warnhinweis: JSZipp wird nicht für große DAW-Projekte freigegeben, bevor ein echter Vergleich mit einer inkrementellen Alternative und realistischen Projektabläufen durchgeführt wurde.

### Chromium-Speichervergleich – JSZipp und zip.js

CI-Lauf [#46998486628](https://github.com/haldoaios-Official/HalDo/actions/runs/46998486628) hat für beide Bibliotheken drei synthetische Szenarien mit denselben Quellgrößen und Asset-Anzahlen durchlaufen. Alle Assets wurden nach dem Lesen per Byteanzahl und Prüfsumme geprüft. Gemessen wurde der RSS-Peak eines Chromium-Renderers; RSS ist ein grober Prozesswert und kein exakter exklusiver Speicherverbrauch der Webseite.

| Bibliothek / Paket | Renderer-RSS-Zunahme | Renderer-RSS Spitze | ZIP-Schreiben | ZIP-Lesen |
|---|---:|---:|---:|---:|
| zip.js / 10 MiB | +109,3 MiB | 192,5 MiB | 81 ms | 278 ms |
| JSZipp / 10 MiB | +50,0 MiB | 133,3 MiB | 84 ms | 64 ms |
| zip.js / 20 MiB | +128,8 MiB | 211,2 MiB | 120 ms | 528 ms |
| JSZipp / 20 MiB | +90,0 MiB | 173,4 MiB | 165 ms | 111 ms |
| zip.js / 80 MiB (4 × 20 MiB) | +222,9 MiB | 304,5 MiB | 577 ms | 2.515 ms |
| JSZipp / 80 MiB (4 × 20 MiB) | +274,6 MiB | 356,5 MiB | 576 ms | 436 ms |

**Einordnung:** zip.js hatte in diesem einen 80-MiB-Test einen um rund 51,7 MiB niedrigeren Renderer-RSS-Peak als JSZipp. Bei 10 und 20 MiB lag zip.js in dieser Messung jedoch höher und das Lesen war langsamer. Die Profile sind Screening-Messungen mit synthetischen Inhalten, Chromium und unterschiedlichen Reader-Ausgabewegen: zip.js liefert an einen zählenden WritableStream, JSZipp an eine vollständige Byte-Ausgabe. Sie sind keine allgemeingültige Bibliotheksrangliste. Beide Bibliotheken zeigten bei 80 MiB einen deutlichen Speicheranstieg; zip.js ist damit höchstens der bessere Prototyp-Kandidat für einen streambasierten Restore, aber noch keine Produktionsfreigabe.

### zip.js Chromium-Rundreise und tatsächliches Dekompressionslimit

- Lauf [#46998486628](https://github.com/haldoaios-Official/HalDo/actions/runs/46998486628): **6 Assertion-Gruppen bestanden** – nativer ESM-Import, ZIP-Ausgabe über `TransformStream`, striktes ZIP-Lesen, tatsächliche Byte-Zählung im `WritableStream`, CRC32 und Manifest-Rundreise.
- Ein absichtlich auf 1 KiB begrenzter Zielstream hat die 256-KiB-Testdatei während der Ausgabe zurückgewiesen. Das zeigt, dass die App die wirklich ausgegebenen Bytes begrenzen kann; die im ZIP deklarierten Größen allein bleiben untrusted.
- Derselbe Lauf: **16/16 aktive Media-Studio-Chromium-Regressionstests bestanden**.

## Vorläufige Entscheidung

`web-jszipp@1.0.8` bleibt ausschließlich ein Kandidat für isolierte Browser-/API-Prototypen. Wegen der dokumentierten In-Memory-Verarbeitung der Entry-Payloads ist es noch keine Produktionsentscheidung für große DAW-Projekte. Es wird noch nicht in `index.html` eingebunden und ist keine freigegebene Runtime-Abhängigkeit. JSZip bleibt Vergleichskandidat, aber sein vollständiges In-Memory-Verhalten ist für größere Audio-Projekte ungünstig. fflate 0.8.3 bleibt verworfen.

### Nachgewiesene Tests

- Node.js-Prototyp, Lauf [#46968442646](https://github.com/haldoaios-Official/HalDo/actions/runs/46968442646): **7 Assertions bestanden** (ZIP-Signatur, Schreiben/Lesen, Unicode, Manifest, bytegenaue Nutzdaten, ungültiges Archiv, Dekompressionslimit).
- Echter Chromium-Browser, Lauf [#46980929877](https://github.com/haldoaios-Official/HalDo/actions/runs/46980929877): **8 Assertions bestanden** (ESM-Import, Blob-Schreiben/Lesen, Deflate-Rundreise, Unicode-Pfad, Manifest, bytegenaue synthetische 32-KiB-Audiodaten, ungültige Archive, Eintragsgrößenlimit und Traversal-Zurückweisung).
- Im selben Chromium-Lauf: **16/16 aktive Music-/Video-Studio-Regression-Checks bestanden**.
- Die Negativtests in `scripts/test-zip-portability-security.mjs` prüfen fünf Gruppen: exakte Duplikate im Writer, case-only-Kollisionen, Unicode-NFC/NFD-Kollisionen, lokale/Central-Directory-Größenabweichung und Archivgrößenlimit. Lauf [#46996947767](https://github.com/haldoaios-Official/HalDo/actions/runs/46996947767) – **success**, alle fünf Gruppen bestanden.

**Grenze des Nachweises:** Die Tests benutzen synthetische Fixtures. Sie belegen weder ein vollständiges Projektpaket aus der Musikstudio-Oberfläche noch Wiederherstellung in einem frischen Browserprofil, Speicherverhalten bei großen Medien, Worker-Integration oder Sicherheit gegen alle ZIP-Manipulationen. Ein Chromium-Smoke-Test ist außerdem noch keine Prüfung in einem zweiten Browser.

### OPFS-Tempdatei-Cleanup

Der zusätzliche Cleanup-Test [#47000543811](https://github.com/haldoaios-Official/HalDo/actions/runs/47000543811) hat nach jedem der 10-/20-/80-MiB-Szenarien den OPFS-Tempordner geprüft und **keine zurückgebliebenen Dateien** gefunden. Gefundene Reste hätten den Test fehlschlagen lassen; der Test bereinigt solche Reste anschließend, damit CI keine Testdateien anhäuft. Der normale erfolgreiche Abschluss ist damit geprüft; Worker-Abbruch mitten im Schreiben, Browser-Schließen und OPFS-Quota-Fehler sind weiterhin offen.

## Sicherheitsregeln unabhängig von der Bibliothek

- ZIP-Parser nie als alleinige Sicherheitsgrenze behandeln.
- Manifest, erlaubte Dateipfade, Eintragsanzahl, komprimierte und entpackte Größen, Duplikate, erlaubte Dateitypen und Prüfsummen selbst streng validieren.
- Größenlimits vor und während der Dekompression durchsetzen; keine unbeschränkte Voll-Extraktion.
- Importdaten zunächst vollständig in kontrolliertem temporärem Speicher prüfen. Erst nach erfolgreicher Gesamtvalidierung Medien und Projekt in einer kontrollierten IndexedDB-Transaktion übernehmen.
- Fehler- und Abbruchtests müssen nachweisen, dass vorhandene Projekte und Assets unverändert bleiben.
- Bibliothek lokal versioniert ausliefern, niemals als unversionierte oder externe Laufzeit-CDN-Abhängigkeit.

## Offene Freigabepunkte

- Exakte npm-Tarball-/Release-Datei, SHA-256 und Lizenzbeilage verifizieren.
- Browser-ESM, Dedicated-Worker-Ausführung und OPFS-Tempstreams sind in isolierten Chromium-Prototypen nachgewiesen. Die zusätzliche Prüfung, dass nach erfolgreichem Schreiben keine OPFS-Tempdateien zurückbleiben, läuft in CI #47000543811; statische Pages-Vendoring-Pfade, Abbruchverhalten und ein zweiter Browser bleiben offen.
- Tatsächliche Browser-API, Worker-Pfade und ESM-Integration in Chromium und einem zweiten Browser testen.
- Bytegenaue WAV-Rundreise, Unicode, beschädigte Archive und Traversal wurden in synthetischen Node-/Chromium-Prototypen teilweise geprüft. Case-only-/NFC-/NFD-Kollisionen, lokale/Central-Directory-Größenmanipulation, Abbruch, Duplikat-IDs und reale ZIP-Archive müssen weiter geprüft werden; der neue Negativtest-Lauf ist noch offen.
- Maximal erlaubte Paketgröße und maximale Einzel-/Gesamtentpackgröße anhand gemessener Browser-Speichernutzung festlegen.
- Spitzen-Speicherverbrauch beim Schreiben und Lesen großer Audio-Assets messen; JSZipp-Profil #46999390510: beim synthetischen 80-MiB-Projekt +274,8 MiB Renderer-RSS (Ausgang 81,8 MiB, Spitze 356,6 MiB). zip.js ohne OPFS: +280,7 MiB (Ausgang 82,9 MiB, Spitze 363,6 MiB); zip.js mit OPFS-Dedicated-Worker: +135,1 MiB (Ausgang 175,6 MiB, Spitze 310,6 MiB). RSS ist ein grober Prozessmesswert, keine exakte exklusive Tab-Speicherangabe.
- `@zip.js/zip.js@2.25.1` ist in Chromium prototypisch getestet. Ein Dedicated Worker mit `createSyncAccessHandleTempStream` hat OPFS-Staging real ausgeführt: [CI-Lauf #46999390510](https://github.com/haldoaios-Official/HalDo/actions/runs/46999390510), bei 10/20/80 MiB wurden jeweils 2/2/5 OPFS-Tempstreams erstellt und die Medien bytegenau per Prüfsumme zurückgelesen. Renderer-RSS-Zunahme im 80-MiB-Szenario: +178,5 MiB (Ausgang 183,5 MiB; Spitze 362,0 MiB), gegenüber +316,1 MiB beim normalen Stream-Profil von zip.js im selben Lauf. Die Worker-/OPFS-Probe nutzt synthetische Dateien und ist noch keine Integration in `index.html`; Abbruch, Quota-Fehler, echter ZIP-Export aus der Musikstudio-Oberfläche und Wiederherstellung in frischem Browserprofil bleiben offen. Bis dahin kein Runtime-Einsatz.

## Nächster Schritt

Die OPFS-Tempdatei-Cleanup-Prüfung abschließen. Danach ZIP-Export aus realen Musikstudio-Projekten bauen, Staging/Validierung/Commit in IndexedDB atomar abbilden und Restore in frischem Browserprofil sowie Quota-, Abbruch- und Rollback-Fälle testen. Vor Runtime-Freigabe außerdem npm-Artefakt, SHA-256, Lizenzbeilage und lokal ausgelieferte Worker-/WASM-Pfade verifizieren. Bis dahin bleibt der vorhandene JSON-Export ausdrücklich ohne Audio-Binärdaten.

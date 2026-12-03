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

Der Cleanup-Test [#47000543811](https://github.com/haldoaios-Official/HalDo/actions/runs/47000543811) prüfte nach jedem der 10-/20-/80-MiB-Szenarien den OPFS-Tempordner und fand **keine zurückgebliebenen Dateien**. Der zusätzliche vendorte Browser-/Worker-Test in [#47001731110](https://github.com/haldoaios-Official/HalDo/actions/runs/47001731110) bestätigt ebenfalls, dass die lokale Bundle-Variante ihr OPFS-Tempverzeichnis nach Abschluss sauber hinterlässt. Worker-Abbruch mitten im Schreiben, Browser-Schließen und OPFS-Quota-Fehler sind weiterhin offen.

### Vendorte Browserdatei – lokaler Runtime-Prototyp

- Ablage: `assets/vendor/zipjs/zip-fs-native.min.js`, `assets/vendor/zipjs/LICENSE` und `assets/vendor/zipjs/README.md`.
- Die offizielle Upstream-Distribution beschreibt `zip-fs-native.min.js` als selbstständiges UMD-Bundle mit ZipReader/ZipWriter, eingebettetem Worker-Code und JavaScript-Fallback für Compression Streams. Es benötigt keine separate `zip-module.wasm`-Datei und keine CDN-Adresse.
- Der Test `scripts/test-zip-js-vendored-browser.mjs`, Lauf [#47001731110](https://github.com/haldoaios-Official/HalDo/actions/runs/47001731110), bestand **7 Assertion-Gruppen**: Upstream Git-Blob-SHA und BSD-Lizenz, UMD-API im Browser, klassischer Dedicated Worker, lokales OPFS-Staging, bytegenaues Readback, OPFS-Cleanup und keine Anfrage an fremde Origins. Verarbeitet wurden drei synthetische 256-KiB-Audiodateien; es ist keine Übertragung echter HalDo-Musikprojekte.
- **Freigabestatus:** Bundle ist lokal im Repository vorhanden und im Testbrowser funktionsfähig. Es wird weiterhin nicht von `index.html` oder der Musikstudio-Oberfläche geladen. Kein ZIP-Export-/Import-Button ist freigegeben.

## Sicherheitsregeln unabhängig von der Bibliothek

- ZIP-Parser nie als alleinige Sicherheitsgrenze behandeln.
- Manifest, erlaubte Dateipfade, Eintragsanzahl, komprimierte und entpackte Größen, Duplikate, erlaubte Dateitypen und Prüfsummen selbst streng validieren.
- Größenlimits vor und während der Dekompression durchsetzen; keine unbeschränkte Voll-Extraktion.
- Importdaten zunächst vollständig in kontrolliertem temporärem Speicher prüfen. Erst nach erfolgreicher Gesamtvalidierung Medien und Projekt in einer kontrollierten IndexedDB-Transaktion übernehmen.
- Fehler- und Abbruchtests müssen nachweisen, dass vorhandene Projekte und Assets unverändert bleiben.
- Bibliothek lokal versioniert ausliefern, niemals als unversionierte oder externe Laufzeit-CDN-Abhängigkeit.

## Offene Freigabepunkte

- Das exakt gepinnte npm-Paket `@zip.js/zip.js@2.25.1` wurde in CI mit `npm pack --dry-run --json` auf Versionskennung, BSD-3-Clause-Lizenz, enthaltene LICENSE-Datei, npm-Tarball-SHA-1 (`ce6921626464d509adb37ce5ff9b4c33f0ca8b88`) und SRI (`sha512-/ZRBU5LNmnmj/4SGnvSmYe5UMavqeOg4MvfoMhAr0CRQGpRITwOJ8QD+9ppCIEkuzXJVDz0pIc8ZHCXoKCio1Q==`) geprüft. Der vendorte `zip-fs-native.min.js` stimmt per Git-Blob-SHA mit dem Upstream-Tag `v2.25.1` überein (`a07474037f36dda19c7361442c3dd8ac890e4924`); die BSD-Lizenzdatei ist ebenfalls mit dem Upstream-Blob (`c4fd485e3d1084008e5dbdd540a05384525c9858`) abgeglichen.
- Die lokal vendorte UMD-Variante `assets/vendor/zipjs/zip-fs-native.min.js` wurde in Chromium als Script geladen und in einem klassischen Dedicated Worker per `importScripts` ausgeführt. Der Test [#47001731110](https://github.com/haldoaios-Official/HalDo/actions/runs/47001731110) hat ZIP-Erstellung, OPFS-Staging, bytegenaues Readback, OPFS-Cleanup und das Ausbleiben externer CDN-Anfragen bestanden. Die Datei wird noch nicht von `index.html` oder `HalDo/apps/music-studio-pro/music-studio-pro.js` in der Produktivoberfläche geladen; es ist ein lokaler Runtime-Prototyp.
- Tatsächliche Browser-API, Worker-Pfade und ESM-Integration in Chromium und einem zweiten Browser testen.
- Bytegenaue WAV-Rundreise, Unicode, beschädigte Archive und Traversal wurden in synthetischen Node-/Chromium-Prototypen teilweise geprüft. Case-only-/NFC-/NFD-Kollisionen, lokale/Central-Directory-Größenmanipulation, Abbruch, Duplikat-IDs und reale ZIP-Archive müssen weiter geprüft werden; der neue Negativtest-Lauf ist noch offen.
- Maximal erlaubte Paketgröße und maximale Einzel-/Gesamtentpackgröße anhand gemessener Browser-Speichernutzung festlegen.
- Speicherprofile sind weiterhin nur synthetische Chromium-RSS-Messungen und keine exakte exklusive Tab-Speicherangabe. Im aktuellsten Lauf #47001731110 stieg der Renderer-RSS beim 80-MiB-Paket um +223,0 MiB mit zip.js ohne OPFS, +139,0 MiB mit OPFS-Dedicated-Worker und +274,7 MiB mit JSZipp. Bei 10/20 MiB lagen die OPFS-Zunahmen bei +86,7/+88,7 MiB. Das ist ein belastbarer Hinweis für den Prototyp-Pfad, aber keine RAM-Garantie für echte DAW-Projekte.
- `@zip.js/zip.js@2.25.1` ist in Chromium prototypisch getestet. Der neueste Dedicated-Worker-/OPFS-Lauf [#47001731110](https://github.com/haldoaios-Official/HalDo/actions/runs/47001731110) hat bei 10/20/80 MiB 2/2/5 OPFS-Tempstreams erstellt, die Medien bytegenau per Prüfsumme zurückgelesen und keine Tempdateien hinterlassen. Die lokal vendorte `zip-fs-native.min.js`-Variante bestand zusätzlich den separaten 7-Gruppen-Browser-Test: Upstream-Bundle-/Lizenz-Blob-SHAs, UMD-API, klassischer Worker, lokales OPFS-Staging, Readback, Cleanup und keine CDN-Anfragen. Alle Dateien liegen nun unter `assets/vendor/zipjs/`; das ist noch keine Produktintegration.

### End-to-End-Nachweis – Musikstudio-UI und frischer Browser

Der CI-Lauf [#47002979424](https://github.com/haldoaios-Official/HalDo/actions/runs/47002979424) führte zusätzlich `scripts/test-music-project-portability.mjs` gegen die aktiven Produktivdateien `HalDo/apps/music-studio-pro/music-studio-pro.js`, `HalDo/apps/music-studio-pro/music-studio-portability.js` und `HalDo/apps/music-studio-pro/workers/music-studio-portability-worker.js` aus. **9/9 Portabilitätsprüfungen bestanden:**

1. Ein echtes Musikstudio-Projekt mit importierter WAV-Datei und Arrangement-Clip wurde über die UI als ZIP exportiert; OPFS-Staging wurde abgeschlossen und bereinigt.
2. Das ZIP enthält ein Manifest, Projekt-JSON und separate Binärdatei unter einem festen, sicheren relativen Medienpfad. Das Manifest enthält Asset-ID, Metadaten und SHA-256-Prüfsumme.
3. Der vorhandene JSON-Export blieb verfügbar und exportiert weiterhin nur Projektzustand/Metadaten, keine Audio-Binärdateien.
4. Eine strukturell gültige, aber am Audioinhalt manipulierte ZIP-Datei wurde nach dem SHA-256-Vergleich abgewiesen; Projektzustand und IndexedDB blieben unverändert.
5. Ein tatsächlicher `QuotaExceededError` beim Anlegen des Audio-Datensatzes brach die IndexedDB-Schreibtransaktion atomar ab; es blieb kein importiertes Asset zurück.
6. Ein injizierter Fehler beim Speichern des neuen Projektzustands in `H.Store` löste das Löschen der zuvor gestagten IndexedDB-Assets aus; der vorherige Projektstand blieb erhalten.
7. Import in einem **separaten frischen Browserkontext** stellte Projekt und WAV-Datei wieder her. Ein bestehender lokaler Asset-Datensatz mit derselben ursprünglichen ID wurde nicht überschrieben; die importierte Datei bekam eine neue Asset-ID und die Clip-Referenz wurde aktualisiert.
8. Die wiederhergestellte Blob-Datei ließ sich abspielen; ihr 440-Hz-Signal war im erneut gerenderten WAV-Export nachweisbar.
9. Keine ungefangenen JavaScript-Laufzeitfehler im Portabilitätsablauf.

Im selben Workflow [#47003452774](https://github.com/haldoaios-Official/HalDo/actions/runs/47003452774) bestanden auch **16/16** vorhandene Music-/Video-Studio-Regressionstests. GitHub Pages Build/Deployment [#47003451508](https://github.com/haldoaios-Official/HalDo/actions/runs/47003451508) war für denselben Main-Commit erfolgreich.

**Produktumfang der ersten ZIP-Version:** maximal 200 Medien, maximal 20 MiB pro Datei, maximal 80 MiB Audio-Gesamtgröße und maximal 96 MiB ZIP-Datei. Der Import decodiert jede Datei erneut, bevor er sie in IndexedDB übernimmt. Neue Binärdaten werden als Blob gespeichert; bestehende ArrayBuffer-Datensätze bleiben durch den Playback-Adapter lesbar.

**Noch offene Freigabepunkte:** Worker-Abbruch mitten in einem laufenden Export/Import, explizite Abbruchschaltfläche, Fenster-Schließen während OPFS-Schreiben, größere Multi-Asset-Projekte an den 80-MiB-Grenzen, ein zweiter Browser und Wiederherstellung der OPFS-Bereinigung bei erzwungenem Worker-Abbruch. Die getestete vollständige Runde verwendet ein einzelnes 4-Sekunden-WAV und einen Arrangement-Clip; sie beweist noch keine unbegrenzte DAW-Projektgröße.

## Nächster Schritt

Die erste vollständige ZIP-Runde ist jetzt in der Musikstudio-Oberfläche integriert und end-to-end geprüft. Als nächstes folgen: (1) Worker-Abbruch und Ressourcen-/OPFS-Cleanup bei Schließen/Abbruch, (2) Multi-Asset-Projekte bis an die 20-MiB-/80-MiB-Grenzen, (3) zweiter Browser und (4) erneutes Öffnen/Wiederherstellen eines importierten Projekts nach vollständigem Browser-Neustart. Erst nach diesen Tests wird die ZIP-Funktion als vollständig freigegeben markiert. Der JSON-Export bleibt bewusst als rückwärtskompatibler Metadaten-/Projektzustandsexport bestehen.


### Aktualisierung – kooperativer Abbruch und Cleanup (03.12.2026)

Die nachfolgende Implementierung und die CI-Prüfung **ersetzen den oben genannten offenen Abbruchpunkt für den getesteten Chromium-Pfad**:

- Der Dedicated Worker verarbeitet einen expliziten Cancel-Befehl und meldet Fortschritt für ZIP-Export und -Import. Der Abbruch ist kooperativ: Ein gerade laufender ZIP-Eintrag darf seinen aktuellen asynchronen Schritt beenden; danach wird an einem sicheren Checkpoint abgebrochen.
- Jeder Export erhält ein eigenes OPFS-Verzeichnis. Die vom zip.js-Writer erzeugten Tempstreams werden explizit mit `.dispose()` freigegeben; das request-spezifische Verzeichnis wird anschließend entfernt. Cleanup-Fehler werden nicht als erfolgreicher Abschluss ausgegeben.
- Die Studio-Oberfläche zeigt während eines ZIP-Vorgangs `ZIP-Abbrechen`, verhindert einen parallelen zweiten Transfer und fordert beim Schließen des Musikstudio-Fensters den Abbruch an.
- CI [#47005022623](https://github.com/haldoaios-Official/HalDo/actions/runs/47005022623) – **12/12** vollständige Music-Project-Portability-Chromium-Checks und **16/16** aktive Music-/Video-Studio-Regressionstests bestanden. Nachgewiesen sind Abbruch während Export und Import, keine ZIP-Download-Ausgabe beim UI-Abbruch, keine OPFS-Reste, unveränderter Projektzustand/IndexedDB beim Import-Abbruch sowie weiterhin die WAV-Wiederherstellung mit nachweisbarem 440-Hz-Signal.
- Das ist kein Nachweis für Firefox/Edge oder für einen Browser-Prozessabsturz bzw. erzwungenes Beenden des Workers. Diese Fälle bleiben gesonderte offene Prüfungen.

**Status nach dieser Aktualisierung:** Kooperativer Export-/Import-Abbruch, UI-Abbruch und reguläre OPFS-Bereinigung sind in Chromium end-to-end geprüft. Multi-Asset-Projekte an den integrierten 20-/80-MiB-Grenzen, Cross-Browser-Verhalten, Browser-Neustart/Restore sowie Wiederherstellung nach Prozessabsturz bleiben offen.

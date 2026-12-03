# HalDo v167–v182: main-basierte Integrationsprüfung

**Stand:** 3. Dezember 2026  
**Ziel-Branch:** `main`  
**Arbeits-PR:** [#67](https://github.com/haldoaios-Official/HalDo/pull/67)  
**Status:** Draft · Integration und Browser-Abnahme noch offen

## Warum dieser Port existiert

Die früheren v167–v182-Änderungen lagen auf einem inzwischen stark abgewichenen Branch. Sie werden deshalb nicht über den veralteten PR #1 oder dessen Folge-PR #3 in `main` übernommen. Dieser Port beginnt auf dem aktuellen `main`-Commit nach der Storage-Härtung aus PR #66 und kopiert nur die benötigten Module und Modell-Dateien.

## Integrierte Module

| Bereich | Module / Apps | Integrationsart |
|---|---|---|
| Medizinische Dokumentation | Laborwerte, Medikamentenplan | Neuer verschlüsselter Medical-Vault-Bereich |
| Pflege & Termine | Pflegeprotokoll, Arzttermine & Überweisungen | Neue Medical-Vault-Formulare |
| Medizinisches Wissen | Krankheitslexikon, Medikamentenlexikon | Neue Wissens-Kataloge mit Quellenhinweisen |
| Dokumente | PDF- & Druck-Center, Dokumenten-Scanner | Neue Module; OCR und persistente Scan-Ablage sind nicht als vorhanden ausgewiesen |
| Datenschutz | Privacy & Consent Center | Neues Berechtigungsmodul mit expliziter Sitzungsfreigabe |
| Datenspeicher | DataVault | Neuer verschlüsselter IndexedDB-Tresor |
| Bestehende Apps | Workout, Werkzeuge, Rezepte, Textanalyse, Datum, Geräteinfo, Atemtrainer, Wissenschaftsrechner, Einheiten, Heatmap, QR, Wissenschaftslabor, WLAN/Bluetooth | Vorhandene IDs werden erweitert, nicht dupliziert |
| Plattformkern | Branding, AI Core, Permission Core, Permission Policy, Permission Lifecycle | Gemeinsame Plattformdienste statt App-Kopien |

## A–Z-Kategorien und Registry

Der Port ergänzt zehn neue eindeutige Registry-IDs:

- `laborwerte-pro`, `medikamentenplan-pro`
- `pflegeprotokoll-pro`, `arzttermine-pro`
- `krankheitslexikon-pro`, `medikamentenlexikon-pro`
- `pdf-center`, `document-scanner`
- `privacy-center`, `data-vault`

Der zentrale Kategorie-Adapter führt diese IDs in D, K, L, M, P und S zusammen und entfernt doppelte Kategorie-Platzierungen aus älteren Modulerweiterungen. Die Integrationsprüfung erwartet 97 Registry-Apps und 97 eindeutige sichtbare A–Z-Apps bei 26 Kategorien. 44 geplante A–Z-Referenzen bleiben bewusst ohne Registry-Eintrag; sie werden nicht als fertige Apps dargestellt.

## 3D-Anatomie und Modellbausteine

Der vorhandene, stabilisierte v151-`HalDo.Anatomy3D`-Viewer bleibt der einzige aktive Viewer in `index.html`. Sein `open3D()`-Einstieg und der getrennte Arztbuch-Überblick bleiben erhalten. Ein zweiter Viewer wurde bewusst nicht übernommen, weil er die zentrale Startstrecke duplizieren würde.

Der Port enthält zusätzlich die Modellbausteine `models/catalog.js`, `models/loader.js` und `models/skeleton.js`. Die Browser-Regression prüft deren Profilpfade, lokale GLB-Erreichbarkeit, die 179 anatomischen Knochen-Definitionen samt deutschen Bezeichnungen/Regionen und den schematischen Aufbau für die unterstützten Profile. Diese Bausteine sind damit separat testbar, aber **noch nicht vollständig in die vorhandene Viewer-Oberfläche eingebunden**. Die direkte UI-Integration bleibt ein eigener Abnahmeschritt.

Die Profile adult_male/adult_female und infant sind im Katalog als `partial` markiert; neonate ist ein `placeholder`. Vorhandene lokale GLB-Dateien sind kein vollständiges, klinisch geprüftes anatomisches Gesamtmodell. Die schematische Lehrdarstellung nutzt willkürliche Einheiten und ist nicht für Diagnose, Behandlung oder klinische Vermessung bestimmt.

## Datenschutz und Funktionsgrenzen

- Der Permission Core verlangt ausdrückliche, sitzungsbezogene Freigaben; dauerhafte Medienfreigaben sind nicht aktiviert.
- Der DataVault nutzt lokale IndexedDB-Verschlüsselung. Der Entschlüsselungsschlüssel bleibt im Arbeitsspeicher; Remote-Synchronisierung und Schlüsselwiederherstellung sind nicht vorhanden.
- Der AI Core meldet kein aktives Inferenz- oder Agenten-Backend und keine Authentifizierung. Diese Funktionen dürfen nicht als verfügbar dargestellt werden.
- Medizinische Einträge dienen der Dokumentation und Information. Die Module stellen keine Diagnose und ersetzen keine ärztliche Verordnung.
- Der Dokumenten-Scanner meldet in seiner eigenen Status-API derzeit keine OCR- oder persistente Scan-Ablage.
- Das bestehende `music-studio-pro.js` bleibt die kanonische Musik-Studio-Implementierung. Das alte zusätzliche `musik.js` wird bewusst nicht eingebunden.

## Prüfplan / Freigabegate

1. Registry- und A–Z-Vertrag: 97 eindeutige Apps, 97 sichtbare Zuordnungen, keine doppelten Kategorie-Platzierungen.
2. Echter HalDo-Hauptshell-Browsertest für Medizin und Kernmodule.
3. Bestehende Arztbuch-Tresor-Kompatibilität und Storage-Fehlerbehandlung.
4. 3D-Anatomie-Launcher, Skelettmodul und vorhandene GLB-Dateien.
5. System Center, Welcome, Jarvis, AI Memory sowie Media- und Update-Center-Regressionen.

**Der PR bleibt Draft, bis alle zugehörigen Prüfungen auf dem aktuellen PR-Commit erfolgreich sind.** Ein vorhandener Launcher, eine Registry-ID oder eine bestandene Teilprüfung ist keine vollständige App-Abnahme. Die zentrale App-Abnahme-Matrix bleibt maßgeblich; neue Module erhalten erst nach eigenen Funktions-, Daten-, Fehler- und Sicherheitstests den Status „fertig“.

## Release-Status

- Änderungen in diesem Dokument und PR #67 liegen noch nicht in `main`.
- Die Storage-Härtung aus PR #66 ist bereits in `main`.
- Dieser Draft-PR ist nicht deployed; die GitHub-Pages-Live-Seite wird durch diesen Draft nicht verändert.

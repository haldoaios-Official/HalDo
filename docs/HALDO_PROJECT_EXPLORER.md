# HalDo Projekt- und Modul-Explorer

**Stand:** 29.11.2026  
**UI:** System Center Pro → **Projekt**  
**Katalog:** `project-catalog.json`

## Inhalt

Der Projekt-Explorer zeigt den versionierten Datei- und Modulbestand des HalDo-Repositories. Der Katalog wird aus dem Git-Baum erzeugt und enthält Dateipfad, Größe, Git-Blob-SHA, Dateityp, Projektbereich und einen vorsichtigen Einbindungsstatus.

## Statusdefinitionen

- **Hauptseite:** `index.html`, der Startpunkt der aktuellen Shell.
- **In Haupt-Shell geladen:** ein lokales `script src`-Element aus `index.html` referenziert die Datei. Das ist ein Einbindungsnachweis, keine Funktionsabnahme.
- **Eigenständiger HTML-Einstieg:** separate HTML-Seite; sie ist nicht automatisch in die Haupt-Shell integriert.
- **Quellcode im Repository:** Datei liegt im Git-Bestand; eine direkte Script-Einbindung aus `index.html` wurde nicht festgestellt.
- **Asset · Verwendung prüfen:** Bild, GLB oder Archiv. Ein Asset ist keine startbare Anwendung; seine tatsächliche Nutzung muss separat geprüft werden.
- **Dokumentation / Test / Workflow:** Projekt- und Qualitätsartefakte.

## Funktionen

- Suche über Dateipfad, Modulbereich, Typ und Status.
- Filter nach Projektbereich, Dateityp und Einbindungsstatus.
- Seitenweise Dateiliste mit Dateigröße und Direktlink zum unveränderlichen Git-Commit.
- Summen nach Bereichen und Einbindungsstatus.
- Aktualisierung durch erneutes Laden von `project-catalog.json`.

## Genauigkeit und Grenzen

Der Katalog scannt den Git-Baum eines exakt angegebenen Commits. Die Katalogdatei selbst ist aus dem Eintragssatz ausgenommen, damit keine zirkuläre Selbst-Hash-Berechnung entsteht. Ein CI-Test vergleicht alle übrigen Pfade, Größen und Blob-SHAs mit dem aktuellen Git-Checkout und prüft, dass „In Haupt-Shell geladen“ genau den lokalen Skriptquellen in `index.html` entspricht.

Die Suche durchsucht Dateimetadaten und Pfade, nicht den Quelltextinhalt. Der Katalog behauptet weder, dass ein Modul fehlerfrei ist, noch dass seine Funktionen im Browser bereits getestet wurden. Für GLB-Dateien bedeutet der Status nur, dass das Modell im Repository vorhanden ist; Anatomie- und Avatar-Assets bleiben getrennte Klassen.

## Pflege

Bei Änderungen an Dateien oder Script-Einbindungen muss `project-catalog.json` aus dem neuen Commit-Baum neu erzeugt werden. Der Workflow `validate-visual-assets.yml` führt dafür `scripts/test-project-catalog.mjs` aus.


## App-Funktions- und Abhängigkeitsprüfung

Im System Center Pro gibt es zusätzlich den Bereich **Funktion & Abhängigkeiten**. Er nimmt die aktuell zur Laufzeit aus der App-Registry gelesenen Einträge und vergleicht sie mit zwei getrennten Quellcode-Nachweisen:

- **Launcher-Dispatch:** Ein expliziter app.id-Zweig in der bestehenden HalDo.Launch-Kette oder in einer geladenen Integrations-Bridge.
- **Modul:** Ein Objekt unter der App-ID oder einem dokumentierten Alias mit einer open()-Methode.

Die Ergebnisse werden getrennt ausgewiesen: Route + Modul, Route + generische Basisfunktion, Route ohne Modulnachweis, Modul ohne expliziten Route-Nachweis oder beides nicht nachgewiesen. Die Liste kann nach App, A–Z-Kategorie und Prüfstatus durchsucht und gefiltert werden.

**Wichtige Grenze:** Diese Prüfung ist eine statische Laufzeit-Inventur. Eine gefundene Dispatch-Bedingung oder open()-Methode beweist nicht, dass die App tatsächlich startet, ihre Daten korrekt speichert, mobil funktioniert oder vollständig ist. Dafür sind zusätzliche Browser-Akzeptanztests pro App erforderlich. Die Ansicht darf deshalb keinen Status „fertig“ oder „voll funktionsfähig“ aus Quellcode-Metadaten ableiten.

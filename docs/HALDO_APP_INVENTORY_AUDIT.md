# HalDo AI OS Pro Max – App-Katalog-, System-Center- und 3D-Anatomie-Audit

**Prüfdatum:** 29.11.2026  
**Geprüfter Stand:** Branch `fix/haldo-welcome-build-contract-20261129`, Commit `0a8b209e83541f73788aa836de58cc6ef7fe204f`  
**Hauptdatei:** `index.html`  
**Zweck:** Tatsächlichen Bestand, sichtbare Apps, Startwege und geplante A–Z-Kapazität voneinander trennen. Dieses Dokument ist eine Code-/Dateibaumprüfung, keine Browserabnahme.

## 1. Ergebnis in Zahlen

| Kennzahl | Befund | Bedeutung |
|---|---:|---|
| Geplante A–Z-Kapazität | 375 | Summe der 26 Kategorie-Sollwerte; keine Zahl fertiger Apps |
| Benannte Registry-Einträge | 78 | 71 Einträge in der Basisliste plus `chat-pro` sowie 3 v165- und 3 v166-Apps |
| App-IDs in den A–Z-Zuordnungslisten | 140 | Roh-Zuordnungen aus dem Master-Block |
| Eindeutige zugeordnete App-IDs | 68 | Nach Abgleich mit den tatsächlich benannten Registry-Einträgen |
| Nicht in der Registry vorhandene A–Z-IDs | 45 | Werden durch den aktuellen Namensabgleich nicht als App-Karten ausgegeben |
| Wiederholte Kategorie-Platzierungen | 33 | Bereits zugeordnete IDs erscheinen in mehreren Buchstaben-Kategorien |

**Wichtig:** 78 Registry-Einträge sind nicht gleichbedeutend mit 78 vollständig geprüften, professionell fertigen Apps. Für jede App müssen Startziel, echte Funktion, Persistenz, Fehlerverhalten, Datenschutz, Responsive-Verhalten und Tests separat nachgewiesen werden.

## 2. Gefundene Probleme

### A. App-Browser zeigt nicht den gesamten Bestand
- Die spätere App-Browser-v2-Implementierung überschreibt die frühere App-Browser-Funktion.
- Die Startseite zeigt nur `featured.slice(0, 20)`, obwohl die Registry nach den nachfolgenden v165-/v166-Blöcken 78 benannte Einträge enthält.
- Die Kategorieansichten verwenden eine eigene statische Beispielsammlung (`CAT_APPS`) statt die echte Registry-/Launcher-Zuordnung.
- Beim Klick auf diese statischen Beispielkarten wird überwiegend nur ein generischer Begrüßungsbildschirm geöffnet; das ist kein Nachweis, dass die zugehörige Fach-App implementiert ist.
- Der Master-Block baut `getCategoryApps()` aus den Registry-Namen. IDs, die nicht in der Registry stehen, werden herausgefiltert. Darunter sind aktuell unter anderem `meds`, `anatomy`, `lab`, `symptom`, mehrere Pflege-/Gesundheitsmodule, Arbeits-Apps und Entwickler-Apps.

### B. System Center ist im Hauptsystem nicht aktiv integriert
- `system-center.js`, `apps.js`, `registry.js` und `app-manager.js` liegen im Repository.
- Die aktuelle `index.html` lädt diese Dateien jedoch nicht als Script-Module.
- `system-center.js` beendet sich außerdem sofort, wenn `HalDo.Runtime` fehlt, und erwartet `HalDo.Apps.list()`.
- Die aktuelle Hauptdatei stellt diese Runtime-/Apps-API nicht bereit. Ein bloßes zusätzliches Script-Tag würde daher keine sichere Integration herstellen.
- Die ältere Registry-/Runtime-Architektur muss entweder sauber adaptiert oder bewusst durch eine einzige aktuelle Registry ersetzt werden. Zwei konkurrierende App-Register dürfen nicht parallel als Wahrheit gelten.

### C. Arztbuch und Anatomie haben mehrere, nicht einheitlich verbundene Implementierungen
- In `index.html` existieren Inline-Module für `HalDo.Arztbuch`, `HalDo.Health` und `HalDo.Anatomy`.
- Die aktuelle Anatomie-Startfunktion ist eine vereinfachte interne Darstellung und nicht automatisch der eigenständige GLB-Viewer.
- `arztbuch.js` und `blitzer.js` liegen als eigenständige Dateien vor, werden von der Hauptdatei aber nicht per Script-Tag geladen. Ihre Funktionen dürfen nicht als Bestandteil der aktiven Shell gezählt werden, bevor die Integration belegt ist.
- Vor der Zusammenführung ist eine kanonische Arztbuch-App festzulegen. Bestehende Daten-/Speicherschlüssel und Funktionen müssen erhalten bleiben.

### D. 3D Anatomie lädt ein externes Modell statt eines nachgewiesenen lokalen Hauptmodells
- `anatomie.html` ist vorhanden und nutzt Three.js 0.160 mit GLTFLoader und DRACOLoader.
- Die Datei lädt aktuell `https://raw.githubusercontent.com/hpfrei/body-anatomy-3d-viewer/main/public/body.glb`.
- Der Kommentar erwähnt `./body.glb` als mögliche lokale Alternative; eine solche Datei wurde im Repository-Root und im Root von `models/` nicht gefunden.
- Unter `models/adult_male/` sind zahlreiche einzelne Knochen-GLBs vorhanden. Diese sind wertvolle Assets, aber nicht automatisch ein vollständiges Körper-/Organmodell und dürfen nicht ungeprüft als Avatar oder Ganzkörpermodell verwendet werden.
- Es gibt im Hauptsystem noch keinen nachgewiesenen Launcher, der den eigenständigen Viewer zuverlässig öffnet. Modell-Fallback, Ladefehler, Retry, Kamera-/Bounds-Anpassung und mobile Interaktion müssen vor einer Fertig-Markierung geprüft werden.

## 3. Verbindliche Zielarchitektur

1. **Eine Registry als einzige Quelle:** stabile App-ID, HalDo-Name, Kategorie, Icon, Beschreibung, Entry-Datei, Launcher-Handler, Reifegrad, Speicherstrategie, Berechtigungen und Teststatus.
2. **Drei klar getrennte Reifegrade:**  
   - **Benutzbar / geprüft:** echter Launcher, echte Kernfunktion, Persistenz-/Fehlertests und dokumentierte Grenzen vorhanden.  
   - **In Arbeit:** Modul oder Teilfunktion vorhanden, aber mindestens ein wesentlicher Integrations-/Qualitätsnachweis fehlt.  
   - **Geplant:** Produktwunsch oder A–Z-Platzhalter; nicht als fertige App starten.
3. **System Center Pro:** zeigt alle 26 Kategorien, alle registrierten Apps, geplante Plätze, fehlende Launcher, Modul-/Dateipfade, Versionen, Teststatus und letzte bekannte Fehler. Filter und Suche müssen funktionieren.
4. **App-Browser:** zeigt alle registrierten Apps statt nur der ersten 20. Geplante Apps bleiben sichtbar, sind aber klar als geplant markiert und erhalten keinen irreführenden Startknopf.
5. **Arztbuch:** eine kanonische HalDo-Arztbuch-App mit klaren Untermodulen für Krankheiten, Medikamente, Laborwerte, Pflege, Dokumentation, Vitaldaten, Notfall, Geräte und 3D-Anatomie.
6. **Anatomie 3D Pro Max:** eigenständiger, klar verlinkter Viewer mit lokaler/versionsgebundener Modellquelle, Fehlerzustand und Retry. Anatomie-Assets und Avatar-Assets bleiben strikt getrennt.
7. **Qualitätsnachweis:** jede App erhält einen eigenen Contract-/Integrationstest. Eine Datei oder ein Registry-Eintrag allein ist kein Fertig-Nachweis.

## 4. Nächste Umsetzung in kleinen, prüfbaren Schritten

- [ ] Zuerst eine maschinenlesbare Bestandsaufnahme der 78 Registry-Einträge und 26 Kategorien erzeugen.
- [ ] Die 45 fehlenden Kategorie-IDs entweder korrekt registrieren oder ausdrücklich als geplant kennzeichnen.
- [ ] Die 33 Mehrfachzuordnungen fachlich prüfen und gewünschte Mehrfachkategorien ausdrücklich deklarieren.
- [ ] App-Browser so umbauen, dass er die echte Registry nutzt und alle Einträge mit Reifegrad zeigt.
- [ ] System Center auf dieselbe Registry umstellen; alte Runtime-Module nicht ungeprüft laden.
- [ ] Arztbuch-Startziel vereinheitlichen und vorhandene Arztbuch-Dateien/Funktionen einzeln integrieren.
- [ ] Anatomie-Viewer über einen echten Launcher öffnen und Modellquelle/Fallback absichern.
- [ ] Danach Desktop-, Tablet- und Mobil-Browserabnahme durchführen.

## 5. Prüfgrenzen

- Die Kennzahlen stammen aus statischer Auswertung der aktuellen `index.html`-Registry- und Kategorieblöcke.
- Die Prüfung bestätigt keine erfolgreiche Browserausführung, keine medizinische Freigabe und keine klinische Vollständigkeit.
- GitHub Pages wurde in diesem Audit nicht als aktualisiert bestätigt.
- PR #11 bleibt ein separater, offener Welcome-Metadaten-Fix. Dieses Audit wird auf einem eigenen Folgebranch geführt.

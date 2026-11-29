# HalDo AI OS Pro Max Professional – Visual Identity & Asset Audit

**Prüfdatum:** 29.11.2026  
**Basis:** Repository-Branch `audit/haldo-app-catalog-system-center-20261129`  
**Ziel:** Die bereits vorhandenen Bild- und Motion-Elemente nachvollziehbar erfassen und so vorbereiten, dass sie in der Oberfläche tatsächlich sinnvoll verwendet werden können.

## 1. Im Repository nachgewiesene Bilddateien

| Datei | Geprüfte Rolle im Katalog | Geplante Verwendung | Grenze |
|---|---|---|---|
| `logo.png` | Originales HalDo-Markenporträt | Welcome, Markenprofil und App-Kopfbereiche | Nicht durch KI-Gesichter oder Avatare ersetzen |
| `cyborg.png` | Cyborg-Konzeptbild | Cyborg-Erlebnis und Avatar-Auswahlvorschau | Bild allein ist kein interaktiver Cyborg |
| `earth.png` | Erde-/Weltraummotiv | Kosmisches Dashboard und Welt-/Weltraumbereich | Bild allein ist keine 3D-Globus-Funktion |
| `haldo-face.jpg` | Vorhandene Legacy-Bilddatei | Noch nicht automatisch zuordnen | Rolle/Beziehung zum Originalporträt erst bestätigen |

Die Dateien `logo.png`, `cyborg.png` und `earth.png` sind im Repository-Root vorhanden. Die Zuordnung ist bewusst konservativ: Es werden keine unbekannten Chat-Bilder als bereits in GitHub gespeichert ausgegeben.

## 2. Bereits vorhandene programmatische Bild-/Bewegungselemente

- `js/haldo-welcome-motion.js`: kosmische Sternenebene und Sonnen-/Lichteffekt.
- `js/haldo-angel-emblem.js`: SVG-Flügelmotiv um das bestehende Porträt.
- Beide Module müssen die bestehende `prefers-reduced-motion`-Rücksichtnahme behalten.

Diese Motion-Elemente sind Code-generierte Gestaltung und keine separaten Bilddateien.

## 3. Verbindliche Regeln für die Oberfläche

1. **Originalbild schützen:** `logo.png` bleibt das persönliche HalDo-Markenporträt. Keine automatische Ersetzung durch ein generiertes Gesicht.
2. **Bilder zweckgebunden einsetzen:** Ein Cyborg-Bild gehört in den Cyborg-Bereich, ein Erdmotiv in kosmische/Welt-Ansichten. Keine zufällige Wiederholung desselben Bildes in jeder App.
3. **Bild und Funktion trennen:** Eine Bildkarte darf eine App nicht als fertig oder interaktiv ausgeben. Starten darf nur ein nachgewiesener Launcher.
4. **Responsive und zugänglich:** sinnvolle Alternativtexte, passende Zuschnitte, mobile Layouts, ausreichender Kontrast und reduzierte Bewegung.
5. **Assets lokal und versioniert:** produktive Bildreferenzen sollen auf versionierte Repository-Dateien zeigen, nicht auf zufällige externe Bild-URLs.
6. **Neue Chat-Bilder erst übernehmen, wenn sie als Dateien vorliegen:** Für jedes Bild werden Originaldatei, gewünschter Zweck und Lizenz-/Nutzungsstatus erfasst. Eine Chat-Vorschau allein beweist nicht, dass die Bilddatei im GitHub-Repository liegt.

## 4. Noch nicht erledigt

- Die konkreten Bilddateien müssen in den passenden Welcome-/Dashboard-/App-Komponenten eingebunden und im Browser geprüft werden.
- Die Avatar-Auswahl benötigt getrennte Vorschauen für Mensch, Roboter und Cyborg; die Vorschau darf nicht als fertiger Live-Avatar ausgegeben werden.
- Für jede App ist ein passendes Bild-/Icon-Profil festzulegen, statt eine globale Einheitsgrafik zu verwenden.
- Die genaue Zuordnung von `haldo-face.jpg` ist offen.

**Status:** Asset-Inventar und Schutzregeln dokumentiert. Dies ist noch keine vollständige visuelle Integration und keine Browserabnahme.

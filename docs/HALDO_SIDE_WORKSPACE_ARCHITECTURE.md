# HalDo Side Workspace — links/rechts statt oberer/unterer App-Leisten

**Status:** Port auf aktuellen Main vorbereitet; Freigabe erst nach Desktop-, Tablet-, Kurz-Querformat-, Mobil-, Anatomie- und Inventarprüfung.
**Ziel:** Eine ruhige, wiedererkennbare Arbeitsfläche für die Haupt-Shell und alle Apps, die den gemeinsamen HalDo-Fenstermanager benutzen.

## Gestaltungsregel

- **Links:** App-Navigation und App-Auswahl als vertikale Leiste.
- **Mitte:** freie, vollhohe Arbeitsfläche für die aktive App, Chat-Unterhaltung, 3D-Viewer und Dokumente.
- **Rechts oben:** kompakte OS-Werkzeuge wie Menü, Theme, Hintergrund und Einstellungen.
- **Rechts unten:** Schnellzugriffe auf Chat, AI und Cyborg.
- **Oben und unten:** keine dauerhaft belegten Navigationsbalken. Die Arbeitsfläche läuft bis an die Bildschirmkanten und liegt nur zwischen den seitlichen Leisten.

## Responsive Verhalten

- **Desktop über 960 CSS-Pixel:** linke Leiste mit Text, rechte Werkzeugleiste; beide dauerhaft sichtbar.
- **Tablet bis 960 CSS-Pixel:** linke Leiste wird zum Icon-Bereich. Ein Menü-Klick öffnet sie als Overlay. Die rechte Leiste bleibt kompakt.
- **Mobil bis 640 CSS-Pixel:** keine dauerhaft reservierte linke Spalte. Die Navigation erscheint als aufklappbarer, gut lesbarer Drawer; die Arbeitsfläche behält den Platz neben der schmalen rechten Schnellleiste.
- Fenster werden innerhalb der tatsächlich verfügbaren Mitte geöffnet, zentriert und in Breite/Höhe begrenzt. Ziehen, Größenänderung und Maximieren dürfen nicht unter die Seitenleisten laufen.
- Escape, ein sichtbarer Scrim und Tastaturbedienung schließen den Navigations-Drawer. Beschriftungen bleiben auch bei kompakten Icons zugänglich.

## Einheitliche App-Regeln

Alle Apps sollen vorhandene App-Inhalte und ihre spezialisierten Werkzeuge behalten. Gemeinsame OS-Navigation gehört in die Shell; App-interne Navigation gehört in die App. Es werden keine zweiten Chat-/Avatar-/Einstellungsdienste eingeführt. Für komplexe Apps darf die Mitte eigene linke/rechte Arbeitsleisten haben – wie bereits im Chat Pro und im 3D-Anatomie-Arbeitsplatz –, aber keine konkurrierende obere/untere Leiste, die den Inhalt unnötig verkleinert.

## Technische Grenzen

Der gemeinsame Shell-Fenstermanager stellt die Grenzen der zentralen Arbeitsfläche bereit. Die 3D-Anatomie nutzt zusätzlich ihren Container-basierten Drei-Spalten-Arbeitsplatz. Mobile Ansichten dürfen dort unterhalb der Mindestbreite stapeln; 2D-Horizontal-Scrolling ist für normale Seiteninhalte kein Ersatz für responsives Reflow.

## Nachweis / Freigabe

Der Browser-Test muss reale Fenster öffnen, ziehen, skalieren und maximieren, sowie Desktop-, Tablet-, kurzes Querformat- und Mobil-Layouts prüfen. Zusätzlich muss der Anatomie-Regionenbereich über der scrollenden Teileliste anklickbar bleiben. Außerdem sind Tastaturbedienung, zugängliche Namen, keine ungefangenen Browserfehler und der vollständige Projektkatalog zu kontrollieren. Ein grüner visueller oder Build-Status allein gilt nicht als Beleg für funktionsfähige App-Funktionen.

**Grundsatz:** FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.

# HalDo Experience System

## Zweck

Das HalDo Experience System vereinheitlicht die visuelle Darstellung der Haupt-Shell und der tatsächlich aktiven Win-Pro-Fenster (`.win-pro`, `.win-header-pro`, `.win-body-pro`). Es ergänzt die bestehenden App- und Theme-Engines, statt parallel dazu ein zweites Fenstersystem oder ein zweites Farb-Theme-System aufzubauen. Die vorhandenen acht Resize-Griffe und das Minimierungs-Dock bleiben erhalten.

## Bedienbare Layout-Stile

Sieben komplette Oberflächen-Stile stehen im Display & Design Studio bereit:

- **Kosmos Glass** – kosmische Glasflächen und cyanblaue Lichtkanten.
- **Aurora Hologramm** – türkisfarbene Hologramm- und Aurora-Flächen.
- **Studio Pro** – ruhige, klare Profi-Arbeitsfläche.
- **Golden Angel** – warme Goldakzente.
- **Cyborg Neon** – Magenta-Cyan-Techniklook.
- **Minimal Focus** – reduzierte Flächen und wenig Ablenkung.
- **Light Professional** – helle Arbeitsflächen.

Die vorhandene Theme Engine bleibt verfügbar. Die neuen Layout-Stile regeln zusätzlich Flächen, Fensterrahmen, Leisten, Abstände und Lesbarkeit.

## Mehr nutzbare Bildschirmfläche

Die Leisten können zwischen **Kompakt** und **Komfort** umgeschaltet werden. Kompakt verwendet 52 px für die obere Kernleiste und 58 px für die untere Kernleiste; die Safe-Area des Geräts wird zusätzlich berücksichtigt. Komfort verwendet 56 px und 66 px.

Neue App-Fenster werden anhand der gemessenen Leistenpositionen und des sichtbaren Viewports positioniert. Auf Desktop-Bildschirmen wird zusätzlich die tatsächlich sichtbare linke Seitenleiste berücksichtigt: normale und maximierte Fenster bleiben rechts neben Navigation und angehefteten App-Starts. Ist die Seitenleiste eingeklappt, wird die freigegebene Breite wieder nutzbar. Auf schmalen Displays unter 680 px bleibt die Seitenleiste ein Overlay-Menü und App-Fenster behalten die bisherige Vollbreiten-Anpassung. Der Adapter arbeitet mit dem zuletzt im Hauptdokument gesetzten Win-Pro-Manager, nicht nur mit einer älteren `.window`-Variante. Die Standardgröße nutzt auf großen Displays einen großen Anteil der verfügbaren Höhe. Auf schmalen Displays werden Fenster auf die Arbeitsfläche zwischen oberer und unterer Leiste angepasst. Ein Maximieren-/Wiederherstellen-Knopf wird den bestehenden Fenstertitelleisten ergänzt.

## Living Companion

Die obere Leiste erhält einen direkten Einstieg mit dem Originalporträt `logo.png`. Der Knopf öffnet die vorhandene `HalDo.LivingAvatar`-Engine. Im Display Studio sind die vorhandenen Rollen HalDo AI, HalDo KI, Jarvis, Cyborg, Roboter und Hologramm als Schnellzugriffe aufgeführt.

Das originale Foto wird nicht überschrieben oder durch ein künstlich neu erzeugtes Gesicht ersetzt. Die bestehende Foto-Avatar-Oberfläche und die gemeinsame Voice-Hub-Anbindung bleiben zuständig für Avatar-Interaktion und Sprache. Eine vollständige 3D-Gesichtsanimation oder echte Lippen-Synchronisation wird durch dieses Layout-Modul nicht behauptet oder vorgetäuscht.

## Bedienung

- Magisches Zauberstab-Symbol oben: Display & Design Studio öffnen.
- `Ctrl+Shift+D` / `Strg+Umschalt+D`: Display Studio öffnen.
- `Escape`: Display Studio schließen.
- Die Stil-, Leisten- und Fensterwahl wird lokal im Browser gespeichert, sofern Browser-Speicher verfügbar ist.

## Nachweis

`scripts/test-experience-system-browser.mjs` prüft die Haupt-Shell in Chromium. Die Tests verifizieren die sieben Stilumschaltungen, die messbare Leistenhöhe, das Speichern der Auswahl, das Positionieren und Maximieren von Fenstern rechts neben der sichtbaren Desktop-Seitenleiste, die Nutzung des Originalporträts sowie das Layout bei 390 px Viewportbreite. Änderungen gelten erst nach erfolgreichem Browser- und CI-Lauf als nachgewiesen.

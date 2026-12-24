# HalDo Experience System

## Zweck

Das HalDo Experience System vereinheitlicht die visuelle Darstellung der Haupt-Shell und der tatsächlich aktiven Win-Pro-Fenster (`.win-pro`, `.win-header-pro`, `.win-body-pro`). Es ergänzt die bestehenden App- und Theme-Engines, statt parallel dazu ein zweites Fenstersystem oder ein zweites Farb-Theme-System aufzubauen. Die vorhandenen acht Resize-Griffe und das Minimierungs-Dock bleiben erhalten.

## Gemeinsame linke Shell-Navigation

Die Haupt-Shell besitzt eine einzige gemeinsame linke Navigationsleiste. Sie bündelt Home, Apps, die angehefteten Direktstarts für Arztbuch und Farbige Anatomie, Chat, AI und CYBORG sowie Design, Hintergrundauswahl und Einstellungen. Die vier Fotoansichten werden weiterhin aus der gemeinsamen PersonalPhotoLibrary bezogen; der Direktstart der Farbigen Anatomie zeigt das freigegebene persönliche Porträt. Es wird keine zweite App-Navigation oder parallele Foto-Bibliothek eingeführt.

Die obere Kopfzeile bleibt auf das Pfauen-Logo als Menüschalter und den HalDo-Titel beschränkt. Living Avatar und Display & Design Studio werden über die gemeinsame linke Leiste geöffnet. Der untere Systembereich enthält keine Chat-/AI-/CYBORG-Duplikate mehr und hat null reservierte Höhe. Der vorhandene `bottombar`-Container bleibt aus Kompatibilitätsgründen vorhanden, ist aber leer.

Auf Viewports bis einschließlich 600 px klappt die linke Leiste automatisch ein. Das Logo öffnet und schließt sie; nach dem Start eines Menüeintrags klappt sie auf dem Mobilgerät wieder ein, damit ein geöffnetes App-Fenster nicht verdeckt bleibt. Auf Desktop bleibt sie sichtbar und die gemeinsame Window-Engine startet App-Fenster rechts neben der tatsächlichen Leistenbreite.

Diese OS-weite Navigation ist von den **Fenster-Bedienleisten innerhalb eines App-Fensters** getrennt. Die gemeinsame Fensterbedienung liegt kompakt am oberen Fensterrand. Die globale oder App-spezifische Einstellung wählt links oder rechts; acht Resize-Griffe, Drag-/Fokus-Verhalten und das Minimierungs-Dock bleiben erhalten.


## Bedienbare Layout-Stile

Elf komplette Oberflächen-Stile stehen im Display & Design Studio bereit:

- **Kosmos Glass** – kosmische Glasflächen und cyanblaue Lichtkanten.
- **Aurora Hologramm** – türkisfarbene Hologramm- und Aurora-Flächen.
- **Studio Pro** – ruhige, klare Profi-Arbeitsfläche.
- **Golden Angel** – warme Goldakzente.
- **Cyborg Neon** – Magenta-Cyan-Techniklook.
- **Minimal Focus** – reduzierte Flächen und wenig Ablenkung.
- **Light Professional** – helle Arbeitsflächen.
- **Crystal Glass** – dunkles, transparentes Kristallglas mit cyanfarbenen Lichtkanten.
- **Glass Light** – helles Milchglas mit gut lesbarer dunkler Schrift.
- **Ocean Glass** – transparente ozeanblaue Flächen mit Türkisakzenten.
- **Rose Titanium** – Roséglas mit metallischen Lichtreflexen.

Die vorhandene Theme Engine bleibt verfügbar. Die neuen Layout-Stile regeln zusätzlich Flächen, Fensterrahmen, Leisten, Abstände und Lesbarkeit.

Die vier Glasvarianten verwenden transparente Fensterflächen und aktivieren `backdrop-filter` auf unterstützten Browsern. Die Fensterbedienung wird unabhängig davon als kompakte horizontale Leiste oben im Fenster angeordnet.

## Einheitliche Fensterpositionen für alle Apps

Das zentrale Experience System bietet zusätzlich drei globale Fensterpositionen, die für die vorhandenen `.window`- und `.win-pro`-App-Fenster gelten:

- **Frei schwebend:** das bisherige frei positionierbare Arbeitsfenster.
- **Linker Rand:** das App-Fenster dockt links innerhalb der verfügbaren Arbeitsfläche an. Die dauerhafte Navigationsleiste bleibt frei.
- **Rechter Rand:** das App-Fenster dockt an der rechten Kante der verfügbaren Arbeitsfläche an.

Die seitlich angedockten Fenster nutzen die verfügbare Arbeitshöhe und ungefähr 42 % der Arbeitsbreite (min. 320 px, max. 560 px, soweit der Viewport das zulässt). So bleibt die restliche Mitte als Arbeitsbereich sichtbar. Eine obere oder untere Fenster-Dockposition gibt es bewusst nicht. Auf Tablets und schmalen Mobilgeräten wird die schmale Seitenandockung automatisch auf ein Vollbreitenfenster zurückgeführt, damit die App-Bedienung nicht gequetscht wird.

Die globale Auswahl befindet sich im **Display & Design Studio → Fenstersteuerung oben**. Zusätzlich besitzt jedes App-Fenster unter **⚙ Darstellung dieser App anpassen** eine eigene Auswahl für Systemstandard, frei schwebend, linker Rand oder rechter Rand sowie die Position der oberen Steuerungsgruppe links/rechts. Ein App-Override betrifft nur diese App; andere Fenster behalten ihre Auswahl oder erben die globale Vorgabe. Die Auswahl wird gemeinsam mit den übrigen Experience-Einstellungen lokal unter `haldo_experience_system_v1` gespeichert.

## Kompakte obere Fensterbedienung

Alle neuen und bestehenden `.window`- und `.win-pro`-Fenster erhalten eine kompakte horizontale Bediengruppe oben im Fenster. Standardmäßig liegt sie links vor dem Titel; im Display & Design Studio lässt sie sich rechts platzieren. Sie bündelt Fenstermenü, App-Darstellung, Minimieren, Maximieren/Wiederherstellen und Schließen. Der Titel bleibt horizontal lesbar; der App-Inhalt nutzt die volle Breite darunter.

Die Position ist global und pro App überschreibbar. Ein App-Override betrifft nur das betreffende Fenster; „Systemstandard übernehmen“ stellt den globalen Wert wieder her. Die Menüschaltfläche öffnet ein kleines Fenstermenü mit „Fenster nach vorn holen“ und „Arbeitsfläche anpassen“. Auf kleinen Displays bleibt die obere Gruppe kompakt; die Arbeitsfläche darunter erhält die verfügbare Breite. Acht Resize-Griffe bleiben verfügbar; ein zusätzlicher Touch-Pfad erlaubt Größenänderung per Eckgriff. Die Fokusverwaltung, Drag-Bedienung, Maximierung, Voice-Hub und vorhandene App-Inhalte bleiben in derselben zentralen Engine erhalten. Die äußeren HalDo-Systemleisten sind unverändert und werden nicht mit den Fensterleisten verwechselt.

Die Gestaltung folgt adaptiven Seitennavigationsmustern: Apple empfiehlt konfigurierbare, bei Platzmangel verberg- oder anpassbare Sidebars und eine flache Hierarchie; Android empfiehlt Navigation Rails auf großen Fenstern statt einer durchgehend unteren Navigation. HalDo setzt diese Prinzipien auf die Fensterbedienung um, nicht als zusätzliche, doppelte App-Navigation.

## Mehr nutzbare Bildschirmfläche

Die obere Kernleiste verwendet 48 px zuzüglich der Geräte-Safe-Area. Die gemeinsame linke Navigationsleiste nimmt die Seitenfläche ein. Die untere Kernleiste ist entfernt; der leere Kompatibilitätscontainer reserviert null Pixel. Die Kompakt-/Komfort-Abstände steuern nicht mehr die Höhe einer unteren Leiste.

Neue App-Fenster werden anhand der gemessenen Leistenpositionen und des sichtbaren Viewports positioniert. Auf Desktop-Bildschirmen wird zusätzlich die tatsächlich sichtbare linke Seitenleiste berücksichtigt: normale und maximierte Fenster bleiben rechts neben Navigation und angehefteten App-Starts. Ist die Seitenleiste eingeklappt, wird die freigegebene Breite wieder nutzbar. Auf schmalen Displays unter 680 px bleibt die Seitenleiste ein Overlay-Menü und App-Fenster behalten die bisherige Vollbreiten-Anpassung. Der Adapter arbeitet mit dem zuletzt im Hauptdokument gesetzten Win-Pro-Manager, nicht nur mit einer älteren `.window`-Variante. Die Standardgröße nutzt auf großen Displays einen großen Anteil der verfügbaren Höhe. Auf schmalen Displays werden Fenster auf die Arbeitsfläche unterhalb der oberen Kopfzeile angepasst; eine untere Systemleiste belegt keine Fläche. Ein Maximieren-/Wiederherstellen-Knopf wird den bestehenden Fenstertitelleisten ergänzt.

## Living Companion

Die linke gemeinsame Navigationsleiste enthält den direkten Einstieg zur vorhandenen `HalDo.LivingAvatar`-Engine mit der gemeinsamen persönlichen Foto-Bibliothek. Im Display Studio sind die vorhandenen Rollen HalDo AI, HalDo KI, Jarvis, Cyborg, Roboter und Hologramm als Schnellzugriffe aufgeführt.

Das originale Foto wird nicht überschrieben oder durch ein künstlich neu erzeugtes Gesicht ersetzt. Die bestehende Foto-Avatar-Oberfläche und die gemeinsame Voice-Hub-Anbindung bleiben zuständig für Avatar-Interaktion und Sprache. Eine vollständige 3D-Gesichtsanimation oder echte Lippen-Synchronisation wird durch dieses Layout-Modul nicht behauptet oder vorgetäuscht.

## Bedienung

- Das Magische-Zauberstab-Symbol in der linken Systemleiste öffnet Display & Design Studio.
- Das Pfauen-Logo in der oberen Kopfzeile öffnet oder schließt die linke Navigation.
- `Ctrl+Shift+D` / `Strg+Umschalt+D`: Display Studio öffnen.
- `Escape`: Display Studio schließen.
- Die Stil-, Leisten- und Fensterwahl wird lokal im Browser gespeichert, sofern Browser-Speicher verfügbar ist.

## Nachweis

`scripts/test-experience-system-browser.mjs` prüft die Haupt-Shell in Chromium. Die Tests verifizieren die elf Stilumschaltungen einschließlich der vier neuen Glasvarianten, die messbare Leistenhöhe, die gemeinsame linke Navigation, das einmalige Vorhandensein aller sechs Systemaktionen plus Living Avatar/Display Studio, den persönlichen Anatomie-Direktstart, den leeren Null-Höhen-Bottom-Bar, das automatische Ein-/Ausklappen bei 390 px sowie das Positionieren und Maximieren von Fenstern rechts neben der sichtbaren Desktop-Seitenleiste. Änderungen gelten erst nach erfolgreichem Browser- und CI-Lauf als nachgewiesen.


## Individuelle Darstellung pro App

Zusätzlich zum globalen Display & Design Studio besitzt jetzt jedes reguläre HalDo-App-Fenster (`.window` und `.win-pro`) eine eigene Schaltfläche **⚙ Darstellung dieser App anpassen** in der Titelleiste. Die Funktion verwendet dieselbe Experience-Engine und erzeugt keinen zweiten Fenstermanager oder eine getrennte Theme-Engine.

Für jedes App-Fenster lassen sich unabhängig voneinander wählen:

- **Oberflächenstil:** Systemstandard oder einer der elf vorhandenen Stile – Kosmos Glass, Aurora Hologramm, Studio Pro, Golden Angel, Cyborg Neon, Minimal Focus, Light Professional, Crystal Glass, Glass Light, Ocean Glass und Rose Titanium.
- **Abstände und Dichte:** Systemstandard, Kompakt oder Komfortabel.
- **Fenstergröße:** Systemstandard, Großes Arbeitsfenster, Ausgewogen oder Maximaler Arbeitsbereich.
- **Fensterposition:** Systemstandard, frei schwebend, linker Rand oder rechter Rand.
- **Fenstersteuerung oben:** Systemstandard, oben links oder oben rechts.

Die Werte werden im bestehenden Schlüssel `haldo_experience_system_v1` lokal unter `appOverrides` gespeichert. `windowRail` steuert dabei die Position der oberen Bediengruppe; die Fensterposition `windowDock` bleibt davon getrennt. Vorrangig wird die App-ID aus dem Fenster bzw. der vorhandenen Registry verwendet. Bei Fenstern ohne explizite App-ID dient der normalisierte Fenstertitel als stabiler Ersatzschlüssel. Öffnet der Nutzer dieselbe App erneut, wird deren gespeicherte Auswahl wieder angewendet. Andere App-Fenster bleiben unverändert.

**Systemstandard übernehmen** entfernt nur den jeweiligen App-Override und lässt diese Einstellung wieder vom globalen Display Studio erben. **Zurücksetzen** entfernt alle vier Overrides der ausgewählten App. Ein fehlgeschlagener Speichervorgang wird gemeldet; die vorherige Auswahl bleibt aktiv.

Die gemeinsame Funktion steuert die Fensteroberfläche, Fenstergröße und Abstände. Sie baut nicht automatisch jede interne App-Oberfläche neu auf und ersetzt keine app-spezifischen Arbeitsbereiche. Anatomie, Musikstudio, Videoeditor oder andere Apps können weiterhin eigene fachliche Bedienfelder besitzen.

Für Apps, die beim Öffnen eine eindeutige App-ID übergeben können, steht zusätzlich die API bereit:

```js
HalDo.Experience.bindWindow(windowId, "anatomy");
HalDo.Experience.setAppSettings("anatomy", {
  style: "gold",
  density: "compact",
  windowFill: "focus",
  windowDock: "right"
});
HalDo.Experience.setWindowDock("right");
HalDo.Experience.getAppSettings("anatomy");
HalDo.Experience.resetAppSettings("anatomy");
```

Gültige Werte für `style` sind `global` oder eine der elf Preset-IDs. Für `density` gelten `global`, `compact` und `comfortable`; für `windowFill` gelten `global`, `roomy`, `balanced` und `focus`; für `windowDock` gelten `global`, `floating`, `left` und `right`.

## Zusätzlicher Browsernachweis

Die Chromium-Regression prüft nun auch zwei gleichzeitig geöffnete Apps mit unterschiedlichen Einstellungen, die Unabhängigkeit vom globalen Stil, persistente Wiederherstellung beim erneuten Öffnen derselben App, die messbare Dichte und Fenstergröße, das globale Docking nach links/rechts, unabhängige App-Overrides, den Schutz vor oberen/unteren Dockpositionen, den mobilen Vollbreiten-Fallback sowie das Zurücksetzen auf den Systemstandard. Die übrigen Tests für Display Studio, Avatar, Fenster-Maximierung, Resize-Griffe und mobile Viewports bleiben bestehen.

## Verifizierter gemeinsamer Fenster-/Docking-Nachweis (12.12.2026)

Der GitHub-Actions-Lauf [48971693092 – Validate HalDo Experience System](https://github.com/haldoaios-Official/HalDo/actions/runs/48971693092) wurde erfolgreich abgeschlossen. Die Experience-Regression meldet **19/19 Browserchecks bestanden**. Ein zusätzlicher Test bestätigt, dass die A–Z-Einstellung „App- und Fensterdesign öffnen“ die deklarierte Aktions-ID `layout` aufruft und das Display Studio tatsächlich öffnet. Damit ist auch die zuvor fehlerhafte Zuordnung zwischen sichtbarem Einstellungsnamen und Aktionscode korrigiert. Darin enthalten sind:

- globale Wahl zwischen frei schwebend, linker und rechter Seitenandockung;
- unabhängige App-Overrides und Wiederherstellung derselben Einstellung beim erneuten Öffnen;
- gemeinsamer Docking-Adapter für moderne `.win-pro`- und Legacy-`.window`-Fenster;
- Schutz der linken Navigationsleiste, Vollbreiten-Fallback bei schmalen Viewports, Rücksetzen auf den Systemstandard und Fortbestand der bisherigen Fenster-Maximierung/Resize-Griffe;
- Chat-Nachrichtenversand, Avatar-/Originalbildanzeige und keine ungefangenen Browserfehler.

Im selben erfolgreichen Workflow wurden außerdem **3/3** Form-Feld-Barrierefreiheitschecks, **31/31** echte App-Formular-/Mobilprüfungen und **5/5** native Chromium-Autofill-Prüfungen bestanden. Die Fensterpositionsauswahl und die A–Z-Aktionsweiterleitung sind damit geprüft; diese Prüfung ersetzt keine app-spezifische Prüfung der internen Arbeitsbereiche jeder einzelnen Anwendung.


## Seitliche Werkzeuge und Informationen in den 3D-Arbeitsplätzen (12.12.2026)

Die Anatomie-Arbeitsplätze verwenden die Seitenleisten jetzt konsequenter, damit keine zusätzliche horizontale Kopfzeile innerhalb des App-Inhalts Platz wegnimmt:

- **Human-Atlas:** Titel und Ansichtsaktionen stehen am Anfang der linken Werkzeugleiste. Profile, Such- und Ansichtssteuerung bleiben links; Gewebe-Layer, Strukturinformationen und der gemeinsame Assistent bleiben rechts; der 3D-Canvas füllt die Mitte.
- **179-Teile-Skelett:** Titel, Modellherkunft und Laufzeitstatus stehen in der rechten Informationsleiste. Auswahl, HalDo AI und Quellenhinweise bleiben dort zusammen. Die linke Seite behält die Werkzeug- und Knochenlisten.
- Die separate horizontale Kopfzeile des jeweiligen 3D-Arbeitsbereichs entfällt. Die schmale Fenster-Titelleiste des Betriebssystems bleibt bestehen, weil sie Verschieben, Minimieren, Maximieren und Schließen bereitstellt.
- Auf schmalen Viewports werden die Seitenbereiche weiterhin responsiv unter/über den 3D-Bereich angeordnet; auf breiten Viewports bleiben sie links und rechts und können unabhängig eingeklappt bzw. getauscht werden.

Die Chromium-Regressionen für Human-Atlas und Skelett prüfen die tatsächliche DOM-Platzierung der Titelbereiche in ihren jeweiligen Seitenleisten. Das Layout wird erst nach erfolgreichen Browser-/CI-Läufen als bestätigt betrachtet.


## Chat Pro – seitlicher Arbeitsbereich (12.12.2026)

Der aktive **HalDo Chat Pro** nutzt im Desktop-Fenster jetzt dieselbe fachliche Anordnung, die bei den 3D-Arbeitsplätzen eingeführt wurde, ohne einen zweiten Fenstermanager anzulegen:

- **Links:** Unterhaltungen, Gruppen/Kanäle und die Aktion „Neue Unterhaltung“.
- **Mitte:** nur die ausgewählte Unterhaltung, Nachrichtenverlauf und Eingabe.
- **Rechts:** Chatdienst-Status, lokale Speicherung/Zustellung und die ausdrücklich aktivierbare KI-Freigabe.
- Der vorherige zusätzliche breite Chat-Banner entfällt. Der mittlere Nachrichtenverlauf kann die verfügbare Fensterhöhe ausfüllen; die Eingabe bleibt am unteren Rand des Chatbereichs.
- Auf schmalen Viewports werden die drei Zonen responsiv untereinander angeordnet. Es werden keine oberen oder unteren OS-Fenster-Docks eingeführt.

Das ist ein getesteter Chat-Pro-Einzelbereich, keine Behauptung, dass alle 92 Registry-Apps bereits dieselbe interne Seitenleistenstruktur besitzen. Neue app-interne Layouts sollen denselben Links–Arbeitsfläche–Rechts-Kontext-Grundsatz verwenden, wenn er zum jeweiligen Arbeitsablauf passt. Die bestehende OS-Titelleiste bleibt für Fensterbewegung, Minimieren, Maximieren und Schließen erhalten.

Die Chromium-Regressionsprüfung scripts/test-experience-system-browser.mjs prüft zusätzlich die reale Chat-Pro-Drei-Zonen-Geometrie, das Erstellen und Senden einer lokalen Nachricht, die einmalige KI-Freigabe sowie das mobile Stapeln bei 390 px.

## Gemeinsame persönliche Foto-Bibliothek – 12. Dezember 2026

Die universelle HalDo-Shell stellt die freigegebenen persönlichen Fotoansichten zentral über `js/haldo-personal-photo-library.js` bereit. Die vier weboptimierten Darstellungsdateien liegen unter `assets/avatars/personal/`:

- `haldo-portrait.webp` – Frontalportrait
- `haldo-side-profile.webp` – Seitenprofil
- `haldo-selfie.webp` – Frontal-Selfie
- `haldo-three-quarter-profile.webp` – Dreiviertelprofil

`HalDo.PersonalPhotoLibrary` stellt `list()`, `getAsset(id)`, `getSelected()`, `select(id)` und `sync(root)` bereit. Die gewählte ID wird lokal unter `haldo_personal_photo_v1` gespeichert. Es findet kein Upload an einen externen Dienst statt. `logo.png` bleibt unverändert und ist das Rückfallbild, falls eine persönliche Anzeigedatei nicht geladen werden kann.

Die Auswahl wird im universellen Welcome, im HalDo Living Avatar und im globalen HalDo-Begleiter sichtbar. Gemeinsame App-Fenster können dieselbe aktive Ansicht über `img[data-personal-photo]` und die CSS-Variable `--haldo-personal-photo-image` verwenden. Die Avatar-Oberfläche bietet vier auswählbare Ansichten; die Rollen bleiben visuelle Licht-/Farbvarianten.


**App-Fenster – tatsächlich sichtbarer Umfang (23.12.2026):** `js/haldo-experience-system.js` ergänzt bei jedem dekorierten `.window`-/`.win-pro`-Fenster genau ein `.hdx-app-persona-photo`-Bild in der Titelleiste und synchronisiert es über `HalDo.PersonalPhotoLibrary`. Die geprüften CSS-Maße sind **44 × 44 px am Desktop** und **36 × 36 px bis 620 px Viewportbreite**. `appKeyForWindow()` verwendet zuerst eine explizite Fenster-App-ID (`data-haldo-app-id`, `data-app-id` oder `data-app`), danach einen kanonischen Registry-Namenstreffer und zuletzt einen normalisierten Fenstertitel als Kompatibilitäts-Fallback.

Diese Einbindung ist eine kompakte persönliche Titel-Identität, kein großes Foto-/Avatar-Panel innerhalb des eigentlichen Arbeitsbereichs jeder App. Die größere, app-gerechte Präsenz bleibt ein eigener offener Entwicklungsschritt. Die zentrale Foto-Bibliothek und die vorhandene Experience-Engine bleiben dabei die einzigen Quellen; es wird kein zweiter Avatar- oder Fenstermanager eingeführt.

**Abgrenzung:** Dies ist die gemeinsame, echte Foto-Bibliothek mit vorhandener 2D-Bewegung. Sie ist noch kein vollständiger fotorealistischer 3D-Körper, kein Gesichtsrigger und keine präzise Lippen-/Sprachsynchronisation. Diese Fähigkeiten dürfen nicht als fertig bezeichnet werden, bevor ein geprüftes Rig, echte Laufzeitanimation und Browser-Nachweise vorhanden sind.

## Foto-Galerie – seitlicher Bildarbeitsplatz (13.12.2026)

Die HalDo Foto-Galerie Pro erhält im Desktop-Fenster eine klare Links–Mitte–Rechts-Aufteilung:
- **Links:** Bibliotheksnavigation, Bilderimport, Aktualisieren, Suche, Bildanzahl, Speicherstatus und Datenschutzhinweis.
- **Mitte:** das Raster der gespeicherten Originalbilder.
- **Rechts:** feste Vorschau-/Kontextleiste mit Bildname, Dateityp, Größe, Zeitstempel sowie Download und bestätigtem Löschen.
- Der vorherige breite Galerie-Header und die horizontale Aktionszeile entfallen; die OS-Titelleiste bleibt unverändert.
- Auf Tablets wird die Detailleiste unter den Hauptarbeitsbereich gesetzt; auf schmalen Geräten werden Navigation, Bildsammlung und Details untereinander angeordnet. Es darf keine horizontale Seitenüberbreite entstehen.

Das Galerie-Modul nutzt weiterhin seine bestehende IndexedDB und die vorhandene sichere Signaturprüfung. Die Avatar-Foto-Bibliothek bleibt eine getrennte Komponente; Galerie-Originaldateien werden nicht automatisch als öffentliche Avatare oder Cloud-Inhalte verwendet.

Die Datei scripts/test-gallery-browser.mjs prüft die tatsächliche Links–Mitte–Rechts-Geometrie, linke Import-/Suchaktionen, die rechte Vorschau und Detailaktionen, Dateisignaturvalidierung, Import, Migration, Download, Löschen, Reload-Persistenz sowie das mobile Layout bei 390 px.


## Aufgaben Pro – seitlicher Arbeitsbereich (13.12.2026)

Die aktive Aufgabenoberfläche verwendet nun denselben Links–Mitte–Rechts-Grundsatz wie die bereits geprüften Piloten:
- **Links:** Ansichten Offen, Heute fällig, Erledigt und Alle sowie das Formular zum Hinzufügen einer Aufgabe.
- **Mitte:** die gefilterte Aufgabenliste; jede Zeile bietet genau eine Auswahl und eine Erledigt-/Wiederöffnen-Aktion.
- **Rechts:** Details der ausgewählten Aufgabe einschließlich Status, Priorität, Fälligkeit und Erstellzeit. Löschen befindet sich ausschließlich in dieser Kontextleiste und bleibt bestätigungspflichtig.
- Der OS-Fenstertitelbereich bleibt unverändert. Auf schmalen Viewports werden die drei Zonen gestapelt.

Die bestehende API `HalDo.Tasks`, der Schlüssel `haldo_tasks_v1` und das bestehende Datensatzformat bleiben erhalten. Aufgabenbezeichnungen werden nun vor der Anzeige als Text escaped; gespeicherte HTML-Zeichen werden nicht als aktive Elemente ausgeführt. Die Testdatei `scripts/test-tasks-three-zone-browser.mjs` prüft Desktop-Geometrie, Filter, Erledigen, Hinzufügen, bestätigtes Löschen, XSS-Schutz, Reload-Persistenz und das 390-px-Mobile-Layout.


## Gemeinsames App-Menü und kompakte Arbeitsbereiche – PR-Kandidat 24.12.2026

### Ziel
Die vorhandene obere Fenstersteuerung behält ihren Hamburger-Menüknopf. Dieser öffnet nun das **App-Menü** statt eines fast leeren Zweipunkt-Fenstermenüs. Das Menü ist Teil der bestehenden Experience-Engine; es gibt keinen zweiten Fenstermanager, keine zweite Theme-Engine und keine separate App-Navigation.

### Aufbau und Verhalten
- **App-Identität:** App-Name, die zur App gehörige persönliche Fotoansicht und eine lokale Fotoauswahl erscheinen im Menü-Kopf. Das Original-Logo-Asset logo.png bleibt eine getrennte Markenebene.
- **Suche:** sichtbare Arbeitsbereiche und Aktionen der geöffneten App sind per Textsuche filterbar.
- **Arbeitsbereiche:** vorhandene Tabs aus nav[aria-label], nav[role=tablist] und [data-hde-app-menu-source] werden erkannt. Das Menü klickt das originale Tab-Element; dessen bestehende App-Handler und Datenlogik bleiben zuständig.
- **Funktionen:** ausdrücklich markierte App-Aktionen verwenden data-hde-app-menu-item, optional data-hde-app-menu-section, data-hde-app-menu-label und data-hde-app-menu-description. Für ältere Apps werden zusätzlich verständlich beschriftete Schaltflächen automatisch erkannt. Reine Ein-Zeichen-/Zifferntasten, Tab-Leisten und OS-Fenstersteuerung werden nicht in die Aktionsliste aufgenommen.
- **Ansicht und Fenster:** dieselben vorhandenen Funktionen für App-Darstellung, Fenster nach vorn und Arbeitsfläche anpassen bleiben über das Menü erreichbar. Escape schließt das Menü und stellt den Fokus auf den Menüknopf zurück.
- **Leere Apps:** falls eine App weder Arbeitsbereiche noch erkennbare Aktionen bereitstellt, zeigt das Menü den offenen Implementierungsstatus. Ein leerer Eintrag wird nicht als fertige Funktion ausgegeben.

### Kompakte Navigation
Die vorhandene linke Navigation kann für unterstützte Apps ausgeblendet werden. Die Auswahl ist pro App lokal unter haldo_experience_system_v1 → appOverrides → navigationMode gespeichert. Im App-Menü kann jederzeit zwischen „Navigation kompakt anzeigen“ und „Seitenleiste einblenden“ gewechselt werden; die vorhandene App-Navigation wird dabei nicht gelöscht.

Der erste Integrationsumfang dieses Kandidaten betrifft:
- **HalDo Musik Studio:** sieben vorhandene Arbeitsbereiche (Song erstellen, Sequencer, Arrangement, Piano Roll, Mixer, Master & Export, Audio-Dateien), Song-Komposer-Aktion sowie Projekttransfer und Transport.
- **HalDo Video Studio:** Videoimport, Projektdatei öffnen/sichern, Clip-/Filmvorschau, Stop und Videoexport. Das Studio verwendet bereits einen zentralen Editor statt einer großen linken Navigationsleiste.
- **HalDo K.I.T.T.:** Übersicht, Fahrzeuge, Wartung und Verbindungen; Fahrzeug-/Service-Speichern sowie vorhandene Cyborg-Zustandsaktionen. Die alte Drei-Zonen-Navigation bleibt optional wieder einblendbar.

Die generische Tab-Erkennung gilt systemweit für vorhandene App-Navigationsmuster. Der explizite Funktionskatalog wird App für App vervollständigt; dieser PR behauptet nicht, dass bereits alle rund 100 Registry-Apps sämtliche Fachaktionen katalogisiert haben.

### Persönliche Fotoauswahl je App
HalDo.PersonalPhotoLibrary bleibt die einzige Quelle der vier freigegebenen Ansichten. Neu sind selectForApp(appId,id), getAppOverrides() und resetForApp(appId). App-Auswahlen werden lokal unter haldo_personal_photo_app_overrides_v1 gespeichert und überschreiben nur das Profil dieser App; die globale Auswahl anderer Apps bleibt erhalten. Die ursprünglichen Bilddateien werden nicht hochgeladen oder geändert. logo.png wird nie als persönliches Foto umgedeutet.

### Welcome-Startregel
Das große kosmische Vollbild-Welcome bleibt das einmalige OS-Startup-Erlebnis. Der normale H.Launch-App-Start öffnet den tatsächlichen App-Handler direkt. Eine app-spezifische Welcome-Vorschau kann bewusst über H.AppWelcomeRouter.openPreview(app,callback) gestartet werden, wird aber nicht automatisch vor jeden App-Start geschaltet. Die App-Identität bleibt im Fenster/App-Menü sichtbar.

### Musikstudio – erste Arbeitsfläche
Der erste Start und alte Projekte ohne die neue UI-Präferenz landen nun im „Song erstellen“-Composer; danach wird die zuletzt gewählte der sieben Arbeitsflächen über uiVersion: 2 wiederhergestellt. Der Button „Instrumental-Entwurf lokal bauen“ erzeugt vier editierbare Songabschnitte, acht Arrangement-Takte und Piano-Roll-Noten. Das ist eine lokale, regelbasierte Skizze, keine KI-Singstimme. KI-Lyrics und KI-Audio bleiben gesperrt, bis ein sicherer, produktiver Backend-Provider verbunden und getestet ist.

### Nachweis und Statusgrenze
Die Experience-Chromium-Regressionsprüfung deckt Menüsuche, dynamische Navigation, explizite und automatisch erkannte Aktionen, originale Click-Handler, persönliche Fotoauswahl und Rücksetzung ab. Die Media-Shell-Prüfung deckt das kompakte Musik-Menü, den realen Song-Sketch-Aufruf und die Video-Aktionsliste ab. Die K.I.T.T.-Prüfung deckt die vier Menübereiche, Speichern über Menüaktionen, die optional einblendbare Drei-Zonen-Seitenleiste und 390-px-Mobile ab.

**Freigabegrenze:** Der Umfang ist ein PR-Kandidat auf Basis von Main 2e1e51a4eaccec200d8ca6cbeb5cf6d6322e5ba0. Erst nach vollständigem CI-Lauf auf dem exakten PR-Head darf er als auf main übernommen gelten. Individuelle App-Release-Gates bleiben unabhängig davon offen.


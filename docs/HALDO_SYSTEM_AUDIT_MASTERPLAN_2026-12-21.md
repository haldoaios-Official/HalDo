# HalDo AI OS Pro Max Professional – Gesamtprüfung und neuer Masterplan

**Aktualisiert:** 23.12.2026  
**Repository:** haldoaios-Official/HalDo  
**Prüfbasis:** `main` auf Commit `29de75b6ca7337eb78244bee3421263611bad9b5`; der Merge #342 aktualisiert nur Acceptance-Evidenz und Dokumentation. Asset-/Shell-Befunde in Abschnitt 3 wurden anhand des vorherigen Runtime-/Asset-Stands `f3423cd46825e9bcac7a5ee82da2f9cbdfc7f5bd` verifiziert. Acceptance-Baseline: 100 aktive Registry-Apps, 0 vollständig abgenommen, 11 teilweise browsergeprüft, 89 noch offen.
**Kanonische Entwickler-App:** HalDo Entwickler Pro Max · Registry-ID devtools  
**Status:** Technischer Gesamtbefund und verbindlicher Arbeitsplan. Keine pauschale Funktions-, Sicherheits-, Barrierefreiheits- oder Produktfreigabe.

> FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.  
> Wir arbeiten weiter an einem echten Betriebssystem – nicht nur an einer schönen Oberfläche.

## 1. Auftrag und Zielbild

HalDo AI OS Pro Max Professional soll ein einziges, aufgeräumtes Betriebssystem mit einer nachvollziehbaren Architektur sein. Es soll keine mehrfachen HalDo-Hauptsysteme, konkurrierenden App-Listen, doppelten AI-/KI-/Cyborg-Einstiege, mehrere Fenster-Engines oder parallele Foto-Bibliotheken geben.

Das verbindliche Ziel:

1. **Ein HalDo OS:** eine Haupt-Shell, eine Registry, ein Launcher, ein A–Z-AppStore und ein gemeinsamer Fenster-/Designvertrag.
2. **Eine Assistenzplattform:** AI Core, Assistant Core, Jarvis und Voice Hub arbeiten zusammen. Jarvis bleibt eine eigenständige App; AI, KI, Cyborg, Roboter und Hologramm sind Rollen und Darstellungsformen, keine sechs konkurrierenden Betriebssysteme.
3. **Eine persönliche Identität:** die vier freigegebenen lokalen Fotoansichten und das unveränderte Original-Logo werden zentral verwaltet. Jede App nutzt eine passende, tatsächlich sichtbare Identitätsansicht.
4. **Ein klares Welcome:** kosmischer HalDo-Empfang mit goldener Tawûsî-Melek-/Flügel-Inszenierung, Sonne/Milchstraße, persönlichem Foto und klar erkennbarer Marke. App-Begrüßungen sind individuell, kurz und dürfen nicht den Arbeitsablauf mit wiederholten Vollbild-Sperren blockieren.
5. **Ein Fenstervertrag:** kompakte Bediengruppe oben im Fenster, global und pro App steuerbar; Drag, Resize, Minimieren, Maximieren/Wiederherstellen und Schließen funktionieren gleich.
6. **Echte Apps statt Namenskacheln:** Registry-Präsenz, Fensteröffnung, Dateiname oder grüner Syntaxcheck sind kein Beweis einer vollständigen App.
7. **Kontrolliertes Aufräumen:** doppelte oder veraltete Module werden erst nach Prüfung ihrer Referenzen, Datenformate, Speicher-Schlüssel, Launcher-Routen und Rückwärtskompatibilität entfernt.

## 2. Verifizierter Bestand auf main

Die folgende Bestandsaufnahme ist auf den exakten Main-Basis-Commit `7392ecd6def3c80da8e3977cb042c691131c247a` bezogen. Sie trennt Laufzeit-Registry, A–Z-Planbestand, Browser-Teilnachweise und vollständige Produktfreigaben.

| Bereich | Befund | Einordnung |
|---|---:|---|
| Geprüfter Main-Commit | `7392ecd6def3c80da8e3977cb042c691131c247a` | Main am 23.12.2026 |
| Registry | **100 eindeutige Apps** | 72 Basis-Einträge + 28 dynamische Module |
| A–Z | **26 Kategorien** | A bis Z |
| Eindeutige Kategorie-Zuordnungen | **135** | 120 statische + 14 modul-eigene + 1 System-Center-Zuordnung |
| Benannte Plan-IDs ohne Registry | **35** | geplant, nicht als installierte Apps zählen |
| Unbenannte Sollplätze | **240** von 375 | keine erfundenen Platzhalter-Namen |
| Registry-Apps ohne Kategorie | **0** | alle 100 Live-Apps zugeordnet |
| Doppelte A–Z-Zuordnungen | **0** | eindeutige Zuordnung |
| Vollständig freigegebene Apps | **0** | keine vollständige A–Z-Produktfreigabe |
| Teilweise browsergeprüfte Apps im Main-Basismanifest | **10** | begrenzte, benannte Testumfänge |
| Individuelle App-Abnahme offen im Basismanifest | **90** | vollständige Gate-Prüfung fehlt |

**CI-Nachweis auf demselben Commit:**
- App Inventory Audit [Run #51317750656](https://github.com/haldoaios-Official/HalDo/actions/runs/51317750656): 92/92 Workflow-Schritte erfolgreich, null fehlgeschlagene Schritte. Der Test umfasst Live-Registry-/A–Z-Prüfung aller 100 Apps, Developer Workbench, Dependency Monitor, Galerie 13/13, Fitness, Travel/Packing, QR Studio/Sticker, Documents Pro und Arztbuch.
- Shared Control [Run #51317750608](https://github.com/haldoaios-Official/HalDo/actions/runs/51317750608), Media Studios [Run #51317750611](https://github.com/haldoaios-Official/HalDo/actions/runs/51317750611) und NVDA [Run #51317750784](https://github.com/haldoaios-Official/HalDo/actions/runs/51317750784): erfolgreich.
- GitHub Pages Build/Deployment [Run #51317748657](https://github.com/haldoaios-Official/HalDo/actions/runs/51317748657): erfolgreich.
- Der bytegenaue Projektkatalog enthält 1.030/1.030 getrackte Dateien.

**Galerie:** PR #334 integrierte sechs kreative Bildwelten in die vorhandene lokale Galerie. Der aktuelle Main-Basislauf bestätigt erneut 13/13 Galerie-Browserchecks. Das beweist lokale Bildbibliothek, Prompts und Fensterisolation, aber keinen KI-Bildprovider oder Remote-Upload. Dieser Evidenz-PR ergänzt die Galerie als elften formalen Teilnachweis.

**Musikstudio:** PR #338 integrierte das neue dreizonige Arbeitslayout. Die Media-Studios-Prüfung des exakten PR-Heads c8c76558079ecc1b8a96f3891e201695b4491538 bestand 18/18 echte Haupt-Shell-Checks; Modul-/Test-Blobs sind mit dem gemergten Main identisch. Dies bleibt ein begrenzter Teilnachweis innerhalb des bereits bestehenden Music-Studio-Eintrags.

**Vorgeschlagener Evidenzstand nach diesem PR:** 0 vollständig akzeptiert, 11 teilweise browsergeprüft, 89 mit individueller Abnahme offen. Die Galerie ist der elfte Teilnachweis; alle neun Pflichtgates bleiben für alle elf Apps offen. Diese 11/89-Werte sind bis Merge und erfolgreichem Main-CI ausdrücklich Kandidatenwerte, nicht der Main-Basisstand.

**Historischer PR #289:** Der vor Merge geprüfte Kandidatenstand hatte 96 Registry-Apps, 135 A–Z-Zuordnungen, 10 Teilnachweise und 86 offene individuelle App-Abnahmen; 19/19 PR-Workflows waren auf dem damaligen Testkopf erfolgreich. PR #289 wurde am 19.12.2026 mit Merge-Commit `cabee8ea91a4524326e20091360e0d7cf5a46088` in main integriert. Der historische Kandidaten-Snapshot wird nicht als aktueller Main-Stand verwendet.

**Acceptance:** `app-acceptance-evidence.json` hält den Main-Basisstand auf `7392ecd6def3c80da8e3977cb042c691131c247a`, den vorgeschlagenen Galerie-Teilnachweis und den zusätzlichen Music-Studio-Shell-Nachweis getrennt fest. Für sämtliche Teilnachweis-Apps bleiben alle neun Pflichtgates offen. Der frühere Top-Level-`snapshot`-Eintrag bleibt ein ausdrücklich historischer Prüfstand vom 04.12.2026.

## 3. Gesamtbefund: Welcome, Fenster, Bilder und Identität

### 3.1 Welcome wird zu häufig und zu groß angezeigt

In index.html enthält das universelle Welcome-System zwei aktive Verhaltensweisen:

- Nach dem Seitenstart wird über window.setTimeout(openSystem, 260) automatisch ein Vollbild-System-Welcome geöffnet.
- Der globale H.Launch-Wrapper öffnet bei jedem App-Start erneut showWelcome(app, callback). Erst nach einem weiteren Klick wird der vorherige Launcher ausgeführt.

Das ist eine konkrete Ursache für den Eindruck eines chaotischen Startablaufs: Die große Welcome-Oberfläche mit Fotoauswahl, Rollenwahl, Beschreibung und Schaltfläche wird beim App-Wechsel erneut zur Pflichtstation. Sie ist nicht nur ein einmaliger Systemempfang.

Zusätzlich existiert HalDo.Greeting als ältere, einfache Splash-Vorlage. Der Basis-Launcher verwendet sie für Einträge ohne spezialisierten App-Handler und öffnet dann ein gewöhnliches Fenster mit Pfauen-Emoji, allgemeiner Überschrift und Begrüßungstext. Ein solcher Fallback ist keine fertige App. Er kann den Eindruck erwecken, eine App wäre umgesetzt, obwohl nur eine generische Begrüßung erscheint.

**Zielkorrektur:**
- Das große kosmische Vollbild-Welcome bleibt dem HalDo-OS-Start vorbehalten und wird nicht bei jedem App-Wechsel erneut erzwungen.
- Jede App bekommt weiterhin ihren korrekten Namen, ihr eigenes Icon und eine kurze individuelle Begrüßung – bevorzugt als kompakter App-Header/Startbereich innerhalb des eigentlichen Fensters.
- Ein zusätzlicher App-Welcome-Dialog ist optional, überspringbar und nur dort zulässig, wo er tatsächlich einen Mehrwert bietet.
- Ein fehlender App-Handler darf niemals mit einem scheinbar fertigen Begrüßungsfenster kaschiert werden. Stattdessen wird „noch nicht implementiert“ mit dem realen Reifegrad angezeigt.
- Ein Start-/Skip-Flow darf interne Navigation nicht unterbrechen und darf nie zwei Welcome-Ebenen erzeugen.

### 3.2 Das gewünschte Markenbild ist nur teilweise umgesetzt

Vorhanden sind:
- ein persönliches Foto-Layer aus der PersonalPhotoLibrary;
- eine stilisierte goldene SVG-Flügel-Inszenierung;
- ein animierter Licht-/Sonnenbereich und ein Pfauenfächer aus dem Welcome-Motion-Modul;
- der Tawûsî-Melek-Hinweis;
- lokale Fotoauswahl und getrennte Fotozuordnungen für Welcome-Rollen.

Noch nicht gleichbedeutend damit sind:
- eine sichtbare, eigenständige Komposition aus originalem HalDo-Markenlogo und persönlichem Porträt im Welcome;
- ein vollständig ausgearbeitetes, fotorealistisches Golden-Angel-/Tawûsî-Melek-Bildmotiv;
- eine vollständige Milchstraßen-/Galaxie-Szene statt einer überwiegend CSS-/SVG-basierten Sternen- und Lichtinszenierung;
- vollständige 3D-Human-, Android-, Roboter-, Cyborg- und Hologramm-Figuren mit Rigging, Gesichtsausdruck und echter Lippen-/Audio-Synchronisation.

Das originale logo.png muss unverändert bleiben. Es darf nicht durch ein generiertes Gesicht oder eine andere Avatar-Variante ersetzt werden. Persönliches Foto und Markenlogo sind zwei verschiedene Ebenen und müssen gemeinsam, klar und bewusst gestaltet werden.

**Shell-Markenstand – erneut gegen `index.html` auf `main` geprüft (23.12.2026):** Der Loader `#loader-logo` und die Menüschaltfläche `#logo-btn` verwenden beide das unveränderte `logo.png` als echtes Bild (`<img>`), nicht mehr das früher verwendete Pfauen-Emoji. `#topbar-title` zeigt den vollständigen Namen **HalDo AI OS Pro Max Professional**. Die Darstellung ist im Code bereits umgesetzt; für diese drei Elemente ist kein weiterer Emoji-Logo-Fix erforderlich. Markenlogo und persönliches Porträt bleiben getrennte Ebenen.

### 3.3 Persönliche Bilder sind vorhanden, aber zu klein dargestellt

Vier freigegebene lokale WebP-Ansichten liegen bereits im Repository:
- haldo-portrait.webp – Frontalporträt;
- haldo-side-profile.webp – Seitenprofil;
- haldo-selfie.webp – Selfie;
- haldo-three-quarter-profile.webp – Dreiviertelprofil.

Die PersonalPhotoLibrary enthält App-Zuordnungen. Das Experience System fügt beim Dekorieren eines App-Fensters automatisch genau ein Bild mit `data-avatar-photo` in die Titelleiste ein und synchronisiert es über `PersonalPhotoLibrary.sync(win)`. `appKeyForWindow()` nutzt zuerst eine explizite Fenster-ID (`data-haldo-app-id`, `data-app-id` oder `data-app`), danach den längsten Treffer aus der kanonischen Registry und erst zuletzt einen normalisierten Fenstertitel als Kompatibilitäts-Fallback.

**Der entscheidende Unterschied (Messstand 23.12.2026):** Das Foto in der gemeinsamen App-Titelleiste misst derzeit **44 × 44 px auf Desktop** und **36 × 36 px auf Viewports bis 620 px**. Der Chromium-Test `scripts/test-experience-system-browser.mjs` prüft die Desktopgröße 44 × 44 px; die Personal-Photo-Regression dekodiert außerdem das Bild und prüft, dass alle vier Fotoansichten die Titelleistenansicht aktualisieren. Das ist eine echte, aber kleine Titel-Identität – noch kein deutlich sichtbares persönliches Avatar-/Profilmodul im Arbeitsbereich jeder App.

**Zielkorrektur:**
- PersonalPhotoLibrary bleibt die einzige Quelle der vier freigegebenen Bilder.
- Pro App genau eine definierte Bildrolle aus der gemeinsamen Foto-Bibliothek verwenden.
- Das persönliche Foto im jeweiligen App-Kontext zusätzlich im Arbeitsbereich sichtbar und ausreichend groß präsentieren. Die vorhandene 44-/36-Pixel-Titelleistenansicht bleibt als kompakte Identitätsmarke bestehen, ersetzt aber keine größere, app-gerechte Präsenz.
- Für Welcome, Living Avatar, Arztbuch, Anatomie, Jarvis, Chat, K.I.T.T., Router, Musik, Video und Êzîdî-Wissen werden konkrete UI-Platzierungen festgelegt.
- Persönliches Foto und logo.png niemals austauschbar behandeln.
- Ladefehler, fehlende Bilddateien und Fallbacks sichtbar testen. Kein Bild darf stillschweigend durch ein fremdes oder erfundenes Gesicht ersetzt werden.
- Private Originaldateien bleiben privat; verwendet werden ausschließlich freigegebene lokale Anzeigeableitungen.

### 3.4 AI, KI, Jarvis, Cyborg, Roboter und Hologramm

Die vorhandene Architektur enthält bereits Assistant Core, Voice Hub, Voice Core, Jarvis, Living Avatar und Identity Bridge. Die sechs Rollen der Welcome-Auswahl sind keine sechs unabhängigen KI-Backends und keine sechs eigenständigen Betriebssystem-Apps.

Kanonische Zuständigkeit:
- **Assistant Core:** gemeinsames Text-/Intent-/App-Kontext-Routing.
- **Voice Hub / Voice Core:** gemeinsamer Sprachtransport, Diktat und Vorlesen.
- **Jarvis:** eine eigenständige App mit Registry-ID jarvis, kontrollierten Skills und sichtbarem Providerstatus.
- **Living Avatar / Identity Bridge:** eine gemeinsame visuelle und emotionale Identität.
- **AI, KI, Cyborg, Roboter, Hologramm:** Rollen/Präsentationsmodi innerhalb derselben Identitäts- und Assistenzplattform.
- **Chat Pro:** die eigenständige Chat-App mit eigener Registry-ID und klar abgegrenztem Gesprächsbereich.

Freie KI-Antworten, dauerhafte Aktivierungswort-Erkennung, externe Provider, Voice-Cloning und Geräteaktionen dürfen nur als verfügbar erscheinen, wenn der konkrete sichere Adapter tatsächlich verbunden und getestet ist.

### 3.5 Fenster: eine Engine, mehrere historische Verträge

Der Basis-Windows-Manager in index.html enthält ältere .window-Fenster und erzeugt bei der Grundpositionierung zunächst einen zufälligen Versatz. Das Experience System ergänzt später gemeinsame Steuerung, Docking, Größenanpassung und persönliche Fensterfotos und umschließt den vorhandenen Win.open-Aufruf.

Das bedeutet: Alte und neue Technik müssen als ein einziger endgültiger Laufzeitvertrag getestet werden. Mehrere H.Launch-Wrapper sind nicht automatisch doppelte Apps; verschiedene Module erweitern die gemeinsame Route. Ihre Reihenfolge und Zuständigkeit muss dokumentiert und schrittweise in eine nachvollziehbare zentrale Dispatcher-/Hook-Reihenfolge überführt werden.

**Zielstandard:**
- Menü, App-Darstellung, Minimieren, Maximieren/Wiederherstellen und Schließen als eine kompakte obere Bediengruppe;
- oben links oder oben rechts auswählbar, global und pro App;
- Drag und Resize an Desktop, Tablet und Mobilgeräten;
- deterministische und innerhalb der Arbeitsfläche begrenzte Fensterpositionen, keine unkontrollierten Zufallspositionen;
- keine Fenster außerhalb des sichtbaren Viewports, keine Überdeckung der linken Navigation und kein doppelter Fenstertitel;
- ein Fenster-/Docking-System für Legacy- und moderne Fenster.

Die bestehende Experience-System-Regression ist ein wertvoller Nachweis. Sie ersetzt nicht die Prüfung jedes aktiven App-Fensterpfads, jeder Fenstergröße und jeder Geräteklasse.

## 4. Duplikate: was zusammengehört und was eigenständig bleibt

### 4.1 Zu einer gemeinsamen Plattform zusammenführen

| Bereich | Kanonischer Baustein | Behandlung |
|---|---|---|
| HalDo AI OS / AI OS / Cyborg OS als Produktnamen | eine Haupt-Shell und ein Produktname | Namen vereinheitlichen; keine parallelen OS-Apps |
| AI / KI / Cyborg / Roboter / Hologramm | Living Avatar + Assistant Core | Rollen statt doppelter Apps |
| Jarvis | App-ID jarvis + Assistant Core + Voice Hub | Eigenständige App beibehalten, keinen zweiten AI-Kern bauen |
| Chat | Chat Pro + gemeinsamer Assistant Core | alte Inline-Chat-Handler vergleichen, einen kanonischen Dialogpfad wählen |
| Sprache | Voice Hub / Voice Core | keine zweite Mikrofon-, TTS- oder STT-Engine pro App |
| Fenster | HalDo.Win plus Experience-Adapter | ein einziger Fenstervertrag |
| Persönliche Bilder | PersonalPhotoLibrary | keine zweite lokale Foto-Bibliothek |
| A–Z/Registry | eine Registry und ein A–Z-Katalog | keine zusätzlichen Mini-App-Listen |
| Entwicklerwerkzeuge | HalDo Entwickler Pro Max, devtools | Code-Editor, Terminal, API-Tester und Debugger bleiben Unterwerkzeuge |

### 4.2 Konkrete Altlasten, die geprüft werden müssen

- index.html enthält zwei Zuweisungsblöcke für HalDo.Chat. Der spätere Code ersetzt den früheren globalen Chat-Handler; Aufrufer und Kompatibilitätsverhalten müssen vor einer Entfernung geprüft werden.
- index.html enthält mehrere historische H.Launch-Erweiterungen. Sie sind nicht automatisch doppelte Apps, aber ihre Reihenfolge ist fehleranfällig und muss zentral dokumentiert werden.
- Die ältere HalDo.Greeting-Splash-Vorlage und das universelle Vollbild-Welcome haben unterschiedliche Aufgaben. Der Fallback darf keinen nicht vorhandenen App-Inhalt vortäuschen.
- Living Identity, Living Avatar, Jarvis und Voice Hub haben überlappende UI-/Steuerungspunkte. Zuständigkeiten müssen getrennt, aber gemeinsam über die vorhandenen Verträge genutzt werden.
- Mehrere frühere Versionen/Inline-Blöcke in index.html sind noch als historische Kompatibilitäts- oder Übergangspfade vorhanden. Vor einem Entfernen müssen Referenzen und Datenpfade geklärt werden.

**Löschregel:** Erst Referenzen, Launcher, App-ID, A–Z-Zuordnung, dynamische Imports, lokale Speicher-Schlüssel, Exportformate, Tests und alte Datensätze prüfen. Dann Ersatz-/Migrationspfad bereitstellen. Erst danach unbenutzten Code entfernen. Keine Nutzerdaten oder funktionierenden Fachmodule löschen, nur weil Anzeigenamen ähnlich sind.

## 5. A–Z-Funktionsprüfung: Namen von echten Funktionen trennen

Das maschinenlesbare Triage-Register enthält 39 Planreferenzen. Vier Entwicklerwerkzeuge wurden bereits in devtools gebündelt. Die übrigen 35 Einträge zeigen, warum ein Name oder ein Fenster nicht automatisch als fertige App gelten darf.

| ID | Name | Aktuelle Einordnung | Nächster Schritt |
|---|---|---|---|
| chat | Chat | regelbasierter Chat-Prototyp | einen kanonischen Chat-/Assistant-Pfad verwenden |
| symptom | Symptom-Checker | medizinischer Schlüsselwort-Prototyp | fachliche Quellen, Notfallgrenzen und Fehlklassifikation prüfen |
| meds | Medikamente | kleine statische Liste | ungeprüfte Dosierungshinweise absichern oder entfernen |
| nutrition | Ernährung | einfacher Rechner | Kontext, Plausibilitätsgrenzen und Fachprüfung ergänzen |
| impfungen | Impfungen | statische Referenzliste | Alters-/Risiko-Kontext und Aktualität nachweisen |
| lab | Laborwerte | wenige statische Referenzwerte | Labor-, Methoden- und Einheitenkontext ergänzen |
| mental | Mental Health | Atemtimer-Prototyp | nicht als Therapie-/Krisenbewertung darstellen |
| job-search | Job-Suche | Link-Verzeichnis | integrierte Suche und Trefferverwaltung bauen oder als Links kennzeichnen |
| bewerbung | Bewerbung | einfacher Vorlagen-Generator | Vorlagen, Export, Speicherung und Datenschutz ergänzen |
| zeiterfassung | Zeiterfassung | einfacher persistenter Timer | Pausen, Projektzuordnung und Berichte prüfen |
| projekte | Projekte | einfaches lokales Kanban | Bearbeitung, Fälligkeit, Verantwortliche und Export ergänzen |
| meeting | Meeting-Notizen | generisches Textfeld | Agenda, Teilnehmer, Beschlüsse und Aufgaben ergänzen |
| report | Berichte | TXT-Export | Vorlagen, Historie und PDF-Funktion prüfen |
| absence | Abwesenheit | generische Liste | Zeitraum, Genehmigung und Kalenderintegration ergänzen |
| gehalt | Gehalt-Rechner | stark vereinfachter Schätzer | aktuelle Steuer-/Sozialabgabenlogik oder klare Prototyp-Kennzeichnung |
| budget | Budget | einfaches lokales Einnahmen-/Ausgabenbuch | Fehlerfälle, Export, Salden und Datensicherheit prüfen |
| crypto | Krypto | externer Preisabruf | Cache, Ausfälle, Ratenlimit und Quellenzeit prüfen |
| aktien | Aktien | statische Beispielwerte | nie als Live-Börsendaten ausgeben |
| tax | Steuern | veralteter Steuerrechner mit 2024-Werten | vor aktueller Nutzung sperren und neu fachlich bauen |
| video | Video Player | einfaches HTML5-Videoelement | Dateiimport, Codecfehler, Untertitel und Cleanup prüfen |
| podcasts | Podcasts | Link-Verzeichnis | kein Feed-/Player-System behaupten |
| radio | Radio | Link-Verzeichnis | keinen integrierten Streamplayer behaupten |
| mediathek | Mediathek | Link-Verzeichnis | keine interne Mediensuche behaupten |
| streaming | Streaming | Link-Verzeichnis | keine Kontoverknüpfung oder integrierte Wiedergabe behaupten |
| playlists | Playlists | generische Liste | Tracks, Wiedergabe und Reihenfolge integrieren |
| karaoke | Karaoke | generische Liedliste | keine Karaoke-Funktion behaupten, bevor Audio/Text-Sync vorhanden ist |
| browser | Browser | sandboxed iframe-Prototyp | Einbettungsgrenzen, Navigation und Isolation testen |
| cloud | Cloud | Link-Verzeichnis | kein integrierter Cloud-Speicher oder Sync behaupten |
| downloads | Downloads | Download-Portal-Links | keinen lokalen Download-Manager behaupten |
| search | Suche | Suchmaschinen-Shortcut | keine interne Indexsuche behaupten |
| social | Social Media | externe Links | kein internes Feed-/Konto-System behaupten |
| news | News | Nachrichten-Links | keine eingebauten Nachrichtenfeeds behaupten |
| backup | Backup | Legacy-Überschneidung; Laufzeitabhängigkeit ungeklärt | mit backup-recovery abgleichen, keine zweite Backup-App |
| phrasebook | Sprachführer | statische Phrasen | keine freie Übersetzung oder geprüfte Aussprache behaupten |
| wonders | Weltwunder | statische Referenzliste | Quellen, Suche und Detaildaten ergänzen |

Die Entwicklerwerkzeuge code-editor, terminal, debugger und devtools sind im kanonischen Entwicklerbereich zu behandeln. Der Terminal bleibt ein begrenzter Befehlssimulator, kein Betriebssystem-Terminal. Der Code-Editor bleibt eine isolierte Browser-Sandbox, kein Dateisystem- oder GitHub-Editor. Der Debugger benötigt besondere Lösch-/Recovery-Schutzprüfung.

### 5.1 Reifegrad pro App

Jede registrierte App erhält genau einen sichtbaren und testbaren Reifegrad:

- **Geplant:** noch keine erreichbare Laufzeitfunktion.
- **Prototyp:** nur ein Teilablauf oder statische Beispieldaten.
- **Teilweise implementiert:** reale Kernfunktionen existieren; mindestens ein notwendiger Bereich fehlt.
- **Browsergeprüft:** benannte Szenarien laufen in einem dokumentierten Browser-/Commitstand.
- **Freigegeben:** alle neun App-Release-Gates, fachliche Prüfungen und Geräteanforderungen bestanden.

Eine App darf nicht allein aufgrund von Registry-Präsenz, Fensteröffnung, Demo-Daten oder generischen Formularen als fertig markiert werden.

## 6. Verbindlicher UX-/Branding-Plan

### Phase A – Welcome und Startpfad entwirren

1. OS-Welcome nur einmal beim Start/gewählten Startmodus zeigen.
2. App-Wechsel ohne wiederholtes globales Vollbild-Welcome ermöglichen.
3. Jede App erhält eine kompakte, eigene Begrüßung im tatsächlichen App-Fenster.
4. Ein App-Start darf genau einen Launcher-Aufruf, genau ein beabsichtigtes App-Fenster und höchstens eine bewusste Welcome-Ebene erzeugen.
5. Foto- und Persona-Auswahl gehören in Identitäts-/Darstellungseinstellungen; sie müssen nicht bei jedem App-Start erneut den Bildschirm belegen.
6. Original-Logo, persönliches Foto und künstlerische Tawûsî-Melek-/Flügel-Inszenierung müssen als getrennte Ebenen sichtbar und richtig bezeichnet sein.

### Phase B – Persönliche Bildidentität

1. PersonalPhotoLibrary bleibt die einzige Quelle der vier freigegebenen Bilder.
2. Jede App erhält eine stabile App-ID-basierte Fotozuordnung.
3. App-Fenster zeigen die passende Ansicht bereits als 44 × 44 px Desktop- bzw. 36 × 36 px Mobil-Titelbild. Als nächster Funktionsschritt folgt eine zusätzliche, deutlich sichtbare und app-gerechte Präsenz im Arbeitsbereich – keine Vergrößerung der Titelleiste zulasten der Fenstersteuerung.
4. Für Welcome, Living Avatar, Arztbuch, Anatomie, Jarvis, Chat, K.I.T.T., Router, Musik, Video und Êzîdî-Wissen werden konkrete UI-Platzierungen festgelegt.
5. Originaldateien und Freigaben bleiben getrennt. Private Rohbilder werden nicht unnötig öffentlich gemacht.

### Phase C – Gemeinsamer Fenstervertrag

1. Vorhandene HalDo.Win- und Experience-System-Funktionen beibehalten und einen eindeutigen Adapterpfad festlegen.
2. Zufällige Erstpositionen durch deterministische, sichtbarkeitsgeprüfte Platzierung ersetzen.
3. Fensterpositionen links/rechts/frei schwebend pro App und global testen.
4. Drag, acht Resize-Griffe, Touch-Resize, Maximieren/Wiederherstellen, Minimieren, Schließen und Fokus in derselben Regression prüfen.
5. Legacy-.window-, moderne .win-pro- und modulinterne Fenster müssen sich identisch verhalten.

### Phase D – AI/KI/Cyborg konsolidieren

1. Einen zentralen Assistant-/Intent-Kern verwenden.
2. Einen Voice Hub für Spracheingabe, Diktat und Vorlesen verwenden.
3. Jarvis als eigenständige App und Skill-Orchestrator behalten.
4. AI/KI/Cyborg/Roboter/Hologramm als Rollen mit eigener Bild-/Farb-/Sprachdarstellung führen.
5. Alte Inline-Chat-Implementierungen schrittweise auf den kanonischen Assistant-/Chat-Pro-Vertrag migrieren.
6. Provider- und Gerätefunktionen erst nach realem Backend-/Adaptertest freischalten.

### Phase E – Vollständige A–Z-App-Funktion

1. Die 100 Registry-Einträge einzeln inventarisieren: Startweg, Modul, reale Funktionen, Speicher, Berechtigungen, Fehlerzustände und Test.
2. Die 35 nicht registrierten Planreferenzen als offen führen, bis die App wirklich integriert ist.
3. Generische Link-, Listen- und Textfeld-Prototypen ehrlich benennen.
4. Nicht mehr benötigte Einträge nach Daten-/Referenzprüfung aus Registry und A–Z entfernen oder mit einem bestehenden kanonischen Modul zusammenführen.
5. Nicht jede Idee wird zu einer eigenen App. Funktionsbereiche, die sinnvoll in einer bestehenden App liegen, bleiben Unterwerkzeuge.

## 7. Priorisierte Umsetzungsreihenfolge

| Priorität | Arbeit | Abnahmekriterium |
|---|---|---|
| P0 | Entwickler-Werkstatt erhält den Gesamtprüfungs-/Masterplanbereich | Dokument in devtools lesbar; Browserregression erfolgreich |
| P1 | Welcome-/Launcher-Vertrag korrigieren | OS-Welcome nur wie vorgesehen; App-Start genau einmal; kein doppeltes Overlay |
| P1 | Fensterpositionierung und Fensterpfade bereinigen | keine Offscreen-/Zufalls-/Doppelfenster; Desktop und Mobil bestanden |
| P1 | Main-Abnahme-Evidenz aktualisieren | Registry-, A–Z- und Release-Zahlen stammen aus demselben Main-Commit |
| P2 | Persönliche Foto- und Markenidentität sichtbar machen | richtige Fotoansicht pro App, Original-logo.png erhalten, keine fehlenden/falschen Bilder |
| P2 | AI/KI/Cyborg/Chat-/Voice-Duplikate konsolidieren | eine gemeinsame Servicekette, keine doppelten App-IDs oder parallel aktiven Dialoge |
| P3 | 35 offene Planreferenzen einzeln priorisieren | jede erhält Entscheidung: bestehendes Modul, echte neue App, Link-Tool oder nicht weiterverfolgen |
| P3 | Generische/alte Module sicher entfernen oder migrieren | Referenzsuche, Datenmigration, Rückwärtskompatibilität und Tests bestanden |
| P4 | Alle Apps fachlich fertigstellen | App-spezifische End-to-End-Abnahme und alle neun Release-Gates bestanden |

## 8. Pflichtprüfungen vor Merge und Veröffentlichung

- Haupt-Shell lädt fehlerfrei; keine doppelten DOM-IDs, Script-Endpositionen oder ungefangenen Browserfehler.
- Jede Registry-ID existiert höchstens einmal und ist genau einer passenden A–Z-Kategorie zugeordnet.
- Jede App öffnet über den kanonischen Launcher genau den erwarteten Handler.
- Das OS-Welcome erscheint nicht mehrfach; App-Wechsel zeigt keine unerwünschte zusätzliche Vollbild-Sperre.
- Welcome zeigt Originalmarke und gewählte persönliche Bildansicht korrekt; Logo und Porträt bleiben getrennt.
- Alle vier persönlichen Fotoansichten laden und dekodieren; App-Zuordnungen funktionieren.
- Es entstehen keine doppelten Chat-, AI-, KI-, Cyborg-, Jarvis- oder Voice-Fenster.
- Alle Legacy- und modernen Fenster funktionieren mit der gemeinsamen oberen Steuerung, Drag, Resize, Docking, Maximieren und Schließen.
- Desktop, Tablet sowie 390-, 360- und 320-Pixel-Ansichten werden mit echten Chromium-Assertions geprüft.
- App-Daten, alte Speicherformate, Import/Export und fehlgeschlagene Schreibvorgänge bleiben korrekt.
- Keine API-Schlüssel, privaten Fotos oder sensiblen Daten werden in öffentliche Dateien oder Logs geschrieben.
- GitHub Actions laufen auf dem exakten PR-Head; danach werden die geänderten Dateien und Commit erneut von GitHub gelesen.
- GitHub Pages wird separat geprüft. Ein PR-Test ist kein Live-Deployment.

## 9. Regeln zum Löschen und Zusammenführen

Eine Datei oder App wird erst entfernt, wenn alle folgenden Fragen beantwortet sind:

1. Gibt es Imports, Script-Tags, direkte globale Aufrufe, Registry-Einträge, A–Z-Verweise oder Voice-Befehle auf diese Datei?
2. Gibt es lokale Speicher-Schlüssel, alte Exportformate oder migrierbare Nutzerdaten?
3. Wird dieselbe Funktion bereits vollständig durch ein anderes kanonisches Modul bereitgestellt?
4. Ist das Ersatzmodul über Launcher, Fenster, Tastatur, Mobilgerät und Fehlerfälle getestet?
5. Können alte Links, Befehle und gespeicherte Datensätze ohne Datenverlust weiter funktionieren?
6. Gibt es einen dokumentierten Rollback, falls Test oder Migration scheitert?

Nur wenn diese Fragen nachweisbar geklärt sind, darf die veraltete Implementierung entfernt werden. Ähnliche Namen allein sind kein Löschgrund.

## 10. Offene Sicherheits- und Produktgrenzen

- Der lokale DataVault ist kein produktiver Mandantensicherheitsmechanismus.
- Die Datenbankmigration und Worker-Grundlage sind keine produktive Benutzerregistrierung oder Remote-D1-Mandantentrennung.
- Provider-Keys und freie externe KI bleiben gesperrt, bis sichere Authentifizierung, Session, Consent, Secret Vault, Quoten und Backendtests vorhanden sind.
- Ein Browser-Sprachdienst ist kein Nachweis einer dauerhaft laufenden persönlichen Stimme.
- Die sechs Welcome-Rollen sind noch keine sechs vollständigen 3D-Körper oder sechs separaten KI-Modelle.
- Anatomie-GLBs und Browser-Viewer sind keine klinisch validierte vollständige Anatomie.
- Medizinische, rechtliche und finanzielle Prototypen dürfen keine unbelegten Diagnosen, Dosierungen, Rechts- oder Steuerzusagen machen.

## 11. Nächste konkrete Arbeit in HalDo Entwickler Pro Max

Die kanonische Entwickler-App devtools erhält einen eigenen Bereich **Gesamtprüfung & Masterplan**. Dort liegt dieser Bericht als lesbare, versionierte Projektgrundlage. Project Explorer, Code-Sandbox, Terminal, API-Tester, Debugger und System Center bleiben erhalten.

Die nächsten Quelländerungen werden als gezielte Pull Requests erstellt. Dieser Masterplan ist kein Auftrag, alle 100 Apps in einem unkontrollierten Mega-Commit umzubauen. Zuerst werden Welcome-/Launcher-Doppelpfade, einheitliches Fensterverhalten, sichtbare Foto-/Logo-Identität und veraltete Acceptance-Daten korrigiert und separat getestet.

**Freigabeentscheidung:** Bis diese Nachweise vorliegen, keine pauschale Zusammenführung des großen PR #288 und keine Kennzeichnung des gesamten Systems als fertig.

---

## 12. Kanonische Referenzen

- HALDO_MASTERPLAN.md – dauerhafte Hauptvision und Projekthistorie.
- docs/HALDO_EXPERIENCE_SYSTEM.md – gemeinsame Shell-Navigation, Fensterbedienung, Docking und persönliche Fensterfotos.
- docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md – Welcome, Golden Angel, persönliche Fotoansichten und Rollen.
- docs/HALDO_UNIFIED_IDENTITY_VOICE_AI_INTEGRATION_MASTERPLAN.md – Assistant Core, Jarvis, Voice Hub und gemeinsame A–Z-Identität.
- docs/HALDO_APP_INVENTORY_AUDIT.md – Registry-/Datei-Inventur.
- docs/HALDO_APP_ACCEPTANCE_GATE.md – neun App-Release-Gates.
- docs/HALDO_AZ_PRODUCT_CATALOG.md und haldo-az-product-catalog.json – zentrale A–Z-Produktliste.
- haldo-az-id-triage.json – offene Planreferenzen und ihre tatsächliche Klassifikation.
- app-acceptance-evidence.json – App-spezifische Prüfnachweise; vor Release auf aktuellen Main-Commit synchronisieren.


## 13. Folgeprüfung 24.12.2026 – App-Menüs, Welcome und Musikstart

### Neu bestätigte Ursachen
1. Das vorhandene Fenster-Hamburgermenü enthielt nur zwei allgemeine Fensteraktionen („Fenster nach vorn holen“, „Arbeitsfläche anpassen“). App-Arbeitsbereiche und Fachaktionen waren dort nicht gesammelt.
2. Musik Studio startete standardmäßig im Sequencer. Der Song-Composer mit dem lokalen Entwurfsbutton befand sich in einem anderen Tab und war dadurch nicht die erste sichtbare Arbeitsfläche.
3. Der vorherige App-Welcome-Router rief bei normalen App-Starts wiederholt das große v161-Welcome auf. Das erklärt den Eindruck eines chaotischen Startablaufs, obwohl die zentrale Welcome-Komposition und die vorhandenen Fotos/Markenassets selbst geladen wurden.
4. App-Fotos in der Titelleiste waren nur 44 × 44 px (Desktop) bzw. 36 × 36 px (mobil) sichtbar; es gab noch keine getrennte, lokale Fotoauswahl pro App.

### Konkrete Korrektur in Arbeit
- Das vorhandene App-Fenstermenü wird zu einem gemeinsamen durchsuchbaren App-Menü mit dynamischer Tab-Erkennung, expliziten Fachaktionen und einem konservativen Fallback für sinnvoll beschriftete Bestandsbuttons.
- Musik Studio und K.I.T.T. erhalten kompakte Standardnavigation. Die breite Seitenleiste bleibt pro App wieder einblendbar; die bestehenden Handler und Fenster-Engine bleiben unverändert.
- Video Studio erhält dieselbe App-Menü-Sammlung für Import, Projektdatei, Vorschau, Stop und Export.
- Die gemeinsame Foto-Bibliothek erhält lokale App-Overrides für die vier vorhandenen freigegebenen Bildansichten; logo.png bleibt davon getrennt.
- Das große Vollbild-Welcome bleibt dem OS-Start vorbehalten. Normale App-Starts sollen direkt öffnen; eine App-Welcome-Vorschau bleibt ausdrücklich aufrufbar.
- Musik Studio startet für neue bzw. alte UI-Zustände ohne Präferenz im „Song erstellen“-Composer. Eine echte lokale 4-Abschnitt-/8-Takt-Skizze ist verfügbar; KI-Audio bleibt ohne sicheren Backend-Provider bewusst deaktiviert.

### Prüfgrenzen
Dieser Follow-up-Plan wird zusammen mit docs/HALDO_EXPERIENCE_SYSTEM.md, docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md und docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md gepflegt. Der PR-Kandidat startet von Main 2e1e51a4eaccec200d8ca6cbeb5cf6d6322e5ba0. Noch nicht behauptet sind die vollständige Funktionskatalogisierung aller A–Z-Apps, ein produktiver KI-Musikprovider, eine große persönliche Avatar-Arbeitsfläche jeder App oder die Freigabe sämtlicher App-Release-Gates.


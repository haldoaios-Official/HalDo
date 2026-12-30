# HalDo Projekt-Arbeitsjournal

Dieses Journal ist der fortlaufende, datierte Projektstand. Neue Anforderungen und technische Änderungen werden hier ergänzt, damit der Wissensstand nicht nur im Chat liegt.

## 2026-12-14 – Fenster, Tastatur, Êzîdî-Wissen und Dokumentation

### Verbindliche Arbeitsregeln
- Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.
- Vorhandene Funktionen und Datenformate schützen; keine parallelen App-IDs, doppelten Registrierungen oder zweiten Fenstermanager einführen.
- Branches nicht blind mergen. Erst Quellprüfung, echte Browser-/Gerätetests, Fehlerkorrektur und erfolgreiche CI; bis dahin Draft/PR.
- Ein grüner Status allein ist kein Abnahmenachweis. Ergebnisse, Geräteabdeckung und offene Punkte getrennt dokumentieren.
- Neue Nutzeranforderungen dauerhaft in diesem Journal und im jeweils zuständigen Fach-Masterplan ergänzen.

### Fenster-/Designsystem – Branch `feat/window-controls-top-left-right-20261214`
- Ausgangsbefund: Hauptsystem nutzte eine vertikale Seitenleiste im App-Fenster und dazu passende alte Browserassertions.
- Ziel: kompakte horizontale Fenstersteuerung am oberen Rand, wahlweise links/rechts, global und pro App; gemeinsame Implementierung für moderne und Legacy-Fenster.
- Entwurf ergänzt: Fenstermenü, App-Darstellung, Minimieren, Maximieren/Wiederherstellen und Schließen in einer Aktionsgruppe; horizontale Titelzeile; Touch-Resize und mobile CSS-Fallbacks.
- Zusätzliche Oberflächenentwürfe: Crystal Glass, Glass Light, Ocean Glass, Rose Titanium sowie sichtbare Farbvorschauen.
- Geänderte Bereiche: `js/haldo-experience-system.js`, `scripts/test-experience-system-browser.mjs`, `docs/HALDO_EXPERIENCE_SYSTEM.md`.
- Status: **Draft-/Prüfstand, nicht in main gemergt**. Chromium-CI hatte in der ersten Runde Messwert-/Layoutfehler; Korrekturen wurden eingearbeitet. Die neueste vollständige CI und reale Safari-/iOS-/Android-/Huawei-Geräteabnahme müssen vor Freigabe erneut nachgewiesen werden.

### HalDo Keyboard Studio Pro – Branch `feat/multilingual-keyboard-pro-20261214`
- Eigenständige Moduldatei: `HalDo/apps/keyboard-pro/keyboard-studio-pro.js`, eingebunden in `index.html).
- Layouts: Deutsch QWERTZ, Englisch QWERTY, Türkisch, Kurmancî-Latein, Soranî, Hebräisch, Arabisch, Persisch, Phönizisch, Imperial-Aramäisch, Altpersisch, Sumerische Keilschrift und Êzîdî-Unicode.
- Êzîdî-Tastatur und Text-Eingabe bleiben von der Betriebssystemtastatur getrennt. Systemschriftunterstützung hängt vom Gerät/Browser ab.
- Emoji Studio enthält HalDo-Originalmotive, Suche nach Wörtern/Satzbedeutungen, Favoriten, zuletzt genutzt und CSS-Bewegungszustände. Emoji-Zeichen selbst sind Unicode-Zeichen; die CSS-Bewegung ist keine native animierte Stickerdatei.
- Unicode-Prüfpunkt: 42 reguläre Yezidi-Zeichen, zwei historische Buchstaben mit Diakritika, zwei kombinierende Zeichen und ein Trennzeichen. Diese Gruppen müssen getrennt bleiben.
- Status: Modul, Einbindung, Browser-Test und CI-Schritt auf dem Feature-Branch angelegt. **Noch nicht in main; der neue Test muss in CI tatsächlich laufen und alle Prüfpunkte bestehen.**

### HalDo Êzîdî Pro Max Professional – neue Fach-App, stabiler App-Schlüssel `ezidi`
- Neue Anforderung: Kultur-/Religionswissen, historische Quellen, Flaggen-/Symbolstudien, Logoentwürfe, Schriftgeschichte, Qewls/Beyts, Lalish und die 72-Milet-/Ferman-Überlieferung gehören in eine eigene App **HalDo Êzîdî Pro Max Professional**, nicht als Geschichtslexikon in die Tastatur.
- Bestehende App-ID `ezidi` beibehalten; keine zweite parallel laufende App-ID `ezidi-pro-max` anlegen. Die aktive Registry-Bezeichnung soll aktualisiert werden.
- Symbol- und Flaggenentwürfe von HalDo werden ausdrücklich als eigene Designkonzepte gekennzeichnet, nicht als universell offizielle Êzîdî-Flagge oder offizielles Gemeinschaftslogo ausgegeben.
- Forschungs-/Überlieferungsstatus kennzeichnen: religiöse mündliche Überlieferung, wissenschaftliche Interpretation, historischer Beleg und offene Frage dürfen nicht vermischt werden.
- 72 Milet: als religiöse Kosmologie/Qewl-Überlieferung dokumentieren. Eine Forschungsdeutung beschreibt 72 Nachkommen-Nationen und eine separate Êzîdî-Nation als 73. Nationen; keine Behauptung, alle Kurden oder alle Menschen seien historisch nachweislich Êzîdî gewesen.
- 72 Ferman: als kollektive Erinnerung dokumentieren; die Zahl wird in Forschung als symbolisch für viele Verfolgungen erklärt, nicht als vollständig archivisch bewiesene Liste genau 72 Einzelerlasse. Konkrete Feldzüge, Vertreibungen und erzwungene Konversionen separat mit Quellen datieren.
- Unicode 18.0 Primärquelle: Yezidi-Block U+10E80–U+10EBF. Die Chartseite trennt reguläre Buchstaben, historische Zeichen, Kombinationszeichen und Interpunktion.
- Flaggenrecherche: in Êzîdî-Gemeinschaften sind mehrere Varianten im Gebrauch; eine universelle formelle Verabschiedung durch ein alle Êzîdî vertretendes Gremium ist in der konsultierten Dokumentation nicht belegt.
- Fach-Masterplan: `docs/HALDO_EZIDI_PRO_MAX_MASTERPLAN.md`.

### Quellen, die bei der Implementierung benutzt werden
- Unicode 18.0, Yezidi chart: https://www.unicode.org/Public/18.0.0/charts/PDF/U10E80.pdf
- Unicode Standard, Chapter 9: https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-9/
- Encyclopaedia Iranica, “Yazidis I. General”: https://www.iranicaonline.org/articles/yazidis/yazidis-i-general-1/
- Peter Nicolaus & Artur Rodziewicz (2023), “Seventy-Two and The One Nation”, Iran and the Caucasus 27, 500–512, DOI: https://doi.org/10.1163/1573384X-02704016
- NIOD, “Ten years of ongoing genocide against the Yazidis”: https://www.niod.nl/en/longreads/ten-years-of-ongoing-genocide-against-the-yazidis/
- University of Potsdam, “Ferman 74”: https://www.uni-potsdam.de/de/js-rw/religionswissenschaft/forschungsprojekte/ferman-74-der-genozid-an-den-jesiden-2014/15
- EZDIKI.COM, flag variants and symbolism (secondary cultural documentation): https://ezdiki.com/en/volk-kultur/symbolik/flaggen-der-eziden/

### Offene Abnahme vor Merge/Release
- [ ] Letzte CI für Fenster- und Keyboard-Branches abwarten/abrufen; Fehlermeldungen aus Logs prüfen und beheben.
- [ ] HalDo Êzîdî Pro Max in der Haupt-Shell über die bestehende ID `ezidi` integrieren, genau einmal registrieren und echte Chromium-Tests ausführen.
- [ ] 320/360/390 px und Desktop testen; Schriftzeichen und Export-/Copy-Verhalten kontrollieren.
- [ ] Reale Safari/iPhone/iPad-, Android- und Huawei-Tests für Schriften/RTL durchführen; Chromium-Emulation nicht als physischen Gerätetest ausgeben.
- [ ] App-Inhalte mit fachkundiger Êzîdî-Prüfung validieren; bei religiösen Texten keine fehlenden Originalpassagen oder Übersetzungen erfinden.
- [ ] Erst nach grüner CI und bestandenem Acceptance Gate einen Merge nach main erwägen.


### Konkrete Umsetzung HalDo Êzîdî Pro Max – 14.12.2026 (Feature-Branch)
- Fach-Masterplan erstellt: `docs/HALDO_EZIDI_PRO_MAX_MASTERPLAN.md`.
- Fortlaufendes Arbeitsjournal angelegt: `docs/HALDO_PROJECT_WORKLOG.md` und in Root-Masterplan verlinkt.
- Aktive App-Quelle erstellt: `HalDo/apps/ezidi/haldo-ezidi-pro-max.js`; behält die bestehende ID `ezidi` bei.
- Haupt-Shell-Einbindung ergänzt: `index.html` lädt das neue Modul einmal nach der Galerie.
- Eigene SVG-Entwürfe erstellt: Emblem und drei Flaggenkonzepte unter `HalDo/apps/ezidi/assets/`. Alle Entwürfe sind als HalDo-Designs und nicht als offizielle Gemeinschaftszeichen gekennzeichnet.
- UI-Bereiche angelegt: Übersicht, Symbole/Flaggen, Unicode-Schrift, Zeitlinie, 72 Milet, Ferman, Qewls/Tradition und Quellen.
- Eltern-README, Apps-README, A–Z-Katalog, Gesamtmasterplan und Roadmap synchronisiert.
- Status: Quell- und Syntaxerstellung abgeschlossen; Browser- und CI-Abnahme noch ausstehend. Die App ist nur auf diesem Feature-Branch vorhanden und nicht auf GitHub Pages/main veröffentlicht.


### Bestehende Êzîdî-Wissen-App erweitert – 14.12.2026
- Verifiziert: Die ursprüngliche App steckt bereits in `index.html` als `HalDo.Ezidi` und besitzt die Bereiche Glaube, Geschichte, Sprache, Regionen, Feste und Bücher. Sie war in der bisherigen Fassung zu kurz und enthielt einige übermäßig pauschale Aussagen.
- Die kanonische App-ID bleibt `ezidi`; keine zweite Parallel-App und keine neue App-Kachel.
- Neuer Ausbau in `HalDo/apps/ezidi/haldo-ezidi-pro-max.js`: sechs ausführliche Fachkapitel, alphabetische Navigation, Gesamtlexikon mit 26 Artikeln, Quellen pro Artikel und gemeinsame Quellenansicht.
- Aktuelle Verteilung des ersten A–Z-Artikelsatzes: Glaube 21, Geschichte 12, Sprache 10, Regionen 6, Feste 5, Bücher 7. Ein Artikel kann in mehreren Fachbereichen vorkommen. **Die vollständige A–Z-Abdeckung jedes Fachbereichs ist noch offen.**
- Der bisherige Wortschatz wurde aus dem alten App-Objekt übernommen und gezählt: 86 Wörter/Phrasen. Die alten Listen zu sieben heiligen Wesen, Regionen, Festen und Büchern bleiben als gekennzeichneter Altbestand sichtbar und werden nicht ungeprüft zur universellen Lehre erklärt.
- Die neue App nutzt den gemeinsamen HalDo Assistant Core / Voice Hub. Artikel-Vorlesen und lokale Wissensantworten sind verbunden; die Sprachadapter-Registrierung bleibt unter `ezidi`. Jarvis und die sechs Living-Identity-Personas werden über bestehende gemeinsame APIs angesprochen. Freie KI-Unterhaltung bleibt von der Konfiguration eines sicheren Backends abhängig.
- Quellen ergänzt: Encyclopaedia Iranica, Oxford Research Encyclopedia, Cambridge History of the Kurds, NIOD, Universität Potsdam, Unicode 18.0 und Fachliteratur zu Mişûr sowie mündlicher Überlieferung.
- Browser-Test erweitert: `scripts/test-ezidi-pro-max-browser.mjs` prüft Registry, Inhalte der sechs Bereiche, A–Z, Wortschatz, lokale Q&A, Vorhandensein der Voice-API, SVG, Unicode und mobile Breiten.
- CI-Workflow `.github/workflows/validate-experience-system.yml` um Syntaxprüfung und Chromium-Test ergänzt.
- Status: **Feature-Branch / Browser-CI ausstehend**. Keine Aussage über erfolgreichen Chromium-Lauf, reale Gerätetests oder Veröffentlichung in `main`, solange keine entsprechenden Resultate vorliegen.


### CI-Befund und Korrekturen – 14.12.2026
- Auf dem ersten PR-Lauf bestand die Experience-/Window-/Avatar-Chromium-Prüfung mit **24/24 Checks**.
- Die erste Keyboard-Studio-Prüfung scheiterte am deutschen `ä`: Der Buchstabe war korrekt in der `extras`-/Sondertastenreihe enthalten; die Testauswertung hatte ausschließlich `.hkb-keyrow` ausgelesen. Die Assertion wurde so korrigiert, dass sie alle auswählbaren `data-key`-Tasten einschließlich Extras prüft. Ein neuer Lauf ist noch abzuwarten.
- Ein separater kanonischer App-Pfadtest fand den neuen Êzîdî-Quellpfad noch nicht im maschinenlesbaren `project-catalog.json`. Der fehlende Eintrag wurde ergänzt; `fileCount` und `statusCounts.loaded-in-shell` wurden konsistent erhöht. Der neue Inventarlauf ist noch abzuwarten.
- Vor der Korrektur scheiterten somit mindestens zwei PR-Checks; das ist dokumentiert und wird nicht als erfolgreich dargestellt. Die korrigierten Läufe müssen separat kontrolliert werden.
- **Kein Merge, keine Veröffentlichung auf main.** PR #226 bleibt Draft.


### Zweiter Chromium-Lauf – Befund und Korrektur – 14.12.2026
- Die Experience-System-Prüfung bestand erneut mit **24/24 Checks**.
- Der korrigierte Keyboard-Studio-Test bestand vollständig: 13 Layouts, 42 reguläre Êzîdî-Zeichen, historische und kombinierende Zeichen, Emoji-Suche, keine JS-Fehler und 390-px-Touch-Ansicht.
- Die neue Êzîdî-Prüfung startete und deckte einen echten JavaScript-Scope-Fehler in `getSummary()` auf: `ARTICLE_CATEGORIES` war lokal in `render()` angelegt, wurde aber außerhalb dieser Funktion für die Zusammenfassung gelesen. Die gesamte unveränderliche Kategorienzuordnung wurde auf Modulebene verschoben und der Syntaxcheck lief danach erfolgreich.
- Der kanonische App-Pfadtest war außerdem wegen des fehlenden maschinenlesbaren `loaded-in-shell`-Eintrags fehlgeschlagen. `project-catalog.json` enthält jetzt genau einen Eintrag für `HalDo/apps/ezidi/haldo-ezidi-pro-max.js`; `fileCount` und `statusCounts` wurden aktualisiert.
- **Abnahme bleibt offen:** Die korrigierten Chromium-/Inventarprüfungen müssen auf dem aktuellen Commit erneut vollständig durchlaufen. PR #226 bleibt Draft und ungemergt.


### Lokale Wissensfrage – Fehlerursache und Korrektur – 14.12.2026
- Der Chromium-Test erreichte die öffentliche Fragefunktion und zeigte, dass die lokale Stichwortsuche für die Formulierung „Was bedeutet Xwedê?“ keinen Treffer lieferte. Die bisherige Tokenisierung behandelte Akzentbuchstaben in einer zu engen Zeichenklasse.
- `findKnowledgeAnswer()` wurde auf Unicode-Normalisierung (NFKD), diakritikfreie Vergleichsbegriffe und deutsche Funktionswortfilter umgestellt. Titelbegriffe erhalten eine höhere Treffergewichtung als beiläufige Erwähnungen im Artikeltext.
- Der Browser-Test prüft weiterhin sowohl die öffentliche Antwortfunktion als auch die tatsächlich gerenderte Frageantwort. Der korrigierte Chromium-Lauf steht noch aus.
- Der Projektkatalog wurde nach jeder Änderung erneut größenkonsistent abgeglichen; nach dem letzten Q&A-Fix ist eine weitere vollständige Snapshot-Prüfung erforderlich.


### Unicode-Suche – konkrete Regex-Korrektur – 14.12.2026
- Das direkte Browser-Q&A scheiterte weiter, weil die neu eingeführten Regex-Literale versehentlich doppelt escapte Backslashes enthielten. Dadurch wurden die kombinierenden Akzentzeichen nach NFKD nicht entfernt und die Frage nicht an Leerzeichen getrennt.
- Beide Regexe wurden auf echte Unicode-Mark-Erkennung (`[\u0300-\u036f]`) und echte Whitespace-Tokenisierung (`\s+`) korrigiert.
- Ein isolierter Node-Smoke-Test mit „Was bedeutet Xwedê?“ liefert jetzt den Xwedê-Artikel und die Erklärung mit Quellen. Der Browser-Test prüft zusätzlich die unakzentierte Eingabe „Was bedeutet Xwede?“ als gleichwertigen Suchweg.
- Vollständige Chromium-Abnahme steht noch aus; die korrigierten Läufe müssen den öffentlichen Direktaufruf und die gerenderte Frageantwort bestehen.

### Chat Pro, Emoji Pro Max und Song Studio – 17.12.2026
- Integrationszweig \`feat/haldo-chat-emoji-pro-max-20261217\` als Arbeitsbereich angelegt; \`main\` blieb während der Änderungen unverändert.
- Chat Pro: separate Chat-Fenster pro Unterhaltung, Suchfeld, Export-/Teilen-Aktion und Emoji-Sticker-Übergabe. Ohne Backend bleibt Zustellung lokal gekennzeichnet.
- Emoji Pro Max: Porträtauswahl aus der lokalen PersonalPhotoLibrary für beide Figuren, mehrstufige Szenen aus natürlich formulierter Beschreibung, Gedankenblasen und portable SVG-/PNG-Exporte mit eingebetteten Fotos.
- Musikstudio: bestehende Oberfläche optisch erneuert und Song-Composer-Tab mit gespeicherten Draft-Daten sowie Adaptervertrag für Lyrics-/Audioerzeugung ergänzt.
- Echte KI-Text-/Audio-/Bildprovider sind noch nicht angeschlossen. Testadapter sind nur Regression-Fixtures und keine produktiven KI-Dienste.
- Nächste technische Prüfung: native Media-Chromium-Regressionssuite um Offline-Zustand, Songentwurf, Sprache/Instrumente, Provider-Payload, Lyrics-Antwort, Audio-Decode, IndexedDB und Arrangement-Clip erweitern; parallel Experience-System-/Chat-/Emoji-Tests und den kanonischen Projektkatalog aktualisieren.

### Musikstudio – lokale Text-zu-Instrumental-Komposition – 17.12.2026
- Auf dem bereits laufenden Song-Composer wurde der separate lokale Kompositionsweg ergänzt.
- Vier editierbare Patterns (Intro/Strophe/Refrain/Bridge), Piano-Roll-Noten und ein Acht-Takt-Arrangement werden aus Songbeschreibung/Lyrics abgeleitet und im existierenden Projekt gespeichert.
- Vorhandene Patterns und Audio-Clips werden nicht still überschrieben; bei bestehendem Inhalt erscheint eine Bestätigungsabfrage.
- Song-spezifisches BPM wird gespeichert und für die lokale Komposition sowie den späteren Provider übergeben.
- Die Media-Chromium-Regression prüft nun die vier Patterns, acht Takte, Piano-Roll-Noten und einen nichtleeren PCM-WAV-Export.
- Der lokale Weg ist keine KI-Songgenerierung und keine menschliche/AI-Singstimme. KI-Lyrics-/Audio bleibt adapterabhängig.

### KI-Musikprovider-Recherche – ACE-Step 1.5 – 17.12.2026
- Offizielle API-Dokumentation geprüft: asynchroner Ablauf POST /release_task → POST /query_result (0=queued/running, 1=succeeded, 2=failed) → GET /v1/audio nach erfolgreicher Task.
- API-Request-Mapping dokumentiert: prompt, lyrics, vocal_language, audio_format, bpm und audio_duration. HalDos UI-Werte müssen serverseitig übersetzt und innerhalb der HalDo-Importgrenze von 180 Sekunden / 20 MiB gehalten werden.
- /format_input ist als Formatierungs-/Verbesserungsendpunkt für vorhandene Lyrics/Beschreibung dokumentiert; kein eindeutiger allgemeiner Lyrics-Writer-Endpunkt. Ein separater, abgesicherter Lyrics-Dienst bzw. validierter Workflow bleibt erforderlich.
- Serverhinweis geprüft: In-Memory-Queue und Jobstore, deshalb zunächst ein API-Worker (workers=1). Mehrworker-Skalierung benötigt separate persistente Queue/Jobverwaltung.
- Installationshinweise geprüft: stabile Python-Versionen 3.11–3.12, mindestens 4 GB VRAM für DiT-only bzw. 6 GB für LLM+DiT, ungefähr 10 GB Kernmodell-Speicher; die eigene Geräte-/Server-GPU muss vor einer Auswahl gemessen werden.
- ACE-Step bleibt ein Kandidat und ist nicht installiert oder mit HalDo verbunden. Die dokumentierte Repository-Lizenz ersetzt keine separate Prüfung der eingesetzten Modellgewichte und Abhängigkeiten.
### Technische Korrekturen und isolierte Prüfungen – 17.12.2026

- **Music Studio:** Die doppelte HTML-ID der KI-Lyrics-Schaltfläche wurde entfernt. Der Media-Chromium-Test prüft jetzt im Offline- und Provider-Testmodus genau ein eindeutiges Bedienelement.
- **Speicherstatus:** Der lokale Instrumental-Composer und der Lyrics-Adapter melden einen fehlgeschlagenen Projektschreibvorgang nun ausdrücklich als „nicht dauerhaft gespeichert“. Der offene Editorinhalt bleibt sichtbar; ein nicht gespeicherter Entwurf wird nicht als dauerhaft gesichert ausgegeben.
- **Emoji Pro Max:** Die Funktionen `createPortableSvg()` und `createPngBlob()` waren versehentlich innerhalb des Fenster-Mounts definiert, wurden aber schon beim Modulstart aus der öffentlichen API referenziert. Beide Helfer wurden auf Modulebene verschoben. Damit kann `H.EmojiPro` initialisiert werden, bevor ein Emoji-Fenster geöffnet wird.
- **Isolierte JavaScript-Prüfung:** Modulinitialisierung, Aktionsreihenfolge (Laufen → Umarmen → Trinken sowie die umgekehrte Reihenfolge), Einbettung beider ausgewählter HalDo-Porträts, Gedankenblase, portable SVG-Daten und PNG-Blob-Erzeugung wurden mit kontrollierten Browser-API-Testdoubles geprüft.
- **Haupt-Shell:** 28 Inline-Skripte ließen sich statisch parsen. Die kanonischen Script-URLs für Music Studio, Emoji Pro Max, Keyboard Studio und Personal Photo Library sind jeweils genau einmal vorhanden.
- **Projektkatalog:** Die Byte-Größen der geänderten Musik-/Emoji-Module und Browserregressionen wurden synchronisiert; der Snapshot enthält 1.008 Einträge und bleibt auf den aktuellen Main-Basis-Commit `f1b9e4c587e439e84b0830f22794b9ec5e5abd20` bezogen.
- **Freigabestatus:** PR #289 bleibt Draft und ungemergt. Die zugehörigen GitHub-Actions-Läufe des aktuellen PR-Stands wurden zuletzt als `queued` gemeldet. Die isolierten Prüfungen oben ersetzen weder die echte Chromium-Regressionssuite noch den CI-Nachweis. `main` und die veröffentlichte GitHub-Pages-Seite wurden durch diese Branch-Arbeiten nicht verändert.
### Chat-Anhangsgrenze – 17.12.2026

- Der bisherige Büroklammer-Platzhalter speicherte nur den Dateinamen und verwarf die eigentlichen Datei-Bytes. Dieser irreführende Eingabepfad wurde entfernt.
- Die Chat-Oberfläche zeigt den Dateitransfer jetzt ausdrücklich deaktiviert („Datei folgt“), bis lokaler Binärspeicher, Größen-/Typprüfung, Download und authentifizierte Serverübertragung umgesetzt und browsergeprüft sind.
- Eine Regression prüft, dass kein aktives Datei-Input-Feld vorhanden ist und die deaktivierte Schaltfläche den offenen Backend-/Speicherumfang erklärt.
### Emoji-Sticker-Teilen – Browser-Gesture abgesichert – 17.12.2026

- Der native Teilen-Dialog wird jetzt unmittelbar aus der echten Schaltflächenaktion aufgerufen. Vor `navigator.share()` wird kein asynchrones Foto-/PNG-Rendering mehr abgewartet.
- Das Teilen-Menü übergibt die Szenenbeschreibung; SVG/PNG mit eingebetteten Porträts bleibt ein eigener Export-Schritt.
- Die Experience-System-Chromium-Suite enthält eine Regression mit kontrolliertem `navigator.share`: genau ein Aufruf aus dem Klick, keine vorherigen Foto-Fetches und kein stiller Datei-Share-Versuch.


### CI-Abschluss und nächste Freigabegrenze – PR #289 – 17.12.2026
- Der aktuelle PR-Head `9bf580aa447b808d1fee798a283c5efd82ad1efe` wurde gegen alle 19 zugehörigen GitHub-Actions-Workflows geprüft: **19/19 erfolgreich**, keine fehlgeschlagenen oder laufenden Prüfungen zum Abschluss dieses Abrufs.
- Hauptnachweise: App-Inventar 79/79, Experience 14/14 (einschließlich Chat-/Emoji-Übergabe, getrennter Chatfenster, Keyboard, Êzîdî und Form-Barrierefreiheit), Musik-/Video-Studio 23/23 (einschließlich großer ZIP-Projekte und echter Haupt-Shell), Router AI 16/16, Arztbuch 13/13, Anatomie-App 10/10, Anatomie-GLB-Audit 10/10 und NVDA 12/12.
- Weitere erfolgreiche Workflows: A–Z-Katalog 7/7, persönlicher Foto-Avatar 9/9, Live-Wallpapers 9/9, Shared-Control 10/10, Cloudflare Worker 9/9, Jarvis-Provider 11/11, Update Center 7/7, Welcome 7/7 sowie Budget-, Health- und aktive Storage-Prüfungen jeweils 9/9.
- Der Inventarlauf verifiziert zugleich die Projektkatalog-Pfade und Byte-Größen. PR-Kandidatenstand: 96 Registry-Apps, 135 A–Z-Zuordnungen, 39 nicht registrierte benannte Plan-IDs, 240 unbenannte Sollplätze; keine Registry-App ohne Kategorie.
- **Keine Freigabehoch stufung:** 0 vollständig akzeptierte Apps, 8 mit begrenzten Teilnachweisen, 88 Apps mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates bleiben offen.
- Der PR bleibt Draft; 157 Commits ahead / 0 behind, ungemergt. Der veröffentlichte Main-Stand bleibt unverändert. Chat-Server, produktive KI-Lyrics-/Text-to-Music- und KI-Bildprovider sind weiterhin nicht angeschlossen.
- Nächste Arbeit: Die neun app-spezifischen Release-Gates einzeln mit echter Laufzeit-, Datenlebenszyklus-, Sicherheits-, Barrierefreiheits-, Mobil-/Offline- und fachlicher Evidenz schließen. Keine Versionsnummer, Registry-Kachel oder erfolgreiche CI-Suite ersetzt diese Nachweise.


### App-Acceptance-Teilnachweise für Chat Pro und Emoji Pro Max – 17.12.2026
- Der Experience-System-Lauf auf Code-Test-Commit `9bf580aa447b808d1fee798a283c5efd82ad1efe` endete mit **14/14 erfolgreichen GitHub-Actions-Schritten** ([Run #50024044383](https://github.com/haldoaios-Official/HalDo/actions/runs/50024044383)). Innerhalb des Browser-Skripts sind **5/5 Chat-Pro-Prüfblöcke** und **3/3 Emoji-Pro-Max-Prüfblöcke** ausdrücklich als PASS markiert: Chat-Mehrfenster, lokale Zustellung/Consent-Grenzen, Sticker-Übergabe und mobile Layouts sowie Emoji-Szenen mit zwei persönlichen Porträts, Handlungsreihenfolge, Gedankenblase und portablen SVG-/PNG-Daten.
- `app-acceptance-evidence.json` führt `chat-pro` und `emoji-pro` deshalb zusätzlich als `partial` mit dem konkreten Suite-Commit und Run-Link. Die bestehenden neun offenen Gates werden für beide IDs unverändert übernommen.
- PR-Kandidaten-Abnahme aktualisiert: 0 vollständig freigegeben, 10 teilweise browsergeprüft, 86 Apps mit offenen individuellen Abnahmepunkten. Main-Snapshot bleibt unverändert bei 95 Apps / 8 teilweise / 87 offen.
- Chat Pro bleibt ohne produktiven Server, Konten-/Mehrbenutzerbetrieb, Ende-zu-Ende-/lokale Verschlüsselung und Dateiübertragung. Emoji Pro bleibt ohne KI-Bildprovider; Szenen werden lokal regelbasiert gebaut, und der aktuelle lokale Szenenspeicher ist unverschlüsselt. Diese Grenzen sind ausdrücklich Teil der Teilnachweis-Notiz.


### Song Composer – Textabhängigkeit des lokalen Melodieentwurfs – 17.12.2026
- Die Media-Chromium-Suite prüft zusätzlich die echte Textabhängigkeit des lokalen Song-Composers: gleiche Songidee, zwei unterschiedliche Liedtexte, vier Piano-Roll-Patterns je Entwurf; die erzeugten Notenfolgen müssen sich unterscheiden.
- Das Ersetzen der vorhandenen Acht-Takt-Anordnung muss vom Nutzer bestätigt werden; frühere Patterns bleiben im Projekt erhalten.
- Die Funktion bleibt ein deterministischer, lokaler Instrumental-/Melodieentwurf. Sie ist keine KI-Singstimme und kein produktiver Text-to-Music-Provider. Der neue Textabhängigkeits-Test bestand auf Commit `9f968e95e2a52b7632fd4a1284be0a7a6696eecf` mit eigenem PASS-Block; der vollständige Media-Workflow bestand 23/23 Schritte (Run https://github.com/haldoaios-Official/HalDo/actions/runs/50030428230).


### Aktueller Experience-Nachweis für Chat Pro und Emoji Pro Max – 17.12.2026
- Der erfolgreiche Code-Test-Commit `25f8497277f5ffabe042b4360d0d5b4978b8cad2` besteht den vollständigen Experience-System-Workflow **14/14** ([Run #50030049869](https://github.com/haldoaios-Official/HalDo/actions/runs/50030049869)). Das Protokoll weist die Chat-Pro-Funktionen mit 5/5 und Emoji-Pro-Max mit 3/3 expliziten PASS-Blöcken nach.
- `app-acceptance-evidence.json` und der Acceptance-Gate-Test sind auf diesen neuesten erfolgreichen Commit/Run aktualisiert. Der Reifegrad bleibt für beide Apps `partial`; die neun Release-Gates sind nicht geschlossen.
- Die aktuelle Prüfung ist kein Gesamt-PR-Freigabezeichen: App-Inventar, Anatomie und alle übrigen PR-Workflows bleiben eigenständige Gates.


### Nachweisprovenienz Chat / Emoji / Musikstudio – 17.12.2026
- Chat Pro (5/5) und Emoji Pro Max (3/3) sind mit Experience-Commit `25f8497277f5ffabe042b4360d0d5b4978b8cad2`, Run https://github.com/haldoaios-Official/HalDo/actions/runs/50030049869, nachgewiesen.
- Music Studio (1/1 Liedtext-zu-Melodie-PASS-Block) ist mit Media-Commit `9f968e95e2a52b7632fd4a1284be0a7a6696eecf`, Run https://github.com/haldoaios-Official/HalDo/actions/runs/50030428230, nachgewiesen; der Gesamtworkflow endete mit 23/23 Schritten.
- Diese Einzelnachweise haben ihre eigenen Commits/Run-IDs. Die Freigabe des jeweils aktuellen Head-Commits bleibt ein separates Release-/CI-Gate.


### Chat Pro – lokaler Datenlebenszyklus und Fehlerbehandlung – 17.12.2026

- Der Code-Audit bestätigte: Chat Pro speichert Unterhaltungen und die KI-Freigabe derzeit unverschlüsselt im namespaced H.Store/localStorage-Datensatz. Diese Sicherheitsgrenze bleibt ausdrücklich sichtbar.
- Neue lokale Datenschutzaktionen erlauben bestätigtes Löschen einzelner Unterhaltungen und bestätigtes Entfernen des vollständigen Chat-Datensatzes dieses Browsers. Die KI-Freigabe wird bei der Gesamtlöschung ebenfalls entfernt; die getrennte Emoji-Szenenbibliothek bleibt unangetastet.
- Schreib- und Löschpfade prüfen Speicherbestätigungen. Bei fehlgeschlagenem Schreiben bleibt der Nachrichtentext als Entwurf im Eingabefeld und wird nicht gesendet; bei fehlgeschlagenem Löschen bleibt der zuvor gespeicherte Datenstand erhalten und die Oberfläche meldet den Fehler.
- Offene Chatfenster reagieren auf Löschereignisse, verlassen gelöschte Unterhaltungen und beenden die zugehörige lokale Subscription-Ansicht.
- Chromium-Regressionen wurden um absichtlich provozierte Schreib-/Löschfehler, Bestätigungsdialoge, Einzellöschung, Gesamtlöschung und die Abgrenzung zur Emoji-Bibliothek ergänzt. **Der neue Branch-Head benötigt noch einen frischen erfolgreichen GitHub-Actions-Lauf; daraus wird vor dessen Abschluss kein neuer Freigabestatus abgeleitet.**
- Nicht erledigt: Verschlüsselung im Ruhezustand, Schlüssel-/Passphrase-Lebenszyklus, sichere Mehrbenutzerzustellung und Ende-zu-Ende-Verschlüsselung. Chat Pro bleibt partial; alle neun Release-Gates bleiben offen.




- **Korrektur des Chat-Pro-Cross-Window-Tests:** Der Chromium-Test hatte das zweite Chatfenster in einer früheren Emoji-Aufräumphase geschlossen und danach trotzdem dessen Aktualisierung geprüft. Dadurch war die Timeout-Aussage kein Beleg für einen Produktionsfehler. Die Testreihenfolge hält das zweite Fenster jetzt bis nach der Gesprächslöschung offen und prüft direkt, dass dessen Gesprächszeile verschwindet. Die bestehende same-document-Event-Aktualisierung bleibt bestehen; unnötige zusätzliche Renderer-Verwaltung wurde entfernt. Der korrigierte Test benötigt einen neuen erfolgreichen Experience-Lauf.


### Chat Pro – lokaler PBKDF2/AES-GCM-Tresor – 17.12.2026

- Der bisherige Klartext-Store-Key master150_chat_pro_v1 wird für neue Daten durch einen v2-Umschlag ersetzt: PBKDF2-SHA-256 (210.000 Iterationen), zufälliges 16-Byte-Salt, nicht exportierbarer AES-GCM-256-Schlüssel und neuer 12-Byte-IV je Schreibvorgang.
- Die Passphrase wird nicht persistiert. Der Schlüssel und entschlüsselte Zustand leben nur in der entsperrten Sitzung. Sperren leert den In-Memory-Zustand und beendet Chat-Subscriptions; falsche Passphrase öffnet den Tresor nicht.
- Vorhandene v1-Klartextdaten werden erst nach ausdrücklicher Passphrase-Bestätigung und erfolgreicher Read-back-Prüfung in place migriert. Ein fehlgeschlagener Schreibvorgang darf den Altbestand nicht als migriert markieren.
- initial() gibt bei gesperrtem Tresor nur einen leeren Zustand zurück. Schreibvorgänge sind asynchron, verschlüsselt, serialisiert und gegen veraltete State-Revisionen geschützt.
- Chromium-Regressionen prüfen: Erstaufbau, v2-Envelope ohne conversations-/Nachrichten-Klartextfelder, gesperrten API-Zugriff, falsche Passphrase, erneutes korrektes Entsperren, erhaltene Nachrichten nach Entsperren und Migration eines v1-Altbestands ohne Klartext in localStorage. Die bestehenden Failure-Injection-Tests für Speichern/Löschen bleiben bestehen.
- **Keine Produktfreigabe:** lokale Verschlüsselung ist nicht Ende-zu-Ende. Serveradapter-Zustellung, Konto-/Geräteverwaltung, Wiederherstellungsschlüssel, E2E-Schlüsselaustausch und Dateiübertragung bleiben offen. Bestehende neun Release-Gates werden nicht automatisch geschlossen.


- **CI-Nachbesserung des Chat-Tresors:** Der erste Experience-Chromium-Lauf stoppte im absichtlich injizierten Speicherfehlerfall an einer zu engen Textassertion: Die Oberfläche meldete „Nicht verschlüsselt gespeichert“, während der Regressionstest die allgemeinere Formulierung „Nicht gespeichert“ verlangte. Die Meldung wird nun explizit mit „Nicht gespeichert“ beginnen; das Fehlerverhalten und die Daten-Rollback-Prüfung bleiben unverändert. Zugleich wurden die älteren Datenschutzabschnitte dieses Dokuments auf den neuen v2-Verschlüsselungsstand und den noch offenen v1-Migrationszustand aktualisiert. Der neue Commit benötigt einen vollständigen frischen CI-Lauf.


- **CI-Anpassung nach Tresor-Einführung:** Der Emoji-Browsernachweis las eine gespeicherte Nachricht noch direkt über H.Store aus dem alten Klartextschema. Das widerspricht dem neuen Tresorvertrag. Der Test liest den entschlüsselten Inhalt jetzt ausschließlich über ChatPro.all() und prüft parallel, dass H.Store nur den v2-Ciphertext-Umschlag ohne conversations-Klartextfeld enthält. Der Produktionscode wurde für diese Korrektur nicht verändert; ein neuer Experience-Lauf ist erforderlich.


- **Test-Runner-Integration nach Chat-Tresor:** Der dynamische Formular-Accessibility-Test und der echte NVDA-Sprachtest starteten Chat Pro noch über den alten sofort sichtbaren „Neue Unterhaltung“-Button. Seit dem lokalen Tresor ist davor die Passphrase-Gate-Seite sichtbar. Beide Test-Launcher schließen jetzt im isolierten Browserprofil den regulären Setup-/Migrations-/Unlock-Schritt ab; der NVDA-Test liest zusätzlich den zugänglichen Namen des Tresor-Passphrase-Feldes über den echten Speech Viewer, bevor er den Test-Tresor öffnet. Keine Produkt-Sicherheitsprüfung wird übersprungen. Der nächste CI-Lauf muss beide Korrekturen bestätigen.


- **Wiederverwendung des Chat-Tresors in Accessibility-Läufen:** Der dynamische Formular-Test startet Chat Pro mehrfach in derselben Browserseite (Desktop-Formularprüfung und späteres 390px-Mobile-Layout). Nach dem ersten Setup bleibt der Tresor im Arbeitsspeicher entsperrt; spätere Fenster zeigen deshalb direkt die Navigation statt erneut die Passphrase-Gate-Seite. Der Launcher unterscheidet jetzt explizit: Gate sichtbar → Testpassphrase verarbeiten; Navigation bereits aktiv → bestehenden entsperrten Tresor wiederverwenden. So wartet der zweite mobile Lauf nicht auf ein absichtlich nicht gerendertes Gate.


- **NVDA-Chat-Fixture:** Der NVDA-Test beantwortet jetzt nach dem Tresor-Setup auch den echten Dialog zur Benennung der Test-Unterhaltung mit einem kontrollierten Prompt-Fixture. Playwright verwirft nicht mehr versehentlich den nativen Dialog, bevor das Nachrichtenfeld für die NVDA-Sprachausgabe geöffnet wird.


### Chat Pro – Auto-Sperre beim Schließen des letzten Fensters – 17.12.2026

- Schließt der Nutzer eines von mehreren geöffneten Chat-Pro-Fenstern, bleibt die gemeinsame entschlüsselte Sitzung für die verbleibenden Fenster verfügbar.
- Entfernt der Fenster-Manager das letzte gemountete Chat-Pro-Fenster, werden Event-Listener/Subscriptions bereinigt, der CryptoKey und der entschlüsselte In-Memory-Zustand verworfen und der Vault-Status auf erneutes Entsperren gesetzt. Der v2-Ciphertext wird nicht gelöscht oder neu geschrieben.
- Der Refresh-Pfad stellt nach erfolgreichem Entsperren die aktive (oder erste vorhandene) Unterhaltung und ihre Subscription wieder her.
- Chromium-Regression: Einzelfenster schließen bei zwei offenen Fenstern lässt den Tresor entsperrt; letztes Fenster schließen sperrt den Tresor; erneutes Öffnen verlangt Passphrase und entschlüsselt den gespeicherten Altbestand erneut ohne Änderung des Ciphertexts.
- **Grenze:** Keine zeitgesteuerte Inaktivitätssperre, kein E2E und kein Recovery-Key. Der neue Head benötigt den vollständigen 19-Workflow-Lauf.


### Chat Pro – stärkerer PBKDF2-Work-Factor und Legacy-v2-Kompatibilität – 17.12.2026

- Neue v2-Tresore verwenden PBKDF2-HMAC-SHA-256 mit 600.000 Iterationen, zufälligem 16-Byte-Salt und AES-GCM-256. Der bisherige 210.000er v2-Work-Factor bleibt explizit allowlisted und kann weiterhin entschlüsselt werden.
- Ein geöffneter Alt-Tresor behält seinen tatsächlichen Iterationswert im Arbeitsspeicher. Schreibvorgänge kennzeichnen den Ciphertext nicht fälschlich als 600.000er, wenn der Schlüssel mit 210.000 Iterationen abgeleitet wurde. Eine ausdrückliche Re-Key-Migration für solche Altarchive bleibt offen.
- Chromium-Regression: neu erstellter Tresor enthält 600.000 im Envelope; ein separat mit echter 210.000er-PBKDF2-Ableitung verschlüsselter v2-Altbestand wird erfolgreich entschlüsselt und bleibt verschlüsselt gespeichert.
- Begründung: OWASP nennt 600.000 PBKDF2-HMAC-SHA-256-Iterationen als aktuellen empfohlenen Passwort-Work-Factor; NIST SP 800-132 verlangt mindestens 128 Bit zufälligen Salt-Anteil und fordert eine praktisch möglichst hohe Iterationszahl. Das ist eine sicherheitstechnische Orientierung, keine Behauptung einer E2E-/FIPS-Zertifizierung.
- Der A–Z-Markdown-Kopf wurde mit dem bereits im JSON/CI geprüften Kandidaten-Snapshot synchronisiert: 72 Basis + 24 dynamische = 96 Registry-Apps; 124 statische + 10 Modul- + 1 System-ID = 135 eindeutige Zuordnungen; 39 offene benannte Pläne; 240 unbenannte Sollplätze. Die dated Main-Historie blieb unverändert.


- **KDF-Regression – Testdialog und Altbestand-Write-Back:** Der erste Experience-Lauf erreichte den Legacy-v2-Test, aber das HalDo-Willkommensdialogfenster lag beim direkten Öffnen per ChatPro.open() über dem Tresorknopf. Der Test schließt das Modal jetzt unmittelbar nach dem Öffnen des Fensters. Der Legacy-Test prüft zusätzlich, dass nicht erlaubte Iterationswerte vor dem teuren PBKDF2-Schritt abgewiesen werden und dass neue Nachrichten in einem bestehenden 210.000er v2-Archiv mit unverändert korrekten 210.000er-Metadaten verschlüsselt gespeichert werden.


### A–Z-Dokumentationsabgleich – 17.12.2026

- Der PR-Kopf `6c35c00253ba199e87bbfc48c2cd69a5f67ce088` bestand zuvor alle 19/19 PR-Workflows. Die Experience-Suite prüfte Chat-Pro-Tresor, 600.000er-Neutresor, 210.000er-Altbestand, Fenster-Auto-Sperre und Sticker-/Shell-Regressionsprüfungen; die separate Anatomy-Suite bestand 10/10 und der App-Inventar-Audit endete erfolgreich mit 77/79 Arbeitsschritten.
- In der zusätzlichen Markdown-Kontrolle wurde ein einzelner Zahlendrift gefunden: Kategorie K listete eine registrierte App statt der zwei JSON-Einträge (Emoji Pro Max + Keyboard Studio). Die Zeile ist korrigiert.
- Der 92-App-/134-Mapping-Snapshot aus dem damaligen PR #146 vom 11.12.2026 ist nun ausdrücklich als historisch gekennzeichnet. Die Einleitung enthält keinen veralteten Branch-Head-Hash mehr.
- `scripts/test-az-product-catalog.mjs` vergleicht jetzt jede der 26 Markdown-Kategoriezeilen und alle zwölf sichtbaren Zusammenfassungskennzahlen direkt mit der JSON-Quelle. Ein künftiger Drift zwischen Dokument und Registry schlägt fehl statt unbemerkt zu bleiben.


### Chat Pro – Abbruch laufender Tresoroperationen – 17.12.2026

- Sicherheitsreview des aktuellen v2-Tresors fand eine Lifecycle-Lücke: `lockVault()` kehrte zurück, solange `vaultReady=false`. Wenn das letzte Fenster während PBKDF2 für Setup, v1-Migration oder Unlock geschlossen wurde, konnte die bereits laufende Promise danach weiterlaufen und einen Schlüssel im Arbeitsspeicher hinterlassen bzw. einen Umschlag schreiben.
- `vaultOperationGeneration` invalidiert nun jede laufende Setup-/Migrations-/Unlock-Operation beim Sperren, beim Entfernen des letzten Chat-Pro-Fensters und vor der Gesamtlöschung. Die asynchrone Operation prüft die Generation nach jedem WebCrypto-Schritt und unmittelbar vor dem Storage-Write. Ein verspäteter Abschluss darf einen bereits abgebrochenen Tresor nicht wieder entsperren.
- Wird nur ein Fenster geschlossen und ein anderes Chat-Pro-Fenster bleibt offen, wird die gemeinsame Tresoroperation nicht abgebrochen.
- Der Chromium-Test verzögert PBKDF2 deterministisch und schließt danach das letzte Fenster während Neuaufbau, v1-Migration und v2-Unlock. Er prüft, dass kein neuer Envelope nachträglich gespeichert wird, der v1-Altbestand bytegleich bleibt, der v2-Ciphertext unverändert ist und kein entschlüsselter Zustand über `ChatPro.all()` verfügbar bleibt.
- Der neue Head benötigt einen vollständigen frischen CI-Lauf einschließlich Experience-System, NVDA, Accessibility, App-Inventar, Anatomie, Tresor und Media Studios. PR bleibt Draft; kein Merge/Pages-Deploy aus diesem Teilfix.

### Chat Pro – ausdrückliches Re-Key alter 210k-v2-Archive auf 600k – 17.12.2026

- Die zuvor dokumentierte KDF-Kompatibilitätsgrenze wurde durch einen eigenen, ausdrücklichen Re-Key-Schritt geschlossen: Bei geöffnetem 210k-Archiv erscheint eine Datenschutzaktion mit Eingabe der aktuellen sowie zweimal der neuen Passphrase. Dieselbe Passphrase kann beibehalten oder durch eine neue Passphrase ersetzt werden.
- Re-Key verifiziert zunächst die alte Passphrase durch Entschlüsselung des gespeicherten Alt-Envelopes und vergleicht den entschlüsselten Datensatz mit dem aktuellen In-Memory-Zustand. Es wird ein neues 16-Byte-Salt, ein nicht exportierbarer AES-GCM-256-Schlüssel aus PBKDF2-HMAC-SHA-256/600.000 Iterationen und ein frischer 12-Byte-IV erzeugt.
- Der neue Ciphertext wird vor dem Überschreiben des Alt-Envelopes wieder entschlüsselt und auf inhaltliche Gleichheit geprüft. Revision und serialisierter Altumschlag werden unmittelbar vor dem Storage-Write erneut verglichen; fehlgeschlagene Writes/Falschangaben sollen den alten 210k-Stand erhalten.
- Chromium-Regression: falsche aktuelle Passphrase → Envelope bytegleich; absichtlich abgelehnter Store-Write → Envelope bytegleich; erfolgreiche Migration → Iterationsmetadaten 600k, neues Salt/IV/Ciphertext, Nachrichten lesbar nach explizitem Sperren und frischem Entsperren.
- Der neue Head benötigt einen vollständigen frischen 19-Workflow-Lauf. PR #289 bleibt Draft, kein Merge/Pages-Deploy; Chat Pro bleibt ohne E2E, sichere Konten-/Mehrgeräte-Zustellung, Wiederherstellungsschlüssel und Dateiübertragung.

## PR #289 – Feldbeschriftungs-Regressionen und vollständiger CI-Nachweis (17.12.2026)

**Geprüfter PR-Kopf:** `fe1e27f62a9600a650b78454b746a765c0051b12` · **GitHub Actions:** 19/19 Pull-Request-Workflows erfolgreich · PR #289 bleibt Draft, offen und ungemergt.

- Experience System [Run #50081077419](https://github.com/haldoaios-Official/HalDo/actions/runs/50081077419): **36/36 Chromium-Checks**. Die neu ergänzte Emoji-Pro-Max-Prüfung bestätigt für jedes Textfeld, Auswahlfeld und Textarea ein sichtbares zugeordnetes Label oder einen zugänglichen Namen sowie eindeutige Feld-IDs (**1/1 neuer expliziter Accessibility-PASS-Block**).
- Media Studios [Run #50081077027](https://github.com/haldoaios-Official/HalDo/actions/runs/50081077027): **27/27 aktive Media-Studio-Chromium-Checks**, **15/15 echte Haupt-Shell-Integrationschecks** und **12/12 Musikprojekt-ZIP-Portabilitätschecks**. Die neue Song-Studio-Prüfung bestätigt Beschriftungen für Songidee, Lyrics, Sprache, Genre, Stimmung, Gesang, Dauer, Tempo und Instrumentwünsche sowie eindeutige Feld-IDs (**1/1 neuer expliziter Accessibility-PASS-Block**).
- App-Inventar/A–Z [Run #50081077123](https://github.com/haldoaios-Official/HalDo/actions/runs/50081077123): erfolgreich; Projektkatalog, Dateigrößen, Registry, A–Z-Kategorien und die sequenzierten Chromium-Regressionen wurden geprüft.
- 3D-Anatomie [Run #50081075653](https://github.com/haldoaios-Official/HalDo/actions/runs/50081075653): **34/34 Anatomy-Browserchecks**; der zusammengesetzte Skelett-Viewer lädt **179/179 lokale GLB-Teile**. Dieser Geometrie-/Viewer-Nachweis ist keine klinische Vollständigkeitsfreigabe.
- NVDA, Arztbuch-Tresor sowie die übrigen 14 Workflows sind für denselben PR-Head ebenfalls erfolgreich abgeschlossen.

Die strukturierte Evidenz führt die zwei neuen Feldbeschriftungsprüfungen als getrennte 1/1-Teilsuites und pinnt ihre jeweiligen erfolgreichen Workflows auf den exakten PR-Head. Die bestehenden Reifegrade werden ausdrücklich nicht hochgestuft: **0 Apps vollständig akzeptiert, 10 teilweise browsergeprüft, 86 mit offenen individuellen Abnahmepunkten**. Alle neun Release-Gates pro Teilnachweis bleiben offen. Insbesondere bestehen weiterhin die dokumentierten Grenzen: Emoji-Szenen liegen separat unverschlüsselt im Browser-Speicher; es gibt keinen produktiven Bildprovider; das Musikstudio besitzt keinen produktiven KI-Musik-/Gesangsprovider; Chat Pro besitzt keinen produktiven Server-/E2E-Dienst. Ein erfolgreicher CI-Lauf ist weder Produktfreigabe noch Merge oder GitHub-Pages-Deploy. `main` und die veröffentlichte Website wurden durch diesen PR-Lauf nicht verändert.

### Emoji Pro Max – lokaler verschlüsselter Szenen-Tresor und Migrations-Rollback – 17.12.2026

- Die zuvor dokumentierte Klartext-Speichergrenze wurde durch einen eigenständigen lokalen Szenen-Tresor ersetzt. Neue und bestätigte migrierte Szenen werden mit PBKDF2-HMAC-SHA-256 (600.000 Iterationen), zufälligem 16-Byte-Salt und AES-GCM-256 gespeichert; pro Write wird ein frischer 12-Byte-IV erzeugt.
- Der vorhandene Klartextarray wird erst nach expliziter Passphrase-Eingabe und zweimaliger Bestätigung migriert. Der Code erstellt eine verschlüsselte Staging-Kopie, prüft den Hauptumschlag durch Read-back/Entschlüsselung und entfernt danach das Staging. Die Chromium-Regression injiziert Quota-Fehler für Staging und Hauptumschlag und prüft, dass der gesamte ursprüngliche Klartextbestand bytegleich erhalten bleibt.
- Der dedizierte Tresor-Test verifiziert außerdem: falsche Passphrase exponiert keine Szenen über HalDo.EmojiPro.getScenes(); fehlgeschlagene verschlüsselte Updates ändern weder Ciphertext noch bestätigte In-Memory-Szenen; bestätigtes Löschen bleibt im v1-Ciphertext-Format; pagehide und Schließen des letzten Emoji-Fensters sperren den Tresor, räumen Event-Handler auf und geben keine entschlüsselten Szenen mehr über die API zurück.
- **Nachweis:** Experience-System-Run [#50105804916](https://github.com/haldoaios-Official/HalDo/actions/runs/50105804916), PR-Code-Commit d6ae0538a8f7614017b640d6b2103fb04015603b: **38/38 Chromium-Checks**, einschließlich 1/1 eigenem Emoji-Pro-Tresor-PASS-Block. Das ist ein Teilnachweis für den lokalen Browser-Datenlebenszyklus, keine Produkt-/App-Vollfreigabe.
- **Offene Grenze:** Passphrase wird nicht gespeichert/übertragen; kein Passwort-Reset, Recovery-Key oder Cloud-/Mehrgeräte-Weg. Die Porträts bleiben öffentliche statische Website-Dateien. Im entsperrten Zustand ist die Szene für JavaScript derselben Website erreichbar. Kein E2E und weiterhin kein produktiver KI-Bildprovider oder privater Foto-Upload. Emoji Pro Max bleibt partial; alle neun individuellen Abnahme-Gates bleiben offen. PR #289 bleibt Draft und ungemergt; main und Pages werden nicht verändert.



### Musikstudio – verspätete Lyrics-Antwort nach Fensterschluss verwerfen – 18.12.2026
- Die erneute vollständige CI-Runde auf Commit `e66134850f36a1f422e624c1336a68522fda501d` endete mit **19/19 erfolgreichen Workflows**; keine fehlgeschlagenen oder wartenden Läufe.
- Im Lifecycle-Audit wurde eine konkrete Race-Condition gefunden: Ein verbundener Lyrics-Provider kann nach dem Schließen des zugehörigen Musikstudio-Fensters noch antworten. Ohne Lebenszyklusprüfung wurde das Ergebnis anschließend in den Projektentwurf übernommen und gespeichert, obwohl das Fenster bereits geschlossen war.
- Produktionskorrektur: Lyrics- und Audio-Provider-Ergebnisse werden nach jedem relevanten asynchronen Übergang gegen den Fensterstatus geprüft. Verspätete Ergebnisse werden verworfen; ein später Audio-Download wird bei Fensterschluss abgebrochen, bevor weitere Daten gelesen oder importiert werden. Fehler- und Button-Aufräumcode verändert keine geschlossene Fensterinstanz mehr.
- Browserregressionen: Kontrollierte, verzögerte Lyrics- und Audio-Adapter halten ihre Antworten zurück, während das Fenster geschlossen wird. Zusätzlich wird der Fensterschluss nach einem bereits committed IndexedDB-Binärschreibvorgang, aber vor Rückkehr des asynchronen Commit-Callbacks simuliert. In allen Fällen müssen Projekt-Snapshot und Medienbestand unverändert bleiben.
- **Prüfstatus dieser neuen Korrektur:** Code und Regression sind auf dem neuen PR-Branch committed; der neue Head benötigt seinen eigenen vollständigen CI-Lauf. Der vorherige 19/19-Nachweis gilt ausschließlich für `e661348`, nicht automatisch für den neueren Commit.
- Produktgrenze unverändert: Es ist ein Lifecycle-/Datenintegritätsfix. Kein produktiver KI-Lyrics-, Gesangs- oder Text-to-Music-Provider wird dadurch bereitgestellt. PR #289 bleibt Draft; `main` und GitHub Pages bleiben unverändert.


### PR #289 – vollständiger Head-Nachweis und NVDA-Erweiterung – 18.12.2026

- Exakter PR-Head `de5daef6c56027fa9194e958db61b0991b0453ad`: **19/19 Actions-Workflows erfolgreich**, 0 fehlgeschlagen. Vergleich: 382 Commits ahead, 0 behind `main`.
- Die NVDA-Suite wurde auf acht HalDo-Apps erweitert. Der reale Screenreader-/Speech-Viewer-Test meldete **13/13 tatsächliche Sprachausgaben**; neu geprüft werden Emoji Pro Max (Tresor-Passphrase, Szenenbeschreibung) und Musikstudio Song Studio (Songidee, Lyrics, Sprache). Die dynamische Accessibility-Suite bestand mit 31/31, die Haupt-Shell-Accessibility mit 3/3 und native Autofill mit 5/5.
- Experience System: 38/38 Chromium-Checks. Media Studios: 33/33 Kern-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätschecks. App Inventory: 320 PASS-markierte Logzeilen, 1.009/1.009 bytegenaue Projektkatalogeinträge. Farbige Anatomie: 34/34 Browserchecks und 179/179 geladene lokale GLB-Teile.
- Live-Smokes im App-Inventar prüfen ausschließlich die schon veröffentlichte `main`-Seite: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6. Dies ist kein PR-Branch-Deployment.
- Strukturierte Testmetadaten wurden in `app-acceptance-evidence.json` auf diesen exakten Head und die zugehörigen Run-URLs aktualisiert. Der Katalog wird nach der Dokumentationsänderung bytegenau synchronisiert.
- Abnahmegrenze unverändert: 0 vollständig akzeptierte Apps, 10 partial, 86 individuell offen; alle neun Release-Gates bleiben offen. PR bleibt Draft; kein Merge, kein Pages-Deploy und keine Änderung an `main`.


## PR #289 – vollständiger CI- und Browsernachweis (18.12.2026)

**Exakter vollständig geprüfter Code-Head:** `7914469590ff0b289088ac7ba192acb49932dc6a` · **PR #289:** offen, Draft, nicht gemergt · **GitHub Actions:** 19/19 erfolgreich, 0 fehlgeschlagen, 0 aktiv.

- [Colorful Anatomy App – Run 50305409119](https://github.com/haldoaios-Official/HalDo/actions/runs/50305409119): kanonischer Anatomie-Browser 34/34, Skelett-/Quellraumphase 11/11 und 179/179 GLB-Teile im sichtbaren Viewer. Vier Becken-GLBs bleiben quellgetrennt; 36 regionale Kandidaten verweisen auf SHA-geprüfte Quellen. Keine klinische Freigabe.
- [Experience System – Run 50305408502](https://github.com/haldoaios-Official/HalDo/actions/runs/50305408502): 38/38 Chromium-Checks, 31/31 dynamische Accessibility-Checks, 3/3 Haupt-Shell-Accessibility-Checks und 5/5 native Autofill-Checks; 96 PASS-markierte Protokollzeilen. Chat Pro 5/5, Emoji Pro Max 3/3 app-spezifische Erfahrungsblöcke.
- [Media Studios – Run 50305408477](https://github.com/haldoaios-Official/HalDo/actions/runs/50305408477): 33/33 Media-Core-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätsprüfungen. Geprüft sind u. a. textabhängige lokale Melodieentwürfe, echter WAV-/MIDI-Export, Audio-Binärspeicherung und -Rollback, Video-WebM-Export sowie Abbruch bei Fensterschluss.
- [NVDA – Run 50305408408](https://github.com/haldoaios-Official/HalDo/actions/runs/50305408408): 13/13 echte Sprachausgaben über acht Apps; darin Emoji Pro Max (2) und Musikstudio Song Studio (3).
- [App Inventory Audit – Run 50305408600](https://github.com/haldoaios-Official/HalDo/actions/runs/50305408600): 320 PASS-markierte Logzeilen; 1.009/1.009 getrackte Dateien, Pfade und Byte-Größen; Haupt-Shell-Struktur 3/3; read-only Live-Smokes für Anatomie 7/7, QR Studio 9/9 und QR Sticker 6/6.
- [Arztbuch Encrypted Vault – Run 50305408562](https://github.com/haldoaios-Official/HalDo/actions/runs/50305408562): alle Workflow- und Browserjobs erfolgreich; die vorhandenen Vault-/Legacy-/Fallmanagement-Teilnachweise bleiben partiell.

Die drei Live-Pages-Smokes prüfen ausschließlich die **bereits veröffentlichte `main`-Website**. Sie beweisen keinen Deploy dieses PR-Branches. Der PR-Branch ist nicht veröffentlicht; `main` und GitHub Pages wurden nicht verändert.

**Produktabnahme bleibt unverändert:** 0 vollständig freigegebene Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates je Teilnachweis bleiben offen. Chat Pro besitzt keinen produktiven Chat-Server und keine Ende-zu-Ende-Verschlüsselung; Emoji-Szenenverarbeitung ist keine KI-Bildgenerierung; Music Studio hat keinen produktiven KI-Song-/Stimmprovider. Die Anatomie-Nachweise sind keine medizinische Fachabnahme.

**Nachweisgrenze:** Dieser Snapshot bezieht sich auf den vollständig getesteten Code-Head `7914469590ff0b289088ac7ba192acb49932dc6a`. Der anschließende Evidenz-/Dokumentationscommit erhält einen eigenen vollständigen CI-Lauf; er gilt erst nach dessen Abschluss als geprüft.


## PR #289 – vollständiger CI- und Browsernachweis (18.12.2026, aktualisiert)

**Exakter vollständig geprüfter Code-Head:** `6ada7fd41cb368fabc1f3e45f68219b94e11ae96` · **PR #289:** offen, Draft, nicht gemergt · **GitHub Actions:** **19/19 erfolgreich**, 0 fehlgeschlagen, 0 aktiv.

- [Colorful Anatomy App – Run 50309550009](https://github.com/haldoaios-Official/HalDo/actions/runs/50309550009): kanonischer Anatomie-Browser 34/34. Im sichtbaren WebGL-Skelett wurden **179/179 lokale GLB-Teile** geladen. Vier Becken-GLBs bleiben in einem separaten Quellraum; die Quelltransformationen bleiben bei Kameraänderungen erhalten. Alle 36 regionalen Kandidaten verweisen auf exakte SHA-geprüfte GLB-Pfade und Quellräume; Solver-Felder sind weiterhin null. Keine klinische Fachabnahme.
- [Experience System – Run 50309550284](https://github.com/haldoaios-Official/HalDo/actions/runs/50309550284): 38/38 Chromium-Checks, 31/31 dynamische Accessibility-Checks, 3/3 Haupt-Shell-Accessibility-Checks und 5/5 native Autofill-Checks; 96 PASS-markierte Protokollzeilen. Chat Pro 5/5 und Emoji Pro Max 3/3 app-spezifische Erfahrungsblöcke.
- [Media Studios – Run 50309549883](https://github.com/haldoaios-Official/HalDo/actions/runs/50309549883): 33/33 Media-Core-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätsprüfungen. Der deterministische Fensterschluss-Test bestätigt nach abgeschlossenem IndexedDB-Binärcommit den Rollback, ohne das Projekt zu verändern. Außerdem geprüft: WAV-/MIDI-Export, Audio-Decodierung, Mikrofonaufnahme, WebM-Export und Abbruch laufender Videoexporte.
- [NVDA – Run 50309550041](https://github.com/haldoaios-Official/HalDo/actions/runs/50309550041): 13/13 echte Sprachausgaben über acht Apps; darin Emoji Pro Max (2) und Musikstudio Song Studio (3).
- [App Inventory Audit – Run 50309549923](https://github.com/haldoaios-Official/HalDo/actions/runs/50309549923): 320 PASS-markierte Logzeilen; 1.009/1.009 Katalogdateien mit korrekten Pfaden und Byte-Größen; Haupt-Shell-Struktur 3/3; read-only Live-Smokes für Anatomie 7/7, QR Studio 9/9 und QR Sticker 6/6.
- [Arztbuch Encrypted Vault – Run 50309549978](https://github.com/haldoaios-Official/HalDo/actions/runs/50309549978): Tresor-Kern 7/7, Sicherheitsrandfälle 4/4 und Legacy-V1-Kompatibilität 5/5; auch Patienten-/Fallverwaltung sowie verschlüsselte Dokumente, Einwilligungen und Überweisungen bestanden ihre Browserprüfungen.

Die Live-Pages-Smokes prüfen ausschließlich die **bereits veröffentlichte `main`-Website**. Sie beweisen keinen Deploy dieses PR-Branches. Der PR-Branch wurde nicht veröffentlicht; `main` und GitHub Pages wurden nicht verändert.

**Produktabnahme bleibt unverändert:** 0 vollständig freigegebene Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates je Teilnachweis bleiben offen. Chat Pro besitzt keinen produktiven Chat-Server und keine Ende-zu-Ende-Verschlüsselung; Emoji-Szenenverarbeitung ist keine KI-Bildgenerierung; Music Studio hat keinen produktiven KI-Song-/Stimmprovider. Die Anatomie-Nachweise sind keine medizinische Fachabnahme.

**Nachweisgrenze:** Dieser Snapshot bezieht sich auf den vollständig getesteten Code-Head `6ada7fd41cb368fabc1f3e45f68219b94e11ae96`. Der anschließende Evidenz-/Dokumentationscommit erhält einen eigenen vollständigen CI-Lauf; er gilt erst nach dessen Abschluss als geprüft.


### PR #289 – NVDA-/Accessibility-Nachweis und Evidenzsynchronisierung – 18.12.2026
- Auf dem exakten Code-Head `fc891a77c927881f7538bed4b0bda843c377699b` sind **19/19 Pull-Request-Workflows erfolgreich** abgeschlossen.
- NVDA: **29/29 echte Sprachausgaben** über acht Apps. Die beiden Emoji-Porträtfelder werden getrennt als „Persönliches Foto für Person A“ und „Persönliches Foto für Person B“ angesagt; Musikstudio-Song-Studio-Felder sind ebenfalls enthalten.
- Dynamische Formular-/Keyboard-/Mobile-Accessibility: **45/45**; Experience Chromium **38/38**; Haupt-Shell-Accessibility **3/3**; natives Autofill **5/5**.
- Media Studios: **33/33** Core-, **15/15** echte Haupt-Shell- und **12/12** ZIP-Portabilitätsprüfungen.
- Colorful Anatomy: **34/34** kanonische Browserprüfungen und **179/179** lokale GLB-Teile im sichtbaren Skelett-Viewer; keine klinische Freigabe.
- Inventur: **321 PASS-markierte Logzeilen**, **1.009** getrackte Dateien mit bytegenauen Project-Catalog-Größen; A–Z-/Shell-Verträge sowie read-only Main-Pages-Smokes Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6 bestanden.
- Die Acceptance-Metadaten und der Acceptance-Testvertrag wurden auf diesen nachgewiesenen Code-Head synchronisiert. Die Produktreife bleibt unverändert: **0 accepted, 10 partial, 86 offen**; alle neun Release-Gates pro Teilnachweis bleiben offen. Chat Pro hat keinen produktiven Server/E2E-Dienst, Emoji Pro Max keinen produktiven Bildprovider/Recovery-Weg, Music Studio keinen produktiven KI-Song-/Gesangsprovider.
- PR #289 bleibt Draft und ungemergt; kein PR-Branch-Deploy. Der neue Evidenz-/Dokumentationscommit muss seinen eigenen vollständigen PR-CI-Lauf bestehen.


### PR #289 – NVDA-Live-Region und vollständiger 19/19-Nachweis – 18.12.2026
- Exakter vollständig geprüfter Code-Head: `c7d89c411a30b28f0d289a550a1eb26034eb30a9`; alle **19/19** Pull-Request-Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv.
- NVDA: **29 echte Sprachansagen** über acht Apps: 28 Feldansagen plus eine neue Emoji-Pro-Max-Live-Region-Ansage. Zusammen mit dem getrennten JavaScript-Fehlercheck sind **30/30 Gesamtprüfungen** erfolgreich.
- Die neue Emoji-Statusprüfung verifiziert `role=status`, `aria-live=polite`, die sichtbare Statusänderung und die tatsächliche Ausgabe durch die NVDA-Sprach-Engine. Der Aktionsbutton heißt korrekt „Szene aus Text erstellen“ und behauptet keine verfügbare KI-Bildgenerierung.
- Dynamische Formular-/Keyboard-/Mobile-Accessibility: **45/45**; Experience Chromium **38/38**; Haupt-Shell-Accessibility **3/3**; natives Autofill **5/5**.
- Inventur: **80/80 Schritte**, **321 PASS-markierte Logzeilen**, **1.009** getrackte Dateien mit bytegenauen Project-Catalog-Größen; Pages-Smokes auf dem bereits veröffentlichten Main: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6.
- Media Studios: **33/33**, **15/15**, **12/12**; Colorful Anatomy **34/34** und **179/179** GLB-Teile. Keine KI-/Medizin-/Produktvollfreigabe daraus ableiten.
- Die strukturierte Acceptance-Evidenz führt den neuen Live-Region-Nachweis separat mit 1/1. Reifegrade unverändert: **0 accepted, 10 partial, 86 offen**; alle neun Release-Gates pro Teilnachweis offen.
- PR #289 bleibt Draft/unmerged; kein PR-Branch-Deploy. Der neue Dokumentations-/Evidenzcommit benötigt seinen eigenen frischen vollständigen CI-Lauf.


### PR #289 – Abnahme-Evidenz auf den vollständigen 19/19-Head synchronisiert – 18.12.2026

- Exakter PR-Code-Head `3603b9c47adb69635de954ef114e1aaf6e2c6dc1`: **19/19 GitHub-Actions erfolgreich**, 0 fehlgeschlagen, 0 aktiv.
- Experience: **38/38** Chromium, **45/45** dynamische Accessibility, **3/3** Haupt-Shell-Accessibility, **5/5** native Autofill.
- NVDA: **29/29 echte Sprachansagen** über acht Apps; die Emoji-Live-Region wird wirklich gesprochen; **30/30** Gesamtprüfungen.
- Media Studios: **33/33** Kern-, **15/15** Haupt-Shell- und **12/12** ZIP-Portabilitätsprüfungen.
- Anatomie: **34/34** kanonische Chromium-Prüfungen und **179/179** geladene lokale GLB-Teile; Becken-Quellgruppe bleibt isoliert; keine medizinische Fachfreigabe.
- Inventur: **80/80** Workflow-Schritte, **321 PASS-markierte Logzeilen**, **1.009** getrackte Dateien mit bytegenauen Kataloggrößen.
- `app-acceptance-evidence.json` und `scripts/test-app-acceptance-gate.mjs` sind auf denselben exakten Head und die neuen Run-URLs synchronisiert; die neue Anatomie-Regression und die NVDA-Live-Region werden commitgenau geprüft. Der Projektkatalog wurde auf die geänderten Byte-Größen aktualisiert.
- Reifegrade unverändert: **0 accepted, 10 partial, 86 offen**; alle neun Release-Gates pro Teilnachweis bleiben offen. Chat Pro hat keinen produktiven Server/E2E-Dienst, Emoji Pro Max keinen produktiven KI-Bildprovider/Recovery-Weg, Music Studio keinen produktiven KI-Song-/Gesangsprovider.
- PR #289 bleibt Draft und ungemergt; kein PR-Branch-Deploy. `main` und GitHub Pages bleiben unverändert. Dieser Dokumentations-/Evidenzcommit benötigt seinen eigenen vollständigen PR-CI-Lauf.


### Video Studio – Screenreader-Namen und Tastatur-Sortierung – 18.12.2026

- Die Clip-Sortierknöpfe tragen jetzt sprechende, dateibezogene Namen („Clip … nach oben/unten verschieben“) statt nur der sichtbaren Pfeilzeichen.
- Die Videovorschau hat einen zugänglichen Namen; die dynamische Meldung nutzt `role=status` / `aria-live=polite`; die Exportfortschrittsanzeige erhält `role=progressbar`, Min/Max/Current-Werte und aktualisiert den ARIA-Wert synchron zur sichtbaren Füllbreite.
- Die Media-Studio-Chromium-Regressionssuite prüft die Semantik, die eindeutigen Clipnamen, Disabled-Zustände an den Listenrändern sowie die Sortierung mit fokussiertem Button und Enter-Taste. Der Zusatzclip wird anschließend entfernt, damit die bestehenden Exporttests denselben Einzelclip-Testaufbau behalten.
- Status: implementiert auf dem PR-Branch; der neue Media-/Accessibility-CI-Lauf muss diese Änderung noch auf dem exakten Commit bestätigen. Keine Freigabe von Video Studio allein durch diesen Code-Nachtrag.


### Video Studio – Chromium-Testreihenfolge korrigiert – 18.12.2026

- Der erste CI-Lauf bestätigte die neuen Video-Studio-Accessibility-Assertions und die Enter-Sortierung. Er deckte danach einen Fehler in der Testreihenfolge auf: Der hinzugefügte Zusatzclip wurde vor der bestehenden Import-Statusassertion entfernt.
- Der Testblock ist nun hinter die erfolgreiche Import-Statusprüfung verschoben. Danach entfernt er den Zusatzclip wieder; die nachfolgenden Vorschau-/Exportregressionen behalten den ursprünglichen Einzelclip-Aufbau.
- Der App-Code bleibt unverändert. Die geänderte Testsequenz benötigt einen neuen vollständigen Media-/PR-CI-Lauf.

### PR #289 – Video-Studio-Accessibility bestanden und Evidenz synchronisiert – 18.12.2026

- Exakter PR-Code-Head `921aec096c8d1740e2586c4e77a79a5d00519c51`: **19/19 Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv.
- Video Studio hat jetzt zugängliche Namen für Videovorschau und Clip-Sortierung, eine höfliche Status-Live-Region sowie eine beschriftete ARIA-Fortschrittsanzeige mit synchronisiertem Wert. Die Clip-Sortierung wurde mit Fokus und Enter-Taste tatsächlich ausgeführt.
- Der korrigierte Media-Lauf [50375235935](https://github.com/haldoaios-Official/HalDo/actions/runs/50375235935) besteht **34/34** aktive Chromium-Checks, **15/15** Haupt-Shell-Checks und **12/12** ZIP-Portabilitätschecks. Dazu gehören realer WebM-Export und beide Fenster-Schließen-/Abbruchtests.
- NVDA [50375235961](https://github.com/haldoaios-Official/HalDo/actions/runs/50375235961): **29/29 echte Sprachansagen**, **30/30** Gesamtprüfungen. Experience [50375235975](https://github.com/haldoaios-Official/HalDo/actions/runs/50375235975): 38/38, dynamische Accessibility 45/45, Basis-Accessibility 3/3, Autofill 5/5.
- Anatomie [50375235898](https://github.com/haldoaios-Official/HalDo/actions/runs/50375235898): 34/34 und 179/179 lokale GLB-Teile; keine medizinische Fachfreigabe.
- Inventur [50375236035](https://github.com/haldoaios-Official/HalDo/actions/runs/50375236035): 80/80 Schritte, 320 PASS-markierte Logzeilen, 1.009 Dateien bytegenau im Katalog; Acceptance-Gate PASS. Live-Smokes testen Main, nicht den PR-Branch.
- `app-acceptance-evidence.json`, `scripts/test-app-acceptance-gate.mjs` und die drei Nachweisdokumente sind auf diesen exakten Head und die zugehörigen Run-URLs synchronisiert. Die Katalog-Byte-Größen der geänderten Dateien wurden aktualisiert.
- Reifegrade unverändert: **0 accepted, 10 partial, 86 offen**; alle neun Release-Gates pro Teilnachweis bleiben offen. PR #289 bleibt Draft/unmerged; kein PR-Branch-Deploy; `main` und GitHub Pages unverändert. Der nachfolgende reine Evidenz-/Dokumentationscommit benötigt seinen eigenen frischen 19/19-CI-Lauf.

### Acceptance-Gate-Pin korrigiert – Video-Studio-Evidenzabgleich – 18.12.2026

- Der erste vollständige CI-Lauf des Evidenz-Commits `ffcd66d1c0117669fa0c30c7919cec86dec87f1a` stoppte im Acceptance-Gate bei `music-studio-lyrics-driven-local-melody`: Die strukturierten Datensätze waren bereits auf den aktuellen Medien-/Experience-/NVDA-Lauf `921aec0` gesetzt, aber einige zugehörige Assertions hielten noch an historischen Commit-/Run-IDs fest.
- Der Fehler war damit ein uneinheitlicher Nachweis-Pin, kein Fehler in der Song-Komposition oder im Video-Studio-Code. Die betroffenen Chat-/Emoji-Experience-, Emoji-Vault-, Musik-Lyrics-/Feld- und NVDA-Suiten sind jetzt paarweise auf die tatsächlich erfolgreichen aktuellen Workflow-Runs gesetzt.
- Das Acceptance-Gate prüft die exakten Commit-/Run-Paare und hält zugleich alle neun Release-Gates pro Teilnachweis offen. Der korrigierte Evidenz-/Testcommit benötigt einen neuen vollständigen 19-Workflow-Lauf.
- Der zuvor vollständig bestandene Produkt-Code-Head `921aec0` bleibt unverändert getestet; `main` und GitHub Pages werden nicht verändert. PR #289 bleibt Draft und ungemergt.


### PR #289 – NVDA-Hörtest-Korrektur, Evidenzabgleich und vollständiger 19/19-Nachweis – 18.12.2026

**Exakter vollständig geprüfter PR-Head:** `b07af61fa9ffa7523f3dacd310424b6c43a1c7af` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) offen, Draft, nicht gemergt · **19/19 Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv.

- **Fehlerursache und Korrektur:** Auf dem vorherigen Test-Head `a4ca5849a60e5cef23f9faa86230b5c2427e094b` stoppte der NVDA-Workflow `50380775427` an einer statischen JavaScript-Assertion: Der Test suchte den englischen Wortlaut „PR #289 remains Draft“, während das PowerShell-Skript korrekt den deutschen Text „PR #289 bleibt Draft“ enthält. Der Guard lief vor dem Start der NVDA-Sprachausgabe; dies war ein Fehler im Testvertrag, kein Fehler in den App-Feldern oder in NVDA. Die Assertion wurde auf den tatsächlich verwendeten deutschen Wortlaut korrigiert und mit einer frischen vollständigen Workflow-Runde erneut geprüft.
- **NVDA:** [Run 50381289651](https://github.com/haldoaios-Official/HalDo/actions/runs/50381289651) bestätigt **29/29 echte Sprachansagen** über acht Apps und **30/30 Gesamtprüfungen**. Die Emoji-Pro-Max-Statusmeldung aus der höflichen Live-Region wird gesprochen; beide persönlichen Porträtfelder von Person A und Person B und die Musikstudio-Songfelder werden mit ihren zugänglichen Namen ausgegeben. Die zusätzliche manuelle Hörbestätigung auf einem persönlichen Windows-Gerät ist damit nicht ersetzt.
- **Experience System:** [Run 50381289586](https://github.com/haldoaios-Official/HalDo/actions/runs/50381289586) besteht **38/38** Experience-Chromium-, **45/45** dynamische Formular-/Keyboard-/Mobile-Accessibility-, **3/3** Haupt-Shell-Accessibility- und **5/5** native Autofill-Checks; 110 PASS-markierte Logzeilen.
- **Media Studios:** [Run 50381289705](https://github.com/haldoaios-Official/HalDo/actions/runs/50381289705) besteht **34/34** Media-Core-, **15/15** Haupt-Shell- und **12/12** ZIP-Portabilitätsprüfungen. Video-Vorschau, Live-Status, ARIA-Fortschritt und Tastatur-Sortierung sowie echter WebM-Export und Abbruchpfade sind enthalten.
- **Colorful Anatomy:** [Run 50381289741](https://github.com/haldoaios-Official/HalDo/actions/runs/50381289741) besteht **34/34** kanonische Browserprüfungen und lädt **179/179** lokale GLB-Teile im sichtbaren WebGL-Skelett. Vier Becken-GLBs bleiben in einer getrennten Quellgruppe; dies ist keine medizinische oder klinische Fachfreigabe.
- **App Inventory:** [Run 50381289674](https://github.com/haldoaios-Official/HalDo/actions/runs/50381289674) besteht **80/80 Workflow-Schritte** mit **320 PASS-markierten Logzeilen** und **1.009/1.009** getrackten Dateien samt bytegenauen Kataloggrößen; Acceptance-Gate `PASS`. Read-only-Smokes auf der bereits veröffentlichten Main-Website: Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6**.
- Die Acceptance-Evidenz wurde auf den vollständigen 19-Workflow-Snapshot dieses Heads synchronisiert; 31 betroffene Teilnachweis-Suiten sind an die tatsächlich erfolgreichen Run-IDs gebunden. Der separate Produkt-Code-Head bleibt `921aec096c8d1740e2586c4e77a79a5d00519c51`: Der Vergleich zum neuen CI-Head umfasst sieben Commits und acht geänderte Dateien, ausschließlich Tests, Evidenz, Katalog und Dokumentation; keine Produktmodule wurden geändert.

**Produktabnahme bleibt unverändert:** 0 Apps vollständig akzeptiert, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates je Teilnachweis bleiben offen. Chat Pro hat keinen produktiven Chat-Server und keine Ende-zu-Ende-Verschlüsselung; Emoji Pro Max keinen produktiven KI-Bildprovider, keine Passwortwiederherstellung und keine private Fotoablage; Music Studio keinen produktiven KI-Song-/Stimmprovider. Die Anatomie-Prüfungen sind keine medizinische Fachabnahme.

**Freigabegrenze:** PR #289 bleibt Open · Draft · ungemergt. Kein PR-Branch-Deploy; `main` und GitHub Pages blieben unverändert.

---

## PR #289 – vollständige Neuprüfung auf Branch-Head 66de20a (18.12.2026)

**Exakter geprüfter Head:** `66de20ac1ee376531377d1dee561a4c45a85c662` · **19/19 Pull-Request-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. PR #289 ist weiterhin Open · Draft · ungemergt.

- **App Inventory Audit – [Run 50384026147](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026147):** 80/80 Workflow-Schritte erfolgreich, 320 PASS-markierte Logzeilen, 1.009/1.009 getrackte Dateien und bytegenau bestätigte Projektkatalog-Größen. Haupt-Shell-Struktur 3/3; read-only Live-Smokes auf der bestehenden Main-Website: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6.
- **Colorful Anatomy – [Run 50384026092](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026092):** 34/34 aktuelle Chromium-Checks und 179/179 lokale GLB-Teile im sichtbaren Skelett-Viewer. Die vier Becken-GLBs bleiben in einer getrennten Quellgruppe; dies ist keine medizinische oder klinische Fachfreigabe.
- **Windows NVDA – [Run 50384026195](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026195):** 29/29 echte Sprachansagen über acht Apps und 30/30 Gesamtprüfungen. Emoji-Live-Status und Formularbeschriftungen werden gesprochen. Eine manuelle Hörbestätigung auf dem persönlichen Windows-Gerät bleibt separat erforderlich.
- **Experience System – [Run 50384026097](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026097):** 38/38 Experience-Chromium-, 45/45 dynamische Accessibility-, 3/3 Haupt-Shell-Accessibility- und 5/5 native Autofill-Checks.
- **Media Studios – [Run 50384026209](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026209):** 34/34 Media-Core-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätschecks. Echter WebM-Export und beide Fensterschluss-Abbruchfälle bestanden.
- **Arztbuch – [Run 50384026093](https://github.com/haldoaios-Official/HalDo/actions/runs/50384026093):** Tresor-, Sicherheitsrandfall-, Legacy-Kompatibilitäts- und Patienten-/Fallverwaltungsprüfungen erfolgreich.
- Die übrigen 13 Workflows desselben Heads – darunter Welcome, A–Z-Katalog, GLB-Asset-Audit, Shared Control, Router AI, Jarvis, Worker, Avatar, Storage, Budget, Wallpaper und Update Center – sind ebenfalls erfolgreich.

Der Vergleich des Produkt-Code-Heads `921aec096c8d1740e2586c4e77a79a5d00519c51` mit `66de20ac1ee376531377d1dee561a4c45a85c662` zeigt 13 Commits und acht geänderte Dateien: ausschließlich Acceptance-Evidenz, Dokumentation, Projektkatalog und NVDA-/Acceptance-Testskripte. Die Produktmodule wurden in dieser Strecke nicht geändert.

**Produktabnahme bleibt unverändert:** 0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates bleiben offen. Chat Pro hat keinen produktiven Chat-Server und keine Ende-zu-Ende-Verschlüsselung; Emoji Pro Max keinen produktiven KI-Bildprovider oder Wiederherstellungsweg; Music Studio keinen produktiven KI-Song-/Stimmprovider.

**Freigabegrenze:** kein Merge und kein PR-Branch-Deploy. Die Live-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website; `main` und GitHub Pages blieben unverändert.

---

## PR #289 – vollständige Neuprüfung auf Branch-Head d93a7fe (18.12.2026)

**Exakter geprüfter Head:** `d93a7fe90708567720bb5efdf8fc680a9aa15822` · **19/19 Pull-Request-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. PR #289 ist weiterhin Open · Draft · ungemergt.

- **App Inventory Audit – [Run 50387989094](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989094):** 80/80 Workflow-Schritte erfolgreich, 320 PASS-markierte Logzeilen, 1.009/1.009 getrackte Dateien und bytegenau bestätigte Projektkatalog-Größen. Haupt-Shell-Struktur 3/3; read-only Live-Smokes auf der bestehenden Main-Website: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6.
- **Colorful Anatomy – [Run 50387989101](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989101):** 34/34 aktuelle Chromium-Checks, 11/11 Skelett-/Becken-Quellraumprüfungen und 179/179 lokale GLB-Teile im sichtbaren Skelett-Viewer. Die vier Becken-GLBs bleiben in einer getrennten Quellgruppe; dies ist keine medizinische oder klinische Fachfreigabe.
- **Windows NVDA – [Run 50387989147](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989147):** 29/29 echte Sprachansagen über acht Apps und 30/30 Gesamtprüfungen. Emoji-Live-Status und Formularbeschriftungen werden gesprochen. Eine manuelle Hörbestätigung auf dem persönlichen Windows-Gerät bleibt separat erforderlich.
- **Experience System – [Run 50387989156](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989156):** 38/38 Experience-Chromium-, 45/45 dynamische Accessibility-, 3/3 Haupt-Shell-Accessibility- und 5/5 native Autofill-Checks.
- **Media Studios – [Run 50387989074](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989074):** 34/34 Media-Core-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätschecks. Echter WebM-Export und beide Fensterschluss-Abbruchfälle bestanden.
- **Arztbuch – [Run 50387989204](https://github.com/haldoaios-Official/HalDo/actions/runs/50387989204):** Tresor-, Sicherheitsrandfall-, Legacy-Kompatibilitäts- und Patienten-/Fallverwaltungsprüfungen erfolgreich.
- Die übrigen 13 Workflows desselben Heads – darunter Welcome, A–Z-Katalog, GLB-Asset-Audit, Shared Control, Router AI, Jarvis, Worker, Avatar, Storage, Budget, Wallpaper und Update Center – sind ebenfalls erfolgreich.

Der Vergleich des Produkt-Code-Heads `921aec096c8d1740e2586c4e77a79a5d00519c51` mit `d93a7fe90708567720bb5efdf8fc680a9aa15822` zeigt 20 Commits und acht geänderte Dateien: ausschließlich Acceptance-Evidenz, Dokumentation, Projektkatalog und NVDA-/Acceptance-Testskripte. Die Produktmodule wurden in dieser Strecke nicht geändert.

**Produktabnahme bleibt unverändert:** 0 vollständig akzeptierte Apps, 10 teilweise browsergeprüfte Apps und 86 Apps mit offenen individuellen Abnahmepunkten. Alle neun individuellen Release-Gates bleiben offen. Chat Pro hat keinen produktiven Chat-Server und keine Ende-zu-Ende-Verschlüsselung; Emoji Pro Max keinen produktiven KI-Bildprovider oder Wiederherstellungsweg; Music Studio keinen produktiven KI-Song-/Stimmprovider.

**Freigabegrenze:** kein Merge und kein PR-Branch-Deploy. Die Live-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website; `main` und GitHub Pages blieben unverändert.

### Chat Pro – Adapterannahme, Transportfehler und Idempotenzvertrag – 18.12.2026

- Die ausgehende Chromium-Regression prüft nun sieben Antwortpfade: explizite Annahme, Ablehnung, leeres Objekt, Array-Antwort, falsch typisiertes `accepted`-Feld, `null` und ein abgelehntes Adapter-Promise.
- Nur `{ accepted: true }` wird als serverseitig angenommen gewertet. Ein verworfenes Promise bleibt ein lokaler Fehlstatus; der Test kontrolliert zusätzlich, dass jede ausgehende Nachricht eine eigene, stabile Nachrichten-ID an den Adapter übergibt.
- Der Adaptervertrag dokumentiert diese ID ausdrücklich als Idempotenzkennung: ein späterer echter Server muss Wiederholungen derselben Nachricht innerhalb derselben Unterhaltung deduplizieren und Gesprächsmitgliedschaft serverseitig autorisieren.
- Dies ist weiterhin eine Adapter-/Chromium-Regression, kein produktiver Chatserver, keine Ende-zu-Ende-Verschlüsselung und keine bestätigte Mehrbenutzerzustellung. PR #289 bleibt Draft, bis der neue Commit die vollständige CI besteht.

### Chat Pro – eingehende Nachrichten-Bursts verlustfrei serialisieren – 18.12.2026

- Die Prüfung der revisionsgeschützten Tresor-Persistenz zeigte eine Parallelitätslücke: zeitgleiche Provider-Callbacks konnten denselben Ausgangsstand lesen; nach dem ersten erfolgreichen verschlüsselten Write wurden spätere Snapshots mit alter Revision korrekt abgewiesen, aber die eingehenden Nachrichten gingen dadurch verloren.
- Alle aktiven Chat-Subscriptions teilen jetzt eine gemeinsame Promise-Warteschlange auf Modulebene. Der nächste Eintrag liest den aktuellen Tresorstand erst nach Abschluss des vorherigen Writes – auch dann, wenn zwei Chat-Fenster dieselbe Unterhaltung abonnieren. Beim Wechsel/Schließen der Subscription werden noch wartende Callback-Ereignisse verworfen; ein vorhandener Provider-Cleanup-Callback wird weiterhin ausgeführt.
- Die Chromium-Regression sendet drei Nachrichten gleichzeitig über ein Abonnement und zwei weitere Nachrichten gleichzeitig über zwei getrennte Fenster, die dieselbe Unterhaltung abonnieren. Alle fünf müssen in der jeweiligen Reihenfolge in den verschlüsselten Chat-Zustand übernommen werden. Der gleiche Test deckt weiterhin XSS-Escaping, Deduplizierung, Eingabelimits und verworfene Providerfelder ab.
- Zusätzlich wurde die neue ausgehende Adapterprüfung korrigiert und synchronisiert: Sie übergibt den vollständigen Testfall, wartet explizit auf den finalen Zustellstatus und prüft Promise-Ablehnung sowie ungültige Antworttypen.

### Chat Pro – Experience-Test: Originalfenster vor zweiter Subscription fokussieren – 19.12.2026

- Die vollständige CI-Runde auf dem vorherigen Head bestand 18/19 Workflows. Der einzige Fehler war ein Playwright-Timeout im Experience-Browser-Test: Beim Öffnen der zweiten Subscription lag das separate Chat-Fenster über dem ursprünglichen Fenster und fing dessen Klick ab.
- Der Test bringt jetzt das ursprüngliche Chat-Pro-Fenster explizit mit `HalDo.Win.focus(...)` nach vorn und wartet auf das Ende der Fensteranimation, bevor die zweite Subscription für dieselbe Unterhaltung geöffnet wird.
- Der Fehler war ein überlagerter Testklick, kein fehlgeschlagener Storage- oder Inbox-Assertion-Beleg. Die gemeinsame eingehende Persistenzwarteschlange bleibt unverändert; die Korrektur benötigt einen neuen vollständigen 19-Workflow-Lauf.

### Chat Pro – Experience-Test: Pop-out vor ausgehenden Adaptertests fokussieren – 19.12.2026

- Die vollständige Experience-Suite arbeitet absichtlich abwechselnd im ursprünglichen Chat-Fenster und im separaten Pop-out. Nach dem Inbox-Test wird das Originalfenster nach vorn geholt; die nachfolgenden ausgehenden Adaptertests und der Emoji-Übergabepfad arbeiten jedoch mit dem Pop-out.
- Vor den ausgehenden Adapterfällen fokussiert der Test deshalb ausdrücklich das zweite Chat-Fenster und wartet die Fensteranimation ab. So wird ein zweiter pointer-interception-Timeout verhindert, statt nur den zuerst sichtbaren Klickfehler zu korrigieren.
- Es werden ausschließlich Testfokus und Testsequenz angepasst; Chat-Pro-Funktionalität, Hauptfensterverwaltung und die gemeinsame Inbox-Persistenzwarteschlange bleiben unverändert.


### PR #289 – exakter 19/19-CI-Nachweis, Chat-Pro-Adapter und NVDA – 19.12.2026

**Vollständig geprüfter PR-Head:** `2705a230dde6c6ebd9ac7dff2159173e1ff29b5f` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) bleibt Open · Draft · ungemergt. **19/19 Pull-Request-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv.

- **Chat Pro / Experience – [Run 50407592906](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592906):** 40/40 Haupt-Chromiumchecks, 45/45 dynamische Formular-/Keyboard-/Mobile-Accessibility, 3/3 Haupt-Shell-Accessibility und 5/5 Autofill. Chat Pro selbst: drei Kern-PASS-Blöcke plus zwei getrennte Adaptervertrags-PASS-Blöcke. Drei eingehende Nachrichten werden serialisiert gespeichert; zwei parallele Chatfenster teilen dieselbe Queue. Nur ein Objekt mit `accepted: true` bestätigt den Ausgangsadapter. Ablehnung, leere/fehlerhafte Antwort, falscher Typ, `null` und Promise-Fehler bleiben fehlgeschlagen.
- **Windows NVDA – [Run 50407593005](https://github.com/haldoaios-Official/HalDo/actions/runs/50407593005):** 29/29 tatsächliche Sprachansagen über acht Apps und 30/30 Gesamtprüfungen. Beide Chat-Pro-Tresor-Passphrasefelder, beide Emoji-Porträtfelder, die Emoji-Live-Region und neun Song-Composer-Felder werden vom NVDA-Sprachmodul ausgegeben. Ein persönlicher Lautsprecher-/Kopfhörer-Hörtest ist damit nicht ersetzt.
- **Media Studios – [Run 50407592772](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592772):** 34/34 Kern-, 15/15 Haupt-Shell- und 12/12 Projekt-ZIP-Portabilitätsprüfungen. Enthalten sind Songidee/Lyrics-gestützte lokale Piano-Roll-Skizzen, echter WAV-/MIDI-Export, Audioaufnahme/Import und echter WebM-Export sowie Abbruch-/Rollback-Pfade. Kein produktiver KI-Song-/Stimmprovider.
- **Colorful Anatomy – [Run 50407592961](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592961):** 34/34 aktuelle Chromiumprüfungen, 11/11 zusätzliche Skelett-/Becken-Quellraumprüfungen und 179/179 lokale GLB-Teile im sichtbaren WebGL-Viewer. Keine medizinische oder klinische Freigabe.
- **App Inventory – [Run 50407592872](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592872):** 80/80 Workflow-Schritte, 320 PASS-markierte Logzeilen, 1.009/1.009 getrackte Repositorydateien und bytegenaue Projektkataloggrößen; Acceptance-Gate PASS. Read-only-Smokes prüfen ausschließlich die bereits veröffentlichte Main-Website: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6.

Der Produkt-Code-Head ist `1824611a8bc5c39806a354ed576ec43abaa03706`. Der Vergleich bis zum vollständig geprüften Head `2705a230dde6c6ebd9ac7dff2159173e1ff29b5f` umfasst zehn nachfolgende Commits und vier geänderte Dateien – Tests, Chat-Dokumentation, Worklog und Projektkatalog; keine weiteren Produktmodule wurden darin geändert. Der aktuelle Voll-CI-Lauf testete den exakten PR-Head.

**Produktabnahme bleibt streng:** 0 Apps vollständig akzeptiert, 10 Apps teilweise browsergeprüft und 86 Apps mit offenen individuellen Abnahmepunkten. Alle neun App-Release-Gates bleiben offen. Chat Pro hat keinen produktiven Chatserver und keine Ende-zu-Ende-Verschlüsselung; Emoji Pro Max keinen produktiven KI-Bildprovider oder Passwortwiederherstellungsweg; Musikstudio keinen produktiven KI-Song-/Stimmprovider.

**Freigabegrenze:** kein Merge, kein PR-Branch-Deploy. `main` blieb auf `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`; GitHub Pages blieben unverändert.

---

## PR #289 – NVDA-Hörtest-Dokumentation und exakter CI-Head ce35d63 (19.12.2026)

**Geprüfter Head:** `ce35d63db0e81dac0c7f46178a7634ca58190b73` · **19/19 Pull-Request-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. PR #289 bleibt Open · Draft · ungemergt.

- **Windows NVDA – [Run 50412296376](https://github.com/haldoaios-Official/HalDo/actions/runs/50412296376):** 29/29 tatsächliche NVDA-Sprachansagen in acht Apps und 30/30 Gesamtchecks; die Logs zeigen auch Chat-Pro-Tresor, Emoji-Porträtfelder und Live-Region sowie alle neun Song-Composer-Felder.
- **Colorful Anatomy – [Run 50412296420](https://github.com/haldoaios-Official/HalDo/actions/runs/50412296420):** 34/34 kanonische Browserchecks erfolgreich. Der separate Skelett-/Becken-Schritt bestätigt die 179 sichtbaren lokalen GLB-Teile, die getrennte Vier-GLB-Becken-Quellgruppe und die sicheren Beobachtungs-/Importpfade.
- **App Inventory – [Run 50412296416](https://github.com/haldoaios-Official/HalDo/actions/runs/50412296416):** vollständiger Workflow erfolgreich; der PR-Katalog- und Abnahmevertrag wurde geprüft.

Bei der Nachprüfung wurde ein Dokumentationsfehler gefunden: Das NVDA-Handbuch beschrieb noch sechs Apps/Ansagen, während der aktuelle lokale Hörtest acht repräsentative Geräte-Hörbestätigungen verlangt und die CI 29 Sprachansagen über acht Apps nachweist. Handbuch und Projektkatalog wurden synchronisiert. Die acht lokalen Bestätigungen sind nicht mit den 29 automatisierten Sprachansagen gleichzusetzen.

**Offen bleibt:** Der persönliche Windows-Lautsprecher-/Kopfhörer-Test kann nicht durch Cloud-CI ersetzt werden. Das Produkt bleibt mit 0 vollständig abgenommenen Apps und 10 teilweise browsergeprüften Apps im fail-closed Zustand.

**Freigabegrenze:** kein Merge und kein PR-Branch-Deploy. `main` blieb auf `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`; GitHub Pages blieben unverändert.

---

## PR #289 – endgültiger 19/19-CI-Nachweis auf Head 7feee8e (19.12.2026)

**Exakter CI-Head:** `7feee8e479dde2c3468b1d9a53873dd92f2305eb` · **19/19 Pull-Request-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. PR #289 ist Open · Draft · ungemergt.

- **Windows NVDA – [Run 50414225033](https://github.com/haldoaios-Official/HalDo/actions/runs/50414225033):** 29/29 echte Sprachansagen in acht Apps und 30/30 Gesamtchecks. Der persönliche Lautsprecher-/Kopfhörer-Hörtest bleibt als eigener lokaler Nachweis offen.
- **Colorful Anatomy – [Run 50414225071](https://github.com/haldoaios-Official/HalDo/actions/runs/50414225071):** 34/34 Browserchecks, 11/11 Skelett-/Beckenprüfungen und 179/179 lokale GLB-Teile erfolgreich. Kein medizinischer oder klinischer Freigabestatus.
- **App Inventory – [Run 50414225082](https://github.com/haldoaios-Official/HalDo/actions/runs/50414225082):** 80/80 Workflow-Schritte und 1.009/1.009 Dateien mit bytegenauem Projektkatalog; Anatomie/QR Studio/QR Sticker Live-Main-Smokes 7/7, 9/9 und 6/6.
- **Media Studios – [Run 50414225097](https://github.com/haldoaios-Official/HalDo/actions/runs/50414225097):** 34/34 Kern-, 15/15 Haupt-Shell- und 12/12 ZIP-Portabilitätsprüfungen.
- **Experience System – [Run 50414225091](https://github.com/haldoaios-Official/HalDo/actions/runs/50414225091):** 40/40 Haupt-Chromiumchecks, 45/45 dynamische Accessibility-Checks, 3/3 Haupt-Shell- und 5/5 Autofillchecks.

Der Produkt-Code-Head bleibt `1824611a8bc5c39806a354ed576ec43abaa03706`. Der Vergleich zum geprüften Head `7feee8e479dde2c3468b1d9a53873dd92f2305eb` umfasst 13 Commits und neun Dateien ausschließlich aus Evidenz, Dokumentation, Katalog und Testskripten – keine Produktmodule wurden geändert.

**Produktabnahme bleibt streng:** 0 Apps vollständig akzeptiert, 10 Apps teilweise browsergeprüft, 86 Apps offen. Chat Pro, Emoji Pro Max und Musikstudio haben weiterhin die dokumentierten Provider-/Backend-Grenzen; alle neun Release-Gates je Teilnachweis bleiben offen.

**Freigabegrenze:** kein Merge und kein PR-Branch-Deploy. `main` blieb auf `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`; GitHub Pages blieben unverändert.


### PR #289 – NVDA-Speech-Viewer stabilisiert, 19/19 CI-Workflows bestanden – 19.12.2026

**Exakter verifizierter PR-Head:** `d54ef83ac3d3cc5e1514084d53ff1eae6b5ed973` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) Open · Draft · ungemergt.

- **Vollständige PR-Validierung:** 19/19 GitHub-Actions-Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv.
- **NVDA – [Run 50473444567](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444567):** 29/29 echte Sprachansagen über acht Apps; jede Ansage wurde im sichtbaren Speech Viewer nachgewiesen. 30/30 Gesamtchecks. Die dynamische Formular-/Keyboard-/Mobile-Accessibility-Suite bestand 45/45. Der vorangegangene Test-Head stoppte nach 23 bestätigten Ansagen im Musikstudio an einem zeitweisen leeren/ausbleibenden Speech-Viewer-Snapshot. Die Reader-Reihenfolge ist jetzt native-first mit UI-Automation als Fallback; die Retry-Frist wurde auf 15 Sekunden erweitert, und vorübergehende PowerShell-Lese-Timeouts werden protokolliert.
- **NVDA-Artefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444567/artifacts/17303759234), ID `17303759234`, SHA-256 `7af2f48f290b569667a266827101ec8d7da061d271cf9f3c5f528348e50b7c4a`.
- **App Inventory – [Run 50473444375](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444375):** 80/80 Workflow-Schritte, 305 PASS-markierte Logzeilen, 1.009/1.009 Dateien mit bytegenau stimmenden Kataloggrößen. Read-only-Smokes auf der bestehenden Main-Website: Anatomie 7/7, QR Studio 9/9 und QR Sticker 6/6.
- **Colorful Anatomy – [Run 50473444383](https://github.com/haldoaios-Official/HalDo/actions/runs/50473444383):** kanonischer Anatomie-Browser 34/34 Checks, 77 PASS-markierte Anatomie-/Geometrieprüfungen und 179/179 lokale GLB-Teile im sichtbaren Skelett-Viewer. Vier Becken-GLBs bleiben in einer getrennten Quellgruppe; 36 regionale Kandidaten sind SHA-gepinnt, manipulierte Beobachtungsimporte werden fail-closed abgewiesen. Keine medizinische oder klinische Fachfreigabe.
- Die übrigen 16 Workflows desselben Heads – darunter Media Studios, Arztbuch-Tresor, Experience System, Shared Control, Router AI, Jarvis, Worker, Avatar, Storage, Budget, Wallpapers, Welcome, A–Z und Update Center – sind ebenfalls erfolgreich.
- **Physischer Hörtest bleibt offen:** Die Cloud-CI belegt NVDA-Sprachereignisse und Speech-Viewer-Text, nicht die tatsächliche Hörbarkeit am persönlichen Windows-Gerät. Der lokale 880-Hz-Testton und acht bestätigte Geräteansagen stehen weiterhin aus.
- **Produktabnahme bleibt getrennt:** Die CI-Runde ist kein vollständiger App-Release. Offene individuelle App-Release-Gates bleiben offen; Anatomie-Checks sind keine klinische Validierung.
- **Freigabe:** kein Merge, kein PR-Branch-Deploy. `main` blieb auf `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`; GitHub Pages unverändert.
---

### PR #289 – Datenschutzsicherer NVDA-Nachweis und vollständige CI auf Head 3c8a108b (19.12.2026)

**Exakter PR-Head:** `3c8a108b4745457f47c179b5d972541c84670071` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) Open · Draft · ungemergt.  
**Produkt-/Code-Evidenz-Head:** `dae294a8e38be0e9312ed41247a807ce6c5b6515`. Der Head `3c8a108b` ändert nur Test-/Dokumentationsverhalten, nicht die Produktoberfläche.

- **Vollständige CI:** 19/19 GitHub-Actions-Workflows erfolgreich; 0 fehlgeschlagen, 0 aktiv.
- **NVDA – [Run 50474765861](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765861):** 29/29 echte Sprachansagen über acht Apps im sichtbaren Speech Viewer bestätigt; 30/30 Gesamtprüfungen. Das Einstellungen-Profilfeld wird vor dem Fokus mit `NVDA Testprofil` befüllt und löst keine Ausgabe des persönlichen Standardwerts aus.
- **NVDA-Artefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765861/artifacts/17304926168), ID `17304926168`, 15.058 Bytes, SHA-256 `0f2e2b68d1ec6e4a2edbe2583b61ddf86667354e50e6770337eedf59770cc3f0`.
- **Dynamische Accessibility:** 45/45 Formular-, Tastatur- und Mobilprüfungen; synthetisches Profil-Autofill 5/5. Keine ungefangenen JavaScript-Fehler im geprüften Ablauf.
- **App Inventory – [Run 50474765833](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765833):** 80/80 Workflow-Schritte, 320 PASS-markierte Logzeilen, 1.009/1.009 Dateien und bytegenau stimmende Kataloggrößen. Read-only-Smokes der veröffentlichten Main-Seite: Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6.
- **Colorful Anatomy – [Run 50474765866](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765866):** 34/34 Browserchecks und 179/179 lokale GLB-Teile im sichtbaren WebGL-Skelett. Vier Becken-GLBs bleiben in einer getrennten Quellgruppe; manipulierte Beobachtungsimporte werden abgewiesen. Keine medizinische oder klinische Fachfreigabe.
- **Experience System – [Run 50474765862](https://github.com/haldoaios-Official/HalDo/actions/runs/50474765862):** 40/40 Hauptprüfungen, 45/45 dynamische Accessibilitychecks, 3/3 Shell-Accessibilitychecks und 5/5 native Autofillchecks.
- **Dokumentation:** Der NVDA-Prüfbericht wurde auf Run 50474765861 und das neue Artefakt umgestellt. Die zuvor mit der Freigaberegel zusammengelaufene Überschrift wurde getrennt. Die Größen beider geänderter Markdown-Dateien wurden im Projektkatalog bytegenau aktualisiert.

**Produktabnahme:** 0 Apps vollständig akzeptiert, 10 teilweise browsergeprüft, 86 mit offenen individuellen Abnahmepunkten; alle neun individuellen Release-Gates bleiben offen. Der physische 880-Hz-/700-ms-Hörtest und acht positive Bestätigungen über die lokalen Lautsprecher/Kopfhörer stehen weiterhin aus.

**Freigabe:** kein Merge, kein PR-Branch-Deploy. `main` blieb auf `f1b9e4c587e439e84b0830f22794b9ec5e5abd20`; GitHub Pages unverändert.
---

### PR #289 – NVDA Reader timeout korrigiert, 29/29 Ansagen; Media-Zwischenrelease auf main (19.12.2026)

**Exakter PR-Head:** `b5a0b38d5da74f3e5665d89e1951e8e2f3048acd` · [PR #289](https://github.com/haldoaios-Official/HalDo/pull/289) Open · Draft · ungemergt.  
**Produkt-/Code-Evidenz-Head:** `dae294a8e38be0e9312ed41247a807ce6c5b6515`. `b5a0b38d` enthält nur Reader-/Testkorrekturen und Nachweisdokumentation.

- **Vollständige PR-CI:** 19/19 GitHub-Actions-Workflows erfolgreich; 0 fehlgeschlagen, 0 aktiv.
- **NVDA – [Run 50477202980](https://github.com/haldoaios-Official/HalDo/actions/runs/50477202980):** 29/29 tatsächliche Sprachansagen über acht Apps im sichtbaren Speech Viewer bestätigt; 30/30 Gesamtprüfungen. Die dynamische Accessibility-Suite bestand 45/45. Das Einstellungen-Profilfeld spricht ausschließlich den synthetischen Testwert `NVDA Testprofil`.
- **NVDA-Artefakt:** [haldo-nvda-screenreader-speech](https://github.com/haldoaios-Official/HalDo/actions/runs/50477202980/artifacts/17305906598), ID `17305906598`, 15.126 Bytes, SHA-256 `0de8b5d66c0f7d6cbb092d60aee63c6422f956f208ca515a3c475e4eb1f4be4b`.
- **Reader-Fehlerursache und Fix:** Der Lauf auf `5f3c848d` scheiterte beim Emoji-Pro-Max-Passphrase-Feld an einem sporadischen `powershell.exe ETIMEDOUT`, weil die UIA-Desktop-Suche nach schon gefundener nativer Speech-Viewer-Fensterinstanz bei vorübergehend leerem RichEdit-Text wiederholt wurde. `b5a0b38d` begrenzt den UIA-Fallback auf die native Fenstererkennung, wenn diese das Fenster nicht findet; nach erfolgreicher Erkennung wird das RichEdit-Transkript nativ erneut gelesen. Der anschließende Lauf bestätigte alle 29 Ansagen.
- **Inventory/Anatomie/Experience auf `b5a0b38d`:** Inventory 80/80 Schritte, 320 PASS, 1.009 Branch-Dateien; Anatomie 34/34, 77 zusätzliche PASS und 179/179 GLB-Teile; Experience 40/40, 45/45 dynamische Accessibility, 3/3 Shell-Accessibility und 5/5 Autofill.

### Separater Main-Zwischenrelease PR #293

- [PR #293](https://github.com/haldoaios-Official/HalDo/pull/293) wurde nach 4/4 erfolgreichen PR-Checks per Squash gemergt; Merge-Commit / neuer `main`-Head: `4522bf73cfea33ce69092a8c99cecef511d6310b`.
- Scope: sechs Dateien für Musikstudio Song Studio, Video Studio, zugehörige Browser-/ZIP-Tests und bytegenau aktualisierten Projektkatalog. Keine `index.html`-, Chat-Pro- oder Emoji-Pro-Max-Änderungen.
- **Media Studios:** PR [Run 50477669007](https://github.com/haldoaios-Official/HalDo/actions/runs/50477669007), 23/23 Job-Schritte und 61 PASS-markierte Logzeilen. Geprüft: lokaler Text-zu-Instrumental-Entwurf, textabhängige Melodie, PCM-WAV-/MIDI-Export, Audio-IndexedDB, ZIP-Export/Restore, Video-WebM-Export und Abbruch ohne Teil-Download.
- **Shared Control:** [Run 50477669000](https://github.com/haldoaios-Official/HalDo/actions/runs/50477669000), 10/10 erfolgreich. **Worker-Vertrag:** [Run 50477668989](https://github.com/haldoaios-Official/HalDo/actions/runs/50477668989), 9/9 erfolgreich. **App Inventory PR-Check:** [Run 50477669012](https://github.com/haldoaios-Official/HalDo/actions/runs/50477669012), 78 Job-Schritte erfolgreich; 1.004 Dateien im main-basierten Katalog, alle bytegenau.
- **GitHub Pages:** [Deployment Run 50478431660](https://github.com/haldoaios-Official/HalDo/actions/runs/50478431660) – Build 7/7, Statusbericht 3/3 und Deploy 3/3 erfolgreich; Pages meldete `Reported success` für `https://haldoaios-official.github.io/HalDo/`.
- **Main Push-Prüfungen:** Media Studios [Run 50478432587] 23/23 erfolgreich; Shared Control [Run 50478432614] 10/10 erfolgreich. Die breite Main-Inventur läuft nach dem Push unabhängig weiter.

**Produkt-/Release-Grenzen:** KI-Lyrics-/Audio-Aktionen bleiben ohne produktiven Provider gesperrt. Die lokale Skizze ist keine KI-Singstimme. Video-Projektdateien enthalten keine Quelldateien; diese müssen erneut importiert werden. Das Gesamtsystem bleibt bei 0 vollständig akzeptierten Apps, 10 teilweise geprüften Apps und 86 Apps mit offenen Abnahmepunkten; alle neun individuellen Release-Gates bleiben offen.

**Physischer Hörtest:** Der lokale 880-Hz-/700-ms-Testton und acht positive Bestätigungen über echte Lautsprecher/Kopfhörer stehen weiterhin aus.

**Freigabe:** PR #289 bleibt Open · Draft · ungemergt. PR #293 ist separat auf `main` gemergt; GitHub Pages wurde auf `4522bf73` erfolgreich aktualisiert.

## 2026-12-17 – API & Provider Center und Multi-User-Plattform

### Tatsächlich vorgenommene Änderungen im Arbeitsbranch
- HalDo.ApiKeys in index.html zeigt einen Provider-/Capability-Katalog statt unverschlüsselter Eingabefelder und Klartext-Export.
- Der Dialog meldet klar, dass Login, serverseitige Session und Provider-Vault noch fehlen. Er zeigt Backendstatus aus dem bestehenden same-origin Clientvertrag, behauptet aber keine Verbindung.
- Bereits vorhandene Legacy-Key-Einträge werden nur dem Providernamen nach angezeigt. Die geheimen Werte werden nicht offengelegt; lokales Entfernen erfordert eine Bestätigung und erklärt ausdrücklich, dass Anbieter-Schlüssel separat widerrufen werden müssen.
- scripts/test-native-media-studios-main-shell.mjs prüft das Fehlen von Provider-Eingaben/Save-/Export, das fail-closed Backend, Legacy-Key-Hinweis und bestätigte Löschung.
- Der ausführliche Plattformvertrag wurde in docs/HALDO_MULTI_USER_API_PLATFORM_MASTERPLAN.md angelegt.

### Noch nicht umgesetzt
- Kein produktiver Login, Registrierung, Session-/CSRF-Aussteller, MFA, Recovery oder Tenant-Isolation.
- Kein serverseitiger BYOK- oder Betreiber-Secret-Vault, kein internes API-Token-Issuing, Usage/Billing und keine private Medien-Cloud.
- Kein Produktionsdeploy. Der Arbeitsbranch muss alle Browser-/Inventar-/Worker-CI-Prüfungen bestehen und als Draft geprüft bleiben.

### D1-Identity-/Provider-Schema – 17.12.2026
- Neue Migration `migrations/0001_identity_sessions.sql` erstellt: Accounts, Passwort-Hash-Metadaten, Passkeys/Challenges, Sessions, Tenants/Memberships, Consents, verschlüsselte BYOK-Verbindungen, Operator-Secret-Referenzen, gehashte HalDo-API-Tokens, private Medienmetadaten, Usage und Audit.
- `scripts/test-identity-schema.py` ergänzt; prüft SQLite/D1-kompatible Tabellen und Constraints im In-Memory-DB-Modus.
- Worker-Workflow führt den Schema-Test aus und kontrolliert weiterhin, dass Migration und Testdatei niemals als öffentliche Static Assets ausgeliefert werden.
- **Nicht produktiv:** Keine D1-Bindung/ID, kein Migration-Apply, keine Registrierung/Login-/Session-/CSRF-Endpunkte, kein Provider-Vault und kein R2-Bucket. Worker bleibt fail-closed.

### Private Identity-/Voice-Profile – 17.12.2026
- D1-Schema um `identity_profiles` und `voice_profiles` erweitert. Profilvarianten umfassen persönliches menschliches Porträt, 2D-/3D-Avatar, Android, Cyborg, Roboter, Hologramm und Golden Angel.
- Voice-Modi werden getrennt als Sprache, Gesang, Dubbing und Live-Assistent gespeichert; Provider-Voice-Referenz ist nur eine opake ID, kein Schlüssel.
- Composite Fremdschlüssel binden Original-/Render-Medien, Audio-Proben, Einwilligungen und Provider-Verbindungen an denselben User/Tenant. Tests weisen Cross-Owner-Zugriffe und doppelte Default-Profile zurück.
- SQLite-/D1-Schematest auf 15 Tabellen und zehn Assertion-Gruppen erweitert. Die Migration bleibt unverändert unapplied; keine Auth-, Upload-, R2- oder Voice-Training-Laufzeit ist vorhanden.

### D1-Schema-Härtung – Tenant-Owner und Consent-Lifecycle (17.12.2026)
- Die Migration erzeugt beim Tenant-Insert automatisch die aktive Owner-Mitgliedschaft; Owner-Transfer/Herabstufung/Löschen ist bis zu einem späteren geprüften Transferworkflow gesperrt.
- Tenant-scoped Einwilligungen sind zusätzlich an die tatsächliche Mitgliedschaft gebunden.
- Identity-/Voice-Profilanlage und Sharing verlangen getrennte, zweckgebundene Einwilligungen. Widerruf setzt geteilte Profile auf privat zurück bzw. deaktiviert Profile bei Widerruf der Quell-Einwilligung.
- Session-Erstellung ist auf aktive Konten begrenzt; ein Kontosuspend widerruft aktive Sessions.
- Provider-Status `verified` braucht einen dokumentierten letzten Testzeitpunkt.
- `scripts/test-identity-schema.py` deckt diese Negativ-/Widerrufsregeln ab. Die SQLite-Vertragsprüfung läuft über den Cloudflare-Worker-Workflow. Die Migration bleibt nicht angewendet; der Worker bleibt ohne D1-Bindung, Login, Session- und Providerlaufzeit fail-closed.

### Datenformate und Medienintegrität – Schema-Nachtrag
- JSON-Felder für Scopes, Allowlist, Modelle, Locale-Codes, Consent-Kategorien und Passkey-Transporte werden auf Array-Form geprüft; Profil-/Audit-Metadaten auf Objekt-Form.
- Medien-Hashwerte müssen 64 Zeichen gültiges kleingeschriebenes Hex sein; Challenge-Zielhashes sind null oder 32 Byte.
- scripts/test-identity-schema.py prüft nun negative Einfügungen für fehlerhafte JSON-Formate und Hashlängen/-zeichen.
- D1-Unterstützung für SQLite-JSON-Erweiterung wurde gegen die offizielle D1-SQL-API geprüft. Die Migration bleibt unapplied, bis eine echte Datenbank-ID/Berechtigung, Backup- und Review-Freigabe existieren.

### Membership-UPDATE-Grenze
- Tenant/User-Reassignment bestehender Mitgliedschaften wird bis zu einem späteren geprüften Einladungsworkflow blockiert.
- Ein gesperrter Nutzer kann eine Membership nicht durch UPDATE wieder auf active setzen.
- Negativtests decken Reassignment und Reaktivierung nach Kontosperre ab.

### Irreversible Auth-/Consent-/Medienzustände
- Auth-Challenges sind unveränderlich und nach dem ersten Verbrauch nicht erneut konsumierbar.
- Passkey-, Session-, Consent-, Provider- und HalDo-API-Token-Identität können nicht auf andere Besitzer/Zwecke umgeschrieben werden.
- Widerruf und private Medienlöschung können nicht durch Zurücksetzen des Zeitstempels aufgehoben werden.
- Identity-/Voice-Profile behalten Besitzer, Tenant und Quellmedien; Profilwiderruf bleibt final.
- Tests prüfen die Versuche, Consent-Zwecke umzuschreiben, Provider-/Profilbesitzer zu ändern und widerrufene Zugänge wieder zu aktivieren.

### Lokaler Wrangler-D1-Migrationstest
- Der Worker-CI-Workflow führt nach dem Python-Schema-Vertragstest die Migration mit Wrangler gegen eine lokale, kurzlebige D1-Testdatenbank aus.
- Danach prüft er die Foreign-Key-Integrität. Es gibt keinen Remote-D1-Befehl, keine echte Datenbank-ID und keinen Deployment-Schritt.
- .gitattributes erzwingt LF für SQL-Migrationen, damit lokale Windows-Checkouts keinen CRLF-Migrationsfehler verursachen.

### Provider-Consent und Widerruf – 17.12.2026
- Jede Provider-Verbindung referenziert jetzt eine Einwilligung desselben Besitzers/Tenants mit exakt passendem Provider, Capability und Zweck `provider-connection`.
- Neue Verbindungen ohne passende Einwilligung oder mit einem Consent für einen anderen Provider/eine andere Fähigkeit werden vom Datenbankschema abgewiesen.
- Bei Einwilligungs-Widerruf wird die verknüpfte Provider-Verbindung mit Zeitstempel irreversibel als `revoked` markiert. Ein Reaktivieren ist gesperrt; erneute Nutzung braucht einen neuen Consent und einen neuen Connector.
- BYOK- und Betreiber-Secret-Testfixtures enthalten jeweils gültige, explizite Provider-Consents. Negativtests prüfen falsche Consents, fehlende Verschlüsselungsfelder und Widerruf.
- Statusgrenze bleibt unverändert: nur Schema-/SQLite-/lokale D1-Migrationsprüfung; keine produktive Auth-, Consent-UI-, D1- oder Providerlaufzeit.

### E-Mail-Verifizierung vor Aktivierung – 17.12.2026
- Die Users-Tabelle erlaubt `account_status='active'` nur mit einem gesetzten `email_verified_at_ms`.
- Neue Negativtests decken direkte Anlage und Statusänderung eines unbestätigten Kontos auf `active` ab.
- Die E-Mail-Challenge-/Versand-/Rate-Limit-/Recovery-Laufzeit bleibt offen und gehört in den späteren Worker-Auth-Service.

### Aktualisierte Identity-Schema-Nachweise – 17.12.2026
- Provider-Verbindungen sind an eine passende Consent-ID derselben User-/Tenant-/Provider-/Capability-Kombination gebunden.
- Ein falscher Consent oder fehlende BYOK-Verschlüsselungsfelder werden abgelehnt; Consent-Widerruf markiert Provider-Connectors irreversibel als `revoked`.
- Der Schema-Test enthält nun zusätzlich Fälle für E-Mail-Verifizierung, Provider-Consent und Verbindungswiderruf.
- Statusgrenze: noch keine produktive Auth-/Consent-/Provider-API, keine D1-Bindung und kein Deployment.

### Isolierter Main-Port – NVDA Speech Viewer Timeout-Schutz – 20.12.2026
- Aus PR #288 wurde ausschließlich die Windows-Speech-Viewer-Reader-Härtung auf einem neuen Branch direkt von `main` (`0c09c34da724648caa12f4c41b8054b560317388`) übernommen: `scripts/read-nvda-speech-viewer.ps1` und `scripts/test-nvda-screenreader.mjs`.
- Der Reader ersetzt vier blockierende Cross-Process-`SendMessage`-Aufrufe durch `SendMessageTimeoutW`, `SMTO_ABORTIFHUNG | SMTO_ERRORONEXIT` und 1.500-ms-Obergrenze. Ein Timeout ist ein Diagnosefehler, kein erfolgreich gelesener Speech-Viewer-Text.
- Der NVDA-Test erzwingt diese Grenzen statisch und verlangt 31 Gesamtprüfungen: 29 echte Sprachansagen, eine Reader-Sicherheitsprüfung und einen JavaScript-Fehlercheck. Auf dem Quellcode-Head `4a89e8ddeeda002fb852aef41f372486fcfec9a3` bestand der vollständige PR-CI-Lauf 19/19; der NVDA-Job bestätigte 29/29 Ansagen und 31/31 Gesamtprüfungen.
- Die Änderung wird bewusst isoliert gegen `main` geprüft; es werden keine der 160 PR-#288-Commits, App-Funktionen, Registry-Änderungen oder UI-Änderungen mitportiert. Der Projektkatalog wurde für die geänderten Dateigrößen synchronisiert.
- Dieser Branch benötigt einen eigenen vollständigen CI-Lauf gegen `main`, bevor ein Merge in Frage kommt. Das CI belegt die NVDA-Sprachausgabe, ersetzt aber nicht die manuelle Bestätigung des physischen Lautsprecher-/Kopfhörer-Hörtests. Keine App-Freigabe oder Produktabnahme wird dadurch automatisch erteilt.

### Shell-Identität und direkter App-Start – 22.12.2026
- Auf dem aktuellen Main-Stand `b5b7be3ba4706b57951f4cde3d8a71c906f5687b` wird das Original-Logo `logo.png` im Loader, Menüschalter und Welcome separat vom persönlichen Porträt angezeigt; der vollständige Produktname wird in der OS-Leiste verwendet.
- Nicht implementierte Registry-Einträge öffnen kein generisches Begrüßungs-/Ersatzfenster mehr. Das OS-Welcome bleibt ein Startup-Erlebnis; Anatomie startet direkt den bestehenden 3D-Einstieg.
- Die gemeinsamen App-Fenster begrenzen angeforderte Maße auf den Viewport; das persönliche Porträt wird als ein einziges sichtbares Element mit 44 px (mobil 36 px) gerendert, ohne doppeltes CSS-Pseudo-Porträt.
- Der Anatomie-3D-Viewer behält nach `H.Win.open` den etablierten 100-ms-Aufschub vor dem WebGL-Mount bei, damit die gemeinsame Fensterfläche ihren ersten Layout-Durchlauf abgeschlossen hat; der App-Start bleibt direkt und öffnet kein zweites Fullscreen-Welcome.
- Browserverträge für Experience, Welcome und Anatomie werden entsprechend verschärft. Diese Änderungen bleiben bis zu einem grünen CI-Lauf auf dem neuen Head und der Produktprüfung ein Draft; keine allgemeine App-Freigabe wird behauptet.

- Der aktive gemeinsame `.win-pro`-Fenstermanager (nicht nur die ältere, später überschriebene Definition) begrenzt jetzt Maße und Position auf den Viewport; Desktop- und 390 × 844‑px-Browserprüfungen decken übergroße Anfragen ab.


### Pädiatrische Quellenkennzeichnung – 22.12.2026
- Der sichtbare Anatomy-Lernzugriff für Neugeborene, Säuglinge, Kleinkinder und Kinder bleibt offen. Der vollständige Cross-Profile-Audit belegt für 178/178 Baby-Verzeichnisdateien gleiche lokale POSITION- und Dreiecksflächen-Signaturen wie die gleichnamigen adult_male-Assets; 178/178 Welt-Geometrien unterscheiden sich nach gespeicherten glTF-Node-Transformationen. Das ist kein Alters- oder Präparatnachweis.
- Coverage-Karte und Neugeborenen-Lernkarte nennen den Befund ausdrücklich. Alle Einträge bleiben `not_age_verified`; es werden keine ungeprüften GLBs geladen. Chromium prüft die Provenienz-Anzeige und dass alle vier Lernzugänge den geladenen Layer-Bestand unverändert lassen.
- Keine pädiatrische Modellfreigabe, medizinische Validierung oder Änderung an vorhandenen 3D-Geometriedaten.


### Live-Pages-Anatomie-Smoke an Startup-only-Welcome angeglichen – 22.12.2026
- Der erste Main-Push nach PR #306 hat gezeigt, dass `scripts/test-anatomy-pages.mjs` noch ein zweites App-Welcome erwartete, obwohl der freigegebene Anatomie-Startpfad seit PR #306 direkt den Viewer öffnet. Der Live-Pages-Smoke erhält jetzt die Startup-Welcome-Behandlung nur einmal und prüft nach Klick auf den Anatomie-Pin den direkten Viewer-Start ohne erneutes Overlay.
- Dies behebt eine veraltete Testannahme; der fehlgeschlagene Run hatte die benötigten Anatomie-/Arztbuch-JS- und GLB-Katalogdateien bereits mit HTTP 200 geladen. Ein neuer Main-Workflow muss den korrigierten Smoke auf der veröffentlichten Seite erneut bestätigen.


### Anatomie Source-Space: isolierte PNG-/JSON-Evidenz – 22.12.2026
- Die echte Haupt-Shell-Anatomie-Browserregression speichert nach dem isolierten Becken-Quellraumtest jetzt einen PNG-Screenshot der sichtbaren 3D-Arbeitsfläche sowie eine JSON-Datei mit Quellstatus, Modus, Part-Anzahl, Kameraansicht, Registrierungs-/Freigabestatus, Node-Transformationen und den HTTP-Statuswerten der vier gepinnten GLB-Assets.
- Der Test prüft die PNG-Signatur und verlangt eine nichtleere JSON-Datei. Der Workflow lädt beide Dateien nur hoch, wenn der gesamte Browserjob erfolgreich ist; fehlende Artefakte sind dann ein Fehler. Fehlgeschlagene Läufe erzeugen keinen irreführenden Erfolgsnachweis.
- Die Evidenz beschreibt Geometrie-/Quellraumzustand und ist ausdrücklich keine anatomische, pädiatrische, medizinische oder klinische Fachfreigabe.


### Account-/Tenant-Worker-Grundlage – 22.12.2026
- Zwei fail-closed Worker-Bausteine wurden isoliert auf dem aktuellen Main-Stand ergänzt: read-only Tenant-Kontext und Session-gebundener Logout mit gehashtem Session-Cookie und gespeichertem CSRF-Hash.
- Tenant-Offboarding liegt bewusst als neue additive Migration `0002_tenant_membership_offboarding.sql`; die bestehende Migration `0001_identity_sessions.sql` bleibt unverändert.
- SQLite-/Wrangler-D1-Tests laden alle Migrationen in Dateireihenfolge und prüfen `suspended`, `revoked`, `invited`, Token-/Consent-Widerruf pro Tenant sowie die Unberührtheit anderer Tenants und accountweiter Sessions.
- `wrangler.jsonc` erhält keine D1-Bindung. Keine Login-/Registrierungs-/Session-Ausstellung, kein CSRF-Bootstrap, keine Logout-UI, keine Remote-Migration oder produktive Tenant-Freigabe wird behauptet.


### Provider Center – Legacy-Key-Sicherheitsregression – 22.12.2026
- Eine eigenständige Playwright-Suite wird auf dem aktuellen Main in `scripts/test-provider-center-browser.mjs` ergänzt und in `validate-jarvis-provider.yml` ausgeführt.
- Geprüft werden ausschließlich synthetische Testwerte: leerer Zustand, Provider-Namen ohne Secret-Ausgabe, keine Eingabe-/Exportflächen, keine Provider-/API-Netzaufrufe, Abbruch/Bestätigung der lokalen Bereinigung, beschädigtes JSON, verweigerter localStorage-Lesezugriff und `QuotaExceededError` ohne Verlust des alten Werts.
- Die Bereinigung betrifft nur die lokale Browserkopie; echte Provider-Schlüssel werden beim Anbieter nicht widerrufen. Kein Provider wird kontaktiert. Kein Runtime-Code und keine produktiven Secrets werden geändert.


### Live Registry-Startaudit – Desktop und Mobil – 22.12.2026
- Eine eigenständige Chromium-Suite `scripts/test-registry-runtime-launch-browser.mjs` prüft den echten AppBrowser-/Launcher-Pfad für jede eindeutige Registry-App-ID auf 1440×1000 und 390×844.
- Der Test misst, ob der sichtbare Registry-Kachel-Klick den zentralen `HalDo.Launch`-Handler erreicht und ein sichtbares App-Fenster öffnet oder ausdrücklich den Status „noch keine eigenständige Implementierung“ meldet.
- Erfasst werden Launch-Ausnahmen, stille/fehlgeschlagene Starts, fehlende Fenster, doppelte generische Begrüßungsfenster und erneut geöffnete globale Welcome-Overlays. Der JSON-Bericht wird als GitHub-Actions-Artefakt hochgeladen.
- Das ist ein Registry-/Startpfad-Audit, kein Nachweis vollständiger App-Funktionen. Ausdrücklich als nicht implementiert gemeldete Apps bleiben separat sichtbar und gelten nicht als fertig abgenommen.


### Registry-Launch-Audit – Race-Condition und Laufzeitbegrenzung des Test-Harness – 22.12.2026
- Der erste PR-#314-Browserlauf las 100 eindeutige Registry-IDs aus. Der Audit startete pro Viewport nur 79/80 Apps; 20 IDs wurden wegen einer globalen Suche über eine alte Registry-Oberfläche nicht verifiziert. Null Launch-Ausnahmen und null Browser-Seitenfehler wurden im ersten Lauf protokolliert.
- Die erste Race-Korrektur wartete vor jedem App-Start auf das globale Entfernen sämtlicher Fenster und öffnete die Registry erneut. Das war zwar eindeutig, erzeugte aber 200 vollständige Window-Close-/Registry-Open-Zyklen und konnte den 30-Minuten-Workflow-Zeitrahmen ausschöpfen.
- Der Harness hält jetzt pro Viewport genau ein neu geöffnetes AppBrowser-Fenster offen. Für jede App werden ausschließlich die zusätzlich geöffneten Fenster markiert, ausgewertet und geschlossen; Such- und Tile-Lookups bleiben auf genau dieses Registry-Fenster begrenzt. Am Ende des Viewports wird die Registry selbst geschlossen.
- Der Test bleibt vollständig read-only gegenüber Produktivcode. Der Generic-Welcome-Indikator bleibt auf die eindeutige HalDo-Standard-Fallback-Kennung begrenzt; App-eigene Willkommenstexte sind kein OS-Platzhalter.
- Der neue vollständige Desktop-/Mobile-Lauf muss weiterhin alle 100 IDs explizit als geöffnet oder als ausdrücklich nicht implementiert klassifizieren.


### Registry-Launch-Audit – Syntaxkorrektur nach Ein-Fenster-Optimierung – 22.12.2026
- Der CI-Lauf auf dem vorherigen Audit-Head hat den neuen Registry-Harness vor dem Browserstart korrekt durch `node --check` gestoppt: Beim Umbau auf ein einziges Registry-Fenster pro Viewport fehlte `try{` unmittelbar vor dem App-spezifischen Tile-/Launch-Block, obwohl dessen bestehender `catch` erhalten blieb.
- Der fehlende `try`-Block ist jetzt ergänzt. Der nächste Lauf muss zuerst den Syntaxschritt und anschließend den vollständigen Desktop-/Mobil-Audit erneut bestehen.
- Keine App-Runtime-Datei, kein Launcher und keine Registry-Zuordnung geändert; ausschließlich Testcode, Worklog und bytegenauer Project-Catalog.


### Registry-Launch-Audit – Registry-Fenster ohne interne ID-Annahme – 22.12.2026
- Der CI-Browserlauf auf Head `aff37e7` bestand den Syntaxcheck, öffnete aber kein im Test erwartetes Element mit dem CSS-ID-Präfix `registry-*` innerhalb von neun Sekunden. Der Bericht zeigte deshalb noch keine geprüften Apps.
- Der Launcher erzeugt das Registry-Mount-Element innerhalb des normalen gemeinsamen HalDo-Fensters. Der Harness verwendet jetzt das neu geöffnete sichtbare Fenster des Fenstermanagers als stabile Grenze und sucht darin nach dem tatsächlichen Suchfeld. Er hängt nicht mehr von einem internen ID-Präfix ab.
- Die Messung bleibt ein echter sichtbarer Tile-Klick durch den zentralen Launcher; Produktivcode und Registry-Daten bleiben unverändert.


### Registry-Launch-Audit – Diagnosefenster nach fehlendem Registry-Suchfeld – 22.12.2026
- Auf dem letzten CI-Head hat auch die Fenster-Scope-Korrektur noch kein `data-registry-search`-Feld gefunden; der Bericht blieb vor dem ersten App-Klick leer.
- Der Test protokolliert jetzt unmittelbar nach `H.AppBrowser.open()` den Rückgabewert, die geöffneten Fenster samt IDs/Klassen und sichtbaren Texten, die Zahl der Suchfelder und Launch-Kacheln sowie die konkrete Open-Funktion.
- Die Diagnose dient zur Trennung von fehlendem Fensterstart, nicht ausgeführtem Mount-Timer und einem reinen Selektorproblem. Produktivcode bleibt unangetastet.


### Registry-Launch-Audit – Umstellung auf den kanonischen AppStore – 22.12.2026
- Die Diagnose zeigte: HalDo.AppBrowser.open() ist in aktuellem Main absichtlich auf H.AppStore.open() und damit auf den A–Z-Produktkatalog im System Center umgeleitet. Der Harness öffnete also korrekt das System Center, suchte danach aber fälschlich das alte data-registry-search-Feld.
- Der Test verwendet jetzt den echten kanonischen AppStore: Er prüft zuerst die 135 Produktkarten (100 registriert, 35 benannt geplant), sucht jede Live-Registry-ID im sichtbaren A–Z-Katalog und klickt ausschließlich den tatsächlich aktivierten data-launch-Startknopf. Ein deaktivierter Startknopf wird mit dem sichtbaren AppStore-Status als ausdrücklich nicht startbar erfasst; fehlende Produktkarten oder Runtime-Abweichungen bleiben Fehler.
- Der bestehende zentrale Launcher wird weiterhin instrumentiert. Jede erfolgreich startbare Karte muss den echten H.Launch-Handler mit genau ihrer ID erreichen. Produktivcode bleibt unverändert.


### Zentrale App-Dispatcher-Routen aus vollständigem Registry-Audit ergänzt – 22.12.2026
- PR #314 (merged auf Main `f7fc3207175e9325b4fa0f88a5d2de506b52e09e`) hat im echten AppStore 100 eindeutige Registry-IDs geprüft. Desktop: 80/100 reale Fensterstarts und 20 ausdrücklich deaktivierte Startwege. Mobilgerät: ebenfalls 80/100. Über beide Ansichten: 160 echte Fensterstarts, 40 explizit deaktivierte Karten. Keine Launch-Ausnahmen, keine fehlenden Fenster nach Start, keine generischen Begrüßungsfenster, kein zweites globales Welcome und keine Browser-Seitenfehler.
- Fünf der 20 gesperrten Karten hatten laut AppStore den Status `Modul vorhanden · Startweg fehlt`: `workout` (Workout), `scientific` (Scientific), `router-ai-pro` (RouterAIPro), `car-kitt-ai-pro` (CarKITT) und `security-camera-ai-pro` (SecurityCameraAI). Die jeweiligen Modul-Skripte registrierten früher H.Launch-Wrapper; der zentrale finale Dispatcher in `index.html` ersetzt diese Wrapper und hatte die fünf Modul-Aliasse nicht in seiner `ROUTES`-Tabelle.
- Der zentrale Dispatcher führt diese fünf echten Modul-Open-Handler jetzt direkt über die kanonische `ROUTES`-Tabelle. Der Registry-Browservertrag verlangt, dass alle fünf IDs in Desktop und Mobilgerät tatsächlich ein Fenster öffnen und nicht mehr in `report.notImplemented` auftauchen.
- Die übrigen 15 IDs (`recipes`, `utilities`, `analyzer`, `datecalc`, `unitconv`, `worldclock`, `heatmap`, `device-info`, `science-lab`, `recipe-scaler`, `wlan-bt`, `videocall`, `language-voice`, `ai-voice-core`, `system-diagnostics`) bleiben ausdrücklich gesperrt: Für sie wurde im selben AppStore-Audit kein Modul mit eigenständigem Startweg nachgewiesen. Es wird kein generischer Platzhalter als App ausgegeben.
- Diese Änderung ist ein begrenzter Runtime-Fix an der zentralen Dispatch-Tabelle plus echte Browser-Assertions. Die vollständige Registry-Audit-Suite muss auf exakt diesem Head erneut 100 IDs und die fünf wiederhergestellten Routes bestehen.


### Workout-Route auf tatsächlich vorhandenen Modulalias korrigiert – 22.12.2026
- Der erste PR-#316-Chromiumlauf bestätigte vier wiederhergestellte Dispatch-Routen auf Desktop und Mobilgerät: `scientific`, `router-ai-pro`, `car-kitt-ai-pro` und `security-camera-ai-pro`.
- Nur `workout` blieb weiterhin ausdrücklich nicht implementiert. Die System-Center-Modulauflösung dokumentiert die Alias-Reihenfolge `Workout` → `Fitness`; die kanonische Runtime stellt den geöffneten Handler unter `HalDo.Fitness.open()` bereit. Der erste Route-Fix zeigte irrtümlich auf `HalDo.Workout`.
- Der zentrale Dispatcher ordnet `workout` jetzt dem tatsächlich registrierten `Fitness`-Modul zu. Die bestehende End-to-End-Assertion verlangt weiterhin ein sichtbares reales Fenster auf Desktop und Mobilgerät und verbietet die Einstufung als nicht implementiert.
- Keine neue App, kein Platzhalter und kein zusätzlicher Registry-Eintrag. Der neue PR-Head muss die vollständige Regression erneut bestehen.


### Drei bereits vorhandene Voice-/Diagnostik-Module – zentrale Startwege nachgewiesen – 22.12.2026
- Nach PR #316 (gemergt in Main `68dbc024a8c25dd27268a9a57b90c1c42cd95cab`) wurde der vollständige 100-ID-AppStore-Report noch einmal nach IDs mit echten `open()`-Handlern abgeglichen.
- Der Quellcode enthält bereits `HalDo.LanguageVoiceStudio.open()`, `HalDo.AIVoiceCore.open()` (Alias von `HalDo.VoiceCore`) und `HalDo.SystemDiagnostics.open()`. Die bisherigen drei lokalen `H.Launch`-Wrapper wurden nur benötigt, weil der finale zentrale Dispatcher diese IDs nicht kannte; zugleich fehlten die drei Aliase im System-Center-Modulkatalog, weshalb der AppStore die vorhandenen Module als nicht startbar einstufte.
- Diese drei Einträge sind jetzt sowohl in `HalDo/apps/system-center/haldo-system-center.js` als Modul-Kandidaten als auch in der zentralen `ROUTES`-Tabelle von `index.html` registriert. Die überflüssigen lokalen Launcher-Wrapper sind entfernt; Sprachbefehle und Modul-APIs bleiben erhalten.
- Der System-Center-Browservertrag prüft für alle drei IDs: Handler vorhanden, zentrale Route vorhanden, aktive AppStore-Schaltfläche und Status `Startweg + Modul gefunden`. Die vollständige Registry-Chromium-Regressionssuite verlangt zusätzlich einen realen Fensterstart auf Desktop und Mobilgerät.
- Der vorherige Registry-Bericht (PR #316) wies 85/100 reale Starts je Viewport aus. Die nächste Prüfung muss alle acht inzwischen reparierten Routen auf beiden Viewports real öffnen. Die übrigen Einträge bleiben nur dann deaktiviert, wenn weder eigenständiger Handler noch bestätigter AppStore-Startweg nachgewiesen ist; alte Runtime-Skripte oder Masterplan-Ideen werden nicht als Live-Module ausgegeben.


### Scientific Calc – barrierefeste Fensterbindung und vollständiger Wissenschaftsmodus – 22.12.2026
- PR #318 wurde nach PR #317 auf dem neuen `main`-Commit `26895cdb0b4e66faeb3f2cfed87c828f7747448f` neu aufgebaut, damit keine Dispatcher-Änderungen aus dem Voice-/Diagnostik-PR verloren gehen und der Branch nicht hinter `main` zurückbleibt.
- Die Calculator-Eingabe und zugehörigen Ergebnis-/History-/Pad-Elemente besitzen stabile `data-calc-*`-Selektoren. Die gemeinsame App-Fenster-/Barrierefreiheitsschicht darf die sichtbaren DOM-IDs normalisieren, ohne dass dadurch die initiale Rechnerbindung ausfällt.
- Das Wissenschafts-Tastenfeld erhält eine eigene `=`-Taste für die History; beide Rechner-Modi verwenden dieselbe SafeMath-Engine und jeweils fenstergebundene Handler.
- Chromium-Verträge prüfen Standard- und Wissenschaftsmodus, `sin(0)`, `√(81)`, `π`, Prozent, History, Code-Injection-Abweisung und die Isolation zweier gleichzeitig geöffneter Rechnerfenster.
- A–Z-Triage-Quellenlinien, Dokumentationsverweise, Projekt-Worklog und bytegenauer Projektkatalog werden mit dem aktuellen Main-Stand synchronisiert. Keine neue Registry-ID und keine zweite Rechner-App.


### Opt-in-Smoke-Test für echte lokale KI-Musikgenerierung – 27.12.2026

- `scripts/check-haldo-music-ai-generation.mjs` prüft zunächst nur die lokale Loopback-Bridge und den tatsächlich geladenen ACE-Step-DiT-Zustand. Ohne explizites `--confirm-generation` wird kein Songauftrag gesendet.
- Mit expliziter Bestätigung sendet das Werkzeug einen Instrumentalauftrag ohne Lyrics und ohne 5Hz-Sample-Modus. Standarddauer 30 Sekunden; die Providergrenze von 30 bis 600 Sekunden wird vor dem Auftrag validiert.
- Die Antwort muss als MP3 von ACE-Step 1.5 gekennzeichnet sein, die erwartete CORS-Origin enthalten, eine gültige Dauer und eine begrenzte Dateigröße haben sowie eine MP3-/ID3-Signatur besitzen. Erst dann wird sie lokal gespeichert. Vorhandene Dateien werden ohne `--overwrite` nicht ersetzt.
- FFmpeg muss die MP3 im temporären Verzeichnis vollständig decodieren; FFprobe prüft separat die tatsächliche Dauer. Fehlender Decoder, Decode-Fehler oder abweichende Dauer verhindern das Schreiben der endgültigen Ausgabedatei.
- `scripts/test-haldo-music-ai-generation.mjs` prüft 18 Szenarien gegen einen lokalen Mock-Bridge-Server: Readiness ohne Auftrag, echtes MP3-Decoding, fehlendes FFmpeg/FFprobe, beschädigter MPEG-Frame trotz formalem Header, Dauerabweichung, Dateischutz, Overwrite und fehlerhafte Providerantworten.
- Die Media-Studio-CI erzeugt mit FFmpeg eine gültige 30-Sekunden-MP3-Fixture, decodiert sie vollständig mit FFmpeg und prüft die Dauer mit FFprobe; zusätzlich werden fehlende Decoderwerkzeuge, beschädigte MPEG-Frames und abweichende Audiodauer als negative Fälle getestet. Sie startet weiterhin kein reales ACE-Step-Modell und kann keine echte Audioausgabe auf dem Zielgerät behaupten. Diese bleibt erst nach explizitem lokalem Lauf und manueller Hörprüfung nachgewiesen.


### Sicherer Remote-GPU-Start für HalDo Musik-KI – 27.12.2026

- Neuer Windows-Starter `start-haldo-music-ai-remote.ps1`: akzeptiert ausschließlich eine HTTPS-Origin ohne URL-Pfad, Query, Fragment oder eingebettete Zugangsdaten; verlangt für Remote-Provider einen serverseitigen API-Schlüssel.
- Der Schlüssel wird bei interaktiver Eingabe als SecureString verdeckt abgefragt, nur an den Bridge-Prozess übergeben und nicht in Dateien, Kommandozeilenargumente oder Browserantworten geschrieben. Der BSTR-Eingabepuffer wird danach freigegeben.
- Die Bridge bleibt ausschließlich an Loopback gebunden und verwendet den vorhandenen gemeinsamen ACE-Step-Provideradapter. Modellinferenz kann dadurch auf einem separat betriebenen GPU-Server laufen; der Windows-Client braucht keine lokalen Modellgewichte.
- `-ValidateOnly` ermöglicht eine nicht-interaktive Konfigurationsprüfung ohne Netzwerkzugriff, Bridge-Start oder Songauftrag. Windows-CI prüft gültige HTTPS-Origin, Ablehnung von HTTP und Pfad-URLs, fehlenden API-Key sowie Geheimnis-Ausgabe.
- Das Skript richtet keinen Cloud-Server ein, mietet keine GPU, speichert keine Zugangsdaten und löst keine Kosten aus. Remote-Server, TLS, API-Authentifizierung, Firewall, Datenschutz und Anbieterabrechnung bleiben explizit vom Betreiber zu verantworten.
- Dieser Remote-Start ergänzt den lokalen ACE-Step-Start; er ersetzt keine reale Modellbereitschaftsprüfung. Ein erfolgreicher Healthcheck und eine echte MP3 mit vollständiger FFmpeg-/FFprobe-Prüfung sowie manueller Hörabnahme sind weiterhin erforderlich.


### ACE-Step-Remote-GPU-Deployment konkretisiert – 27.12.2026

- Die offizielle ACE-Step-1.5-Docker-Compose-Datei wurde geprüft: NVIDIA-GPU-Zuweisung, persistente Checkpoint-/Hugging-Face-Caches, REST-Port 8001 und optionale Gradio-Oberfläche 7860 sind vorhanden.
- Die Remote-Bereitstellungsanleitung begrenzt beide Hostports auf `127.0.0.1` (Compose-Variablen `API_PORT` und `GRADIO_PORT`). Öffentlicher Zugriff erfolgt ausschließlich per gültigem HTTPS-Reverse-Proxy beziehungsweise Anbieter-Ingress; API-Port 8001 und Gradio 7860 dürfen nicht direkt öffentlich freigegeben werden.
- ACE-Step authentifiziert den REST-API-Zugriff über `ACESTEP_API_KEY` und den Bearer-Header. Der Schlüssel bleibt in der serverseitigen, nicht eingecheckten `.env`-/Secret-Konfiguration und wird anschließend verdeckt in den HalDo-Windows-Remote-Starter eingegeben.
- Für den ersten Instrumentaltest ist `ACESTEP_INIT_LLM=false` als DiT-only-Konfiguration dokumentiert. 5Hz-abhängige Sample-/Thinking-Funktionen bleiben deaktiviert; ein geladenes DiT-Modell wird weiterhin ausdrücklich über den HalDo-Healthcheck verlangt.
- Die offizielle Referenzdatei `docker-compose.yml`, der Dockerfile, `.env.example`, `api_server.py` und `acestep/api/http/auth.py` wurden am 27.12.2026 geprüft. Die Anleitung löst keine GPU-Miete, Bereitstellung oder Zahlung aus.


### RunPod-HTTPS-Proxy und GPU-Pilotpfad geprüft – 27.12.2026

- RunPod-Secret-Injektion wurde anhand der offiziellen Credentials-/Environment-Variables-Dokumentation präzisiert: Secret-Name mit `RUNPOD_SECRET_`-Präfix, Pod-Variable `ACESTEP_API_KEY={{ RUNPOD_SECRET_HALDO_ACESTEP_KEY }}`. Keine Secrets im Klartext in Git oder Image hinterlegen.


- Die RunPod-Dokumentation zum HTTP-Port-Proxy wurde geprüft: Ein Pod-Port wird über eine HTTPS-Origin der Form `https://<POD_ID>-<INTERNAL_PORT>.proxy.runpod.net` erreichbar; der Anbieter terminiert TLS automatisch.
- RunPod weist ausdrücklich darauf hin, dass diese Proxy-URLs öffentlich erreichbar sind und einzelne HTTP-Anfragen einem 100-Sekunden-Limit unterliegen. Eine geheime Pod-ID ist keine Zugriffskontrolle. Deshalb muss ACE-Step `ACESTEP_API_KEY` als Bearer-Token serverseitig erzwingen; ausschließlich Port 8001 wird exponiert, Gradio 7860 bleibt privat.
- Der HalDo-Providerpfad wurde im PR-Head nochmals im Quellcode geprüft: `POST /release_task` liefert eine Task-ID; `POST /query_result` fragt den Fortschritt ab; `GET /v1/audio` lädt erst nach abgeschlossenem Auftrag das Ergebnis. Damit blockiert HalDo den Proxy nicht mit einem minutenlangen einzelnen Generierungsaufruf. Die Eignung des konkreten RunPod-Proxy-Endpunkts ist dennoch erst durch einen echten Ende-zu-Ende-Test belegt.
- Die offizielle ACE-Step-Installationsdokumentation nennt mindestens 4 GB VRAM für DiT-only und ungefähr 10 GB für die Kernmodelle. Die RunPod-Preisseite listet am 27.12.2026 eine RTX A5000 mit 24 GB VRAM bei 0,27 USD je GPU-Stunde; Region/Verfügbarkeit können variieren, Storage wird getrennt berechnet.
- Die Bridge-README beschreibt den RunPod-Proxy als alternative Topologie zur eigenen Caddy-/Reverse-Proxy-Installation. Beim RunPod-Pfad muss ACE-Step intern an `0.0.0.0:8001` lauschen; die Loopback-Hostport-Bindung aus dem Caddy-Beispiel darf nicht übernommen werden.
- **Keine Kosten/Provisionierung:** Kein Konto, Pod, API-Secret oder Guthaben wurde erstellt; keine GPU wurde reserviert oder gestartet und keine Zahlung ausgelöst. Die Auswahl der Region, Datenschutz-/Löschbedingungen und die Freigabe einer konkreten Ausgabe bleiben vor Deployment offen.
- Der PR-Head vor dieser Dokumentationsänderung hatte 7/7 erfolgreiche Pflicht-Workflows. Nach der Änderung müssen die betroffenen Dokumentations-/Katalogprüfungen erneut auf dem neuen Commit laufen. Eine echte MP3 samt FFmpeg-/FFprobe-Prüfung und manueller Hörabnahme bleibt der eigentliche externe Meilenstein.



### Zielgeräteentscheidung: lokaler Laptop-Versuch vor GPU-Cloud – 27.12.2026

- Die nächste Ausführungspriorität ist ausdrücklich der vorhandene Windows-Laptop. RunPod/GPU-Cloud wird nicht gemietet oder eingerichtet, solange ein lokaler CPU-only-Test noch geprüft werden kann.
- Gemessene Gerätewerte im privaten Chat: 7,8 GB sichtbarer RAM, Intel Core i5-10210U, Intel UHD Graphics und 153 GB freier Speicher auf C:. Diese persönlichen Gerätedetails werden nicht als öffentliche Katalog-/Konfigurationsdaten gespeichert.
- ACE-Step dokumentiert CPU-only-Inferenz, aber deutlich geringere Geschwindigkeit und rät von CPU-Training ab. Das Windows-Portable-Paket nennt CUDA 12.8; die dokumentierte Intel-XPU-Erprobung nennt einen neueren Core Ultra 9 285H, daher ist keine Intel-XPU-Unterstützung für die ältere UHD-Grafik zugesichert.
- Die offizielle Installationsseite nennt Python 3.11–3.12 und ungefähr 10 GB für die Kernmodelle, aber keinen verlässlichen Mindestwert des System-RAMs für CPU-only. Daher zuerst freien RAM sowie Python-/uv-Voraussetzungen prüfen. Noch keine Modelle heruntergeladen und keine Installationsdateien geändert.
- Falls genug freier RAM vorhanden ist, wird der lokale Versuch auf CPU-only/Inference, DiT-only (`ACESTEP_INIT_LLM=false`), ein Auftrag, Batch 1 und zunächst 30 Sekunden Instrumental begrenzt. Sample-/Thinking-Modi mit 5Hz-LM bleiben in dieser Stufe aus.
- Ein erfolgreicher Healthcheck, eine echte MP3, vollständiger FFmpeg-Decode, FFprobe-Dauerprüfung und manuelle Hörabnahme sind weiterhin zwingend; keine Mock-CI wird als Live-Generierung ausgegeben.



### Remote-Bridge-Port vor Windows-Start validiert – 27.12.2026

- Der Remote-PowerShell-Starter validiert `HALDO_MUSIC_BRIDGE_PORT` jetzt vor der API-Key-Eingabe und vor dem Bridge-Start. Zulässig sind ausschließlich ganzzahlige Ports von 1024 bis 65535; ohne Angabe bleibt der Standard 8787.
- Ungültige Werte werden abgewiesen, statt durch die Node-Bridge still auf einen anderen Port begrenzt zu werden. Die Validierungsanzeige und der tatsächliche Listener verwenden damit denselben normalisierten Port.
- Windows-Regressionen decken den Standardport, einen benutzerdefinierten gültigen Port sowie `80`, `65536` und einen nichtnumerischen Wert ab. Die Prüfungen laufen im nicht-startenden `-ValidateOnly`-Modus und geben den Testschlüssel nicht aus.
- Kein Server wurde gestartet, keine Zugangsdaten gespeichert, kein Songauftrag gesendet und keine GPU-Miete ausgelöst.


### Windows-Remote-Launcher-Regression stabilisiert – 27.12.2026

- Die GitHub-Actions-Protokolle auf dem vorherigen PR-Head zeigten: Der erste nicht-interaktive PowerShell-Preflight war erfolgreich; der zweite unmittelbar gestartete Node-Prozess scheiterte mit `Die angegebene Node.js-Datei konnte nicht gestartet werden.`. Der Fehler lag vor der eigentlichen Port-Assertion.
- Die Reihenfolge wurde deshalb geändert: HTTPS-Origin und Bridge-Port werden zuerst validiert; bei `-ValidateOnly` wird das Vorhandensein des API-Schlüssels ebenfalls vor dem Node-Aufruf geprüft. Ein ungültiger Port oder fehlender Schlüssel startet keinen Node-Prozess und löst keine interaktive Geheimnisabfrage aus.
- Der positive Windows-Regressionsfall prüft jetzt einen benutzerdefinierten Port `9021` mit genau einem Node-Aufruf. Der Standardport `8787` wird separat gegen den Startervertrag geprüft. Negative Fälle umfassen `80`, `65536`, einen nichtnumerischen Wert, fehlenden Schlüssel, HTTP und eine URL mit Pfad.
- Die Änderung ist im bestehenden PR-Branch; `main` bleibt unberührt. Eine erfolgreiche CI-Abnahme des neuen Heads ist noch erforderlich.


### Pflicht-CI nach Stabilisierung des Windows-Remote-Starters – 27.12.2026

- Alle sieben Pflicht-Workflows auf dem exakten PR-Head `b2b390cd2e2f8fa9962ad58c3e6d9bbace319a1b` sind abgeschlossen und erfolgreich: Media Studios (`52157895260`), App Inventory/A–Z/Project Catalog (`52157895283`), Experience System (`52157895167`), Shared Control Contract (`52157895347`), Visual Assets (`52157895271`), Windows Music AI Startup (`52157895334`) und Cloudflare Worker Foundation (`52157895261`).
- Die nativen Windows- und Browserregressionen sowie der Registry-/A–Z-/Katalogvertrag sind damit für diesen PR-Head grün. Insbesondere ist der zuvor fehlerhafte Remote-Starter-Porttest auf demselben Head erfolgreich.
- PR #406 bleibt offen und nicht gemergt. Der geprüfte Basisstand von `main` ist weiterhin `cebd751614cb25f8a8bb6c75bd902b3062fac46c`; es wurde kein Merge vorgenommen.
- **Abgrenzung des Nachweises:** Die CI prüft die lokale Bridge mit Mock-Provider/Audio-Fixtures und den Windows-Starter. Sie belegt keine echte ACE-Step-Modellinferenz auf dem Nutzergerät und ersetzt weder eine reale MP3 aus dem geladenen Modell noch die manuelle Hörabnahme.
- Nächster Freigabeschritt bleibt ein ausdrücklich bestätigter Instrumentalauftrag gegen ein tatsächlich geladenes ACE-Step-1.5-DiT-Modell, danach vollständiger FFmpeg-Decode, FFprobe-Dauerabgleich und Hörprüfung. Keine GPU-Cloud wurde provisioniert und keine Zahlung ausgelöst.

### Lokaler Windows-Test: Bridge bereit, ACE-Step-Modell fehlt – 27.12.2026

- Die zusätzlich installierten ACE-Step-Python-Abhängigkeiten wurden erfolgreich installiert; pip check meldete keine defekten Anforderungen und import acestep.api_server war erfolgreich. Das bestätigt nur die Python-Importierbarkeit, nicht das Laden eines Musikmodells.
- Die installierte PyTorch-Version meldete 2.7.1+cpu, CUDA war nicht verfügbar und es wurden keine CUDA-Geräte erkannt. TorchAO 0.12.0 sowie ein kleiner CPU-INT8-Linearschicht-Test ließen sich ausführen; dieser isolierte Test ist ausdrücklich kein Nachweis für ACE-Step-Inferenz.
- In den geprüften Standardpfaden ACE-Step-1.5/checkpoints, %USERPROFILE%\.cache\ace-step\checkpoints und %USERPROFILE%\.cache\huggingface\hub wurden keine Modell-Checkpoints gefunden.
- Die HalDo-Bridge war bei laufendem separatem CMD-Fenster auf 127.0.0.1:8787 per TCP erreichbar. Der HalDo-Readiness-Check meldete die Bridge als erreichbar, aber ACE-Step/DiT als nicht bereit und ohne ausgewiesenes geladenes Modell. Port 127.0.0.1:8001 war geschlossen; damit lief kein ACE-Step-API-Server.
- Der freie Arbeitsspeicher lag bei der Prüfung bei 1,62 GB. Die offizielle ACE-Step-Datei acestep-v15-turbo/model.safetensors wird mit 4,79 GB angegeben. ACE-Step dokumentiert zwar CPU-Modus über ACESTEP_DEVICE=cpu und den PyTorch-LM-Backendpfad ACESTEP_LM_BACKEND=pt; die optionale 5Hz-LM-Initialisierung lässt sich mit ACESTEP_INIT_LLM=false deaktivieren. Diese Konfiguration löst jedoch nicht das Speicherproblem beim Laden des DiT-Modells.
- **Sicherheitsentscheidung:** Auf diesem Teststand wurde weder der ACE-Step-Modellserver gestartet noch ein Modell heruntergeladen oder eine Inferenz begonnen. Bei nur 1,62 GB freiem RAM und fehlenden Checkpoints wäre ein unvorbereiteter Modellstart kein belastbarer oder risikoarmer Test.
- Der zuvor dokumentierte mögliche lokale CPU-Versuch gilt damit nur noch als theoretische Option nach erneuter Ressourcenprüfung; für den aktuellen Gerätestand ist der vorbereitete Remote-GPU-Pfad der realistische nächste Weg.
- Remote bleibt eine reine Vorbereitung: Es existiert noch keine bestätigte HTTPS-Modell-Origin und kein gestarteter GPU-Server. Kein Anbieter wurde gebucht, keine GPU provisioniert, kein API-Schlüssel gespeichert und keine Kosten ausgelöst.
- Nächste Freigabestufe: Ein kompatibler ACE-Step-HTTPS-Endpunkt muss nachweislich DiT geladen haben und die Endpunkte /health sowie /v1/models korrekt beantworten. Erst danach wird der geheime API-Key verdeckt in den vorhandenen HalDo-Remote-Starter eingegeben und ein ausdrücklich bestätigter 30-Sekunden-Instrumentaltest durchgeführt. Eine echte MP3 braucht weiterhin vollständigen FFmpeg-Decode, FFprobe-Dauerabgleich und manuelle Hörprüfung.
- Quellenstand: [ACE-Step Environment Configuration](https://github.com/ACE-Music/ACE-Step-1.5/blob/main/.env.example); [offizieller Turbo-DiT-Checkpoint](https://huggingface.co/ACE-Music/Ace-Step1.5/blob/main/acestep-v15-turbo/model.safetensors).

### Readiness-Diagnose präzisiert: ACE-Step-Server nicht erreichbar – 27.12.2026

- Der Windows-Readiness-Check zeigte bei laufender HalDo-Bridge, aber geschlossenem Port 8001 zuvor den generischen Zustand `unknown`, weil der Bridge-Health-Vertrag bei nicht erreichbarem ACE-Step-API-Server `aceStep: null` und `code: providers_unavailable` zurückgibt.
- `scripts/check-haldo-music-ai-readiness.mjs` wertet diesen dokumentierten Bridge-Vertrag jetzt ausdrücklich als `server_unavailable` aus. Die Diagnose empfiehlt dadurch klar den Start bzw. die Bereitstellung des ACE-Step-API-Servers, statt nur ein unbekanntes Modell zu melden.
- Die Regression prüft beide Fälle: kein erreichbarer ACE-Step-Server ohne Lyrics-Dienst sowie ein separat bereitstehender Lyrics-Dienst bei weiterhin nicht erreichbarem ACE-Step-Audio-Server. Lyrics-Bereitschaft schaltet die Musikgenerierung ausdrücklich nicht frei.
- Es wird kein Provider kontaktiert, kein Modell geladen und kein Song generiert. Die Änderung verfeinert nur die lokale Diagnose und bleibt fail-closed.

### Read-only ACE-Step-Lokaldiagnose ergänzt – 27.12.2026

- Neue Kommandozeilenprüfung `scripts/check-haldo-acestep-local-environment.mjs`: fasst ACE_STEP_HOME, Python-/PyTorch-Metadaten, bekannte Checkpoint-Pfade, Dateigrößen, freien RAM und die beiden IPv4-Loopback-Ports 8787/8001 in einem Bericht zusammen.
- Der Test importiert PyTorch nicht und lädt kein Modell. Er liest lediglich Paketmetadaten über Python `importlib.metadata` und sucht nach bekannten Checkpoint-Dateiendungen. Die Python-Unterumgebung wird auf unkritische Systemvariablen beschränkt; Provider-/API-Schlüssel werden nicht an den Kindprozess übergeben.
- Netzwerkprüfung bleibt ausschließlich bei `127.0.0.1:8787` und `127.0.0.1:8001`. Keine externen Requests, Downloads, Serverstarts, Generierungsaufträge oder Dateischreibvorgänge (abgesehen von temporären Test-Fixtures im Testlauf).
- Erkennt ein Checkpoint-Scan eine Modell-Datei, deren Dateigröße den aktuell freien RAM übersteigt, wird ein zusätzlicher Blocker ausgegeben. Dieser Vergleich ist nur eine konservative Untergrenze und ausdrücklich keine Aussage, dass mehr RAM für das Modell ausreicht.
- Aufruf für den bekannten Installationspfad:
  `node scripts/check-haldo-acestep-local-environment.mjs --ace-home "C:\AI\ACE-Step-1.5" --python "C:\AI\ACE-Step-1.5\.venv\Scripts\python.exe"`
- Die Media-Studio-CI führt Syntaxprüfung und vier lokale Regressionstest-Gruppen gegen temporäre Dateien und einen Loopback-Fixture-Server aus. Sie startet kein ACE-Step-Modell und sendet keinen Songauftrag.

### Diagnose-Regression: synthetische Speicher-Fixture korrigiert – 27.12.2026

- Der erste CI-Lauf der neuen Nur-Lese-Diagnose fand einen Fehler ausschließlich in der Test-Fixture: eine 32-Byte-Modellattrappe wurde mit 1 GiB freiem RAM verglichen, sodass der erwartete „freier RAM kleiner als Checkpoint“-Blocker korrekt nicht erschien.
- Der Test verwendet jetzt 16 Byte synthetischen freien RAM bei unveränderter 32-Byte-Fixture. Die Produktionslogik bleibt unverändert; die Regression prüft weiterhin den echten Größenvergleich und lockert keine Readiness- oder Sicherheitsbedingung.

- Sicherheitsfeinschliff am Python-Preflight: Er prüft das ACE-Step-Paket nun über Verzeichnis-/Dateimetadaten und verwendet ausschließlich `importlib.metadata`; es werden keine ACE-Step-Module oder PyTorch-Module importiert. `PYTHONDONTWRITEBYTECODE=1` verhindert Python-Bytecode-Schreibvorgänge für den Diagnose-Unterprozess.

### Windows-Nur-Leseprüfung: lokale ACE-Step-Blocker bestätigt – 27.12.2026

- Der Nutzer hat die neue Diagnose auf dem Windows-Testsystem im Verzeichnis `HalDo-PR406-Test` ausgeführt. `node --check scripts/check-haldo-acestep-local-environment.mjs` lief ohne Syntaxfehler; der Diagnoseaufruf wurde mit ACE-Step-Pfad `C:\AI\ACE-Step-1.5` und dem zugehörigen Python-Interpreter gestartet.
- Die Diagnose fand ACE_STEP_HOME, Python 3.12.10, PyTorch 2.7.1+cpu und den ACE-Step-API-Code.
- Ergebnis des Checkpoint-Scans: **0 Dateien, 0,00 GiB**. Freier Arbeitsspeicher: **1,35 GiB von 7,85 GiB**.
- HalDo-Bridge auf 127.0.0.1:8787: erreichbar. ACE-Step-API auf 127.0.0.1:8001: nicht erreichbar.
- **Bewertung:** Die lokale Bridge läuft, aber auf den geprüften Checkpoint-Pfaden liegt kein Modellgewicht und es gibt keinen erreichbaren ACE-Step-API-Server. Eine lokale ACE-Step-Inferenz oder Songgenerierung ist damit weiterhin nicht möglich. Das installierte Python-/PyTorch-Paket und auffindbarer API-Code allein belegen keine Modellbereitschaft.
- **Sicherheitsgrenze eingehalten:** Die Prüfung las nur lokale Datei-/Metadaten und testete die beiden Loopback-Ports. Sie startete kein Modell, lud keine Dateien herunter, sendete keinen Songauftrag und gab keine API-Schlüssel aus.
- Das verwendete Node.js v27.0.0-alpha.0.1.1 führte sowohl die Syntaxprüfung als auch das Diagnoseprogramm ohne sichtbaren Laufzeitfehler aus. Dies ist ein erfolgreicher Lauf der Nur-Lese-Diagnose, ausdrücklich kein Nachweis einer produktiven Musikgenerierung.

### PR #406: vollständige Pflicht-CI auf dem Dokumentationsstand erfolgreich – 27.12.2026

- Nach Aufnahme des lokalen Windows-Diagnoseergebnisses wurden die sieben Pflicht-Workflows erneut vollständig ausgeführt. Alle sieben Jobs sind mit `success` abgeschlossen; kein Workflow und kein Job meldete einen fehlgeschlagenen Schritt.
- Media Studios: Run [52172544887](https://github.com/haldoaios-Official/HalDo/actions/runs/52172544887), **30/30** Schritte.
- App Inventory / A–Z / Project Catalog: Run [52172544852](https://github.com/haldoaios-Official/HalDo/actions/runs/52172544852), **103/103** Schritte.
- Visual Assets: Run [52172544835](https://github.com/haldoaios-Official/HalDo/actions/runs/52172544835), **8/8** Schritte.
- Experience System: Run [52172544861](https://github.com/haldoaios-Official/HalDo/actions/runs/52172544861), **14/14** Schritte.
- Windows Music AI Startup: Run [52172544858](https://github.com/haldoaios-Official/HalDo/actions/runs/52172544858), **12/12** Schritte.
- Shared Control Contract: Run [52172544834](https://github.com/haldoaios-Official/HalDo/actions/runs/52172544834), **10/10** Schritte.
- Cloudflare Worker Foundation: Run [52172544988](https://github.com/haldoaios-Official/HalDo/actions/runs/52172544988), **18/18** Schritte.
- Zusammen sind damit **195/195** beobachtete Workflow-Schritte erfolgreich. Die Browser-/Mock-/Vertrags- und Windows-Starter-Tests sind grün; sie ersetzen ausdrücklich keine echte ACE-Step-Modellinferenz.
- Der vom Nutzer ausgeführte lokale Read-only-Scan bestätigt weiterhin: ACE-Step-Code vorhanden, aber 0 Modell-Checkpoint-Dateien, 1,35 GiB freier RAM, HalDo-Bridge-Port 8787 erreichbar und ACE-Step-API-Port 8001 nicht erreichbar. Es fand kein lokaler Modellstart und kein Songauftrag statt.
- PR #406 bleibt offen und ungemergt. `main` wurde nicht verändert. Die Freigabe für echte Musikgenerierung bleibt an einen tatsächlich geladenen DiT-Provider und einen echten MP3-Ende-zu-Ende-Nachweis gebunden.

### Readiness-Empfehlung gegen unvorbereiteten lokalen Modellstart abgesichert – 27.12.2026

- Die Readiness-Diagnose empfahl bei nicht erreichbarem ACE-Step-API-Port zuvor direkt `start-acestep-ai.bat`. Das war zu pauschal: Ein geschlossener Port belegt nicht, dass Modellgewichte vorhanden sind oder das Gerät die Ressourcenanforderungen erfüllt.
- Die Empfehlung ist jetzt fail-safe formuliert: `start-acestep-ai.bat` nur nach bestätigtem Vorhandensein der Modell-Checkpoints und Prüfung der GPU-/RAM-Anforderungen verwenden; andernfalls einen kompatiblen HTTPS-GPU-Endpunkt konfigurieren.
- Beide Regressionen (ACE-Step-Server nicht erreichbar und Lyrics-Dienst verfügbar bei nicht erreichbarem Audio-Server) prüfen die neue Sicherheitsanweisung.
- Die Änderung startet weiterhin keinen Server, lädt keine Modelle und sendet keine Generierungsanfrage. Sie ändert ausschließlich die Handlungsanweisung des Readiness-Berichts.

### Projektkatalog-Prüfung: Readiness-Skriptgröße nach Sicherheitskorrektur synchronisiert – 27.12.2026

- Der erneute Visual-Assets-/Projektinventar-Workflow erkannte, dass der neue Inhalt von `scripts/check-haldo-music-ai-readiness.mjs` im Projektkatalog noch mit der vorherigen Bytegröße geführt wurde.
- GitHub Actions wies konkret **12.819** katalogisierte gegenüber **12.961** tatsächlichen UTF-8-Bytes aus. Die Datei selbst und ihr Test waren vorhanden; es handelte sich um einen veralteten Katalogwert.
- Korrektur abgeschlossen: Der Katalog wurde für Readiness-Skript, Readiness-Regressionstest und Worklog auf ihre tatsächlichen UTF-8-Bytegrößen synchronisiert. Die anschließende Projektinventarprüfung lief auf dem Stand `d4d38fda01a4e5f142cf5308268d846382879750` vollständig erfolgreich (103/103 Schritte).

- Nach der ersten Katalogkorrektur deckte der folgende Inventarlauf zusätzlich den Bytegrößen-Eintrag des geänderten Readiness-Regressionstests auf. Der aktuelle Katalogabgleich umfasst deshalb alle drei geänderten Textdateien (Produktionsdiagnose, Regressionstest und Worklog), nicht nur den zuerst gemeldeten Eintrag.
### Musikstudio: Provider-Audio wird im aktiven Browserpfad decodiert und dauerhaft übernommen – 27.12.2026

- Die bestehende Service-Auflösung wurde geprüft: Das Musikstudio verwendet die gemeinsame `HalDoServices.music`-Capability, wenn sie die angeforderte Funktion bereitstellt, und nutzt `musicLocal` nur als Capability-Fallback. Dadurch wird kein zweiter Audio-Generator für dieselbe Funktion gestartet.
- Nach `generateSong()` ignoriert das Studio verspätete Providerantworten, wenn das zugehörige Fenster geschlossen oder der Auftrag abgebrochen wurde.
- Bei einer gleich-origin Audio-URL werden Redirects auf fremde Origins abgewiesen; der Stream wird begrenzt gelesen (maximal 20 MiB) und bei Abbruch oder Größenüberschreitung beendet.
- Die erhaltene Audio-Datei wird durch `importAudioFile()` mit `AudioContext.decodeAudioData()` tatsächlich decodiert. Erst danach wird Dauer (bis 600 Sekunden), Metadaten und Audio-Bytes in IndexedDB abgelegt und bei aktivierter Option als Clip in das Arrangement übernommen. Ein fehlgeschlagener Decode erzeugt keinen gültigen Audio-Asset-Eintrag.
- Die Media-Studio-Chromium-Regressionsprüfung auf dem aktuellen Produktcode-Stand testet Providerwahl, AbortSignal, den Audioimport in die bestehende Bibliothek/Arrangementstrecke und die Speicherung mit einer echten WAV-Fixture. Die FFmpeg-/FFprobe-Verifikation ist zusätzlich Teil des ausdrücklich gestarteten ACE-Step-Smoke-Tests.
- **Nicht nachgewiesen:** Diese Browser-Fixture ist keine echte ACE-Step-Inferenz und kein Nachweis für echte KI-Musik auf dem Windows-Laptop. Der reale Modell-/MP3-Test bleibt vom fehlenden Checkpoint und dem nicht erreichbaren lokalen ACE-Step-Server abhängig.

### Vollständige Pflicht-CI für PR #406 erfolgreich – 27.12.2026

- Auf dem PR-Head `d4d38fda01a4e5f142cf5308268d846382879750` sind alle sieben Pflicht-Workflows erfolgreich abgeschlossen; kein Job enthält einen fehlgeschlagenen Schritt.
- Media Studios: [Run 52177081057](https://github.com/haldoaios-Official/HalDo/actions/runs/52177081057), **30/30** Schritte.
- App Inventory / A–Z / Project Catalog: [Run 52177081114](https://github.com/haldoaios-Official/HalDo/actions/runs/52177081114), **103/103** Schritte.
- Experience System: [Run 52177081086](https://github.com/haldoaios-Official/HalDo/actions/runs/52177081086), **14/14** Schritte.
- Shared Control Contract: [Run 52177081082](https://github.com/haldoaios-Official/HalDo/actions/runs/52177081082), **10/10** Schritte.
- Visual Assets: [Run 52177081251](https://github.com/haldoaios-Official/HalDo/actions/runs/52177081251), **8/8** Schritte.
- Windows Music AI Startup: [Run 52177081075](https://github.com/haldoaios-Official/HalDo/actions/runs/52177081075), **12/12** Schritte.
- Cloudflare Worker Foundation: [Run 52177081181](https://github.com/haldoaios-Official/HalDo/actions/runs/52177081181), **18/18** Schritte.
- Insgesamt **195/195** beobachtete CI-Schritte erfolgreich. Der Produktcode-Stand enthält damit grüne Syntax-, Provider-, Bridge-, Mock-Generation-, Windows-CMD-, Chromium- und Inventarprüfungen. Kein Test behauptet echte ACE-Step-Inferenz.

### Lokaler ACE-Step-Starter blockiert bekannte ungeeignete Gerätekonfigurationen – 27.12.2026

- Die Nur-Lese-Diagnose besitzt jetzt den expliziten Modus `--local-start-preflight --backend cuda|rocm`. Er liefert einen eigenen Exit-Code und sperrt den lokalen Start bei fehlender ACE-Step-Installation/PyTorch-Metadaten, fehlendem PyTorch-Build, CPU-only-PyTorch, fehlenden Modell-Checkpoint-Dateien oder freiem RAM unterhalb der größten Checkpoint-Datei.
- Der normale Diagnosemodus bleibt unverändert read-only und gibt weiterhin keinen Fehler-Exit-Code nur wegen erkannter Blocker zurück. Der neue Vorabcheck kontaktiert ausschließlich die bekannten lokalen Loopback-Ports für den Bericht, liest Dateimetadaten und Python-Paketmetadaten und führt weder Modellcode noch Torch aus.
- `start-haldo-music-studio.bat` führt diese Prüfung nach der Node-/Pfad-/Backend-Prüfung, aber **vor dem Öffnen beider Dienst-Konsolen** aus. Bei einem Blocker wird mit Exit-Code 6 beendet; keine Modellgewichte werden automatisch heruntergeladen. Mit `ACE_STEP_PYTHON` kann der passende lokale Python-Interpreter explizit gesetzt werden.
- Die Readiness-Diagnose empfiehlt nun den bewachten `start-haldo-music-studio.bat`-Pfad statt den direkten Start des ACE-Step-Servers. Bei fehlenden Ressourcen bleibt die HTTPS-Remote-GPU-Topologie der vorgesehene Weg.
- Regressionen decken einen unauffälligen Vorabcheck sowie fehlende Gewichte, CPU-only-PyTorch, unzureichenden RAM und ungültige Backends ab. Der Windows-Starter-Test stellt zusätzlich sicher, dass der Vorabcheck im CMD-Launcher vor den Service-Startbefehlen steht. Der Windows-Workflow führt die lokale Diagnose-Regressionsdatei nun auch nativ auf Windows aus.
- **Grenze:** Ein bestandener Vorabcheck beweist nicht ausreichenden GPU-VRAM und nicht die Verfügbarkeit des tatsächlichen CUDA-/ROCm-Geräts. Die echte ACE-Step-Healthprüfung und das geladene DiT-Modell bleiben zwingende Freigabebedingungen.
- Auf dem bisher geprüften Nutzergerät (0 Checkpoint-Dateien, PyTorch CPU-Build, 1,35 GiB freier RAM) würde der neue lokale Start-Vorabcheck blockieren. Dies verhindert den ungeeigneten lokalen Modellstart; die Remote-GPU-Bereitstellung bleibt weiterhin unkonfiguriert und nicht kostenpflichtig gestartet.

### CI-Rückmeldung: zwei Test-Erwartungen für den lokalen Start-Vorabcheck präzisiert – 27.12.2026

- Der erste Windows-/Media-CI-Lauf des neuen Start-Vorabchecks meldete zwei fehlgeschlagene Testassertionen, keine Syntax- oder Produktionslogikfehler.
- Der RAM-Test suchte nach einer zu engen Textfolge; die eigentliche Diagnosemeldung lautete bereits korrekt „Der freie RAM ist kleiner …“. Die Assertion prüft nun den stabilen Ausdruck „RAM ist kleiner“.
- Die Readiness-Regression enthielt einen doppelt maskierten Punkt im Dateinamen `start-haldo-music-studio.bat`. Die Assertion verwendet nun genau einen Regex-Escape für den Punkt.
- Die beiden Testdateien wurden separat korrigiert und committed. Die Produktionslogik des Vorabchecks und der Readiness-Empfehlung wurde durch diese beiden Testkorrekturen nicht verändert.
- Die erneute vollständige Pflicht-CI muss auf dem aktuellen Commit inklusive nachfolgender Katalog-Synchronisierung erfolgreich sein, bevor diese Änderungen als freigegeben gelten.


### HalDo-Starter erhält einen ausdrücklich geprüften CPU-only-Inferenzpfad – 27.12.2026

- Die offizielle ACE-Step-1.5-Dokumentation bestätigt CPU-only-Inferenz als unterstützt, weist aber auf deutlich langsamere Ausführung hin. Training/LoRA auf CPU wird nicht empfohlen; DiT-only ohne 5Hz-Language-Model ist die vorgesehene reduzierte Betriebsart.
- Die bisherige HalDo-Startlogik akzeptierte nur `cuda` und `rocm` und blockierte dadurch auch ein grundsätzlich zulässiges CPU-PyTorch. Das wurde korrigiert: `ACE_STEP_BACKEND=cpu` ist jetzt ein eigener, expliziter Startpfad.
- Der CPU-Pfad setzt `ACESTEP_DEVICE=cpu`, `ACESTEP_LM_BACKEND=pt` und `ACESTEP_INIT_LLM=false`; er verwendet `ACE_STEP_PYTHON` direkt für `acestep/api_server.py` und führt keine Paketinstallation aus. Sample-/Thinking-Funktionen, die das 5Hz-Language-Model benötigen, bleiben deaktiviert.
- Der Read-only-Vorabcheck akzeptiert einen CPU-PyTorch-Build nur dann, wenn ausdrücklich `cpu` gewählt wurde. Fehlende Modellgewichte und freier RAM unterhalb der größten Checkpoint-Datei blockieren weiterhin auch den CPU-Start. Der RAM-/Dateigrößenvergleich ist ausdrücklich nur eine Untergrenze und keine Zusage erfolgreicher Inferenz.
- Regressionen decken CPU-CLI-Auswahl, erlaubten CPU-PyTorch-Build bei vorhandenen Ressourcen, Sperren bei fehlendem Checkpoint/zu wenig RAM sowie weiterhin blockierte CPU-Builds bei CUDA/ROCm ab. Der Windows-CMD-Test prüft die CPU-Auswahl und die gesetzten ACE-Step-Umgebungsvariablen.
- **Nicht nachgewiesen:** Es wurde kein Modell heruntergeladen und keine ACE-Step-Inferenz gestartet. Der zuletzt gemessene Windows-Zustand bleibt 0 gefundene Checkpoint-Dateien und 1,62 GB freier RAM; der lokale CPU-Start bleibt deshalb durch den Vorabcheck blockiert. Ein erfolgreicher Mock-/CMD-Test beweist keine erzeugte MP3 und keine Hörqualität.

### CPU-Vorabcheck verlangt die tatsächlich verwendete ACE-Step-API-Datei – 27.12.2026

- Die CPU-Starterroute ruft `acestep/api_server.py` direkt mit dem konfigurierten `ACE_STEP_PYTHON` auf. Die lokale Vorprüfung bestätigte Python-/PyTorch-Metadaten und Checkpoints, sperrte bisher aber nicht ausdrücklich den Fall einer fehlenden API-Quelldatei.
- Der CPU-spezifische Vorabcheck verlangt jetzt zusätzlich `ACE_STEP_HOME/acestep/api_server.py`. Fehlt sie, wird vor dem Öffnen der Dienst-Konsolen fail-closed abgebrochen.
- Der neue Regressionstest prüft einen verfügbaren CPU-Build mit vorhandener API-Datei als zulässig und denselben Build ohne API-Datei als blockiert. CUDA-/ROCm-Installationen können weiterhin ihre offiziellen Startskripte ohne diese Quellpfad-Annahme verwenden.
- Es wurden keine lokalen Modelle, API-Schlüssel oder Musikaufträge berührt. Der reale CPU-Start bleibt abhängig von vorhandenen Gewichten, ausreichendem Speicher und anschließendem erfolgreichem Modell-Healthcheck.

### CI-Abschlussprüfung für PR #406: alle sieben Pflicht-Workflows auf CPU-API-Guard-Commit erfolgreich – 27.12.2026

- Geprüfter PR-Head: `34bf9fa0c897bb536a9cb49f16200b8138b1a5a5`. Alle sieben Pflicht-Workflows und alle sieben zugehörigen Jobs wurden für genau diesen Commit mit `success` abgeschlossen; kein Job ist fehlgeschlagen.
- Media Studios: [Run 52183907833](https://github.com/haldoaios-Official/HalDo/actions/runs/52183907833), **30/30** Schritte.
- App Inventory / A–Z / Project Catalog: [Run 52183907885](https://github.com/haldoaios-Official/HalDo/actions/runs/52183907885), **103/103** Schritte.
- Experience System: [Run 52183907864](https://github.com/haldoaios-Official/HalDo/actions/runs/52183907864), **14/14** Schritte.
- Shared Control Contract: [Run 52183907905](https://github.com/haldoaios-Official/HalDo/actions/runs/52183907905), **10/10** Schritte.
- Visual Assets: [Run 52183907903](https://github.com/haldoaios-Official/HalDo/actions/runs/52183907903), **8/8** Schritte.
- Windows Music AI Startup: [Run 52183907896](https://github.com/haldoaios-Official/HalDo/actions/runs/52183907896), **14/14** Schritte.
- Cloudflare Worker Foundation: [Run 52183907862](https://github.com/haldoaios-Official/HalDo/actions/runs/52183907862), **18/18** Schritte.
- Gesamt: **197/197 beobachtete Workflow-Schritte erfolgreich**. Die Jobs decken Syntax-, Provider-/Bridge-, Chromium-, Windows-Starter-, Visual-Asset-, Shared-Control- und vollständige Projektinventarprüfungen ab.
- **Grenze:** Diese erfolgreiche CI beweist keine echte ACE-Step-Modellinferenz. Der Nutzerrechner hat weiterhin keine gefundenen Modell-Checkpoint-Dateien, der ACE-Step-API-Port 8001 war zuletzt nicht erreichbar und der reale `--confirm-generation`-/MP3-/Hörtest ist offen. Die Mock-Audio-Fixture ist keine KI-Songausgabe.
- PR #406 bleibt offen und ungemergt. `main` bleibt unverändert. Der nächste Freigabeschritt ist ein tatsächlicher, geschützter ACE-Step-Ende-zu-Ende-Lauf mit decodierbarer MP3 und anschließender Hörprüfung.

### KI-Musik-Smoke-Test prüft jetzt auch die tatsächlich angeforderte Songlänge – 28.12.2026

- Bei der Codeprüfung zeigte sich eine Lücke: Der Smoke-Test verglich die von FFprobe dekodierte MP3-Dauer nur mit dem Provider-Header. Wenn ACE-Step eine kürzere MP3 erzeugt und denselben kürzeren Wert meldet, konnte ein 10-Sekunden-Ergebnis fälschlich als erfolgreicher 30-Sekunden-Test gelten.
- Die Provider-Übergabe selbst war korrekt: `buildAceStepRequest()` setzt `audio_duration` aus `durationSeconds`. Die fehlende Kontrolle lag ausschließlich im lokalen Ende-zu-Ende-Nachweis.
- Der Smoke-Test vergleicht die dekodierte Dauer nun zusätzlich mit der ursprünglich angeforderten Dauer. Toleranz: maximal 10 Prozent, mindestens 2 Sekunden, damit kleine Codec-/Container-Abweichungen nicht zu Fehlalarmen führen. Eine Abweichung wird mit `audio_requested_duration_mismatch` abgewiesen; die MP3 wird nicht im Zielpfad gespeichert.
- Die Regression erzeugt mit FFmpeg eine gültige 10-Sekunden-MP3-Fixture. Provider-Header und Dateidauer stimmen absichtlich beide bei 10 Sekunden überein, obwohl der Test 30 Sekunden anfordert. Erwartet werden Fehlerstatus, korrekter Diagnosecode und keine gespeicherte Ausgabe. Der erfolgreiche 30-Sekunden-Fall prüft zusätzlich die zurückgegebene angeforderte Dauer.
- Die lokale Generierungsregression umfasst damit 19 Szenarien. Dieser Test bleibt ein Mock-/Vertragsnachweis; er ersetzt keine reale ACE-Step-Inferenz und keinen Hörtest.
- `main` bleibt unverändert; PR #406 bleibt offen. Der neue Commit muss die sieben Pflicht-CI-Workflows auf seinem exakten Head erneut bestehen.
### KI-Musik-CLI zeigt angeforderte und dekodierte Songdauer getrennt an – 28.12.2026

- Die Erfolgsantwort des lokalen Generierungs-Smoke-Tests enthält nun die ursprünglich angeforderte Dauer getrennt von der mit FFprobe gemessenen MP3-Dauer. Damit ist ein Abgleich im Terminal unmittelbar erkennbar; Providerangabe und dekodierte Dauer bleiben ebenfalls Teil des Berichts.
- Die formatierte Erfolgsausgabe ist als reine Funktion testbar. Die Regression prüft beide Dauerangaben sowie die bestätigten FFmpeg-/FFprobe-Nachweise.
- Die Generierungsregression umfasst jetzt **20 Szenarien**. Die README beschreibt zusätzlich die Prüfung gegen die ursprünglich angeforderte Songlänge und den getrennten Erfolgsbericht.
- Dies verbessert Transparenz und Testbarkeit, ändert aber nichts an der Freigabegrenze: Mock-Audio ist keine echte ACE-Step-Inferenz oder Hörabnahme.
### Regression-Korrektur: FFprobe-Dauerformat wird mit Ziffern statt Literal-Backslashes geprüft – 28.12.2026

- Bei der abschließenden Quellprüfung des Erfolgsbericht-Tests wurde ein zu stark maskierter Regex entdeckt. Er hätte Backslashes im Text gesucht statt die formatierte Dezimaldauer zu erkennen.
- Die Assertion prüft jetzt die tatsächliche Ziffern-/Dezimaldarstellung der FFprobe-Dauer. Die Generierungslogik bleibt unverändert.
- Der korrigierte Test muss im neuen Commit zusammen mit allen sieben Pflicht-Workflows erneut erfolgreich laufen.
### Dokumentations-Duplikat im Musik-KI-Bridge-Handbuch entfernt – 28.12.2026

- Die README enthielt den Abschnitt `Kurdische Gesangssprachen` zweimal mit identischem Inhalt. Der zweite identische Abschnitt wurde entfernt; der fachliche Hinweis zu ACE-Steps Sprachunterstützung bleibt vollständig erhalten.
- Die Überschriftensuche bestätigt jetzt, dass dieser Abschnitt nur einmal vorkommt. Die Bytegröße der README wurde im Project Catalog neu synchronisiert.
### Musik-Masterplan nummeriert den nachträglich ergänzten A–Z-Katalog jetzt als datierten Nachtrag – 28.12.2026

- Der Masterplan enthielt nach Abschnitt 14 einen später eingefügten Abschnitt mit der Nummer 12. Die Nummer wurde entfernt und durch die klare Kennzeichnung `Nachtrag` ersetzt; der Inhalt blieb erhalten.
- Der abschließende Opt-in-Audioabschnitt wurde an den aktuellen Smoke-Test angepasst: FFprobe-Dauer wird gegen Providerangabe und angeforderte Songlänge geprüft; die CLI zeigt angeforderte und dekodierte Dauer separat; 20 lokale Regression-Szenarien.
- Masterplan und Worklog wurden im Project Catalog bytegenau synchronisiert. Die Korrektur ändert keine produktive Musikgenerierungslogik.
### Lokaler Lyrics-Proxy begrenzt Provider-Antworten vor dem JSON-Parsing – 28.12.2026

- Der optionale Lyrics-Proxy begrenzte den übernommenen Liedtext bisher erst nach `response.json()`. Ein fehlerhafter oder falsch konfigurierter OpenAI-kompatibler Dienst konnte dadurch eine sehr große Antwort vollständig in den Speicher laden, bevor HalDo den Text auf 30.000 Zeichen kürzte.
- Die Bridge begrenzt die Upstream-Antwort jetzt bereits beim Lesen auf **512 KiB**. Sie prüft zuerst einen vorhandenen `Content-Length`-Header und begrenzt zusätzlich den tatsächlich gelesenen Stream, falls der Header fehlt oder zu klein ist. Bei Überschreitung wird der Body abgebrochen und `lyrics_provider_response_too_large` zurückgegeben. Ungültiges JSON erhält den stabilen Fehlercode `lyrics_provider_response_invalid_json`.
- Der Provider-Request bittet explizit um `application/json`. Der API-Schlüssel bleibt ausschließlich serverseitig; Antwortinhalte und Providerfehlerdetails werden nicht zurückgegeben.
- Zwei Regressionen decken sowohl einen zu großen deklarierten `Content-Length`-Wert als auch einen zu großen gestreamten Body ab. Beide erwarten HTTP 502 mit stabilem Fehlercode und prüfen, dass der nächste Auftrag nach dem Fehler wieder möglich ist.
- Die 512-KiB-Grenze bezieht sich auf die komplette JSON-Antwort, nicht nur den Liedtext. Der bereits vorhandene Liedtext-Cap von 30.000 Zeichen bleibt bestehen.
- Diese Änderung betrifft nur den optionalen Lyrics-Proxy und erzeugt weder Audio noch einen ACE-Step-Songauftrag.

### Nicht-streambare Lyrics-Antworten werden fail-closed abgewiesen – 28.12.2026

- Die 512-KiB-Grenze schützt jetzt auch den Sonderfall einer Providerantwort, deren Body keinen lesbaren `ReadableStream` anbietet.
- Statt auf `arrayBuffer()` auszuweichen und die komplette Antwort vor der Größenkontrolle zu puffern, bricht die Bridge den verfügbaren Body ab und liefert HTTP 502 mit `lyrics_provider_response_stream_unavailable`.
- Eine zusätzliche Regression simuliert genau diesen Antworttyp. Sie prüft den Body-Abbruch, bestätigt, dass `arrayBuffer()` nicht aufgerufen wird, und stellt die erfolgreiche Wiederholung eines folgenden Lyrics-Auftrags sicher.
- Die normale Node.js-Fetch-Streamroute und die 512-KiB-Prüfung für `Content-Length` sowie gestreamte Bytes bleiben unverändert.
- Keine Modellinferenz und kein Songauftrag wurden durch diese Änderung ausgelöst.

### Ungültiges Lyrics-Provider-JSON ist regressionsgesichert – 28.12.2026

- Die Bridge wies ungültige JSON-Antworten bereits mit HTTP 502 und `lyrics_provider_response_invalid_json` ab; für diesen Fehlerpfad fehlte jedoch ein eigener Regressionstest.
- Der lokale Lyrics-Mock liefert jetzt zusätzlich absichtlich abgeschnittenes JSON. Der Test prüft den stabilen Fehlercode und anschließend einen erfolgreichen erneuten Lyrics-Auftrag.
- README und Project Catalog wurden entsprechend aktualisiert. Der Test nutzt ausschließlich lokale Mock-Dienste und löst keine echte Modellinferenz oder einen Songauftrag aus.

### Audio-Smoke-Test puffert nicht-streambare Antworten nicht vollständig – 28.12.2026

- Der Audio-Smoke-Test begrenzte gestreamte ACE-Step-Antworten bereits beim Lesen auf 20 MiB. Ein Fallback auf `arrayBuffer()` konnte jedoch bei einem Response ohne lesbaren Stream die vollständige Antwort vor der Größenkontrolle puffern.
- Dieser Fallback wurde entfernt. Nicht-streambare Audioantworten werden jetzt, soweit möglich, abgebrochen und mit `audio_response_stream_unavailable` fail-closed abgewiesen.
- Eine neue Regression simuliert einen nicht-streambaren Audio-Body und prüft, dass `arrayBuffer()` nicht aufgerufen wird, der Body abgebrochen wird und keine MP3-Ausgabedatei entsteht.
- Der normale Node.js-Fetch-Stream, die 20-MiB-Grenze, FFmpeg-Voll-Decodierung und FFprobe-Dauerabnahme bleiben unverändert.
- Der Test verwendet nur die lokale Mock-Bridge und löst keine echte ACE-Step-Inferenz aus.

### Audio-Smoke-Test prüft Content-Length vor dem Stream-Read – 28.12.2026

- Der Audio-Smoke-Test prüft jetzt einen vorhandenen `Content-Length`-Header, bevor er den ersten Audio-Chunk liest. Eine deklarierte Größe über 20 MiB wird abgewiesen und der Response-Body wird – soweit die Response-Implementierung dies unterstützt – abgebrochen.
- Die bereits bestehende Zählung der tatsächlich gestreamten Bytes bleibt maßgeblich, falls der Header fehlt oder zu klein ist. Sobald der echte Stream die 20-MiB-Grenze überschreitet, wird der Reader abgebrochen.
- Zwei neue Regressionen decken einen übergroßen `Content-Length`-Header (ohne ersten Read) sowie einen übergroßen tatsächlichen Stream (Abbruch nach dem ersten zu großen Chunk) ab. Beide prüfen, dass kein `arrayBuffer()`-Fallback aufgerufen und keine Ausgabedatei gespeichert wird.
- Die Prüfung bleibt lokal und mockbasiert; es wurde keine echte ACE-Step-Inferenz ausgelöst.

### Audio-Smoke-Test-Szenariozahl synchronisiert – 28.12.2026

- Die bestehende Audio-Generierungsregression wurde zuletzt um drei eigenständige Streaming-Grenzfälle erweitert: nicht-streambarer Antwortkörper, zu großer deklarierter `Content-Length`-Header und tatsächlich zu großer gestreamter Body.
- Die abschließende Testausgabe, die aktuelle Abnahmezeile im Musikstudio-Masterplan und die Bridge-README nennen jetzt übereinstimmend **23/23 Szenarien**.
- Die früheren Worklog-Einträge mit 20 Szenarien bleiben als historische Prüfstände erhalten und werden nicht rückwirkend umgeschrieben.
- Keine Generierungslogik geändert; keine echte ACE-Step-Inferenz ausgelöst.

### Provider-Modellinventare vor JSON-Parsing auf 512 KiB begrenzt – 28.12.2026

- Die Lyrics-Generierungsantwort war bereits auf 512 KiB begrenzt. Die vorgelagerten Bereitschafts- und Modellinventar-Endpunkte wurden jedoch zuvor direkt mit `response.json()` eingelesen.
- ACE-Step `/health`, ACE-Step `/v1/models` und der optionale Lyrics-Dienst `/models` laufen jetzt ebenfalls durch denselben Streaming-Reader mit 512-KiB-Grenze. `Content-Length` wird vor dem Lesen geprüft; tatsächlich gestreamte Bytes bleiben die zweite Grenze. Nicht-streambare Responses werden fail-closed abgewiesen.
- Drei neue Mock-Regressionen simulieren übergroße deklarierte Antworten an allen drei Metadaten-Endpunkten. Sie prüfen, dass der betroffene Provider auf nicht bereit gesetzt wird, während der jeweils unabhängige Provider funktionsfähig bleibt.
- Die Antwortinhalte werden vor dem JSON-Parsing begrenzt; echte Provider werden durch diese Regressionen nicht aufgerufen und es wird keine Modellinferenz oder ein Songauftrag ausgelöst.

### Abschließender Pflicht-CI-Nachweis für Provider-Metadatenlimits – 28.12.2026

- Für den exakten Produkt- und Teststand `19ceaa0ba22d8e5da8363de6f8dff688495329a3` sind alle sieben Pflicht-Workflows und alle sieben Jobs erfolgreich abgeschlossen: **197/197 beobachtete Schritte**, null fehlgeschlagene und null übersprungene Schritte.
- Media Studios: [Run 52275176380](https://github.com/haldoaios-Official/HalDo/actions/runs/52275176380) – **30/30**; einschließlich der lokalen ACE-Step-/Lyrics-Bridge-Regression für die drei 512-KiB-Metadaten-Endpunkte.
- App Inventory / A–Z / Project Catalog: [Run 52275176403](https://github.com/haldoaios-Official/HalDo/actions/runs/52275176403) – **103/103**.
- Experience System: [Run 52275176382](https://github.com/haldoaios-Official/HalDo/actions/runs/52275176382) – **14/14**.
- Shared Control Contract: [Run 52275176388](https://github.com/haldoaios-Official/HalDo/actions/runs/52275176388) – **10/10**.
- Visual Assets: [Run 52275176398](https://github.com/haldoaios-Official/HalDo/actions/runs/52275176398) – **8/8**.
- Windows Music AI Startup: [Run 52275176424](https://github.com/haldoaios-Official/HalDo/actions/runs/52275176424) – **14/14**.
- Cloudflare Worker Foundation: [Run 52275176471](https://github.com/haldoaios-Official/HalDo/actions/runs/52275176471) – **18/18**.
- Die CI belegt die lokalen Mock-/Provider-Verträge sowie Browser-, Windows-, Inventar- und Worker-Regressionen. Sie ist ausdrücklich **kein Nachweis echter ACE-Step-Modellinferenz**, einer tatsächlich gespeicherten MP3 oder einer Hörabnahme.
- Die drei Provider-Metadaten-Endpunkte verwenden denselben begrenzten Reader: vorhandenes `Content-Length` wird vor dem Lesen kontrolliert, tatsächlich gelesene Bytes werden zusätzlich gezählt; nicht-streambare Antworten werden fail-closed abgewiesen.
- PR #406 bleibt offen und ungemergt. Der exakte Vergleich mit `main` weist 150 Commits voraus und 0 zurück aus. `main` bleibt auf `cebd751614cb25f8a8bb6c75bd902b3062fac46c`.
- Die Freigabe erfordert weiterhin einen echten `--confirm-generation`-Lauf gegen ein tatsächlich geladenes Modell, eine MP3-Datei, vollständigen FFmpeg-Decode, FFprobe-Dauerabgleich und manuelle Hörprüfung.

### Provider-Metadaten: Streamgrenze ohne Content-Length regressionsgesichert – 28.12.2026

- Die drei 512-KiB-Metadaten-Endpunkte hatten bereits Regressionen für einen zu großen deklarierten `Content-Length`-Wert. Ergänzend simuliert die Bridge-Suite jetzt für ACE-Step `/health`, ACE-Step `/v1/models` und Lyrics `/models` jeweils einen chunked/gestreamten Antwortkörper ohne `Content-Length`.
- Jede Antwort überschreitet die Grenze tatsächlich durch gestreamte 64-KiB-Chunks. Der Test erwartet, dass nur der betroffene Provider auf nicht bereit fällt, während der unabhängige Provider verfügbar bleibt.
- Damit ist auch die zweite Schutzstufe – Zählung tatsächlich gelesener Bytes bei fehlendem Größenheader – für alle drei Metadatenwege explizit abgedeckt. Die Produktionslogik wurde nicht geändert.
- README, Worklog und Project Catalog werden gemeinsam synchronisiert. Die Regression verwendet ausschließlich lokale Mock-Server; kein externer Provider, kein Modellstart und kein Songauftrag werden ausgelöst.

## CPU-only-Vorabcheck-Hilfe präzisiert – 28.12.2026

- Die lokale ACE-Step-Diagnose nennt in der CLI-Hilfe jetzt alle drei tatsächlich unterstützten Backends: CUDA, ROCm und CPU.
- Die Beschreibung unterscheidet CPU-only-PyTorch (nur für den ausdrücklich gewählten CPU-Modus zulässig) von CUDA-/ROCm-Starts, für die ein GPU-fähiger PyTorch-Build erforderlich ist.
- Der RAM-/Checkpoint-Vergleich wird ausdrücklich als konservative Untergrenze und nicht als Zusage erfolgreicher Inferenz bezeichnet.
- Die Hilfetext-Erzeugung ist als reine Funktion regressionsprüfbar; Tests prüfen die CPU-Auswahl, die GPU-Build-Grenze und die RAM-Einschränkung.
- Keine Modellinferenz, kein Download, kein Songauftrag und kein externer Netzwerkzugriff.
- main bleibt unverändert; PR #406 bleibt offen und ungemergt.

## CLI-Hilfefunktion auf Modulebene platziert – 28.12.2026

- Die neue formatHelp-Funktion steht jetzt auf Modulebene und kann regulär vom Regressionstest importiert werden; main ruft sie ausschließlich für --help auf.
- Die CPU-/CUDA-/ROCm-Beschreibung bleibt inhaltlich unverändert. Diese Korrektur betrifft die JavaScript-Modulstruktur.
- Der vorherige Commit wird nicht als CI-bestanden gewertet; maßgeblich sind die Prüfungen des neuen exakten PR-Heads.

## Python-/Backend-Kompatibilität vor lokalem Start fail-closed geprüft – 28.12.2026

- Die Nur-Lese-Vorprüfung verlangt jetzt eine stabile Python-Version 3.11 oder 3.12, bevor ein lokaler Modellstart freigegeben werden kann.
- Unter Windows verlangt der offizielle ACE-Step-ROCm-7.2-Pfad ausdrücklich Python 3.12; Windows-ROCm mit Python 3.11 wird deshalb gesperrt.
- CUDA und CPU können mit stabilen Python-Versionen 3.11 oder 3.12 weiter geprüft werden. Der vorhandene Backend-/PyTorch-Abgleich, die Checkpoint- und RAM-Sperren bleiben aktiv.
- Regressionen decken Python 3.10, 3.13, eine Pre-Release-Version, die zulässigen 3.11-/3.12-Fälle sowie den Windows-ROCm-Sonderfall ab.
- Offizielle Referenz: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md (Requirements und AMD/ROCm Windows 7.2).
- Die Diagnose bleibt lokal/read-only; kein Modellstart, Download, Songauftrag oder externer Dienst wurde ausgelöst.
- main bleibt unverändert; PR #406 bleibt offen und ungemergt.

## Regex-Escapes der Python-Versionsprüfung korrigiert – 28.12.2026

- Die Versionsprüfung verwendet jetzt echte Ziffern-/Punkt-RegEx-Muster; doppelt maskierte Backslashes wurden beseitigt.
- Die Hilfetext-Regression verwendet passende Regex-Escapes für die sichtbaren Versionsangaben.
- Der vorherige Commit `e1f9625` wird bis zum vollständigen CI-Abschluss nicht als gültige Abnahme gewertet.

## Python-Kompatibilitäts-Regression: Testfixtures unabhängig gemacht – 28.12.2026

- Zwei neue Negativfälle besitzen jetzt vollständige lokale Python-Metadaten-Fixtures; sie greifen nicht mehr vor der Deklaration auf die gemeinsame CPU-Fixture zu.
- Die produktive Versionssperre bleibt unverändert. Die vorangegangene Windows-CI zeigte ausschließlich einen Initialisierungsfehler im Testskript.
- Der nächste CI-Lauf muss den Test auf Windows und Linux erneut für den exakten PR-Head ausführen.

## Benutzerdefinierten ACE-Step-Modellordner erkennen – 28.12.2026

- Die Diagnosesuche berücksichtigt jetzt auch den offiziellen Umgebungswert `ACESTEP_CHECKPOINTS_DIR`.
- Zusätzlich gibt es `--checkpoint-dir`, damit ein abweichender Modellordner explizit geprüft werden kann. Die vier Suchquellen werden normalisiert und doppelte Pfade entfernt.
- Regressionen legen einen eigenen Modellordner mit Leerzeichen an und bestätigen, dass der Checkpoint darin read-only erkannt wird.
- Offizielle Referenz: https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INSTALL.md (Abschnitt Shared Model Directory).
- Die Diagnose lädt oder verändert keine Modellgewichte und startet keine Inferenz.
- main bleibt unverändert; PR #406 bleibt offen und ungemergt.

## DiT-Hauptmodell von optionalem 5Hz-Language-Model getrennt – 28.12.2026

- Die Nur-Lese-Checkpoint-Prüfung klassifiziert jetzt die offiziellen ACE-Step-1.5-DiT-Verzeichnisnamen und unterstützt die üblichen Single-/Sharded-Gewichtsdateien sowie deren Indexdateien.
- Das ausgewählte Modell folgt `ACESTEP_CONFIG_PATH` (Standard `acestep-v15-turbo`). Ein vorhandener `acestep-5Hz-lm-*`-Ordner allein erfüllt die DiT-Voraussetzung nicht mehr.
- Die CPU-DiT-only-RAM-Untergrenze bezieht sich auf die größte Gewichtsdatei des ausgewählten DiT-Modells, nicht auf ein größeres optionales 5Hz-Language-Model, das im CPU-Starter deaktiviert bleibt.
- Regressionen prüfen: korrekt erkanntes Standard-DiT, benutzerdefinierter Checkpoint-Root, LM-only-Negativfall, falsche ausgewählte DiT-Variante und großer optionaler 5Hz-Checkpoint ohne falsche CPU-Sperre.
- Offizielle Referenzen: `acestep/model_downloader.py` (DiT-Modellregistry, Gewichtsdateinamen und `check_model_exists`) sowie `.env.example` (`ACESTEP_CONFIG_PATH`, `ACESTEP_CHECKPOINTS_DIR`). Der offizielle API-Downloader kann fehlende Modellordner automatisch nachladen; deshalb darf ein 5Hz-Ordner nicht als DiT-Nachweis gelten.
- Die Prüfung bleibt read-only: kein Modellstart, Download, Netzwerkzugriff oder Songauftrag. Die tatsächliche Modellbereitschaft wird weiterhin erst vom Bridge-Healthcheck bestätigt.
- `main` bleibt unverändert; PR #406 bleibt offen und ungemergt.

## Statische Nachkorrektur des DiT-Modelltests – 28.12.2026

- Die Modellgewichts-RegEx verwendet jetzt einzelne JavaScript-RegEx-Escapes für Ziffern und Dateipunkte; die doppelte Maskierung wurde entfernt.
- Der Regressionstest importiert `evaluateLocalStartPreflight` wieder genau einmal und mit korrektem Kommaabschluss.
- Der vorherige Commit `800a1c7` ist keine CI-Abnahme; maßgeblich sind nur die Prüfungen des jetzt korrigierten Heads.

## ACE-Step-Checkpoint-Pfade mit Tilde expandieren – 28.12.2026

- `safePath` erweitert nun `~` sowie `~/...` und `~\...` auf das aktuelle Benutzerverzeichnis, bevor Pfade dedupliziert und gescannt werden.
- Damit entspricht `ACESTEP_CHECKPOINTS_DIR=~/ace-step-models` dem offiziellen ACE-Step-Verhalten aus `get_checkpoints_dir()`.
- Regression deckt einen benutzerdefinierten gemeinsamen Modellordner mit Leerzeichen und Tilde-Präfix ab.
- Die Pfadprüfung bleibt lokal/read-only und zeigt oder liest keine API-Schlüssel.

## DiT-Checkpoint-Manifest allein gilt nicht als Modellgewicht – 28.12.2026

- Die DiT-Erkennung wertet `model.safetensors.index.json`, `pytorch_model.bin.index.json` und Diffusers-Indexdateien nur noch als Scan-Metadaten. Ein Index beschreibt Shards, ist aber selbst keine Gewichtungsdatei.
- Für den DiT-Nachweis muss mindestens eine tatsächlich vorhandene, vom Dateinamensmuster unterstützte `model*.safetensors`-, `pytorch_model*.bin`- oder `diffusion_pytorch_model*.safetensors`-/`.bin`-Gewichtsdatei im offiziellen Modellordner gefunden werden; ein alleinstehendes Index-Manifest blockiert den Vorabcheck.
- Eine Regression simuliert einen Index, der auf einen noch fehlenden Shard verweist, und bestätigt den fail-closed-Blocker.
- Die Read-only-Diagnose liest weiterhin keine Modellinhalte, lädt nichts herunter und startet weder Modell noch Songauftrag. Der Check bleibt ein Dateipräsenz-Vorabcheck, keine Bestätigung vollständiger Shard-Sätze oder echter Modellbereitschaft.
- `main` bleibt unverändert; PR #406 bleibt offen und ungemergt.

## Shard-Manifeste auf vollständige Gewichtungssätze prüfen – 28.12.2026

- Die lokale Nur-Lese-Diagnose prüft jetzt bei vorhandenen Hugging-Face-/Diffusers-Indexdateien das `weight_map` und die Existenz jeder eindeutig referenzierten Shard-Datei im selben Modellverzeichnis.
- Ein Modell mit nur einem Teil der referenzierten Shards, einem leeren Shard, unsicheren Pfadreferenzen, ungültigem JSON/weight_map oder einem zu großen Index-Manifest wird als unvollständig markiert und vom lokalen Start-Vorabcheck blockiert.
- Die Index-Metadaten werden auf 8 MiB und 4.096 Shard-Referenzen begrenzt. Modellgewicht-Dateien selbst werden weder gelesen noch heruntergeladen. Einzeldatei-Checkpoints ohne Index werden weiterhin nur als vorhandene Dateien erkannt; daraus folgt keine Aussage über VAE/Text-Encoder oder echte Inferenzbereitschaft.
- Regressionen decken fehlende und vollständige Shard-Sätze, einen alleinstehenden Index sowie ein ungültiges Index-JSON mit zusätzlicher Gewichtungsdatei ab.
- Project Catalog und README wurden aktualisiert; main bleibt unverändert und PR #406 bleibt offen und ungemergt.

## Mehrere Checkpoint-Suchpfade ohne falsche Sperre zusammenführen – 28.12.2026

- Die DiT-Auswahl bevorzugt weiterhin einen vollständigen Checkpoint mit passendem Modellnamen. Ein unvollständiger gleichnamiger Fund in einem anderen konfigurierten Checkpoint-Root setzt den Status eines vollständigen Fundes nicht mehr zurück.
- Wenn keiner der durchsuchten Roots einen vollständigen ausgewählten DiT-Checkpoint enthält, bleibt der lokale Vorabcheck fail-closed gesperrt.
- Neue Regression kombiniert einen unvollständigen Shard-Ordner aus dem ersten Suchpfad mit einem vollständigen gleichnamigen Modell aus einem weiteren Suchpfad und prüft, dass der CPU-Vorabcheck nicht fälschlich blockiert.
- Die vorhandenen Einzel-Root-Tests für fehlende Shards und den vollständig vorhandenen Shard-Satz bleiben bestehen.

## Leere DiT-Gewichtsdateien nicht als Checkpoint-Nachweis zählen – 28.12.2026

- Die lokale Checkpoint-Prüfung zählt eine unterstützte Modellgewichtsdatei nur noch dann für das DiT-Modell, wenn ihre Dateigröße größer als null Byte ist.
- Damit kann ein leerer Platzhalter `model.safetensors` den lokalen Start-Vorabcheck nicht mehr fälschlich freigeben.
- Eine neue Regression legt eine leere Datei im offiziellen DiT-Modellordner an und bestätigt, dass weder der Modellbericht noch der CPU-Vorabcheck daraus ein verfügbares DiT-Modell ableiten.
- Die Prüfung bleibt read-only; sie liest keine Gewichtungsinhalte, lädt nichts herunter und löst keinen Modellstart oder Songauftrag aus.


## Teilweise Checkpoint-Scans nicht als vollständiges DiT-Modell freigeben – 28.12.2026

- Die Nur-Lese-Diagnose kann bei maximaler Dateianzahl oder Verzeichnistiefe bewusst mit `truncated` enden. Zuvor konnte ein bereits gefundener Gewichtsdatei-Kandidat trotz abgebrochenem Scan als vollständig gelten, falls das Shard-Manifest noch nicht besucht wurde.
- Modellvollständigkeit erfordert jetzt einen vollständig abgeschlossenen Scan ohne Scanfehler. Ein abgeschnittener Scan wird mit `checkpoint_scan_truncated`, ein unlesbarer Scan mit `checkpoint_scan_unreadable` gekennzeichnet; beide Fälle sperren den lokalen Start fail-closed.
- Eine deterministische Regression begrenzt den Scan nach dem ersten Modellgewicht, bevor das vorhandene Shard-Manifest gelesen werden kann. Modellbericht und CPU-Vorabcheck müssen dieses nur teilweise geprüfte Modell ablehnen.
- Die Diagnose bleibt read-only: keine Gewichtsdateien werden gelesen, keine Modelle heruntergeladen oder gestartet und kein Songauftrag ausgelöst. Die Aussage „vollständiger Checkpoint“ ist weiterhin kein Nachweis echter Modellinferenz.


## Ungültige freie-RAM-Messwerte nicht als sichere Startbasis behandeln – 28.12.2026

- Der lokale Diagnosebericht bewertet den freien Arbeitsspeicher jetzt nur bei einem endlichen, nichtnegativen JavaScript-Zahlenwert als bekannt. Fehlende, negative, unendliche und nichtnumerische Angaben werden im Bericht als `null`/„unbekannt“ abgebildet.
- Sowohl der Diagnosebericht als auch der eigentliche Start-Vorabcheck blockieren bei unbekanntem freien RAM ausdrücklich. Damit können Bericht und Startfreigabe keinen widersprüchlichen Status anzeigen.
- `formatReport` zeigt unbekannte RAM-Werte lesbar an, statt `NaN GiB` auszugeben.
- Neue Regressionen prüfen fehlenden Wert, `NaN`, Unendlich, negative Zahl und numerischen String in Bericht, Textausgabe und CPU-Vorabcheck.
- Die Prüfung bleibt read-only und startet weder Modell noch Songgenerierung.


## ACE-Step-Checkpoint-Symlinks auf das konfigurierte Root begrenzen – 28.12.2026

- Die Read-only-Diagnose löst nun den kanonischen Pfad des jeweiligen Checkpoint-Roots sowie von erkannten DiT-Gewichtsdateien und Index-Manifests auf. Ein Datei-Link, dessen Ziel außerhalb des geprüften Roots liegt, wird nicht als DiT-Gewicht akzeptiert.
- Die Prüfung referenzierter Shards löst jeden Zielpfad separat auf und weist externe Ziele ebenfalls zurück. Die spezifischen Ursachen `checkpoint_path_outside_root` und `model_index_shard_outside_root` werden im Modellbericht sichtbar und blockieren den lokalen Start.
- Interne symbolische Links auf Blob-Dateien innerhalb desselben konfigurierten Roots bleiben zulässig; dadurch bleibt das übliche Hugging-Face-Cache-Muster möglich.
- Neue Regressionen simulieren einen externen Modell-Link, einen internen Blob-Link und einen externen Shard-Link. Der erste und dritte Fall müssen fail-closed blockiert, der interne Blob-Link muss akzeptiert werden.
- Es werden weiterhin keine Modellgewichte geöffnet, heruntergeladen oder gestartet. Die Pfadprüfung ist kein Nachweis echter ACE-Step-Inferenz.

## Pflicht-CI-Abschluss für PR-Head `1f698f33e5cda0f2d6dd759cbfbc53c0d647bd1f` – 28.12.2026

- Alle sieben Pflicht-Workflows und alle sieben Jobs sind für exakt diesen PR-Head erfolgreich abgeschlossen: **197/197 beobachtete Schritte**, 0 fehlgeschlagene Jobs.
- Media Studios: [Run 52339537710](https://github.com/haldoaios-Official/HalDo/actions/runs/52339537710) – **30/30 Schritte**, erfolgreich.
- App Inventory / A–Z / Project Catalog: [Run 52339537724](https://github.com/haldoaios-Official/HalDo/actions/runs/52339537724) – **103/103 Schritte**, erfolgreich.
- Experience System: [Run 52339537764](https://github.com/haldoaios-Official/HalDo/actions/runs/52339537764) – **14/14 Schritte**, erfolgreich.
- Shared Control Contract: [Run 52339537754](https://github.com/haldoaios-Official/HalDo/actions/runs/52339537754) – **10/10 Schritte**, erfolgreich.
- Visual Assets: [Run 52339537699](https://github.com/haldoaios-Official/HalDo/actions/runs/52339537699) – **8/8 Schritte**, erfolgreich.
- Windows Music AI Startup: [Run 52339537758](https://github.com/haldoaios-Official/HalDo/actions/runs/52339537758) – **14/14 Schritte**, erfolgreich.
- Cloudflare Worker Foundation: [Run 52339537774](https://github.com/haldoaios-Official/HalDo/actions/runs/52339537774) – **18/18 Schritte**, erfolgreich.
- Der App-Inventory-Lauf bestätigt den Projektkatalog mit **1.088 Einträgen / 1.088 eindeutigen Pfaden**; die geprüften UTF-8-Dateigrößen stimmen bytegenau.
- Die Media-Studios- und Windows-Workflows führen lokale Mock-/Vertrags- und Startregressionen aus. Sie starten kein echtes ACE-Step-DiT-Modell und erzeugen keinen realen Song.
- Lokaler Windows-Nachweis bleibt unverändert: kein DiT-Checkpoint in den geprüften Pfaden, zuletzt 1,62 GB freier RAM. Der offizielle Turbo-DiT-Checkpoint ist 4,79 GB groß. Daher weiterhin kein Download und kein Modellstart auf Verdacht.
- PR #406 bleibt offen und ungemergt. `main` bleibt auf `cebd751614cb25f8a8bb6c75bd902b3062fac46c`; keine Änderung an `main`.

## ACE-Step-Projektwurzel im lokalen Checkpoint-Scan berücksichtigen – 28.12.2026

- Abgleich mit dem aktuellen offiziellen `acestep/model_downloader.py`: ACE-Step löst den Modellordner über `ACESTEP_CHECKPOINTS_DIR` oder `<ACESTEP_PROJECT_ROOT bzw. aktuelle Projektwurzel>/checkpoints` auf. Der HalDo-Windows-Starter wechselt vor dem Serveraufruf in `ACE_STEP_HOME`.
- Die HalDo-Nur-Lese-Diagnose scannt jetzt zusätzlich `ACESTEP_PROJECT_ROOT` bzw. die explizite Projektwurzel; `--project-root` kann einen abweichenden Pfad ohne Umgebungsänderung angeben. Bereits vorhandene ACE_STEP_HOME- und Benutzer-Cache-Suchpfade bleiben erhalten und werden dedupliziert.
- Die normale Textausgabe zeigt jetzt jeden geprüften Checkpoint-Suchpfad sowie Vorhandensein, Dateizahl und Gesamtgröße. Dadurch ist ein Nullbefund nachvollziehbar, ohne den vollständigen JSON-Bericht anfordern zu müssen.
- Regressionen prüfen die benutzerdefinierte ACE-Step-Projektwurzel, das CLI-Argument und die sichere Anzeige der Suchpfade. Die Diagnose bleibt lokal/read-only und liest keine API-Schlüssel, startet nichts und lädt keine Modellgewichte.

## Windows-Nur-Lese-Befund aktualisiert – 28.12.2026

- Neuester vom Nutzer ausgeführter Check: `C:\AI\ACE-Step-1.5` gefunden; Python 3.12.10; PyTorch 2.7.1+cpu; `acestep/api_server.py` auffindbar; keine erkannten Checkpoint-Gewichte; 1,96 GiB freier von 7,85 GiB RAM.
- Während dieses Berichts war die HalDo-Bridge auf `127.0.0.1:8787` erreichbar und die ACE-Step-API auf `127.0.0.1:8001` nicht erreichbar. Anschließend schloss der Nutzer beide CMD-Fenster; ein erneuter Portmesswert nach dem Schließen wurde nicht behauptet.
- Weiterhin kein Modellstart, Download, Songauftrag oder API-Key-Zugriff. Wegen fehlender Modellgewichte und des knappen freien RAMs bleibt lokale Inferenz gesperrt.


## Gezielte Windows-Modellsuche abgeschlossen – 28.12.2026

- Der Nutzer führte die aktuelle Read-only-Diagnose aus PR #406 mit explizitem ACE-Step-Projektroot aus. Python 3.12.10, PyTorch 2.7.1+cpu, ACE-Step-API-Code vorhanden; der konfigurierte DiT-Checkpoint `acestep-v15-turbo` wurde nicht gefunden.
- Die zusätzliche rekursive PowerShell-Suche unter `C:\\AI` prüfte 90 Verzeichnisse, erreichte das Suchlimit von 30.000 Verzeichnissen nicht, meldete 0 nicht lesbare Stellen und fand weder einen bekannten ACE-Step-DiT-Modellordner noch eine unterstützte DiT-Gewichtsdatei. Bewusst ausgenommen waren unter anderem `.venv`, `site-packages`, `node_modules` und `.git`.
- Zusammen mit den zuvor direkt geprüften Standardpfaden `C:\\AI\\ACE-Step-1.5\\checkpoints`, `%USERPROFILE%\\.cache\\ace-step\\checkpoints` und dem spezifischen ACE-Step-Hugging-Face-Cache liegt kein lokaler DiT-Checkpoint-Nachweis vor. Die frühere breite Scan-Variante über `C:\\AI` war abgeschnitten; die gezielte Suche ist die maßgebliche ergänzende Prüfung.
- Letzte RAM-Messung: 2,13 GiB frei von 7,85 GiB; PyTorch ist CPU-only. Kein lokaler Modellstart oder Download; beide Dienste waren bei der Messung geschlossen. Lokale Musikgenerierung bleibt auf diesem Gerät gesperrt.
- Der Remote-GPU-Pfad über HTTPS ist im Repository vorbereitet, aber kein Anbieter wurde ausgewählt oder bereitgestellt. Kein Pod/Server, Secret, Guthaben oder Kosten wurden angelegt. Eine spätere Bereitstellung benötigt eine ausdrückliche Freigabe und eine aktuelle Prüfung der Anbieterpreise, Datenschutz- und Sicherheitsbedingungen.
- Die Nutzerdiagnose wurde nicht als echter Audio-/Inferenznachweis gewertet. Weiterhin erforderlich für eine Freigabe: geladener DiT-Healthcheck, explizit bestätigter echter Instrumentalauftrag, MP3-Ergebnis, vollständiger FFmpeg-Decode, FFprobe-Dauerkontrolle und manuelles Hören.


## Pflicht-CI-Nachweis für Dokumentationsstand `c7479e3` – 28.12.2026

- Der Nutzer bestätigte die gezielte, lokale Nur-Lese-Suche unter `C:\\AI`: **90 Verzeichnisse geprüft, Suchlimit nicht erreicht, 0 nicht lesbare Stellen, keine ACE-Step-DiT-Modellordner und keine erkannten Modellgewichtungsdateien**. Ausgenommen waren bewusst unter anderem `.venv`, `site-packages`, `node_modules` und `.git`.
- Aktuelle lokale ACE-Step-Messung: Python 3.12.10, PyTorch 2.7.1+cpu, API-Code vorhanden, DiT-Hauptmodell `acestep-v15-turbo` fehlt; **2,13 GiB frei von 7,85 GiB RAM**. Beide Loopback-Dienste waren geschlossen. Kein Modellstart und kein Download.
- Für den exakten PR-Head `c7479e36449b9e4766d8d19c53ee3d581a01820a` sind alle sieben Pflicht-Workflows erfolgreich abgeschlossen: **197/197 beobachtete Schritte**, sieben erfolgreiche Jobs, 0 fehlgeschlagene oder übersprungene Schritte.
  - Media Studios: [Run 52352533820](https://github.com/haldoaios-Official/HalDo/actions/runs/52352533820) – **30/30**, einschließlich ACE-Step-/Lyrics-Bridge-Vertrag, read-only Diagnose und 23/23 lokale Audio-Smoke-Regression.
  - App Inventory / A–Z / Project Catalog: [Run 52352533827](https://github.com/haldoaios-Official/HalDo/actions/runs/52352533827) – **103/103**.
  - Experience System: [Run 52352533906](https://github.com/haldoaios-Official/HalDo/actions/runs/52352533906) – **14/14**.
  - Shared Control Contract: [Run 52352533913](https://github.com/haldoaios-Official/HalDo/actions/runs/52352533913) – **10/10**.
  - Visual Assets: [Run 52352533823](https://github.com/haldoaios-Official/HalDo/actions/runs/52352533823) – **8/8**.
  - Windows Music AI Startup: [Run 52352533852](https://github.com/haldoaios-Official/HalDo/actions/runs/52352533852) – **14/14**.
  - Cloudflare Worker Foundation: [Run 52352533866](https://github.com/haldoaios-Official/HalDo/actions/runs/52352533866) – **18/18**.
- Die Media-Studios-Regressions belegen Mock-/Vertrags-, Decoder-, Browser- und Starterverhalten; sie erzeugen keinen echten ACE-Step-Song und belegen keine externe GPU-Inferenz. Für Freigabe bleiben ein tatsächlich geladener DiT-Healthcheck, expliziter echter Instrumentalauftrag, MP3-Ausgabe, FFmpeg-Vollständigkeitsdecode, FFprobe-Dauerabgleich und manuelle Hörprüfung erforderlich.
- Der vorbereitete Remote-GPU-Pfad bleibt unprovisioniert. Weder Anbieter noch Instanz wurden ausgewählt, kein Secret gespeichert, kein Guthaben geladen und keine Kosten ausgelöst.
- PR #406 bleibt offen und ungemergt. `main` bleibt auf `cebd751614cb25f8a8bb6c75bd902b3062fac46c`; kein Merge.


## Remote-ACE-Step: API-Schlüsselschutz vor Bridge-Start nachweisen – 28.12.2026

- Sicherheitsreview des offiziellen ACE-Step-1.5-API-Codes: `/v1/models` verwendet `verify_api_key`; ist serverseitig `ACESTEP_API_KEY` nicht gesetzt, deaktiviert ACE-Step die Authentifizierungsprüfung. Eine reine HTTPS-Origin plus ein lokaler Bearer-Wert beweist daher noch nicht, dass der Server den Schlüssel tatsächlich erzwingt.
- Der HalDo-Remote-PowerShell-Starter führt vor dem Start der Bridge jetzt einen reinen GET-Vorabcheck gegen `/v1/models` aus: zuerst ohne Authorization muss HTTP 401/403 zurückkommen; erst danach wird derselbe Pfad mit Bearer-Header aufgerufen und muss HTTP 200 zurückgeben.
- Automatische HTTP-Redirects sind für den Probe-Client deaktiviert; der Schlüssel wird nur an die zuvor geprüfte HTTPS-Origin gesendet. Antworttexte werden nicht gelesen oder protokolliert. Verbindungsfehler, offener Endpoint, abgelehnter Schlüssel oder Redirect führen fail-closed zum Abbruch, bevor die lokale Bridge startet.
- Der Aufruf erfolgt ausschließlich im tatsächlichen Startzweig. `-ValidateOnly` bleibt ein lokaler Konfigurationscheck ohne Remote-Netzwerkanfrage. Der Smoke-Test ergänzt statische Vertragsprüfungen für Reihenfolge, 401/403-Anonym-Sperre, Bearer-200, Redirect-Sperre und Bridge-Startreihenfolge.
- Es wurde kein Remote-Server kontaktiert, kein Schlüssel verwendet, keine Instanz provisioniert und keine Zahlung ausgelöst. Die Änderung ist durch Windows-CI zu prüfen; eine reale Remote-Verbindung und Modellinferenz bleiben offen.


- Zusätzliche Secret-Redaction-Nachkorrektur: leere Schlüssel und Schlüssel mit CR/LF werden vor dem HTTP-Header-Aufbau abgewiesen. Fehler beim Erstellen des Bearer-Headers werden durch eine feste, schlüsselneutrale Meldung ersetzt; der ursprüngliche .NET-Fehlertext wird nicht ausgegeben. Die Windows-Vertragsprüfung deckt diese fail-closed-Quelleigenschaften ab.


- Zusätzliche Ressourcenhärtung des Remote-Authentifizierungschecks: anonyme und authentifizierte `/v1/models`-Anfragen verwenden jetzt `HttpCompletionOption.ResponseHeadersRead`. Der Probe-Code wertet nur Statuscodes aus und liest/puffert keine Antwortkörper; beide Response-Objekte werden unmittelbar entsorgt. Die Windows-Vertragsprüfung bestätigt die Header-only-Semantik und verbietet Body-Lesewege innerhalb des Auth-Probes.


## Windows-CI-Nachkorrektur für ResponseHeadersRead-Regression – 28.12.2026
- Die Regex des neuen Testzählers wurde ebenfalls auf das exakte Literal des .NET-Enum-Klammerabschlusses korrigiert, sodass beide `ResponseHeadersRead`-Stellen gezählt werden.

- Die erste CI-Ausführung nach der Remote-Auth-Body-Pufferhärtung meldete einen Fehler ausschließlich in der statischen Windows-Testsuche: Nach Umstellung der HttpClient-Aufrufe auf mehrzeilige Argumente suchte die Testassertion noch nach den alten einzeiligen Quellstrings.
- Der Produktionscode und seine Syntaxprüfung blieben davon unberührt. Die Testsuche verwendet nun die Methodeneinstiege `$client.GetAsync(` und `$client.SendAsync(`; zusätzlich verlangt sie genau zwei `ResponseHeadersRead`-Optionen und verbietet Body-Lese-/Pufferwege innerhalb des Auth-Probes.
- Die Windows-CI muss für den neuen exakten Branch-Head erneut erfolgreich abgeschlossen werden; der vorherige Fehllauf wird nicht als bestanden gewertet.


### Fehlerhafte Audio-Providerantworten begrenzt lesen – 28.12.2026

- Der echte Audio-Smoke-Test las den JSON-Fehlerkörper einer nicht erfolgreichen Providerantwort zuvor direkt über `response.json()`. Damit lag dieser Fehlerpfad außerhalb der bereits vorhandenen Stream- und Größenlimits für erfolgreiche MP3- sowie Metadatenantworten.
- Der Generation-Smoke-Test liest solche Fehlerantworten jetzt ebenfalls begrenzt: Ein deklarierter `Content-Length`-Wert über **64 KiB** wird vor dem Stream-Read abgewiesen; ohne beziehungsweise bei zu kleinem Header zählt die tatsächliche Streamgröße. Beim Überschreiten wird der Reader abgebrochen. Nicht-streambare, fehlerhafte oder übergroße Fehlerkörper liefern nur den neutralen HTTP-Fallbackcode; Antwortdetails werden nicht übernommen.
- Eine zusätzliche Regression simuliert eine chunked HTTP-503-Fehlerantwort mit mehr als 64 KiB und prüft den Body-Abbruch sowie den sicheren Diagnosecode. Der Testzähler und die Bridge-README / der Musikstudio-Masterplan wurden auf **24 Szenarien** aktualisiert.
- Die Pflicht-CI für den synchronisierten Folge-Commit muss diese Änderung noch für den exakten Head bestätigen. Ein erfolgreicher Mock-/Vertragstest wäre kein echter ACE-Step-Modelllauf.
- Keine echte Modellinferenz, kein Songauftrag an einen externen Anbieter, kein GPU-Pod und keine Zahlung wurden durch diese Änderung ausgelöst. `main` bleibt unverändert; PR #406 bleibt offen.


### Content-Length-Schnellabbruch für Audio-Providerfehler regressionsgeprüft – 28.12.2026

- Die bestehende 64-KiB-Regression prüfte bereits den Abbruch eines chunked Provider-Fehlerstreams, sobald die tatsächlich gelesenen Bytes das Limit überschreiten.
- Ein zusätzlicher Test deckt jetzt den frühen Abbruch ab: Wenn `Content-Length` bereits mehr als 64 KiB meldet, wird der Provider-Fehlerkörper vor dem ersten `getReader()`-Aufruf abgebrochen. Der Test stellt zusätzlich sicher, dass weder `response.json()` noch ein Stream-Read ausgeführt wird und nur der sichere HTTP-Fallbackcode übrig bleibt.
- Die lokale Generierungsregression umfasst jetzt **25/25 Szenarien**. README und Musikstudio-Masterplan verwenden dieselbe Zahl.
- Project Catalog wird bytegenau synchronisiert; anschließend müssen alle sieben Pflicht-Workflows für den neuen exakten Commit erneut bestehen.
- Keine echte ACE-Step-Inferenz, kein Remote-GPU-Auftrag, keine Bereitstellung und keine Zahlung. `main` bleibt unverändert; PR #406 bleibt offen.


### Verwerfen fehlerhafter Audioantwort-Header gibt Response-Body sofort frei – 28.12.2026

- Die MP3-Prüfung las den Antwortkörper erst nach MIME-, CORS-Origin-, Provider- und Dauerprüfung. Bei einem ungültigen Header wurde die Antwort zuvor zwar korrekt als Fehler abgewiesen, der noch offene Response-Body aber nicht ausdrücklich abgebrochen.
- Die vier frühen Ablehnungszweige rufen jetzt den gemeinsamen `cancelResponseBody()`-Pfad auf. Es werden weder `getReader()` noch `arrayBuffer()` aufgerufen; der nicht vertrauenswürdige Audio-Body wird unmittelbar verworfen.
- Vier Regressionen simulieren MIME-, Origin-, Provider- und Dauer-Headerfehler. Sie prüfen den Body-Abbruch, null Stream-Reads, null ArrayBuffer-Pufferungen und den unveränderten spezifischen Diagnosecode.
- Die lokale Generierungsregression umfasst jetzt **29/29 Szenarien**. Bridge-README und Musikstudio-Masterplan wurden auf denselben Stand gebracht; Project Catalog wird bytegenau synchronisiert.
- Die vollständige Pflicht-CI für den neuen exakten Head muss erneut erfolgreich sein. Diese Tests erzeugen keine echte ACE-Step-Inferenz und keinen externen Songauftrag. Kein GPU-Server und keine Zahlung. `main` bleibt unverändert; PR #406 bleibt offen.


### Gemeinsamer ACE-Step-Provider begrenzt Submit-/Poll-JSON – 28.12.2026

- Die gemeinsame Providerdatei `worker/providers/ace-step.js` verwendete für die erfolgreichen Antworten von `POST /release_task` und `POST /query_result` bisher direkt `response.json()`. Damit waren Task-ID- und Poll-Metadaten nicht an die schon bestehenden Audio-/Bridge-Größenlimits gebunden.
- Beide JSON-Antworttypen werden jetzt vor dem Parsing auf maximal **512 KiB** begrenzt. Ein zu großer deklarierter `Content-Length`-Header führt vor dem Stream-Read zum Abbruch; zusätzlich wird die tatsächlich gelesene Streamgröße gezählt. Nicht-streambare Antworten, zu große Bodies, nicht erfolgreiche HTTP-Status und falscher MIME-Typ werden ohne unbeschränktes JSON-Parsing abgewiesen. Ein während des Stream-Lesens ausgelöstes Abort-/Timeout-Signal bleibt als `AbortError` erhalten und wird nicht fälschlich als ungültiges JSON gemeldet.
- Die neue Provider-Regression prüft den Header-Schnellabbruch, den tatsächlichen Stream-Abbruch, den nicht-streambaren Fall sowie das Verwerfen von HTTP-Fehler- und ungültigen MIME-Bodies. Der Provider-Vertrag umfasst jetzt **9/9 Gruppen**.
- Derselbe Providerkern wird von der lokalen HalDo-Bridge und vom Cloudflare-Worker verwendet. Damit gilt ein gemeinsames JSON-Limit statt zweier unterschiedlicher Submit-/Poll-Implementierungen.
- Die neue Pflicht-CI muss den exakten Folgestand noch vollständig prüfen. Es wurde keine echte ACE-Step-Inferenz und kein externer Songauftrag gestartet. Kein GPU-Server und keine Zahlung. `main` bleibt unverändert; PR #406 bleibt offen.


### Optionalen 5Hz-Language-Model-Init-Response-Body begrenzen – 28.12.2026

- Der optionale lokale ACE-Step-`POST /v1/init`-Pfad las seine Antwort bisher direkt mit `response.json()`. Das konnte auch bei einer fehlerhaften oder ungewöhnlich großen Providerantwort Speicher unnötig belegen; außerdem wurde ein erfolgreicher HTTP-Status mit nicht parsebarem Body nicht streng genug als Antwortfehler behandelt.
- Der Pfad nutzt jetzt `readBoundedResponseText()` und das bestehende Limit von **512 KiB**. Ein zu großer deklarierter `Content-Length`-Wert wird vor dem Stream-Read abgewiesen; zusätzlich zählt der Reader die tatsächlich übertragenen Bytes. Nicht erfolgreiche HTTP-Status, falscher MIME-Typ, nicht-streambare und übergroße Antworten sowie ungültiges JSON werden mit stabilen Diagnosecodes abgewiesen.
- Die Modellinitialisierung wird nur fortgesetzt, wenn eine gültige JSON-Antwort empfangen wurde; anschließend muss der bereits vorhandene Healthcheck das angeforderte geladene 5Hz-Modell bestätigen.
- Die lokale Bridge-Regression deckt deklarierte und chunked Übergrößen, fehlerhaftes JSON, falschen MIME-Typ und HTTP-Fehler ab. Nach jedem abgewiesenen Fall wird ein erfolgreicher Retry geprüft, damit keine Initialisierungs-Sperre hängen bleibt.
- Die aktualisierte Pflicht-CI muss den exakten Folgestand noch vollständig bestätigen. Die Änderungen verwenden ausschließlich lokale Mock-Server, keine echte Modellinferenz und keinen Songauftrag. Kein GPU-Server und keine Zahlung. `main` bleibt unverändert; PR #406 bleibt offen.

### Healthcheck-Antwort der Readiness-Diagnose vor dem JSON-Parsing begrenzen – 29.12.2026

- Bei der Nachprüfung wurde festgestellt, dass `scripts/check-haldo-music-ai-readiness.mjs` die lokale `/health`-Antwort zunächst vollständig mit `response.text()` einlas und erst danach die 128-KiB-Grenze prüfte. Die bisherige Größenprüfung verhinderte daher keine große temporäre Speicherbelegung.
- Der Readiness-Client prüft nun `Content-Length` vor dem ersten Lesezugriff und zählt zusätzlich die tatsächlichen Bytes im Stream. Bei mehr als 128 KiB wird der Body abgebrochen; nicht-streambare bzw. fehlerhafte Antworten werden fail-closed mit stabilen Diagnosecodes behandelt. Ein Abort des Healthchecks bleibt weiterhin als Timeout erkennbar.
- Zwei neue Regressionen prüfen den frühen Header-Abbruch ohne `getReader()`/`text()` sowie den kumulativen Abbruch eines chunked Antwortstroms ohne Größenheader. Beide Fälle dürfen weder JSON-Parsing noch eine erfolgreiche Modellbereitschaft auslösen.
- Bridge-README und Project Catalog dokumentieren bzw. führen die geänderten Dateien; die UTF-8-Bytegrößen werden mit dem Commit bytegenau synchronisiert. Die bestehende Readiness-Regression wird damit von 11 auf 13 Prüfungen erweitert.
- Diese Tests verwenden lokale synthetische Antworten. Sie belegen weder ein geladenes ACE-Step-Modell noch einen echten GPU-Handshake oder eine Songgenerierung. Keine Instanz wurde provisioniert und keine Zahlung ausgelöst. `main` bleibt unverändert; PR #406 bleibt offen.

### ACE-Step-Audio-Download schließt Fehler- und Abbruch-Bodies – 29.12.2026

- Die Nachprüfung des gemeinsamen Download-Adapters ergab drei frühe Fehlerpfade, in denen ein Upstream-Response bereits vor der eigentlichen Audio-Stream-Verarbeitung verworfen wurde, ohne den Body ausdrücklich zu schließen: HTTP-Fehlerantworten, ein bereits ausgelöstes Abort-Signal nach dem Fetch sowie ein nicht-streambarer Body.
- Alle drei Pfade rufen nun den gemeinsamen Response-Cancel-Helfer auf. Nicht-streambare Bodies erhalten keinen `arrayBuffer()`-Fallback; HTTP-Fehlerdetails werden nicht eingelesen. Der bestehende MP3-/Audio-Stream-Leser bleibt auf die konfigurierte Byteobergrenze beschränkt.
- Drei Regressionen innerhalb des bestehenden ACE-Step-Provider-Vertragstests prüfen Body-Cancel bei HTTP 503 ohne Reader-Aufruf, Cancel bei nicht-streambarem Body ohne ArrayBuffer-Pufferung sowie Cancel bei Abort unmittelbar nach Rückgabe des Fetch-Responses. Der bestehende Vertrag bleibt bei **9/9 Testgruppen**, erweitert um diese drei Download-Randfälle.
- Bridge-README, Projekt-Worklog und Project Catalog werden aktualisiert; die Byte-Größen aller geänderten Dateien werden synchronisiert. Die Pflicht-CI für den neuen exakten Commit muss vollständig erneut bestehen.
- Tests verwenden ausschließlich lokale Mock-Responses. Kein echter ACE-Step-Server, keine GPU, keine Modellinferenz und kein Songauftrag wurden verwendet. Keine Instanz wurde provisioniert, keine Zahlung ausgelöst. `main` bleibt unverändert; PR #406 bleibt offen.


### Verifizierter 0-€-Musikweg über ACE-Step v1.5 XL im Browser – 30.12.2026

- Die offizielle ACE-Music-Produktseite und die Free-Tier-Hilfe wurden geprüft: **ACE-Step v1.5 XL** wird im Browser ohne Generierung-Credits angeboten; unterstützte MP3-Downloads sind auch im Free-Tarif verfügbar. Der Weg verlangt ein ACE-Music-Konto und die ausdrückliche Auswahl des Modells im Create-Modellwähler.
- Die kostenlose Browseroberfläche ist strikt von der Entwickler-API getrennt. Die offizielle ACE-Music-API-Seite beschreibt Pay-as-you-go mit aufgeladenem API-Guthaben. Unter dem bestätigten Kostenlimit **0 €** wird daher kein ACE-Music-API-Key erstellt, kein API-Guthaben geladen und kein API-Request ausgelöst.
- Die separate Hugging-Face-ZeroGPU-Demo wird wegen kontogebundener GPU-Zeitkontingente nicht als automatischer HalDo-Provider eingerichtet. Keine tokenbasierte Anfrage und kein GPU-Job.
- Der freigegebene Übergangsweg lautet ausschließlich: Free-Tarif → im Create-Bereich ausdrücklich ACE-Step v1.5 XL → vor dem Start Modellname und 0-Credit-Anzeige kontrollieren → MP3 herunterladen → lokal in HalDo Musik Studio importieren. Video-/Melodie-/Notenreferenzen und kostenpflichtige Zusatzfunktionen bleiben außerhalb dieses 0-€-Tests.
- HalDo kann die importierte Datei auf der bereits vorhandenen lokalen Audio-/Projektstrecke weiterbearbeiten. Das ist eine manuelle externe Browserintegration, **keine native ACE-Step-Inferenz innerhalb von HalDo** und kein Beleg für einen kostenlosen API-Endpunkt.
- Es wurde bei dieser Recherche keine Anmeldung vorgenommen, kein Konto geändert, keine Generierungsanfrage gesendet, kein API-Key erstellt, kein GPU-Kontingent verbraucht und keine Zahlung ausgelöst. `main` bleibt unverändert; PR #406 bleibt offen.
- Quellen: https://acemusic.ai/ace-step/ · https://acemusic.ai/help/articles/make-songs-for-free/ · https://acemusic.ai/music-api/ · https://acemusic.ai/terms/

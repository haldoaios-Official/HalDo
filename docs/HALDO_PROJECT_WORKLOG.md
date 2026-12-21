# HalDo Projekt-Arbeitsjournal

## 2026-12-21 – PR #288: CSRF-geschützter Widerruf der eigenen Session

- Worker-Route `POST /api/haldo/account/v1/session/logout` ergänzt. Sie prüft same-origin, die aktuelle Session per SHA-256-Hash und den CSRF-Header gegen `sessions.csrf_token_hash`.
- Nur die aus der aktiven Session gelesene `session_id` und `user_id` werden im bedingten D1-Update verwendet. Der Client kann keine fremde Session-ID oder User-ID zum Widerruf angeben.
- Fehlende/fehlerhafte/falsche CSRF-Tokens, fremde/fehlende Origin, fehlende/abgelaufene/widerrufene Sessions, falsche Methode und D1-Fehler dürfen keinen erfolgreichen Widerruf auslösen.
- Erfolgreicher Logout widerruft die aktuelle Session und löscht das HttpOnly-/Secure-/SameSite-Lax-`__Host-haldo_session`-Cookie ohne Domain-Attribut.
- Worker-Testdouble prüft den Widerruf, die Bindparameter und dass die alte Session danach keinen Tenant-Kontext mehr lesen kann.
- Keine D1-Bindung, keine Session-/CSRF-Ausgabe, keine Login-/Logout-UI, keine Remote-Migration und kein Deployment. Der Endpunkt bleibt ohne D1 fail-closed; echter D1-End-to-End-Test bleibt offen.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**



## 2026-12-21 – PR #288: erster serverseitiger Tenant-Lesezugriff als fail-closed Grundlage

- Der Worker erhält `GET /api/haldo/account/v1/tenants/{tenantId}` als eng begrenzten, read-only Zugriff.
- Die Session wird nicht aus Client-IDs abgeleitet: Das opaque Cookie-Token wird SHA-256-gehasht und ausschließlich gegen `sessions.session_token_hash` geprüft. Die Abfrage verlangt eine nicht widerrufene, nicht abgelaufene Session und ein aktives Konto.
- Die Tenant-Abfrage verwendet ausschließlich die `user_id` der serverseitig gefundenen Session sowie die vom Client angeforderte Tenant-ID als Selektor. Nur aktive Mitgliedschaft plus aktiver Tenant liefern eine Antwort; unbekannte/fremde Tenants sind gleichermaßen 404.
- Origin, fehlende/fehlerhafte/duplizierte Cookies, abgelaufene/widerrufene Sessions, suspendierte Konten/Tenants, widerrufene Memberships und D1-Fehler werden fail-closed geprüft. Der Response enthält nur minimale Tenant-Metadaten und ist `no-store`.
- Die neue Worker-Regression nutzt einen D1-Testdouble. Sie belegt die Guards und SQL-Bindparameter, aber keine echte D1-Integration, keinen Login, keine Sessionausgabe und keine Produktionsisolation.
- Keine D1-Bindung, keine Cloudflare-Datenbank, keine Registrierung/Login-/Logout-/CSRF-Laufzeit und kein Deployment werden durch diese Änderung aktiviert. Ohne D1-Binding bleibt der Endpunkt HTTP 503; Jarvis und Musik bleiben ebenfalls fail-closed.
- Freigabegrenze: vor einer echten D1-Bindung sind Session-Ausstellung/Widerruf, CSRF, Rollen-/Ressourcenrechte, zwei echte Konten/Tenants, Staging und unabhängige Sicherheitsprüfung offen.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


Dieses Journal ist der fortlaufende, datierte Projektstand. Neue Anforderungen und technische Änderungen werden hier ergänzt, damit der Wissensstand nicht nur im Chat liegt.


## 2026-12-21 – PR #288: gemeinsame Professional-Suite-Evidenz auf 52b79b1

- Vollständige PR-CI auf `52b79b10805ae1b64a98eea02a8ac9a13498d436`: **21/21 Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv.
- Inventory-Audit: 82/82 Schritte, einschließlich Acceptance-Gate und bytegenauem Project-Catalog-Abgleich.
- DataVault/Professional Suite: 68/68 gemeinsame Chromium-Checks. Der 5.001-Datensatz-Backup-Import wird vor KDF/IndexedDB abgewiesen; gültiger Retry funktioniert. Das isolierte Zwei-Tab-Rennen bei 4.999 Datensätzen endet mit einem erfolgreichen Insert, einer expliziten Ablehnung und exakt 5.000 Datensätzen in beiden Tabs.
- Die Evidenz für `data-vault`, `anwaelte-pro`, `gesetze-pro` und `logo-patent-pro` wurde auf diesen gemeinsamen 68/68-Lauf gepinnt. Der Checkzähler beschreibt **eine integrierte Suite**, keine 68 App-exklusiven Assertions je Eintrag. Alle vier bleiben `partial`; jedes der neun Release-Gates bleibt offen.
- Weitere aktuelle Belege auf demselben Test-Head: Atemtrainer 8/8; Travel Planner + Packing 17/17; QR Studio 9/9; QR Sticker 6/6; Documents Pro 8/8; Arztbuch-Dokumente 10/10; Colorful Anatomy 34/34 und 179/179 GLB-Teile; Anatomy Source-Space 34/34 bei 15/15 Workflow-Schritten; NVDA 29/29 echte Sprachansagen und 31/31 Gesamtchecks.
- Das persönliche Porträt wurde als 240×320-Bild dekodiert. Anatomy-/QR-GitHub-Pages-Smokes sind read-only und betreffen nur die bereits veröffentlichte `main`-Seite.
- Diese Nachtragsänderung synchronisiert Tests, Acceptance-Evidenz, Dokumentation und Project-Catalog. Keine App-Runtime wurde verändert. Der separat ausgewiesene Produktcode-Test-Head bleibt `56f277daf3518fa01a91581e0e056a4d62f5c08e`.
- Branchvergleich: `main` `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR-Branch 317 Commits voraus, 0 dahinter. PR #288 bleibt Open / Draft / ungemergt; kein Merge, Deployment oder Produktfreigabe.
- Offener Produktstatus unverändert: 0 vollständig akzeptierte Apps, 18 partial und 82 appspezifische Abnahmen offen; die neun Gates bleiben bei allen 18 Teilnachweisen offen.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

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

## 2026-12-19 – Professional Suite / DataVault auf aktuellem Main
- PR #292 (sichere API-/Provider-Grundlage) und PR #291 (Voice-/Clone-Isolation) sind bereits in `main` integriert. Der Professional-Suite-Kandidat aus PR #288 wird nicht aus seinem veralteten Main-Snapshot pauschal gemerged, sondern dateiweise auf die aktuelle Shell portiert.
- Neue Module: gemeinsamer lokaler DataVault mit AES-GCM-256 / PBKDF2-SHA-256, Anwälte, Gesetze und Logo/Patent. Bestehende `app-registry`-ID bleibt der einzige AppStore-Einstieg.
- Erwarteter A–Z-Stand nach Port: 100 Registry-Apps, 139 eindeutige Zuordnungen, 39 offene Plan-IDs, 236 unbenannte Sollplätze. Die vier neuen Apps bleiben bis zur eigenen Chromium-CI-Abnahme `unverified`.
- DataVault-Schlüssel sind nur im Arbeitsspeicher; die Nutzdaten liegen lokal verschlüsselt in IndexedDB. Same-Origin-Namespace ist keine harte Sandbox, Tenant- oder Autorisierungsgrenze. Kein produktiver Multi-User-Vault wird behauptet.
- Anwälte-/Gesetze-/Logo-Patent-Apps sind lokale Organisations- und Entwurfswerkzeuge. Keine Rechtsberatung, amtliche Einreichung, Trademark-Clearance oder Markenfreigabe.

### DataVault: tab-lokaler pagehide-Schutz – 19.12.2026
- `pagehide` entfernt den Arbeitsschlüssel und entschlüsselte Ansichten nur im betroffenen Tab. Die vorherige Weiterleitung auf `lockAll()` hätte durch `BroadcastChannel` auch andere weiterhin aktive Tabs gesperrt; das ist für tab-lokale Schlüssel nicht das beabsichtigte Verhalten.
- Das ausdrücklich manuelle globale Sperren und das Löschen des Tresors bleiben weiterhin tabübergreifende Ereignisse. Der Professional-Suite-Chromiumvertrag prüft jetzt beide Pfade: pagehide bleibt lokal, manuelles `lockAll()` sperrt andere Tabs.

### DataVault / Fach-App-Screenreader-Beschriftungen – 19.12.2026
- Die Suchfelder im gemeinsamen DataVault und in den professionellen Arbeitsbereichen haben jetzt explizite, eindeutige zugängliche Namen statt ausschließlich visueller Platzhalter.
- Löschaktionen nennen im zugänglichen Namen den konkreten Datensatz; die sichtbare Kurzbeschriftung „Löschen“ bleibt kompakt.
- Der echte Haupt-Shell-/Chromium-Vertrag prüft die Suche als Searchbox und die datensatzbezogenen Löschaktionen über ihre Accessible Names. Es werden ausschließlich synthetische Testdatensätze verwendet.
- Diese Änderung ist eine Bedienbarkeits-/Screenreader-Verbesserung; sie behauptet keine vollständige WCAG-Konformität oder externe NVDA-Gerätefreigabe.

### DataVault-Formulare und App-Aktionen – 19.12.2026
- Passwort-, Backup-Datei-, Titel- und Inhaltsfelder im DataVault sind jetzt eindeutig über Label/ID verbunden. Die IDs werden je Fenster aus einer eindeutigen Fensterkennung abgeleitet, damit mehrere gleichzeitig geöffnete Tresorfenster keine Label-Kollisionen erzeugen.
- AppStore-Startknöpfe und Gesetzes-Merkaktionen tragen app-/gesetzesspezifische zugängliche Namen; die Gesetzes-Suche hat einen eigenen Accessible Name.
- Der Chromium-Vertrag prüft diese Namen/Labels im tatsächlichen Haupt-Shell-Kontext zusätzlich zu den vorherigen DataVault- und Fach-App-Such-/Löschprüfungen.

### DataVault-Metadaten-Leserace – 19.12.2026
- `list()` bindet eine laufende IndexedDB-Metadatenabfrage an den beim Start aktiven Arbeitsschlüssel und dessen Sperr-Epoch.
- Trifft eine lokale oder tabübergreifende Sperre vor Rückgabe der Liste ein, wird die Abfrage abgelehnt und liefert keine veralteten Datensatz-Metadaten an den Aufrufer.
- Der Chromium-Vertrag startet eine echte asynchrone IndexedDB-Listenabfrage und sperrt den Tresor unmittelbar im selben Browser-Task. Die nachfolgende Promise-Auflösung muss die Sperre erkennen und die Liste ablehnen.


## PR #288 – Professional Suite/DataVault: CI-Abschluss und Teilnachweise – 19.12.2026

### Vollständiger Lauf auf dem Code-Head
- Exakter Code-Head `2f54cc2d21bf1d50dbbe1876161598b8a7f1b263`: alle **19/19** Pull-Request-Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv. PR #288 bleibt Open · Draft · ungemergt; `main` ist durch diese PR-Arbeit unverändert.
- Echter Haupt-Shell-/Chromium-Vertrag für DataVault und Professional Suite: **31/31** Assertions ([Run #50546441124](https://github.com/haldoaios-Official/HalDo/actions/runs/50546441124)).
- 3D-Anatomie: **34/34** Browserchecks; zusammengesetzter Skelett-Viewer **179/179 GLB-Teile** ([Run #50546441274](https://github.com/haldoaios-Official/HalDo/actions/runs/50546441274)).
- NVDA: **29/29 echte Sprachansagen**, **30/30 Gesamtprüfungen** über acht Apps ([Run #50546441146](https://github.com/haldoaios-Official/HalDo/actions/runs/50546441146)). Das ist kein physischer Hörtest über private Lautsprecher/Kopfhörer.
- Pages-Smokes Anatomie 7/7, QR Studio 9/9 und QR Sticker 6/6 sind Read-only-Prüfungen der veröffentlichten `main`-Website und kein PR-Branch-Deploy.

### Zentrale App-Abnahme synchronisiert
- Vier neue, app-spezifische `partial`-Einträge in `app-acceptance-evidence.json`: `data-vault`, `anwaelte-pro`, `gesetze-pro`, `logo-patent-pro`. Jeder Eintrag referenziert den gemeinsamen 31/31-Testlauf, nennt aber nur die für diese App belegten Scopes.
- Gesamtstand des PR-Kandidaten: **0 vollständig akzeptierte Apps, 14 partial, 86 Apps mit individuellen Abnahmepunkten offen**. Alle neun Release-Gates bleiben für jede der 14 Teilnachweis-Apps offen.
- Der vorherige PR-#289-Kandidatennachweis wurde unter `mergedPr289CandidateVerification` als historischer Snapshot erhalten; der neue `currentPrCandidateVerification` bezieht sich auf PR #288.
- DataVault bleibt ein lokaler Same-Origin-Dienst ohne harte Plugin-/Tenant-Isolation, Cloud-Sync oder Schlüssel-Recovery. Anwälte und Gesetze sind keine Rechtsberatung; Logo/Patent führt keine Kollisionsprüfung oder Anmeldung aus.
- Der erfolgreiche CI- und Browserlauf ist ein begrenzter technischer Teilnachweis, keine Produktfreigabe, kein Merge und kein Deployment.

### Nächste Freigabegrenze
- Die neuen vier Apps bleiben `partial`; kein einzelnes Release-Gate wird aufgrund des 31/31-Laufs geschlossen.
- Nach Evidenz-/Dokumentationsänderungen müssen Projektkatalog und vollständige CI erneut auf dem neuen Head geprüft werden.


### NVDA Speech Viewer – begrenzte Windows-Nachrichten – 19.12.2026
- Fehlerbild: Der Windows-NVDA-Lauf auf PR-Head `49a94ef` bestand zunächst die acht App-Formular-/Keyboard-/Mobile-Prüfungen mit 45/45, verfehlte danach aber beim Emoji-Pro-Passphrase-Feld die sichtbare Speech-Viewer-Bestätigung. Im Protokoll stand ein temporärer `powershell.exe ETIMEDOUT`; vorhergehende acht Sprachansagen waren bestätigt. Der Retry wurde separat gestartet.
- Technische Härtung: Der native Speech-Viewer-Leser verwendete synchrone `SendMessage`-Aufrufe gegen ein Fenster außerhalb des Testprozesses ohne eigenes Abbruchlimit. Diese vier Text-/Längenabfragen verwenden jetzt `SendMessageTimeoutW` mit `SMTO_ABORTIFHUNG | SMTO_ERRORONEXIT` und einer Obergrenze von 1.500 ms. Ein blockierter RichEdit-Thread kann dadurch den NVDA-Leser nicht mehr unbegrenzt festhalten; Fehler werden als Diagnose zurückgegeben, nicht als erfolgreiche Textansage gewertet.
- Regression: `scripts/test-nvda-screenreader.mjs` prüft statisch, dass der Leser die Timeout-API nutzt, `SMTO_ABORTIFHUNG` setzt, das 1.500-ms-Limit enthält und keine unbeschränkten `SendMessage`-Aufrufe mehr enthält.
- Diese Änderung ist ein Reader-/Teststabilitäts-Fix. Sie bestätigt noch keine neue NVDA-Ansage; dafür ist ein frischer Windows-NVDA-Lauf auf dem neuen Commit erforderlich. Kein Release-Gate wird dadurch geschlossen.


### NVDA-Regression – Testinitialisierung geordnet – 19.12.2026
- Bei statischer Review der neuen Reader-Sicherheitsassertions erkannt: Der PASS-Helper verwendete die Prüfliste vor deren Initialisierung.
- Korrektur: Assertions werden erst ausgeführt, nachdem `checks` angelegt und der PASS-Helper verfügbar ist. Die eigentliche Reader-Grenze bleibt unverändert: `SendMessageTimeoutW`, `SMTO_ABORTIFHUNG`, max. 1.500 ms und kein ungebundener `SendMessage`-Aufruf.
- Die Korrektur muss im frischen NVDA-Lauf auf dem neuen Commit bestätigt werden; ältere 29/29-Sprachansagen gehören zum vorherigen Reader-Head.

### NVDA-Regression – Gesamtprüfzahl nach echter Windows-Ausführung korrigiert – 20.12.2026
- Frischer Windows-Lauf für PR-Head `e1d47135fa952a3dd1e3dfc548c1ffd9360ee85b` (Run `50550292535`): 18 von 19 Workflows waren erfolgreich. Der Inventar-Audit-Workflow (`50550292582`) und der Anatomie-Workflow (`50550292484`) bestanden.
- Die echte NVDA-Sitzung bestätigte alle **29/29 Sprachansagen** im NVDA-Sprachmodul und im sichtbaren Speech Viewer; auch der JavaScript-Fehlercheck bestand. Der Workflow schlug ausschließlich an der abschließenden Zähl-Assertion fehl: `checks.length` war 31, die Assertion erwartete noch 30.
- Ursache: Seit dem Reader-Fix zählt zusätzlich ein eigener PASS-Eintrag für die statische Absicherung gegen blockierende Speech-Viewer-Nachrichten. Die korrekte Gesamtzahl lautet damit 29 Sprachansagen + 1 Reader-Sicherheitsprüfung + 1 JavaScript-Fehlerprüfung = **31 Checks**.
- Korrektur: Die Schluss-Assertion und ihre Fehlermeldung verlangen jetzt ausdrücklich 31 Checks und erklären die drei Bestandteile. Die Erwartung von exakt 29 tatsächlichen Sprachansagen bleibt unverändert.
- Der Windows-Lauf hat keine Produktfunktionen verändert und schließt kein App-Abnahme- oder Release-Gate. Die Korrektur benötigt einen neuen vollständigen CI-Lauf auf dem folgenden PR-Head; bis dahin gilt der NVDA-Workflow nicht als grün.

### PR #288 – vollständige 19/19-CI-Evidenz und Kandidaten-Snapshot synchronisiert – 20.12.2026
- Exakter PR-Code-Head `4a89e8ddeeda002fb852aef41f372486fcfec9a3`: alle **19/19 PR-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. PR #288 bleibt Open/Draft/ungemergt; der Branch ist 157 Commits vor und 0 hinter `main`.
- Windows-NVDA-Run `50553317675`: **29/29 echte Sprachansagen** sowie **31/31 Gesamtprüfungen** bestanden. Die 31 setzen sich aus 29 Sprachansagen, einem statischen Reader-Sicherheitscheck für begrenzte Speech-Viewer-Nachrichten und einem JavaScript-Fehlercheck zusammen.
- Colorful-Anatomy-Run `50553317658`: **34/34** kanonische Browserprüfungen; persönliches 240×320-Porträt, responsive Ansichten, Human-Atlas-Layer und Quellenintegrität geprüft. Der zusammengesetzte Skelett-Viewer lädt **179/179 lokale GLB-Teile**. Keine klinische Validierung.
- Inventar-Audit-Run `50553317721`: vollständiger erfolgreicher Workflow mit **82/82 Schritten**. Darin u. a. DataVault/Professional Suite **31/31**, Breathing **8/8**, Travel Planner/Packing **17/17**, QR Studio **9/9**, QR Sticker **6/6**, Documents Pro **8/8** sowie Arztbuch Dokumente/Einwilligungen/Überweisungen **10/10**. GitHub-Pages-Smokes (Anatomie 7/7, QR Studio 9/9, QR Sticker 6/6) sind lesend und beziehen sich auf die bereits veröffentlichte `main`-Seite.
- `app-acceptance-evidence.json` wurde auf diesen exakten Commit und die 19 konkreten Workflow-URLs synchronisiert. Die vier gemeinsamen Professional-Suite-Teilnachweise sowie die aktuellen Anatomie- und NVDA-Suite-Referenzen verlinken nun ihre tatsächlichen Runs.
- Produktstatus unverändert konservativ: **0 vollständig akzeptierte Apps, 14 partial, 86 Apps mit Abnahmepunkten offen**. Für alle 14 Teilnachweis-Apps bleiben alle neun individuellen Release-Gates offen. Der Branch wurde nicht deployed und nicht in `main` gemergt.
- Projektkatalog wurde nach Bytegrößenänderungen synchronisiert. Diese Evidenz-/Dokumentationsänderung ist selbst ein neuer PR-Commit und benötigt deshalb einen neuen vollständigen CI-Lauf, bevor der neue Head wieder als vollständig grün gelten darf.

### Abnahme-Validator – historisierte PR-#289-Referenzen getrennt gehalten – 20.12.2026
- Der erste Metadaten-CI-Lauf auf `5c13e96` stoppte im Acceptance-Gate-Validator, weil einige App-Suite-Referenzen aus dem bereits gemergten PR #289 bewusst fest an dessen historischen Commit `892e923` und Runs `50512745xxx` gebunden sind. Diese historischen Belege dürfen nicht mit PR-#288-Läufen überschrieben werden.
- Korrektur der Evidenzzuordnung: Historische PR-#289-Suite-Verweise (Anatomie, NVDA und Live-Pages-Smokes) bleiben unverändert. Nur die vier Professional-Suite-Teilnachweise, die tatsächlich zu PR #288 gehören, verweisen auf den bestätigten PR-#288-Code-Head `4a89e8d` und den neuen Inventar-Audit-Run. Der aktuelle PR-Kandidatensnapshot bleibt auf dem vollständig grünen Code-Head `4a89e8d` verankert; der neue Dokumentations-/Evidenz-Head muss seinen eigenen CI-Lauf noch bestehen.
- Der Validator `scripts/test-app-acceptance-gate.mjs` wurde synchronisiert: Er prüft den aktuellen PR-Code-Head und die vier Professional-Suite-Referenzen gegen den PR-#288-Snapshot, während die historische PR-#289-Validierung unverändert bleibt.
- Der Fehler betraf ausschließlich die Nachweiszuordnung/harte Commit-Erwartungen; es gab keine geänderte App-Laufzeitlogik. Neuer vollständiger CI-Lauf erforderlich; keine Produktfreigabe wird dadurch automatisch erteilt.

### Acceptance-Gate-Fix – geprüften PR-Code-Head unverändert referenzieren – 20.12.2026
- Korrekte Kandidatenbindung: `currentPrCandidateVerification.codeTestedCommit` bleibt auf `4a89e8ddeeda002fb852aef41f372486fcfec9a3`, dem exakten PR-#288-Code-Head mit bestätigten 19/19 erfolgreichen Workflows. Der spätere Commit `5c13e96` enthielt nur Evidenz-/Dokumentationsänderungen und hatte einen fehlerhaften Acceptance-Gate-Lauf; er wird nicht als vollständig grün ausgegeben.
- Nur `data-vault`, `anwaelte-pro`, `gesetze-pro` und `logo-patent-pro` tragen aktualisierte PR-#288-Suite-Verweise: Commit `4a89e8d`, gemeinsamer Inventar-Audit-Run `50553317721`. Historische PR-#289-Verweise in Anatomie-, NVDA- und Live-Pages-Suiten bleiben auf ihren ursprünglich geprüften Commits/Runs erhalten.
- Der Acceptance-Gate-Validator ist auf die korrekte PR-#288-Zuordnung synchronisiert: Code-Test-Commit `4a89e8d`, Professional-Suite-Commit `4a89e8d` und Inventar-Audit-Run `50553317721`. Die historische PR-#289-Prüfung bleibt unverändert.
- Der Produktstatus bleibt 0 accepted / 14 partial / 86 offen; kein Gate wurde geschlossen. Der neue Dokumentations-/Validator-Commit benötigt eine eigene vollständige CI-Bestätigung.


### Main-Synchronisierung nach PR #295 – 20.12.2026
- Der aktuelle `main`-Commit `b5e6d7bbf926f7dbc67239cb516439445d20937c` übernimmt ausschließlich die separat geprüfte NVDA-Speech-Viewer-Timeout-Härtung aus PR #295.
- `scripts/read-nvda-speech-viewer.ps1` und `scripts/test-nvda-screenreader.mjs` besitzen auf `main` und dem PR-#288-Head `55c97ad` identische Git-Blob-SHAs; die Codeänderung muss daher nicht erneut aufgelöst werden.
- Dieser Branch-Sync erhält die vollständigen Professional-Suite-Änderungen und deren historischen Evidenzstand. Der Worklog hält den neuen Main-Merge fest; die Dateigröße im Projektkatalog wird bytegenau aktualisiert.
- Die Synchronisierung ist keine Freigabe der Professional Suite. DataVault bleibt ein Same-Origin-Dienst ohne harte Mandantentrennung; alle individuellen App-Abnahme- und Release-Gates bleiben offen.


### PR #288 – vollständiger CI-Nachweis nach Main-Synchronisierung – 20.12.2026
- Exakter synchronisierter PR-Head: `3ebd3b4e3eacf66631212335e72ddca0a3c76b78`. Der Branch enthält den neuen Main-Merge `b5e6d7bbf926f7dbc67239cb516439445d20937c` und ist 161 Commits voraus, 0 Commits hinter diesem Main-Stand; GitHub meldet `mergeable=true`. Der PR bleibt Open/Draft/ungemergt.
- **19/19 PR-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. Die Workflow-Runs sind an genau diesen Head gebunden.
- Windows-NVDA-Run [50559232078](https://github.com/haldoaios-Official/HalDo/actions/runs/50559232078): **29/29 echte Sprachansagen** im sichtbaren Speech Viewer und **31/31 Gesamtprüfungen**. Die zusätzlichen zwei Prüfungen sind der Reader-Sicherheitsschutz und der JavaScript-Fehlercheck. Das ersetzt keine manuelle Hörprüfung über physische Lautsprecher/Kopfhörer.
- Inventar-Audit [50559232086](https://github.com/haldoaios-Official/HalDo/actions/runs/50559232086): **82/82 Schritte**, einschließlich DataVault/Professional Suite **31/31**, A–Z-Vertrag **100/100 sichtbare Platzierungen / 100 Registry-Apps / 0 unzugeordnete Apps**, und Projektkatalog mit 1.017 verwalteten Dateien und bytegenau geprüften Größen.
- Experience-System [50559232081](https://github.com/haldoaios-Official/HalDo/actions/runs/50559232081): Shell **40/40**, dynamische Formular-Barrierefreiheit **45/45**, native Chromium-Autofill-Prüfung **5/5**. Die getestete gemeinsame Navigation enthält Arztbuch, Farbige Anatomie, Chat/AI/Cyborg, Hintergrund, Design, Einstellungen, Living Avatar und Display Studio; doppelte Systemleisten-Bedienelemente wurden nicht gefunden.
- 3D-Anatomie [50559232076](https://github.com/haldoaios-Official/HalDo/actions/runs/50559232076): **34/34 Browserprüfungen**; der zusammengesetzte Viewer lädt **179/179 GLB-Teile**. Die vier Becken-GLBs bleiben in einem separaten Quellraum; leere Landmark-Koordinaten und deaktivierte Registrierung sind ausdrücklich kein klinischer Validierungsnachweis.
- Die vier Main-Push-Nachprüfungen nach PR #295 bestanden **4/4**: [NVDA](https://github.com/haldoaios-Official/HalDo/actions/runs/50558888924), [Inventar](https://github.com/haldoaios-Official/HalDo/actions/runs/50558888974), [Experience](https://github.com/haldoaios-Official/HalDo/actions/runs/50558888961) und [Shared Control](https://github.com/haldoaios-Official/HalDo/actions/runs/50558888972). Das Main-Inventar lief mit 80/80 Schritten und zeigte 96/96 Apps; die Main-Abnahmeevidenz bleibt 0 accepted / 10 partial / 86 offen.
- Der PR-Kandidat bleibt bei 0 accepted / 14 partial / 86 Apps mit app-spezifischen Abnahmepunkten offen. Alle neun individuellen Release-Gates bleiben für sämtliche 14 Teilnachweis-Apps offen. Die 10 Main-Teilnachweise und 14 PR-Kandidaten-Teilnachweise sind unterschiedliche Snapshots und werden nicht vermischt.
- Read-only GitHub-Pages-Smokes im Inventarworkflow prüfen die bereits veröffentlichte Main-Seite, nicht den PR-Branch. Für diesen PR wurde kein Pages-/Worker-Deployment ausgeführt.


### PR #288 – DataVault-Löschung sperrt Sitzung vor dem persistenten Entfernen – 20.12.2026
- Sicherheitsverhalten von `HalDo/apps/shared/haldo-data-vault.js` gehärtet: `deleteVault()` entfernt den tab-lokalen Arbeitsschlüssel jetzt synchron beim Start der Löschung, bricht zuvor laufende geschützte Schreibtransaktionen ab und sendet sofort eine Sperrbenachrichtigung an offene Fach-App-Fenster und verbundene Tabs.
- Die anschließende IndexedDB-Transaktion ist an die Sperr-Epoch gebunden. Trifft während der Transaktion eine weitere Sperre ein, wird die geschützte Löschung abgebrochen. Scheitert die Datenbankoperation, bleibt der vorhandene Tresor gesperrt; ein erneutes bewusstes Entsperren ist erforderlich.
- Nach erfolgreichem Commit wird eine zweite Statusbenachrichtigung gesendet, damit der DataVault-Einstieg den jetzt nicht mehr vorhandenen Tresor korrekt neu einliest. Die Löschung bleibt eine atomare Transaktion über Tresor-Metadaten und Datensätze.
- Neue echte Haupt-Shell-/Chromium-Regression: Der Test prüft synchron direkt nach dem Aufruf von `deleteVault()`, dass `isUnlocked()` bereits `false` ist. Anschließend wartet er auf den abgeschlossenen persistenten Löschvorgang und prüft, dass alle geöffneten Professional-Arbeitsbereiche keinen Klartext mehr enthalten und die DataVault-Oberfläche den leeren Zustand zeigt.
- JavaScript-Syntaxprüfung für DataVault und Browservertrag bestanden; Projektkatalog-Größen wurden für DataVault- und Testdatei bytegenau neu berechnet. Die nächste CI-Auswertung muss sich auf den neuen Commit-Head beziehen.
- PR #288 bleibt Open/Draft/ungemergt. `main` wurde nicht verändert; kein Pages-/Worker-Deployment. Die Same-Origin-/Namespace-Grenze bleibt bestehen: kein harter Schutz gegen beliebigen JavaScript-Code desselben Origins, keine echte Mandantentrennung und keine Freigabe für sensible Mandanten- oder Gesundheitsdaten.
- Die Release-Abnahme bleibt unverändert: 0 accepted / 14 partial / 86 offen; alle neun individuellen Release-Gates bleiben für sämtliche 14 Teilnachweis-Apps offen.


### PR #288 – DataVault-Löschfehler atomar und gesperrt behandeln – 20.12.2026
- Der Professional-Suite-/DataVault-Browservertrag enthält zusätzlich einen gezielten Fehler-Injektionsfall: Die echte IndexedDB-`records.clear()`-Operation wird im synthetischen Test abgewiesen, nachdem `deleteVault()` bereits synchron gesperrt hat.
- Erwarteter Vertrag: Die gemeinsame IndexedDB-Transaktion rollt vollständig zurück, der bestehende Vault-Datensatzbestand bleibt erhalten, `getStatus()` meldet den vorhandenen aber gesperrten Tresor, und der vorherige Arbeitsschlüssel wird nicht automatisch wieder aktiviert.
- Der Test entsperrt danach ausdrücklich mit der synthetischen Test-Passphrase und liest den zuvor angelegten synthetischen Datensatz erneut über den App-Namespace. Damit wird Datenpersistenz nach Rollback geprüft, ohne echte Mandanten- oder Gesundheitsdaten zu verwenden.
- Der erfolgreiche Löschpfad bleibt separat geprüft: sofortige Schlüsselentfernung, atomare Metadaten-/Datensatzlöschung sowie Klartextbereinigung in offenen Fach-App-Fenstern.
- Die neue Fehler-Injektion ist Teil des aktuellen Browservertrags und benötigt einen vollständigen frischen CI-Lauf auf dem neuen Head; sie ist noch kein bestätigtes CI-Ergebnis.


### PR #288 – Inventar-CI: Gesetzes-Suchfilter im Lifecycle-Test zurücksetzen – 20.12.2026
- Der fehlgeschlagene Professional-Suite-Browserlauf auf dem Zwischen-Head `f4fcba058367cd78fbc7dbd6b788d75f6f394060` stoppte beim neuen Fensterschließtest der Gesetze-App: Der vorherige Suchschritt hatte die Trefferliste auf „Grundgesetz“ gefiltert; der Folgeschritt wartete anschließend auf die nicht sichtbare BGB-Merkaktion.
- Die vorhergehenden DataVault-, Namespacing-, Backup-, Sperr-Race-, Lawyer- und Gesetzes-Such-/Speicherprüfungen waren in diesem Lauf erfolgreich. Der konkrete Fehler war eine Testzustandsabhängigkeit, keine nachgewiesene Laufzeitstörung der Gesetze-App.
- Korrektur im Browservertrag: Vor dem BGB-Lifecycle-Fall wird das Gesetzes-Suchfeld ausdrücklich geleert; danach wartet der Test auf die sichtbare BGB-Merkaktion und klickt erst dann.
- Der Test bleibt inhaltlich gleich: Er simuliert eine verzögerte Speicherung, schließt das verwaltete Gesetzesfenster und löst anschließend die Promise auf. Es wird weiterhin geprüft, dass kein Zugriff auf das geschlossene Fenster einen ungefangenen Browserfehler erzeugt.
- Der korrigierte Browservertrag muss auf einem neuen Head den vollständigen Chromium-Lauf bestehen. Der alte rote Zwischen-Head bleibt historisch rot und wird nicht nachträglich als bestanden markiert.


### PR #288 – Tresorlöschung tabübergreifend gegen paralleles Entsperren absichern – 20.12.2026
- Zusätzliche Race-Condition beim gemeinsamen Same-Origin-DataVault abgesichert: Während `deleteVault()` die persistente Löschung ausführt, blockiert ein lokales `vaultDeletionInProgress`-Gate neue Entsperrversuche. Die Prüfung erfolgt vor der Metadatenabfrage und nochmals nach erfolgreicher AES-GCM-Schlüsselprüfung, damit auch bereits laufende Entsperr-Promises keinen Arbeitsschlüssel während einer Löschung installieren können.
- Der Abschluss der erfolgreichen Löschung erhöht die Sperr-Epoch erneut und entfernt vorsorglich jeden Sitzungsschlüssel, bevor das lokale Gate wieder geöffnet wird. Dadurch werden vorher gestartete Entsperrversuche invalidiert.
- Über den vorhandenen BroadcastChannel werden jetzt zusätzlich `delete-state: starting/finished/failed`-Ereignisse übertragen. Empfangende Tabs leeren ihren Schlüssel, aktivieren das lokale Lösch-Gate und blockieren Entsperrversuche. Erst nach Abschluss-/Fehlernachricht wird das Gate zurückgesetzt; der Tab bleibt gesperrt und benötigt bei weiter vorhandenem Tresor ein bewusstes erneutes Entsperren.
- Bei Fehler oder Abbruch bleiben die bisherigen verschlüsselten IndexedDB-Daten durch den atomaren Rollback erhalten. Der fehlerhafte Tab und verbundene Tabs bleiben gesperrt; erst nach der Fehlermeldung kann ein Nutzer den Tresor wieder bewusst entsperren.
- Der echte Chromium-Browservertrag prüft nun sowohl den lokalen parallelen Entsperrversuch während einer laufenden Löschung als auch die tabübergreifende Löschsperre per BroadcastChannel. Die bereits vorhandenen Fehler-Injektionsprüfungen kontrollieren weiterhin den Rollback, den erhaltenen Datensatzbestand und das explizite erneute Entsperren.
- DataVault- und Testdatei bestanden die JavaScript-Syntaxprüfung; die Projektkatalog-Größen wurden neu berechnet. Vollständige GitHub-Actions-/Chromium-Bestätigung auf dem aktuellen Commit steht noch aus.
- PR #288 bleibt Open/Draft/ungemergt; `main` wurde nicht verändert und es gab kein Pages-/Worker-Deployment. Die Same-Origin-Vertrauensgrenze bleibt bestehen; das Gate schützt vertrauenswürdige HalDo-Tabs gegen parallele Lebenszyklus-Rennen, ist aber keine Sandbox gegen beliebigen JavaScript-Code desselben Origins.
- Die App-Abnahme bleibt unverändert bei 0 accepted / 14 partial / 86 offen; alle neun individuellen Release-Gates bleiben für sämtliche 14 Teilnachweis-Apps offen.


### PR #288 – Neue Tabs erkennen bereits laufende Tresorlöschungen – 20.12.2026
- Die BroadcastChannel-Löschsynchronisierung deckt jetzt auch Tabs ab, die erst nach der ursprünglichen `starting`-Nachricht geöffnet werden. Beim Einrichten des Kanals fragt jeder neue Tab mit einer eindeutigen Tab-ID nach einem aktiven Löschvorgang.
- Ein Tab mit laufender Löschung antwortet ausschließlich an die anfragende Tab-ID. Dadurch wird der Löschstatus nur an den verspätet geöffneten Tab übertragen und nicht unnötig an alle übrigen Sitzungen neu gebroadcastet.
- Der neue Tab übernimmt die Sperr-Epoch, leert seinen Arbeitsschlüssel und setzt `deletionInProgress=true`; Entsperrversuche werden bis zur Abschluss-/Fehlernachricht abgelehnt. Nach Fehler/Rollback bleibt der vorhandene Tresor gesperrt und kann danach bewusst entsperrt werden.
- `DataVault.getStatus()` enthält nun das nicht-sensitive boolesche Feld `deletionInProgress`, damit Oberfläche und Browserregressionen den Lebenszykluszustand nachvollziehbar prüfen können.
- Der Haupt-Shell-/Chromium-Vertrag öffnet während einer simulierten laufenden Löschung einen zusätzlichen dritten Tab. Er prüft, dass der Startup-Handshake die laufende Löschung erkennt und die Passphrase-Annahme verweigert, bis die Fehler-/Rollback-Nachricht angekommen ist.
- Diese Änderung ist eine Same-Origin-Lebenszyklus-Koordination zwischen vertrauenswürdigen HalDo-Tabs, keine Sandbox und keine Autorisierung gegen fremden JavaScript-Code desselben Origins. Browser ohne BroadcastChannel erhalten keine tabübergreifende Gate-Koordination; ihr Status meldet diese Grenze weiterhin.
- Vollständige JavaScript- und Chromium-CI-Prüfung auf einem aktuellen Head erforderlich; keine Produktfreigabe wird dadurch automatisch erteilt.


### PR #288 – Überlappende tabübergreifende Tresorlöschungen getrennt nachverfolgen – 20.12.2026
- Bei der Codeprüfung wurde eine zusätzliche Race-Condition erkannt: Zwei Tabs können eine Löschung nahezu gleichzeitig beginnen, bevor sie die jeweils andere BroadcastChannel-Nachricht verarbeitet haben. Ein einzelnes boolesches Gate konnte durch die erste Fehlermeldung zu früh geöffnet werden, obwohl ein weiterer Löschvorgang noch aktiv war.
- DataVault führt deshalb aktive Löschvorgänge jetzt in einer Menge eindeutiger Operations-IDs. Start-, Abschluss- und Fehlermeldungen beziehen sich auf genau eine ID; ein Abschluss entfernt nur diesen Vorgang. Das Entsperr-Gate bleibt aktiv, solange mindestens eine weitere Operation läuft.
- Der Startup-Handshake sendet an spät geöffnete Tabs jede aktuell aktive Operations-ID gezielt zurück. Doppelte Startnachrichten sind idempotent. Nachrichten älterer bereits geöffneter HalDo-Tabs ohne Operations-ID werden über ihre Sender-ID kompatibel zugeordnet.
- Der echte Haupt-Shell-/Chromium-Vertrag simuliert zwei überlappende Löschvorgänge, beendet zuerst nur einen mit Rollback und verlangt weiterhin deletionInProgress=true; erst nach der zweiten Abschlussmeldung darf der Gate-Zustand enden. Der dritte Tab wird weiterhin während der aktiven Löschung geöffnet und muss beide Vorgänge erkennen.
- Diese Korrektur ist zunächst eine Code-/Teständerung. JavaScript-Syntaxprüfung und frische Chromium-/GitHub-Actions-Läufe auf dem resultierenden Head sind noch erforderlich; main bleibt unverändert und PR #288 bleibt Draft/ungemergt.


### PR #288 – Chromium-Fehler im Cross-Tab-Test und verspätete Startup-Abschlussmeldung – 20.12.2026
- Der CI-Lauf auf Head `1e4946b` bestand den neuen Zwei-Löschvorgänge-Race-Test. Anschließend scheiterte nur die Pagehide-Folgeprüfung: Der Test erzeugt synthetische BroadcastChannel-Nachrichten in derselben Browserseite, und auch der dortige DataVault-Listener empfängt diese Nachrichten. Nach dem simulierten Rollback war die sendende Testseite deshalb erwartungsgemäß gesperrt; die Pagehide-Prüfung hatte fälschlich einen noch entsperrten Ausgangszustand vorausgesetzt.
- Der Test entsperrt die sendende Seite nach Abschluss der simulierten Rollbacks ausdrücklich erneut, bevor er prüft, dass `pagehide` nur ihren lokalen Schlüssel löscht und die zweite Registerkarte entsperrt bleibt.
- Bei der weiteren Prüfung des Startup-Handshake wurde ein zweites Race erkannt: Ein Tab kann die `starting`-Antwort auf seine Abfrage erhalten, während die ursprüngliche `finished`-/`failed`-Broadcast bereits vor seinem Beitritt gesendet wurde. Der Antwortgeber merkt sich deshalb Abfrage-Wartepunkte pro Operations-ID und leitet den später eintreffenden Abschlussstatus gezielt an die anfragende Registerkarte weiter. Das gilt auch für lokal abgeschlossene Löschungen und Rollbacks.
- Ein neuer Haupt-Shell-/Chromium-Test fragt einen aktiven Vorgang ab, sendet den Terminalstatus gezielt nur an den antwortenden Tab und verlangt anschließend dessen gezielte Weiterleitung an die späte Anfrage. Damit wird genau der sonst verwaiste Startup-Gate-Fall reproduziert.
- Die alte CI-Fehlermeldung bleibt historisch dokumentiert; sie wird nicht als bestanden umgedeutet. Der korrigierte Browservertrag benötigt einen frischen CI-Lauf. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Tresorerstellung gegen parallel abgeschlossene Löschung absichern – 20.12.2026
- Bei der erneuten DataVault-Prüfung wurde festgestellt, dass `create()` zwar nach einem manuellen Sperren keinen Arbeitsschlüssel aktivierte, der Metadatenschreibvorgang jedoch ungeschützt war. Ein Erstellvorgang, der vor einer fremden Löschung bereits die Metadaten gelesen und danach auf WebCrypto gewartet hatte, konnte nach dem abgeschlossenen Löschvorgang noch einen neuen Tresoreintrag schreiben.
- Neue `vaultDeletionEpoch` trennt Löschvorgänge von gewöhnlichen manuellen Sperren. Jede neu erkannte Löschoperation erhöht diese Epoch. Eine laufende Erstellung prüft sie vor dem Metadatenschreibvorgang und erneut nach dem Transaktionsabschluss.
- Der IndexedDB-Schreibpfad unterstützt nun einen Lösch-Epoch-Guard, der bewusst nicht auf gewöhnliche manuelle Sperren reagiert. Dadurch bleibt der bereits bestehende Vertrag erhalten, dass eine Erstellung nach einem rein manuellen Lock zwar Metadaten hinterlassen darf, aber keinen Arbeitsschlüssel aktiviert.
- Der neue Haupt-Shell-/Chromium-Regressionstest pausiert die Erstellung in Tab A unmittelbar vor dem Metadatenschreibvorgang. Tab B erstellt denselben Tresor, führt eine echte IndexedDB-Löschung durch und wartet auf deren Abschluss. Erst danach wird die verzögerte Erstellung freigegeben. Erwartet wird eine gezielte Ablehnung ohne wiederhergestellte Metadaten, Datensätze oder Arbeitsschlüssel.
- Der neue Test muss in einem frischen GitHub-Actions-Lauf auf dem neuen Head im echten Chromium bestätigt werden. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Persistenter Löschzähler als tabunabhängiger IndexedDB-Vertrag – 20.12.2026
- Die reine BroadcastChannel-/Speicher-Epoch schützt nur dann sofort, wenn ein geöffneter Tab die Löschmeldung rechtzeitig verarbeitet. In einem Hintergrund-Tab oder einem Browser ohne BroadcastChannel könnte ein bereits wartender Create-/Backup-Import sonst nach dem Commit der Löschung fortsetzen.
- Die Vault-Metadatentabelle erhält deshalb einen nicht-sensitiven persistenten Löschzähler. Die Löschung erhöht diesen Zähler in derselben atomaren IndexedDB-Transaktion, die Tresormetadaten entfernt und Datensätze leert.
- Erstellen und Backup-Import lesen die Generation zu Beginn und vergleichen sie erneut innerhalb ihrer finalen Read/Write-Transaktion, bevor sie Metadaten oder Datensätze anlegen. IndexedDB serialisiert konkurrierende Read/Write-Transaktionen auf dem Vault-Store: Ein Schreibvorgang vor der Löschung wird anschließend von ihr entfernt; ein Schreibvorgang danach sieht die neue Generation und wird abgebrochen.
- Das bestehende Live-Sperr-Epoch-Verhalten bleibt als schnelle zusätzliche Schutzschicht erhalten. Gewöhnliche manuelle Sperren verändern den persistenten Löschzähler nicht und behalten damit ihren bisherigen Erstellungsvertrag.
- Neuer Chromium-Test deaktiviert BroadcastChannel bewusst nur in Tab A. Tab A hält eine Tresorerstellung vor dem Metadatenschreiben an; Tab B erstellt und löscht den Vault real. Tab A darf danach weder Metadaten noch Datensätze wiederherstellen und muss den persistenten Generationswert 1 lesen. Die Regression bestätigt zusätzlich, dass die Sperre nicht von tabübergreifenden Nachrichten abhängt.
- Diese Änderung ist statisch geprüft und benötigt den neuen vollständigen GitHub-Actions-/Chromium-Lauf. Der vorherige CI-Stand auf dem älteren Head ersetzt diesen Nachweis nicht. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Arbeitsschlüssel nach Erstellung und Backup-Import gegen neue Löschgeneration prüfen – 20.12.2026
- Nach dem atomaren Metadatenschreiben wird die persistente Löschgeneration jetzt ein zweites Mal gelesen, bevor `create()` oder `importEncryptedBackup()` den neu abgeleiteten Arbeitsschlüssel aktiviert. Dadurch kann eine bereits serialisierte Löschung, die zwischen Schreib-Commit und Promise-Fortsetzung abgeschlossen wurde, keine veraltete Sitzung mehr aktivieren.
- Der Backup-Import propagiert jetzt auch die konkreten Lösch-/Sperrfehler, statt sie in eine allgemeine Importfehlermeldung umzuwandeln.
- Diese Nachprüfung ist eine zusätzliche Schranke; der dauerhafte Schutz vor Metadaten-/Datensatz-Wiederherstellung bleibt die Generationprüfung innerhalb derselben IndexedDB-Read/Write-Transaktion.


### PR #288 – BroadcastChannel-Regressionsaufbau auf getrennte Tabs begrenzen – 20.12.2026
- Der persistente Löschgenerationstest schaltet BroadcastChannel nun gezielt nur im erstellenden ersten Tab ab. Der zweite Tab behält den nativen Kanal und muss dessen Verfügbarkeit explizit bestätigen.
- Damit testet die Regression getrennt: Tab A kann die Löschmeldung nicht empfangen; Tab B führt die echte Tresorerstellung und -löschung mit normaler Browserkommunikation aus. Die persistente IndexedDB-Generation bleibt der entscheidende Schutz gegen den verzögerten Schreibvorgang in Tab A.
- Korrektur betrifft Testisolation und Worklog; kein Laufzeitskript wurde geändert. Der aktuelle neue Commit benötigt weiterhin einen vollständigen Chromium-Lauf.


### PR #288 – Bereits entsperrte Tabs an die persistente Löschgeneration binden – 20.12.2026
- Die persistente Generation schützte bereits verzögerte Erstellungen und Backup-Importe. Bei der Prüfung der vollständigen API wurde zusätzlich festgestellt, dass ein bereits entsperrter Tab ohne BroadcastChannel seinen alten Arbeitsschlüssel nach einer fremden Löschung behalten und später noch verwenden konnte.
- Jeder Arbeitsschlüssel ist deshalb nun an die persistente Löschgeneration gebunden. Entsperren liest und prüft die Generation vor und nach der Schlüsselverifikation; Erstellen und Backup-Import speichern die Generation bei der Schlüsselaktivierung.
- Lese-, Listen-, Export-, Schreib- und Datensatzlöschvorgänge prüfen die lokale Session gegen die persistente Generation. Schreib- und Datensatzlöschtransaktionen prüfen die Generation zusätzlich innerhalb derselben IndexedDB-Transaktion und verlangen vorhandene Tresormetadaten. Eine erkannte veraltete Sitzung löscht ihren Arbeitsschlüssel lokal und meldet den gesperrten Zustand.
- Der Chromium-Test erweitert den No-BroadcastChannel-Fall um eine bereits entsperrte dritte Registerkarte mit einem synthetischen Datensatz. Nachdem Tab B den Tresor real gelöscht hat, müssen Lesen, Auflisten und Schreiben in Tab C scheitern; der Status muss `vaultExists=false`, `recordCount=0` und `unlocked=false` melden.
- Die Änderungen erfordern einen neuen vollständigen Actions-Lauf. Die vorherigen CI-Ergebnisse des älteren Heads werden nicht als Nachweis für diese Änderungen gewertet. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Veraltete Sitzungen dürfen keine neu erstellte Tresorversion löschen – 20.12.2026
- Die Generation ist jetzt auch die Berechtigungsgrenze für `deleteVault()`: Der Löschvorgang muss in seiner atomaren IndexedDB-Transaktion dieselbe Generation lesen, an die der lokale Arbeitsschlüssel gebunden ist. Eine alte Registerkarte kann dadurch nicht versehentlich einen nach zwischenzeitlicher Löschung neu erstellten Tresor entfernen.
- Ein fehlerhafter oder nicht lesbarer persistenter Generationswert führt beim Session-Check ebenfalls zum lokalen Schlüsselentzug.
- Eine zusätzliche Chromium-Regression erstellt eine neue Tresorversion nach einer erfolgreichen Löschung und lässt eine Registerkarte mit altem, nicht benachrichtigtem Schlüssel eine Löschung versuchen. Erwartet wird eine gezielte Ablehnung und der unveränderte neue Tresor samt synthetischem Datensatz.


### PR #288 – Testkontext erst nach dem Wiedererstellungs-Race schließen – 20.12.2026
- Beim Gegenlesen des erweiterten Regressionstests wurde die Kontextbereinigung korrigiert: Der No-BroadcastChannel-Kontext bleibt jetzt bis zum Ende des zusätzlichen Delete/Re-create-Falls geöffnet, damit der vierte Tab tatsächlich angelegt werden kann. Die Bereinigung erfolgt erst nach der letzten Assertion.
- Der vorherige Commit `6ed9644` enthielt diese Testreihenfolge noch fehlerhaft; sein Actions-Lauf ist deshalb nicht als Nachweis für den erweiterten Fall zu verwenden. Der korrigierte Test wird auf einem neuen Head erneut gestartet.
### PR #288 – Chromium-Mehr-Tab-Test: abgeschlossene Browserkontexte freigeben – 20.12.2026

- Der erste echte Haupt-Shell-/Chromium-Lauf auf Head `931dcf4` bestand die zuvor ausgeführten DataVault-Prüfungen einschließlich der verzögerten Erstellung nach einer parallelen Löschung. Anschließend scheiterte der Lauf beim Laden des dritten No-BroadcastChannel-Tabs an einem 30-Sekunden-Timeout bei `pageE3.goto(..., waitUntil: 'domcontentloaded')`; es gab an dieser Stelle keine fehlgeschlagene Sicherheits-Assertion.
- Die Testanalyse ergab, dass die abgeschlossenen Backup-Import-/Unlock- und Create/Delete-Testprofile bis zum Ende des gesamten Skripts offen blieben. Die späteren Mehr-Tab-Tests mussten dadurch unnötig viele Chromium-Kontexte und Seiten parallel betreiben.
- Der Browservertrag schließt jetzt `contextB` direkt nach Abschluss seiner Import-/Unlock-Regressionsfälle und `contextC` direkt nach Abschluss der Create/Delete-Race-Fälle. Beide Referenzen werden auf `null` gesetzt, damit die abschließende Fehlerbereinigung keine bereits geschlossenen Kontexte erneut schließt.
- Die für den nachfolgenden Test erforderlichen Seiten und ihre IndexedDB-Daten bleiben innerhalb ihres eigenen Browserkontexts erhalten; die Regressionen erhalten also weiterhin ihre getrennten Profile und den beabsichtigten gemeinsamen Speicher innerhalb des jeweiligen Tests.
- Diese Änderung ist eine Test-Ressourcenbereinigung, keine Änderung der DataVault-Laufzeitlogik. Ein neuer Chromium-Lauf auf dem resultierenden Head ist erforderlich; der fehlgeschlagene Lauf wird nicht als grün umgedeutet. `main` bleibt unverändert, PR #288 bleibt Draft und ungemergt.\n### PR #288 – IndexedDB-Abbruchursache bis zum Transaktionsende bewahren – 20.12.2026

- Der frische Mehr-Tab-Chromiumlauf auf Head `3e1ea29` bestand die persistenten Löschgenerationstests, scheiterte danach aber an der Erwartung für eine veraltete Sitzung: Beim Versuch eines alten No-BroadcastChannel-Tabs, eine neu erstellte Tresorversion zu löschen, erhielt der Aufrufer `IndexedDB-Schreibvorgang fehlgeschlagen.` statt der bereits im Transaktions-Handler gesetzten fachlichen Ursache `Die Tresorsitzung ist veraltet.`.
- Ursache: IndexedDB löst bei einem fehlgeschlagenen Request zuerst `tx.onerror` und anschließend `tx.onabort` aus. `idbWrite()` lehnte sein Promise bereits in `tx.onerror` mit der generischen Meldung ab; die genauere `tx.__haldoAbortError`-Meldung aus dem Abbruch-Handler kam dadurch nie beim Aufrufer an.
- Korrektur: `tx.onerror` speichert den generischen Request-Fehler nur noch als Fallback. Die Promise-Entscheidung erfolgt bei `tx.onabort`; dort haben fachliche `tx.__haldoAbortError`-Ursachen Vorrang, danach folgt der gespeicherte Request-Fehler. Erfolgreich abgeschlossene Transaktionen lösen weiterhin ausschließlich über `tx.oncomplete` auf.
- Die bestehende Chromium-Regression für den alten Tab, der einen neuen Tresor nicht löschen darf, prüft bereits explizit die fachliche Meldung `/Sitzung ist veraltet/` und zusätzlich den Erhalt des neu erstellten Tresors samt synthetischem Datensatz. Sie dient als direkter Nachweis für die Fehlerweitergabe.
- Diese Korrektur verändert die IndexedDB-Fehlerweitergabe im gemeinsamen DataVault, nicht die Generation-/Autorisierungsbedingung. JavaScript-Syntaxprüfung und frischer echter Haupt-Shell-/Chromium-Lauf auf dem neuen Head sind erforderlich. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Galerie: mobile Breitenprüfung an Fenster-Skalierung anpassen – 20.12.2026

- Der echte Chromium-Lauf auf Head `7fc8c8e` bestand in der Galerie die Bildmigration, den PNG-Import, die Vorschau, den Original-Download, die Ablehnung einer Datei mit falschem Bildkopf sowie das bestätigte Löschen aus IndexedDB.
- Er stoppte anschließend bei der 390-px-Layoutprüfung. Die drei Bereiche hatten jeweils rund 344,63 px sichtbare Breite und lagen innerhalb des sichtbaren Workspace; auch dessen sichtbare Breite betrug rund 344,63 px. `clientWidth` und `scrollWidth` des Workspace betrugen dagegen 352 px.
- Ursache des falschen Negativs: Der Test verglich `getBoundingClientRect().width` (bereits durch die gemeinsame Fensterverwaltung transformierte Bildschirmkoordinaten) mit `clientWidth` (untransformierte Layoutkoordinaten). Die Prüfung vermischte zwei Koordinatensysteme und wertete dadurch korrekt gefüllte Galerieflächen als zu schmal.
- Korrektur ausschließlich im Browservertrag: Sichtbare Bereichsbreiten werden jetzt mit `workspace.getBoundingClientRect().width` verglichen. Horizontaler Überlauf wird weiterhin mit `scrollWidth` gegen `clientWidth` geprüft. Es wurde keine Galerie-Laufzeitlogik und keine Test-Mindestanforderung abgesenkt.
- Weil der Inventarworkflow bei dieser vorherigen Galerie-Assertion fail-fast stoppte, wurden die späteren DataVault-/Professional-Suite-Schritte übersprungen. Der neue Head muss deshalb den vollständigen Chromium-Workflow einschließlich des DataVault-Mehr-Tab-Race-Tests erneut durchlaufen. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Stale-Session-Assertion an exakte deutsche Tresormeldung anpassen – 20.12.2026

- Der frische echte Haupt-Shell-/Chromiumlauf auf Head `709fd22` bestand in DataVault bereits die Erstellung und Verschlüsselung, Schlüssel-/Lock-Races, BroadcastChannel-Handshakes, parallele Löschvorgänge, Namespace-Prüfungen, Backup-Restore sowie die persistente Löschgeneration einschließlich No-BroadcastChannel-Tab.
- Im letzten Delete/Re-create-Fall wurde der alte Tab korrekt abgewiesen. Die Laufzeit lieferte die fachliche Meldung `Die Tresorsitzung ist veraltet. Bitte den aktuellen Tresor erneut entsperren, bevor du ihn löschst.`.
- Die Assertion suchte bisher case-sensitiv nach `/Sitzung ist veraltet/`. Das traf nicht, weil `Sitzung` im zusammengesetzten Wort `Tresorsitzung` kleingeschrieben ist. Es handelte sich um eine zu enge Test-Regex, nicht um einen Laufzeit- oder Sicherheitsfehler.
- Der Test erwartet jetzt `/Tresorsitzung ist veraltet/`. Der alte Tab muss weiterhin abgewiesen werden; anschließend wird der neue Tresor samt synthetischem Datensatz weiterhin überprüft. Kein Sicherheits- oder Funktionscheck wurde entfernt oder abgeschwächt.
- Der echte Mehrtab-Chromiumlauf muss auf dem neuen Head vollständig wiederholt werden. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Direkter DataVault-Leselauf: Sperrfehlermeldung präzise prüfen – 20.12.2026

- Der frische Mehrtab-Chromiumlauf auf Head `f72045a` bestätigte erneut die Galerie (390-px-Layout und IndexedDB-Bildspeicher), Fitness und den Fitness-JSON-Backup-Restore. Im DataVault-Test liefen zuvor Verschlüsselung, Workspace-Schutz, BroadcastChannel-Handshakes, parallele Löschungen, Namespace-/Backup-Prüfungen sowie die persistente Löschgeneration einschließlich No-BroadcastChannel-Tab erfolgreich.
- Ein direkter `DataVault.get()`-Race-Test pausiert die AES-GCM-Entschlüsselung, sperrt anschließend den Tresor und setzt erst danach die Entschlüsselung fort. Der Aufruf gab keinen Klartext zurück, sondern wurde mit der kanonischen Meldung `HalDo DataVault ist gesperrt. Bitte zuerst entsperren.` abgewiesen.
- Die alte Assertion erwartete hier fälschlich dieselbe spezifische Formulierung wie `DataVault.list()` (`Der Tresor wurde während des Lesens gesperrt.`). `get()` prüft nach der Entschlüsselung die persistente Sitzungsgeneration und liefert bei bereits entzogenem Schlüssel die allgemeine, korrekte Sperrmeldung. Der Laufzeitcode ist dabei unverändert und verweigert den Zugriff.
- Die Regression prüft jetzt die drei relevanten Eigenschaften direkt: `get()` liefert keinen Payload (`ok === false`), die Fehlermeldung kennzeichnet die gesperrte Sitzung und `getStatus().unlocked` ist weiterhin `false`. Die strengere spezifische `list()`-Race-Assertion bleibt unverändert bestehen. Kein Funktions- oder Sicherheitscheck wurde entfernt.
- Danach muss der vollständige DataVault-Chromiumlauf erneut den alten-tab Delete/Re-create-Fall und den Erhalt des neu erstellten Tresors samt synthetischem Marker-Datensatz nachweisen. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – Asynchronen DataVault-Status im Chromium-Test korrekt abwarten – 20.12.2026

- Beim Gegenlesen der neuen direkten `get()`-Race-Assertion wurde bestätigt, dass `DataVault.getStatus()` ein Promise zurückgibt. Die Statusaufnahme im Browser-Test muss deshalb innerhalb des `page.evaluate`-Callbacks ausdrücklich mit `await` aufgelöst werden.
- Die Assertion prüft weiterhin, dass `get()` nach dem manuellen Sperren keinen Payload liefert, eine Sperrfehlermeldung ausgibt und der anschließend gelesene Status `unlocked === false` meldet. Geändert wird nur das Warten auf den asynchronen Statuswert; Runtime und Sicherheitslogik bleiben unberührt.
- Die aktuelle CI auf dem vorigen Head kann noch den unawaited Teststand ausführen. Für einen belastbaren Nachweis ist der vollständige Chromium-/CI-Lauf auf dem korrigierten neuen Head maßgeblich. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – DataVault.list(): beide legitimen Sperrpfade im Race-Test abdecken – 20.12.2026

- Der echte Haupt-Shell-/Chromiumlauf auf Head `2ec9718` bestand in DataVault bereits das AES-GCM-Speichern, die Sperre während Schreib-/Entschlüsselungsrennen, tabübergreifende Löschungen, Pagehide, Namespace-Prüfungen, Backup-Restore, die persistente Löschgeneration einschließlich No-BroadcastChannel-Delete/Re-create sowie den direkten `get()`-Sperrtest.
- Der nächste Testfall startete `list()` und sperrte unmittelbar danach den Tresor. Der Lauf wurde korrekt abgewiesen, aber die konkrete Meldung war `Der Tresor wurde während des Zugriffs gesperrt.` statt `Der Tresor wurde während des Lesens gesperrt.`.
- Ursache: `list()` hat zwei unabhängige Schutzpunkte. Wenn die asynchrone persistente Sitzungs-/Generationsprüfung zuerst auf den manuellen Lock trifft, liefert sie die allgemeine Zugriffs-Sperrmeldung. Erreicht der Ablauf zuerst die List-Metadatenprüfung, liefert diese die spezifische Lese-Sperrmeldung. Beide Pfade verwerfen die ausstehende Listenoperation; kein Klartext wird freigegeben.
- Die Testassertion akzeptiert deshalb jetzt explizit nur diese beiden dokumentierten Meldungen. Die strengere Bedingung `pendingListResult.ok === false` bleibt unverändert. Die Laufzeitlogik wurde nicht geändert und kein Sicherheitscheck entfernt.
- Ein vollständiger neuer echter Chromium-Lauf muss anschließend die weiteren Gesetze-/Logo-/Patent- und Abschlussprüfungen sowie den gesamten DataVault-Test erneut bestätigen. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.


### PR #288 – frische 19/19-CI und Evidenz-/Abnahmedokumentation synchronisiert – 20.12.2026

- Exakter geprüfter Code-Head: `07b2564c0622b5505ed4663ab8284d457bd9ebc3`. Alle **19/19 Pull-Request-Workflows** wurden erfolgreich abgeschlossen; kein Workflow ist fehlgeschlagen oder noch aktiv.
- Der Inventar-Workflow [#50577624715](https://github.com/haldoaios-Official/HalDo/actions/runs/50577624715) bestand mit **82/82 Schritten**. Darin bestand der echte HalDo-Haupt-Shell-/Chromium-Vertrag für DataVault und Professional Suite mit **40/40 Prüfungen**.
- Die 40 Prüfungen decken unter anderem verschlüsselte IndexedDB-Datensätze, App-Namespace-Filter, tabübergreifende Sperren, verzögerte AES-GCM-Lese-/Schreib-/Listen-/Importvorgänge, persistente Löschgeneration, No-BroadcastChannel-Sitzungswiderruf, Delete/Re-create-Schutz, atomaren Lösch-Rollback sowie das Entfernen geöffneter Klartextansichten ab. Die Prüfung umfasst synthetische Daten.
- Farbige Anatomie bestand auf demselben PR-Head **34/34 Browserchecks**; der zusammengestellte Viewer lud **179/179 lokale GLB-Teile** ([#50577624783](https://github.com/haldoaios-Official/HalDo/actions/runs/50577624783)). Der Windows-NVDA-Lauf bestätigte **29/29 echte Sprachansagen und 31/31 Gesamtprüfungen** über acht Apps ([#50577624939](https://github.com/haldoaios-Official/HalDo/actions/runs/50577624939)). Die Sprachansagen im Speech Viewer sind kein Ersatz für den persönlichen Lautsprecher-/Kopfhörer-Hörtest.
- Die erste neue CI-Runde nach der README-Aktualisierung fand eine reine Project-Explorer-Byteabweichung: README 7.357 statt 7.732 Bytes. Der Katalogeintrag wurde exakt auf 7.732 korrigiert; auf dem anschließenden Head bestand der Katalog-Snapshot-Schritt.
- `app-acceptance-evidence.json` und `docs/HALDO_APP_ACCEPTANCE_GATE.md` wurden auf den exakten PR-Head und den aktuellen Main-Stand `b5e6d7bbf926f7dbc67239cb516439445d20937c` synchronisiert. Die alte Main-Evidenz bleibt als historischer Snapshot erkennbar. Main besitzt auf diesem Commit 7/7 erfolgreiche Check-Runs einschließlich Pages-Build/Deployment.
- Diese Arbeiten aktualisieren Evidenz, Berichte und Katalogmetadaten; die DataVault-Runtime wurde in diesem Schritt nicht geändert. Der PR-Branch wurde nicht nach Main übernommen oder deployed. Die vier neuen Professional-Apps bleiben `partial`; alle neun individuellen Release-Gates bleiben offen.
- **Sicherheitsgrenze unverändert:** DataVault ist ein gemeinsamer Same-Origin-Dienst mit gemeinsamem Master-Schlüssel, keine Sandbox und keine Mandantentrennung. Keine echten Mandanten-, Rechts- oder Gesundheitsdaten verarbeiten, bevor unabhängige Sicherheitsarchitektur, Autorisierung, Datenschutz- und Berufsrechtsprüfung erfolgt sind.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


### PR #288 – Abnahme-Testvertrag auf den aktualisierten 40/40-Nachweis gepinnt – 20.12.2026

- Der erneute CI-Lauf auf Dokumentations-Head `f8ff6652a279f72e48232eea6114019e311ef466` meldete einen Fehler ausschließlich im nachgelagerten Test `scripts/test-app-acceptance-gate.mjs`.
- Der Router-AI-/Hauptfenster-Workflow hatte zuvor seine Router-AI-Dokumentations-, K.I.T.T.-Sicherheits-, JavaScript-, Chromium-, GitHub-Pages-Smoke- und statischen Registry-Schritte erfolgreich abgeschlossen. Gescheitert war nur die Evidenzassertion: Sie erwartete noch den früheren PR-#288-Code-Head `4a89e8ddeeda002fb852aef41f372486fcfec9a3` und die frühere Professional-Suite mit 31/31 statt des aktualisierten Nachweises `07b2564c0622b5505ed4663ab8284d457bd9ebc3` mit 40/40.
- Der Testvertrag wurde präzise auf den neuen Commit, den neuen 40/40-Wert und den tatsächlichen Actions-Lauf `50577624715` aktualisiert. Die Assertion bleibt weiterhin exakt: vier Professional-App-Teilnachweise, je offene neun Release-Gates, gemeinsame Suite 40/40, unveränderte Akzeptanzrechnung und nicht deployter PR-Branch. Es wurde keine Bedingung entfernt oder abgeschwächt.
- JavaScript-/Abnahme-Test sowie vollständige CI müssen auf dem neuen Head erneut bestehen, bevor der Metadatenstand als frisch bestätigt gilt. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
### PR #288 – vollständige 19/19-CI nach Namespace-Härtung und PR-Statusbereinigung – 20.12.2026

- Exakter geprüfter Branch-Head: `cdac1e11ef505f7b49450869ec0c58f705b2433b`. Alle **19/19 PR-Workflows** wurden auf diesem Commit erfolgreich abgeschlossen; kein Workflow ist fehlgeschlagen.
- Der Inventar-Workflow `50608854185` bestand die Prüfung des Projektkatalogs mit **1.017 Dateien** und führte den echten DataVault-/Professional-Suite-Haupt-Shell-/Chromiumvertrag erfolgreich aus: **40/40 Checks**. Der Namespace-Vertrag weist öffentliche Datensatzoperationen ohne explizite App-ID ab; Lese-/Schreib-/Listen-/Lösch- und Backup-/Race-Regressionsprüfungen liefen durch.
- Der Windows-NVDA-Lauf `50608854224` bestätigte **29/29 echte Sprachansagen und 31/31 Gesamtprüfungen** über acht Apps; die Ausgabe wurde mit dem NVDA-Speech-Viewer belegt.
- Farbige 3D-Anatomie bestand **34/34 Browserprüfungen**; der zusammengesetzte Skelett-Viewer verifizierte **179/179 GLB-Dateien**. Arztbuch-Vault, Sicherheitsrandfälle, Legacy-Kompatibilität, Fallverwaltung und Dokumente/Einwilligungen/Überweisungen bestanden ihre jeweiligen Browserläufe; Letztere mit **10/10 Checks**.
- Der Project Explorer bestätigte 26 verschachtelte HalDo-App-Module und einen synchronen Katalog. Die A–Z-Abnahme bleibt bewusst begrenzt: **0 vollständig akzeptierte Apps, 10 partial, 86 mit offener app-spezifischer Abnahme**; alle neun individuellen Release-Gates bleiben offen.
- Die öffentliche DataVault-Namespace-Fehlermeldung wurde präzisiert, damit sie Speicher-, Lese-, Listen- und Löschvorgänge nennt. Die Professional-README kennzeichnet frühere erfolgreiche CI-Werte ausdrücklich als commitgebundene historische Baseline, nicht als Nachweis späterer Heads.
- Die PR-Beschreibung wurde bereinigt und auf den damals geprüften Commit `cdac1e1` aktualisiert; historische Zwischenstände wurden entfernt, die tatsächlichen Testergebnisse und fortbestehenden Sicherheitsgrenzen dokumentiert.
- `main` blieb unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 blieb Open/Draft/ungemergt. Keine Produktfreigabe und kein Deployment.
- Sicherheitsgrenze unverändert: gemeinsamer Same-Origin-Dienst und Master-Schlüssel, keine Sandbox oder echte Mandantentrennung. Keine echten Mandanten-, Rechts- oder Gesundheitsdaten ohne unabhängige Sicherheitsarchitektur, Autorisierung, Datenschutz- und Berufsrechtsprüfung.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
### PR #288 – serialisierten DataVault-Namespace vor Schreibzugriff verifizieren – 20.12.2026

- Beim erneuten Review der öffentlichen `put()`-Härtung wurde ein JSON-Randfall gefunden: Ein Objekt kann eine gültige `appId` geerbt, nicht aufzählbar oder über einen Getter nur vorübergehend liefern. Die bisherige Vorprüfung las zwar einen gültigen Wert, `JSON.stringify()` konnte ihn anschließend aber auslassen oder mit einem anderen Wert serialisieren. Der äußere IndexedDB-Namespace hätte dann nicht zum entschlüsselten Payload gepasst und einen nicht mehr lesbaren Datensatz hinterlassen.
- `putForApp()` reicht die geprüfte Namespace-ID jetzt als Pflichtwert an den internen Schreibpfad weiter. Der tatsächliche serialisierte JSON-Payload wird vor jedem IndexedDB-Schreiben geparst und geprüft: `appId` muss ein eigenes Feld sein und exakt mit der geprüften ID übereinstimmen. Ein zwischenzeitlich geänderter Getter-Wert wird ebenfalls abgewiesen.
- Die interne Tresorverwaltung verwendet weiterhin den privaten Schreibpfad und behält ihre bestehende `general`-Standardfunktion; die öffentliche API erzwingt dagegen weiterhin explizite Namespaces.
- Der echte Professional-Suite-/DataVault-Browservertrag enthält neue Negativfälle für geerbte, nicht aufzählbare und wechselnde Getter-Namespaces. Alle drei Schreibversuche müssen vor der Speicherung scheitern; die vorherige synthetische Datensatzanzahl muss unverändert bleiben.
- Neue Änderung im PR-Branch: Runtime-Code und Browservertrag wurden angepasst. **Für den neuen Head ist der vollständige Chromium-/CI-Nachweis noch ausstehend**; frühere 19/19- und 40/40-Ergebnisse gelten nicht als Nachweis für diese neue Codeänderung.
- `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt. Die Same-Origin-/Master-Key-Grenze besteht unverändert; diese Änderung verbessert Datenkonsistenz, sie schafft keine Sandbox oder Mandantentrennung.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
### PR #288 – Getter-Race im Namespace-Test bis in JSON.stringify() führen – 20.12.2026

- Die erste neue Getter-Negativprobe wurde beim Gegenlesen präzisiert: Im vorherigen Schreibpfad wurde `value.appId` nach der ersten öffentlichen Namespace-Auswahl intern nochmals gelesen. Der Test konnte deshalb schon vor `JSON.stringify()` scheitern und belegte den eigentlichen Serialisierungs-Schutz nicht.
- Der öffentliche Schreibpfad verwendet jetzt die einmal validierte Namespace-ID als erwarteten Wert, ohne den benutzerkontrollierten Getter vorher erneut aufzurufen. `normalizePayload()` serialisiert das Objekt und prüft anschließend, dass `appId` als eigenes JSON-Feld vorhanden und exakt identisch ist. So trifft der Test gezielt den wechselnden Getter während der tatsächlichen JSON-Serialisierung.
- Der Browservertrag erwartet für den Getter-Fall jetzt exakt zwei Lesezugriffe: einmal zur Namespace-Auswahl und einmal durch `JSON.stringify()`. Geerbte und nicht aufzählbare Namespace-Werte bleiben separate Negativfälle; alle drei Ablehnungen müssen die Datensatzanzahl unverändert lassen.
- Die Professional-README beschreibt diesen Schutz nun ausdrücklich. Die vorherigen 19/19- und 40/40-Ergebnisse auf `cdac1e1` gelten nicht für die neuen Änderungen; für den neuen Branch-Head ist ein vollständiger frischer CI-/Chromium-Lauf erforderlich.
- `main` bleibt unverändert. PR #288 bleibt Draft und ungemergt. Die Same-Origin-/Master-Key-Grenze bleibt bestehen: Diese Prüfung stellt Datenkonsistenz sicher, ersetzt keine Berechtigungs- oder Mandantentrennung.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
### PR #288 – `toJSON()` darf den DataVault-App-Namespace nicht umschreiben – 20.12.2026

- Ergänzender adversarial Browserfall: Ein Datensatzobjekt kann mit einer eigenen `toJSON()`-Methode bei der JSON-Serialisierung einen anderen `appId`-Wert zurückgeben als den zuvor öffentlich geprüften. Der Runtime-Guard vergleicht den vollständig serialisierten JSON-Payload bereits mit dem erwarteten Namespace und muss diesen Schreibversuch deshalb vor IndexedDB abweisen.
- Der Professional-Suite-/DataVault-Browservertrag prüft nun zusätzlich diesen `toJSON()`-Override. Die vorhandenen Fälle für geerbte, nicht aufzählbare und bei der zweiten Getter-Auswertung veränderte Namespaces bleiben erhalten. Alle abgelehnten Fälle müssen die Zahl der synthetischen Datensätze unverändert lassen.
- Für den neuen Test-Head steht ein vollständiger CI-/Chromium-Nachweis noch aus. Frühere erfolgreiche CI-Läufe auf älteren Commits sind kein Nachweis für diese Ergänzung.
- `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt. Die Same-Origin-/Master-Key-Grenze bleibt bestehen.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

### PR #288 – abgeschlossene DataVault-Tabs vor abschließendem Mehrtab-Test schließen – 20.12.2026

- Im aktuellen CI-Lauf `50611908390` haben sämtliche bis dahin ausgeführten DataVault-/Professional-Suite-Szenarien bestanden. Dazu gehörten insbesondere die Namespace-Isolation und alle vier adversarialen Serialisierungsfälle (geerbt, nicht aufzählbar, wechselnder Getter und `toJSON()`-Override).
- Der Job scheiterte danach bei `pageE4.goto(.../index.html)` mit einem 30-Sekunden-Playwright-Timeout auf `domcontentloaded`; die DataVault-Assertions selbst meldeten keinen Fehler.
- Ursache im Testaufbau: Der No-BroadcastChannel-Mehrtab-Abschnitt hielt nach Abschluss zweier unabhängiger Race-Fixtures die Tabs `pageE` und `pageE3` weiter offen und öffnete zusätzlich `pageE4`. Die beiden alten Tabs werden nach ihren letzten Assertions geschlossen; `pageE2` bleibt als benötigter Peer erhalten. Dadurch sinkt die gleichzeitig aktive Tab-Zahl, ohne die zu prüfenden Vault-Zustände oder Assertions zu ändern.
- Diese Anpassung ist eine Test-Stabilitätskorrektur, keine Lockerung von Prüfungen. Der neue Browser-/CI-Lauf muss die komplette Sequenz einschließlich des späteren Backup-Import- und AppStore-Vertrags erneut bestehen, bevor die Änderung als behoben gilt.
- `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

### PR #288 – vollständige 19/19-CI und aktuelle DataVault-/Accessibility-Nachweise – 20.12.2026

- Geprüfter Runtime-/Test-Code-Head: `aaa14e010aacc542382e298f74c899d980f76bf2`. Der frische PR-Lauf `50613933311` bis `50613933410` schloss **19/19 Workflows erfolgreich** ab; kein Workflow schlug fehl.
- Inventar-/A–Z-Audit `50613933410`, Job `156176308056`: **81/81 Schritte abgeschlossen**, darunter der echte Main-Shell-/Chromium-Test für DataVault und Professional Suite. Der Project Explorer bestätigte alle **1.017** Repository-Dateien exakt einmal und die bytegenauen Kataloggrößen.
- DataVault-/Professional-Suite-Chromiumvertrag: **41/41 Checks bestanden**. Explizite App-Namespace-Isolation sowie geerbte, nicht aufzählbare, wechselnde Getter- und `toJSON()`-manipulierte `appId`-Werte wurden geprüft. Jeder manipulierte Schreibversuch wurde vor IndexedDB abgewiesen; sämtliche nachfolgenden Mehrtab-, Backup-, Lock-/Delete-Race- und Fach-App-Szenarien liefen bis zum Ende durch. Der vorherige `pageE4.goto()`-Timeout trat nach dem Schließen der zwei nicht mehr benötigten Tabs nicht erneut auf.
- Windows-NVDA-Lauf `50613933335`, Job `156176307236`: **29/29 echte Sprachansagen** im sichtbaren NVDA Speech Viewer bestätigt; **31/31 Gesamtprüfungen** bestanden.
- Farbige 3D-Anatomie `50613933364`, Job `156176307704`: **34/34 Browserchecks** bestanden. Anatomie-Prüfung deckte außerdem 15 männliche Quellsysteme / 2.234 Teile, 18 weibliche Provenienzgruppen / 1.220 Teile, Human-Atlas-Layer, FMA-Mapping, persönliche Porträtintegration, responsiven Viewer und den getrennten Becken-Quellraum ab. Das separate Asset-Audit bestätigte **179/179** gepinnte GLB-Dateien anhand von Git-Blob-SHAs; Meter-Einheiten sind Formatbeleg, keine klinische Kalibrierung.
- Experience-System-Lauf `50613933314`, Job `156176307253`: **40/40 Chromiumchecks** bestanden; Keyboard Studio zusätzlich vollständig durchlaufen. Alle 13 Layouts wechselten die Schreibrichtung korrekt. Die gemeinsame Navigation und der Fensteradapter blieben in der Haupt-Shell integriert.
- Die vorherige Korrektur war ausschließlich Test-Stabilität: Nach vollständig beendeten Race-Fixtures werden `pageE` und `pageE3` geschlossen; `pageE2` bleibt als Peer aktiv. Keine DataVault-Assertion wurde entfernt oder abgeschwächt.
- Produktstatus bleibt bewusst konservativ: **0 vollständig akzeptierte Apps, 10 partial, 86 mit offener app-spezifischer Abnahme**; alle neun individuellen Release-Gates bleiben offen. Die CI-Ergebnisse sind keine Produkt- oder Sicherheitsfreigabe.
- `main` blieb unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 blieb Open/Draft/ungemergt. Die Same-Origin-/Master-Key-Grenze bleibt bestehen: Namespaces sind keine Sandbox und keine Autorisierung.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

### PR #288 – vier zusätzliche App-Teilnachweise im zentralen Abnahmeregister – 20.12.2026

- Der vollständige Pull-Request-Lauf auf dem vorherigen PR-Head `2d6be684a0375fd160c41d9f1b697d0d5fce1cab` bestand **19/19 Workflows**, 0 fehlgeschlagen. Der Inventar-Workflow `50616703046` bestand **82/82 Schritte**; sein echter Main-Shell-/Chromium-Vertrag prüfte DataVault/Professional Suite mit **41/41**.
- Vier bereits vorhandene Registry-Apps hatten einen vollständigen, app-spezifischen Browserlauf, waren aber noch nicht im maschinenlesbaren App-Abnahmeregister als Teilnachweise eingetragen. Ergänzt wurden:
  - `breathing`: **8/8** PASS-Blöcke für Registry/Launcher, lokales Rhythmus-/Rundenspeichern, Start/Pause/Resume/Stop, Verlauf, Reload, 390-px-Layout und Fehlerfreiheit.
  - `trip`: **13** app-relevante PASS-Blöcke aus dem kombinierten Reise-/Packlistenlauf.
  - `packing`: **9** app-relevante PASS-Blöcke aus demselben kombinierten Lauf. Der Gesamttest enthält 17 PASS-Blöcke; fünf gemeinsame Integrations-/Reload-/Responsive-/Fehlerblöcke werden in beiden App-Einträgen als gemeinsamer Integrationsnachweis referenziert. Das bedeutet nicht 22 unabhängige Gesamtprüfungen.
  - `documents`: **8/8** IndexedDB-/Blob-Szenarien mit Launcher, bytegenauem Download, Upload-Abbruch, Favoriten-/Rename-/Delete-Rollback, Retry und Reload.
- Die vier IDs waren bereits vorhanden; es wurden keine doppelten Registry-Einträge oder neuen Apps erzeugt. Alle vier Einträge bleiben `maturity: partial` und führen weiterhin alle **neun Release-Gates** als offen.
- Aktualisierter Kandidatenstand: **0 vollständig akzeptierte, 18 partial, 82 Apps mit individueller Abnahme offen**. Die vorherigen 14 Teilnachweise bleiben unverändert. Kein Gate wurde allein durch erfolgreiche Teiltests geschlossen.
- Diese Änderung aktualisiert ausschließlich Evidenz, Abnahme-Validator, Projekt-Worklog, Abnahmedokument und bytegenaue Projektkataloggrößen; keine Runtime-Funktion und keine Registry-ID wurde verändert. Eine frische CI-Matrix wird für den resultierenden Dokumentations-/Testvertrag ausgeführt.
- `main` bleibt unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Draft und ungemergt. Die read-only Pages-Smokes sind kein Deployment des PR-Branches.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


### PR #288 – Reload-Bereitschaft des Atemtrainer-Tests fail-closed prüfen – 20.12.2026

- Der frische Lauf auf `be630d04cec1b60c8daf9c89f580564f6047ead4` bestand den echten DataVault-/Professional-Suite-Haupt-Shell-Test erneut mit **41/41**. Die Backup-Import-Korrektur bestand den zusätzlichen UI-Regressionsfall: falsche Passphrase leert das Passwortfeld, der Import-Button wird für einen bewussten Retry reaktiviert und ein korrekter Import stellt die zwei synthetischen Namespaces wieder her.
- Der anschließende Atemtrainerlauf bestand Registry/Launcher, lokale Präferenzen, Start/Pause/Resume/Stop, Verlauf und 390-px-Layout. Er scheiterte erst nach dem Reload, weil der Test nur auf das Vorhandensein der älteren `Breathing.getStatus`-API wartete. Diese API kann bereits vorhanden sein, bevor das nachgeladene Workspace-Modul seine `multi-pattern`-Implementierung registriert.
- Der Test wartet jetzt vor dem zweiten Launcher-Aufruf ausdrücklich auf `getStatus().implementation === 'multi-pattern'`. Keine fachliche Assertion wurde entfernt, kein Timeout verlängert und kein Release-Gate geschlossen. Der Reload-/Persistenznachweis gilt erst nach einem erfolgreichen frischen CI-Lauf für den neuen Commit.
- Die nachfolgenden Reise-/Packlisten-, QR-, Documents-Pro-, Arztbuch- und Pages-Smokes waren wegen des vorherigen Atemtrainerfehlers übersprungen; sie müssen in einem vollständigen frischen Inventar-Workflow erneut laufen.
- PR #288 bleibt Draft und ungemergt. `main` bleibt unverändert. Die Atemtrainer-Evidenz bleibt bis zum frischen erfolgreichen Lauf auf dem bisherigen Nachweisstand; keine Produktfreigabe.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## 2026-12-20 – Vollständiger PR-#288-CI-Nachweis nach Breathing-Reload-Korrektur

- Geprüfter Code-/Test-Head: `90cf2b33c6f659c8f91bc7eb70c734c7bb92cc4a` auf Branch `feat/professional-suite-secure-main-20261217`; Commit korrigiert ausschließlich die Synchronisierung des Breathing-Browser-Tests nach einem vollständigen Reload. Der Test wartet jetzt auf `getStatus().implementation === 'multi-pattern'`; keine Assertion wurde entfernt, kein Timeout verlängert, keine Runtime-Funktion geändert.
- Frische Pull-Request-CI auf genau diesem Head: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**. Der Inventory-Job bestand **82/82 Job-Schritte**. [Inventory](https://github.com/haldoaios-Official/HalDo/actions/runs/50625159595) · [Farbige Anatomie](https://github.com/haldoaios-Official/HalDo/actions/runs/50625159845) · [NVDA](https://github.com/haldoaios-Official/HalDo/actions/runs/50625159549) · [Experience System](https://github.com/haldoaios-Official/HalDo/actions/runs/50625159633).
- Echte Main-Shell-/Chromium-Nachweise: DataVault/Professional Suite **41/41**, Atemtrainer **8/8**, Reiseplaner und Packliste zusammen **17/17** (Trip 13, Packliste 9 zugeordnete PASS-Blöcke), Documents Pro **8/8**, QR Studio **9/9**, QR Sticker **6/6**, Arztbuch-Dokumente/Einwilligungen/Überweisungen **10/10**, Fitness **13/13** und Fitness-JSON-Wiederherstellung **11/11**.
- Farbige 3D-Anatomie **34/34 Browserchecks**; der sichtbare zusammengesetzte Viewer bestätigte **179/179 lokale GLB-Teile**. Das ist keine medizinische oder klinische Validierung. NVDA bestätigte **29/29 echte Sprachansagen** im sichtbaren Speech Viewer und **31/31 Gesamtchecks** über acht Apps; kein physischer Lautsprecher-/Kopfhörer-Hörtest wurde damit belegt. Experience System **40/40**, dynamische App-Barrierefreiheit **45/45**, native Chromium-Autofillprüfung **5/5**.
- Die Pages-Smokes Anatomie **7/7**, QR Studio **9/9** und QR Sticker **6/6** lesen ausschließlich die bereits veröffentlichte GitHub-Pages-Version von `main`; sie sind kein Deployment dieses PR-Branches.
- Konservative Produktabnahme unverändert: **0 vollständig akzeptierte Apps, 18 partial, 82 Apps mit individueller Abnahme offen**. Bei allen 18 partial-Apps bleiben alle neun Release-Gates offen. Die Namespace-Filter im DataVault sind keine Sandbox oder Autorisierung; der Dienst bleibt Same-Origin mit gemeinsamem Master-Schlüssel.
- `main` bleibt auf `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Open/Draft/ungemergt. Kein Merge, kein Deployment, keine Produktfreigabe.


## 2026-12-20 – Vollständiger PR-#288-CI-Nachweis auf `a06c3aca`

- Der Acceptance-Gate-SHA-Pin wurde im Testvertrag nach dem ersten rein dokumentarischen Commit `99c769d9` auf den tatsächlich geprüften Produkt-Code-Head `90cf2b33` korrigiert. Der korrigierte Testvertrag besteht im CI-Head `a06c3aca48450d6a6ffceacc327a580cd9ab0d98` jetzt vollständig.
- Frischer PR-CI-Lauf auf genau `a06c3aca`: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**; Inventory-Audit **82/82 Schritte**. [Inventory](https://github.com/haldoaios-Official/HalDo/actions/runs/50627075139) · [Farbige Anatomie](https://github.com/haldoaios-Official/HalDo/actions/runs/50627075148) · [NVDA](https://github.com/haldoaios-Official/HalDo/actions/runs/50627075141) · [Experience System](https://github.com/haldoaios-Official/HalDo/actions/runs/50627075040) · [Media Studios](https://github.com/haldoaios-Official/HalDo/actions/runs/50627075076).
- Main-Shell-/Chromium: DataVault **41/41**, Atemtrainer nach vollständigem Reload **8/8**, Travel Planner + Packliste **17/17**, Documents Pro **8/8**, QR Studio **9/9**, QR Sticker **6/6**, Arztbuch-Dokumente/Einwilligungen/Überweisungen **10/10**, Fitness **13/13**, Fitness-JSON-Backup **11/11**.
- 3D-Anatomie **34/34**, sichtbarer lokaler Skelett-Viewer **179/179 GLB-Teile**. NVDA: **29/29 echte Sprachansagen**, **31/31 Gesamtchecks** über acht Apps. Experience System **40/40**, dynamische App-Barrierefreiheit **45/45**, Basisprüfungen **3/3**, natives Chromium-Autofill **5/5**. Media Studios: **34/34 aktive Chromium-Checks**, **15/15 Haupt-Shell-Integrationschecks**, **12/12 ZIP-Portabilitätschecks**.
- Pages-Smokes Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6** lesen nur die veröffentlichte `main`-Version; kein Deployment des PR-Branches. Der physische Lautsprecher-/Kopfhörer-Hörtest und klinische Anatomievalidierung sind nicht belegt.
- Produktabnahme: **0 accepted, 18 partial, 82 offen**; alle neun individuellen Release-Gates der 18 partial-Apps bleiben offen. `main` bleibt `b5e6d7bb…`; PR #288 bleibt Draft und ungemergt. DataVault-Namespace ist keine Same-Origin-Sandbox oder Autorisierung.


## 2026-12-20 – DataVault-Metadaten offengelegt und explizit geprüft

- Architektur-Review der unveränderten DataVault-Datenstruktur: Neben AES-GCM-Chiffretext bleiben die Datenbankschlüssel, Vault-ID, zufällige Datensatz-ID, App-Namespace, IV sowie `createdAt`/`updatedAt` außerhalb des verschlüsselten Payloads sichtbar.
- Korrektur eines zu weit gefassten Quellkommentars; README und DataVault-Oberfläche nennen die unverschlüsselten technischen Metadaten jetzt ausdrücklich. Die Datensatzinhalte (Titel, Mandanten-/Aktenangaben, Notizen usw.) bleiben im AES-GCM-Chiffretext.
- Der echte Main-Shell-/Chromium-Test prüft jetzt die vollständige IndexedDB-Feld-Allowlist und parsebare Erstellungs-/Änderungszeitstempel zusätzlich zum bisherigen Nachweis, dass synthetische vertrauliche Payload-Werte nicht im Klartext gespeichert sind. Der bestehende PASS-Block bleibt derselbe; es wird kein Checkcount künstlich erhöht.
- Keine Änderung am Verschlüsselungsschema, Schlüsselableitung, API-Vertrag, Registry oder Datensatzformat. Dies ist eine Korrektur der Sicherheitsdokumentation plus engerer Metadaten-Regressionstest. Der neue PR-Head benötigt seinen eigenen vollständigen CI-Lauf; bisherige Evidenz bleibt auf dem zuvor geprüften Commit gepinnt.


## 2026-12-20 – DataVault-Metadaten-Allowlist und vollständiger PR-CI-Nachweis auf `638b945d`

- Exakter PR-Code-/Test-Head: `638b945d4fa0758f321cb31cb6efd8560d50d40d`. Vollständige aktuelle Pull-Request-CI auf genau diesem Commit: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**; App-Inventory-Audit **82/82 Job-Schritte**. [Inventory](https://github.com/haldoaios-Official/HalDo/actions/runs/50632993385) · [Farbige Anatomie](https://github.com/haldoaios-Official/HalDo/actions/runs/50632993318) · [NVDA](https://github.com/haldoaios-Official/HalDo/actions/runs/50632993235) · [Experience System](https://github.com/haldoaios-Official/HalDo/actions/runs/50632993271) · [Media Studios](https://github.com/haldoaios-Official/HalDo/actions/runs/50632993243).
- DataVault / Professional Suite **41/41**. Der Test bestätigt zusätzlich die genaue Allowlist der sichtbaren technischen IndexedDB-Felder: `appId`, `ciphertext`, `createdAt`, `id`, `iv`, `key`, `updatedAt`, `vaultId`. Der bestehende PASS-Block prüft ferner, dass synthetische sensible Payload-Inhalte nicht im Klartext persistiert werden; kein künstlicher Checkcount-Zuwachs.
- Weitere Main-Shell-/Chromium-Verträge: Atemtrainer nach vollständigem Reload **8/8**; Reiseplaner + Packliste **17/17**; QR Studio **9/9**; QR Sticker **6/6**; Documents Pro IndexedDB Blob/Wiederherstellung **8/8**; Arztbuch Dokumente/Einwilligungen/Überweisungen **10/10**; Fitness **13/13** und Fitness JSON-Backup/Wiederherstellung **11/11**.
- Farbige 3D-Anatomie **34/34 Browserchecks**; der sichtbare zusammengesetzte Viewer bestätigte **179/179 lokale GLB-Teile**. Zusätzliche Pelvis-Source-Space-, Transformation- und Boundary-Source-Diagnostics liefen erfolgreich. Dies ist keine klinische oder medizinische Validierung.
- NVDA: **29/29 echte Sprachansagen** im Speech Viewer und **31/31 Gesamtchecks** über acht Apps; kein physischer Lautsprecher-/Kopfhörer-Hörtest. Experience System **40/40**, dynamische App-Barrierefreiheit **45/45**, Basis-A11y **3/3**, natives Chromium-Autofill **5/5**. Media Studios **34/34** aktive Chromium-Checks, **15/15** Haupt-Shell-Integrationschecks, **12/12** ZIP-Portabilitätschecks.
- Read-only Pages-Smokes: Anatomie **7/7**, QR Studio **9/9**, QR Sticker **6/6**. Diese prüfen ausschließlich die bereits veröffentlichte `main`-Version und deployen den PR-Branch nicht.
- Acceptance-Gate-Pins, acht PR-spezifische Suite-Nachweise und `app-acceptance-evidence.json` sind auf den exakt geprüften Head `638b945d4fa0758f321cb31cb6efd8560d50d40d` und den Inventory-Lauf aktualisiert. Der nächste Commit ändert nur Evidenz, Acceptance-Testvertrag, Projektjournal und Projektkataloggrößen; für diesen Snapshot-Nachfolger wird erneut die vollständige CI verlangt.
- Produktabnahme bleibt **0 vollständig akzeptierte Apps, 18 partial und 82 mit individueller Abnahme offen**; bei allen 18 partial-Apps bleiben alle neun Release-Gates offen. DataVault-Namespaces sind keine Same-Origin-Sandbox oder Autorisierung. `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Open/Draft/ungemergt. Kein Merge, kein Deployment, keine Produktfreigabe.


## 2026-12-20 – Professional Suite: mobile viewport and keyboard regression

- Review der bestehenden Professional-Suite-Fenster ergab, dass der gemeinsame Fenster-Manager feste Pixelmaße unverändert übernimmt. Die drei Fachfenster verwendeten bisher Desktop-Breiten von 900–940 px und wurden dadurch auf schmalen Viewports außerhalb des sichtbaren Bereichs geöffnet.
- Der lokale Professional-Suite-Öffner begrenzt seine Fensterbreite auf Viewportbreite minus 60 px und die Höhe auf Viewporthöhe minus 120 px. Der gemeinsame globale Fenster-Manager und andere Apps bleiben unverändert.
- Der echte Chromium-Test ergänzt 390 × 844 px Prüfungen für Anwälte, Gesetze und Logo/Patent: Fenstergrenzen, kein horizontaler Inhaltsoverflow sowie Tastatur-Tab-Reihenfolge der nativen Eingabefelder, amtlichen Quellenlinks, Speicheraktionen und Auswahlfelder.
- Die drei neuen Browserprüfungen sind Teil des Professional-Suite-Vertrags. Der commitgebundene vollständige PR-CI-Lauf steht für diesen neuen Quell-/Teststand noch aus; bis dahin wird kein zusätzlicher Abnahmestatus beansprucht.


## 2026-12-20 – Korrektur des Professional-Suite-Mobile-Test-Harness

- Der erste frische Chromium-Lauf auf `300c6c5` erreichte die neuen Mobilprüfungen, brach jedoch beim Auslesen des umgebenden Fensters ab: Der Test verwendete nur `.closest('.window')`, während der HalDo-Fenstermanager im betroffenen Pfad `.win-pro` bereitstellt. Der Fehler war damit im Test-Harness, nicht in der Fenstergrößenbegrenzung selbst.
- Alle drei Messungen (Anwälte, Gesetze, Logo/Patent) erkennen jetzt beide gültigen Wrapper-Klassen `.win-pro,.window`, analog zum bestehenden Helfer zum Schließen verwalteter Fenster.
- Keine Änderung am Runtime-Code in diesem Korrekturcommit. Der vollständige PR-CI-Lauf muss auf dem neuen Commit erneut erfolgreich sein; Mobil-/Tastaturabnahme bleibt bis dahin unbestätigt.


## 2026-12-20 – Professional Suite 47/47 und vollständige CI auf `3110006`

- Der erste Lauf auf `300c6c5` scheiterte ausschließlich im Mess-Harness, weil der Test nur `.window` statt beider vorhandener HalDo-Wrapper `.win-pro,.window` auflöste. Nach der Korrektur bestand der echte Browserlauf auf `3110006c1061cfa84572f7ec81db949358bc06ac`.
- Exakte CI-Evidenz auf diesem Head: **19/19 PR-Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**; Inventory-Audit **82/82 Job-Schritte**. [Inventory-/Professional-Suite-Lauf](https://github.com/haldoaios-Official/HalDo/actions/runs/50638916452).
- DataVault/Professional Suite bestand **47/47 Checks**. Das Protokoll enthält explizit sechs neue PASS-Blöcke: 390 × 844 px ohne Fenster-/Inhaltsüberlauf in Anwälte, Gesetze und Logo/Patent; außerdem je eine geprüfte Tab-Reihenfolge für die drei Arbeitsbereiche.
- Die app-spezifischen Evidence-Einträge `anwaelte-pro`, `gesetze-pro` und `logo-patent-pro` dokumentieren nun diese responsive-/Tastatur-Scopes. DataVault-Metadaten sind präzise beschrieben: acht sichtbare technische IndexedDB-Felder bleiben außerhalb des Chiffretexts; sensible Payload-Inhalte bleiben AES-GCM-verschlüsselt.
- Kein Runtime-Code wurde im vorliegenden Evidenznachfolger geändert. Die drei Fach-Apps bleiben `partial`; **alle neun Freigabe-Gates je App bleiben offen**. Gesamtstatus unverändert: 0 vollständig akzeptiert, 18 partial, 82 app-spezifische Abnahmen offen.
- `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Open/Draft/ungemergt. Kein Merge und kein Deployment. Der Evidenz-/Gate-/README-Nachfolger benötigt seinen eigenen vollständigen CI-Lauf.


## 2026-12-20 – Acceptance-Gate-SHA-Korrektur nach Evidenzsnapshot

- Die erste Snapshot-CI auf `266dadc` zeigte zwei abhängige Gate-Fehler: Inventory und Router-AI brachen beide im gemeinsamen Schritt `Validate app-specific acceptance evidence and fail-closed release gates` ab. Der Router-Core- und Browservertrag selbst hatte seine Prüfungen bereits bestanden.
- Ursache: Vier Assertions im Acceptance-Gate erwarteten den PR-Test-Head `3110006c1061cfa84572f7ec81db949358bc06ac` mit einem versehentlich angehängten `40d`. Die Evidence-Datei enthielt den korrekten 40-stelligen SHA.
- Korrektur: ausschließlich die vier Literal-Erwartungen im Gate-Test auf den exakten 40-stelligen SHA berichtigt; Projektkataloggrößen nachgeführt. Kein Runtime-Code und keine Release-Gates geändert. Vollständige CI auf dem Korrekturcommit erneut erforderlich.


## 2026-12-20 – Professional Suite: 360px-/320px-Responsive-Prüfung

- Die bestätigte 390×844-px-Basis wurde auf 360 px und 320 px erweitert; Anwälte, Gesetze und Logo/Patent werden jeweils in der echten HalDo-Haupt-Shell geöffnet und auf Fenstergrenzen, vertikale Sichtbarkeit und horizontalen Inhaltsüberlauf geprüft.
- Der Professional-Suite-Öffner respektiert jetzt die 280-px-Mindestbreite des gemeinsamen Fenstermanagers, damit seine Startposition auf 320-px-Viewports anhand der tatsächlich verwendeten Fensterbreite berechnet wird.
- Die drei Fachraster verwenden responsive CSS-Minima, die sich bei schmalen Inhaltsflächen auf 100 Prozent ihrer verfügbaren Breite begrenzen. Die globale Fensterarchitektur bleibt unverändert.
- Die neuen 360-/320-px-Browserchecks müssen auf dem neuen Commit vollständig bestehen. Bis zur frischen PR-CI wird keine zusätzliche Responsive-Abnahme behauptet; bestehende sechs PASS-Blöcke für 390 px/Tabnavigation bleiben separat nachgewiesen.


## 2026-12-20 – Professional Suite 53/53: 390-, 360- und 320-px-Layouts

- Exakter Code-/Test-Head: `724966e33967eeaa766b2ec944dc6e8fc1151aff`. Frische vollständige PR-CI: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**; Inventory-Audit **82/82 Schritte**. [Inventory-/Professional-Suite-Lauf](https://github.com/haldoaios-Official/HalDo/actions/runs/50642835757).
- DataVault/Professional Suite besteht **53/53**. Neben 390 × 844 px und den drei Tastatursequenzen bestehen jetzt auch je drei Fenster-/Overflow-Prüfungen bei 360 px und 320 px für Anwälte, Gesetze und Logo/Patent.
- Zusätzliche app-spezifische Belege im selben Lauf: Atemtrainer 8/8; Reiseplaner/Packliste 17/17; Documents Pro 8/8; Arztbuch Dokumente/Einwilligungen/Überweisungen 10/10; Fitness 13/13 plus JSON-Backup/Wiederherstellung 11/11; QR Studio 9/9 und QR Sticker 6/6.
- Acceptance-Evidenz und Gate-Testvertrag werden im nachfolgenden Snapshot auf exakt diesen Head aktualisiert. Die Fach-Apps bleiben `partial`; alle neun Release-Gates je App bleiben offen. Gesamtstatus: 0 vollständig akzeptiert, 18 partial, 82 app-spezifische Abnahmen offen.
- `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Draft und ungemergt. Kein Merge und kein Deployment. Der Evidenzsnapshot benötigt seinen eigenen vollständigen CI-Lauf.


## 2026-12-20 – Tastaturnavigation bei 360 px und 320 px

- Die responsive Prüfungen der Professional Suite werden um Tastatur-Sequenzen bei 360 px und 320 px ergänzt. Für Anwälte muss Tab im Arbeitsbereich zum nächsten nativen Feld wechseln; in Gesetze werden amtlicher Quellenlink und verschlüsselte Merken-Aktion erreicht; im Logo-Studio folgen Untertitel, Farbwahl und Formauswahl.
- Je App und Breite entsteht ein eigener PASS-Block: sechs neue Tastaturprüfungen (drei Arbeitsbereiche × zwei schmale Viewports). Die bisherigen 390-px-Keyboardtests sowie Fenster-/Overflowtests bei 390/360/320 bleiben bestehen.
- Reiner Test-/Dokumentationscommit; keine neue Runtime- oder Releasefreigabe. Der exakte Commit benötigt vollständige frische PR-CI.


## 2026-12-20 – Professional Suite 59/59: Tastatur bei 360 px und 320 px

- Exakter Code-/Test-Head: `a52eb6a44703a41f50cd0852a5260af24350a960`. Frische vollständige PR-CI: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**; Inventory-Audit **82/82 Schritte**. [Inventory-/Professional-Suite-Lauf](https://github.com/haldoaios-Official/HalDo/actions/runs/50645953693).
- DataVault/Professional Suite besteht **59/59**. Die drei Arbeitsbereiche bestehen Fenster-/Overflowprüfungen bei 390, 360 und 320 px sowie Tastatur-Tab-Sequenzen bei allen drei Breiten: Anwälte zum nächsten Feld; Gesetze zum amtlichen Quellenlink und verschlüsselten Merken; Logo/Patent zu Untertitel, Farbe und Form.
- Die sechs zusätzlichen Keyboard-PASS-Blöcke bei 360/320 px (drei Apps × zwei Viewports) sind im echten Chromiumprotokoll bestätigt. Neun responsive und neun Tastatur-PASS-Blöcke bilden die 18 mobilen Prüfblöcke.
- Der Abnahmevertrag und die App-Evidenz werden im nachfolgenden Snapshot auf 59/59 aktualisiert. Die Fach-Apps bleiben `partial`; alle neun Release-Gates je App bleiben offen. Gesamtstatus: 0 vollständig akzeptiert, 18 partial, 82 app-spezifische Abnahmen offen.
- `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Draft und ungemergt. Kein Merge und kein Deployment. Der Evidenzsnapshot benötigt seinen eigenen vollständigen CI-Lauf.


## 2026-12-20 – Rückwärtsnavigation mit Shift+Tab bei schmalen Viewports

- Die echten Professional-Suite-Haupt-Shell-Tests prüfen die Tastaturreihenfolge jetzt in beiden Richtungen bei 360 px und 320 px.
- Anwälte: Shift+Tab kehrt vom nächsten nativen Eingabefeld zum ersten Feld zurück. Gesetze: Shift+Tab läuft von der verschlüsselten Merken-Aktion über den amtlichen Quellenlink zurück zur Suche. Logo/Patent: Shift+Tab läuft von der Formauswahl über Farbe und Untertitel zurück zum Namen.
- Sechs zusätzliche PASS-Blöcke (drei Arbeitsbereiche × zwei Viewports) sollen verhindern, dass nur die Vorwärtsnavigation funktioniert. Die vorherigen 390/360/320-Fenster- und Vorwärts-Tab-Prüfungen bleiben unverändert.
- Nur Browser-Test und Dokumentation geändert; keine Runtime-Logik, Datenformate, Freigabe-Gates oder `main`-Änderung. Die vollständige PR-CI muss den neuen Test-Head prüfen.


## 2026-12-20 – Professional Suite 65/65: Shift+Tab-Rückwärtsnavigation

- Exakter Code-/Test-Head: `b9aa414f5f4c987bf36af09f45923163fa5df4ee`. Frische vollständige PR-CI: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**; Inventory-Audit **82/82 Schritte**. [Inventory-/Professional-Suite-Lauf](https://github.com/haldoaios-Official/HalDo/actions/runs/50648469512).
- Der echte DataVault-/Professional-Suite-Chromiumlauf besteht **65/65**. Alle sechs neuen Rückwärtsnavigationen sind im Protokoll explizit bestanden: Anwälte, Gesetze und Logo/Patent jeweils bei 360 und 320 px.
- Anwälte: Shift+Tab zum ersten nativen Feld. Gesetze: von der verschlüsselten Merken-Aktion über den amtlichen Quellenlink zurück zur Suche. Logo/Patent: von der Formauswahl über Farbe und Untertitel zurück zum Namen.
- Die app-spezifischen Evidence-Einträge führen jetzt neun responsive, neun Vorwärts-Tab- und sechs Shift+Tab-PASS-Blöcke. Der Abnahmevertrag verlangt zusätzlich den dokumentierten Shift+Tab-Nachweis je Fach-App.
- Im selben Inventarlauf bestanden: Atemtrainer 8/8, Reiseplaner/Packliste 17/17, QR Studio 9/9, QR Sticker 6/6, Documents Pro 8/8, Arztbuch Dokumente/Einwilligungen/Überweisungen 10/10, Fitness 13/13 und JSON-Wiederherstellung 11/11.
- Separater Anatomie-Workflow: **10/10 Job-Schritte erfolgreich**, 34/34 Browserchecks und 179/179 lokale GLB-Teile im sichtbaren Viewer. [Anatomie-Workflow](https://github.com/haldoaios-Official/HalDo/actions/runs/50648469543). Das ist ein Browser-/Geometrie-Nachweis, keine klinische Freigabe.
- Release-Status unverändert: 0 vollständig akzeptiert, 18 partial, 82 app-spezifische Abnahmen offen; neun Gates je partial-App offen. `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Draft/ungemergt. Kein Merge, kein Deployment.


## 2026-12-20 – FFmpeg-CI-Zeitgrenze und Projektkatalogkorrektur

- Im vollständigen PR-Lauf auf 5f8a65f3093774511e9f251626d088f33a7f221a bestanden Acceptance Gate und die übrigen frühen Inventarverträge. Der Lauf blieb anschließend in der FFmpeg-APT-Installation des Media-Studios-Workflows ohne sichtbaren Fortschritt stehen.
- Der Media-Workflow begrenzt APT-Netzwerk- und Paket-Lock-Wartezeiten jetzt explizit; jede APT-Operation hat eine harte Zeitgrenze und der FFmpeg-Installationsschritt ist auf 20 Minuten begrenzt. FFmpeg sowie der benötigte libvpx-Encoder bleiben zwingende Testvoraussetzungen; ein fehlendes Codec-Feature wird nicht übersprungen.
- Die erste neue Inventar-CI auf 9b432ff9024922585371b0a15c983f471ae6e30f bestätigte den Acceptance Gate erneut mit PASS, meldete danach jedoch einen reinen Projektkatalog-Größenfehler: .github/workflows/validate-media-studios.yml hatte im Git-Checkout 5.861 Bytes, während der Katalog noch 5.367 enthielt. project-catalog.json wurde auf den CI-verifizierten Wert 5.861 korrigiert.
- Keine App-Runtime, Datenformate, Registry-IDs oder Release-Gates wurden durch diese CI-/Katalogkorrekturen geändert. Der neue exakte Commit benötigt seinen eigenen vollständigen 19-Workflow-Lauf.
- Produktstatus und Freigabegrenze bleiben unverändert: 0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen; neun Release-Gates bleiben je partial-App offen. Kein Merge, kein Deployment und keine Produktfreigabe.

## 2026-12-20 – Vollständige 19/19-CI auf PR-Code-Head 79a78d6

- Exakter geprüfter Runtime-/Test-Code-Head: `79a78d6d0232ced7138def774c7d279b73bde88d`. Frische Pull-Request-CI: **19/19 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**.
- App-Inventar-Audit: **82/82 Job-Schritte erfolgreich**; das Acceptance-Gate meldet ausdrücklich `PASS`. Die Kandidaten-Registry enthält 100 Apps in 26 Kategorien mit 139 eindeutigen Kategoriezuordnungen; 39 Planverweise und 236 unbenannte Sollplätze bleiben transparent offen.
- DataVault/Professional Suite: **65/65 echte Haupt-Shell-/Chromiumchecks**. Responsive-Prüfungen bei 390/360/320 px sowie Tab- und Shift+Tab-Navigation für Anwälte, Gesetze und Logo/Patent sind bestanden. Die sechs Rückwärtsnavigationen bei 360/320 px sind im CI-Protokoll jeweils als PASS belegt.
- Farbige 3D-Anatomie: **34/34 Browserchecks**; **179/179 lokale GLB-Teile** werden im sichtbaren WebGL-Skelett-Viewer geladen; das persönliche 240×320-Porträt wurde dekodiert. Vier Becken-GLBs bleiben in einem separaten Quellraum. Kein klinischer Vollständigkeits- oder Validierungsnachweis.
- Windows-NVDA: **29/29 echte Sprachansagen** im sichtbaren Speech Viewer, **31/31 Gesamtprüfungen** über acht Apps. Experience System: **40/40 Chromiumchecks**, dynamische Formular-Accessibility 45/45, Basis-Accessibility 3/3 und natives Chromium-Autofill 5/5.
- Media Studios: **34/34** Musik-/Video-Chromiumchecks, **15/15** HalDo-Haupt-Shell-Integrationen, **12/12** Musikprojekt-ZIP-Export-/Restorechecks; FFmpeg 8.0.1 und libvpx-Encoder wurden verifiziert.
- Weitere Workflows für Update Center, Avatar/Voice Hub, Shared Control, Storage-Caller, Budget, Welcome, Cloudflare Worker, A–Z-Katalog, Anatomy GLB Assets, Jarvis, Health Tracker, Router, Arztbuch und Live Wallpapers bestanden ebenfalls.
- Die PR-Kandidatenabnahme bleibt **0 vollständig akzeptiert, 18 partial, 82 app-spezifische Abnahmen offen**; alle neun individuellen Release-Gates je partial-App bleiben offen. Der DataVault ist weiterhin ein gemeinsamer Same-Origin-Dienst mit gemeinsamem Master-Schlüssel, keine Sandbox oder Mandantentrennung.
- `main` bleibt unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`. PR #288 bleibt Open/Draft/ungemergt; der Branch liegt 267 Commits voraus und 0 dahinter. Kein Merge, kein Deployment und keine Produktfreigabe.
- Die nachfolgende Snapshot-Aktualisierung ändert ausschließlich Evidenz-/Dokumentation und Projektkatalog; sie benötigt ihren eigenen vollständigen CI-Lauf.


## Nachfolgende CI-Korrektur – 20.12.2026

Der Dokumentations-Snapshot auf `fe5dd17dd28a1701e34eb135486809ce953edb03` wurde mit 16/19 erfolgreichen Workflows geprüft. Die drei roten Läufe hatten zwei klar identifizierte Ursachen: Inventory und Router AI stoppten am Acceptance-Gate wegen eines inkonsistenten Evidenz-Pins (die App-Testnachweise zeigten noch auf `b9aa414`, während der Snapshot `79a78d6` als geprüften Commit auswies); Media Studios lief in ein hartes 300-Sekunden-APT-Kommando-Timeout beim FFmpeg-Abhängigkeitsdownload.

Korrektur auf dem PR-Branch:
- Die App-spezifischen Evidence-Einträge und die Acceptance-Testassertions werden jetzt gemeinsam auf den bereits vollständig verifizierten Test-Head `79a78d6d0232ced7138def774c7d279b73bde88d` und seine tatsächlich erfolgreichen CI-Läufe `50654145221` (Inventar/Professional Suite) sowie `50654145247` (Anatomie) gepinnt. Keine Assertion wird entfernt oder abgeschwächt; Commit, Testdatei, Resultatanzahl und Run-URL müssen weiterhin exakt übereinstimmen.
- Die FFmpeg-Installation behält FFmpeg und den libvpx-Encoder als zwingende Voraussetzungen. Das Zeitlimit eines einzelnen APT-Kommandos steigt von 300 auf 900 Sekunden; das harte Schrittlimit bleibt 20 Minuten.
- Keine App-Runtime, Datenformate, Registry-IDs, Produktreifegrade oder Release-Gates werden dadurch geändert.

Die Korrekturen selbst benötigen eine neue vollständige PR-CI. Bis deren Abschluss gilt der letzte nachweislich grüne Stand `79a78d6`; der neue Branch-Head wird nicht als freigegeben behandelt. PR #288 bleibt Draft und ungemergt; `main` bleibt unverändert.

## 2026-12-20 – PR #288: vollständige Branch-CI und getrennte Commitrollen

- Exakter zuletzt vollständig geprüfter Branch-Head: `03f811e380cf4e39a1c5c83e6ec7beecbd43b539`; GitHub bestätigt **19/19 PR-Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**. Der Vergleich mit `main` zeigt **281 Commits voraus, 0 dahinter**; `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`.
- Das Inventar-Audit bestand **82/82 Job-Schritte** und meldete Acceptance Gate `PASS`. DataVault/Professional Suite bestand **65/65** echte Haupt-Shell-/Chromiumchecks; Farbige Anatomie **34/34** samt **179/179** lokalen GLB-Teilen; Windows-NVDA **29/29** Speech-Viewer-Ansagen und **31/31** Gesamtprüfungen; Experience **40/40**; Media Studios **34/34**, Haupt-Shell **15/15** und Musikprojekt-ZIP-Export/-Restore **12/12**. Die 19 konkreten Workflow-Run-IDs sind im maschinenlesbaren Acceptance-Evidenzobjekt hinterlegt.
- Der App-/Runtime-Code-Test-Head `79a78d6d0232ced7138def774c7d279b73bde88d` bleibt als Quelle der detaillierten App-Einzelbelege erhalten. Der Vergleich `79a78d6..03f811e` enthält 14 Commits in genau sieben Dateien: Media-Workflow, Professional-README, Acceptance-Evidenz, Acceptance-Gate-Dokumentation, Worklog, Projektkatalog und Acceptance-Gate-Test. Es wurden keine App-Runtime-Dateien geändert.
- Die Evidenz unterscheidet nun explizit zwischen `codeTestedCommit` (79a78d6, App-/Runtime-Testbelege) und `latestFullPrCiCommit` (03f811e, vollständiger Branch-CI-Lauf). Der Acceptance-Test prüft beide SHA-Rollen, den Branchvergleich und alle 19 konkreten Run-IDs. Keine Assertions oder Release-Gates wurden entfernt oder abgeschwächt.
- Der vorliegende Nachtragscommit aktualisiert ausschließlich die Abnahmeevidenz, Gate-Dokumentation, Professional-README, Worklog, Acceptance-Testvertrag und die dazugehörigen Katalog-Bytegrößen. Für diesen neuen Commit muss die vollständige PR-CI erneut laufen; der Parent `03f811e380cf4e39a1c5c83e6ec7beecbd43b539` bleibt der letzte vollständig grüne Branch-Head.
- Produktstatus unverändert: **0 vollständig akzeptiert, 18 partial, 82 app-spezifische Abnahmen offen**; alle neun individuellen Release-Gates je Teilnachweis bleiben offen. Der DataVault ist weiterhin ein lokaler Same-Origin-Dienst mit gemeinsamem Master-Schlüssel, keine Sandbox oder Mandantentrennung. Kein Merge, kein Deployment, keine Produktfreigabe.

## 2026-12-20 – Korrektur der Run-ID-Auswertung im Acceptance-Gate

- Die neue Assertion liest die 19 GitHub-Run-IDs jetzt direkt aus dem letzten URL-Pfadsegment statt über eine komplex escapte Regex. Damit wird derselbe konkrete Run-Satz geprüft, ohne URL-Escaping als zusätzliche Fehlerquelle.
- Die Assertion für 19 exakte Run-IDs, 19/19 erfolgreiche Workflows, 0 Fehler, 0 aktive Läufe, die Branch-Distanz und die getrennten Code-/CI-Commits bleibt vollständig erhalten.
- Der vorherige Nachtragscommit `6154b54090709e39bf7b1eb7edb4f39fa440294b` wird wegen dieser Testcodekorrektur nicht als Freigabestand behandelt. Dieser Korrekturcommit benötigt seine eigene vollständige PR-CI.

## 2026-12-20 – Anatomie: GLB-Provenienz und Kinder-/Neugeborenen-Grenze

- Auf exakt geprüftem PR-Head `bcaccb900451234dbc837d0bc496f85703e4469e` bestand die vollständige Pull-Request-CI mit **19/19 Workflows**, 0 Fehlern und 0 aktiven Läufen. Das Inventar-Audit bestand **82/82 Job-Schritte**, meldete `HalDo app acceptance gate: PASS` und schloss DataVault/Professional Suite mit **65/65**, Atemtrainer **8/8**, Reise-/Packplanung **17/17**, QR Studio **9/9**, QR Sticker **6/6**, Documents Pro **8/8** und Arztbuch-Dokumente/Einwilligungen/Überweisungen **10/10** ab.
- Die Anatomie-App bestand **34/34** aktuelle Browserprüfungen; der sichtbare WebGL-Skelett-Viewer lud **179/179 lokale GLB-Teile**. Die weibliche Human-Atlas-Referenzbasis blieb getrennt mit 17/17 Gruppen und 1.212 Meshes; optionale Schwangerschaftsreferenzen bleiben getrennt.
- Das Inventar-Provenienz-Audit (Run [50661762767](https://github.com/haldoaios-Official/HalDo/actions/runs/50661762767)) prüfte **537 GLB-Dateien** strukturell und dokumentierte: alle **179/179 weiblich benannten Knochen-GLBs** sind Blender-Adaptionen aus `adult_male`; **178/178 baby/neonate-markierte GLBs** haben übereinstimmende lokale Vertex-/Topologie-Signaturen zu gleichnamigen `adult_male`-Assets und tragen `adapted_from adult_male`. Die weiblich und männlich benannten GLB-Ordner sind nur partielle Knochenprofile.
- Daraus folgt ausdrücklich: Diese Dateien belegen keine unabhängig dokumentierten weiblichen oder neonatalen Spezimen-/Morphometriemodelle. Unabhängige Säuglings-/Neugeborenen-Ganzkörpergeometrie ist in diesem Bestand nicht vorhanden und bleibt fail-closed. Pädiatrische Forschungsquellen, externe Neugeborenen-Gehirnatlanten, HDBR/NCI-PHANTOM und die optionale 8-Mesh-Schwangerschaftsreferenz werden nicht als integrierte vollständige Körpermodelle dargestellt.
- Diese Grenze wurde als `knownLimitations` und `assetProvenanceAudit` beim Anatomie-Evidenzeintrag strukturiert erfasst. Der Acceptance-Test prüft ausdrücklich die Dateizahlen, adult-male-Abstammung, fehlende unabhängige Spezimenvalidierung und fail-closed-Verfügbarkeit. Die Anatomie bleibt `partial`; kein Release-Gate wurde geschlossen.
- Der vollständige CI-Nachweis bleibt getrennt vom App-Code-Teststand 79a78d6. Dieser Provenienz-/Dokumentations-Nachtrag benötigt seinen eigenen vollständigen PR-CI-Lauf. `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Draft und ungemergt. Kein Merge und kein Deployment.

## 2026-12-20 – Provider Center: gezielte Legacy-Key-Sicherheitsregression

- Der bestehende API-Key-Manager bleibt im Nur-Hinweis-Modus. Die Runtime wurde in diesem Schritt nicht geändert: keine neue Schlüssel-Eingabe, kein Klartext-Export, kein Login-/Tenant-Versprechen und kein Providerverkehr.
- Neue echte Haupt-Shell-/Playwright-Suite: `scripts/test-provider-center-browser.mjs`. Sie nutzt ausschließlich synthetische Marker und prüft den leeren Zustand, die Anzeige nur von Providernamen statt Secret-Werten, fehlende Eingabe-/Exportflächen, keine Provider-Endpunktaufrufe, Löschabbruch und bestätigte lokale Bereinigung.
- Zusätzliche Negativfälle: beschädigtes Legacy-JSON bleibt sichtbar nicht verifizierbar; verweigerter `localStorage.getItem`-Zugriff wird nicht als leer interpretiert; ein künstlicher `QuotaExceededError` erhält den vorherigen gespeicherten Wert und lässt die Warnung sichtbar.
- Die Suite wurde in `.github/workflows/validate-jarvis-provider.yml` aufgenommen (Syntaxprüfung plus echter Browserlauf) und im Multi-User-Masterplan dokumentiert. Der Projektkatalog wurde um die neue Testdatei ergänzt; Bytegrößen der geänderten Einträge sind synchronisiert.
- Dieser Testnachtrag muss auf seinem eigenen neuen PR-Head durch den vollständigen 19-Workflow-Lauf bestehen. Bis dahin bleibt `b2b6420091dc29956577b156cd46bdbe7198a8bc` der letzte vollständig grüne Head. Kein Merge, kein Deployment und keine Produktfreigabe.

## 2026-12-20 – Korrektur der Projektkatalog-Statuszählung

- Die neue Provider-Center-Browserregression wurde im Katalog korrekt als zusätzliche Datei mit Status `quality-tooling` aufgenommen (1018 Einträge); die erste frische PR-Inventarprüfung fand anschließend eine nicht mitgezählte Statuskategorie.
- `project-catalog.json.statusCounts` wurde direkt aus allen 1018 Einträgen neu berechnet. `quality-tooling` beträgt jetzt 130; die Summe aller Statuszahlen stimmt wieder exakt mit `fileCount` überein. Keine App-Runtime, Registry-ID oder Abnahmegrenze wurde geändert.
- Die neue Provider-Center-Regressionssuite und der Jarvis-/Worker-Vertrag liefen im Workflow `50665720206` bereits erfolgreich; nach dieser Katalogkorrektur benötigt der neue Commit erneut den vollständigen 19-Workflow-Lauf.

## 2026-12-20 – Anatomie: vollständigen 178/178-Geometrieaudit im Lernmodus sichtbar machen

- Exakter Ausgangsstand `b2b6420091dc29956577b156cd46bdbe7198a8bc`: vollständige PR-CI **19/19 erfolgreich**, 0 Fehler, 0 aktiv. Inventar-Audit **82/82**; Farbige Anatomie **34/34**; sichtbarer zusammengesetzter Skelett-Viewer **179/179 lokale GLB-Teile**. [Inventory](https://github.com/haldoaios-Official/HalDo/actions/runs/50663262157) · [Anatomie](https://github.com/haldoaios-Official/HalDo/actions/runs/50663262009).
- Die App zeigte noch einen inzwischen überholten Hinweis, dass die Baby-Verzeichnisdateien bis zur Einzelprüfung unverifiziert seien. Der vollständige Cross-Profile-Audit belegt stattdessen für **178/178** Dateien dieselbe lokale POSITION-Punktwolke und Dreiecksflächen-Signatur wie das gleichnamige `adult_male`-Asset; die gespeicherten glTF-Node-Transformationen unterscheiden die 178 Welt-Geometrien.
- Die Anatomie-Oberfläche kennzeichnet diesen abgeschlossenen Befund nun sichtbar im Profilabdeckungsfeld und im Neugeborenen-Lernmodus. Der Lernmodus bleibt read-only: keine dieser GLBs wird geladen, kein 3D-Layer wird gewechselt, und keine Pädiatrie-Freigabe entsteht dadurch.
- Browserregression ergänzt Assertions für 178/178, lokale Vertex-/Dreiecksflächen-Signaturen, `adult_male`-Bezug, `not_age_verified` sowie unveränderte Layerzahl bei jedem pädiatrischen Lernzugriff. Bestehende PASS-Blöcke und die Zahl der Produkt-Acceptance-Gates werden nicht künstlich erhöht.
- README und pädiatrisches Quellenregister wurden mit dem vollständigen Geometriebericht synchronisiert; der frühere 150/178-Untervergleich ist als überholt korrigiert. Die Profile `infant` und `neonate` bleiben `not_provided`; kein unabhängiges Säuglings-/Neugeborenen-Ganzkörpermodell wird behauptet.
- Dieser Runtime-/Test-/Dokumentationscommit benötigt seine eigene vollständige PR-CI. Bis alle neuen Checks erfolgreich sind, bleibt `026cc2c` der letzte laufende Branch-Head und `b2b6420` der letzte vollständig grüne Head. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt. Kein Merge, kein Deployment, keine Produktfreigabe.

## 2026-12-20 – DataVault Pro: Speichern im eigenen Namespace

- Bei der Prüfung der sichtbaren DataVault-Pro-Verwaltung wurde ein echter Integrationsfehler gefunden: Das Formular rief die öffentliche namespace-pflichtige `DataVault.put()`-API ohne `appId` auf. Die API hat den Speicherversuch deshalb korrekt fail-closed abgewiesen.
- Das Verwaltungsformular versieht eigene Einträge jetzt explizit mit `appId: data-vault`; die drei Fach-Apps behalten ihre getrennten Namespace-IDs.
- Die bestehende echte Haupt-Shell-/Chromium-Suite erhält eine Regression, die das Formular bedient, den Eintrag über `list('data-vault')` und `get(..., 'data-vault')` zurückliest, Klartextfreiheit in IndexedDB prüft und den Testdatensatz anschließend über die sichtbare Löschaktion entfernt. So bleiben die bestehenden Zwei-Datensatz-Namespace-/Backup-Fixtures unverändert.
- Die neue Regression ist noch nicht als bestanden gewertet. Der neue PR-Head benötigt den vollständigen CI-Lauf; die bisherige 65/65-Aussage gehört weiterhin nur zum vorherigen geprüften Teststand. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt. Kein Merge, kein Deployment und keine Produktfreigabe.


## 2026-12-20 – DataVault-Manager und PR #288: neuer exakter CI-/Acceptance-Nachweis

- Der DataVault-Manager-Fix wurde im vollständigen PR-Lauf auf dem exakten Head `8753f3860ed9bd4563f4558ed479a04fa74675af` tatsächlich ausgeführt. Die echte Haupt-Shell-/Chromium-Suite meldet **66/66**; die neue PASS-Assertion bestätigt das sichtbare Speichern, Zurücklesen und Löschen eines synthetischen Datensatzes im eigenen Namespace `data-vault`, Klartextfreiheit des Inhalts in IndexedDB und das Wiederherstellen der ursprünglichen Zwei-Datensatz-Test-Fixture. Die Runtime-Korrektur selbst liegt im Commit `1703800d5374378d1fef4b64040257508ccfaf88`; der Regressionstest-Fixture-Cleanup liegt in `8753f3860ed9bd4563f4558ed479a04fa74675af`.
- Der vollständige PR-CI-Satz für genau diesen Head enthält **21/21 erfolgreiche Workflows**, 0 fehlgeschlagen, 0 aktiv. [Gesamte Check-Suite](https://github.com/haldoaios-Official/HalDo/commit/8753f3860ed9bd4563f4558ed479a04fa74675af/checks). Inventar-/A–Z-Job: **82/82** Schritte [Run 50670534636](https://github.com/haldoaios-Official/HalDo/actions/runs/50670534636); Farbige Anatomie: **34/34** und sichtbarer **179/179-GLB-Viewer** [Run 50670534691](https://github.com/haldoaios-Official/HalDo/actions/runs/50670534691); Anatomy Source-Space Inspector [Run 50670534668](https://github.com/haldoaios-Official/HalDo/actions/runs/50670534668) erfolgreich.
- Die Acceptance-Evidenz und der Acceptance-Test pinnen jetzt den aktuellen Voll-CI-Satz mit 21 konkreten Workflow-Run-IDs. Die vier Professional-Suite-Einträge führen die gemeinsame **66/66**-Suite auf dem exakten Head `8753f3860ed9bd4563f4558ed479a04fa74675af`; der aktuelle Anatomie-Eintrag führt **34/34** auf demselben Head. Nicht aktualisierte Einzelbelege bleiben an ihren eigenen `lastSuccessfulCommit`-Werten gebunden.
- Die Produktabnahme wird **nicht** hochgestuft: 0 vollständig akzeptierte Apps, 18 partial, 82 mit offener App-Abnahme; alle neun individuellen Gates je partial-App bleiben offen. Der DataVault ist weiterhin ein gemeinsamer Same-Origin-Dienst mit gemeinsamem Master-Schlüssel, keine Sandbox und keine Mandantentrennung.
- Dieser Nachtrag ändert nur Acceptance-Evidenz, Validierungstest, Gate-Dokumentation, Worklog und die dazugehörigen Katalog-Bytegrößen. Für den neuen Nachtrags-Commit muss die vollständige PR-CI erneut laufen. `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Draft und ungemergt. Kein Merge, kein Deployment und keine Produktfreigabe.


## 2026-12-20 – Korrektur des 21-Workflow-Acceptance-Assertions

- Die erste CI auf dem Evidenz-Nachtrags-Head `1e74b4333dfc3605cd5134cf7d3e1c0f4ba92858` hat den Acceptance-Test vor den Inventar- und App-Regressionen gestoppt: In einer mehrzeiligen Assertion erwartete der Test noch `[19, 'success']`, während der aktuelle maschinenlesbare Snapshot korrekt `[21, 'success']` ausweist.
- Die übrigen neuen Assertions für den exakten 21-Run-Satz, den Parent-Commit, DataVault 66/66, Anatomie 34/34 sowie 179/179 GLB-Teile wurden nicht abgeschwächt. Die Korrektur ändert ausschließlich den veralteten erwarteten Workflow-Zähler auf 21.
- Dieser Testkorrektur-Commit benötigt eine neue vollständige PR-CI. Bis dahin gilt `8753f3860ed9bd4563f4558ed479a04fa74675af` als letzter vollständig grüner Head; der Evidenz-Nachtrag `1e74b433` ist noch nicht freigegeben. Kein Merge, kein Deployment, keine Produktabnahme.


## 2026-12-20 – System Center: aktuelle Abnahmeevidenz auf 12/12 aktualisiert

- Bei der Weiterprüfung von PR #288 wurde eine veraltete Evidenzzahl entdeckt: `scripts/test-system-center-main.mjs` meldete im vollständigen CI-Lauf bereits `HalDo main System Center: 12/12 checks passed`, während `app-acceptance-evidence.json` noch 10/10 aus einem älteren Prüflauf führte. Zusätzlich enthielt der alte Evidenztext überholte Registry-/A–Z-Zahlen (86 Apps, 130 Zuordnungen und 44 Planreferenzen).
- Der exakte Parent-Head `c8b7a1897136839b5840962bb8ab48a40131947e` bestand mit **21/21 PR-Workflows** und **21/21 Check-Runs**. Der Inventar-/A–Z-Job bestand **82/82 Schritte**; sein Schritt 17 führte den System-Center-Test aus, der **12/12** meldete. [Inventarlauf 50672431703](https://github.com/haldoaios-Official/HalDo/actions/runs/50672431703).
- Die System-Center-Evidenz wurde auf genau diesen Test-Commit und Lauf gepinnt. Die Scopes spiegeln die tatsächlich geprüften 100 eindeutigen Registry-Apps, sieben Bereiche, 26 Kategorien / 139 konfigurierte eindeutige Zuordnungen / 100 sichtbare Apps / 39 benannte Planverweise / 236 unbenannte Sollplätze, Such-/Filterpfade, Funktionsaudit, neun technische Diagnosen, Geo-Quiz und Atemübungsstart/-stopp wider.
- Der automatische Acceptance-Test verlangt nun explizit den 12/12-System-Center-Beleg, den exakten Commit und die konkrete Workflow-URL. Die neun System-Center-Release-Gates bleiben vollständig offen; der Re-Test stuft die App nicht auf accepted hoch.
- Die strukturierte Full-CI-Evidenz wurde auf den aktuellen vollständigen PR-Lauf `c8b7a1897136839b5840962bb8ab48a40131947e` (21/21) synchronisiert; der Runtime-/Produktcode-Teststand bleibt separat `8753f3860ed9bd4563f4558ed479a04fa74675af`. Auch DataVault/Professional Suite 66/66 und Anatomie 34/34 / 179/179 sind in diesem Head erneut erfolgreich.
- Dieser Commit ändert nur Acceptance-Evidenz, Validierungstest, Gate-Dokumentation, Worklog und die katalogisierten Bytegrößen; keine App-Runtime-Datei wird geändert. Der neue Metadaten-/Testcommit benötigt seine eigene vollständige PR-CI. `main` bleibt `b5e6d7bbf926f7dbc67239cb516439445d20937c`; PR #288 bleibt Draft und ungemergt. Kein Merge, kein Deployment, keine Produktfreigabe.


## 2026-12-20 – CI-Runner: Playwright-Setup ohne externen apt-Mirror

- Im PR-Lauf auf `ac42846ff1eec466ee551dfd759d86249e4ffe3d` schlug der Workflow `Validate HalDo active storage callers` vor dem eigentlichen Browserregressionstest im Schritt `Install Playwright and Chromium` fehl. Die Ubuntu-Abhängigkeitsinstallation über `--with-deps` versuchte `packages.microsoft.com` zu erreichen und erhielt HTTP **403 Forbidden**; die Browserregression wurde deshalb übersprungen.
- Der Job wurde einmal erneut gestartet; derselbe Setup-Schritt blieb der Engpass. Der erfolgreiche 82-Schritte-Inventarlauf installiert Chromium auf demselben `ubuntu-latest`-Runner bereits mit `npx playwright install chromium` ohne zusätzlichen apt-Quellenaufruf.
- `.github/workflows/validate-active-storage-callers.yml` verwendet nun denselben bewährten Chromium-Installationsweg. Die tatsächliche Storage-Fehler-/Retry-/Rollback-Browserregression bleibt unverändert und muss auf dem neuen Commit vollständig laufen.
- Diese Änderung ist ausschließlich CI-Setup; keine Storage-Runtime, App-Logik oder Produktabnahme wurde verändert. Die neue vollständige PR-CI muss die Acceptance-/Katalog-/System-Center-/DataVault- und Storage-Checks erneut bestehen. `main` bleibt unverändert; PR #288 bleibt Draft und ungemergt. Kein Merge, kein Deployment und keine Produktfreigabe.


## 2026-12-20 – System Center: Fehler-/Retry-Browserprüfung ergänzt (CI ausstehend)

- Im bestehenden System-Center-Modul sind bereits ein sichtbarer Fehlerzustand für fehlgeschlagene Evidenzabrufe und die Schaltfläche „Erneut laden“ implementiert. Der bisherige Haupt-Shell-Test hatte diesen Fehlerpfad jedoch noch nicht ausdrücklich provoziert.
- `scripts/test-system-center-main.mjs` erzwingt nun vor dem Öffnen der Qualitätsfreigabe genau einen simulierten HTTP-503-Antwortfall. Der Test prüft die sichtbare Fehlermeldung, den vorhandenen Retry-Button, genau einen zweiten Abruf gegen die echte lokale `app-acceptance-evidence.json`, die wiederhergestellte Abnahmematrix und das Verschwinden der Fehlermeldung.
- Der Test enthält damit einen zusätzlichen expliziten PASS-Block (Zielumfang 13/13). **Der neue Nachweis ist noch nicht erbracht:** Erst der vollständige CI-Lauf auf dem neuen Commit darf ihn als bestanden ausweisen. Die zuvor gepinnte 12/12-Evidenz bleibt bis dahin unverändert.
- System Center bleibt `partial`; alle neun individuellen Release-Gates bleiben offen. Es wird keine Produktabnahme vorweggenommen.
- Geändert werden ausschließlich Browser-Test, Projektjournal und die dazugehörige Bytegröße im Projektkatalog. Keine Runtime-Datei, `main` oder GitHub-Pages-Veröffentlichung wird geändert. PR #288 bleibt Draft und ungemergt; der neue Commit benötigt seine eigene vollständige PR-CI.

## 2026-12-21 – System Center / DataVault: Fehler-Retry und Voll-CI nachgewiesen

- Exakter geprüfter PR-#288-Head: `98786d3c0c75adb5608c9ffd19e06b0509119cd6`; Branch `feat/professional-suite-secure-main-20261217` gegenüber `main`: **295 Commits voraus, 0 dahinter**. Der Vergleich verwendet den unveränderten Main-Commit `b5e6d7bbf926f7dbc67239cb516439445d20937c`.
- Die frische Pull-Request-CI auf genau diesem Head ist vollständig abgeschlossen: **21/21 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**.
- **App Inventory Audit: 82/82 Workflow-Schritte erfolgreich** ([Run 50676695575](https://github.com/haldoaios-Official/HalDo/actions/runs/50676695575)); Acceptance-Gate meldet ausdrücklich `PASS`, und die Projektkatalog-Prüfung bestätigt die bytegenauen Datei-Einträge.
- **System Center: 13/13 Haupt-Shell-/Chromium-Prüfungen bestanden.** Der neue Test provoziert beim Abruf von `app-acceptance-evidence.json` einen HTTP-503-Fehler. Er prüft die sichtbare Fehlermeldung, genau einen aktiven „Erneut laden“-Button, genau einen zweiten Abruf der echten lokalen Evidenzdatei, die wiederhergestellte vollständige Abnahmematrix und das Verschwinden der Fehlermeldung.
- **DataVault / Professional Suite: 66/66 Chromium-Prüfungen bestanden.** Die gemeinsame Same-Origin-Tresorarchitektur und logischen App-Namespaces bleiben ausdrücklich keine Browser-Sandbox und keine Mandantentrennung; sensible Datensatzinhalte sind verschlüsselt, technische Metadaten bleiben sichtbar.
- Die zentrale Evidenzdatei und ihr Gate-Test sind auf **System Center 13/13** und die exakten Run-IDs dieses Head synchronisiert. Die technische Einstufung bleibt `partial`; kein Release-Gate wurde geschlossen.
- Diese Aktualisierung ist ein reiner Evidenz-/Test-/Dokumentationsnachtrag. Sie ändert keine App-Runtime, keinen Datenvertrag und nicht `main`. Der neue Nachfolgecommit muss seine eigene vollständige PR-CI bestehen; die 21/21 gelten zunächst für den dokumentierten Parent `98786d3c0c75adb5608c9ffd19e06b0509119cd6`.
- Unveränderte Freigabegrenze: **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**. Für alle 18 Teilnachweise bleiben alle neun individuellen Release-Gates offen. Kein Merge, kein Deployment und keine Produktfreigabe.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## 2026-12-21 – PR #288: vollständige 21/21-CI und aktualisierte Abnahme-Evidenz

- Exakter erfolgreich geprüfter PR-Head: `8d9e9680d980934c2f4d1372331f1fa7b171bc55`; Branch `feat/professional-suite-secure-main-20261217` gegenüber `main`: **298 Commits voraus, 0 dahinter**. `main` blieb unverändert auf `b5e6d7bbf926f7dbc67239cb516439445d20937c`. PR #288 bleibt offen und Draft.
- Vollständige Pull-Request-CI auf genau diesem Commit: **21/21 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**. Die 21 konkreten Actions-Run-IDs sind in `app-acceptance-evidence.json` und dem Acceptance-Gate-Test verankert.
- **App Inventory Audit: 82/82 Schritte erfolgreich.** Das Acceptance-Gate meldete `PASS`; der Projektkatalog enthielt alle **1.018 getrackten Dateien genau einmal** und bestand die Bytegrößenprüfung.
- **DataVault / Professional Suite: 66/66 echte Haupt-Shell-/Chromium-Prüfungen bestanden.** Die vier zugehörigen Teilnachweise (DataVault, Anwälte, Gesetze, Logo/Patent) sind auf diesen exakten Commit und Run `50699007980` synchronisiert. Die DataVault-Runtime `HalDo/apps/shared/haldo-data-vault.js` und der Browser-Test `scripts/test-professional-suite-browser.mjs` sind bytegenau unverändert gegenüber dem zuvor geprüften Runtime-Stand `98786d3`.
- **System Center: 13/13 Haupt-Shell-/Chromium-Prüfungen bestanden.** Der Test provozierte HTTP 503 beim Evidenzabruf und prüfte den sichtbaren Fehlerzustand, genau einen „Erneut laden“-Button, genau einen zweiten Abruf sowie die wiederhergestellte Abnahmematrix. System Center bleibt `partial`; alle neun individuellen Release-Gates bleiben offen.
- **Windows-NVDA:** offizieller NVDA-Installer wurde über den fest versionsgebundenen Pfad geladen und per SHA-256 geprüft; **45/45** dynamische Accessibility-Checks, **29/29** echte Sprachansagen im Speech Viewer und **31/31** NVDA-Gesamtchecks über **acht Apps** bestanden. Das Speech-Evidence-Artefakt `haldo-nvda-screenreader-speech` (15.010 Bytes, Artifact ID `17395133731`) wurde erfolgreich hochgeladen.
- **Anatomie:** Source-Space-Inspector 15/15 Workflow-Schritte und 34/34 Browserchecks; Colorful Anatomy 10/10 Workflow-Schritte und 34/34 Browserchecks; zusammengesetztes Skelett mit **179/179 GLB-Teilen** bestanden. Der veröffentlichte Anatomy-Seiten-Smoke-Test ist 7/7 erfolgreich.
- **Weitere bestätigte Teilprüfungen:** Experience System 40/40; QR Studio 9/9; QR Sticker 6/6; Arztbuch Dokumente/Einwilligungen/Überweisungen 10/10; NVDA-Accessibility und veröffentlichte QR-Smoke-Prüfungen grün.
- Dieses Commit-Set aktualisiert ausschließlich die Evidenzdatei, die exakt daran gebundenen Gate-Assertions, das Projektjournal und die Kataloggrößen. Es gibt keine Änderung an der DataVault-Runtime. Der neue Metadaten-Nachfolger benötigt seine eigene PR-CI; die dokumentierten **21/21** gehören zum getesteten Parent `8d9e9680d980934c2f4d1372331f1fa7b171bc55`.
- Unveränderte Produktfreigabegrenze: **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**. Bei allen 18 Teilnachweisen bleiben alle neun individuellen Release-Gates offen. **Kein Merge, kein Deployment und keine Produktfreigabe.**

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## 2026-12-21 – Identity-Schema: Membership-Offboarding widerruft Tenant-Grants

- Im D1-/SQLite-Schema wurde eine Lücke zwischen Membership-Widerruf und tenantgebundenen Zugängen geschlossen: Wechselt eine aktive Membership zu `suspended`, `revoked` oder `invited`, werden ausschließlich die API-Tokens und Consent-Grants dieses Users in genau diesem Tenant irreversibel widerrufen.
- Der bestehende Consent-Lifecycle widerruft daraufhin verbundene Provider-Credentials und deaktiviert die mit diesen Consents verbundenen Identity-/Voice-Profile; Profile werden auf privat zurückgesetzt.
- Die accountweite Session und andere Tenant-Mitgliedschaften bleiben erhalten. Das ist absichtlich so: Der spätere Worker muss bei jedem Request die aktuelle Membership, Rolle, Tenant- und Ressourcenberechtigung neu prüfen. Eine gültige Session ist keine Tenant-Berechtigung.
- Der neue SQLite-Vertragstest deckt zwei Tenants desselben synthetischen Testusers ab, prüft den gezielten Widerruf in Tenant 1, den unberührten Token in Tenant 2, den erhaltenen Account-Sessiondatensatz und die Nicht-Reaktivierung alter Grants nach einer späteren Membership-Reaktivierung.
- **Noch nicht produktiv:** `migrations/0001_identity_sessions.sql` bleibt unapplied; `wrangler.jsonc` hat keine D1-Bindung; Registrierung/Login, Sessions, CSRF, Tenant-Autorisierung und Secret-Vault-Laufzeit existieren weiterhin nicht. Worker-Routen bleiben fail-closed. Kein Remote-Deployment und keine Freigabe für echte Nutzer-/Rechts-/Gesundheitsdaten.
- Die neue Migration und der 13/13-Schema-Vertrag benötigen ihre eigene Cloudflare-Worker-CI auf dem neuen Commit sowie den vollständigen PR-CI-Satz. Bis diese Läufe grün sind, ist der neue Schema-Nachweis noch nicht bestanden.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## 2026-12-21 – PR #288: vollständige 21/21-CI und Tenant-Offboarding abgesichert

- Exakter erfolgreich geprüfter PR-Head: `217be47b1efc657afeb0be465015f1b5d2dd030b`; Branch `feat/professional-suite-secure-main-20261217` gegenüber dem unveränderten `main`-Commit `b5e6d7bbf926f7dbc67239cb516439445d20937c`: **300 Commits voraus, 0 dahinter**. PR #288 bleibt Open/Draft/ungemergt.
- Vollständige Pull-Request-CI auf genau diesem Commit: **21/21 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**. Alle 21 Actions-Runs wurden gegen denselben Head-SHA verifiziert.
- **App Inventory Audit: 82/82 Schritte erfolgreich.** Acceptance-Gate `PASS`; Project Explorer bestätigt alle **1.018 getrackten Dateien genau einmal** und die bytegenauen Kataloggrößen.
- **Neue Cloudflare-/Identity-Prüfung:** Worker 11/11 Workflow-Schritte; fail-closed API-/Assetvertrag 7/7; SQLite-/D1-Identity-Schema 13/13 einschließlich tenantgebundenem Membership-Offboarding. Wrangler hat die Migration in einer temporären lokalen D1-Datenbank angewendet, danach `PRAGMA foreign_key_check` ausgeführt und den Worker-Bundle-Dry-Run bestanden. Kein D1-Remote-Database-Write, kein Cloudflare-Deployment.
- **Tenant-Offboarding:** Wird eine aktive Membership in einem Tenant gesperrt oder widerrufen, werden nur die API-Tokens und Consent-Grants dieses Users in genau diesem Tenant irreversibel widerrufen. Der bestehende Consent-Lifecycle widerruft dadurch Provider-Verbindungen und deaktiviert zugehörige Identity-/Voice-Profile. Eine Session und Memberships in anderen Tenants bleiben getrennt. Das ist Schema-Defense-in-Depth, kein Beweis produktiver Tenant-Isolation; der Worker bleibt ohne D1/Auth weiterhin fail-closed.
- **DataVault / Professional Suite: 66/66 echte Haupt-Shell-/Chromium-Prüfungen.** **System Center: 13/13**, einschließlich HTTP-503 und genau einem erfolgreichen Retry der Abnahme-Evidenz.
- **Windows NVDA:** **29/29** echte Sprachansagen im Speech Viewer, **31/31** Gesamtchecks über acht Apps; dynamische App-Accessibility **45/45**. Das Speech-Evidence-Artefakt wurde im Workflow hochgeladen.
- **3D-Anatomie:** Source-Space-Inspector **15/15** Workflow-Schritte und **34/34** Browserchecks; Colorful Anatomy **10/10** Workflow-Schritte und **34/34** Browserchecks; zusammengesetztes Skelett **179/179 GLB-Teile**. Der veröffentlichte Anatomy-Seiten-Smoke ist **7/7** erfolgreich.
- **Experience System: 40/40** Browserchecks. **Media Studios:** Core **34/34**, Haupt-Shell **15/15**, ZIP-Projektportabilität **12/12**. **Arztbuch:** verschlüsselte Kern-/Dokument-/Consent-/Legacy-Regressionen erfolgreich; Inventar-Dokumententest **10/10**.
- Weitere Inventar-Regressionsprüfungen: Atemtrainer **8/8**, Reiseplaner/Packliste **17/17**, QR Studio **9/9**, QR Sticker **6/6**, Documents Pro IndexedDB/Blob-Wiederherstellung **8/8**. Anatomy- und QR-Smokes prüfen die bereits veröffentlichte `main`-Site ausschließlich read-only.
- Der Metadaten-Nachfolger, der diese Evidenz synchronisiert, ändert nur Evidenzdatei, Gate-Assertions, Journal und Kataloggrößen. Keine App-Runtime-Änderung. Seine eigene CI muss separat grün werden.
- Unveränderte Produktfreigabegrenze: **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**. Bei allen 18 Teilnachweisen bleiben alle neun individuellen Release-Gates offen. **Kein Merge, kein Deployment und keine Produktfreigabe.**

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## 2026-12-21 – PR #288: Prüf-Evidenz auf den aktuellen Head synchronisiert

- Exakter PR-Head `d7d8b4007bc7b8d4d011827831c021c2d0d1b155`; Branch `feat/professional-suite-secure-main-20261217` gegenüber `main`: **301 Commits voraus, 0 dahinter**. Der Vergleich verwendet den unveränderten Main-Commit `b5e6d7bbf926f7dbc67239cb516439445d20937c`. PR #288 bleibt Open/Draft/ungemergt.
- Der vollständige PR-CI-Satz lief auf genau diesem Commit: **21/21 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**. Alle 21 Actions-Runs referenzieren denselben Head-SHA.
- **App Inventory Audit: 82/82 Schritte erfolgreich.** Acceptance-Gate `PASS`; Project Explorer bestätigt alle **1.018 getrackten Dateien genau einmal** und die bytegenauen Kataloggrößen.
- **DataVault / Professional Suite: 66/66** echte Haupt-Shell-/Chromium-Prüfungen; die vier zugehörigen Teilnachweise sind auf den aktuellen Head und Inventory-Run `50704357972` synchronisiert. **System Center: 13/13**, einschließlich HTTP-503, sichtbarer Fehlermeldung, genau einem Retry und wiederhergestellter Abnahmematrix.
- **Identity-/Cloudflare-Schema:** Worker-Vertrag **7/7**, Worker-Workflow **11/11**, Identity-Schema **13/13**. Der Tenant-Offboarding-Test prüft, dass beim Widerruf nur die Grants im betroffenen Tenant entzogen werden; Session und Mitgliedschaft im anderen Tenant bleiben bestehen, und eine spätere Reaktivierung stellt alte Tokens/Consents/Provider/Profile nicht wieder her.
- Wrangler wendete die Migration ausschließlich in einer temporären lokalen D1-Datenbank an; `PRAGMA foreign_key_check` und der Worker-Bundle-Dry-Run bestanden. **Keine D1-Remote-Bindung, keine produktive Auth-/Session-Laufzeit und kein Deployment.** Das Ergebnis ist Schema-Defense-in-Depth, kein Beweis produktiver Tenant-Isolation.
- **Windows-NVDA:** 29/29 echte Sprachansagen, 31/31 Gesamtchecks, acht Apps; dynamische Accessibility 45/45. **Anatomie:** Source-Space 15/15 Workflow-Schritte und 34/34 Browserchecks; Colorful Anatomy 10/10 Workflow-Schritte, 34/34 Browserchecks und 179/179 GLB-Teile.
- Weitere aktuelle Prüfläufe: Experience System 40/40; Media Studios Core 34/34, Haupt-Shell 15/15, ZIP-Portabilität 12/12; Arztbuch Dokumente/Einwilligungen/Überweisungen 10/10; Atemtrainer 8/8; Reiseplaner/Packliste 17/17; QR Studio 9/9; QR Sticker 6/6. Veröffentlichte Anatomy-/QR-Smoke-Tests sind read-only.
- Der separate Runtime-/Schema-Commit ist `217be47b1efc657afeb0be465015f1b5d2dd030b`; dieser Nachfolger `d7d8b4007bc7b8d4d011827831c021c2d0d1b155` synchronisiert ausschließlich Evidenz, Gate-Assertions, Projektjournal und Kataloggrößen. Die neue Metadaten-CI muss auf ihrem eigenen Folgecommit erneut vollständig bestehen.
- Produktfreigabe bleibt unverändert: **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**. Bei allen 18 Teilnachweisen bleiben alle neun individuellen Release-Gates offen. **Kein Merge, kein Deployment und keine Produktfreigabe.**

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## 2026-12-21 – Identity-Offboarding: Statusübergänge vollständig abdecken (CI ausstehend)

- Die SQLite-/D1-Vertragsprüfung wurde erweitert: Neben dem bereits geprüften Übergang `active → revoked` prüft sie jetzt zusätzlich `active → suspended` und `active → invited`.
- Für beide zusätzlichen Zustände werden frische, tenantgebundene API-Tokens, Consents und Provider-Verbindungen angelegt. Der Test verlangt jeweils den Widerruf in Tenant 1; Konto-Session, Membership und API-Token in Tenant 2 müssen unberührt bleiben. Die Reaktivierung der Membership darf die neuen Widerrufe nicht zurücknehmen.
- Der SQL-Trigger und die Worker-Runtime bleiben unverändert. Geändert werden der SQLite-Vertragstest, die Beschreibung der Schemaabdeckung, das Projektjournal und die Bytegröße im Katalog.
- **Noch nicht bestanden:** Erst die neue vollständige Cloudflare-/Identity-CI auf dem Folgecommit kann die erweiterten Fälle als erfolgreich belegen. Bis dahin bleibt der letzte bestätigte Schema-Nachweis 13/13 auf dem vorherigen Runtime-Commit.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## 2026-12-21 – Identity-Offboarding: CI auf aktuellem PR-Head bestanden

- Exakter PR-Head: `c04a4177ad83d95f13fc4b3eb3b9eb4e75aab77c`; Branch `feat/professional-suite-secure-main-20261217`; aktueller Vergleich zu `main` `b5e6d7bbf926f7dbc67239cb516439445d20937c`: **303 Commits voraus, 0 dahinter**. PR #288 bleibt **Open / Draft / ungemergt**.
- Die vollständige Pull-Request-CI auf exakt diesem Head ist abgeschlossen: **21/21 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**.
- Die zuvor als „CI ausstehend“ markierten zusätzlichen Identity-Offboarding-Fälle sind auf diesem Head jetzt nachgewiesen: Cloudflare-Worker-Job **11/11 Schritte**, fail-closed API-/Assetvertrag **7/7 Gruppen**, Identity-Schema **13/13 Assertions**. Der Schema-Vertrag enthält weiterhin `active → revoked` und prüft zusätzlich `active → suspended` sowie `active → invited`.
- Für die neuen Zustände werden tenantgebundene API-Tokens, Consents und Provider-Verbindungen synthetisch angelegt. Der Test bestätigt ihren Widerruf in Tenant 1; Session, Membership und API-Token in Tenant 2 bleiben unangetastet. Eine spätere Reaktivierung stellt bereits widerrufene Grants nicht wieder her.
- Wrangler hat die Migration nur in einer temporären **lokalen** D1-Testdatenbank angewendet. `PRAGMA foreign_key_check` und Worker-Bundle-Dry-Run waren erfolgreich. **Keine Remote-D1-Migration, keine produktive Auth-/Session-Laufzeit und kein Deployment.** Das Ergebnis bleibt Schema-Defense-in-Depth und belegt keine produktive Tenant-Isolation.
- Weitere exakte Nachweise auf demselben Head: App Inventory Audit **82/82 Schritte**, Acceptance-Gate `PASS`; System Center **13/13** Haupt-Shell-/Chromium-Checks; DataVault / Professional Suite **66/66** Haupt-Shell-/Chromium-Checks. Die DataVault-Namespace-Trennung ist eine logische Same-Origin-Trennung und keine harte Sandbox oder Mandantentrennung.
- Commit `c04a417` ergänzt die Statusübergangs-Tests und synchronisiert die zugehörige Dokumentation/Kataloggrößen; der Identity-SQL-Trigger und die Worker-Runtime wurden in diesem Commit nicht verändert.
- Produktfreigabe bleibt unverändert: **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**. Die individuellen Release-Gates bleiben offen. **Kein Merge, kein Deployment und keine Produktfreigabe.**

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## 2026-12-21 – c04a-Prüfstand bestätigt; Pelvis-Preview-Ausgabe ergänzt

- Exakter erfolgreich geprüfter Parent: `c04a4177ad83d95f13fc4b3eb3b9eb4e75aab77c`; **21/21 PR-Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv**. Inventar-Audit 82/82 Schritte, Acceptance-Gate PASS, Project Explorer 1.018/1.018 Dateieinträge, DataVault/Professional Suite 66/66, System Center 13/13, Worker 11/11, Identity 13/13, NVDA 31/31, Anatomy Source-Space 15/15 und Colorful Anatomy 10/10.
- Der Identity-Schema-Test umfasst die Statusübergänge `active → suspended`, `active → revoked` und `active → invited`. Er prüft tenantgebundenen Widerruf von Tokens/Consents/Provider-Verbindungen bei unveränderter Session und unverändertem zweiten Tenant. Lokale Wrangler-D1-Migration, `PRAGMA foreign_key_check` und Worker-Dry-Run bestanden; keine Remote-Datenbank oder Produktionsauth verändert.
- **Artefakt-Lücke auf dem getesteten Parent:** Der Anatomy-Source-Space-Browserlauf bestand 34/34, aber der optionale Upload meldete ein leeres Preview-Verzeichnis. Die alte Testdatei erzeugte keinen Screenshot. Der Nachfolger ergänzt jetzt eine echte isolierte Pelvis-PNG-Vorschau und JSON-Transform-/Asset-Evidenz; die Upload-Stufe wird fail-closed (`if-no-files-found: error`) und nur nach erfolgreichem Browserlauf ausgeführt.
- Das Preview-Artefakt des Nachfolgers ist noch **nicht** als erzeugt oder hochgeladen bestätigt; seine eigene 21er-CI muss erst erfolgreich durchlaufen.
- Die zentrale Evidenz und ihre Gate-Pins sind auf den exakt getesteten Parent `c04a4177ad83d95f13fc4b3eb3b9eb4e75aab77c` und dessen 21 Run-IDs synchronisiert. Produkt-Runtime-Pin bleibt `217be47b1efc657afeb0be465015f1b5d2dd030b`.
- Produktfreigabe unverändert: **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**. Alle neun individuellen Release-Gates der 18 Teilnachweise bleiben offen. PR #288 bleibt Draft und ungemergt; `main` blieb `b5e6d7bbf926f7dbc67239cb516439445d20937c`. Kein Merge, Deployment oder Produktfreigabe.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## 2026-12-21 – PR #288: atomare DataVault-Kapazitätsgrenze und vollständiger 21/21-Nachweis

- Exakter getesteter Code-Head: `56f277daf3518fa01a91581e0e056a4d62f5c08e`; Branch `feat/professional-suite-secure-main-20261217` gegenüber dem unveränderten `main` `b5e6d7bbf926f7dbc67239cb516439445d20937c`: **308 Commits voraus, 0 dahinter**. PR #288 bleibt **Open / Draft / ungemergt**.
- Die vertiefte Codeprüfung fand einen Grenzfall: Zwei konkurrierende neue Datensätze konnten vor der Transaktion denselben letzten freien Platz zählen. Die Kapazitätsprüfung liegt jetzt in derselben IndexedDB-Read/Write-Transaktion wie das Einfügen. Neue Datensätze verwenden `add()`; bestehende Datensätze und ihr App-Namespace werden beim Update innerhalb der Transaktion erneut geprüft.
- Der echte Chromium-Race-Test startet zwei AES-GCM-Schreibvorgänge bei 4.999 vorhandenen Datensätzen. **Genau ein Insert erfolgreich, ein Insert ausdrücklich abgelehnt, Endbestand exakt 5.000**. Das Ergebnis ist als neue 67. Prüfung enthalten: **DataVault / Professional Suite 67/67**. Der Test lief im Inventar-Workflow [50711580350](https://github.com/haldoaios-Official/HalDo/actions/runs/50711580350).
- **Vollständige PR-CI auf exakt `56f277daf3518fa01a91581e0e056a4d62f5c08e`: 21/21 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv.** Das App Inventory Audit bestand **82/82 Schritte**, einschließlich Acceptance-Gate PASS und bytegenauem Project-Catalog-Abgleich.
- **Colorful Anatomy:** **10/10 Workflow-Schritte**, **34/34 Browserchecks** und **179/179 GLB-Teile**; das persönliche 240×320-Porträt wurde im Test dekodiert. [Run 50711580489](https://github.com/haldoaios-Official/HalDo/actions/runs/50711580489).
- **Anatomy Source-Space:** **15/15 Workflow-Schritte**, **34/34 Browserchecks**. Die isolierte Pelvis-PNG (77.517 Bytes) und JSON-Evidenz (9.807 Bytes) wurden erzeugt und hochgeladen: [Preview-Artefakt 17401017191](https://github.com/haldoaios-Official/HalDo/actions/runs/50711580682/artifacts/17401017191), 76.543 Bytes, SHA-256 `972b20c6cd7c209ce349204eaf1368649cd57476af6fd105ba11723d88772f30`, Ablauf 28.12.2026.
- **Windows NVDA:** **29/29** Sprachansagen im Speech Viewer, **31/31** Gesamtchecks über acht Apps; [Run 50711580463](https://github.com/haldoaios-Official/HalDo/actions/runs/50711580463). Kein separater Hardware-Lautsprecher-/Kopfhörertest.
- Acceptance-Status bleibt **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**; bei allen 18 Teilnachweisen bleiben alle neun individuellen Release-Gates offen. Grünes CI ist keine Produkt- oder Sicherheitsfreigabe. DataVault bleibt lokaler Same-Origin-Tresor mit logischen Namespaces, keine harte Sandbox oder produktive Mandantentrennung.
- Dieser Folgecommit synchronisiert das Acceptance-Manifest, seine harten Gate-Assertions, das Abnahme-Kurzprotokoll, das Worklog und die Project-Catalog-Bytegrößen. Er ändert **keine App-Runtime-Datei**. Die Evidenz-/Gate-Synchronisierung benötigt ihren eigenen vollständigen PR-CI-Satz auf dem Folgecommit.
- `main` bleibt unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`. **Kein Merge, kein Deployment und keine Produktfreigabe.**

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## 2026-12-21 – DataVault-Kapazitätsgrenze zwischen zwei Browser-Tabs geprüft

- Exakter Test-Commit: `06ebb067fca29945e135928a8ac19dd1d54ddef0`; Branch-Vergleich zu `main` `b5e6d7bbf926f7dbc67239cb516439445d20937c`: **311 Commits voraus, 0 dahinter**.
- Die bisherige Race-Regression wurde vertieft: Statt zwei Aufrufen aus demselben Seitendokument konkurrieren jetzt **zwei getrennte Same-Origin-Browser-Tabs**. Beide entsperren ihren eigenen nur im Arbeitsspeicher gehaltenen Schlüssel und starten den Insert bei 4.999 vorhandenen Datensätzen.
- **Ergebnis:** genau ein Insert erfolgreich, ein Insert explizit abgewiesen; beide Tabs beobachten nach Abschluss denselben Endbestand von genau 5.000 Datensätzen.
- **Vollständige PR-CI auf exakt `06ebb06`: 21/21 Workflows erfolgreich, 0 fehlgeschlagen, 0 aktiv.** Inventar-Audit [50716165701](https://github.com/haldoaios-Official/HalDo/actions/runs/50716165701) bestand **82/82 Schritte**; Acceptance-Gate und bytegenauer Project-Catalog-Abgleich bestanden; DataVault-/Professional-Suite-Regression bestand **67/67** einschließlich Cross-Tab-Grenzfall.
- Der Test-/Katalog-Commit änderte keine Runtime-Datei. Der AES-GCM-/IndexedDB-Runtime-Fix bleibt separat auf `56f277d`; die vollständigen CI-Läufe auf `56f277d` und `c1e0ade` waren ebenfalls 21/21 erfolgreich.
- Diese Evidenz wird jetzt in `app-acceptance-evidence.json`, im Acceptance-Gate-Test, im Abnahmedokument, im Worklog und in den Project-Catalog-Bytegrößen verankert. Dieser reine Evidenz-Nachtrag muss anschließend seinen eigenen vollständigen PR-CI-Lauf bestehen.
- Produktstatus unverändert: **0 vollständig akzeptierte Apps, 18 partial, 82 app-spezifische Abnahmen offen**. PR #288 bleibt Open / Draft / ungemergt; `main` bleibt unverändert. Kein Merge, Deployment oder Produktfreigabe.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## Aktueller CI-Nachtrag 21.12.2026 – PR-Head 5f71e7f

**Exakt geprüfter Code-/Test-Head:** `5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa` · **21/21 Pull-Request-Workflows erfolgreich**, 0 fehlgeschlagen, 0 aktiv. [Alle Checks](https://github.com/haldoaios-Official/HalDo/commit/5f71e7fbabb293f4adfbfa0edd3b70bfe851d3fa/checks).

- **Inventur / Acceptance Gate:** [Run 50736288480](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288480) mit 82/82 Workflow-Schritten. Acceptance-Gate: PASS; Project Explorer prüft 1.018/1.018 getrackte Dateien genau einmal und bestätigt alle Katalog-Bytegrößen.
- **DataVault / Professional Suite:** **68/68 gemeinsame echte Chromium-Checks**. Manipulierte sichtbare `appId`-Metadaten dürfen weder einen fremden Namespace lesen noch einen Record löschen: beide Aufrufe werden abgewiesen; der verschlüsselte Originaldatensatz bleibt erhalten. Das Backup mit 5.001 Records wird vor Schlüsselableitung/IndexedDB-Schreibzugriff abgewiesen; gültiger Import-Retry und atomarer Zwei-Tab-Wettbewerb um den letzten Platz bestehen. Die 68 Checks sind ein integrierter Suite-Lauf und nicht 68 Einzelchecks je App. Alle vier Professional-Apps bleiben `partial`; je App sind neun Release-Gates offen.
- **Farbige Anatomy:** [Run 50736288446](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288446) mit 34/34 kanonischen Browserchecks und dekodiertem persönlichem 240×320-Porträt. Responsive Arbeitsfläche bei 1024×768, 1366×768 und 1920×1080. Der separate Skeleton-Test im selben Workflow bestätigt alle **179/179 lokalen GLB-Teile** im sichtbaren WebGL-Viewer.
- **Anatomy Source-Space:** [Run 50736288606](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288606) mit 15/15 Workflow-Schritten und 34/34 Browserchecks. Vier gepinnte Pelvis-GLBs bleiben in einer separaten Quellgruppe; Quelltransformationen bleiben erhalten und nur der linke ASIS ist für Erfassung aktiviert. PNG-/JSON-Evidenz wurde erzeugt und hochgeladen: [Artefakt 17410822933](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288606/artifacts/17410822933), ZIP 76.543 Bytes.
- **GLB-Asset-Audit:** [Run 50736288417](https://github.com/haldoaios-Official/HalDo/actions/runs/50736288417) bestätigt 537/537 strukturell geprüfte GLB-Dateien; der Auditbericht wurde als Artefakt 17410826550 hochgeladen.
- Weitere Browserregressionen im Inventurjob: Atemtrainer 8/8, Travel Planner + Packing 17/17, QR Studio 9/9, QR Sticker 6/6, Documents Pro 8/8 und Arztbuch-Dokumente/Einwilligungen/Überweisungen 10/10. Die Live-Pages-Smokes sind ausschließlich read-only und prüfen die bereits veröffentlichte main-Website.

**Keine Produktfreigabe:** 0 Apps vollständig akzeptiert, 18 partial und 82 appspezifische Abnahmen offen; alle neun Release-Gates je Partial-App bleiben offen. DataVault bleibt ein Same-Origin-Dienst mit logischen Namespaces, keine harte Sandbox oder produktive Mandantentrennung. `main` bleibt unverändert bei `b5e6d7bbf926f7dbc67239cb516439445d20937c`; der getestete PR-Head liegt 321 Commits voraus und 0 dahinter. PR #288 bleibt Open / Draft / ungemergt. Kein Merge, kein Deployment und keine Produktfreigabe.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

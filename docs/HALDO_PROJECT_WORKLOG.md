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


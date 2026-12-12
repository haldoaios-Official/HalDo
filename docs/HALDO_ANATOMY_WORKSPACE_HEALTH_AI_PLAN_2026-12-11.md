# HalDo Anatomy Workspace, Health Library & AI Integration Plan

**Stand:** 12.12.2026  
**Zweck:** Verbindliche Erweiterung des HalDo-3D-Anatomie-Arbeitsplatzes und des medizinischen Wissensbestands.  
**Status:** Das responsive Workspace- und Farbkonzept der zusammengesetzten Knochenreferenz ist über [PR #153](https://github.com/haldoaios-Official/HalDo/pull/153) in `main` integriert (Merge-Commit `65586ecc2d4600e48d9c14424cde6d1343ff6dbb`). Die Modernisierung des getrennten Einzelmodell-/Human-Atlas-Viewers, seine Systemfarbpaletten und die Becken-Quellraumprüfung sind über [PR #164](https://github.com/haldoaios-Official/HalDo/pull/164) ebenfalls in `main` integriert (Merge-Commit `d947922d8ce598fa9c08779c5b63b6287607c70d`). Für PR #153 liefen 15 GitHub-Actions-Workflows erfolgreich; für PR #164 liefen Human-Atlas-Quellmanifestprüfung und Projektinventarprüfung erfolgreich. Diese Nachweise belegen die jeweiligen Integrations- und Vertragstests, nicht die vollständige anatomische/klinische Freigabe oder einen aktuellen GitHub-Pages-Live-Smoke-Test.

## 1. Verbindlicher Ist-Stand

- Der kanonische Launcher öffnet den zusammengesetzten Skelett-Viewer aus `HalDo/apps/anatomy/skeleton-atlas.js`.
- Der Viewer hat einen 179-Dateien-Katalog: 178 GLB-Teile im Körper-Referenzrahmen und einen separat gehaltenen, nicht registrierten Schädel-Quellraum.
- Der Katalog ist eine partielle erwachsene männliche Knochenreferenz. Er ist **kein** vollständiger Ganzkörperatlas und enthält nicht automatisch Haut, Faszien, Muskeln, Organe, Blut-/Lymphgefäße, Nerven, Knorpel oder Bänder.
- Der getrennte Human-Atlas-Adapter kann ausgewählte Systeme und Konzepte aus seinen gepinnten Quellen laden. Das ist keine Freigabe zur Kreuzregistrierung mit den 179 Skelett-GLBs und kein vollständig lokales Offline-Paket.
- Die Quellraum-, Mesh-, Prüfsummen- und Browserprüfungen belegen jeweils nur ihren beschriebenen technischen Umfang. Sie sind keine klinische oder fachärztliche Zertifizierung.

## 2. Workspace: Bildschirmfläche statt schmaler Viewer

### Zielaufbau für Laptop/Desktop

1. **Linke Werkzeugleiste:** Suche, Körperregionen, Modell-/Profilwahl, Ebenen, Sichtbarkeit, Auswahl, Kamera, Landmarken und Prüfwerkzeuge.
2. **Mittlere 3D-Fläche:** größtmöglicher verfügbarer Platz; vollständige Körperansicht, Orbit/360°, Zoom, Pan, Perspektiven, Reset und Vollbild.
3. **Rechte Informationsleiste:** ausgewählte Struktur, lateinischer und deutscher Name, Quell-ID, System, Status, Quellen, Beschreibung und später verbundene KI-Erklärung.
4. Leisten einzeln ein-/ausblendbar und ihre Positionen tauschbar; Werkzeug- und Informationsinhalt muss unabhängig vom 3D-Canvas erreichbar bleiben.
5. Werkzeugleisten dürfen den Körper nicht mit mehreren breiten horizontalen Reihen zusammendrücken. Lange Werkzeuggruppen werden in gut beschriftete, einklappbare Abschnitte sortiert.
6. Das Anatomiefenster öffnet standardmäßig nahe der verfügbaren Bildschirmgröße, mit Abstand zu Taskleiste/Browserrändern. Maximieren, Wiederherstellen, Verschieben und Größenänderung bleiben möglich.
7. Bei schmalen Fenstern wechseln die Seitenleisten kontrolliert unter den 3D-Bereich; die Canvas-Höhe bleibt nutzbar. Änderungen an Fenstergröße müssen Kamera-Seitenverhältnis und Renderer korrekt aktualisieren.

### Gemeinsame Chat-/Fensteroberfläche

- Chat kann als rechte oder linke Seitenleiste, als eigenes Fenster oder im fokussierten Vollbild-Arbeitsplatz erscheinen.
- Ziel sind auswählbare Arbeitsmodi: **Fokus** (nur Arbeitsfläche), **Seitenansicht** (Arbeitsfläche plus Chat), **Kino/Vollbild** und **Kompakt**.
- Fenster sollen Drag/Resize/Maximieren/Minimieren/Schließen unterstützen; Seitenleisten sollen ein-/ausblendbar sein.
- Theme-Auswahl (z. B. dunkel, hell, Gold/Cyan, hoher Kontrast), skalierbare Schrift, Tastaturbedienung und reduzierte Bewegung sind gemeinsame OS-Funktionen.
- Voreinstellungen dürfen nicht ungefragt vorhandene Fenster-, Chat- oder App-Funktionen zerstören. Einstellungen werden erst nach Tests appübergreifend in den gemeinsamen Window-/Settings-Dienst übernommen.

## 3. Farbige 3D-Anatomie – ohne falsche Geometrie

Die 3D-Ansicht wird mit echten, quellgebundenen Geweben farbiger und leichter lesbar. Die Farbgebung darf niemals fehlende Anatomie vortäuschen.

Vorgesehene, konfigurierbare Ebenenfarben (erst nach echtem Asset-Import und Quellenprüfung):
- Knochen: elfenbein/neutral.
- Muskeln: abgestufte Rot-/Bordeaux-Töne.
- Arterien: Rot; Venen: Blau; Lymphbahnen: Grün.
- Nerven: Gelb/Gold.
- Organe: unterscheidbare, aber zurückhaltende organspezifische Palette.
- Haut/Faszien: eigene transparente/halbtransparente Ebene, wenn reale Meshes vorhanden sind.
- Knorpel/Bänder/Sehnen: getrennte, unterscheidbare Materialgruppen.

Anforderungen:
- Originalmaterialien und Quellenfarben bleiben nachvollziehbar; Farbprofile sind optional und jederzeit zurücksetzbar.
- **Branch-Umsetzung für den aktuell vorhandenen Knochenbestand:** Die Mesh-Darstellung hat einen auswählbaren Modus für farbige Körperregionen, Pastell, kräftigen Kontrast und Originalmaterial. Farbprofile werden ausschließlich auf geklonten Three.js-Darstellungsmaterialien angewendet; die GLB-Geometrien, Quellkoordinaten, Quell-IDs und gespeicherten Quellmaterialien bleiben erhalten. Der Browser-Test muss den Wechsel zwischen diesen Modi an real geladenen Meshes nachweisen.
- Diese Farbauswahl deckt derzeit nur bereits vorhandene Knochen-Meshes ab. Sie ist **keine** Aussage, dass Haut, Muskeln, Organe, Blut-/Lymphgefäße, Nerven, Knorpel oder Bänder bereits verfügbar wären.
- Keine künstlichen Organ- oder Muskelmodelle, keine Platzhalter-Meshes und keine Veränderung der Quellkoordinaten, um eine schönere Darstellung zu erzeugen.
- Ausgewählte Strukturen erhalten eine klar erkennbare Hervorhebung; Legende, Farbsimulation und kontrastreiche/rot-grün-freundliche Palette sind vorgesehen.
- Alle Layer können einzeln ein-/ausgeblendet, isoliert, transparent geschaltet und in der Reihenfolge betrachtet werden, soweit die Assetquelle diese Darstellung ermöglicht.

## 4. Medizinische Wissensbibliothek A–Z

Der Anspruch ist eine breite, systematische Wissensbibliothek. „Alle möglichen Krankheiten/Medikamente“ ist kein ehrlich abschließbarer Einmalimport: Die Inhalte ändern sich, es gibt länderspezifische Zulassungen und unterschiedliche Evidenzgrade. Deshalb wird Vollständigkeit über eine sichtbare Abdeckungsmatrix, Quellen und Aktualisierungsstände gesteuert – nie durch erfundene Einträge.

### A. Körper, Symptome und Schmerzen
- Körperregionen und Organsysteme, anatomische Begriffe, Funktionen und lateinische Synonyme.
- Symptom-A–Z: Beschwerden, Schmerzcharakter, Beginn, Dauer, Verlauf, Begleitsymptome und Warnzeichen.
- Schmerz-Lexikon: Kopf, Gesicht, Rücken, Brust, Bauch, Gelenke, Muskeln, Nerven, Haut, Becken und weitere Regionen; akute/chronische, neuropathische und entzündliche Schmerztypen.
- Alarmzeichen, bei denen dringende oder sofortige medizinische Abklärung notwendig ist. Keine automatische Entwarnung durch ein Chatmodell.

### B. Krankheiten und Fachgebiete
Die Abdeckungsmatrix wird mindestens nach den Themenfeldern des deutschen Gesundheitsportals gegliedert:
- Atemwege, Herz/Kreislauf, Blut/Lymphe, Hormone/Stoffwechsel.
- Verdauung, Leber/Galle, Niere/Harnwege.
- Knochen, Muskeln, Gelenke, Rheumatologie und Bindegewebe.
- Haut, Haare, Nägel, Augen, HNO, Mund/Zähne.
- Gehirn, Nerven, Psyche und Schlaf.
- Immunsystem, Allergien, Infektionen und Krebs.
- Geschlechts-/Reproduktionsgesundheit, Schwangerschaft/Geburt, Kinder-/Jugend- und Altersmedizin.
- Verletzungen, Schmerzen, Rehabilitation und Pflege.

Jeder Krankheitsdatensatz soll enthalten: eindeutige ID, Name und Synonyme, betroffene Strukturen/Systeme, Kurzbeschreibung, typische und mögliche Symptome, Warnzeichen, Risikofaktoren, Ursachen (mit Unsicherheitsgrad), Diagnostik-Überblick, evidenzbasierte Behandlungsoptionen, Selbsthilfe/Prävention, zuständige Fachgebiete, Quellen, Veröffentlichungs-/Prüfdatum und Review-Status.

### C. Medikamente und Arzneimittel
- Suche nach Handelsname, Wirkstoff, ATC-Code (wo verfügbar), Darreichungsform und Stärke.
- Zulassungs-/Statusinformation, zugelassene Anwendungsgebiete, Packungsbeilage und Fachinformation, Gegenanzeigen, Warnhinweise, Nebenwirkungen, Wechselwirkungen und besondere Vorsichtsbereiche.
- Jede Information wird an Produkt, Land, Zulassungsstatus und Quelldokument gebunden.
- Medikamenteninformationen werden nicht aus allgemeinen KI-Antworten zusammengesetzt. Arzneimitteldaten müssen aus offiziellen Arzneimittelinformationsquellen oder zugelassenen Fach-/Gebrauchsinformationen kommen.
- Keine automatische Dosierungsentscheidung, Verordnung, Therapieänderung oder persönliche Wechselwirkungsfreigabe durch den Assistenten. Solche Entscheidungen benötigen ärztliche/pharmazeutische Prüfung.

### D. Pflanzliche Heilmittel und traditionelle Anwendungen
- Botanischer Name, gebräuchliche Namen, verwendete Pflanzenteile, Zubereitung/Form, Inhaltsstoffe soweit verlässlich, untersuchte Anwendungsgebiete und Qualität der Evidenz.
- Getrennte Kennzeichnung von **gut belegter Anwendung**, **traditioneller Anwendung**, begrenzter Evidenz und nicht belegten/irreführenden Behauptungen.
- Nebenwirkungen, Wechselwirkungen, Kontraindikationen, Vergiftungsrisiken und besondere Vorsicht (z. B. Schwangerschaft, Stillzeit, Kinder, Leber-/Nierenerkrankungen) nur mit belastbarer Quelle.
- „Natürlich“ bedeutet nicht automatisch sicher. Eine traditionelle EU-Monographie darf nicht als Nachweis für jedes beliebige Fertigprodukt oder jede Zubereitung missverstanden werden.

### E. Ergänzende Bereiche
- Untersuchungen, Diagnostik, Laborwerte und Referenzbereiche mit Kontext (Einheiten, Alters-/Geschlechts-/Methodenabhängigkeit).
- Impfungen, Prävention, Erste Hilfe, Rehabilitation, Physiotherapie, Hilfsmittel, Pflege und Gesundheitskompetenz.
- Nicht-medikamentöse Behandlungen mit Nutzen-/Schaden-Abwägung.
- Historische/traditionelle Methoden erhalten eine klare Kennzeichnung und werden nicht als wissenschaftlich bestätigte Therapie dargestellt.

## 5. Einheitliches Datenmodell und Nachweis

Jeder Inhalt erhält mindestens:
- `id`, `type`, `title`, `synonyms[]`, `language`, `country/market`.
- `summary`, strukturierte Faktenfelder und Beziehungen zu Anatomie, Symptomen, Krankheiten, Wirkstoffen und Therapien.
- `sources[]`: Institution, Dokumenttitel, URL/Identifier, Version/Publikationsdatum, Abrufdatum und konkrete Belegstelle.
- `evidenceLevel`, `approvalStatus`, `reviewStatus`, `lastReviewedAt`, `nextReviewAt`.
- Warnzeichen, Unsicherheiten, Konflikte zwischen Quellen und fehlende Angaben werden explizit gespeichert.

In der Benutzeroberfläche müssen Nutzer sehen können, ob ein Inhalt **Quellenbelegt**, **fachlich geprüft**, **teilweise abgedeckt**, **veraltet** oder **noch offen** ist. Kein Status darf allein durch eine vorhandene Karte oder einen nichtleeren Text entstehen.

## 6. HalDo AI / KI / Cyborg / Jarvis – verbindliche Integrationsanforderung

Der Assistent soll im Anatomie-Arbeitsplatz:
- Fragen zur gerade ausgewählten Struktur, zur Körperregion und zu verknüpften Lerninhalten beantworten.
- Verständliche Erklärungen und auf Wunsch Fachsprache/lateinische Begriffe liefern.
- Text- und Sprachdialog unterstützen, sofern Sprach- und KI-Dienst tatsächlich verfügbar sind.
- Mehrsprachigkeit und Übersetzung nutzen, ohne medizinische Bedeutungen oder Warnhinweise zu verlieren.
- Geführte Lernabläufe, Anatomie-Touren und App-Navigation übernehmen, jedoch vor speichernden, externen oder medizinisch relevanten Aktionen eine klare Nutzerbestätigung verlangen.
- Quellen und Datenstand zu jeder medizinischen Wissensantwort zeigen und unbekannte Informationen ausdrücklich als unbekannt kennzeichnen.

Technischer Vertrag:
- Ein gemeinsamer, authentifizierter HalDo-AI-Serviceadapter statt separater Fake-Chatbots in jeder App.
- **Geprüfter Bestand im Haupt-Shell-Code:** `index.html` stellt `H.VoiceHub.process`, `speak`, `listen`, `readActive` und App-/Sprachbefehle bereit. Freie KI-Fragen gehen über `sendToBackend` nur an eine konfigurierte HTTPS-Backend-URL. Fehlt diese, liefert der Voice Hub einen Hinweis, dass freie KI-Antworten nicht verbunden sind. `H.Jarvis.status().backendConfigured` bestätigt nur, dass eine URL eingetragen ist – nicht, dass der Server erreichbar ist oder ein Modell antwortet.
- **Branch-Implementierung:** Der Anatomie-Arbeitsplatz enthält nun ein Chatfeld, das Fragen zusammen mit der aktuell ausgewählten Mesh-/Quell-ID an `H.VoiceHub.process` übergibt. Es zeigt den Verbindungszustand, bietet die tatsächliche HalDo-Cyborg-Öffnung über `H.LivingAvatar.open('cyborg')` und eine Voice-Hub-Sprachausgabe für Antworten. Das ist noch kein Nachweis für eine funktionierende freie KI-Unterhaltung: dafür sind ein sicherer Backend-Endpunkt und ein echter Anfrage-/Antwort-Browsertest erforderlich.
- Übergabe eines begrenzten Kontexts: ausgewählte Struktur-ID, Quell-ID, System-/Profilstatus, Sprache und freigegebene Wissensquellen.
- Rechte- und Datenschutzprüfung, keine sensiblen Gesundheitsdaten an Drittanbieter ohne explizite Zustimmung.
- Browser-TTS oder eine sichtbare Cyborg-Animation allein beweisen keine aktive KI-Verbindung. Der Capability-Report muss Textmodell, Sprachmodell, Spracheingabe, Sprachausgabe und Tool-Aktionen jeweils getrennt und ehrlich ausweisen.
- Der Assistent stellt keine Diagnose, verordnet keine Arzneimittel und ersetzt keine medizinische Fachperson. Bei Warnzeichen muss er auf geeignete dringende Versorgung hinweisen; bei Unsicherheit darf er nicht beruhigend raten.

## 7. Offizielle Startquellen für den deutschen/EU-Datenbestand

Diese Quellen sind Startpunkte, kein pauschales Nutzungsrecht für Bulk-Downloads. Vor automatisierter Übernahme sind Lizenz, Nutzungsbedingungen, API/Export, Zitierpflicht, Aktualisierungsfrequenz und Datenumfang je Quelle zu prüfen.

- Gesundheitsportal des Bundes – Krankheiten A–Z und Themengebiete: https://gesund.bund.de/krankheiten
- IQWiG – unabhängige Gesundheitsinformationen, Themen und Medikamenteninformationen: https://www.gesundheitsinformation.de/themengebiete/
- BfArM – Informationen zu zugelassenen Arzneimitteln und öffentlichen Arzneimitteldatenbanken: https://www.bfarm.de/DE/Arzneimittel/Zulassung/Zulassungsrelevante-Themen/Zugelassene-Arzneimittel/_node.html
- BfArM – AMIce, öffentlicher Teil: https://www.bfarm.de/DE/Arzneimittel/Arzneimittelinformationen/Arzneimittel-recherchieren/AMIce/Datenbankinformation-AMIce-Arzneimittel/_artikel.html
- EMA – Human- und Tierarzneimittel, Produktinformationen und öffentliche Bewertungsberichte: https://www.ema.europa.eu/en/medicines
- EMA/HMPC – EU-Monographien und Listeneinträge für pflanzliche Arzneimittel: https://www.ema.europa.eu/en/human-regulatory-overview/herbal-medicinal-products/european-union-monographs-list-entries
- RKI – Prävention und bevölkerungsbezogene Gesundheitsinformationen: https://www.rki.de/DE/Themen/Gesundheit-und-Gesellschaft/Praevention/praevention-node.html

## 8. Umsetzung und Freigabe

1. **Workspace-Abnahme:** Chromium auf Laptop-/Desktop-Größen, Vollbild, Fensterverschiebung, Resize, Seitenwechsel, Rail ein-/ausblenden, Canvas-Neuberechnung, keine verdeckten Buttons.
2. **Darstellungsprüfung:** vollständiger Knochenreferenzkörper im verfügbaren zentralen Viewport, Kamera-Fit, Auswahl, Isolation, Layer und Wiederherstellung.
3. **Quellen-/Inventarprüfung:** fehlende Gewebe, Organe und Profile anhand einer A–Z-Abdeckungsmatrix inventarisieren; Herkunft und Lizenz prüfen.
4. **Datenpipeline:** Schema, Importadapter, Duplikatkontrolle, Quellen-/Versionsprüfung, Review-Oberfläche und Updateverfahren aufbauen.
5. **Kleine Fachbereiche zuerst:** ein eng begrenzter, quellenbelegter Themenbereich wird als End-to-End-Test umgesetzt, bevor die Bibliothek breit erweitert wird.
6. **AI-Adapter:** erst nach Authentifizierungs-, Datenschutz-, Quellen- und Tool-Tests in den Anatomie-Viewer integrieren.
7. **Mehrsprachigkeit und Barrierefreiheit:** Fachübersetzungen, Screenreader, Tastatur, Kontrast, Zoom und reduzierte Bewegung testen.
8. Jede Änderung bleibt auf Feature-Branch/PR, bis die vereinbarten Tests erfolgreich sind. `main` wird nicht mit unfertigen Platzhaltern oder bloßen Statusmeldungen gefüllt.

**Freigaberegel:** FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.


## 9. Getrennter Einzelmodell-/Human-Atlas-Viewer – gleiche Workspace-Qualität (11.12.2026)

Die moderne Drei-Spalten-Workspace-Architektur aus dem Knochen-Viewer wird auf den älteren Einzelmodell-/Human-Atlas-Viewer übertragen. Die linke Seite hält Profilwahl, Modell-/Quellsystemwahl, Suche, Quellraum-/Landmarkenwerkzeuge und den lokalen GLB-Import. Die mittlere Fläche bleibt die eigentliche 3D-Arbeitsfläche. Rechts liegen Quellen-/Statusinformation, geladene System-Layer und die einzeln such-/isolierbaren Strukturen. Die beiden Seitenleisten sind getrennt einklappbar und austauschbar; die responsive Anordnung muss den Canvas bei Laptop- und schmalen Fenstergrößen sichtbar halten.

Die Human-Atlas-Ansicht bietet eine source-system-basierte Palette, Pastell, Kontrast und neutral. Es werden nur HalDo-seitig erzeugte Anzeige-Materialien der geladenen Human-Atlas-Meshes getönt. Originale GLB-/Atlasdaten, Quell-IDs, Koordinaten, Chunk-SHA-Werte und Quellrahmen bleiben unverändert. Haut, Skelett, Muskeln, Organe, Blut-/Lymphgefäße und Nerven können über die echten 15 männlichen bzw. 17 weiblichen Basisgruppen einzeln ein-/ausgeblendet werden; das ist weiterhin eine quellengebundene Lernreferenz und keine klinische Vollständigkeitsfreigabe.

Die weibliche Quelle bietet zusätzlich eine optionale `pregnancy`-Gruppe mit acht Meshes. Diese Gruppe ist nur ein begrenzter Schwangerschafts-/Plazenta-/Nabelschnur-Quellbestand, kein vollständiger schwangerer Körper und kein vollständiges Baby/Fetus-Modell. Die lokale `baby.glb`-Ordnerstruktur enthält bisher nur zwei stichprobenartig provenance-geprüfte Beispiele mit `profileId: neonate`, die tatsächlich aus der männlichen Erwachsenenquelle abgeleitet und ausdrücklich nicht validiert sind. Deshalb bleiben Baby-, Neugeborenen- und Kleinkindprofile bis zu einer echten, einzeln geprüften altersgerechten Modellquelle gesperrt.

**Abnahmepunkte:** Der Single-Model-Browservertrag prüft die Dreispaltenfläche, echte mittlere WebGL-Canvasgröße, Rail-Einklappen/Vertauschen, die vier Anzeige-Paletten auf realen Atlas-Meshes, Source-System-Farbzuordnung und das getrennte Schwangerschaftsangebot. Vor einer fachlichen Freigabe müssen die vollständigen Profil-/Layer-Regressionsläufe und die Quellen-/Lizenzprüfung grün sein.


## 10. Entwicklungs-/Fetalmodelle – externe Quelle und Nutzungsgrenze (11.12.2026)

Der HDBR Atlas ist ein konkreter Kandidat für Entwicklungsanatomie: Die offizielle Seite nennt 3D-Fetalmodelle zwischen 8 und 21 Wochen nach der Empfängnis. HDBR stellt die digitalen Modelle jedoch auf Anfrage/Kontakt zur Verfügung; die veröffentlichten Bedingungen nennen CC BY-NC-SA 4.0 und verlangen bei kommerzieller Nutzung direkten Kontakt. Daher wird die Datenübernahme bis zur Klärung von Verfügbarkeit, technischer Exportform, Einzellizenzen und Nutzungsberechtigung zurückgestellt. Es ist auch kein Ersatz für Baby-/Neugeborenen- oder Kleinkind-Ganzkörpermodelle.

Quellen: [HDBR 3D Models](https://hdbratlas.org/3Dmodels.html), [HDBR Digital Downloads](https://hdbratlas.org/digital-downloads.html), [HDBR Terms of Use](https://hdbratlas.org/terms.html).


## 9. Pädiatrische 3D-Quellenprüfung – Stand 12.12.2026

Ziel dieser Prüfung ist ein **altersgerechter, vollständiger Körperatlas** für Neugeborene, Säuglinge, Kleinkinder und Kinder. Ein äußerlich kindlich proportioniertes Mesh, ein Fetalmodell oder ein isoliertes Organ ist dafür kein Ersatz.

### 9.1 Ergebnis der Quellenprüfung

| Quelle | Tatsächlich belegter Umfang | Lizenz-/Nutzungsgrenze | HalDo-Entscheidung |
|---|---|---|---|
| [Newborn Brain 3D](https://github.com/nncceducation-cpu/brain-atlas-3d) | Spezialisierter Neugeborenen-Gehirnatlas: benannte 3D-Gehirnstrukturen, Gefäße sowie ein ausgerichteter dHCP-40-Wochen-Neonatal-MRT-Atlas mit Gewebeklassen und Segmentierung. | Die kombinierte Verteilung nennt CC BY-SA 4.0; darin bleiben einzelne Drittquellen mit eigenen Bedingungen erhalten. Die Z-Anatomy-/BodyParts3D-Herkunft, dHCP-Daten und Einzelkomponenten müssen separat attribuiert werden. | **Kandidat nur für ein separates Neonatal-Gehirnmodul.** Kein Ganzkörper-, Skelett-, Muskel- oder Organ-Gesamtmodell. Vor Übernahme Assets, genaue Komponentenlizenzen, ShareAlike-Folgen, technische Schnittstelle und klinische Grenzen einzeln prüfen. |
| [Human Autonomy](https://github.com/Nirmitee-tech/human-autonomy) | Projektstatus nennt einen erwachsenen männlichen Körper mit sechs Layern und rund 1.600 auswählbaren Strukturen; das erwachsene weibliche Skelett ist verfügbar. Weibliche übrige Layer und Altersvarianten sind noch in Entwicklung. Bis Altersvarianten verfügbar sind, zeigt die Alters-API weiterhin den erwachsenen Körper. | Viewer-Code MIT; anatomische Daten haben eigene Lizenzen, darunter BodyParts3D und HuBMAP CC BY 4.0 sowie weitere separat dokumentierte Quellen. | **Kandidat für eine getrennte Erwachsenen-Layer-Prüfung**, nicht für die Freigabe von Baby-/Kinderprofilen. Keine pauschale Übernahme des Codes oder Assets; zuvor Daten-Provenienz, Lizenzpflichten, Mesh-IDs, Referenzräume und Kompatibilität zum bestehenden Three.js-Viewer prüfen. |
| [HDBR Atlas – 3D Embryo/Fetus](https://hdbratlas.org/3Dmodels.html) | Embryonale und fetale Entwicklungsmodelle; sichtbare Stufen umfassen unter anderem 8–14 und 21 Wochen nach Empfängnis. Das sind keine Neugeborenen-, Säuglings- oder Kleinkind-Ganzkörperprofile. | Die digitale Bereitstellung erfolgt nach Kontaktanfrage. Die Website nennt CC BY-NC-SA 4.0; kommerzielle Nutzung soll direkt mit HDBR geklärt werden. Kontakt: hdbr@ncl.ac.uk. | **Nicht herunterladen oder einbinden**, bevor eine ausdrückliche Verfügbarkeits- und Nutzungserlaubnis für den konkreten HalDo-Einsatz vorliegt. Selbst eine Erlaubnis für Fetalmodelle würde die Altersprofile nach der Geburt nicht abdecken. |
| Allgemeine CC0-Baby-/Kinder-Meshes | Einzelne äußere Figuren-/Körpermodelle zur Visualisierung. Kein Nachweis einer vollständigen, fachlich definierten inneren Anatomie oder altersvalidierten Organ-/Gewebeschichten. | CC0 kann die urheberrechtliche Wiederverwendung des jeweiligen Meshes erleichtern, belegt aber weder medizinische Herkunft noch anatomische Eignung. | **Nicht als Anatomie-Referenzmodell verwenden.** Allenfalls getrennt als neutrale Avatar-/Größenillustration kennzeichnen. |

### 9.2 Konsequenz für die vier pädiatrischen Profile

- Die Schaltflächen Neugeborene, Baby/Säugling, Kleinkinder und Kinder bleiben als **Lernzugriff/Quellenstatus** sichtbar.
- Der Lernmodus darf die Altersgruppe erklären und den Stand der Quellenabdeckung zeigen; er darf kein Erwachsenenmodell als Kinderkörper laden oder aus einer bloßen Proportionsänderung eine echte Altersanatomie ableiten.
- Ein Neonatal-Gehirnmodell kann später als eigenes, ausdrücklich auf das Gehirn beschränktes Modul geprüft werden. Es darf nicht als vollständiges Neugeborenenprofil beschriftet werden.
- Ein Fetalmodell wird nach Entwicklungsstadium und Empfängnisalter bezeichnet und bleibt vom Neugeborenen-/Kinderprofil getrennt.
- Die Freigabe eines Ganzkörperprofils benötigt einen altersdefinierten, anatomisch dokumentierten Datensatz für die jeweils gezeigten Körpersysteme, Einzelstruktur-Zuordnung, Referenzrahmen, Geometrie-/Dateiprüfung, Lizenz-/Attributionsakte und einen echten Browser-/Performance-Test.

### 9.3 Nächste technische Prüfstufe

1. **Neonatal-Gehirn-Kandidat isoliert prüfen:** Repository-/Asset-Inventar, Lizenzkette, tatsächliche GLB-/Voxeldateien, Größen/Leistung, Struktur-IDs, Achsen/Einheiten und Lade-Schnittstelle dokumentieren. Noch keine Übernahme in die Haupt-App.
2. **Erwachsenen-Layer-Quellen vergleichen:** vorhandene HalDo-Human-Atlas-Gruppen gegen den Human-Autonomy-/BodyParts3D-Katalog abgleichen. Nur fehlende, quellenkompatible Strukturen als Kandidaten erfassen; keine doppelten Viewer oder unkontrollierten Asset-Kopien.
3. **Pädiatrische Ganzkörperquelle weiter suchen:** Für Neugeborene, Säuglinge, Kleinkinder und Kinder wird erst dann ein 3D-Profil freigegeben, wenn ein tatsächlich altersgerechter Ganzkörper-Datensatz samt Nutzungsrecht und prüfbarer anatomischer Dokumentation vorliegt.

**Status:** Recherche und Kandidatenbewertung; keine dieser externen Quellen wurde in HalDo heruntergeladen, kopiert oder als integriertes Modell registriert. Die vier pädiatrischen Profile bleiben Lernzugänge, keine freigegebenen 3D-Körpermodelle.

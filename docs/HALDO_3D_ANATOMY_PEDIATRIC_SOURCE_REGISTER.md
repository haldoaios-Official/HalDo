# HalDo 3D Anatomie – Register externer pädiatrischer Modellquellen

**Stand:** 12.12.2026  
**Zweck:** Nachweisbare Kandidaten für Neugeborene, Säuglinge, Kleinkinder und Kinder prüfen, ohne fremde Modelle ohne passende Lizenz in HalDo zu kopieren.  
**Status:** Recherche abgeschlossen; keine der nachstehenden externen Quellen ist derzeit in HalDo integriert.

## Ergebnis

Es existieren reale, altersbezogene Forschungsmodelle, die für HalDo fachlich interessant sind. Der entscheidende Engpass ist nicht nur das Dateiformat: Bei mehreren Quellen ist die Weitergabe oder Veröffentlichung der Modelldaten ausdrücklich untersagt. Ein freier Download oder eine kostenlose Einzelnutzung ist keine Erlaubnis, die Daten in das öffentliche HalDo-GitHub-Repository oder in die Pages-App einzubauen.

## Kandidaten

| Quelle / Altersstufe | Nachgewiesener Umfang und Format | Rechte-/Zugangsstatus | HalDo-Entscheidung |
|---|---|---|---|
| Duke CVIT / XCAT – Neugeborene, 1, 5, 10 und 15 Jahre, jeweils männlich und weiblich; zusätzlich 58 pädiatrische Modelle im Alter 2–18 | XCAT-Referenzserie plus variable Modelle; CAD-Dateien, auf Anfrage auch IGES, OBJ, STL, STEP, SAT, DXF, PLY und RAW | Duke-Seite bietet nur „Request Resource“; die öffentliche Seite nennt keine konkrete Lizenz und keine Weitergaberechte. | **Erster Lizenzanfrage-Kandidat**, weil die Alters-/Geschlechtsabdeckung am breitesten erscheint. Keine Übernahme vor schriftlicher Klärung von Einbettung, Konvertierung, Weitergabe und kommerzieller Nutzung. |
| IT’IS THALIA – 10 Monate, weiblich | 442 Gewebe-Kompartimente; Whole-Body-MRT-basiert; 0,5 mm Auflösung; STL; DOI 10.13099/ViP-THALIA-V1.0 | Kostenlose, nicht-exklusive und nicht-übertragbare Lizenz; Modelldaten und davon abgeleitete Werke dürfen nicht weitergegeben oder weiterverteilt werden. Gesichtsabbildungen nur unkenntlich. | **Nicht ins öffentliche Repository übernehmen.** Schriftliche Sondergenehmigung zur Bereitstellung/Einbettung wäre erforderlich. |
| IT’IS MARTIN – 29 Monate, männlich | 86 Gewebe-Kompartimente; Whole-Body-MRT/CT-basiert; 0,5 mm Auflösung; STL; DOI 10.13099/ViP-MARTIN-V1.0 | Kostenlose, nicht-exklusive und nicht-übertragbare Lizenz; keine Weitergabe/Weiterverteilung der Daten oder abgeleiteter Werke. Zusätzlich enthält die Lizenz eine Einschränkung gegen das Auslesen aus Computer- oder Grafikkartenspeicher bzw. Abfangen am Datenbus. | **Nicht in den bestehenden WebGL-Viewer laden**, bevor Rechteinhaber die Speicher-/GPU-Klausel für den konkreten Renderer schriftlich geklärt haben. |
| IT’IS ATHENA – 3,5 Jahre, weiblich | Beschrieben werden 267 Gewebe-Kompartimente, MRT/CT-basiert, 0,5 mm Auflösung, STL/SAB; DOI 10.13099/ViP-ATHENA-V1.0. Die Versionszeile der Seite nennt abweichend 268 Strukturen. | Kostenlose, nicht-exklusive und nicht-übertragbare Lizenz; keine Weitergabe/Weiterverteilung der Daten oder abgeleiteter Werke. | **Nicht ins öffentliche Repository übernehmen.** Vor jeder Nutzung Lizenz-/Zählabweichung klären und schriftliche Sondergenehmigung einholen. |
| HDBR Atlas – Embryo-/Fetalstadien, darunter 8, 9, 10, 11, 13, 14 und 21 Wochen nach Empfängnis | 3D-Embryo-/Fetalmodelle und Entwicklungs-/Organansichten; digitale Modelldateien nur nach Anfrage; pädagogischer Embryologie-Kontext | CC BY-NC-SA 4.0: nicht-kommerzielle Nutzung, Namensnennung und Share-Alike; kommerzielle Organisationen sollen HDBR kontaktieren. | **Separates Embryologie-/Fetal-Lernmodul prüfen**, nicht als vollständiges Baby-/Kind- oder Schwangeren-Ganzkörpermodell ausgeben. Verfügbarkeit der Modelldateien und Nutzung in HalDo schriftlich klären. |

## Zusätzliche offene pädiatrische Bilddatensätze (12.12.2026)

| Quelle | Umfang und Format | Lizenz und Grenzen | HalDo-Entscheidung |
|---|---|---|---|
| University Hospital Basel / TotalSegmentator CT v3 | 1.939 CT-Untersuchungen insgesamt; am 10.09.2026 kamen 291 pädiatrische CT-Fälle hinzu. 117 segmentierte Strukturen; NIfTI; Archiv 37,4 GB; DOI `10.5281/zenodo.22688904`. | Zenodo weist CC BY 4.0 aus. Die Aufnahmen stammen aus dem klinischen Alltag, enthalten eine breite Pathologie-/Scanner-/Protokollvielfalt; die Zenodo-Beschreibung weist keine genaue Altersverteilung oder Freigabe je Altersstufe aus. Hounsfield Lab berichtet modellgestützte Segmentierungen und variable Abdeckung, keine Kennzeichnung „gesund“. | **Sehr interessanter Konvertierungskandidat, noch nicht integriert.** Vor Auswahl eines Falls `meta.csv`, Alter, Geschlecht, Modalität, Scanabdeckung, DICOM/NIfTI-Metadaten und Anonymisierung einzeln prüfen. Danach Meshes aus den veröffentlichten Masken erzeugen, die Original-CT-Daten nicht ungeprüft weiterverteilen und jede Struktur fachlich kontrollieren. |
| University Hospital Basel / TotalSegmentator MRI v3 | 1.296 MR-Untersuchungen insgesamt; Version 3 ergänzt 249 pädiatrische MR-Fälle, 246 Ganzkörper-MR-Aufnahmen und 170 früher fehlgeschlagene Fälle. 50 segmentierte Strukturen; NIfTI; Archiv 15,2 GB; DOI `10.5281/zenodo.22688334`. | Zenodo weist CC BY 4.0 aus. Die Fälle stammen aus klinischer Routine, enthalten verschiedene Pathologien, Scanner und Sequenzen; die genaue Altersverteilung je Fall ist nicht auf der Record-Seite angegeben. | **Sehr interessanter MRT-Kandidat, noch nicht integriert.** Erst `meta.csv` und Anonymisierung prüfen, dann nur passend abgedeckte, datenschutzgeprüfte Fälle als getrennte, nicht-normative Lernreferenzen modellieren. |
| Newborn Brain 3D / dHCP – termingerechtes Neugeborenen-Gehirn | Externer Browseratlas mit benannten Gehirnoberflächen, einem 40-Wochen-dHCP-T2-Volumen, neun Gewebeklassen und 87 Regionen. Live: https://nncceducation-cpu.github.io/brain-atlas-3d/. | Kombinierte Anwendung/NNCC-Änderungen unter CC BY-SA 4.0; dHCP-Volumen unter CC BY 4.0; Z-Anatomy/BodyParts3D und einzelne Drittanbieterkomponenten behalten eigene Lizenz-/Attributionshinweise. Die Quelle dokumentiert fehlende Einzelmesh-Landmarken und ausdrücklich einen Lehratlas, kein klinisches oder vollständiges Körpermodell. | **Geeignete externe Neonatal-Gehirn-Lernquelle.** Zunächst nur extern verlinken. Eine Übernahme einzelner Daten/Komponenten erfordert komponentengenaue Rechteprüfung, vollständige Attribution, Erhaltung der ShareAlike-Bedingungen und eine eigene Kompatibilitäts-/Qualitätsprüfung. Kein Ganzkörpermodell. |

### Grenzen der Basel-Datensätze

CC BY 4.0 auf dem Zenodo-Datensatz ist ein wichtiger Rechtehinweis, ersetzt aber keine Prüfung der tatsächlichen Dateien und ihrer Metadaten. Die Zenodo-Beschreibungen bestätigen die Zahl pädiatrischer Untersuchungen, nicht die genaue Verteilung auf Neugeborene, Säuglinge, Kleinkinder und Schulalter. Die vorhandenen Masken werden in NIfTI geliefert, nicht als GLB. Ein 3D-GLB muss aus einzelnen Segmentierungsmasken mit korrekter Voxelgeometrie, Achsen-/Einheitenübernahme und dokumentierter Mesh-Qualität abgeleitet werden. Da die Daten klinische Routinefälle mit möglichen Pathologien enthalten, dürfen diese abgeleiteten Modelle nicht als gesunde Altersnorm ausgegeben werden. Vor Veröffentlichung müssen De-Identifikation und alle identifizierenden Metadaten unabhängig kontrolliert werden.

### Neonatales Gehirn ist kein Neonatal-Ganzkörpermodell

Newborn Brain 3D ist als externer Lehratlas für das Gehirn nützlich: Es kombiniert 3D-Oberflächen mit orthogonalen MRT-Schnitten des 40-Wochen-dHCP-Atlas. Die Quelle dokumentiert zugleich Mesh-Lücken und Grenzen der Oberflächenanatomie; MRT-Signal, Myelinisierung und klinische Befunde dürfen nicht aus den Oberflächenfarben abgeleitet werden. HalDo kann diesen Link als Neonatal-Gehirn-Lernressource anbieten, aber nicht als vollständigen Neugeborenen-Körper ausgeben.

## Separater Kandidat für vollständige Schwangerschaftsprofile: NCI PHANTOM (12.12.2026)

| Quelle | Nachgewiesener Umfang und Format | Zugang / Rechte / Grenzen | HalDo-Entscheidung |
|---|---|---|---|
| National Cancer Institute (NCI) / UF-NCI pregnant women computational phantoms | **8 Schwangerschafts-Referenzalter**; 64 NIfTI-Dateien über Arm-/armlose Profile und Single-/Multi-Resolution. Die Single-Resolution-Datei enthält jeweils eine vollständige mütterliche Labelmap. Multi-Resolution kombiniert ein vollständiges grobes Mutter-Grid mit separaten hochauflösenden Fetus-Fineboxes; cephalische Fineboxes sind für alle Referenzalter dokumentiert, Beckenendlage-Fineboxes für 10, 15, 20 und 25 Wochen. Die Datei enthält Organ-/Gewebelabels, NIfTI-Affine/Orientierung, Voxelabstände und Metadaten in Millimetern. | PHANTOM-Dateien werden über das zugelassene NCI User Portal bereitgestellt. Die NCI-Zugangsseite beschreibt kostenlosen nichtkommerziellen Forschungszugang nach Software Transfer Agreement (STA); kommerzielle Nutzung benötigt gesonderte Lizenzklärung. Die PHANTOM-Bibliothek ist für Referenz-Dosimetrie und rechnergestützte Forschung gedacht, ausdrücklich nicht für patientenspezifische klinische Modellierung. Die öffentlichen PHANTOM-Unterlagen nennen keine pauschale Erlaubnis, Originaldateien oder abgeleitete GLBs öffentlich weiterzuverteilen. | **Priorisierter Kandidat für die mütterliche Ganzkörper-/Fetus-Referenz.** Zuerst STA/zugelassenen Zugang und schriftliche Rechte für öffentliche Web-Einbettung, Ableitung/GLB-Konvertierung, Weitergabe und kommerzielle Nutzung klären. Nach autorisiertem Zugang: NIfTI-Header/Affines, Schwangerschaftswoche, Fetuslage, Armstatus, Organ-Metadaten, Mutter-/Fetus-Finebox-Registrierung, Voxel-/Meshqualität und anatomische Vollständigkeit prüfen. Bis dahin kein Import nach `main` und keine Behauptung, HalDo besitze ein vollständiges Schwangerenmodell. |

## Vollständiger GLB- und Geometrieaudit der Altersordner (15.12.2026)

Der schreibgeschützte GitHub-Actions-Audit [Run 49442769876](https://github.com/haldoaios-Official/HalDo/actions/runs/49442769876) hat den aktuellen Repository-Bestand geprüft und zwei Berichte als Workflow-Artefakt veröffentlicht.

### Struktureller Dateinachweis

- 537 von 537 Repository-GLB-Dateien sind strukturell gültige GLB-2.0-Dateien; der Audit meldet 0 ungültige Dateien und 0 Katalogwarnungen.
- Der Ordner `models/adult_male/adult_female/baby.glb/` enthält 178 einzelne GLB-Dateien mit zusammen 11.775.140 Byte. Alle 178 sind strukturell lesbar.
- Die Pfadklassifikation bleibt für diesen Ordner ausdrücklich `ambiguous_nested_profile`; der Dateiname `baby.glb`, der Ordnername und ein eingebettetes `profileId` sind kein Alters- oder Präparatnachweis.
- Die 178 Dateien wurden mit Blender glTF I/O v5.2.40 erstellt. Das belegt nur den Generator, nicht die anatomische Herkunft oder ein Säuglingsalter.

### Geometrievergleich

Der separate Draco-dekodierende Geometrieaudit hat 536 Modellordner-GLBs dekodiert, ohne Dekodierfehler. Er meldet:

- 225/225 bilaterale Links-/Rechts-Paarvergleiche mit identischer Vertex-Geometrie und identischem Geometrie-Hash.
- Der vollständige Cross-Profile-Vergleich bestätigt **178/178** Baby-Verzeichnisdateien mit derselben lokalen POSITION-Punktwolke und derselben Dreiecksflächen-Signatur wie das jeweils gleichnamige `adult_male`-Asset (Koordinatenquantisierung 1e-6 m). Damit ist die frühere Einschränkung auf 150/178 Dateien aus dem bilateralen Replica-Untervergleich überholt; auch die zuvor nicht durch diesen Untervergleich abgedeckten 28 Dateien sind im vollständigen Vergleich enthalten.
- 225 linksseitige Mesh-Instanzen mit X-Spiegelungs-Transformation und 225 rechtsseitige Identitäts-Transformationen.
- 0 degenerierte Dreiecke und 0 ungültige Dreiecksindizes; die Normalen-/Winding-Prüfung meldet zugleich 177 Abweichungen und 99 mehrdeutige Übereinstimmungen über den geprüften Modellbestand. Diese Befunde benötigen eine getrennte fachliche/technische Prüfung und werden nicht automatisch korrigiert.

Der vollständige Vergleich weist für alle 178 passenden adult-male↔baby-Dateipaare dieselben lokalen Vertex-Punktwolken und Dreiecksflächen-Signaturen aus. Im Weltkoordinatenraum sind dagegen 0/178 Geometrien identisch und 178/178 unterscheiden sich nach den gespeicherten vollständigen glTF-Node-Transformationen. Diese Transformationen erzeugen keine validierte Altersmorphometrie und sind kein Nachweis eines Säuglingspräparats.

### Verbindliche Konsequenz

Alle 178 Einträge bleiben `not_age_verified`. Der vollständige Geometrievergleich bestätigt die Erwachsenen-abgeleitete lokale Mesh-Geometrie, nicht eine echte Säuglings- oder Neugeborenenanatomie. Das Neugeborenen-/Baby-/Kleinkind-/Kinderprofil bleibt deshalb ausschließlich als Lern- und Quellenzugriff erreichbar; die 178 GLBs werden nicht als pädiatrische 3D-Körper freigegeben. Es wird weder eine Erwachsenen-Knochenkopie als Kinderanatomie ausgegeben noch aus Dateinamen, Node-Transformationen oder `profileId` ein altersgerechtes Modell abgeleitet.

Zusätzlich erweitert der PR-Zweig `scripts/test-anatomy-asset-inventory.mjs` die eingebettete GLB-JSON-Metadatenprüfung von Stichproben auf alle 178 Dateien. Der neue Testlauf auf dem aktualisierten Commit muss diese zusätzliche Prüfung noch bestätigen; der oben verlinkte vollständige GLB-/Geometrieaudit ist bereits erfolgreich abgeschlossen.

## Quellbelege und Rechte

- Duke CVIT, [XCAT Anatomy Files](https://cvit.duke.edu/resource/xcat-anatomy-files/) und [Request Resource](https://redcap.duke.edu/redcap/surveys/index.php?s=4FCPCAM4RR).
- IT’IS, [THALIA 10-month-old girl](https://itis.swiss/virtual-population/virtual-population/hosted-models/thalia), [MARTIN 29-month-old boy](https://itis.swiss/virtual-population/virtual-population/hosted-models/martin), [ATHENA 3.5-year-old girl](https://itis.swiss/virtual-population/virtual-population/hosted-models/athena). Die jeweiligen Lizenzvereinbarungen sind direkt auf den Modellseiten verlinkt.
- THALIA-Publikation: [NeuroImage 2026, DOI 10.1016/j.neuroimage.2026.122189](https://pubmed.ncbi.nlm.nih.gov/42674120/). Der Artikel bezeichnet THALIA als Open-Source-Ressource; für die Integration ist dennoch die konkrete Modell-Lizenz maßgeblich, die eine Weitergabe der Modelldaten und abgeleiteter Werke untersagt.
- HDBR, [Fetal stages](https://hdbratlas.org/fetal-stages.html), [Digital downloads](https://hdbratlas.org/digital-downloads.html) und [Terms of Use](https://hdbratlas.org/terms.html).
- NCI Dose Tools, [PHANTOM User Manual](https://ncidose.github.io/manuals/phantom/) – acht Schwangerschafts-Referenzalter, NIfTI-/Mutter-/Fetus-Finebox-Format, Dateizählung und intended use; [NCI Dose Tools](https://ncidose.github.io/) – zugelassener User-Portal-Zugang.
- National Cancer Institute, [Radiation Dosimetry Tools – Access and Licensing](https://dceg.cancer.gov/tools/radiation-dosimetry-tools) – nichtkommerzieller Forschungszugang per Software Transfer Agreement; kommerzielle Nutzung gesondert lizenzieren.
- University Hospital Basel, [TotalSegmentator CT dataset v3 / Zenodo](https://zenodo.org/records/22688904) (CC BY 4.0, DOI 10.5281/zenodo.22688904); Datensatzbeschreibung nennt 291 hinzugefügte pädiatrische CT-Fälle.
- University Hospital Basel, [TotalSegmentator MRI dataset v3 / Zenodo](https://zenodo.org/records/22688334) (CC BY 4.0, DOI 10.5281/zenodo.22688334); Datensatzbeschreibung nennt 249 hinzugefügte pädiatrische MR-Fälle.
- [Newborn Brain 3D – Projekt und Live-Atlas](https://github.com/nncceducation-cpu/brain-atlas-3d) / [Live-Viewer](https://nncceducation-cpu.github.io/brain-atlas-3d/); siehe projektinterne [LICENSE](https://github.com/nncceducation-cpu/brain-atlas-3d/blob/main/LICENSE), [ATTRIBUTION](https://github.com/nncceducation-cpu/brain-atlas-3d/blob/main/ATTRIBUTION.md) und [Neonatal Anatomy Audit](https://github.com/nncceducation-cpu/brain-atlas-3d/blob/main/NEONATAL_ANATOMY_AUDIT.md).

## Verbindlicher Integrationsweg

1. **Schriftliche Rechteklärung:** Erlaubnis zur Veröffentlichung/Weitergabe, zur Bereitstellung innerhalb einer öffentlichen Web-App, zur Konvertierung (z. B. STL/SAB/CAD nach glTF/GLB), zum Browser-Rendering, für Screenshots/Video, kommerzielle Nutzung, Attribution und Umgang mit Lizenz-/Einwilligungswiderruf einholen.
2. **Keine Umgehung der Lizenz:** Ein Import über einen privaten Download, eine externe URL oder den Browser ändert ein Weitergabeverbot nicht. Keine Daten in main, GitHub Pages, CDN oder Builds kopieren, bevor die Rechte ausdrücklich vorliegen.
3. **Technische Qualitätsprüfung nach Freigabe:** Originaldatei/Hash, Einheiten, Achsen, Mesh-Anzahl, Geometrie, Segmentnamen, Altersstufe, Herkunft, Anonymisierung, Lizenz und Konvertierungsschritte protokollieren.
4. **Getrennte Profile:** Jedes Modell bleibt eine eigene Quelle mit Alter, Geschlecht, Modalität, Lizenz und Geometrie-Status. Keine Mischung verschiedener Kinder-/Erwachsenenmodelle zu einem scheinbar anatomisch einheitlichen Körper.
5. **Korrekte Darstellung:** Forschungs-/Dosimetrie-Modelle sind nicht automatisch klinische Referenzmodelle. Pädiatrische Profile erst dann als 3D-Modelle im Launcher aktivieren, wenn die konkrete Mesh-Datei geladen, fachlich geprüft und browsergetestet wurde.

## Konsequenz für den aktuellen HalDo-Stand

Die bestehenden Kinder-/Säuglings-/Neugeborenen-Einträge bleiben Lern-/Quellenstatus und sind **keine** geladenen pädiatrischen 3D-Körper. Die Recherche hat konkrete Anschlussquellen gefunden, aber noch keine Quelle mit nachgewiesenen Rechten zur öffentlichen Integration. Das pädiatrische Vollkörper-Gate bleibt offen.


## Nachführung zum erweiterten Geometrieaudit (15.12.2026)

Der spätere, schreibgeschützte Audit-Lauf [49660491453](https://github.com/haldoaios-Official/HalDo/actions/runs/49660491453) dekodierte 536/536 Modell-GLBs ohne Dekodierfehler und schloss 357 gleichnamige adult-male↔female-named/baby-Paare ab. Die lokalen POSITION-Punktwolken und Dreiecksflächen-Signaturen stimmten in 357/357 Vergleichen überein. Nach den gespeicherten vollständigen glTF-Node-Transformationen waren 59/179 weiblich benannte Welt-Geometrien identisch und 120/179 transformiert verschieden; im Baby-Verzeichnis waren 0/178 Welt-Geometrien identisch und 178/178 transformiert verschieden.

Das ist ein Geometrie-/Transformationsvergleich, kein Nachweis weiblicher Morphometrie, eines altersgerechten Baby-/Kinderkörpers, einer klinischen Validierung oder einer anatomischen Registrierung. Alle 178 Baby-Verzeichniseinträge bleiben `not_age_verified`. Der integrierte PR-Zweig ergänzt außerdem die vollständige Prüfung der 178 GLB-2.0-JSON-Metadaten. Diese Metadatenprüfung wird nur dann als bestanden gewertet, wenn der CI-Lauf auf dem endgültigen PR-Head erfolgreich abgeschlossen ist.


## UI-Nachführung zum vollständigen Geometrieaudit – 20.12.2026

Der Inventar-/GLB-Audit im vollständig grünen PR-Lauf [50663262157](https://github.com/haldoaios-Official/HalDo/actions/runs/50663262157) bestätigt die vollständigen 178/178 adult-male↔baby-Geometrievergleiche und die strukturelle Prüfung des Repository-Bestands. Die lokale POSITION-Punktwolke und Dreiecksflächen-Signatur stimmen bei allen 178 Baby-Verzeichnisdateien mit dem gleichnamigen `adult_male`-Asset überein (1e-6-m-Quantisierung); die gespeicherten vollständigen glTF-Node-Transformationen führen zu 178/178 unterschiedlichen Welt-Geometrien. Das ist kein Alters-, Präparat- oder klinischer Validierungsnachweis.

Die Anatomie-App zeigte zuvor noch den überholten Hinweis, die übrigen 176 Dateien seien bis zur Einzelprüfung unverifiziert. Dieser Text ist jetzt durch den tatsächlichen vollständigen Auditbefund ersetzt. Der sichtbare Kinder-/Neugeborenen-Lernmodus weist die Herkunftsgrenze ausdrücklich aus; er lädt keine dieser GLBs und ändert keinen geladenen 3D-Layer. Alle 178 Einträge bleiben `not_age_verified`; Infant/Neonate bleiben `not_provided` und fail-closed.

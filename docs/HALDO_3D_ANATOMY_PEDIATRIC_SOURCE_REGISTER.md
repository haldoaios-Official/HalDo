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

## Quellbelege und Rechte

- Duke CVIT, [XCAT Anatomy Files](https://cvit.duke.edu/resource/xcat-anatomy-files/) und [Request Resource](https://redcap.duke.edu/redcap/surveys/index.php?s=4FCPCAM4RR).
- IT’IS, [THALIA 10-month-old girl](https://itis.swiss/virtual-population/virtual-population/hosted-models/thalia), [MARTIN 29-month-old boy](https://itis.swiss/virtual-population/virtual-population/hosted-models/martin), [ATHENA 3.5-year-old girl](https://itis.swiss/virtual-population/virtual-population/hosted-models/athena). Die jeweiligen Lizenzvereinbarungen sind direkt auf den Modellseiten verlinkt.
- THALIA-Publikation: [NeuroImage 2026, DOI 10.1016/j.neuroimage.2026.122189](https://pubmed.ncbi.nlm.nih.gov/42674120/). Der Artikel bezeichnet THALIA als Open-Source-Ressource; für die Integration ist dennoch die konkrete Modell-Lizenz maßgeblich, die eine Weitergabe der Modelldaten und abgeleiteter Werke untersagt.
- HDBR, [Fetal stages](https://hdbratlas.org/fetal-stages.html), [Digital downloads](https://hdbratlas.org/digital-downloads.html) und [Terms of Use](https://hdbratlas.org/terms.html).

## Verbindlicher Integrationsweg

1. **Schriftliche Rechteklärung:** Erlaubnis zur Veröffentlichung/Weitergabe, zur Bereitstellung innerhalb einer öffentlichen Web-App, zur Konvertierung (z. B. STL/SAB/CAD nach glTF/GLB), zum Browser-Rendering, für Screenshots/Video, kommerzielle Nutzung, Attribution und Umgang mit Lizenz-/Einwilligungswiderruf einholen.
2. **Keine Umgehung der Lizenz:** Ein Import über einen privaten Download, eine externe URL oder den Browser ändert ein Weitergabeverbot nicht. Keine Daten in main, GitHub Pages, CDN oder Builds kopieren, bevor die Rechte ausdrücklich vorliegen.
3. **Technische Qualitätsprüfung nach Freigabe:** Originaldatei/Hash, Einheiten, Achsen, Mesh-Anzahl, Geometrie, Segmentnamen, Altersstufe, Herkunft, Anonymisierung, Lizenz und Konvertierungsschritte protokollieren.
4. **Getrennte Profile:** Jedes Modell bleibt eine eigene Quelle mit Alter, Geschlecht, Modalität, Lizenz und Geometrie-Status. Keine Mischung verschiedener Kinder-/Erwachsenenmodelle zu einem scheinbar anatomisch einheitlichen Körper.
5. **Korrekte Darstellung:** Forschungs-/Dosimetrie-Modelle sind nicht automatisch klinische Referenzmodelle. Pädiatrische Profile erst dann als 3D-Modelle im Launcher aktivieren, wenn die konkrete Mesh-Datei geladen, fachlich geprüft und browsergetestet wurde.

## Konsequenz für den aktuellen HalDo-Stand

Die bestehenden Kinder-/Säuglings-/Neugeborenen-Einträge bleiben Lern-/Quellenstatus und sind **keine** geladenen pädiatrischen 3D-Körper. Die Recherche hat konkrete Anschlussquellen gefunden, aber noch keine Quelle mit nachgewiesenen Rechten zur öffentlichen Integration. Das pädiatrische Vollkörper-Gate bleibt offen.

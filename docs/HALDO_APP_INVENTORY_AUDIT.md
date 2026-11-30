# HalDo AI OS Pro Max – Bestandsaudit für main

**Prüfdatum:** 30.11.2026  
**Geprüfter Hauptzweig:** main  
**Geprüfter Commit:** b6a0536a79cbbc589482a207f110634eb9b09074  
**Hauptdatei:** index.html (948.526 Zeichen, 13.297 Zeilen im abgerufenen Inhalt)  
**Prüfart:** statische Quellcode-/Registry-Prüfung mit reproduzierbarem Node-Vertragstest. Kein vollständiger visueller Browser-, Mobil- oder klinischer Abnahmetest.

## 1. Verifizierter Registry-Bestand

| Kennzahl | Ergebnis | Einordnung |
|---|---:|---|
| Geplante Kapazität | 375 | Summe der Sollplätze aus 26 Kategorien, keine Zahl fertiger Apps |
| Basis-Registry in index.html | 71 | Statische featured-Ausgangsliste |
| Zusätzliche eindeutige Registry-IDs | 13 | Werden später im Hauptskript registriert |
| Erwartete eindeutige Registry-Einträge | 84 | Statischer Codepfad-Bestand nach den dokumentierten Ergänzungen |
| A–Z-Kategorien | 26 | A bis Z, in der Kategorie-Definition vorhanden |
| Kategorie-Zuordnungen | 140 | Roh-Zuordnungen aus categoryApps |
| Unterschiedliche IDs in Kategorie-Zuordnungen | 107 | Nach Entfernen wiederholter IDs |
| Wiederholte Kategorie-Platzierungen | 33 | Mehrfachzuordnungen derselben ID |
| Kategorie-IDs ohne Registry-Eintrag | 45 | Werden nicht als benannte Registry-App aufgelöst |
| Registry-Einträge ohne A–Z-Zuordnung | 22 | Sind registriert, aber keiner Kategorie im aktuellen Master-Mapping zugeordnet |

Die 13 zusätzlichen eindeutigen IDs sind: chat-pro, documents, update-center, backup-recovery, language-voice, ai-voice-core, system-diagnostics, bibliothek, inventar, mindmap, haushalt, keyboard-pro und datei-konverter.

**Wichtige Abgrenzung:** 84 Registry-Einträge sind weder 84 vollständig entwickelte Apps noch 84 fachlich abgenommene Funktionen. Der zentrale Launcher besitzt für Apps ohne eigenständigen Handler einen generischen Fallback. Ein Registry-Eintrag oder eine Startkachel ist deshalb kein Fertig-Nachweis.

## 2. App-Browser – korrigierter Befund

In index.html existieren zwei Entwicklungsstände des App-Browsers:

- Eine ältere Implementierung verwendet statische Beispielkarten (CAT_APPS) und begrenzt die Featured-Ausgabe auf 20 Einträge.
- Eine spätere Implementierung überschreibt H.AppBrowser. Diese aktive Version liest die Liste aus H.Registry.featured, bietet Suche und Kategorien und zeigt die Registry-Liste ohne die alte 20er-Begrenzung.
- Die Kategorieansicht nutzt namedForCategory() aus dem Master-Mapping.

Damit war die frühere Aussage, der aktive App-Browser zeige nur die ersten 20 Apps und ausschließlich statische Kategorien, nicht korrekt. Der ältere Code steht zwar noch in der Datei, ist aber nicht die zuletzt zugewiesene H.AppBrowser-Implementierung.

Offen bleibt die fachliche Abnahme der einzelnen Launcher: Der generische Fallback muss als „In Arbeit“ oder „Geplant“ kenntlich bleiben und darf nicht als voll funktionsfähige App erscheinen.

## 3. System Center

Der aktuelle main-Stand enthält eine App-Registry-Oberfläche und System Diagnostics. Das ist nicht dasselbe wie ein vollständiges System Center Pro mit Datei-/Modul-Explorer, Lifecycle-Status, Fehlerhistorie und Prüfstatus pro App.

PR #24 ergänzt ein eigenes js/haldo-system-center.js auf dem Branch integration/haldo-v183-system-center-20261130-r2. Der zugehörige Actions-Lauf #62 war erfolgreich. Der PR zielt jedoch auf work-v183-professional-appsuite, nicht direkt auf main; diese Basis gehört zur noch offenen v183-Arbeitskette. Der erfolgreiche Lauf ist daher kein Nachweis einer Integration in die Hauptversion.

**Nächster Schritt:** System Center auf einer aktuellen main-Basis neu aufsetzen oder sauber übertragen und gegen genau dieselbe Registry testen. Keine zweite konkurrierende Registry-/Runtime-Wahrheit einführen.

## 4. Arztbuch und 3D-Anatomie

Es gibt im Repository unterschiedliche Anatomie-Einstiege, die getrennt behandelt werden müssen:

- index.html enthält eine integrierte H.Anatomy3D-Oberfläche; der Arztbuch-Einstieg wird im Code mit diesem Viewer verbunden.
- Die eigenständige anatomie.html lädt im geprüften main-Stand weiterhin das GLB über eine externe raw.githubusercontent.com-Quelle.
- Ein eigenständiges HTML-Dokument, ein Viewer-Modul und ein lokaler Modellbestand sind nicht automatisch dieselbe startbare und validierte Funktion.
- Anatomie-GLBs dürfen nicht als Avatar-Assets umgedeutet werden. Modellquelle, Lizenz-/Rechtekette, Profilzuordnung, Kamera/Bounds, Fehlerzustand und mobile Bedienung sind getrennt zu prüfen.

PR #21 für lokale Anatomieprofile liegt auf einer gestapelten Feature-Basis und ist nicht in main. Seine eigene Beschreibung kennzeichnet Quellen-/Lizenzprüfungen und Teile der Profilanpassung als offen. Diese Arbeit darf deshalb nicht als bereits veröffentlichte lokale Anatomie-Funktion gezählt werden.

## 5. Musik- und Videostudio

PR #6 „Integrate native HalDo Music & Video Studio Pro into v166“ ist in main gemergt. Das ist die Basisintegration der nativen Studio-Module.

PR #25 „HalDo Living Music & Video Studios“ ist dagegen weiterhin Draft und nicht gemergt. Der Actions-Lauf #371 war erfolgreich. Die PR-Beschreibung hält zugleich ausdrücklich fest:
- erfolgreicher Export echter importierter Quellvideos zu WebM ist noch nicht abgenommen;
- der KI-Bildgenerierungs-Endpunkt und Provider-Adapter sind nicht implementiert;
- die Galerie ist nur sitzungsbezogen;
- die Live-Production-World-Statusanzeige ist noch eine manuelle Vorschau.

Der grüne CI-Lauf deckt die dokumentierten Tests ab, ersetzt aber nicht die noch offene Medienabnahme. PR #25 bleibt daher außerhalb von main, bis die realen Export- und Integrationsfälle geprüft sind.

## 6. Aktueller Integrationsstand

Zum geprüften Zeitpunkt sind diese drei PRs in main bestätigt:
- PR #4 – Update Center v166
- PR #6 – native Music & Video Studio Pro
- PR #11 – Welcome Experience Build-Metadaten

Der aktuelle main-Head ist b6a0536a79cbbc589482a207f110634eb9b09074. Die Branch-Metadaten weisen keine aktivierte Branch-Protection und keine verpflichtenden Statusprüfungen aus. Deshalb müssen Merge-Entscheidungen weiterhin anhand der tatsächlichen PR-Checks, Browsernachweise und Abhängigkeiten getroffen werden; ein grüner Einzelworkflow allein genügt nicht.

Der ältere PR #12 enthält Änderungen aus dem Welcome-Fix, der inzwischen durch PR #11 in main liegt. Sein gesamter Diff ist deshalb kein geeigneter Merge-Kandidat. Die aktualisierte Bestandsdokumentation wird getrennt und auf dem aktuellen main-Stand geführt.

## 7. Verbindliche nächste Arbeitsschritte

1. Registry-/Kategorie-Mapping konsistent halten: die 45 fehlenden IDs fachlich registrieren oder als geplante Plätze ausweisen; die 22 unzugeordneten Registry-Einträge korrekt einordnen.
2. Pro Registry-Eintrag einen ehrlichen Reifegrad führen: **Geplant**, **In Arbeit** oder **Benutzbar / geprüft**.
3. System Center auf der aktuellen Hauptversion integrieren und alle 26 Kategorien, 84 Registry-Einträge, Startziele und Prüfstatus aus derselben Datenquelle darstellen.
4. App-Launcher für jede als benutzbar markierte App mit eigenem Integrationstest nachweisen.
5. Arztbuch und Anatomie über einen kanonischen Startweg verbinden, Modellquellen und Rechte prüfen und die Avatar-/Anatomie-Assets strikt getrennt halten.
6. Musik-/Videostudio getrennt abnehmen: reale Quelldatei importieren, dekodieren, Vorschau, Audio, Export, Fehler- und Ressourcen-Cleanup testen.
7. Nach jeder Integration den neuen main-Commit, CI-Status und den veröffentlichten Pages-Stand separat kontrollieren.

## 8. Reproduzierbarkeit

Der Vertragstest scripts/test-app-inventory-audit.mjs prüft die Registry-Ausgangsliste, die erwarteten dynamischen Ergänzungen, die 26 Kategorie-Sollwerte, die Kategorie-Zuordnungen und die zuletzt definierte App-Browser-Version. Der Workflow .github/workflows/validate-app-inventory-audit.yml führt diesen Test bei relevanten Pull-Request-Änderungen aus.

Die Prüfzahlen sind bewusst als statischer Codebestand beschrieben. Browser-, Geräte-, Medien-, Sicherheits- und medizinische Fachabnahmen bleiben separate Freigabeschritte.

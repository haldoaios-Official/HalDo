# HalDo AI OS Pro Max – Bestandsaudit für main

Prüfdatum: 30.11.2026
Basisstand für diesen Abgleich: main 0506f67866d92952777f85032a75e779bc25b1cd
Hauptdatei: index.html
System-Center-Modul: js/haldo-system-center.js

Prüfart: statische Registry-/Quellcodeauswertung und Chromium-Smoke-Tests der Haupt-Shell für System Center und App-Browser. Keine vollständige fachliche Einzelabnahme aller Apps, kein vollständiger Mobil-/Gerätetest, keine klinische oder externe Sicherheitsprüfung.

## 1. Verifizierter Registry- und A–Z-Bestand

| Kennzahl | Ergebnis | Einordnung |
|---|---:|---|
| Geplante A–Z-Kapazität | 375 | Sollplätze über 26 Kategorien, keine Zahl fertig gebauter Apps |
| Basis-Registry in index.html | 71 | Statische featured-Ausgangsliste |
| Dynamische Zusatz-IDs aus index.html | 13 | Werden später im Hauptskript registriert |
| System-Center-Registry-ID | 1 | Wird vom Modul js/haldo-system-center.js ergänzt |
| Laufzeit-Registry nach Modulstart | **85** | 71 + 13 + 1; durch den System-Center-Chromium-Test bestätigt |
| A–Z-Kategorien | 26 | A bis Z |
| Basis-Zuordnungen aus categoryApps | 140 | Statische Master-Zuordnungen in index.html |
| Unterschiedliche IDs in der Basis-Zuordnung | 107 | Nach Entfernen wiederholter IDs |
| Wiederholte Basis-Platzierungen | 33 | Mehrfachzuordnungen derselben ID |
| Zusätzliche dynamische Kategorie-Zuordnungen | 7 | B, G, I, K, M, S und X |
| Live-Zuordnungen | **147** | Basis 140 + sechs Registry-Apps + System Center |
| Unterschiedliche Live-Kategorie-IDs | **114** | Basis 107 + sieben dynamische Einträge |
| Kategorie-IDs ohne Registry-Eintrag | 44 | Nicht als benannte Registry-App aufgelöst |
| Registry-Einträge ohne A–Z-Zuordnung | **15** | Registriert, aber im aktuellen Master-Mapping keiner A–Z-Kategorie zugeordnet |

Die sieben dynamischen Kategorie-Zuordnungen sind: bibliothek (B), inventar (I), mindmap (M), haushalt (G), keyboard-pro (K), datei-konverter (X) und system-center (S). Zusätzlich wurde die bestehende Registry-ID backup-recovery korrekt unter S zugeordnet; der alte, nicht registrierte Alias backup wurde aus diesem Mapping entfernt. Die 13 dynamischen Registry-IDs in index.html sind chat-pro, documents, update-center, backup-recovery, language-voice, ai-voice-core, system-diagnostics, bibliothek, inventar, mindmap, haushalt, keyboard-pro und datei-konverter. System Center ergänzt system-center zur Laufzeit.

**Abgrenzung:** 85 Registry-Einträge sind nicht gleichbedeutend mit 85 vollständig entwickelten oder fachlich abgenommenen Apps. Eine Kachel, ein Registry-Eintrag oder ein open()-Handler beweist nicht, dass sämtliche App-Abläufe, Speicherung, Berechtigungen, Fehlerzustände und Mobilansichten vollständig funktionieren.

## 2. App-Browser – Live-Kategoriezuordnung

Die Hauptdatei enthält ältere App-Browser-Implementierungen. Die zuletzt definierte aktive Version liest die Featured-Liste aus H.Registry.featured.

Ein inzwischen behobener Konsistenzfehler lag in der Kategorieansicht: Sie verwendete direkt namedForCategory() und umging dadurch spätere Erweiterungen von H.Master.getCategoryApps(). Dazu gehörten bibliothek, inventar, mindmap, haushalt, keyboard-pro, datei-konverter und system-center. Der App-Browser verwendet nun den Live-Master-Zugriff, wenn dieser verfügbar ist, und fällt nur bei fehlender API auf namedForCategory() zurück.

Der neue Chromium-Test scripts/test-app-browser-e2e.mjs prüft:
- exakt 26 A–Z-Kategorietabs in alphabetischer Reihenfolge;
- alle 85 Registry-Einträge als sichtbare App-Kacheln;
- Gleichheit jeder Kategorieansicht mit H.Master.getCategoryApps(key);
- keine doppelten App-IDs innerhalb einer Kategorie;
- Bedienung von App- und Kategoriebuttons mit Maus, Enter und Leertaste;
- echte, lokale Starttests für Netzwerk-Info, Rechner und Backup & Recovery (öffnet nur die Oberfläche; keine Backup-Aktion wird ausgelöst) (einschließlich Rechnung 2+2*3 = 8).

Der Test bestätigt den Browser, die Registry-Anzeige und die Übergabe an den Launcher. Er beweist nicht, dass alle 85 Apps fachlich vollständig oder backend-seitig produktionsbereit sind.

## 3. Detaillierte A–Z-App-Abdeckung

Die ergänzende Datei `docs/HALDO_APP_AZ_COVERAGE.md` ordnet die 44 kategorisierten IDs ohne Registry-Eintrag und die 15 Registry-IDs ohne A–Z-Zuordnung einzeln ein. Der neue Vertragstest `scripts/test-app-az-coverage.mjs` prüft die Bestandslisten, die 41 vorhandenen expliziten Route-/Modulpaare, den `aktien`-Routenfehler, die zwei Medien-Unterfunktionen sowie die drei nicht implementierten Registry-Platzhalter. Der Test unterscheidet Quellcode-Nachweise ausdrücklich von echten Browser-Abnahmen.

## 4. System Center Pro – in main integriert

PR #27 hat das System Center als eigenständiges Modul in die aktuelle Haupt-Shell portiert und erfolgreich integriert.

- Modul: js/haldo-system-center.js
- Einbindung: index.html lädt das Modul nach den bestehenden Musik-/Videomodulen.
- Registry: Ergänzt system-center in H.Registry.featured.
- A–Z: Erweitert H.Master.getCategoryApps('S'), ohne die Sollkapazität 375 zu verändern.
- Launcher: H.Launch öffnet die Oberfläche über die stabile App-ID.

Die fünf Bereiche sind Übersicht, Apps, A–Z, Funktion & Abhängigkeiten sowie Systemprüfung. scripts/test-system-center-main.mjs prüft den Modulstart, Registry-/Launcher-/S-Zuordnung, die fünf Bereiche, 26 Kategorien, 85 Apps, den Funktionsaudit und neun technische Diagnosepunkte.

Abnahme:
- PR #27 wurde in main gemergt.
- Der abschließende Chromium-Testlauf #46454300390 war erfolgreich (8/8 Prüfpunkte).
- Update-Center- und Welcome-Regressionstests #46454300428 und #46454300389 waren ebenfalls erfolgreich.

Die neun Systemprüfungen sind technische Verfügbarkeitsprüfungen, keine externe Sicherheitsprüfung. Die App-Funktionsprüfung unterscheidet statische Route- und Modulnachweise von echter fachlicher Abnahme.

PR #24 bleibt auf der separaten v183-Arbeitskette; nur das geprüfte System-Center-Modul wurde über PR #27 auf main portiert. PR #24 als Ganzes wurde nicht gemergt.

## 5. Arztbuch und 3D-Anatomie

index.html enthält eine integrierte H.Anatomy3D-Oberfläche und einen Arztbuch-Einstieg. Die eigenständige anatomie.html lädt im geprüften Stand ein GLB über eine externe raw.githubusercontent.com-Quelle. Ein eigenständiges HTML-Dokument, ein Viewer-Modul und ein lokaler Modellbestand sind nicht automatisch dieselbe startbare und validierte Funktion.

Anatomie-GLBs dürfen nicht als Avatar-Assets umgedeutet werden. Modellquelle, Lizenz-/Rechtekette, Profilzuordnung, Kamera/Bounds, Fehlerzustand und mobile Bedienung sind getrennt zu prüfen. PR #21 für lokale Anatomieprofile liegt auf einer gestapelten Feature-Basis; Quellen-/Lizenzprüfungen und Teile der Profilanpassung waren als offen gekennzeichnet.

## 6. Musik- und Videostudio

PR #6 „Integrate native HalDo Music & Video Studio Pro into v166“ ist in main gemergt. PR #25 „HalDo Living Music & Video Studios“ bleibt Draft und nicht gemergt. Der erfolgreiche CI-Lauf ersetzt nicht die offenen realen Medienabnahmen. Laut PR-Beschreibung sind der Export echter importierter Quellvideos zu WebM, der KI-Bildgenerierungs-Endpunkt/Provider-Adapter, persistente Galerie und automatische Live-Production-World-Statusanzeige noch nicht vollständig abgenommen bzw. implementiert.

## 7. Aktueller Integrations- und Veröffentlichungsstand

Bestätigt in main:
- PR #4 – Update Center v166
- PR #6 – native Music & Video Studio Pro
- PR #11 – Welcome Experience Build-Metadaten
- PR #26 – Registry-Audit und reproduzierbarer Vertragstest
- PR #27 – System Center Pro
- PR #28 – korrigierte Registry- und System-Center-Bestandsdokumentation
- PR #29 – Entfernung des redundanten, fehlerhaften Zusatz-Deploy-Workflows

Der Pages-Build und das Deployment für main-Commit 0506f67866d92952777f85032a75e779bc25b1cd waren erfolgreich. Der redundante eigene Deploy-Workflow wurde entfernt, weil dessen Artefakt-Metadatenabruf wiederholt fehlschlug, während der von GitHub verwaltete pages build and deployment erfolgreich veröffentlichte.

PR #12 enthält Änderungen aus dem Welcome-Fix, der inzwischen durch PR #11 in main liegt. Sein gesamter Diff ist deshalb kein geeigneter Merge-Kandidat; unabhängige noch benötigte Änderungen müssen separat übertragen werden.

## 8. Nächste Arbeitsschritte

1. Die 44 verbleibenden Kategorie-IDs ohne Registry-Eintrag einzeln fachlich prüfen und als geplant, in Arbeit oder fehlende Startverknüpfung klassifizieren.
2. Die 15 Registry-Apps ohne Kategoriezuordnung passend einordnen oder bewusst als System-/Sondermodule kennzeichnen.
3. Pro App einen ehrlichen Reifegrad im System Center führen: Geplant, In Arbeit, Modul vorhanden – Test offen oder Benutzbar / konkret geprüft.
4. App-Launcher für als benutzbar markierte Apps mit eigenen reproduzierbaren Browserabläufen nachweisen.
5. Arztbuch und Anatomie über einen kanonischen Startweg verbinden, Modellquellen und Rechte prüfen und Avatar-/Anatomie-Assets strikt getrennt halten.
6. Musik-/Videostudio getrennt abnehmen: reale Quelldatei importieren, dekodieren, Vorschau, Audio, Export, Fehler- und Ressourcen-Cleanup testen.

## 9. Reproduzierbarkeit

- scripts/test-app-inventory-audit.mjs: Registry, 26 Kategorien, 375 Sollplätze, 147 Laufzeit-Zuordnungen, 114 eindeutige Kategorie-IDs, 44 IDs ohne Registry und 15 Apps ohne Kategorie.
- scripts/test-app-az-coverage.mjs: Einzelvertrag für 44 kategorisierte IDs ohne Registry und 15 Registry-IDs ohne Kategorie; prüft Modul-/Route-Nachweise und bekannte Lücken.
- docs/HALDO_APP_AZ_COVERAGE.md: Einzelinventar und Einordnung aller 59 offenen Zuordnungsfälle.
- scripts/test-system-center-main.mjs: Chromium-Smoke-Test des System Centers.
- scripts/test-app-browser-e2e.mjs: Chromium-Test für App-Browser, A–Z-Zuordnung, Tastaturbedienung und zwei reale App-Starts.
- .github/workflows/validate-app-inventory-audit.yml: Syntax-, Inventar-, System-Center- und App-Browser-Prüfung bei relevanten Pull Requests.

Die Zahlen beschreiben den Registry-/Kategorie-Code und die nachgewiesenen Browser-Snapshots, nicht den fachlichen Fertigstellungsgrad aller Apps. Browser-, Geräte-, Medien-, Sicherheits- und medizinische Fachabnahmen bleiben getrennte Freigabeschritte.

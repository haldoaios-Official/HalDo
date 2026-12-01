# HalDo AI OS Pro Max – Bestandsaudit für main

Prüfdatum: 01.12.2026
Geprüfter Hauptzweig: main
Geprüfter Commit: 68331bd3841fd0d0dc4d87573b1b67de54085a28
index.html Blob-SHA: cc75a472a3b79078045cb878d45560f3adf285d2
System-Center-Modul: js/haldo-system-center.js – Blob-SHA 5d5deddf3301b13bb4086fd6e5f1c6aa00bae140

Prüfart: statische Quellcode-/Registry-Auswertung plus Chromium-Smoke-Test für das System Center auf der echten main-Shell. Das ist keine vollständige Einzelabnahme aller 86 Registry-Einträge, kein vollständiger Mobil-/Gerätetest und keine klinische oder externe Sicherheitsprüfung.

## 1. Verifizierter Registry- und A–Z-Bestand

| Kennzahl | Ergebnis | Einordnung |
|---|---:|---|
| Geplante A–Z-Kapazität | 375 | Summe der Sollplätze aus 26 Kategorien, keine Zahl fertig gebauter Apps |
| Basis-Registry in index.html | 72 | Statische featured-Ausgangsliste |
| Dynamische Zusatz-IDs aus index.html | 13 | Werden später im Hauptskript registriert |
| System-Center-Registry-ID | 1 | Wird vom geladenen Modul js/haldo-system-center.js zur Laufzeit ergänzt |
| Erwartete Registry nach Modulstart | **86** | 72 + 13 + 1; im Chromium-Test auf der Haupt-Shell sichtbar bestätigt |
| A–Z-Kategorien | 26 | A bis Z |
| Basis-Zuordnungen aus categoryApps | 140 | Statische Master-Zuordnungen in index.html |
| Unterschiedliche IDs in der Basis-Zuordnung | 107 | Nach Entfernen wiederholter IDs |
| Wiederholte Basis-Platzierungen | 33 | Mehrfachzuordnungen derselben ID |
| Zusätzliche v165/v166-Kategorie-Platzierungen | 6 | Bibliothek (B), Inventar (I), Mindmap (M), Haushalt (G), Keyboard Studio (K), Datei-Konverter (X) |
| Zusätzliche System-Center-Platzierung | 1 | Laufzeitergänzung in Kategorie S |
| Konfigurierte A–Z-Platzierungen nach allen Laufzeiterweiterungen | **147** | 140 Basis + 6 aus v165/v166 + 1 System Center; einschließlich Verweisen, für die kein Registry-Eintrag existiert |
| Unterschiedliche IDs im konfigurierten A–Z-Mapping | **114** | 107 Basis-IDs + 6 v165/v166 + system-center |
| Im App-Browser sichtbare Kategorie-Platzierungen | **103** | Nur Einträge mit Registry-Datensatz; doppelte IDs innerhalb einer Kategorie werden herausgefiltert |
| Unterschiedliche sichtbare Apps im A–Z-Browser | **70** | Nach Registry-Auflösung und Filterung innerhalb jeder Kategorie |
| Kategorie-IDs ohne Registry-Eintrag | 44 | Verwaiste Verweise; sie werden vom aktiven App-Browser nicht angezeigt |
| Registry-Einträge ohne A–Z-Zuordnung | 16 | Nach Berücksichtigung der Laufzeit-Erweiterungen aus v165/v166 und System Center |

Die 13 dynamischen Zusatz-IDs aus der Hauptdatei sind: chat-pro, documents, update-center, backup-recovery, language-voice, ai-voice-core, system-diagnostics, bibliothek, inventar, mindmap, haushalt, keyboard-pro und datei-konverter. Separat dazu erweitern v165 die A–Z-Zuordnung um bibliothek (B), inventar (I) und mindmap (M); v166 ergänzt haushalt (G), keyboard-pro (K) und datei-konverter (X). Diese sechs IDs sind bereits in der Registry enthalten und dürfen nicht als zusätzliche Apps doppelt gezählt werden. Das System Center ergänzt system-center (S). Damit bestehen 86 Registry-IDs und 147 konfigurierte A–Z-Verweise. Der aktive App-Browser löst diese Verweise gegen die Registry auf und entfernt doppelte IDs pro Kategorie: sichtbar bleiben 103 Kategorie-Platzierungen für 70 unterschiedliche Apps. Die 44 Verweise ohne Registry-Datensatz werden deshalb nicht angezeigt; zusätzlich haben 16 Registry-Apps noch keine A–Z-Zuordnung.

**Wichtige Abgrenzung:** 86 Registry-Einträge sind weder 86 vollständig entwickelte Apps noch 86 fachlich abgenommene Funktionen. Der Registry-Eintrag, eine Kachel oder ein vorhandener open()-Handler beweist nicht, dass sämtliche App-Abläufe, Speicherung, Berechtigungen, Fehlerzustände und Mobilansichten vollständig funktionieren.

## 2. App-Browser – korrigierter Befund

In index.html existieren mehrere Entwicklungsstände des App-Browsers:

- Eine ältere Implementierung verwendet statische Beispielkarten (CAT_APPS) und begrenzt die Featured-Ausgabe auf 20 Einträge.
- Eine spätere Implementierung überschreibt H.AppBrowser. Diese aktive Version liest die Liste aus H.Registry.featured, bietet Suche und Kategorien und rendert die vollständige gefilterte Registry-Liste.
- Die Kategorieansicht nutzt namedForCategory() aus dem A–Z-Master-Mapping.

Die ältere 20er-Implementierung bleibt im Quelltext, ist aber nicht die zuletzt zugewiesene aktive App-Browser-Version. Der Registry-Vertragstest prüft diese Reihenfolge und die Live-Registry-Quelle.

## 3. System Center Pro – jetzt in main

PR #27 hat das System Center als eigenständiges Modul in die aktuelle Haupt-Shell portiert und erfolgreich in main integriert.

- Modul: js/haldo-system-center.js
- Einbindung: index.html lädt das Modul nach den bestehenden Musik-/Videomodulen.
- Registry: Das Modul ergänzt system-center in H.Registry.featured.
- A–Z: Es erweitert H.Master.getCategoryApps('S'), ohne die geplante Gesamtkapazität von 375 zu verändern.
- Launcher: H.Launch öffnet die System-Center-Oberfläche über die stabile App-ID.
- Diagnose: Die Oberfläche liest die tatsächlich laufende Registry, die A–Z-Kategorien, den Launcher und die verfügbaren technischen Schnittstellen.

Die fünf geprüften Bereiche sind:
1. Übersicht
2. Apps
3. A–Z
4. Funktion & Abhängigkeiten
5. Systemprüfung

Der Chromium-Smoke-Test scripts/test-system-center-main.mjs läuft gegen die echte index.html auf einer lokalen Test-Shell. Er prüft den Modulstart, Registry-/Launcher-/S-Zuordnung, alle fünf Tabs, alle 26 Kategorien, die 86 sichtbaren Registry-Einträge, den Funktionsaudit und die neun technischen Diagnosepunkte.

**Abnahme:** PR #27 wurde mit Commit b505ae264ea1d6d9e79d8b2060403d30b17f66b7 gemergt. Der abschließende PR-Testlauf #46454300390 war erfolgreich; auch die Update-Center- und Welcome-Regressionstests #46454300428 und #46454300389 waren erfolgreich. Der erste Chromium-Lauf hatte einen mehrdeutigen Testselektor, nicht einen Produktfehler; der Selektor wurde präzisiert und der vollständige zweite Lauf bestand.

**Grenze:** „Modul vorhanden“ oder „Route gefunden“ bleibt ein statischer Nachweis. Das Funktionsaudit kennzeichnet ausdrücklich, dass App-Klicks und die vollständige fachliche Funktionsabnahme je App separat erfolgen müssen. Die neun Systemprüfungen sind technische Verfügbarkeitsprüfungen, keine externe Sicherheitsprüfung.

PR #24 bleibt als eigener PR auf der v183-Arbeitskette. Das System Center aus PR #27 wurde unabhängig davon direkt auf aktuellem main integriert; PR #24 als Ganzes wurde nicht in main gemergt.

## 4. Arztbuch und 3D-Anatomie

Unterschiedliche Anatomie-Einstiege müssen weiterhin getrennt betrachtet werden:

- index.html enthält eine integrierte H.Anatomy3D-Oberfläche; der Arztbuch-Einstieg wird im Code mit diesem Viewer verbunden.
- Die eigenständige anatomie.html lädt im zuvor geprüften Hauptstand das GLB über eine externe raw.githubusercontent.com-Quelle.
- Ein eigenständiges HTML-Dokument, ein Viewer-Modul und ein lokaler Modellbestand sind nicht automatisch dieselbe startbare und validierte Funktion.
- Anatomie-GLBs dürfen nicht als Avatar-Assets umgedeutet werden. Modellquelle, Lizenz-/Rechtekette, Profilzuordnung, Kamera/Bounds, Fehlerzustand und mobile Bedienung sind getrennt zu prüfen.

PR #21 für lokale Anatomieprofile liegt auf einer gestapelten Feature-Basis und ist nicht Teil dieser main-Integration. Quellen-/Lizenzprüfungen und Teile der Profilanpassung waren als offen gekennzeichnet. Die lokale Anatomie-Funktion darf deshalb nicht allein aufgrund eines vorhandenen Modells als vollständig veröffentlicht gezählt werden.

## 5. Musik- und Videostudio

PR #6 „Integrate native HalDo Music & Video Studio Pro into v166“ ist in main gemergt. Das ist die Basisintegration der nativen Studio-Module.

PR #25 „HalDo Living Music & Video Studios“ ist weiterhin Draft und nicht gemergt. Sein erfolgreicher CI-Lauf ersetzt nicht die offenen realen Medienabnahmen. Die PR-Beschreibung hält unter anderem fest:
- erfolgreicher Export echter importierter Quellvideos zu WebM ist noch nicht abgenommen;
- der KI-Bildgenerierungs-Endpunkt und Provider-Adapter sind nicht implementiert;
- die Galerie ist nur sitzungsbezogen;
- die Live-Production-World-Statusanzeige ist noch eine manuelle Vorschau.

PR #25 bleibt daher außerhalb von main, bis die realen Import-/Export- und Integrationsfälle geprüft sind.

## 6. Aktueller Integrations- und Veröffentlichungsstand

Zum geprüften Zeitpunkt sind mindestens diese PRs in main bestätigt:
- PR #4 – Update Center v166
- PR #6 – native Music & Video Studio Pro
- PR #11 – Welcome Experience Build-Metadaten
- PR #26 – aktualisiertes Registry-/Projekt-Audit plus reproduzierbarer Vertragstest
- PR #27 – System Center Pro auf der aktuellen Haupt-Shell

Aktueller main-Head: 68331bd3841fd0d0dc4d87573b1b67de54085a28.

**GitHub Pages:** Nach PR #27 waren sowohl der eigene Deploy-Workflow #46454468838 als auch der verwaltete Pages-Build-/Deployment-Lauf #46454467232 erfolgreich. Das Deployment dieses main-Commits ist damit bestätigt. Ein früherer eigener Deploy-Lauf direkt nach PR #26 hatte einen Artefakt-Metadatenfehler, während der verwaltete Pages-Lauf erfolgreich war; der anschließende PR #27-Deploy lief vollständig erfolgreich durch.

PR #12 enthält Änderungen aus dem Welcome-Fix, der inzwischen durch PR #11 in main liegt. Sein gesamter Diff ist deshalb kein geeigneter Merge-Kandidat; nur unabhängige noch benötigte Änderungen dürfen separat übertragen werden.

## 7. Verbindliche nächste Arbeitsschritte

1. Die 44 Kategorie-IDs ohne Registry-Eintrag einzeln fachlich prüfen: existiert ein Modul, ist es nur geplant oder fehlt eine Start-/Registrierungsverknüpfung?
2. Die 16 registrierten Apps ohne A–Z-Zuordnung den passenden Kategorien zuordnen oder bewusst als System-/Sondermodule kennzeichnen.
3. Das System Center als zentrale Inventaransicht nutzen und pro App den Status Geplant, In Arbeit, Modul vorhanden – Test offen oder Benutzbar / konkret geprüft ausweisen.
4. App-Launcher für als benutzbar markierte Apps mit eigenen reproduzierbaren Browserabläufen nachweisen.
5. Arztbuch und Anatomie über einen kanonischen Startweg verbinden, Modellquellen und Rechte prüfen und Avatar-/Anatomie-Assets strikt getrennt halten.
6. Musik-/Videostudio getrennt abnehmen: reale Quelldatei importieren, dekodieren, Vorschau, Audio, Export, Fehler- und Ressourcen-Cleanup testen.
7. Nach jeder Integration den neuen main-Commit, CI-Status und den veröffentlichten Pages-Stand separat kontrollieren.

## 8. Reproduzierbarkeit

Die Prüfungen liegen in:
- scripts/test-app-inventory-audit.mjs – Registry-, A–Z- und aktive App-Browser-Vertragsprüfung einschließlich der System-Center-Erweiterung.
- scripts/test-system-center-main.mjs – Chromium-Smoke-Test des System Centers auf der aktuellen main-Shell.
- .github/workflows/validate-app-inventory-audit.yml – Syntax-, Inventar- und Browserprüfung bei Pull Requests mit betroffenen Dateien.

Die Zählwerte beschreiben Registry-/Kategorie-Code und den nachgewiesenen Browser-Snapshot, nicht den fachlichen Fertigstellungsgrad aller Apps. Browser-, Geräte-, Medien-, Sicherheits- und medizinische Fachabnahmen bleiben getrennte Freigabeschritte.

# HalDo AI OS Pro Max – Verbindliche App-Fertigstellungs- und Qualitätsfreigabe

Prüfstand: 02.12.2026  
Aktueller `main`-Stand: `928f6a4f772e01adee8e298010fcefcdfb47b426` (PR #40 gemergt).  
Arztbuch-Funktionstestcode: `79113387464e50d307821526e0b9ed2f952c9d2d`; letzter PR-Prüfstand vor dem Merge: `ab90cf924eae06aa0113637ff90fee3761f9be2c`.  
Alle fünf PR-Validierungsworkflows erfolgreich: [Arztbuch #46730876586](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876586), [Update Center #46730876444](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876444), [Welcome #46730876433](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876433), [System Center/A–Z/Anatomie #46730876665](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876665), [Media Studios #46730876691](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876691).  
GitHub-Pages-Build und Deployment für `main`: erfolgreich, [Actions #46733493715](https://github.com/haldoaios-Official/HalDo/actions/runs/46733493715).  
Evidenzdatei: `app-acceptance-evidence.json`

## 1. Grundsatz: Sichtbar ist nicht fertig

Eine App darf erst als **vollständig freigegeben** oder **fertig** bezeichnet werden, wenn die App-spezifischen Anforderungen und alle verpflichtenden Freigabekriterien belegt sind.

Diese Dinge reichen ausdrücklich nicht:
- Name, Icon, Kachel, Registry-Eintrag oder A–Z-Platzhalter
- vorhandene HTML-/JS-Datei oder ein GLB-/Bild-Asset
- ein \`open()\`-Handler, Launcher-Zweig oder erfolgreicher Syntaxcheck
- ein allgemeiner System-Smoke-Test, der nicht die Kernabläufe dieser App prüft

Ein erfolgreicher Test gilt nur für die Fälle, die er tatsächlich ausführt.

## 2. Verbindliche Freigabekriterien pro App

| Gate | Erforderlicher Nachweis |
|---|---|
| Registry | stabile ID, korrekter Name, Kategorie und keine unbeabsichtigten Duplikate |
| Launcher | echter Startweg aus dem HalDo-Hauptsystem, frischer Start und verständlicher Fehler bei fehlendem Modul |
| Kernabläufe | app-spezifische Hauptaufgaben mit gültigen und ungültigen Eingaben |
| Datenlebenszyklus | Speichern, erneutes Öffnen, Export/Import oder ausdrücklich begründete Nichtanwendbarkeit |
| Fehlerbehandlung | Abbruch, Offline-/Berechtigungs-/Dateifehler, Wiederherstellung und Ressourcen-Cleanup |
| Sicherheit & Datenschutz | Eingabevalidierung, Berechtigungen, sensible Daten, keine eingebauten Geheimnisse |
| Responsive & Barrierefreiheit | Desktop und Mobil, Tastatur, Fokus, Kontrast, Touch-Ziele und reduzierte Bewegung |
| Gemeinsame Steuerung | Gemeinsame HalDo.Control-Schnittstelle für Fokus, Navigation, Auswahl, Abbruch und Texteingabe; unterstützte Blick-/Blinzel-/Gesicht-/Kopf-/Hand-/Sprachmodi mit Einwilligung, Fallback und app-spezifischen Aktionen |
| Dokumentation | Voraussetzungen, Bedienung, Grenzen, Hilfetexte und Fehlerhinweise |
| Release-CI | reproduzierbare Tests auf dem geprüften Commit erfolgreich |

Nicht anwendbare Kriterien müssen ausdrücklich begründet werden. Ein leeres Feld oder ein fehlender Test gilt als **offen**, nicht als bestanden.

## 3. Statusmodell

| Status | Bedeutung |
|---|---|
| **Nicht nachgewiesen** | Kein App-spezifischer Testbeleg vorhanden |
| **Teilweise browsergetestet** | Ein klar begrenzter Testumfang ist bestanden; weitere Freigabekriterien sind offen |
| **Vollständig freigegeben** | Alle verpflichtenden Kriterien sind nachgewiesen; alle referenzierten Tests sind erfolgreich |

Der technische Befund „Modul vorhanden“ bleibt separat. Er darf den Funktionsstatus nicht hochstufen. Die zentrale Übersicht wird im **System Center → Qualitätsfreigabe** angezeigt.

## 4. Aktueller, bewusst konservativer Bestand

Die Evidenzdatei wird mit dem Live-Registry-Bestand abgeglichen. Der geprüfte Snapshot enthält:

| Kennzahl | Ergebnis |
|---|---:|
| Registrierte Apps | 86 |
| Vollständig freigegeben | 0 |
| Teilweise browsergetestet | 3 |
| Individuelle Funktionsabnahme offen | 83 |
| Konfigurierte A–Z-Primärzuordnungen | 130 (130 unterschiedliche IDs) |
| Davon im App-Browser sichtbar | 86 Platzierungen (86 unterschiedliche Apps) |
| Kategorie-IDs ohne Registry-Eintrag | 44 (werden deshalb nicht angezeigt) |
| Registry-Apps ohne A–Z-Zuordnung | 0 |

Die drei Teilnachweise betreffen die in `main` integrierten Module. Die Arztbuch-Funktionsprüfung wurde zunächst auf `79113387464e50d307821526e0b9ed2f952c9d2d` ausgeführt und auf dem letzten PR-Stand `ab90cf924eae06aa0113637ff90fee3761f9be2c` erneut erfolgreich geprüft:
- **System Center:** 8/8 Browser-Smoke-Prüfschritte für Modulstart, sechs Bereiche einschließlich Qualitätsfreigabe, Registry/A–Z, Funktionsaudit und technische Diagnose. [Aktueller Actions-Lauf #46730876665](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876665)
- **3D-Anatomie:** 3/3 Launcher-/GLB-/WebGL-Smoke-Prüfschritte. [Aktueller Actions-Lauf #46730876665](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876665)
- **Arztbuch:** 7/7 Vault-Gruppen, 4/4 Sicherheits-/Edge-Case-Prüfungen, 5/5 Legacy-V1-Migrationsprüfungen und 6/6 Patienten-/Fallprüfungen mit synthetischen Testdaten. [Aktueller Actions-Lauf #46730876586](https://github.com/haldoaios-Official/HalDo/actions/runs/46730876586)

Der System-Center-Browserlauf prüft zusätzlich die Darstellung der Qualitätsfreigabe und ihre Suche/Filter. Diese systemweiten Anzeigen machen keine der 86 Apps automatisch zu einer fachlich abgenommenen App.

Diese drei Teilnachweise sind keine vollständige Freigabe. Bei allen drei Apps bleiben die zehn vollständigen Release-Gates offen. Die Arztbuch-Prüfung belegt einen lokalen AES-GCM-Browser-Tresor mit synthetischen Testdaten, keine produktionsfähige Mehrbenutzer-Patientenakte und keine Freigabe für echte Patientendaten.

Die 130/130 Zahlen beschreiben die eindeutigen konfigurierten Primärzuordnungen einschließlich 44 A–Z-Planplätzen ohne Registry-Eintrag. Der aktive App-Browser filtert diese 44 Verweise heraus und zeigt 86 Platzierungen für 86 registrierte Apps. Alle 86 Registry-Apps besitzen im veröffentlichten `main`-Stand `928f6a4f772e01adee8e298010fcefcdfb47b426` genau eine A–Z-Primärzuordnung; unzugeordnete Registry-Apps: 0.

Die Arztbuch-Teilnachweise umfassen die bestehenden Gesundheitsjournal- und Sicherheitsabläufe sowie die erste Patienten-/Fallverwaltung. Nicht abgenommen sind weiterhin Vertrags-/Einwilligungsverwaltung, Überweisungen/Arztbriefe, Mehrbenutzer-/Rollenbetrieb, Praxis- oder Krankenkassenanbindung, medizinische Fachinhalte und eine rechtliche/organisatorische Freigabe für echte Patientendaten.

## 5. Technische Durchsetzung

- \`app-acceptance-evidence.json\` enthält nur konkrete, referenzierbare Testnachweise.
- \`scripts/test-app-acceptance-gate.mjs\` vergleicht Evidenz, Live-Registry, Kategorien, Testdateien und CI-Workflows.
- Eine App mit \`maturity: "accepted"\` wird vom Prüfsystem zurückgewiesen, wenn ein Pflicht-Gate fehlt, nicht bestanden oder ohne Begründung als nicht anwendbar markiert ist.
- Apps ohne explizite Evidenz werden automatisch als „Nicht nachgewiesen“ geführt.
- Der System-Center-Browser-Test prüft die Anzeige aller 86 Apps und die korrekte Trennung zwischen Teilnachweis und offener Abnahme.
- Die Qualitätsfreigabe verändert keine App-Daten und startet keine App automatisch.

## 6. Arbeitsreihenfolge für die offenen Apps

1. **Registry- und Startpfad klären:** 44 Kategorie-IDs einzeln gegen Registry, Moduldateien und Launcher prüfen.
2. **Registry-Zuordnung schützen:** Aktuell besitzen alle 86 Registry-Apps genau eine A–Z-Primärzuordnung; Regressionstest und System Center müssen weiterhin 0 unzugeordnete Apps ausweisen.
3. **App-Module einzeln prüfen:** aktive Implementierung finden; alte/standalone Dateien nicht mit dem tatsächlich gestarteten Modul verwechseln.
4. **App-spezifische Abnahmetests ergänzen:** reale Nutzerabläufe, Speicherung, Fehler- und Wiederherstellungsfälle.
5. **Mobil-/Barrierefreiheit und Datenschutz prüfen.**
6. **Evidenz aktualisieren und CI erneut ausführen.**
7. Erst nach bestandenen Kriterien Status „Vollständig freigegeben“ erteilen.

## 7. Schutzregeln

Bestehende App-IDs, Datenformate, Funktionen und Launcher bleiben erhalten. Änderungen erfolgen in kleinen, separat prüfbaren Schritten. Die Qualitätsfreigabe ist ein zusätzlicher Kontrollpunkt und kein Ersatz für die Apps selbst. Medizinische, finanzielle und sicherheitskritische Inhalte benötigen zusätzlich eine fachliche Prüfung; technische Tests allein ersetzen sie nicht.


## 8. Aktualisierung 03.12.2026 — Jarvis bleibt bewusst unverified

Der Live-Bestand umfasst nach der Jarvis-Registrierung **87 Platzierungen (87 unterschiedliche Apps)**. Die 26 A–Z-Kategorien enthalten 131 eindeutige konfigurierte Zuordnungen; 44 weitere Verweise sind weiterhin reine Planplätze. Alle 87 tatsächlichen Registry-Apps besitzen eine primäre Kategorie.

Jarvis besitzt einen eigenen Startweg und einen begrenzten Browser-Test für lokale Befehle, App-Start, Skill-Risikostufen und Voice-Hub-Anbindung. Das ist ein technischer Teilnachweis und **keine vollständige App-Abnahme**. Jarvis wird deshalb nicht in `app-acceptance-evidence.json` als partial oder accepted eingetragen. Das System Center zeigt Jarvis bis zu einer eigenen vollständigen Evidenz als „Nicht nachgewiesen“.

Statussnapshot: 0 vollständig freigegeben, 3 teilweise browsergetestet, 84 ohne individuelle Funktionsabnahme. Alle zehn Freigabegates bleiben für Jarvis offen, bis sie einzeln belegt sind. A–Z-Sichtbarkeit, App-Name, Skill-Katalog oder ein erfolgreicher Smoke-Test ersetzen diese Nachweise nicht.


### Verbindliche Ergänzung 03.12.2026 — Gemeinsame Steuerung für alle Apps

Jede Registry-App muss den versionierten gemeinsamen Steuerungsvertrag aus `docs/HALDO-OS-INPUT-AND-APP-INTEGRATION-SPEC.md` integrieren: mindestens Fokus, Navigation, Auswahl, Abbruch und Texteingabe. Verfügbare Blick-, absichtliche Blinzel-, Gesichts-, Kopf-, Hand- und Sprachmodi werden über dieselbe Berechtigungs-/Einwilligungsschicht eingebunden; jede App erklärt unterstützte Aktionen und behält Tastatur/Maus/Touch als Fallback. Für 3D-/Medienansichten sind passende app-spezifische Zoom-, Dreh- und Pan-Aktionen nachzuweisen. Das Gate verlangt echte Geräte-/Browserprüfungen, keine bloße API-Registrierung oder animierte Demo.

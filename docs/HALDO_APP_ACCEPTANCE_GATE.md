# HalDo AI OS Pro Max – Verbindliche App-Fertigstellungs- und Qualitätsfreigabe

Prüfstand: 04.12.2026  
Aktueller `main`-Basisstand: `810d7cbd0564f88d041527dc31fb992eefc39a8c` (PR #69 gemergt; die Fitness-Migration wird auf einem aktuellen Draft-Branch geprüft).  
Letzter vollständiger fachübergreifender Prüflauf: PR #69 Head `64b3b446b92b8aa7b0ce0607fd055a3aa1a5e150`; alle sechs PR-Workflows waren erfolgreich.  
PR #66: [Arztbuch #47217673556](https://github.com/haldoaios-Official/HalDo/actions/runs/47217673556), [Update Center #47217673591](https://github.com/haldoaios-Official/HalDo/actions/runs/47217673591), [Welcome #47217673568](https://github.com/haldoaios-Official/HalDo/actions/runs/47217673568), [System Center/A–Z/Anatomie #47217673520](https://github.com/haldoaios-Official/HalDo/actions/runs/47217673520), [Storage #47217673524](https://github.com/haldoaios-Official/HalDo/actions/runs/47217673524), [Media Studios #47217673562](https://github.com/haldoaios-Official/HalDo/actions/runs/47217673562). PR #68: [Storage #47228850833](https://github.com/haldoaios-Official/HalDo/actions/runs/47228850833) und [Media Studios #47228850846](https://github.com/haldoaios-Official/HalDo/actions/runs/47228850846). PR #69: [A–Z/System Center/Anatomie/Jarvis #47234987982](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987982), [Arztbuch #47234987813](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987813), [Update Center #47234987782](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987782), [Welcome #47234987981](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987981), [Storage #47234987789](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987789) und [Media Studios #47234987822](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987822).  
GitHub-Pages-Build und Deploy für den aktuellen Merge-Commit `810d7cbd0564f88d041527dc31fb992eefc39a8c` sind erfolgreich abgeschlossen ([Actions #47238314679](https://github.com/haldoaios-Official/HalDo/actions/runs/47238314679)). Dieser Lauf enthält noch nicht die Fitness-Änderungen aus PR #72.  
Evidenzdatei: `app-acceptance-evidence.json`

PR #69 ist in `main` integriert. Der zugehörige Browserlauf weist Safe Math 7/7, System Center 10/10, 3D-Anatomie 3/3 und Jarvis 9/9 nach. Dies sind begrenzte technische Tests; sie ändern den konservativen Abnahmestatus nicht automatisch.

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
| Registrierte Apps | 87 |
| Vollständig freigegeben | 0 |
| Teilweise browsergetestet | 3 |
| Individuelle Funktionsabnahme offen | 84 |
| Konfigurierte A–Z-Primärzuordnungen | 130 (130 unterschiedliche IDs) |
| Davon im App-Browser sichtbar | 87 Platzierungen (87 unterschiedliche Apps) |
| Kategorie-IDs ohne Registry-Eintrag | 43 (werden deshalb nicht angezeigt) |
| Registry-Apps ohne A–Z-Zuordnung | 0 |

Die drei Teilnachweise betreffen die in `main` integrierten Module. Alle drei wurden im PR-#69-Lauf auf dem Head `64b3b446b92b8aa7b0ce0607fd055a3aa1a5e150` erneut geprüft:
- **System Center:** 10/10 Browser-Smoke-Prüfschritte für Modulstart, sechs Bereiche einschließlich Qualitätsfreigabe, Registry/A–Z, Funktionsaudit und technische Diagnose. [Aktueller Actions-Lauf #47234987982](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987982)
- **3D-Anatomie:** 3/3 Launcher-/GLB-/WebGL-Smoke-Prüfschritte. [Aktueller Actions-Lauf #47234987982](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987982)
- **Arztbuch:** 7/7 Vault-Gruppen, 4/4 Sicherheits-/Edge-Case-Prüfungen, 5/5 Legacy-V1-Migrationsprüfungen und 6/6 Patienten-/Fallprüfungen mit synthetischen Testdaten. [Aktueller Actions-Lauf #47234987813](https://github.com/haldoaios-Official/HalDo/actions/runs/47234987813)

Der System-Center-Browserlauf prüft zusätzlich die Darstellung der Qualitätsfreigabe und ihre Suche/Filter. Diese systemweiten Anzeigen machen keine der 87 Apps automatisch zu einer fachlich abgenommenen App.

Diese drei Teilnachweise sind keine vollständige Freigabe. Bei allen drei Apps bleiben die neun vollständigen Release-Gates offen. Die Arztbuch-Prüfung belegt einen lokalen AES-GCM-Browser-Tresor mit synthetischen Testdaten, keine produktionsfähige Mehrbenutzer-Patientenakte und keine Freigabe für echte Patientendaten.

Die 130/130 Zahlen beschreiben die eindeutigen konfigurierten Primärzuordnungen einschließlich 43 A–Z-Planplätzen ohne Registry-Eintrag. Der aktive App-Browser filtert diese 43 Verweise heraus und zeigt 87 Platzierungen für 87 registrierte Apps. Alle 87 Registry-Apps besitzen im `main`-Basisstand `810d7cbd0564f88d041527dc31fb992eefc39a8c` genau eine A–Z-Primärzuordnung; unzugeordnete Registry-Apps: 0.

Die Arztbuch-Teilnachweise umfassen die bestehenden Gesundheitsjournal- und Sicherheitsabläufe sowie die erste Patienten-/Fallverwaltung. Nicht abgenommen sind weiterhin Vertrags-/Einwilligungsverwaltung, Überweisungen/Arztbriefe, Mehrbenutzer-/Rollenbetrieb, Praxis- oder Krankenkassenanbindung, medizinische Fachinhalte und eine rechtliche/organisatorische Freigabe für echte Patientendaten.

## 5. Technische Durchsetzung

- \`app-acceptance-evidence.json\` enthält nur konkrete, referenzierbare Testnachweise.
- \`scripts/test-app-acceptance-gate.mjs\` vergleicht Evidenz, Live-Registry, Kategorien, Testdateien und CI-Workflows.
- Eine App mit \`maturity: "accepted"\` wird vom Prüfsystem zurückgewiesen, wenn ein Pflicht-Gate fehlt, nicht bestanden oder ohne Begründung als nicht anwendbar markiert ist.
- Apps ohne explizite Evidenz werden automatisch als „Nicht nachgewiesen“ geführt.
- Der System-Center-Browser-Test prüft die Anzeige aller 87 Apps und die korrekte Trennung zwischen Teilnachweis und offener Abnahme.
- Die Qualitätsfreigabe verändert keine App-Daten und startet keine App automatisch.

## 6. Arbeitsreihenfolge für die offenen Apps

1. **Registry- und Startpfad klären:** 43 Kategorie-IDs einzeln gegen Registry, Moduldateien und Launcher prüfen.
2. **Registry-Zuordnung schützen:** Aktuell besitzen alle 87 Registry-Apps genau eine A–Z-Primärzuordnung; Regressionstest und System Center müssen weiterhin 0 unzugeordnete Apps ausweisen.
3. **App-Module einzeln prüfen:** aktive Implementierung finden; alte/standalone Dateien nicht mit dem tatsächlich gestarteten Modul verwechseln.
4. **App-spezifische Abnahmetests ergänzen:** reale Nutzerabläufe, Speicherung, Fehler- und Wiederherstellungsfälle.
5. **Mobil-/Barrierefreiheit und Datenschutz prüfen.**
6. **Evidenz aktualisieren und CI erneut ausführen.**
7. Erst nach bestandenen Kriterien Status „Vollständig freigegeben“ erteilen.

## 7. Schutzregeln

Bestehende App-IDs, Datenformate, Funktionen und Launcher bleiben erhalten. Änderungen erfolgen in kleinen, separat prüfbaren Schritten. Die Qualitätsfreigabe ist ein zusätzlicher Kontrollpunkt und kein Ersatz für die Apps selbst. Medizinische, finanzielle und sicherheitskritische Inhalte benötigen zusätzlich eine fachliche Prüfung; technische Tests allein ersetzen sie nicht.


## 8. Aktualisierung 03.12.2026 — Jarvis bleibt bewusst unverified

Der Live-Bestand umfasst nach der Jarvis-Registrierung **87 Platzierungen (87 unterschiedliche Apps)**. Die 26 A–Z-Kategorien enthalten 130 eindeutige konfigurierte Zuordnungen; 43 weitere Verweise sind weiterhin reine Planplätze. Alle 87 tatsächlichen Registry-Apps besitzen eine primäre Kategorie.

Jarvis besitzt einen eigenen Startweg und einen begrenzten Browser-Test für lokale Befehle, App-Start, Skill-Risikostufen und Voice-Hub-Anbindung. Das ist ein technischer Teilnachweis und **keine vollständige App-Abnahme**. Jarvis wird deshalb nicht in `app-acceptance-evidence.json` als partial oder accepted eingetragen. Das System Center zeigt Jarvis bis zu einer eigenen vollständigen Evidenz als „Nicht nachgewiesen“.

Statussnapshot: 0 vollständig freigegeben, 3 teilweise browsergetestet, 84 ohne individuelle Funktionsabnahme. Alle neun Freigabegates bleiben für Jarvis offen, bis sie einzeln belegt sind. A–Z-Sichtbarkeit, App-Name, Skill-Katalog oder ein erfolgreicher Smoke-Test ersetzen diese Nachweise nicht.

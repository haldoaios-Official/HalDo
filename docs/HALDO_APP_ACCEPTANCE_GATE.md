# HalDo AI OS Pro Max – Verbindliche App-Fertigstellungs- und Qualitätsfreigabe

Prüfstand: 01.12.2026  
Basis: `main` · `68331bd3841fd0d0dc4d87573b1b67de54085a28`  
Geprüfter PR-40-Arbeitsstand: `79113387464e50d307821526e0b9ed2f952c9d2d`  
Letzter erfolgreicher Registry-/System-Center-/Anatomie-Browserlauf: [GitHub Actions #46729312848](https://github.com/haldoaios-Official/HalDo/actions/runs/46729312848)  
Evidenzdatei: \`app-acceptance-evidence.json\`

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
| Registrierte Apps | 86 |
| Vollständig freigegeben | 0 |
| Teilweise browsergetestet | 3 |
| Individuelle Funktionsabnahme offen | 83 |
| Konfigurierte A–Z-Primärzuordnungen | 130 (130 unterschiedliche IDs) |
| Davon im App-Browser sichtbar | 86 Platzierungen (86 unterschiedliche Apps) |
| Kategorie-IDs ohne Registry-Eintrag | 44 (werden deshalb nicht angezeigt) |
| Registry-Apps ohne A–Z-Zuordnung | 0 |

Die drei Teilnachweise gelten ausschließlich für den geprüften PR-40-Codecommit `79113387464e50d307821526e0b9ed2f952c9d2d`:
- **System Center:** 8/8 Browser-Smoke-Prüfschritte für Modulstart, sechs Bereiche einschließlich Qualitätsfreigabe, Registry/A–Z, Funktionsaudit und technische Diagnose. [Actions-Lauf #46729312848](https://github.com/haldoaios-Official/HalDo/actions/runs/46729312848)
- **3D-Anatomie:** 3/3 Launcher-/GLB-/WebGL-Smoke-Prüfschritte. [Actions-Lauf #46729312848](https://github.com/haldoaios-Official/HalDo/actions/runs/46729312848)
- **Arztbuch:** 7/7 Vault-Gruppen, 4/4 Sicherheits-/Edge-Case-Prüfungen, 5/5 Legacy-V1-Migrationsprüfungen und 6/6 Patienten-/Fallprüfungen mit synthetischen Testdaten. [Actions-Lauf #46729313076](https://github.com/haldoaios-Official/HalDo/actions/runs/46729313076)

Der System-Center-Browserlauf prüft zusätzlich die Darstellung der Qualitätsfreigabe und ihre Suche/Filter. Diese systemweiten Anzeigen machen keine der 86 Apps automatisch zu einer fachlich abgenommenen App.

Diese drei Teilnachweise sind keine vollständige Freigabe. Bei allen drei Apps bleiben die neun vollständigen Release-Gates offen. Die Arztbuch-Prüfung belegt einen lokalen AES-GCM-Browser-Tresor mit synthetischen Testdaten, keine produktionsfähige Mehrbenutzer-Patientenakte und keine Freigabe für echte Patientendaten.

Die 130/130 Zahlen beschreiben die eindeutigen konfigurierten Primärzuordnungen einschließlich 44 A–Z-Planplätzen ohne Registry-Eintrag. Der aktive App-Browser filtert diese 44 Verweise heraus und zeigt 86 Platzierungen für 86 registrierte Apps. Alle 86 Registry-Apps besitzen im geprüften PR-40-Stand genau eine A–Z-Primärzuordnung; unzugeordnete Registry-Apps: 0.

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

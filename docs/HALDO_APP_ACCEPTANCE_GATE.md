# HalDo AI OS Pro Max – Verbindliche App-Fertigstellungs- und Qualitätsfreigabe

Prüfstand: 01.12.2026  
Basis: \`main\` · \`68331bd3841fd0d0dc4d87573b1b67de54085a28\`  
Letzter erfolgreicher vollständiger Abnahme-/Browserlauf: [GitHub Actions #46562995688](https://github.com/haldoaios-Official/HalDo/actions/runs/46562995688)  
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
| Teilweise browsergetestet | 2 |
| Individuelle Funktionsabnahme offen | 84 |
| Konfigurierte A–Z-Verweise | 147 (114 unterschiedliche IDs) |
| Davon im App-Browser sichtbar | 103 Platzierungen (70 unterschiedliche Apps) |
| Kategorie-IDs ohne Registry-Eintrag | 44 (werden deshalb nicht angezeigt) |
| Registry-Apps ohne A–Z-Zuordnung | 16 |

Die beiden Teilnachweise gelten ausschließlich für:
- **System Center:** 8/8 vorhandene Browser-Smoke-Prüfschritte im letzten erfolgreichen Lauf.
- **3D-Anatomie:** 3/3 vorhandene Launcher-/GLB-/WebGL-Smoke-Prüfschritte im letzten erfolgreichen Lauf.

Diese Zahlen sind keine Aussage, dass die beiden Apps vollständig freigegeben wären. Bei beiden bleiben die vollständigen Release-Gates offen. Insbesondere werden die von System Center angezeigten Apps nicht dadurch als getestet gezählt, dass sie in der Liste erscheinen.

Die 147/114 Zahlen beschreiben die konfigurierten A–Z-Verweise einschließlich Einträgen ohne Registry-Datensatz. Der aktive App-Browser filtert solche Verweise heraus und zeigt 103 Platzierungen für 70 unterschiedliche registrierte Apps. Die 44 Kategorie-IDs ohne Registry-Eintrag sind deshalb nicht sichtbar. Zusätzlich haben 16 Registry-Apps noch keine A–Z-Zuordnung und benötigen eine passende Kategorie oder eine dokumentierte Einstufung als System-/Sondermodul.

## 5. Technische Durchsetzung

- \`app-acceptance-evidence.json\` enthält nur konkrete, referenzierbare Testnachweise.
- \`scripts/test-app-acceptance-gate.mjs\` vergleicht Evidenz, Live-Registry, Kategorien, Testdateien und CI-Workflows.
- Eine App mit \`maturity: "accepted"\` wird vom Prüfsystem zurückgewiesen, wenn ein Pflicht-Gate fehlt, nicht bestanden oder ohne Begründung als nicht anwendbar markiert ist.
- Apps ohne explizite Evidenz werden automatisch als „Nicht nachgewiesen“ geführt.
- Der System-Center-Browser-Test prüft die Anzeige aller 86 Apps und die korrekte Trennung zwischen Teilnachweis und offener Abnahme.
- Die Qualitätsfreigabe verändert keine App-Daten und startet keine App automatisch.

## 6. Arbeitsreihenfolge für die offenen Apps

1. **Registry- und Startpfad klären:** 44 Kategorie-IDs einzeln gegen Registry, Moduldateien und Launcher prüfen.
2. **Fehlende Kategorien klären:** 16 Registry-Apps zuordnen oder als System-/Sondermodule dokumentieren.
3. **App-Module einzeln prüfen:** aktive Implementierung finden; alte/standalone Dateien nicht mit dem tatsächlich gestarteten Modul verwechseln.
4. **App-spezifische Abnahmetests ergänzen:** reale Nutzerabläufe, Speicherung, Fehler- und Wiederherstellungsfälle.
5. **Mobil-/Barrierefreiheit und Datenschutz prüfen.**
6. **Evidenz aktualisieren und CI erneut ausführen.**
7. Erst nach bestandenen Kriterien Status „Vollständig freigegeben“ erteilen.

## 7. Schutzregeln

Bestehende App-IDs, Datenformate, Funktionen und Launcher bleiben erhalten. Änderungen erfolgen in kleinen, separat prüfbaren Schritten. Die Qualitätsfreigabe ist ein zusätzlicher Kontrollpunkt und kein Ersatz für die Apps selbst. Medizinische, finanzielle und sicherheitskritische Inhalte benötigen zusätzlich eine fachliche Prüfung; technische Tests allein ersetzen sie nicht.

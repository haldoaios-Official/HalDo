# HalDo AI OS Pro Max Professional – System Center Pro

**Stand:** 29.11.2026  
**Modul:** `js/haldo-system-center.js`  
**Hauptintegration:** `index.html`

## Ziel

System Center Pro ist die Kommandozentrale des aktuell laufenden HalDo-Hauptsystems. Es liest die echte `HalDo.Registry`, die A–Z-Zuordnungen aus `HalDo.Master.getCategoryApps()` und die vorhandenen Modul-Startpunkte aus dem Laufzeitobjekt `HalDo`.

## Warum ein eigener Adapter?

Die vorhandenen älteren Dateien `system-center.js`, `apps.js`, `registry.js` und `app-manager.js` stammen aus einer separaten Registry-/Runtime-Architektur. Das ältere `system-center.js` beendet sich, wenn `HalDo.Runtime` fehlt, und erwartet `HalDo.Apps.list()`. Der aktive Hauptbildschirm verwendet dagegen `HalDo.Registry`, `HalDo.Master`, `HalDo.Launch` und `HalDo.Win`. Die Altmodule werden deshalb nicht ungeprüft zusätzlich geladen.

## Bereiche in System Center Pro

- **Übersicht:** benannte Registry-Apps, geplante A–Z-Plätze, vorhandene Spezialmodule und generische Basis-Apps.
- **Apps:** Suchfeld, Kategorie- und Statusfilter, direkter Start über den vorhandenen HalDo-Launcher.
- **A–Z:** tatsächliche Registry-Zuordnungen pro Kategorie; noch nicht benannte Plätze bleiben ausdrücklich Planungsplätze.
- **Systemprüfung:** Verfügbarkeit des Kernsystems, Fenster-Managers, Registry, A–Z-Masterplans, Arztbuchs, Anatomie-Bridge, Visual Experience, localStorage und WebGL-Schnittstelle.

## Statusdefinitionen

- **Modul vorhanden:** ein eigenes `.open()`-Modul wurde in der Zuordnung gefunden. Das ist noch keine vollständige Browser-Abnahme.
- **Generische Basis-App:** es ist nur der allgemeine HalDo-Listen-/Notiz-Fallback nachweisbar; app-spezifische Funktionen müssen noch gebaut werden.
- **Startweg vorhanden · prüfen:** ein zentraler Launcher existiert, aber ein eigenständiges Modul wurde nicht sicher identifiziert.

Die 375 Plätze sind der geplante A–Z-Umfang, nicht 375 fertige Apps. Die Registry-Anzahl wird separat ausgewiesen. Wiederholte Kategoriezuordnungen werden nicht fälschlich als zusätzliche einzigartige Apps gezählt.

## Nicht Teil dieser Stufe

- Keine automatische Aktivierung des alten Runtime-/Apps-Frameworks.
- Keine Behauptung, dass jede vorhandene App vollständig funktioniert.
- Keine direkte Änderung an `main` und keine Veröffentlichung über GitHub Pages.
- Kein echter Browser-, Tablet- oder Mobiltest durch diese statische CI-Prüfung.

## Nächste technische Prüfschritte

1. System Center in echten Browsern auf Desktop, Tablet und Mobilgerät öffnen.
2. App-Startstatus pro Registry-ID Schritt für Schritt gegen die tatsächliche Oberfläche testen.
3. Alte Runtime-Architektur entweder klar getrennt halten oder in einer späteren Migrationsphase gezielt vereinheitlichen.
4. App-Manifest, Kategoriezuordnungen und Launcher langfristig in eine einzige Datenquelle überführen.

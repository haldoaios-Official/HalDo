# HalDo A–Z / Registry audit — 04.12.2026

**Prüfzweig:** `integrate/fitness-and-core-app-folders-20261204`  
**Basis:** `main` · `27e6edd450176c939fdeb0807b527dcb3e21eb9d`  
**Status:** Arbeitszweig, noch nicht gemergt und nicht als GitHub-Pages-Deployment nachgewiesen.

## Registry und Kategorien

| Kennzahl | Ergebnis | Bedeutung |
|---|---:|---|
| Geplante A–Z-Kapazität | 375 | Zielplätze aus 26 Kategorien, keine Zahl fertig gebauter Apps |
| A–Z-Kategorien | 26 | A bis Z |
| Registry-Apps | 87 | 72 Basis-IDs plus 15 dynamische IDs einschließlich System Center und Jarvis |
| Sichtbare Registry-Apps | 87/87 | Jede aktive Registry-App besitzt eine A–Z-Primärzuordnung |
| Konfigurierte Kategorie-IDs | 130 | 122 statische Zuordnungen plus 7 modulverwaltete IDs plus System Center |
| Noch nicht registrierte A–Z-Referenzen | 43 | Planplätze; keine sichtbaren oder fertigen Apps |
| Registry-Apps ohne Kategorie | 0 | Kein aktiver Registry-Eintrag bleibt unzugeordnet |
| Doppelte statische A–Z-Platzierungen | 0 | Jede statische ID kommt nur einmal vor |

Die Veränderung von 44 auf 43 offenen A–Z-Referenzen schließt einen echten Doppelverweis: Die Kategorie D führte bereits `fitness`, während Kategorie G zusätzlich `workout` führte. Ein echtes `HalDo.Fitness`-Modul existierte, aber die Registry verwendete die generische `workout`-ID. Jetzt ist `fitness` die einzige kanonische Registry-ID; die generische `workout`-Identität und ihr A–Z-Platz wurden entfernt.

## Kanonische App-Ordner

| App | Kanonischer Quellpfad | Integrationsstatus |
|---|---|---|
| Musikstudio | `HalDo/apps/music-studio-pro/` | Bereits in `main` seit PR #68 |
| Videostudio | `HalDo/apps/video-studio-pro/` | Bereits in `main` seit PR #68 |
| System Center | `HalDo/apps/system-center/haldo-system-center.js` | Im gemeinsamen Integrationszweig, CI-Nachweise aus PR #69 vorhanden |
| Jarvis | `HalDo/apps/jarvis/haldo-jarvis.js` | Im gemeinsamen Integrationszweig, CI-Nachweise aus PR #69 vorhanden |
| Fitness | `HalDo/apps/fitness-pro/fitness-pro.js` | Im gemeinsamen Integrationszweig, 7/7 Browserprüfungen im PR #70 |

Die Root-Datei `index.html` bleibt die zentrale HalDo-Shell. Es wird kein zweiter Shell-Ordner und keine zweite aktive Implementierung derselben App erzeugt.

## Fitness-Migration und Funktionsgrenzen

- Stabile Registry-ID: `fitness`; A–Z-Zuordnung: Kategorie D.
- Die alte Inline-Kopie ist entfernt; die Shell lädt genau eine eigenständige Quelle.
- Bestehender lokaler Datenvertrag `haldo_fitness_v1` bleibt erhalten.
- Verifiziert: Push-ups, Squats und Sit-ups als lokale Sessions mit jeweils zehn Wiederholungen, Summen, letzte 20 Sessions, Speichern und Wiederöffnen.
- Verifiziert: Bei `QuotaExceededError` bleiben bestätigter Speicherstand und Zähler unverändert; Fehler wird angezeigt; Retry speichert nach Wiederherstellung.
- PR #70 Browsernachweis: 7/7 Checks bestanden. Der gemeinsame Integrationszweig führt diesen Browser-Test erneut aus, bevor er freigegeben wird.

**Grenze:** Dies ist ein lokaler Session-Zähler, kein vollständiger Trainingsplaner, kein Wearable-/Cloud-Dienst und kein medizinisches Monitoring. Das ist keine vollständige Fitness-App-Abnahme.

## Nachweise, die bereits auf den Quellzweigen vorliegen

- PR #66 Storage-Härtung: sechs Workflows erfolgreich, darunter echte Haupt-Shell Storage-Regressionsprüfungen und Arztbuch-Tresor-/Legacy-Tests.
- PR #68 Media Studios: Storage- und Media-Workflows erfolgreich; Musik- und Videostudio liegen bereits in eigenen App-Ordnern in `main`.
- PR #69 Ordner-Migration: App-Inventory, Safe Math, Code Editor, System Center 10/10, Anatomy Launcher/GLB, Jarvis 9/9 und AI Memory 10/10 erfolgreich; der separate Arztbuch-Lauf auf PR #69 blieb beim Playwright/Chromium-Installationsschritt hängen.
- PR #70 Fitness-Migration: 6/6 Workflows erfolgreich. Fitness 7/7, System Center 10/10, Anatomy 3/3, Jarvis 9/9 und AI Memory 10/10 in der App-Inventory-Regression.

Die Nachweise stammen aus den jeweiligen Quellzweigen und gelten jeweils nur für die dort geprüften Commits und konkreten Testabläufe. Sie ersetzen nicht den vollständigen CI-Lauf auf dem kombinierten Integrationszweig.

## Qualitätsfreigabe

Der Abnahmestand bleibt konservativ: **0 vollständig freigegebene Apps; 3 teilweise browsergetestete Apps; 84 Apps ohne individuelle Funktionsabnahme** im aktuellen Manifest. Fitness wird erst nach erneuter erfolgreicher Prüfung im kombinierten Zweig als weiterer Teilnachweis ergänzt. Jarvis bleibt trotz technischer Browserprüfungen als Fach-App unverified; technische Präsenz oder ein erfolgreicher Smoke-Test ersetzen nicht die neun Release-Gates.

**Freigabesperre:** Erst wenn alle Workflows des kombinierten Integrationszweigs erfolgreich sind und die Dateien auf den endgültigen Kanonpfaden geprüft wurden, darf der Branch als bereit zur Integration betrachtet werden. Bis dahin bleiben PR #69 und #70 Draft und `main` unverändert.

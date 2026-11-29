# HalDo AI OS Pro Max

**Das professionelle, modulare HalDo-KI-Betriebssystem im Browser.**

## Projektstand sofort ansehen

- **[HALDO_STATUS.md – aktueller Projektstatus, alle PRs, Tests und offene Fehler](./HALDO_STATUS.md)**
- **[HALDO_MASTERPLAN.md – A–Z-Zielarchitektur und vollständige Produktspezifikation](./HALDO_MASTERPLAN.md)**
- **[Vollständiges Systemaudit – KI, Avatar, Cyborg, Robotik, Sicherheit und offene Funktionen](./docs/haldo-full-system-audit-2026-11-29.md)**
- **[Aktiver Entwicklungs-PR #7 – System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7)**
- **[GitHub Actions – Testergebnisse und Fehlerprotokolle](https://github.com/haldoaios-Official/HalDo/actions)**
- **[HalDo Pages – veröffentlichte Version](https://haldoaios-official.github.io/HalDo/)**

> **Wichtig:** Code auf einem Feature-Branch oder in einem offenen Pull Request ist noch nicht automatisch in `main` oder auf der Live-Seite sichtbar. Bitte den Status in `HALDO_STATUS.md` prüfen.

## Architektur und zentrale Bereiche

- `index.html` – bestehende HalDo-Shell, Hauptoberfläche und zentrale Integration.
- `system-center-pro.js` – HalDo System Center Pro: App-Inventar, A–Z-Übersicht, Status und Entwicklungsnachverfolgung.
- `app-dependency-monitor-pro.js` – Prüfung von Script-, Registry-, Dispatcher- und App-Modul-Abhängigkeiten.
- `js/haldo-human-3d-engine.js` – separate Human3D-Engine und strukturelle Modellfähigkeitsprüfung.
- `HALDO_MASTERPLAN.md` – verbindliche Zielarchitektur, 375 geplante App-Plätze, Qualitätsregeln und Fachanforderungen.
- `HALDO_STATUS.md` – nachvollziehbarer Ist-Stand: Was geplant, im Code, getestet, gemergt oder veröffentlicht ist.

## So kannst du Änderungen in GitHub sehen

1. Öffne den [aktiven PR #7](https://github.com/haldoaios-Official/HalDo/pull/7).
2. Wähle **Files changed**, um jede geänderte Datei und jede Codezeile zu sehen.
3. Wähle **Commits**, um einzelne Entwicklungsschritte nachzuvollziehen.
4. Wähle **Checks** oder öffne **Actions**, um zu sehen, welche Tests bestanden haben und wo ein Fehler auftrat.
5. Für den Code im Arbeitsbranch im Reiter **Code** den Branch `feature/haldo-system-center-pro-20261128` auswählen.

## Entwicklungs- und Qualitätsregeln

- Bestehende Funktionen, App-IDs, Daten und Integrationen erhalten; keine parallelen Ersatzsysteme ohne Architekturprüfung.
- Jede App muss Registry, Launcher, Fensterverwaltung, Bedienoberfläche, Kernlogik, Persistenz, Fehlerzustände und passende Tests besitzen.
- Geplant, implementiert, getestet, gemergt und veröffentlicht sind getrennte Status.
- Medizinische, rechtliche, finanzielle und sicherheitsrelevante Funktionen weisen ihre Grenzen und Datenquellen ausdrücklich aus.
- Keine API-Schlüssel oder Provider-Geheimnisse in öffentliches Frontend-JavaScript committen.
- Keine erfolgreiche Browserabnahme oder Veröffentlichung behaupten, wenn dafür kein konkreter CI-/Deployment-Nachweis vorliegt.

## Entwicklungsziel

Die HalDo-Produktspezifikation plant **375 App-Plätze in 26 Kategorien**. Das ist der Zielkatalog, nicht die Behauptung, dass alle 375 Apps bereits fertig sind. Der tatsächliche Fortschritt wird im [Projektstatus](./HALDO_STATUS.md) und im [Masterplan](./HALDO_MASTERPLAN.md) getrennt dokumentiert.

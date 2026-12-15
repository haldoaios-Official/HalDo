# HalDo – eigenständige App-Module

Dieser Ordner ist der kanonische Ablageort für eigenständige HalDo-App-Module. Die zentrale Haupt-Shell bleibt die Repository-Datei `/index.html`; sie lädt die Module aus ihren jeweils dokumentierten Pfaden.

## Aktuell in diese Struktur migriert

| App | Aktive Quelle | Laufzeit-Einbindung |
|---|---|---|
| HalDo Musik Studio Pro | `apps/music-studio-pro/` | `index.html` lädt Musikstudio, Portabilitätsservice und den lokalen ZIP-Worker |
| HalDo Arztbuch Pro Max Professional | `apps/arztbuch/haldo-arztbuch.js` | `index.html` lädt den bisherigen verschlüsselten v154.3.0-Tresor als eigenständiges Modul; vorhandener Speicher-Key und Legacy-Datenformat bleiben erhalten |
| HalDo Video Studio Pro | `apps/video-studio-pro/` | `index.html` lädt das eigenständige Videostudio-Modul |
| HalDo System Center Pro | `apps/system-center/` | `index.html` lädt das eigenständige System-Center-Modul |
| HalDo Jarvis AI Pro Max | `apps/jarvis/` | `index.html` lädt das eigenständige Jarvis-Modul |
| HalDo Router AI Pro Max Professional | `apps/router-ai-pro/` | `index.html` lädt Network Core und Router-App; Browser-Inventar, Profile und Adapter-Capability-Modell |
| HalDo Shared Device Hub | `apps/device-hub/` | Gemeinsame, capability-gated Modul-/Adapterregistrierung und read-only Jarvis-/Voice-Kontext |
| HalDo Car K.I.T.T. AI Pro Max | `apps/car-kitt/` | Eigenständige Fahrzeugprofile und lokale Wartungshistorie; Live-Telemetrie bleibt native-adapterabhängig |
| HalDo Überwachungskamera AI Pro Max | `apps/security-camera-ai-pro/` | Eigenständige autorisierte Kamera-Metadatenverwaltung; Live-Streams benötigen ein gesichertes Gateway |
| HalDo Êzîdî Pro Max Professional | `apps/ezidi/haldo-ezidi-pro-max.js` | Eigenständige Quellen-/Kultur-App; behält die bestehende Registry-ID `ezidi` |

## Regeln für weitere Migrationen

1. Pro App gibt es genau eine aktive Quellimplementierung. Keine zweite Kopie unter alten und neuen Pfaden behalten.
2. App-ID, Registry, Launcher, AppStore und vorhandene Daten-Schlüssel bleiben stabil.
3. Bei Pfadänderungen werden Script-Einbindung, Worker-/Asset-URLs, Tests, CI-Pfadfilter und Dokumentation gemeinsam angepasst.
4. Eine Migration gilt erst als abgeschlossen, wenn die echte Haupt-Shell und app-spezifische Browser-/Fehlerfalltests bestanden sind.
5. Die zentrale `index.html` wird nicht durch eine zweite Demo-Shell ersetzt.

## Noch nicht migriert

Weitere bestehende Apps liegen derzeit noch in `index.html`, im Repository-Root oder unter `js/`. Diese werden anhand ihrer aktiven Laufzeitpfade und Abhängigkeiten einzeln migriert. Legacy-/Prototypdateien werden nicht automatisch zu aktiven Apps erklärt. Die Migration dieses Ordners bedeutet ausdrücklich nicht, dass alle A–Z-Apps bereits vollständig umgesetzt oder abgenommen sind.


## Dauerhafte Produktanforderungen und gemeinsames Ökosystem

Die verbindliche Gesamtvision, alle A–Z-App-Pläne und der gemeinsame Geräteauftrag stehen im Repository-Root in [HALDO_MASTERPLAN.md](../HALDO_MASTERPLAN.md), insbesondere Abschnitt 16. Die detaillierten Anforderungen für Anatomie, Arztbuch, Musik, Video, Living Identity, Router, K.I.T.T., Kamera, WLAN-/Hotspot-Parallelbetrieb und weitere geplante Apps stehen in [docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md](../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md).

Der Device Hub ist ein geteilter Dienst und keine zusätzliche App-Kachel. Die Apps bleiben eigenständig. Registrierte Module, geplante Apps und vollständig abgenommene Apps sind getrennte Zustände. Für den Produkt-Freigabestatus gilt ausschließlich [docs/HALDO_APP_ACCEPTANCE_GATE.md](../docs/HALDO_APP_ACCEPTANCE_GATE.md).

Der erste Android-WLAN-Fähigkeitsadapter liegt unter [native/android/wifi-capability-adapter/](./native/android/wifi-capability-adapter/). Sein CI-Build und seine Mapping-Tests sind nachgewiesen; reale Hardwareverbindung, Hotspot-Laufzeitstatus und JavaScript-Host-Brücke sind noch offen.


## Fokus-Masterpläne und gemeinsame Identität

- [Welcome, goldener Engel, persönliche Fotos und Stimme](../docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md)
- [HalDo 3D Anatomie Pro Max Professional – vollständiger Körper](../docs/HALDO_3D_ANATOMY_MASTERPLAN.md)
- [HalDo Musik Studio Pro Max – vollständige DAW und KI-Musik](../docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md)
- [Vollständiger A–Z-App-Katalog und Projektgedächtnis](../docs/HALDO_AZ_PRODUCT_CATALOG.md)
- [HalDo Êzîdî Pro Max Professional – Religion, Kultur, Schrift, Geschichte und Quellen](../docs/HALDO_EZIDI_PRO_MAX_MASTERPLAN.md)
- [Fortlaufendes Projekt-Arbeitsjournal](../docs/HALDO_PROJECT_WORKLOG.md)
- [Gesamte Produkt-Roadmap](../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md)
- [Gesamtmasterplan und A–Z](../HALDO_MASTERPLAN.md)

Die drei Fach-Masterpläne trennen Zielausstattung, aktuellen Codebefund, nächste Umsetzungsschritte und Abnahmekriterien. Ein geplanter Funktionsumfang wird nicht als bereits verfügbar beworben.

# HalDo Car K.I.T.T. AI Pro Max

**Status:** Browser vehicle profiles and local service history are implemented. No live vehicle telemetry, OEM account, OBD-II connection, vehicle actuation or native CarPlay / Android Auto app has been implemented or released.

## Implemented now

- Create, edit and remove up to 25 local vehicle profiles.
- Store only a friendly vehicle name, make, model, model year and a short note.
- Create, review and remove local service / maintenance notes with date and category.
- Register in the HalDo main shell under stable ID `car-kitt-ai-pro`, A–Z category C.
- Register with the shared HalDo Device Hub.
- Register a read-only Jarvis skill and optional voice command for the local profile/service count.

- **App-Menü-Kandidat (24.12.2026, noch nicht in main freigegeben):** Das gemeinsame ☰-Menü zeigt die vorhandenen vier Arbeitsbereiche, das Hinzufügen eines lokalen Fahrzeugprofils, das Erfassen eines Wartungseintrags sowie die tatsächlich verfügbaren Cyborg-Aktionen. Wartung ist erst anwählbar, wenn ein Fahrzeugprofil existiert. Das Menü ändert die Sicherheitsgrenze nicht: weiterhin keine Live-Telemetrie oder Fahrzeugsteuerung.

Vehicle identification numbers, license plates, keys, remote-start credentials and account tokens are deliberately not collected. Browser storage is not encrypted: it must not be used for sensitive vehicle or owner information.

## Planned native connections

- Android Auto / Android Automotive OS via the Android for Cars App Library and supported, distraction-optimized app categories.
- Apple CarPlay only through a native iOS app, a supported CarPlay app type and the corresponding Apple entitlement.
- Read-only OBD-II adapter over supported BLE / USB / Wi-Fi hardware or a documented OEM API, after explicit pairing and protocol validation.
- Optional EV charge / state data through the vehicle's supported authenticated API.
- HalDo Router AI for network status and optional phone hotspot/backhaul status.
- HalDo Security Camera AI for user-authorized dashcams or parking cameras, subject to parked-state and privacy controls.

## Safety requirements

The browser prototype has no driving-state signal. It therefore is not suitable for use as a live in-car interface. A future native car build must consume actual vehicle driving-state / UX restrictions. Complex setup, camera viewing, video, maintenance entry and configuration are parked-only. During movement, only app-store-approved, glanceable, distraction-optimized interactions may be used.

OBD-II is read-only by default. This app will not issue commands to brakes, steering, throttle, transmission, immobilizer or other safety-critical vehicle controllers. A service/diagnostic warning is not a vehicle diagnosis; it must cite its data source and timestamp.

## Official platform sources

- Android for Cars App Library: https://developer.android.com/training/cars/apps/library
- Android Automotive OS parked-app safety requirements: https://developer.android.com/training/cars/parked/automotive-os
- Apple CarPlay app types and entitlements: https://developer.apple.com/documentation/carplay


## Verbindliche Produktplanung

K.I.T.T. ist Teil des gemeinsamen Geräte-Ökosystems, bleibt aber eine eigenständige App. Der langfristige Funktionsumfang, die Verbindung zu Jarvis/Cyborg/Router/Device Hub und die Grenzen von Fahrzeugdaten und Steuerung stehen in [HALDO_MASTERPLAN.md](../../../HALDO_MASTERPLAN.md) und [HALDO_PRODUCT_ROADMAP_BACKLOG.md](../../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md). Ein lokales Fahrzeugprofil ist keine OBD-/CAN-/OEM-Liveverbindung. Produktfreigabe nur nach [HALDO_APP_ACCEPTANCE_GATE.md](../../../docs/HALDO_APP_ACCEPTANCE_GATE.md).

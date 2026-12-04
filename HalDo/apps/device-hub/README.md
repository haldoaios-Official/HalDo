# HalDo Shared Device Hub AI / KI / Cyborg / JavaScript

**Status:** Shared browser-side module/adapter registry loaded by the HalDo main shell. It is not a cloud pairing server and does not discover or control physical devices by itself.

## Purpose

The Device Hub is the common integration contract for:
- HalDo Router AI Pro Max Professional (network state, router and mesh adapters)
- HalDo Car K.I.T.T. AI Pro Max (vehicle profiles and future read-only vehicle adapters)
- HalDo Überwachungskamera AI Pro Max (authorized camera inventory and future secure video adapters)
- HalDo Jarvis AI Pro Max (read-only assistant context and app opening)
- HalDo Voice Hub and the existing HalDo Cyborg / identity visual layer where those interfaces are available
- Future approved HalDo IoT, home, mobile and system apps

The hub keeps the applications separate. It does not merge their UI or duplicate their data stores. Each app owns its records and registers only its current capability/status with H.DeviceHub.

## API

H.DeviceHub.registerModule({ id, name, domain, version, description, getStatus, open, actions })
registers an app-level integration. getStatus() returns a status record:
- ready
- inventory-only
- permission-required
- restricted
- unavailable
- error

Every record includes a source, timestamp, summary, live boolean and a bounded capability list. Only a trusted adapter may set live: true.

H.DeviceHub.registerAdapter({ id, name, domain, getStatus })
registers a technology/platform adapter.

H.DeviceHub.getSnapshot() returns the registered modules and adapters. subscribe(callback) receives registry events. openModule(id) opens the associated HalDo app. requestAction(moduleId, actionId, options) refuses unknown and blocked actions and requires confirmed: true for risk: 'confirm'.

## Android native capability adapter

The first native Android source module is in HalDo/native/android/wifi-capability-adapter:
- It queries WifiManager.isStaApConcurrencySupported() on Android API 30+.
- It reports the wifiStationHotspotConcurrency capability with a clear evidence level: platform-capability-only.
- It distinguishes supported, unavailable, permission-required and restricted results.
- It performs no hotspot start/stop/configuration and reads no SSID, password or connected-client identity.
- It is not yet connected to the Pages runtime or a shipped Android host app. A trusted host and origin-restricted bridge are still required.

A positive platform capability result is not a live connectivity measurement. The runtime upstream Wi-Fi state, hotspot state, route/uplink and connected clients must be measured independently before HalDo may report actual concurrent operation. The browser-only build remains unavailable.

## AI / Jarvis / Voice / Cyborg boundary

The separate AI bridge registers read-only Jarvis skills for Device Hub summary and connected app listings. A general device-control skill is explicitly blocked until a specific native connector has its own permission, preview, confirmation, audit and rollback contract. The existing H.LivingIdentity and H.IdentityBridge APIs are detected explicitly. The bridge exposes an allow-listed visual activity method for friendly, happy, thinking, surprised, serious, listening and speaking. Router AI and K.I.T.T. offer direct user-triggered visual controls, and Jarvis receives a low-risk skill for the same visual-only states. No network, camera, vehicle or operating-system permissions are inherited by the avatar bridge. A loaded script alone is not evidence that an external AI model, microphone, avatar hardware or remote agent is connected.

## Security model

- Only devices owned by the user or explicitly administered/shared with them may be registered for management.
- Browser LocalStorage is not encrypted. It may contain only bounded, non-secret inventory metadata.
- No passwords, Wi-Fi PSKs, SIM PIN/PUK, vehicle VIN, registration plate, camera stream token, RTSP username/password, API key or private key may be stored in public JavaScript or LocalStorage.
- Every write action must have a module-specific risk level. High-impact actions need native privilege, an action preview, explicit confirmation and a recorded result.
- Browser app registrations do not prove physical pairing, device reachability, data sharing, recording or control.


## Kanonische Gesamtplanung

- [HalDo Gesamtmasterplan](../../../HALDO_MASTERPLAN.md) – Gesamtvision und verbindliche gemeinsame Architektur.
- [Produkt-Roadmap und Geräte-Ökosystem](../../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md) – detaillierte Anforderungen und Status für Router, K.I.T.T., Kamera, WLAN-/Hotspot-Parallelbetrieb und weitere Geräte.
- [Qualitäts-/Abnahmegate](../../../docs/HALDO_APP_ACCEPTANCE_GATE.md) – verbindliche Trennung zwischen Modul vorhanden, teilweise getestet und vollständig freigegeben.

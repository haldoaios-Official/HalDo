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

The hub keeps the applications separate. It does not merge their UI or duplicate their data stores. Each app owns its records and registers only its current capability/status with `H.DeviceHub`.

## API

`H.DeviceHub.registerModule({ id, name, domain, version, description, getStatus, open, actions })`
registers an app-level integration. `getStatus()` returns a status record:
- `ready`
- `inventory-only`
- `permission-required`
- `restricted`
- `unavailable`
- `error`

Every record includes a source, timestamp, summary, live boolean and a bounded capability list. Only a trusted adapter may set `live: true`.

`H.DeviceHub.registerAdapter({ id, name, domain, getStatus })`
registers a technology/platform adapter.

`H.DeviceHub.getSnapshot()` returns the registered modules and adapters. `subscribe(callback)` receives registry events. `openModule(id)` opens the associated HalDo app. `requestAction(moduleId, actionId, options)` refuses unknown and blocked actions and requires `confirmed: true` for `risk: 'confirm'`.

## AI / Jarvis / Voice / Cyborg boundary

The separate AI bridge registers read-only Jarvis skills for Device Hub summary and connected app listings. A general device-control skill is explicitly blocked until a specific native connector has its own permission, preview, confirmation, audit and rollback contract. The existing Jarvis/Voice/Cyborg interfaces are detected only when present; this code does not pretend that an AI model, a voice transport or a live avatar has become connected merely because the bridge is loaded.

## Security model

- Only devices owned by the user or explicitly administered/shared with them may be registered for management.
- Browser LocalStorage is not encrypted. It may contain only bounded, non-secret inventory metadata.
- No passwords, Wi-Fi PSKs, SIM PIN/PUK, vehicle VIN, registration plate, camera stream token, RTSP username/password, API key or private key may be stored in public JavaScript or LocalStorage.
- Every write action must have a module-specific risk level. High-impact actions need native privilege, an action preview, explicit confirmation and a recorded result.
- Browser app registrations do not prove physical pairing, device reachability, data sharing, recording or control.

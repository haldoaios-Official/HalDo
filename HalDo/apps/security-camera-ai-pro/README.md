# HalDo Überwachungskamera AI Pro Max

**Status:** Browser camera metadata inventory is implemented. No automatic LAN discovery, live stream playback, recording, motion analytics, object recognition, face recognition, PTZ or camera configuration has been implemented or released.

## Implemented now

- Add, edit and remove up to 100 camera profiles.
- Store camera name, make/model, site, a protocol label, bounded notes and an optional HTTP(S) management page.
- Reject management URLs containing username/password, query parameters, fragments or unsupported schemes.
- Register in the main shell under stable ID `security-camera-ai-pro`, A–Z category R.
- Register with the shared HalDo Device Hub and read-only Jarvis inventory summary.
- Mark every manually entered camera as `inventory-only`; no camera is presented as live or paired.

Only cameras owned by the user or expressly authorized for administration may be registered. The browser LocalStorage is not encrypted: do not enter camera passwords, RTSP credentials, stream tokens or cloud API keys.

## Planned integration

- Prefer ONVIF Profile T where the camera and client are conformant.
- Use ONVIF Profile M only where compatible metadata/event features are needed and lawful.
- RTSP feeds require a separately secured gateway to HLS/WebRTC for browser playback; this frontend does not accept or store RTSP credentials.
- Keep camera management, recording, user access and audit logs in an authenticated native/service layer.
- Add explicit retention/deletion controls, camera privacy masks, visible indicators and owner-managed access.
- Integrate Router AI for network topology and K.I.T.T. only for user-authorized dashcam/parking-camera cases; vehicle camera viewing is parked-only.

ONVIF Profile S is in a deprecation process, with final product conformance submissions scheduled to end 31 March 2027; new integrations should prioritize Profile T where supported.

## Official references

- ONVIF Profile T: https://www.onvif.org/profiles/profile-t/
- ONVIF Profile M: https://www.onvif.org/profiles/profile-m/
- ONVIF Profile S deprecation status: https://www.onvif.org/profiles/profile-s/


## Verbindliche Produktplanung

Die Kamera-App ist Teil des gemeinsamen Geräte-Ökosystems, bleibt aber eine eigenständige App für eigene oder ausdrücklich autorisierte Kameras. Die Anforderungen für Jarvis-/Device-Hub-Kontext, sichere Verbindungen, Streams, Aufzeichnung, Benachrichtigung und Rechte stehen in [HALDO_MASTERPLAN.md](../../../HALDO_MASTERPLAN.md) und [HALDO_PRODUCT_ROADMAP_BACKLOG.md](../../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md). Ein Kamera-Inventareintrag ist kein Pairing- oder Streamnachweis. Produktfreigabe nur nach [HALDO_APP_ACCEPTANCE_GATE.md](../../../docs/HALDO_APP_ACCEPTANCE_GATE.md).

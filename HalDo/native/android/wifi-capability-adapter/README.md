# HalDo Android Wi-Fi capability adapter

This is the first native Android adapter module for the shared HalDo Device Hub.

## Implemented

- Uses the public Android WifiManager.isStaApConcurrencySupported() query on API 30 and newer.
- Maps the result to the wifiStationHotspotConcurrency capability key used by HalDo NetworkCore.
- Reports API-too-old, unavailable service, permission failure and runtime failure conservatively.
- Marks the result as platform-capability-only and live=false.

## Explicitly not implemented

- It does not start, stop, configure or share a hotspot.
- It does not read SSIDs, passwords, MAC addresses, nearby networks or connected-client identities.
- It does not prove that upstream Wi-Fi and hotspot are running simultaneously right now.
- It does not measure throughput, latency, packet loss, radio bands or thermals.
- It is not yet attached to the GitHub Pages JavaScript runtime or a shipped Android host application.

The native host must expose this result through a trusted, origin-restricted bridge before the browser app may register it with NetworkCore. Never expose a general-purpose addJavascriptInterface bridge to untrusted frames. The browser-only Pages build must remain unavailable.

## Build and tests

Use JDK 17, Android SDK platform 36 and Gradle 9.6.0. Run these tasks from this directory:

- gradle :wifi-capability-adapter:testDebugUnitTest
- gradle :wifi-capability-adapter:assembleDebug

The JVM tests verify status mapping only. A successful Android build does not prove support on a particular phone or car head unit; that requires an on-device test and recorded hardware evidence.


## HalDo-Gesamtplanung

Dieser Adapter gehört zum gemeinsamen Geräte-Ökosystem in [HALDO_MASTERPLAN.md](../../../../HALDO_MASTERPLAN.md) Abschnitt 16 und zur detaillierten Geräte-Roadmap in [HALDO_PRODUCT_ROADMAP_BACKLOG.md](../../../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md) Abschnitt 17. Der Adapterstatus ist kein App-Freigabestatus; maßgeblich bleibt [HALDO_APP_ACCEPTANCE_GATE.md](../../../../docs/HALDO_APP_ACCEPTANCE_GATE.md).

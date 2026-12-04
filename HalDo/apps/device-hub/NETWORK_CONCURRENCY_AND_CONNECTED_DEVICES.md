# HalDo Device Hub – Network concurrency and connected-device rules

**Revision:** 2026-12-04

## WLAN as client + own hotspot at the same time

The user-visible feature is called **WLAN-Client + eigener Hotspot gleichzeitig** (Wi-Fi STA + AP concurrency). The intended topology is:

`Internet-Router / Wi-Fi` → `phone or car device as Wi-Fi STA` → `same device's hotspot AP` → `authorized connected devices`

This can preserve an upstream Wi-Fi connection while the device provides a separate hotspot, but it is not guaranteed on every smartphone or car head unit. It requires compatible Wi-Fi chipset/radio, independent/concurrent interface support, firmware/HAL and operating-system policy. Channel/band constraints, radio time sharing, battery and thermal load can reduce throughput or cause instability.

Android's AOSP documents STA/AP concurrency from Android 9. Android also exposes the public WifiManager.isStaApConcurrencySupported() capability query from API 30 (Android 11). A positive result is a platform-reported device capability, not proof that the upstream Wi-Fi and hotspot are running simultaneously at this moment. Android 12 added AP/AP concurrency; device vendors must enable and implement the appropriate HAL/interface combinations. Android 13 added 6 GHz support in the AP/AP concurrency case. Device-specific support still depends on the chipset, firmware, vendor HAL and system configuration.

HalDo must therefore:
1. Ask a native adapter for an explicit `wifiStationHotspotConcurrency` capability state.
2. Keep the result `unavailable` in Web/GitHub Pages.
3. Distinguish `supported`, `permission-required`, `restricted` and `unavailable`.
4. Read the actual upstream network and hotspot runtime state separately, with source and timestamps.
5. Never start, stop or reconfigure a hotspot without native permissions and an explicit user action.
6. Measure throughput, packet loss, latency and heat only when an authorized measurement exists.
7. Recommend an external travel router / dual-WAN or dual-radio access point when the phone cannot provide simultaneous STA/AP.

`"Wi-Fi + mobile hotspot"` is a different topology from Wi-Fi STA/AP concurrency. The adapter must report which uplink (Wi-Fi, cellular, Ethernet, satellite) is actually shared; never infer that a hotspot is using Wi-Fi backhaul simply because Wi-Fi is connected.

### Android capability notes

- Public app capability query: https://developer.android.com/reference/android/net/wifi/WifiManager#isStaApConcurrencySupported()
- STA/AP concurrency implementation: https://source.android.com/docs/core/connect/wifi-sta-ap-concurrency
- AP/AP and bridged hotspot concurrency: https://source.android.com/docs/core/connect/wifi-ap-ap-concurrency
- Wi-Fi multi-interface HAL combinations: https://source.android.com/docs/core/connect/wifi-hal
- STA/STA concurrency, where a device connects to two Wi-Fi networks: https://source.android.com/docs/core/connect/wifi-sta-sta-concurrency

### Android source status on main

The first read-only Android capability adapter is now in `HalDo/native/android/wifi-capability-adapter/`. It calls the public API on API 30+ and maps only the capability result into the HalDo NetworkCore vocabulary. It does not expose a live hotspot state, initiate tethering, inspect connected clients, or control the radio.

The native module is not yet attached to the GitHub Pages JavaScript runtime or a shipped Android host. Until a trusted native host and origin-restricted bridge exist, the browser build must continue to report this capability as unavailable.

## Other platform limits

- Apple NetworkExtension features vary by platform and entitlement; it is not a general API for forcing Personal Hotspot and arbitrary Wi-Fi routing at once: https://developer.apple.com/documentation/networkextension
- Windows/Linux support depends on actual wireless driver interface combinations and system policy. On Linux, cfg80211 drivers expose the supported STA/AP interface combinations; HalDo must read them rather than assuming them: https://www.kernel.org/doc/html/latest/driver-api/80211/cfg80211.html
- Web apps cannot control system hotspot, Wi-Fi radio interfaces or routing. The browser adapter only reports browser-visible hints.

## Car integration

K.I.T.T. may reuse the phone's network hub but may not claim that a vehicle is online or that a hotspot is sharing the upstream Wi-Fi until an adapter verifies it. If the vehicle's head unit only supports client mode or the phone does not support concurrent STA/AP, use a separate mobile router / hotspot hardware as a supported alternative.

## Connected cameras

IP cameras should be provisioned on a trusted LAN/VLAN with owner-managed credentials. Browser inventory entries do not mean the camera has been discovered or paired. Camera streams require a secure native/service gateway; never embed username/password/token in an RTSP URL or public frontend.

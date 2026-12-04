# HalDo Router AI Pro Max Professional – Device Hub & Adapter Architecture

**Revision:** 2026-12-04  
**Product state:** Browser inventory graph and capability core integrated; native adapters, remote management and cross-device sync are not yet implemented or released.

## 1. Product scope

The Router AI app has two distinct planes:

1. **Personal device hub:** one owner-managed inventory of the user's phones, tablets, PCs, laptops, routers, gateways, modems, access points, mesh nodes, repeaters, switches, NAS, printers, smart TVs, IoT devices and approved adapters.
2. **Network operations:** real status, metrics and supported configuration actions from native operating-system adapters and explicitly paired router/vendor integrations.

The inventory must distinguish the following states; never infer one from another:

- `inventory-only`: user entered the device; no connection has been verified.
- `paired`: a supported HalDo agent or vendor service has completed explicit pairing.
- `reachable`: the trusted adapter has recently reached the device.
- `unreachable`: the previously paired device could not be contacted during a timestamped probe.
- `unsupported`: no compatible integration is available.
- `permission-required`: the platform or router needs an approval/entitlement.
- `stale`: the last report is older than its adapter-defined freshness threshold.

Every observed field must carry its source, observed-at timestamp and status. "Unknown" is a valid result. A browser-generated inventory entry is not a live device scan.

## 2. Device graph and central management

Canonical logical model:

- **Owner / Account:** the signed-in HalDo identity and its authorization policy.
- **Site:** a user's named environment, such as Home, Office or Travel.
- **Device:** opaque stable ID, friendly name, manufacturer, model, class, site, parent ID, desired management protocol, supported capability list, last-seen timestamp and status.
- **Link:** optional parent/child relation (for example Mesh node → gateway, laptop → access point) backed by actual adapter evidence when live.
- **Observation:** source, field, value, units, observed-at, expiry/freshness, and confidence.
- **Action:** proposed change, target, impact, permissions, preview, confirmation, result and rollback/undo information where supported.

Only the user's own devices, devices they administer, or devices shared with them through an explicit authorization flow may be paired. A device can appear in the local inventory without any LAN scan or authorization.

### Cross-device sync

A single live hub across multiple phones and computers needs an authenticated HalDo service or a supported local controller/agent. GitHub Pages and browser LocalStorage are not a device-sync backend.

Planned flow:
1. User signs in to the HalDo identity provider.
2. New endpoint shows a one-time pairing challenge (QR or code) and device fingerprint.
3. User confirms pairing on an already trusted endpoint.
4. Service issues a device-specific certificate/key and least-privilege scopes.
5. The endpoint sends signed, timestamped inventory and observations.
6. Owner can inspect sessions, rename, suspend or revoke any paired endpoint.
7. Offline changes are queued with revision IDs; conflicts are visible and resolved without silent data loss.

Security requirements: TLS, short-lived access credentials, device-bound refresh/keys protected by OS secure storage, rotation and revocation, per-device authorization, audit records, replay protection, rate limits, explicit user sign-in, data minimization, retention/export/delete controls. No passwords, SIM PIN/PUK, Wi-Fi PSKs, router admin secrets or API keys in Git, public JS, LocalStorage, URLs, analytics or logs. Router credentials must be stored and used by a native credential broker or trusted server-side connector, never by the static GitHub Pages frontend.

## 3. Adapter contract

A platform or router adapter must report:
- stable adapter ID, platform/vendor, version and supported protocol versions;
- capability state: `supported`, `permission-required`, `restricted` or `unavailable`;
- exact permission/entitlement and why it is required;
- read APIs separately from write APIs;
- source and timestamp on all metrics;
- timeouts, rate limits, cancellation and explicit error codes;
- user-visible action previews and confirmation before any configuration change;
- least-privilege scopes and a reversible operation when the device supports rollback.

Read-only monitoring is the default. Firmware updates, reboots, SSID/security changes, mesh topology edits, DHCP/DNS/VLAN/firewall changes, mobile radio selection and VPN changes need a specific preview, explicit confirmation and a recorded action result. If no trusted adapter or documented device API is present, the app must offer a link to the device's own admin UI rather than claim control.

## 4. Router and mesh protocol strategy

| Priority | Protocol / ecosystem | Intended use | Integration rule |
|---|---|---|---|
| 1 | Broadband Forum USP (TR-369, current Amendment 5) | Standardized home gateway, Wi-Fi, connected-device and service management | Prefer certified/compatible USP Agent + Controller flow with authentication, authorization and current data model. No generic support claim for routers without an agent. |
| 2 | Vendor's documented local/cloud API (for example UniFi) | Device inventory, clients, site health, traffic insights and supported configuration | Official API/version only; owner-created least-privilege access; revokeable credentials. |
| 3 | AVM TR-064 | Local FRITZ!Box status and supported actions | Explicit router-side enablement and authorized credentials; use secured local access and documented actions only. |
| 4 | OpenWrt ubus / rpcd | Local OpenWrt device status and permitted configuration | Authenticated local RPC; restrict methods/ACL; never expose an unauthenticated remote ubus endpoint. |
| 5 | SNMPv3 | Read-only telemetry on compatible switches, access points and network hardware | Default to secure authenticated-and-private mode using currently approved algorithms and read-only views. Do not use SNMPv1/v2c community strings as a security substitute; no writes unless separately reviewed. |

Mesh support is not one universal protocol. Use the vendor API or standardized agent for topology, backhaul, node status and client association. Never assume that a "mesh" label means a device exposes management endpoints.

## 5. Native platform matrix

| Platform | Supported integration path | Relevant limits |
|---|---|---|
| Android | `ConnectivityManager`, `NetworkCallback`, `NetworkCapabilities`, `LinkProperties`; supported Wi-Fi and Telephony APIs | The OS chooses its default network. Use validated-internet, bandwidth and metered capabilities rather than assuming Wi-Fi is always faster or unmetered. Cell details need feature and permission checks. |
| iOS / iPadOS | Network Extension and `NEHotspotConfigurationManager` where the app has the entitlement | Wi-Fi configuration prompts the user for approval; no unrestricted cellular RAT/SIM switching. |
| macOS | Network Extension and Core WLAN where supported | Different API surface and entitlements from iOS; hardware and OS version matter. |
| Windows | Native Wi-Fi API (`wlanapi.h`), WLAN notifications and network interface APIs | Specific Wi-Fi listing/scan/current-connection APIs can require precise-location permission. |
| Linux | NetworkManager D-Bus APIs, device and active-connection objects, authorized system services | Wi-Fi scanning and modification are policy-controlled (including NetworkManager permissions/Polkit). |
| Web / GitHub Pages | Browser online/offline events, optional Network Information API and user-triggered Geolocation | No general WLAN scanning, cellular/SIM control, full LAN discovery, VPN control or router configuration. |

## 6. Network selection and "best connection"

The decision engine compares real, timestamped signals only:
- validated Internet reachability (separate from link presence);
- throughput, latency, jitter and packet loss where an authorized measurement is available;
- metered/unmetered status and data cap;
- roaming and energy cost, where native APIs expose these;
- security/trust profile and user preference;
- stability history and measurement freshness.

The engine may recommend a switch, or request a supported platform action. It must not pretend to override Android/iOS/Windows/Linux routing policy where the OS does not grant that control. Never run scans or speed tests continuously without user control; make data usage visible.

## 7. Radio, SIM, GPS and materials

- Wi-Fi and cellular connectivity depend on modem, antenna, supported bands, firmware, operator and local radio conditions. Software cannot add an absent radio, band or antenna.
- 2G/3G/4G/LTE/5G/6G are not interchangeable software modes. Expose only standards actually supported by the device and network. IMT-2030 is a 6G framework; do not display 6G as available until the modem and operator provide it.
- GPS/GNSS provides positioning, not Internet. Satellite Internet and satellite messaging require compatible hardware, service and plan.
- Gold-plated SIM contacts or aluminium parts are not signal boosters. Antenna design, matching, placement, RF front-end, cable loss and interference matter. Hardware changes must be compatible, legal and professionally installed.
- Cellular repeaters/boosters must be approved for the relevant radio/operator/jurisdiction and must not create harmful interference. No instructions for illegal amplifier use.

## 8. Suggested implementation sequence

1. **Browser foundation (done, limited):** local inventory, JSON portability, profiles, capability model, honest browser limits, main-shell launcher test.
2. **Inventory graph (browser milestone implemented):** device classes, manufacturer/model, location, connection hint, desired management protocol and manually maintained parent relationships are stored locally; cycle prevention and parent-detach handling are covered by the Router AI browser suite. This is still not live discovery or pairing.
3. **Account + device pairing backend:** authentication, enrollment, per-device identity, scoped tokens/certificates, revoke/rotate, audit and sync conflict handling.
4. **Android + Windows native adapters:** real network callback/status and Wi-Fi inventory where permitted; test permission denied, no radio, offline and revocation cases.
5. **Router adapters:** start with the user's explicitly supported router models and official interfaces; prioritize USP-compatible devices, then vendor APIs (AVM/UniFi/OpenWrt).
6. **Apple + Linux adapters:** implement under native signing/entitlement and policy requirements.
7. **Metrics, recommendations and safe write operations:** validate with physical devices and known test cases; preview/confirm/rollback.
8. **Release:** complete the nine HalDo app acceptance gates, run app-specific native CI and update the evidence manifest only after real tests.

## 9. Official research sources

- Android network-state callbacks and default-network semantics: https://developer.android.com/develop/connectivity/network-ops/reading-network-state
- Android TelephonyManager permissions / cell information: https://developer.android.com/reference/android/telephony/TelephonyManager
- Apple Wi-Fi configuration and user approval: https://developer.apple.com/documentation/networkextension/wi-fi-configuration
- Windows Native Wi-Fi API: https://learn.microsoft.com/en-us/windows/win32/nativewifi/about-the-native-wifi-api
- Windows Wi-Fi precise-location requirements: https://learn.microsoft.com/en-us/windows/win32/nativewifi/wi-fi-access-location-changes
- NetworkManager D-Bus permissions and Wi-Fi scan permission: https://www.networkmanager.dev/docs/api/latest/nm-dbus-types.html
- Broadband Forum TR-369 Amendment 5 (current 2026 version): https://usp.technology/specification/
- Ubiquiti official UniFi API: https://help.ui.com/hc/en-us/articles/30076656117655-Getting-Started-with-the-Official-UniFi-API
- OpenWrt ubus documentation: https://openwrt.org/docs/techref/ubus
- AVM TR-064 documentation overview: https://avm.de/fileadmin/user_upload/Global/Service/Schnittstellen/AVM_Technical_Note_-_Konfiguration_ueber_TR-064.pdf
- IETF SNMPv3 User-based Security Model: https://datatracker.ietf.org/doc/html/rfc3414
- ITU IMT-2030 framework: https://www.itu.int/rec/R-REC-M.2160

## 10. Release boundary

This document is an architecture and technical plan, not proof that all protocols are implemented. The current browser module does **not** pair endpoints, discover network clients, read router metrics, change router configuration, control SIM/cellular settings, choose system routes, or synchronize devices live. Every such capability remains unavailable until its native or router adapter is built, permissioned and tested.


## 11. Android native adapter source status (2026-12-04)

A first read-only Android module is now present at `HalDo/native/android/wifi-capability-adapter/`. It queries the public Android WifiManager.isStaApConcurrencySupported() API on API 30+ and reports only the platform-declared STA/AP capability.

This module does **not** implement the full Android network adapter described in the platform matrix. It does not read active Network/NetworkCapabilities/LinkProperties, determine the active upstream transport, observe a running hotspot, enumerate connected clients, or execute tethering changes. It is also not wired to the browser runtime. The GitHub Pages app must remain capability-unavailable until a trusted Android host and origin-restricted bridge are implemented.

The Android module has JVM tests for conservative result mapping and a separate CI workflow for build/test. Passing those tests/build proves source-level mapping and Android API compilation only. Real-device support still requires an on-device test across the target handset/head unit, Android version, OEM firmware and radio configuration.

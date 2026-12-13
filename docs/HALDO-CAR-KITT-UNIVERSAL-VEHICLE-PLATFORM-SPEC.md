# HalDo Car K.I.T.T. AI Pro Max — Universal Vehicle Platform Specification

**Status:** Planning specification only. Not implemented, not hardware-validated, and not approved for production.
**Principle:** FUNCTION BEFORE APPEARANCE. QUALITY BEFORE QUANTITY. EVIDENCE BEFORE RELEASE.

## 1. Product goal

Build one reusable HalDo in-car co-pilot platform rather than separate duplicate apps for each vehicle or head unit. The app may provide voice interaction, navigation assistance, media control, informational alerts, and read-only vehicle diagnostics where supported.

The product is K.I.T.T.-inspired in its interaction and visual identity. It is not an autonomous-driving system and must never imply that it can safely control a vehicle.

## 2. Known user-provided hardware context

- Head unit reported by the user as installed: Road Top 10.25-inch Android 13 touchscreen.
- Product description supplied by the user: wireless Apple CarPlay, wireless Android Auto, navigation; advertised for Mercedes-Benz E-Class W212, 2009–2014.
- User also reported a Mercedes-Benz E220 and gave two different vehicle-year clues: an earlier estimate of 2016–2020 / W213, and the date 13.04.2012, which may be the first registration date.
- The Android settings offer selectable NTG labels 4.0, 4.5, and 5.0. The presence of these menu choices does not prove which NTG generation is physically installed or which vehicle interfaces are compatible.

### Compatibility status

**Unverified.** Do not assume W212 or W213, an exact NTG generation, CAN protocol, LVDS wiring, steering-wheel control mapping, microphone routing, or factory-display integration until the actual vehicle and head-unit installation are identified and tested. A seller's compatibility label and a selectable software menu are not hardware evidence.

## 3. Architecture: one core, independent adapters

### A. HalDo Car Core

Owns the shared app shell, user preferences, voice interaction orchestration, permission checks, notifications, audit-safe status reporting, and links to shared HalDo AI / Jarvis / Cyborg services.

### B. Vehicle Profiles

Profiles describe vehicle-specific capabilities and mappings. Initial profile families to investigate:

- Mercedes NTG 4.0
- Mercedes NTG 4.5
- Mercedes NTG 5.0
- Mercedes NTG 5.5
- Mercedes MBUX / NTG 6
- Generic / unknown vehicle

A profile is configuration, not proof of compatibility. It must declare its source, supported vehicle/head-unit combinations, required adapter, capability status, and test evidence. Unsupported or unknown capabilities remain disabled.

### C. Head-unit and hardware adapters

Separate adapters for:
- Android head-unit host capabilities
- Bluetooth audio and phone routing
- Wi-Fi and iPhone hotspot connectivity
- GPS location source
- Apple CarPlay / Android Auto launch or hand-off, where the head unit exposes a supported integration
- OBD-II adapter, initially read-only
- Vehicle/CAN interface, only through documented and compatible hardware
- Microphone, speakers, touch input, and optional steering-wheel buttons

The app must not assume that a web page running in a browser can access every Android, Bluetooth, CAN, or OBD feature. Native Android integration or a documented vendor SDK may be required. Browser-only mode must clearly report its limitations.

### D. Capability detection and status

Every feature must have one explicit state:
- available-and-tested
- available-but-untested
- not-supported
- permission-required
- hardware-required
- not-configured
- error

Never infer capability merely because a setting exists. Show the adapter, permission, and last successful test behind each status.

## 4. User-facing feature groups

1. **HalDo Jarvis voice co-pilot:** hands-free conversation, supported commands, dictation and read-out of messages only with explicit permissions and safe driving interaction.
2. **Navigation assistance:** use a verified GPS source and a supported navigation provider; provide route/traffic hand-off and informational alerts. Do not claim live traffic if the connected provider does not supply it.
3. **Connectivity center:** Bluetooth, Wi-Fi, iPhone hotspot, CarPlay and Android Auto status, with clear ownership of which device provides each service.
4. **Read-only diagnostics:** display supported OBD-II values and diagnostic trouble codes. No clearing codes, coding, adaptation, or control-unit writes in the initial scope.
5. **Driver information:** configurable informational reminders and alerts. These never replace the vehicle's instrument-cluster warnings, driver attention, or emergency services.
6. **Media:** control supported audio sources and integrate HalDo Music Studio only through permitted Android/head-unit interfaces.
7. **K.I.T.T.-inspired cockpit:** optional scanner animation and Cyborg avatar. Visual effects must not obscure the road or essential vehicle warnings.

## 5. Safety and privacy requirements

- No app-originated steering, throttle, braking, gear selection, or autonomous-driving control.
- No bypassing or modifying Mercedes safety systems, immobilizer, airbags, ADAS, or factory warning logic.
- No CAN-bus writes in the initial implementation. Any future write-capable feature requires a separate safety, legal, security, and hardware review and is out of scope for this specification.
- Driver interaction is voice-first and visually minimal. Complex setup and configuration are available only while parked.
- Camera, microphone, contacts, location, and vehicle-data access require clear purpose, runtime permission, and user control.
- No recording or uploading of cabin audio/video by default. No external AI transfer without explicit, visible consent.
- Keep API secrets on a secured server; never embed provider secrets in the Android app or browser.
- If the connection or data is stale, show its age and mark it unavailable rather than displaying it as live.

## 6. Phased implementation and acceptance gates

### Phase 0 — Identify hardware
Record the vehicle model/year from the registration documents, actual NTG generation, Road Top model/build number, MCU version, CAN-box model, wiring/interface type, and available vendor documentation. A photograph of the device's “About device” page may help. Do not infer the NTG generation from the selection menu. Do not put a full VIN in public issue text.

### Phase 1 — Offline app shell
Build the HalDo Car app shell, capability registry, profile selector, permission explanations, and simulated test fixtures. Simulation must be labelled and must never be shown as a live vehicle connection.

### Phase 2 — Connectivity
Validate Bluetooth, Wi-Fi/hotspot, GPS, microphone, speaker, and CarPlay/Android Auto hand-off separately on the actual head unit. Record device and OS versions and repeatable test steps.

### Phase 3 — Voice and navigation hand-off
Test wake/activation behavior, noise handling, language selection, timeouts, permission denial, loss of connectivity, and parked-versus-driving interaction. Navigation remains a hand-off to a supported navigation application unless a legitimate provider integration is implemented.

### Phase 4 — Read-only diagnostics
Only after identifying a compatible OBD-II adapter and vehicle protocol, validate read-only values and diagnostic codes. Test disconnects, malformed data, unsupported PIDs, stale readings, and adapter errors.

### Phase 5 — Release acceptance
Require automated tests, real-device tests, documented supported combinations, permission/privacy review, failure-path tests, and explicit release approval. A successful test on one Mercedes/head unit does not certify all vehicles.

## 7. Initial acceptance checklist

- [ ] Vehicle identity and NTG generation confirmed from reliable evidence.
- [ ] Exact Road Top model, build, MCU, CAN box, and vendor documentation recorded.
- [ ] Android host capability tested on the actual device.
- [ ] Bluetooth audio and phone routing tested independently.
- [ ] iPhone hotspot and Wi-Fi reconnect behavior tested.
- [ ] GPS source and location accuracy/availability tested.
- [ ] Microphone and speaker routing tested with the engine and cabin noise conditions considered.
- [ ] CarPlay and Android Auto hand-off tested without claiming unsupported control.
- [ ] OBD-II adapter and read-only PIDs verified, if present.
- [ ] No CAN writes or vehicle-control commands are present.
- [ ] Permission denial, disconnection, stale data, and error states tested.
- [ ] Driving UI reviewed for distraction and essential-warning visibility.
- [ ] App-specific evidence attached before release.

## 8. Current non-goals

- Autonomous or self-driving capability.
- Steering, acceleration, braking, gear, or other motion-control commands.
- Universal compatibility claims based only on vehicle year, marketing text, or menu options.
- Assuming that the original Mercedes display and aftermarket Android display can be synchronized; this requires a verified interface.
- Treating the Android 13 label or the NTG selection menu as proof of hardware identity.

**Release rule:** This document records the desired product and acceptance requirements. It does not mean the app, adapters, vehicle integration, or any listed feature has been implemented or tested.

## 9. Voice-controlled comfort features — window and cabin commands

**Requested capability:** HalDo Jarvis/K.I.T.T. should understand ordinary spoken requests such as:

- "Beifahrerfenster einen Spalt öffnen."
- "Fenster vorne rechts halb öffnen."
- "Hinten links ganz öffnen; hinten rechts geschlossen lassen."
- "Alle Fenster schließen."
- "Fenster stoppen."
- "Panoramadach kippen / öffnen / schließen" where the vehicle actually has a compatible roof system.

The command parser and the vehicle adapter are separate. Understanding a sentence is not evidence that the car can execute it.

### 9.1 Canonical window addressing

Use an explicit, vehicle-profile-specific mapping for:
- front-left
- front-right / front passenger (only after the vehicle's market/steering layout is confirmed)
- rear-left
- rear-right

"Rear windows" means both rear windows only when the user explicitly says both or "beide hinten". Never infer a different window from an ambiguous "passenger side" phrase. Ask one short follow-up if the target or amount is unclear.

### 9.2 Position semantics

The voice layer may normalize:
- "einen Spalt / ein bisschen" → a small opening target, default 10% only when the adapter supports calibrated position targets;
- "viertel" → 25%;
- "halb" → 50%;
- "drei Viertel" → 75%;
- "ganz öffnen" → 100%;
- "schließen" → 0%.

Percentages are target positions, not approximate promises. They may be offered only if the adapter reports supported per-window positioning and actual position feedback. Never imitate a position by holding a switch or relay for a guessed number of milliseconds. Motor speed, voltage, calibration and anti-trap logic vary.

If the hardware only exposes the Mercedes convenience-open / convenience-close function, expose only that exact OEM-defined group operation (usually all side windows, with optional roof behavior as described for that specific vehicle). Do not present it as individual front/rear window control.

A stop request must map to a documented cancellation/stop command supported by the same adapter. If that is absent, mark remote stop unavailable and direct the driver to the vehicle's own switch.

### 9.3 W212 evidence and safety boundary

The 2012 E-Class W212 operator's manual documents four separately selectable side-window switches on the driver's door and a rear-window override/child-safety function. It also documents SmartKey convenience opening and closing for the applicable equipment. The manual warns that anti-entrapment protection may not operate during convenience closing from the SmartKey / KEYLESS-GO. Therefore, a software imitation of that remote-close sequence is not an acceptable way to implement a voice close command.

Relevant original manufacturer references (manual and API documentation; checked 2026-12-13):
- W212 2012 Operator's Manual, "Side windows": https://static.oneweb.mercedes-benz.com/css-oom-assets/en-ca/pdf/mercedes-e-class-sedan-2012-january-w212-operators-manual-1.pdf
- Mercedes-Benz Fleet API product: https://connectivity.mercedes-benz.com/de/produkte/mercedes-benz-fleet-api
- Mercedes-Benz API developer documentation: https://developer.mercedes-benz.com/products/connect_your_business/docs

Mercedes-Benz's published Fleet API catalogue lists a "Door & Window Status" data package. Its advertised remote-command packages list door lock/unlock, driver management, preconditioning, charging management and vehicle finding; they do not list individual window opening/closing commands. Availability depends on contract, vehicle, market and activated services. A status signal is not an actuator command. Do not assume the API supports W212 or any particular NTG/head-unit combination.

### 9.4 Interlocks and fail-closed behavior

- Keep the Mercedes factory anti-entrapment, child-lock and rear-window override systems authoritative. Never bypass, patch around, or claim to replace them.
- No remote close command when occupancy, obstruction, child presence, window override state, or vehicle state is unknown.
- For any future closing feature, require a documented OEM/native actuator that retains the vehicle's safety behavior, explicit confirmation for remote/parked operation, an observable stop path, and verified status feedback. If these conditions cannot be proved, do not send the command.
- No cabin camera or AI image analysis may be used as a substitute for pinch protection or a certified occupancy sensor.
- No command may be reported as completed until the adapter returns a confirmed result. A sent command without position feedback must be labelled "sent; position unverified".
- If a signal is stale, unavailable, contradictory, or lost during an operation, stop issuing new commands and show the actual uncertainty. Do not assume a window is closed.
- Do not use timed relay pulses or undocumented CAN writes to emulate switch presses. No CAN-bus writes are in the initial release.
- For an in-motion vehicle, allow only voice operations that the verified OEM interface itself permits and that do not require visual interaction. K.I.T.T. must not override vehicle speed interlocks or require the driver to look at the screen.

### 9.5 Future adapter contract

A future `WindowControlAdapter` must separately advertise:
- vehicle/profile identity and evidence
- per-window addressability
- supported operations (open, close, stop)
- calibrated position target support, if any
- actual position/status feedback and freshness
- child-window override status, where exposed
- native anti-entrapment behavior and OEM documentation
- ignition/park/speed interlocks enforced by the vehicle
- command acknowledgement, failure and cancellation behavior

Each capability must use the existing states from section 3: `available-and-tested`, `available-but-untested`, `not-supported`, `permission-required`, `hardware-required`, `not-configured`, or `error`.

Until that adapter is implemented and tested on the exact vehicle, the current HalDo app must continue to display window control as **not configured / not verified**. It may show a planned voice-command catalogue but must not execute it.

### 9.6 Other requested comfort controls

Treat sunroof, panoramic roof, sunblinds, mirrors, seat position/heat/ventilation, climate, doors/locks, boot/tailgate, lights and horn as separate capabilities. A vehicle having one capability does not prove the others. Each requires explicit hardware evidence, native permissions, user consent, vehicle-state rules and its own tests.

Cameras may be added by the owner for specific exterior or cabin areas only through a supported, visibly enabled camera adapter. Default is no recording or cloud upload; show camera identity, field of view, local/remote state and a visible recording indicator. Camera analytics may warn about objects/traffic only within the tested sensor's limitations; it must never be treated as a safety-rated replacement for the vehicle's sensors.

### 9.7 Explicit exclusions remain

Steering, throttle, braking, gear selection, immobilizer bypass, safety-system coding, or autonomous driving remain out of scope. Driver warnings, route guidance, speed-limit/context alerts, traffic and road-closure information are assistance only and must identify their live data source and age. No feature may take authority away from the driver or the car's certified control systems.

# HalDo Router AI Pro Max Professional

**Status:** Browser-Modul und Haupt-Shell integriert; lokaler Gerätegraph für eigene Endgeräte, Router und Mesh-Knoten mit Import/Export und Profilen vorhanden. Native Funk-, SIM-, Router- und Mesh-Steuerung sowie geräteübergreifende Live-Synchronisierung sind noch nicht implementiert; keine vollständige App-Freigabe.  
**Ziel:** Eine eigenständige HalDo-App zur transparenten Analyse, Verwaltung und Optimierung autorisierter Netzwerkverbindungen.

## Leitprinzip

**Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.**

Die App darf nur Fähigkeiten anzeigen oder ausführen, die das jeweilige Betriebssystem, Gerät, Modem, Router, Netz und die erteilten Berechtigungen tatsächlich unterstützen. Keine erfundenen Signalwerte, keine simulierten Verbindungen als echte Messwerte, keine versteckten Zugriffe und keine Umgehung von Zugangsschutz.

## Produktumfang

### 1. Verbindungsübersicht
- Aktive Verbindung und Transporttyp: WLAN, Mobilfunk, Ethernet, VPN oder sonstige verfügbare Schnittstelle.
- SSID/BSSID nur soweit Betriebssystem und Berechtigungen dies freigeben; sensible Kennungen standardmäßig maskieren.
- Link-Geschwindigkeit, Frequenzband, Kanal, IPv4/IPv6, DNS, Gateway und Messzeit – jeweils nur bei verfügbarer Quelle.
- Signalstärke und Mobilfunk-Technologie nur über unterstützte native APIs; Werte mit Quelle, Einheit und Aktualitätszeit kennzeichnen.
- Getrennte Anzeige von Internet-Erreichbarkeit, lokaler Netzwerkverbindung und GPS-Positionsverfügbarkeit.

### 2. Qualitätsmessung
- Download-/Upload-Durchsatz mit klar gekennzeichnetem Testserver und Datenverbrauch.
- Latenz, Jitter, Paketverlust und Erreichbarkeit.
- Verlauf, Messhistorie und Vergleich nach Ort/Profil, sofern der Nutzer die Speicherung aktiviert.
- Keine Behauptung, ein Speedtest könne Funkempfang oder Netzkapazität dauerhaft verbessern.

### 3. Intelligente Verbindungsprofile
- Zuhause, Unterwegs, Mobilfunk, Datensparen, Leistung, Sicherheit und Notfall.
- Nutzerdefinierte Regeln mit Vorschau, Begründung und Bestätigung bei systemkritischen Änderungen.
- Automatischer Wechsel nur dort, wo die native Plattform-API und Nutzerfreigabe ihn erlauben.
- Fallback-Hinweise, wenn das Betriebssystem einen Wechsel nicht zulässt; keine stillen Versuche, Systembeschränkungen zu umgehen.

### 4. WLAN und Routerverwaltung
- Gespeicherte, vom Nutzer autorisierte Netzwerke und eigene Router verwalten.
- Verbindungsassistent für bekannte SSIDs und unterstützte Authentifizierungsarten.
- Router-Status, Firmwarestand, Gastnetz, Mesh-Knoten, Kanal und Geräteübersicht nur über dokumentierte Router-APIs, lokale Admin-Schnittstellen oder ausdrücklich verbundene Dienste.
- Keine fremden WLAN-Passwörter sammeln, erraten, knacken oder Schutzmechanismen umgehen.
- QR-Code-/Profilimport nur nach Prüfung und mit ausdrücklicher Nutzeraktion.

### 5. Mobilfunk und SIM/eSIM
- Anbieter, registrierte Mobilfunktechnologie, Roaming- und Datenstatus soweit zugänglich.
- SIM-/eSIM-Status und unterstützte Geräteinformationen; keine Auslesung geschützter Geheimnisse oder SIM-Schlüssel.
- Frequenzband-/Zellinformationen nur bei Plattformfreigabe und erforderlichen Berechtigungen.
- Netzbetreiberwahl und bevorzugte Netztechnik nur über unterstützte Systemfunktionen bzw. Carrier-Rechte.
- Keine Behauptung, die App könne ohne passende Modemhardware 5G/6G freischalten.

### 6. GPS und Satellit
- GPS/GNSS als Positionsquelle getrennt von Internetzugang behandeln.
- Unterstützte Satellitenkommunikation nur bei passender Gerätehardware, Tarif und Anbieterintegration.
- Offline-Karten/Offline-Diagnose als eigenständige Funktionen planen; GPS allein stellt keine Internetverbindung her.

### 7. Kabel, Antennen und Verstärker
- Erkennung und Diagnose kompatibler USB-/Ethernet-Adapter sowie unterstützter Router-/Repeater-Geräte.
- Hardware-Kompatibilitätsdatenbank für Modems, Antennen, Frequenzbänder, Kabel und zugelassene Verstärker.
- Keine Softwarefunktion verspricht eine physikalische Verstärkung ohne geeignete HF-Hardware.
- Keine Anleitung zu unzulässigen Mobilfunk-Repeatern oder störenden Sendeanlagen; nur rechtmäßige, zugelassene Geräte und fachgerechte Installation berücksichtigen.
- Goldkontakte, Aluminium und andere Materialien nicht als eigenständige Signalverstärker darstellen. Entscheidend sind Antennendesign, Abstimmung, Modem, Frequenz, Kabelverluste und Funkumgebung.

## Plattformarchitektur

### Gemeinsamer Kern
- Plattformneutrales Datenmodell für Verbindungen, Messwerte, Profile, Geräte und Ereignisse.
- Adapter-Schnittstelle mit Capability-Erkennung: `supported`, `permission-required`, `restricted`, `unavailable`.
- Messwerte enthalten Quelle, Zeitstempel, Einheit und Vertrauens-/Verfügbarkeitsstatus.
- Regel-Engine arbeitet nur mit tatsächlich verfügbaren Fähigkeiten.
- Lokale Speicherung standardmäßig datensparsam; Export/Löschen und Aufbewahrungsregeln vorsehen.

### Native Adapter
- **Android:** ConnectivityManager/NetworkCallback, Wi-Fi- und Telephony-APIs nach Android-Version, Berechtigungen und Herstellerbeschränkungen.
- **iOS/iPadOS:** NetworkExtension und NEHotspotConfiguration nur mit passenden Entitlements und Nutzerzustimmung; keine allgemeine Kontrolle über Mobilfunk-Netzwerkauswahl.
- **Windows:** Native Netzwerk- und WLAN-Schnittstellen; erforderliche Rechte explizit dokumentieren.
- **Linux:** NetworkManager/Netlink bzw. unterstützte Systemdienste.
- **macOS:** System- und NetworkExtension/Core WLAN-Funktionen gemäß Plattformfreigaben.
- **Web/GitHub Pages:** Nur Browserfähigkeiten wie Online-Erreichbarkeit und nutzerinitiierte Geschwindigkeitstests. Kein Zugriff auf beliebige WLAN-Scans, SIM-Modemsteuerung, Funkzellenauswahl oder Hardware-Verstärkung.

## Sicherheit und Datenschutz
- Kein Zugriff auf fremde Netzwerke ohne ausdrückliche Berechtigung.
- Zugangsdaten nie in Klartext oder Logs speichern; Geheimnisse nur in geeigneten nativen Secure-Storage-Systemen.
- Keine automatische Verbindung zu offenen, unbekannten Netzen ohne explizite Regel und Zustimmung.
- VPN/DNS-Konfigurationen nur transparent, widerrufbar und mit Plattformfreigabe.
- Standort- und Netzwerkdaten sind sensible Nutzungsdaten: lokale Verarbeitung bevorzugen, klare Einwilligung, Datenminimierung und Löschfunktion.
- Jede Aktion zeigt vorher, was geändert wird und wie die Änderung rückgängig gemacht wird.

## Geplante Module
1. Dashboard und Capability-Erkennung
2. Live-Verbindungsmonitor
3. WLAN- und Routermanager
4. Mobilfunk-/SIM-Diagnose
5. Internet-Qualitätslabor
6. Intelligente Profil- und Regel-Engine
7. GPS/GNSS- und Satellitenstatus
8. Geräte-, Kabel-, Adapter- und Repeater-Kompatibilität
9. Sicherheits- und Datenschutzcenter
10. Verlauf, Export und Diagnosebericht

## Abnahmekriterien – keine Freigabe ohne Nachweis
- App ist separat im HalDo Launcher registriert und öffnet genau eine Implementierung.
- Nicht unterstützte Funktionen werden ehrlich als nicht verfügbar angezeigt, nicht simuliert.
- Berechtigungen werden erst beim benötigten Funktionsaufruf erklärt und angefragt.
- Verbindungswechsel werden nur mit nativer Unterstützung und nachvollziehbarer Nutzerfreigabe ausgeführt.
- Messwerte sind reproduzierbar, mit Einheiten/Quelle/Zeitstempel versehen und gegen Offline-/Fehlerfälle getestet.
- Keine Zugangsdaten oder privaten Netzwerkkennungen in Logs.
- Tests auf realen unterstützten Geräten und Plattformen; Browser-Demo zählt nicht als Nachweis nativer Modem-/WLAN-Steuerung.
- Launcher-, Registry-, Persistenz-, Sicherheits-, Fehler- und Regressionstests bestanden.
- Erst danach Status von „Planung“ auf „implementiert“ und anschließend auf „freigegeben“ ändern.

## Recherche-Grundlagen
- Android Connectivity: https://developer.android.com/develop/connectivity/network-ops/reading-network-state
- Android Wi-Fi infrastructure: https://developer.android.com/develop/connectivity/wifi/wifi-infrastructure
- Apple NetworkExtension: https://developer.apple.com/documentation/networkextension
- Apple Wi-Fi configuration: https://developer.apple.com/documentation/networkextension/wi-fi-configuration
- ITU IMT-2030 / 6G framework: https://www.itu.int/en/ITU-R/Documents/FAQ-IMT-2024.pdf

## Nächste technische Schritte
1. Native Plattformziele und tatsächlich vorhandene Geräte-/Adapterfähigkeiten festlegen.
2. Gemeinsames Datenmodell und Capability-Adapter implementieren.
3. Erste echte, sichere Messfunktionen bauen und automatisiert testen.
4. Erst danach Router-/WLAN-Konfiguration und Mobilfunkadapter ergänzen.

## Umsetzungsstand auf `main`

### Browser-/Haupt-Shell-Stufe
- `network-core.js`: gemeinsames Capability-Modell, Adapter-Registrierung, browserseitiger Online-/Offline-Status und vorsichtige Verbindungs-Empfehlung.
- `haldo-router-ai-pro.js`: eigene HalDo-Oberfläche, Geräteinventar für vom Nutzer eingetragene eigene Geräte, Profilpräferenzen, freiwillige Geolocation-Abfrage, Capability-Diagnose sowie JSON-Import/-Export zum manuellen Übertragen des Inventars.
- `index.html`: beide Module werden separat geladen; App-ID `router-ai-pro` ist im Launcher und in der N-Kategorie registriert.
- `scripts/test-router-ai-pro-main.mjs`: Playwright-Prüfung für Launcher, Registry, Geräteanlage/-bearbeitung/-entfernung, URL-Validierung, Profile, Capability-Grenzen und keine ungefragte Standortabfrage.

**Grenze:** Das Geräteinventar ist in dieser Stufe eine lokale, nutzergepflegte Liste. Es erkennt oder konfiguriert keine Geräte im Netzwerk, meldet keine echten Routermetriken und synchronisiert nicht über mehrere Endgeräte. Die browserseitige Online-Angabe ist kein verifizierter Internetzugriff. Native Fähigkeiten sind ohne passende Adapter nicht verfügbar.

### Plattformadapter – technische Zielmatrix

| Plattform | Primäre Integration | wichtige Einschränkungen |
|---|---|---|
| Android | `ConnectivityManager`, `NetworkCallback`, `NetworkCapabilities`, passende Wi-Fi-/Telephony-APIs | Rechte und einzelne Funktionen hängen von Android-Version, Hersteller, Standort-/Nearby-Wi-Fi-Freigaben und privilegierten APIs ab. |
| iOS/iPadOS | `NetworkExtension`, `NEHotspotConfigurationManager`, bei Bedarf Multipath | WLAN-Konfigurationen benötigen Nutzerautorisierung und passende Entitlements; keine allgemeine freie Funkzellenauswahl. |
| macOS | `NetworkExtension`, Core WLAN | Funktionen und Entitlements unterscheiden sich von iOS. |
| Windows | Native Wi-Fi API (`wlanapi.h`), WLAN-Benachrichtigungen, Windows-Netzwerkschnittstellen | WLAN-Scans und -Abfragen können genaue Standortfreigabe erfordern. |
| Linux | NetworkManager D-Bus, Geräte-/ActiveConnection-/AccessPoint-Schnittstellen | Aktive Scans und Änderungen unterliegen NetworkManager-Berechtigungen/Polkit. |
| Web | Browser Network Information API, Online-/Offline-Ereignisse, Geolocation nach Nutzeraktion | Keine allgemeine WLAN-Suche, SIM-/Mobilfunksteuerung, Routeradministration oder LAN-Geräteinventur. |

### Offizielle Plattformquellen
- Android Netzwerkzustand und NetworkCallback: https://developer.android.com/develop/connectivity/network-ops/reading-network-state
- Apple NetworkExtension: https://developer.apple.com/documentation/networkextension
- Apple WLAN-Konfiguration und Nutzerautorisierung: https://developer.apple.com/documentation/networkextension/wi-fi-configuration
- Microsoft Native Wi-Fi API: https://learn.microsoft.com/en-us/windows/win32/nativewifi/about-the-native-wifi-api
- Microsoft WLAN-Standortfreigaben: https://learn.microsoft.com/de-de/windows/win32/nativewifi/wi-fi-access-location-changes
- NetworkManager D-Bus API: https://networkmanager.dev/docs/api/latest/spec.html
- ITU IMT-2030-Rahmen: https://www.itu.int/rec/R-REC-M.2160

## Noch offen vor einer nativen Freigabe
1. Android-Kotlin-Adapter implementieren und auf realen Geräten mit echten Berechtigungszuständen testen.
2. Windows-Adapter implementieren und WLAN-/Standortfreigabe sowie Fehlerfälle testen.
3. Apple- und Linux-Adapter mit ihren jeweiligen Signing-, Entitlement- und Systemberechtigungen ergänzen.
4. Authentifizierte Router-/Mesh-Adapter pro Hersteller bzw. dokumentiertem Standard hinzufügen; Geheimnisse ausschließlich in Secure Storage.
5. Geräteübergreifende Synchronisation nur über einen ausdrücklich aktivierten, abgesicherten HalDo-Dienst mit Konflikt- und Löschregeln ergänzen.
6. Hardwarekompatibilität, Datenminimierung, Offline-Verhalten, Regression und echte Browser-/Native-Tests nachweisen.

**Status nach dem ersten Code-Schritt: Browser-Modul integriert; native Hardwaresteuerung, automatische Verbindungsauswahl, LAN-Erkennung und Cloud-Synchronisierung nicht freigegeben.**

### Browser-Testnachweis
- GitHub Actions: **25/25 Router-/Device-Hub-/Cyborg-/K.I.T.T.-/Kamera-Prüfschritte bestanden** auf Code-Test-Commit `4affa5c19009fa9cffcba77e63096453138e7639`.
- Vollständiger Lauf einschließlich Live-Pages-Smoke, Registry-/Abnahme-/A–Z- und System-Center-Regression: https://github.com/haldoaios-Official/HalDo/actions/runs/47254109564
- Erfolgreiche GitHub-Pages-Bereitstellung desselben Code-Teststands: https://github.com/haldoaios-Official/HalDo/actions/runs/47254108966
- Geprüft wurden Haupt-Shell/Launcher, Registry und A–Z, Router-/Mesh-/Laptop-Gerätegraph, Zyklusvermeidung, LocalStorage-Sanitization, JSON-Import/-Export, Device-Hub-Aktionsrechte, Jarvis read-only Skills, Living-Identity-/Cyborg-Avatarzustände, K.I.T.T.-Fahrzeug-/Wartungsprofil, Kamera-Inventar, sichere URL-Validierung und keine ungefragte Standortabfrage.
- Der Pages-Smoke-Test bestätigte HTTP 200 für Network Core, Device Hub, Jarvis Bridge, K.I.T.T. und Security Camera sowie das Öffnen aller drei Geräte-Apps.
- Router AI und K.I.T.T. steuern die echte `H.LivingIdentity`-Schnittstelle ausschließlich für erlaubte visuelle Zustände; unbekannte Zustände werden abgewiesen. Dieser Avatar-Zugriff erteilt keine Netzwerk-, Fahrzeug- oder Kamerarechte.
- Dieser begrenzte Test belegt ausschließlich die genannten Browserabläufe; native Funk-, SIM-, Router-, Mesh- und Geräte-Steuerung ist damit nicht nachgewiesen.

## Implementierte Browser-Stufe

- Inventar für Router, Mesh-Systeme, Access Points, Repeater, Switches, Modems, NAS, Smartphones/Tablets, PCs/Laptops, Smart-TVs, IoT-Geräte, Drucker und Netzwerkadapter.
- Geräte-Metadaten: Hersteller, Modell, Standort, Verbindungsart und gewünschtes Verwaltungsprotokoll.
- Manuelle Topologie-Zuordnungen zwischen Endgeräten, Mesh-Knoten und übergeordneten Netzwerkgeräten; zyklische Elternbeziehungen werden vor dem Speichern abgewiesen.
- Löschen eines übergeordneten Geräts entfernt nicht seine Kinder, sondern löscht nur verwaiste Elternzuordnungen.
- JSON-Import/-Export erhält gültige Gerätebeziehungen, lehnt unsichere Verwaltungsadressen ab und normalisiert Datensätze auf eine Positivliste erlaubter Felder; unbekannte Eigenschaften wie Passwort-/API-Key-Felder werden entfernt.
- Die Oberfläche markiert alle manuell erfassten Einträge als **nicht live verifiziert**.

Diese Funktion ist ein persönliches, lokales Inventar mit manueller Topologie. Sie ist noch keine automatische LAN-Erkennung, kein Pairing und keine zentrale Synchronisierung über mehrere Geräte.
 
## Architektur für zentrale Geräteverwaltung

Die verbindliche Geräte-Hub- und Adapterarchitektur steht in [DEVICE_HUB_ARCHITECTURE.md](./DEVICE_HUB_ARCHITECTURE.md). Sie trennt das lokale Inventar von wirklich gepaarten und live erreichbaren Geräten, definiert standort- und meshfähige Geräteknoten, Sicherheitsanforderungen für die geräteübergreifende Synchronisierung und die Adapterstrategie für USP/TR-369, AVM TR-064, UniFi, OpenWrt ubus und SNMPv3.

Derzeit gibt es **keine Live-Paarung, keine Cloud-Synchronisierung und keine Router- oder Mesh-Fernsteuerung**. Diese Teile benötigen einen authentifizierten HalDo-Dienst oder einen installierten nativen Agenten und eine kompatible Router-Schnittstelle.


## Gemeinsamer Geräte-Hub und Parallelbetrieb WLAN + Hotspot

- Die Haupt-Shell lädt jetzt den gemeinsamen `HalDo Device Hub`, die read-only Jarvis-/Voice-Brücke sowie die getrennten K.I.T.T.- und Security-Camera-Module.
- Der Router-AI-Tab **HalDo AI · Geräte-Hub** zeigt alle registrierten Module und unterscheidet den Modulstatus von echtem Hardware-Pairing.
- Die Netzwerk-Capability `wifiStationHotspotConcurrency` zeigt, ob ein nativer Adapter parallelen WLAN-Client- und Access-Point-/Hotspot-Betrieb nachgewiesen hat. Im Browser bleibt diese Fähigkeit **nicht verfügbar**.
- K.I.T.T. zeigt dieselbe Capability, damit die Verbindung eines Fahrzeugs über WLAN und das gleichzeitige Bereitstellen eines eigenen Hotspots nicht als universell verfügbar ausgegeben wird.
- Diese Kombination hängt von WLAN-Chip, Firmware, verfügbaren Funkinterfaces, Band-/Kanal-Kombination und Betriebssystemfreigaben ab. Ist sie nicht unterstützt, ist ein separater mobiler Router/Hotspot der sichere Alternativpfad.

Verbindliche Details: [Device Hub – Network Concurrency](../device-hub/NETWORK_CONCURRENCY_AND_CONNECTED_DEVICES.md).


## Android capability probe – first native source module

A separate Android library now lives at `HalDo/native/android/wifi-capability-adapter/`. It queries Android's public STA/AP capability API on API 30+ and reports only a platform capability result. It does not activate a hotspot, inspect active networks, or prove that Wi-Fi backhaul and hotspot are running concurrently.

The module is not yet attached to the browser shell or a shipped Android host. Until a trusted native bridge is implemented and tested on a real device, Router AI and K.I.T.T. must continue to show browser capability as unavailable. Build and mapping tests are tracked by [the Android adapter workflow](../../.github/workflows/validate-android-device-adapter.yml).


## Verbindliche Produktplanung

Die vollständige Router-/WLAN-/Hotspot-/Geräte-Zielbeschreibung und das gemeinsame HalDo-Ökosystem stehen in [HALDO_MASTERPLAN.md](../../../HALDO_MASTERPLAN.md) Abschnitt 16 sowie [HALDO_PRODUCT_ROADMAP_BACKLOG.md](../../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md) Abschnitt 17. Die tatsächliche Freigabe richtet sich nach [HALDO_APP_ACCEPTANCE_GATE.md](../../../docs/HALDO_APP_ACCEPTANCE_GATE.md). Geplante Routerfunktionen dürfen nicht als verfügbar angezeigt werden, bevor der passende native oder Router-Adapter sie real nachweist.

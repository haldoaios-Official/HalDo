# HalDo App-Module

Hier liegen die eigenständigen App-Quellen nach stabiler App-ID gruppiert. Jeder Unterordner besitzt genau eine aktive Implementierung sowie nur die tatsächlich benötigten Worker-/Hilfsdateien.

Die Haupt-Shell ist die Repository-Root-Datei `index.html`. Da der App-Quellordner selbst im Repository unter `HalDo/apps/` liegt, lauten die tatsächlichen Script-URLs in `index.html` `./HalDo/apps/<app-id>/<datei>.js` (nicht `./apps/...`). Gemeinsame Root-Dateien wie `project-catalog.json` und `app-acceptance-evidence.json` bleiben dagegen direkt neben `index.html`.

- `arztbuch/` – eigenständiges verschlüsseltes Arztbuchmodul (v154.3.0); bestehender AES-GCM-Tresor und Daten-Key bleiben stabil
- `music-studio-pro/` – Musikstudio und lokale Projekt-Portabilität
- `emoji-pro/` – HalDo Emoji Pro Max mit persönlichen Porträts, mehrstufigen Sticker-Szenen und Chat-Übergabe
- `video-studio-pro/` – Videostudio
- `system-center/` – zentrales App-Inventar, A–Z-Navigation und technische Systemdiagnose
- `jarvis/` – eigenständiger Sprach-/Skill-Assistent mit Freigabestufen
- `router-ai-pro/` – HalDo Router AI Pro Max Professional: Network Core, lokales Geräteinventar, WLAN-/Hotspot-Fähigkeitsstatus und gemeinsamer Device-Hub-Einstieg; native Steuerung bleibt adapterabhängig
- `device-hub/` – gemeinsam genutzte, capability-gated App-/Adapter-Registrierung mit read-only Jarvis-/Voice-Brücke
- `car-kitt/` – HalDo Car K.I.T.T. AI Pro Max: Fahrzeugprofile und lokale Servicehistorie; keine simulierte Live-Telemetrie
- `security-camera-ai-pro/` – HalDo Überwachungskamera AI Pro Max: autorisierte Kamera-Metadaten und sichere Protokollplanung; kein vorgetäuschter Stream
- `gallery/` – HalDo Foto-Galerie Pro: lokale IndexedDB-Bildbibliothek mit Bildimport, Signaturprüfung, Vorschau, Suche, Download, Löschen und Migration älterer HalDo-Kamera-Fotos
- `fitness/` – Fitness Pro mit Training, manueller Schritte-/Wassererfassung, Gewicht, Verlauf und lokalem JSON-/CSV-Export
- `travel/` – gemeinsamer Reiseplaner und Packlisten: Reisen mit Zeiträumen/Notizen/Budget, Stopps und Kosten, mehrere reisegebundene Packlisten, Vorlagen, eigene Gegenstände und JSON-Export; nutzt weiterhin die alten HalDo-Store-Schlüssel
- `qr/` – gemeinsamer lokaler QR-Renderer mit den vorhandenen IDs `qr` (QR Studio: Text, URL, WLAN, Kontakt, E-Mail, SMS, Geo) und `qr-sticker` (bis zu 12 druckbare Sticker); keine QR-Payload-Übertragung und keine neue Registry-ID
- `ezidi/` – HalDo Êzîdî Pro Max Professional: eigenständige Quellen-/Kultur-App mit Unicode-Zeichen, Schrift-/Regionalgeschichte, 72-Milet-/Ferman-Einordnung, Logo-/Flaggenentwürfen und Quellenbibliothek; bestehende App-ID `ezidi` bleibt erhalten

Neue Apps werden erst nach Bestands-/Duplikatprüfung und einer getesteten Launcher-Integration ergänzt. Ein Registry-Eintrag oder eine Browser-Oberfläche allein gilt ausdrücklich nicht als vollständige native Netzwerksteuerung oder als vollständig freigegebene App.

 
Die drei verbundenen Geräte-Module teilen denselben `H.DeviceHub`-Vertrag. Router-/Kamera-/Fahrzeugdaten bleiben im jeweiligen Modul. Jarvis erhält nur lesenden Statuskontext; Fernsteuerungen und gerätekritische Aktionen bleiben bis zu geprüften nativen Adaptern gesperrt.


## Gemeinsame Ökosystem-Architektur

Die verbindlichen Anforderungen stehen in [HALDO_MASTERPLAN.md – Gesamtvision und Geräteökosystem](../../HALDO_MASTERPLAN.md) und im [HALDO_PRODUCT_ROADMAP_BACKLOG.md – vollständige Detailanforderungen](../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md).

Der Shared Device Hub ist ein Dienst, nicht eine App. Router AI, K.I.T.T. und Überwachungskamera bleiben eigenständige Apps mit je eigener ID und eigenen Fachdaten. Jarvis kann nur die Daten und Aktionen verwenden, die ein konkreter Adapter mit passenden Rechten bereitstellt. Avatar-Status, App-Registrierung oder eine native Capability-Abfrage sind kein Beweis für eine tatsächliche Geräteverbindung.

Der Android-Probe-Code befindet sich außerhalb der Browser-App-Module unter `HalDo/native/android/wifi-capability-adapter/`; er darf nicht mit dem Browser-Code oder einem ausgelieferten Android-Host verwechselt werden.




**Arztbuch:** Die kanonische aktive App-Quelle liegt jetzt unter `HalDo/apps/arztbuch/haldo-arztbuch.js`. Die Haupt-Shell lädt sie nach dem bestehenden v154-Kern. Der verschlüsselte Tresor verwendet weiter `haldo_v154_arztbuch_encrypted_vault`; die Legacy-Root-Datei `arztbuch.js` wird nicht als zweite aktive Implementierung geladen. Die vorhandenen Vault-/Patienten-/Falltests bleiben verpflichtend.

**3D Anatomie:** Der kanonische App-Ordner ist `HalDo/apps/anatomy/`; `haldo-anatomy.js` ist die einzige aktive Implementierung und wird synchron an der bisherigen Stelle aus der Haupt-Shell geladen. Die Anatomie zeigt derzeit die ausgewiesenen Teilmodelle und ausgewählte Human-Atlas-Strukturen; vollständige Körper-, Organ-, Weichteil-, weibliche sowie altersgerechte Profile und das abschließende Lizenzmanifest bleiben offen.

## Weitere Fach-Masterpläne

- Welcome/Living Identity und persönliche HalDo-Bild-/Voice-Integration: `../../docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md`
- Vollständige 3D-Anatomie und Modell-/Lizenzkatalog: `../../docs/HALDO_3D_ANATOMY_MASTERPLAN.md`
- Musikstudio, DAW, KI-Songgenerierung, Instrumente und Sprachen: `../../docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md`
- Gesamt-Roadmap mit allen Apps und Geräteverbindungen: `../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md`

Die zentralen Dienste bleiben geteilt; jede App behält ihre eigene ID, Fachdaten und Abnahmetests. Die persönliche Living Identity kann konsistent in Apps auftreten, erhält dadurch aber keine fremden Daten-/Geräteberechtigungen.


- Persönliche Bildidentität, HalDo Clone Pro Max, Voice Clone und Mehrsprachenplan: `../../docs/HALDO_CLONE_PRO_MAX_MASTERPLAN.md`
- Welcome, goldener Engel, persönliche Fotos und gemeinsame Voice-Engine: `../../docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md`

Die Legacy-Seite `haldo-clone.html` ist als vorhandener Standalone-Einstieg dokumentiert, aber nicht als vollständig integrierte Registry-App freigegeben. Die bestehende Voice-ID und die Legacy-Cloud-/Provider-Key-Pfade sind kein Nachweis einer verifizierten eigenen Stimme oder einer sicheren Produktionsverbindung.

- `developer-workbench/` – die einzige kanonische Entwickler-App mit stabiler Registry-ID `devtools`; Projektinventur (read-only), Registry-/Dateiduplikat-Prüfung, vorhandene Code-/Terminal-/API-/Debug-Werkzeuge und lokale Notizsicherung. Code-Editor, Terminal, API-Tester und Debugger bleiben Unterwerkzeuge; es gibt keine parallelen A–Z-App-IDs.

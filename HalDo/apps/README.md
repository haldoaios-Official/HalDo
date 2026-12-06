# HalDo App-Module

Hier liegen die eigenständigen App-Quellen nach stabiler App-ID gruppiert. Jeder Unterordner besitzt genau eine aktive Implementierung sowie nur die tatsächlich benötigten Worker-/Hilfsdateien.

Die Haupt-Shell ist die Repository-Root-Datei `index.html`. Da der App-Quellordner selbst im Repository unter `HalDo/apps/` liegt, lauten die tatsächlichen Script-URLs in `index.html` `./HalDo/apps/<app-id>/<datei>.js` (nicht `./apps/...`). Gemeinsame Root-Dateien wie `project-catalog.json` und `app-acceptance-evidence.json` bleiben dagegen direkt neben `index.html`.

- `music-studio-pro/` – Musikstudio und lokale Projekt-Portabilität
- `video-studio-pro/` – Videostudio
- `system-center/` – zentrales App-Inventar, A–Z-Navigation und technische Systemdiagnose
- `jarvis/` – eigenständiger Sprach-/Skill-Assistent mit Freigabestufen
- `router-ai-pro/` – HalDo Router AI Pro Max Professional: Network Core, lokales Geräteinventar, WLAN-/Hotspot-Fähigkeitsstatus und gemeinsamer Device-Hub-Einstieg; native Steuerung bleibt adapterabhängig
- `device-hub/` – gemeinsam genutzte, capability-gated App-/Adapter-Registrierung mit read-only Jarvis-/Voice-Brücke
- `car-kitt/` – HalDo Car K.I.T.T. AI Pro Max: Fahrzeugprofile und lokale Servicehistorie; keine simulierte Live-Telemetrie
- `security-camera-ai-pro/` – HalDo Überwachungskamera AI Pro Max: autorisierte Kamera-Metadaten und sichere Protokollplanung; kein vorgetäuschter Stream
- `gallery/` – HalDo Foto-Galerie Pro: lokale IndexedDB-Bildbibliothek mit Bildimport, Signaturprüfung, Vorschau, Suche, Download, Löschen und Migration älterer HalDo-Kamera-Fotos
- `fitness/` – HalDo Fitness Pro: Trainingsprotokoll, manuelle Schritte-/Wassererfassung, Gewichtstagebuch, BMI-Rechenwert und JSON-/CSV-Export; lokaler Speicher
- `arztbuch/` – HalDo Arztbuch Pro Max Professionell: eigenständiges Patienten-/Fallmanagement mit lokal verschlüsseltem Tresor, Terminen, Medikamenten, Allergien, Labor-/Vitalwertdokumentation, Pflege, Dokumenten, Überweisungen, Einwilligungen und Impfungen

Neue Apps werden erst nach Bestands-/Duplikatprüfung und einer getesteten Launcher-Integration ergänzt. Ein Registry-Eintrag oder eine Browser-Oberfläche allein gilt ausdrücklich nicht als vollständige native Netzwerksteuerung oder als vollständig freigegebene App.

 
Die drei verbundenen Geräte-Module teilen denselben `H.DeviceHub`-Vertrag. Router-/Kamera-/Fahrzeugdaten bleiben im jeweiligen Modul. Jarvis erhält nur lesenden Statuskontext; Fernsteuerungen und gerätekritische Aktionen bleiben bis zu geprüften nativen Adaptern gesperrt.


## Gemeinsame Ökosystem-Architektur

Die verbindlichen Anforderungen stehen in [HALDO_MASTERPLAN.md – Gesamtvision und Geräteökosystem](../../HALDO_MASTERPLAN.md) und im [HALDO_PRODUCT_ROADMAP_BACKLOG.md – vollständige Detailanforderungen](../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md).

Der Shared Device Hub ist ein Dienst, nicht eine App. Router AI, K.I.T.T. und Überwachungskamera bleiben eigenständige Apps mit je eigener ID und eigenen Fachdaten. Jarvis kann nur die Daten und Aktionen verwenden, die ein konkreter Adapter mit passenden Rechten bereitstellt. Avatar-Status, App-Registrierung oder eine native Capability-Abfrage sind kein Beweis für eine tatsächliche Geräteverbindung.

Der Android-Probe-Code befindet sich außerhalb der Browser-App-Module unter `HalDo/native/android/wifi-capability-adapter/`; er darf nicht mit dem Browser-Code oder einem ausgelieferten Android-Host verwechselt werden.




**3D Anatomie:** Der kanonische App-Ordner ist `HalDo/apps/anatomy/`; `haldo-anatomy.js` ist die einzige aktive Implementierung und wird synchron an der bisherigen Stelle aus der Haupt-Shell geladen. Das Modul erhält den Arztbuch-Einstieg als Legacy-Kompatibilitätsalias; ein separates kanonisches Arztbuch-Modul ist damit noch nicht hergestellt. Die aktive Anatomie zeigt derzeit nur 11 ausgewählte Wirbelsäulen-Knochenmodelle; Organ-Karten sind Text. Vollständige Körper-, Organ-, Weichteil-, weibliche sowie altersgerechte Profile und Lizenzmanifest bleiben offen.

## Weitere Fach-Masterpläne

- Welcome/Living Identity und persönliche HalDo-Bild-/Voice-Integration: `../../docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md`
- Vollständige 3D-Anatomie und Modell-/Lizenzkatalog: `../../docs/HALDO_3D_ANATOMY_MASTERPLAN.md`
- Musikstudio, DAW, KI-Songgenerierung, Instrumente und Sprachen: `../../docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md`
- Gesamt-Roadmap mit allen Apps und Geräteverbindungen: `../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md`

Die zentralen Dienste bleiben geteilt; jede App behält ihre eigene ID, Fachdaten und Abnahmetests. Die persönliche Living Identity kann konsistent in Apps auftreten, erhält dadurch aber keine fremden Daten-/Geräteberechtigungen.


- Persönliche Bildidentität, HalDo Clone Pro Max, Voice Clone und Mehrsprachenplan: `../../docs/HALDO_CLONE_PRO_MAX_MASTERPLAN.md`
- Welcome, goldener Engel, persönliche Fotos und gemeinsame Voice-Engine: `../../docs/HALDO_WELCOME_LIVING_IDENTITY_MASTERPLAN.md`

Die Legacy-Seite `haldo-clone.html` ist als vorhandener Standalone-Einstieg dokumentiert, aber nicht als vollständig integrierte Registry-App freigegeben. Die bestehende Voice-ID und die Legacy-Cloud-/Provider-Key-Pfade sind kein Nachweis einer verifizierten eigenen Stimme oder einer sicheren Produktionsverbindung.

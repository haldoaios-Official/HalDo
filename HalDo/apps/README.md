# HalDo App-Module

Hier liegen die eigenständigen App-Quellen nach stabiler App-ID gruppiert. Jeder Unterordner besitzt genau eine aktive Implementierung sowie nur die tatsächlich benötigten Worker-/Hilfsdateien.

- `music-studio-pro/` – Musikstudio und lokale Projekt-Portabilität
- `video-studio-pro/` – Videostudio
- `system-center/` – zentrales App-Inventar, A–Z-Navigation und technische Systemdiagnose
- `jarvis/` – eigenständiger Sprach-/Skill-Assistent mit Freigabestufen
- `router-ai-pro/` – HalDo Router AI Pro Max Professional: Network Core, lokales Geräteinventar, WLAN-/Hotspot-Fähigkeitsstatus und gemeinsamer Device-Hub-Einstieg; native Steuerung bleibt adapterabhängig
- `device-hub/` – gemeinsam genutzte, capability-gated App-/Adapter-Registrierung mit read-only Jarvis-/Voice-Brücke
- `car-kitt/` – HalDo Car K.I.T.T. AI Pro Max: Fahrzeugprofile und lokale Servicehistorie; keine simulierte Live-Telemetrie
- `security-camera-ai-pro/` – HalDo Überwachungskamera AI Pro Max: autorisierte Kamera-Metadaten und sichere Protokollplanung; kein vorgetäuschter Stream

Neue Apps werden erst nach Bestands-/Duplikatprüfung und einer getesteten Launcher-Integration ergänzt. Ein Registry-Eintrag oder eine Browser-Oberfläche allein gilt ausdrücklich nicht als vollständige native Netzwerksteuerung oder als vollständig freigegebene App.

 
Die drei verbundenen Geräte-Module teilen denselben `H.DeviceHub`-Vertrag. Router-/Kamera-/Fahrzeugdaten bleiben im jeweiligen Modul. Jarvis erhält nur lesenden Statuskontext; Fernsteuerungen und gerätekritische Aktionen bleiben bis zu geprüften nativen Adaptern gesperrt.

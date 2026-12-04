# HalDo Jarvis AI Pro Max

Eigenständiges Jarvis-App-Modul innerhalb der gemeinsamen HalDo-Haupt-Shell.

## Laufzeit

- Kanonische Quelle: `haldo-jarvis.js`
- Shell-Einbindung: `/index.html` lädt `./apps/jarvis-ai-pro-max/haldo-jarvis.js`
- Stabile App-ID: `jarvis`
- Kategorie: A
- Gemeinsame Dienste: HalDo Registry, zentraler Launcher, Voice Hub, Fenster- und Storage-Dienste

## Nachgewiesener Funktionsumfang

- Eigene Jarvis-Oberfläche mit Übersicht, Befehlen, Fähigkeiten, Sitzungsaktivität und Einstellungen
- Lokale Hilfe- und Statusbefehle
- Öffnen bestehender HalDo-Apps über den zentralen Launcher
- Skills mit getrennten Risikostufen `safe`, `confirm` und `blocked`
- Gemeinsame Sprachausgabe über den HalDo Voice Hub

## Grenzen

Dieses Modul beweist kein vollständiges freies KI-Backend, kein autonomes Agentensystem und keine Windows-Administrator- oder Smart-Home-Steuerung. Externe Dienste benötigen eine gesicherte Backend-Verbindung. Bestehende HalDo-Apps bleiben Eigentümer ihrer Fachdaten.

## Migration

Die Migration verschiebt die vorhandene aktive Implementierung ohne Änderung der App-ID, der Skill-API oder der bestehenden Datenverträge. Tests und Shell-Pfade werden gemeinsam aktualisiert. Die Migration allein bedeutet keine vollständige Produktabnahme von Jarvis.

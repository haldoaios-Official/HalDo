# HalDo Jarvis AI Pro Max — A–Z Masterplan und Funktionsnachweis

**Produkt-ID:** `jarvis`  
**Produktname:** HalDo Jarvis AI Pro Max  
**Zielbereich:** A — HalDo AI & Assistant  
**Prüfdatum:** 03.12.2026  
**Repository:** `haldoaios-Official/HalDo`  
**Status:** Eigene App-Identität und erster lokaler Steuerkern. Noch keine vollständige Jarvis-Abnahme.

## 1. Produktdefinition

HalDo Jarvis ist der eigenständige persönliche Assistent innerhalb von HalDo AI OS Pro Max. Er soll Sprache, Text, App-Steuerung, freigegebene Skills, lokale Informationen, Wissen, Kommunikation und kontrollierte externe Integrationen in einer nachvollziehbaren Bedienoberfläche zusammenführen.

Jarvis ist **nicht** nur ein anderes Gesicht des Cyborg-Avatars und **nicht** bloß eine zweite Kopie des Voice Hubs. Die Rollen bleiben getrennt:

- **HalDo Jarvis AI Pro Max:** Assistent, Befehlszentrale, Skill-Router, Kontext- und Berechtigungsmanager.
- **HalDo Voice Hub:** gemeinsamer Sprachtransport für Spracherkennung, Sprachausgabe, Diktat und Sprachbefehle.
- **HalDo AI Voice Core Pro:** gemeinsame Stimm-/Sprach-Einstellungen und Sprachprobenverwaltung.
- **Living HalDo AI / Cyborg:** visuelle Avatar-Präsenz, Mimik und Darstellung; kann Jarvis repräsentieren, erhält aber nicht automatisch zusätzliche Rechte.
- **HalDo System Center:** technische Diagnose und App-/Systeminventar; Jarvis darf Status lesen, aber keine Prüfungen als bestanden ausgeben, die nicht wirklich gelaufen sind.

## 2. Verifizierter Ausgangsbestand auf main

Bereits vorhanden und als wiederverwendbare Grundlage identifiziert:

1. `H.Registry.featured` und `H.Launch` für stabile App-IDs und App-Start.
2. `H.Master.getCategoryApps('A')` für die A–Z-Zuordnung.
3. `H.Win.open` für eigene Jarvis-Fenster.
4. `H.Store` für namespaced lokale Einstellungen.
5. `H.VoiceHub` für Spracheingabe, Sprachausgabe, Vorlesen, Diktat, Stopp und zentrale Sprachbefehle.
6. `H.AppVoice.command` als gemeinsame Schnittstelle für Sprachbefehle.
7. `H.LivingAvatar` als getrennte Human-/Cyborg-Präsenz.
8. `H.SystemV157.routes()` als überprüfbare Liste des zentralen Launch-Dispatchers.
9. Ein optionaler HTTPS-AI-Backend-Endpunkt in den vorhandenen Voice-Hub-Einstellungen. Ein eingetragener Endpunkt ist noch kein Verbindungsnachweis.

**Bisherige Lücke:** „Jarvis“ wurde in der Sprachsteuerung auf die Cyborg-Avatar-Oberfläche umgeleitet. Es gab keine eigenständige Registry-ID `jarvis`, keinen eigenen App-Launcher, keinen eigenen Skill-Vertrag und keine app-spezifische Browserabnahme.

## 3. Funktionsumfang A–Z

| Buchstabe | Geplante Jarvis-Fähigkeit | Erforderlicher Nachweis |
|---|---|---|
| A | Assistant Core, App-Start, Kontext, Absichtserkennung, Antwortsteuerung | Befehlsketten, Fehler- und Fallbacktests |
| B | Browser-Assistent, Lesehilfe, sichere Suche und Lesezeichen | Nur freigegebene Browser-/Search-Adapter; keine fremden Sitzungen auslesen |
| C | Kalender, Kontakte, Kommunikation und Anrufvorbereitung | Berechtigter App-Adapter; Versand/Anruf nur mit Bestätigung |
| D | Dokumente, Daten, Geräteübersicht und Dateiaktionen | Nur Nutzerdateien mit Picker/Permissions; kein stiller Vollzugriff |
| E | E-Mail, Ereignisse und Erinnerungen | Entwürfe lokal; Versand oder externe Änderung mit Bestätigung |
| F | Dateien, Formate, Finanzen und Formulare | Namespaces, Validierung, Export-/Importtests; keine Bankaktion ohne Provider |
| G | Goals, Tagesplanung, Gruppen und Geofunktionen | Kalender-/Tasks-Adapter; Standort nur nach ausdrücklicher Freigabe |
| H | Home Assistant, Smart Home, Health-Kontext | Nur angebundene und authentifizierte Adapter; medizinische Entscheidungen bleiben ausgeschlossen |
| I | Integrationen, IoT, Identität und Skills | Capability-Manifest, Authentifizierung, Adapter-Health und Widerruf |
| J | Jarvis Memory, Journal, Wissensbasis und Verlauf | Opt-in, Datenexport/-löschung, getrennte App-Datenräume |
| K | Knowledge, Code-Hilfe, Kamera-/Mikrofon-Steuerung | Kein beliebiger Code; Medienberechtigungen pro Nutzung |
| L | Lernen, Sprachen, Übersetzung und Live-Dolmetschen | Sprach-/Qualitätstests, Provider klar ausweisen |
| M | Musik, Medien, Meetings und Nachrichten | Vorhandene Studio-/Media-Apps über stabile App-IDs ansprechen |
| N | Navigation, Netzwerk und Notifications | Keine Standort-/Netzwerkaktionen ohne passende Rechte |
| O | OS-Fenster, Apps, Ordnung und persönliche Workflows | Browser-Sandbox respektieren; keine behauptete Windows-Admin-Steuerung |
| P | Privacy, Profile, Permissions und Präferenzen | Least Privilege, nachvollziehbare Zustimmungen und Widerruf |
| Q | Quick Actions, Warteschlangen und Routinen | Idempotenz, Abbruch, Status und Rollback |
| R | Recherche, Erinnerungen, Reisen und Zusammenfassungen | Quellenbezug und Trennung von Recherche/Meinung |
| S | Smart Home, Security und Sprache | Geräte-Aktionen mit Risiko-/Bestätigungsstufe |
| T | Tasks, Timer, Zeitpläne und Übersetzung | Bestehende HalDo-Apps integrieren statt Funktionen doppelt speichern |
| U | User Profile, Universal Access und Utilities | Profiltrennung, lokaler Datenschutz und nachvollziehbare Einstellungen |
| V | Voice, Video, Vorlesen, Diktat und visuelle Präsenz | Browser-Support, Mikrofon-Einwilligung, Start/Stop und Cleanup |
| W | Workflows, Window Manager und Web-Anbindungen | Nur deklarierte Skills; sichere Trigger, Protokoll und Rückgängig-Option |
| X | Export, Backup, eXtensions und Datenportabilität | Versioniertes Format, Importvalidierung und Rollback |
| Y | You: Personalisierung, Lernpräferenzen und Tagesbegleiter | Opt-in-Speicherung, Transparenz, Reset und Datenlöschung |
| Z | Zero Trust, Zugriffsprüfung, Zustandsdiagnose und sichere Freigabe | Jede Aktion muss Herkunft, Berechtigung, Risiko, Ergebnis und Fehler aufweisen |

Diese Liste ist der Zielumfang. Sie ist nicht gleichbedeutend mit bereits verfügbaren Funktionen.

## 4. Architektur und verbindliche Sicherheitsregeln

### 4.1 Skill-Vertrag

Jede integrierte Fähigkeit muss mindestens besitzen:

- stabile Skill-ID, Name, Beschreibung und Version;
- deklarierte Eingaben und Ausgaben;
- erforderliche Capabilities/Berechtigungen;
- Risikostufe `safe`, `confirm` oder `blocked`;
- Timeout, Abbruch und Fehlerantwort;
- nachvollziehbaren Status und Testfälle;
- eigenen Daten-Namespace und dokumentierten Lebenszyklus.

Jarvis führt nur registrierte Funktionen aus. Nutzertexte werden niemals mit `eval`, `Function`, einer Shell oder einem dynamischen Script-Loader in ausführbaren Code umgewandelt.

### 4.2 Sicherheitsklassen

- **Safe:** lokale Leseabfragen und ausdrücklich reversible Oberflächenaktionen.
- **Confirm:** Versand, Löschen, Überschreiben, Kauf, Außenwirkung, Geräte-/Sicherheitssteuerung oder andere sensible Aktionen. Ausführung erst nach expliziter Bestätigung.
- **Blocked:** beliebige Shell-/OS-Admin-Kommandos, heimliche Überwachung, Umgehung von Berechtigungen oder nicht freigegebene Zugriffe.

### 4.3 Browsergrenzen

Eine GitHub-Pages-Web-App kann nicht pauschal Windows-Prozesse starten, Dateien außerhalb eines Nutzer-Pickers lesen, dauerhaft im Hintergrund zuhören oder beliebige Smart-Home-Geräte steuern. Dafür sind getrennte native/Server-Adapter, Authentifizierung, Berechtigungsdialoge und Sicherheitsprüfungen erforderlich. Jarvis zeigt solche Funktionen als „nicht verbunden“ oder „nicht unterstützt“ an, bis ein echter Adapter nachgewiesen ist.

API-Schlüssel und Provider-Geheimnisse gehören niemals in öffentliches Frontend-JavaScript oder ungeschützten Browser-Speicher. Freie KI-Antworten benötigen einen sicheren HTTPS-Backend-/Proxy-Dienst. Ein konfigurierter URL-Wert bestätigt noch keine Erreichbarkeit.

## 5. Bereits integrierter erster Kern

Der erste Codeumfang enthält jetzt:

- eigenständige Registry-ID `jarvis` mit eigener Begrüßung und A-Kategorie;
- eigene Jarvis-Oberfläche mit Übersicht, Befehlen, Fähigkeiten, Sitzungsaktivität und Einstellungen;
- lokale Befehle für Hilfe, Systemstatus, Datum/Uhrzeit, App-Liste, App-Start, Vorlesen und Stop;
- Verbindung zur vorhandenen `H.VoiceHub`-Schnittstelle für weitere Sprachbefehle und ein optionales HTTPS-KI-Backend;
- Skill-Registry mit Risikostufen und Bestätigungs-Gate;
- keine dauerhafte Speicherung von Sprachtranskripten oder vollständigen Befehlen; nur harmlose Einstellungen werden lokal gespeichert;
- dynamische Kategorieerweiterung in A und zentrale Dispatcherroute `jarvis`.

Das ist ein funktionsfähiger erster Jarvis-Kern, nicht die komplette A–Z-Zielausstattung.

## 6. Umsetzungsphasen

### Phase 1 — eigenständige App-Grundlage
Registry, App-Start, Welcome, Jarvis-Oberfläche, lokaler Command Router, Voice Hub, Skill-Vertrag, A–Z-Zuordnung und Chromium-Smoke-Test.

### Phase 2 — HalDo-Dienste wirklich verbinden
Tasks, Kalender, Kontakte, Notizen, Arztbuch, Anatomie, Fahrschule, Musik-/Videostudio, Dokumente, E-Mail, Telefon und System Center über dokumentierte App-Adapter. Vorhandene Apps bleiben die Daten-Eigentümer; Jarvis erzeugt keine konkurrierenden Zweitdatenbanken.

### Phase 3 — KI-Gedächtnis und Kontext
Sitzungskontext, explizit aktivierbares Langzeitgedächtnis, Quellenhinweise, Nutzerkorrekturen, Datenexport/-löschung, sichere Backend-Sitzung und Providerwechsel.

### Phase 4 — Automationen und Routinen
Bedingungen, Zeitpläne, Ereignisse, wiederholbare Workflows, Preview/Dry-run, Bestätigung, Abbruch, Idempotenz und Rollback.

### Phase 5 — externe Integrationen
Smart Home, IoT, Web-Recherche, Karten, Kommunikation, Cloud und Geräte nur über einzeln geprüfte Adapter mit Authentifizierung, Rechtemodell und Fehler-/Offline-Verhalten.

### Phase 6 — Living Jarvis
Synchronisierung von Avatar-Zuständen (idle/listening/thinking/speaking/error), Audio-gebundene Lippenbewegung nur bei echter Audioquelle, Human-/Android-/Cyborg-Modus, verständliche Statusanzeige und reduzierte Bewegung. Avatar-Optik darf keinen Funktionsstatus vortäuschen.

## 7. App-Abnahme

Eine App ist erst vollständig, wenn alle neun zentralen Release-Gates belegt sind: Registry, Launcher, Kernabläufe, Datenlebenszyklus, Fehlerbehandlung, Sicherheit/Datenschutz, Responsive/Barrierefreiheit, Dokumentation und Release-CI.

Der erste Jarvis-CI-Test ist ein begrenzter technischer Nachweis für Start, Befehle, Skill-Risikoregeln und gemeinsame Sprachschnittstelle. Die App bleibt im System Center **nicht abgenommen**, bis die vollständigen A–Z-Kernabläufe und alle neun Gates überprüft sind.

## 8. Nächste konkrete Arbeit

1. App-Adapter für Tasks, Kalender und Notes mit ihren bestehenden Datenmodellen prüfen.
2. Ein einheitliches Capability-/Permissions-Manifest mit widerrufbaren Freigaben definieren.
3. Backend-Protokoll für Kontext, Quellen, Fehler, Streaming und sichere Sitzungen versionieren.
4. Erst danach Gedächtnis, Automationen und Gerätezugriff erweitern.
5. Für jede Erweiterung positive und negative Browsertests, Speicherrücklauf, Offline-/Berechtigungsfälle und mobile Bedienung ergänzen.

**Leitsatz:** Jarvis soll nicht alles behaupten zu können. Jarvis soll jede tatsächlich verfügbare Fähigkeit zuverlässig, nachvollziehbar und sicher ausführen.

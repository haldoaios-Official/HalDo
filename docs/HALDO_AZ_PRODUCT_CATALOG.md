# HalDo AI OS Pro Max Professional – A–Z Produktkatalog und Projektgedächtnis

**Stand:** 02.01.2027 · isolierter Kandidat auf Basis von `main` `1662a67c04af95e5a8d151b3a0d07e1112acb819` · Branch `feat/meeting-notes-workspace-20270102`  
**Geltungsbereich:** Gesamtes HalDo AI OS Pro Max Professional und alle eigenständigen A–Z-Apps  
**Repository:** `haldoaios-Official/HalDo` · **Hauptbranch:** `main`  
**Status:** Verbindlicher Planungs- und Navigationskatalog. Ein Planeintrag ist keine Behauptung, dass die App bereits vollständig implementiert oder freigegeben ist.

> **FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**  
> Dieses Dokument hält die gesamte bekannte A–Z-Landschaft, die ursprünglichen Kernwünsche, spätere Zusatzwünsche, gemeinsame Plattformdienste und den verifizierten Registry-/Kategorie-Snapshot zusammen. Es wird bei jeder neuen Idee, Registry-Änderung, Modul-Migration und Abnahme aktualisiert.

## 1. Verbindliche Quelle der Wahrheit

Diese Datei ist der **zentrale A–Z-Produktindex**. Das maschinenlesbare Gegenstück liegt in `haldo-az-product-catalog.json`. Die Fach-Roadmap bleibt die Quelle für technische Detailanforderungen; Inventar und Abnahmebelege dokumentieren den echten Code-/Testzustand.

| Dokument | Verantwortlichkeit |
|---|---|
| [HALDO_MASTERPLAN.md](../HALDO_MASTERPLAN.md) | Gesamtvision, Architektur, verbindliche Nutzerwünsche und Arbeitsregeln |
| [Dieser A–Z-Produktkatalog](./HALDO_AZ_PRODUCT_CATALOG.md) | Eine zentrale Gesamtliste aller Kategorien, App-IDs, offenen Wünsche und Statusbegriffe |
| [Maschinenlesbarer Katalog](../haldo-az-product-catalog.json) | Strukturierte Kategorien, IDs, 375er-Zielkapazität, Registry- und Planungsstatus |
| [Produkt-Roadmap und Ideenregister](./HALDO_PRODUCT_ROADMAP_BACKLOG.md) | Detaillierte Anforderungen für Anatomie, Arztbuch, Musik, Video, Identität, Voice, KI und Geräte |
| [Bestandsaudit](./HALDO_APP_INVENTORY_AUDIT.md) | Quellpfade, Registry-/A–Z-Befund und Integrationshistorie |
| [Abnahme-Gates](./HALDO_APP_ACCEPTANCE_GATE.md) | Neun verpflichtende Kriterien für eine vollständige Freigabe |
| [A–Z-ID-Triage](./HALDO_AZ_ID_TRIAGE.md) | Einzelbefund zu geplanten IDs, deren Inline-/Modulquellen und nächstem Schritt |
| [Abnahme-Evidenz](../app-acceptance-evidence.json) | Commit- und testspezifische App-Nachweise |

**Regel:** Die Liste wird hier und im JSON synchron gehalten. Kein zweites, konkurrierendes App-Verzeichnis anlegen. Neue Wünsche werden zuerst als Planung eingetragen und erst nach Quellprüfung, stabiler ID, Datenverantwortung und Launcher-Integration in die aktive Registry übernommen.

## 2. Verifizierter A–Z-Kandidatenstand – 02.01.2027

Prüfbasis: `main`-Commit `1662a67c04af95e5a8d151b3a0d07e1112acb819` (index.html-Blob `a4f839ba5853bd1b3778de2c5b31c23ce01881a5`) und der isolierte Meeting-Notes-Branch `feat/meeting-notes-workspace-20270102`. Die Alias-Konsolidierungen `stats2` → `stats` und `workout` → `fitness` sind bereits in `main` enthalten. Der Kandidat registriert die strukturierte Meeting-Notes-Implementierung unter der vorhandenen E-Kategorie-ID `meeting`, erhält `meetings_v1` und fügt keine neue Kategorie oder einen zusätzlichen Sollplatz hinzu. Diese Kennzahlen beschreiben nur den Kandidaten, nicht `main` oder eine Fertigstellungsquote.

| Kennzahl | Nachweis | Einordnung |
|---|---:|---|
| A–Z-Kategorien | **26** | A bis Z, je eine Kategorie |
| Geplante Kapazität | **375** | Sollplätze, keine Anzahl fertiger Apps |
| Basis-Registry | **70** | Statische `featured`-Einträge in `index.html` |
| Dynamische Registry-IDs | **29** | Modul-/System-Erweiterungen einschließlich DataVault, Anwälte, Gesetze, Logo & Patent, Reiseplaner, Packliste, Fitness, Emoji Pro Max, Entwickler-Workbench und Meeting Notes |
| Laufzeit-Registry gesamt | **99** | 70 Basis-IDs + 29 dynamische Laufzeit-Ergänzungen; nicht gleichbedeutend mit 99 vollständig freigegebenen Apps |
| Statische Kategorie-IDs | **117** | Keine doppelten IDs im statischen A–Z-Mapping; vier Entwickler-Unterwerkzeuge sind in `devtools` gebündelt; der Backup-Alias belegt keinen zweiten Planplatz |
| Modul-eigene zusätzliche Kategorien | **14** | Eigene Module erweitern jeweils genau einen vorgesehenen Buchstaben |
| System-Center-Zuordnung | **1** | Dynamische Ergänzung unter S |
| Eindeutige Kategorie-Zuordnungen | **132** | 117 + 14 + 1, ohne Dopplungen |
| Registrierte Apps mit Kategorie | **99** | Jede Runtime-App ist einer A–Z-Kategorie zugeordnet |
| Benannte Plan-IDs ohne Runtime-Registry-Eintrag | **33** | Geplante/offene IDs; einige können bereits einfache Inline-Prototypen besitzen |
| Noch nicht einzeln benannte Sollplätze | **243** | 375 minus 132 benannte Kategorie-IDs; Namen/Funktionen werden nicht erfunden |

**Wichtig:** 99 Registry-Apps sind nicht 99 fertige Apps. Ein registrierter Name, eine Kachel, ein HTML-/JS-Modul oder ein erfolgreicher Syntaxcheck ersetzt keine app-spezifische Funktionsabnahme. Die 33 offenen IDs werden nicht als installierte Apps angezeigt. Die 243 weiteren Sollplätze bleiben unbenannt, bis eine konkrete Nutzeranforderung sie spezifiziert.

### Kategorien – Soll und aktueller Abgleich

| Code | Kategorie im Hauptsystem | Sollplätze | Registrierte Apps | Plan-IDs ohne Registry |
|---|---|---:|---:|---:|
| A | HalDo AI & Assistant | 17 | 6 | 1 |
| B | HalDo Bildung | 39 | 7 | 0 |
| C | HalDo Fahrschule | 22 | 4 | 0 |
| D | HalDo Gesundheit | 24 | 6 | 6 |
| E | HalDo Arbeit | 18 | 1 | 7 |
| F | HalDo Finanzen | 13 | 3 | 4 |
| G | HalDo Zuhause & Familie | 13 | 4 | 0 |
| H | HalDo World | 14 | 2 | 0 |
| I | HalDo Wissen | 17 | 5 | 0 |
| J | HalDo Kultur & Religion | 9 | 1 | 0 |
| K | HalDo Keyboard | 11 | 2 | 0 |
| L | HalDo Lernen | 11 | 2 | 0 |
| M | HalDo Medien | 12 | 6 | 7 |
| N | HalDo Notizen | 11 | 6 | 0 |
| O | HalDo Online | 9 | 4 | 6 |
| P | HalDo Kreativität | 11 | 3 | 0 |
| Q | HalDo Wissenschaft | 11 | 2 | 0 |
| R | HalDo Sicherheit | 10 | 3 | 0 |
| S | HalDo System | 20 | 9 | 0 |
| T | HalDo Travel | 14 | 2 | 2 |
| U | HalDo Universität | 18 | 0 | 0 |
| V | HalDo Voice | 9 | 5 | 0 |
| W | HalDo Windows | 8 | 0 | 0 |
| X | HalDo Explorer | 7 | 1 | 0 |
| Y | HalDo Your Life | 12 | 14 | 0 |
| Z | HalDo Entwickler | 15 | 1 | 0 |

## 3. Vollständige A–Z-App- und Modulzuordnung

Die folgenden 26 Abschnitte halten den bestehenden Kategorie-Namen, das fachliche A–Z-Ziel aus dem Masterplan, die tatsächlich registrierten Apps sowie offene Plan-IDs getrennt. Stabile IDs sind maßgeblich; Anzeigenamen können über App-Module zur Laufzeit vereinheitlicht werden.

### A – HalDo AI & Assistant (17 Sollplätze)

**Produktbereich:** HalDo Alltag, Adressbuch/Kontakte, Arztbuch, Aufgaben, Audioaufnahme, Auto, Anatomie 3D Pro

**Aktuell registriert (6):** App-Registry (`app-registry`); AI Memory (`ai-memory`); Avatar (`avatar`); Dashboard (`dashboard`); HalDo Jarvis AI Pro Max (`jarvis`); HalDo Anwälte App Pro (`anwaelte-pro`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (1):** Chat (`chat`)

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `jarvis`, `anwaelte-pro`; System-eigene IDs: keine.

### B – HalDo Bildung (39 Sollplätze)

**Produktbereich:** HalDo Bildung, Bibliothek, Bewerbungen, Beruf & Karriere, Buchhaltung, Budget, Büro

**Aktuell registriert (7):** Vocabulary (`vocab`); Flashcards (`flashcards`); Geo Quiz (`geo-quiz`); Math Solver (`mathsolver`); Reading List (`reading`); Periodic Table (`ptable`); HalDo Bibliothek Pro (`bibliothek`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `bibliothek`; System-eigene IDs: keine.

### C – HalDo Fahrschule (22 Sollplätze)

**Produktbereich:** HalDo Chat, Community, Creator Studio, Cyborg, Clips/Video, Cloud-Dateien

**Aktuell registriert (4):** Fahrschule (`fahrschule`); Traffic Blitzer (`traffic`); 🧭 Navigation (`navigation`); HalDo Car K.I.T.T. AI Pro Max (`car-kitt-ai-pro`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `car-kitt-ai-pro`; System-eigene IDs: keine.

### D – HalDo Gesundheit (24 Sollplätze)

**Produktbereich:** HalDo Dokumente, Datenbank-Verwaltung, Datenanalyse, Diktat, Druck-/PDF-Center

**Aktuell registriert (6):** HalDo Arztbuch Pro Max Professionell (`arztbuch`); Health Calculator (`healthcalc`); Emergency Info (`emergency`); Farbige Anatomie Pro Max Professionell (`anatomy`); HalDo Fitness Pro (`fitness`); HalDo DataVault Pro (`data-vault`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (6):** Symptom-Checker (`symptom`); Medikamente (`meds`); Ernährung (`nutrition`); Impfungen (`impfungen`); Laborwerte (`lab`); Mental Health (`mental`)

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `data-vault`; System-eigene IDs: keine.

### E – HalDo Arbeit (18 Sollplätze)

**Produktbereich:** HalDo Energie, Ernährung, Einkauf, Erinnerungen, E-Mail, Eltern-/Familienorganisation

**Aktuell registriert (1):** HalDo Meeting Notes Pro (`meeting`) – strukturierter lokaler Meeting-Arbeitsbereich im Kandidatenbranch; behält `meetings_v1` und den gemeinsamen Window Manager.

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (7):** Job-Suche (`job-search`); Bewerbung (`bewerbung`); Zeiterfassung (`zeiterfassung`); Projekte (`projekte`); Berichte (`report`); Abwesenheit (`absence`); Gehalt-Rechner (`gehalt`)

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### F – HalDo Finanzen (13 Sollplätze)

**Produktbereich:** HalDo Fahrschule, Fahrtenbuch, Finanzen, Fitness, Foto-/Medienstudio

**Aktuell registriert (3):** Finance (`finance`); Loan Calculator (`loan`); Currency Live (`currency`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (4):** Budget (`budget`); Krypto (`crypto`); Aktien (`aktien`); Steuern (`tax`)

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### G – HalDo Zuhause & Familie (13 Sollplätze)

**Produktbereich:** HalDo Gesundheit, Geräte-Center, Gewohnheiten, Gruppen, Gebäude-/Smart-Home-Steuerung

**Aktuell registriert (4):** Recipes (`recipes`); Shopping List (`shopping`); HalDo Haushalt Pro (`haushalt`); HalDo Gesetze App Pro (`gesetze-pro`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `haushalt`, `gesetze-pro`; System-eigene IDs: keine.

### H – HalDo World (14 Sollplätze)

**Produktbereich:** HalDo Home, Haushalt, Hotspot-/Netzwerk-Center, Hilfe-Center, Human 3D

**Aktuell registriert (2):** Weather LIVE (`weather`); World Clock (`worldclock`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### I – HalDo Wissen (17 Sollplätze)

**Produktbereich:** HalDo Identity, Informations-Center, Inventar, Ideen-/Notizbuch

**Aktuell registriert (5):** Science Lab (`science-lab`); Scientific Calc (`scientific`); Statistics (`stats`); Text Analyzer (`analyzer`); HalDo Inventar Pro (`inventar`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `inventar`; System-eigene IDs: keine.

### J – HalDo Kultur & Religion (9 Sollplätze)

**Produktbereich:** HalDo Journal, Job-Center, Jahresplanung

**Aktuell registriert (1):** Êzîdî Wissen 🦚 (`ezidi`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### K – HalDo Keyboard (11 Sollplätze)

**Produktbereich:** HalDo Kalender, Kontakte, KI-Chat, KI-Lerncoach, Küche, Kreativstudio

**Aktuell registriert (2):** HalDo Keyboard Pro (`keyboard-pro`); HalDo Emoji Pro Max (`emoji-pro`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `keyboard-pro`; System-eigene IDs: keine.

### L – HalDo Lernen (11 Sollplätze)

**Produktbereich:** HalDo Lernen, Laborwerte, Laborbuch, Lebenslauf, Leseassistent, Lagerverwaltung

**Aktuell registriert (2):** Translator (`translator`); HalDo Logo & Patent App Pro (`logo-patent-pro`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `logo-patent-pro`; System-eigene IDs: keine.

### M – HalDo Medien (12 Sollplätze)

**Produktbereich:** HalDo Medizin, Medikamente/Medikamentenplan, Musikstudio, Mediencenter, Mindmap

**Aktuell registriert (6):** Music Player (`music`); Musik Studio (`music-studio`); Video Studio (`video-studio`); HalDo Foto-Galerie Pro (`gallery`); Camera Pro (`camera`); HalDo Mindmap Pro (`mindmap`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (7):** Video Player (`video`); Podcasts (`podcasts`); Radio (`radio`); Mediathek (`mediathek`); Streaming (`streaming`); Playlists (`playlists`); Karaoke (`karaoke`)

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `mindmap`; System-eigene IDs: keine.

### N – HalDo Notizen (11 Sollplätze)

**Produktbereich:** HalDo Notizen, Navigation, Netzwerk, Nachrichten, Notfall-Center

**Aktuell registriert (6):** Notes Advanced (`notes`); Sticky Notes (`sticky`); Clipboard (`clipboard`); Bookmarks (`bookmarks`); HalDo Dokumente Pro (`documents`); HalDo Router AI Pro Max Professional (`router-ai-pro`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `router-ai-pro`; System-eigene IDs: keine.

### O – HalDo Online (9 Sollplätze)

**Produktbereich:** HalDo Organizer, Office, Online-Speicher, OCR/Dokumentenscan

**Aktuell registriert (4):** HalDo E-Mail (`email`); HalDo Chat Pro (`chat-pro`); Network Info (`network-info`); Contacts (`contacts`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (6):** Browser (`browser`); Cloud (`cloud`); Downloads (`downloads`); Suche (`search`); Social Media (`social`); News (`news`)

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### P – HalDo Kreativität (11 Sollplätze)

**Produktbereich:** HalDo Pflege, Pflegedokumentation, Patientenverwaltung, Projekte, Passwortmanager, Präsentationen

**Aktuell registriert (3):** Recipe Scaler (`recipe-scaler`); QR Generator (`qr`); QR Sticker (`qr-sticker`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### Q – HalDo Wissenschaft (11 Sollplätze)

**Produktbereich:** HalDo Qualitätsmanagement, QR-/Barcode-Center, Quiz

**Aktuell registriert (2):** Unit Converter (`unitconv`); Calculator Pro (`calculator`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### R – HalDo Sicherheit (10 Sollplätze)

**Produktbereich:** HalDo Reisen, Rezepte, Ressourcenplanung, Recovery, Rechnungen

**Aktuell registriert (3):** Password Pro (`password`); API Key Manager (`api-keys`); HalDo Überwachungskamera AI Pro Max (`security-camera-ai-pro`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `security-camera-ai-pro`; System-eigene IDs: keine.

### S – HalDo System (20 Sollplätze)

**Produktbereich:** HalDo Sicherheit, System-Center, Smart Home, Schlaf, Sprache/Stimmenstudio, Statistik

**Aktuell registriert (9):** Einstellungen A–Z (`settings`); Device Info (`device-info`); 📶 WLAN/Bluetooth (`wlan-bt`); File Manager (`filemanager`); Utilities (`utilities`); HalDo Update Center Pro (`update-center`); HalDo Backup & Recovery Pro (`backup-recovery`); HalDo System Diagnostics Pro (`system-diagnostics`); HalDo System Center Pro (`system-center`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: `system-center`.

### T – HalDo Travel (14 Sollplätze)

**Produktbereich:** HalDo Termine, Training, Timer, Textstudio, Übersetzung

**Aktuell registriert (2):** HalDo Reiseplaner Pro (`trip`); HalDo Packliste Pro (`packing`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (2):** Sprachführer (`phrasebook`); Weltwunder (`wonders`)

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine. Das kanonische Travel-Modul registriert `trip` und `packing`, die bereits in den statischen T-Kategorie-IDs enthalten sind; es entstehen keine zusätzlichen Kategoriezuordnungen.

### U – HalDo Universität (18 Sollplätze)

**Produktbereich:** HalDo Umwelt, Universität, Umrechner, Update Center, Unternehmensverwaltung

**Aktuell registriert (0):** –

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### V – HalDo Voice (9 Sollplätze)

**Produktbereich:** HalDo Video Studio, Videoanrufe, Verkehr, Vokabeltrainer, Verträge

**Aktuell registriert (5):** HalDo Phone (`phone`); Video-Anruf (`videocall`); Voice Memos (`voicememo`); HalDo Sprach- & Stimmenstudio Pro (`language-voice`); HalDo AI Voice Core Pro (`ai-voice-core`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### W – HalDo Windows (8 Sollplätze)

**Produktbereich:** HalDo Wissen, Wissenschaft, Welt, Wetter, Wörterbuch, Workflow

**Aktuell registriert (0):** –

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### X – HalDo Explorer (7 Sollplätze)

**Produktbereich:** HalDo X-Lab, experimentelle KI-/XR-/3D-Werkzeuge

**Aktuell registriert (1):** HalDo Datei-Konverter Pro (`datei-konverter`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: `datei-konverter`; System-eigene IDs: keine.

### Y – HalDo Your Life (12 Sollplätze)

**Produktbereich:** HalDo Your Life, persönliche Lebensplanung, Ziele, Gewohnheiten

**Aktuell registriert (14):** Habits (`habits`); Goals (`goals`); Tasks (`tasks`); Journal (`journal`); Mood Tracker (`mood`); Sleep Tracker (`sleep`); Water Tracker (`water`); Pomodoro (`pomodoro`); HalDo Atemübung Pro (`breathing`); Habit Heatmap (`heatmap`); Reminders (`reminders`); Calendar (`calendar`); Timer Pro (`timer`); Date Calculator (`datecalc`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** Modul-eigene IDs: keine; System-eigene IDs: keine.

### Z – HalDo Entwickler (15 Sollplätze)

**Aktuell registriert (1):** HalDo Entwickler Pro Max (`devtools`)

**Geplante Kategorie-IDs ohne eigenen Runtime-Registry-Eintrag (0):** –

**Dynamische Modul-/System-Zuordnung:** `devtools` wird aus dem bestehenden Entwickler-Workbench-Modul registriert; die Unterwerkzeuge bleiben in dieser einen Runtime-App gebündelt. Es entstehen keine zusätzlichen Kategorie-IDs.

**Konsolidierte Werkzeuge:** Code-Editor, Terminal, API-Tester und Debugger bleiben über die Workbench erreichbar. Ihre bestehenden Handler/Funktionen werden nicht gelöscht; sie erhalten jedoch keine separaten Z-/AppStore-Produkte oder zusätzlichen Registry-IDs.

**Kompatibilitäts-Aliase:** `stats2` → `stats` und `workout` → `fitness`. Die Alias-Routen `Statistics 2` und `Workout` bleiben erhalten; ihre doppelten Registry-Kacheln und Kategorieplätze entfallen. Die zugrunde liegenden `H.Stats`- und `H.Fitness`-Funktionen und ihre gespeicherten Daten werden nicht gelöscht.


## 4. Aktuelle Kandidaten-Registry – 99 eindeutige Apps

Die folgende Tabelle ist die aus diesem Kandidatenzweig der Haupt-Shell und den dynamisch registrierten Modulen abgeleitete App-Liste. Sie dokumentiert **Sichtbarkeit/Registrierung**, nicht die vollständige Fertigstellung. Die historischen IDs `stats2` und `workout` sind in `resolvedAliases` dokumentiert und bleiben ausschließlich kompatible Dispatcher-Routen.

| Stabile App-ID | Name im Quellbestand | A–Z | Registrierungsart |
|---|---|---|---|
| `app-registry` | App-Registry | A | Basis-Registry |
| `ai-memory` | AI Memory | A | Basis-Registry |
| `journal` | Journal | Y | Basis-Registry |
| `goals` | Goals | Y | Basis-Registry |
| `habits` | Habits | Y | Basis-Registry |
| `tasks` | Tasks | Y | Basis-Registry |
| `reminders` | Reminders | Y | Basis-Registry |
| `dashboard` | Dashboard | A | Basis-Registry |
| `avatar` | Avatar | A | Basis-Registry |
| `calendar` | Calendar | Y | Basis-Registry |
| `fahrschule` | Fahrschule | C | Basis-Registry |
| `traffic` | Traffic Blitzer | C | Basis-Registry |
| `weather` | Weather LIVE | H | Basis-Registry |
| `contacts` | Contacts | O | Basis-Registry |
| `notes` | Notes Advanced | N | Basis-Registry |
| `finance` | Finance | F | Basis-Registry |
| `music` | Music Player | M | Basis-Registry |
| `calculator` | Calculator Pro | Q | Basis-Registry |
| `recipes` | Recipes | G | Basis-Registry |
| `shopping` | Shopping List | G | Basis-Registry |
| `timer` | Timer Pro | Y | Basis-Registry |
| `translator` | Translator | L | Basis-Registry |
| `utilities` | Utilities | S | Basis-Registry |
| `qr` | QR Generator | P | Basis-Registry |
| `password` | Password Pro | R | Basis-Registry |
| `analyzer` | Text Analyzer | I | Basis-Registry |
| `datecalc` | Date Calculator | Y | Basis-Registry |
| `clipboard` | Clipboard | N | Basis-Registry |
| `pomodoro` | Pomodoro | Y | Basis-Registry |
| `water` | Water Tracker | Y | Basis-Registry |
| `breathing` | HalDo Atemübung Pro | Y | Basis-Registry |
| `stats` | Statistics | I | Basis-Registry |
| `scientific` | Scientific Calc | I | Basis-Registry |
| `unitconv` | Unit Converter | Q | Basis-Registry |
| `currency` | Currency Live | F | Basis-Registry |
| `healthcalc` | Health Calculator | D | Basis-Registry |
| `emergency` | Emergency Info | D | Basis-Registry |
| `worldclock` | World Clock | H | Basis-Registry |
| `voicememo` | Voice Memos | V | Basis-Registry |
| `camera` | Camera Pro | M | Basis-Registry |
| `filemanager` | File Manager | S | Basis-Registry |
| `heatmap` | Habit Heatmap | Y | Basis-Registry |
| `sticky` | Sticky Notes | N | Basis-Registry |
| `qr-sticker` | QR Sticker | P | Basis-Registry |
| `network-info` | Network Info | O | Basis-Registry |
| `device-info` | Device Info | S | Basis-Registry |
| `loan` | Loan Calculator | F | Basis-Registry |
| `science-lab` | Science Lab | I | Basis-Registry |
| `sleep` | Sleep Tracker | Y | Basis-Registry |
| `mood` | Mood Tracker | Y | Basis-Registry |
| `bookmarks` | Bookmarks | N | Basis-Registry |
| `reading` | Reading List | B | Basis-Registry |
| `vocab` | Vocabulary | B | Basis-Registry |
| `flashcards` | Flashcards | B | Basis-Registry |
| `ptable` | Periodic Table | B | Basis-Registry |
| `mathsolver` | Math Solver | B | Basis-Registry |
| `geo-quiz` | Geo Quiz | B | Basis-Registry |
| `ezidi` | Êzîdî Wissen 🦚 | J | Basis-Registry |
| `recipe-scaler` | Recipe Scaler | P | Basis-Registry |
| `music-studio` | Musik Studio | M | Basis-Registry |
| `video-studio` | Video Studio | M | Basis-Registry |
| `api-keys` | API Key Manager | R | Basis-Registry |
| `settings` | Einstellungen A–Z | S | Basis-Registry |
| `arztbuch` | HalDo Arztbuch Pro Max Professionell | D | Basis-Registry |
| `anatomy` | Farbige Anatomie Pro Max Professionell | D | Basis-Registry |
| `navigation` | 🧭 Navigation | C | Basis-Registry |
| `wlan-bt` | 📶 WLAN/Bluetooth | S | Basis-Registry |
| `email` | HalDo E-Mail | O | Basis-Registry |
| `phone` | HalDo Phone | V | Basis-Registry |
| `videocall` | Video-Anruf | V | Basis-Registry |
| `chat-pro` | HalDo Chat Pro | O | dynamisches Modul |
| `documents` | HalDo Dokumente Pro | N | dynamisches Modul |
| `update-center` | HalDo Update Center Pro | S | dynamisches Modul |
| `backup-recovery` | HalDo Backup & Recovery Pro | S | dynamisches Modul |
| `language-voice` | HalDo Sprach- & Stimmenstudio Pro | V | dynamisches Modul |
| `ai-voice-core` | HalDo AI Voice Core Pro | V | dynamisches Modul |
| `system-diagnostics` | HalDo System Diagnostics Pro | S | dynamisches Modul |
| `bibliothek` | HalDo Bibliothek Pro | B | dynamisches Modul |
| `inventar` | HalDo Inventar Pro | I | dynamisches Modul |
| `mindmap` | HalDo Mindmap Pro | M | dynamisches Modul |
| `haushalt` | HalDo Haushalt Pro | G | dynamisches Modul |
| `keyboard-pro` | HalDo Keyboard Pro | K | dynamisches Modul |
| `datei-konverter` | HalDo Datei-Konverter Pro | X | dynamisches Modul |
| `jarvis` | HalDo Jarvis AI Pro Max | A | dynamisches Modul |
| `system-center` | HalDo System Center Pro | S | dynamisches Modul |
| `router-ai-pro` | HalDo Router AI Pro Max Professional | N | dynamisches Modul |
| `car-kitt-ai-pro` | HalDo Car K.I.T.T. AI Pro Max | C | dynamisches Modul |
| `security-camera-ai-pro` | HalDo Überwachungskamera AI Pro Max | R | dynamisches Modul |
| `gallery` | HalDo Foto-Galerie Pro | M | dynamisches Modul |
| `fitness` | HalDo Fitness Pro | D | dynamisches Modul |
| `devtools` | HalDo Entwickler Pro Max | Z | dynamisches Modul |
| `trip` | HalDo Reiseplaner Pro | T | dynamisches Modul | 
| `packing` | HalDo Packliste Pro | T | dynamisches Modul |
| `meeting` | HalDo Meeting Notes Pro | E | dynamisches Modul |

**Nachführung 21.12.2026 – Entwickler-Werkzeuge kanonisch gebündelt:** PR #296 führt `devtools` als einzige eigenständige Z-Registry-App und AppStore-Produkt-ID. Die vier bisherigen Entwickler-Triage-IDs werden nicht mehr als zusätzliche Plan-/Store-Produkte gezählt. Der vorhandene `HalDo.ApiTester.open()`-Handler und die Code-Editor-, Terminal- und Debugger-Funktionen bleiben als Werkzeuge erhalten; der API-Tester ist jedoch keine eigenständige Registry-App mehr.

## 5. Historische ursprüngliche Kern-App-Wunschliste (75 Einträge)

Diese 75 Einträge stammen aus der ursprünglichen HalDo-Nutzerspezifikation und werden als historische Anforderung bewahrt. Manche davon wurden später umbenannt, zusammengeführt, in eine andere App integriert oder durch neue Module ersetzt. Die Liste ist **kein** zweiter Registry-Katalog und kein Funktionsnachweis.

**Auflösung doppelter Runtime-Identitäten (01.01.2027):** `Statistics 2` (`stats2`) bleibt als historischer Wunsch erhalten, wird aber über die kompatible Route auf `Statistics` (`stats`) geführt. `Workout` (`workout`) bleibt ebenfalls in der historischen Wunschliste, ist aber über die kompatible Route auf `HalDo Fitness Pro` (`fitness`) abgebildet. Beide Alias-IDs besitzen keine eigene Registry-Kachel und keine zweite A–Z-Platzierung; ihre bisherigen Start-Routen bleiben erreichbar.

1. App-Registry
2. AI Memory
3. Journal
4. Goals
5. Habits
6. Tasks
7. Reminders
8. Dashboard
9. Avatar
10. Calendar
11. Fahrschule
12. Traffic/Fahrzeug-Modus
13. Weather LIVE
14. Contacts
15. Notes
16. Finance
17. Music Player
18. Calculator
19. Recipes
20. Shopping List
21. Timer
22. Translator
23. Workout
24. Utilities
25. QR Generator
26. Random
27. Password
28. Text Analyzer
29. Date Calculator
30. Clipboard
31. ToDo
32. Pomodoro
33. Water Tracker
34. Breathing
35. Statistics
36. Scientific Calc
37. Unit Converter
38. Currency Live
39. Health Calculator
40. Emergency Info
41. World Clock
42. Voice Memos
43. Camera
44. File Manager
45. Habit Heatmap
46. Sticky Notes
47. QR Sticker
48. Network Info
49. Device Info
50. Loan Calculator
51. Science Lab
52. Sleep Tracker
53. Mood Tracker
54. Bookmarks
55. Reading List
56. Vocabulary
57. Flashcards
58. Periodic Table
59. Math Solver
60. Statistics 2
61. Geo Quiz
62. Êzîdî Wissen
63. Recipe Scaler
64. UI-Revolution
65. UI-Reset
66. Holo UI
67. Musik Studio
68. Video Studio
69. API Key
70. Einstellungen
71. Arztbuch
72. E-Mail
73. Chat
74. Video Calls
75. Phone

### Zusätzlich gewünschte Systemmodule/-fähigkeiten aus derselben Spezifikation

- **HalDo Navigation Pro** – Systemfähigkeit / mögliche eigene App nach Abgleich. Status: Geplant.
- **HalDo WLAN/Bluetooth/Hotspot Center** – Systemdienst / Gerätefähigkeit. Status: Teilweise durch WLAN-/Device-Module vorbereitet; native Hardwareverbindung getrennt nachweisen.
- **HalDo Living AI Avatar** – gemeinsamer Identitäts-/Bedienservice. Status: Teilweise vorhanden; vollständiger persönlicher 3D-Avatar offen.
- **HalDo Cosmic World** – System-/Desktop-Erlebnis. Status: Geplant; vorhandene Kosmos-Oberfläche separat weiter prüfen.

## 6. Zusätzlich ausdrücklich gewünschte eigenständige Apps

Diese später ausdrücklich genannten Wünsche bleiben zusätzlich zur 75er-Kernliste erhalten. IDs und Kategorie werden erst nach dem Live-Mapping-Abgleich vergeben; bis dahin keine Fake-Kacheln.

| Gewünschter Produktname | Art | Status | Geplanter Umfang |
|---|---|---|---|
| HalDo AppStore App Pro | eigenständige App / Ausbau vorhandener Store-Funktion | Geplant | Bestehende App-Registry, Store und Update Center prüfen und erweitern; keinen zweiten Store-/Installationskern aufbauen. |
| HalDo Anwälte App Pro | eigenständige Fach-App | Geplant, nicht registriert | Mandate, Fristen, Akten, Dokumente, Recherche und nachvollziehbare Quellen; keine unlizenzierte Rechtsberatung oder Vertretung vortäuschen. |
| HalDo Gesetze App Pro | eigenständige Fach-App | Geplant, nicht registriert | Gesetzesquellen, Fassungen, Geltungsbereich, Änderungsverlauf, Querverweise und belastbare Zitierquellen. |
| HalDo Logo und Patent App Pro | eigenständige Kreativ-/Schutzrechts-App | Geplant, nicht registriert | Logo-/Marken-/Patententwürfe, Recherche, Asset-/Versionsregister; keine Schutzfähigkeit oder Patentierbarkeit garantieren. |

### Weitere geplante Apps und Plattformfunktionen

- **HalDo Creator Asset Hub Pro** (`creator-asset-hub`, Kategorie C) – Geplant, nicht registriert. Versionierte Medienbibliothek für Bild, Audio, Video, 3D, Prompts und Projekte einschließlich Quelle, Lizenz und Rechte.
- **HalDo AI & Cyborg Context Hub Pro** (`ai-context-hub`, Kategorie I) – Geplant, nicht registriert. Zentrales Kontrollzentrum für KI-Provider, App-Kontext, Berechtigungen, Voice-/Avatar-Verbindung, Ereignisse und Ausfallzustände.

- **HalDo Evidence Graph** – Geplanter Funktionsausbau, keine zusätzliche App-ID. Quellen, Versionen, Zusammenhänge und Herkunft medizinischer und allgemeiner Wissensinhalte.
- **Cross-Studio Scene Graph** – Geplante gemeinsame Plattformfunktion, keine zusätzliche Kachel. Versioniertes Projektmodell für Szenen, Darsteller, Audio, Video, Bild, 3D und KI-Aufträge.
- **HalDo Clone Pro Max Professional** – Geplantes großes Plattform-/Identitätsprojekt. Persönliche Stimme, eigene Bildreferenzen, mehrsprachige Sprach-/Stimm-Pipeline und konsistente Avatar-Präsenz.

## 7. Offene 33 A–Z-Plan-IDs

Diese 33 IDs sind im Kandidaten im Kategorieplan benannt, besitzen aber noch keinen eigenen Runtime-Registry-Eintrag. Der Status sagt nicht automatisch, dass überhaupt kein Code existiert: Die Triage hat bei mehreren IDs einfache Inline-Implementierungen, Linklisten oder Prototypen gefunden. Vor einer Umsetzung wird daher zuerst die vorhandene Quelle geprüft.

**Im Kandidaten geklärt:** `meeting` ist nicht mehr offen. Das dedizierte `HalDo Meeting Notes Pro`-Modul ersetzt die generische Text-Hülle, behält den Schlüssel `meetings_v1` und wird in Kategorie E genau einmal registriert. Die neun Acceptance-Gates und die unabhängige Review bleiben für diese App offen.

**Gelöster Legacy-Alias (29.12.2026):** `backup` ist kein eigenständiger A–Z-Planplatz mehr. `backup-recovery` ist die einzige kanonische Backup-App; der Launcher leitet alte `backup`-Aufrufe auf dasselbe Modul um. Die nicht geladene, nicht referenzierte `backup.js`-Altdatei wird entfernt, ohne lokale Nutzer- oder Backup-Daten anzutasten. Code-Editor, Terminal, API-Tester und Debugger werden nicht als offene Einzel-Apps geführt; ihre vorhandenen Funktionen bleiben als Werkzeuge über die registrierte `devtools`-Workbench erreichbar.

| ID | A–Z | Name | Quellklassifikation | Nächster Schritt |
|---|---|---|---|---|
| `chat` | A | Chat | rule-based-chat-prototype | Produktstatus nicht als echte KI ausgeben. Einen sicheren, austauschbaren Backend-/Provider-Adapter mit Streaming, Zeitlimits, Abbruch, Datenschutz und Fehlerzuständen entwerfen; Rechenfunktion ohne eval() isolieren und Registry-ID chat/chat-pro kanonisch zuordnen. |
| `symptom` | D | Symptom-Checker | medical-prototype | Bis zur fachlichen Prüfung nicht als medizinische Entscheidungsfunktion freigeben. Warnzeichen, Notfallpfad, Quellen, Datenschutz und Fehlklassifikationen testen. |
| `meds` | D | Medikamente | medical-static-data | Ungeprüfte Dosierungshinweise aus der Anzeige entfernen bzw. fachlich absichern; BfArM/EMA-Quellen, Produkt-/Wirkstoffdaten, Warnungen und Quellenstände definieren. |
| `nutrition` | D | Ernährung | calculator-basic | Eingaben und Grenzwerte validieren, Rechenformel/Einheiten dokumentieren, Ergebnisse als Schätzung erklären und Browserfälle ergänzen. |
| `impfungen` | D | Impfungen | medical-static-reference | STIKO-/RKI-Quellen und Aktualisierungsdatum festlegen; individuelle Empfehlung nicht simulieren; fachliche Prüfung und Regressionstests ergänzen. |
| `lab` | D | Laborwerte | medical-static-reference | Laborwertschema mit Einheit, Kontext, Referenzquelle und Datum entwickeln; keine universellen Referenzbereiche behaupten; Tests für Einheiten und Grenzfälle erstellen. |
| `mental` | D | Mental Health | wellbeing-timer-prototype | Timer-Lifecycle und Abbruch testen; Krisenhinweise fachlich prüfen und klar von Therapie/Diagnose abgrenzen. |
| `job-search` | E | Job-Suche | link-directory | Entscheiden, ob bewusst Portal-Verzeichnis oder echte Jobsuche. Bei echter Suche Anbieter-/API-Anbindung, Datenschutz, Filter und gespeicherte Suchen entwickeln. |
| `bewerbung` | E | Bewerbung | template-generator | Formular statt prompt(), Vorlagen/Anlagen, sichere Speicherung, Export und Eingabe-/Ausgabeverifikation ergänzen. |
| `zeiterfassung` | E | Zeiterfassung | persistent-time-tracker | Timer-Race-/Schließen-/Reload-Tests, Zeitformat, Zeitzone, Projektzuordnung und Export ergänzen. |
| `projekte` | E | Projekte | persistent-kanban | Kernanforderungen festlegen; Bearbeiten, stabile IDs, Filter, Export und Speicher-Fehler testen. |
| `report` | E | Berichte | file-export-tool | Vorlagen, sichere Textverarbeitung, Dateinamen-/Blob-Cleanup, Exporttests und klare Funktionsbeschreibung ergänzen. |
| `absence` | E | Abwesenheit | generic-list-shell | Eigenes Abwesenheitsmodell mit Zeitraum/Typ/Status und Kalenderverknüpfung definieren; CRUD- und Grenzfalltests ergänzen. |
| `gehalt` | E | Gehalt-Rechner | simplified-financial-calculator | Rechenmodell fachlich neu spezifizieren, gültige Rechts-/Steuerdaten und Aktualisierungsdatum festlegen; Ergebnisse ausdrücklich als Schätzung kennzeichnen. |
| `budget` | F | Budget | persistent-ledger-basic | Buchungsmodell, negative/Null-Beträge, Kategorien, Zeitraum, Export und Speicherfehler automatisiert testen. |
| `crypto` | F | Krypto | external-api-viewer | Netzwerk-/Ratenlimit-/Offline-Tests, Zeitstempel und Quellenhinweis ergänzen; keine Anlageempfehlung oder Handelsfunktion vortäuschen. |
| `aktien` | F | Aktien | static-sample-data | Entweder deutlich als Demo führen oder seriöse Marktdatenquelle, Zeitstempel, Ausfallstatus und Datenlizenz einbinden. |
| `tax` | F | Steuern | outdated-financial-calculator | Steuerjahr und offizielle Rechtsgrundlage neu aufsetzen; Berechnung mit Referenzfällen testen und bis dahin als veraltet/Beispiel markieren. |
| `video` | M | Video Player | media-player-basic | Lokale Datei und URL-Import, Wiedergabe/Pause/Seek, Codec-/Netzwerkfehler, Untertitel und Ressourcenfreigabe testen. |
| `podcasts` | M | Podcasts | link-directory | Entscheiden zwischen Portal-Verzeichnis und echtem Podcast-Client; bei Client RSS, Wiedergabe, Fortschritt, Downloads und Datenschutz bauen. |
| `radio` | M | Radio | link-directory | Stream-URLs/Lizenzen prüfen, Audio-Player mit Fehlerzuständen und Favoriten bauen oder Produkt klar als Linkverzeichnis benennen. |
| `mediathek` | M | Mediathek | link-directory | Entscheiden, ob ein kuratiertes Portal oder ein integrierter Mediensuch-/Playerdienst gemeint ist. |
| `streaming` | M | Streaming | link-directory | Als Portal transparent benennen oder mit rechtmäßigen Provider-Schnittstellen und klarer Anbietertrennung neu spezifizieren. |
| `playlists` | M | Playlists | generic-list-shell | Mit HalDo Music/Video Player verbinden, Medien-IDs/Sortierung/Export definieren und echte Wiedergabetests ergänzen. |
| `karaoke` | M | Karaoke | generic-list-shell | Vor weiterer Implementierung Rechte/Lizenzen klären; Playback, Lyrics-Synchronisierung und Geräteausgabe nur mit legalen Quellen testen. |
| `browser` | O | Browser | embedded-browser-prototype | Sicherheitsmodell und CSP/Sandbox prüfen; erlaubte Navigation, Fehler-/Blockierungszustände und mobile Bedienung testen. |
| `cloud` | O | Cloud | link-directory | Provider-Verknüpfung, OAuth, Rechte, Upload/Download, Konfliktbehandlung und Verschlüsselung als eigenes Projekt spezifizieren oder Linkverzeichnis benennen. |
| `downloads` | O | Downloads | link-directory | Produktgrenze umbenennen oder Browser-Download-API, Berechtigungen, Verlauf und Quellprüfung implementieren. |
| `search` | O | Suche | search-shortcut | Interne Suche und Websuche als unterschiedliche Funktionen benennen; Datenschutz, Ziel-URL und Tastaturtests ergänzen. |
| `social` | O | Social Media | link-directory | Als Linkhub kennzeichnen oder Integrationen nur mit offiziellen APIs, OAuth und Datenschutzkonzept entwickeln. |
| `news` | O | News | link-directory | Entscheiden zwischen Nachrichten-Linkhub und Newsreader; bei Newsreader Quellen-/Lizenzhinweise, Veröffentlichungszeit und Feedtests ergänzen. |
| `phrasebook` | T | Sprachführer | static-multilingual-phrase-list | Sprachdaten/Übersetzungsquellen, Sprachcodes, Browserstimmen, Offline-/Fallbackverhalten und Suchfunktion prüfen. |
| `wonders` | T | Weltwunder | static-reference-list | Als Wissens-/Katalog-App spezifizieren, Quellen/Ortsdaten prüfen und Suche, Filter sowie Karten-/Detailansicht testen. |

## 8. Gemeinsame Plattformdienste – nicht als doppelte Apps bauen

### HalDo AI / KI

**Aufgabe:** Gemeinsame KI-Schicht, Provider-Adapter, App-Kontext, Quellen, Aufgaben und sichere Backend-Anbindung.

**Statusgrenze:** Plattformziel; nur aktive Adapter und nachgewiesene Backend-Verbindungen als live melden.

### HalDo Jarvis AI Pro Max

**Aufgabe:** Eigenständiger Assistent, Skill-Router, Befehls-/App-Orchestrierung und Berechtigungsprüfung.

**Statusgrenze:** Eigenes Modul und lokale Skills vorhanden; externe KI, Automationen und Gerätezugriffe teilweise offen.

### HalDo Living Identity / Cyborg

**Aufgabe:** Gemeinsame visuelle Präsenz und Zustände Human/Android/Cyborg/Robot/Hologram.

**Statusgrenze:** 2D-/Identity-Bausteine vorhanden; persönlicher 3D-Rig und Phonem-Lip-Sync offen.

### HalDo Voice Hub / AI Voice Core

**Aufgabe:** Ein gemeinsamer Sprachtransport für Spracheingabe, Sprachausgabe, Diktat, Vorlesen und Befehle.

**Statusgrenze:** Browser-TTS/STT und zentrale Schnittstelle vorhanden; Sprachsupport/Provider ist geräte- und browserabhängig.

### HalDo Device Hub

**Aufgabe:** Gemeinsame Modul-/Adapterregistrierung, Capability-Snapshots, Ereignisse und kontrollierte Aktionen.

**Statusgrenze:** Browserseitige Registry/Aktionsverträge vorhanden; Registry ist kein Hardware-Pairing.

### HalDo JavaScript / Runtime

**Aufgabe:** Versionierte Schnittstellen, App-Lifecycle, Module, sichere Worker und gemeinsame Datenverträge.

**Statusgrenze:** Bestehende Kernbausteine; verbleibende Runtime-/Sandbox-/Pfadprüfungen im Plan.

### HalDo AppStore / Update Center

**Aufgabe:** Eine zentrale App-Entdeckung, Launch-, Versions- und Update-Ansicht.

**Statusgrenze:** Registry/Update Center vorhanden; gewünschte AppStore-Erweiterung zuerst in bestehende Architektur integrieren.

Die Fach-Apps bleiben eigenständig und besitzen ihre fachlichen Daten. Gemeinsame KI-, Voice-, Identity-, Device- und Runtime-Dienste liefern standardisierte Fähigkeiten, aber keine zweite App-Datenbank. Jarvis orchestriert nur deklarierte Skills mit passenden Berechtigungen.

## 9. Große Fach- und Produktprogramme

### 9.1 HalDo 3D Anatomie Pro Max Professional – Priorität P0

Ziel ist ein vollständiger, wissenschaftlich nachvollziehbarer 3D-Human-Atlas statt einer bloßen Knochen-Auswahl.

- **Skelett:** Schädel, Wirbelsäule, Rippen, Brustbein, Schultergürtel, Arme, Hände, Becken, Beine und Füße.
- **Gelenk-/Stützsystem:** Gelenkflächen, Knorpel, Kapseln, Menisken, Bänder, Sehnen, Bandscheiben und Faszien.
- **Muskeln:** oberflächliche und tiefe Schichten von Kopf bis Fuß, mit stabilen Struktur-IDs.
- **Nerven:** Gehirn, Hirnhäute, Rückenmark, Hirn-/Spinalnerven, Plexus, periphere und autonome Nerven.
- **Organsysteme:** Herz/Kreislauf, Lymphe/Immunsystem, Atmung, Verdauung, Harnwege, Fortpflanzung, Endokrinologie und Sinnesorgane.
- **Haut und Gewebe:** Hautschichten, Unterhaut, Faszien, Fett-/Bindegewebe sowie geeignete histologische Lernansichten.
- **Profile:** erwachsene männliche und weibliche Modelle; pädiatrische/neonatale Modelle nur mit klarer Alters- und Modellkennzeichnung.
- **Viewer:** drehen, zoomen, zentrieren, isolieren, ein-/ausblenden, Transparenz, Suche, anklickbare Strukturen, Seiten-/Schnittebenen, Lernmodus und Quiz.
- **Nachweis:** Modell-/Mesh-Manifest, Herkunft, Lizenz, Transformationen, Einheiten, Bounds, stabile Struktur-IDs und Abdeckungsmatrix mit vorhanden/fehlend/unklar/schematisch.

**Verbindliche Grenze:** Keine erfundenen Koordinaten, keine Platzhaltergeometrie als echte Anatomie, keine aus Mesh-Zahlen abgeleitete Vollständigkeitsbehauptung. Original-GLB-Dateien bleiben unverändert, bis Herkunft und Lizenz geprüft wurden. Avatar-Geometrie und Anatomie-Modelle bleiben getrennte Asset-Familien.


**Aktuelle Asset- und Profilgrenze (06.12.2026):** `models/adult_male/` hat 179 direkte GLB-Knochenteile. `models/adult_male/adult_female/` hat ebenfalls 179 gleichnamige Dateien, ist aber ein weiblich benanntes/adaptiertes Knochenprofil und kein unabhängig validierter weiblicher Ganzkörper. Der frühere Source-Space-Audit dokumentiert bei mindestens einem geprüften weiblich bezeichneten Coxal-GLB `adapted_from: adult_male`; diese Einzelbeobachtung darf nicht auf alle Dateien verallgemeinert werden. `models/adult_male/adult_female/baby.glb/` ist ein Ordner mit 178 GLBs, kein einzelnes Baby-Körpermodell. `models/infant/` und `models/neonate/` existieren nicht. Der neue [Profil-/Provenienz-Audit](../models/PROFILE_PROVENANCE_AUDIT_2026-12-06.md) hält diese Grenzen fest; die Profil-API gibt für Infant/Neonate keine Pfade mehr zurück und lehnt unbekannte IDs ab.

### 9.2 HalDo Arztbuch Pro Max Professional – Priorität P0

- Verschlüsselter persönlicher Tresor mit Legacy-Kompatibilität.
- Patienten- und Fallverwaltung, Anamnese, Allergien, Dokumente, Einwilligungen und Verlauf.
- Vitalwerte dokumentieren (z. B. Blutdruck, Blutzucker, Gewicht, Flüssigkeit); keine automatische Diagnose oder Bewertung vortäuschen.
- Medikamentenplan mit klar getrennten Zuständen wie verordnet, geplant, verabreicht, ausgelassen, verweigert und abgesetzt.
- Krankheiten, Symptome, Medikamente und Laborwerte A–Z mit Quellen, Stand, Kontext und fachlicher Prüfung.
- Pflegeplanung, Pflegedokumentation, Übergabe, Betreuung und Terminverwaltung.
- Krankenkassenunterlagen, Überweisungsentwürfe, Verträge, Druck/PDF und sichere Backups.
- Notfallübersicht und Geräteintegration nur mit echten, authentifizierten Verbindungen.
- HalDo AI darf Dokumente erklären und zusammenfassen, aber keine automatische Diagnose, Verordnung, Dosierung oder Therapieentscheidung treffen.

Eine statische GitHub-Pages-Web-App ist keine freigegebene Mehrbenutzer-Patientenakte für den klinischen Einsatz. Reale Patientennutzung erfordert zusätzlich ein geeignetes Backend, Rechte-/Mandantentrennung, sichere Schlüsselverwaltung, Audit, Backup/Restore, Datenschutz- und Rechtsprüfung.

### 9.3 HalDo Musik Studio Pro Max Professional – Priorität P1

Ziel: eigenständiges, echtes DAW-Studio; nicht bloß ein Musikkachel-/Demo-Generator.

- Mehrspur-Timeline, Arrangement, Aufnahme, Schnitt, Looping, Tempo, Takt, Tonart, MIDI und Audioimport.
- Instrumente, Samples, Effekte, Mixer, Busse, Automation, Master-FX, Visualizer, Autosave, Projektverwaltung und Export.
- Musikstile, Genres, kulturelle Traditionen und Instrumente breit abbilden; Rechte/Lizenzen pro Asset beachten.
- Stimmen für Solo, Duett, Gruppen und Chöre sowie männliche/weibliche/kindliche Stimmen nur dort, wo die verwendete Technologie und Rechte dies zulassen.
- Mehrsprachige Texte und Gesang – unter anderem Êzîdî, Kurdisch (Gorani/Sorani/Kurmanji/Badini), Hebräisch, Deutsch, Englisch, Französisch, Latein, Italienisch, Türkisch, Russisch und weitere Sprachen – mit Qualitäts- und Providerhinweisen.
- KI-Generierung nur mit nachgewiesenem Backend/Modell; keine frei erfundenen Live-Generierungen behaupten.
- Persönliche Performer-Szene und HalDo-Cyborg-Musiker als separates Living-Cast-Projekt integrieren.

### 9.4 HalDo Video Studio Pro Max Professional – Priorität P1

- Mehrspur-Timeline/NLE, Medienimport, Schnitt, Trimmen, Sequenzen, Übergänge, Titel und Untertitel.
- Audio-/Video-Synchronisierung, Voiceover, Farbkorrektur, Effekte, Vorschau, Renderstatus, Autosave und Export.
- KI-Bild-/Video-/Szenenwerkzeuge nur mit echten, ausgewiesenen Providern und klaren Rechten.
- Getrennte, lebendige Darsteller-/Performer-Pipeline; keine Szene durch eine einzelne Avatar-Animation als vollständiges Filmstudio ausgeben.

### 9.5 Living Identity, persönlicher Avatar und HalDo Clone Pro Max

- Alle gewünschten Rollen bleiben eigenständig auswählbar: HalDo AI, HalDo KI, HalDo Jarvis, HalDo Cyborg, HalDo Roboter und HalDo Hologramm.
- Das Original `logo.png` bleibt unverändert. Persönliche Bildvarianten erhalten separate Assets und klare Herkunft.
- Ziel sind echte, konsistente persönliche Human-/Android-/Cyborg-/Robot-/Hologramm-Varianten, Körper-/Kopf-Rigging, Blick, Mimik, Gesten, Stimme und echte Audio-gebundene Lippenbewegung.
- Die gemeinsame Voice-Hub-API nutzen; keine zweite SpeechRecognition-/TTS-Engine in jeder App anlegen.
- Mikrofonstart erfolgt nutzerinitiiert mit sichtbarem Status, Berechtigung, Stop und Widerruf. Keine heimliche Daueraufnahme.
- App-Aktionen werden nur über geprüfte Skills/Adapter und die zugehörigen Rechte ausgeführt. „Hören“ ist nicht gleich „beliebige Aktion darf ausgeführt werden“.

**Aktueller Entwicklungsstand zum Dokumentdatum:** Die sechs Begrüßungsrollen wurden mit PR #92 in `main` übernommen. Die Foto-Layer-Integration in das zentrale Living-Avatar-Fenster und die Delegation an den gemeinsamen Voice Hub wird separat in PR #93 geprüft; sie ist noch nicht Teil von `main`, solange dieser PR nicht gemergt ist. Die Foto-Layer-Stufe ist 2D-Bewegung/Statusanimation, kein echter 3D-Gesichts-Rig und kein Phonem-Lip-Sync.

### 9.6 Connected Device Ecosystem

- **HalDo Router AI Pro Max Professional:** lokales Router-/Mesh-/Endgeräteinventar, Profile, JSON-Portabilität, Gerätegraph und Capability-Modell; echte WLAN-/Router-/Mesh-Steuerung braucht native authentifizierte Adapter.
- **HalDo Car K.I.T.T. AI Pro Max:** eigenes Fahrzeugprofil und Wartungshistorie; OBD-II/CAN/OEM-Livewerte und Fahrzeugsteuerung sind nicht durch reine Browserregistrierung bewiesen.
- **HalDo Überwachungskamera AI Pro Max:** autorisiertes Kamerainventar und Metadaten; Streams, Aufnahmen, Bewegungserkennung und PTZ brauchen gesicherte Geräte-/Gateway-Anbindung.
- **HalDo Shared Device Hub:** gemeinsame Schnittstelle für Fähigkeiten, Status, Ereignisse und kontrollierte Aktionen.
- **Android-WLAN-Fähigkeitsadapter:** Infrastrukturprojekt; Mapping-/CI-Erfolg ist noch keine reale Hardwarekopplung.
- Blick-, Gesichts-, Kopf- und Handsteuerung bleibt ein eigener Berechtigungs-/Geräteadapter-Bereich.

## 10. Gemeinsame A–Z-Architekturregeln

1. **Eine stabile ID pro App.** Namen und UI-Bezeichnungen dürfen wechseln; App-ID, Daten-Key und Datenverantwortung bleiben eindeutig.
2. **Eine primäre A–Z-Kategorie.** Keine doppelten A–Z-Platzierungen oder parallelen Registry-Einträge.
3. **Ein aktiver Codepfad.** Bei Migrationen alte Dateien erst nach nachgewiesener Kompatibilität und Referenzprüfung entfernen.
4. **Eine gemeinsame Datenarchitektur.** App-Eigentümer bleiben eindeutig; keine parallelen konkurrierenden Datenbanken für dieselbe Fachfunktion.
5. **Gemeinsame KI/Voice/Identity/Device APIs.** Apps konsumieren definierte Schnittstellen, keine Kopien der Engines.
6. **Least Privilege.** Daten, Mikrofon, Kamera, Standort, Gerätezugriff und externe Provider nur nach benötigter Freigabe.
7. **Backend-Secrets bleiben serverseitig.** Keine API-Schlüssel in öffentlichem HTML/JS oder offenem LocalStorage.
8. **Provenance/Lizenzen.** Bild-, Audio-, Video-, 3D-, Medizin- und Wissensdaten haben Quelle, Lizenz, Version und Prüfstatus.
9. **Keine vorgetäuschten externen Funktionen.** Eine eingetragene URL ist kein Verbindungsnachweis; eine Modulregistrierung ist kein Hardware-Pairing.
10. **Fehlerfälle gehören zum Produkt.** Offline, fehlende Berechtigung, ungültige Daten, Abbruch, Wiederherstellung und Ressourcen-Cleanup testen.

## 11. Verbindliche Statusbegriffe

- **Gewünscht:** Nutzerwunsch wurde erfasst, Spezifikation noch nicht vollständig.
- **Geplant:** Zielumfang und Einordnung dokumentiert; keine fertige App.
- **In Arbeit:** konkreter Branch/PR oder klar abgegrenzte Aufgabe läuft.
- **Implementiert – Test offen:** Code und Launcher existieren, aber App-Kernabläufe sind nicht abgenommen.
- **Teilweise getestet:** nur die konkret genannten Browser-/CI-Fälle sind bestanden.
- **Vollständig freigegeben:** alle neun Abnahme-Gates auf einer geprüften Commit-SHA bestanden; Deployment separat verifiziert.

Eine Kategorie, ein Registry-Eintrag oder ein erfolgreicher Syntax-/Smoke-Test darf niemals als „vollständig“ markiert werden, wenn die Fachabläufe noch fehlen.

## 12. Priorisierte nächste Arbeit

### P0 – HalDo 3D Anatomie Pro Max Professional

Echte Meshes, Modellherkunft, vollständiger Katalog und Struktur-Abdeckungsmatrix; keine erfundenen Koordinaten.

### P0 – HalDo Arztbuch Pro Max Professional

Tresor, Patienten/Fälle, Dokumente, Vitalwerte als Dokumentation, Pflege, Medikamente/Laborquellen; keine automatische Diagnose.

### P1 – Living Personal Identity / HalDo Clone Pro Max

Originalfoto schützen, persönliche Varianten getrennt, echte 3D-Figur, rigging, Stimmen und Lippen-Sync erst nach Assets und Tests.

### P1 – HalDo Jarvis + gemeinsamer Voice Hub

Befehle, Intent-Routing, appübergreifende Skills, Berechtigungen, Abbruch, sichere KI-Backend-Verbindung.

### P1 – HalDo Musik Studio Pro Max Professional

DAW, Timeline/Tracks, Instrumente, Live-Aufnahme, Sprachen, Lyrics, Stimmen, Effekte, Autosave und Export.

### P1 – HalDo Video Studio Pro Max Professional

Echter NLE-Workflow, Timeline, Bild/Ton/Untertitel, Effekte, Export und rechtmäßige Medienpipelines.

### P1 – 43 noch nicht registrierte A–Z-Plan-IDs

Quellcode-Triage, kanonische IDs, fachlicher Umfang, Datenmodell und Startweg; keine Fake-Kacheln.

### P1 – Connected Device Ecosystem

Router AI, K.I.T.T., Kamera, Android Adapter, Device Hub; Hardware nur mit echtem authentifiziertem Adapter.

### P2 – HalDo AppStore App Pro / Anwälte / Gesetze / Logo und Patent

Bestehende Module prüfen, einzelne Apps separat spezifizieren und nur belegte Integrationen freigeben.

### P2 – Creator Asset Hub / AI Context Hub / Evidence Graph

Gemeinsame Asset-/Provenance-/Kontextarchitektur ohne parallele Datensilos.

**Arbeitsreihenfolge innerhalb P0:** zuerst echte Quelle/Manifest und einen echten anatomischen Mesh-/Datenpfad nachweisen; dann Strukturabdeckung erweitern. Arztbuch parallel anhand realer Patienten-/Fallabläufe, Tresor-Sicherheit und Fehlerfällen ausbauen. Keine weiteren bloßen App-Namen oder Oberflächen als Ersatz.

## 13. Neun verbindliche App-Abnahme-Gates

1. Registry: stabile ID, Name, genau eine richtige Kategorie.
2. Launcher: echter Startweg in der Haupt-Shell, Fehler beim fehlenden Modul.
3. Kernabläufe: positive und negative App-spezifische Browserfälle.
4. Datenlebenszyklus: Speichern, Wiederöffnen, Export/Import oder begründete Nichtanwendbarkeit.
5. Fehlerbehandlung: Offline-/Berechtigungs-/Dateifehler, Abbruch und Wiederherstellung.
6. Sicherheit/Datenschutz: Validierung, sensible Daten, Rechte und keine eingebauten Geheimnisse.
7. Responsive/Barrierefreiheit: Desktop, Mobil, Tastatur, Fokus, Touch und reduzierte Bewegung.
8. Dokumentation: Voraussetzungen, Grenzen, Hilfetext und Support.
9. Release-CI: reproduzierbare Checks auf genau dem geprüften Commit.

## 14. Aktualisierungspflicht in jedem künftigen Entwicklungsschritt

Vor jeder Änderung:
1. `main`-Commit, Branches und offene PRs neu lesen.
2. Dieses Produktgedächtnis, den Fach-Roadmap-Eintrag und die aktive App-Registry prüfen.
3. Bereits vorhandene IDs, Inline-Module, Assets, Daten-Keys und Launcher-Verträge abgleichen.
4. Doppelte Implementierungen und unklare Datenverantwortung vermeiden.

Nach jeder Änderung:
1. Markdown- und JSON-Katalog gemeinsam aktualisieren.
2. Status, App-ID, A–Z-Buchstabe, Zielpfad und nächste Abnahme eintragen.
3. App-spezifische und übergreifende Tests durchführen.
4. GitHub-Dateien nach dem Schreiben erneut lesen und Commit-/Blob-SHAs kontrollieren.
5. Erst nach allen erforderlichen CI-Nachweisen einen PR mergen und erst nach erfolgreichem Pages-Build als live bezeichnen.

**Leitsatz:** Ein HalDo. Eine Architektur. Eine kanonische App-Liste. Alle Wünsche bleiben dokumentiert; jede Fertigmeldung bleibt an überprüfbare Funktion gebunden.


## 15. Sitzungsnotiz und verbindlicher Nutzerauftrag – 06.12.2026

Der Nutzer hat ausdrücklich festgelegt, dass die vollständige bekannte HalDo-App-Landschaft und sämtliche geplanten/gewünschten Funktionen dauerhaft im Repository und als Arbeitsgedächtnis für jede weitere Entwicklung erhalten bleiben sollen. **Diese Datei und das maschinenlesbare JSON sind dafür die kanonische A–Z-Quelle.** Die ursprüngliche 75er-Kernwunschliste, die 26 Kategorien, die 43 konkret benannten offenen Plan-IDs, sämtliche ausdrücklich zusätzlich gewünschten Apps und die Fachprogramme bleiben erhalten. Die 241 noch nicht spezifizierten Sollplätze bleiben bewusst unbenannt; wir erfinden keine App-Namen oder Anforderungen, um die Zahl 375 zu füllen.

### Verbindliche A–Z-Pflege

- Jeder neue Nutzerwunsch erhält Datum, betroffene App/Plattformfunktion, gewünschten Umfang, Status, Priorität und Abnahmekriterien.
- Vor einer neuen App-ID werden bestehende Registry-IDs, Inline-Module, AppStore, A–Z-Zuordnungen und App-Datenverantwortung geprüft. Gleiche Funktionen werden in vorhandene Apps integriert, keine konkurrierenden Duplikate erzeugt.
- Der Katalog trennt immer: geplant, in Arbeit, implementiert – Test offen, teilweise getestet und vollständig freigegeben.
- Die 375 Sollplätze sind ein langfristiges Kapazitätsziel, nicht die Anzahl installierter oder fertiger Apps.
- Nach jeder Umsetzung werden Markdown- und JSON-Katalog, Gesamtmasterplan, Fach-Roadmap, Inventaraudit und – nur bei echtem Funktionsnachweis – das App Acceptance Gate synchronisiert.

### Persönliche HalDo-Identität und sechs Rollen

Als gemeinsame persönliche Identität sind diese sechs auswählbaren Rollen festgehalten:

1. HalDo AI Pro Max Professional
2. HalDo KI Pro Max Professional
3. HalDo Jarvis Pro Max Professional
4. HalDo Cyborg Pro Max Professional
5. HalDo Roboter Pro Max Professional
6. HalDo Hologramm Pro Max Professional

**Nachweis auf main:** PR [#92](https://github.com/haldoaios-Official/HalDo/pull/92) übernahm die sechs Welcome-Rollen. PR [#93](https://github.com/haldoaios-Official/HalDo/pull/93) wurde am 06.12.2026 mit Merge-Commit 121a9ffdfce1251aeb502ed0fa57ab8a2abd0b64 integriert. Der neue Avatar verwendet das bestehende, unveränderte logo.png als Foto-Layer, speichert die gewählte Rolle lokal, delegiert Spracheingabe/-ausgabe und Stop an den gemeinsamen Voice Hub und synchronisiert die Zustände mit Living Identity. Der Foto-Avatar-Browserlauf bestand mit **10/10 Prüfschritten** (Actions-Lauf #47702887456); die übrigen im PR ausgelösten Shell-/App-Regressionen waren ebenfalls erfolgreich.

**Klare Grenze:** Die sechs Modi sind aktuell Rollen-/Farb-/Lichtprofile auf demselben Originalporträt mit 2D-Bewegung und sichtbaren UI-Zuständen. Noch offen bleiben eigenständige fotorealistische Bildableitungen, vollständige Körper, 3D-Rigging, Blick-/Gesichts-Morph-Targets, Motion Capture, Phonem-Lip-Sync, eine persönliche verifizierte Stimme und die vollumfängliche autonome Agenten-/Aufgabenpipeline. logo.png wird nie überschrieben; persönliche Rohreferenzen werden nicht ungefragt öffentlich übertragen.

### Gewünschter Interaktions- und Handlungsvertrag

Die Identität soll auf natürliche Ansprache wie „HalDo“ oder „Hallo HalDo“ reagieren, Anweisungen verstehen, Fragen beantworten, freigegebene Inhalte bearbeiten und unterstützte App-Aufgaben ausführen. Dafür gilt verbindlich diese gemeinsame Pipeline – keine zweite Sprach-/KI-Engine in jeder App:

1. **Aktivierung:** Mikrofon/Wake-Word nur nach ausdrücklicher Nutzerfreigabe; sichtbarer Mikrofon-/Listening-Status, sofortiger Stop und Widerruf. Kein heimliches Dauerhören.
2. **Spracherkennung:** Ein gemeinsamer STT-/Voice-Hub liefert den erkannten Text und markiert die tatsächlich verfügbare Sprache/Engine.
3. **Verstehen und Routing:** HalDo AI/KI und Jarvis bestimmen App-Kontext, Absicht und benötigten Skill. Freie KI-Antworten benötigen einen erreichbaren, sicheren Backend-/Provider-Dienst.
4. **Berechtigte Aktionen:** Nur registrierte Skills und Adapter. Reversible, lokal begrenzte Aktionen dürfen nach den definierten Rechten laufen; externe, sensible, destruktive oder gerätebezogene Aktionen benötigen Vorschau und explizite Bestätigung; verbotene Aktionen bleiben gesperrt.
5. **Ausführung:** Die jeweilige Fach-App bleibt Eigentümer ihrer Daten. Änderungen erfolgen über ihren geprüften Datenvertrag – nicht über beliebigen JavaScript-/Shell-Code.
6. **Ergebnis:** Erfolg wird erst nach bestätigter Ausführung gemeldet; Fehler, fehlende Verbindung, fehlende Rechte und Abbruch bleiben sichtbar. Die gemeinsame TTS gibt die Antwort aus und Living Identity zeigt idle/listening/thinking/speaking/error.
7. **Nachweis:** Browser-/Gerätetests prüfen Sprache, Intent, Aktionen, Rechte, Fehler, Rücknahme, Datenpersistenz und mobile Bedienung separat.

Diese Anforderungen gelten appübergreifend für Jarvis, Arztbuch, Anatomie, Musik-/Videostudio, Router, K.I.T.T., Kamera und weitere A–Z-Apps, ohne fachliche Daten oder Berechtigungen zwischen Apps zu vermischen.

### Arbeitsbeginn bei jeder neuen Sitzung

Zuerst den aktuellen main-Commit und offene PRs lesen; danach diesen A–Z-Katalog, HALDO_MASTERPLAN.md, HALDO_PRODUCT_ROADMAP_BACKLOG.md, HALDO_APP_INVENTORY_AUDIT.md, HALDO_APP_ACCEPTANCE_GATE.md, A–Z-Triage und betroffene Fach-Masterpläne prüfen. Danach den nächsten abgegrenzten Arbeitsschritt ausführen, Tests abwarten, Ergebnisse in den kanonischen Dokumenten aktualisieren und erst nach vollständiger Abnahme freigeben.

**Leitsatz:** Alle Wünsche bleiben auffindbar. Eine zentrale A–Z-Liste. Eine Architektur. Echte Funktionen und ehrliche Nachweise.


## 16. Produktanforderung und Umsetzung – moderner HalDo AppStore A–Z – 10.12.2026

Der Nutzer hat ausdrücklich klargestellt, dass HalDo AI OS Pro Max Professional seine Apps und unterschiedlichen Funktionsbereiche sichtbar, auffindbar, öffnbar und praktisch ausprobierbar machen soll. Der Entwicklungsfortschritt darf sich nicht auf isolierte Anatomie-Audits beschränken, während die zentrale Produkterfahrung schwer auffindbar bleibt. Die Anatomie-Prüfung bleibt bestehen, wird aber parallel zur eigentlichen Produktplattform weitergeführt.

### 16.1 Historischer Snapshot vom 10.12.2026 – keine aktuellen Kennzahlen
Die verbindliche Datenquelle bleibt haldo-az-product-catalog.json. Der verifizierte Hauptcode-Snapshot trennt:
- **26 A–Z-Kategorien**;
- **375 geplante Sollplätze**;
- **91 aktuelle Runtime-Registry-Apps**;
- **43 individuell benannte offene Plan-IDs**;
- **241 weitere Sollplätze**, die noch nicht einzeln spezifiziert sind.

Die 375 Sollplätze sind keine Zahl fertiger Apps. Der AppStore darf deshalb weder 241 fiktive Namen/Funktionen erfinden noch eine offene Plan-ID als installierte App oder als startbar markieren.

### 16.2 Gemeinsame Store-Oberfläche statt zweitem App-Verzeichnis
Im bestehenden HalDo System Center Pro wurde eine zusätzliche Ansicht AppStore · A–Z ergänzt. Sie verwendet denselben kanonischen JSON-Katalog und die aktuelle HalDo.Registry-/HalDo.Launch-Laufzeit:
- 91 registrierte Apps werden mit aktuellem Runtime-Eintrag, erkanntem Modul und Launcherstatus abgeglichen.
- Ein App-Startknopf erscheint nur, wenn der konkrete Runtime-Eintrag existiert und das System Center einen Launcher-Weg erkennt. Generische Basis-Apps werden als solche gekennzeichnet.
- Die 43 benannten offenen Plan-IDs werden mit sourceFinding/Befund und nextAction angezeigt, aber erhalten keinen Fake-Startknopf.
- Die 241 unbenannten Sollplätze werden je Kategorie als Restkapazität angezeigt, nicht als einzelne App-Karten.
- Suche, Kategorie- und Statusfilter erleichtern das Auffinden.
- Die existierende stabile ID app-registry bleibt erhalten. Der bestehende AppBrowser wird auf den zentralen AppStore weitergeleitet; es entsteht keine zweite Registry-ID und keine konkurrierende App-Liste.

### 16.3 Umsetzung und Prüfstand
**Gemergter PR:** [#113 – HalDo AppStore A–Z aus kanonischem Produktkatalog](https://github.com/haldoaios-Official/HalDo/pull/113) – Merge am 10.12.2026 um 04:00:36 UTC, Merge-Commit `6924a24450487650e1c4bd372d84b872a3cd65ab`.  
**Branch:** feature/haldo-a-z-app-explorer-20261210  
**System-Center-Code:** HalDo/apps/system-center/haldo-system-center.js  
**Browser-Vertrag:** scripts/test-system-center-main.mjs

Die Browserregression prüft zusätzlich:
- sieben Bereiche einschließlich der neuen AppStore-Ansicht;
- 26 Kategorien und 134 benannte App-/Plan-IDs (91 registriert + 43 geplant);
- korrekte Kennzahlen 375 / 91 / 43 / 241;
- Plan-IDs ohne Startknopf, jedoch mit Befund und nächstem Arbeitsschritt;
- Startfilter nur für registrierte Apps mit erkanntem Launcher-Weg;
- Suche und Filter für Kategorie D und eine offene Plan-ID;
- bestehende app-registry-ID und AppStore-API.

**Historischer Teststatus (10.12.2026, vor dem Merge):** Der System-Center-Haupt-Shell-Chromiumschritt bestand im damaligen A–Z-Inventarlauf und im separaten Router-AI-Lauf. Die damalige Rest-CI wurde noch durch Anatomie-, 179-GLB-Skelett-, Jarvis-, AI-Memory- und Galerieprüfungen ergänzt.

### 16.4 Nachtrag zum Main-Stand (16.12.2026)
PR #113 ist gemergt. Im aktuellen Main-Inventarlauf [49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061) bestand die System-Center-Haupt-Shell mit **10/10** Prüfungen; nachgewiesen sind unter anderem der echte Launcher und das Öffnen der AppStore-Oberfläche. Der gesamte Inventarworkflow bestand 75/75 Schritte. Der GitHub-Pages-Build [49860826497](https://github.com/haldoaios-Official/HalDo/actions/runs/49860826497) war erfolgreich. Die Integration macht den AppStore in `main` verfügbar, aber nicht automatisch jede gelistete App vollständig freigegeben.

**Leitlinie:** Eine zentrale App-Liste. Alle bekannten Apps und Pläne auffindbar. Echte Startwege statt Fake-Buttons. Nutzbare Funktionen statt bloßer Kacheln. Nachweis vor Freigabe.


## 17. Registry-Nachführung 11.12.2026 – vorhandener API-Tester sichtbar gemacht

Der API-Tester war bereits als `HalDo.ApiTester.open()` implementiert, hatte einen zentralen Dispatcher-Eintrag `api-tester → ApiTester` und war im Entwickler-Pro-Menü verlinkt. Die Z-Kategorie enthielt die ID ebenfalls. Es fehlte allein der Eintrag in der finalen Live-Registry; deshalb blendete der Live-A–Z-Browser die bereits vorhandene Funktion aus.

PR [#146 – vorhandenen API-Tester in Live-A–Z aufnehmen](https://github.com/haldoaios-Official/HalDo/pull/146) ergänzt genau eine bedingte Registry-Erweiterung: Nur wenn `HalDo.ApiTester.open()` vorhanden ist, wird `api-tester` in die Registry aufgenommen. Die bestehende Route, der bestehende Handler und das Entwickler-Untermenü bleiben erhalten. Es entsteht keine zweite Implementierung und kein weiterer App- oder Storage-Schlüssel.

**Historischer Kandidaten-Snapshot des damaligen PR #146 (Stand 11.12.2026):** 72 Basis-Registry-IDs + 20 dynamische Laufzeit-Ergänzungen = 92 Registry-Apps; 123 statische A–Z-IDs + 10 Modul-Zuordnungen + 1 System-Center-Zuordnung = 134 eindeutige Kategorienzuordnungen; 42 noch nicht registrierte Kategorie-IDs; 241 nicht einzeln benannte Sollplätze. Die aktuellen Kandidatenzahlen stehen in Abschnitt 2 und in der JSON-`verifiedSnapshot`-Prüfung.

**Abnahmegrenze:** Die Registry-Aufnahme belegt Sichtbarkeit/Startweg, nicht die vollständige Freigabe. Die vorhandene API-Tester-Sicherheitsprüfung aus PR [#134](https://github.com/haldoaios-Official/HalDo/pull/134) prüft URL-/Protokollregeln, Credentials-/Cookie-/Referrer-Ausschluss, Request-/Response-Grenzen, Fehlerausgabe und Timeout. Der API-Tester bleibt ein browserseitiger HTTP-Client; CORS-/Browsergrenzen gelten weiterhin, und es gibt keinen Backend-Proxy oder Credential-Tresor. Er zählt weiterhin zu den Apps mit offener individueller Abnahme.


## Aktueller Registry-Port — Fitness Pro (16.12.2026)

Die bereits vorhandene Kategorie-D-ID `fitness` ist nun durch das kanonische Modul `HalDo/apps/fitness/haldo-fitness.js` in der dynamischen Live-Registry vertreten. Es wird keine neue A–Z-ID erzeugt und keine zweite Platzierung angelegt.

Aktualisierte Laufzeitabdeckung:
- 72 Basis-Registry-Apps und 21 dynamische Module = **93 eindeutige Live-Apps**.
- **134** eindeutige Kategorie-Zuordnungen bleiben erhalten.
- **41** geplante IDs sind weiterhin nicht registriert.

Die App bleibt **nicht freigegeben**. Die neun individuellen Fitness-Release-Gates müssen separat belegt werden; die Aufnahme in den Registry-Katalog ist nur ein Launcher-/Katalogschritt.


## 18. Reiseplaner und Packliste – kanonischer Modul-Port (16.12.2026)

Die bestehenden A–Z-IDs `trip` und `packing` wurden über PR [#248](https://github.com/haldoaios-Official/HalDo/pull/248) am 16.12.2026 in `main` übernommen (Merge-Commit `d3a10c58ee51d0481f9289b60b3f2d3493810865`). Sie werden durch die gemeinsame Quelle `HalDo/apps/travel/haldo-travel-planner.js` geladen. Die vorhandenen Travel-Menüeinträge und zentralen Routen bleiben erhalten; die beiden alten Inline-Kopien in `index.html` sind entfernt.

**Reiseplaner:** Reisen mit Reiseziel, Start-/Enddatum, Notizen und optionalem Budget; Stopps mit Ort, Datum, Uhrzeit, Notiz und optionalen Kosten; Bearbeiten/Löschen und JSON-Export. Die Legacy-Felder `dest` und `date` bleiben im Datensatz erhalten.

**Packliste:** Mehrere Packlisten, optionale Zuordnung zu einer Reise, Vorlagen (Strand/Stadt/Winter/Business/Wandern), eigene Gegenstände, Mengen, Erledigt-Status und JSON-Export. Der alte Schlüssel `haldo_packing_v1` wird weiterverwendet; das frühere Objektformat wird beim Lesen in das neue Listenmodell überführt.

**Speicher- und Sicherheitsgrenzen:** Der bestehende HalDo-Store bleibt die Datenquelle. Die Schlüssel `haldo_trips_v1` und `haldo_packing_v1` werden nicht ersetzt. Fehler beim Schreiben dürfen nicht als Erfolg gemeldet werden; dynamische Werte werden vor dem HTML-Rendering escaped.

**Nicht implementiert:** keine Buchungs- oder Zahlungsanbieter, keine Live-Flüge/Hotels, keine Karten-/Routen-API, keine automatische Reise-Synchronisierung und keine Cloud-Freigabe.

**Verifizierter Main-Registry-Snapshot:** 72 Basis-IDs + 23 dynamische Registry-IDs = 95 Apps; 123 statische IDs + 10 Modul-Zuordnungen + 1 System-Center-Zuordnung = 134 eindeutige A–Z-Zuordnungen; 39 verbleibende nicht registrierte Plan-IDs; 241 weiterhin unbenannte Sollplätze.

**Abnahmegrenze:** Die Module sind in `main` integriert. Der aktuelle Haupt-Shell-Lauf [49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061) bestätigte die gemeinsame Reise-/Packlistenregression mit 17/17 Prüfungen: Altbestandsmigration, CRUD, Datumsvalidierung, Stopps, Kosten, Vorlagen, Mengen, Speicherfehler, XSS-Ausgabe, Reload und 390/360/320-px-Layouts. Beide Apps bleiben ohne vollständige app-spezifische Produktfreigabe.

## QR Studio und QR Sticker – technische Umsetzung (PR #268, 16.12.2026)

Die vorhandenen IDs `qr` und `qr-sticker` wurden durch PR [#268](https://github.com/haldoaios-Official/HalDo/pull/268) am 16.12.2026 in `main` integriert. Beide verwenden das gemeinsame Modul `HalDo/apps/qr/haldo-qr-apps.js`. Der QR-Renderer ist lokal im Repository gebündelt (qrcode-generator 2.0.4, MIT); die QR-Nutzlast wird nicht an einen QR-Erzeugungsdienst übertragen.

Im vollständigen Main-Inventarlauf [49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061) bestanden QR Studio **8/8** und QR Sticker **6/6** Browser-Szenarien. Beide bestehenden Registry-IDs sind als getrennte `partial`-Abnahmeeinträge erfasst. Diese Tests sind ein begrenzter technischer Teilnachweis, keine Vollfreigabe. Scannen, dauerhafte Sammlung, Synchronisierung und reale Drucker-/Kamerakompatibilität bleiben offen.

## Aktueller Main-Prüfstand nach den Merges PR #248/#265/#267/#268 – 16.12.2026

Main-Commit `c66dd0d65d4a7c553ffda98ef4defe13e424f0c8` bestand den vollständigen A–Z-/Inventarworkflow [49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061) mit **75/75 Schritten**: 95 Runtime-Apps (72 Basis + 23 dynamische), 26 Kategorien, 134 eindeutige A–Z-Zuordnungen, 39 geplante IDs ohne Runtime-Eintrag und 0 unzugeordnete Apps. QR Studio 8/8 und QR Sticker 6/6; Reiseplaner/Packliste 17/17. Der Project-Catalog-Abgleich bestätigte 1.001 Dateien mit exakten Pfaden, Bytegrößen und Statussummen. Der GitHub-Pages-Build [49860826497](https://github.com/haldoaios-Official/HalDo/actions/runs/49860826497) war erfolgreich. Acceptance bleibt 0 vollständig freigegeben, 6 teilweise browsergeprüft, 89 mit offenen app-spezifischen Gates.

### Nachtrag PR #271 – Kontakt-vCard-Zeilenumbruchschutz

Die Kontakt-vCard-Funktion wurde zusätzlich gegen CR/LF-Eigenschaftsinjektion gehärtet. Der produktive vCard-Escaper normalisiert CRLF, CR und LF; die Chromium-Regressionssuite prüft die normale Kontaktkarte sowie die drei Zeilenumbruchvarianten direkt. Vollständiger PR-Inventarlauf **75/75**, QR Studio **9/9**, QR Sticker **6/6** ([Run 49920048501](https://github.com/haldoaios-Official/HalDo/actions/runs/49920048501), PR-Head `ed829c94e702f93c1b0e67dbb1f57e298d677fca`). Dieser zusätzliche Sicherheitsnachweis hebt keine der neun Release-Gates auf.


## PR #289 – Emoji Pro Max in den kanonischen A–Z-Katalog aufgenommen (17.12.2026)

Der Kandidatenstand des PR-Branches `feat/haldo-chat-emoji-pro-max-20261217` ergänzt `emoji-pro` als registrierte App in Kategorie K. Sie steht zusätzlich zur weiterhin modulverwalteten App `keyboard-pro` und wird nicht als offene Plan-ID geführt.

- 72 Basis-Registry-Apps + 24 dynamische Registry-Apps = **96 aktive Registry-Apps**.
- 124 statische A–Z-IDs + 10 modulverwaltete IDs + 1 System-Center-ID = **135 eindeutige A–Z-Zuordnungen**.
- **96** registrierte Katalogeinträge, **39** weiterhin offene benannte Plan-IDs und **240** nicht einzeln benannte Sollplätze.
- Die Gesamtkapazität bleibt **375** über 26 Kategorien.

**Statusgrenze:** Diese Zahlen und der Katalogeintrag gelten für den offenen Draft-PR #289. Sie sind noch keine Änderung an `main` und keine Veröffentlichung auf GitHub Pages. Die App-Aufnahme ist keine vollständige Funktionsfreigabe.

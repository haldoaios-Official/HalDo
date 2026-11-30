# HalDo AI OS Pro Max – A–Z-App-Abdeckungsprüfung

Prüfdatum: 30.11.2026  
Geprüfter Quellstand: PR #30, Branch `fix/haldo-live-az-app-browser-20261130`  
Basis von `main`: `0506f67866d92952777f85032a75e779bc25b1cd`

## Prüfgrenze

Diese Auswertung vergleicht die A–Z-Kategorie-IDs, die Featured-Registry, den finalen Dispatcher aus v157 und die späteren v158–v160-Launcher-Wrapper. Sie ist eine **statische Quellcode-Inventur**. Eine vorhandene Route und eine `.open()`-Methode beweisen noch keinen erfolgreichen Browserstart, keine vollständigen App-Funktionen und keine Daten-/Mobil-/Sicherheitsabnahme.

## Ergebnis

| Kennzahl | Ergebnis | Bedeutung |
|---|---:|---|
| Geplante A–Z-Plätze | 375 | Planungskapazität, keine Zahl fertiger Apps |
| Registry-Einträge | 85 | 71 Basis-Einträge + 14 dynamische Ergänzungen |
| A–Z-Kategorien | 26 | A bis Z |
| Live-Kategorie-Platzierungen | 147 | 140 statische + 7 Laufzeit-Ergänzungen |
| Eindeutige Kategorie-IDs | 114 | Nach Entfernen von Mehrfachzuordnungen |
| Kategorie-IDs ohne Registry | 44 | Im A–Z-Mapping vorhanden, aber nicht als benannte Registry-App aufgelöst |
| Registry-IDs ohne A–Z-Kategorie | 15 | Registriert, aber keiner Kategorie zugewiesen |

Die 44 Kategorie-IDs ohne Registry-Eintrag zerfallen in **41 IDs mit expliziter finaler Route und einem zugeordneten Modul**, **eine vorhandene Moduldefinition ohne eigene finale Route** und **zwei Unterfunktionen des Medienmenüs ohne eigenständiges App-Modul**.

## 1. Kategorisierte IDs ohne Registry-Eintrag

| Kategorie | App-ID | Modul im Quellcode | Statischer Befund |
|---|---|---|---|
| A | `chat` | `Chat` | Route + Modul vorhanden; Namens-/Abgrenzung zu `chat-pro` vor Registrierung prüfen |
| D | `fitness` | `Fitness` | Route + Modul vorhanden |
| D | `symptom` | `SymptomChecker` | Route + Modul vorhanden |
| D | `meds` | `Meds` | Route + Modul vorhanden |
| D | `anatomy` | `Anatomy` | Route + Modul vorhanden; 3D-Anatomie separat funktional abnehmen |
| D | `nutrition` | `Nutrition` | Route + Modul vorhanden |
| D | `impfungen` | `Impfungen` | Route + Modul vorhanden |
| D | `lab` | `Lab` | Route + Modul vorhanden |
| D | `mental` | `MentalHealth` | Route + Modul vorhanden |
| E | `job-search` | `JobSearch` | Route + Modul vorhanden |
| E | `bewerbung` | `Bewerbung` | Route + Modul vorhanden |
| E | `zeiterfassung` | `Zeiterfassung` | Route + Modul vorhanden |
| E | `projekte` | `Projekte` | Route + Modul vorhanden |
| E | `meeting` | `MeetingNotizen` | Route + Modul vorhanden |
| E | `report` | `ReportGen` | Route + Modul vorhanden |
| E | `absence` | `Absence` | Route + Modul vorhanden |
| E | `gehalt` | `Gehalt` | Route + Modul vorhanden |
| F | `budget` | `Budget` | Route + Modul vorhanden |
| F | `crypto` | `Crypto` | Route + Modul vorhanden |
| F | `aktien` | `Aktien` | **Modul vorhanden, finale Route fehlt**; Daten sind ausdrücklich Beispieldaten, keine Live-Börse |
| F | `tax` | `Tax` | Route + Modul vorhanden |
| M | `video` | `VideoPlayer` | Route + Modul vorhanden |
| M | `gallery` | `Gallery` | Route + Modul vorhanden |
| M | `podcasts` | `Podcasts` | Route + Modul vorhanden |
| M | `radio` | `Radio` | Route + Modul vorhanden |
| M | `mediathek` | `Mediathek` | Route + Modul vorhanden |
| M | `streaming` | `Streaming` | Route + Modul vorhanden |
| M | `playlists` | Unterfunktion in `Medien` | **Kein eigenständiges Modul**; derzeit generische Listenfunktion |
| M | `karaoke` | Unterfunktion in `Medien` | **Kein eigenständiges Modul**; derzeit generische Listenfunktion |
| O | `browser` | `Browser` | Route + Modul vorhanden |
| O | `cloud` | `Cloud` | Route + Modul vorhanden |
| O | `downloads` | `Downloads` | Route + Modul vorhanden |
| O | `search` | `Search` | Route + Modul vorhanden |
| O | `social` | `Social` | Route + Modul vorhanden |
| O | `news` | `News` | Route + Modul vorhanden |
| T | `trip` | `TripPlanner` | Route + Modul vorhanden |
| T | `packing` | `Packing` | Route + Modul vorhanden |
| T | `phrasebook` | `Phrasebook` | Route + Modul vorhanden |
| T | `wonders` | `Wonders` | Route + Modul vorhanden |
| Z | `code-editor` | `CodeEditor` | Route + Modul vorhanden |
| Z | `terminal` | `Terminal` | Route + Modul vorhanden |
| Z | `api-tester` | `ApiTester` | Route + Modul vorhanden |
| Z | `debugger` | `Debugger` | Route + Modul vorhanden |
| Z | `devtools` | `DevTools` | Route + Modul vorhanden |

### Konkrete Folgen

- Die Kategorien **E** und **Z** besitzen bereits Module und Route-Zuordnungen, aber alle 13 dort aufgeführten App-IDs fehlen in der Registry. Deshalb erscheinen sie nicht als benannte A–Z-Kacheln im App-Browser.
- `aktien` hat `HalDo.Aktien.open()`, aber der finale Dispatcher kennt die ID nicht in seiner `ROUTES`-Tabelle. Der Fallback prüft `H[app.id]`; die ID `aktien` trifft nicht automatisch das großgeschriebene Objekt `HalDo.Aktien`. Der Finanz-Hub öffnet das Modul über seinen eigenen Untermenü-Handler. Ein direkter A–Z-Start wäre daher erst nach einer gezielten Route-Korrektur zuverlässig.
- `playlists` und `karaoke` werden aus `HalDo.Medien` mit `factory.list()` erzeugt. Das ist eine generische Listen-Unterfunktion, keine eigenständige Playlist-Verwaltung oder Karaoke-Wiedergabe-App. Vor einer Registrierung muss entschieden werden, ob daraus echte eigenständige Apps werden oder sie Unterfunktionen des Medienmenüs bleiben.

## 2. Registry-Apps ohne A–Z-Kategorie

| App-ID | Modul / Startweg | Einordnung | Kategorie-Vorschlag (nicht umgesetzt) |
|---|---|---|---|
| `reminders` | `Reminders` · Route + Modul | Eigenständige App vorhanden | Y · Your Life |
| `calendar` | `Calendar` · Route + Modul | Eigenständige App vorhanden | Y · Your Life |
| `contacts` | `KontaktePro` · Route + Modul | Eigenständige App vorhanden | O · Online |
| `calculator` | `Calc` · Route + Modul | Eigenständige App vorhanden | Q · Wissenschaft |
| `timer` | `TimerApp` · Route + Modul | Eigenständige App vorhanden | Y · Your Life |
| `translator` | `Translator` · Route + Modul | Eigenständige App vorhanden | U · Universität |
| `camera` | `Camera` · Route + Modul | Eigenständige App vorhanden | M · Medien |
| `documents` | `DokumentePro` · Route + Modul | Eigenständige App vorhanden | N · Notizen |
| `update-center` | `UpdateCenter` · Route + Modul | System-App vorhanden | S · System |
| `language-voice` | `LanguageVoiceStudio` · eigener späterer Launcher-Wrapper | Spezialmodul vorhanden | V · Voice |
| `ai-voice-core` | `VoiceCore` / `AIVoiceCore` · eigener späterer Launcher-Wrapper | Gemeinsamer Sprachkern vorhanden | V · Voice |
| `system-diagnostics` | `SystemDiagnostics` · eigener späterer Launcher-Wrapper | Diagnosemodul vorhanden | S · System |
| `utilities` | Kein passendes `.open()`-Modul und keine finale Route nachgewiesen | Registry-Platzhalter / Implementierung offen | Noch nicht zuordnen |
| `analyzer` | Kein passendes `.open()`-Modul und keine finale Route nachgewiesen | Registry-Platzhalter / Implementierung offen | Noch nicht zuordnen |
| `datecalc` | Kein passendes `.open()`-Modul und keine finale Route nachgewiesen | Registry-Platzhalter / Implementierung offen | Noch nicht zuordnen |

Die drei Spezialmodule sind nicht bloß deshalb defekt, weil sie in der finalen v157-`ROUTES`-Tabelle fehlen: v158, v159 und v160 ergänzen danach eigene `H.Launch`-Wrapper, und v161 umschließt die gesamte Startkette mit dem Welcome-Erlebnis. Der neue Vertragstest schützt diese späteren Wrapper ausdrücklich.

## 3. Sicherer nächster Umsetzungsschritt

1. **E und Z zuerst:** Die vorhandenen acht Arbeits-Module und fünf Entwickler-Module einzeln im Browser starten und auf sichtbaren Inhalt, Fehler und grundlegende Aktionen prüfen.
2. Erst nach bestandener Einzelprüfung die jeweiligen IDs in kleinen Gruppen zur Registry hinzufügen. Keine App nur aufgrund einer Überschrift oder eines vorhandenen `.open()`-Namens als fertig markieren.
3. `aktien` separat mit einer eindeutigen Route versehen und den Beispieldaten-Hinweis beibehalten, bis eine echte Datenquelle und Aktualisierungslogik geprüft sind.
4. Für Playlists und Karaoke eine bewusste Produktentscheidung treffen: echte eigenständige Module oder klar gekennzeichnete Medien-Unterfunktionen.
5. `utilities`, `analyzer` und `datecalc` erst registrierungsfähig machen, wenn ein konkreter Funktionsumfang und ein echter Startweg vorhanden sind.

**Keine dieser vorgeschlagenen Kategorie-Zuordnungen ist in diesem Audit umgesetzt.** Die Datei hält den Bestand fest und verhindert, dass Unterfunktionen oder Platzhalter versehentlich als fertige Apps gezählt werden.

## 4. Reproduzierbarkeit

- `scripts/test-app-az-coverage.mjs` prüft die erwarteten 44 und 15 IDs, alle 41 expliziten Route-/Modul-Paare, die `aktien`-Routenlücke, die Medien-Unterfunktionen sowie die drei fehlenden Basis-Apps.
- `scripts/test-app-inventory-audit.mjs` prüft Registry, 26 Kategorien, 375 Sollplätze, 147 Platzierungen und 114 eindeutige Kategorie-IDs.
- `scripts/test-app-browser-e2e.mjs` prüft den App-Browser und echte Launcher-Smoke-Tests.
- Diese statischen Vertragsprüfungen ersetzen keine App-für-App-Browserabnahme.

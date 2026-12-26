# HalDo Live Production World – gemeinsamer Masterplan

**Stand:** 23.12.2026  
**Produkte:** HalDo Musik Studio Pro Max Professional und HalDo Video Studio Pro  
**Kanonische Implementierung:** `HalDo/apps/shared/haldo-live-production-world.js`  
**Öffentliche API:** `window.HalDo.LiveProductionWorld`  
**Grundsatz:** Eine Crew- und Statusarchitektur für beide Studios; keine unnötigen App-spezifischen Duplikate.

## 1. Zielbild

Beide Studios zeigen einen gemeinsamen Produktionsraum. Die Crew-Karten sind an echte Aktionen der Apps gebunden. Ein Mitarbeiter wird nicht als arbeitend dargestellt, wenn keine passende Aktion läuft. Der Status ist nachvollziehbar und kann über die gemeinsame API abgerufen und abonniert werden.

Die Live-Production-World ist eine funktionale 2D-Statusdarstellung. Sie ist noch keine fotorealistische 3D-Bühne mit autonom handelnden Personen.

## 2. Gemeinsamer technischer Vertrag

- Die gemeinsame Datei `HalDo/apps/shared/haldo-live-production-world.js` wird in der Haupt-Shell eingebunden.
- Sie stellt `H.LiveProductionWorld.publish(studio, phase, { detail })`, `getState(studio)`, `getAllStates()` und `subscribe(callback)` bereit.
- Der Dienst erkennt die dynamisch eingefügten Musik- und Videostudio-Fenster und ergänzt dort das passende Crew-Panel. Es wird keine zweite Fensterverwaltung und keine separate Status-Engine pro App angelegt.
- Statuswechsel kommen von den vorhandenen Media-Aktionen der App. Die Anzeige liest den veröffentlichten Status; sie startet keine Produktion selbst.
- Der aktuelle Vertrag verwendet `publish()`. Ältere `mount()`-/`setActivity()`-Adapter gehören nicht zur kanonischen API und dürfen nicht als zweite Architektur ergänzt werden.

## 3. Musikstudio – Rollen und nachgewiesene Ereignisse

| Rolle | Aufgabe | Statusbindung |
|---|---|---|
| Sängerin/Sänger | Mikrofon und Gesang | Tatsächliche lokale Mikrofonaufnahme und deren gespeichertes/fehlgeschlagenes Ergebnis; keine verbundene KI-Singstimme wird vorgetäuscht. |
| Musikerensemble | Instrumentalspuren | Tatsächliche lokale Web-Audio-Wiedergabe. |
| Komposition | Song und Arrangement | Lokaler Instrumentalentwurf und Kompositionsstatus. |
| Produktion | Mixer und Master | Tatsächliche Wiedergabe bzw. lokale Produktion. |
| HalDo Cyborg | Koordination | Reale Studioereignisse und Fehlerstatus. |

Die Auswahl der Stimme und der regionalen Musikformen im Song-Composer bleibt eine Anforderung an einen später verbundenen Provider. Sie ist kein Beleg dafür, dass ein solcher Provider bereits angeschlossen ist.

## 4. Videostudio – Rollen und nachgewiesene Ereignisse

| Rolle | Aufgabe | Statusbindung |
|---|---|---|
| Regie | Projekt und Szenenfolge | Tatsächliche Vorschau und laufender WebM-Export. |
| Darsteller | Personen im Quellmaterial | Ausschließlich Darstellung von Personen im importierten Quellvideo; kein KI-Schauspieler und keine autonome Rolle. |
| Kamera | Bild und Vorschau | Tatsächliche Video-Vorschau und Render-Frames. |
| Schnitt/Postproduktion | Timeline und Ausgabe | Tatsächlicher WebM-Export. |
| HalDo Cyborg | Koordination | Tatsächliche Vorschau-, Export- und Fehlerereignisse. |

Ein importierter Clip wird nicht als KI-generierte Szene oder als autonom spielender Avatar ausgegeben.

## 5. Identität, Foto und Original-Logo

- Das Crew-Panel verwendet die bestehende `PersonalPhotoLibrary` für die persönliche HalDo-Porträtansicht.
- Das originale `logo.png` bleibt ein separates, unverändertes Bild. Das persönliche Porträt ersetzt das Original-Logo nicht.
- Die Künstlerprofil-Funktion des Musikstudios öffnet den zentralen `H.LivingAvatar` mit der ausgewählten Rolle und dem gewählten Foto.
- Die Foto-Karte in der Live-Production-World ist eine 2D-Ansicht und kein rigged 3D-Porträt.

## 6. Status und Bewegungsregeln

Der zentrale Dienst verwendet dieselbe Aufgaben-Zustandsmaschine für beide Studios: `queued`, `preparing`, `generating`, `completed`, `failed`, `cancelled`, `interrupted`, `not-configured` und `unavailable`; die vorhandenen lokalen Phasen wie `composing`, `recording`, `playing`, `preview` und `rendering` bleiben rückwärtskompatibel. Ein `taskId`, ein `providerId`, der Aufgabentyp und ein Zeitstempel werden mitgeführt. `progress` bleibt `null`, solange der Provider keinen belegten Fortschritt meldet. `generating` wird erst veröffentlicht, wenn ein verbundener KI-Provider tatsächlich aufgerufen wurde; ein deaktivierter Button oder ein bloßer UI-Klick löst diesen Zustand nicht aus. Warteschlangen-Antworten werden nicht als fertige Ergebnisse behandelt. Während eines Musikauftrags werden Komposition/Produktion und während eines Videoauftrags Regie/Cyborg markiert – nicht Sänger- oder Schauspielerrollen, solange noch keine Audio-/Videodaten vorliegen. Ein manueller Abbruch wird als `cancelled`, ein Fensterschluss als `interrupted` und ein nicht verbundener Dienst als `not-configured` dargestellt. Fehler dürfen nicht als erfolgreicher Abschluss erscheinen. Im Musikstudio wird jeweils nur ein Providerauftrag ausgeführt: KI-Lyrics und KI-Audio sperren sich gegenseitig, damit der gemeinsame Bühnenstatus keine parallelen Task-IDs oder widersprüchlichen Abschlusszustände erhält. Nach Erfolg, Fehler oder Abbruch werden die verfügbaren Aktionen entsprechend dem tatsächlichen Providerstatus wieder freigegeben. Die lokale Warteoperation endet beim Abbruch sofort, auch wenn ein Provider das `AbortSignal` ignoriert; verspätete Provider-Ergebnisse werden verworfen.

Bewegungseffekte sind an aktive Statuszustände gebunden. `prefers-reduced-motion` wird respektiert. Es gibt keine dauerhaft laufenden Demo-Animationen, die echte Arbeit simulieren.

## 7. Noch nicht freigegebene Ausbaustufen

### Living Avatar / 3D-Crew
- Eigenständige Human-, Android-, Cyborg- und Roboter-Modelle mit verifizierter Herkunft, Lizenz, Mesh-, Rig- und Animationsprüfung.
- Augen-/Mund-Morph-Targets, echte Sprech-/Idle-Animationen und personalisierte 3D-Gesichtsmodelle.
- Motion Capture und Echtzeit-Lippensynchronisation aus tatsächlichem Audio-/Phonemmaterial.

### Musik-Live-Stage
- Sänger- und Musiker-Rigs auf der tatsächlichen Song-Timeline.
- Synchronisation mit Playbackposition, Takt, Beat, Instrumenten- und Vocal-Stems.
- KI-Gesang erst nach sicher angebundenem Provider, authentifizierter Sitzung, Rechteprüfung sowie echten Sprach-/Audio-Prüfungen.

### Video-Live-Stage
- Freigegebene Schauspieler-Avatare, Szenen-Rigs und Kameraperspektiven.
- Regieboard, Takes und Schnittaktionen mit überprüfbaren App-Ereignissen.
- Ein AI Director darf erst nach Anbindung sicherer Tools und tatsächlicher, nachvollziehbarer Ausführung als verfügbar markiert werden.

### Geräteübergreifende Steuerung
- Gemeinsame Rollen- und Status-API auf Desktop und Mobilgeräten.
- Job-IDs, Abbruch, Protokolle, Retry und Ergebnisdateien.
- Sichtbare Zustimmung vor destruktiven Aktionen oder Datei-/Gerätezugriff.

## 8. Verbindliche Abnahme

1. Musikstudio und Videostudio verwenden dieselbe `H.LiveProductionWorld`-API.
2. Jedes sichtbare Statussignal lässt sich einem echten Studioereignis zuordnen.
3. Fehlgeschlagene oder abgebrochene Aktionen dürfen nicht als erfolgreich erscheinen.
4. Persönliches Foto und Original-Logo bleiben getrennt.
5. Die Panels funktionieren in der echten HalDo-Hauptshell, im gemeinsamen Fenster-Manager und bei dynamisch geöffneten Fenstern.
6. Tastatur, Screenreader, Reduced Motion und 390-px-Ansicht werden geprüft.
7. Keine 3D-, KI-, Motion-Capture- oder Lipsync-Funktion gilt ohne eigene End-to-End-Abnahme als fertig.

**Qualitätsregel:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

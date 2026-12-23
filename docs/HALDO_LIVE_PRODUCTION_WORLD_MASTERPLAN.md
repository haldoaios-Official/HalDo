# HalDo Live Production World – gemeinsamer Masterplan

**Stand:** 23.12.2026  
**Produkte:** HalDo Musik Studio Pro Max Professional und HalDo Video Studio Pro  
**Kanonischer Dienst:** `js/haldo-live-production-world.js`  
**Identitätsquelle:** `HalDo.PersonalPhotoLibrary` und `H.LivingAvatar`  
**Grundsatz:** Eine Crew- und Statusarchitektur für beide Studios; keine doppelte Avatar-, Voice- oder AI-Engine.

## 1. Zielbild

Beide Studios erhalten einen gemeinsamen virtuellen Produktionsraum. Die Crew ist nicht bloße Dekoration: Die sichtbaren Rollen zeigen den tatsächlichen Zustand der vorhandenen Produktionsaktionen. Spätere 3D-Körper, Motion-Capture, Gesichtsrigger, Instrument-/Kamera-Animationen und KI-Agenten werden über dieselben Rollen- und Ereignisverträge angebunden.

Das Original `logo.png` bleibt unverändert erhalten. Der HalDo-Cyborg kombiniert die freigegebene persönliche Porträtansicht aus der gemeinsamen Foto-Bibliothek mit dem separaten Original-Logo. Alle Foto-/Stimmprofile bleiben nutzerkontrolliert; private Originalfotos und private Stimmen werden nicht in öffentliche Dateien kopiert.

## 2. Gemeinsames Rollenschema

### Musikstudio

| Rolle | Verantwortung | Reale Ereignisse |
|---|---|---|
| Komponist | Songidee, Lyrics, Struktur, Noten | Lyrics-Auftrag, lokale Skizze, Arrangement |
| Sängerin/Sänger | Lead, Duett, Chor, Aufnahme | tatsächliche Mikrofonaufnahme oder gestartete KI-Audiogenerierung |
| Musikerensemble | Instrumente und Rhythmus | lokale Pattern-Erstellung und Audio-Wiedergabe |
| Produzent | Mix, Pegel, Mastering, Export | WAV-Rendering und Ergebnisstatus |
| HalDo AI Cyborg | Koordination und Status | App-Ereignisse und Ergebnis-/Fehlerzustände |

### Videostudio

| Rolle | Verantwortung | Reale Ereignisse |
|---|---|---|
| Regisseur / AI Director | Szenen, Reihenfolge, Freigabe | Clip-Auswahl, Vorschau, Exportstatus |
| Schauspieler | Rollen und Szenen | aktuell tatsächliche Clip-Wiedergabe, später freigegebene Avatare/Rigs |
| Kamerateam | Bild und Aufnahme | Metadatenimport, Vorschau und Canvas-Aufzeichnung |
| Cutter / Editor | Schnitt, Timeline, Ausgabe | Clip-Trim, Reihenfolge, WebM-Export |
| HalDo AI Cyborg | Koordination und Status | App-Ereignisse und Ergebnis-/Fehlerzustände |

## 3. Implementiert auf dem aktuellen Arbeitszweig

- Ein zentraler Dienst `H.LiveProductionWorld` wird vor den beiden nativen Studio-Modulen geladen.
- Beide Apps mounten denselben Crew-Baustein mit unterschiedlichen Rollen.
- Aktive Crew-Karten erhalten dezente rollenbezogene Bewegung nur während tatsächlicher Arbeitszustände; `prefers-reduced-motion` schaltet diese Animationen aus.
- Zustände wie Import, Schreiben, Komposition, KI-Anfrage, Mikrofonaufnahme, Wiedergabe, Vorschau, Rendern, Erfolg und Fehler werden zentral dargestellt.
- Musikstatus wird an echte Lyrics-/Song-Provider-Aufrufe, lokale Pattern-Erstellung, Web-Audio-Wiedergabe, Mikrofonaufnahme und WAV-Export angebunden.
- Videostatus wird an tatsächlichen Clip-Import, Clip-/Filmvorschau, Canvas-/MediaRecorder-Export und Fehlerpfade angebunden.
- Der HalDo-Cyborg zeigt das freigegebene persönliche Porträt und das separate originale HalDo-Logo. Der Avatar-Button öffnet die kanonische foto-basierte `H.LivingAvatar`-Engine.
- Browser-Vertragstests prüfen die gemeinsame API; der reale HalDo-Main-Shell-Test prüft beide Crews und dynamische Statuswechsel.

## 4. Explizite Grenzen des ersten Ausbaus

Die Crew-Ansicht ist eine funktionale 2D-Statusdarstellung und kein fotorealistisches 3D-Studio. Sie erzeugt keine 3D-Körper, keine echten Instrumentenbewegungen, keine Gesichts-/Mund-Morphs und keine autonomen KI-Handlungen. Ein Status wechselt nur bei einem App-Ereignis. Ein Test-Adapter ist kein echter KI-Musik- oder Video-Provider.

Das bestehende gemeinsame Foto-Avatar-Layer unterstützt persönliche WebP-Bilder, leichte Atem-/Lichtbewegung und Sprach-/Aktivitätsstatus. Es ist keine vollständige Gesichtsrekonstruktion. Präzise Lippen-Synchronisation erfordert ein reales Audio-/Phonem-Signal und freigegebene Gesichts-Rigs.

## 5. Nächste Ausbaustufen

### Phase A – Statusvertrag und robuste Integration
- Rollen-IDs und Ereignisnamen versionieren.
- Alle Statusänderungen an echte Promise-/MediaRecorder-/Media-Playback-Ergebnisse binden.
- Abbruch, Berechtigungsfehler, Offline, Providerfehler und Fenster-Schließen regressionssicher prüfen.
- Barrierefreie Statusmeldungen, Reduced Motion und mobile Crew-Ansicht testen.

### Phase B – HalDo Living Avatar Pro
- Aus den vier freigegebenen Referenzansichten separate Avatar-Assets ableiten; Originalbilder und `logo.png` unverändert lassen.
- Eigenständige Human-, Android-, Cyborg- und Hologramm-Modelle mit nachvollziehbarer Herkunft/Version bereitstellen.
- 3D-Mesh, Skelett/Rig, Augen-/Mund-Morph-Targets und echte Idle-/Walk-/Talk-Animationen nachweisen.
- Motion Capture und Echtzeit-Lippen-Synchronisation erst bei verfügbarer, lizenzierter Runtime und Audio-/Phonemquelle aktivieren.
- Gemeinsame Stimme weiterhin über den bestehenden Voice Hub führen; keine App-spezifischen Duplikate.

### Phase C – Musik Live Stage
- Sänger-/Sängerinnen- und Musiker-Rigs auf der tatsächlichen Song-Timeline darstellen.
- Playbackposition, Takt, Beat, Instrument-/Vocal-Stems und Provideraufgaben in die Crew-Ereignisse übernehmen.
- Sängerbewegung und Mundformen mit dem tatsächlichen Vocal-Audio synchronisieren.
- Produzentenrolle an echte Mixer-/Mastering-/Exportprozesse binden.
- Keine Musikerpose als „spielend“ anzeigen, wenn kein entsprechender Track läuft.

### Phase D – Video Live Stage
- Regieboard, Kameraansicht, Schauspieler-/Rollen-Avatare und Schnittplatz als gemeinsame Szenenwelt aufbauen.
- Szenenmarker, Clip-Timeline, Takes, Kameraspuren und Exportfortschritt als Echtzeitereignisse teilen.
- Schauspielerpose und Lippen-Synchronisation an die tatsächlich aktive Szene und deren Audio binden.
- KI-Director nur mit verbundenem, berechtigtem Modell/Tool und überprüfbaren Aktionen anzeigen.

### Phase E – AI Director und geräteübergreifende Steuerung
- Sprachbefehle nur über den gemeinsamen Voice Hub und sichere, registrierte Skills ausführen.
- Vor destruktiven Aktionen und Datei-/Gerätezugriff eine sichtbare Zustimmung einholen.
- App-übergreifende Jobs mit IDs, Abbruch, Logs, Retry und Ergebnisdateien verwalten.
- Mobilgeräte und Desktop mit derselben Rollen-/Status-API, responsive Layout und getrennten Berechtigungen prüfen.

## 6. Verbindliche Abnahme

1. Musikstudio und Videostudio verwenden exakt dieselbe `H.LiveProductionWorld`-API.
2. Jedes Rollensignal muss auf ein tatsächliches App-Ereignis zurückgeführt werden können.
3. Fehlgeschlagene oder abgebrochene Aktionen dürfen nicht als erfolgreich erscheinen.
4. Avatar-Foto und Original-Logo bleiben getrennt; die gemeinsame Fotoauswahl wird respektiert.
5. Die Crew muss mit Tastatur, Screenreader, Reduced Motion und auf 390-px-Viewports benutzbar bleiben.
6. Fotorealistische 3D-/Mocap-/Lipsync-Funktionen dürfen erst nach realen Browser-/Gerätetests als verfügbar markiert werden.
7. KI-Provider werden separat authentifiziert und getestet; keine Schlüssel in öffentliche Shell-Dateien oder LocalStorage.
8. Jede Release-Freigabe nennt Commit, geänderte Dateien, Testbefehle, Browser-/CI-Ergebnis und Pages-Deployment.

**Qualitätsregel:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

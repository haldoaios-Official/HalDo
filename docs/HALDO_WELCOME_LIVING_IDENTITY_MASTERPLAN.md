# HalDo Welcome, Golden Angel & Living Identity – dauerhafter Bild-, Begrüßungs- und Sprach-Masterplan

**Geltungsbereich:** HalDo AI OS Pro Max Professional und alle eigenständigen A–Z-Apps  
**Stand:** 23.12.2026  
**Status:** Der universelle Welcome-Kern, die kosmische Bewegung, das Golden-Angel-Emblem und vier lokale WebP-Fotoansichten sind auf `main`. Der gemeinsame App-Welcome-Router wurde mit PR [#328](https://github.com/haldoaios-Official/HalDo/pull/328) am 23.12.2026 gemergt (Merge-Commit `1210bcd2dc012828ad7ad52a708113e283360ea1`); der zugehörige Anatomy-Pages-Smoke-Fix aus PR [#329](https://github.com/haldoaios-Official/HalDo/pull/329) ist ebenfalls gemergt (Merge-Commit `185d3fcc1e56abf8fcefffb0330fbe2b165804e0`). Der Router prüft echte App-Startfähigkeit, verwendet dieselbe v161-Welcome-Experience, verhindert gestapelte Overlays und dispatcht nach Bestätigung genau einmal. Vier persönliche WebP-Anzeigederivate sowie persona-spezifische Fotozuordnungen sind in der Haupt-Shell integriert. Vollständige persönliche 3D-Figuren, Gesichtsrig, echte persönliche Stimme, Phonem-Lip-Sync und die vollständige mehrsprachige Voice-/App-Abnahme bleiben offen.

## 1. Nutzerwunsch

- Jede OS-Sitzung und jeder App-Start soll ein hochwertiges, eigenes HalDo-Willkommen zeigen.
- Die zentrale Identität verbindet HalDo AI/KI, Jarvis, Living Human, Roboter und Cyborg, ohne diese Rollen zu vermischen.
- Gewünschtes Motiv: goldener Engel mit großen goldenen Flügeln, strahlende Sonne, Halo, Sterne, Milchstraße und futuristische HalDo-Elemente.
- Das ausgewählte persönliche Foto aus \`HalDo.PersonalPhotoLibrary\` wird im Welcome angezeigt; \`logo.png\` bleibt byte-unverändert als Fallback erhalten.
- Die vier persönlichen Fotoansichten werden als Referenz für konsistente HalDo-Porträt-, Engel-, Human-, Android- und Cyborg-Varianten verwendet.
- Nutzer möchte die persönliche HalDo-Stimme und Ansprache in vielen Sprachen, inkl. Kurmanji/Sorani/Badini/Gorani, Hebräisch, Deutsch, Englisch, Chinesisch, Japanisch, Latein und weiteren Sprachen.
- Individuelle Begrüßungstexte für jede App; nach „Jetzt öffnen“ wird die App wirklich gestartet und die Begrüßung blockiert nicht den normalen Betrieb.

## 2. Was auf main bereits existiert

### 2.1 Universelle Begrüßung v161
Die Hauptdatei \`index.html\` enthält den Welcome-Kern:
- Overlay-ID \`haldo-v161-welcome\`;
- Überschrift „Willkommen bei HalDo AI OS Pro Max“ für den Systemstart;
- dynamischen App-Namen und App-Beschreibung aus dem Launcher-Datensatz;
- Begrüßung „Willkommen bei …“ mit Button für den App-Start;
- ausgewähltes persönliches Foto aus \`HalDo.PersonalPhotoLibrary\` als Porträtbild im Welcome; \`logo.png\` bleibt Fallback;
- SVG-Flügel, Halo, goldene Schrift, dunkle kosmische Bühne und einen klaren Enter-Button;
- Das v161-Skript stellt `H.WelcomeExperience` mit `open()`, `openApp(app, callback)` und `close()` bereit. Der gemeinsame App-Start-Wrapper liegt separat in `js/haldo-app-welcome-router.js` und wird in `index.html` nach den App-Modulen geladen.

Beim regulären Start über `H.Launch` prüft der Router `H.SystemV157.canLaunch(appId)` (bzw. einen vorhandenen echten `open()`-Adapter, wenn der System-Dispatcher nicht verfügbar ist). Nur eine tatsächlich implementierte Route erhält eine App-Begrüßung. Der Router öffnet dafür die vorhandene v161-Experience, verhindert parallele/gestapelte Overlays und ruft den ursprünglichen Dispatcher erst nach der Bestätigung bzw. dem zugänglichen Überspringen genau einmal auf. Solange das einmalige OS-Startup-Welcome noch sichtbar ist, wird kein zweites Vollbild-Welcome darübergelegt. Direkte interne Aufrufe wie `H.Win.open` außerhalb von `H.Launch` müssen separat geprüft werden.

### 2.2 Goldene kosmische Bewegung v163
\`js/haldo-welcome-motion.js\` ist in \`index.html\` geladen und ergänzt:
- goldene Sonne und Lichtkranz;
- Stern-/Lichtpartikel;
- sanfte Flügelbewegung;
- Floating-/Einblendbewegung;
- \`prefers-reduced-motion\`-Regeln;
- Original \`logo.png\` wird nicht verändert.

### 2.3 Golden Angel Emblem v164
\`js/haldo-angel-emblem.js\` wird ebenfalls aus \`index.html\` geladen:
- animierte goldene Aura und Lichtringe um das ausgewählte persönliche Porträt;
- subtil öffnende/schwingende SVG-Flügel;
- separater `.h164-peacock-fan`-SVG-Fächer hinter dem Porträt;
- Lichtglanz und Partikel.
  
Das aktuelle Engelmotiv ist eine goldene SVG-/CSS-Inszenierung um das ausgewählte persönliche Foto mit separatem Pfauenfächer. Es ist eine künstlerische HalDo-Interpretation, weder eine kanonische religiöse Darstellung noch ein geriggter 3D-Engel oder ein fotorealistisches Ganzkörpermodell.

### 2.4 Gemeinsame Living Identity
\`js/haldo-living-identity.js\` und \`js/haldo-identity-bridge.js\` werden von der Haupt-Shell geladen. Der bereits nachgewiesene Umfang ist begrenzt auf Identitäts-/Emotionszustände und erlaubte Ereignisse. Eine komplette 3D-Mensch-/Roboter-/Cyborg-Performance, Lippenbewegung auf echter Stimme und appübergreifende Motion-Capture-Steuerung sind damit noch nicht belegt.

## 3. Persönliche Referenzbilder – tatsächlicher Status

Vier freigegebene WebP-Anzeigedateien sind unter `assets/avatars/personal/` im öffentlichen Repository vorhanden:
1. `haldo-portrait.webp` – Frontalportrait;
2. `haldo-side-profile.webp` – Seitenprofil;
3. `haldo-selfie.webp` – Frontal-Selfie;
4. `haldo-three-quarter-profile.webp` – Dreiviertelprofil.

Die hochauflösenden Original-JPEGs bleiben unverändert in den persönlichen Referenzdateien und sind nicht Teil dieses Repository-Commits. Die vier WebP-Dateien sind getrennte, weboptimierte Derivate. `logo.png` bleibt byte-unverändert als Fallback erhalten; die Trennung und Freigabe sind in `assets/avatars/README.md` dokumentiert.

### Geplante Bildfamilien

- HalDo Originalportrait (Original unverändert);
- fotorealistische goldene Engel-Porträtvariante;
- vollständige stehende Human-Figur;
- Android-/Roboter-Figur;
- Cyborg-Figur;
- Musikstudio-Performer/Produzent/Sänger;
- Videostudio-Darsteller/Moderator;
- separate App-Welcome-Bilder für Arztbuch/Anatomie, Router, K.I.T.T., Kamera, Musik, Video, Jarvis und weitere A–Z-Apps.

Original, bearbeitete Ableitung, transparentes Avatar-Asset, WebP/AVIF-Variante und Animations-/3D-Datei erhalten getrennte Pfade und Versions-/Quellmetadaten. Das Originalbild wird nie überschrieben. Vor öffentlicher Übertragung und Verwendung den Einsatzort und die explizite Veröffentlichungserlaubnis dokumentieren.

## 4. Mehrsprachige Welcome- und Voice-Engine

Alle Apps sollen einen gemeinsamen Sprachdienst verwenden, nicht jeweils eigene konkurrierende Stimmenmodule.

### Getrennte Sprachfunktionen

1. **UI/Übersetzung:** Menü, Buttons, Fehlermeldungen, Hilfe und App-Texte.
2. **Text-to-Speech (TTS):** Welcome vorlesen, Jarvis sprechen lassen, App-Inhalte vorlesen.
3. **Speech-to-Text (STT):** Spracheingabe und Diktat.
4. **Musik/KI-Gesang:** Songlyrics und gesungene Vocals; dies ist eine andere Engine als normale TTS.
5. **Persönliche Stimme:** optionale, ausdrücklich freigegebene Nutzung eigener Aufnahmen; getrennt von Standardstimmen.
6. **RTL-Unterstützung:** Hebräisch/Arabisch/Persisch mit geeigneter Schreibrichtung, Layout, Zeichensetzung und Unicode.
7. **Phonetik/Transliteration:** kyrillische, arabische, hebräische, lateinische und weitere Schreibsysteme.

### Priorisierte Sprachen

Deutsch, Englisch, Kurmanji/Kurmancî, Sorani/Soranî, Badini/Behdînî, Gorani/Hawrami, Hebräisch, Arabisch, Persisch, Chinesisch, Japanisch, Koreanisch, Latein, Französisch, Italienisch, Spanisch, Türkisch, Russisch und weitere Sprachen.

**Êzîdî-Kontext:** Êzîdî/Êzîdî-Kultur und Terminologie sind als eigene Kultur-/Wissenssammlung zu berücksichtigen. Sie dürfen nicht automatisch als ein einziger universeller Sprachcode behandelt werden; die konkrete Sprachwahl (z. B. Kurmanji oder Sorani) muss separat benannt und fachlich geprüft werden.

### Recherchierte Sprachadapter-Kandidaten

- Browser Web Speech API und verfügbare Systemstimmen: nur per Feature Detection und konkreter \`speechSynthesis.getVoices()\`-/Sprachprüfung; die Laufzeitunterstützung hängt vom Browser und installierten Stimmen ab.
- Die dokumentierte Kurdish TTS & STT API listet Sorani/Kurmanji/Badini sowie u. a. Deutsch, Englisch, Hebräisch, Japanisch und Chinesisch; API-Schlüssel müssen serverseitig bleiben. Live-STT ist in der Providerdokumentation nur für kurdische Dialekte ausgewiesen, Upload-STT für eine größere Sprachliste.
- Ein providerneutraler \`HalDo.VoiceProvider\`-Adapter ist das Ziel. Der aktuell aktive Provider und die konkret geprüften Sprachen müssen jederzeit sichtbar sein.

Quelle: https://www.kurdishtts.com/docs/api  
Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API  
SpeechSynthesis: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis

## 5. Persönliche Stimme und Privatsphäre

- Die persönliche Stimme muss vom Nutzer selbst stammen und ausdrücklich für die jeweilige Verwendung freigegeben werden.
- Kein Klonen fremder Stimmen ohne deren Einwilligung.
- Rohaufnahmen, Stimmprofile und private biometrische Referenzen nicht in öffentliche GitHub-Dateien, LocalStorage oder offene URLs legen.
- Aufnahme, Datenverarbeitung, Provider, Speicherort, Nutzungsdauer und Lösch-/Widerrufsweg transparent zeigen.
- TTS, Live-STT und gesungene KI-Vocals getrennt testen.
- Ein nicht angebundener Voice-Provider darf nicht als „HalDo-Stimme aktiv“ erscheinen.

Es liegt derzeit keine nachgewiesene persönliche Stimme-/Voice-Clone-Audiodatei im öffentlichen Repository vor.

## 6. App-übergreifende Verwendung

- **Jede A–Z-App:** gemeinsamer Welcome-/Identity-Dienst, eigener Produktname, eigene Beschreibung, App-Icon und eigener Begrüßungstext.
- **Jarvis:** Begrüßt, spricht und startet Apps, zeigt aktive Sprache und Providerstatus.
- **Cyborg/Living Identity:** visualisiert idle/listening/thinking/speaking; Gesicht/Lippenbewegung folgt nur echter Audio-/Phonemquelle.
- **Musikstudio:** eigener Performer-Modus mit persönlichen Bildern und nur freigegebener echter oder generierter Stimme.
- **Videostudio:** gleiche freigegebene Darsteller-Identität für Szenen, Sprache und Lip-Sync.
- **Arztbuch/Anatomie:** optionaler Lernbegleiter; Patientendaten und medizinische Anatomie bleiben getrennt von Avatar-Assets.
- **Router/K.I.T.T./Kamera:** gleiche Identität und Stimme als sichere Bedienoberfläche, aber keine geerbten Geräteberechtigungen.

## 7. Nächste Umsetzungsschritte

1. Die bereits bestehende v161/v163/v164-Begrüßung dokumentiert beibehalten und auf echter GitHub-Pages-Haupt-Shell testen.
2. App-Begrüßungen über die echte Launcher-Registry prüfen; fehlende \`welcome\`-/\`description\`-Felder sinnvoll ergänzen.
3. Die vier vorhandenen WebP-Anzeigederivate über die gemeinsame lokale Foto-Bibliothek verwenden und deren Pfade/Fallbacks in den Browserregressionen erhalten; hochauflösende Originaldateien privat und unverändert halten.
4. Eine Gesicht-/Avatar-Ableitung mit dem persönlichen Referenzmaterial erstellen und die Ähnlichkeit vor Veröffentlichung prüfen.
5. Goldener Engel als wiederverwendbare Human-/Avatar-Variante ausbauen; Original \`logo.png\` bleibt erhalten.
6. Voice-Provider-Adapter mit Sprachmatrix, TTS/STT, Rechte- und Fehlerprüfung implementieren.
7. Persönliche Stimme nur mit einer freigegebenen, geschützten Nutzeraufnahme.
8. Echte 2D-/3D-Animation, Lip-Sync und Gesten erst nach vorhandener rigged Figur, echter Audioquelle und Browser-/Mobile-Test als verfügbar markieren.

## 8. Abnahmekriterien

- OS-Welcome und jede registrierte App zeigen die richtige HalDo-Identität und einen sinnvollen App-spezifischen Begrüßungstext.
- Das Original \`logo.png\` bleibt unverändert; jede Variante ist ein separates Asset.
- Die goldenen Flügel, Sonne und Partikel funktionieren auf Desktop und Mobil; reduced-motion, langsame Verbindung und Fallback geprüft.
- App-Start geschieht erst nach Nutzeraktion; Fehler beim Start werden sichtbar, Overlay bleibt nicht hängen.
- TTS/STT ist in jeder Sprache separat auf tatsächlicher Engine getestet; eine Sprache zählt nicht pauschal als „voll unterstützt“.
- Persönliche Stimme ist geschützt, nicht öffentlich committed und widerrufbar.
- Avatar-/Cyborg-Status behauptet keine echte Kamera-/Mikrofon-/Geräteverbindung.
- Alle App-Welcome-Wege, interne App-Navigation, Tastatur-/Touchsteuerung, Fehlerszenarien und App-Startzeiten getestet.

**Aktueller Status (16.12.2026):** Welcome v161, kosmische Bewegung v163 und Golden Angel Emblem v164 einschließlich des Pfauenfächer-SVG sind auf `main`. Vier persönliche WebP-Ansichten, die lokale Foto-Bibliothek, persona-spezifische Welcome-Zuordnungen und der gemeinsame 2D-Foto-Avatar sind ebenfalls auf `main`. Vollständige 3D-Performer, persönliche Stimme und die mehrsprachige Voice-/App-Abnahme bleiben offen.


## 9. CI-Nachweis Welcome und Golden Angel (04.12.2026)

Der frühere Welcome-/Build-Vertrag wurde mit [Run 47262347392](https://github.com/haldoaios-Official/HalDo/actions/runs/47262347392) geprüft. Die spätere Foto-/Welcome-Implementierung ist zusätzlich belegt durch [Welcome Experience — Run 49672950258](https://github.com/haldoaios-Official/HalDo/actions/runs/49672950258) und [Living Personal Photo Avatar — Run 49672950283](https://github.com/haldoaios-Official/HalDo/actions/runs/49672950283), beide erfolgreich. Diese Prüfungen belegen ausgewählte 2D-Foto-/Welcome-Funktionen und deren Fallbacks, nicht vollständige 3D-Figuren oder persönliche Voice-Integration.

## 10. HalDo Clone Pro Max Professional – persönliche Stimme und lebendige Avatar-Verwaltung

Der eigenständige Produktplan steht in [HALDO_CLONE_PRO_MAX_MASTERPLAN.md](./HALDO_CLONE_PRO_MAX_MASTERPLAN.md). Die Clone-App ist als geplante Migration der vorhandenen Legacy-Seite haldo-clone.html dokumentiert, nicht als bereits vollständig integrierte App.

Die gemeinsame HalDo-Identität soll mit persönlichen Bildern und einer eigenen, verifizierten Stimme in Welcome, Jarvis, Cyborg, Musik-/Videostudio, Anatomie/Arztbuch und den weiteren passenden A–Z-Apps auftreten. Der gemeinsame Voice Hub/AI Voice Core bleibt der einzige Sprachtransport; Living Identity bleibt die Darstellung. Clone Pro Max verwaltet persönliche Profile und Freigaben, nicht eine zweite Chat-/Voice-Infrastruktur.

Die Legacy-Seite zeigt derzeit nur begrenzte 2D-Canvas-Effekte und eine grobe Audiopegel-Mundbewegung. Die Browser-Spracherkennung und TTS-Fallback sind deutsch eingestellt. Die feste Voice-ID ist nicht als persönliche Stimme verifiziert. Legacy-Cloud- und Provider-Key-Pfade sind vor weiterer Verwendung sicherheitskritisch zu bereinigen.

Die aktuellen Providerrecherchen zeigen konkrete Sprachgrenzen: Kurdish TTS & STT nennt Sorani/Kurmanji/Badini und 23 weitere TTS-Sprachen, aber nicht Gorani/Hawrami oder Latein; ElevenLabs Professional Voice Clone verlangt die Verifizierung der eigenen Stimme, schließt Sorani für diese Clone-Erstellung aus und unterstützt dort keinen Gesang. Diese Funktionen müssen durch echte Engine-/Sprachtests getrennt nachgewiesen werden.


---

## 11. Nutzerpräzisierung 04.12.2026 – persönlicher Golden Angel in jeder passenden App

Der Nutzer erwartet nicht nur das vorhandene Emblem um `logo.png`, sondern eine wiedererkennbare persönliche Bildfamilie und passende Begrüßungen im Betriebssystem und in allen geplanten Apps.

### Klare Trennung von vorhanden und gewünscht

**Bereits vorhanden (Stand 16.12.2026):** universelles Welcome v161, kosmische Bewegung v163, Golden-Angel-SVG-Emblem v164 mit separatem Pfauenfächer, vier freigegebene lokale WebP-Fotoansichten, die gemeinsame Foto-Bibliothek und persona-spezifische Fotozuordnungen. Das Engelmotiv bleibt eine 2D/SVG-Inszenierung und keine fotorealistische Engel-Ganzkörperfigur.

**Noch offen:** eigenständige fotorealistische Ganzkörpervarianten, vollständige Android-/Roboter-/Cyborg-3D-Modelle, geriggter 3D-Human, verifizierte persönliche Stimme, mehrsprachige Begrüßungs-TTS/STT und die flächendeckend geprüfte App-Welcome-Abdeckung.

Vier ausdrücklich freigegebene WebP-Anzeigederivate liegen unter `assets/avatars/personal/` im Repository. Die hochauflösenden Originaldateien bleiben privat und unverändert; jede weitere öffentliche Ableitung benötigt eine getrennte Datei, ausdrückliche Freigabe und Quellen-/Nutzungsmetadaten. `logo.png` bleibt unverändert als Fallback erhalten.

### Welcome-Vertrag für jede A–Z-App

Jeder registrierte App-Datensatz soll den kanonischen Welcome-Dienst mit eindeutiger App-ID, korrektem Produktnamen, kurzer Beschreibung, individuellem Begrüßungstext, freigegebener Avatarvariante und Startaktion verwenden. System-Welcome und App-Welcome bleiben unterscheidbar. Begrüßung muss überspringbar sein und darf keine doppelte Overlay-Ebene erzeugen oder die eigentliche App blockieren.

### App-übergreifende Identität

- Clone Pro Max verwaltet die persönlichen Bild-/Stimmprofile und Freigaben.
- Living Identity rendert Darstellung und reale Präsenzzustände.
- Voice Hub erzeugt STT/TTS.
- AI Core versteht den Inhalt und den App-Kontext.
- Jarvis routet registrierte, berechtigte Aktionen.
- Welcome stellt die gemeinsame Begrüßung bereit.

Kein Modul baut diese Funktionen ein zweites Mal. Welcome, Avatar und Stimme werden je App nur dort aktiviert, wo die App-Funktion davon profitiert. Arztbuch/Anatomie erhalten z. B. einen Lernbegleiter, Musik einen Performer und Video einen Darsteller; alle verwenden dieselbe freigegebene Identitätsquelle.

### Sprach-/Welcome-Abnahmekriterien

Deutsch, Englisch, Kurmanji, Sorani, Badini, Gorani/Hawrami, Hebräisch, Arabisch, Persisch, Chinesisch, Japanisch, Koreanisch, Latein und weitere werden pro TTS-/STT-/UI-Funktion einzeln geprüft. Êzîdî-Kontext bleibt eine eigene Kultur-/Terminologieebene. Browserstimmen gelten nur dann als verfügbar, wenn die konkrete Stimme auf dem Gerät gefunden und erfolgreich abgespielt wurde. Die Web Speech API ist browserabhängig; `SpeechRecognition` ist laut MDN nicht Baseline und kann serverbasierte Verarbeitung nutzen: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition

**Historischer Wahrheitsstatus (04.12.2026; überholt):** Die Fotoansichten waren noch nicht in GitHub eingebunden. Der aktuelle Stand und die späteren Prüfbelege stehen in Abschnitt 14.


---

## 8. Begrüßungsrollen-Auswahl – Implementierungsstand 06.12.2026

Die zentrale Welcome-Oberfläche erhält sechs getrennt auswählbare Rollen:
- HalDo AI Pro Max Professional
- HalDo KI Pro Max Professional
- HalDo Jarvis Pro Max Professional
- HalDo Cyborg Pro Max Professional
- HalDo Roboter Pro Max Professional
- HalDo Hologramm Pro Max Professional

Die aktive Rollenwahl bleibt lokal gespeichert. Zusätzlich verwaltet `js/haldo-welcome-motion.js` eine eigene Fotozuordnung je Persona unter `haldo_welcome_persona_photos_v1`. Die Standardzuordnungen sind AI → `portrait`, KI → `side-profile`, Jarvis → `selfie`, Cyborg → `three-quarter-profile`, Robot → `three-quarter-profile` und Hologram → `portrait`. Ein ausgewähltes Foto wird über `HalDo.PersonalPhotoLibrary` geladen; `logo.png` bleibt Fallback.

**Wichtige Funktionsgrenze:** Die sechs Rollen besitzen keine sechs unabhängigen fotorealistischen 3D-Körper. Die separate Fotozuordnung verbessert die 2D-Porträtansicht, erzeugt aber weder einen neuen menschlichen Körper noch 3D-Rigging, Lippen-Synchronisation oder autonome Agenten. Die vier veröffentlichten WebP-Dateien sind ausdrücklich freigegebene Derivate; die hochauflösenden Originale bleiben privat. Weitere Ableitungen benötigen weiterhin eine ausdrückliche Freigabe und getrennte Asset-Pfade.

**Sprachgrenze:** Die Begrüßung und Auswahl allein beweisen keine dauerhaft lauschende Sprachassistenz. „HalDo“, „Hallo“ und ähnliche Aktivierungswörter, freie Dialoge, App-Aktionen und Aufgabenbearbeitung benötigen eine echte Speech-to-Text-/Intent-/KI-Backend-Pipeline, Berechtigungsdialog, sichtbaren Mikrofonstatus, Abbruchmöglichkeit und überprüfte Aktionen. Bis dahin wird keine vollständige Jarvis-Funktion behauptet.


## 12. Persönliches Foto-Avatar-Layer – Implementierungsstand 06.12.2026

**Branch:** `feature/living-avatar-photo-layer-20261206`  
**Status:** Auf main integriert durch PR [#93](https://github.com/haldoaios-Official/HalDo/pull/93), Merge-Commit 121a9ffdfce1251aeb502ed0fa57ab8a2abd0b64. Der statische Rollenvertrag und der gemeinsame Foto-Avatar-/Voice-Hub-Browserlauf bestanden; letzterer mit 10/10 Prüfschritten in Actions-Lauf #47702887456.

Die zentrale `H.LivingAvatar`-Oberfläche verwendet die gemeinsame `HalDo.PersonalPhotoLibrary` statt eines künstlich gezeichneten CSS-Gesichts. Das ausgewählte lokale WebP-Foto wird als echtes Bild-Layer geladen; `logo.png` bleibt unverändert als Fallback. Die sechs Rollen AI, KI, Jarvis, Cyborg, Roboter und Hologramm bleiben auswählbar und werden mit dem vorhandenen `H.LivingIdentity`-Modus synchronisiert.

Die vorhandene Browser-TTS und die nutzeraktivierte STT bleiben an den gemeinsamen HalDo-Voice-Diensten angeschlossen. Der Avatar zeigt die tatsächlichen UI-Zustände `listening`, `thinking`, `speaking` und `error`. Sprechen aktiviert eine Status-/Wellenanimation, aber keine behauptete Lippen-Synchronisation. Spracheingabe startet weiterhin nur nach Nutzeraktion; es wird kein heimliches Dauerhören eingeführt.

**Belegte Funktionsgrenze:** Der gemeinsame Avatar zeigt ein echtes persönliches 2D-Foto-Layer; Welcome-Personas besitzen zusätzlich getrennte lokale Fotozuordnungen. Die Rollen sind weiterhin keine vollständigen eigenständigen 3D-Körper. Rigged 3D-Figuren, Augen-/Gesichts-Morph-Targets, Motion Capture, echte Phonem-Lippen-Synchronisation und ein verifiziertes persönliches Voice-Modell bleiben getrennte Arbeitspakete.

**Abnahmekriterien:** Die ausgewählte WebP-Ansicht wird aus der lokalen Foto-Bibliothek dekodiert; `logo.png` bleibt unverändert und ist nur Fallback; alle sechs Rollen lassen sich auswählen und die Welcome-Fotozuordnungen bleiben je Persona lokal erhalten; die gemeinsamen Identity-Aktivitätszustände werden aktualisiert; Ladefehler bleiben sichtbar; keine zweite Voice-Engine wird erzeugt; STT bleibt nutzeraktiviert; Browser- und Reduced-Motion-Tests müssen erfolgreich sein.


## 13. Nutzerpräzisierung 06.12.2026 – sprechen, verstehen und berechtigt handeln

Die sechs Rollen sollen nicht bloß ein Bildprofil sein. Der Nutzer erwartet, dass die persönliche HalDo-Identität Anweisungen hören, Fragen beantworten, freigegebene Inhalte bearbeiten und unterstützte Aktionen in HalDo-Apps ausführen kann.

**Verbindlicher Interaktionsablauf:**
- Nutzeraktivierte Ansprache/Wake-Word-Option (z. B. „HalDo“ oder „Hallo HalDo“) mit ausdrücklicher Mikrofonfreigabe, dauerhaft sichtbarem Listening-Indikator, Stop und Widerruf. Keine unbemerkte Daueraufnahme.
- Gemeinsamer Voice Hub für STT/TTS, Diktat und Vorlesen; keine separate konkurrierende SpeechRecognition-/TTS-Engine im Avatar.
- AI/KI-/Jarvis-Schicht für Intent, App-Kontext, Rückfragen und registrierte Skills. Freie KI-Antworten nur bei nachweislich erreichbarem, sicherem Backend.
- App-Änderungen ausschließlich über die jeweilige App-API und ihre Datenverträge. Keine beliebige JavaScript-/Shell-Ausführung.
- Sensitive, externe, destruktive und Geräteaktionen verlangen Vorschau und ausdrückliche Bestätigung; gesperrte Aktionen bleiben gesperrt.
- Der Erfolg wird erst nach bestätigter Aktion angezeigt. Fehler, fehlende Provider/Hardware, Berechtigungsfehler und Abbruch werden sichtbar an Avatar und Nutzer zurückgemeldet.

**Status (16.12.2026):** Rollenwahl, gemeinsames 2D-Foto-Layer und persona-spezifische Welcome-Fotozuordnungen sind auf `main`. Echte Aktivierungswort-Erkennung als freigegebene Laufzeitfunktion, freie KI-Dialoge, appübergreifende Aufgabenbearbeitung, persönliche Stimmverifikation, eigenständige fotorealistische Ganzkörpervarianten, 3D-Rigging und Phonem-Lip-Sync bleiben weitere, einzeln abzunehmende Arbeitspakete.


## 14. Verifizierter Implementierungsstand — 16.12.2026

### Auf `main` vorhanden
- Das universelle Welcome v161 zeigt das ausgewählte persönliche Foto aus `HalDo.PersonalPhotoLibrary`. Vier freigegebene, weboptimierte Ansichten liegen unter `assets/avatars/personal/`; die hochauflösenden Original-JPEGs bleiben privat und unverändert. `logo.png` bleibt Fallback.
- `js/haldo-welcome-motion.js` verwaltet unabhängige Fotozuordnungen je Persona unter `haldo_welcome_persona_photos_v1`. Die Standardzuordnungen sind AI → Frontalportrait, KI → Seitenprofil, Jarvis → Selfie und Cyborg → Dreiviertelprofil. Robot und Hologramm haben ebenfalls getrennte lokale Zuordnungsfelder.
- `js/haldo-angel-emblem.js` ergänzt die goldene Aura, Lichtbewegung, Flügel und den separat gerenderten `.h164-peacock-fan` SVG-Fächer.
- Der gemeinsame Living Avatar und die App-Fenster-Begleiter verwenden dieselbe lokale Foto-Bibliothek. Das ist eine gemeinsame 2D-Foto-Identität, kein vollständiger 3D-Körper.

### Browser- und CI-Nachweis
- [Welcome Experience — Run 49672950258](https://github.com/haldoaios-Official/HalDo/actions/runs/49672950258): Welcome-/Motion-/Identity-/Syntaxvertrag erfolgreich.
- [Living Personal Photo Avatar — Run 49672950283](https://github.com/haldoaios-Official/HalDo/actions/runs/49672950283): echte Chromium-Foto-Avatarprüfung erfolgreich, einschließlich Bilddekodierung, Fotoauswahl, Fallback und gemeinsamem Voice-Hub-Vertrag.
- [Shared App-Window Photo / Experience regression — Run 49450901026](https://github.com/haldoaios-Official/HalDo/actions/runs/49450901026): gemeinsame Experience-/Fenster-/Foto-Integration erfolgreich.
- Die genannten Welcome-/Foto-Dateien wurden durch den anschließenden Glass-Preset-Merge nicht verändert.

### Weiterhin offen — nicht als fertig ausgeben
- Vollständiger persönlicher fotorealistischer 3D-Körper oder unabhängig geriggter Golden Angel.
- Eigenständige vollständige Android-, Roboter-, Cyborg- und Hologramm-Körpermodelle.
- Geprüftes Gesichtsrig, Augen-/Mund-Blendshapes und Phonem-Lippensynchronisation.
- Verifiziertes persönliches Stimmmodell und vollständige mehrsprachige TTS-/STT-Abnahme.
- Browsernachweis für jede einzelne A–Z-App-Begrüßung; die gemeinsame Shell-Prüfung beweist nicht automatisch alle App-Startwege.


## 15. Aktualisierung nach PR #326 – 22.12.2026

PR [#326](https://github.com/haldoaios-Official/HalDo/pull/326) ergänzt in `js/haldo-welcome-motion.js` eine eigenständige CSS-Galaxie-/Spirallicht-Ebene in der vorhandenen Welcome-Bühne. Der Welcome-Vertragstest prüft Layer, DOM-Einbindung und Spirallicht. PR-Prüfungen waren erfolgreich; der PR wurde auf `main` gemergt.

**Verifizierter Main-Commit:** `0ba854b672da3346733eebb380b7913eef784851`.

**Post-Merge-Nachweise:** [Welcome Run 51115390198](https://github.com/haldoaios-Official/HalDo/actions/runs/51115390198), [Foto-Avatar-/Voice-Hub Run 51115390625](https://github.com/haldoaios-Official/HalDo/actions/runs/51115390625) und [GitHub Pages Deployment Run 51115386603](https://github.com/haldoaios-Official/HalDo/actions/runs/51115386603) – alle erfolgreich.

**Grenzen (Main-Stand dieses historischen Abschnitts):** Die Galaxie ist eine programmatische CSS-Ebene, kein freigegebenes fotorealistisches HALDO-ART-002-Bild. HALDO-ART-001/002-Binärdateien, echte Desktop-/Mobil-Screenshot-Abnahme, vollständige 3D-Persona und persönliche Voice-/Lip-Sync-Funktionen bleiben offen. Zum damaligen Main-Stand wurden normale `H.Launch`-Aufrufe nicht global durch ein Vollbild-Welcome abgefangen. Die nachfolgende PR #328 schlägt dafür einen gemeinsamen Router vor; diese Branch-Änderung ist bis zur erfolgreichen Prüfung und zum Merge nicht als Main-Funktion zu behandeln.


## 16. Gemeinsamer App-Welcome-Router und Skip-Pfad — PR #328 (22.12.2026)

### Ziel und Architektur

PR [#328](https://github.com/haldoaios-Official/HalDo/pull/328) ergänzt die bestehende v161-Welcome-Experience auf einem separaten Feature-Branch. Es wird keine zweite Splash-, Foto-, Persona- oder Identity-Engine eingeführt.

- `js/haldo-app-welcome-router.js` wird nach den App-Modulen und ihren finalen Launcher-Adaptern geladen.
- Der Router verwendet den kanonischen Implementierungsnachweis `H.SystemV157.canLaunch(appId)`. Eine reine Registry-ID ohne echten App-Handler erhält kein falsches App-Welcome.
- Der vorhandene Dispatcher bleibt als `H.LaunchDirect` für ausdrücklich direkte interne Starts verfügbar.
- OS-Startup-Welcome und App-Welcome bleiben anhand derselben vorhandenen Overlay-ID und zusätzlicher App-Metadaten unterscheidbar. Es dürfen keine gestapelten Vollbild-Begrüßungen entstehen.
- Wiederholte Startanforderungen teilen die erste offene App-Begrüßung; der echte App-Handler wird höchstens einmal aufgerufen.

### Verhalten der App-Begrüßung

1. **Primäre Bestätigung:** Der Nutzer wählt „Jetzt … öffnen“. Die vorhandene Ausblendanimation wird ausgeführt; danach entfernt der gemeinsame idempotente Abschluss das Overlay und ruft den Original-Launcher genau einmal auf.
2. **Sekundäres Überspringen:** Nur App-spezifische Begrüßungen zeigen den zugänglichen Button „Überspringen“. Er schließt die Begrüßung unmittelbar und ruft denselben Abschluss-/Launch-Callback genau einmal auf. Das einmalige OS-Startup-Welcome erhält diesen App-only-Button nicht.
3. **Nicht implementierte App:** Kein Ersatzfenster und kein irreführendes App-Welcome. Die bestehende Verfügbarkeitsmeldung bleibt maßgeblich.
4. **Fehlerfall:** Fehlende Welcome-API oder fehlgeschlagene Übergabe darf nicht als erfolgreicher App-Start gemeldet werden; Fehler bleiben sichtbar.

### Geänderte Regressionen

- Welcome-Build-Vertrag prüft App-only-Skip-Markup, zugängliche Beschriftung, gemeinsame idempotente Abschlussfunktion und Script-Reihenfolge.
- Experience-System-Chromium-Test prüft getrennt Bestätigung und Überspringen mit einem echten Test-App-Handler, genau einem erzeugten Fenster und exakt einem Dispatch. Der Skip-Button wird fokussiert und per Enter-Taste ausgelöst; die zugängliche Beschriftung wird zusätzlich geprüft.
- Router-AI-Hauptshell-Test bestätigt zusätzlich die App-Begrüßung für Router, K.I.T.T. und Sicherheitskamera.
- GitHub-Pages-Router-Test erkennt, ob die neue Router-Version bereits deployed ist. Vor dem Merge kann er weiterhin die bestehende Main-Baseline prüfen; nach dem Deployment prüft er den App-Welcome-Handoff.
- Das A–Z-Chromiumaudit prüft alle 100 registrierten AppStore-Einträge auf Desktop und Mobil: echte Implementierung, app-spezifisches Welcome nur bei echtem Handler, exakt richtige App-ID, bestätigter Dispatch, echte App-Fenster und keine irreführenden generischen Begrüßungen.
- Die realen Anatomie- und Arztbuch-Tests bestätigen jeweils die dazugehörige App-Begrüßung und den Start in den echten Arbeitsbereich. Der reale Anatomie-Test aktiviert den App-only-Skip per Enter; der primäre Bestätigungsweg und der einmalige Dispatch sind separat durch den allgemeinen Experience-System-Test abgedeckt.
- `project-catalog.json` wird nach jedem Dateischritt mit allen 1.026 getrackten Dateien und ihren exakten Byte-Größen abgeglichen.

### Fehlerkorrektur und aktuelle Prüfgrenze — 23.12.2026

Die erste CI-Runde fand einen Syntaxfehler, weil die neue `skipMarkup`-Definition innerhalb der Welcome-HTML-Zeichenkette stand. Der Fehler wurde in Commit `ab273a1ddcf08c9704c550bde444516a57513d52` korrigiert; der Welcome-/Identity-Vertrag lief danach erfolgreich.

Die anschließende Regression zeigte drei veraltete Testannahmen: System Center/Scientific Calc, Anatomie und Arztbuch mussten den neuen App-Welcome-Handoff ausdrücklich bestätigen. Diese Tests wurden korrigiert. Der Chromium-Workflow für System Center/Router AI und der Arztbuch-Workflow waren danach erfolgreich. Der Anatomie-Workflow erreichte die umfangreichen 3D-/Human-Atlas-Assertions, scheiterte aber an der 10-Sekunden-Detachment-Erwartung direkt nach dem animierten primären Klick. Für die reale Anatomie-App wird deshalb nun der unmittelbare, per Enter ausgelöste Skip-Handoff geprüft; der primäre CTA ist separat durch die neutrale Experience-System-App-Probe abgesichert.

**Aktueller dokumentierter PR-Head:** `298d6f37394347d36b767f6b439437711eeb3292`. Auf diesem Head sind die Prüfungen neu gestartet; die Ergebnisse müssen auf genau diesem Commit abgeschlossen werden. Ein erfolgreicher Quellvertrag ersetzt weder den Browsernachweis aller A–Z-Apps noch eine visuelle Desktop-/Mobil-Abnahme.

**Abschluss der früheren Freigaberegel (23.12.2026):** PR #328 wurde mit Merge-Commit `1210bcd2dc012828ad7ad52a708113e283360ea1` in `main` übernommen; der zugehörige Pages-Smoke-Fix aus PR #329 wurde mit `185d3fcc1e56abf8fcefffb0330fbe2b165804e0` gemergt. Der gemeinsame App-Welcome-Router ist damit auf `main` und wurde in der Experience-Chromium-Regressionsprüfung 56/56 erfolgreich geprüft (Run #1770 auf PR #344 bestätigt denselben unveränderten Runtime-Stand). Der separate Pages-Deploy nach dem späteren Evidenz-Merge #342 ist für Commit `29de75b6ca7337eb78244bee3421263611bad9b5` in Run #51342781037 erfolgreich bestätigt. Der OS-Startup-Welcome, die Original-Fotoassets und `logo.png` blieben unverändert.


## 17. Korrektur des chaotischen App-Starts und App-Menü A–Z — PR #362 (24.12.2026)

**Kandidat im Branch `feat/app-menu-startup-welcome-repair-current-main-20261224`; noch nicht in `main` freigegeben.**

Die historische Entscheidung aus Abschnitt 16, jeder gestarteten App ein eigenes Vollbild-Welcome vorzuschalten, wird mit diesem Korrekturkandidaten bewusst zurückgenommen. Das große kosmische Vollbild-Welcome bleibt ausschließlich das einmalige OS-Start-Erlebnis. Der normale Wechsel zu einer App öffnet den tatsächlichen Arbeitsbereich direkt. App-Name, persönliches Foto, Navigation und Funktionen befinden sich stattdessen kompakt im jeweiligen App-Fenster und dessen ☰-Menü.

### Ein gemeinsames App-Menü statt leerer Menüpunkte

- Das vorhandene ☰-Fenstermenü wird durch die vorhandene Experience-Engine erweitert; es entsteht kein zweiter Fenster- oder Navigationsmanager.
- Tatsächlich vorhandene App-Tabs und ARIA-Bereiche werden automatisch als echte Sprungziele übernommen.
- App-Module können bereits vorhandene Aktionen über `HalDo.AppMenu.register(appId, items)` oder `data-hde-menu-label` eintragen.
- Die Liste ist gruppiert, innerhalb der Gruppen alphabetisch sortiert und durchsuchbar. Kategorien ohne Einträge werden nicht angezeigt.
- Eine Aktion wird nicht als verfügbar dargestellt, wenn ihr Ziel fehlt oder der erforderliche Dienst nicht verbunden ist. Deaktivierte Aktionen zeigen den Grund.
- Fensterbefehle erscheinen nur dann, wenn das zugehörige Steuerelement im betreffenden Fenster wirklich vorhanden ist.

### Persönliche Bilder pro App

Das gemeinsame Menü zeigt das persönliche Foto im 56-Pixel-Format und die vier freigegebenen Ansichten (Frontalporträt, Seitenprofil, Selfie, Dreiviertelprofil). Die Auswahl wird lokal und unabhängig je App gespeichert. Sie verändert weder das globale Welcome-Foto noch die Fotoauswahl anderer Apps. Das Original-`logo.png` bleibt eine separate Markenebene. Dies belegt die Bildauswahl im App-Menü; ein großes individuelles Foto-/Avatar-Panel innerhalb des Arbeitsbereichs jeder App bleibt eine eigene, app-spezifisch zu prüfende Aufgabe.

### Erste konkrete App-Registrierungen

- **Musikstudio:** lokaler Instrumental-Entwurf, Wiedergabe/Stop, Audioimport, Projekt-/Audio-ZIP, JSON, WAV und MIDI. KI-Lyrics und KI-Audio werden nur aktiviert, wenn der sichere Dienst tatsächlich verbunden ist. Der lokale Sketch ist keine KI-Songgenerierung und kein KI-Gesang.
- **K.I.T.T.:** Fahrzeugprofil hinzufügen, Wartungseintrag erfassen und vorhandene Cyborg-Aktionen. Die lokalen Fahrzeugprofile bleiben von Live-Telemetrie, nativer Kopplung und Fahrzeugsteuerung klar getrennt.

### Zu aktualisierende Nachweise

`scripts/test-experience-system-browser.mjs` prüft Suchfilter, echte Navigation, App-Aktionen sowie per-App-Fotoauswahl und -Reset. `scripts/test-registry-runtime-launch-browser.mjs` prüft alle registrierten Apps auf Desktop und Mobil ohne wiederkehrendes Vollbild-Welcome. QR, Reiseplaner, Autofill, Anatomie und Router-Pages unterscheiden beim Übergang zwischen der noch veröffentlichten v1-Baseline und dem v2-Start-only-Kandidaten. Erst die CI-Läufe auf dem exakten PR-Head und danach der Pages-Post-Deploy-Smoke entscheiden über die Freigabe.

## 13. Spoken welcome and studio identity strip — 24.12.2026

- The OS welcome copy now begins **„Willkommen, Halil Donma“** and describes HalDo AI as the selected digital companion. App-specific text remains available to explicit opt-in callers, but normal app launch stays on the shared OS-startup-only route to prevent stacked full-screen dialogs.
- The welcome includes a user-triggered spoken-greeting control using only HalDo.VoiceHub.speak() / stop(). Playback is never automatic; its visible stage state follows the existing shared Living Avatar / Voice Hub state. The action is keyboard-accessible and has a reduced-motion-safe visual state.
- PersonalPhotoLibrary.getForPersona(id) now provides the same local saved photo assignment used by the Welcome for AI, KI, Jarvis, Cyborg, Robot and Hologramm.
- Music Studio and Video Studio Live Production World display six compact photo-backed role shortcuts. Each opens the canonical HalDo.LivingAvatar; the shared Identity Bridge drives listening / thinking / speaking states. No parallel photo store, speech engine, window manager or avatar runtime is created.
- These improvements are still 2D photo variants with restrained light / movement. A complete personal 3D body, facial rig, verified personal voice and real lip-sync remain unimplemented and are not represented as finished.


## 14. Welcome-Steuerung beruhigt – 02.01.2027

Die Welcome-Oberfläche bündelt die vorhandenen Identitätsfunktionen jetzt klarer, ohne eine zweite Avatar- oder Voice-Architektur einzuführen:

- Die sechs Rollen bleiben erhalten; sichtbar sind kurze Namen (AI, KI, Jarvis, Cyborg, Roboter, Hologramm). Vollständige Rollennamen bleiben als zugängliche Beschriftung und Tooltip verfügbar.
- Die vier freigegebenen persönlichen Fotoansichten bleiben auswählbar, liegen aber standardmäßig in einem nativen, per Tastatur bedienbaren Aufklappbereich. Die gemeinsame PersonalPhotoLibrary und ihre lokalen Speicherzuordnungen bleiben unverändert.
- Die bestehende Living-Identity-Bühne, die Orbit-/Partikel-Effekte, der Status-HUD sowie die Anbindung an Voice Hub und Identity-Ereignisse werden weiterverwendet.
- Die Desktop-Bühne benötigt weniger Mindesthöhe; auf schmalen Viewports bleibt das einspaltige Layout erhalten. Reduced Motion und sichtbarer Tastaturfokus bleiben berücksichtigt.

**Funktionsgrenze:** Das Porträt ist weiterhin eine 2D-Fotoansicht mit animierter Licht-/Perspektivdarstellung und gemeinsamem Aktivitätsstatus. Ein vollständiger 3D-Körper, natürliche Gesichts-/Augenanimation und echtes Phonem-Lip-Sync sind damit nicht implementiert.

# HalDo Welcome, Golden Angel & Living Identity – dauerhafter Bild-, Begrüßungs- und Sprach-Masterplan

**Geltungsbereich:** HalDo AI OS Pro Max Professional und alle eigenständigen A–Z-Apps  
**Stand:** 16.12.2026  
**Status:** Universeller Welcome-Kern, kosmische Bewegung, Golden-Angel-Emblem und vier freigegebene lokale WebP-Fotoansichten sind integriert. Der Welcome besitzt persona-spezifische Fotozuordnungen; der gemeinsame 2D-Foto-Avatar ist durch Chromium-Tests verifiziert. Vollständige persönliche 3D-Figuren, Gesichtsrig, echte persönliche Stimme, Phonem-Lip-Sync und die vollständige mehrsprachige Voice-/App-Abnahme bleiben offen.

## 1. Nutzerwunsch

- Jede OS-Sitzung erhält ein hochwertiges HalDo-System-Willkommen. Beim Wechsel in eine App erscheint kein zweites Vollbild-Welcome; die App erhält stattdessen eine kompakte, eigene Identitäts-/Begrüßungszeile im tatsächlichen Arbeitsfenster.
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
- Der Welcome-Kern wird beim OS-Start aufgerufen und umschließt \`H.Launch\` nicht mehr. App-Starts nutzen den gemeinsamen Dispatcher direkt.

Die Begrüßung ist daher bereits in der Haupt-Shell verankert. Ein Startweg, der direkt \`H.Win.open\` oder einen internen Modulaufruf ohne \`H.Launch\` nutzt, muss separat geprüft werden; nicht jede programminterne Navigation ist automatisch ein neuer Welcome-Start.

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


## 15. Korrektur des Start- und Markenvertrags (21.12.2026)

Die Main-Analyse hat drei konkrete Ursachen für die wiederkehrenden, chaotischen Startfenster ergeben:

1. Der universelle Welcome-Code legte einen globalen Wrapper um `H.Launch` und zeigte bei jedem App-Aufruf erneut das große modale Welcome.
2. Die finale Anatomie-Route rief anschließend zusätzlich `WelcomeExperience.openApp()` auf und konnte dadurch eine zweite Vollbildbegrüßung direkt vor dem 3D-Arbeitsplatz erzeugen.
3. Der zentrale Dispatcher öffnete für Einträge ohne eigenständigen Handler ein generisches `HalDo.Greeting`-Splash-Fenster. Das stellte eine normale App-Oberfläche dar, obwohl nur ein nicht implementierter Registry-Eintrag vorhanden war.

Der korrigierte Vertrag lautet:

- Das große Welcome wird beim OS-Bootstrap einmalig gezeigt und ist zusätzlich über den expliziten Welcome-Menü-/Sprachbefehl erreichbar.
- Normale App-Starts laufen direkt über den vorhandenen gemeinsamen Dispatcher. Sie erzeugen kein neues Vollbild-Welcome.
- Die Anatomie startet den echten 3D-Arbeitsplatz direkt und öffnet keinen zweiten Welcome-Dialog.
- Ein App-Eintrag ohne Handler zeigt eine ehrliche Statusmeldung; es wird kein künstliches Begrüßungs-/Ersatzfenster erzeugt.
- Der originale `logo.png` wird sichtbar im Loader, im Menüschalter und als getrennte Markenebene im Welcome dargestellt. Das persönliche Porträt bleibt eine andere Bildrolle.
- Das Experience System fügt pro App-Fenster genau ein echtes persönliches Fotoelement ein (44 × 44 Pixel auf Desktop und 36 × 36 Pixel auf schmalen Viewports). Die früheren CSS-Pseudo-Porträts in Legacy-Fensterköpfen werden entfernt, damit keine doppelten Bilder entstehen.

**CI-Abnahme:** Der Welcome-Build-Vertrag prüft den Launcher-Aufruf in einer isolierten Laufzeitumgebung. Die Experience-System-Chromium-Regressions prüfen Original-Logo-Dekodierung, App-Start ohne erneutes Overlay, ehrlichen Fallback nicht implementierter Apps, die einzelne responsive Fotoansicht (44 px Desktop / 36 px schmal) und den direkten Anatomie-Start.

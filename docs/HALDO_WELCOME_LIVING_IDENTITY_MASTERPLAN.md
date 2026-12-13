# HalDo Welcome, Golden Angel & Living Identity – dauerhafter Bild-, Begrüßungs- und Sprach-Masterplan

**Geltungsbereich:** HalDo AI OS Pro Max Professional und alle eigenständigen A–Z-Apps  
**Stand:** 13.12.2026

**Status:** Universeller Welcome-Kern, kosmische Bewegung und Golden-Angel-Emblem sind integriert. Vier freigegebene persönliche WebP-Fotoansichten sind im Repository eingebunden und werden über eine gemeinsame lokale Foto-Bibliothek im Welcome und Living Avatar verwendet. Vollständige persönliche 3D-Figuren, echte Phonem-Lippensynchronisation, persönliche Stimme und die vollständige mehrsprachige Sprach-/App-Abnahme bleiben offen.

## 1. Nutzerwunsch

- Jede OS-Sitzung und jeder App-Start soll ein hochwertiges, eigenes HalDo-Willkommen zeigen.
- Die zentrale Identität verbindet HalDo AI/KI, Jarvis, Living Human, Roboter und Cyborg, ohne diese Rollen zu vermischen.
- Gewünschtes Motiv: goldener Engel mit großen goldenen Flügeln, strahlende Sonne, Halo, Sterne, Milchstraße und futuristische HalDo-Elemente.
- Das originale HalDo-Bild \`logo.png\` bleibt unverändert erhalten und im Welcome sichtbar.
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
- Originalbild \`logo.png\` als Porträtbild im Welcome;
- SVG-Flügel, Halo, goldene Schrift, dunkle kosmische Bühne und einen klaren Enter-Button;
- Hook auf \`H.Launch\`, der Launcher-Aufrufe über \`showWelcome(app, callback)\` führt und erst nach Klick den ursprünglichen Launcher aufruft.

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
- animierte goldene Aura und Lichtringe um das originale Porträt;
- subtil öffnende/schwingende SVG-Flügel;
- Lichtglanz und Partikel.
  
Das aktuelle Engelmotiv ist eine goldene SVG-/CSS-Inszenierung mit Flügeln, Pfauenfeder-Fächer, Aura, Sonne und Lichtbewegung um das ausgewählte persönliche Foto. Es ist eine künstlerische HalDo-Interpretation und weder eine vollständige 3D-Figur noch eine kanonische religiöse Darstellung.

### 2.4 Gemeinsame Living Identity
\`js/haldo-living-identity.js\` und \`js/haldo-identity-bridge.js\` werden von der Haupt-Shell geladen. Der bereits nachgewiesene Umfang ist begrenzt auf Identitäts-/Emotionszustände und erlaubte Ereignisse. Eine komplette 3D-Mensch-/Roboter-/Cyborg-Performance, Lippenbewegung auf echter Stimme und appübergreifende Motion-Capture-Steuerung sind damit noch nicht belegt.

## 3. Persönliche Referenzbilder – tatsächlicher Status

Die vier persönlichen Referenzbilder sind dem Projekt als Referenz zugeordnet und in \`assets/avatars/README.md\` dokumentiert:
1. Frontalportrait, dunkler gemusterter Pullover;
2. Seitenprofil, heller Hoodie;
3. Frontal-Selfie, heller gestreifter Hoodie;
4. Dreiviertelprofil, dunkler gemusterter Pullover.

Vier freigegebene WebP-Anzeigedateien sind seit Dezember 2026 als getrennte Derivate unter `assets/avatars/personal/` im öffentlichen Repository vorhanden. Die hochauflösenden Original-JPEGs bleiben unverändert in den persönlichen Referenzdateien und sind nicht Teil dieses Repository-Commits. `logo.png` bleibt unverändert als Fallback erhalten. Freigabe und Trennung der Dateien sind in `assets/avatars/README.md` dokumentiert.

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
3. Die vier bereits vorhandenen WebP-Anzeigederivate unter `assets/avatars/personal/` mit der lokalen Foto-Bibliothek verwenden; hochauflösende Originaldateien privat und unverändert halten; neue freigegebene Ableitungen nur als getrennte, dokumentierte Assets ergänzen.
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

**Aktueller Status:** Welcome v161, kosmische Bewegung v163 und Golden Angel Emblem v164 sind auf `main`. Vier persönliche Foto-WebP-Ansichten, lokale Auswahl und gemeinsamer 2D-Foto-Avatar sind ebenfalls auf `main`; vollständige persönliche 3D-Performer/Figuren, echte persönliche Stimme, Phonem-Lip-Sync und die vollständige mehrsprachige Voice-Engine bleiben offen.


## 9. CI-Nachweis Welcome und Golden Angel (historischer Ausgangspunkt, aktualisiert am 13.12.2026)

Die Welcome-/Golden-Angel-Codebasis wurde mit dem Push-Workflow [#47262347392](https://github.com/haldoaios-Official/HalDo/actions/runs/47262347392) erfolgreich geprüft. Der Test belegt den vorhandenen Welcome-/Build-Vertrag der Haupt-Shell und der geladenen Bewegungs-/Emblem-Module. Er belegt keine neuen persönlichen Fotoableitungen, keine vollständige 3D-Engelfigur und keine persönliche Voice-Integration.

## 10. HalDo Clone Pro Max Professional – persönliche Stimme und lebendige Avatar-Verwaltung

Der eigenständige Produktplan steht in [HALDO_CLONE_PRO_MAX_MASTERPLAN.md](./HALDO_CLONE_PRO_MAX_MASTERPLAN.md). Die Clone-App ist als geplante Migration der vorhandenen Legacy-Seite haldo-clone.html dokumentiert, nicht als bereits vollständig integrierte App.

Die gemeinsame HalDo-Identität soll mit persönlichen Bildern und einer eigenen, verifizierten Stimme in Welcome, Jarvis, Cyborg, Musik-/Videostudio, Anatomie/Arztbuch und den weiteren passenden A–Z-Apps auftreten. Der gemeinsame Voice Hub/AI Voice Core bleibt der einzige Sprachtransport; Living Identity bleibt die Darstellung. Clone Pro Max verwaltet persönliche Profile und Freigaben, nicht eine zweite Chat-/Voice-Infrastruktur.

Die Legacy-Seite zeigt derzeit nur begrenzte 2D-Canvas-Effekte und eine grobe Audiopegel-Mundbewegung. Die Browser-Spracherkennung und TTS-Fallback sind deutsch eingestellt. Die feste Voice-ID ist nicht als persönliche Stimme verifiziert. Legacy-Cloud- und Provider-Key-Pfade sind vor weiterer Verwendung sicherheitskritisch zu bereinigen.

Die aktuellen Providerrecherchen zeigen konkrete Sprachgrenzen: Kurdish TTS & STT nennt Sorani/Kurmanji/Badini und 23 weitere TTS-Sprachen, aber nicht Gorani/Hawrami oder Latein; ElevenLabs Professional Voice Clone verlangt die Verifizierung der eigenen Stimme, schließt Sorani für diese Clone-Erstellung aus und unterstützt dort keinen Gesang. Diese Funktionen müssen durch echte Engine-/Sprachtests getrennt nachgewiesen werden.


---

## 11. Nutzerpräzisierung 04.12.2026 – persönlicher Golden Angel in jeder passenden App

Der Nutzer erwartet nicht nur das vorhandene Emblem um `logo.png`, sondern eine wiedererkennbare persönliche Bildfamilie und passende Begrüßungen im Betriebssystem und in allen geplanten Apps.

### Klare Trennung von vorhanden und gewünscht

**Bereits vorhanden:** universelles Welcome v161, kosmische Bewegung v163, Golden-Angel-SVG-Emblem v164, Original `logo.png` im Welcome. Das bestehende Engelmotiv ist eine CSS-/SVG-Inszenierung, keine aus den persönlichen Fotos erzeugte fotorealistische Engel-Ganzkörperfigur.

**Noch offen:** eigenständige fotorealistische Engel-/Ganzkörper-, Android-, Roboter- und Cyborg-Varianten, vollständiges 3D-Gesichts-/Körper-Rigging, persönliche Stimme, echte Phonem-Lippensynchronisation, vollständige Sprachmatrix und nachgewiesene Welcome-Abdeckung jeder einzelnen A–Z-App.

Die vier persönlichen Referenzansichten sind als weboptimierte WebP-Anzeigederivate unter `assets/avatars/personal/` im öffentlichen Repository vorhanden. Die hochauflösenden Originaldateien bleiben privat und unverändert; jede öffentliche Ableitung ist getrennt, versioniert und mit Freigabe-/Quellenmetadaten dokumentiert.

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

**Aktueller Wahrheitsstatus:** Welcome-/Golden-Angel-Grundlage und vier persönliche Foto-WebP-Ableitungen mit gemeinsamem 2D-Foto-Avatar sind vorhanden.


---

## 11. Nutzerpräzisierung 04.12.2026 – persönlicher Golden Angel in jeder passenden App

Der Nutzer erwartet nicht nur das vorhandene Emblem um `logo.png`, sondern eine wiedererkennbare persönliche Bildfamilie und passende Begrüßungen im Betriebssystem und in allen geplanten Apps.

### Klare Trennung von vorhanden und gewünscht

**Bereits vorhanden:** universelles Welcome v161, kosmische Bewegung v163, Golden-Angel-SVG-Emblem v164, Original `logo.png` im Welcome. Das bestehende Engelmotiv ist eine CSS-/SVG-Inszenierung, keine aus den persönlichen Fotos erzeugte fotorealistische Engel-Ganzkörperfigur.

**Noch offen:** eigenständige fotorealistische Engel-/Ganzkörper-, Android-, Roboter- und Cyborg-Varianten, vollständiges 3D-Gesichts-/Körper-Rigging, persönliche Stimme, echte Phonem-Lippensynchronisation, vollständige Sprachmatrix und nachgewiesene Welcome-Abdeckung jeder einzelnen A–Z-App.

Die vier persönlichen Referenzansichten sind als weboptimierte WebP-Anzeigederivate unter `assets/avatars/personal/` im öffentlichen Repository vorhanden. Die hochauflösenden Originaldateien bleiben privat und unverändert; jede öffentliche Ableitung ist getrennt, versioniert und mit Freigabe-/Quellenmetadaten dokumentiert.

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

**Aktueller Wahrheitsstatus:** Welcome-/Golden-Angel-Grundlage und vier persönliche Foto-WebP-Ableitungen mit gemeinsamem 2D-Foto-Avatar sind vorhanden.


## 8. Begrüßungsrollen-Auswahl – Implementierungsstand 06.12.2026

Die zentrale Welcome-Oberfläche erhält sechs getrennt auswählbare Rollen:
- HalDo AI Pro Max Professional
- HalDo KI Pro Max Professional
- HalDo Jarvis Pro Max Professional
- HalDo Cyborg Pro Max Professional
- HalDo Roboter Pro Max Professional
- HalDo Hologramm Pro Max Professional

Die Auswahl wird lokal im Browser unter dem Schlüssel `haldo_welcome_persona` gespeichert und beim nächsten Welcome wiederhergestellt. Sie verändert die visuelle Farb-/Filterdarstellung des bestehenden persönlichen `logo.png`; das Originalbild bleibt unverändert.

**Wichtige Funktionsgrenze:** Diese Rollenwahl ist noch kein sechsfaches Set fotorealistischer Figuren. Sie erzeugt weder einen neuen menschlichen Körper noch 3D-Rigging, Lippen-Synchronisation, Emotionserkennung oder autonome Agenten. Die persönliche Bildreferenz bleibt von der öffentlichen Repository-Veröffentlichung getrennt. Neue persönliche Bildableitungen dürfen erst nach expliziter Freigabe und mit getrennten Asset-Pfaden veröffentlicht werden.

**Sprachgrenze:** Die Begrüßung und Auswahl allein beweisen keine dauerhaft lauschende Sprachassistenz. „HalDo“, „Hallo“ und ähnliche Aktivierungswörter, freie Dialoge, App-Aktionen und Aufgabenbearbeitung benötigen eine echte Speech-to-Text-/Intent-/KI-Backend-Pipeline, Berechtigungsdialog, sichtbaren Mikrofonstatus, Abbruchmöglichkeit und überprüfte Aktionen. Bis dahin wird keine vollständige Jarvis-Funktion behauptet.


## 12. Persönliches Foto-Avatar-Layer – Implementierungsstand 06.12.2026

**Branch:** `feature/living-avatar-photo-layer-20261206`  
**Status:** Auf main integriert durch PR [#93](https://github.com/haldoaios-Official/HalDo/pull/93), Merge-Commit 121a9ffdfce1251aeb502ed0fa57ab8a2abd0b64. Der statische Rollenvertrag und der gemeinsame Foto-Avatar-/Voice-Hub-Browserlauf bestanden; letzterer mit 10/10 Prüfschritten in Actions-Lauf #47702887456.

Die zentrale `H.LivingAvatar`-Oberfläche verwendet ein echtes Foto-Layer aus `H.PersonalPhotoLibrary` statt eines künstlich gezeichneten CSS-Gesichts. Standard ist das persönliche Porträt `assets/avatars/personal/haldo-portrait.webp`; die drei weiteren Fotoansichten sind auswählbar. `logo.png` bleibt als unveränderter Fallback erhalten. Die bisherige Migration auf ein einzelnes Foto-Layer ist damit erweitert.

Die vorhandene Browser-TTS und die nutzeraktivierte STT bleiben an den gemeinsamen HalDo-Voice-Diensten angeschlossen. Der Avatar zeigt die tatsächlichen UI-Zustände `listening`, `thinking`, `speaking` und `error`. Sprechen aktiviert eine Status-/Wellenanimation, aber keine behauptete Lippen-Synchronisation. Spracheingabe startet weiterhin nur nach Nutzeraktion; es wird kein heimliches Dauerhören eingeführt.

**Belegte Funktionsgrenze:** Dieses Arbeitspaket macht aus dem ursprünglichen Porträt einen bewegten 2D-Foto-Avatar. Die unterschiedlichen Cyborg-/Roboter-/Hologrammprofile sind zunächst Licht-/Farbfilter auf demselben Originalbild. Eigenständige persönliche Bildableitungen, vollständige Körper, rigged 3D-Figuren, Augen-/Gesichts-Morph-Targets, Motion Capture, echte Phonem-Lippen-Synchronisation und ein verifiziertes persönliches Voice-Modell bleiben weitere getrennte Arbeitspakete.

**Abnahmekriterien:** Die Foto-Bibliothek muss das ausgewählte persönliche Foto laden und bei Fehler sichtbar auf `logo.png` zurückfallen; alle sechs Rollen und alle vier Fotos lassen sich auswählen und lokal wiederherstellen; die gemeinsamen Identity-Aktivitätszustände werden aktualisiert; keine zweite Voice-Engine wird erzeugt; STT bleibt nutzeraktiviert; Browser- und Reduced-Motion-Tests müssen erfolgreich sein.


## 13. Nutzerpräzisierung 06.12.2026 – sprechen, verstehen und berechtigt handeln

Die sechs Rollen sollen nicht bloß ein Bildprofil sein. Der Nutzer erwartet, dass die persönliche HalDo-Identität Anweisungen hören, Fragen beantworten, freigegebene Inhalte bearbeiten und unterstützte Aktionen in HalDo-Apps ausführen kann.

**Verbindlicher Interaktionsablauf:**
- Nutzeraktivierte Ansprache/Wake-Word-Option (z. B. „HalDo“ oder „Hallo HalDo“) mit ausdrücklicher Mikrofonfreigabe, dauerhaft sichtbarem Listening-Indikator, Stop und Widerruf. Keine unbemerkte Daueraufnahme.
- Gemeinsamer Voice Hub für STT/TTS, Diktat und Vorlesen; keine separate konkurrierende SpeechRecognition-/TTS-Engine im Avatar.
- AI/KI-/Jarvis-Schicht für Intent, App-Kontext, Rückfragen und registrierte Skills. Freie KI-Antworten nur bei nachweislich erreichbarem, sicherem Backend.
- App-Änderungen ausschließlich über die jeweilige App-API und ihre Datenverträge. Keine beliebige JavaScript-/Shell-Ausführung.
- Sensitive, externe, destruktive und Geräteaktionen verlangen Vorschau und ausdrückliche Bestätigung; gesperrte Aktionen bleiben gesperrt.
- Der Erfolg wird erst nach bestätigter Aktion angezeigt. Fehler, fehlende Provider/Hardware, Berechtigungsfehler und Abbruch werden sichtbar an Avatar und Nutzer zurückgemeldet.

**Status:** Rollenwahl und 2D-Foto-Layer sind auf main; echte Aktivierungswort-Erkennung als freigegebene Laufzeitfunktion, freie KI-Dialoge, appübergreifende Aufgabenbearbeitung, persönliche Stimmverifikation, eigenständige fotorealistische Varianten, 3D-Rigging und Phonem-Lip-Sync bleiben weitere, einzeln abzunehmende Arbeitspakete.



## 14. Aktualisierter Implementierungsnachweis – 13.12.2026

### Persönliche Foto-Bibliothek
- Vier freigegebene WebP-Anzeigederivate liegen unter `assets/avatars/personal/`: Frontalportrait, Seitenprofil, Selfie und Dreiviertelprofil.
- `js/haldo-personal-photo-library.js` stellt sie als gemeinsame Quelle für Welcome, Living Avatar und Fensterbegleiter bereit.
- Die Auswahl wird lokal mit `haldo_personal_photo_v1` gespeichert. Bilder werden nicht an einen externen Dienst übertragen.
- Standardauswahl ist das Frontalportrait. `logo.png` bleibt ein unveränderter Rückfallpfad.
- Der Welcome-Browserlauf prüft das dekodierte Bild, alle vier Auswahloptionen, die Speicherung, den Tawûsî-Melek-Begrüßungstext, das persönliche Foto im Fensterkopf sowie die Fotoanzeige im Living Avatar.

### Golden Angel / Tawûsî Melek
- `js/haldo-welcome-motion.js` ergänzt die Bühne um animierte Sonne, Lichtkranz, Sterne und sanfte Flügelbewegung.
- `js/haldo-angel-emblem.js` ergänzt goldene Aura, Lichtbewegung und ein stilisiertes Pfauenfeder-Fächer-Motiv.
- Das Motiv ist eine künstlerische CSS-/SVG-Komposition. Es wird nicht als vollständige 3D-Engelfigur oder als kanonische religiöse Darstellung ausgegeben.
- Reduced-Motion-Verhalten bleibt Teil der Implementierung und des Tests.

### Getrennte offene Arbeit
- Fotorealistische persönliche Ganzkörper-/Engel-/Android-/Cyborg-Varianten und rigged 3D-Gesichts-/Körpermodelle.
- Echte Phonem-Lippensynchronisation mit nachgewiesener Audioquelle.
- Verifizierte persönliche Stimme und vollständige, einzeln getestete Sprachmatrix.
- Nachweis der tatsächlichen GitHub-Pages-Auslieferung nach jedem Merge; grüne Quellcode-CI allein beweist nicht, dass die lokale Browserauswahl oder der Cache jedes Nutzers aktualisiert ist.

**CI-Nachweis:** Die aktuelle Haupt-Shell besteht die Welcome-Experience-Prüfung in Actions-Lauf [#49146407763](https://github.com/haldoaios-Official/HalDo/actions/runs/49146407763) und den Living-Personal-Photo-Avatar-Lauf [#49146407737](https://github.com/haldoaios-Official/HalDo/actions/runs/49146407737). Diese Läufe bestätigen die geprüften Browserverträge und ersetzen keine gesonderte Prüfung der Live-Pages-Auslieferung und des lokalen Browser-Speicherzustands.

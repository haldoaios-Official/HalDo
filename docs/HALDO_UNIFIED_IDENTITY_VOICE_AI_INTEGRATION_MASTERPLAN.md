# HalDo AI OS Pro Max Professional – gemeinsamer A–Z-Identitäts-, KI-, Voice- und App-Integrationsmasterplan

**Stand:** 04.12.2026  
**Repository:** `haldoaios-Official/HalDo`  
**Hauptbranch:** `main`  
**Geltungsbereich:** Betriebssystem, AppStore/Launcher und alle geplanten A–Z-HalDo-Apps  
**Status:** Verbindliche Zielarchitektur und Umsetzungsplan; keine Behauptung, dass alle Dienste oder Apps bereits vollständig integriert sind.

## 1. Verbindlicher Gesamtwunsch

Alle HalDo-Apps sollen als ein zusammenhängendes Betriebssystem nutzbar sein. Sie behalten ihren eigenen Zweck, ihre eigene Oberfläche, ihre eigenen Daten und ihre eindeutige App-ID, verwenden aber dieselben geprüften Plattformdienste, wo es sinnvoll ist:

- HalDo AI/KI für Sprache, Text, Erklärung, Planung und Generierung;
- HalDo Jarvis als zentrale Befehls- und Skill-Orchestrierung;
- HalDo Voice Hub / AI Voice Core als gemeinsamer Sprachtransport;
- HalDo Living Identity / Cyborg für die gemeinsame persönliche Bild-, Avatar- und Präsenzdarstellung;
- HalDo Clone Pro Max Professional für persönliche Bild-/Stimmprofile, Varianten und Freigaben;
- HalDo Welcome für System- und App-Begrüßungen;
- HalDo Capability-/Permission-Gateway für die sichere Ausführung freigegebener Funktionen;
- ein dokumentierter App-Kontext-/Ereignisvertrag, damit jede passende App die gemeinsamen Dienste benutzen kann, ohne eigene konkurrierende Kopien davon einzubauen.

**Bedeutung von „alles verbunden“:** Eine App kann die gemeinsamen Dienste über einen stabilen, getesteten Vertrag aufrufen. Das bedeutet nicht, dass jede App alle Dienste zwangsläufig aktiv verwendet oder dass eine nicht verbundene Kamera, ein Router, ein Mikrofon oder eine KI-Engine als verfügbar ausgegeben werden darf.

## 2. Eine Identität – getrennte technische Zuständigkeiten

| Dienst | Einzige Zuständigkeit | Darf nicht ersetzen |
|---|---|---|
| HalDo Identity Profile | persönliche Profil-ID, freigegebene Bildvarianten, Avatar-Präferenzen | App-Login, Geräteberechtigungen |
| HalDo Welcome | System-/App-Willkommen, Begrüßungstext, Start-/Skip-Flow | Launcher, App-Laufzeit |
| HalDo Voice Hub | STT, TTS, Diktat, Vorlesen, Providerstatus | KI-Reasoning, Musikgesang |
| HalDo AI Core | Text-/Sprachverständnis, Übersetzung, kreative Planung | sichere Aktionsfreigabe |
| HalDo Jarvis | Skill-Routing, App-Aktionen, Bestätigung und Status | beliebige, ungeprüfte Codeausführung |
| HalDo Living Identity | Avatarzustand, Animation, Mimik, Blick, Lip-Sync-Ausgabe | Mikrofon-/Kamera-/Geräteberechtigung |
| HalDo Clone Pro Max | persönliche Profile, Consent, Test, Widerruf und Löschung | zweiter allgemeiner Voice Hub oder zweiter Jarvis |
| Fach-App | eigene fachliche Daten und Funktionen | Datenhoheit anderer Apps |

## 3. Gemeinsamer App-Vertrag

Jede registrierte A–Z-App muss einen überprüfbaren Integrationsdatensatz besitzen. Mindestfelder:

- stabile eindeutige `appId`, kanonischer Produktname und genau ein primärer Einstieg;
- Beschreibung, Icon, App-spezifischer Welcome-Text und Startaktion;
- verantwortliches Modul und definierte Daten-/Speichergrenzen;
- erforderliche und optionale Plattformdienste;
- tatsächlich implementierte Fähigkeiten mit Status `planned`, `unavailable`, `partial`, `tested` oder `released`;
- Berechtigungen (Mikrofon, Kamera, Datei, Standort, Geräte, Netzwerk usw.) und deren Laufzeitstatus;
- deklarierte Jarvis-Skills mit stabilen Skill-IDs, Eingabe-/Ausgabeschema, Risiko-/Bestätigungsstufe und Fehlerpfad;
- Sprach-/Lokalisierungsprofil mit getrennten UI-, STT-, TTS- und Fachfunktionsnachweisen;
- App-spezifische End-to-End-Tests, Regressionstests und letzter bestätigter Commit.

Der gemeinsame Launcher/Window Manager bleibt die einzige Startinfrastruktur. App-eigene Module dürfen keine zweite Haupt-Shell und keinen konkurrierenden Welcome-/Voice-/Identity-Dienst erzeugen.

## 4. Ereignis- und Befehlsfluss

### 4.1 Sprache und Unterhaltung

1. Nutzer startet die Spracheingabe bewusst und erteilt die nötige Mikrofonberechtigung.
2. Voice Hub meldet Provider, erkannte Sprache, Verbindungsstatus und Transkriptionsfehler.
3. AI Core verarbeitet die Eingabe im aktuellen App-Kontext.
4. Eine reine Antwort wird als Text und optional über TTS ausgegeben.
5. Living Identity zeigt nur den realen Zustand `listening`, `thinking`, `speaking`, `paused`, `disconnected` oder `error` an.
6. Audioausgabe, Unterbrechung und Fehler müssen synchron zum Avatarzustand beendet/angezeigt werden.

### 4.2 Aktionen über Jarvis

1. AI Core klassifiziert eine mögliche Nutzerabsicht.
2. Jarvis prüft, ob ein registrierter Skill existiert und ob die App/das Gerät verbunden ist.
3. Capability-Gateway prüft Berechtigung, Datenumfang und erforderliche Nutzerbestätigung.
4. Die konkrete App-/Gerätefunktion führt die Aktion aus und meldet das echte Ergebnis.
5. UI und Avatar geben exakt diesen Status wieder; bei Fehlern wird kein Erfolg behauptet.

Unbekannte Skills, beliebiger Code, nicht verbundene Geräte und nicht erteilte Rechte bleiben gesperrt. Eine Avataranimation verleiht keine Berechtigung.

## 5. Eigene Bilder, persönlicher Avatar und Welcome

### 5.1 Original und Ableitungen

- Das Original `logo.png` bleibt unverändert.
- Vier persönliche Referenzansichten sind im Projektkontext als Bildreferenzen dokumentiert; sie sind noch keine öffentlich versionierten Binärdateien im GitHub-Repository.
- Gewünschte Ableitungen: fotorealistischer Mensch, goldener Engel mit großen goldenen Flügeln, Android, Roboter, Cyborg, Jarvis-Präsenz, Musik-Performer, Video-Darsteller und männlicher Anatomie-Lernbegleiter.
- Alle Ableitungen sind eigenständige versionierte Assets mit Quelle, Profil-ID, Freigabe, Einsatzort und Prüfsumme.
- Private Rohbilder, biometrische Referenzen, Voice-Embeddings und Trainingsdaten werden nicht in öffentliche Frontendpfade oder offene Logs committed.
- Eine Avatar-Gesichtsschicht darf nicht als medizinischer Körperscan oder als anatomisch individuelle Messung ausgegeben werden.

### 5.2 Welcome-Verhalten

- Ein großes OS-Welcome für HalDo AI OS Pro Max Professional – einmalig beim Systemstart bzw. nach ausdrücklichem Aufruf.
- Normale App-Wechsel öffnen den echten App-Arbeitsbereich direkt; kein zusätzlicher Vollbilddialog vor jeder App.
- Der jeweilige App-Name, das passende Icon, das persönliche Foto und die wichtigsten Funktionen erscheinen kompakt im App-Fenster und im durchsuchbaren ☰-App-Menü.
- Das App-Menü enthält nur tatsächlich vorhandene Arbeitsbereiche und registrierte Aktionen; keine leeren Kategorien oder erfundenen Funktionen.
- Freigegebene persönliche Identitätsvariante plus kosmische Sonne/Milchstraße und Golden-Angel-Motiv bleiben möglich. Das Original-Markenbild bleibt getrennt, sichtbar und unverändert.
- TTS-Begrüßung verwendet nur eine tatsächlich verfügbare, vom Nutzer ausgewählte Stimme/Sprache.
- Öffnen, Überspringen, Tastatur-/Touchbedienung, Reduced Motion, langsame Verbindung, Wiederöffnung und Startfehler funktionieren.
- Der Welcome blockiert keine interne Navigation und erzeugt keine doppelten Splash-Ebenen.

**Ist-Stand:** Welcome v161, Motion v163 und Golden Angel Emblem v164 sind bereits in der Haupt-Shell. Das ist eine stilisierte SVG-/CSS-Inszenierung, keine vollständige fotorealistische persönliche 3D-Engelfigur. Persönliche Ableitungen sind noch nicht als Dateien in GitHub integriert.

## 6. Sprache – eine zentrale Matrix, keine pauschalen Versprechen

Zielsprachen und Sprachkontexte:

- Deutsch, Englisch;
- Kurmanji/Kurmancî, Sorani/Soranî, Badini/Behdînî, Gorani/Hawrami;
- Hebräisch, Arabisch, Persisch;
- Chinesisch, Japanisch, Koreanisch;
- Latein (klassisch/rekonstruiert bzw. liturgische Aussprache muss definiert und getestet werden);
- Französisch, Italienisch, Spanisch, Türkisch, Russisch und weitere.

Êzîdî-/Êzîdî-Kultur, Terminologie, Namen, Geschichte und Musiktraditionen erhalten eine eigene kuratierte Kultur-/Wissensschicht. Êzîdî ist nicht pauschal als einzelner universeller Sprachcode zu behandeln. Kurmanji, Sorani, Badini und Gorani/Hawrami bleiben konkrete getrennte Sprach-/Dialektprofile.

Jede Sprache wird separat bewertet für:
1. UI und Übersetzung;
2. Textverständnis und Wissensinhalte;
3. Speech-to-Text (Upload und Live getrennt);
4. Text-to-Speech;
5. persönliche Voice-Clone-Verfügbarkeit;
6. Songlyrics und Transliteration;
7. KI-Gesang und Aussprache;
8. Untertitel/Transkription;
9. Rechts-nach-links-Layout, Unicode, Schrift und Tastatur, wo erforderlich.

### 6.1 Recherchierte Adaptergrenzen

- Kurdish TTS & STT dokumentiert Kurmanji, Sorani und Badini sowie 23 weitere TTS-Sprachen und bis zu 100 Upload-STT-Sprachen. Live-STT ist in der aktuellen Dokumentation auf die drei kurdischen Dialekte begrenzt. Gorani/Hawrami und Latein sind in der aufgeführten TTS-Liste nicht belegt. API-Schlüssel müssen serverseitig bleiben: https://www.kurdishtts.com/docs/api
- Die Web Speech API ist browser-/geräteabhängig; `SpeechRecognition` ist laut MDN nicht Baseline und kann serverbasierte Erkennung verwenden: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
- ElevenLabs Professional Voice Clone verlangt die Verifizierung der eigenen Stimme und unterstützt laut aktueller Dokumentation keine Gesangs-Clones: https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/professional-voice-cloning

Kein Anbieter wird als verbunden dargestellt, solange Zugang, sichere Schlüsselhaltung, Laufzeit, Sprache, Fehlerfälle, Kosten-/Nutzungsbedingungen und tatsächliche Ausgabe nicht geprüft wurden.

## 7. HalDo 3D Anatomie – vollständiger menschlicher Körper

Die Anatomie-App bleibt eine eigenständige Fach-App. Sie verwendet die gemeinsame Identität für Begrüßung und optionalen Lernbegleiter, aber eine medizinisch nachvollziehbare separate Anatomiedatenbasis.

Gefordert sind:
- erwachsene männliche und weibliche Körperprofile;
- Hautoberfläche, Hautschichten, Unterhaut/Fett, Faszien, oberflächliche und tiefe Muskulatur;
- vollständiges Skelett mit Knochen, Gelenken, Knorpel, Bändern und Sehnen;
- innere Organe und Organsysteme, Gefäße, Nerven, Lymph-, Hormon- und Sinnesorgane;
- einzeln auswählbare, isolierbare, transparente und schaltbare Layer/Strukturen;
- Ansichten von außen/innen, Rotation, Zoom, Schnittebenen, Querschnitt und Suche;
- deutsche, lateinische und weitere fachlich geprüfte Bezeichnungen;
- separate altersgerechte Kinder-/Säuglings-/Neugeborenenmodelle erst nach echter Quelle und Prüfung.

Der erste Integrationsschritt ist ein detaillierter männlicher Ganzkörper-Datensatz. Der recherchierte Human-Atlas-Kandidat nennt 2.234 männliche BodyParts3D-Meshes und 3.432 FMA-Konzepte. Die weibliche Referenz hat bekannte Lücken und gemischte Herkunft einzelner Knochen-/Muskelgruppen. Diese müssen sichtbar getrennt gekennzeichnet werden. Quelle: https://github.com/slorksmo/Human-Atlas und https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html

Die aktuelle Haupt-Shell zeigt nur elf lokale Wirbelsäulen-/Halswirbelmodelle; Organ-Karten sind keine 3D-Organ-Meshes. Kein voller Körperstatus vor Manifest-, Quellen-, Lizenz-, Viewer-, Mobile- und Strukturabdeckungstest.

Die persönliche HalDo-Gesichtsschicht wird als eigene Avatar-Schicht auf den männlichen Lernkörper gesetzt. Sie verändert nicht die anatomische Mesh-Quelle und behauptet keinen individuellen Körperscan.

## 8. HalDo Musik Studio – von Textidee zum editierbaren Song

Der Nutzer-Workflow muss als klarer Generierungsassistent umgesetzt werden:

1. Text/Thema oder Songidee schreiben oder mit HalDo AI entwickeln.
2. Sprache/Dialekt und Aussprache festlegen.
3. Genre, Subgenre, kulturelle Einflüsse und Mischstil auswählen.
4. Stimmung, Energie, Tempo/BPM, Tonart, Takt und Dauer festlegen.
5. Instrumente, Band-/Ensemblebesetzung, elektronische/akustische Klänge und Arrangement wählen.
6. Instrumental, männliche/weibliche Leadstimme, Duett, Gruppe/Chor oder eigene Gesangsaufnahme festlegen.
7. Lyrics manuell schreiben, mit AI entwerfen, übersetzen oder strukturieren (Verse, Chorus, Bridge usw.).
8. Generierungsdienst erzeugt echte hörbare Song-/Audioausgabe mit Prompt-, Modell-, Sprach- und Projektmetadaten.
9. Nutzer kann Varianten vergleichen, Abschnitte neu generieren, Vocals/Instrumente trennen und die Ergebnisse in der DAW weiterbearbeiten.
10. Mehrspurprojekt, Einzelspuren/Stems, WAV und vollständiges Projekt inklusive Medien exportieren und wieder öffnen.

Die Stil-/Kultur-Bibliothek soll kurdische und Êzîdî-/mesopotamische Musiktraditionen, türkische, arabische, persische, hebräische, lateinische, europäische und asiatische Einflüsse sowie internationale Genres abdecken. Kulturelle Einflüsse sind fachlich respektvoll zu beschreiben, nicht als pauschale Imitation einer Gemeinschaft.

### 8.1 ACE-Step 1.5 als zu prüfender KI-Musikkandidat

Die offizielle Dokumentation beschreibt Text-Prompt, Lyrics, `vocal_language`, BPM, Tonart, Takt, Dauer (10–600 Sekunden) und Aufgaben wie `text2music`, `cover`, `repaint`, `extract`, `lego` und `complete`. Sie beschreibt mehr als 50 Lyrics-Sprachen; dies belegt nicht automatisch gute Aussprache in jedem gewünschten Dialekt. Quellen: https://github.com/ace-step/ACE-Step-1.5 und https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md

ACE-Step wird nicht direkt in die öffentliche GitHub-Pages-Shell eingebettet. Es benötigt einen separaten lokalen oder selbst gehosteten Inferenzdienst, echte Modell-/Checkpoint-Lizenzprüfung, Ressourcenmessung und Ausgabetests. Ein Modell-README mit MIT-Hinweis ist keine pauschale Rechtefreigabe jedes Checkpoints, jeder Trainingsquelle oder jedes generierten Ergebnisses.

### 8.2 DAW und Voice trennen

KI-Songgenerierung ist nicht die DAW. Die DAW braucht zusätzlich echte Audio-/MIDI-Spuren, Aufnahme, Monitoring, Instrumente, Samples, Mixer, Effekte, Automation, Undo/Redo, Time-Stretch, Slicing, Mixing, Mastering und Projekt-Recovery. Gesang ist nicht normale TTS: Vocal-Generierung, echte Gesangsaufnahme und persönliche Voice-Cloning-Freigabe sind eigene Funktionen und Tests.

## 9. App-spezifische Verbindung – Beispiele

| App-Familie | Gemeinsame Dienste und fachlicher Einsatz |
|---|---|
| Jarvis / Chat / Suche | Voice Hub, AI Core, App-Kontext, freigegebene Skills |
| Arztbuch | Welcome, Identity, Voice, quellengebundene AI-Erklärungen; Patientendaten nur mit eigener Autorisierung |
| 3D Anatomie | Welcome, Identity-Lernbegleiter, mehrsprachige Fachbegriffe; Anatomiedaten getrennt |
| Musikstudio | Identity-Performer, AI Song Provider, Singing/Vocal Pipeline, Voice Hub für Diktat |
| Videostudio | Identity-Darsteller, Voiceover, Untertitel, Szenen-/Medien-Assets |
| Router / K.I.T.T. / Kamera | Jarvis Skills + Capability-Gateway; nur tatsächlich gekoppelte Geräte und erteilte Rechte |
| Kalender / Aufgaben / Notizen | Voice-Diktat, AI-Zusammenfassung und Jarvis-Aktionen innerhalb der jeweiligen Datenrechte |
| Übersetzer / Wörterbuch / Lernen | gemeinsame Spracheinstellungen, AI Core und geprüfte Wissensquellen |
| AppStore / System Center | einheitliche Registry, Status, Abhängigkeiten, Tests und Update-Metadaten |

Nicht jede App erhält dieselbe Chatoberfläche. Jede verwendet nur die Dienste, die zu ihrem Zweck passen.

## 10. Konkrete Umsetzungsreihenfolge

### Phase A – Integrationsvertrag und Wahrheitsstatus
- bestehende IDs, Module, Registry und Launcher auf `main` inventarisieren;
- doppelte Welcome-, Voice-, Identity-, AI- und Jarvis-Implementierungen vermeiden;
- einen App-Vertrag und capability-/permission-basierte Statusfelder definieren;
- Start- und App-spezifische Welcome-Wege testen.

### Phase B – Willkommen und persönliche Identität
- persönliches Referenzmaterial sicher und nicht öffentlich verwalten;
- freigegebene Ableitungen für Golden Angel, Human, Android, Robot und Cyborg erstellen;
- alle Varianten im Welcome-/Identity-Dienst auswählbar machen;
- Avatarstatus an echte Audio-/Berechtigungsereignisse koppeln.

### Phase C – Anatomie als echte vertikale Produktstrecke
- Human-Atlas-Quelle auf festen Commit pinnen und alle Dateien/Attributionen lokal übernehmen;
- Schema, Chunks, Meshes, Bounds, FMA-Zuordnung, Kompression und Lizenz validieren;
- männliche Referenz zuerst im bestehenden HalDo-Viewer laden und Desktop/Mobil testen;
- weibliche Referenz mit expliziten Herkunfts-/Fehlstellen-Layern nachziehen;
- weitere Haut-/Gewebe-/Kinderprofile erst nach geeigneten verifizierten Quellen.

### Phase D – Musik als echte KI-Produktion
- Generierungsassistent für Text, Stil, Sprache, Instrumente, Stimmung und Vocals bauen;
- ACE-Step oder Alternative als isolierten Provider aufsetzen und Benchmark ausführen;
- echte Songausgabe, Lyrics, Aussprache, Gesang, Stem-Extraktion und Repaint testen;
- Ausgabe als importierbare DAW-Tracks und als vollständiges Projekt verfügbar machen.

### Phase E – gemeinsame Dienste in die A–Z-Apps integrieren
- Apps nach Nutzung und Abhängigkeit anbinden, nicht durch Copy/Paste;
- App-spezifische Skills mit stabilen IDs und Berechtigungsregeln registrieren;
- Sprache und Avatar in jeder App konsistent anzeigen;
- Video/Medien, Gesundheit, Produktivität und Gerätefunktionen einzeln end-to-end testen.

### Phase F – Sprach-/Qualitätsmatrix und Freigabe
- jede gewünschte Sprache/Fähigkeit separat testen;
- Offline, fehlender Provider, verweigerte Rechte, Zeitüberschreitung und Netzwerkabbruch prüfen;
- Datenlöschung/Widerruf, Export und Rechte testen;
- CI, echte Browserprüfung, Mobile- und Deploymentstatus belegen.

## 11. Verbindliche gemeinsame Abnahmekriterien

- genau ein kanonischer Dienst pro gemeinsamer Plattformfunktion;
- jede App startet aus der echten Registry und zeigt ihren korrekten Welcome-Namen;
- App-Daten bleiben getrennt; gemeinsame Identität und Voice-Einstellungen sind kontrolliert teilbar;
- Sprache und Providerstatus werden pro Funktion angezeigt;
- Mikrofon-/Kamerazugriff und Geräteaktionen verlangen tatsächliche Nutzerrechte;
- Jarvis führt nur registrierte Skills aus und zeigt echte Resultate;
- Avatarbewegungen behaupten keine nicht stattfindenden Gespräche/Aktionen;
- persönliche Rohbilder, Rohstimmen, Schlüssel und Embeddings bleiben privat;
- fehlende Anatomiestrukturen und ungetestete Sprachen bleiben sichtbar als offen;
- KI-Musik erzeugt hörbares Audio und importierbare Projektspuren;
- keine App wird durch Registry-Sichtbarkeit, Doku oder Design allein freigegeben;
- jeder Release nennt Commit, geänderte Dateien, Testbefehle, Browser-/CI-Ergebnis und Pages-Deployment.

## 12. Wahrheitsstatus am 04.12.2026

| Bereich | Aktueller Status |
|---|---|
| Kosmischer Welcome / goldene SVG-Flügel | vorhanden, begrenzter CI-Nachweis |
| Persönliche fotorealistische Engel-/Human-/Android-/Cyborg-Ableitungen in GitHub | offen; Rohreferenzen sind nicht als öffentliche Dateien übertragen |
| Vollständige 3D-Anatomie | nicht vorhanden; Kandidaten recherchiert, noch nicht integriert |
| Musik-Sequencer / Piano Roll / Audioimport / Export | teilweise funktionsfähig und getestet |
| KI-Musikgenerierung | Kandidat ACE-Step 1.5 recherchiert, nicht verbunden |
| Eigene mehrsprachige Stimme | nicht integriert/verifiziert |
| Gemeinsame Sprachmatrix | geplant und teilweise über Browser-/Providerkandidaten beschrieben |
| vollständige appübergreifende A–Z-Integration | Architekturziel; jede App braucht eigenen Nachweis |

**Verbindlicher Leitsatz:** Ein HalDo. Eine klare Architektur. Keine unnötigen Doppelungen. Echte Funktionen. Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

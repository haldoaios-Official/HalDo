# HalDo Clone Pro Max Professional – Voice-, Avatar- und persönliche AI-Masterplan

**Gewünschter Produktname:** HalDo Clone Pro Max Professional  
**Alternative Langbezeichnung:** HalDo Voice & Living Identity Studio Pro Max  
**Status:** Legacy-Seite vorhanden; sichere Mehrsprachen-, persönliche Voice-Clone- und lebendige Avatar-Abnahme offen. Noch keine bestätigte eigenständige App-Registry-Freigabe.

## 1. Verbindlicher Nutzerwunsch

Die eigene HalDo-Identität soll aus den persönlichen, freigegebenen Bildern und der eigenen Stimme als lebendige, mehrsprachige AI-/Jarvis-/Roboter-/Cyborg-Präsenz verwaltet werden. Die App soll:
- die eigenen Fotos als konsistente persönliche Identität verwenden;
- menschliche, goldene Engel-, Android-, Roboter- und Cyborg-Varianten bereitstellen;
- zuhören, Sprache verstehen, antworten, sich unterhalten und auf zulässige Anweisungen reagieren;
- mit HalDo AI/KI und Jarvis zusammenarbeiten, ohne nicht vorhandene Geräte-/OS-Rechte vorzutäuschen;
- die eigene Stimme nach ausdrücklicher Freigabe und Identitätsprüfung nutzen;
- Deutsch, Englisch, Kurmanji, Sorani, Badini, Gorani/Hawrami, Êzîdî-Kultur-/Terminologiekontext, Hebräisch, Chinesisch, Japanisch, Latein und weitere Sprachen berücksichtigen;
- Stimme, Sprache, Gesicht und Avatar-Einstellungen zentral verwalten und in passenden HalDo-Apps verwenden;
- dieselbe Identität im OS-Welcome und in App-Begrüßungen zeigen, ohne das unveränderte Original-Logo zu ersetzen.

**Leitsatz:** Ein persönliches Bild ist noch kein lebendiger Avatar. Eine vorhandene Voice-ID ist noch kein Nachweis der eigenen Stimme. Eine Chat-Antwort ist noch keine geprüfte Geräteaktion.

## 2. Exakter Legacy-Ist-Befund auf main

### 2.1 Vorhandene Datei und Status

- Datei: `haldo-clone.html`.
- `project-catalog.json` führt die Datei aktuell als `standalone-entry` unter „Eigenständige App-Einstiege“.
- Die Datei ist eine eigenständige HTML-Seite, aber nicht als eigene aktive Registry-/A–Z-App mit vollständigem Acceptance-Gate-Nachweis bestätigt.
- Der bestehende Seitentitel lautet „HalDo Clone V6.1 Pro“. Der Nutzerwunsch „HalDo Clone Pro Max Professional“ wird als Zielname geführt.
- Die Legacy-Seite darf nicht blind ein zweites Mal kopiert werden. Sie ist zuerst sicher zu prüfen und dann kontrolliert zu migrieren oder zu ersetzen.

### 2.2 Was der vorhandene Code tatsächlich macht

- Fotoauswahl mit lokalem Canvas-Rendering.
- Foto-/Avatar-Daten werden in IndexedDB abgelegt; das Legacy-State-Objekt speichert ebenfalls Foto-/Profilinformationen lokal. Das Speichermuster muss auf unnötige Duplikate und Größenlimits geprüft werden.
- Einfache 2D-Effekte wie Blinzeln, Atem-/Schwebegefühl, Kopfbewegung, Glow und Partikel.
- Eine vereinfachte Mundöffnung wird aus dem Lautstärkepegel der abgespielten Audiodatei abgeleitet. Das ist keine echte phonembasierte Lippen-Synchronisation und kein 3D-Gesichts-Rig.
- Chat-Aufrufe über einen direkt im Browser verwendeten externen LLM-Provider, wenn der Nutzer selbst einen Schlüssel einträgt.
- Spracherkennung ist im aktuellen Legacy-Code auf `de-DE` festgelegt und hängt von `SpeechRecognition`/`webkitSpeechRecognition` des Browsers ab.
- Die Browser-Sprachausgabe verwendet im Fallback deutsche Stimmen und `de-DE`.
- Eine feste Provider-Voice-ID und ein fester Worker-Endpunkt stehen im Code. Der Code beweist weder, dass diese Voice-ID Halils eigene verifizierte Stimme ist, noch dass alle Zielsprachen oder Dialekte damit funktionieren.
- Es gibt eine lokale Persona-/Schnellantwort-Verwaltung und einen älteren Cloud-Chatverlaufspfad.

### 2.3 Sicherheits- und Datenschutzbefund – vor jeder weiteren Nutzung beheben

Im Legacy-HTML wurden folgende technische Risikopunkte festgestellt:
1. Ein credential-artiger Cloud-Masterwert ist direkt im öffentlichen Frontend-Code hinterlegt und wird für den Cloud-Speicherzugriff verwendet. Der konkrete Wert wird hier absichtlich nicht wiederholt.
2. Chatverlauf wird an einen externen Cloud-Bin-Dienst übertragen. Eine ausreichend nachgewiesene Nutzer-Authentifizierung, Verschlüsselung, Mandantentrennung, Audit-/Widerrufsverwaltung und Consent-Oberfläche fehlen.
3. Der vom Nutzer eingetragene Speech-Provider-Schlüssel wird lokal gespeichert und bei der Worker-Anfrage als URL-Query-Parameter übertragen. Schlüssel in URLs können in Logs/Diagnosepfaden auftauchen.
4. Ein LLM-API-Schlüssel wird im Browser gespeichert und direkt aus dem Browser an den Anbieter gesendet.
5. Die externe Worker-/Cloud-Verbindung ist kein Nachweis einer kontrollierten HalDo-Backend-Architektur oder einer dauerhaft erreichbaren/autorisierten Verbindung.

**Sofortige Sicherheitsregel:** Die Legacy-Cloud- und Provider-Key-Pfade dürfen nicht als produktionssicher freigegeben werden. Öffentlich hinterlegte Schlüssel/Token müssen beim jeweiligen Anbieter geprüft und gegebenenfalls widerrufen/rotiert werden. Die Migration ersetzt sie durch einen authentifizierten, serverseitig kontrollierten Provider-Connector oder eine ausdrücklich lokal betriebene Engine. Private Stimme, Fotos, Transkripte und API-Schlüssel dürfen nicht in öffentliche Dateien oder ungeschützten Browser-Speicher gelangen.

## 3. Gemeinsame HalDo-Rollen – eine Identität, klare technische Zuständigkeit

| Bestandteil | Rolle | Grenze |
|---|---|---|
| HalDo AI/KI | Sprach-/Textverständnis, Erklärung, Planung und passende Generierung | Providerstatus, Quellen, Modell und Fehler müssen sichtbar sein |
| HalDo Jarvis AI Pro Max | Befehlszentrale, Skill-Router, Kontext und Berechtigungsprüfung | führt nur registrierte Skills aus; Außenwirkung mit passender Bestätigung |
| HalDo Voice Hub / AI Voice Core | gemeinsamer STT-/TTS-Transport und Stimmeinstellungen | keine pro-App-Duplikate; keine heimliche Daueraufnahme |
| HalDo Living Identity / Cyborg | Gesicht, Animation, Mimik, Körperhaltung und Präsenz | Avatarzustand verleiht keine Geräte-/Systemrechte |
| HalDo Clone Pro Max | Verwaltung der persönlichen Bild-/Stimmprofile, Trainings-/Providerstatus, Tests und Freigaben | kein zweiter allgemeiner Jarvis und kein Ersatz für den Voice Hub |
| HalDo Device Hub | freigegebener Kontext für Router, K.I.T.T., Kamera und andere Geräte | Registrierung ist kein Pairing und keine Live-Verbindung |
| Fach-Apps | behalten ihre eigenen Daten und Aufgaben | verwenden gemeinsame Stimme/Identität nur über dokumentierte Adapter |

### Zielzustände der lebendigen Präsenz

`idle`, `listening`, `transcribing`, `thinking`, `speaking`, `responding`, `acting`, `waiting-for-confirmation`, `paused`, `disconnected`, `permission-required` und `error`.

Jeder Zustand entsteht aus einem realen Laufzeitereignis. Ein animierter Mund darf nicht „spricht“ anzeigen, wenn keine Audioausgabe läuft. Eine Kamera-/Mikrofonanzeige muss echte Berechtigungs-/Streamingzustände widerspiegeln.

## 4. Eigene Bilder und persönliche Avatar-Familie

### 4.1 Gespeicherte persönliche Referenzansichten

Vier persönliche Referenzansichten sind als gespeicherte Bildreferenzen dokumentiert:
1. Frontalportrait mit dunklem gemustertem Pullover.
2. Seitenprofil mit hellem Hoodie.
3. Frontal-Selfie mit hellem gestreiftem Hoodie.
4. Dreiviertelprofil mit dunklem gemustertem Pullover.

Die Referenzen sollen gemeinsam für eine stabile Gesichtsidentität verwendet werden. Die Referenzspeicherung im Chat ist nicht gleichbedeutend mit einer öffentlichen GitHub-Datei. Rohbilder werden nicht automatisch in ein öffentliches Repository kopiert.

### 4.2 Gewünschte Avatar-Familien

- HalDo Originalportrait (unverändert, geschützt).
- Fotorealistische menschliche Porträt-/Ganzkörpervariante.
- Golden Angel / Welcome Guardian mit großen goldenen Flügeln, goldener Sonne, Halo, Sternen und Milchstraße.
- Android-/Roboter-Variante.
- Cyborg-Variante.
- Moderner sprechender 2D-/2.5D-Avatar.
- Rigged 3D-Human mit Gesicht, Augen, Lidern, Mund/Jaw, Hals, Kopf, Schultern, Armen und Körperhaltung.
- Musikstudio-Performer: Produzent, Sänger, Instrumentalist und Bühnenfigur.
- Videostudio-Performer: Moderator, Darsteller und Sprecher.
- Lernbegleiter für Arztbuch/Anatomie.
- Funktionsbezogene Varianten für Router, K.I.T.T., Kamera und weitere Apps.

`logo.png` bleibt unverändert und separat. Bearbeitete Porträts/3D-Ableitungen liegen unter eigenen Avatar-Pfaden mit Version, Quelle, Freigabe und Einsatzort. Private Rohbilder und biometrische Referenzen gehören nicht in öffentliche Frontendpfade ohne bewusste öffentliche Freigabe.

### 4.3 Verbindung zur 3D-Anatomie

Der Wunsch nach einem persönlichen männlichen HalDo-3D-Lernkörper wird so umgesetzt:
- medizinisch geprüftes männliches Körpermodell mit eigener Daten-/Lizenzkette;
- persönliche Gesichtszüge/Frisur/Bart als separate optische Avatar-Schicht;
- Gesicht/Avatar kann sichtbar auf den menschlichen Lernbegleiter gesetzt werden;
- anatomische Knochen, Muskeln und Organe dürfen nicht aus einem Porträtfoto abgeleitet oder als individueller medizinischer Körperscan ausgegeben werden;
- Anatomie-Viewer und persönlicher Avatar bleiben getrennte Daten-/Rig-Schichten.

## 5. Eigene Stimme, Voice Clone und Gesang – getrennte Anforderungen

### 5.1 Persönlicher Voice Clone

- Stimme nur aus eigenen, ausdrücklich bereitgestellten und freigegebenen Audioaufnahmen erstellen.
- Anbieteridentitätsprüfung und Zustimmung vor dem Training berücksichtigen.
- Audioaufnahme mit Pegelkontrolle, Rausch-/Clipping-Prüfung, Sprechproben, Dialekt-/Sprachprofilen und Qualitätsbericht.
- Nutzer kann Aufnahme-/Trainingsdaten, Voice-IDs, Providerfreigaben und gespeicherte Profile jederzeit einsehen, exportieren soweit möglich und löschen/widerrufen.
- Private Audiodateien, Voice-Embeddings, Klonmodelle und API-Schlüssel niemals in GitHub, LocalStorage, offenen URLs oder Browserlogs speichern.
- Stimmen anderer Personen nicht ohne Rechte verwenden; die App darf keine fremde Identität vortäuschen.
- Provider-Voice-ID muss einer verifizierten eigenen Stimme oder einem vom Nutzer autorisierten privaten Profil zugeordnet sein. Eine beliebige feste ID ist kein Identitätsnachweis.

### 5.2 Normale Sprache ist nicht Gesang

Die Sprachstimme für Jarvis/Welcome ist ein TTS-/Voice-Clone-Profil. Gesungene Vocals benötigen ein eigenes Singing-/Music-Generation-Modell und einen eigenen Zustimmung-/Rechte-/Qualitätstest. Eine normale TTS-Voice-ID darf nicht automatisch als singende Stimme angeboten werden.

### 5.3 Anbieterrecherche vom 04.12.2026

**Kurdish TTS & STT API**:
- Dokumentiert TTS für Sorani, Kurmanji und Badini sowie 23 weitere Sprachen, unter anderem Deutsch, Englisch, Hebräisch, Chinesisch, Japanisch, Türkisch, Französisch, Italienisch und Russisch.
- Dokumentiert STT für die drei genannten kurdischen Dialekte und eine mehrsprachige Upload-Transkription für 100 Sprachen.
- Live-Streaming-STT ist in der aktuellen Anbieterdokumentation für Sorani, Kurmanji und Badini beschrieben; die übrigen Sprachen sind Upload-STT.
- Gorani/Hawrami und Latein sind in dieser veröffentlichten TTS-Liste nicht aufgeführt. Das gilt als **nicht nachgewiesen**, bis ein anderer Anbieter/ein lokales Modell und echte Hör-/Transkriptionstests bestanden sind.
- Provider-Schlüssel sind serverseitig zu halten.

**ElevenLabs**:
- Dokumentiert professionelle Voice-Clones nur für die eigene Stimme mit Verifizierungsprozess.
- Die aktuelle Professional-Voice-Clone-Erstellung schließt Sorani-Kurdisch ausdrücklich aus. Ihre Modell-/TTS-Unterstützung ist je Produktmodell unterschiedlich.
- Die Dokumentation sagt, dass Professional Voice Clones derzeit keine Gesangsfunktion bereitstellen; Musikgesang braucht daher einen anderen Workflow.
- Ein Klon bleibt im Anbieterkonto und ist kein frei herunterladbares Modell.
- Die Legacy-Voice-ID in `haldo-clone.html` ist nicht automatisch ein nachgewiesener persönlicher Voice Clone.

**Browser-Web-Speech**:
- `speechSynthesis.getVoices()` zeigt nur Stimmen, die der aktuelle Browser/das Gerät bereitstellt.
- `SpeechRecognition` ist nicht in allen gängigen Browsern verfügbar und kann serverbasierte Erkennung verwenden. Offline-/Datenschutzverhalten muss explizit geprüft werden.
- Der Web Speech API-Fallback ist deshalb keine Garantie für alle Sprachen oder Dialekte.

## 6. Verbindliche Sprach- und Aufgabematrix

Die Unterstützung wird nicht nur mit einer einzelnen Liste „Sprachen unterstützt“ bewertet. Für jede Sprache sind eigene Ergebnisse zu führen:

| Sprache / Dialekt | UI | STT | TTS | Voice Clone | Lyrics / KI-Gesang |
|---|---|---|---|---|---|
| Deutsch | einzeln testen | einzeln testen | einzeln testen | Provider-/Stimmtest | Lyrics-/Aussprache-/Gesangstest |
| Englisch | einzeln testen | einzeln testen | einzeln testen | Provider-/Stimmtest | Lyrics-/Aussprache-/Gesangstest |
| Kurmanji/Kurmancî | Unicode/UI | getrennt testen | Providerkandidat | separate Clone-Prüfung | separate Aussprache-/Gesangsmatrix |
| Sorani/Soranî | RTL/Unicode | getrennt testen | Providerkandidat | bei ElevenLabs PVC derzeit nicht verfügbar | separate Aussprache-/Gesangsmatrix |
| Badini/Behdînî | arabische Schrift/RTL | getrennt testen | Providerkandidat | separate Clone-Prüfung | separate Aussprache-/Gesangsmatrix |
| Gorani/Hawrami | eigenes Unicode-/Schriftprofil prüfen | offen | offen | offen | offen |
| Êzîdî-Kontext | Kultur-/Begriffswissen separat | je konkrete Sprache | je konkrete Sprache | kein eigener pauschaler Sprachcode | Terminologie/Kulturkontext fachlich prüfen |
| Hebräisch | RTL/Unicode | testen | Providerkandidat | Provider-/Stimmtest | separat testen |
| Arabisch/Persisch | RTL/Unicode | testen | Providerkandidat | Provider-/Stimmtest | separat testen |
| Chinesisch | vereinfachte/traditionelle Schrift getrennt beachten | testen | Providerkandidat | Provider-/Stimmtest | separat testen |
| Japanisch | Kana/Kanji/Unicode | testen | Providerkandidat | Provider-/Stimmtest | separat testen |
| Latein | klassische Aussprachevariante definieren | offen | bei geprüften Modellen testen | offen | Metrik/Aussprache und Gesang separat prüfen |
| Französisch/Italienisch/Spanisch/Türkisch/Russisch/Koreanisch und weitere | je Sprache | je Sprache | je Sprache | je Provider | je Stil und Sprache |

„Êzîdî“ ist als kultureller, religiöser und terminologischer Kontext zu pflegen und nicht automatisch als ein eigener universeller Sprachcode zu behandeln. Kurmanji, Sorani, Badini und Gorani/Hawrami bleiben konkrete getrennte Profile.

## 7. App-übergreifende Nutzung im gesamten HalDo OS

- Welcome: persönliche HalDo-Identität und goldene Engelgestaltung, mit App-spezifischer Begrüßung und aktiver UI-Sprache.
- Jarvis: nimmt Text-/Sprachbefehle an, antwortet in der gewählten Sprache, öffnet Apps, liest Status und fragt bei Aktionen mit Außenwirkung nach Bestätigung.
- Cyborg/Living Identity: zeigt echte Zustände des Voice-/AI-Flows; Lippensynchronisation aus echter Audio-/Phonemquelle.
- Musikstudio: dieselbe persönliche Bildidentität als Produzent/Sänger; persönliche TTS-Stimme ist nicht automatisch Singstimme.
- Videostudio: freigegebene Darstelleridentität mit echter Audio-/Timecode-Synchronisation.
- 3D-Anatomie/Arztbuch: persönlicher männlicher Lernbegleiter; Patientendaten bleiben getrennt von Avatar- und Voice-Trainingsdaten.
- Router/K.I.T.T./Kamera: Stimme und Avatar als Bedienoberfläche; keine Rechteübernahme aus dem Voice- oder Avatar-Modul.
- Alle anderen A–Z-Apps: gemeinsame Dienste werden über versionierte Adapter eingebunden, nicht durch Kopieren einer separaten Clone-Engine in jede App.

## 8. Umsetzungsetappen

1. **Legacy-Sicherheit:** eingebettete Cloud-Zugangsdaten/Provider-Key-Flows prüfen, betroffene Schlüssel widerrufen/rotieren lassen und externe Sync-Aufrufe bis zu einem sicheren Backend blockieren oder ersetzen.
2. **Bestands-/Duplikatprüfung:** `haldo-clone.html`, `ai-voice-core`, Voice Hub, `voice-kurdisch.js`, `H.LivingIdentity`, Jarvis und bestehende Sprach-/Avatarfunktionen auf aktive Aufrufpfade prüfen.
3. **Produkt-/App-Integration:** vorhandene Legacy-Seite kontrolliert migrieren; eine stabile ID und eine echte Registry-/A–Z-/Launcher-Einbindung erst nach Architekturtest festlegen. Pro App nur einen gemeinsamen Voice-/Avatar-Service.
4. **Persönliche Bildfamilie:** gespeicherte persönliche Referenzansichten verwenden; unveränderte Originale und separate Ableitungen; goldenen Engel-/Human-/Android-/Cyborg-/Performer-Look erstellen und Gesichtskonsistenz prüfen.
5. **Voice Core:** Provider-neutraler Adapter mit sicheren Zugangsdaten, TTS/STT, Sprachmatrix, Offline-Status, Kosten-/Providerhinweisen und Fehler-/Widerrufsmanagement.
6. **Persönliche Stimme:** eigene Sprechproben, Verifizierungs-/Consent-Prozess, Trainings-/Qualitätsbericht und sichere Providerverknüpfung.
7. **Living Avatar:** zuerst robuste 2D-/2.5D-Version, dann echtes 3D-Rig mit Gesichts-/Kopf-/Augen-/Mimik-/Gestensteuerung und phonembasierter Lip-Sync.
8. **Musik-/Gesangsintegration:** eigene KI-Singing-/Vocal-Engine und getrennte Spuren im Musikstudio; nicht den TTS-Provider für Gesang zweckentfremden.
9. **A–Z-Integration:** nur passende Apps an gemeinsamen Dienst anschließen; fachliche Daten und Berechtigungen bleiben app-eigen.
10. **Freigabe:** jede Stufe mit Browser-/Native-/Audio-/Sprachtests und Datenschutz-/Sicherheitsprüfung nachweisen.

## 9. Verbindliche Abnahmekriterien

- Die App ist genau einmal im Haupt-Launcher/Registry vorhanden; vorhandene Legacy-Datei wird nicht als zweite aktive Implementierung parallel betrieben.
- Eigene Referenzbilder bleiben konsistent und Originale unverändert; jede Variante hat eine nachvollziehbare Asset-Herkunft.
- Der Avatar kann den echten Laufzeitstatus `idle/listening/thinking/speaking/acting/error` anzeigen; künstliche Animation allein besteht den Test nicht.
- STT/TTS wird für jede Zielsprache mit positiven und negativen Fällen geprüft; Dialekt und Schriftsystem bleiben getrennt.
- Voice Clone ist nur als eigene/verifizierte Stimme freigegeben; Aufnahme-, Trainings-, Speicher- und Widerrufswege sind dokumentiert.
- Keine API-Schlüssel oder privaten Stimmen-/Bilddaten in öffentlichem GitHub, URLs oder LocalStorage.
- Chat-/Transkript-Sync nur mit expliziter Einwilligung, Authentifizierung, TLS, Datenminimierung, Mandantentrennung, Export und Löschen.
- Ein echter App-Start aus dem OS, ein vollständiger Sprachdialog, ein Unterbrechungs-/Stop-Fall, ein Offline-/Provider-Ausfall und ein Berechtigungsabbruch sind getestet.
- Lippensynchronisation verwendet echte Audio-/Phonemzeitpunkte; ein zufällig bewegter Mund gilt nicht als bestanden.
- Gemeinsame App-Verbindungen sind anhand echter Laufzeitadapter nachgewiesen; keine bloße Script-Präsenz.
- Desktop, Mobil, Tastatur/Touch, `prefers-reduced-motion`, Speichern/Wiederöffnen und Ressourcen-Cleanup geprüft.

## 10. Offene Statuspunkte

- Legacy-Datei vorhanden, aber nicht als vollständige integrierte App abgenommen.
- Persönliche Referenzbilder sind gespeichert, aber die vier Originaldateien sind nicht als vier geprüfte JPEG-Binärdateien im öffentlichen Avatar-Ordner bestätigt.
- Eine fest eingetragene Legacy-Voice-ID ist nicht als persönliche Eigentümerstimme verifiziert.
- Mehrsprachiger STT/TTS-/Voice-Clone-Provider ist nicht produktiv mit HalDo verbunden.
- Gorani/Hawrami und Latein bleiben bei den aktuell recherchierten Voice-Providern offen.
- 3D-Avatar-Rigging, echter phonembasierter Lip-Sync, Eye-/Head-/Hand-Steuerung und kontrollierte A–Z-Aktionen bleiben offen.
- Sichere, appübergreifende Voice-/Avatar-Verbindung und Provider-Backend bleiben offen.

## 11. Technische Recherchequellen (04.12.2026)

- Kurdish TTS/STT API – unterstützte Dialekte/Sprachen, Streaminggrenzen und Server-Key-Regel: https://www.kurdishtts.com/docs/api
- ElevenLabs Professional Voice Clone – eigene Stimme/Verifizierung, Sprachgrenzen und keine Gesangsfunktion: https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/professional-voice-cloning
- ElevenLabs Voice Cloning – Sprachunterstützung und eigene Stimme: https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning
- ElevenLabs TTS – aktuelle Modell-Sprachenlisten: https://elevenlabs.io/docs/overview/capabilities/text-to-speech
- MDN Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- MDN SpeechRecognition – eingeschränkte Browserverfügbarkeit und mögliche serverbasierte Erkennung: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
- MDN SpeechSynthesis.getVoices(): https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices
- ACE-Step 1.5 Modellkarte: https://huggingface.co/ACE-Music/Ace-Step1.5

**Endstatus:** Dies ist die verbindliche Ziel- und Migrationsspezifikation. Der Legacy-Code wird nicht als fertige Clone-/Voice-/Living-AI-App beworben. Die Integration beginnt erst nach Sicherheitsbereinigung und echter End-to-End-Abnahme.


---

## 12. Verbindliche Ergänzung aus dem Nutzerauftrag vom 04.12.2026

Diese Ergänzung präzisiert den gewünschten Endzustand. Sie ist eine Produktanforderung, kein Fertigstellungsnachweis.

### 12.1 Persönliche Identität in allen Darstellungsformen

Die vier gespeicherten persönlichen Referenzansichten dienen gemeinsam als Referenz für eine konsistente Identität. Gewünscht sind eigenständige, klar unterscheidbare Darstellungen:
- fotorealistischer menschlicher HalDo-Avatar;
- goldener Engel/Welcome-Guardian mit großen goldenen Flügeln;
- Android und Roboter;
- Cyborg;
- HalDo AI/KI- und Jarvis-Präsenz;
- sprechender 2D-/2.5D-Avatar und später geriggter 3D-Avatar.

Gesicht, Frisur und Bart sollen über die Varianten hinweg erkennbar konsistent bleiben. Keine fremde Person und kein generisches Ersatzgesicht verwenden. Das Originalbild `logo.png` bleibt unverändert. Persönliche Referenzbilder bleiben privat, solange keine ausdrückliche Freigabe zur Veröffentlichung im Repository vorliegt.

### 12.2 Verhalten: lebendig, verständig und handlungsfähig

Der Avatar soll – soweit die jeweilige technische Schnittstelle tatsächlich verfügbar und freigegeben ist:
- Mikrofon-Eingabe nach sichtbarer Nutzerfreigabe entgegennehmen;
- Sprache erkennen und den erkannten Text anzeigen;
- den Gesprächskontext verstehen und natürlich antworten;
- Dialoge führen, Fragen beantworten und Inhalte vorlesen;
- bei Bedarf zwischen Text, Sprache und unterstützten Sprachen wechseln;
- Mimik, Blickrichtung, Kopf-/Körperbewegung und Mundbewegung passend zum tatsächlichen Zustand darstellen;
- App-Kontext erkennen und über den gemeinsamen Jarvis-/Skill-Router passende, registrierte Funktionen ansprechen;
- Aktionen mit Außenwirkung nur nach erforderlicher Berechtigungsprüfung und Bestätigung ausführen.

Nicht verfügbare Fähigkeiten (z. B. freie Computersteuerung, Smart-Home, Routerzugriff, Kamera, Telefonie oder externe Konten) müssen als nicht verbunden bzw. nicht freigegeben angezeigt werden. Keine Simulation als echte Aktion ausgeben. Ein animierter Mund darf nur während realer Audioausgabe als sprechend gelten; Lippen-Synchronisation ist getrennt von einfacher Lautstärkeanimation zu testen.

### 12.3 Sprache und persönliche Stimme

Die App soll eine eigene Sprach-/Stimmenverwaltung besitzen und den gemeinsamen HalDo Voice Hub verwenden:
- Deutsch und Englisch;
- Kurmanji/Kurmancî, Sorani/Soranî, Badini/Behdînî und Gorani/Hawrami;
- Hebräisch, Arabisch, Persisch, Chinesisch, Japanisch, Koreanisch;
- Französisch, Italienisch, Spanisch, Türkisch, Russisch, Latein;
- weitere Sprachen, sobald UI, STT und TTS jeweils einzeln nachgewiesen sind.

Für jede Sprache sind UI, STT, TTS, persönliche Voice-Clone-Verfügbarkeit und Qualität getrennt zu kennzeichnen. Nicht unterstützte Dialekte dürfen nicht als unterstützt behauptet werden. Êzîdî-Kultur-/Wissenskontext ist gesondert zu behandeln und nicht pauschal als Sprachcode zu deklarieren.

Der persönliche Voice Clone darf ausschließlich mit eigenen, ausdrücklich freigegebenen und – falls vom Anbieter verlangt – verifizierten Sprachaufnahmen erstellt werden. Aufnahme, Training, Nutzung, Widerruf und Löschung benötigen verständliche Kontrollen. Gesang bleibt ein eigener Musik-Workflow und darf nicht mit normaler TTS gleichgesetzt werden.

### 12.4 Willkommen auf OS- und App-Ebene

- Der OS-Willkommensbildschirm zeigt die HalDo-Identität und die freigegebene persönliche Bildvariante im kosmischen Gold-/Sonnen-/Milchstraßenmotiv.
- Jede eigenständige App erhält einen passenden, individuellen Begrüßungstext und – wo sinnvoll – eine eigene Variante derselben persönlichen Identität.
- Der Nutzer kann die Begrüßung überspringen bzw. direkt öffnen; sie darf den eigentlichen App-Start nicht blockieren.
- Das Original `logo.png` bleibt als Markenbild erhalten und wird nicht durch ein generiertes Porträt ersetzt.
- Reduzierte Bewegung, mobile Darstellung, Lade-Fallbacks und barrierearme Bedienung sind Pflicht.

### 12.5 Technische Abnahmekriterien

Die App gilt erst als fertig, wenn mindestens folgende Prüfungen bestanden sind:
1. Referenzbilder werden korrekt und datenschutzgerecht verwaltet; Original und Ableitungen sind getrennt.
2. Jede Avatar-Variante ist separat auswählbar und behält die konsistente persönliche Identität.
3. Mikrofonberechtigung, Start/Stopp, Abbruch, fehlendes Mikrofon und verweigerte Berechtigung funktionieren und werden sichtbar angezeigt.
4. STT- und TTS-Sprachtests werden für jede beworbene Sprache separat dokumentiert.
5. Gespräch, Unterbrechung, erneute Antwort, Fehler und Verbindungsabbruch werden geprüft.
6. Mund-/Gesichtssynchronisation wird gegen echte Audioausgabe getestet; reine CSS-/Canvas-Bewegung zählt nicht als echte Lippen-Synchronisation.
7. Jede Aktion läuft über den gemeinsamen Berechtigungs-/Skill-Router; nicht verbundene Geräte bleiben gesperrt.
8. Welcome startet die korrekte App, lässt sich überspringen und erzeugt keine doppelten Splash-/Welcome-Ebenen.
9. Datenexport, Widerruf und Löschung sowie sichere Speicherung werden geprüft.
10. Registry, AppStore, Launcher, Haupt-Shell und mobile Ansichten werden gemeinsam getestet.

**Freigaberegel:** Bis diese Nachweise vorliegen, bleibt HalDo Clone Pro Max Professional als geplant/in Entwicklung gekennzeichnet. Keine leeren Platzhalter, keine vorgetäuschten Geräteaktionen und keine Freigabe allein aufgrund einer schönen Animation.


## 12.1 Sicherheitskorrektur – Kandidat auf aktuellem main (09.12.2026)

Ein neuer, vom aktuellen `main` abgezweigter Sicherheitskandidat deaktiviert die alte JSONBin-Cloud-Synchronisierung vollständig. Der öffentliche Frontend-Code enthält in diesem Kandidaten weder den Cloud-Masterwert noch JSONBin-Endpunkte oder die alten Pull-/Push-Aufrufe. Der alte lokale Remote-Bin-Verweis wird beim Start entfernt; Chat-/Einstellungsdaten und Avatarfotos bleiben lokal erhalten.

Provider-Schlüssel werden aus bereits gespeicherten Legacy-Einstellungen entfernt, beim Laden nicht wiederhergestellt und nur im Arbeitsspeicher der laufenden Sitzung gehalten. Die lokale Einstellungsserialisierung schließt diese Schlüssel aus. Die Foto-Canvas-Geometrie wird konsistent aus den intrinsischen Bildmaßen des Originalbildes abgeleitet.

Die zugehörigen Prüfungen sind:
- `scripts/test-clone-cloud-safety.mjs`: statischer Sicherheits- und Inline-Syntaxvertrag.
- `scripts/test-clone-cloud-safety-browser.mjs`: Chromium-Prüfung von Legacy-Datenbereinigung, lokalem Chat, fehlenden Cloud-Aufrufen, nicht persistierten Provider-Schlüsseln und Hoch-/Querformat.

**Wichtige Grenze:** Der früher öffentlich veröffentlichte Cloud-Zugangswert bleibt in der Git-Historie vorhanden. Er muss beim Anbieter widerrufen/rotiert werden; dieser Code-Patch kann das nicht erledigen. Direkte Groq-Aufrufe und der alte ElevenLabs-Worker-Key-Vertrag sind weiterhin keine produktionssichere Backend-Anbindung. Die Clone-Seite bleibt eine Legacy-/Standalone-Oberfläche und erhält durch diese Korrektur keine vollständige App-Freigabe.


## 12.2 Sicherheitskorrektur der Legacy-Seite – 17.12.2026

Der Legacy-Einstieg wurde weiter fail-closed gesetzt, ohne seine lokale Foto-/Canvas-Oberfläche und seine lokalen Chatnotizen zu entfernen:

- Die direkten Browser-Aufrufe an Groq, der alte ElevenLabs-Worker-Aufruf mit API-Key im URL-Query-String und der Worker-Testknopf sind entfernt.
- Die Eingabefelder für Groq-/ElevenLabs-Schlüssel und die fest codierte Voice-ID/Worker-Adresse sind entfernt. Alte gespeicherte `groqKey`-/`elKey`-Felder werden beim Start ignoriert und aus dem lokalen Legacy-State ausgesondert.
- Der Chat ist nun ausdrücklich ein lokales Notizfeld. Er speichert die Nutzernachricht, gibt aber keine KI-Antwort vor und sendet nichts an einen KI-Anbieter.
- Die Sprachausgabe bleibt als klar gekennzeichnete Browser-/Gerätestimme erhalten. Sie ist kein persönlicher Voice-Clone und verwendet keine feste externe Voice-ID.
- Die Spracheingabe bleibt nur nach bewusstem Klick über die Browser-SpeechRecognition verfügbar und ist in diesem Legacy-Bildschirm auf Deutsch gesetzt. Je nach Browser kann die Erkennung außerhalb des Geräts verarbeitet werden.
- Stimmenprofile sind nur lokale Merkeinträge; sie aktivieren keine Providerstimme. Importierte Profilnamen und Schnellantworten werden als Text gerendert, nicht als HTML.
- Der Mund wird nur bewegt, wenn ein realer Audiopegel vorhanden ist. Bei Browser-TTS ohne Audio-Rückkanal wird keine zufällige Sprechbewegung vorgetäuscht.

**Weiterhin offen:** Chatverlauf, Persona-Notizen und Einstellungen liegen in diesem Legacy-Einstieg unverschlüsselt in localStorage; das Avatarfoto liegt lokal in IndexedDB. Die UI weist darauf hin, keine vertraulichen Inhalte einzutragen. Es gibt weiterhin keinen produktiven HalDo-KI-Server, keinen persönlichen Voice-Clone und keine echte 3D-/phonembasierte Avatarfreigabe. Die Datei bleibt ein Standalone-Legacy-Einstieg, keine abgenommene Registry-App.

**Historische Zugangsdaten:** Dieser Code entfernt die alten Laufzeitpfade, widerruft aber keine früher verwendeten Anbieter- oder Cloud-Schlüssel und entfernt keine Werte aus der Git-Historie. Solche Schlüssel müssen beim jeweiligen Anbieter separat widerrufen/rotiert werden, falls sie jemals produktiv verwendet oder öffentlich sichtbar waren.

Die aktualisierten Prüfungen bleiben `scripts/test-clone-cloud-safety.mjs` und `scripts/test-clone-cloud-safety-browser.mjs`. Sie decken lokale Foto-/Chatpersistenz, automatische Bereinigung alter Provider-Schlüsselfelder, fehlende externe Provider-Aufrufe und sichere Textausgabe importierter Profil-/Schnellantwortdaten ab.

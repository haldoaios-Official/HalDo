# HalDo Chat Pro und Emoji Pro Max

**Stand:** 17.12.2026  
**Status:** Implementierung in separaten Feature-Branches; kein Merge nach \`main\` und keine bestätigte Live-Veröffentlichung.

## HalDo Chat Pro

Die vorhandene Chat-Pro-App bleibt die einzige kanonische Messenger-Implementierung. Der Arbeitsbereich enthält:
- linke Unterhaltungsnavigation für private Chats, Gruppen und Kanäle;
- zentrale Nachrichtenansicht mit Antworten, Reaktionen und lokalem Verlauf;

**Speichergrenze:** Neue Chat-Daten werden im v2-Tresor mit PBKDF2/AES-GCM lokal verschlüsselt abgelegt. Vorhandene v1-Klartextdaten bleiben bis zur ausdrücklich bestätigten Migration im alten Format. Auch nach erfolgreicher lokaler Verschlüsselung ist Chat Pro noch nicht für vertrauliche Gesundheits-, Rechts-, Finanz- oder Zugangsdaten freigegeben: Ende-zu-Ende-Verschlüsselung, Konten-/Geräteverwaltung und ein geprüfter Wiederherstellungsweg fehlen.
- rechte Datenschutz-/Statusleiste mit ausdrücklicher KI-Freigabe;
- separate HalDo-Fenster für einzelne Unterhaltungen;
- Dateiübertragung ist vorerst sichtbar deaktiviert; der frühere Platzhalter konnte nur Dateinamen speichern und hat keine Binärdaten übertragen. Erst ein getesteter lokaler Anhangspeicher plus authentifizierter Upload/Download darf diese Schaltfläche aktivieren.
- Text-Export/Teilen und Übergabe von Emoji-Szenen.

Ohne \`window.HalDoServices.chat\` bleiben Nachrichten im lokalen Browser-Speicher. Ein lokaler Eintrag ist keine Zustellung an eine andere Person. Ein Serveradapter muss Nachrichten authentifizieren und empfangen, Zustellung/Fehler rückmelden und Live-Nachrichten über \`subscribe(conversationId, onMessage)\` liefern. Erst nach echter Backend- und Mehrkonto-Prüfung darf Chat als geräteübergreifend oder live bezeichnet werden.

Adaptervertrag:
- `send({ conversationId, message })` → Promise mit einem Objekt, dessen Feld `accepted` exakt den booleschen Wert `true` oder `false` enthält. Nur ein nicht-array Objekt mit `accepted === true` bestätigt die Annahme durch den Dienst. `false`, fehlende/falsch typisierte Felder, Array-/Null-Antworten oder ein verworfenes Promise gelten als fehlgeschlagen; der Client stellt die Nachricht dann nicht als angenommen dar.
- `message.id` ist die clientseitige Idempotenzkennung. Ein produktiver Server muss dieselbe ID innerhalb der Unterhaltung deduplizieren, damit ein erneuter Versuch nach einer unklaren Netzwerkantwort keine zweite Nachricht erzeugt. Conversation-Mitgliedschaft und Absenderberechtigung müssen serverseitig geprüft werden.
- „Angenommen“ bedeutet nur, dass der Dienst die Nachricht akzeptiert hat; es ist keine Bestätigung, dass das Gegenüber sie zugestellt oder gelesen hat.
- `subscribe(conversationId, onMessage)` → optionaler Cleanup-Callback
- Eingehende Nachrichten besitzen eine eindeutige `id`, `text`, `author`, `at` und optional `scene`.
- Alle eingehenden Provider-Ereignisse aus sämtlichen Chat-Pro-Fenstern teilen eine gemeinsame Promise-Warteschlange. Jedes Ereignis wird erst nach dem vorherigen verschlüsselten Write mit der aktuellen Tresorrevision gespeichert; parallele Fenster dürfen keine legitimen Nachrichten durch veraltete Snapshots verlieren.

## HalDo Emoji Pro Max

Die eigenständige App ist in Kategorie K registriert. Sie kann:
- eine Szene aus einer Textbeschreibung lokal ableiten;
- mehrere Handlungen in der Reihenfolge des Textes kombinieren, z. B. aufeinander zulaufen → umarmen → Kaffee trinken;
- zwei Figuren getrennt auswählen (männlich, weiblich, neutral, HalDo Human, AI, KI, Cyborg, Roboter, Hologramm);
- Gedankenblasen und die Szenen Denken, Laufen, Umarmen, Kuscheln, Trinken, Essen, Herzgruß und Feiern erstellen;
- Getränke, Hintergründe und Motivnamen auswählen; inklusive Tee, Kaffee, Wasser, Saft, Wein, Bier, Sekt, Cocktail und allgemeinem alkoholischem Getränk;
- freigegebene HalDo-Porträts als Figuren verwenden;
- Motive lokal speichern und SVG-/PNG-Sticker exportieren;

**Speichergrenze:** Gespeicherte Szenen und Gedankenblasen liegen nach Einrichtung oder ausdrücklich bestätigter Migration verschlüsselt in einem lokalen AES-GCM-256-Umschlag in `localStorage`. Vorhandene Klartext-Szenen bleiben bis zur bestätigten Migration unverändert. Der separate Szenen-Tresor ist nicht mit dem Chat-Pro-Tresor gekoppelt. Die ausgewählten Porträts bleiben öffentliche statische Website-Assets; siehe Abschnitt „Persönliche Bilder und Datenschutz“.
- ein Motiv direkt in das offene Chatfenster übernehmen.
- PNG-Sticker mit eingebetteten Foto-Bytes erstellen und anschließend als Bilddatei in anderen Apps teilen. Das native Teilen-Menü übergibt die Szenenbeschreibung; der PNG-Export bleibt ein eigener Schritt.
- Die Gedankenblase bleibt in der Emoji-Vorschau, im ausstehenden Chat-Sticker und in der gesendeten Nachricht sichtbar.

Ohne \`window.HalDoServices.emoji.generate\` ist die Szenenerstellung eine lokale Gestaltung aus Text, Auswahlfeldern und Unicode-Emoji – keine KI-generierte Bilddatei. Ein späterer KI-Bilddienst muss explizit verbunden sein und ein überprüfbares Ergebnis liefern.

### Adaptervertrag und Bildgrenze

Der optionale `window.HalDoServices.emoji.generate(payload)`-Adapter muss derzeit ein Objekt der Form `{ scene: { ... } }` zurückgeben. Die zulässigen Szenenparameter sind `actions` (1–8 eindeutige bekannte Handlungs-IDs), `action`, `personA`, `personB`, `drink`, `thought` (maximal 110 Zeichen), `thoughtPosition` (`a` oder `b`), `theme` und `name` (maximal 60 Zeichen). Fehlende, leere oder ungültige Szenenantworten werden verworfen; dann bleibt die lokal aus dem Text abgeleitete Szene erhalten. Prompttext und ausgewählte Porträtressourcen werden nicht durch die Providerantwort überschrieben.

**Wichtig:** Diese Schnittstelle nimmt strukturierte Szenenparameter entgegen, keine Bilddatei. Auch nach einer erfolgreichen Adapterantwort zeichnet HalDo die Sticker-Grafik weiterhin mit dem lokalen SVG-/PNG-Renderer. Eine echte KI-Bilddatei ist damit noch nicht integriert oder nachgewiesen. Dafür braucht es einen getrennten, validierten Bild-Output-Vertrag (Bytes/MIME/Größe), eine sichere Vorschau-/Exportstrecke und eigene Browserprüfungen.

### Lokaler Emoji-Szenen-Tresor – 17.12.2026

- Neue oder migrierte Szenen werden als Version-1-Umschlag mit PBKDF2-HMAC-SHA-256 (600.000 Iterationen), zufälligem 16-Byte-Salt und AES-GCM-256 gespeichert. Jeder Speichervorgang verwendet einen neuen zufälligen 12-Byte-IV; der verschlüsselte Inhalt wird vor der Übernahme im Speicher erneut entschlüsselt und auf Gleichheit geprüft.
- Vorhandene haldo_emoji_scenes_v1-Klartextarrays werden zunächst erkannt, aber nicht automatisch geändert. Erst nach Eingabe und Bestätigung einer mindestens 12 Zeichen langen Passphrase beginnt die Migration. Sie schreibt zunächst eine verschlüsselte Migrations-Zwischensicherung, schreibt und entschlüsselt den Hauptumschlag zur Read-back-Prüfung und entfernt erst danach die Zwischensicherung. Bei fehlgeschlagenem Staging- oder Hauptschreibvorgang bleibt der ursprüngliche Klartextbestand bytegleich erhalten.
- Ein falsches Passwort lässt die Szenen gesperrt und verändert den Ciphertext nicht. Ein abgelehnter Szenen-Update-Schreibvorgang hält den vorherigen gespeicherten und bestätigten In-Memory-Stand fest. Das Löschen einzelner Szenen erfordert Bestätigung und speichert weiterhin ausschließlich einen verschlüsselten Umschlag.
- Der letzte Emoji-Fensterschluss sowie pagehide sperren den Tresor, beenden die Studio-Event-Handler und geben die App-interne Szenenliste leer zurück. Beim nächsten Öffnen ist die Passphrase erneut erforderlich.
- **Wiederherstellungsgrenze:** Die Passphrase wird nicht gespeichert und nicht an HalDo übertragen. Es gibt keinen Passwort-Reset, keinen Recovery-Key und keine Cloud-Wiederherstellung. Wer die Passphrase verliert, kann den verschlüsselten Szenenbestand nicht wiederherstellen. Vor der Migration sollte der Nutzer wichtige Altbestände deshalb außerhalb der App sichern.
- **Sicherheitsgrenze:** Die Verschlüsselung schützt gespeicherte Browserdaten im gesperrten Zustand. Während einer entsperrten Sitzung kann JavaScript derselben Website auf Szenen zugreifen; ein kompromittierter Browser/Gerät oder XSS kann den Schutz umgehen. Das ist keine Ende-zu-Ende-Verschlüsselung und keine Freigabe zur Speicherung vertraulicher Gesundheits-, Rechts-, Finanz- oder Zugangsdaten. Szenen werden nicht automatisch geräteübergreifend synchronisiert.
- **Browsernachweis:** Experience-System-Workflow [#50105804916](https://github.com/haldoaios-Official/HalDo/actions/runs/50105804916), Commit d6ae0538a8f7614017b640d6b2103fb04015603b: **38/38 Chromium-Checks**. Der zusätzliche Emoji-Tresor-PASS-Block prüft Legacy-Migration, Passphrase-Bestätigung, fehlgeschlagene Staging-/Hauptschreibvorgänge, falsche Passphrase, verschlüsselte Speicherung, fehlgeschlagene Updates, Löschen, pagehide und Sperre des letzten Fensters.

## Persönliche Bilder und Datenschutz

Die vorhandenen vier HalDo-Porträtvarianten werden von \`HalDo.PersonalPhotoLibrary\` als statische Dateien unter \`assets/avatars/personal/\` bereitgestellt. Die ausgewählte Bild-ID wird in der Emoji-Szene gespeichert; Sticker-Exporte können die Bildbytes in das SVG einbetten.

**Öffentlichkeitsgrenze:** Da diese Porträts statische Website-Assets sind, können Websitebesucher die Bilddateien abrufen. Die Emoji-App überträgt sie nicht automatisch an einen externen KI-Dienst, aber das ist keine private, kontogeschützte Ablage. Für private Nutzerfotos braucht HalDo einen authentifizierten Upload, zugriffskontrollierten Speicher und Lösch-/Widerrufsweg. Diese Funktion ist noch nicht vorhanden.

## Verbindliche Abnahmetests

- [ ] Zwei Unterhaltungen sind gleichzeitig in getrennten Fenstern geöffnet; jede zeigt die richtige aktive Unterhaltung.
- [ ] Nachrichten und Emoji-Szenen bleiben in der lokalen Ansicht vollständig erhalten.
- [ ] Ohne Chatserver wird „nur lokal“ angezeigt; es wird keine Zustellung vorgetäuscht.
- [ ] Ein Motiv mit persönlichen Porträts wird im Vorschau- und SVG-Export korrekt angezeigt.
- [ ] Ein Emoji wird in ein Chatfenster übernommen und als Szenenmetadaten gespeichert.
- [ ] SVG-Export bettet die verwendeten Fotos ein, statt auf lokale Browserpfade des Erstellers angewiesen zu sein.
- [ ] KI-Bildgenerierung bleibt als nicht verfügbar markiert, solange kein Dienst verbunden ist.
- [ ] Desktop-, Tablet- und schmale Mobilfenster bleiben ohne horizontales Clipping bedienbar.
- [ ] Mehrkonto-/Geräte-Zustellung, Authentifizierung, Berechtigungen und serverseitige Speicherung werden separat geprüft, sobald ein echter Chatdienst existiert.


## Backend-Befund für echte Nutzer-zu-Nutzer-Nachrichten (17.12.2026)

Die aktuelle \`worker/index.js\` stellt nur den Jarvis-Provider-Präfix \`/api/haldo/jarvis/v1\` bereit. Dessen \`/health\` und \`/chat\`-Routen antworten absichtlich mit \`503 backend_not_configured\`, bis authentifizierte Sitzungen, CSRF-Prüfung, Provider-Policy und sichere Fehlerbehandlung implementiert sind. Dieser Jarvis-Endpunkt ist **kein** HalDo Messenger und wird nicht für Chat-Pro-Nachrichten umfunktioniert.

Auch \`wrangler.jsonc\` bindet derzeit nur statische Assets über \`ASSETS\`; ein Chat-spezifisches D1-/Durable-Object-/Realtime-Backend ist nicht konfiguriert. Für geräteübergreifende Kommunikation ist daher noch ein eigener, authentifizierter Chat-Service erforderlich:
- geprüfte Kontenidentität und Mitgliedschaft in Einzel-/Gruppengesprächen;
- persistente Conversation-/Message-Datenbank;
- kontrollierte Echtzeit-Zustellung und Wiederverbindung;
- Rate-Limits, Größenlimits, CSRF/Origin-Schutz und serverseitige Berechtigungsprüfung;
- optional verschlüsselte Dateiablage mit Zugriffskontrolle und Löschpfad.

Bis diese Infrastruktur und Mehrkonto-Tests bestehen, bleibt der Status im Client korrekt **„nur lokal / nicht an andere Nutzer zugestellt“**.


## Lokaler Chat-Datenlebenszyklus – 17.12.2026

- Jede Unterhaltung kann nach einer Bestätigung einzeln aus dem lokalen Browser-Datensatz gelöscht werden. Andere Unterhaltungen und die gesondert gespeicherte KI-Freigabe bleiben dabei erhalten.
- Die Datenschutzleiste bietet zusätzlich eine bestätigte Gesamtlöschung des Chat-Datensatzes dieses Browsers. Dabei werden lokale Unterhaltungen und die Chat-KI-Freigabe entfernt; offene Chatfenster verlieren ihre Auswahl und beenden die jeweilige lokale Ansicht.
- Löschfehler werden sichtbar gemeldet. Die Oberfläche behauptet keine Löschung, wenn der Browser-Speicher das Entfernen ablehnt. Ebenso wird eine Nachricht bei einem fehlgeschlagenen Schreibvorgang nicht als gespeichert oder gesendet dargestellt; der Text bleibt im Eingabefeld.
- Der Umfang ist absichtlich begrenzt: Exportierte Dateien, Serverdaten eines später angeschlossenen Chat-Dienstes und die separate Emoji-Szenenbibliothek werden nicht gelöscht.
- **Sicherheitsgrenze bleibt bestehen:** Der v2-Chatdatensatz ist lokal verschlüsselt; noch nicht migrierte v1-Altbestände bleiben Klartext, bis der Nutzer die Migration ausdrücklich abschließt. Die Lösch- und Fehlerbehandlung ersetzt weder eine geräteübergreifende Kontenverwaltung noch Ende-zu-Ende-Verschlüsselung oder sichere Mehrbenutzerzustellung. Vertrauliche Inhalte sind weiterhin nicht freigegeben.


### Synchronisierung geöffneter lokaler Chatfenster

Nach bestätigten lokalen Änderungen löst Chat Pro das same-document-Ereignis `haldo:chat-pro-updated` aus. Alle noch geöffneten Chat-Pro-Ansichten registrieren einen Listener und laden den gespeicherten Stand neu. Die Regression hält beide Fenster während der Löschprüfung geöffnet und prüft, dass die gelöschte Unterhaltung aus dem zweiten Fenster verschwindet. Beim Schließen eines Fensters werden Listener und lokale Subscriptions bereinigt.


## Lokaler Chat-Tresor – PBKDF2/AES-GCM – 17.12.2026

- Neue lokale Chat-Verläufe werden in einem Version-2-Umschlag gespeichert. Die JSON-Nachrichten, Unterhaltungsnamen und KI-Freigabe liegen nicht mehr als Klartextfelder im Browser-Datensatz.
- Schlüsselableitung für neue Tresore: PBKDF2-HMAC-SHA-256 mit 600.000 Iterationen; pro Tresor ein zufälliges 16-Byte-Salt. Die abgeleitete AES-GCM-256-CryptoKey-Instanz ist nicht exportierbar und wird nur für die entsperrte Sitzung im Arbeitsspeicher gehalten. Jede Speicherung verwendet einen neuen zufälligen 12-Byte-IV.
- **Abwärtskompatibilität und Re-Key:** Bereits erzeugte v2-Umschläge mit 210.000 Iterationen werden weiterhin entsperrt. Solange sie nicht ausdrücklich aktualisiert wurden, behalten normale Schreibvorgänge ihren tatsächlichen 210k-Work-Factor. Ein eigener Sicherheitsbereich erlaubt die passphrase-bestätigte Hochstufung auf 600.000 Iterationen: die alte Passphrase wird gegen den bisherigen Ciphertext geprüft, eine neue Passphrase (sie darf identisch sein) wird mit frischem 16-Byte-Salt und 600.000 Iterationen abgeleitet, und das neue AES-GCM-Envelope wird vor dem Ersetzen des alten Datensatzes entschlüsselt/read-back-geprüft. Falsche Passphrase, parallele Änderung oder fehlgeschlagener Storage-Write dürfen den alten Umschlag nicht verändern.
- Einordnung: OWASP empfiehlt aktuell 600.000 Iterationen für PBKDF2-HMAC-SHA-256 als Passwort-Work-Factor. NIST SP 800-132 verlangt mindestens 128 Bit zufälligen Salt-Anteil und empfiehlt, die Iterationszahl so hoch wie praktisch vertretbar zu wählen. HalDo verwendet einen zufälligen Salt von 128 Bit; dies ist keine E2E-/FIPS-Zertifizierung.
- Das Passwort wird nicht gespeichert. Neue Passphrasen benötigen mindestens 12 Zeichen; eine verlorene Passphrase kann ohne Wiederherstellungsschlüssel nicht zurückgesetzt werden.
- Ein vorhandener v1-Klartextdatensatz wird nur nach ausdrücklicher Passphrase-Eingabe migriert. Erst nach bestätigtem Schreibvorgang und Read-back-Prüfung wird der verschlüsselte Zustand im bestehenden Store-Key verwendet. Bei Ablehnung des Schreibvorgangs bleibt der alte Datensatz erhalten.
- Sperren verwirft die JavaScript-Referenzen auf CryptoKey und entschlüsselten In-Memory-Zustand und beendet lokale Chat-Subscriptions. Entsperren lädt und validiert den gespeicherten Umschlag neu.
- Schreibvorgänge verwenden einen serialisierten Persistenzpfad mit Revisionsprüfung. Eine parallele Änderung wird nicht still überschrieben; ein veralteter Schreibversuch schlägt sichtbar fehl.
- **Sicherheitsgrenze:** Dies ist lokale Verschlüsselung gespeicherter Browserdaten, keine Ende-zu-Ende-Verschlüsselung. JavaScript derselben Website kann während einer entsperrten Sitzung auf Inhalte zugreifen; ein kompromittierter Browser/Gerät oder XSS kann den Schutz umgehen. Ein verbundener Serveradapter erhält die Nachricht für den Versand im Klartext. Serveridentität, Konten, Mehrgeräte-Synchronisation, sichere Dateiübertragung und E2E-Schlüsselverwaltung sind nicht implementiert.


### Auto-Sperre beim Schließen des letzten Chatfensters

- Wird eines von mehreren geöffneten Chat-Pro-Fenstern geschlossen, bleibt der gemeinsame Tresor für die verbleibenden Fenster entsperrt.
- Wird das letzte Chat-Pro-Fenster geschlossen, werden seine lokalen Subscriptions/Listener beendet und der in-memory CryptoKey sowie der entschlüsselte Zustand verworfen. Der verschlüsselte v2-Umschlag bleibt gespeichert.
- Beim nächsten Öffnen erscheint die Tresor-Entsperrung. Die Regression prüft den unveränderten Ciphertext-Umschlag und den erfolgreichen erneuten Zugriff mit der Passphrase.
- Ein expliziter Sperrknopf bleibt zusätzlich verfügbar. Es gibt weiterhin keine zeitbasierte Inaktivitätssperre.


### Abbruch laufender Tresoroperationen beim Schließen des letzten Fensters

PBKDF2 und AES-GCM laufen asynchron. Wird das letzte Chat-Pro-Fenster während der Einrichtung, der Migration eines v1-Klartextbestands oder beim Entsperren eines v2-Tresors geschlossen, invalidiert der Fenster-Lebenszyklus jetzt die laufende Tresoroperation. Nach Abschluss der bereits gestarteten WebCrypto-Arbeit darf sie weder einen neuen Umschlag schreiben noch einen entschlüsselten Schlüssel/Zustand im Arbeitsspeicher zurücklassen. Wird nur eines von mehreren Chat-Pro-Fenstern geschlossen, bleibt die gemeinsame Tresoroperation gültig, solange ein anderes Chat-Pro-Fenster offen ist.

Der Chromium-Test verzögert PBKDF2 deterministisch und schließt anschließend das letzte Fenster in allen drei Pfaden (Setup, v1-Migration, v2-Unlock). Er prüft: kein nachträglicher Setup-Write, bytegleicher Erhalt des v1-Altbestands, unveränderter v2-Ciphertext und keine über `ChatPro.all()` erreichbaren entschlüsselten Gespräche. Das ist eine Ergänzung zur bereits bestehenden Auto-Sperre nach dem Schließen des letzten entsperrten Chatfensters; es ersetzt keine zeitbasierte Inaktivitätssperre.


### Explizites Re-Key für alte 210k-v2-Tresore

Der Eigentümer eines geöffneten 210.000er-Archivs sieht nun in der Datenschutzleiste den Hinweis auf das ältere KDF-Profil und kann eine explizite Aktualisierung starten. Er muss die aktuelle Passphrase erneut eingeben und eine mindestens 12 Zeichen lange neue Passphrase zweimal bestätigen; dieselbe Passphrase darf beibehalten werden. Vor dem synchronen Storage-Write werden alter Ciphertext, entschlüsselter Zustand, neuer 600k-Umschlag und dessen AES-GCM-Read-back geprüft. Das neue Envelope verwendet frisches Salt und IV. Bei falscher alter Passphrase, geänderter Revision, parallel verändertem Store oder verweigertem Schreibvorgang bleibt der alte 210k-Umschlag erhalten. Es gibt keine automatische Hintergrundmigration ohne Nutzerbestätigung.


## Chat Pro – eingehende Adapter-Bursts, Multi-Fenster-Warteschlange und strikte Annahme – 19.12.2026

Auf dem vollständig geprüften PR-Head `2705a230dde6c6ebd9ac7dff2159173e1ff29b5f` bestand der Experience-Workflow [50407592906](https://github.com/haldoaios-Official/HalDo/actions/runs/50407592906) alle 40/40 Haupt-Chromiumchecks. Zwei getrennte Chat-Pro-Fenster abonnieren dieselbe Unterhaltung; gleichzeitige eingehende Ereignisse teilen jetzt eine modulweite Persistenzwarteschlange. Jeder Eintrag liest den neuesten Tresorstand erst nach Abschluss des vorherigen verschlüsselten Writes. Abgebrochene/gestoppte Subscriptions verwerfen noch wartende Ereignisse; doppelte IDs werden ignoriert. Unbekannte Providerfelder werden nicht in den gespeicherten Zustand übernommen.

Der ausgehende Vertrag wurde mit sieben Ergebnisfällen geprüft. Ausschließlich ein Antwortobjekt mit dem booleschen Feld `accepted: true` zählt als Annahme. `accepted: false`, leere Objekte, Arrays, falsche Typen, `null` und abgelehnte Promises bleiben fehlgeschlagen statt als zugestellt angezeigt zu werden. Die Nachrichten-ID wird als stabile Idempotenzkennung übergeben; ein echter Server muss Wiederholungen und die Gesprächsmitgliedschaft serverseitig kontrollieren.

Der separate NVDA-Lauf [50407593005](https://github.com/haldoaios-Official/HalDo/actions/runs/50407593005) bestätigt 2/2 tatsächliche Ansagen für die Chat-Pro-Tresor-Passphrase und deren Bestätigungsfeld. Der persönliche Lautsprecher-/Kopfhörer-Hörtest ist damit nicht ersetzt.

**Grenze:** Dies ist die Browser-/Adapterregression eines lokalen Chatclients, kein angeschlossener Chatserver, keine authentifizierte Mehrbenutzerzustellung, keine Ende-zu-Ende-Verschlüsselung und kein Dateibyte-Transport. Chat Pro bleibt `partial`; alle neun App-Release-Gates bleiben offen.

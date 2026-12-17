# HalDo Chat Pro und Emoji Pro Max

**Stand:** 17.12.2026  
**Status:** Implementierung in separaten Feature-Branches; kein Merge nach \`main\` und keine bestätigte Live-Veröffentlichung.

## HalDo Chat Pro

Die vorhandene Chat-Pro-App bleibt die einzige kanonische Messenger-Implementierung. Der Arbeitsbereich enthält:
- linke Unterhaltungsnavigation für private Chats, Gruppen und Kanäle;
- zentrale Nachrichtenansicht mit Antworten, Reaktionen und lokalem Verlauf;

**Speichergrenze:** Der lokale Chatverlauf wird derzeit über `H.Store` unverschlüsselt in `localStorage` gespeichert. Chat Pro ist deshalb noch nicht für vertrauliche Gesundheits-, Rechts-, Finanz- oder Zugangsdaten freigegeben. Vor einer solchen Nutzung ist eine getestete Verschlüsselungsintegration erforderlich.
- rechte Datenschutz-/Statusleiste mit ausdrücklicher KI-Freigabe;
- separate HalDo-Fenster für einzelne Unterhaltungen;
- Dateiübertragung ist vorerst sichtbar deaktiviert; der frühere Platzhalter konnte nur Dateinamen speichern und hat keine Binärdaten übertragen. Erst ein getesteter lokaler Anhangspeicher plus authentifizierter Upload/Download darf diese Schaltfläche aktivieren.
- Text-Export/Teilen und Übergabe von Emoji-Szenen.

Ohne \`window.HalDoServices.chat\` bleiben Nachrichten im lokalen Browser-Speicher. Ein lokaler Eintrag ist keine Zustellung an eine andere Person. Ein Serveradapter muss Nachrichten authentifizieren und empfangen, Zustellung/Fehler rückmelden und Live-Nachrichten über \`subscribe(conversationId, onMessage)\` liefern. Erst nach echter Backend- und Mehrkonto-Prüfung darf Chat als geräteübergreifend oder live bezeichnet werden.

Adaptervertrag:
- \`send({ conversationId, message })\` → Promise mit \`{ accepted: true|false }\`
- \`subscribe(conversationId, onMessage)\` → optionaler Cleanup-Callback
- Eingehende Nachrichten besitzen eine eindeutige \`id\`, \`text\`, \`author\`, \`at\` und optional \`scene\`.

## HalDo Emoji Pro Max

Die eigenständige App ist in Kategorie K registriert. Sie kann:
- eine Szene aus einer Textbeschreibung lokal ableiten;
- mehrere Handlungen in der Reihenfolge des Textes kombinieren, z. B. aufeinander zulaufen → umarmen → Kaffee trinken;
- zwei Figuren getrennt auswählen (männlich, weiblich, neutral, HalDo Human, AI, KI, Cyborg, Roboter, Hologramm);
- Gedankenblasen und die Szenen Denken, Laufen, Umarmen, Kuscheln, Trinken, Essen, Herzgruß und Feiern erstellen;
- Getränke, Hintergründe und Motivnamen auswählen; inklusive Tee, Kaffee, Wasser, Saft, Wein, Bier, Sekt, Cocktail und allgemeinem alkoholischem Getränk;
- freigegebene HalDo-Porträts als Figuren verwenden;
- Motive lokal speichern und SVG-/PNG-Sticker exportieren;

**Speichergrenze:** Gespeicherte Szenen und Gedankenblasen liegen derzeit unverschlüsselt in `localStorage`. Keine vertraulichen persönlichen Angaben in Szenen speichern. Die persönlichen Porträtdateien sind öffentliche statische Website-Assets; siehe Abschnitt „Persönliche Bilder und Datenschutz“.
- ein Motiv direkt in das offene Chatfenster übernehmen.
- PNG-Sticker mit eingebetteten Foto-Bytes erstellen und anschließend als Bilddatei in anderen Apps teilen. Das native Teilen-Menü übergibt die Szenenbeschreibung; der PNG-Export bleibt ein eigener Schritt.
- Die Gedankenblase bleibt in der Emoji-Vorschau, im ausstehenden Chat-Sticker und in der gesendeten Nachricht sichtbar.

Ohne \`window.HalDoServices.emoji.generate\` ist die Szenenerstellung eine lokale Gestaltung aus Text, Auswahlfeldern und Unicode-Emoji – keine KI-generierte Bilddatei. Ein späterer KI-Bilddienst muss explizit verbunden sein und ein überprüfbares Ergebnis liefern.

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
- **Sicherheitsgrenze bleibt bestehen:** Der Chat-Datensatz ist weiterhin unverschlüsselt im Browser-localStorage gespeichert. Die neue Lösch- und Fehlerbehandlung ersetzt keine Verschlüsselung, Kontenverwaltung, Ende-zu-Ende-Verschlüsselung oder sichere Mehrbenutzerzustellung. Vertrauliche Inhalte sind weiterhin nicht freigegeben.


### Synchronisierung geöffneter lokaler Chatfenster

Jede gemountete Chat-Pro-Ansicht wird in einem eigenen Renderer-Set registriert. Nach einer erfolgreich bestätigten lokalen Änderung – einschließlich Gesprächslöschung und Gesamtlöschung – werden alle noch geöffneten Chat-Pro-Fenster direkt neu gerendert. Beim Schließen eines Fensters wird dessen Renderer aus der Menge entfernt; zugehörige lokale Subscriptions werden beendet. Das Ereignis `haldo:chat-pro-updated` bleibt zusätzlich als Modulereignis verfügbar. Die Regression prüft, dass ein gelöschter Chat aus dem Navigationsbereich des anderen offenen Fensters verschwindet.

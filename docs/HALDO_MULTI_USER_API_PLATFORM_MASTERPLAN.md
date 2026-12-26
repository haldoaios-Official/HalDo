# HalDo AI OS Pro Max Professional – Multi-User, Account, API & Provider Masterplan

**Stand:** 17.12.2026  
**Status:** verbindliche Zielarchitektur und Umsetzungsauftrag. Es gibt noch keinen produktiven HalDo-Login, keine produktive Mandantentrennung und keinen aktiven Provider-Credential-Vault.  
**Geltungsbereich:** komplette A–Z-App-Familie, Haupt-Shell/AppStore, HalDo AI/KI/Jarvis, Voice, Living Identity, Bilder, Musik, Video, Arztbuch/Anatomie und alle künftigen Apps.

## 1. Verbindlicher Produktauftrag

HalDo soll nach vollständiger Umsetzung von vielen unabhängigen Menschen sicher und zuverlässig genutzt werden können. Jede Person soll ein eigenes Konto anlegen, sich anmelden, ihre eigenen Apps, Medien, Identitätsprofile, Sprachpräferenzen, Provider-Verbindungen, Projekte und Daten verwalten können.

Die Produktregeln sind:

1. Ein HalDo-Konto für das ganze Betriebssystem. Anmeldung und Sitzung gehören zur Plattform, nicht zu jeder einzelnen App.
2. Jede App nutzt den gemeinsamen Auth-/Permission-/Provider-Vertrag und behält ihre eigene stabile App-ID, Fachlogik und Datenhoheit.
3. Nutzer- und Organisationsdaten sind serverseitig getrennt. Eine Client-seitige User-ID, ein IndexedDB-Namespace oder LocalStorage-Schlüssel ist niemals ein Mandantensicherheitsmechanismus.
4. Jeder Nutzer kann eigene Provider-Zugänge und – mit nachweisbarer Einwilligung – eigene Bilder-/Stimmprofile verbinden. Private Profile sind standardmäßig nicht öffentlich.
5. HalDo kann zusätzlich eigene zentral verwaltete Provider-Konten bereitstellen. Betreiber-Secrets dürfen nie an den Browser ausgeliefert werden.
6. Fehlende Provider, Berechtigungen, Übersetzungen, Funktionen und Geräte werden sichtbar als nicht verbunden/offen angezeigt. Es gibt keine simulierten Erfolge.
7. Registrierung, Login, Sessionablauf, Zugriffstrennung, Provider-Aufruf, Kostenlimits, Export, Löschen, Widerruf, Recovery und Ausfälle werden tatsächlich getestet, bevor die Plattform für die Öffentlichkeit freigegeben wird.

## 2. Drei verschiedene Schlüsselarten

### 2.1 BYOK – Provider-Schlüssel des Nutzers

Ein Nutzer erstellt API-Schlüssel im eigenen Konto beim jeweiligen Anbieter und verbindet sie anschließend mit seinem HalDo-Konto. HalDo kann keine Schlüssel bei Drittanbietern für den Nutzer erfinden.

- Jeder Schlüssel gehört zu `tenantId`, `userId`, Provider, Provider-Konto und konkretem Zweck.
- Der Schlüssel wird nur über authentifizierte HTTPS-Anfragen übertragen.
- Serverseitige Speicherung ausschließlich verschlüsselt, vorzugsweise Envelope Encryption mit getrennt verwaltetem Key-Encryption-Key.
- Klartext ist weder in Frontend-JavaScript, LocalStorage, IndexedDB, D1/SQL, URL-Parametern, Telemetrie, Exceptions noch Logs erlaubt.
- Der Backenddienst entschlüsselt den Schlüssel nur zur tatsächlich angeforderten Provideroperation.
- Die Oberfläche zeigt Provider, Verbindungsstatus, erlaubte Modelle/Funktionen, Schlüsselbezeichnung, eingeschränkten Fingerprint, Scopes, Ablaufdatum und letzten Gebrauch – nie den vollständigen gespeicherten Schlüssel.
- Verbinden, Verbindung testen, rotieren und widerrufen sind getrennte Aktionen. „Erfolgreich“ erscheint nur nach echtem serverseitigem Test.
- HalDo erklärt ausdrücklich, dass das Entfernen einer lokalen HalDo-Verknüpfung einen Schlüssel beim externen Anbieter nicht automatisch widerruft. Ein entsprechender Provider-Link zum Widerruf wird angezeigt.

### 2.2 HalDo-betriebene Provider-Konten

Wenn HalDo selbst einen Vertrag oder ein gemeinsames Providerkonto betreibt, verbleiben dessen Geheimnisse ausschließlich im Cloud-/Server-Secret-Store des Betreibers. Nutzer erhalten keinen Zugriff auf globale Schlüssel. Der Server erzwingt Authentifizierung, Quoten, Rate Limits, Budgetgrenzen, Modell-Allowlist, App-Rechte, Abrechnung und Kostenmessung.

### 2.3 HalDo-interne API-Tokens

HalDo kann angemeldeten Entwicklern und Organisationen eigene HalDo-API-Tokens ausstellen. Das sind keine OpenAI-/Gemini-/ElevenLabs-Schlüssel. Jedes Token benötigt:
- eindeutige Kennung und genau einen Besitzer bzw. Mandanten;
- nur einmal sichtbaren Token-Rohwert, danach nur Fingerprint;
- eng begrenzte Scopes, erlaubte Apps/Endpunkte und Umgebungen;
- Ablaufdatum, Rate-/Kostenlimit, Rotation und sofortige Widerrufsmöglichkeit;
- serverseitige Hash-Speicherung, Audit-Trail und Tests gegen Replay/Missbrauch.

Normale Endnutzer brauchen nicht für jede App einen eigenen Schlüssel. Ihre Apps verwenden den authentifizierten Plattformdienst. Die HalDo-API ist ein zusätzlicher Entwicklerzugang.

## 3. Zentrales Konto und Mehrmandantenmodell

### 3.1 Identitätsobjekte

- `users`: unveränderliche interne User-ID, E-Mail-/Telefon-Verifizierungsstatus, Accountstatus und Zeitstempel.
- `tenants`: persönlicher Arbeitsbereich oder Organisation.
- `tenant_memberships`: User, Tenant, Rolle und Status.
- `sessions`: serverseitige, widerrufbare Sitzung, Ablauf-/Aktivitätszeit und Geräte-/Session-Metadaten.
- `consents`: Zweck, Datentyp, Provider, Version, Zeitpunkt, Widerruf und Aufbewahrungsregeln.
- `provider_connections`: Providerkonto, Credential-Referenz, Scopes, Modellrechte, Status, Limit und letzter Test.
- `api_tokens`: nur Hash/Fingerprint, Owner/Tenant, Scopes, Ablauf-/Widerrufsstatus und Auditmetadaten.
- `usage_ledger`: Nutzer/Tenant, App, Dienst, Modell, Menge, Laufzeit, Kostenabschätzung und Abrechnungsstatus.

### 3.2 Anmeldung und Sicherheit

Ziel ist ein gemeinsamer, origin-sicherer Auth-Dienst mit verifizierter E-Mail, sicherem Passwort-Hashing oder Passkeys, optionaler MFA und klarer Recovery. Sitzungen verwenden sichere, kurzlebige serverseitige Referenzen in `Secure; HttpOnly; SameSite`-Cookies. Zustandsändernde Requests verlangen Sessionbindung, CSRF-Validierung und korrekte Origin-Prüfung. Logout widerruft die serverseitige Sitzung; Passwort-/MFA-Änderungen können alle anderen Sitzungen widerrufen.

Das Frontend speichert keine dauerhaften Auth-Tokens oder Provider-Secrets. Keine Zugangsdaten in URL, Querystring, Fragment, Analytics oder Browser-Konsole.

### 3.3 Autorisierung und Mandantengrenze

Jede serverseitige Lese-/Schreiboperation ermittelt Tenant und User aus der validierten Sitzung. Ein vom Client übermitteltes `tenantId` darf allein niemals Zugriffsrechte verleihen. Jede Datenabfrage und Mutation prüft Besitzer, aktive Mitgliedschaft, Rolle, App, Ressource und Zweck serverseitig.

Rollen beginnen mit `owner`, `admin`, `member`, `viewer` und eng begrenzten `service`-Identitäten. Jede App bekommt nur ausdrücklich erforderliche Rechte. Admin- und Supportzugriffe sind zeitlich begrenzt, begründet und auditierbar.

## 4. Daten-, Medien- und Identitätsschutz

- Daten gehören standardmäßig nur einem Nutzer bzw. Tenant. Teilen ist ein separater Einwilligungs-/Freigabevorgang mit Widerruf.
- Der lokale DataVault bleibt ein persönlicher gerätegebundener Verschlüsselungstresor. Sein derzeitiger Namespace ist ein logischer Filter innerhalb desselben Browser-Origins, keine Isolation gegen beliebiges JavaScript oder fremde Mandanten.
- Sensible Serverdaten werden durch serverseitige Autorisierung und Verschlüsselung geschützt. Private Medien gehören in einen zugriffskontrollierten Objektspeicher mit kurzlebigen signierten URLs, nicht in öffentlich versionierte Assets.
- Persönliche Originalfotos, Video-/Audioproben, Stimmprofile, Voice-Embeddings und Trainingsdaten sind private Identitätsdaten. Sie werden weder in öffentliche Repository-Pfade kopiert noch standardmäßig mit Drittanbietern geteilt.
- Jeder Nutzer kann eigene Porträts, Avatar-Ableitungen und Stimmprofile anlegen. Halils persönliche Referenzbilder und eine gegebenenfalls verifizierte HalDo-Stimme bleiben sein privates Profil und werden nicht automatisch zum Default-Profil anderer Nutzer.
- Ein Voice-Clone erfordert ausdrückliche Stimm-Einwilligung, Verifizierung der sprechenden Person, Nutzungszweck, Modell-/Providerstatus, Lösch- und Widerrufsweg. Ein Foto oder eine vorhandene Voice-ID allein beweist weder Identität noch Eigentum.
- Jeder externe Bild-, Video-, TTS-, STT-, Musik- oder Avatar-Auftrag zeigt vor Übertragung die konkreten Daten, den Zweck, Anbieter, ungefähre Kosten und die betroffene App an.
- Medizinische, juristische, finanzielle und besonders private Daten werden nicht pauschal an generative Anbieter weitergereicht. Es gilt Datenminimierung und eine explizite Zweck-/Rechteprüfung.

## 5. Zentrale API- und Providerplattform

Geplante Plattformdienste:

- Auth Gateway: Registrierung, Anmeldung, Session, Recovery, MFA, Logout, Account-/Tenant-Verwaltung.
- Permission Gateway: App-, Ressourcen-, Medien-, Kamera-, Mikrofon-, Geräte- und Aktionsrechte.
- Provider Registry: Provider, Modelle, Fähigkeiten, unterstützte Locale-/Dialektprofile, Einschränkungen, Lizenz, Status.
- Secret Vault: BYOK und Betreiber-Secrets mit Verschlüsselung, Rotation und Widerruf.
- API Gateway: Requestschema, Scopeprüfung, Limits, Quoten, Kosten, Timeouts, Retry-/Circuit-Breaker-Regeln.
- Usage/Billing Service: transparente Kosten, Limits, Plan-/Abrechnungsstatus und Verbrauch pro App.
- Audit/Privacy Center: Login-/Sitzungsereignisse, Providerzugriffe, Einwilligungen, Datenexport, Löschung und Widerruf.
- App SDK: einheitlicher Vertrag, damit keine App eigene ungeschützte Provider-Key-Felder oder eine zweite Login-Engine baut.

Jede Provider-Verbindung besitzt eine Capability-Matrix: Text-KI, Bildgenerierung, Video, STT, TTS, persönlicher Voice-Clone, Musik, Gesang, Übersetzung und Live-Streaming sind eigenständige Fähigkeiten. Ein vorhandener API-Key beweist nicht, dass alle diese Funktionen oder alle Zielsprachen verfügbar sind.

## 6. Persönliche HalDo-Bild-/Voice-Identität in allen Apps

Die Plattform bietet eine zentrale Identity Library mit getrennten Profilen:
- unverändertes persönliches Original und freigegebene Bildableitungen;
- fotorealistische menschliche, Golden-Angel-, Android-, Roboter-, Cyborg-, Jarvis- und Hologramm-Varianten;
- 2D-/2.5D-Avatar und später echte rigged 3D-Modelle mit nachvollziehbarer Quelle, Bones, Facial Expressions und Animationen;
- eigene Stimmprofile, Sprache/Dialekt, Sprecherverifikation und Nutzungsrechte;
- Zustände `idle`, `listening`, `transcribing`, `thinking`, `speaking`, `acting`, `waiting-for-confirmation`, `paused`, `disconnected` und `error`.

Die Shell, das Welcome und passende Apps verwenden denselben Identity-/Voice-Vertrag. Fach-Apps bleiben eigenständig. Musik-Studio-Gesang, normales TTS, Videodubbing, Voice-Clone und Live-Mikrofon sind getrennte Funktionen mit getrennten Tests.

## 7. A–Z-App-Integration und Abnahme

Jede App wird nicht separat angemeldet. Die App fragt die zentrale Sitzung und nur ihre benötigten Scopes ab. Vor jeder Freigabe müssen mindestens folgende Szenarien bestanden sein:
1. anonymer Zugriff wird für geschützte Inhalte blockiert;
2. zwei Testkonten/Tenants sehen und ändern niemals gegenseitig Daten;
3. Rollen- und Scopegrenzen werden serverseitig erzwungen;
4. Sessionablauf, Logout, Tokenrotation, CSRF, fremde Origin und Replay werden abgewiesen;
5. Provider-Geheimnisse fehlen in Browser, Logs, URLs, Exporten und Fehlerantworten;
6. Nutzer kann seine Provider-Verbindung testen, widerrufen und Daten exportieren/löschen;
7. App darf nur die nötigen Daten/Providerfähigkeiten anfordern;
8. Limits, Provider-Ausfälle, Speicherfehler, Abbruch und Wiederherstellung erzeugen keinen Phantom-Erfolg;
9. echte Browser-/Mobilgeräte-/Accessibility- und Performanceprüfungen liegen vor.

Die Registrierung einer App, ein erfolgreicher Launcher oder ein allgemeiner Login-Test ist keine vollständige App-Abnahme. Jede App behält ihre neun individuellen Release-Gates.

## 8. Umsetzungsphasen

**P0 – Produkt-/Datenmodell:** Tabellen-/Datenmodell, Bedrohungsmodell, Rollen, Scopes, Consent, Recovery, Datenaufbewahrung und Kostenmodell festlegen.

**P1 – Auth-Grundlage:** sichere Registrierung, E-Mail-Verifizierung, Login, Session/Cookie, CSRF, MFA/Passkeys, Logout, Recovery und Accountlöschung in einer Staging-Umgebung testen.

**P2 – Tenant-/Datenisolation:** serverseitige Autorisierung, zwei-/mehrmandantige Negativtests, R2-/D1- oder gleichwertige Daten- und Objektspeichergrenzen einrichten.

**P3 – Secret-/Provider-Vault:** BYOK, Betreiber-Secrets, interne HalDo-API-Tokens, Scopes, Rotation, Widerruf, Probeaufrufe und Secret-Redaktion vollständig testen.

**P4 – Plattform SDK und UI:** API & Provider Center, Account/Profil, Privacy Center, Kosten-/Quotenkontrolle und App SDK mit den gemeinsamen Diensten verbinden.

**P5 – Vertikale Referenz-App:** zuerst HalDo AI/Jarvis/Voice mit echter Anmeldung und einem echten Provider testen; danach Musik/Bild/Video und Identitätsdienste.

**P6 – A–Z-Migration:** jede App schrittweise an zentrale Session, Permissions, Data Ownership und Provider Adapter anbinden; keine Mehrfach-Logins und keine App darf private Schlüssel lokal ablegen.

**P7 – Öffentliche Freigabe:** unabhängiger Security Review, Backup/Restore, Datenschutz-/Rechtsprüfung, Incident-/Support-Prozess, reale Kostenlimits und expliziter Produktions-Deploy.

## 9. Aktueller Ist-Stand und Grenzen

- Der API-Key-Manager auf `main` schreibt derzeit Anbieter-Schlüssel unverschlüsselt in Browser-LocalStorage und bietet Klartext-JSON-Export. Dieser Altpfad ist nicht für ein öffentliches Mehrbenutzerprodukt freigabefähig.
- Das gemeinsame DataVault im Professional-Suite-Branch verwendet AES-GCM-256 und PBKDF2 lokal in IndexedDB. Es ist kein Konten-, Cloud-, Organisations- oder Mandantenservice.
- `worker/index.js` ist ein fail-closed Cloudflare-Worker-Scaffold. `/health` und `/chat` antworten absichtlich mit HTTP 503; es gibt keinen produktiven Login, Session-/CSRF-Lifecycle, D1-Schema, Provider-Vault oder Provideraufruf.
- `js/haldo-jarvis-provider.js` ist ein same-origin Clientvertrag und meldet den fehlenden Backenddienst ehrlich. Er ist kein Login oder KI-Backend.
- Die Legacy-Seite `haldo-clone.html` darf nach der separaten Sicherheitskorrektur keine direkten Groq-/ElevenLabs-Keys oder Provideranfragen mehr verwenden. Der Browser-TTS-Fallback ist keine persönliche Stimme.
- Die vier gespeicherten persönlichen Referenzbilder sind Chat-Referenzen, nicht automatisch sichere öffentliche Website-Assets. Der aktuelle Codebestand enthält noch keine nachgewiesene private, mandantenfähige Identitäts-/Medienbibliothek.

**Folgerung:** Ein öffentliches HalDo-Konto, ein echter Provider-Key-Tresor und eine private mehrmandantenfähige Voice-/Bildbibliothek dürfen erst nach den jeweiligen Phasen und Negativtests als verfügbar bezeichnet werden.

## 10. Entscheidungsregeln

- Kein Login je App; zentrale Identität, App-spezifische Autorisierung.
- Keine Provider-Secrets in öffentlichen Frontenddateien oder unverschlüsseltem Browser-Speicher.
- Keine Tenant-Isolation allein über Client-IDs oder Browser-Namespaces.
- Keine automatische Veröffentlichung persönlicher Fotos/Stimmproben.
- Keine automatische Übertragung privater medizinischer oder persönlicher Inhalte an Provider.
- Kein Produktionsdeploy ohne explizite Betreiberfreigabe.
- Kein Status "fertig", bevor die tatsächlichen End-to-End-Abnahmen auf dem freizugebenden Commit grün und nachvollziehbar sind.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

## 11. Provider-/Sprachrecherche – technische Kandidaten, keine HalDo-Freigabe (17.12.2026)

### Kurdische Sprache: Kurdish TTS & STT
Die aktuelle Anbieter-Dokumentation beschreibt:
- getrennte TTS- und STT-API-Schlüssel;
- Kurmancî, Soranî und Badînî als getrennte TTS-/STT-Dialekte;
- TTS zusätzlich mit weiteren 23 Sprachen;
- STT-Datei-Uploads für 100 Sprachen;
- Live-STT-Streaming derzeit nur für Soranî, Kurmancî und Badînî;
- Schlüssel sollen als Server-Umgebungssecrets gehalten und im Header übertragen werden, nicht im öffentlichen Browsercode.

Quelle: https://www.kurdishtts.com/docs/api  
Deutsche API-Dokumentation: https://www.kurdishtts.com/de/docs/api

Die API weist getrennte TTS- und STT-Schlüssel aus. Für TTS akzeptiert sie eingebaute `speaker_id`-Werte oder eigene `clone_`-IDs; die API-Nutzung eigener Clone-Speaker erfordert laut Dokumentation einen bezahlten Tarif. Für direkte STT-Uploads nennt die Dokumentation ein Limit unter 4 MB pro Datei. Live-STT wird über eine kurzlebige WebSocket-Verbindung gestartet; der Ticket-Endpunkt ist nur für Sorani, Kurmanji und Badini ausgewiesen. Diese Einschränkungen müssen im Provider-Adapter getrennt dargestellt werden.

**HalDo-Prüfpflicht:** Erst echte Audio-/Transkriptionsproben für alle drei Dialekte und Schriftsysteme, Mikrofon-/Gerätekonfigurationen, 4-MB-Uploadgrenze, Job-/WebSocket-Abbruch, Fehlerzustände und Anbieter-/Datenschutzbedingungen testen. 100 STT-Upload-Sprachen bedeuten nicht 100 Live-Sprachen. Gorani/Hawrami wird in dieser API-Sprachliste nicht als eigenständiger Dialekt genannt; keine Unterstützung oder Stimmqualität dafür behaupten, solange es keinen eigenen Nachweis gibt.

### Allgemeine TTS / persönliche Stimme: ElevenLabs-Kandidat
Der Anbieter nennt für Eleven v4 und v4 Turbo mehr als 90 Sprachen. Diese TTS-Sprachzahl darf nicht als Nachweis für dieselbe Voice-Cloning-Abdeckung ausgegeben werden:
- Instant Voice Cloning verlangt eine Bestätigung, dass der Nutzer das Recht und die Einwilligung zum Klonen besitzt; der Anbieter empfiehlt ungefähr 1–2 Minuten sauberes, konsistentes Audio.
- Instant Voice Cloning kann bei ungewöhnlichen Stimmen/Akzenten schwächer sein. Die Clone-Ausgabe hängt von der Sprachabdeckung des gewählten Modells ab.
- Die offizielle Professional-Voice-Cloning-Sprachenliste schließt Sorani Kurdish (ckb) derzeit ausdrücklich aus. Für HalDo bedeutet das: keinen Sorani-PVC versprechen; eine alternative Sorani-Stimme/Anbieterstrecke separat testen.
- Ein Sprech-Voice-Clone ist kein Nachweis für Musikgesang, Echtzeit-Konversation oder Lippensynchronisation.

Quellen:
- https://elevenlabs.io/text-to-speech-api
- https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning
- https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/instant-voice-cloning

### Musik: ACE-Step 1.5 als selbst gehosteter Modellkandidat
Die offizielle REST-API-Dokumentation beschreibt einen asynchronen Task-Ablauf: Task übermitteln, Status über eine Task-ID abfragen, anschließend das erzeugte Audio abrufen. API-Key-Authentifizierung ist optional, abhängig von der eigenen Deploymentkonfiguration. Das ist kein automatisch bereitgestellter HalDo-Cloud-Dienst und kein Beweis, dass jede Zielsprache oder persönliche Stimme funktioniert.

Quellen:
- https://github.com/ACE-Music/ACE-Step-1.5
- https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md

**HalDo-Prüfpflicht:** Modell-/Checkpoint-Lizenz, lokale oder selbst gehostete GPU-/RAM-/Latenzanforderungen, echte Audioausgaben, Job-Abbruch, Timeouts, Downloadgrößen, Herkunft/Metadaten und Dialekt-/Gesangstests einzeln nachweisen.

### Bild und Video
Für Bildgenerierung, fotorealistische Avatar-Ableitungen, 3D-Rigging und Videogenerierung ist in HalDo noch kein produktiver Provider freigegeben. Jeder Kandidat wird nach offizieller API, Datenverarbeitung, Rechte-/Lizenzbedingungen, Ausgabekontrolle, Kosten, Region, Modellversion und Lösch-/Aufbewahrungsregeln bewertet. Bis dahin zeigt das Provider Center diese Bereiche als nicht verbunden bzw. noch auszuwählen.

**Grundregel:** Ein Anbieter, eine Voice-ID oder ein API-Key ist kein universeller Funktionsnachweis. Provider, Modell, Fähigkeit, Sprache/Dialekt, Lizenz, Consent und realer Test müssen einzeln gespeichert und angezeigt werden.

### D1-Schema – branchweise Grundlage, nicht angewendet
Der Arbeitsbranch enthält `migrations/0001_identity_sessions.sql` und `scripts/test-identity-schema.py`. Das Schema modelliert User-Credentials, Passkeys/Challenges, Sessions, Tenants/Memberships, Einwilligungen, BYOK (nur AES-256-GCM-Ciphertext + gewrappten DEK + Nonce + Key-Version), Betreiber-Secrets (nur Binding-Referenz), gehashte HalDo-API-Tokens, private Medienmetadaten, Usage und Audit. Die CI führt eine SQLite-Vertragsprüfung durch. Es existiert weiterhin keine D1-Bindung, keine Auth-/Session-Laufzeit und kein produktiver Vault; die Migration wurde nicht angewendet.

### Private Identity Library: Portraits, Avatar-Varianten und Voice-Profile
Die D1-Migration enthält jetzt zusätzlich zwei explizite, nutzergebundene Profilobjekte:

- `identity_profiles`: persönliche Originalidentität sowie Varianten `personal_human`, `avatar_2d`, `avatar_3d`, `android`, `cyborg`, `robot`, `hologram` und `golden_angel`. Originalporträt und gerenderte Ableitung verweisen jeweils auf private Medien desselben Tenant-/User-Paares. Profile sind standardmäßig privat. Ein Wechsel zu `shared` erfordert eine separat verknüpfte Sharing-Einwilligung.
- `voice_profiles`: eigene Profile mit getrennten Modi `speech`, `singing`, `dubbing` und `live_assistant`. Jedes Profil verweist auf eine eigene private Audio-Probe, eine passende Nutzer-Einwilligung und – wenn ein Provider genutzt wird – auf die Provider-Verbindung desselben Besitzers. `provider_voice_ref` ist nur eine opake Provider-ID, kein API-Key.
- Die Tabellen erzwingen genau ein aktives Standard-Identitätsprofil pro Eigentümer und genau ein Standard-Stimmprofil pro Voice-Modus. Sprache/Locale-Codes und Verifizierungsstatus bleiben je Stimme getrennt; eine bestätigte Sprechstimme beweist nicht automatisch eine Gesangsstimme.
- Composite Foreign Keys verhindern, dass ein Profil das Foto, die Audio-Probe, die Einwilligung oder Provider-Verbindung eines anderen Users/Tenants referenziert.

Die SQLite-Vertragsprüfung umfasst jetzt auch Negativfälle für fremde Porträt-/Audio-Dateien, Provider-Verbindungen, doppelte Default-Profile und die Trennung von Speech/Singing.

**Nicht produktiv:** Diese Tabellen sind erst Schemaentwurf und Testvertrag. Noch keine private Medien-Cloud, Upload-API, Identitätsprofilverwaltung, Stimmverifizierung, Voice-Clone-Trainingsstrecke oder echte Profil-Synchronisierung im laufenden Worker.

## 12. D1-Schema-Härtung – Eigentümer, Tenant-Mitgliedschaft und Consent-Lifecycle (17.12.2026)

Die Schemafassung wurde im Branch weiter gehärtet. Zusätzlich zu den Tabellen/Fremdschlüsseln gelten jetzt folgende Datenbankinvarianten:

- Beim Anlegen eines Tenants wird die aktive Owner-Mitgliedschaft automatisch innerhalb derselben Datenbanktransaktion erzeugt. Ein inaktives Konto kann keinen Tenant anlegen.
- Owner-Zuordnung ist in dieser ersten Schemafassung unveränderlich. Die Owner-Mitgliedschaft kann weder gelöscht, auf einen anderen Nutzer übertragen, herabgestuft noch suspendiert werden. Ein späterer Owner-Transfer braucht einen eigenen geprüften Workflow.
- Tenant-gebundene Einwilligungen müssen auf eine tatsächliche Mitgliedschaft desselben Nutzer-/Tenant-Paares verweisen; eine bloß existierende User-ID und Tenant-ID reichen nicht.
- Identitäts- und Voice-Profile verlangen eine passende, noch gültige Einwilligung für den konkreten Zweck. Das Teilen benötigt eine zusätzliche, separate Sharing-Einwilligung; eine allgemeine Profil-Einwilligung reicht dafür nicht.
- Der Widerruf der Erstellungs-/Quell-Einwilligung deaktiviert das zugehörige Profil und entfernt es als Standardprofil. Der Widerruf einer Sharing-Einwilligung setzt das Profil wieder auf privat zurück.
- Neue Sessions dürfen nur für aktive Konten angelegt werden. Wird ein Konto von aktiv auf suspendiert/deletion-pending/deleted gesetzt, werden seine aktiven Sessions im Schema-Trigger widerrufen.
- Ein Provider-Connector kann den Datenbankstatus `verified` nur mit einem Testzeitstempel tragen. Das bleibt ein struktureller Zeitnachweis, kein kryptografischer Beweis eines echten Provideraufrufs.

Der SQLite-Vertragstest enthält Negativfälle für inaktive Tenant-Owner, falsche Owner-Rollen, Owner-Löschung/-Demotion, fremde Tenant-Consents, falsche Profil-/Sharing-Consents, Widerruf von Profil-/Sharing-Rechten sowie Sessionwiderruf bei Kontosperrung.

**Abgrenzung:** Diese Trigger und Constraints härten nur die Datenbankstruktur. Sie ersetzen weder eine serverseitige Autorisierung pro API-Request noch einen echten Auth-/CSRF-/Providerdienst. Die Migration bleibt unapplied, und der Cloudflare Worker bleibt fail-closed.

### Datenformate und Medienintegrität
Die Migration validiert zusätzlich die Form der strukturierten Daten: Listenfelder (Provider-Scopes, erlaubte Modelle, App-Allowlist, Locale-Codes, Consent-Datenkategorien und Passkey-Transporte) müssen gültige JSON-Arrays sein; Profil-/Audit-Metadaten müssen gültige JSON-Objekte sein. Medien-SHA-256 wird als genau 64 Zeichen langer kleingeschriebener Hexwert geprüft. Ungültige Formate dürfen nicht erst in der UI auffallen.

### Mitgliedschaftsänderungen
Die Datenbank blockiert zusätzlich das Verschieben einer bestehenden Mitgliedschaft auf eine andere User-/Tenant-Kombination. Eine aktive Mitgliedschaft kann beim UPDATE nur für ein aktives Konto bestehen bleiben; ein gesperrtes Konto kann nicht über ein UPDATE reaktiviert werden. Wiederbeitritt oder Tenant-Wechsel brauchen einen separaten Einladungs-/Membership-Workflow.

### Einbahnstraßen für Authentifizierung, Einwilligung und private Identität
Die Datenbankhärtung ergänzt nun folgende unveränderliche Regeln:
- Auth-Challenge-Daten und Ablaufzeit bleiben unverändert; ein bereits konsumierter Challenge-Datensatz kann nicht erneut konsumiert oder zurückgesetzt werden.
- Passkey-Besitzer, Credential-ID und öffentlicher Schlüssel bleiben unverändert; der Signaturzähler kann nicht sinken; Widerruf bleibt endgültig.
- Session-Identität, Token-/CSRF-Hashes, Erstellungs- und Ablaufzeit sind unveränderlich; eine widerrufene Sitzung kann nicht reaktiviert werden.
- Consent-Zweck, Datenkategorien, Provider und Policy-Version können nach Erstellung nicht umgeschrieben werden; Widerruf ist endgültig.
- Provider-Identität und API-Token-Identität sind unveränderlich; Secret-Rotation erfolgt nur im dafür vorgesehenen Credential-Feld, ein widerrufenes Token/eine widerrufene Verbindung bleibt widerrufen.
- Private Medien können nicht einem anderen Eigentümer zugeordnet oder nach markierter Löschung wiederhergestellt werden.
- Identitäts- und Voice-Profile behalten ihre Ursprungsmedien, ihren Besitzer, Tenant und Erstellungs-Consent; Profilwiderruf kann nicht zurückgenommen werden.

Audit-Ereignisse sind zusätzlich append-only: Die D1-Trigger blockieren direkte UPDATE- und DELETE-Versuche auf `audit_events`; Korrekturen werden als neue Ereignisse protokolliert. Das ersetzt keine getrennte Berechtigung und schützt nicht gegen privilegierte Schemaänderungen. Die Datenbankregeln schützen gegen versehentliche oder unzulässige Mutation. Die Worker-API braucht darüber hinaus serverseitige Rollen-/Scope-Autorisierung, Auditierung und sichere Workflows für echte Rotation, Wiederherstellung und Löschung.

### Wrangler-D1-Migrationsprüfung im CI
Der Cloudflare-Worker-Workflow wendet die Migration zusätzlich auf eine temporäre lokale D1-Datenbank mit Wrangler an und führt danach eine Foreign-Key-Prüfung aus. Der Test verwendet nur eine kurzlebige CI-Konfiguration mit einer synthetischen lokalen Datenbank-ID; es existiert keine Remote-D1-Bindung und kein Produktionsdeploy. SQLite-/Python-Constraints und der echte Wrangler-Migrationspfad werden getrennt geprüft.

### Provider-Verbindungen sind jetzt consent-gebunden – 17.12.2026
Die Schemafassung verlangt bei jeder Provider-Verbindung eine Einwilligung, die exakt zu demselben User, Tenant, Provider und Capability gehört und den Zweck `provider-connection` hat. Ein allgemeines Einverständnis oder ein Schlüsselbesitz allein reicht nicht. Die Einwilligung kann nach Erstellung nicht auf einen anderen Provider/Zweck umgeschrieben werden. Wird die Einwilligung widerrufen, widerruft der Datenbanktrigger die zugehörige Provider-Verbindung irreversibel. Eine spätere Neuverbindung braucht eine neue Einwilligung und einen neuen Verbindungseintrag.

Der Test `scripts/test-identity-schema.py` prüft falsche Provider-/Capability-Einwilligungen, fehlende BYOK-Verschlüsselungsfelder, Operator-Secret-Referenzen und den automatischen Verbindungswiderruf. Das beweist nur die lokale SQLite-/D1-Schema-Invariante; es implementiert noch keine Consent-Oberfläche, keine Authentifizierung und keinen Provider-Aufruf.

## 14. Verifizierte Kontoaktivierung und Provider-Consent – 17.12.2026

### Verifizierte E-Mail vor Status "active"
Die Tabelle `users` erzwingt nun `account_status <> 'active' OR email_verified_at_ms IS NOT NULL`. Ein Konto ohne bestätigten E-Mail-Zeitstempel kann weder direkt als aktiv eingefügt noch von `pending` auf `active` aktualisiert werden. Dadurch greifen die bestehenden Tenant- und Session-Trigger nur für verifizierte Konten.

Das Schema implementiert noch keinen E-Mail-Versand, Einmal-Link, Rate-Limit, Challenge-Validierungsendpunkt oder Recovery-Prozess. Der Worker muss später den Challenge-Hash einmalig verbrauchen, Ablaufzeit prüfen und den Verifikationszeitpunkt atomar eintragen.

### Exakte Einwilligung jeder Provider-Verbindung
`provider_connections` referenziert jetzt mit einem zusammengesetzten Fremdschlüssel einen Consent desselben Erstellers und Tenants. Vor dem Anlegen muss die Einwilligung exakt `provider_id`, `capability_id` und Zweck `provider-connection` entsprechen und noch aktiv sein. Die Consent-ID ist danach unveränderlich. Wird diese Einwilligung widerrufen, markiert ein Datenbanktrigger die zugehörige Provider-Verbindung als `revoked` und setzt einen Widerrufszeitstempel. Die Verbindung kann nicht reaktiviert werden.

Ein späterer Nutzer-Neuanschluss benötigt eine neue Einwilligung und eine neue Verbindung. Der Consent-Widerruf ist nicht automatisch ein Widerruf des API-Schlüssels beim externen Anbieter; dazu braucht HalDo eine separate, vom Provider unterstützte Revoke-Aktion oder einen klaren Nutzerhinweis.

### Prüfvertrag
`scripts/test-identity-schema.py` prüft jetzt:
- verweigerte Aktivierung ohne E-Mail-Verifizierung;
- Provider-Consent für denselben Owner/Tenant/Provider/Capability;
- Ablehnung eines Consent für den falschen Provider oder die falsche Fähigkeit;
- den automatischen und irreversiblen Widerruf der verknüpften Provider-Verbindung.

Diese Prüfungen belegen Datenbankinvarianten im lokalen SQLite-/D1-kompatiblen Test, keine produktive Registrierung, Consent-UI, Authentifizierung oder Providerverbindung.

## 15. Browserseitige Legacy-Provider-Schlüssel: fail-closed Übergang – 19.12.2026

Der API-Key-Manager der Haupt-Shell bleibt bis zu einer echten zentralen Anmeldung und einem serverseitigen, verschlüsselten Provider-Vault im Nur-Hinweis-Modus:
- Neue Provider-Schlüssel können nicht im Browser eingegeben oder in `localStorage` gespeichert werden; ein Klartext-JSON-Export wird nicht angeboten.
- Der frühere Speicher `haldo_api_keys_v1` wird separat und ohne Ausgabe der Werte geprüft. Ein fehlender/leer interpretierter Datensatz, beschädigtes JSON und ein vom Browser verweigerter Lesezugriff werden unterschieden. Beschädigte oder nicht lesbare Inhalte gelten ausdrücklich nicht als sauberer/leer bestätigter Zustand.
- Das Überschreiben des Legacy-Eintrags verlangt eine ausdrückliche Bestätigung. Abbruch und Speicherfehler lassen den bisherigen Wert bestehen. Die lokale Bereinigung widerruft keinen Provider-Schlüssel beim Drittanbieter.
- Der echte Haupt-Shell-/Chromium-Vertrag prüft jetzt zusätzlich Löschabbruch, `QuotaExceededError`, beschädigtes Legacy-JSON und einen verweigerten `localStorage.getItem`-Aufruf. Die neuen Fälle müssen auf dem jeweiligen aktuellen PR-Head in GitHub Actions laufen; ein grüner Vorgänger-Head wird nicht auf spätere Änderungen übertragen.

- Die getrennte Playwright-Regressionssuite `scripts/test-provider-center-browser.mjs` läuft im Workflow `validate-jarvis-provider.yml` auf der echten HalDo-Haupt-Shell. Sie verwendet synthetische Testwerte und prüft leeren Zustand, Secret-Maskierung, fehlende Eingabe-/Exportflächen, bestätigte/abgebrochene lokale Bereinigung, beschädigtes JSON, verweigerten Speicherzugriff, `QuotaExceededError`, null Provider-/Backend-Netzaufrufe und ungefangene Browserfehler. Sie widerruft keine Provider-Schlüssel beim Drittanbieter.

**Statusgrenze:** Diese UI-/Browserhärtung ist keine Benutzerkonto-, Sitzungs-, Tenant- oder Provider-Backend-Implementierung. Der Worker bleibt fail-closed; keine Live-Provideranfrage und keine produktive Schlüsselverwaltung werden behauptet.


## 16. Session- und Tenant-Kontext: begrenzter Worker-Baustein – 22.12.2026

Der aktuelle Worker-Entwicklungszweig ergänzt zwei serverseitige Bausteine: den read-only Tenant-Kontext `GET /api/haldo/account/v1/tenants/{tenantId}` und den Session-gebundenen Logout `POST /api/haldo/account/v1/session/logout`. Beide leiten die User-ID aus dem gehashten, serverseitig gespeicherten Session-Token ab; der Tenant-Kontext erfordert zusätzlich aktive Membership und aktiven Tenant. Logout verlangt den in der Session hinterlegten CSRF-Hash und widerruft nur diese Session.

Das Tenant-Offboarding liegt additiv in `migrations/0002_tenant_membership_offboarding.sql`. Ein Wechsel von active nach suspended/revoked/invited widerruft nur Tenant-scoped API-Tokens und Consents des betroffenen Mitglieds. Accountweite Sessions und andere Tenant-Mitgliedschaften bleiben getrennt.

**Nicht aktiviert:** keine D1-Bindung in `wrangler.jsonc`, keine provisionierte oder remote migrierte D1-Datenbank, kein Login-/Registrierungs-/Passkey-Endpunkt, keine Session-/CSRF-Ausstellung, keine Logout-UI, keine vollständige Rollen-/Ressourcenautorisierung. Die Worker-Routen antworten ohne D1-Bindung fail-closed mit HTTP 503. Die lokalen D1-/SQLite-Tests und das D1-Testdouble sind Schema-/Vertragsnachweise, keine produktive Tenant-Isolation oder Sicherheitszertifizierung.

## 17. Auth-Ausstellung: verbindliche Implementierungsschranke – 26.12.2026

Der aktuelle Worker kann vorhandene Sessions prüfen, einen Tenant-Kontext lesen und eine Session widerrufen. Er kann noch keine Konten registrieren, E-Mail-Adressen verifizieren, Passwörter prüfen, Passkeys authentifizieren oder Sessions/CSRF-Tokens ausstellen. Das ist eine bewusste Funktionsgrenze und kein fertiger Login.

Die folgenden Account-Routen bleiben bis zur vollständigen Umsetzung ausdrücklich nicht vorhanden: Registrierung, Login, E-Mail-Verifizierung, CSRF-Bootstrap, Passwort-Recovery und Passkey-Login. Der Worker muss unbekannte Routen mit `404 not_found` beantworten; er darf dafür keine D1-Abfrage, Session-Ausgabe oder statische Asset-Antwort auslösen. `scripts/test-cloudflare-worker.mjs` prüft diese Grenze jetzt mit einer aktiven synthetischen Session und einem D1-Testdouble.

### Voraussetzungen vor dem ersten Auth-Write-Endpunkt

1. **Verifizierbarer E-Mail-Versand:** Ein serverseitig gebundener Mail-Transport mit verifizierter Absenderdomain und Secret-Verwaltung muss vorhanden sein. Ein Challenge-Code oder Einmal-Link darf weder im Browser-Response noch in Logs erscheinen. Challenge-Hash, Zweck, Empfängerbindung, kurze Ablaufzeit, Versuchsgrenze und einmaliger atomarer Verbrauch müssen serverseitig geprüft werden. Unbekannte und bekannte E-Mail-Adressen dürfen über Registrierungs- und Recovery-Antworten nicht unterscheidbar werden.
2. **Festgelegte Passwort-Hash-Verträge:** Das Schema erlaubt `argon2id` und `pbkdf2-sha256`, legt aber noch keinen vollständigen Laufzeitvertrag für Salt, Parameter, Hash-Kodierung, Versionswechsel und Verifikation fest. Argon2id darf erst nach Auswahl einer gepflegten, Worker-kompatiblen Implementierung eingesetzt werden. PBKDF2 darf nicht durch stille Parameter-Reduktion oder Algorithmus-Downgrade zum Ausweichpfad werden. Ungültige oder unbekannte Hashformate müssen geschlossen abgelehnt werden.
3. **Abuse-Schutz vor Credential-Prüfung:** Account-, IP-/Netzwerk- und Challenge-Limits müssen atomar und auch bei parallelen Requests greifen. Die Grenzen dürfen nicht nur auf erfolgreiche Logins zählen. Sperren müssen Brute-Force erschweren, ohne durch beliebige Fremdrequests eine dauerhafte Kontosperre zu ermöglichen. Zusätzlich sind Monitoring, einheitliche Fehlerantworten und Tests für verteilte Wiederholungen erforderlich.
4. **Session- und CSRF-Ausstellung im selben erfolgreichen Auth-Vorgang:** Session-ID und unabhängige CSRF-Zufallsreferenz benötigen jeweils mindestens 256 Bit Entropie. D1 speichert nur deren SHA-256-Hashes. Das Session-Cookie ist host-only `__Host-haldo_session` mit `Secure; HttpOnly; SameSite=Lax; Path=/` und ohne `Domain`. Das CSRF-Token wird nur nach erfolgreicher gleich-originiger Anmeldung/Passkey-Assertion ausgegeben, nicht über einen offenen GET-Bootstrap. Ablauf, Widerruf, Rotation, Session-Fixation und Widerruf anderer Sessions bei Credential-Änderungen sind zu testen.
5. **Passkey-Vertrag:** WebAuthn benötigt explizit festgelegte RP-ID und zulässige Origins, einmalige Challenge-Verwendung, User-Verification-Policy, Credential-Besitzprüfung und monotonen Signaturzähler. Die vorhandenen Tabellen und Trigger allein implementieren keine WebAuthn-Prüfung.
6. **Nachweis vor Preview/Produktivbetrieb:** Der vollständige Flow muss gegen lokale D1-Migrationen und danach in einer isolierten Preview mit echten Cookie-/Origin-Grenzen geprüft werden. Erforderlich sind Negativtests für E-Mail-Enumeration, parallele Challenge-Wiederverwendung, Passwort-/Passkey-Brute-Force, Session-Fixation, CSRF, fremde Origins, Mandantenquerzugriff, Sperrung, Recovery, Logout und Kontolöschung. Erst nach Security Review, Backup-/Restore-Prüfung und expliziter Betreiberfreigabe darf eine Produktionsressource eingerichtet werden.

Bis diese Voraussetzungen erfüllt und getestet sind, bleiben Auth-Ausstellung, Registrierung, Recovery, Providerverkehr und Mediengenerierung deaktiviert. Es wird keine Demo-Anmeldung und kein erfolgreicher Login-Status ohne tatsächlich ausgestellte und überprüfte Session angezeigt.

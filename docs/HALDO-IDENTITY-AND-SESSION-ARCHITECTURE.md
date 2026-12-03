# HalDo Identity & Session Architecture – Cloudflare Workers

**Status:** Architekturvorschlag für die nächste Backend-Phase; noch nicht implementiert oder produktiv freigegeben.  
**Zielplattform:** Cloudflare Workers + Static Assets (vom Repository-Eigentümer freigegeben).  
**Grundsatz:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

## 1. Sicherheitsgrenze

Die Kamera-/Blick-/Blinzel-/Gesichts-/Kopf-/Hand-Steuerung aus der HalDo-Control-Spezifikation ist ausschließlich eine Bedienhilfe. Sie ist **kein Login, kein Identitätsnachweis und kein Ersatz für MFA**. Die Anmeldung muss auf einer eigenen Authentifizierung beruhen.

Die aktuelle Worker-Implementierung ist absichtlich fail-closed. Sie stellt Static Assets bereit, lehnt Chat-Requests ohne exakten same-origin `Origin`-Header ab und antwortet für noch nicht eingerichtete Auth-/Provider-Routen mit `503 backend_not_configured`. Es gibt noch keine produktive Benutzeridentität, Sitzung, Passkey-Registrierung oder Provider-Verbindung.

## 2. Empfohlener Start: Passkey-first für das erste HalDo-Konto

Für die erste produktive HalDo-Identität wird Passkey/WebAuthn als bevorzugter Weg empfohlen:

- Der Browser authentifiziert den Nutzer über einen gerätegebundenen Passkey (z. B. Windows Hello oder den Passkey-Manager des Geräts).
- HalDo erhält und speichert keine Gesichtsbilder, Fingerabdrücke oder Geräte-PINs. Die biometrische Prüfung – sofern das Gerät sie verwendet – bleibt im Betriebssystem/Authenticator.
- Serverseitig werden Credential-ID, öffentlicher Schlüssel, Zähler-/Authenticator-Metadaten und Zuordnung zum Konto gespeichert; der private Schlüssel verlässt den Authenticator nicht.
- Mindestens zwei Passkeys oder ein zusätzlicher, separat gespeicherter Wiederherstellungsweg sollen eingerichtet werden, damit ein verlorenes Gerät nicht das Konto unzugänglich macht.
- Eine spätere E-Mail-Anmeldung oder E-Mail-Wiederherstellung ist ein separater Ausbau und setzt einen tatsächlich konfigurierten Mailversand voraus.

Die Bibliothek `@simplewebauthn/server` dokumentiert Kompatibilität mit Cloudflare Workers. Die konkrete Paketversion und ihr Runtime-Verhalten müssen im Projekt-Build/CI festgeschrieben und getestet werden, bevor sie produktiv genutzt wird.

## 3. Origin und Passkey-Domain müssen vor der Registrierung feststehen

WebAuthn bindet Credentials an eine RP-ID und einen Origin. Deshalb darf die produktive Passkey-Registrierung nicht auf einem vorläufigen `workers.dev`-Host starten, wenn später ein anderer kanonischer HalDo-Domainname geplant ist.

- Der bestehende GitHub-Pages-Auftritt bleibt bis zu einer ausdrücklich geprüften Migration unverändert.
- `workers.dev` darf für interne Vorschau-/Integrationstests ohne echte Benutzerregistrierung genutzt werden.
- Vor der ersten echten Registrierung wird ein HalDo-eigener kanonischer Host festgelegt und als RP-ID/Origin in Tests und Worker-Konfiguration fixiert.
- Ein Domainwechsel nach Beginn der Benutzerregistrierung benötigt einen dokumentierten Credential-Migrations-/Neuregistrierungsweg.

## 4. Datenhaltung

Empfohlene Ressource: **Cloudflare D1** für nicht-medizinische Identitäts- und Sitzungsmetadaten. Die D1-Datenbank-ID wird erst nach Erstellung im HalDo-Cloudflare-Konto in `wrangler.jsonc` eingetragen. Keine UUID oder Binding-ID erfinden.

Die erste SQL-Migration wurde als `migrations/0001_identity_sessions.sql` angelegt und wird durch `scripts/test-identity-schema.py` gegen eine SQLite-In-Memory-Datenbank geprüft. Sie ist **noch nicht auf D1 angewendet** und es gibt weiterhin keine D1-Bindung im Worker. Der Test prüft Schema-Constraints, Fremdschlüssel, eindeutige Credential-IDs sowie Einmaligkeits-Übergänge für Challenges und Recovery-Codes. Er ist kein Nachweis einer Cloudflare-Staging- oder Produktionsmigration.

Vorgesehene Tabellen:

| Tabelle | Zweck | Inhalt |
|---|---|---|
| `users` | HalDo-Konten | interne ID, Anzeigename, Status, Rolle, Erstellungs-/Deaktivierungsdatum |
| `webauthn_credentials` | Passkeys | Credential-ID, öffentlicher Schlüssel, Nutzer-ID, Authenticator-/Counter-Metadaten, Widerruf |
| `webauthn_challenges` | einmalige Challenges | gehashte Challenge, Zweck, Nutzerbezug, Ablauf, verbraucht-Zeit |
| `sessions` | Sitzungen | gehashter zufälliger Session-Token, Nutzer-ID, CSRF-Token-Hash, Ablauf, Widerruf, letzte Aktivität |
| `recovery_codes` | Notfall-Wiederherstellung | nur gehashte, einzeln einmal verwendbare Codes und Verbrauchszeit |
| `auth_rate_limits` | Missbrauchsschutz | begrenzte Zähler/Fenster und Sperrzeit; keine Klartext-Geheimnisse |

D1 speichert **keine** Provider-API-Schlüssel, Passwörter im Klartext, Gesundheitsakten, Audio-/Gesichts-/Landmark-Daten oder private Passkey-Schlüssel.

Die bestehende Arztbuch-Vault-Verschlüsselung bleibt ein eigenständiger Schutzmechanismus. Echte Patientendaten werden nicht automatisch durch das neue Login hochgeladen oder in D1 kopiert.

## 5. Sitzungs- und CSRF-Vertrag

Empfohlener Startvertrag (Details vor Implementierung in Tests festschreiben):

- Nach erfolgreicher WebAuthn-Prüfung erzeugt der Worker mit `crypto.getRandomValues()` einen hochentropischen, undurchsichtigen Session-Token.
- Der Browser erhält ihn ausschließlich als Cookie `__Host-haldo_session` mit `Secure; HttpOnly; SameSite=Lax; Path=/`; kein `Domain`-Attribut und keine Ablage in `localStorage`.
- D1 speichert nur den Hash des Session-Tokens, niemals den Cookie-Wert. Logout und Kontosperrung widerrufen die serverseitige Sitzung.
- Absolutes und inaktives Sitzungs-Timeout werden getrennt erzwungen. Sitzungserneuerung rotiert Session- und CSRF-Token.
- Ein CSRF-Token ist sitzungsgebunden, wird dem angemeldeten Client ausschließlich über einen same-origin Session-Endpunkt ausgegeben und im Browser nur im Arbeitsspeicher gehalten. Zustandsändernde Requests senden es als `X-CSRF-Token`.
- Für jede zustandsändernde Route werden exakter `Origin`, Session, CSRF und Berechtigung serverseitig geprüft. Keine permissive CORS-Freigabe.
- Identitäts- und Rolleninformationen werden ausschließlich aus der validierten Sitzung geladen; niemals aus frei gesetzten Browser-Headern oder JSON-Feldern übernommen.

## 6. Worker Secrets und Provider-Schutz

Provider-Keys und Session-/Bootstrap-Geheimnisse werden ausschließlich als Cloudflare Worker Secrets oder in einer geeigneten Secrets Store-Bindung hinterlegt. Nicht-sensitive Konfiguration darf als `vars` geführt werden. Secrets gehören nicht in `wrangler.jsonc`, GitHub-Commits, HTML, Browser-JavaScript, URLs, Logs oder Exporte.

Die erste Owner-Registrierung kann nach eigener Sicherheitsprüfung über ein einmaliges `HALDO_OWNER_ENROLLMENT_TOKEN`-Secret freigeschaltet werden. Dieses Token wird nie in den Quellcode geschrieben, nur gehasht verglichen, nach erfolgreicher Erstregistrierung gesperrt/entfernt und ist nicht gleichbedeutend mit einer dauerhaften Admin-Session.

Jarvis Provider-Calls bleiben bis zum erfolgreichen Abschluss von Auth, Session, CSRF, Origin, Berechtigungsprüfung, Provider-Allowlist, Rate-Limits, Timeout und Secret-Redaction deaktiviert.

## 7. Geplante Routen (nicht implementiert)

- `GET /api/haldo/auth/options` – WebAuthn-Registrierungs-/Anmeldeoptionen mit kurzlebiger Challenge.
- `POST /api/haldo/auth/register/verify` – Besitznachweis und einmalige Owner-Registrierung prüfen.
- `POST /api/haldo/auth/login/verify` – WebAuthn-Assertion prüfen und Sitzung ausstellen.
- `GET /api/haldo/session` – aktuellen Sitzungsstatus und flüchtiges CSRF-Token für angemeldete Clients liefern.
- `POST /api/haldo/logout` – CSRF-/Origin-geschützter Logout und serverseitiger Sitzungswiderruf.
- `GET /api/haldo/jarvis/v1/health` und `POST /api/haldo/jarvis/v1/chat` – erst nach vollständiger Auth-/Provider-Freigabe.

Die vorhandene Jarvis-Clientroute bleibt bis dahin `not-configured`.

## 8. Pflichtprüfungen vor Live-Freigabe

1. WebAuthn-Challenge: Ablauf, Zweckbindung, Replay, falscher Origin/RP-ID und ungültige Signatur.
2. Credential-Lebenszyklus: Doppelregistrierung, Widerruf, Zähler-/Authenticator-Metadaten und mehrere Passkeys.
3. Session: fehlendes, manipuliertes, abgelaufenes und widerrufenes Cookie; paralleler Logout; absolute und Idle-Timeouts; Rotation.
4. CSRF/Origin: fehlendes/falsches/replayed CSRF, fehlender/fremder Origin, same-origin POST.
5. Zugriff: Rollenprüfung für jede API-Funktion; Identität darf nicht über Clientdaten gefälscht werden.
6. Missbrauch: Rate-Limit, Challenge-Flut, zu große Bodies, wiederholte Fehlversuche und sichere Sperr-/Wartezeiten.
7. Datenschutz: keine Secrets, Cookies, Challenges, Passkey-Privatschlüssel, Gesundheitsdaten oder Audioinhalte in Logs/Browser-Speicher.
8. Betrieb: vorhandener SQLite-Vertragstest plus echte `wrangler d1 migrations apply --local`-Prüfung; danach separate D1-Staging-Migration, Backup/Restore und Widerruf aller aktiven Sitzungen.
9. Provider: fehlendes Secret, falscher Provider, 401/403/429/5xx, Timeout, Redirect und ungültige JSON-Antwort.
10. Regression: bestehende HalDo-Hauptseite, Jarvis, Arztbuch-Tresor, Musik-/Videostudio, App-Launcher und Kontrolllayer bleiben funktionsfähig.

## 9. Noch offen / nicht behauptet

- Die SQL-Migration `migrations/0001_identity_sessions.sql` existiert und besteht den lokalen SQLite-Schema-Vertragstest; sie wurde noch nicht auf D1 angewendet.
- Kein D1-Datenbankobjekt angelegt oder an den Worker gebunden.
- Kein kanonischer HalDo-Custom-Domain-/RP-ID-Entschluss getroffen.
- Kein Owner-Passkey, keine echten Benutzerkonten und keine Sitzung registriert.
- Keine Enrollment-/Session-/CSRF-Route implementiert.
- Keine Cloudflare Secrets gesetzt.
- Kein Worker deployed und keine GitHub-Pages-Umstellung vorgenommen.
- Kein Patientendaten-Upload und kein Provider-Call aktiviert.

**Abnahmeregel:** Ein erfolgreiches WebAuthn-/Session-Mockup ersetzt keinen echten Origin-/D1-/Browser-/Gerätetest. Erst wenn die Negativprüfungen auf einer bereitgestellten Staging-Instanz bestanden sind, darf die Login-Funktion für echte Konten freigegeben werden.

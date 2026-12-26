# HalDo Cloudflare Worker – Backend foundation and public asset boundary

**Snapshot:** 17.12.2026  
**Base:** main after PR #281, commit b64cf484c0607bd8f5785e79930b2d4bdfaa8ae1  
**Status:** Worker scaffold exists in the repository. This change hardens its asset boundary and adds CI validation. It does not activate a backend or deploy the site.

## 1. What is actually present

The current repository already contains:

- **worker/index.js**: Cloudflare Worker entrypoint.
- **wrangler.jsonc**: Workers Static Assets configuration with the ASSETS binding and Worker-first routing for /api/*.
- **.assetsignore**: public-asset filter.
- **scripts/test-cloudflare-worker.mjs**: local Worker contract test.

The Worker delegates non-API requests to env.ASSETS.fetch(). The Jarvis and Music routes deliberately fail closed:

- GET /api/haldo/jarvis/v1/health returns HTTP 503 with not_configured.
- POST /api/haldo/jarvis/v1/chat requires an exact same-origin Origin header and otherwise returns 403. Even with the correct origin, it returns 503 and does not read the request body.
- GET /api/haldo/music/v1/health returns HTTP 503 with service=haldo-music-provider and not_configured.
- POST /api/haldo/music/v1/lyrics requires an exact same-origin Origin header and remains HTTP 503; no dedicated text-only Lyrics Writer is connected.
- POST /api/haldo/music/v1/songs requires exact same-origin Origin, an already-issued active session and the matching CSRF hash. When D1 is not bound, it returns HTTP 503 without reading the body. When D1 is present, the route delegates to the authenticated Music job API, which remains fail-closed unless every provider, Queue, storage, keyring and quota setting is present.
- GET /api/haldo/music/v1/jobs/{jobId} and /result are owner/membership-scoped through the authenticated session; they remain unavailable without D1. Read-only GETs allow a missing Origin header but reject an explicitly foreign one.
- Unsupported methods return 405. Unknown API routes return 404. API requests never fall through to static assets.

The Music job API groundwork now authenticates an existing session, verifies CSRF for submissions, validates an active tenant membership and verified ACE-Step grant/model allowlist, encrypts prompts/lyrics, enforces idempotency and configured tenant limits, and serves output only from the private media binding. This is source/test code only; it does not create sessions, provision Cloudflare resources, call the provider in CI, or activate live generation. The dedicated Lyrics route is still unavailable, and the browser Music Studio is not yet wired to `window.HalDoServices.music`.

The current `index.html` loads `js/haldo-jarvis-provider.js`, but has no reviewed account login/session issuer or CSRF bootstrap. `wrangler.jsonc` still has no production D1, Queue, scheduled trigger or R2 bindings. The Worker therefore remains unavailable for live hosted generation and no production deployment is being made.

## 2. Asset boundary correction

The static-assets directory is the repository root. The prior .assetsignore excluded documentation, GitHub metadata, the Worker source, local tooling and old page snapshots, but it did not exclude the Arztbuch SQL schema at database/arztbuch-schema-v1.sql.

The updated filter additionally excludes:

- SQL schema and migration files (*.sql, migrations/);
- Python source and bytecode (*.py, *.pyc, __pycache__/, .pytest_cache/);
- local database files (*.db, *.sqlite, *.sqlite3);
- private key/certificate file extensions;
- the .assetsignore and .gitignore control files themselves.

The filter deliberately does not exclude the whole scripts/ directory. HalDo still uses runtime worker files there, including scripts/zip-js-opfs-worker.mjs. Music Studio's portability worker is under its canonical app path HalDo/apps/music-studio-pro/workers/. Canonical Music and Video modules are under HalDo/apps/; old root-level paths are not valid for the current main tree.

The test checks both sides of this boundary using Git's ignore matcher: internal/schema/test files must be excluded, while required Jarvis, Anatomy, Music, Video and ZIP runtime files must remain available. It also checks every local script referenced by index.html.

## 3. Asset-size and count gate

Cloudflare documents .assetsignore as using the same pattern format as .gitignore:
https://developers.cloudflare.com/workers/static-assets/binding/

Current Cloudflare limits document 20,000 static asset files per Worker version on Workers Free, 100,000 on Workers Paid, and 25 MiB per individual static asset:
https://developers.cloudflare.com/workers/platform/limits/

The CI test computes the actually non-ignored tracked asset list, checks the count against the Free limit, and rejects any individual public asset over 25 MiB. It also runs Wrangler in --dry-run mode to validate the real asset manifest without deploying.

## 4. What is intentionally not done

- No changes to the current GitHub Pages URL or DNS.
- No production or workers.dev deployment.
- No deployment workflow that could publish automatically.
- No Cloudflare account, token or provider secret is added to the repository.
- No user login, identity/session implementation, CSRF lifecycle, rate-limit or backend provider is enabled.
- No D1 migration is applied.

Any future provider key must be stored as a Cloudflare Worker Secret, not as browser data or plaintext Wrangler vars:
https://developers.cloudflare.com/workers/configuration/secrets/

## 5. Required gates before real Jarvis backend traffic

1. Decide and verify the canonical Worker hostname and the deliberate GitHub Pages-to-Worker origin migration; do not silently redirect the existing public site.
2. Implement server-side identity and short-lived sessions with logout/revocation.
3. Issue and validate session-bound CSRF tokens and validate Origin on state-changing requests.
4. Add rate limits, bounded request/message sizes, provider/model allowlists and timeout/error handling.
5. Store provider keys only in Cloudflare Worker Secrets.
6. Test session expiry, logout, CSRF failures, foreign origins, replay, rate limits, upstream failures, and absence of secrets in browser responses/logs.
7. Deploy only after explicit account-secret setup, reviewed asset manifest, preview validation and deliberate operator approval.

**Release statement:** The Worker remains a fail-closed scaffold. Passing its route and asset tests is not proof of an authenticated Jarvis backend or a live Cloudflare deployment.

## 6. Multi-User-Login, Provider-Vault und API-Gateway – verbindlicher Folgeumfang

Der Worker bleibt bis zum Abschluss der Auth-/Session-/CSRF-/Tenant-/Secret-Vault-Phasen fail-closed. Vor einem echten Providerverkehr zusätzlich erforderlich:
- Identitäts- und Tenant-Datenmodell mit serverseitig validierten Rollen/Mitgliedschaften;
- sichere Registrierung, Login, Sessionablauf, Logout/Widerruf, Recovery und MFA/Passkeys;
- sitzungsgebundener CSRF-Token, Origin-/Replay-Schutz, Rate Limits und Request-Bounds;
- D1 oder ein gleichwertiger serverseitiger Metadatenspeicher mit durchgängiger Tenant-Prüfung;
- verschlüsselter BYOK-Vault, Betreiber-Secrets nur in Cloudflare Worker Secrets/Secret Store und HalDo-interne API-Tokens als Hash mit Scopes;
- Audit-/Usage-/Quota-/Kostenlimits und Provider-/Modell-Allowlist;
- private Medienablage mit Zugriffskontrolle, keine öffentlichen Rohbilder/Voice-Embeddings;
- Zwei-Tenant-Negativtests, Secret-Redaktion, Session-/CSRF-/Replay-/Quota-/Recovery-/Deletion-Tests.

Der statische GitHub-Pages-Origin darf nicht stillschweigend auf eine neue Worker-Domain umgestellt werden. Login/Provider-Verkehr darf erst nach geprüftem Origin-/Cookie-/CSRF-Konzept freigeschaltet werden.
Vollständiger Zielvertrag: docs/HALDO_MULTI_USER_API_PLATFORM_MASTERPLAN.md.

## 7. D1 Identity-/Provider-Schema – erster kontrollierter Entwurf (17.12.2026)

Im Feature-Branch `feat/haldo-account-api-platform-20261217` liegt die erste D1-/SQLite-kompatible Migration unter `migrations/0001_identity_sessions.sql`. Sie beschreibt Nutzerkonten, Passwort-Hash-Metadaten, Passkeys, Einmal-Challenges, Tenants/Memberships, widerrufbare Sessions mit Hashwerten, Consents, verschlüsselte BYOK-Verbindungen, Betreiber-Secret-Referenzen, gehashte interne HalDo-API-Tokens, private Medienmetadaten, Usage-Ledger und Audit-Ereignisse.

Die BYOK-Zeilen verlangen strukturell AES-256-GCM-Ciphertext, einen gewrappten Datenverschlüsselungsschlüssel, einen 12-Byte-Nonce und eine Schlüsselversion. Betreiberzugänge enthalten nur einen Secret-Binding-Verweis. Die Migration enthält kein Feld für einen Klartext-Provider-Key. Interne HalDo-Tokens werden als 32-Byte-Hash gespeichert; der Rohwert soll nur einmal bei der Ausgabe erscheinen.

`scripts/test-identity-schema.py` führt die Migration in einer lokalen In-Memory-SQLite-Datenbank aus und prüft Tabellen, Fremdschlüssel, eindeutige E-Mail-Adressen, Rollen, Session-/API-Token-Hashes, die Verschlüsselungsfelder, Operator-Secret-Referenzen und Usage-Idempotenz. Die Cloudflare-Worker-CI führt diesen Vertragstest zusätzlich zu den bisherigen Fail-Closed- und Assettests aus.

**Wichtig – noch nicht produktiv:** Die Migration wird nicht angewendet. `wrangler.jsonc` enthält weiterhin keine D1-Bindung oder Datenbank-ID; es gibt keine Registrierung, Passwortprüfung, Passkey-Challenge, Sessionausgabe, CSRF-Ausstellung/-Prüfung, Tenant-Autorisierung, R2-Medienablage oder Secret-Vault-Laufzeit. Der Worker bleibt auf HTTP 503 für nicht eingerichtete Auth-/Provider-Routen. Die Schema-Constraints allein sind kein Beweis für Tenant-Isolation oder Verschlüsselung im laufenden Dienst.

## 8. Identity-/Voice-Profile und private Medienbeziehungen

Die aktuelle Schemafassung ergänzt `identity_profiles` und `voice_profiles`:
- Originalporträts und abgeleitete 2D-/3D-/Android-/Cyborg-/Roboter-/Hologramm-/Golden-Angel-Varianten bleiben im privaten Medienobjekt desselben Tenant-/User-Paares.
- Sprach-, Gesangs-, Dubbing- und Live-Assistant-Stimmprofile sind getrennte Datensätze. Eine Sprechstimme ist kein Nachweis für eine singende Stimme.
- Jede Profilanlage referenziert eine passende Einwilligung. Geteilte Profile benötigen zusätzlich eine eigene Sharing-Einwilligung.
- Composite Foreign Keys binden Medien, Einwilligung und Provider-Verbindung an denselben Besitzer; weitere Nutzer dürfen nicht auf fremde Foto-/Audio-/Provider-Referenzen verweisen.
- Der Test prüft doppelte Default-Profile und fremde Medien-/Provider-Beziehungen.

Noch nicht vorhanden sind Upload-/Delete-Endpunkte, R2-Bucket-/Lifecycle-Konfiguration, echte Verifizierung des Stimm-Eigentümers, Profil-UI, signierte Download-URLs oder die tatsächliche Mandantenautorisierung im Worker. Das Schema ist nicht angewendet.

## 9. Schema-Härtung: Owner-Mitgliedschaft und Consent-Lifecycle (17.12.2026)

Die aktuelle Branch-Migration ergänzt über einfache Fremdschlüssel hinaus Datenbanktrigger:

- Tenant-Erstellung erzeugt automatisch die aktive Owner-Mitgliedschaft; der Tenant-Owner muss ein aktives Konto sein.
- Owner-Wechsel, Löschen, Demotion oder Suspendierung der Owner-Mitgliedschaft werden in diesem Schemaentwurf zurückgewiesen.
- Tenant-scoped Consents benötigen die passende Tenant-Mitgliedschaft.
- Identity- und Voice-Profile benötigen je nach Anlage-/Sharing-Zweck eine gültige, benutzer-/tenantgebundene Einwilligung. Revoke der Quell-Einwilligung deaktiviert Profile; Revoke der Sharing-Einwilligung entfernt die Freigabe und setzt das Profil zurück auf privat.
- Neue Sessions sind auf aktive Nutzer beschränkt. Ein Wechsel zu suspended/deletion_pending/deleted widerruft offene Sessions.
- `connection_status='verified'` braucht einen `last_tested_at_ms`-Zeitstempel.

Die Python-/SQLite-Prüfung wurde um entsprechende Positiv-/Negativfälle erweitert. Die Prüfung muss auf dem aktuellen PR-Head noch erfolgreich durchlaufen; ein bestandener SQLite-Test würde weiterhin keine Live-Worker-Authentifizierung, D1-Bindung oder Runtime-Tenant-Isolation beweisen.

Die Migration verlangt außerdem gültige JSON-Strukturen (Array-/Objektform je Feld), einen 32-Byte-Hash für optionale Challenge-Ziele und einen syntaktisch gültigen kleingeschriebenen SHA-256-Textwert für private Medien. Der SQLite-Test fügt ungültige JSON- und Hashwerte gezielt ein und erwartet Datenbankablehnung. D1 dokumentiert die Unterstützung seiner SQLite-JSON-Erweiterung; die tatsächliche Worker-/D1-Migration bleibt bis zur Einrichtung einer echten Datenbank unapplied. (Cloudflare D1 SQL API: https://developers.cloudflare.com/d1/sql-api/sql-statements/)

Die Membership-Trigger gelten nun auch beim UPDATE: Reassignment von Tenant/User ist gesperrt und eine Mitgliedschaft kann bei inaktivem Konto nicht wieder auf active gesetzt werden. Der Worker muss die Rolle und den Membership-Status bei jedem Request trotzdem aus der authentifizierten Session serverseitig neu prüfen.

### Unveränderlichkeit und Widerruf
Challenge-Konsum, Passkey-Identität, Session-Identität, Consent-Zweck, Provider-Verbindungsidentität, API-Token-Identität und private Medienzuordnung sind in der Migration gegen nachträgliche Mutation abgesichert. Widerrufene Sessions, Provider-Verbindungen, API-Tokens, Consents, Profile und gelöschte Medienmetadaten können nicht per UPDATE reaktiviert werden. Profile behalten ihren Nutzer-/Tenant-Bezug und die ursprünglichen Portrait-/Audioquellen. Rotation oder Wiederherstellung brauchen neue, explizite, auditierte Workflows; ein Rücksetzen des alten Datensatzes ist kein zulässiger Weg.

## 10. Wrangler-D1-Migrationstest ohne Remote-Deployment

Der Worker-Workflow führt jetzt nach dem Python-/SQLite-Vertragstest auch einen echten Wrangler-D1-Migrationslauf mit temporärer CI-Konfiguration und explizitem --local aus. Danach wird PRAGMA foreign_key_check ausgeführt. Die Testkonfiguration enthält eine synthetische UUID und wird nach dem Job entfernt. Der existierende Produktiv-Worker erhält weiterhin keine D1-Bindung; es wird keine Cloudflare-Datenbank erstellt oder remote verändert.

SQL-Migrationen erhalten über .gitattributes LF-Zeilenenden. Das ist bei Trigger-Migrationsdateien wichtig, weil Cloudflare-D1s trigger-aware Migration-Splitting von den BEGIN/END-Markern und den Zeilenenden abhängt.


## 11. Tenant-Offboarding: tenantgebundene Grants beim Membership-Widerruf

Die neue additive Migration `migrations/0002_tenant_membership_offboarding.sql` reagiert auf den Wechsel einer aktiven Tenant-Mitgliedschaft zu `suspended`, `revoked` oder `invited`:

- API-Tokens, die der betroffene User in genau diesem Tenant angelegt hat, erhalten einen Widerrufszeitstempel.
- Tenant-scoped Consents desselben Users werden widerrufen. Der bestehende Consent-Lifecycle deaktiviert dadurch die verknüpften Provider-Verbindungen und Identity-/Voice-Profile.
- Accountweite Sessions und Mitgliedschaften desselben Users in anderen Tenants bleiben unberührt.
- Reaktivierung oder erneute Einladung stellt alte Tokens, Consents, Provider-Verbindungen oder Profile nicht wieder her; ein Neuanschluss benötigt neue, auditierte Grants.

Der Python-/SQLite-Vertragstest führt alle SQL-Dateien in `migrations/` in lexikographischer Reihenfolge aus. Der Cloudflare-Worker-Workflow wendet dieselben Migrationen zusätzlich mit einer temporären Konfiguration auf einer lokalen Wrangler-D1-Datenbank an und führt danach `PRAGMA foreign_key_check` aus. Es wird keine Remote-Datenbank verändert.

## 12. Read-only Tenant-Kontext: erste Request-Time-Prüfung

Der Worker enthält einen bewusst schmalen Leseendpunkt:

- `GET /api/haldo/account/v1/tenants/{tenantId}`
- Verlangt einen exakten Same-Origin-`Origin`-Header und genau ein syntaktisch gültiges `__Host-haldo_session`-Cookie.
- Hashes den opaken Session-Token mit SHA-256 und sucht ausschließlich den Hash in D1. Session muss unrevoked, unexpired und dem aktiven Userkonto zugeordnet sein.
- Die User-ID stammt ausschließlich aus der validierten Session-Zeile. Die vom Client gewählte Tenant-ID ist nur ein Suchparameter, kein Berechtigungsnachweis.
- Die zweite D1-Abfrage verlangt aktive Membership des authentifizierten Users und einen aktiven Tenant. Unbekannte und nicht autorisierte Tenant-IDs antworten beide mit 404.
- Antwort enthält nur Tenant-ID, Typ, Anzeigename und aktuelle Mitgliedsrolle. Antworten sind `no-store`; keine Session- oder Credential-Werte werden zurückgegeben.

Der Worker-Vertragstest nutzt ein synthetisches D1-Testdouble und prüft Query-Prädikate, Bind-Parameter, Same-Origin-Rejection vor D1-Zugriff, fehlende/fehlerhafte/duplizierte Cookies, abgelaufene/revoked Sessions, inaktive Konten, Cross-User-Tenant-IDs, inaktive Memberships/Tenants, HTTP-Methoden, Backendfehler und fehlenden Static-Asset-Fallthrough.

## 13. Session-gebundener Logout und CSRF-Widerruf

Zusätzlich unterstützt der Worker den eng begrenzten Baustein:

- `POST /api/haldo/account/v1/session/logout`
- Verlangt exakten Same-Origin-`Origin`, aktive `__Host-haldo_session` und einen CSRF-Token in `X-HalDo-CSRF`.
- CSRF wird gegen den in der Session gespeicherten SHA-256-Hash geprüft. Revoked wird nur die `session_id` und `user_id`, die zuvor aus der validierten Session-Zeile gelesen wurden.
- Erfolg liefert `no-store` JSON und leert das Cookie mit `Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`; kein Domain-Attribut wird gesetzt.
- Tests prüfen erfolgreichen Logout, dass der widerrufene Cookie keinen Tenant-Kontext mehr lesen kann, sowie fehlende/falsche CSRF- und Origin-Werte, falsche Methoden und D1-Ausfälle.

**Freigabegrenze:** `wrangler.jsonc` hat weiterhin keine D1-Bindung. Es gibt keine bereitgestellte Datenbank, keine remote angewendete Migration, keinen Login-/Registrierungsendpunkt, keine Session-Ausstellung, keinen CSRF-Token-Bootstrap und keine UI-Logout-Aktion. Ohne D1-Bindung antworten die neuen Account-Routen mit HTTP 503. Das ist noch kein vollständiges Login-System, keine produktive Tenant-Isolation und keine Write-/Ressourcenautorisierung. Jarvis und Music bleiben fail-closed.


## 14. Authenticated Music job API groundwork (26.12.2026)

The branch adds `worker/media-job-api.js` and connects the existing Music routes in `worker/index.js` to it. The API reuses the already-reviewed D1 job ledger, transactional outbox, envelope-crypto module and ACE-Step Queue consumer. It adds no second user store, job queue or media library.

The submission route checks an existing active session and session-bound CSRF token before consuming the bounded request body. It verifies active tenant membership (owner/admin/member only), a verified operator-secret ACE-Step connection, active consent and an approved model. It encrypts the submitted song data, stores only a hashed idempotency key, rejects key reuse with different content, and inserts through one conditional D1 statement with configured estimated-cost, daily-job and active-job limits. Status and MP3 result reads are restricted to the authenticated job owner and active tenant membership. Safe GETs may omit Origin, but an explicitly foreign Origin is rejected. The result is streamed from private R2 only, with no-store headers.

The optional server-owned `HALDO_CULTURAL_FORM_POLICY_JSON` format uses `protectedFormIds` and `approvedFormIds`. Any protected form is rejected unless the exact ID is present in both arrays; a browser-supplied approval value is not trusted. The daily estimated-cost reservation is not a final provider charge. Minute/IP rate limiting, final usage-ledger reconciliation, browser polling/import integration and a dedicated Lyrics Writer remain separate work.

**No activation:** `wrangler.jsonc` still contains no D1/Queue/R2 bindings or scheduled trigger. A reviewed login/session issuer and CSRF bootstrap do not yet exist. Provider/keyring/model/quota secrets are not provisioned. The local CI contract test uses fake D1 and synthetic R2 audio, not an actual ACE-Step server. The Worker is not deployed or enabled for live generation.


The Music submit path additionally requires explicit `HALDO_MEDIA_GENERATION_ENABLED=true` and `HALDO_MEDIA_QUEUE_DISPATCH_ENABLED=true` Worker variables. The repository does not configure either flag; bindings and secrets alone are not sufficient to accept a song job.

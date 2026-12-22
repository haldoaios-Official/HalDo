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
- POST /api/haldo/music/v1/lyrics and /api/haldo/music/v1/songs require an exact same-origin Origin header and otherwise return 403. Even with the correct origin, each returns HTTP 503 and does not read the request body.
- Unsupported methods return 405. Unknown API routes return 404. API requests never fall through to static assets.

The Music routes define a stable, fail-closed boundary for a future Lyrics/Audio backend. They do not authenticate a user, validate CSRF, issue sessions, call ACE-Step or any other provider, or mount window.HalDoServices.music. The browser Song Studio therefore remains disabled for provider generation until the complete authenticated backend and provider adapter are deployed and verified.

The current index.html loads js/haldo-jarvis-provider.js, but has no provider endpoint or CSRF meta tags. The client therefore remains not-configured and does not contact a provider. No login, server-side session, CSRF-token issuer/validator, D1 binding, provider call or production Worker deployment is implemented by this scaffold.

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

Die D1-/SQLite-kompatible Migration dieses Repositorys liegt unter `migrations/0001_identity_sessions.sql`. Sie beschreibt Nutzerkonten, Passwort-Hash-Metadaten, Passkeys, Einmal-Challenges, Tenants/Memberships, widerrufbare Sessions mit Hashwerten, Consents, verschlüsselte BYOK-Verbindungen, Betreiber-Secret-Referenzen, gehashte interne HalDo-API-Tokens, private Medienmetadaten, Usage-Ledger und Audit-Ereignisse.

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

Die aktuelle Repository-Migration ergänzt über einfache Fremdschlüssel hinaus Datenbanktrigger:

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

## 11. Tenant-Offboarding: tenantgebundene Grants bei Membership-Widerruf stilllegen

Die D1-/SQLite-Migration ergänzt einen Schema-Trigger für den Übergang einer aktiven Tenant-Mitgliedschaft zu `suspended`, `revoked` oder `invited`:

- HalDo-API-Tokens des betroffenen Users in genau diesem Tenant erhalten einen irreversiblen Widerrufszeitstempel.
- Tenant-scoped Einwilligungen desselben Users werden widerrufen. Der bestehende Consent-Lifecycle widerruft dadurch die verknüpften Provider-Verbindungen und deaktiviert die dazugehörigen Identity-/Voice-Profile; Freigaben werden privat gesetzt.
- Eine Mitgliedschaft in einem anderen Tenant und die accountweite Session werden bewusst nicht widerrufen. Der Worker muss bei **jeder** geschützten Anfrage weiterhin Userstatus, aktuelle Tenant-Mitgliedschaft, Rolle, Tenantstatus, App-Scope und Ressourceneigentum aus der validierten Session serverseitig prüfen.
- Eine erneute Einladung oder Reaktivierung der Membership reaktiviert keine alten API-Tokens, Consents, Provider-Verbindungen oder Profile. Neuanschluss und erneute Freigabe müssen neue, auditierte Vorgänge sein.

Der lokale SQLite-/Wrangler-D1-Vertragstest prüft zwei Tenants desselben synthetischen Testusers und alle drei Offboarding-Zustände `suspended`, `revoked` und `invited`: Die Übergänge widerrufen nur die API-Tokens, Provider-Verbindungen und Consent-Grants in Tenant 1; Session und Token in Tenant 2 bleiben unangetastet. Eine spätere Reaktivierung stellt die widerrufenen Grants nicht wieder her.

**Wichtige Grenze:** Das ist Defense-in-Depth im noch nicht angewendeten Schemaentwurf. Es gibt weiterhin keine produktive D1-Bindung, keine Auth-/Session-Laufzeit und keine Worker-Autorisierung. Der Worker bleibt fail-closed; der Test beweist keine produktive Tenant-Isolation.

## 12. Read-only tenant-context guard – first request-time authorization layer (21.12.2026)

The Worker now contains a deliberately narrow read-only route:

- `GET /api/haldo/account/v1/tenants/{tenantId}`
- Requires the exact same-origin `Origin` header and a single syntactically valid `__Host-haldo_session` cookie.
- Hashes the opaque session token with SHA-256 and looks up only the hash in D1. The session query requires an unrevoked, unexpired session and an active user account.
- Derives `user_id` only from the matched server-side session row. The client-supplied tenant ID is only a lookup selector, never an authorization claim.
- The second D1 query requires an active membership for that authenticated user and an active tenant. Unknown and unauthorized tenant IDs both return 404.
- Returns only the tenant ID, type, display name and the current membership role. Responses are `no-store`; no credential or session value is returned.

The Worker CI tests this route with a D1 test double and checks the query predicates and bind parameters, same-origin rejection before database access, missing/malformed/duplicate cookies, invalid sessions, cross-user tenant IDs, revoked membership, suspended tenants, method handling, backend errors and absence of static-asset fall-through.

**Still deliberately not live:** `wrangler.jsonc` has no D1 binding; this branch has no provisioned D1 database, applied remote migration, login/registration route, session issuer, cookie-setting response or logout/revocation UI. A valid session must already exist in D1 before this route can return tenant data. Without the D1 binding it responds with HTTP 503. The route does not establish a complete login system, CSRF-token lifecycle, write authorization, resource-level permissions, production tenant isolation or a deployed backend. Jarvis and Music routes remain fail-closed.

Before enabling a D1 binding, add and independently test the complete session-issuance and CSRF-token bootstrap flow, a user-facing logout integration, role-specific action permissions, resource ownership checks, deployment origin/cookie policy, real two-user/two-tenant D1 tests and a reviewed staging deployment. The session-bound logout handler is only a server-side revocation building block. The in-memory D1 test double is contract evidence only, not a penetration test or a substitute for a real Cloudflare D1 integration test.

## 13. Session-bound logout and CSRF revocation guard (21.12.2026)

The Worker now also supports:

- `POST /api/haldo/account/v1/session/logout`
- Requires the exact same-origin `Origin` header and the authenticated `__Host-haldo_session` cookie.
- The active session query retrieves the stored `csrf_token_hash`. The caller supplies its CSRF token only in `X-HalDo-CSRF`; the Worker SHA-256-hashes it and compares the 32-byte value without an early-exit byte comparison.
- A successful request revokes only the `session_id` and `user_id` already obtained from the authenticated session row, with a conditional update that requires the session to remain unrevoked and unexpired. It does not accept a session ID or user ID from the request.
- Success returns `no-store` JSON and expires the `__Host-haldo_session` cookie using `Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`; no Domain attribute is set.
- Worker tests verify valid logout, that the revoked cookie can no longer read tenant context, and that missing/malformed/mismatched CSRF, foreign/origin-less requests, missing sessions, wrong methods and D1 failures do not perform an unauthorized revocation.

**Still deliberately not live:** there is no D1 binding, provisioned database, login/session issuer, CSRF-token issuer, UI logout action or remote migration. The CSRF header can only be obtained from a future reviewed login/session bootstrap flow. Without the D1 binding this route remains HTTP 503. This does not complete account authentication or production tenant isolation; Jarvis and Music remain fail-closed.


## 14. Separater Account-/Tenant-Contract auf dem aktuellen Main – 22.12.2026

Der Worker enthält zusätzlich einen eng begrenzten, fail-closed Account-Kontext:
- `GET /api/haldo/account/v1/tenants/{tenantId}` prüft einen einzelnen `__Host-haldo_session`-Cookie, hasht das opaque Session-Token serverseitig, ermittelt User und Session ausschließlich aus D1 und prüft die aktive Mitgliedschaft des Users im angegebenen aktiven Tenant.
- `POST /api/haldo/account/v1/session/logout` verlangt dieselbe Origin, die bestehende Session und einen gegen den gespeicherten SHA-256-CSRF-Hash geprüften Header. Widerrufen wird nur die authentifizierte Session; die Host-only-Cookie wird abgelaufen gesetzt.
- Ohne D1-Binding liefern die Routen `503 backend_not_configured`. Fehlende oder ungültige Session-/Origin-/CSRF-Daten werden abgewiesen. Unbekannte und fremde Tenants liefern dieselbe 404-Antwort.
- Der Membership-Offboarding-Trigger widerruft API-Tokens und Consent-Grants nur im betroffenen Tenant für die betroffene User-ID. Die kontoweite Session und Memberships in anderen Tenants bleiben davon unberührt. Die vorhandenen Consent-Trigger deaktivieren abhängige Provider-/Identity-/Voice-Grants; Reaktivierung stellt alte Grants nicht wieder her.

Der neue Workflow `.github/workflows/validate-account-tenant-contract.yml` führt drei getrennte Ebenen aus: Python/SQLite-Schema-Invarianten, Worker-Request-/D1-Testdouble-Verträge und eine lokale Wrangler-D1-Migration mit synthetischer UUID sowie explizitem `--local`. Die lokale D1-Persistenz liegt außerhalb des Repository-Checkouts. Es gibt keinen Remote-Aufruf zum Erstellen oder Ändern einer Cloudflare-Datenbank.

**Nicht implementiert und ausdrücklich nicht freigegeben:** Registrierung, Passwort-/Passkey-Prüfung, Sessionausgabe, CSRF-Ausstellung, Recovery/MFA, user-facing Logout-UI, Rollen-/Ressourcen-Write-Autorisierung, echte D1-Bindung, angewendete Remote-Migration, Worker-Domain/Origin/Cookie-Umstellung, R2-Upload, Secret-Vault-Laufzeit und produktive Tenant-Isolation. `wrangler.jsonc` bleibt unverändert ohne D1-Binding; GitHub Pages bleibt der veröffentlichte Origin. Die neuen Endpunkte sind kein fertiger Login und kein aktivierter Account-Service.

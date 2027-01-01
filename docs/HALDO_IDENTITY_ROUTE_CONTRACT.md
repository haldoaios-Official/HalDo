# HalDo Account Identity – Route- und Datenflussvertrag

**Stand:** 01.01.2027  
**Status:** Gatede Implementierung für Registrierung, Verifikation, Resend und Login in PR #428. Standardmäßig deaktiviert; keine Produktionsbindungen oder Aktivierungswerte gesetzt.  
**Basis:** PR #428, Commit `76177f7974a8f55ad546fc0e91a7d3be293d99d7`

## 1. Zweck und Sicherheitsgrenze

Dieser Vertrag verbindet die vorhandenen Identity-Primitiven zu einem einzigen künftigen Account-Lebenszyklus. Er führt keine zweite Auth-Architektur, keine konkurrierenden Kontotabellen und keine parallelen Session-Implementierungen ein.

Bereits vorhanden und lokal getestet sind:

- Argon2id-Passworthashing über `worker/password-hashing-core.mjs` und den statisch eingebundenen Workerd-Adapter.
- HMAC-basierte, nach Scope getrennte Rate-Limits in `worker/auth-rate-limit.js`.
- Einmalige E-Mail-Challenges in `worker/email-verification.mjs`.
- Session-Ausgabe in `worker/session-issuer.mjs`.
- D1-Schema und lokale Wrangler-D1-Integrationstests.

Die vorhandenen Primitiven sind jetzt über `worker/identity-api.mjs` mit Registrierung, E-Mail-Verifikation, Resend und Login verbunden. Der Worker leitet diese Routen jedoch nur weiter, wenn `HALDO_IDENTITY_ENABLED` exakt auf `"true"` gesetzt ist. In der Repository-Konfiguration ist dieser Schalter nicht gesetzt; deshalb bleiben die Routen im veröffentlichten Worker standardmäßig 404 und lesen weder Body noch D1. Fehlende Geheimnisse oder Service-Bindings führen bei ausdrücklich aktivierter Test-/Staging-Konfiguration zu 503, niemals zu einem Scheinerfolg. Die bestehende Session-Abmeldung und Tenant-Leseprüfung bleiben unverändert.

## 2. Kanonischer Route-Vertrag

Basis: `/api/haldo/account/v1`

| Methode | Route | Zielverhalten | Aktueller Stand |
|---|---|---|---|
| POST | `/register` | Pending-Konto und Passwort-Hash anlegen; E-Mail-Verifikation anstoßen | Implementiert, aber standardmäßig deaktiviert; ohne Flag 404 |
| POST | `/email/verify` | Einmal-Token prüfen, Konto aktivieren und persönlichen Tenant sicherstellen | Implementiert, aber standardmäßig deaktiviert; ohne Flag 404 |
| POST | `/email/resend` | Für bestehendes Pending-Konto eine neue Challenge innerhalb des Cooldowns anfordern | Implementiert, aber standardmäßig deaktiviert; ohne Flag 404 |
| POST | `/login` | Passwort prüfen und erst danach Session ausgeben | Implementiert, aber standardmäßig deaktiviert; ohne Flag 404 |
| POST | `/session/logout` | Aktuelle Session nach Origin- und CSRF-Prüfung widerrufen | Vorhanden |
| GET | `/tenants/{tenantId}` | Nur aktive Mitgliedschaft des angemeldeten Benutzers lesen | Vorhanden |

Recovery, MFA/TOTP, Recovery-Codes, Passkeys/WebAuthn, Passwortwechsel, E-Mail-Wechsel, Session-Auflistung und Session-Rotation bleiben eigene spätere Freigabestufen. Bis zur separaten Umsetzung und Abnahme sind diese Routen nicht vorhanden.

## 3. Vertrauens- und Request-Vertrag

Jede neue zustandsändernde Browserroute muss in dieser Reihenfolge arbeiten:

1. Exakten `Origin` gegen `url.origin` prüfen; fehlender oder fremder Origin wird vor Body-Verarbeitung und vor D1-Zugriff abgewiesen.
2. Methode und `Content-Type: application/json` prüfen.
3. JSON-Body über einen begrenzten Stream lesen (maximal 8 KiB); `Content-Length` allein ist keine Größenkontrolle. Unbekannte Felder und ungültige Datentypen ablehnen.
4. Feature- und Binding-Konfiguration prüfen. Bei fehlender Konfiguration keinerlei Benutzer-, Challenge- oder Sessiondaten verarbeiten. Der Feature-Schalter muss exakt `HALDO_IDENTITY_ENABLED="true"` sein; andernfalls bleiben die Routen 404.
5. IP-/E-Mail-/Token-Scope serverseitig ableiten, HMAC-Rate-Limit anwenden und D1-Schreibvorgänge prüfen.
6. Nur nach bestätigtem Datenbankergebnis Erfolg melden. Backend-, Queue- oder D1-Fehler dürfen nie als Erfolg erscheinen.

Antworten verwenden die bestehenden JSON-Sicherheitsheader: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` und `X-Frame-Options: DENY`. Fehlerantworten enthalten keine SQL-, Provider-, Stacktrace-, Passwort-, E-Mail- oder Tokenwerte.

## 4. Cookies und CSRF

Die Session bleibt ein zufälliges 256-Bit-Token. In D1 liegt nur sein SHA-256-Hash.

- Session-Cookie: `__Host-haldo_session`; `Secure; HttpOnly; Path=/; SameSite=Lax`; kein `Domain`.
- CSRF-Cookie: `__Host-haldo_csrf`; `Secure; Path=/; SameSite=Lax`; bewusst **nicht** `HttpOnly`, damit die HalDo-Oberfläche den Token nach einem Neuladen lesen und im Header mitsenden kann; kein `Domain`.
- Zustandsändernde authentifizierte Requests müssen `X-HalDo-CSRF` mitsenden. Der Headerwert muss dem CSRF-Cookie entsprechen und dessen SHA-256-Hash muss mit `sessions.csrf_token_hash` der aktiven Session übereinstimmen.
- D1 speichert niemals den rohen CSRF-Token. Er darf nicht in URL, Logs, Analytics oder persistentem Anwendungsspeicher landen.
- Login setzt beide Cookies. Logout widerruft nur die aus dem Session-Cookie ermittelte Session und löscht **beide** Cookies mit identischen Cookie-Attributen.
- Der Session-Cookie allein reicht nie für eine zustandsändernde Aktion. Origin und CSRF werden unabhängig geprüft.

Der vorhandene `session-issuer.mjs` erzeugt Session- und CSRF-Token unabhängig voneinander und speichert nur Hashes. Die spätere Route muss dessen Rückgabewerte ohne Neuimplementierung verwenden.

## 5. Geplanter Datenfluss

### Registrierung

1. E-Mail normalisieren und validieren; Name und Passwort streng typisieren und begrenzen. Passwörter benötigen mindestens 12 und höchstens 1.024 UTF-8-Bytes.
2. Rate-Limits getrennt für vertrauenswürdige Client-IP und normalisierte E-Mail anwenden.
3. Passwort mit dem bestehenden Argon2id-Profil hashen; keine Klartextkopie speichern oder protokollieren.
4. Benutzer mit Status `pending` und Credential-Hash in einer bestätigten D1-Transaktion anlegen. Ein Pending-Konto erhält keine Session und keinen aktiven Tenant.
5. Challenge über den bestehenden E-Mail-Verifizierungsservice ausstellen und über einen separaten, authentifizierten internen E-Mail-Zustelldienst versenden.
6. Bei bestehender E-Mail darf kein Konto überschrieben werden. Registrierungs- und Resend-Antworten müssen eine Kontoaufzählung verhindern.

Ein D1-Commit und ein externer Mailversand sind keine gemeinsame Transaktion. Daher müssen Mailfehler als nicht zugestellt behandelt werden; ein erneuter Versuch verwendet den bestehenden Challenge-Cooldown. Es darf keine Bestätigung behauptet werden, dass eine E-Mail tatsächlich zugestellt wurde.

### E-Mail-Verifikation

1. Token ausschließlich im POST-Body annehmen, niemals in URL oder Querystring.
2. IP- und Token-Rate-Limit vor der Challenge-Suche anwenden.
3. Den vorhandenen Service für Ablauf-, Zielbindungs- und Einmalprüfung verwenden.
4. Challenge-Verbrauch, Kontoaktivierung und Anlage genau eines persönlichen Tenants erfolgen in derselben D1-Transaktion.
5. Der bestehende Tenant-Insert-Trigger legt die aktive Owner-Mitgliedschaft in derselben Transaktion an. Ein Unique-Index verhindert mehrere nicht gelöschte persönliche Tenants pro Owner. Scheitert die Tenant-Anlage, müssen Challenge-Verbrauch und Kontoaktivierung zurückgerollt werden.
6. Erst nach bestätigtem Ergebnis aller drei Schreibvorgänge Erfolg melden. Replay, Ablauf, falsche Zieladresse und parallele Doppelverifikation werden abgewiesen.

### Login

1. E-Mail normalisieren und IP-/E-Mail-Rate-Limits anwenden.
2. Benutzer- und Credential-Datensatz aus D1 lesen.
3. Passwort ausschließlich über den bestehenden Argon2id-Verifier prüfen.
4. Fehlender Benutzer, falsches Passwort, Pending- und gesperrtes Konto liefern dieselbe generische Authentifizierungsablehnung. Der Handler erstellt pro Worker-Isolate einen zufälligen Dummy-Argon2id-Hash und führt den Verifier auch bei unbekanntem Benutzer aus.
5. Erst nach korrekter Prüfung und `account_status = active` eine Session über den vorhandenen Session-Issuer erzeugen.
6. Session- und CSRF-Cookies setzen; Antwort ist `no-store`. Ein Session- oder Cookie-Erfolg ist erst nach genau einem bestätigten D1-Insert erlaubt.

## 6. Benötigte Betriebsbindungen – nicht eingerichtet

Die implementierten Routen dürfen nur aktiv werden, wenn **alle** jeweils benötigten Konfigurationen vorliegen:

- `HALDO_IDENTITY_ENABLED=true` als expliziter Betriebs-Schalter; Standard bleibt aus.
- `DB` mit dem lokal getesteten Identitätsschema.
- `HALDO_AUTH_RATE_LIMIT_SECRET` als serverseitiges Geheimnis mit mindestens 256 Bit Entropie.
- `HALDO_IDENTITY_DESTINATION_HASH_KEY` als separates 32-Byte-HMAC-Schlüsselmaterial in der vom bestehenden Service erwarteten Base64url-Kodierung.
- Statischer Argon2id-Workerd/WASM-Adapter.
- Ein ausdrücklich bereitgestelltes `IDENTITY_EMAIL_DELIVERY`-Service-Binding plus `IDENTITY_EMAIL_DELIVERY_TOKEN` mit mindestens 256 Bit Entropie. Das interne Zustellsystem muss Token und Empfänger vertraulich behandeln, keine Tokens loggen und Zustellfehler eindeutig melden.

Keines dieser fehlenden Betriebsgeheimnisse darf durch öffentliche Defaults, Beispielwerte, Client-Eingaben, GitHub-Dateien oder Test-Fixtures ersetzt werden. Das E-Mail-Service-Binding und der Feature-Schalter existieren derzeit nicht als produktive Konfiguration. Ohne vollständige Konfiguration bleiben die Routen fail-closed.

## 7. Rate-Limit-Vertrag

Die vorhandene Funktion `hashAuthRateLimitSubject` erzeugt HMAC-SHA-256-Buckets mit Scope-Domain-Separation. D1 erhält nur 32-Byte-Digests, nie rohe E-Mail-Adressen oder IPs.

Geplante Scopes:

- Registrierung: `registration_ip`, `registration_email`
- Login: `login_ip`, `login_email`
- Verifikation: `verify_email_ip`, `verify_email_token`
- Resend: `registration_ip`, `registration_email` (mit eigener, dokumentierter Policy)

Nur serverseitig verifizierte Request-Metadaten dürfen als IP-Quelle verwendet werden. `X-Forwarded-For` oder ein vom Client geliefertes Scope-/Subject-Feld wird nicht vertraut. Konkrete Fenster und Grenzwerte werden vor Aktivierung als zentrale Policy festgelegt, Last-/Missbrauchs-getestet und nicht über einzelne Routen verstreut.

## 8. Bedrohungsmodell und Gegenmaßnahmen

| Risiko | Verbindliche Gegenmaßnahme |
|---|---|
| Kontoaufzählung | Generische Antworten, konstante Login-Ablehnung und Dummy-Verify-Pfad; Registrierung/Resend verrät keinen Kontostatus |
| CSRF | Exakter Origin, Host-only-Cookies, CSRF-Cookie plus Header und D1-Hashprüfung |
| Session-Diebstahl | 256-Bit-Token, Hash-only-D1, HttpOnly-Session-Cookie, Ablauf und serverseitiger Widerruf |
| Challenge-Replay | SHA-256-Hash, Ablauf, Zielbindung, atomarer Einmalverbrauch |
| Brute Force / Mail-Spam | HMAC-Rate-Limits pro IP/E-Mail/Token, Cooldown und begrenzte Requests |
| Argon2-CPU-Erschöpfung | Rate-Limit vor Hashing, begrenzte Parallelität und echter Cloudflare-CPU-/Lastnachweis vor Produktion |
| Zustell-/D1-Teilfehler | Kein Scheinerfolg; Pending-Status und idempotente Wiederaufnahme |
| Secrets-Leak | Secrets ausschließlich als Worker-Secrets/geschützte Bindings, nie in D1, Browserstorage, Logs oder Quelltext |

Ein XSS kann JavaScript-lesbare CSRF-Tokens auslesen; deshalb bleibt die Vermeidung von XSS, restriktive Ausgabe und die Trennung von Provider-/Session-Geheimnissen zwingend. CSRF-Schutz ersetzt keine XSS-Abwehr.

## 9. Lokale Abnahme vor jeder Aktivierung

Der nächste Implementierungsschritt braucht einen dedizierten lokalen Wrangler-D1-/Workerd-Testlauf für:

- Registrierung: neu, doppelt, ungültig, D1-Abbruch und keine Session vor Bestätigung.
- Mailzustellung: erfolgreich, abgelehnt, Timeout, Retry und Cooldown.
- Verifikation: korrekt, falsches Ziel, abgelaufen, Replay und zwei parallele Requests mit genau einem Erfolg.
- Login: korrekt, falsches Passwort, unbekannter Nutzer, Pending, gesperrt, Dummy-Verify sowie Rate-Limit-Grenze.
- Session: nur nach erfolgreichem Login; Cookies, CSRF-Cookie/Header/D1-Hash, Origin, Neuladen, Logout, Replay, Ablauf und Widerruf.
- Persönlicher Tenant: genau einmal angelegt, Owner-Mitgliedschaft vorhanden und Fehler/Retry ohne verwaistes Konto.
- Jede D1-Fehlerstelle muss den Erfolgsstatus verhindern. Keine echten Nutzerkonten, Passwörter oder produktiven Secrets in CI.

## 10. Harte Freigabegrenzen

- Keine Remote-D1-Migration, kein Deployment und keine Secrets-/Mail-Provider-Konfiguration durch diese Spezifikation.
- Keine kostenpflichtigen Ressourcen und kein GPU-/Cloud-Rechenbudget.
- Argon2id-Messungen aus lokalem Workerd sind kein Nachweis der realen Cloudflare-CPU-Abrechnung oder des Free-Plan-Limits. Ein echter Staging-Nachweis braucht gesonderte Zustimmung zu Plan, Kosten und Sicherheitsprüfung.
- Kein Merge nach `main`, bevor alle lokalen Tests bestehen, eine unabhängige Sicherheits-/Code-Review erfolgt ist und das Main-Ruleset verbindliche unabhängige Freigabe sowie den exakten Check `Stable PR Gate` erzwingt.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

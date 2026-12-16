# HalDo Jarvis Provider – aktueller Integrationsstatus

**Basis:** `main` `f57290f986101171aa3385e617ed462ffdaad703`.

## Aktueller Stand

- Der Voice Hub verwendet nur noch den festen Client-Vertrag `H.JarvisProvider`; frei konfigurierte HTTPS-Ziele werden vom neuen Sendepfad nicht mehr verwendet.
- Vor jeder externen Anfrage erscheint eine sichtbare einmalige Bestätigung. Bei Ablehnung erfolgt kein Provider-Aufruf.
- Gesendet wird ausschließlich die aktuelle Frage. App-Inhalte, App-ID, Sprachkontext und Chat-Verlauf werden nicht angehängt.
- Alte lokale `master150_avatar_prefs_v1.backendUrl`-Werte bleiben unangetastet, sind aber kein Nachweis einer sicheren Verbindung und werden nicht als Netzwerkziel genutzt.
- Der Client verlangt eine feste Same-Origin-Route, `credentials: same-origin`, `cache: no-store`, `redirect: error`, `referrerPolicy: no-referrer` und ein sitzungsgebundenes CSRF-Token.
- Die statische GitHub-Pages-Datei enthält absichtlich weder Endpoint-Meta noch ein hartcodiertes CSRF-Token.
- Der Cloudflare Worker ist nur ein **fail-closed Scaffold**. `/health` und `/chat` antworten absichtlich mit HTTP 503; fremde oder fehlende Origins werden mit 403 abgewiesen. Der Request-Body wird vor echter Authentifizierung nicht gelesen.
- Es gibt noch keinen produktiven Login, keine Server-Sitzung, keine CSRF-Ausgabe/-Validierung, keine Provider-Secrets und keinen Provider-Aufruf. Es wird nicht deployt.

## Erforderliche nächste Schritte

1. HalDo-Identitäts- und Sitzungsmodell verbindlich festlegen.
2. Kurzlebige serverseitige Sitzungen mit Secure-/HttpOnly-/SameSite-Cookie umsetzen.
3. Sessiongebundenes CSRF ausgeben und validieren; Origin und Rate-Limits serverseitig erzwingen.
4. Provider- und Modell-Allowlist sowie serverseitige Secrets einrichten.
5. Auth-, Session-, CSRF-, Timeout-, Rate-Limit- und Redaktions-Negativtests ergänzen.
6. Erst nach echter Integration einen manuellen, ausdrücklich bestätigten Cloudflare-Deploy durchführen.

**Abnahmegrenze:** Ein grüner Browser- oder Worker-Simulationstest ist kein Beweis für einen produktiven Login oder eine aktive KI-Provider-Verbindung.

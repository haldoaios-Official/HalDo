# HalDo Jarvis – Auth- und Backend-Bereitschaftsaudit

**Ursprüngliche Bestandsaufnahme:** Commit `ad0824f59ae1c7dd3772892aaa355cae72b70d7c`  
**Nachtrag:** 03.12.2026 – Cloudflare Worker-Grundlage und Origin-Guard ergänzt.  
**Status:** Kein produktiver Login, keine Server-Sitzung und keine aktive Provider-Verbindung nachgewiesen.  
**Leitlinie:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

## Ergebnis

Die HalDo-Oberfläche bleibt eine statische Browser-App, die über Cloudflare Workers + Static Assets bereitgestellt werden soll. Im Repository gibt es inzwischen `wrangler.jsonc`, `worker/index.js` und einen manuellen, main-only Deployment-Workflow. Der Worker bedient normale Dateien über das `ASSETS`-Binding und übernimmt `/api/*`-Routen. Er ist bisher nur als lokaler/CI-geprüfter Scaffold vorhanden; es wurde kein produktiver Worker- oder Custom-Domain-Deploy nachgewiesen.

Daraus folgt: **Eine echte HalDo-Benutzeridentität, serverseitig authentifizierte Sitzung und produktive Provider-Verbindung sind weiterhin nicht vorhanden bzw. nicht nachgewiesen.** Die Ausgabe `HalDo-User (Browser-Session)` im eingebauten Terminal ist eine fest programmierte Browser-Beschriftung und keine Authentifizierung. Die lokalen Kontoprofile der Mail-App sind ebenfalls keine angemeldeten Mail-Konten; die Oberfläche weist selbst auf den fehlenden sicheren Backend-Adapter hin.

## Konkrete Befunde

### 1. Aktive Browser-Speicherung und API-Key-Manager

- Der Inline-Store in `index.html` liest und schreibt Werte über `localStorage` (u. a. `haldo_*`-Schlüssel).
- Der Inline-Manager `HalDo.ApiKeys` speichert Provider-Schlüssel unter `haldo_api_keys_v1` im Browser-Speicher.
- Die Oberfläche enthält eine Funktion **„Alle Keys exportieren (JSON)”**. Der Export baut eine JSON-Datei aus dem kompletten Key-Objekt.
- Das ist keine sichere serverseitige Secret-Verwaltung. Ein im Browser gespeicherter Schlüssel ist dem Browser-Kontext und damit auch dort ausgeführtem JavaScript zugänglich.
- Der Manager ist eine vorhandene Legacy-Funktion. Dieses Audit löscht oder migriert keine vorhandenen Browser-Daten und behauptet nicht, dass die Schlüssel bereits an einen Server übertragen wurden.

### 2. Ältere, nicht eingebundene Module

Die Dateien sind vorhanden, aber nicht Teil der in `index.html` gefundenen Script-Ladekette:

- `config.js`: legt Provider-Key-Felder in `haldo_config_v150` in `localStorage` ab; `exportAll()` gibt eine vollständige Kopie des Config-Objekts zurück.
- `ai-core.js`: enthält direkte Browser-Aufrufe an Gemini, OpenAI und Anthropic. Der Gemini-Key wird als URL-Query-Parameter übergeben; OpenAI/Anthropic verwenden Provider-Header.
- `security.js`: verwaltet App-/Browser-Berechtigungen und maskiert einen Schlüssel für die Anzeige. Diese Maskierung ist keine Verschlüsselung, kein Login und keine Secret-Verwaltung.
- `storage.js`: ist ein Namespaced-`localStorage`-Wrapper, keine serverseitige Datenbank und kein verschlüsselter Kontenspeicher.

Diese Dateien werden nicht als aktive Authentifizierung oder Backend wiederverwendet. Eine spätere Wiederverwendung erfordert eine eigene Prüfung und gezielte Tests.

### 3. Jarvis-Provider-Client

- `js/haldo-jarvis-provider.js` akzeptiert ausschließlich die festgelegte relative Route `./api/haldo/jarvis/v1`.
- Die aktuelle `index.html` enthält weder `haldo-jarvis-provider-endpoint` noch `haldo-csrf-token` als Meta-Angaben.
- Der Client bleibt daher in der aktuellen HalDo-Seite bewusst `not-configured` und sendet ohne Sitzung/CSRF-Token keine Chat-Anfrage.
- Der Worker antwortet für `GET /health` und `POST /chat` absichtlich mit `503 backend_not_configured`; bei Chat werden fehlender oder fremder `Origin` zusätzlich vor dem Lesen des Bodys mit `403 origin_rejected` abgewiesen.
- `docs/JARVIS-PROVIDER-API-V1.md` definiert den zukünftigen API-Vertrag. Der Worker implementiert derzeit nur Routing, Static Assets und fail-closed Antworten – noch keine Authentifizierung, Sitzungsverwaltung, CSRF-Ausgabe/-Validierung oder Provider-Aufrufe.

## Sicherheitsfolgen und notwendige Reihenfolge

1. **Hosting-/Origin-Entscheidung:** Erledigt – Cloudflare Workers + Static Assets ist für das erste same-origin Backend festgelegt. Das bestehende GitHub-Pages-Projekt bleibt bis zu einer ausdrücklich geprüften Migration unverändert; der Worker wurde noch nicht produktiv deployed.
2. **Identität und Sitzung:** Einen echten Authentifizierungsdienst bzw. eine klar definierte Login-Lösung einrichten. Serverseitig ausgestellte, kurzlebige Sitzungen mit Secure-/HttpOnly-/SameSite-Cookie, Ablauf, Logout und serverseitiger Invalidierung umsetzen. Browser-Labels oder lokale Profile dürfen nicht als angemeldete Benutzer gelten.
3. **CSRF und Origin:** Für zustandsändernde Anfragen Origin prüfen, ein sitzungsgebundenes CSRF-Token ausgeben und validieren; keine permissive CORS-Freigabe.
4. **Provider-Secrets:** Schlüssel ausschließlich serverseitig in einer Secret-Verwaltung halten. Keine Schlüssel in HTML, JavaScript, URL-Parametern, Browser-Speicher, Exportdateien oder Logs ausgeben. Provider und Modelle serverseitig allowlisten.
5. **Legacy-Key-Manager:** Vor einer Ablösung Datenbestand, Nutzerhinweis und Export-/Löschfolgen festlegen. Keine stille automatische Migration und kein automatisches Löschen vorhandener lokaler Schlüssel. Bis zur sicheren Ablösung keine Legacy-Adapter für Jarvis aktivieren.
6. **Server- und Integrationstests:** Fehlende/abgelaufene Sitzung, Logout, fehlendes/falsches CSRF, falscher Origin, nicht erlaubter Provider/Modell, zu große Anfrage, Rate-Limit, parallele Anfragen, Upstream-Timeout, 401/403/429/5xx, ungültiges JSON, Redirect und Netzwerkfehler testen. Nachweisen, dass Geheimnisse weder im Browser noch in Logs oder Antworten erscheinen.

## Was dieses Audit ausdrücklich nicht tut

- Es wählt weder einen Login-/Identitätsanbieter noch eine E-Mail-/Passkey- oder Kontowiederherstellungsmethode.
- Es richtet keine Domain, OAuth-Anwendung, Benutzerkonten, Provider-Konten oder Secrets ein.
- Es kopiert keine vorhandenen API-Keys und verändert keine bestehenden lokalen Benutzerdaten.
- Es aktiviert keine Login-/Provider-Metadaten in der öffentlichen statischen Website.
- Es ändert nicht `main` und gibt PR #57 nicht frei.

## Nächster technischer Block

Nach der festgelegten Cloudflare-Zielarchitektur wird zuerst das HalDo-Identitäts- und Sitzungsmodell entschieden und als minimaler Auth-/Session-Dienst mit Negativtests aufgebaut. Erst danach wird die Jarvis-Provider-Route aktiviert. Die Browser-Regression aus PR #57 bleibt dabei als Client-Vertragstest bestehen; zusätzliche Servertests müssen unabhängig davon echte Authentifizierung, Sitzung, CSRF, Secret-Schutz und Upstream-Fehler belegen.

**Abnahmeregel:** Kein grüner Browser-Simulationstest darf als produktiver Login, aktives Backend oder echte Provider-Erreichbarkeit ausgegeben werden.

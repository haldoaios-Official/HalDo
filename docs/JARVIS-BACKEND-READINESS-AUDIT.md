# HalDo Jarvis – Auth- und Backend-Bereitschaftsaudit

**Prüfstand:** PR #57, Branch `work/jarvis-secure-approval-phase2-20261203`, Commit `ad0824f59ae1c7dd3772892aaa355cae72b70d7c`  
**Status:** Bestandsaufnahme abgeschlossen; kein produktiver Login und kein Provider-Backend nachgewiesen.  
**Leitlinie:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

## Ergebnis

Die aktuelle HalDo-Web-App ist im geprüften Stand eine statische Browser-Anwendung. In `index.html` werden 14 externe/lokale Skriptdateien eingebunden. Die aktiven Script-Referenzen enthalten weder `config.js`, `security.js`, `storage.js` noch `ai-core.js`. Es gibt im Repository-Baum dieses Stands außerdem keinen `api/`, `functions/`, `server/` oder `backend/`-Ordner und keine Deployment-Konfiguration für einen serverseitigen Dienst.

Daraus folgt: **Eine echte HalDo-Benutzeridentität, serverseitig authentifizierte Sitzung und produktive Provider-Route sind derzeit nicht nachgewiesen.** Die Ausgabe `HalDo-User (Browser-Session)` im eingebauten Terminal ist eine fest programmierte Browser-Beschriftung und keine Authentifizierung. Die lokalen Kontoprofile der Mail-App sind ebenfalls keine angemeldeten Mail-Konten; die Oberfläche weist selbst auf den fehlenden sicheren Backend-Adapter hin.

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
- Der Client bleibt daher in der produktiven statischen Seite bewusst `not-configured` und sendet ohne Sitzung/CSRF-Token keine Chat-Anfrage.
- `docs/JARVIS-PROVIDER-API-V1.md` definiert den erwarteten API-Vertrag, ist aber keine Implementierung eines Servers.

## Sicherheitsfolgen und notwendige Reihenfolge

1. **Hosting-/Origin-Entscheidung:** Festlegen, wo ein Serverdienst ausgeführt wird und wie die feste same-origin Route tatsächlich bereitgestellt wird. Ein externes Backend auf einer anderen Origin passt nicht unverändert zum aktuellen Clientvertrag.
2. **Identität und Sitzung:** Einen echten Authentifizierungsdienst bzw. eine klar definierte Login-Lösung einrichten. Serverseitig ausgestellte, kurzlebige Sitzungen mit Secure-/HttpOnly-/SameSite-Cookie, Ablauf, Logout und serverseitiger Invalidierung umsetzen. Browser-Labels oder lokale Profile dürfen nicht als angemeldete Benutzer gelten.
3. **CSRF und Origin:** Für zustandsändernde Anfragen Origin prüfen, ein sitzungsgebundenes CSRF-Token ausgeben und validieren; keine permissive CORS-Freigabe.
4. **Provider-Secrets:** Schlüssel ausschließlich serverseitig in einer Secret-Verwaltung halten. Keine Schlüssel in HTML, JavaScript, URL-Parametern, Browser-Speicher, Exportdateien oder Logs ausgeben. Provider und Modelle serverseitig allowlisten.
5. **Legacy-Key-Manager:** Vor einer Ablösung Datenbestand, Nutzerhinweis und Export-/Löschfolgen festlegen. Keine stille automatische Migration und kein automatisches Löschen vorhandener lokaler Schlüssel. Bis zur sicheren Ablösung keine Legacy-Adapter für Jarvis aktivieren.
6. **Server- und Integrationstests:** Fehlende/abgelaufene Sitzung, Logout, fehlendes/falsches CSRF, falscher Origin, nicht erlaubter Provider/Modell, zu große Anfrage, Rate-Limit, parallele Anfragen, Upstream-Timeout, 401/403/429/5xx, ungültiges JSON, Redirect und Netzwerkfehler testen. Nachweisen, dass Geheimnisse weder im Browser noch in Logs oder Antworten erscheinen.

## Was dieses Audit ausdrücklich nicht tut

- Es legt weder Cloudflare Workers noch Vercel, Netlify oder einen eigenen Node-Server fest.
- Es richtet keine Domain, OAuth-Anwendung, Benutzerkonten, Provider-Konten oder Secrets ein.
- Es kopiert keine vorhandenen API-Keys und verändert keine bestehenden lokalen Benutzerdaten.
- Es aktiviert keine Login-/Provider-Metadaten in der öffentlichen statischen Website.
- Es ändert nicht `main` und gibt PR #57 nicht frei.

## Nächster technischer Block

Nach Festlegung der Hosting-/Origin-Architektur wird zuerst ein minimaler Auth-/Session-Dienst mit Negativtests aufgebaut. Erst danach wird die Jarvis-Provider-Route angeschlossen. Die Browser-Regression aus PR #57 bleibt dabei als Client-Vertragstest bestehen; zusätzliche Servertests müssen unabhängig davon echte Authentifizierung, Sitzung, CSRF, Secret-Schutz und Upstream-Fehler belegen.

**Abnahmeregel:** Kein grüner Browser-Simulationstest darf als produktiver Login, aktives Backend oder echte Provider-Erreichbarkeit ausgegeben werden.

# HalDo Quality Sync — sichere Zielarchitektur

**Status:** Architekturentwurf · nicht implementiert · nicht produktiv  
**Arbeitsbranch:** `feature/haldo-system-center-pro-20261128`  
**Zugehöriger Arbeits-PR:** [#7 — HalDo System Center Pro](https://github.com/haldoaios-Official/HalDo/pull/7)

## 1. Zweck und Abgrenzung

Das System Center soll den Entwicklungs- und Abnahmestand der HalDo-Apps nachvollziehbar anzeigen. Die bestehende lokale Nachweisverwaltung mit JSON-Export/-Import bleibt als Offline- und Notfallweg erhalten. Eine zentrale Synchronisierung darf erst als aktiv bezeichnet werden, wenn ein geschützter Serverdienst, Anmeldung, Berechtigungsprüfung, persistente Datenbank und Ende-zu-Ende-Tests tatsächlich bereitgestellt sind.

Dieser Entwurf ist **keine** Cloud-Synchronisierung und enthält weder Zugangsdaten noch eine funktionsfähige Serverimplementierung.

## 2. Bestandsaufnahme (Branch-Stand 28./29.11.2026)

- Die Plattform wird als statische Browser-/PWA-Anwendung über GitHub Pages veröffentlicht.
- Der vorhandene Deploy-Workflow `.github/workflows/deploy.yml` veröffentlicht den Repository-Inhalt aus `main`; er stellt keinen API-Server bereit.
- Die vorhandenen Nachweise liegen im Browser-Speicher. JSON-Backup und -Restore sind manuelle Übertragungswege.
- Im untersuchten Arbeitsbranch wurden keine Verzeichnisse oder Konfigurationen für `api/`, `server/`, `backend/`, Supabase, Firebase, Cloudflare Workers, Netlify Functions oder Vercel Functions gefunden.
- Die Masterplan-Regeln untersagen geheime Schlüssel in öffentlichen Dateien und verlangen eine sichere Backend-/Proxy-Architektur für geschützte Dienste.
- Daher ist ein direktes Schreiben in GitHub aus dem Browser mit einem persönlichen Zugriffstoken ausdrücklich ausgeschlossen.

## 3. Sicherheits- und Produktprinzipien

1. **Kein Secret im Frontend:** Keine PATs, Service-Role-Keys, Datenbankpasswörter oder privaten Signaturschlüssel in HTML, JavaScript, Repository-Dateien, URL-Parametern oder `localStorage`.
2. **Server entscheidet:** Jede geschützte Aktion wird serverseitig authentifiziert und autorisiert. Eine versteckte Schaltfläche ist keine Zugriffskontrolle.
3. **Datenminimierung:** Qualitätsnachweise enthalten keine Patientendaten, Diagnosen, Laborwerte, Dokumente, Gesundheitsdaten oder privaten Nutzernotizen. Das System Center ist kein medizinischer Datenspeicher.
4. **Nachvollziehbarkeit:** Änderungen werden als neue Revisionen protokolliert. Bereits bestätigte Nachweise werden nicht still überschrieben.
5. **Ehrlicher Status:** Offline, nicht angemeldet, keine Verbindung, Synchronisierung ausstehend und Serverfehler sind getrennte Zustände. Ein lokaler Eintrag ist niemals automatisch ein zentral bestätigter Nachweis.
6. **Ausfallsicherheit:** Lokale Daten bleiben bei Serverausfall erhalten; Synchronisierung erfolgt kontrolliert und wiederholbar.
7. **Datenschutz zuerst:** Rollen, Aufbewahrung, Löschung, Export, Verantwortlichkeit und Rechtsgrundlage müssen vor einem produktiven Rollout geklärt sein.

## 4. Vorgeschlagene Komponenten

- **HalDo Web Client:** zeigt Status und ermöglicht explizites Synchronisieren; enthält nur öffentliche Konfiguration wie die API-Basis-URL.
- **Identity Provider:** verwaltet Anmeldung und Sitzungen (OIDC/OAuth 2.1 Authorization Code mit PKCE für Browser-Clients). Keine selbstgebauten Passwortspeicher im Frontend.
- **Quality Sync API:** validiert Token-Aussteller, Zielgruppe, Ablauf, Signatur und Berechtigungen; erzwingt Schema- und Größenlimits.
- **Persistenz:** relationale Datenbank mit Mandanten-/Projektgrenzen, eindeutigen IDs, Revisionen und Transaktionsschutz.
- **Audit Log:** append-only Änderungsereignisse mit Akteur, Zeitpunkt, Aktion, Objekt-ID und Revisionsbezug; keine sensiblen Inhalte im Log.
- **Operations:** Backups, Wiederherstellungstests, Monitoring, Alarmierung, Schlüsselrotation, Rate Limits und dokumentierter Incident-Prozess.

Ein konkreter Anbieter (z. B. Supabase, Firebase oder ein eigener Dienst) wird **noch nicht** ausgewählt. Die Wahl hängt von Hosting, Datenschutz-/Auftragsverarbeitungsanforderungen, Kosten, Rollenmodell und Betriebsverantwortung ab.

## 5. Rollenmodell (Mindestvorschlag)

| Rolle | Lesen | Nachweise erfassen | Prüfen/freigeben | Rollen verwalten |
|---|---:|---:|---:|---:|
| Besucher | öffentliche Projektübersicht | Nein | Nein | Nein |
| Mitarbeiter | zugewiesene Projekte | Ja | Nein | Nein |
| Prüfer | zugewiesene Projekte | Ja | Ja, mit eigener Identität | Nein |
| Projektadmin | Projektumfang | Ja | Ja | Projektrollen |
| Systemadmin | nach Betriebsbedarf | Ja | Ja | Systemrollen |

- Default ist **deny**: fehlende Rolle oder unbekannter Projektkontext bedeutet Ablehnung.
- Ein Prüfer darf nicht als anderer Benutzer signieren.
- Admin-Rechte ersetzen keine protokollierte Prüferidentität.
- Öffentliche Statusseiten zeigen nur freigegebene, nicht personenbezogene Aggregationen.

## 6. Datenmodell (Entwurf)

- `projects`: stabile Projekt-ID, Anzeigename, Status, Erstellungszeit.
- `app_catalog`: stabile App-ID, Projekt-ID, Kategorie, Modul-/Routenstatus, Katalogrevision.
- `acceptance_records`: stabile Nachweis-ID, App-ID, Prüfkriterium-ID, Ergebnis (`passed|failed|blocked`), Prüfer-ID, Version/Build, geprüft-am, Referenz auf Revision.
- `acceptance_revisions`: unveränderliche Revision, Vorgängerrevision, normalisierte Nutzdaten, Akteur, Serverzeit, Änderungsgrund.
- `audit_events`: append-only Ereignis-ID, Akteur, Aktion, Objektart/-ID, Zeitpunkt, Request-ID und Ergebnis.
- `sync_receipts`: Client-Operation-ID, Serverantwort, angenommene Revision und Konfliktstatus.

Jede Tabelle mit Projektbezug erhält serverseitig erzwungene Projektgrenzen. IDs aus dem Client werden nie als Berechtigungsnachweis akzeptiert.

## 7. API-Vertrag (v1-Entwurf)

| Methode | Pfad | Zweck | Mindestberechtigung |
|---|---|---|---|
| GET | `/v1/me` | angemeldete Identität und Rollen | gültige Sitzung |
| GET | `/v1/projects/{projectId}/quality` | freigegebene Qualitätsübersicht | Projekt lesen |
| GET | `/v1/apps/{appId}/evidence` | Nachweise und Revisionen | Projekt lesen |
| POST | `/v1/apps/{appId}/evidence` | neuen Nachweis anlegen | Nachweis erfassen |
| POST | `/v1/apps/{appId}/evidence/{id}/revisions` | Korrektur als neue Revision | Nachweis erfassen |
| POST | `/v1/sync/batch` | idempotente Synchronisierung lokaler Änderungen | Nachweis erfassen |
| GET | `/v1/sync/operations/{operationId}` | Ergebnis einer Synchronisierungsoperation | gleicher Projektzugriff |

Alle Endpunkte benötigen TLS, Authentifizierung, serverseitige Autorisierung, Eingabevalidierung, Rate Limits und strukturierte Fehlerantworten. Keine Endpunkte zum beliebigen Lesen/Schreiben von GitHub-Repository-Inhalten.

### Idempotenz und Konflikte

- Jede Client-Operation erhält eine zufällige, stabile `operationId`; Wiederholungen erzeugen keinen zweiten Nachweis.
- Jede Änderung enthält die erwartete Vorgängerrevision.
- Stimmen Vorgängerrevision und Serverstand nicht überein, antwortet der Server mit einem Konflikt (HTTP 409) und liefert nur die für den Benutzer freigegebenen Metadaten.
- Konflikte werden nicht automatisch durch „last write wins“ überschrieben. Benutzer sehen lokale und zentrale Revision und entscheiden nach Rollenregel über eine neue Korrekturrevision.
- Der Server vergibt verbindliche Zeitstempel. Client-Uhrzeiten bleiben als nicht vertrauenswürdige Metadaten gekennzeichnet.

## 8. Sicherheitskontrollen

- OIDC/OAuth 2.1 Authorization Code + PKCE, kurze Access-Token-Laufzeit, sichere Sitzungserneuerung und Logout/Widerruf.
- Serverseitige Tokenprüfung inklusive Issuer, Audience, Signatur, Ablauf und erlaubter Algorithmen.
- CSRF-Schutz bei Cookie-Sitzungen; sichere Cookie-Attribute (`HttpOnly`, `Secure`, geeignetes `SameSite`); CORS nur für exakt erlaubte Origins.
- Content Security Policy, sichere HTTP-Header, Eingabe-/Ausgabevalidierung und Schutz gegen XSS/Injection.
- Datenbankzugriffe ausschließlich mit minimalen Dienstrechten; Secrets nur im Secret Store des Hosters.
- Audit-Logs ohne Tokens, Passwörter oder sensible Freitexte; Zugriff auf Logs selbst ist rollenbeschränkt.
- Rate Limits pro Identität/IP, Größenlimits, Schema-Versionierung und Schutz vor Replay/Mehrfachausführung.
- Regelmäßige Dependency-Prüfung, Sicherheitsupdates, Backup-/Restore-Tests und dokumentierte Schlüsselrotation.

## 9. Lokale Daten und Migration

1. Bestehende JSON-Backups bleiben exportierbar und importierbar.
2. Beim ersten Login wird der Benutzer gefragt, ob lokale Nachweise zur Synchronisierung vorgemerkt werden sollen.
3. Vor dem Upload zeigt die Oberfläche Anzahl, Zielprojekt und Konflikte; keine stille Hintergrundübertragung.
4. Servervalidierung erfolgt vollständig, bevor ein Batch angenommen wird.
5. Nach erfolgreicher Annahme wird ein Serverbeleg gespeichert; lokale Kopien werden nicht automatisch gelöscht.
6. Ein fehlgeschlagener Upload bleibt lokal und wird mit verständlichem Fehlerstatus angezeigt.
7. Importierte JSON-Daten gelten als unbestätigte Benutzereingabe, nicht als kryptografischer Identitätsnachweis.

## 10. UI-Zustände im System Center

- **Nur lokal:** Nachweise liegen nur in diesem Browser.
- **Anmeldung erforderlich:** kein gültiger Benutzerkontext.
- **Verbunden:** API erreichbar und Sitzung gültig.
- **Synchronisierung ausstehend:** lokale Änderungen warten auf explizite Übertragung.
- **Synchronisiert:** Server hat die konkrete Operation bestätigt.
- **Konflikt:** lokale und zentrale Revision unterscheiden sich.
- **Offline/Fehler:** lokale Arbeit bleibt verfügbar; keine Erfolgsmeldung vortäuschen.

Die vorhandene Backup-/Import-Funktion bleibt unabhängig von der Anmeldung verfügbar.

## 11. Abnahmekriterien vor produktiver Aktivierung

- [ ] Anbieter, Hostingregion, Datenschutz-/Auftragsverarbeitung und Betriebsverantwortung entschieden.
- [ ] Threat Model und Datenfluss dokumentiert und geprüft.
- [ ] OIDC-Login, Logout, Sitzungsablauf und Widerruf in Browser- und API-Tests bestanden.
- [ ] Negative Autorisierungstests für jede Rolle und fremde Projekt-ID bestanden.
- [ ] Keine Secrets in gebauten Frontend-Dateien, Quellcode, Source Maps oder Browser-Speicher.
- [ ] Idempotenz-, Konflikt-, Replay-, Größenlimit- und Rate-Limit-Tests bestanden.
- [ ] Audit-Log-Manipulationsschutz und Backup-/Restore-Test nachgewiesen.
- [ ] XSS/CSRF/CORS/Injection-Tests sowie Dependency- und Sicherheitsprüfung bestanden.
- [ ] Lokaler JSON-Backup-/Restore-Pfad funktioniert weiterhin offline.
- [ ] Datenschutzprüfung bestätigt, dass keine medizinischen/persönlichen Gesundheitsdaten in den Qualitätsdienst gelangen.
- [ ] End-to-End-Test in Staging und dokumentierter Rollback-Plan abgeschlossen.
- [ ] Erst danach UI-Schalter für zentrale Synchronisierung aktivieren.

## 12. Nächste Umsetzungsschritte

1. Hosting-/Identity-Entscheidung mit den tatsächlichen Datenschutz- und Betriebsanforderungen treffen.
2. **Erledigt (Vertragsentwurf):** API-Schema und Rollenregeln sind als [OpenAPI-3.1-Vertrag](haldo-quality-sync.openapi.json) definiert und durch `scripts/test-quality-sync-contract.mjs` in CI geprüft. Die tatsächliche serverseitige Durchsetzung steht noch aus.
3. Server-Prototyp getrennt vom öffentlichen Pages-Frontend aufsetzen.
4. Unit- und Integrationstests für Authentifizierung, Autorisierung, Idempotenz und Konflikte ergänzen.
5. Client zunächst mit Mock-API und klarer Kennzeichnung „nicht verbunden“ integrieren.
6. Staging-Abnahme durchführen; erst nach allen Kriterien kontrolliert produktiv schalten.

**Derzeitiger Status:** Die Architektur ist dokumentiert. Es gibt noch keinen zentralen Server, keinen aktiven Login, keine zentrale Datenbank und keine aktive Cloud-Synchronisierung.

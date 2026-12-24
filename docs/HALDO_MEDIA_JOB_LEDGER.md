# HalDo Media Generation Job Ledger

**Stand:** 24.12.2026  
**Migration:** `migrations/0003_media_generation_jobs.sql`  
**Contract test:** `scripts/test-media-job-ledger.py`

## Zweck

Musik- und Videoaufträge dürfen nicht an die Lebensdauer eines Browserfensters oder eines einzelnen HTTP-Requests gebunden sein. Die Migration ergänzt das bestehende Account-/Tenant-Schema um einen dauerhaften Auftragsdatensatz und eine transaktionale Outbox.

Sie ist für dieselbe gemeinsame Medienarchitektur bestimmt. Musikstudio und Videostudio erhalten keine eigenen Login-, Queue-, Job- oder Medienverwaltungs-Systeme.

## Persistierte Daten

- Auftragseigentümer, Tenant, App, Provider, Capability und exakte Providerverbindung.
- SHA-256-Fingerprint des normalisierten Auftrags und Hash des Idempotency-Schlüssels.
- Request-Payload ausschließlich als AES-256-GCM-Ciphertext mit Nonce, gewrapptem Data Key und Key-Version.
- Der DEK ist exakt 32 Byte und wird mit AES-KW nach RFC 3394 gewrappt (40 Byte im D1-Feld); die AAD bindet Job, Tenant, User, App, Provider und Capability.
- Status, Versuchszähler, Zeitpunkte, opake Provider-Task-ID und kontrollierte Fehlercodes.
- Ergebnisreferenz auf einen privaten, gleichnamigen Tenant-/User-Medieneintrag.

**Nicht gespeichert werden:** Klartext-Prompt, Klartext-Lyrics, API-Key, Provider-Secret, signierte Download-URL, rohe Provider-Antwort oder Audio-/Videobytes. Das Outbox-Ereignis enthält nur Job-ID und Steuerdaten.

## Zustandsmodell

`queued → dispatching → running → succeeded`

Alternative Pfade sind `failed`, `expired` und `cancel_requested → cancelled`. Ein beendeter Zustand kann nicht wieder geöffnet oder gelöscht werden. Ein Retry ist ein expliziter Übergang zurück zu `queued` und erzeugt eine neue Outbox-Sequenz.

Ein erfolgreicher Auftrag benötigt einen privaten Medien-Datensatz desselben Users und Tenants. Ein Status `queued` oder eine Provider-Task-ID ist noch kein fertiges Medium.

## Outbox

Das Einfügen eines Jobs und seines ersten `dispatch`-Ereignisses geschieht über einen SQLite/D1-Trigger in derselben Transaktion. Ein Consumer kann ein Event mit Lease-Owner, Lease-Ablauf und Token-Hash übernehmen und nach erfolgreichem Weiterreichen quittieren. Nicht gestartete Dispatch-Events werden bei einem Widerruf auf `superseded` gesetzt; zusätzlich entsteht ein `cancel`-Ereignis.

Ein Cloudflare-Queue-Consumer, Scheduler, D1-Binding und Provider-Aufruf sind bewusst nicht Teil dieser Migration. Der Outbox-Eintrag ist der dauerhafte Beleg, aus dem eine spätere Queue-Einbindung zuverlässig und wiederholbar zustellen kann.

## Autorisierung und Widerruf

Beim Anlegen prüft die Datenbank aktive Tenant-Mitgliedschaft, aktiven Tenant, exakten User-/Tenant-Besitzer, verifizierte Providerverbindung und die noch gültige Einwilligung für genau Provider und Capability. Die Fremdschlüssel binden Job und Ergebnisdatei an dieselbe Identität.

Der Widerruf einer Einwilligung, Providerverbindung, Mitgliedschaft oder die Sperrung eines Kontos/Tenants markiert alle noch aktiven Jobs zur Kündigung und erzeugt das passende Outbox-Ereignis. Der Consumer muss die Provider-Stornierung bestätigen, bevor er den Job endgültig als `cancelled` markiert.

## Betriebsgrenze

**Status:** Schema und SQLite-Vertragstest; keine produktive Bereitstellung.

Diese Migration beweist keine produktive Bereitstellung. Auf dem aktuellen `main` existieren weiterhin keine D1-Bindung, keine angewendete Remote-Migration, kein Queue-Binding, kein Consumer, kein produktiver Login-/Session-Ausstellungsfluss und kein ACE-Step-Modellserver. Die Music- und Video-Worker-Routen bleiben daher fail-closed.

Vor einer Aktivierung sind zusätzlich serverseitige Quotas, Rate-Limits, Kostenobergrenzen, idempotente Request-Behandlung, CSRF, private R2-Ablage, Schlüsselverwaltung, Worker-Consumer, sichere Ergebnisprüfung, Abbruch/Timeout und echte Medien-End-to-End-Tests erforderlich.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

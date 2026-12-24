# HalDo Media Request Payload Envelope – AES-256-GCM + AES-KW

**Status:** Implementierter Kryptografie-Baustein mit Node/WebCrypto-Vertragstests; noch nicht produktiv in einen Job-Endpunkt integriert.  
**Code:** worker/media-payload-crypto.js  
**Migration:** migrations/0004_media_payload_key_wrapping.sql  
**Tests:** scripts/test-media-payload-crypto.mjs

## Ziel

Songideen, Liedtexte und Video-Prompts dürfen in D1 niemals als Klartext stehen. Jeder Job erhält einen frischen zufälligen 256-Bit Data Encryption Key (DEK). Der Request-Inhalt wird mit AES-256-GCM verschlüsselt; der DEK wird mit einem versionierten AES-KW Key Encryption Key (KEK) gewrappt.

- Payload: AES-256-GCM, 12-Byte Nonce, 128-Bit Authentifizierungs-Tag.
- Schlüssel-Wrapping: AES-KW nach RFC 3394; ein 32-Byte DEK ergibt exakt 40 Byte Wrapped Key.
- Key-Version: eindeutige Version aus einem serverseitigen Worker-Secret-Keyring.
- Kontextbindung (AAD): Job-ID, Tenant-ID, User-ID, App-ID, Provider-ID und Capability-ID.
- D1 speichert nur Ciphertext, Wrapped DEK, Nonce, Algorithmus und Key-Version. Kein Klartext-Prompt und keine Klartext-Lyrics.

## Keyring

Der Worker-Secret-Wert ist ein JSON-Objekt mit Versionen und Base64url-codierten 32-Byte-KEKs:

    {
      "v1": "<base64url-encoded 32-byte key>",
      "v2": "<base64url-encoded 32-byte key>"
    }

Der aktive Key-Version-Identifier wird serverseitig gewählt. Neue Jobs werden mit dem aktuellen KEK verschlüsselt; ältere Versionen bleiben nur solange im Keyring, wie noch nicht migrierte aktive Job-Datensätze entschlüsselt werden müssen. Die Keys dürfen niemals in Browser-JavaScript, Projekt-JSON, D1 oder Logs geschrieben werden.

## Kryptografischer Ablauf

1. Server validiert und normalisiert den Job-Inhalt und seinen Eigentümer-/Providerkontext.
2. Ein zufälliger DEK und eine zufällige 12-Byte-Nonce werden generiert.
3. Der normalisierte Payload wird mit AES-256-GCM und kontextgebundenen AAD-Bytes verschlüsselt.
4. Der DEK wird mit dem KEK der gewählten Key-Version durch AES-KW gewrappt.
5. Der rohe DEK-Bytepuffer wird im finally-Block überschrieben.
6. Nur der Ciphertext-Umschlag wird in den D1-Jobdatensatz übernommen.
7. Beim Entschlüsseln wird zunächst der exakte Eigentümer-/Jobkontext aus D1 neu geladen und autorisiert. Eine Änderung von User, Tenant, Job, Provider oder Capability macht die GCM-Authentifizierung ungültig.

## Release-Grenze

Die Funktion ist ein getesteter Kryptografie-Baustein, kein produktiver Job-Endpunkt. Ein bestandener Roundtrip-Test beweist weder einen vorhandenen KEK-Secret-Wert noch eine konfigurierte D1-Datenbank oder einen Provider. Der Worker darf Job-Payloads erst annehmen, sobald Authentifizierung, Session-Ausgabe, CSRF, Tenant-Prüfung, Quotas, D1, Queue und private Ergebnisablage vollständig eingerichtet und separat freigegeben sind.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**

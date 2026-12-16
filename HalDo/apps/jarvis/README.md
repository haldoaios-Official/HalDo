# HalDo Jarvis AI Pro Max

Kanonischer Quellordner des eigenständigen Jarvis-Assistenten.

## Laufzeitdatei
- `haldo-jarvis.js` – lokaler Assistentenkern mit App-Launcher-Verbindung, Skill-Registrierung, Risikostufen, expliziten Freigaberegeln und Nutzung des gemeinsamen HalDo Voice Hub.

## Einbindung
Die zentrale Shell bleibt `index.html`. Auf GitHub Pages im Projektpfad `/HalDo/` lädt sie Jarvis über `./HalDo/apps/jarvis/haldo-jarvis.js`. Die gemeinsame Stimme, Registry, Launcher- und Fenster-/Speicher-APIs bleiben bestehende zentrale Dienste; Jarvis dupliziert sie nicht.

## Funktionsgrenzen
Der Browserkern unterstützt lokale Hilfe-/Statusbefehle und die geprüften Skill-/Bestätigungsregeln. Externe KI-Provider, autonome OS-Administration, Gerätezugriffe und vollautomatische Aktionen sind ohne sichere Backend-/Adapterintegration nicht verfügbar und werden nicht als fertig bezeichnet.

**Regel:** Dies ist die einzige aktive Quelle für Jarvis; keine parallele Kopie unter `js/` behalten.

## Sicherheitsvertrag für bestätigungspflichtige Skills

- `runSkill(id, context)` führt nur Skills mit Risikostufe `safe` aus. Ein drittes Argument wie `true` erteilt keine Freigabe.
- Skills mit Risikostufe `confirm` bleiben bei direkten API-Aufrufen gesperrt und liefern `confirmation-required`.
- Die UI zeigt für freigabefähige Skills einen eigenen Ausführen-/Bestätigen-Schalter. Ein Bestätigungs-Skill wird erst nach der sichtbaren Browserabfrage ausgeführt.
- Die interne Freigabe ist ein einmaliges, nicht exportiertes Objekt. Es ist an Skill-ID und Kontext gebunden, läuft nach 60 Sekunden ab und wird beim Verbrauch gesperrt. Sie wird weder gespeichert noch als öffentliche API ausgegeben.
- `blocked`-Skills haben keinen Ausführen-Schalter und bleiben auch bei direktem Aufruf gesperrt.

Der Browserregressionstest prüft Ablehnung ohne Zustimmung, Ablehnung des Boolean-Bypass, explizite Zustimmung per UI, genau eine Ausführung und die sichtbare Sperre blockierter Skills.

**Grenze:** Diese Freigabe schützt die lokale Skill-API vor Boolean-Bypass und versehentlicher Wiederverwendung. Sie ist keine serverseitige Benutzer-Authentifizierung und schaltet weder externe Provider-Aufrufe noch Geräte-/OS-Administration frei.

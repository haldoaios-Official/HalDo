# HalDo Jarvis AI Pro Max

Kanonischer Quellordner des eigenständigen Jarvis-Assistenten.

## Laufzeitdatei
- `haldo-jarvis.js` – lokaler Assistentenkern mit App-Launcher-Verbindung, Skill-Registrierung, Risikostufen, expliziten Freigaberegeln und Nutzung des gemeinsamen HalDo Voice Hub.

## Einbindung
Die zentrale Shell bleibt `index.html`. Auf GitHub Pages im Projektpfad `/HalDo/` lädt sie Jarvis über `./HalDo/apps/jarvis/haldo-jarvis.js`. Die gemeinsame Stimme, Registry, Launcher- und Fenster-/Speicher-APIs bleiben bestehende zentrale Dienste; Jarvis dupliziert sie nicht.

## Funktionsgrenzen
Der Browserkern unterstützt lokale Hilfe-/Statusbefehle und die geprüften Skill-/Bestätigungsregeln. Externe KI-Provider, autonome OS-Administration, Gerätezugriffe und vollautomatische Aktionen sind ohne sichere Backend-/Adapterintegration nicht verfügbar und werden nicht als fertig bezeichnet.

**Regel:** Dies ist die einzige aktive Quelle für Jarvis; keine parallele Kopie unter `js/` behalten.

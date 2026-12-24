# HalDo Video Studio Pro

Kanonischer Quellordner der eigenständigen Videostudio-App im HalDo-Projekt.

## Laufzeitdatei

- `video-studio-pro.js` – aktive Video-Studio-Oberfläche und Browser-Editor

Die Haupt-Shell bleibt die Repository-Root-Datei `index.html` und lädt das Modul über `./HalDo/apps/video-studio-pro/video-studio-pro.js`.

## Nachgewiesener Funktionsumfang

Browserkompatible Clips importieren, Clip-Reihenfolge und In-/Out-Trim bearbeiten, Einzelclip-/Playlist-Vorschau, Titel-Overlay, WebM-Export über Canvas Capture/MediaRecorder und Projekt-JSON. Clips lassen sich am aktuellen Abspielkopf in zwei direkt aufeinanderfolgende Abschnitte teilen. Die Quelldateien werden nicht in das Projekt eingebettet und müssen beim späteren Öffnen erneut importiert werden; ein gespeicherter Quellenverbund verknüpft dabei alle aus derselben Datei geteilten Abschnitte nach einem einzigen erneuten Import.

## Clip-Audio-Mixer (24.12.2026)

- Jeder importierte Clip besitzt einen eigenen Lautstärkeregler von 0 bis 200 Prozent und einen Stummschalter.
- Der Gain wird in der Vorschau angewendet und beim WebM-Export über einen gemeinsamen Web-Audio-Gain-Knoten in die exportierte Tonspur übernommen.
- Die Projektdatei bleibt bei Formatversion 1. Neue `volume`-/`muted`-Felder werden gespeichert; ältere v1-Projekte ohne diese Felder werden weiterhin mit 100 Prozent und nicht stumm geladen.
- Beide Aktionen sind bei ausgewähltem Clip auch im gemeinsamen HalDo-App-Menü auffindbar.

Die Browser-Abnahme prüft den realen Clip-Regler, das Stummschalten im exportierten WebM anhand decodierter PCM-Pegel sowie das Speichern/Wiederherstellen und die Kompatibilität älterer Projektdateien.

## Schnitt am Abspielkopf (24.12.2026)

- Der ausgewählte Clip kann an der aktuellen Abspielkopfposition geteilt werden, sofern auf beiden Seiten mindestens 0,1 Sekunden Quellmaterial verbleiben.
- Beide Segmente bleiben direkt hintereinander, übernehmen Lautstärke/Stummschaltung und können einzeln verschoben, getrimmt oder entfernt werden.
- Das gemeinsame A–Z-Menü bietet dieselbe Aktion. Sie ist nur bei verfügbarer Quelle, geladenem Video, gültiger Abspielkopfposition und freier Clip-Kapazität aktiv.
- Projekt-JSON speichert einen Quellenverbund für geteilte Segmente. Nach dem Wiederöffnen stellt ein einmaliger erneuter Import der Quelldatei alle zugehörigen Segmente wieder her. Ältere v1-Projekte bleiben lesbar.
- Der Chromium-Hauptshell-Test prüft Teilung, lückenlose Schnittgrenzen, Quellenwiederherstellung, Wiedergabe und einen WebM-Export mit beiden Segmenten.

## Noch nicht als fertig freigegeben

Mehrspur-Timeline, getrennte Video-/Audio-/Titelspuren, Übergänge, Titel-/Untertitelspuren, Effekte/Keyframes, Crop/Transform, Farbkorrektur, Audio-Wellenformen, Proxy/Relink und Ausgabeprofile benötigen weitere Umsetzung und Abnahme. Der neue Clip-Audio-Mixer ersetzt noch keinen vollständigen Mehrspur-Audio-Mixer.

**Regel:** Diese Datei ist die einzige aktive Quelle für dieses Modul. Keine zweite Kopie im Repository anlegen.
## HALDO LIVE PRODUCTION WORLD – gemeinsame Crew (23.12.2026)

Das Videostudio verwendet die zentrale `H.LiveProductionWorld.publish()`-API. Das gemeinsame Modul fügt dem dynamisch geöffneten Videostudio-Fenster eine Crew-Ansicht hinzu: Regie, Darsteller im Quellmaterial, Kamera, Schnitt/Postproduktion und HalDo Cyborg. Die Statusanzeige folgt tatsächlichem Clip-Import, Vorschau, WebM-Export und Fehlern.

Die Darstellerrolle bezieht sich nur auf Personen im importierten Quellvideo. Es gibt noch keine KI-Schauspieler, autonome Regie oder KI-Schnittaktionen. Das persönliche HalDo-Porträt kommt aus der bestehenden Foto-Bibliothek; `logo.png` bleibt als separates Original-Logo unverändert.

**Abgrenzung:** Die Crew ist eine funktionale 2D-Statusansicht. Realistische 3D-Schauspieler, Regie- und Kameraleute, Szenen-Rigs, Motion Capture, phonemgenaue Lippen-Synchronisation, automatischer KI-Schnitt und produktive KI-Filmproduktion sind weitere Ausbaustufen. Details stehen im [gemeinsamen Live-Production-Masterplan](../../../docs/HALDO_LIVE_PRODUCTION_WORLD_MASTERPLAN.md).

## Live Identity Stage (24.12.2026)

The shared Live Production World presents the same six personal HalDo role shortcuts as Music Studio. Their photos come from the saved local Welcome persona assignments and each shortcut opens the canonical shared HalDo.LivingAvatar. The selected role is highlighted; listening, thinking and speaking states follow the shared Identity Bridge. The stage remains compact so the main timeline and preview keep their working area.

The role portraits are 2D personal-photo variants with subtle, reduced-motion-aware status movement. They are not synthetic actors, full 3D bodies or a lip-synced facial rig. AI-generated actors and generated video remain separate capabilities that need a real provider and end-to-end rendering proof.

## KI-Videoproduktion – Provider-Vertrag (24.12.2026)

Das Video Studio besitzt jetzt einen eigenen, zunächst deaktivierten KI-Arbeitsbereich für **Text-zu-Video**, **Bild-zu-Video** und **Audio-zu-Video**. Einstellbar sind Szenen-Prompt, gewünschte Clipdauer, Seitenverhältnis, Auflösung und – soweit der Provider es unterstützt – synchronisiertes Audio.

### Browser-Vertrag

Die App erkennt optional einen ausdrücklich verbundenen Dienst:

```js
window.HalDoServices = window.HalDoServices || {};
window.HalDoServices.video = {
  async generateVideo(request) {
    // Promise<{
    //   videoBlob: Blob,
    //   fileName?: string,
    //   mimeType?: string
    // }>
    // oder { videoUrl: string, fileName?: string, mimeType?: string }
  }
};
```

Der Request enthält `mode`, `prompt`, `durationSeconds`, `aspectRatio`, `resolution`, `synchronizedAudio`, optional `referenceImage: File` oder `referenceAudio: File` und ein `AbortSignal`. Die UI sendet diese Angaben ausschließlich nach ausdrücklichem Klick. Die App akzeptiert nur fertige Video-Bytes oder eine gleich-origin Video-URL. Ein Job-Identifier oder `queued`-Status ist niemals ein fertiger Clip.

Fertige Medien werden mit MIME-Prüfung, Origin-Prüfung und Größenbegrenzung heruntergeladen, vom vorhandenen Videoelement decodiert und anschließend über denselben `probeFile()`-Pfad als normaler Clip in die bestehende Timeline eingefügt. Der Clip kann danach verschoben, geteilt, getrimmt, stummgeschaltet und gemeinsam mit dem Projekt exportiert werden. Referenzmedien sind auf 25 MiB, generierte Videoausgaben auf 100 MiB begrenzt.

### Backend- und Sicherheitsgrenze

`worker/index.js` reserviert `/api/haldo/video/v1/health`, `/generate`, `/jobs/{id}` und `/jobs/{id}/result`. Alle Video-Routen bleiben **fail-closed**: Health/Provider antwortet derzeit mit HTTP 503; fremde oder fehlende Origin wird bei schreibenden Job-Anfragen mit HTTP 403 abgewiesen. Der Request-Body wird vor Authentifizierung und CSRF-Prüfung nicht gelesen. Es sind weder Provider-Schlüssel noch Medien-Uploads im öffentlichen Browsercode hinterlegt.

Vor Aktivierung fehlen noch: echte Login-Sessions, sitzungsgebundener CSRF-Schutz, Tenant-/Quota-/Rate-Limit-Prüfung, private Referenz-/Output-Ablage, persistente Job-Queue, serverseitiges Job-Polling, Anbieter-Secrets sowie ein same-origin Download-Endpunkt. Ein Provider-Ergebnis wird erst nach Status `completed` geladen und auf tatsächliche Video-Bytes geprüft. Beim Schließen des Studiofensters wird ein laufender Job abgebrochen; verspätete Ergebnisse werden verworfen.

**Status:** KI-Video-Oberfläche und Browser-Adaptervertrag sind implementiert; ein produktiver Video-Provider ist noch nicht verbunden. Die Generierung bleibt deshalb deaktiviert und wird nicht simuliert.

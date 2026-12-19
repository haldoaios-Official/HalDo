# HalDo Emoji Pro Max

**App-ID:** `emoji-pro`  
**Kanonischer Quellpfad:** `HalDo/apps/emoji-pro/haldo-emoji-pro.js`  
**Shell:** `index.html`  
**Arbeitsstand:** 17.12.2026

## Funktionen im aktuellen Arbeitszweig

- Eigene Emoji-Szenen aus natürlich formulierter Beschreibung: Gedanken, aufeinander zulaufen, Umarmung, Kuscheln, Essen, Trinken und weitere Aktionen.
- Mehrere Handlungen können als Reihenfolge in einem Motiv kombiniert werden.
- Weibliche, männliche und neutrale Figuren sowie HalDo Human, AI, KI, Cyborg, Roboter und Hologramm.
- Deine freigegebenen HalDo-Porträts aus `PersonalPhotoLibrary` können Person A und Person B zugewiesen werden. Die Auswahl ist lokal; die Bilder werden nicht automatisch an einen Dienst gesendet.
- Gedankenblase, Position der Gedankenblase, Hintergrundstile und Motivname.
- Lokale Motivbibliothek im Browser; Export als SVG und PNG. Beim portablen Export werden ausgewählte Porträts in die Stickerdatei eingebettet.
- Direkte Übergabe aus dem Emoji-Studio an die Chat-Nachricht.
- Die App wird in A–Z unter K registriert und vom bestehenden Fenster-Manager geöffnet.

## Klar abgegrenzte KI-Funktionen

Die Szenen-/Handlungszuordnung im Browser ist eine lokale Worterkennung, keine Bild-KI. Ein echter Bildgenerierungsdienst kann später über `window.HalDoServices.emoji.generate(payload)` angeschlossen werden. Ohne diesen Dienst wird kein KI-generiertes Bild behauptet oder simuliert. Persönliche Bilder werden nur nach ausdrücklicher Auswahl als lokale Stickerressource verwendet.

## Chat und Datenschutz

HalDo Chat Pro speichert Nachrichten standardmäßig lokal in `chat_pro_v1`. Mehrere Unterhaltungskontexte können in eigenen HalDo-Fenstern geöffnet werden. Eine Zustellung an andere Personen funktioniert erst, wenn ein vertrauenswürdiger `window.HalDoServices.chat`-Adapter mit `send` und optional `subscribe` bereitsteht. Ohne diesen Adapter kennzeichnet die Oberfläche Nachrichten ausdrücklich als lokal und nicht zugestellt.

Der Adapter erhält nur die Nachricht, die der Benutzer bewusst absendet. KI-Zugriff auf Chatkontexte bleibt eine separate, standardmäßig deaktivierte Freigabe. API-Schlüssel und Provider-Geheimnisse gehören in ein abgesichertes Backend, nicht in die öffentliche GitHub-Pages-App.

## Grenzen / nächster Ausbau

- Derzeit keine angeschlossene produktive Bildgenerierung.
- Noch kein produktiver gemeinsamer Chat-Server, keine Konten-/Kontaktregistrierung und keine Ende-zu-Ende-Verschlüsselung.
- Die lokale Motiverkennung versteht nur die im Modul hinterlegten deutschen/englischen Suchbegriffe; Mehrsprachigkeit und feinere Szenensteuerung benötigen einen echten KI-Dienst und eigene Tests.
- Animation als exportierbarer Sticker sowie erweiterte Figurenbewegung bleiben Ausbaustufen.

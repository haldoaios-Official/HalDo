# HalDo Êzîdî Pro Max Professional

## App-Vertrag

- **Kanonische App-ID:** `ezidi` (bestehende ID beibehalten; keine zweite Êzîdî-App anlegen).
- **Aktive Implementierung:** `haldo-ezidi-pro-max.js`.
- **Haupt-Shell:** `/index.html` lädt `./HalDo/apps/ezidi/haldo-ezidi-pro-max.js) genau einmal.
- **Fach-Masterplan:** [HALDO_EZIDI_PRO_MAX_MASTERPLAN.md](../../../docs/HALDO_EZIDI_PRO_MAX_MASTERPLAN.md).
- **Projektjournal:** [HALDO_PROJECT_WORKLOG.md](../../../docs/HALDO_PROJECT_WORKLOG.md).

## Bereiche der App

1. Übersicht und Identität.
2. Eigenes HalDo-Logo und drei Flaggen-Designkonzepte (SVG).
3. Êzîdî-Unicode: 42 reguläre Buchstaben, zwei historische Buchstaben, zwei kombinierende Zeichen und ein Trennzeichen.
4. Historische Zeitleiste mit Mesopotamien, Sumer/Akkad, Elam, Assyrien/Babylonien, Medern, phönizisch/aramäischen und altpersischen Schrifttraditionen sowie späterer Êzîdî-Geschichte.
5. 72-Milet-Überlieferung mit wissenschaftlicher Einordnung.
6. 72-Ferman-Erinnerung, dokumentierte Verfolgungsgeschichte und Ferman 74.
7. Qewls/Beyts, Lalish, Şêx Adî und kulturelle Begriffe.
8. Quellenbibliothek mit Primärquellen, Fachliteratur und institutioneller Dokumentation.

## Symbole und Flaggen

Die Assets im Unterordner `assets/` sind eigene HalDo-Entwürfe. Sie dürfen nicht als offiziell verabschiedetes Logo oder als die einzig offizielle Êzîdî-Flagge bezeichnet werden. Die recherchierte kulturelle Dokumentation beschreibt mehrere heute gebrauchte Flaggenvarianten und weist darauf hin, dass eine universelle formelle Verabschiedung nicht belegt ist.

## Historische Sorgfalt

- Religiöse Kosmologie und mündliche Überlieferung werden als solche gekennzeichnet.
- Die 72 Milet sind eine Überlieferung; sie sind kein archivalischer Beweis, dass alle Kurden oder alle Menschen historisch Êzîdî gewesen seien.
- Die Zahl 72 bei den Ferman wird in der Forschung als symbolisch für zahlreiche Verfolgungen beschrieben, nicht als vollständig archivisch bewiesene Liste genau 72 Einzelerlasse.
- Medische Sprache wird nur fragmentarisch rekonstruiert; eine komplette medische Alphabet- oder Wortliste wird nicht erfunden.
- Regionale alte Schriften werden nicht automatisch einer modernen Ethnie zugeschrieben.
- Geschützte heilige Texte und Bildmaterial werden ohne geklärte Nutzungsrechte nicht vollständig kopiert.

## Status und Tests

Diese App ist auf dem Feature-Branch in die Haupt-Shell integriert. Sie ist **nicht** als vollständig abgenommen zu bezeichnen, bis das echte Chromium-Skript `scripts/test-ezidi-pro-max-browser.mjs`, die CI und die zusätzliche reale Geräte-/Fachprüfung bestanden sind.

Die Browserprüfung kontrolliert Registry-Eindeutigkeit, Launcher, Modulansicht, Unicode-Zeichen, Tabs, Symbolassets und schmale Viewports. Chromium-Emulation ist kein Ersatz für reale Safari-/iOS-, Android- oder Huawei-WebView-Hardwaretests.


## Ausbau der bestehenden App – 14.12.2026

Die Implementierung modernisiert die vorhandene App mit der ID `ezidi`; die alte Inline-App und deren Wortschatz werden nicht stillschweigend entfernt. Die neue Fachansicht stellt sechs Kapitel bereit: Glaube, Geschichte, Sprache, Regionen, Feste und Bücher. Der erste gemeinsame A–Z-Korpus umfasst 26 alphabetische Themenartikel, die fachlich mehreren Bereichen zugeordnet werden können.

**Abdeckungsstand der ersten Fassung:** Glaube 21 · Geschichte 12 · Sprache 10 · Regionen 6 · Feste 5 · Bücher 7 thematisch zugeordnete Artikel. Dies ist noch keine vollständige 26-Artikel-Abdeckung in jedem Fachbereich. Die fehlenden Themen bleiben als Arbeitsbestand dokumentiert.

Der alte Wortschatz (86 Wörter/Phrasen) wird weiterverwendet. Frühere Listen zu heiligen Wesen, Regionen, Festen und Büchern werden als Altbestand sichtbar gehalten, bis jede Aussage mit Fachliteratur und regionalen Gemeinschaftsquellen abgeglichen wurde.

Die App nutzt den zentralen HalDo Assistant Core und Voice Hub. Lokale Wissensartikel können als Antwort herangezogen und vorgelesen werden. Sprachsteuerung, freie Gespräche und KI-Antworten hängen von Browserberechtigungen und – für offene, nicht lokal hinterlegte Antworten – einem verbundenen sicheren Backend ab.

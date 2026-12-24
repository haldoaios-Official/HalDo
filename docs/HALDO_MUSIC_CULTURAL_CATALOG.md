# HalDo Musikstudio – Instrumente, Genres und Musikformen aus Kulturen weltweit

**Arbeitsstand:** 24.12.2026  
**Modul:** `HalDo/apps/music-studio-pro/music-cultural-catalog.js`  
**Einbindung:** Song Studio in `HalDo/apps/music-studio-pro/music-studio-pro.js`

## Ziel

Der Katalog ist ein echter Bestandteil des vorhandenen Song Studio. Instrumente, Genres und regionale beziehungsweise religiöse Musikformen können direkt im Song Composer durchsucht, gefiltert und ausgewählt werden. Die Auswahl wird im bestehenden Songprojekt gespeichert und mit Metadaten an einen später verbundenen Musikdienst übergeben. Es entsteht keine zweite Musik-App und keine neue Speicher- oder Fensterarchitektur.

Die Instrumentliste wird alphabetisch dargestellt und kann nach Kultur/Region und Suchtext gefiltert werden. Der Genre- und Formenkatalog verwendet ebenfalls alphabetische Auswahl. Ältere Instrument-IDs und gespeicherte Songprojekte bleiben kompatibel.

## Saubere Fachtrennung

Die eingereichte A–Z-Liste enthält mehrere unterschiedliche musikalische Kategorien. HalDo führt sie getrennt:

| Kategorie | Beispiele | Bedeutung im Composer |
|---|---|---|
| Instrument | Tembûr, Daf, Oud, Kora, Erhu, Bağlama | Auswahl der gewünschten Klangquelle |
| Genre / Stil | K-Pop, Britpop, Afrobeat, Highlife, Schlager, Salsa | Grobe Stil- und Produktionsrichtung |
| Regionale Lied- oder Gesangsform | Dengbêj, Kilam, Lawik, Uzun Hava | Vortrag, Repertoire oder Liedform |
| Tanz- und Musikform | Halay, Horon, Zeybek, Govend, Dabke | Rhythmische und gemeinschaftliche Aufführungsform |
| Modalsystem | Maqam | Melodische Ordnung, nicht als gewöhnliches Genre etikettiert |
| Ensembletradition | Gamelan | Ensemble- und Aufführungskontext, nicht ein einzelnes Instrument |
| Sängerrolle / Vortragstradition | Stranbêj, Dengbêj | Bezeichnung für Vortragende und ihre Tradition, nicht bloß ein Pop-Genre |

## Êzîdische religiöse Überlieferung

Qewl/Qawl und Beyt werden als eigene Formen geführt und nicht als beliebige Pop-Genres behandelt. Qewls sind religiöse Hymnen mit eigener mündlicher Überlieferung und zugehörigen Melodien (Kubrî). Der Katalog kennzeichnet Qewl und Beyt als kulturell geschützte Formen. Bei Auswahl einer solchen Form verlangt HalDo vor lokaler Skizze oder Provider-Übermittlung eine ausdrückliche Bestätigung für genau diese Auswahl. Die Bestätigung ist eine Bedienerentscheidung, kein Ersatz für Zustimmung, Wissen oder Prüfung durch die betreffende Gemeinschaft.

Bei Instrumenten werden die belegten Kontexte ebenfalls differenziert: Die Cambridge-Studie beschreibt die große Daff und Shabbāba als sakrale Instrumente; die kleine Daff, Miṭbadj, Zurna, Ṭabl und Tanbūr erscheinen in weltlichen Zusammenhängen. Die Daff ist also nicht pauschal nur sakral. Die Studie weist außerdem darauf hin, dass das Ensemble Ṭabl und Zurna auf sakralem Boden untersagt ist. HalDo zeigt diese Kontextinformationen, behauptet aber keine vollständige religiöse Freigabe oder lokale Autorität.

## Wichtige Zuordnungskorrekturen

- **Choro** ist als brasilianische Instrumentalmusik aus Rio de Janeiro einsortiert, nicht als bulgarische oder allgemeine Balkan-Tanzform.
- **Bandari** ist im Katalog der iranischen Musik zugeordnet und nicht pauschal der arabischen Musik.
- **Maqam** wird als melodisches Modalsystem markiert, nicht als Genre.
- **Gamelan** wird als Ensemble- und Musiktradition geführt.
- **Halay, Horon und Zeybek** stehen bei regionalen Tanz- und Musikformen.
- **Kemençe** ist mehrdeutig: Das türkische Kulturministerium unterscheidet klassische/ottomanische Kemençe und Karadeniz Kemençesi. HalDo hält sie als getrennte Auswahlwerte auseinander.
- **Gadulka** ist als bulgarisches Streichinstrument geführt.
- **Duduk** ist nicht eine einzige Instrumentenklasse: Der armenische Duduk ist eine Doppelrohrblatt-Kurzoboe; der Balkan-Duduk/Duduče ist eine Block- bzw. Schnabelflöte. **Qernête/Qernte** bleibt als eigener kurdischer Doppelrohrblatt-Eintrag markiert und wird nicht stillschweigend mit einer anderen Duduk-Bauform verschmolzen.
- **Crwth/Cruit** wird als historische gestrichene Leier beschrieben, nicht als Bogenharfe.

Bezeichnungen wie **Cevara, Czele, Čampara und Şimşal** bleiben sichtbar, sind aber ausdrücklich als prüfbedürftig markiert. Unklare Schreibweisen oder regionale Zuordnungen werden nicht durch erfundene Instrumentenbeschreibungen verdeckt.

## Verfügbarkeit und echte Klänge

Ein Katalogeintrag ist keine installierte Klangquelle. Das Feld `availability` unterscheidet:

- `local-generic-engine`: In der aktuellen lokalen DAW existiert eine generische Synth-/Drum-Funktion. Das ist kein authentisches Instrumentensample.
- `provider-request-only`: Das Instrument kann als Produktionswunsch an einen später verbundenen Provider übergeben werden. Ein echtes Sample oder eine KI-Ausgabe ist damit nicht nachgewiesen.
- `needs-community-review`: Die genaue Benennung, Bauform oder regionale Zuordnung ist vor einer klanglichen Implementierung fachlich zu prüfen.

Die lokale Songskizze verwendet weiterhin die bestehenden HalDo-Synth-/Drum-Spuren. Originalsamples für Tembûr, Daff, Duduk, Oud, Kora, Guzheng, Sitar und alle weiteren Kataloginstrumente gelten erst dann als verfügbar, wenn entsprechende Audiodaten oder ein getesteter Synthesizer/Sample-Provider tatsächlich eingebunden sind. Ein Produktiv-KI-Musikprovider ist zum Arbeitsstand nicht verbunden.

## Quellen und Nachweise

- [Encyclopaedia Iranica – Qawl](https://www.iranicaonline.org/articles/qawl/) – religiöse Bedeutung, mündliche Überlieferung und Rezitationspraxis der Yezidi-Qawls.
- [Harvard Oral Tradition – The Yezidi Religious Music](https://www.journal.oraltradition.org/the-yezidi-religious-music/) – Einordnung und Analyse der Qewls als religiöse Hymnen.
- [Cambridge – Les Instruments de Musique chez les Yezidi de l'Irak](https://www.cambridge.org/core/journals/yearbook-of-the-international-folk-music-council/article/abs/les-instruments-de-musique-chez-les-yezidi-de-lirak/1B9ED2706A4762BB2E8D6246589E26E4) – sakrale und weltliche Instrumentkontexte, Daff, Shabbāba, Miṭbadj, Zurna, Ṭabl und Tanbūr.
- [Republic of Türkiye Ministry of Culture – Varieties of Style, Scale and Rhythm](https://www.ktb.gov.tr/EN-120260/varieties-of-style-scale-and-rhythm-and-spheres-of-use.html) – Türkü, Uzun Hava, Kırık Hava, Tanzformen und regionale Skalen-/Makam-Begriffe.
- [Republic of Türkiye Ministry of Culture – Kemençe](https://www.ktb.gov.tr/EN-98673/kemence.html) – Unterschied zwischen klassischer Kemençe und Karadeniz Kemençesi.
- [Universität Würzburg – Duduk (Armenien)](https://www.musikwissenschaft.uni-wuerzburg.de/en/musikinstrumente/bestand/inventarliste/de462-duduk/) – Doppelrohrblatt-Kurzoboe und Namensvarianten in Nachbarregionen.
- [The Metropolitan Museum of Art – Düdük](https://www.metmuseum.org/art/collection/search/501920) – Abgrenzung Balkan-/Türkei-Düdük als duct flute gegenüber armenischem Doppelrohrblatt-Duduk.
- [Hanover College – Kurdish Music Example](https://isle.hanover.edu/isle2/Ch13Music/Ch13Kurdish.html) – Qernête als kurdisches Doppelrohrblattinstrument.
- [Universität Würzburg – Gadulka](https://www.musikwissenschaft.uni-wuerzburg.de/musikinstrumente/organologie/doku/teilsammlung-fritz-degel-website/europa-nord-ost/) – Instrumentenkunde der bulgarischen gestrichenen Laute.
- [IPHAN Brasil – Choro](https://bcr.iphan.gov.br/bens-culturais/choro/) – Choro als brasilianische musikalische Ausdrucksform mit Wurzeln im 19. Jahrhundert.
- [Hartenberger World Musical Instrument Collection – Gadulka](https://wmic.net/fiddle-gadulka-bulgarian/) – ergänzende Angaben zur Gadulka-Bauform.

## Qualitätsregeln

1. Kulturelle Kategorien bleiben voneinander unterscheidbar; ein Tanz, eine Gesangsrolle, ein Modalsystem oder ein Ensemble wird nicht automatisch als Genre klassifiziert.
2. Regionale Varianten und Schreibweisen erhalten stabile, projektkompatible IDs.
3. Unsichere Begriffe werden markiert, nicht erfunden erklärt.
4. Geschützte Formen erfordern eine bewusste Auswahlbestätigung; diese ersetzt keine Community-Freigabe.
5. Kein Instrument wird als spielbar ausgegeben, solange kein echter Sample-, Synthese- oder Providerpfad existiert.
6. Erst nach Chromium-Prüfung der Katalogdarstellung, Filter, Song-Speicherung, Projektwiederöffnung und Provider-Payload darf die Integration freigegeben werden.

## Lokale Genre- und Formwirkung

Der lokale Songskizzen-Generator verwendet neben Stimmung und Liedtext auch Genre- und Formauswahl für seine generischen 16-Step-Rhythmusprofile. Beispielsweise führen ausgewählte regionale Tanzformen wie Halay, Govend oder Horon zu einem anderen Step-Muster als die syncopierten Startprofile für Afrobeat, Highlife, Amapiano, Salsa oder Choro. Genre und Form gehen zudem in den deterministischen Seed der Melodie ein. Das erzeugt einen bearbeitbaren HalDo-Entwurf, aber keine fachlich authentische Rekonstruktion einer Kulturtradition. Lokale Klänge bleiben generische Synth-/Drum-Sounds.

**Duduk/Qernête-Trennung:** Die drei Typen sind getrennt auswählbar: armenischer Duduk (Doppelrohrblatt-Kurzoboe), Balkan-Duduk/Duduče (Block-/Schnabelflöte) und kurdisches Qernête (eigenständiger Doppelrohrblatt-Eintrag mit Prüfhinweis).

## Lokale Synthese-Näherung nach Instrumentfamilie

Die Song-Auswahl wird nicht nur im Projekt/Provider-Payload gespeichert. Die aktive Auswahl steuert auch die vorhandenen lokalen Web-Audio-Stimmen: gezupfte Instrumentfamilien erhalten einen kurzen pluck-artigen Verlauf, Streichinstrumentfamilien eine langsamere Sägezahn-/Vibrato-Stimme, Blasinstrumentfamilien eine weichere Sinus-Stimme mit dezenter Modulation und Tasteninstrumente eine eigene Hüllkurve. Bass erhält eine stärker tiefpassgefilterte Stimme. Diese Profile greifen sowohl in der Echtzeit-Wiedergabe als auch im WAV-Mixdown.

Die UI benennt diese Zuordnung ausdrücklich als **Synthese-Näherung**. Sie ist weder ein Sample noch eine authentische Rekonstruktion des Instruments. Die Auswahl von Daff/Def/Rahmentrommel, Tabla, Darbuka oder Großtrommel verändert inzwischen auch die Parameter der generischen Drum-Oszillatoren (Kick-Frequenz/Abklingzeit sowie Noise-Filter und -Dauer). Die resultierenden Profile sind algorithmische Drum-Näherungen, keine Daff-/Tabla-/Darbuka-Aufnahmen oder verifizierten Performances.

## MIDI-Export und externe DAW-Kompatibilität

Der MIDI-Export übernimmt ausgewählte Instrumentwünsche aus dem Song Composer als General-MIDI-Program-Changes und ergänzt UTF-8-Tracknamen sowie Track-Textmetadaten. Für Tembûr/Laute wird beispielsweise ein Nylon-Guitar-Patch als generische Zupf-Näherung notiert; Duduk wird als Oboe-Familien-Patch gekennzeichnet; Erhu als Violin-Familien-Patch. Daff/Frame Drum, Tabla, Darbuka und Großtrommel erhalten unterschiedliche GM-Percussion-Noten auf Kanal 10 (MIDI Channel 9, nullbasiert). Diese Standard-Patches sind nur kompatible Klanghinweise für externe DAWs/Soundfonts und keine Behauptung authentischer Samples oder exakter kultureller Instrumentklänge.

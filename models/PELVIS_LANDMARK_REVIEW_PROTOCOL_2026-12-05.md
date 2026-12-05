# HalDo · Fachprüfprotokoll für Becken-Landmarken

**Dokument-ID:** \`haldo-pelvis-landmark-review-2026-12-05-v1\`  
**Geltungsbereich:** ausschließlich der echte linke-ASIS-Raycasterfassungspunkt aus \`adult_male_pelvis\`  
**Status:** Review-Gate; keine automatische anatomische Freigabe; keine Registrierung

## 1. Zweck und Trennung der Nachweise

Die Erfassung und die fachliche Prüfung sind zwei getrennte Datensätze:

1. Der Erfassungsexport hält den unveränderten Raycast-Treffer, Original-GLB-Quellen, Dreiecksdaten, Matrix, Kamera, Ray und Viewport fest. Er bleibt \`unreviewed\`.
2. Der separate Fachprüfbericht referenziert den Export über SHA-256 und dokumentiert die unabhängige Prüfung. Er verändert den Erfassungsexport nicht.

Ein bestandener Erfassungs-Validator beweist nur Dateiquellen- und Zahlenkonsistenz. Ein bestandener Review-Validator beweist zusätzlich die Struktur, Hashbindung und Vollständigkeit des Review-Pakets. Keiner dieser Validatoren kann die fachliche Wahrheit einer Beurteilung oder die Qualifikation der eingetragenen Person technisch verifizieren.

## 2. Voraussetzung: echter Erfassungspunkt

Ein Review-Bericht ist nur für genau einen tatsächlich exportierten \`left_asis\`-Punkt zulässig. Der Erfassungsexport muss zuvor den vorhandenen Landmarken-Validator einschließlich der vier gepinnten Original-GLB-Dateien bestehen. Leere, geschätzte, synthetische oder aus Bounding-Boxen abgeleitete Koordinaten sind keine zulässige Grundlage.

Der Review-Bericht bindet sich an:
- Dateiname und SHA-256 des unveränderten Erfassungsexports,
- Landmarken-ID und Erfassungszeit,
- Quell-Mesh-ID, Originalpfad und Git-Blob-SHA.

Schon eine Änderung am Erfassungsexport führt zu einem anderen Hash und macht den bisherigen Review-Verweis ungültig.

## 3. Fachliche Prüffragen

Die prüfende Person muss jede Frage ausdrücklich mit \`true\` oder \`false\` beantworten:

- Ist tatsächlich das vorgesehene linke Coxal-Mesh sichtbar und getroffen?
- Ist die angeklickte Oberfläche am richtigen Knochenabschnitt identifizierbar?
- Entspricht die Stelle der operationalen Definition „Left Iliospinale, Summum“ aus FAA AM-82-09 (1982), Appendix A?
- Wurde die Spiegelableitung aus dem rechten Hüftbein ausdrücklich berücksichtigt und ist sie für den eng begrenzten Review-Zweck akzeptabel?
- Bleibt die Identifikation über mehrere unabhängige Kameraansichten konsistent?
- Ist die Original-GLB-Hierarchie einschließlich ihrer Spiegel-Skalierung unverändert geblieben?

Ein positives Ergebnis \`candidate-supported\` ist nur zulässig, wenn alle sechs Fragen positiv beantwortet wurden. \`candidate-rejected\` und \`deferred\` sind zulässige Ergebnisse, wenn der Punkt nicht passt oder die Beweislage nicht reicht. Ein unklarer Befund wird nicht aufgerundet.

## 4. Bildbelege

Mindestens drei echte Screenshot-Dateien aus drei unterschiedlichen mathematischen Quellachsen müssen beigefügt werden. Verfügbare Achsenbezeichnungen sind \`+X\`, \`-X\`, \`+Y\`, \`-Y\`, \`+Z\` und \`-Z\`. Diese Namen beschreiben nur die mathematische GLB-Quellachse, nicht anterior/posterior, links/rechts oder superior/inferior.

Jeder Beleg enthält:
- die Quellachse,
- einen relativen Pfad innerhalb des Evidence-Verzeichnisses,
- den SHA-256-Hash der echten Bilddatei.

Der Validator prüft Dateiexistenz, Bildsignatur, Pfadsicherheit und Hash. Er kann nicht beweisen, dass ein Screenshot die behauptete Ansicht oder anatomisch korrekte Stelle zeigt; das bleibt Teil der fachlichen Beurteilung.

## 5. Prüferangaben und Entscheidung

Der Bericht dokumentiert Name und fachliche Qualifikation der prüfenden Person sowie deren ausdrückliche Erklärung, unabhängig geprüft und die Spiegelherkunft berücksichtigt zu haben. Eine Organisation oder Praxis kann ergänzend angegeben werden.

Diese Felder sind Eigenangaben. HalDo kann weder Identität noch Zulassung, Berufserlaubnis oder fachliche Kompetenz anhand des JSON technisch bestätigen. Der Bericht muss eine nachvollziehbare fachliche Begründung von mindestens 80 Zeichen enthalten.

Zulässige Entscheidungen:
- \`candidate-supported\`: die sechs Prüffragen sind sämtlich positiv; der Punkt wird als fachlich unterstützter visueller Kandidat dokumentiert.
- \`candidate-rejected\`: der Treffer entspricht nicht ausreichend der Definition oder dem vorgesehenen Knochen.
- \`deferred\`: Sicht, Quelle oder Beweislage reichen nicht für eine belastbare Entscheidung.

## 6. Harte Grenzen nach jedem Ergebnis

Der Review-Bericht darf niemals:
- den ursprünglichen Erfassungsexport umschreiben,
- \`anatomicalApproval\` auf \`true\` setzen,
- eine Registrierungs- oder Ausrichtungsmatrix erzeugen,
- die linke Spiegelquelle als unabhängig beobachtetes linkes Präparat bezeichnen,
- rechte ASIS, PSIS oder andere Landmarken freischalten,
- eine klinische, diagnostische oder vollständige anatomische Freigabe behaupten.

Auch bei \`candidate-supported\` bleibt die Datei als spiegelbildliche Ableitung vom rechten Hüftbein gekennzeichnet. Die rechte ASIS bleibt bis zu einer ausdrücklich neuen, geprüften Arbeitsfreigabe gesperrt. Es findet in diesem Schritt keine bilaterale Registrierung statt.

## 7. Lokaler Ablauf nach einem echten Mesh-Klick

1. Im Viewer den Vier-Mesh-Becken-Quellraum laden, die sechs Kameraansichten zur Identifikation verwenden und ausschließlich den tatsächlich erkannten linken-ASIS-Oberflächenpunkt anklicken.
2. Den erzeugten JSON-Entwurf unverändert lokal speichern.
3. Erfassungsexport validieren:  
   \`node scripts/validate-anatomy-landmark-export.mjs <echter-export.json>\`
4. Eine an genau diesen Export gebundene Review-Vorlage erzeugen:  
   \`node scripts/validate-anatomy-landmark-review.mjs --template <echter-export.json> <review-vorlage.json>\`
5. Eine fachkundige Person füllt den Review-Bericht aus und legt mindestens drei echte, unterschiedliche Achsen-Screenshots in einem Evidence-Verzeichnis ab. Für jeden Screenshot werden Achse, relativer Pfad und SHA-256 eingetragen.
6. Bericht prüfen:  
   \`node scripts/validate-anatomy-landmark-review.mjs <echter-export.json> <review.json> <evidence-verzeichnis>\`

Die Vorlage wird nur erzeugt, wenn ein echter, bereits gültiger Export vorliegt. Sie enthält keine Koordinaten und ist absichtlich mit \`deferred\`, leeren Prüferangaben und offenen Prüffragen vorbelegt.

## 8. Freigabestatus

Dieses Review-Gate ist eine technische Prozesssicherung. Solange kein echter Mesh-Klick, kein unveränderter Erfassungsexport und keine fachkundige inhaltliche Beurteilung vorliegen, existiert kein akzeptierter Landmarkenpunkt. Der aktuelle Repository-Stand enthält noch keine echte linke-ASIS-Erfassung. Die bestehende Quelle ist weiterhin spiegelbildlich vom rechten Hüftbein abgeleitet und kein unabhängig beobachtetes linkes Präparat.

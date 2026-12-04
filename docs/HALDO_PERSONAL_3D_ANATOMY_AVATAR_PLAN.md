# HalDo Personal 3D Anatomy Avatar – Integrationsplan

**Produkt:** HalDo 3D Anatomie Pro Max Professional  
**Gemeinsame Identität:** HalDo Living Identity Engine  
**Stand:** 04.12.2026  
**Status:** Planung dokumentiert; keine persönliche 3D-Rekonstruktion oder anatomische Vollständigkeit behauptet.

## 1. Ziel

Die eigenen, vom Nutzer bereitgestellten Porträt- und Profilbilder sollen als Referenz für eine persönliche HalDo-Human-Figur innerhalb des Anatomie-Viewers dienen. Die Figur erhält eine erkennbare äußere Identität und kann als auswählbare Präsentations-/Lernfigur neben den anatomischen Modellen stehen.

**Wichtige Trennung:** Persönliche Fotos liefern visuelle Hinweise auf Gesicht, Haare, Bart, Hauterscheinung und Kopfproportionen. Sie zeigen keine inneren Organe, Knochen, Muskeln, Nerven oder Gefäße. Eine medizinisch korrekte Anatomie darf deshalb niemals aus Porträtbildern abgeleitet oder vorgetäuscht werden.

## 2. Zwei getrennte, kombinierbare Ebenen

### A. Persönlicher äußerer Avatar

- Referenzen: ausschließlich die vom Nutzer freigegebenen eigenen Originalbilder.
- Ableitungen: separate Head-/Face- und gegebenenfalls Ganzkörper-Avatar-Assets; Originale und `logo.png` bleiben unverändert.
- Gesichtskonsistenz: dieselbe Identitätsgrundlage wie bei den sieben HalDo-Formen (Android, Golden Angel, Robot, Clon, Cyborg, Jarvis, Human).
- Darstellung: Haut-/Körperoberfläche, Kleidung, Haare und Gesicht; keine medizinischen Aussagen.
- Für eine belastbare Ganzkörperrekonstruktion sind zusätzliche Ansichten (vorn, hinten, beide Seiten) oder ein geeignetes 3D-/Photogrammetrie-Verfahren erforderlich. Einzelne Porträts reichen dafür nicht aus.
- Vor öffentlicher Veröffentlichung persönlicher Ableitungen ist eine gesonderte Freigabe erforderlich. Rohbilder und biometrische Referenzen gehören nicht in öffentliche Repository-Dateien.

### B. Medizinisch geprüfte Anatomie

- Skelett, Muskeln, Organe, Gefäße, Nerven, Hautschichten und weitere Strukturen kommen aus separat beschafften, fachlich geeigneten 3D-Anatomiequellen.
- Jede Modellversion benötigt Herkunft, Lizenz, Attribution, Prüfsumme, Einheiten/Koordinaten, Profilzuordnung und fachlichen Prüfstatus.
- Keine medizinische Vollständigkeit aus Dateinamen, Lernkarten oder bloßen Mesh-Anzahlen ableiten.
- Alters-/Geschlechtsprofile nur mit tatsächlich passenden Modellen freigeben; keine bloße Skalierung eines Erwachsenenmodells als Kinder-/Neugeborenenanatomie.

## 3. Gemeinsame Viewer-Darstellung

Der Anatomie-Viewer soll zwei unabhängig steuerbare Ebenen unterstützen:

1. **Persönliche HalDo-Figur:** sichtbar/ausblendbar, drehbar und skalierbar; dient als persönliche äußere Referenz und Navigations-/Lernfigur.
2. **Anatomische Modellschichten:** separat auswählbar (z. B. Skelett, Muskeln, Organe, Gefäße, Nerven, Haut), sofern reale und lizenzgeprüfte Assets vorhanden sind.

Die persönliche Avatar-Haut darf nicht als medizinische Hautschicht ausgegeben werden. Anatomische Schichten müssen unabhängig von der persönlichen Avatar-Geometrie geladen, ausgeblendet und geprüft werden können.

## 4. Architektur und Datenfluss

- Die HalDo Living Identity Engine bleibt die einzige Quelle für die persönliche Identitäts-/Profilwahl.
- Die Anatomie-App konsumiert ein klar versioniertes Avatar-Profil über eine definierte Schnittstelle; sie erzeugt keine zweite Identitätsverwaltung.
- Die bestehende kanonische Anatomie-Laufzeit `HalDo/apps/anatomy/haldo-anatomy.js` bleibt die einzige Anatomie-App-Implementierung.
- Anatomische Modelle bleiben im Modellkatalog/Loader und werden nicht mit Avatar-Bilddateien vermischt.
- Avatar-Assets erhalten einen eigenen geschützten Pfad-/Assetvertrag; keine Rohfotos in `models/`, öffentlichen URLs oder LocalStorage.
- Fehler beim Laden einer Avatar-Ableitung dürfen den Anatomie-Viewer und seine medizinischen Modelle nicht blockieren.

## 5. Umsetzungsphasen und Abnahme

### Phase 1 – Asset- und Datenschutzvertrag
- Referenzbilder nur nach expliziter Freigabe verarbeiten.
- Originale unverändert halten; Ableitungen getrennt versionieren.
- Herkunft, Bearbeitungsschritte, Dateiformat und Hashes dokumentieren.
- Prüfen, dass private Bilddaten nicht in öffentliche Git-Historie, Logs oder Browser-Speicher gelangen.

### Phase 2 – Avatar-Prototyp
- Eine persönliche Kopf-/Gesichtsableitung erstellen und vom Nutzer auf Ähnlichkeit prüfen lassen.
- GLB-/GLTF-Struktur, Materialien, Texturen, Meshes, Rigging und Animationen validieren.
- Bei unzureichenden Ansichten keine vollständige Ganzkörperrekonstruktion behaupten.

### Phase 3 – Anatomie-Viewer-Anbindung
- Avatar-Ebene unabhängig vom anatomischen Modell laden und entfernen können.
- Gemeinsame Kamera/Koordinaten nur über geprüfte Transformationsparameter verbinden.
- Sichtbarkeit, Skalierung und Reset testen.
- Fehler/Fallback isolieren: Avatar-Fehler dürfen Anatomie-Funktionen nicht beschädigen.

### Phase 4 – Funktionstest und Freigabe
- Browser-Tests: Avatar laden/entladen, Anatomie-Layer unabhängig schalten, Modellwechsel, Resize, Mobilansicht, Ladefehler und Wiederherstellung.
- Asset-Tests: GLB-Signatur, JSON-/GLTF-Struktur, referenzierte Ressourcen, Texturen, Mesh-/Node-Zahlen und Animationen.
- Medizinische Abdeckung separat anhand eines strukturierten Manifestes prüfen.
- Erst nach bestandenen Tests und Nutzerfreigabe persönliche Ableitungen veröffentlichen.

## 6. Aktuell bekannte Grenzen aus dem Anatomy-Masterplan

Der aktuelle Hauptzweig beschreibt einen Teilbestand aus Wirbelsäulen-/Knochen-GLBs und einen begrenzten Viewer. Vollständige Organe, Weichteile, Haut-/Muskelschichten und ein vollständiger Körper sind nicht freigegeben. `models/manifest.json` und `models/sources.json` fehlen laut aktuellem Bestandsdokument weiterhin. Die persönliche Avatar-Ebene ist daher ein zusätzlicher, getrennter Entwicklungspfad und kein Ersatz für die fehlenden Anatomie-Assets.

## 7. Definition of Done

- [ ] Persönliche Avatar-Ableitung basiert nachweisbar auf den freigegebenen eigenen Referenzbildern.
- [ ] Originalbilder und `logo.png` bleiben unverändert.
- [ ] Keine privaten Rohbilder oder biometrischen Referenzen im öffentlichen Repository.
- [ ] Avatar und medizinische Anatomie sind getrennte, unabhängig steuerbare Ebenen.
- [ ] Anatomische Modelle haben nachvollziehbare Quelle und kompatible Lizenz.
- [ ] Avatar-Ladefehler beeinträchtigen den Anatomie-Viewer nicht.
- [ ] Browser-, Asset- und Regressionstests bestehen.
- [ ] Persönliche Ähnlichkeit und Veröffentlichung wurden vom Nutzer freigegeben.

**Qualitätsregel:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

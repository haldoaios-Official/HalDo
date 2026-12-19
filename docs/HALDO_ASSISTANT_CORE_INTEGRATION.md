# HalDo Assistant Core — gemeinsame Integration

Stand dieses Dokuments: 11. Dezember 2026  
Arbeitszweig: \`integration/human-atlas-on-current-main-20261207\`  
PR: #99 — offen, Draft; keine Veröffentlichung auf \`main\`.

## Ziel

HalDo AI OS soll nicht mehrere voneinander unabhängige Assistenten besitzen. Jarvis, HalDo AI/KI, Voice Hub, Voice Core, Living Avatar, Living Identity, Cyborg-/Roboterrollen und die späteren App-Adapter sollen dieselbe gemeinsame Schnittstellenfamilie verwenden.

Der neue Browser-Kern ist \`HalDo/apps/shared/haldo-assistant-core.js\` und stellt \`H.AssistantCore\` bereit. Er ersetzt die vorhandenen Module nicht, sondern verbindet ihre APIs und führt eine gemeinsame Sprachpräferenz. Die bestehenden App-IDs und Fenster bleiben erhalten.

## Gemeinsamer Befehlsweg

- Texteingaben und final erkannte Mikrofontranskripte aus dem universellen Voice Hub laufen zuerst über \`H.VoiceHub.process\`.
- Der gemeinsame Router übergibt den Befehl einmal an \`H.Jarvis.execute\`. Jarvis verarbeitet bekannte lokale Aktionen und Skills.
- Für freie Fragen übergibt Jarvis den Auftrag ausdrücklich markiert an die ursprüngliche Voice-Hub-Verarbeitung. Dadurch wird kein globaler Rekursionszähler benötigt und parallele Befehle umgehen nicht versehentlich den Router.
- Die Antwort wird über den vorhandenen Voice Hub ausgegeben.
- HalDo Voice Core nutzt ohne eigenen, ausdrücklich konfigurierten Provider-Endpunkt dieselbe TTS-/STT-Schnittstelle. Der Stop-Aufruf beendet auch die gemeinsame Wiedergabe.
- Das Sprach- und Stimmenstudio nutzt die gemeinsame Browser-Sprachausgabe, solange kein eigener Proxy-Endpunkt eingetragen ist.
- App-Module können weiterhin ihre App-Befehle über \`H.AppVoice\` registrieren. Die eigentliche Aktion bleibt der jeweiligen App zugeordnet.

## HalDo-Identitäten

Jarvis kann die bestehenden Rollen über Living Avatar und Living Identity öffnen bzw. ansprechen:

- HalDo AI
- HalDo KI
- HalDo Jarvis
- HalDo Cyborg
- HalDo Roboter
- HalDo Hologramm

Die Jarvis-Startansicht besitzt direkte Schaltflächen für AI, KI, Cyborg, Roboter und Hologramm. Sprachbefehle wie „Öffne HalDo KI“, „Öffne Cyborg“ und „Starte Roboter“ verwenden denselben Identitätspfad.

Die Rollen sind derzeit unterschiedliche Avatar-Modi und visuelle Behandlungen des vorhandenen HalDo-Originalporträts. Eigenständige fotorealistische 3D-Körper, autonome Roboter-Hardware, echte 3D-Gesichtsanimation und präziser Lippen-Sync sind dadurch noch nicht umgesetzt.

## Gemeinsame Spracheinstellung

\`H.AssistantCore.setLanguage()\` verwaltet die gemeinsame Locale und synchronisiert sie in die bestehenden Voice-Hub-, Avatar-, Jarvis-, Voice-Core- und Stimmenstudio-Einstellungen, damit die vorhandenen Module weiter funktionieren. RTL wird für Arabisch, Persisch, Hebräisch, Urdu und Sorani aktiviert.

Der Sprach-/Regional-Auswahldialog enthält derzeit 40 Einträge, unter anderem:

- Deutsch und Englisch
- Kurmancî / Êzîdî (\`ku-TR\`)
- Sorani (\`ckb-IQ\`)
- Türkisch, Arabisch, Persisch, Hebräisch, Französisch, Spanisch, Italienisch und Russisch
- Niederländisch, Polnisch, Portugiesisch, Schwedisch, Dänisch, Norwegisch, Finnisch, Griechisch
- Hindi, Urdu, Punjabi, Bengali, Chinesisch, Japanisch, Koreanisch, Vietnamesisch, Indonesisch, Swahili und weitere Sprachen

**Wichtige Grenze:** 40 auswählbare Locales bedeuten nicht 40 vollständig übersetzte Apps und garantieren nicht, dass Browser oder Gerät eine passende Stimme oder Spracherkennung installiert haben.

Die zentrale API `H.AssistantCore.getLanguageCapabilities(locale)` trennt nun pro Locale:
- UI-/Theme-/Wörterbuch-Katalogeintrag von einer vollständigen Übersetzung aller Apps;
- vorhandene Browser-TTS- und SpeechRecognition-APIs von tatsächlich installierten passenden Stimmen bzw. getesteter Dialektqualität;
- einen nur konfigurierten Voice-Core-Endpunkt von einer getesteten Provider-Verbindung;
- eine beliebige Voice-ID von einer verifizierten eigenen Stimme;
- normale TTS-Sprachausgabe von einem separaten KI-Gesangsmodell.

Die Reportfelder `localeQualityVerified`, `ownerIdentityVerified` und `providerConnectionTested` bleiben ausdrücklich `false`, bis echte, sprachspezifische Audio-/Transkriptions-/Einwilligungs- und Providerprüfungen hinterlegt sind. Die API fordert weder Mikrofonberechtigungen an noch sendet sie Test-Audio oder Netzwerkanfragen.
 Die vorhandenen zentralen UI-Übersetzungen decken derzeit nur einen kleineren Teil der Sprachliste ab. Kurmancî/Êzîdî und Sorani bleiben ausdrücklich als gewünschte Sprachen sichtbar; echte Sprachqualität muss pro Browser oder angebundenem Anbieter getestet werden.

## KI-Backend und Geräte

Freie KI-Antworten benötigen weiterhin einen vom Betreiber eingerichteten, geschützten HTTPS-Backend-Endpunkt. Ein eingetragener Endpunkt wird im Status als „konfiguriert, Erreichbarkeit nicht geprüft“ behandelt. Provider-API-Schlüssel gehören nicht in die öffentliche GitHub-Pages-Datei oder in Browser-LocalStorage.

Der Device Hub und die Cyborg-Brücke melden nur registrierte Module und ausdrücklich nachgewiesene Fähigkeiten. Sie stellen noch keine allgemeine Fernsteuerung, Fahrzeugtelemetrie oder Robotersteuerung bereit. Geräteeingriffe bleiben ohne vertrauenswürdigen nativen Adapter und Bestätigung gesperrt.

## Prüfungen

\`scripts/test-assistant-core-browser.mjs\` soll im Browser nachweisen:

1. Vorhandensein der bestehenden Assistant-, Voice-, Avatar-, Identity- und Device-Hub-APIs.
2. Sprach-/Locale-Synchronisierung inklusive \`ckb-IQ\`, RTL und der vorhandenen Kompatibilitätsspeicher.
3. Voice-Hub-Befehlsweg über Jarvis, inklusive finaler Sprachtranskripte.
4. Gleichzeitige lokale Befehle und freie Voice-Hub-Rückfälle ohne Rekursionsfehler.
5. Gemeinsame TTS-/STT-Weitergabe aus Voice Core.
6. Öffnen der AI-, KI-, Cyborg- und Roboter-Identitäten sowie der Jarvis-App.

Ein bestandener Browserlauf bestätigt nur die konkret geprüften Abläufe. Er ersetzt weder die Übersetzung aller App-Oberflächen noch externe KI-/Voice-Provider-Tests, Hardware-Adaptertests oder eine Produktabnahme aller HalDo-Apps.

/* HalDo System Center Pro — live inventory and readiness overview */
(function () {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Registry || !Array.isArray(H.Registry.featured)) return;

  var APP_ID = 'system-center';
  var APP_NAME = 'HalDo System Center Pro';
  var APP_ICON = '🧭';
  var FILTERS = [
    {id:'all',name:'Alle Status'},
    {id:'native',name:'Native Module'},
    {id:'dedicated',name:'Eigenständige Module'},
    {id:'generic',name:'Generische Platzhalter'},
    {id:'routeReady',name:'Route mit erkanntem Zielmodul'},
    {id:'moduleUnrouted',name:'Modul vorhanden · Route fehlt'},
    {id:'route',name:'Route ohne erkanntes Zielmodul'},
    {id:'missing',name:'Noch ohne Modul'}
  ];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function getCategories() {
    try { return H.Registry.getCategories ? H.Registry.getCategories() : {}; }
    catch (e) { return {}; }
  }
  function getRouteIds() {
    try { return H.SystemV157 && typeof H.SystemV157.routes === 'function' ? H.SystemV157.routes() : []; }
    catch (e) { return []; }
  }
  function getCategoryEntries(letter) {
    var byId = Object.create(null);
    function addAll(entries) {
      (entries || []).forEach(function (entry) {
        if (!entry || !entry.id) return;
        var id = String(entry.id);
        var current = byId[id];
        var currentHasName = !!(current && current.name && current.name !== 'Name noch offen');
        var incomingHasName = !!(entry.name && entry.name !== 'Name noch offen');
        // A placeholder from getCategoryCatalogApps must never hide a real name
        // returned by getCategoryApps or another registry-backed source.
        if (!current || (!currentHasName && incomingHasName)) byId[id] = entry;
      });
    }
    try {
      if (H.Master && typeof H.Master.getCategoryCatalogApps === 'function') {
        addAll(H.Master.getCategoryCatalogApps(letter));
      }
    } catch (e) {}
    try {
      if (H.Master && typeof H.Master.getCategoryApps === 'function') {
        addAll(H.Master.getCategoryApps(letter));
      }
    } catch (e) {}
    return Object.keys(byId).map(function (id) { return byId[id]; });
  }
  function categoryIndex() {
    var map = {};
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (letter) {
      getCategoryEntries(letter).forEach(function (entry) {
        var id = String(entry.id);
        if (!map[id]) map[id] = [];
        if (map[id].indexOf(letter) === -1) map[id].push(letter);
      });
    });
    Object.keys(map).forEach(function (id) { map[id].sort(); });
    return map;
  }
  function inspectApp(app, routeIds) {
    var routeExists = routeIds.indexOf(app.id) !== -1;
    var routeModuleName = null;
    try {
      if (H.SystemV157 && typeof H.SystemV157.moduleFor === 'function') {
        routeModuleName = H.SystemV157.moduleFor(app.id);
      }
    } catch (e) {}
    var routeTarget = routeModuleName ? H[routeModuleName] : null;

    // Match the real v157 dispatcher order: its mapped target is tried before H[app.id].
    if (routeExists && routeTarget && typeof routeTarget.open === 'function') {
      var routeSource = '';
      try { routeSource = Function.prototype.toString.call(routeTarget.open); } catch (e) {}
      if (routeTarget.__nativePro === true) {
        return {key:'native',label:'Natives Modul',detail:'Zentrale Route zeigt auf natives Modul ' + routeModuleName,moduleName:routeModuleName};
      }
      if (routeSource.indexOf('haldo_gen_') !== -1) {
        return {key:'generic',label:'Generischer Platzhalter',detail:'Zentrale Route zeigt auf generisches Modul ' + routeModuleName,moduleName:routeModuleName};
      }
      return {
        key:'routeReady',
        label:'Route-Zielmodul erkannt',
        detail:'Zentrale Launcher-Route zeigt auf ' + routeModuleName + '; open()-Methode vorhanden',
        moduleName:routeModuleName
      };
    }

    var direct = H[app.id];
    var open = direct && typeof direct.open === 'function' ? direct.open : null;
    if (open) {
      if (direct.__nativePro === true) {
        return {key:'native',label:'Natives Modul',detail:'Eigenständiges HalDo-Modul registriert',moduleName:app.id};
      }
      var source = '';
      try { source = Function.prototype.toString.call(open); } catch (e) {}
      if (source.indexOf('haldo_gen_') !== -1) {
        return {key:'generic',label:'Generischer Platzhalter',detail:'Allgemeine Eintragsverwaltung statt eigener Fach-App',moduleName:app.id};
      }
      return {key:'dedicated',label:'Eigenständiges Modul',detail:'Direkte open()-Implementierung vorhanden',moduleName:app.id};
    }

    if (routeExists) {
      return {
        key:'route',
        label:'Route ohne erkanntes Zielmodul',
        detail:routeModuleName
          ? 'Launcher-Route zeigt auf ' + routeModuleName + ', aber dort wurde keine open()-Methode erkannt'
          : 'Launcher-Route vorhanden; Zielmodul konnte nicht eindeutig aufgelöst werden',
        moduleName:routeModuleName || ''
      };
    }

    // Detect a real PascalCase module that exists but has no dispatcher entry.
    var inferredName = String(app.id).split(/[-_]/).map(function (part) {
      return part ? part.charAt(0).toUpperCase() + part.slice(1) : '';
    }).join('');
    var inferred = inferredName ? H[inferredName] : null;
    if (inferred && typeof inferred.open === 'function') {
      return {
        key:'moduleUnrouted',
        label:'Modul vorhanden · Route fehlt',
        detail:'Modul ' + inferredName + ' besitzt open(), ist aber nicht in der zentralen App-Route verdrahtet',
        moduleName:inferredName
      };
    }
    return {key:'missing',label:'Noch ohne Modul',detail:'Weder direktes Modul noch Dispatcher-Ziel erkannt',moduleName:''};
  }
  function getAppGuidance(app,status) {
    var guidance = {
      native: {
        label:'Natives HalDo-Modul erkannt',
        steps:['App im echten Browser starten und die wichtigsten Arbeitsabläufe manuell testen.','Bedienung, Fehlerfälle sowie Import-/Exportpfade prüfen, sofern die App diese anbietet.','Ergebnis der praktischen Abnahme dokumentieren.']
      },
      dedicated: {
        label:'Eigenständiges Modul erkannt',
        steps:['Modul über den zentralen Launcher im echten Browser starten.','Die zugesagten Kernfunktionen einzeln durchtesten und Fehlerfälle prüfen.','Nach erfolgreicher Abnahme einen konkreten Funktionstest ergänzen.']
      },
      routeReady: {
        label:'Zentrales Routenziel erkannt',
        steps:['Start der App über den zentralen Launcher im echten Browser prüfen.','Kontrollieren, ob die erkannte open()-Methode tatsächlich das richtige Fachmodul öffnet.','Kernabläufe der App praktisch testen und dokumentieren.']
      },
      generic: {
        label:'Generischer Platzhalter erkannt',
        steps:['Fachlichen Zweck und verbindlichen Funktionsumfang der App festlegen.','Den generischen Platzhalter durch ein eigenständiges HalDo-Fachmodul ersetzen.','Eigenes Modul registrieren, Launcher-Ziel verbinden und Funktionen testen.']
      },
      moduleUnrouted: {
        label:'Modul vorhanden, zentrale Verbindung fehlt',
        steps:['Vorhandenes Modul und seine App-ID fachlich zuordnen.','Die passende ID im zentralen Dispatcher mit dem echten Modul verbinden.','Start über den Launcher und die Kernabläufe praktisch testen.']
      },
      route: {
        label:'Zentrale Route ohne startbares Ziel erkannt',
        steps:['Dispatcher-Zuordnung und tatsächlichen Modulnamen prüfen.','Ein startbares Modul mit exportierter open()-Methode bereitstellen oder die Route korrigieren.','Launcher-Verbindung und Kernabläufe praktisch testen.']
      },
      missing: {
        label:'Noch kein startbares Modul erkannt',
        steps:['Zweck, Verantwortungsbereich und Funktionsumfang der App festlegen.','Eigenständiges HalDo-Modul implementieren und in der Registry registrieren.','Dispatcher-Verbindung ergänzen und automatisierte sowie praktische Tests hinzufügen.']
      }
    };
    var result = guidance[status.key] || guidance.missing;
    var steps = result.steps.slice();
    if (app && app.__catalogOnly === true) {
      if (String(app.id || '').indexOf('planned-') === 0) {
        steps.unshift('Geplanter HalDo-App-Vorschlag: fachlichen Funktionsumfang und Priorität festlegen; erst nach eigenständiger Umsetzung und Prüfung registrieren.');
      } else {
        steps.unshift('Katalogeintrag fachlich benennen und beschreiben; erst nach bestätigtem Umfang in die Kern-Registry aufnehmen.');
      }
    }
    return {
      implementationLabel:result.label,
      nextSteps:steps,
      verificationNote:'Technischer Laufzeit-Snapshot: Modul-/Routenmerkmale wurden erkannt. Das ist keine vollständige manuelle Funktions- oder Browserabnahme.'
    };
  }
  // Curated profiles below are tied to the named, reviewed source modules.
  // They describe code that exists; they do not imply a manual browser acceptance test.
  var VERIFIED_MODULE_METADATA = {
    'system-center': {
      source:'Modulcode · system-center-pro.js; az-planned-catalog-pro.js',
      purpose:'Den tatsächlichen App-, Registry- und A–Z-Entwicklungsstand von HalDo sichtbar machen.',
      description:'Zentrale Übersicht mit App-Inventar, Laufzeitstatus, Kategorie-Audit, 227 ausdrücklich geplanten App-Namen und technischen nächsten Schritten.',
      features:['Suche sowie Status-, Kategorie- und Dokumentationsvollständigkeitsfilter für App-Einträge','375 A–Z-Planplätze, 342 eindeutige IDs und 33 Mehrfachzuordnungen','227 neue Planvorschläge werden als geplant und nicht registriert ausgewiesen','Erkennung von Registry-, Modul- und Dispatcher-Status','Detailansicht mit Befund, Dokumentationslücken und nächsten Schritten','CSV- und JSON-Export des App-Inventars und des Entwicklungsfortschritts']
    },
    'music-studio': {
      source:'Modulcode · music-studio-pro.js',
      purpose:'Musikprojekte direkt im Browser erstellen, bearbeiten und exportieren.',
      description:'Browserbasiertes Musikstudio mit Drum-/Synth-Spuren, visueller Pattern- und Arrangement-Bearbeitung sowie Mixer und Master-Effekten.',
      features:['16-Step-Sequencer mit Drum- und Synth-Spuren','Arrangement-Timeline und Pattern-Verwaltung mit bis zu 32 Patterns','Piano Roll zur Notenbearbeitung','Mixer mit Lautstärke, Panorama, Mute und Solo','Master-Bereich mit Reverb und Delay','Automatisches Speichern sowie Projektdatei-Import und -Export','WAV- und MIDI-Export laut Studio-Oberfläche']
    },
    'video-studio': {
      source:'Modulcode · video-studio-pro.js',
      purpose:'Videoclips lokal im Browser sichten, schneiden und als Filmvorschau zusammenstellen.',
      description:'Browserbasierter Mehrspur-Clip-Editor mit Vorschau, Trim-Steuerung, Titel-Overlay und WebM-Export.',
      features:['Import mehrerer Videodateien mit bis zu 60 Clips pro Projekt','Einzelclip- und Filmvorschau','Start-/End-Trim, Reihenfolge ändern und Clips entfernen','Titel-Overlay mit Positionierung','WebM-Export über Canvas und MediaRecorder, sofern der Browser dies unterstützt','Projektdatei sichern und öffnen; Quelldateien müssen danach erneut importiert werden']
    },
    'system-diagnostics': {
      source:'Modulcode · index.html / v160 System Diagnostics',
      purpose:'Browser- und HalDo-Systemzustand mit klaren Prüfhinweisen sichtbar machen.',
      description:'Systemdiagnose mit Registry-, Dispatcher-, Modul- und Browser-API-Prüfungen sowie exportierbarem Diagnosebericht.',
      features:['Prüfung zentraler Laufzeitmodule und App-Registry','Dispatcher-Ziele und auflösbare App-Routen prüfen','Browser-, Speicher- und Geräte-APIs als verfügbar/nicht verfügbar erfassen','Diagnosebericht mit Prüfstatus und erklärtem Geltungsbereich exportieren','Runtime-Error-Monitor-Bericht einbinden, wenn das Modul geladen ist']
    },
    'runtime-error-monitor': {
      source:'Modulcode · index.html / v167 Runtime Error Monitor',
      purpose:'JavaScript-Laufzeitfehler und unbehandelte Promise-Fehler lokal erfassen.',
      description:'Laufzeitmonitor mit begrenztem Ereignispuffer, Schwärzung typischer Geheimniswerte und lokalem Fehlerbericht.',
      features:['Erfassung von window-Fehlern und unhandled Promise rejections','Begrenzter In-Memory-Puffer mit maximal 100 Ereignissen','Redaktion typischer Token-, Passwort-, API-Key- und URL-Parameter-Werte','Fehlerliste, Zusammenfassung und Bericht','Lokaler JSON-Export sowie manuelles Leeren','Keine dauerhafte Speicherung; Neuladen der Seite leert die Ereignisliste']
    }
,
    'arztbuch': {
      source:'Modulcode · index.html / v154 Arztbuch + Anatomy3D',
      purpose:'Medizinische Informationen und Anatomie zum Lernen bereitstellen sowie persönliche Gesundheitsdaten lokal geschützt organisieren.',
      description:'Der aktive Arztbuch-Einstieg öffnet einen medizinischen Informationsbereich mit 3D-Anatomie, Organsystemen, Laborhinweisen und Notfallinformationen. Ein separater Legacy-Einstieg führt weiterhin zum persönlichen Gesundheitsjournal mit verschlüsseltem Browser-Tresor.',
      features:['3D-Anatomie-Viewer mit GLB/GLTF-Modellen, Modellpfad-Auswahl und lokalem Datei-Import','Viewer-Steuerung für Drehen, Zoomen und Verschieben sowie sichtbare Lade- und Fehlerzustände','Lernübersicht zu Herz, Gehirn, Lunge, Leber, Niere, Verdauung, Skelett und Muskeln','Laborhinweise mit Referenzbereich und Quellenbezug; keine automatische medizinische Bewertung','Notfallinformationen und Erste-Hilfe-Hinweise; ersetzt keine professionelle Versorgung','Separates Gesundheitsjournal für Termine, Medikamente, Allergien, Laborwerte und Notizen','Gesundheitsjournal verwendet PBKDF2-SHA-256 und AES-GCM-256 mit 210.000 Ableitungsiterationen, sofern sichere Browser-Kryptografie verfügbar ist','Medizinisches Informations- und Lernwerkzeug; keine Diagnose oder Behandlung']
    },
    'fahrschule': {
      source:'Modulcode · index.html / v154 HalDo Fahrschule Pro',
      purpose:'Theoriefragen und Prüfungssituationen zum deutschen Straßenverkehrsrecht üben.',
      description:'Lern-App mit thematisch sortierten StVO-Fragen, erklärten Antworten, einem 10-Fragen-Prüfungsmodus und lokal gespeicherten Lernfortschritten.',
      features:['Theorie-Lernmodus mit Themen wie Vorfahrt, Geschwindigkeit und Verkehrszeichen','Fragen nennen passende StVO-Paragraphen und verlinken auf das Gesetz im Internet','Antwortauswertung mit erklärenden Lösungshinweisen','Prüfungsmodus mit 10 Fragen sowie Zähler für Versuche und beste Punktzahl','Lernfortschritt wird lokal im HalDo-Speicher abgelegt','HalDo KI-Lerncoach mit regelbasierten Erläuterungen zu ausgewählten Verkehrsthemen','Vorlesen von Fragen und Ergebnissen über die verfügbare Sprachausgabe']
    },
    'email': {
      source:'Modulcode · index.html / HalDo EmailPro',
      purpose:'E-Mail-Kontenprofile, Nachrichtenentwürfe und E-Mail-Arbeitsabläufe in einer HalDo-Oberfläche verwalten.',
      description:'E-Mail-Oberfläche mit Kontenverwaltung, Posteingang-, Gesendet- und Entwürfe-Ansichten sowie Nachrichteneditor. Authentifizierung, echte Postfach-Synchronisierung und Versand sind an einen sicheren Mail-Backend-Adapter gebunden.',
      features:['Kontoprofile für HalDo Mail, Gmail, Outlook, Yahoo, iCloud und benutzerdefiniertes IMAP/SMTP','Nachrichten verfassen mit An, CC, BCC, Betreff, Text und Anhängen','Entwürfe lokal speichern, erneut öffnen und bearbeiten','Gesendet- und Posteingang-Ansichten in der Oberfläche','Senden nur über einen verbundenen HalDo-Mail-Backend-Adapter; ohne Adapter bleibt die Nachricht ein Entwurf','Passwörter und OAuth-Tokens werden nicht in dieser öffentlichen HTML-Datei gespeichert','Synchronisierung und echte Zustellung sind ohne Backend ausdrücklich nicht aktiv']
    },
    'phone': {
      source:'Modulcode · index.html / HalDo PhonePro',
      purpose:'Telefonnummern und SIP-Adressen über eine Browser-Wähloberfläche vorbereiten und Telefonieanbieter anbinden.',
      description:'Softphone-Oberfläche mit Wählfeld, Favoriten, Anrufverlauf und SIP-Profilbereich. Ohne verbundenen Provider wird ein Anruf an die Telefon-App des Geräts übergeben.',
      features:['Wählfeld für Telefonnummern und SIP-Adressen','Favoriten speichern, erneut anwählen und entfernen','Lokal gespeicherter Anrufverlauf','Anruf über einen verbundenen Provider-Adapter oder per tel:-Übergabe an die Geräte-Telefon-App','SIP-Server- und Benutzerprofil erfassen; Provider-Adapter bleibt erforderlich','Halten, Anklopfen, Mailbox und Weiterleitung benötigen zusätzliche Provider-Dienste','Die Browser-App stellt selbst keine Notruffunktion bereit']
    },
    'haushalt': {
      source:'Modulcode · index.html / v166 Haushaltsmanager',
      purpose:'Haushaltsaufgaben mit Zuständigkeiten, Bereichen, Fälligkeiten und Bearbeitungsstatus organisieren.',
      description:'Lokaler Haushaltsmanager mit Aufgabenformular, Filter, Aufgabenstatus und JSON-Export.',
      features:['Haushaltsaufgaben mit Titel, Bereich, zuständiger Person und Fälligkeitsdatum anlegen','Aufgaben nach Offen, In Arbeit und Erledigt filtern und aktualisieren','Aufgaben löschen und den Gesamt-/Offen-/Erledigt-Stand anzeigen','Einträge lokal im HalDo-Speicher dieses Browsers sichern','Aufgaben als JSON-Datei exportieren','Keine Familien-Cloud und keine gemeinsame Gerätesynchronisierung in dieser Version']
    },
    'keyboard-pro': {
      source:'Modulcode · index.html / v166 Keyboard Studio',
      purpose:'Mehrsprachige Texteingabe über ein virtuelles Tastenraster innerhalb von HalDo ermöglichen.',
      description:'Virtuelle Tastatur mit deutschen, englischen, kurdisch-kurmancîschen und soranîschen Layouts, Textfeld und Kopierfunktion.',
      features:['Tastaturlayouts Deutsch, English, Kurmancî und Soranî','Deutsche Umlaute sowie Kurmancî-Sonderzeichen','Soranî-Eingabe mit RTL-Textfeld, rechter Textausrichtung und RTL-Tastenraster','Shift, Löschen, neue Zeile und Leertaste','Text über die Zwischenablage kopieren','Wirkt nur innerhalb des eigenen HalDo-Textfelds und ersetzt nicht die systemweite Windows-/Mobil-Tastatur']
    },
    'datei-konverter': {
      source:'Modulcode · index.html / v166 Datei-Konverter',
      purpose:'Einfache Text-, CSV- und JSON-Dateien lokal im Browser umwandeln.',
      description:'Lokaler Datei-Konverter mit Eingabevorschau, CSV-Parser, JSON-Verarbeitung und Speichern des konvertierten Ergebnisses.',
      features:['TXT-Dateien lokal lesen und als TXT speichern','Einfache CSV-Tabellen mit Anführungszeichenprüfung in JSON umwandeln','JSON-Arrays von Objekten in CSV umwandeln','Ergebnisvorschau und Download der konvertierten Datei','CSV-Export maskiert formelartige Textwerte gegen Tabellenkalkulations-Formel-Injection','Keine PDF-, Office- oder Bildkonvertierung in dieser Version','TXT wird nicht automatisch in strukturierte JSON- oder CSV-Daten umgewandelt']
    }
,
    'avatar': {
      source:'Modulcode · index.html; js/haldo-living-identity.js; js/haldo-identity-bridge.js; ai-avatar.js; avatar.js; human.html; avatar-test.html; ai-core.js; ai-engine.js; js/haldo-human-3d-engine.js',
      purpose:'Die sichtbare HalDo-Identität, Browser-Sprachein- und -ausgabe sowie die getrennten KI-, lokalen Modell- und Human3D-Bausteine korrekt beschreiben, ohne einen nicht integrierten digitalen Menschen vorzutäuschen.',
      description:'Die aktive index.html zeigt ein animiertes DOM/CSS-Gesicht und nutzt Browser-Sprachausgabe sowie – sofern verfügbar – SpeechRecognition. Die Living-Avatar-Oberfläche zeigt jetzt das originale logo.png als animierte 2D-Hologramm-Porträtansicht; wenn das Bild nicht lädt, bleibt das vorhandene CSS-Gesicht als Fallback sichtbar. Das Porträt ist kein rigged 3D-Modell und führt keine echte Lippen-Synchronisation aus. Living Identity und Identity Bridge sind eingebunden. Der Provider-Kern ai-core.js und die lokale WebLLM/Wllama-Engine ai-engine.js sind dagegen nicht in index.html geladen; es besteht daher in der Haupt-Shell keine nachgewiesene Provider- oder Offline-Modellverbindung. Auch js/haldo-human-3d-engine.js ist separat und nicht in die Hauptseite eingebunden. Die vier vorgesehenen rigged Avatar-GLBs fehlen, sodass kein echter menschlicher, Cyborg-, Android- oder Roboter-3D-Avatar startbereit ist.',
      features:['Die Living-Avatar-Oberfläche nutzt das originale logo.png als animierte 2D-Hologramm-Porträtansicht; bei Bildladefehler bleibt das vorhandene CSS-Gesicht als Fallback. Das Bild ist kein rigged 3D-Avatar und erzeugt keine echte Lippenbewegung','Aktive HalDo-Welcome- und Living-Identity-Oberfläche mit animiertem 2D-DOM/CSS-Gesicht, Identitätszuständen und lokalen App-Aktionen; dies ist kein autonomer KI-Agent','Browser SpeechSynthesis für Sprachausgabe; SpeechRecognition ist optional und browserabhängig','js/haldo-identity-bridge.js vereinheitlicht Identitäts-, Emotions- und Aktivitätsereignisse; eine durchgehende Verbindung zu einem echten KI-/3D-Agenten ist noch nicht integriert','ai-core.js enthält getrennte Gemini-, OpenAI- und Claude-Provider-Aufrufe mit vom Nutzer konfigurierten Schlüsseln; das Modul ist nicht in index.html eingebunden und sendet direkte Browser-Anfragen. Für einen öffentlichen Mehrbenutzer-Produktivbetrieb ist ein sicherer serverseitiger Proxy erforderlich','ai-engine.js enthält einen separaten WebLLM/WebGPU- und Wllama/WASM-Ansatz; er ist nicht in index.html eingebunden. Modell-Download, Gerätespeicher, CPU/GPU-Fähigkeit und Lizenz sind vor einem Produktivstart zu prüfen','ai-avatar.js und avatar.js stellen eigenständige SVG-/CSS-Ansichten bereit; human.html und avatar-test.html rendern Canvas-2D-Foto-Avatare mit simulierten Atem-, Blick-, Blink- und Mundbewegungen – kein 3D-Skelett','js/haldo-human-3d-engine.js enthält Three.js-/GLTFLoader- und AnimationMixer-Unterstützung; inspectModelCapabilities() erkennt Meshes, echte SkinnedMesh/Skeleton-Daten, Skelettknochen, Animationsclips sowie Morph- und Gesichts-Targets','Die Human3D-Prüfung erkennt Morph-Targets nur strukturell. Sie steuert deren Einflüsse nicht anhand von Audio und besitzt keine Phonem-/Viseme-Lip-Sync-Pipeline','Die erwarteten Dateien assets/avatars/haldo-human.glb, assets/avatars/haldo-cyborg.glb, assets/avatars/haldo-android.glb und assets/avatars/haldo-robot.glb fehlen; ein physischer Robotik-/ROS-/Aktuatorpfad ist ebenfalls nicht vorhanden']
    }
  };
  function normalizeMetadataText(value) {
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) {
      return value.filter(function (item) { return typeof item === 'string' && item.trim(); })
        .map(function (item) { return item.trim(); }).join(' · ');
    }
    return '';
  }
  function getAppMetadata(app) {
    var id = String(app && app.id || '');
    var sources = [];
    var registryEntry = (H.Registry && H.Registry.featured || []).find(function (entry) {
      return entry && String(entry.id) === id;
    });
    if (registryEntry) sources.push({label:'Kern-Registry',entry:registryEntry});
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (letter) {
      getCategoryEntries(letter).forEach(function (entry) {
        if (entry && String(entry.id) === id) sources.push({label:'A–Z-Katalog',entry:entry});
      });
    });
    var verified = VERIFIED_MODULE_METADATA[id];
    if (verified) sources.push({label:verified.source,entry:verified});
    function firstValue(keys) {
      for (var i = 0; i < sources.length; i += 1) {
        for (var j = 0; j < keys.length; j += 1) {
          var value = normalizeMetadataText(sources[i].entry[keys[j]]);
          if (value) return {value:value,source:sources[i].label};
        }
      }
      return {value:'',source:''};
    }
    var purpose = firstValue(['purpose','goal']);
    var description = firstValue(['description','shortDescription','summary','overview']);
    var features = firstValue(['features','capabilities','featureSummary','functions']);
    var present = [purpose,description,features].filter(function (field) { return !!field.value; }).length;
    var labels = [];
    [purpose,description,features].forEach(function (field) {
      if (field.source && labels.indexOf(field.source) === -1) labels.push(field.source);
    });
    return {
      purpose:purpose.value,
      description:description.value,
      featureSummary:features.value,
      metadataStatus:present === 3 ? 'complete' : (present > 0 ? 'partial' : 'missing'),
      metadataStatusLabel:present === 3 ? 'Profil dokumentiert' : (present > 0 ? 'Teilweise dokumentiert' : 'Profil noch offen'),
      metadataSource:labels.length ? labels.join(' + ') : 'Kein Beschreibungsdatensatz vorhanden',
      metadataMissing:[!purpose.value ? 'Zweck' : '',!description.value ? 'Beschreibung' : '',!features.value ? 'Funktionsumfang' : ''].filter(Boolean)
    };
  }
  var EVIDENCE_STORAGE_KEY = 'haldo.system-center.acceptance-evidence.v1';
  function readEvidenceStore() {
    if (typeof localStorage === 'undefined') return {};
    try {
      var parsed = JSON.parse(localStorage.getItem(EVIDENCE_STORAGE_KEY) || '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      console.warn('HalDo System Center: Abnahmenachweise konnten nicht gelesen werden.',error);
      return {};
    }
  }
  function getAppEvidence(appId) {
    var store = readEvidenceStore();
    var records = store[String(appId || '')];
    return Array.isArray(records) ? records.slice() : [];
  }
  function summarizeEvidence(records) {
    var summary = {
      count:0, passed:0, failed:0, blocked:0,
      latestResult:'not-recorded',
      latestResultLabel:'Kein Prüfnachweis',
      latestTestedAt:'', latestVersion:'', latestTester:''
    };
    var latest = null;
    var latestTimestamp = -Infinity;
    (Array.isArray(records) ? records : []).forEach(function (record,index) {
      if (!record || typeof record !== 'object') return;
      summary.count += 1;
      if (record.result === 'passed') summary.passed += 1;
      else if (record.result === 'failed') summary.failed += 1;
      else if (record.result === 'blocked') summary.blocked += 1;
      var timestamp = Date.parse(String(record.recordedAt || ''));
      if (!Number.isFinite(timestamp)) timestamp = Date.parse(String(record.testedAt || '') + 'T23:59:59Z');
      if (!Number.isFinite(timestamp)) timestamp = index;
      if (!latest || timestamp >= latestTimestamp) {
        latest = record;
        latestTimestamp = timestamp;
      }
    });
    if (latest) {
      summary.latestResult = ['passed','failed','blocked'].indexOf(latest.result) !== -1 ? latest.result : 'unknown';
      summary.latestResultLabel = summary.latestResult === 'passed' ? 'Letzter Test: Bestanden'
        : (summary.latestResult === 'failed' ? 'Letzter Test: Fehlgeschlagen'
        : (summary.latestResult === 'blocked' ? 'Letzter Test: Blockiert' : 'Letzter Test: Ergebnis unbekannt'));
      summary.latestTestedAt = String(latest.testedAt || '');
      summary.latestVersion = String(latest.version || '');
      summary.latestTester = String(latest.tester || '');
    }
    return summary;
  }
  function saveAppEvidence(appId,record) {
    if (!appId || !record || typeof record !== 'object' || Array.isArray(record)) {
      return {ok:false,error:'App, Tester, Testdatum, getestete Version und Ergebnis sind Pflichtfelder.'};
    }
    var key = String(appId).trim();
    var tester = String(record.tester == null ? '' : record.tester).trim();
    var testedAt = String(record.testedAt == null ? '' : record.testedAt);
    var version = String(record.version == null ? '' : record.version).trim();
    var result = String(record.result == null ? '' : record.result);
    var parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(testedAt) ? new Date(testedAt + 'T00:00:00.000Z') : null;
    if (!key || !tester || !version || !parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0,10) !== testedAt) {
      return {ok:false,error:'Tester, ein gültiges Testdatum und eine getestete Version müssen ausgefüllt sein.'};
    }
    if (['passed','failed','blocked'].indexOf(result) === -1) {
      return {ok:false,error:'Testergebnis muss Bestanden, Fehlgeschlagen oder Blockiert sein.'};
    }
    try {
      if (!getInventory().some(function (app) { return app.id === key; })) {
        return {ok:false,error:'Für diese App-ID existiert kein Eintrag im aktuellen HalDo-Inventar.'};
      }
      var store = readEvidenceStore();
      if (!Array.isArray(store[key])) store[key] = [];
      if (store[key].length >= 1000) return {ok:false,error:'Maximal 1.000 Prüfnachweise pro App erlaubt.'};
      store[key].push({
        id:'evidence-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,8),
        tester:tester.slice(0,120),
        testedAt:testedAt,
        version:version.slice(0,120),
        reviewer:String(record.reviewer || '').trim().slice(0,120),
        result:result,
        issueRef:String(record.issueRef || '').trim().slice(0,300),
        notes:String(record.notes || '').trim().slice(0,3000),
        recordedAt:new Date().toISOString()
      });
      localStorage.setItem(EVIDENCE_STORAGE_KEY,JSON.stringify(store));
      return {ok:true,count:store[key].length};
    } catch (error) {
      return {ok:false,error:'Speichern im lokalen Browser-Speicher nicht möglich: ' + String(error && error.message || error)};
    }
  }
  function createEvidenceBundle() {
    var store = readEvidenceStore();
    return {
      bundleType:'haldo-acceptance-evidence',
      schemaVersion:1,
      exportedAt:new Date().toISOString(),
      source:'haldo-system-center-local-browser',
      apps:store,
      recordCount:Object.keys(store).reduce(function (total,key) { return total + (Array.isArray(store[key]) ? store[key].length : 0); },0)
    };
  }
  function importEvidenceBundle(bundle) {
    if (typeof localStorage === 'undefined') return {ok:false,error:'Lokaler Browser-Speicher ist nicht verfügbar.'};
    if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle) || bundle.bundleType !== 'haldo-acceptance-evidence' || bundle.schemaVersion !== 1 || !bundle.apps || typeof bundle.apps !== 'object' || Array.isArray(bundle.apps)) {
      return {ok:false,error:'Dateiformat oder Schema-Version ist ungültig.'};
    }
    try {
      if (JSON.stringify(bundle).length > 2 * 1024 * 1024) return {ok:false,error:'Die Sicherungsdatei überschreitet das Limit von 2 MB.'};
      var knownIds = new Set(getInventory().map(function (app) { return app.id; }));
      var existing = readEvidenceStore();
      var merged = Object.create(null);
      Object.keys(existing).forEach(function (key) {
        if (Array.isArray(existing[key])) merged[key] = existing[key].slice(0,1000);
      });
      var imported = 0, duplicates = 0;
      Object.keys(bundle.apps).forEach(function (appId) {
        if (!knownIds.has(appId)) throw new Error('Unbekannte App-ID in Sicherung: ' + appId);
        var incoming = bundle.apps[appId];
        if (!Array.isArray(incoming) || incoming.length > 1000) throw new Error('Ungültige Nachweisliste für App: ' + appId);
        if (!Array.isArray(merged[appId])) merged[appId] = [];
        var seen = new Set(merged[appId].map(function (record) { return record && String(record.id || ''); }));
        incoming.forEach(function (record) {
          if (!record || typeof record !== 'object' || Array.isArray(record) ||
              typeof record.id !== 'string' || !/^evidence-[a-z0-9-]{8,100}$/i.test(record.id) ||
              typeof record.tester !== 'string' || !record.tester.trim() ||
              typeof record.testedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(record.testedAt) ||
              (function () { var parsedDate = new Date(record.testedAt + 'T00:00:00Z'); return Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0,10) !== record.testedAt; })() ||
              typeof record.version !== 'string' || !record.version.trim() ||
              !['passed','failed','blocked'].includes(record.result) ||
              typeof record.recordedAt !== 'string' || Number.isNaN(Date.parse(record.recordedAt))) {
            throw new Error('Ein Nachweis enthält ungültige oder unvollständige Pflichtfelder.');
          }
          if (seen.has(record.id)) { duplicates += 1; return; }
          if (merged[appId].length >= 1000) throw new Error('Maximal 1.000 Nachweise pro App erlaubt.');
          merged[appId].push({
            id:record.id,
            tester:record.tester.trim().slice(0,120),
            testedAt:record.testedAt,
            version:record.version.trim().slice(0,120),
            reviewer:String(record.reviewer || '').trim().slice(0,120),
            result:record.result,
            issueRef:String(record.issueRef || '').trim().slice(0,300),
            notes:String(record.notes || '').trim().slice(0,3000),
            recordedAt:record.recordedAt
          });
          seen.add(record.id);
          imported += 1;
        });
      });
      localStorage.setItem(EVIDENCE_STORAGE_KEY,JSON.stringify(merged));
      return {ok:true,imported:imported,duplicates:duplicates,apps:Object.keys(bundle.apps).length};
    } catch (error) {
      return {ok:false,error:String(error && error.message || error)};
    }
  }
  function exportEvidenceBundle() {
    var bundle = createEvidenceBundle();
    download('HalDo-Abnahmenachweise-Backup.json',new Blob([JSON.stringify(bundle,null,2)],{type:'application/json;charset=utf-8'}));
  }
  function buildAcceptancePlan(app,status,metadata) {
    var criteria = [
      {
        id:'launcher',
        title:'Start über den HalDo-Launcher',
        criterion:status && status.key === 'missing'
          ? 'Startziel fehlt derzeit; zuerst ein echtes Modul registrieren und die Launcher-Route verbinden.'
          : 'App über den zentralen Launcher öffnen und prüfen, ob genau das richtige Fachmodul startet.'
      }
    ];
    var features = String(metadata && metadata.featureSummary || '').split(' · ').map(function (item) { return item.trim(); }).filter(Boolean);
    if (features.length) {
      features.forEach(function (feature,index) {
        criteria.push({
          id:'feature-' + (index + 1),
          title:'Kernfunktion ' + (index + 1),
          criterion:'Praktisch prüfen: ' + feature
        });
      });
    } else {
      criteria.push({
        id:'scope',
        title:'Fachlicher Funktionsumfang',
        criterion:'Verbindlichen Funktionsumfang dokumentieren und jede zugesagte Kernfunktion einzeln praktisch prüfen.'
      });
    }
    criteria.push(
      {
        id:'edge-cases',
        title:'Fehler- und Grenzfälle',
        criterion:'Leere, ungültige und unerwartete Eingaben sowie Abbruch- und Fehlersituationen prüfen.'
      },
      {
        id:'data-handling',
        title:'Daten, Speicherung und Export',
        criterion:'Nur die tatsächlich vorhandenen Speicher-, Import- und Exportfunktionen prüfen; Datenverlust und sensible Daten berücksichtigen.'
      },
      {
        id:'usability',
        title:'Bedienbarkeit und Browser',
        criterion:'Tastaturbedienung, schmale/mobile Ansichten, verständliche Rückmeldungen und relevante Browser-APIs prüfen.'
      }
    );
    return {
      status:'not-recorded',
      statusLabel:'Abnahmeplan offen · kein Prüfergebnis hinterlegt',
      criteria:criteria.map(function (item) {
        return {
          id:item.id,
          title:item.title,
          criterion:item.criterion,
          status:'not-tested',
          statusLabel:'Noch nicht geprüft'
        };
      })
    };
  }
  function getInventory() {
    var apps = H.Registry.featured.slice();
    var registryIds = new Set(apps.map(function (app) { return app.id; }));
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (letter) {
      getCategoryEntries(letter).forEach(function (entry) {
        if (!entry || !entry.id || registryIds.has(entry.id)) return;
        registryIds.add(entry.id);
        apps.push({
          id:entry.id,
          n:entry.name || 'Name noch offen',
          i:entry.icon || '📦',
          __catalogOnly:true,
          __catalogNameSource:entry.nameSource || 'catalog'
        });
      });
    });
    var routes = getRouteIds();
    var categories = categoryIndex();
    return apps.map(function (app) {
      var status = inspectApp(app, routes);
      var metadata = getAppMetadata(app);
      var guidance = getAppGuidance(app,status);
      var acceptancePlan = buildAcceptancePlan(app,status,metadata);
      var evidenceRecords = getAppEvidence(app.id);
      var evidenceSummary = summarizeEvidence(evidenceRecords);
      return {
        id:String(app.id || ''),
        name:String(app.n || app.name || app.id || 'Unbenannte App'),
        icon:String(app.i || '📱'),
        categories:categories[app.id] ? categories[app.id].slice() : [],
        category:categories[app.id] && categories[app.id].length ? categories[app.id][0] : '—',
        module:status.moduleName || '',
        status:status.key,
        statusLabel:status.label,
        detail:app.__catalogOnly
          ? (String(app.id || '').indexOf('planned-') === 0
              ? 'Benannter A–Z-Planvorschlag; noch nicht registriert, implementiert oder funktional abgenommen. ' + status.detail
              : 'A–Z-Katalog-ID vorhanden, aber noch nicht in der Kern-Registry registriert. ' + status.detail)
          : status.detail,
        catalogOnly:app.__catalogOnly === true,
        catalogNameSource:app.__catalogOnly ? String(app.__catalogNameSource || 'catalog') : 'registry',
        plannedOnly:String(app.id || '').indexOf('planned-') === 0,
        planStatus:String(app.id || '').indexOf('planned-') === 0 ? 'planned-only' : (app.__catalogOnly === true ? 'catalog-only' : 'registered'),
        registration:app.__catalogOnly === true ? 'planned-only' : 'registered',
        registrationLabel:String(app.id || '').indexOf('planned-') === 0 ? 'Geplant · nicht registriert' : (app.__catalogOnly === true ? 'Nur A–Z-Katalog' : 'In Kern-Registry'),
        purpose:metadata.purpose,
        description:metadata.description,
        featureSummary:metadata.featureSummary,
        metadataStatus:metadata.metadataStatus,
        metadataStatusLabel:metadata.metadataStatusLabel,
        metadataSource:metadata.metadataSource,
        metadataMissing:metadata.metadataMissing,
        implementationLabel:guidance.implementationLabel,
        nextSteps:guidance.nextSteps,
        verificationNote:guidance.verificationNote,
        acceptanceStatus:evidenceSummary.count ? 'evidence-recorded-not-accepted' : 'not-recorded',
        acceptanceStatusLabel:evidenceSummary.count ? evidenceSummary.count + ' Nachweis(e) erfasst · Kriterien noch nicht einzeln abgenommen' : 'Keine app-spezifische Funktionsabnahme dokumentiert',
        evidenceSummary:evidenceSummary,
        evidenceRecords:evidenceRecords,
        acceptancePlan:acceptancePlan,
        deliveryStatusLabel:'Merge und Veröffentlichung werden separat auf PR-/Release-Ebene nachgewiesen'
      };
    }).filter(function (app) { return !!app.id; }).sort(function (a,b) {
      return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
    });
  }
  function countRegisteredCategoryApps(entries) {
    var registered = new Set((H.Registry && H.Registry.featured || []).map(function (app) { return String(app.id); }));
    return (entries || []).filter(function (entry) { return entry && entry.id && registered.has(String(entry.id)); }).length;
  }
  function getCategoryProgress(letter) {
    var key = String(letter || '').toUpperCase();
    var category = getCategories()[key] || {};
    var entries = getCategoryEntries(key);
    var routes = getRouteIds();
    var registered = new Set((H.Registry && H.Registry.featured || []).map(function (app) { return String(app.id); }));
    var counts = {native:0,dedicated:0,generic:0,routeReady:0,moduleUnrouted:0,route:0,missing:0};
    var named = 0, profilesComplete = 0, profilesPartial = 0, profilesMissing = 0;
    entries.forEach(function (entry) {
      if (!entry || !entry.id) return;
      if (entry.name && entry.name !== 'Name noch offen') named += 1;
      var status = inspectApp({id:String(entry.id)},routes);
      counts[status.key] = (counts[status.key] || 0) + 1;
      var metadata = getAppMetadata(entry);
      if (metadata.metadataStatus === 'complete') profilesComplete += 1;
      else if (metadata.metadataStatus === 'partial') profilesPartial += 1;
      else profilesMissing += 1;
    });
    var planned = Math.max(0,Number(category.count) || 0);
    var catalogIds = entries.length;
    return {
      letter:key,
      name:String(category.name || 'Kategorie'),
      planned:planned,
      catalogIds:catalogIds,
      namedIds:named,
      profilesComplete:profilesComplete,
      profilesPartial:profilesPartial,
      profilesMissing:profilesMissing,
      registeredIds:countRegisteredCategoryApps(entries),
      readyModules:counts.native + counts.dedicated + counts.routeReady,
      genericPlaceholders:counts.generic,
      modulesWithoutRoute:counts.moduleUnrouted,
      routesWithoutTarget:counts.route,
      missingModules:counts.missing,
      planSlotsWithoutId:Math.max(0,planned - catalogIds),
      catalogCoveragePercent:planned > 0 ? Math.min(100,Math.round(catalogIds / planned * 100)) : 0,
      recognizedModulePercent:catalogIds > 0 ? Math.min(100,Math.round((counts.native + counts.dedicated + counts.routeReady) / catalogIds * 100)) : 0,
      statusCounts:counts
    };
  }
  function getPlan() {
    var categories = getCategories();
    var planned = Object.keys(categories).reduce(function (sum,key) {
      return sum + Math.max(0,Number(categories[key] && categories[key].count) || 0);
    },0);
    var reported = NaN;
    try { reported = Number(H.Registry.totalCount()); } catch (e) {}
    if (Number.isFinite(reported) && reported > 0) planned = reported;
    var catalogIds = new Set();
    var catalogUnnamedIds = new Set();
    var legacyCatalogLabelIds = new Set();
    var catalogAssignments = 0;
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (letter) {
      var entries = getCategoryEntries(letter);
      catalogAssignments += entries.length;
      entries.forEach(function (entry) {
        if (!entry || !entry.id) return;
        var id = String(entry.id);
        catalogIds.add(id);
        if (!entry.name || entry.name === 'Name noch offen') catalogUnnamedIds.add(id);
        if (entry.nameSource === 'legacy-id-label') legacyCatalogLabelIds.add(id);
      });
    });
    var registryIds = new Set((H.Registry && H.Registry.featured || []).map(function (app) { return String(app.id); }));
    var registeredInCatalog = Array.from(catalogIds).filter(function (id) { return registryIds.has(id); }).length;
    return {
      planned:planned,
      categoryCount:Object.keys(categories).length,
      categories:categories,
      catalogAssignments:catalogAssignments,
      catalogUnique:catalogIds.size,
      catalogDuplicateAssignments:Math.max(0,catalogAssignments - catalogIds.size),
      catalogUnnamed:catalogUnnamedIds.size,
      legacyCatalogLabels:legacyCatalogLabelIds.size,
      catalogOnlyCount:Array.from(catalogIds).filter(function (id) { return !registryIds.has(id); }).length,
      registryCount:registryIds.size,
      registeredInCatalog:registeredInCatalog,
      registryWithoutCategory:Array.from(registryIds).filter(function (id) { return !catalogIds.has(id); }).length,
      unassignedPlanSlots:Math.max(0,planned - catalogAssignments)
    };
  }
  function getVersionInfo() {
    var title = String(document.title || '');
    var match = title.match(/\bv(\d+)\b/i);
    var release = match ? 'v' + match[1] : 'Titelversion nicht erkannt';
    var core = H.SystemV157 && typeof H.SystemV157.getVersion === 'function' ? String(H.SystemV157.getVersion()) : 'nicht gemeldet';
    var master = H.Master && H.Master.version ? String(H.Master.version) : 'nicht gemeldet';
    return {release:release,core:core,master:master,consistent:release === 'v' + core.split('.')[0] && release === 'v' + master.split('.')[0]};
  }
  function download(name,blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); },1500);
  }
  function csvCell(value) {
    var text = String(value == null ? '' : value);
    // App metadata is text: neutralize spreadsheet formulas even after leading whitespace/control chars.
    // Numeric values remain numeric, including legitimate negative numbers.
    if (typeof value !== 'number' && /^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g,'""') + '"';
  }
  function exportInventory() {
    var rows = getInventory();
    var csv = [['Kategorie(n)','App','App-ID','Registrierung','Planstatus','Katalog-Namensquelle','Zweck','Beschreibung','Funktionsumfang','Profilstatus','Metadatenquelle','Erkanntes Modul','Status','Funktionsabnahme','Letzter app-spezifischer Test','Bestanden','Fehlgeschlagen','Blockiert','Abnahmekriterien','Erfasste Nachweise','Merge / Veröffentlichung','Hinweis']].concat(rows.map(function (r) {
      return [r.categories.length ? r.categories.join(', ') : '—',r.name,r.id,r.registrationLabel,r.planStatus,r.catalogNameSource,r.purpose || '—',r.description || '—',r.featureSummary || '—',r.metadataStatusLabel,r.metadataSource,r.module || '—',r.statusLabel,r.acceptanceStatusLabel,r.evidenceSummary.latestResultLabel,r.evidenceSummary.passed,r.evidenceSummary.failed,r.evidenceSummary.blocked,r.acceptancePlan.criteria.length + ' Kriterien · alle offen',r.evidenceRecords.length,r.deliveryStatusLabel,r.detail];
    })).map(function (row) {
      return row.map(csvCell).join(';');
    }).join('\r\n');
    download('HalDo-Systeminventar.csv',new Blob(['\ufeff' + csv],{type:'text/csv;charset=utf-8'}));
  }
  function getProgressReport() {
    var plan = getPlan();
    var categories = Object.keys(plan.categories).sort().map(function (letter) {
      return getCategoryProgress(letter);
    });
    var inventory = getInventory();
    return {
      schemaVersion:5,
      reportType:'haldo-az-development-progress',
      generatedAt:new Date().toISOString(),
      summary:{
        plannedSlots:plan.planned,
        categoryCount:plan.categoryCount,
        categoryAssignments:plan.catalogAssignments,
        uniqueCatalogIds:plan.catalogUnique,
        duplicateCategoryAssignments:plan.catalogDuplicateAssignments,
        catalogIdsWithoutNames:plan.catalogUnnamed,
        legacyCatalogLabels:plan.legacyCatalogLabels,
        catalogOnlyIds:plan.catalogOnlyCount,
        registeredCoreApps:plan.registryCount,
        registeredCatalogApps:plan.registeredInCatalog,
        registryAppsWithoutCategory:plan.registryWithoutCategory,
        planSlotsWithoutCatalogId:plan.unassignedPlanSlots,
        inventoryEntries:inventory.length,
        plannedOnlyCatalogEntries:inventory.filter(function (item) { return item.plannedOnly; }).length,
        documentedProfiles:inventory.filter(function (item) { return item.metadataStatus === 'complete'; }).length,
        partialProfiles:inventory.filter(function (item) { return item.metadataStatus === 'partial'; }).length,
        undocumentedProfiles:inventory.filter(function (item) { return item.metadataStatus === 'missing'; }).length,
        appsWithAcceptancePlans:inventory.filter(function (item) { return item.acceptancePlan && item.acceptancePlan.criteria.length; }).length,
        acceptanceCriteriaTotal:inventory.reduce(function (total,item) { return total + (item.acceptancePlan ? item.acceptancePlan.criteria.length : 0); },0),
        acceptanceCriteriaNotTested:inventory.reduce(function (total,item) { return total + (item.acceptancePlan ? item.acceptancePlan.criteria.filter(function (criterion) { return criterion.status !== 'passed'; }).length : 0); },0),
        appsWithManualEvidence:inventory.filter(function (item) { return item.evidenceSummary.count > 0; }).length,
        manualEvidenceRecords:inventory.reduce(function (total,item) { return total + item.evidenceSummary.count; },0),
        manualEvidencePassed:inventory.reduce(function (total,item) { return total + item.evidenceSummary.passed; },0),
        manualEvidenceFailed:inventory.reduce(function (total,item) { return total + item.evidenceSummary.failed; },0),
        manualEvidenceBlocked:inventory.reduce(function (total,item) { return total + item.evidenceSummary.blocked; },0)
      },
      categories:categories,
      apps:inventory,
      interpretation:{
        plannedSlotsAreTargets:true,
        plannedOnlyEntriesAreNotRegisteredOrImplemented:true,
        unassignedSlotsHaveNoInventedAppIds:true,
        catalogueMembershipDoesNotMeanImplementationComplete:true,
        runtimeModuleDetectionIsNotManualAcceptance:true,
        appAcceptanceRequiresAppSpecificEvidence:true,
        acceptancePlanIsNotAcceptanceEvidence:true,
        evidenceStorageIsBrowserLocal:true,
        evidenceRecordsAreNotAutomaticAcceptance:true,
        manualEvidenceSummaryIsPerApp:true,
        manualEvidenceIsNotCiEvidence:true,
        evidenceBackupIsManualAndPortable:true,
        evidenceImportValidatesAndDeduplicates:true,
        mergeAndPublicationAreTrackedAtPullRequestOrReleaseLevel:true,
        note:'The report includes registered apps, source-catalog entries and explicitly marked planned-only app proposals. Planned-only entries are not registered or implemented. Any remaining unassigned plan slots are counted, not fabricated as app records. App-specific functional acceptance is not inferred from a repository CI run; merge and publication require separate PR/release evidence.'
      }
    };
  }
  function exportProgressReport() {
    var report = getProgressReport();
    download('HalDo-AZ-Entwicklungsfortschritt.json',new Blob([JSON.stringify(report,null,2)],{type:'application/json;charset=utf-8'}));
  }
  function open() {
    var rootId = 'haldo-system-center-' + Date.now().toString(36);
    var html = '<div id="' + rootId + '" class="hdsc-root"><style>' +
      '.hdsc-root{height:100%;overflow:auto;padding:14px;box-sizing:border-box;color:var(--text,#eaf4ff);font:13px/1.45 system-ui,sans-serif}.hdsc-root *{box-sizing:border-box}.hdsc-hero{padding:16px;border:1px solid rgba(0,220,235,.25);border-radius:16px;background:linear-gradient(120deg,rgba(0,160,210,.17),rgba(120,75,210,.17));margin-bottom:12px}.hdsc-title{font-size:20px;font-weight:850;letter-spacing:-.3px}.hdsc-muted{font-size:11px;opacity:.7}.hdsc-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.hdsc-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.hdsc-btn{border:1px solid var(--border,rgba(120,180,220,.25));background:rgba(20,50,80,.55);color:inherit;border-radius:9px;padding:8px 11px;cursor:pointer}.hdsc-btn:disabled{opacity:.45;cursor:not-allowed}.hdsc-btn.primary{border-color:var(--accent,#00d5ed);background:rgba(0,190,220,.14)}.hdsc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:12px 0}.hdsc-stat{padding:12px;border:1px solid var(--border,rgba(120,180,220,.2));border-radius:12px;background:rgba(8,28,50,.28);min-width:0}.hdsc-value{font-size:22px;font-weight:850;font-variant-numeric:tabular-nums}.hdsc-label{font-size:10px;opacity:.7;margin-top:3px}.hdsc-section{margin-top:13px;padding:13px;border:1px solid var(--border,rgba(120,180,220,.2));border-radius:13px;background:rgba(8,28,50,.2)}.hdsc-section h3{margin:0 0 9px;font-size:14px}.hdsc-history-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.hdsc-history-item{display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid var(--border,rgba(120,180,220,.18));border-radius:10px;background:rgba(0,0,0,.1);min-width:0}.hdsc-history-version{flex:0 0 48px;padding:5px 6px;border-radius:8px;background:rgba(0,180,210,.13);color:var(--accent,#00d5ed);font-size:11px;font-weight:800;text-align:center}.hdsc-history-item b{display:block;font-size:11px}.hdsc-history-item small{display:block;font-size:10px;opacity:.72;margin-top:3px;line-height:1.45}.hdsc-project-links{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.hdsc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.hdsc-cat{padding:10px;border:1px solid var(--border,rgba(120,180,220,.18));border-radius:10px;background:rgba(0,0,0,.13);text-align:left;color:inherit;width:100%;cursor:pointer;font:inherit}.hdsc-cat:hover,.hdsc-cat:focus-visible{border-color:var(--accent,#00d5ed);outline:none;background:rgba(0,150,190,.1)}.hdsc-cat b{display:block;font-size:13px}.hdsc-cat small{display:block;font-size:10px;opacity:.75;margin-top:3px;line-height:1.5}.hdsc-cat strong{font-size:10px;font-weight:750;color:var(--accent,#00d5ed)}.hdsc-progress{height:5px;margin-top:8px;overflow:hidden;border-radius:99px;background:rgba(120,160,190,.16)}.hdsc-progress span{display:block;height:100%;border-radius:inherit;background:var(--accent,#00d5ed)}.hdsc-tools{display:grid;grid-template-columns:minmax(0,1fr) 150px 150px 160px auto;gap:8px;margin:10px 0}.hdsc-input{width:100%;min-width:0;padding:9px 10px;border:1px solid var(--border,rgba(120,180,220,.28));border-radius:9px;background:rgba(0,0,0,.2);color:inherit}.hdsc-table{width:100%;border-collapse:collapse;font-size:11px}.hdsc-table th{text-align:left;opacity:.65;font-weight:650;padding:8px 7px;border-bottom:1px solid var(--border,rgba(120,180,220,.2))}.hdsc-table td{padding:8px 7px;border-bottom:1px solid rgba(120,180,220,.1);vertical-align:middle}.hdsc-table tr:last-child td{border-bottom:0}.hdsc-appname{font-weight:750}.hdsc-id{font-size:10px;opacity:.58}.hdsc-status{display:inline-block;padding:4px 7px;border-radius:7px;background:rgba(130,150,180,.12);white-space:nowrap}.hdsc-status.native{color:#7fffd4;background:rgba(0,200,140,.12)}.hdsc-status.dedicated{color:#9ed4ff;background:rgba(50,130,220,.13)}.hdsc-status.generic{color:#ffd27d;background:rgba(230,160,20,.12)}.hdsc-status.route{color:#e0c3ff;background:rgba(150,90,220,.14)}.hdsc-status.routeReady{color:#7fffd4;background:rgba(0,200,140,.12)}.hdsc-status.moduleUnrouted{color:#ffd27d;background:rgba(230,160,20,.12)}.hdsc-status.missing{color:#ffabb2;background:rgba(220,70,90,.12)}.hdsc-status.passed{color:#7fffd4;background:rgba(0,200,140,.12)}.hdsc-status.failed{color:#ffabb2;background:rgba(220,70,90,.12)}.hdsc-status.blocked{color:#ffd27d;background:rgba(230,160,20,.12)}.hdsc-status.not-recorded{opacity:.68}.hdsc-evidence-count{font-size:10px;opacity:.58}.hdsc-note{padding:10px;border:1px solid rgba(230,170,50,.25);border-radius:10px;background:rgba(230,170,50,.07);font-size:11px;margin-top:9px}.hdsc-footer{opacity:.55;font-size:10px;margin-top:12px}.hdsc-count{font-variant-numeric:tabular-nums}.hdsc-empty{padding:20px;text-align:center;opacity:.65}.hdsc-tablewrap{overflow:auto}.hdsc-detail{margin-top:12px;padding:14px;border:1px solid var(--accent,rgba(0,210,230,.35));border-radius:12px;background:rgba(0,120,160,.07)}.hdsc-detail h4{margin:0 0 5px;font-size:15px}.hdsc-detail p{margin:7px 0;font-size:11px}.hdsc-detail ol{margin:7px 0 0;padding-left:22px}.hdsc-detail li{margin:5px 0;font-size:11px}.hdsc-detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:9px}.hdsc-detail-cell{padding:8px;border:1px solid var(--border,rgba(120,180,220,.18));border-radius:8px;min-width:0}.hdsc-detail-cell small{display:block;opacity:.65;font-size:10px}.hdsc-detail-cell b{display:block;font-size:11px;overflow-wrap:anywhere}@media(max-width:680px){.hdsc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.hdsc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hdsc-history-grid{grid-template-columns:1fr}.hdsc-tools{grid-template-columns:1fr 1fr}.hdsc-tools input{grid-column:1/-1}.hdsc-table{min-width:650px}}@media(max-width:430px){.hdsc-grid{grid-template-columns:1fr 1fr}.hdsc-root{padding:8px}}' +
      '</style><div class="hdsc-hero"><div class="hdsc-row"><span style="font-size:28px">🧭</span><div><div class="hdsc-title">HalDo System Center Pro</div><div class="hdsc-muted">Live-App-Inventar · A–Z-Masterplan · Modulstatus · Systemprüfung</div></div></div>' +
      '<div class="hdsc-actions"><button class="hdsc-btn primary" data-action="registry">📦 App-Registry öffnen</button><button class="hdsc-btn" data-action="export">⬇ Inventar als CSV</button><button class="hdsc-btn" data-action="progress-export">📊 A–Z-Fortschritt als JSON</button><button class="hdsc-btn" data-action="evidence-export">🧾 Abnahmenachweise sichern</button><button class="hdsc-btn" data-action="evidence-import">↥ Sicherung importieren</button><button class="hdsc-btn" data-action="refresh">↻ Status aktualisieren</button><input type="file" accept=".json,application/json" data-evidence-import-input hidden></div><div class="hdsc-muted" data-evidence-transfer-status aria-live="polite">Abnahmenachweise liegen lokal in diesem Browser. JSON-Sicherung ermöglicht manuellen Transfer auf ein anderes Gerät; keine automatische Cloud-Synchronisierung.</div></div>' +
      '<div class="hdsc-stats" id="' + rootId + '-stats"></div>' +
      '<div id="' + rootId + '-versions"></div>' +
      '<div class="hdsc-section" data-project-history><div class="hdsc-row" style="justify-content:space-between"><h3 style="margin:0">🗺️ HalDo Projektchronik – was bisher gebaut wurde</h3><span class="hdsc-status native">v153–v166 · dokumentierte Ausbaufolge</span></div><div class="hdsc-muted" style="margin:6px 0 10px">Die Chronik fasst die im HALDO_MASTERPLAN.md dokumentierten Ausbaustände zusammen. Sie ist eine Übersicht der Arbeiten – kein Ersatz für den Live-Modulstatus, die App-Einzelabnahme oder einen bestätigten Pages-Release.</div><div class="hdsc-history-grid"><div class="hdsc-history-item"><span class="hdsc-history-version">v153</span><div><b>Gemeinsame HalDo-Hauptdatei</b><small>Bestehende OS-Arbeitsbasis und zentrale Systemstruktur.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v154</span><div><b>HalDo Fahrschule Pro + HalDo Arztbuch Pro</b><small>Fahrschul- und Arztbuch-Grundmodule in der gemeinsamen App-Umgebung.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v155</span><div><b>HalDo Aufgaben Pro + HalDo Kalender Pro</b><small>Aufgaben- und Terminorganisation als eigene HalDo-Apps.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v156</span><div><b>HalDo Kontakte Pro + HalDo Dokumente Pro</b><small>Kontaktverwaltung und Dokumentenbereich.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v157</span><div><b>HalDo Update Center + Backup &amp; Recovery</b><small>Versionsprüfung, Update-Verwaltung und lokale Sicherungs-/Wiederherstellungsfunktionen.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v158</span><div><b>Sprach- und Stimmenstudio</b><small>Mehrsprachigkeits- und Sprachwerkzeuge.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v159</span><div><b>HalDo AI Voice Core Pro</b><small>Gemeinsamer Sprachkern für die vorhandenen HalDo-Sprachfunktionen.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v160</span><div><b>System Diagnostics</b><small>Systemdiagnose und Abgleich von Versions- und Modulmetadaten.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v161</span><div><b>Universal Welcome Experience</b><small>Goldener Galaxie-Willkommensauftritt und App-spezifisches Branding.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v162</span><div><b>Living Identity + Identity Bridge</b><small>Identitäts- und Ereignisverknüpfung als gemeinsame Systemkomponenten.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v163</span><div><b>Lebendiger kosmischer Welcome-Auftritt</b><small>Goldene Sonne, Lichtkranz, Partikel, Flügelbewegung und App-spezifische Identität.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v164</span><div><b>Originales HalDo-Logo als lebendiges Emblem</b><small>Logo-Inszenierung mit goldenem Lichtkranz, Glanz und subtiler Bewegung; das originale Markenbild bleibt erhalten.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v165</span><div><b>HalDo Bibliothek Pro · HalDo Inventar Pro · HalDo Mindmap Pro</b><small>Drei A–Z-Apps mit lokalem Speicher, Suche, Status-/Bestandsverwaltung und JSON-Export.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">v166</span><div><b>HalDo Haushaltsmanager Pro · HalDo Keyboard Studio Pro · HalDo Datei-Konverter Pro</b><small>Lokale Haushaltsaufgaben, Deutsch/Englisch/Kurmancî/Soranî-Eingabe und TXT/CSV/JSON-Konvertierung. Keine Familien-Cloud und keine PDF-/Office-/Bildkonvertierung.</small></div></div></div><div class="hdsc-section"><h3>🛠️ System- und Qualitätsausbau im PR #7</h3><div class="hdsc-history-grid"><div class="hdsc-history-item"><span class="hdsc-history-version">OS</span><div><b>HalDo System Center Pro</b><small>Live-App-Inventar, Suche, Kategorie-/Status-/Profilfilter, Registry- und Dispatcher-Abgleich sowie CSV-/JSON-Berichte.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">A–Z</span><div><b>HalDo A–Z Planned Catalog Pro</b><small>227 konkret benannte Plan-App-Vorschläge; sie bleiben ausdrücklich geplant, nicht registriert und nicht implementiert.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">A–Z</span><div><b>Geplanter Gesamtkatalog</b><small>375 Zielplätze in 26 Kategorien, 342 eindeutige Katalog-IDs und 33 Mehrfachzuordnungen. 227 Einträge sind ausdrücklich nur Planvorschläge – nicht implementiert.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">QA</span><div><b>HalDo App Dependency Monitor Pro</b><small>Prüft lokale Script-Abhängigkeiten, doppelte IDs, Dispatcher-Routen, App-Modul-Verknüpfungen und fehlende Ziele.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">3D</span><div><b>HalDo Human3D Capability Audit</b><small>Erkennt Meshes, SkinnedMeshes, Skelettknochen, Animationsclips und Morph-Targets. Das ist noch kein vollständiger lebendiger Avatar oder Lip-Sync.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">SYS</span><div><b>System Diagnostics + Runtime Error Monitor</b><small>Prüft System-/Browserfähigkeiten und sammelt Laufzeit- und Promise-Fehler für lokale Diagnoseberichte.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">BOOT</span><div><b>🛡️ Early Error Capture</b><small>HalDo Early Error Capture erfasst frühe JavaScript-Fehler vor dem Hauptmonitor. Parser- und frühe Ressourcenfehler sind nicht abgedeckt.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">TEST</span><div><b>Automatisierte Qualitätsprüfungen</b><small>Syntax-, Inline-Script-, Ladereihenfolge-, Abhängigkeits-, Registry-, Diagnose-, Vertrags- und Chromium-Browserprüfungen.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">EVID</span><div><b>App-spezifische Prüfnachweise</b><small>Bestanden/fehlgeschlagen/blockiert, lokale Speicherung, JSON-Sicherung/Wiederherstellung und Summen in Inventar/Export. Kein automatischer App-Acceptance-Status und kein automatischer Upload zu GitHub.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">SAFE</span><div><b>HalDo Frontend Security Audit</b><small>JSONBin-Master-Key aus acht öffentlichen KI-/Avatar-Demos im PR-Branch entfernt. Cloud-Read/Write dort bis zu einem sicheren Backend-Proxy deaktiviert; Groq-API-Schlüssel werden nicht mehr mit Cloud-Chatdaten übertragen. Der alte Schlüssel muss beim Anbieter rotiert werden. KRITISCH: Der aktuelle main-Branch enthält in acht öffentlichen Dateien denselben nicht-leeren JSONBin-CLOUD_KEY-Wert: cyborg.html, robot.html, human.html, holo.html, avatar-test.html, haldo-clone.html, ai.html und bild-studio.html. Sieben Avatar-/KI-Seiten verwenden diesen Wert in X-Master-Key-Headern für echte JSONBin-Requests. bild-studio.html enthält ebenfalls den Wert und einen nicht mehr verwendeten Header-Helfer, hat aber keinen JSONBin-Endpunkt; dort ist cloudInit passiv und die Galerie lokal. Die Gültigkeit beim Anbieter wurde nicht durch einen Testzugriff verifiziert; die öffentlich eingebetteten Werte sind trotzdem als kompromittiert zu behandeln. Im PR-Branch sind die nicht-leeren Werte aus allen acht Demos entfernt; sieben Avatar-/KI-Seiten brechen die Cloud-Initialisierung bei leerem Schlüssel vor einem Netzwerkaufruf ab, und bild-studio.html hat keine Cloud-Credential-Verdrahtung mehr. Die öffentliche Hauptversion ist erst nach freigegebener PR-Übernahme und erfolgreichem Pages-Deploy bereinigt.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">VER</span><div><b>HalDo Version Consistency Audit</b><small>Die zentrale System-/Update-/Backup-Build-Konstante, der Dispatcher, die Master-Metadaten und das Welcome-Erlebnis melden jetzt v166.0.0. Ein eigener Versionstest und die Chromium-Abnahme verhindern erneute Versionsabweichungen.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">3D</span><div><b>HalDo Human3D – Asset-Status ehrlich ausgewiesen</b><small>Engine-Code und Modellfähigkeits-Audit vorhanden; die Hauptseite lädt die Engine noch nicht. Die vier erwarteten Avatar-GLBs unter assets/avatars fehlen. Mensch, Cyborg, Android und Roboter werden deshalb nicht als startbereit angezeigt; Anatomie-GLBs werden nicht zweckentfremdet.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">VRM</span><div><b>HalDo Living Avatar – researched VRM 1.0 roadmap</b><small>Research recommendation only; not implemented. Separate Three.js runtime (current three-vrm v3 examples use Three.js r180, existing HalDo Human3D engine uses r128), four licensed humanoid/cyborg/android/robot assets, VRM humanoid bones, expression manager, blink/gaze, emotion state adapter and tested audio-to-viseme mapping. Do not mix Three.js runtimes without isolation and explicit browser tests. VRoid model output inside an avatar-generator app requires a separate pixiv application license.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">PORTR</span><div><b>HalDo Living Avatar – Originalporträt</b><small>Das originale logo.png wird im Living-HalDo-AI-/Cyborg-Fenster als animierte 2D-Hologramm-Porträtansicht gezeigt. Der Bildladefehler hat einen CSS-Gesichts-Fallback; Browser-Sprachstatus verändert den Licht-/Glow-Zustand. Kein rigged 3D-Modell und keine echte Lippen-Synchronisation.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">AI</span><div><b>HalDo AI Core – Provider getrennt, noch nicht verbunden</b><small>ai-core.js enthält Gemini, OpenAI und Claude; ai-engine.js enthält einen lokalen WebLLM/Wllama-Ansatz. Beide Module fehlen in der Script-Ladekette von index.html. OpenAI-Default ist GPT-6.2 Sol; direkte Browser-Provider-Aufrufe sind nur ein BYOK-Prototyp und kein öffentlicher Serverbetrieb. Für die Haupt-Shell fehlen sichere Backend-Proxy-, Quoten- und Tool-Verbindungen.</small></div></div><div class="hdsc-history-item"><span class="hdsc-history-version">GOLD</span><div><b>HalDo Welcome – Goldener Engel</b><small>Originales logo.png bleibt unverändert im Empfangsbild. Build-Anzeige 166.0.0, goldene Hologramm-Signatur „Präsentiert von Halil Donma · HalDo“ und deutlichere Flügel-Öffnungsbewegung.</small></div></div></div><div class="hdsc-note"><b>Aktuelle Arbeitsgrenze:</b> Die v153–v166-Chronik dokumentiert die Ausbaufolge. Das Security-/Avatar-Audit zeigt reale Integrationslücken. main enthält in acht öffentlichen HTML-Dateien denselben nicht-leeren JSONBin-CLOUD_KEY-Wert; sieben Dateien verwenden ihn in aktiven X-Master-Key-JSONBin-Requests. bild-studio.html besitzt nur einen nicht verwendeten Header-Helfer und keinen JSONBin-Endpunkt; die Galerie ist lokal. Gültigkeit beim Anbieter nicht getestet; als kompromittiert behandeln und im JSONBin-Konto widerrufen/rotieren. A–Z-Planvorschläge sind keine fertigen Apps. PR #7 ist offen und nicht in main gemergt; Änderungen dieses PRs gelten nicht als GitHub-Pages-Veröffentlichung. Das persönliche Porträt in logo.png wurde nicht ersetzt; die separate haldo-face.jpg-Datei wurde visuell noch nicht bestätigt.</div><div class="hdsc-project-links"><a class="hdsc-btn primary" href="https://github.com/haldoaios-Official/HalDo/pull/7" target="_blank" rel="noopener noreferrer">PR #7 – alle Codeänderungen ansehen ↗</a><a class="hdsc-btn" href="https://github.com/haldoaios-Official/HalDo/blob/feature/haldo-system-center-pro-20261128/HALDO_MASTERPLAN.md" target="_blank" rel="noopener noreferrer">Vollständigen Masterplan ↗</a><a class="hdsc-btn" href="https://github.com/haldoaios-Official/HalDo/blob/feature/haldo-system-center-pro-20261128/HALDO_STATUS.md" target="_blank" rel="noopener noreferrer">Projektstatus &amp; Änderungsübersicht ↗</a><a class="hdsc-btn" href="https://github.com/haldoaios-Official/HalDo/blob/feature/haldo-system-center-pro-20261128/docs/haldo-full-system-audit-2026-11-29.md" target="_blank" rel="noopener noreferrer">Vollständiges Systemaudit ↗</a></div></div><div class="hdsc-section" data-ci-evidence><div class="hdsc-row" style="justify-content:space-between"><h3 style="margin:0">🧪 Automatische Qualitätskontrolle</h3><span class="hdsc-status native">Commitbezogene CI-Prüfung</span></div><div class="hdsc-grid" style="margin-top:9px"><div class="hdsc-detail-cell"><small>Prüfquelle</small><b>GitHub Actions · Status je Commit</b></div><div class="hdsc-detail-cell"><small>Browserprüfung</small><b>Chromium · System Center</b></div><div class="hdsc-detail-cell"><small>Prüfumfang</small><b>Syntax, Vertrags- und Integritätstests, Abhängigkeiten, Diagnose, Frontend-Sicherheit und Browserbedienung</b></div><div class="hdsc-detail-cell"><small>Grenze</small><b>Keine automatische Funktionsabnahme jeder einzelnen App</b></div></div><div class="hdsc-note">Der aktuellste Lauf und der exakt geprüfte Commit werden von GitHub pro Workflow angezeigt. Diese Karte verlinkt deshalb bewusst auf die aktuelle Workflow-Liste statt eine veraltete Laufnummer oder einen alten Commit als aktuell auszugeben. Ein grüner CI-Lauf bestätigt nur die darin enthaltenen Tests – nicht alle Apps, alle Geräte, alle KI-Provider oder die Veröffentlichung auf GitHub Pages.</div><div class="hdsc-row" style="margin-top:10px"><a class="hdsc-btn primary" href="https://github.com/haldoaios-Official/HalDo/actions" target="_blank" rel="noopener noreferrer">Alle GitHub-Workflow-Läufe ansehen ↗</a><a class="hdsc-btn" href="https://github.com/haldoaios-Official/HalDo/pull/7" target="_blank" rel="noopener noreferrer">PR #7 – Code und Checks ansehen ↗</a></div></div><div class="hdsc-section"><h3>🗂 A–Z-Kategorien und Planungsumfang</h3><div class="hdsc-muted">Geplante App-Plätze sind Masterplan-Ziele – keine Behauptung, dass alle diese Apps bereits fertig programmiert sind.</div><div class="hdsc-grid" id="' + rootId + '-cats" style="margin-top:9px"></div></div>' +
      '<div class="hdsc-section" id="' + rootId + '-inventory"><div class="hdsc-row" style="justify-content:space-between"><h3 style="margin:0">📋 Vollständiges A–Z-App-Inventar</h3><span class="hdsc-muted" id="' + rootId + '-count"></span></div>' +
      '<div class="hdsc-tools"><input class="hdsc-input" id="' + rootId + '-search" placeholder="App oder App-ID suchen …"><select class="hdsc-input" id="' + rootId + '-filter">' + FILTERS.map(function (f) { return '<option value="' + f.id + '">' + f.name + '</option>'; }).join('') + '</select><select class="hdsc-input" id="' + rootId + '-category"><option value="all">Alle A–Z-Kategorien</option><option value="none">Ohne Kategorie</option>' + Object.keys(getCategories()).sort().map(function (key) { var category = getCategories()[key]; return '<option value="' + esc(key) + '">' + esc(key + ' · ' + (category.name || 'Kategorie')) + '</option>'; }).join('') + '</select><select class="hdsc-input" id="' + rootId + '-profile"><option value="all">Alle Profilstände</option><option value="complete">Profil vollständig</option><option value="partial">Profil teilweise</option><option value="missing">Profil fehlt</option></select><button class="hdsc-btn" id="' + rootId + '-clear">Zurücksetzen</button></div>' +
      '<div class="hdsc-tablewrap"><table class="hdsc-table"><thead><tr><th>Kategorie(n)</th><th>App</th><th>Registrierung</th><th>Erkanntes Modul</th><th>Status</th><th>App-Prüfung</th><th>Aktion</th></tr></thead><tbody id="' + rootId + '-body"></tbody></table></div>' +
      '<div class="hdsc-detail" id="' + rootId + '-detail" hidden aria-live="polite"></div>' +
      '<div class="hdsc-footer">Status wird aus dem aktuell geladenen HalDo-Laufzeitsystem erkannt. „Spezialroute prüfen“ ist ausdrücklich keine Bestätigung einer vollständig funktionsfähigen App.</div></div>' +
      '<div class="hdsc-section"><h3>✅ Aktuell bestätigte native Studio-Module</h3><div class="hdsc-row"><span class="hdsc-status native">HalDo Music Studio Pro</span><span class="hdsc-status native">HalDo Video Studio Pro</span></div><div class="hdsc-muted" style="margin-top:8px">Nativ registrierte Module werden anhand ihrer Modulregistrierung erkannt. Browser-/Exportfunktionen müssen zusätzlich im echten Browser praktisch getestet werden.</div></div>';

    H.Win.open('🧭 HalDo System Center Pro',html,{w:1040,h:850});
    window.setTimeout(function () {
      var root = document.getElementById(rootId);
      if (!root) return;
      var stats = root.querySelector('#' + rootId + '-stats');
      var versions = root.querySelector('#' + rootId + '-versions');
      var cats = root.querySelector('#' + rootId + '-cats');
      var body = root.querySelector('#' + rootId + '-body');
      var detailPanel = root.querySelector('#' + rootId + '-detail');
      var count = root.querySelector('#' + rootId + '-count');
      var search = root.querySelector('#' + rootId + '-search');
      var filter = root.querySelector('#' + rootId + '-filter');
      var categoryFilter = root.querySelector('#' + rootId + '-category');
      var profileFilter = root.querySelector('#' + rootId + '-profile');

      function render() {
        var inventory = getInventory();
        var plan = getPlan();
        var versionsInfo = getVersionInfo();
        var summary = {native:0,dedicated:0,generic:0,routeReady:0,moduleUnrouted:0,route:0,missing:0};
        inventory.forEach(function (item) { summary[item.status] = (summary[item.status] || 0) + 1; });
        stats.innerHTML = [
          ['🧩',inventory.length,'Sichtbare Einträge'],
          ['🗂',plan.planned,'Geplante App-Plätze'],
          ['🔠',plan.categoryCount,'A–Z-Kategorien'],
          ['🧾',plan.catalogAssignments,'Kategorie-Zuordnungen'],
          ['🆔',plan.catalogUnique,'Eindeutige Katalog-IDs'],
          ['🔁',plan.catalogDuplicateAssignments,'Mehrfach-Zuordnungen über Kategorien'],
          ['🏷️',plan.catalogUnnamed,'Katalog-IDs ohne App-Namen'],
          ['🏷️',plan.legacyCatalogLabels,'Legacy-Katalognamen zugeordnet'],
          ['🗂',plan.catalogOnlyCount,'Katalog-IDs ohne Kern-Registry'],
          ['📝',inventory.filter(function (item) { return item.metadataStatus === 'complete'; }).length,'App-Profile dokumentiert'],
          ['🧩',inventory.filter(function (item) { return item.metadataStatus === 'partial'; }).length,'App-Profile teilweise dokumentiert'],
          ['📄',inventory.filter(function (item) { return item.metadataStatus === 'missing'; }).length,'App-Profile noch offen'],
          ['🧪',inventory.reduce(function (total,item) { return total + (item.acceptancePlan ? item.acceptancePlan.criteria.length : 0); },0),'Abnahmekriterien noch ungeprüft'],
          ['🧾',inventory.filter(function (item) { return item.evidenceSummary.count > 0; }).length,'Apps mit eigenen Prüfnachweisen'],
          ['✅',inventory.reduce(function (total,item) { return total + item.evidenceSummary.passed; },0),'Bestandene Einzeltests'],
          ['❌',inventory.reduce(function (total,item) { return total + item.evidenceSummary.failed; },0),'Fehlgeschlagene Einzeltests'],
          ['⏸️',inventory.reduce(function (total,item) { return total + item.evidenceSummary.blocked; },0),'Blockierte Einzeltests'],
          ['📦',plan.registryCount,'Registrierte Kern-Apps'],
          ['🗂',inventory.filter(function (item) { return item.registration === 'planned-only'; }).length,'Nur im A–Z-Katalog'],
          ['🗒️',inventory.filter(function (item) { return item.plannedOnly; }).length,'Benannte Plan-Apps · nicht registriert'],
          ['🔗',plan.registeredInCatalog,'In Katalog & Registry'],
          ['🗃',plan.registryWithoutCategory,'Registry-Apps ohne Kategorie'],
          ['🧭',summary.routeReady,'Launcher-Zielmodule erkannt'],
          ['🧩',summary.moduleUnrouted,'Module ohne Dispatcher-Route'],
          ['📭',plan.unassignedPlanSlots,'Planplätze ohne Katalog-ID']
        ].map(function (item) {
          return '<div class="hdsc-stat"><div class="hdsc-value">' + item[0] + ' ' + item[1] + '</div><div class="hdsc-label">' + item[2] + '</div></div>';
        }).join('');

        var versionWarn = !versionsInfo.consistent;
        versions.innerHTML = '<div class="hdsc-section"><h3>⚙️ Versions- und Laufzeitprüfung</h3>' +
          '<div class="hdsc-row"><span class="hdsc-status">Seitentitel: ' + esc(versionsInfo.release) + '</span><span class="hdsc-status">Systemkern: ' + esc(versionsInfo.core) + '</span><span class="hdsc-status">Master-Metadaten: ' + esc(versionsInfo.master) + '</span></div>' +
          (versionWarn ? '<div class="hdsc-note">Versionsangaben sind noch nicht einheitlich. Der Seitentitel, der zentrale Launcher und ältere Master-Metadaten werden getrennt angezeigt, damit ein alter Wert nicht als aktueller Build ausgegeben wird.</div>' : '<div class="hdsc-muted" style="margin-top:8px">Versionsangaben stimmen überein.</div>') +
          '<div class="hdsc-row" style="margin-top:9px"><span class="hdsc-status ' + (H.MusicStudio && H.MusicStudio.__nativePro ? 'native' : 'missing') + '">Music Studio: ' + (H.MusicStudio && H.MusicStudio.__nativePro ? 'geladen' : 'nicht erkannt') + '</span><span class="hdsc-status ' + (H.VideoStudio && H.VideoStudio.__nativePro ? 'native' : 'missing') + '">Video Studio: ' + (H.VideoStudio && H.VideoStudio.__nativePro ? 'geladen' : 'nicht erkannt') + '</span><span class="hdsc-status ' + (typeof (window.AudioContext || window.webkitAudioContext) === 'function' ? 'dedicated' : 'missing') + '">Web Audio: ' + (typeof (window.AudioContext || window.webkitAudioContext) === 'function' ? 'verfügbar' : 'nicht verfügbar') + '</span><span class="hdsc-status ' + (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? 'dedicated' : 'missing') + '">Videoaufnahme: ' + (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? 'API verfügbar' : 'API fehlt') + '</span></div></div>';

        cats.innerHTML = Object.keys(plan.categories).sort().map(function (key) {
          var progress = getCategoryProgress(key);
          return '<button type="button" class="hdsc-cat" data-filter-category="' + esc(key) + '" aria-label="Kategorie ' + esc(key) + ' filtern: ' + esc(progress.name) + '">' +
            '<b>' + esc((plan.categories[key] && plan.categories[key].icon) || '📁') + ' ' + esc(key) + ' · ' + esc(progress.name) + '</b>' +
            '<small>' + progress.planned + ' Planplätze · ' + progress.catalogIds + ' Katalog-IDs (' + progress.namedIds + ' benannt) · ' + progress.registeredIds + ' registriert</small>' +
            '<small><strong>' + progress.readyModules + ' Module erkannt</strong> · ' + progress.genericPlaceholders + ' Platzhalter · ' + progress.modulesWithoutRoute + ' ohne Route · ' + progress.routesWithoutTarget + ' Route ohne Ziel · ' + progress.missingModules + ' ohne Modul</small>' +
            '<small>' + progress.profilesComplete + ' Profile vollständig · ' + progress.profilesPartial + ' teilweise · ' + progress.profilesMissing + ' ohne Beschreibung/Funktionsumfang</small>' +
            '<small>' + progress.planSlotsWithoutId + ' Planplätze noch ohne Katalog-ID · anklicken zum Filtern</small>' +
            '<div class="hdsc-progress" role="progressbar" aria-label="Katalog-Abdeckung ' + esc(progress.name) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + progress.catalogCoveragePercent + '"><span style="width:' + progress.catalogCoveragePercent + '%"></span></div>' +
            '<small>Katalog-Abdeckung: ' + progress.catalogCoveragePercent + '% der geplanten Plätze mit App-ID · Modul-Erkennung: ' + progress.recognizedModulePercent + '% der Katalog-IDs (keine Funktionsabnahme)</small></button>';
        }).join('');

        var query = String(search.value || '').trim().toLowerCase();
        var statusFilter = filter.value;
        var filtered = inventory.filter(function (item) {
          var text = [item.name,item.id,item.categories.join(' '),item.statusLabel,item.purpose,item.description,item.featureSummary,item.evidenceSummary.latestResultLabel].join(' ').toLowerCase();
          return (!query || text.indexOf(query) !== -1) && (statusFilter === 'all' || item.status === statusFilter) && (categoryFilter.value === 'all' || (categoryFilter.value === 'none' ? item.categories.length === 0 : item.categories.indexOf(categoryFilter.value) !== -1)) && (profileFilter.value === 'all' || item.metadataStatus === profileFilter.value);
        });
        count.textContent = filtered.length + ' von ' + inventory.length + ' Einträgen';
        body.innerHTML = filtered.length ? filtered.map(function (item) {
          // Catalogue-only IDs are visible for planning, but are not launchable until registered.
          var canOpen = !item.catalogOnly && ['native','dedicated','routeReady'].indexOf(item.status) !== -1;
          return '<tr><td>' + esc(item.categories.length ? item.categories.join(' · ') : '—') + '</td><td><div class="hdsc-appname">' + esc(item.icon) + ' ' + esc(item.name) + '</div><div class="hdsc-id">' + esc(item.id) + '</div></td><td><span class="hdsc-status ' + (item.catalogOnly ? 'missing' : 'native') + '">' + esc(item.registrationLabel) + '</span></td><td>' + esc(item.module || '—') + '</td><td><span class="hdsc-status ' + item.status + '" title="' + esc(item.detail) + '">' + esc(item.statusLabel) + '</span></td><td><span class="hdsc-status ' + esc(item.evidenceSummary.latestResult) + '">' + esc(item.evidenceSummary.latestResultLabel) + '</span><div class="hdsc-evidence-count">' + item.evidenceSummary.count + ' Nachweis(e) · ' + item.evidenceSummary.passed + ' bestanden / ' + item.evidenceSummary.failed + ' fehlgeschlagen / ' + item.evidenceSummary.blocked + ' blockiert</div></td><td><div class="hdsc-row"><button type="button" class="hdsc-btn" data-app-details="' + esc(item.id) + '">Details</button><button class="hdsc-btn" data-open-app="' + esc(item.id) + '"' + (canOpen ? '' : ' disabled title="' + esc(item.status === 'generic' ? 'Generischer Platzhalter: noch kein eigenständiges Fachmodul.' : 'Für diese App ist noch kein startbares Modul registriert.') + '"') + '>' + (canOpen ? 'Öffnen' : (item.status === 'generic' ? 'Platzhalter' : 'Modul fehlt')) + '</button></div></td></tr>';
        }).join('') : '<tr><td colspan="7" class="hdsc-empty">Keine passenden Apps gefunden.</td></tr>';
      }
      root.addEventListener('submit',function (event) {
        var evidenceForm = event.target.closest('[data-evidence-form]');
        if (!evidenceForm) return;
        event.preventDefault();
        var formData = new FormData(evidenceForm);
        var saved = saveAppEvidence(evidenceForm.dataset.evidenceApp,{
          tester:formData.get('tester'),
          testedAt:formData.get('testedAt'),
          version:formData.get('version'),
          reviewer:formData.get('reviewer'),
          result:formData.get('result'),
          issueRef:formData.get('issueRef'),
          notes:formData.get('notes')
        });
        var message = evidenceForm.querySelector('[data-evidence-message]');
        if (!saved.ok) {
          message.textContent = saved.error;
          return;
        }
        // Refresh dashboard counters and the inventory row before reopening app details.
        render();
        var appId = evidenceForm.dataset.evidenceApp;
        var app = getInventory().find(function (item) { return item.id === appId; });
        if (app) {
          var button = detailPanel.querySelector('[data-close-details]');
          var wasHidden = detailPanel.hidden;
          var fakeButton = {dataset:{appDetails:appId}};
          if (button) button.click();
          var openButton = root.querySelector('[data-app-details="' + appId.replace(/"/g,'\\"') + '"]');
          if (openButton) openButton.click();
        }
      });
      root.addEventListener('click',function (event) {
        var detailButton = event.target.closest('[data-app-details]');
        if (detailButton) {
          var detailApp = getInventory().find(function (item) { return item.id === detailButton.dataset.appDetails; });
          if (detailApp) {
            detailPanel.innerHTML = '<div class="hdsc-row" style="justify-content:space-between"><div><h4>' + esc(detailApp.icon) + ' ' + esc(detailApp.name) + '</h4><div class="hdsc-id">' + esc(detailApp.id) + '</div></div><button type="button" class="hdsc-btn" data-close-details>Schließen</button></div>' +
              '<div class="hdsc-detail-grid"><div class="hdsc-detail-cell"><small>Technischer Status</small><b>' + esc(detailApp.statusLabel) + '</b></div><div class="hdsc-detail-cell"><small>Implementierungsmerkmal</small><b>' + esc(detailApp.implementationLabel) + '</b></div><div class="hdsc-detail-cell"><small>Registrierung</small><b>' + esc(detailApp.registrationLabel) + '</b></div><div class="hdsc-detail-cell"><small>Kategorie(n)</small><b>' + esc(detailApp.categories.length ? detailApp.categories.join(' · ') : 'Keine Kategorie zugeordnet') + '</b></div><div class="hdsc-detail-cell"><small>Erkanntes Laufzeitmodul</small><b>' + esc(detailApp.module || 'Kein Modul erkannt') + '</b></div><div class="hdsc-detail-cell"><small>Startbarkeit</small><b>' + (detailApp.catalogOnly ? 'Noch nicht über die Kern-Registry startbar' : (['native','dedicated','routeReady'].indexOf(detailApp.status) !== -1 ? 'Startziel technisch erkannt' : 'Noch kein verifiziertes Startziel')) + '</b></div><div class="hdsc-detail-cell"><small>Dokumentationsstatus</small><b>' + esc(detailApp.metadataStatusLabel) + '</b></div><div class="hdsc-detail-cell"><small>Metadatenquelle</small><b>' + esc(detailApp.metadataSource) + '</b></div><div class="hdsc-detail-cell"><small>Funktionale Abnahme</small><b>' + esc(detailApp.acceptanceStatusLabel) + '</b></div><div class="hdsc-detail-cell"><small>Letzter app-spezifischer Test</small><b>' + esc(detailApp.evidenceSummary.latestResultLabel) + ' · ' + detailApp.evidenceSummary.count + ' Nachweis(e) · ' + detailApp.evidenceSummary.latestTestedAt + '</b></div><div class="hdsc-detail-cell"><small>Einzelergebnisse</small><b>' + detailApp.evidenceSummary.passed + ' bestanden · ' + detailApp.evidenceSummary.failed + ' fehlgeschlagen · ' + detailApp.evidenceSummary.blocked + ' blockiert</b></div><div class="hdsc-detail-cell"><small>Merge / Veröffentlichung</small><b>' + esc(detailApp.deliveryStatusLabel) + '</b></div></div>' +
              '<p><b>Zweck:</b> ' + esc(detailApp.purpose || 'Zweck noch nicht im App-Datensatz dokumentiert.') + '</p>' +
              '<p><b>Beschreibung:</b> ' + esc(detailApp.description || 'Noch keine Beschreibung im App-Datensatz gepflegt.') + '</p>' +
              '<p><b>Dokumentierter Funktionsumfang:</b> ' + esc(detailApp.featureSummary || 'Funktionsumfang noch nicht im App-Datensatz dokumentiert.') + '</p>' +
              (detailApp.metadataMissing.length ? '<p><b>Fehlende Dokumentationsfelder:</b> ' + esc(detailApp.metadataMissing.join(', ')) + '</p>' : '') +
              '<p><b>Aktueller Befund:</b> ' + esc(detailApp.detail) + '</p>' +
              '<div class="hdsc-section hdsc-evidence"><h4>🧾 Abnahmenachweis erfassen</h4><div class="hdsc-muted">Nachweise werden nur in diesem Browser gespeichert. Sie werden nicht automatisch an GitHub übertragen und machen eine App nicht automatisch „bestanden“.</div><form data-evidence-form data-evidence-app="' + esc(detailApp.id) + '"><div class="hdsc-grid"><label>Tester / Prüfer *<input name="tester" maxlength="120" required autocomplete="name"></label><label>Testdatum *<input name="testedAt" type="date" required value="' + new Date().toISOString().slice(0,10) + '"></label><label>Getestete Version / Commit *<input name="version" maxlength="120" required placeholder="z. B. v1.2.0 oder Commit-SHA"></label><label>Reviewer (optional)<input name="reviewer" maxlength="120"></label><label>Testergebnis *<select name="result" required><option value="">Ergebnis wählen</option><option value="passed">Test bestanden</option><option value="failed">Test fehlgeschlagen</option><option value="blocked">Blockiert / nicht ausführbar</option></select></label><label>Fehler-/Issue-Link oder Ticket-ID<input name="issueRef" maxlength="300" placeholder="Optional"></label></div><label>Testnotizen / reproduzierbare Schritte<textarea name="notes" maxlength="3000" rows="3" placeholder="Was wurde konkret geprüft? Was war das Ergebnis?"></textarea></label><button class="hdsc-btn primary" type="submit">Nachweis lokal speichern</button><span class="hdsc-muted" data-evidence-message aria-live="polite"></span></form><h4>Vorhandene Nachweise (' + detailApp.evidenceRecords.length + ')</h4>' + (detailApp.evidenceRecords.length ? '<ol>' + detailApp.evidenceRecords.map(function (record) { return '<li><b>' + esc(record.testedAt) + ' · ' + esc(record.result === 'passed' ? 'Bestanden' : (record.result === 'failed' ? 'Fehlgeschlagen' : 'Blockiert')) + '</b><div>' + esc(record.tester) + ' · Version: ' + esc(record.version) + (record.reviewer ? ' · Review: ' + esc(record.reviewer) : '') + '</div>' + (record.issueRef ? '<div>Ticket: ' + esc(record.issueRef) + '</div>' : '') + (record.notes ? '<div>' + esc(record.notes) + '</div>' : '') + '</li>'; }).join('') + '</ol>' : '<div class="hdsc-muted">Noch keine Nachweise erfasst.</div>') + '</div>' +
              '<div class="hdsc-section hdsc-acceptance"><h4>🧪 App-spezifischer Abnahmeplan · ' + detailApp.acceptancePlan.criteria.length + ' offene Kriterien</h4><div class="hdsc-muted">Dies ist eine Prüfliste, kein Testergebnis. Kein Kriterium gilt ohne dokumentierten Testnachweis als bestanden.</div><ol>' + detailApp.acceptancePlan.criteria.map(function (criterion) { return '<li><b>' + esc(criterion.title) + '</b> <span class="hdsc-status">' + esc(criterion.statusLabel) + '</span><div>' + esc(criterion.criterion) + '</div></li>'; }).join('') + '</ol></div><p><b>Nächste technische Schritte:</b></p><ol>' + detailApp.nextSteps.map(function (step) { return '<li>' + esc(step) + '</li>'; }).join('') + '</ol>' +
              '<div class="hdsc-note">' + esc(detailApp.verificationNote) + '</div>';
            detailPanel.hidden = false;
          }
          return;
        }
        if (event.target.closest('[data-close-details]')) {
          detailPanel.hidden = true;
          detailPanel.innerHTML = '';
          return;
        }
        var categoryButton = event.target.closest('[data-filter-category]');
        if (categoryButton) {
          categoryFilter.value = categoryButton.dataset.filterCategory;
          render();
          var inventorySection = root.querySelector('#' + rootId + '-inventory');
          if (inventorySection && typeof inventorySection.scrollIntoView === 'function') inventorySection.scrollIntoView({behavior:'smooth',block:'start'});
          return;
        }
        var action = event.target.closest('[data-action]');
        if (action) {
          if (action.dataset.action === 'registry' && H.AppBrowser && typeof H.AppBrowser.open === 'function') H.AppBrowser.open();
          else if (action.dataset.action === 'export') exportInventory();
          else if (action.dataset.action === 'progress-export') exportProgressReport();
          else if (action.dataset.action === 'evidence-export') exportEvidenceBundle();
          else if (action.dataset.action === 'evidence-import') root.querySelector('[data-evidence-import-input]').click();
          else if (action.dataset.action === 'refresh') { render(); }
          return;
        }
        var launch = event.target.closest('[data-open-app]');
        if (launch) {
          var app = H.Registry.featured.find(function (item) { return item.id === launch.dataset.openApp; });
          if (app && typeof H.Launch === 'function') H.Launch(app);
        }
      });
      var evidenceImportInput = root.querySelector('[data-evidence-import-input]');
      var evidenceTransferStatus = root.querySelector('[data-evidence-transfer-status]');
      evidenceImportInput.addEventListener('change',function () {
        var file = evidenceImportInput.files && evidenceImportInput.files[0];
        evidenceImportInput.value = '';
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          evidenceTransferStatus.textContent = 'Import abgelehnt: Die Datei ist größer als 2 MB.';
          return;
        }
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var result = importEvidenceBundle(JSON.parse(String(reader.result || '')));
            if (!result.ok) {
              evidenceTransferStatus.textContent = 'Import fehlgeschlagen: ' + result.error;
              return;
            }
            evidenceTransferStatus.textContent = 'Import abgeschlossen: ' + result.imported + ' neue Nachweise, ' + result.duplicates + ' Duplikate übersprungen. Bitte App-Details bei Bedarf erneut öffnen.';
            render();
          } catch (error) {
            evidenceTransferStatus.textContent = 'Import fehlgeschlagen: Die JSON-Datei ist beschädigt oder ungültig.';
          }
        };
        reader.onerror = function () {
          evidenceTransferStatus.textContent = 'Import fehlgeschlagen: Datei konnte nicht gelesen werden.';
        };
        reader.readAsText(file);
      });
      search.addEventListener('input',render);
      filter.addEventListener('change',render);
      categoryFilter.addEventListener('change',render);
      profileFilter.addEventListener('change',render);
      root.querySelector('#' + rootId + '-clear').addEventListener('click',function () {
        search.value = ''; filter.value = 'all'; categoryFilter.value = 'all'; profileFilter.value = 'all'; render();
      });
      render();
    },90);
  }

  function getUnresolvedCatalogEntries() {
    var unresolved = [];
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (letter) {
      getCategoryEntries(letter).forEach(function (entry) {
        if (!entry || !entry.id || !entry.name || entry.name === 'Name noch offen') {
          unresolved.push({category:letter,id:String(entry && entry.id || ''),name:String(entry && entry.name || '')});
        }
      });
    });
    return unresolved;
  }

  H.SystemCenter = {open:open,inventory:getInventory,plan:getPlan,unresolvedCatalogEntries:getUnresolvedCatalogEntries,progressReport:getProgressReport,refresh:getInventory,categoryRegisteredCount:countRegisteredCategoryApps,categoryProgress:getCategoryProgress,guidance:getAppGuidance,appMetadata:getAppMetadata,getAppEvidence:getAppEvidence,getEvidenceSummary:summarizeEvidence,saveAppEvidence:saveAppEvidence,createEvidenceBundle:createEvidenceBundle,importEvidenceBundle:importEvidenceBundle};
  H[APP_ID] = H.SystemCenter;

  // Route the launcher to the real app window instead of the generic greeting.
  var previousLaunch = H.Launch;
  H.Launch = function (app) {
    // Preserve the central launcher (including the universal welcome experience).
    // The v157 dispatcher can then resolve H[APP_ID].open() like every other app.
    if (typeof previousLaunch === 'function') return previousLaunch.apply(this, arguments);
    if (app && app.id === APP_ID) return H.SystemCenter.open();
  };
  if (!H.Registry.featured.some(function (item) { return item.id === APP_ID; })) {
    H.Registry.featured.push({id:APP_ID,n:APP_NAME,i:APP_ICON});
  }
  if (H.Master && typeof H.Master.getCategoryApps === 'function') {
    var previousCategoryApps = H.Master.getCategoryApps.bind(H.Master);
    H.Master.getCategoryApps = function (key) {
      var items = previousCategoryApps(key) || [];
      if (key !== 'S' || items.some(function (item) { return item.id === APP_ID; })) return items;
      return items.concat([{id:APP_ID,name:APP_NAME,icon:APP_ICON}]);
    };
    H.Master.namedCoreApps = H.Registry.featured.length;
  }
  console.info('HalDo System Center Pro: Live-App-Inventar und A–Z-Statusübersicht registriert.');
})();
/* HalDo A–Z Planned Catalog Pro
 * 228 ausdrücklich geplante App-Slots; keine Registry-Registrierung und kein Fertigstatus.
 * Wird nach v165/v166 und vor dem System Center geladen.
 */
(function () {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Master || typeof H.Master.getCategoryCatalogApps !== 'function' || H.__azPlannedCatalogPro) return;
  H.__azPlannedCatalogPro = true;

  var planned = {
    A: [
      ['ai-writer','HalDo AI Writer Pro','✍️'],
      ['ai-research','HalDo AI Research Pro','🔎'],
      ['ai-agent','HalDo AI Agent Studio','🤖'],
      ['ai-transcriber','HalDo AI Transcriber Pro','🎙️'],
      ['ai-meeting-assistant','HalDo AI Meeting Assistant','🗣️'],
      ['ai-prompt-studio','HalDo Prompt Studio Pro','🧩'],
      ['ai-knowledge-base','HalDo AI Knowledge Base','🧠'],
      ['ai-workflow-builder','HalDo AI Workflow Builder','🔁'],
      ['ai-document-assistant','HalDo AI Document Assistant','📄'],
      ['ai-code-assistant','HalDo AI Code Assistant','💻'],
      ['ai-image-studio','HalDo AI Image Studio','🎨'],
      ['ai-automation','HalDo AI Automation Pro','⚡']
    ],
    B: [
      ['course-manager','HalDo Course Manager Pro','🎓'],
      ['learning-paths','HalDo Learning Paths Pro','🧭'],
      ['exam-center','HalDo Exam Center Pro','📝'],
      ['homework-studio','HalDo Homework Studio','📚'],
      ['tutor-marketplace','HalDo Tutor Center Pro','👩‍🏫'],
      ['classroom-manager','HalDo Classroom Manager','🏫'],
      ['school-planner','HalDo School Planner Pro','📅'],
      ['student-portfolio','HalDo Student Portfolio','🗂️'],
      ['grading-center','HalDo Grading Center','📊'],
      ['certificate-maker','HalDo Certificate Studio','🏅'],
      ['research-library','HalDo Research Library Pro','📖'],
      ['citation-manager','HalDo Citation Manager','🔖'],
      ['thesis-manager','HalDo Thesis Manager','🎓'],
      ['writing-coach','HalDo Academic Writing Coach','✒️'],
      ['language-lab','HalDo Language Lab Pro','🌐'],
      ['pronunciation-coach','HalDo Pronunciation Coach','🗣️'],
      ['reading-coach','HalDo Reading Coach','📗'],
      ['spelling-trainer','HalDo Spelling Trainer','🔤'],
      ['grammar-studio','HalDo Grammar Studio','📘'],
      ['history-atlas','HalDo History Atlas','🏛️'],
      ['geography-lab','HalDo Geography Lab','🌍'],
      ['art-history','HalDo Art History Studio','🖼️'],
      ['music-theory','HalDo Music Theory Lab','🎼'],
      ['career-learning','HalDo Career Learning Center','🧑‍🎓'],
      ['apprenticeship-manager','HalDo Apprenticeship Manager','🛠️'],
      ['skills-matrix','HalDo Skills Matrix Pro','🧩'],
      ['training-records','HalDo Training Records','📋'],
      ['course-authoring','HalDo Course Authoring Studio','🧑‍💻'],
      ['lesson-planner','HalDo Lesson Planner Pro','📐'],
      ['class-schedule','HalDo Class Schedule Pro','🗓️'],
      ['education-analytics','HalDo Education Analytics','📈']
    ],
    C: [
      ['road-sign-trainer','HalDo Verkehrszeichen Trainer','🚸'],
      ['driving-logbook','HalDo Fahrtenbuch Pro','🚘'],
      ['theory-exam-center','HalDo Theorieprüfung Center','📋'],
      ['hazard-perception','HalDo Gefahrenwahrnehmung Trainer','⚠️'],
      ['vehicle-checklist','HalDo Fahrzeug-Check Pro','🔧'],
      ['license-manager','HalDo Führerschein Manager','🪪'],
      ['driving-instructor','HalDo Fahrlehrer Center','👨‍🏫'],
      ['fleet-manager','HalDo Fuhrpark Manager','🚚'],
      ['traffic-law-library','HalDo Verkehrsrecht Bibliothek','⚖️'],
      ['accident-report','HalDo Unfallbericht Pro','📝'],
      ['fuel-log','HalDo Tankbuch Pro','⛽'],
      ['vehicle-maintenance','HalDo Fahrzeugwartung Pro','🛠️'],
      ['parking-trainer','HalDo Parken Trainer','🅿️'],
      ['eco-driving','HalDo Eco Driving Coach','🌱'],
      ['trailer-school','HalDo Anhänger Fahrschule','🚛'],
      ['motorcycle-school','HalDo Motorrad Fahrschule','🏍️'],
      ['truck-school','HalDo LKW Fahrschule','🚛'],
      ['first-aid-road','HalDo Erste Hilfe unterwegs','🩹'],
      ['mobility-costs','HalDo Mobilitätskosten Pro','💶']
    ],
    D: [
      ['disease-encyclopedia','HalDo Krankheiten Lexikon','📚'],
      ['symptom-education','HalDo Symptomwissen Pro','🩺'],
      ['medication-encyclopedia','HalDo Medikamente Lexikon','💊'],
      ['interaction-reference','HalDo Wirkstoff- und Interaktionsreferenz','🧪'],
      ['vaccination-record','HalDo Impfpass Pro','💉'],
      ['patient-records','HalDo Patientenakte Pro','🗃️'],
      ['appointment-center','HalDo Medizin Termin-Center','📅'],
      ['care-coordination','HalDo Versorgung Koordination','🤝'],
      ['medical-glossary','HalDo Medizin Wörterbuch','📖'],
      ['first-aid-academy','HalDo Erste Hilfe Akademie','🩹'],
      ['nutrition-journal','HalDo Ernährungsjournal Pro','🥗'],
      ['medical-document-center','HalDo Medizin Dokumenten-Center','📄'],
      ['health-source-library','HalDo Gesundheitsquellen Bibliothek','🔬']
    ],
    E: [
      ['project-portfolio','HalDo Projektportfolio Pro','📊'],
      ['team-workspace','HalDo Team Workspace','👥'],
      ['shift-planner','HalDo Schichtplaner Pro','🕒'],
      ['time-off-manager','HalDo Abwesenheitsmanager','🏖️'],
      ['expense-reports','HalDo Spesenabrechnung Pro','🧾'],
      ['invoice-workflow','HalDo Rechnungsworkflow','📑'],
      ['crm-center','HalDo Kunden-Center Pro','🤝'],
      ['sales-pipeline','HalDo Sales Pipeline','📈'],
      ['document-approval','HalDo Dokumentenfreigabe','✅'],
      ['workplace-analytics','HalDo Arbeitsplatz Analytics','📉']
    ],
    F: [
      ['investment-portfolio','HalDo Investment Portfolio','📈'],
      ['budget-planner','HalDo Budget Planner Pro','💶'],
      ['tax-documents','HalDo Steuerunterlagen Pro','🧾'],
      ['debt-planner','HalDo Schuldenplaner','📉'],
      ['savings-goals','HalDo Sparziele Pro','🐷'],
      ['financial-reports','HalDo Finanzberichte Pro','📊']
    ],
    G: [
      ['household-manager','HalDo Haushaltsmanager Pro','🏠'],
      ['family-organizer','HalDo Familienorganizer','👨‍👩‍👧'],
      ['smart-home-center','HalDo Smart Home Center','🏡'],
      ['device-automation','HalDo Geräteautomation Pro','⚙️'],
      ['energy-monitor','HalDo Energie Monitor','⚡'],
      ['home-maintenance','HalDo Hauswartung Pro','🔧'],
      ['cleaning-planner','HalDo Reinigungsplaner','🧹'],
      ['grocery-planner','HalDo Einkaufsplaner Pro','🛒'],
      ['family-budget','HalDo Familienbudget Pro','💰']
    ],
    H: [
      ['world-atlas','HalDo Weltatlas Pro','🌍'],
      ['time-zone-center','HalDo Zeitzonen-Center','🕰️'],
      ['travel-weather','HalDo Reisewetter Pro','🌦️'],
      ['country-guide','HalDo Länderlexikon Pro','🗺️'],
      ['local-culture-guide','HalDo Kulturführer Pro','🏛️'],
      ['currency-guide','HalDo Währungsführer','💱'],
      ['world-events','HalDo Weltgeschehen Übersicht','📰'],
      ['global-holidays','HalDo Feiertagskalender Welt','🎉'],
      ['translation-memory','HalDo Übersetzungs-Gedächtnis','🌐'],
      ['international-addresses','HalDo Internationale Adressen','📍']
    ],
    I: [
      ['inventory-manager','HalDo Inventar Pro','📦'],
      ['knowledge-graph','HalDo Knowledge Graph','🕸️'],
      ['idea-archive','HalDo Ideenarchiv Pro','💡'],
      ['fact-check-center','HalDo Faktencheck-Center','🔍'],
      ['source-manager','HalDo Quellenmanager','📚'],
      ['research-notebook','HalDo Forschungsnotizbuch','📓'],
      ['information-dashboard','HalDo Informations-Dashboard','📊'],
      ['data-catalog','HalDo Datenkatalog Pro','🗂️'],
      ['reference-manager','HalDo Referenzmanager','🔖'],
      ['insight-journal','HalDo Erkenntnisjournal','🧠']
    ],
    J: [
      ['culture-archive','HalDo Kulturarchiv Pro','🏺'],
      ['heritage-library','HalDo Kulturerbe Bibliothek','📜'],
      ['tradition-calendar','HalDo Traditionen Kalender','🗓️'],
      ['faith-study','HalDo Religionswissen Studio','📖'],
      ['community-history','HalDo Gemeinschaftsgeschichte','🕊️'],
      ['museum-guide','HalDo Museumsführer Pro','🏛️'],
      ['language-heritage','HalDo Sprachkulturerbe','🔤'],
      ['oral-history','HalDo Zeitzeugen Archiv','🎙️']
    ],
    K: [
      ['keyboard-layout-editor','HalDo Keyboard Layout Studio','⌨️'],
      ['text-expander','HalDo Textbaustein Manager','⚡'],
      ['typing-trainer','HalDo Schreibtrainer Pro','🖊️'],
      ['dictation-keyboard','HalDo Diktat Keyboard','🎙️'],
      ['symbol-library','HalDo Symbolbibliothek','🔣'],
      ['emoji-studio','HalDo Emoji Studio','😀'],
      ['custom-shortcuts','HalDo Tastenkürzel Center','🎛️'],
      ['multilingual-input','HalDo Mehrsprachen-Eingabe','🌐'],
      ['accessibility-typing','HalDo Barrierefreie Eingabe','♿'],
      ['keyboard-themes','HalDo Keyboard Themes','🎨']
    ],
    L: [
      ['learning-dashboard','HalDo Lern-Dashboard','📊'],
      ['study-planner','HalDo Lernplaner Pro','🗓️'],
      ['knowledge-check','HalDo Wissenscheck Pro','✅'],
      ['exam-simulator','HalDo Prüfungssimulator','🎓'],
      ['study-groups','HalDo Lerngruppen Center','👥'],
      ['learning-journal','HalDo Lerntagebuch','📔'],
      ['microlearning','HalDo Microlearning Studio','📱'],
      ['progress-coach','HalDo Lernfortschritt Coach','🚀']
    ],
    N: [
      ['secure-notes','HalDo Sichere Notizen','🔐'],
      ['voice-notes','HalDo Sprachnotizen Pro','🎤'],
      ['meeting-notes','HalDo Besprechungsnotizen','🗒️'],
      ['research-notes','HalDo Forschungsnotizen','🔬'],
      ['note-templates','HalDo Notizvorlagen Studio','📑'],
      ['notes-archive','HalDo Notizen Archiv','🗄️']
    ],
    P: [
      ['graphic-design','HalDo Grafikdesign Studio','🎨'],
      ['logo-workbench','HalDo Logo Werkstatt','🖌️'],
      ['presentation-studio','HalDo Präsentationsstudio','📽️'],
      ['podcast-producer','HalDo Podcast Producer','🎧'],
      ['photo-editor','HalDo Foto Editor Pro','🖼️'],
      ['creative-assets','HalDo Kreativ-Asset Manager','🧰']
    ],
    Q: [
      ['experiment-notebook','HalDo Experimentierbuch','🧪'],
      ['lab-data-center','HalDo Labordaten-Center','📈'],
      ['formula-workbench','HalDo Formel Werkstatt','∑'],
      ['research-methods','HalDo Forschungsmethoden Pro','🔬']
    ],
    R: [
      ['privacy-center','HalDo Datenschutz-Center','🛡️'],
      ['permission-audit','HalDo Berechtigungs-Audit','🔎'],
      ['security-monitor','HalDo Sicherheitsmonitor Pro','🚨'],
      ['encrypted-vault','HalDo Verschlüsselter Tresor','🔐'],
      ['incident-manager','HalDo Sicherheitsvorfälle Manager','📋'],
      ['access-review','HalDo Zugriffsprüfung Pro','👁️'],
      ['recovery-planner','HalDo Wiederherstellungsplaner','🧯']
    ],
    S: [
      ['system-dashboard','HalDo System Dashboard','🖥️'],
      ['service-manager','HalDo Service Manager Pro','⚙️'],
      ['process-monitor','HalDo Prozessmonitor','📊'],
      ['storage-manager','HalDo Speicherverwaltung Pro','💽'],
      ['update-manager','HalDo Update Manager Pro','🔄'],
      ['backup-center','HalDo Backup Center Pro','🗄️'],
      ['network-center','HalDo Netzwerk-Center Pro','📡'],
      ['device-control','HalDo Geräte-Steuerzentrale','🎛️'],
      ['app-permissions','HalDo App-Berechtigungen','🔑'],
      ['system-logbook','HalDo System Logbuch','📜'],
      ['release-manager','HalDo Release Manager','🚀'],
      ['accessibility-center','HalDo Accessibility Center','♿']
    ],
    T: [
      ['trip-planner','HalDo Reiseplaner Pro','✈️'],
      ['itinerary-builder','HalDo Reiserouten Studio','🗺️'],
      ['booking-organizer','HalDo Buchungsmanager','🎫'],
      ['packing-checklist','HalDo Packlisten Pro','🧳'],
      ['travel-budget','HalDo Reisebudget Pro','💶'],
      ['travel-journal','HalDo Reisetagebuch','📔'],
      ['trip-document-wallet','HalDo Reise-Dokumentenmappe','🛂'],
      ['travel-translator','HalDo Reiseübersetzer','🌐']
    ],
    U: [
      ['university-planner','HalDo Universitätsplaner','🏛️'],
      ['research-projects','HalDo Forschungsprojekte Pro','🔬'],
      ['academic-calendar','HalDo Akademischer Kalender','🗓️'],
      ['thesis-workspace','HalDo Abschlussarbeits-Workspace','🎓'],
      ['lecture-notes','HalDo Vorlesungsnotizen','📓'],
      ['campus-map','HalDo Campus Navigator','🧭'],
      ['scholarship-center','HalDo Stipendien-Center','🎓'],
      ['publication-manager','HalDo Publikationsmanager','📚'],
      ['lab-schedule','HalDo Laborplanung Pro','🧪'],
      ['university-contacts','HalDo Hochschulkontakte','👥'],
      ['academic-citations','HalDo Wissenschaftliche Zitate','🔖'],
      ['degree-tracker','HalDo Studienverlaufsplaner','📈']
    ],
    V: [
      ['voice-studio','HalDo Voice Studio Pro','🎙️'],
      ['speech-library','HalDo Sprachbibliothek','🗣️'],
      ['voice-recorder','HalDo Voice Recorder Pro','🎧'],
      ['voice-command-center','HalDo Sprachbefehle Center','🎛️'],
      ['pronunciation-lab','HalDo Aussprache Labor','🔊'],
      ['voice-accessibility','HalDo Voice Accessibility','♿']
    ],
    W: [
      ['window-manager-pro','HalDo Window Manager Pro','🪟'],
      ['desktop-customizer','HalDo Desktop Customizer','🎨'],
      ['file-search-pro','HalDo File Search Pro','🔎'],
      ['clipboard-history','HalDo Clipboard History','📋'],
      ['system-shortcuts','HalDo Windows Shortcuts','⌨️'],
      ['display-manager','HalDo Display Manager','🖥️']
    ],
    X: [
      ['file-explorer-pro','HalDo File Explorer Pro','📁'],
      ['archive-manager','HalDo Archive Manager','🗜️'],
      ['data-exchange','HalDo Data Exchange Pro','🔄']
    ],
    Y: [
      ['life-planner','HalDo Your Life Planner','🌟'],
      ['personal-dashboard','HalDo Personal Dashboard Pro','🧭']
    ],
    Z: [
      ['developer-workbench','HalDo Developer Workbench','💻'],
      ['api-documentation','HalDo API Documentation Studio','📘'],
      ['test-lab','HalDo Test Lab Pro','🧪'],
      ['build-pipeline','HalDo Build Pipeline','🏗️'],
      ['code-review','HalDo Code Review Center','🔍'],
      ['version-control','HalDo Version Control Studio','🌿'],
      ['database-studio','HalDo Database Studio Pro','🗃️'],
      ['debug-console','HalDo Debug Console','🐞'],
      ['performance-profiler','HalDo Performance Profiler','📈'],
      ['release-notes','HalDo Release Notes Studio','📝']
    ]
  };

  var all = [];
  Object.keys(planned).forEach(function (letter) {
    planned[letter].forEach(function (item) {
      all.push({id:'planned-' + item[0], name:item[1], icon:item[2], registered:false, planned:true, category:letter, status:'planned'});
    });
  });
  var ids = Object.create(null);
  all.forEach(function (app) {
    if (ids[app.id]) throw new Error('Doppelte geplante HalDo-App-ID: ' + app.id);
    ids[app.id] = true;
  });
  if (all.length !== 228) throw new Error('A–Z-Planbestand muss 228 Einträge enthalten; gefunden: ' + all.length);

  var previous = H.Master.getCategoryCatalogApps.bind(H.Master);
  H.Master.getCategoryCatalogApps = function (letter) {
    var existing = previous(letter) || [];
    var known = Object.create(null);
    existing.forEach(function (app) { if (app && app.id) known[String(app.id)] = true; });
    var additions = (planned[String(letter || '').toUpperCase()] || []).map(function (item) {
      return {id:'planned-' + item[0], name:item[1], icon:item[2], registered:false, planned:true};
    }).filter(function (app) { return !known[app.id]; });
    return existing.concat(additions);
  };
  H.Master.getPlannedCatalog = function () {
    return all.map(function (app) { return Object.assign({}, app); });
  };
  H.Master.getPlannedCatalogSummary = function () {
    var summary = {};
    Object.keys(planned).forEach(function (letter) { summary[letter] = planned[letter].length; });
    return {count:all.length, categories:summary, registered:false, status:'planned-only'};
  };
  console.info('HalDo A–Z Planned Catalog Pro: 228 geplante App-Slots benannt; keine App als implementiert registriert.');
})();

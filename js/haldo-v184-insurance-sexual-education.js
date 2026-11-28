/* HalDo AI OS Pro Max — v184 Krankenkasse + Sexualbildung
 * Krankenkassen-Metadaten werden ausschließlich im bestehenden verschlüsselten Medical Vault gespeichert.
 * Sexualbildung ist ein quellenbasiertes Informationsmodul und speichert keine persönlichen Sexual-/Gesundheitsdaten.
 * Keine Kassen-Backend-Anbindung, keine Leistungszusagen, keine Diagnose oder Behandlung.
 */
(function (window, document) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Registry || H.__v184InsuranceSexualEducation) return;
  H.__v184InsuranceSexualEducation = true;

  var VERSION = '184.0.0';
  var insuranceConfig = {
    id: 'krankenkasse-pro',
    title: 'HalDo Krankenkasse Pro',
    icon: '🏥',
    key: 'haldo_krankenkasse_v184_vault',
    category: 'K',
    titleField: 'name',
    requiredFields: ['name'],
    version: VERSION,
    description: 'Versicherungsdaten, Kontaktwege, Dokumenten-Metadaten und Fristen lokal verschlüsselt organisieren.',
    fields: [
      ['name', 'Krankenkasse / Versicherer', 'text', true],
      ['memberNumber', 'Versichertennummer (optional)', 'text', false],
      ['contactPhone', 'Service-Telefon', 'tel', false],
      ['contactEmail', 'Service-E-Mail', 'email', false],
      ['portalUrl', 'Offizielles Kundenportal (URL)', 'text', false],
      ['recordType', 'Dokumenttyp', 'select', false, ['Mitgliedsbescheinigung','Leistungsantrag','Bescheid','Abrechnung','Kostenerstattung','Schriftverkehr','Sonstiges']],
      ['documentDate', 'Dokumentdatum', 'date', false],
      ['deadline', 'Frist / Wiedervorlage', 'date', false],
      ['status', 'Bearbeitungsstatus', 'select', false, ['Zu prüfen','In Vorbereitung','Eingereicht','Rückfrage','Erledigt']],
      ['notes', 'Eigene Notiz (keine medizinischen Details erforderlich)', 'textarea', false]
    ]
  };

  if (!H.MedicalVault || typeof H.MedicalVault.registerConfig !== 'function') {
    console.error('[HalDo v184] MedicalVault fehlt; Krankenkasse Pro wurde nicht registriert.');
    return;
  }
  H.MedicalVault.registerConfig(insuranceConfig);

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  var topics = [
    {
      id:'consent', title:'Einvernehmlichkeit & persönliche Grenzen', icon:'🤝',
      summary:'Freiwilligkeit, gegenseitiger Respekt und jederzeitige Zustimmung.',
      body:'Einvernehmlichkeit bedeutet, dass alle Beteiligten freiwillig zustimmen. Zustimmung kann jederzeit zurückgenommen werden. Schweigen, Druck, Angst, Bewusstlosigkeit oder fehlende Entscheidungsfähigkeit sind keine Zustimmung. Grenzen dürfen klar ausgesprochen und müssen respektiert werden.'
    },
    {
      id:'body', title:'Körper, Pubertät & Entwicklung', icon:'🧬',
      summary:'Körperliche Veränderungen, Vielfalt und ein respektvoller Umgang mit dem eigenen Körper.',
      body:'Körper entwickeln sich unterschiedlich schnell. Veränderungen in der Pubertät können körperlich und emotional sein. Es gibt eine große natürliche Vielfalt. Fragen zu Schmerzen, ungewöhnlichen Veränderungen oder starker Belastung gehören in eine vertrauliche medizinische Beratung.'
    },
    {
      id:'contraception', title:'Verhütung & Familienplanung', icon:'🛡️',
      summary:'Überblick über Methoden und warum individuelle Beratung wichtig ist.',
      body:'Es gibt unterschiedliche Verhütungsmethoden mit verschiedenen Wirkweisen, Vor- und Nachteilen. Kondome können zusätzlich das Risiko bestimmter sexuell übertragbarer Infektionen senken. Nicht jede Methode passt zu jeder Person; Auswahl, Wechselwirkungen und Kosten sollten mit einer qualifizierten Beratungsstelle oder medizinischen Fachperson besprochen werden.'
    },
    {
      id:'sti', title:'STI, Tests & Schutz', icon:'🧪',
      summary:'Sexuell übertragbare Infektionen können teilweise ohne erkennbare Symptome verlaufen.',
      body:'STI können durch unterschiedliche sexuelle Kontakte übertragen werden. Manche Infektionen verursachen zunächst keine Beschwerden. Kondome, Impfungen gegen bestimmte Erreger und anlassbezogene Tests können Risiken verringern. Bei Beschwerden, möglichem Kontakt oder Fragen ist eine ärztliche Praxis, ein Gesundheitsamt oder eine Aidshilfe eine geeignete Anlaufstelle.'
    },
    {
      id:'relationships', title:'Beziehungen, Kommunikation & Respekt', icon:'💬',
      summary:'Wünsche, Unsicherheiten und Grenzen offen und ohne Druck besprechen.',
      body:'Gute Kommunikation bedeutet zuhören, nachfragen und ein Nein akzeptieren. Niemand schuldet einer anderen Person Nähe oder sexuelle Handlungen. Unterschiedliche Erfahrungen, Orientierungen und Lebensentwürfe verdienen Respekt.'
    },
    {
      id:'digital', title:'Digitale Grenzen & Privatsphäre', icon:'🔒',
      summary:'Intime Bilder, Chats, Einwilligung und Schutz vor digitalem Druck.',
      body:'Intime Bilder oder Nachrichten dürfen nicht ohne ausdrückliche Zustimmung erstellt, gespeichert oder weitergegeben werden. Passwörter und Gerätezugänge sollten geschützt sein. Bei Erpressung, Drohungen oder unerwünschter Verbreitung privater Inhalte: Beweise sichern, Unterstützung holen und nicht allein reagieren.'
    },
    {
      id:'pregnancy', title:'Schwangerschaft & Beratung', icon:'🌱',
      summary:'Sachliche Informationen und vertrauliche Beratung bei Fragen oder Unsicherheit.',
      body:'Bei möglicher Schwangerschaft kann ein geeigneter Schwangerschaftstest Klarheit geben. Für persönliche Fragen zu Schwangerschaft, Familienplanung oder Schwangerschaftskonflikten gibt es anerkannte Beratungsstellen. Beratung ist in Deutschland häufig kostenlos und auf Wunsch vertraulich oder anonym.'
    },
    {
      id:'help', title:'Hilfe & vertrauliche Beratung', icon:'🧭',
      summary:'Gesundheitsämter, ärztliche Praxen und qualifizierte Beratungsangebote.',
      body:'Beratung zu Sexualität, Verhütung und STI ist kein Grund für Scham. Gesundheitsämter bieten je nach Standort vertrauliche und teilweise anonyme Beratung und Tests an. Bei akuter Gefahr oder Gewalt sollte sofort örtliche Hilfe beziehungsweise der Notruf genutzt werden.'
    }
  ];

  var sources = [
    {name:'gesund.bund.de – Liebe, Sexualität und Verhütung', url:'https://gesund.bund.de/wege-im-gesundheitswesen/jugend/gesund-aufwachsen/liebe-sexualitaet-und-verhuetung'},
    {name:'gesund.bund.de – Schutz vor STI', url:'https://gesund.bund.de/sexuell-uebertragbare-infektionen-sti'},
    {name:'Bundesgesundheitsministerium – STI', url:'https://www.bundesgesundheitsministerium.de/service/begriffe-von-a-z/s/sexuell-uebertragbare-infektionen-sti'},
    {name:'Öffentlicher Gesundheitsdienst – Familienplanung', url:'https://www.oeffentlichergesundheitsdienst.de/hilft/beratungsangebote/familienplanung'},
    {name:'Öffentlicher Gesundheitsdienst – STI-Beratung', url:'https://www.oeffentlichergesundheitsdienst.de/hilft/beratungsangebote/sti-sexuell-uebertragbare-infektionen'},
    {name:'LIEBESLEBEN – Bundesinstitut für Öffentliche Gesundheit', url:'https://www.liebesleben.de/'}
  ];

  function openSexualEducation() {
    var rootId = 'haldo-v184-sexualbildung-root';
    var cards = topics.map(function (topic) {
      return '<article data-topic="' + esc(topic.id + ' ' + topic.title + ' ' + topic.summary + ' ' + topic.body).toLowerCase() +
        '" style="padding:14px;border:1px solid rgba(56,189,248,.22);border-radius:14px;background:rgba(15,35,65,.42);margin:10px 0">' +
        '<h3 style="margin:0 0 6px;font-size:16px">' + topic.icon + ' ' + esc(topic.title) + '</h3>' +
        '<p style="opacity:.75;margin:0 0 8px">' + esc(topic.summary) + '</p>' +
        '<p style="line-height:1.55;margin:0">' + esc(topic.body) + '</p></article>';
    }).join('');
    var sourceLinks = sources.map(function (source) {
      return '<li style="margin:7px 0"><a href="' + esc(source.url) +
        '" target="_blank" rel="noopener noreferrer" style="color:#67d8ff">' + esc(source.name) + '</a></li>';
    }).join('');
    var html =
      '<main id="' + rootId + '" style="height:100%;overflow:auto;padding:16px;box-sizing:border-box;color:var(--text,#edf6ff);font:14px/1.5 system-ui,sans-serif">' +
      '<section style="padding:18px;border:1px solid rgba(56,189,248,.35);border-radius:18px;background:linear-gradient(120deg,rgba(14,165,233,.16),rgba(124,58,237,.16))">' +
      '<div style="font-size:30px">🌿</div><h2 style="margin:4px 0">HalDo Sexualbildung Pro</h2>' +
      '<p style="opacity:.8;margin:4px 0">Sachliche, respektvolle und quellenbasierte Gesundheitsbildung – ohne Bewertung, Druck oder persönliche Datensammlung.</p></section>' +
      '<label for="h184-sex-search" style="display:block;margin:14px 0 5px">Themen durchsuchen</label>' +
      '<input id="h184-sex-search" type="search" placeholder="z. B. Einvernehmlichkeit, Verhütung, STI …" style="width:100%;padding:11px;border-radius:10px;border:1px solid var(--border,rgba(255,255,255,.2));background:rgba(0,0,0,.25);color:inherit;box-sizing:border-box">' +
      '<div id="h184-sex-topics">' + cards + '</div>' +
      '<section style="padding:14px;border:1px solid rgba(56,189,248,.22);border-radius:14px;margin-top:14px"><h3>Verlässliche Informationen & Beratung</h3><ul>' + sourceLinks + '</ul></section>' +
      '<p style="font-size:12px;opacity:.72;margin:14px 0">Diese Inhalte dienen der allgemeinen Bildung. Sie ersetzen keine individuelle medizinische Beratung, Untersuchung oder Behandlung. Bei Beschwerden, möglicher Ansteckung, Gewalt oder akuter Gefahr bitte qualifizierte Hilfe kontaktieren.</p>' +
      '</main>';
    H.Win.open('🌿 HalDo Sexualbildung Pro', html, {w:820,h:760});
    window.setTimeout(function () {
      var root = document.getElementById(rootId);
      if (!root || !root.isConnected) return;
      var search = root.querySelector('#h184-sex-search');
      var cardsRoot = root.querySelector('#h184-sex-topics');
      if (!search || !cardsRoot) return;
      search.addEventListener('input', function () {
        var query = String(search.value || '').trim().toLowerCase();
        cardsRoot.querySelectorAll('[data-topic]').forEach(function (card) {
          card.hidden = query && card.getAttribute('data-topic').indexOf(query) === -1;
        });
      });
    }, 80);
  }

  H.SexualbildungPro = {open:openSexualEducation, version:VERSION, implementationKind:'module'};
  H['sexualbildung-pro'] = H.SexualbildungPro;
  if (Array.isArray(H.Registry.featured) && !H.Registry.featured.some(function (app) { return app && app.id === 'sexualbildung-pro'; })) {
    H.Registry.featured.push({id:'sexualbildung-pro',n:'HalDo Sexualbildung Pro',i:'🌿'});
  }
  if (typeof H.Registry.registerCategoryApp === 'function') H.Registry.registerCategoryApp('S','sexualbildung-pro');

  H.Master = H.Master || {};
  H.Master.insuranceSexualEducationVersion = VERSION;
  H.Master.namedCoreApps = H.Registry.featured.length;
  console.info('[HalDo v184] Krankenkasse Pro und Sexualbildung Pro registriert.');
})(window, document);

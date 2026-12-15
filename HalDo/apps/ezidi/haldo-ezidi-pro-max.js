/* HalDo Êzîdî Pro Max Professional
 * Dedicated, source-labelled cultural/history app.
 * Keeps the existing canonical app ID "ezidi".
 */
(function (window) {
  "use strict";
  var H = window.HalDo = window.HalDo || {};
  if (H.EzidiProMax && H.EzidiProMax.version === "1.2.0") return;
  var LegacyEzidi = H.Ezidi || {};

  var BASE = "./HalDo/apps/ezidi/";
  var LETTERS = [
    ["10E80","𐺀","Elif"],["10E81","𐺁","Be"],["10E82","𐺂","Pe"],["10E83","𐺃","Phe"],
    ["10E84","𐺄","The"],["10E85","𐺅","Se"],["10E86","𐺆","Cim"],["10E87","𐺇","Chim"],
    ["10E88","𐺈","Chhim"],["10E89","𐺉","Hha"],["10E8A","𐺊","Xa"],["10E8B","𐺋","Dal"],
    ["10E8C","𐺌","Zal"],["10E8D","𐺍","Ra"],["10E8E","𐺎","Rha"],["10E8F","𐺏","Za"],
    ["10E90","𐺐","Ja"],["10E91","𐺑","Sin"],["10E92","𐺒","Shin"],["10E93","𐺓","Sad"],
    ["10E94","𐺔","Dad"],["10E95","𐺕","Tta"],["10E96","𐺖","Ze"],["10E97","𐺗","Eyn"],
    ["10E98","𐺘","Xheyn"],["10E99","𐺙","Fa"],["10E9A","𐺚","Va"],["10E9B","𐺛","Va – alternate form"],
    ["10E9C","𐺜","Qaf"],["10E9D","𐺝","Kaf"],["10E9E","𐺞","Khaf"],["10E9F","𐺟","Gaf"],
    ["10EA0","𐺠","Lam"],["10EA1","𐺡","Mim"],["10EA2","𐺢","Nun"],["10EA3","𐺣","Um"],
    ["10EA4","𐺤","Waw"],["10EA5","𐺥","Ow"],["10EA6","𐺦","Ew"],["10EA7","𐺧","Hay"],
    ["10EA8","𐺨","Yot"],["10EA9","𐺩","Et"]
  ];
  var HISTORIC_LETTERS = [
    ["10EB0","𐺰","Lam with dot above"],
    ["10EB1","𐺱","Yot with circumflex above"]
  ];
  var COMBINING = [
    ["10EAB","◌𐺫","Combining Hamza mark","Glottal stop"],
    ["10EAC","◌𐺬","Combining Madda mark","Long /a/ at the beginning of some words"]
  ];
  var PUNCTUATION = ["10EAD","𐺭","Yezidi hyphenation mark"];

  var HISTORY = [
    {
      date:"ca. 3400–3000 v. Chr.",
      title:"Uruk und die frühe Keilschrift",
      region:"Südmesopotamien",
      status:"Archäologisch / schriftgeschichtlich dokumentiert",
      text:"Aus Uruk stammen sehr frühe Tontafeln mit Verwaltungs- und Warenzeichen. Die frühe Keilschrift entwickelte sich über längere Zeit von bildhaften Zeichen zu einem System aus Wort- und Lautwerten. Das ist ein wichtiger Teil der Geschichte des Schreibens in der Region, aber kein Beleg für ein sumerisch-kurdisches oder Êzîdî-Alphabet.",
      signs:"𒀀 𒀭 𒆠 𒈗"
    },
    {
      date:"3. Jahrtausend v. Chr. und danach",
      title:"Sumerisch, Akkadisch und weitere Keilschrifttraditionen",
      region:"Mesopotamien",
      status:"Sprach- und Schriftgeschichte",
      text:"Sumerisch und Akkadisch wurden mit Keilschrift geschrieben. Akkadisch ist eine semitische Sprache; Sumerisch ist sprachlich nicht als Vorläufer des Kurdischen belegt. Keilschrift wurde später auch für weitere Sprachen angepasst, darunter Elamisch und Hurritisch.",
      signs:"𒂍 𒌓 𒌷"
    },
    {
      date:"3.–1. Jahrtausend v. Chr.",
      title:"Elam, Assyrien und Babylonien",
      region:"Südwestiran und Nordmesopotamien",
      status:"Historische Nachbarkulturen",
      text:"Elamische, assyrische und babylonische Gemeinwesen prägten Handel, Herrschaft, Religion und Schriftgebrauch in der Region. Kontakte und kulturelle Einflüsse sind nicht mit einer direkten ethnischen Abstammung moderner Gemeinschaften gleichzusetzen.",
      signs:"𒀭 𒆠 𒂍"
    },
    {
      date:"1. Jahrtausend v. Chr.",
      title:"Meder und medische Sprache",
      region:"Zagros und Nordwestiran",
      status:"Nur fragmentarisch sprachlich überliefert",
      text:"Die Meder sind in assyrischen und späteren Quellen bezeugt. Die medische Sprache wird anhand von Namen und wenigen überlieferten Wörtern dem nordwestiranischen Zweig zugeordnet. Ein eigenständiges medizinisches Alphabet und ein umfangreiches zeitgenössisches Textkorpus sind nicht erhalten. Eine komplette medische Buchstaben- oder Wortliste wäre daher nicht seriös.",
      signs:""
    },
    {
      date:"2. bis 1. Jahrtausend v. Chr.",
      title:"Phönizische und aramäische Schriftfamilien",
      region:"Levante und Naher Osten",
      status:"Schriftgeschichtlich dokumentiert",
      text:"Phönizische und aramäische Schriften sind alphabetische bzw. konsonantische Schrifttraditionen mit eigener Entwicklung. Aramäische Schriftformen wurden in verschiedenen Reichen und Sprachen verwendet. Sie sind nicht identisch mit der Êzîdî-Schrift.",
      signs:"𐤀 𐤁 𐤂 · 𐡀 𐡁 𐡂"
    },
    {
      date:"ab ca. 525 v. Chr.",
      title:"Altpersische Keilschrift",
      region:"Achämenidisches Reich",
      status:"Inschriften und Zeicheninventar dokumentiert",
      text:"Altpersische Keilschrift wurde unter den Achämeniden für königliche Inschriften verwendet. Sie besitzt ein eigenes, klar abgrenzbares Zeicheninventar und ist weder mit dem sumerischen noch mit dem Yezidi-Schriftblock gleichzusetzen.",
      signs:"𐎠 𐎡 𐎢 𐎣"
    },
    {
      date:"Spätantike und Mittelalter",
      title:"Mitteliranische und religiöse Schriften",
      region:"Iran, Mesopotamien und angrenzende Regionen",
      status:"Mehrere historische Schrifttraditionen",
      text:"Mittelpersisch/Pahlavi, Parthisch, Sogdisch und Syrisch wurden in unterschiedlichen religiösen, administrativen und literarischen Kontexten verwendet. Eine Schrift kann von mehreren Gemeinschaften und Sprachen genutzt werden; sie beweist für sich allein keine ethnische Abstammung.",
      signs:"𐭠 𐡀 ܐ"
    },
    {
      date:"11.–12. Jahrhundert n. Chr.",
      title:"Şêx Adî und Lalish",
      region:"Lalish / Nordmesopotamien",
      status:"Historisch und religionswissenschaftlich dokumentiert",
      text:"Şêx Adî ibn Musafir lebte im 11. und 12. Jahrhundert und starb 1162. Lalish entwickelte sich zum zentralen Heiligtum und Pilgerort der Êzîdî. Die Entstehung der Êzîdî-Religion wird in der Forschung als komplexer historischer Entwicklungsprozess beschrieben; vereinfachende Ein-Linien-Ursprungserzählungen greifen zu kurz.",
      signs:"🦚 ☀️"
    },
    {
      date:"14.–16. Jahrhundert",
      title:"Êzîdî-Gemeinschaften und kurdische Fürstentümer",
      region:"Jazira, Soran und angrenzende Gebiete",
      status:"Historische Quellen berichten von Êzîdî-Stämmen und Herrschaftsgruppen",
      text:"Historische Quellen nennen wichtige kurdische Stämme und politische Gruppen, die zeitweise Êzîdî waren oder unter Êzîdî-Herrschaft standen. Daraus folgt nicht, dass alle Kurden Êzîdî waren. Ethnische Selbstbezeichnung, Sprache, Religion und politische Zugehörigkeit müssen jeweils getrennt betrachtet werden.",
      signs:""
    },
    {
      date:"1830er–1890er Jahre",
      title:"Verfolgung, militärische Feldzüge und Zwangskonversionen",
      region:"Şêxan, Lalish, Şengal und weitere Regionen",
      status:"Historisch dokumentierte Kampagnen; Einzelereignisse separat belegen",
      text:"Fachliteratur und historische Chroniken dokumentieren Angriffe auf Êzîdî-Gemeinschaften durch regionale Machthaber und osmanische Stellen, darunter Feldzüge im 19. Jahrhundert. Die Motive waren je nach Ereignis religiös, politisch, territorial und fiskalisch verflochten. Zwangskonversionen und Vertreibungen sind Teil der historischen Erfahrung.",
      signs:""
    },
    {
      date:"2014",
      title:"Genozid an den Êzîdî in Şengal",
      region:"Şengal / Nordirak",
      status:"Von Forschung und Institutionen als Genozid dokumentiert",
      text:"Der Angriff des sogenannten Islamischen Staates im August 2014 markiert den Beginn des Genozids an der Êzîdî-Gemeinschaft in der Şengal-Region. Die Bezeichnung „Ferman 74“ wird in Forschung und Erinnerungsarbeit verwendet. Die App verweist auf institutionelle Dokumentation und Aussagen von Überlebenden.",
      signs:""
    },
    {
      date:"2013 bis heute",
      title:"Wiederbelebung und digitale Kodierung der Êzîdî-Schrift",
      region:"Georgien und internationale Êzîdî-Gemeinschaften",
      status:"Unicode-Standard und Community-Arbeit",
      text:"Eine Wiederbelebung der Êzîdî-Schrift wird mit Community-Bemühungen in Georgien verbunden. Der Yezidi-Schriftblock wurde in Unicode 13.0 kodiert; die Unicode-18.0-Tafel führt reguläre Buchstaben, historische Zeichen, kombinierende Zeichen und Interpunktion getrennt.",
      signs:"𐺀 𐺁 𐺂 𐺃"
    }
  ];

  var SOURCES = [
    {
      id:"unicode",name:"Unicode Consortium – Yezidi Character Chart, Unicode 18.0",
      type:"Primärquelle für Zeichen und Codepoints",
      url:"https://www.unicode.org/Public/18.0.0/charts/PDF/U10E80.pdf",
      note:"Zeichenblock U+10E80–U+10EBF; reguläre Buchstaben, kombinierende Zeichen, Interpunktion und historische Buchstaben getrennt."
    },
    {
      id:"unicode-chapter",name:"Unicode Standard – Chapter 9",
      type:"Normative Schriftbeschreibung",
      url:"https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-9/",
      note:"Hintergrund zu Verwendung, Diakritika und Schriftverhalten."
    },
    {
      id:"iranica",name:"Encyclopaedia Iranica – Yazidis I. General",
      type:"Fachlexikon / historische Einordnung",
      url:"https://www.iranicaonline.org/articles/yazidis/yazidis-i-general-1/",
      note:"Religionsentwicklung, Sprache, historische Gemeinschaften und Verfolgungsgeschichte."
    },
    {
      id:"nicolaus",name:"Nicolaus & Rodziewicz (2023) – Seventy-Two and The One Nation",
      type:"Wissenschaftlicher Aufsatz",
      url:"https://doi.org/10.1163/1573384X-02704016",
      note:"Symbolik der 72, Qewl-Überlieferungen und verschiedene Erzählvarianten."
    },
    {
      id:"niod",name:"NIOD – Ten years of ongoing genocide against the Yazidis",
      type:"Forschungsinstitut / Erinnerungsgeschichte",
      url:"https://www.niod.nl/en/longreads/ten-years-of-ongoing-genocide-against-the-yazidis/",
      note:"72 Ferman als kollektive Erinnerung; die Zahl wird als weitgehend symbolisch beschrieben."
    },
    {
      id:"potsdam",name:"Universität Potsdam – Ferman 74",
      type:"Universitäres Forschungsprojekt",
      url:"https://www.uni-potsdam.de/de/js-rw/religionswissenschaft/forschungsprojekte/ferman-74-der-genozid-an-den-jesiden-2014/15",
      note:"Dokumentation des Genozids 2014/15 und Interviews mit Überlebenden."
    },
    {
      id:"ezdiki",name:"EZDIKI.COM – The flags of the Ezidis",
      type:"Sekundäre kulturelle Dokumentation",
      url:"https://ezdiki.com/en/volk-kultur/symbolik/flaggen-der-eziden/",
      note:"Mehrere Flaggenvarianten und die offene Frage einer universellen formellen Annahme."
    }
  ];
  SOURCES.push(
    {id:"oxford",name:"Oxford Research Encyclopedia of Religion – The Yazidis",type:"Fachwissenschaftliche Enzyklopädie",url:"https://oxfordre.com/religion/view/10.1093/acrefore/9780199340378.001.0001/acrefore-9780199340378-e-254",note:"Religionsgeschichte, Selbstbezeichnung, soziale Organisation, heilige Wesen, orale Tradition und Gegenwart."},
    {id:"mişur",name:"Pirbari, Mossaki & Yezdin – Mişûr of Pîr Sînî Bahrî / Pîr Sînî Dârânî",type:"Wissenschaftliche Handschriftenstudie",url:"https://doi.org/10.1080/00210862.2019.1669118",note:"Mehrere Mişûr-Versionen und eine Fassung, die auf 1207/1208 datiert wird."},
    {id:"kreyenbroek",name:"Kreyenbroek & Rashow – God and Sheikh Adi are Perfect",type:"Fachpublikation zur religiösen Dichtung und mündlichen Überlieferung",url:"https://www.geschkult.fu-berlin.de/e/iranistik/publikationen/iranica/iranica09/index.html",note:"Qewls, Beyts, Erzählungen, Aufführung und der Übergang von mündlicher zu schriftlicher Überlieferung."},
    {id:"cambridge",name:"Cambridge History of the Kurds – The Yezidis in the Soviet Union",type:"Wissenschaftliches Buchkapitel",url:"https://doi.org/10.1017/9781108623711.019",note:"Geschichte der Êzîdî im Kaukasus und in der Sowjetunion, Kulturinstitutionen und Diaspora."}
  );

  var MILET_TEXT = [
    "In religiösen Qewls erscheint die Zahl 72 in Erzählungen über die Entstehung der Völker und die Nachkommen Adams.",
    "Nicolaus und Rodziewicz (2023) beschreiben eine Version, in der 72 Nationen von Adam und Eva abstammen und die Êzîdî als eigene Nation hinzukommen; in dieser Deutung sind es 73 Nationen.",
    "Die Bezeichnungen Miletê Tawsî Melekî, Miletê Surê und Miletê Xwedê werden in dieser Überlieferung als Bezeichnungen der Êzîdî-Nation erläutert.",
    "Das ist religiöse Kosmologie und mündliche Überlieferung. Es ist kein archivalischer Beweis, dass alle Kurden oder alle Menschen historisch Êzîdî gewesen seien. Die App hält unterschiedliche Fassungen und Forschungsdeutungen getrennt fest."
  ];
  var FERMAN_TEXT = [
    "Die Erinnerung an 72 Ferman steht für zahlreiche Verfolgungskampagnen gegen Êzîdî-Gemeinschaften. NIOD beschreibt die Zahl 72 als weitgehend symbolisch – im Sinn von sehr vielen – und nicht als vollständig dokumentierte Liste genau 72 Einzelerlasse.",
    "Konkrete Feldzüge, Vertreibungen und Zwangskonversionen werden mit Ort, Zeitraum, Akteur und Quellen einzeln dokumentiert. Religiöse Motive waren nicht in jedem Fall der einzige Grund; politische, territoriale und fiskalische Faktoren spielten ebenfalls eine Rolle.",
    "„Ferman 74“ bezeichnet in der Potsdamer Forschungsdokumentation den Genozid an den Êzîdî durch den sogenannten Islamischen Staat ab 2014. Die jeweilige Zählweise wird als Erinnerungs- und Forschungsbezeichnung ausgewiesen."
  ];

var AZ_ARTICLES = [
    {letter:"A",id:"adi",title:"Adî / Şêx Adî",status:"Historische Fachliteratur",sources:["iranica","oxford","mişur"],body:[
      "Şêx Adî ibn Musafir war ein religiöser Gelehrter und Mystiker, der im frühen 12. Jahrhundert in das Tal von Lalish kam. Er stand mit dem Sufi-Orden der ʿAdawiyya in Verbindung. Lalish wurde zum zentralen Heiligtum der Êzîdî; das Grab Şêx Adîs ist bis heute ein bedeutender Pilgerort. Die Gemeinschaft, die sich später als Êzîdî entwickelte, entstand in einem längeren historischen Prozess und kann nicht auf eine einzelne Person oder ein einziges Gründungsjahr reduziert werden.",
      "Fachliteratur unterscheidet den historischen Şêx Adî, seine Nachfolger und die religiöse Bedeutung, die er in späteren Êzîdî-Überlieferungen erhielt. Die Rolle seiner Gefährten und Nachkommen prägte religiöse Ämter, Familienlinien und die Erinnerung an die frühe Gemeinschaft. Bei historischen Daten und einzelnen Lebensstationen gibt es unterschiedliche Rekonstruktionen; die App kennzeichnet solche Fragen, statt eine unsichere Lebensgeschichte als unumstrittene Tatsache auszugeben."
    ]},
    {letter:"B",id:"beyt",title:"Beyt – religiöse Dichtung",status:"Mündliche Tradition / Fachliteratur",sources:["oxford","kreyenbroek"],body:[
      "Ein Beyt gehört zu den religiösen und poetischen Textformen, die in Êzîdî-Gemeinschaften überliefert werden. Die Formen und Funktionen können je nach Region, Überlieferungslinie und Aufführungskontext variieren. Beyts sind nicht einfach mit jedem weltlichen kurdischen Gedicht gleichzusetzen. In der religiösen Praxis werden sie im Zusammenhang mit Erzählungen, Festen und gemeinschaftlichen Anlässen verstanden.",
      "Qewls und Beyts können für Außenstehende formal ähnlich wirken, werden in der Tradition aber als unterschiedliche Gattungen bezeichnet. Ein Text lässt sich oft erst mit seinem mündlichen Kontext, seiner Melodie, seinem Überlieferungsort und seiner begleitenden Erzählung richtig verstehen. HalDo soll deshalb zu jedem Eintrag Herkunft, Version, Sprache, Übersetzung und Rechte erfassen. Vollständige geschützte Sammlungen werden nicht ohne Genehmigung kopiert."
    ]},
    {letter:"C",id:"carshema-sor",title:"Çarşema Sor – Roter Mittwoch",status:"Religiöser Brauch / regional gelebte Tradition",sources:["iranica","oxford"],body:[
      "Çarşema Sor wird als Êzîdî-Neujahrsfest im Frühling begangen. Der Name bedeutet Roter Mittwoch. In vielen Gemeinschaften gehören das Färben und Schmücken von Eiern, Besuche bei Verwandten und Gräbern, gemeinsames Essen, Musik und Begegnungen dazu. Die Eier und die Frühlingszeit werden in Erklärungen häufig mit Leben, Erneuerung und dem Neubeginn der Natur verbunden.",
      "Die konkrete Feierpraxis unterscheidet sich regional und innerhalb der Diaspora. Kalenderberechnung, lokale Tradition, religiöse Autoritäten und Familiengewohnheiten können beeinflussen, wann und wie gefeiert wird. Çarşema Sor sollte nicht pauschal mit dem kurdischen Newroz gleichgesetzt werden: Beide liegen in der Frühlingszeit, haben aber eigene Traditionen und Bedeutungen."
    ]},
    {letter:"D",id:"diaspora",title:"Diaspora – Gemeinschaften weltweit",status:"Historische und soziologische Forschung",sources:["iranica","oxford"],body:[
      "Êzîdî-Gemeinschaften leben heute im Irak, in Syrien, in der Türkei, im Kaukasus und in vielen Ländern der Diaspora. Migration entstand durch unterschiedliche Ursachen: politische Umbrüche, Unsicherheit, Diskriminierung, wirtschaftliche Bedingungen und wiederholte Verfolgung. Im 20. Jahrhundert wanderten viele Êzîdî aus der Türkei nach Deutschland aus; weitere Gemeinschaften kamen aus dem Irak und anderen Regionen.",
      "Diaspora bedeutet nicht, dass die Verbindung zu Lalish, Şengal, Şêxan, Familienlinien oder religiösen Traditionen verschwindet. Gleichzeitig entstehen neue Formen von Vereinen, Sprachunterricht, Erinnerungsarbeit, Kulturveranstaltungen und religiöser Wissensweitergabe. Selbstverständnis und Identität sind nicht überall gleich: Viele Êzîdî verstehen sich zugleich als Êzîdî und kurdisch; andere betonen Êzîdîtî als eigene ethnische Identität. Die App dokumentiert diese Perspektiven respektvoll, ohne eine Gemeinschaftssicht für alle festzuschreiben."
    ]},
    {letter:"E",id:"ezidi",title:"Êzîdî / Êzdî – Name und Selbstbezeichnung",status:"Fachliteratur / Selbstverständnis",sources:["iranica","oxford"],body:[
      "Êzîdî oder Êzdî sind Formen der Selbstbezeichnung, die in verschiedenen Gemeinschaften und Schreibweisen vorkommen. In wissenschaftlichen Veröffentlichungen finden sich außerdem die Schreibungen Yazidi und Yezidi. Diese Bezeichnungen können je nach Sprache, Region und historischem Kontext unterschiedliche Nuancen tragen. Die App verwendet im Deutschen bevorzugt Êzîdî und nennt andere Schreibweisen, damit Quellen auffindbar bleiben.",
      "Die Etymologie des Namens ist wissenschaftlich diskutiert. Ältere und neuere Forschung hat verschiedene Ableitungen vorgeschlagen; eine populäre Volksetymologie ist nicht automatisch ein sprachwissenschaftlicher Beweis. Name, Religion, Sprache und ethnische Selbstzuordnung sind miteinander verbunden, aber nicht identisch. Darum muss jede Erklärung deutlich machen, ob sie eine Selbstbezeichnung, eine historische Fremdbezeichnung oder eine wissenschaftliche Hypothese beschreibt."
    ]},
    {letter:"F",id:"ferman",title:"Ferman – Verfolgung und kollektive Erinnerung",status:"Erinnerungstradition und historische Forschung",sources:["niod","potsdam","iranica","oxford"],body:[
      "Ferman bedeutet in diesem historischen Zusammenhang einen Befehl oder Erlass und ist in der Êzîdî-Erinnerung zu einem Wort für Verfolgungswellen, Vertreibung, Gewalt und Zwangskonversion geworden. Die Zahl 72 wird vielfach als symbolische Zahl für zahlreiche Verfolgungen verwendet. Eine vollständige, archivalisch gesicherte Liste von exakt 72 einzelnen Ferman ist damit nicht automatisch belegt.",
      "Historische Kampagnen müssen jeweils einzeln dokumentiert werden: Datum, Ort, politische Akteure, religiöse Begründungen, wirtschaftliche Interessen, Folgen und Quellen. Für das 19. Jahrhundert untersucht die Forschung unter anderem den Feldzug von Mîr Mihemed Paşa aus Rawanduz 1832 und die Gewalt unter Bedir Khan Beg sowie die Maßnahmen von ʿUmar Wehbi Pascha 1892. Der Genozid durch den sogenannten Islamischen Staat ab 2014 wird in Teilen der Forschung und Erinnerungsarbeit als Ferman 74 bezeichnet. Diese Zählweise ist zu erklären und darf nicht als identische, überall verbindliche Liste ausgegeben werden."
    ]},
    {letter:"G",id:"glaubenspraxis",title:"Glaubenspraxis – Reinheit, Alltag und Regeln",status:"Fachliteratur; Praxis regional verschieden",sources:["iranica","oxford"],body:[
      "Die Êzîdî-Religion wird in der Forschung häufig als stark praxisorientiert beschrieben. Religiöse Zugehörigkeit zeigt sich nicht nur in Bekenntnissen oder schriftlichen Lehrsätzen, sondern in gelebten Regeln, Festen, Reinheitsvorstellungen, Gebeten, familiären Pflichten und der Beziehung zu religiösen Personen und Orten. Diese Praxis ist historisch gewachsen und nicht in jeder Gemeinschaft identisch.",
      "Fachquellen berichten über Reinheitsvorstellungen, Speise- und Verhaltensregeln sowie Tabus. Manche Regeln werden in einer Region oder Familie stärker beachtet als in einer anderen; manche haben sich im Laufe der Zeit verändert. HalDo darf deshalb keine lange Liste regionaler Tabus als universell geltende Vorschrift für alle Êzîdî darstellen. Bei jedem Brauch müssen Quelle, Region, Zeitraum und heutige Praxis ausgewiesen werden."
    ]},
    {letter:"H",id:"haft-sirr",title:"Haft Sirr – die Sieben heiligen Wesen",status:"Religiöse Überlieferung und Forschung",sources:["iranica","oxford"],body:[
      "Haft Sirr wird mit den Sieben Mysterien oder Sieben heiligen Wesen verbunden. In vielen Erklärungen werden diese Wesen als Engel bezeichnet; ihre Namen und Zuordnungen erscheinen in unterschiedlichen Überlieferungsvarianten. Melek Tawûs nimmt eine herausragende Stellung ein. In wissenschaftlichen Darstellungen werden neben ihm unter anderem Şêx Adî, Şêx Hasan und die vier Mysterien Şemsadîn, Fexradîn, Sajadîn und Nasirdîn genannt.",
      "Es existiert keine einzige Namensliste, die alle regionalen und religiösen Traditionen vollständig abdeckt. Manche Überlieferungen verbinden einzelne heilige Wesen mit menschlichen Erscheinungen oder religiösen Familienlinien; andere verwenden abweichende Namen und Zuordnungen. Die ältere HalDo-App enthielt eine verkürzte Liste, die nicht als abschließende kanonische Liste weitergeführt werden soll. HalDo zeigt Varianten mit Herkunft und Quellenstatus."
    ]},
    {letter:"I",id:"identitaet",title:"Identität – Religion, Sprache und Zugehörigkeit",status:"Historische und sozialwissenschaftliche Einordnung",sources:["iranica","oxford"],body:[
      "Êzîdî-Sein ist zunächst religiöse Zugehörigkeit zu einer eigenständigen Religionsgemeinschaft. Sprache, Herkunft, Familiengeschichte und ethnische Selbstbeschreibung können damit eng verbunden sein, sind aber nicht überall gleich. Viele Êzîdî sprechen Kurmancî und verstehen sich als kurdisch und Êzîdî. In Teilen des Kaukasus und in anderen Diasporakontexten wird Êzîdîtî zugleich als eigenständige ethnische Identität betont.",
      "Diese Unterschiede sind Teil moderner Geschichte und politischer Erfahrungen. Staatliche Einordnungen, Verfolgung, Flucht und Diaspora haben beeinflusst, wie Menschen ihre Zugehörigkeit beschreiben. HalDo soll Menschen nicht ungefragt einer Identität zuordnen und historische Stammes- oder Religionszugehörigkeit nicht mit einer heutigen politischen Position verwechseln."
    ]},
    {letter:"J",id:"jin-jiyan",title:"Jin û jiyan – Frauen, Familie und Wissensweitergabe",status:"Mündliche Tradition / Forschungsbedarf sichtbar",sources:["kreyenbroek","oxford","ezdiki"],body:[
      "Êzîdî-Wissen wird in Familien, durch religiöse Personen, bei Festen, Erzählabenden, Besuchen und gemeinschaftlichen Anlässen weitergegeben. Frauen und Männer können dabei unterschiedliche Rollen übernehmen; die konkreten Aufgaben variieren nach Region, Familie und religiösem Kontext. In der mündlichen Tradition spielen Erzählungen, Erinnerungen, Alltagswissen und religiöse Texte eine wichtige Rolle.",
      "Fachliteratur zur mündlichen Überlieferung weist darauf hin, dass Qewls von ausgebildeten Rezitierenden vorgetragen werden, während erzählende Erklärungen und Geschichten auch von Frauen weitergegeben werden können. Eine vollständige Beschreibung weiblicher Rollen darf daraus nicht abgeleitet werden. HalDo soll Stimmen von Êzîdî-Frauen, regionale Interviews und zeitgenössische Selbstbeschreibungen ergänzen, sobald autorisierte Quellen vorliegen."
    ]},
    {letter:"K",id:"kurmanci",title:"Kurmancî – Sprache vieler Êzîdî-Gemeinschaften",status:"Sprachwissenschaft / gelebte Mehrsprachigkeit",sources:["iranica","oxford","unicode"],body:[
      "Kurmancî, auch Nordkurdisch genannt, ist die wichtigste Sprache vieler Êzîdî-Gemeinschaften und die Sprache eines großen Teils der religiösen mündlichen Überlieferung. Die Sprache verfügt über regionale Varianten und kann mit unterschiedlichen Schriftsystemen geschrieben werden. Êzîdî-Terminologie, religiöse Formeln und lokale Aussprache können je nach Region variieren.",
      "Nicht alle Êzîdî sprechen dieselbe Sprache: Für einzelne Gemeinschaften, etwa in Başîqa und Bahzanê, ist auch Arabisch als Alltagssprache dokumentiert. In Diaspora-Familien werden häufig Deutsch, Russisch, Armenisch und weitere Sprachen genutzt. HalDo trennt deshalb Kurmancî, Soranî, Badînî und andere Profile, statt eine einzige Sprache als universell für alle Êzîdî auszugeben."
    ]},
    {letter:"L",id:"lalish",title:"Lalish / Lalîş – heiliges Tal und Pilgerort",status:"Historische und religionswissenschaftliche Quelle",sources:["iranica","oxford"],body:[
      "Lalish ist das zentrale Heiligtum der Êzîdî im Norden des Irak. Das Tal ist eng mit Şêx Adî verbunden und umfasst Schreine, heilige Quellen und Orte, die in der religiösen Weltdeutung eine besondere Bedeutung besitzen. Die Quellen Zamzam und Kaniya Spi werden in der Fachliteratur als heilige Quellen beschrieben. Lalish ist zugleich ein Ort des Gebets, der Erinnerung, des Lernens und der Begegnung.",
      "Viele Êzîdî bemühen sich, mindestens einmal im Leben nach Lalish zu pilgern, sofern die persönlichen und politischen Umstände es ermöglichen. Die jährliche Versammlung im Herbst ist ein wichtiger Anlass für gemeinschaftliche Begegnungen. Pilgerregeln, Rituale und Besuchsformen müssen aus autorisierten und aktuellen Gemeinschaftsquellen ergänzt werden; eine App soll heilige Räume nicht als touristische Kulisse behandeln."
    ]},
    {letter:"M",id:"misur",title:"Mişûr – Handschriften und religiöse Linien",status:"Wissenschaftliche Manuskriptforschung",sources:["mişur","oxford"],body:[
      "Ein Mişûr ist ein historisches Schriftstück, das unter anderem mit religiösen Linien, Pîr-Familien und den Murîd-Gemeinschaften verbunden sein kann. Mişûrs gehören zu den seltenen schriftlichen Quellen zur Geschichte und religiösen Organisation der Êzîdî. Sie sind besonders wichtig, weil ein großer Teil religiösen Wissens über lange Zeit mündlich weitergegeben wurde.",
      "Ein in der Forschung untersuchtes Mişûr von Pîr Sînî Behrî / Pîr Sînî Daranî liegt in mehreren Versionen vor; eine Fassung wird auf 1207/1208 datiert. Das Dokument wird nicht als vollständiges heiliges Buch verstanden, sondern als eine historische Quelle mit Angaben zu Linien, Zugehörigkeiten und Personen. Jede Handschrift benötigt eine genaue Provenienz, Datierung, Edition und fachwissenschaftliche Beschreibung."
    ]},
    {letter:"N",id:"neujahr",title:"Neujahr – Kalender und Frühlingsbeginn",status:"Religiöse Festpraxis; regional verschieden",sources:["iranica","oxford"],body:[
      "Das Êzîdî-Neujahr wird im Frühling gefeiert und ist eng mit Çarşema Sor verbunden. In vielen Beschreibungen fällt es in den April; konkrete Kalenderdaten können je nach Gemeinschaft und Berechnung variieren. Der Festtag bringt Familien und Gemeinschaften zusammen und wird mit dem Neubeginn der Natur, festlichen Speisen, Eiern, Musik und Besuchen verbunden.",
      "HalDo unterscheidet das Êzîdî-Neujahr von Nowruz und anderen Frühlingsfesten. Gemeinsame Jahreszeiten oder ähnliche Symbole bedeuten nicht, dass die Feste dieselbe Geschichte oder dieselben Rituale haben. Für genaue Daten soll HalDo den Kalender des jeweiligen Jahres und die regionale Gemeinschaftsangabe nennen, anstatt ein fixes Datum für alle zu behaupten."
    ]},
    {letter:"O",id:"oralitaet",title:"Orale Überlieferung – Wissen durch Stimme und Aufführung",status:"Fachliteratur zur Oralität",sources:["kreyenbroek","oxford","mişur"],body:[
      "Ein großer Teil der Êzîdî-Religionsüberlieferung wurde über viele Generationen mündlich bewahrt. Qewls, Beyts, Gebete, Erzählungen und Auslegungen werden in bestimmten Aufführungssituationen weitergegeben. Stimme, Melodie, Gedächtnis, Lehrer-Schüler-Beziehungen und der konkrete Anlass sind nicht bloß Verpackung des Textes, sondern Teil der Überlieferung.",
      "Die Verschriftlichung religiöser Texte nahm insbesondere seit dem späten 20. Jahrhundert zu und wurde innerhalb der Gemeinschaft unterschiedlich bewertet. Schriftliche Publikationen können Wissen zugänglich machen, ersetzen aber nicht automatisch die Aufführung und Interpretation durch Wissende. HalDo unterscheidet deshalb Transkription, Übersetzung, wissenschaftliche Edition, mündliche Variante und autorisierte Erklärung."
    ]},
    {letter:"P",id:"pir",title:"Pîr – religiöse Linie und Begleitung",status:"Religiöse Sozialstruktur / Fachliteratur",sources:["iranica","oxford"],body:[
      "Pîr ist eine religiöse Stellung innerhalb der traditionellen Êzîdî-Gesellschaft. Pîr-Familien besitzen bestimmte überlieferte Linien und Aufgaben. In den klassischen Beschreibungen hat ein Murîd sowohl eine Şêx- als auch eine Pîr-Beziehung. Diese Beziehungen begleiten Übergänge im Leben und verbinden persönliche Familiengeschichte mit religiöser Gemeinschaft.",
      "Die Aufgaben und Verbindungen sind historisch und regional geprägt. HalDo soll nicht so tun, als könne eine Website religiöse Ämter verleihen oder Zugehörigkeit feststellen. Informationen zu einzelnen Pîr-Linien gehören nur mit autorisierten Quellen, Einverständnis und sorgfältiger historischer Einordnung in ein öffentliches Verzeichnis."
    ]},
    {letter:"Q",id:"qewl",title:"Qewl – religiöse Hymne und Wissensform",status:"Fachliteratur und mündliche Überlieferung",sources:["kreyenbroek","oxford","ezdiki"],body:[
      "Ein Qewl ist eine religiöse Hymne in der Êzîdî-Tradition. Viele Qewls sind in Kurmancî überliefert, enthalten dichte symbolische Sprache und beziehen sich auf Ereignisse, Personen und Vorstellungen, deren Sinn nicht immer aus den Versen allein ersichtlich ist. Für das Verständnis sind Erzählungen, Kommentare und die Kenntnis der jeweiligen Überlieferung wichtig.",
      "Die Qewls wurden traditionell von spezialisierten Rezitierenden gelernt und vorgetragen. Zu vielen Hymnen gehört eine Çîrok, eine erklärende Erzählung; in einem Mishabet können Verse vorgetragen, erzählt und ausgelegt werden. HalDo zeigt daher nicht nur einen isolierten Text, sondern – soweit verfügbar – auch Version, Herkunft, Übersetzung, Aufführungskontext und Kommentar. Vollständige Texte erscheinen nur mit Rechteklärung."
    ]},
    {letter:"R",id:"reinkarnation",title:"Reinkarnation – Kirâs guhertin",status:"Religionswissenschaftliche Beschreibung",sources:["iranica","oxford"],body:[
      "In der Êzîdî-Tradition sind Vorstellungen von Wiedergeburt und dem Übergang der Seele überliefert. Eine bekannte Metapher lautet Kirâs guhertin, sinngemäß das Wechseln des Hemdes oder Gewandes. Die Metapher beschreibt, dass die Seele einen anderen Zustand oder eine neue Verkörperung annimmt. Sie ist Teil einer komplexen religiösen Weltdeutung.",
      "Fachquellen weisen darauf hin, dass Vorstellungen von Wiedergeburt, Himmel und Hölle sowie andere Erklärungen nebeneinander vorkommen können. Es wäre daher zu einfach, eine einzige kurze Formel als vollständige Lehre für alle Êzîdî auszugeben. HalDo kennzeichnet, welche Aussage aus einer konkreten Qewl-Überlieferung oder aus einer wissenschaftlichen Beschreibung stammt."
    ]},
    {letter:"S",id:"sheikh",title:"Şêx – religiöse Aufgabe und Zugehörigkeit",status:"Historische Sozialstruktur / Fachliteratur",sources:["iranica","oxford"],body:[
      "Şêx bezeichnet eine religiöse Linie und Rolle innerhalb der traditionellen Gemeinschaft. Die Şêx-Gruppen werden in Fachquellen mit unterschiedlichen Abstammungs- und Traditionslinien beschrieben. Für Murîds ist die Beziehung zu einem Şêx und einem Pîr traditionell bedeutsam. Diese Bindungen betreffen religiöse Begleitung, Zeremonien und wichtige Lebensübergänge.",
      "Die heutige Praxis und die Autoritätsverhältnisse sind durch regionale Geschichte, Migration und Veränderungen innerhalb der Gemeinschaft geprägt. HalDo darf einzelne Familien oder Personen nicht ohne verifizierte, öffentliche und autorisierte Quellen als zuständige religiöse Leitung ausgeben. Die App erklärt Rollen und Geschichte, ersetzt aber keine Gemeinschaftsautorität."
    ]},
    {letter:"T",id:"tawusgerran",title:"Tawûsgerrân – die Prozession des Pfauensymbols",status:"Historisch beschriebener religiöser Brauch",sources:["iranica","oxford"],body:[
      "Tawûsgerrân wird als Prozession oder Rundgang beschrieben, bei dem religiöse Personen und Qewwals ein heiliges Pfauensymbol, den Senjaq, zu Êzîdî-Gemeinschaften brachten. Bei diesen Besuchen konnten Gebete, Predigten, religiöse Musik und die Verteilung von heiligem Wasser stattfinden. Der Brauch verband entlegene Gemeinschaften mit religiösen Zentren.",
      "Die Durchführung wurde durch politische Grenzen, Reisebeschränkungen und historische Unsicherheit beeinflusst. Regionale Praxis und die Form des Senjaq können variieren. HalDo kennzeichnet Tawûsgerrân als historisch belegten, aber nicht überall gleich fortgeführten Brauch und unterscheidet es von einem allgemeinen Fest oder einer bloßen Flaggenparade."
    ]},
    {letter:"U",id:"ueberlieferung",title:"Überlieferung, Handschriften und heilige Texte",status:"Fachliteratur / offene Textgeschichte",sources:["kreyenbroek","oxford","mişur","iranica"],body:[
      "Êzîdî-Wissen wurde durch Qewls, Beyts, Gebete, Erzählungen, religiöse Familien und mündliche Unterweisung bewahrt. Es existieren auch schriftliche Quellen, etwa Mişûrs und Sammlungen religiöser Texte. Die mündliche Überlieferung bleibt jedoch zentral für viele religiöse Inhalte und deren Interpretation.",
      "Die Titel Maṣḥefā Reş und Kitêba Cilwe werden häufig als heilige Bücher genannt; ihre Textgeschichte, die Authentizität bestimmter veröffentlichter Fassungen und die Herkunft erhaltener Abschriften sind Gegenstand wissenschaftlicher Debatten. HalDo stellt solche Werke nicht pauschal als unumstrittene, vollständige Bibel oder als einzig verbindlichen Kanon dar. Jede konkrete Ausgabe braucht Herkunfts- und Editionsangaben."
    ]},
    {letter:"V",id:"72-milet",title:"Völker und die 72 Milet",status:"Religiöse Kosmologie / wissenschaftliche Deutung",sources:["nicolaus","kreyenbroek"],body:[
      "Die Zahl 72 erscheint in Êzîdî-Qewls und religiösen Erzählungen über die Entstehung der Völker. In einer von der Forschung beschriebenen Überlieferungsfassung gehen 72 Völker von Adam aus; die Êzîdî-Nation wird als eigene Nation hinzugerechnet. In dieser Auslegung wird daher von 72 plus einer Nation gesprochen. Die Formulierungen Miletê Tawsî Melekî, Miletê Surê und Miletê Xwedê werden in bestimmten Überlieferungen mit der Êzîdî-Gemeinschaft verbunden.",
      "Diese Aussagen gehören zur religiösen Kosmologie und zur mündlichen Überlieferung. Sie sind kein archivalischer Beweis dafür, dass alle Kurden oder alle Menschen historisch Êzîdî gewesen seien. HalDo dokumentiert unterschiedliche Fassungen, die Bedeutung der Zahl und wissenschaftliche Interpretationen, ohne den religiösen Wert der Erzählung herabzusetzen."
    ]},
    {letter:"W",id:"weltbild",title:"Weltbild und Schöpfungserzählungen",status:"Religiöse Erzählungen / vergleichende Forschung",sources:["iranica","kreyenbroek"],body:[
      "Êzîdî-Schöpfungserzählungen beschreiben Gott als Ursprung des Kosmos und erzählen in verschiedenen Fassungen von einer Perle, aus der sich die Welt entfaltet, sowie von den sieben heiligen Wesen. Einzelne Erzählungen enthalten symbolische Zeiträume und Bilder, die nicht als naturwissenschaftliche Datierung gelesen werden dürfen.",
      "Die Varianten sind in Qewls und erklärenden Geschichten überliefert. Vergleichende Forschung untersucht Parallelen zu regionalen iranischen und mesopotamischen Vorstellungswelten, betont aber, dass Ähnlichkeiten keine einfache direkte Abstammung oder unveränderte Kontinuität beweisen. HalDo soll die verschiedenen Erzählungen nebeneinander dokumentieren und ihre Herkunft sichtbar machen."
    ]},
    {letter:"X",id:"xwede",title:"Xwedê – Gott",status:"Religiöse Lehre und mündliche Überlieferung",sources:["iranica","oxford"],body:[
      "Xwedê ist ein kurdischer Name für Gott und wird von Êzîdî in Gebeten und religiösen Erklärungen verwendet. In den religiösen Vorstellungen ist Gott der Schöpfer und Ursprung des Universums. Die heiligen Wesen stehen in Beziehung zu dieser göttlichen Ordnung; Melek Tawûs nimmt innerhalb dieser Überlieferung eine besondere Stellung ein.",
      "Die Art, wie Gottes Nähe, Vermittlung und die Aufgaben der heiligen Wesen beschrieben werden, kann in unterschiedlichen Texten und Erzähltraditionen variieren. HalDo unterscheidet deshalb zentrale gemeinsame Begriffe von regionalen oder bestimmten Qewls zugeordneten Aussagen. Eine Aussage wird nicht als universeller Katechismus ausgegeben, wenn es einen solchen verbindlichen Text in dieser Form nicht gibt."
    ]},
    {letter:"Y",id:"yezidi-script",title:"Yezidi-Schrift – Alphabet und Unicode",status:"Unicode-Primärquelle",sources:["unicode"],body:[
      "Die Yezidi-Schrift ist ein Alphabet, das von rechts nach links geschrieben wird. Der Unicode-Block liegt im Bereich U+10E80 bis U+10EBF. Unicode 18.0 führt 42 reguläre Buchstaben, zwei historische Buchstaben mit Diakritika, zwei kombinierende Zeichen und ein Trennzeichen getrennt auf. Die Zeichen können in digitalen Texten gesucht, kopiert und gespeichert werden.",
      "Die Schrift wurde zur Niederschrift zweier religiöser Texte verwendet, deren Entstehung möglicherweise in das 12. oder 13. Jahrhundert fällt. Die Geschichte der Schrift über die folgenden Jahrhunderte ist nicht vollständig geklärt. 2013 beschloss der Spirituelle Rat der Êzîden in Georgien eine Wiederbelebung; Fachleute passten das Zeicheninventar für die heutige Êzdîkî-/Kurmancî-Schreibung an. Die Verfügbarkeit der Zeichenform hängt auf Geräten zusätzlich von installierten Schriftarten ab."
    ]},
    {letter:"Z",id:"ziyaret",title:"Ziyaret – Besuch heiliger Orte und Pilgerfahrt",status:"Religiöser Brauch / regional verschieden",sources:["iranica","oxford"],body:[
      "Ziyaret bedeutet Besuch und wird im Êzîdî-Kontext unter anderem für Besuche heiliger Orte, Schreine und Gräber verwendet. Menschen besuchen solche Orte zum Gebet, als Dank, mit einer Bitte oder im Rahmen eines Gelübdes. Lalish ist das bedeutendste Pilgerzentrum; daneben existieren zahlreiche kleinere lokale Heiligtümer und Gedenkorte.",
      "Rituale und Umgangsformen sind ortsgebunden und können unterschiedlich sein. HalDo soll Besuchsregeln nur aus autorisierten Gemeinschaftsquellen übernehmen und heilige Orte respektvoll behandeln. Ein digitaler Text kann Hintergrundwissen vermitteln, ersetzt aber keine religiöse Anleitung durch zuständige Personen vor Ort."
    ]}
  ];

  function normalizeKnowledgeText(value) {
    return String(value || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  function findKnowledgeAnswer(question) {
    var normalizedQuestion = normalizeKnowledgeText(question);
    if (!normalizedQuestion) return null;
    var stopWords = new Set(["was","wie","wer","wo","wann","warum","bedeutet","ist","sind","bitte","mir","mich","du","sie","der","die","das","und","ueber","uber","erzaehl","erklare","erklaere","mehr","zum","zur","von","im","in"]);
    var tokens = normalizedQuestion.split(/\s+/).filter(function (token) {
      return token.length > 2 && !stopWords.has(token);
    });
    if (!tokens.length) tokens = normalizedQuestion.split(/\s+/).filter(function (token) { return token.length > 2; });
    var scored = AZ_ARTICLES.map(function (article) {
      var articleText = normalizeKnowledgeText(article.title + " " + article.id + " " + article.body.join(" "));
      var score = tokens.reduce(function (sum, token) {
        if (normalizeKnowledgeText(article.title).split(" ").indexOf(token) >= 0) return sum + 5;
        return sum + (articleText.indexOf(token) >= 0 ? 1 : 0);
      }, 0);
      return {article:article,score:score};
    }).filter(function (item) { return item.score > 0; }).sort(function (a,b) {
      return b.score-a.score || a.article.title.localeCompare(b.article.title);
    }).slice(0,3);
    if (!scored.length) return null;
    return scored.map(function (item) {
      var refs = SOURCES.filter(function (source) { return (item.article.sources || []).indexOf(source.id) >= 0; });
      return item.article.title + "\n" + item.article.body.join("\n\n") + "\nQuellen: " + refs.map(function (source) { return source.name; }).join("; ");
    }).join("\\n\\n---\\n\\n");
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch];
    });
  }
  function notify(message, type) {
    try {
      if (H.Toast && typeof H.Toast.show === "function") H.Toast.show(message, 3000, type || "info");
    } catch (error) {
      console.info("[HalDo Êzîdî]", message);
    }
  }
  function codepoint(hex) { return "U+" + hex; }
  function open() {
    if (!H.Win || typeof H.Win.open !== "function") {
      notify("Die gemeinsame HalDo-Fensterverwaltung ist noch nicht verfügbar.", "error");
      return false;
    }
    var id = "haldo-ezidi-pro-max-" + Date.now().toString(36);
    H.Win.open("🦚 HalDo Êzîdî Pro Max Professional",
      '<div id="' + id + '" class="hepm-mount" style="height:100%;min-height:0;overflow:auto"></div>',
      { w: 1180, h: 800 }
    );
    window.setTimeout(function () {
      var mount = document.getElementById(id);
      if (mount && mount.isConnected) {
        render(mount);
        if (H.AppVoice && typeof H.AppVoice.attach === "function") H.AppVoice.attach("ezidi");
      }
    }, 75);
    return true;
  }

    var ARTICLE_CATEGORIES = {
      adi:["faith","history","regions"], beyt:["faith","books","language"], "carshema-sor":["faith","festivals"],
      diaspora:["history","regions","language"], ezidi:["faith","history","language"], ferman:["history","regions"],
      glaubenspraxis:["faith"], "haft-sirr":["faith","books"], identitaet:["faith","history","language"],
      "jin-jiyan":["faith","history","language"], kurmanci:["language"], lalish:["faith","history","regions","festivals"],
      misur:["books","history"], neujahr:["festivals","faith"], oralitaet:["language","books","faith"],
      pir:["faith","history"], qewl:["books","language","faith"], reinkarnation:["faith"],
      sheikh:["faith","history"], tawusgerran:["faith","festivals","regions"], ueberlieferung:["books","language","faith"],
      "72-milet":["faith","history"], weltbild:["faith","history"], xwede:["faith"], "yezidi-script":["language","books"],
      ziyaret:["regions","faith","festivals"]
    };
    AZ_ARTICLES.forEach(function (article) {
      article.categories = ARTICLE_CATEGORIES[article.id] || [];
    });

  function render(mount) {
    var state = { tab:"overview", query:"", letterFilter:"", articleId:null, azSearch:"", domainSearch:"", question:"", response:"" };
    mount.innerHTML = [
      '<style>',
      '.hepm{--hepm-red:#a92335;--hepm-gold:#e4b943;--hepm-ink:#0b1730;--hepm-teal:#2d9c8c;color:var(--text,#edf5ff);font:13px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100%;padding:12px;box-sizing:border-box;background:radial-gradient(ellipse at 85% 0,rgba(226,185,67,.12),transparent 36%),linear-gradient(145deg,rgba(8,17,37,.97),rgba(17,26,51,.94))}',
      '.hepm *{box-sizing:border-box}.hepm-shell{display:grid;grid-template-columns:minmax(160px,205px) minmax(0,1fr) minmax(190px,245px);grid-template-areas:"nav main context";gap:10px;min-height:640px}',
      '.hepm-nav,.hepm-context{min-width:0;min-height:0;padding:10px;border:1px solid rgba(226,185,67,.2);border-radius:14px;background:rgba(4,13,31,.7);overflow:auto}',
      '.hepm-nav{grid-area:nav;display:flex;flex-direction:column;gap:8px}.hepm-main{grid-area:main;min-width:0;min-height:0;overflow:auto}.hepm-context{grid-area:context}',
      '.hepm-brand{display:flex;align-items:center;gap:9px;padding-bottom:10px;border-bottom:1px solid rgba(226,185,67,.2)}.hepm-brand img{width:58px;height:58px;object-fit:cover;border-radius:13px}.hepm-brand b{font-size:13px;line-height:1.3}.hepm-brand small{display:block;font-size:10px;opacity:.7;margin-top:3px}',
      '.hepm-nav button,.hepm button{font:inherit}.hepm-nav button{width:100%;min-height:38px;text-align:left;padding:8px 9px;border:1px solid rgba(226,185,67,.16);border-radius:9px;background:rgba(255,255,255,.035);color:inherit;cursor:pointer}.hepm-nav button[aria-pressed=true]{border-color:#e4b943;background:rgba(226,185,67,.13);color:#ffe8a6}',
      '.hepm-hero{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(150px,.7fr);gap:12px;align-items:center;padding:17px;border-radius:15px;border:1px solid rgba(226,185,67,.22);background:linear-gradient(120deg,rgba(169,35,53,.2),rgba(226,185,67,.08),rgba(25,124,111,.12));margin-bottom:10px}',
      '.hepm-hero h2{margin:0 0 5px;font-size:21px}.hepm-hero p{margin:0;line-height:1.55;opacity:.77;font-size:12px}.hepm-hero img{width:100%;max-width:230px;max-height:140px;object-fit:contain;justify-self:end}',
      '.hepm-panel{padding:12px;margin:10px 0;border:1px solid rgba(226,185,67,.17);border-radius:12px;background:rgba(255,255,255,.035);min-width:0}.hepm-panel h3{margin:0 0 7px;font-size:14px}.hepm-muted{font-size:10px;opacity:.7;line-height:1.55}.hepm-tag{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:20px;border:1px solid rgba(226,185,67,.27);font-size:10px;margin:2px}',
      '.hepm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:9px}.hepm-card{display:flex;flex-direction:column;gap:6px;min-width:0;padding:10px;border:1px solid rgba(226,185,67,.16);border-radius:11px;background:rgba(0,0,0,.13)}.hepm-card img{width:100%;height:auto;max-height:175px;object-fit:contain;border-radius:8px;background:rgba(0,0,0,.12)}',
      '.hepm-button{min-height:36px;border:1px solid rgba(226,185,67,.28);border-radius:8px;background:rgba(226,185,67,.08);color:inherit;padding:7px 10px;cursor:pointer}.hepm-button:focus-visible,.hepm-nav button:focus-visible,.hepm input:focus-visible{outline:2px solid #f3d16d;outline-offset:2px}',
      '.hepm-letter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}.hepm-letter{min-height:68px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:1px solid rgba(226,185,67,.2);border-radius:9px;background:rgba(0,0,0,.16);color:inherit;cursor:pointer}.hepm-letter strong{font-size:25px;font-weight:600;line-height:1.1}.hepm-letter small{font-size:9px;opacity:.65}',
      '.hepm-search{width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(226,185,67,.22);border-radius:8px;background:rgba(0,0,0,.2);color:inherit;font:inherit}',
      '.hepm-timeline{display:grid;grid-template-columns:120px minmax(0,1fr);gap:10px;padding:10px 0;border-top:1px solid rgba(226,185,67,.13)}.hepm-timeline time{font-size:10px;color:#edce82}.hepm-timeline p{margin:5px 0 0;font-size:11px;opacity:.78;line-height:1.55}',
      '.hepm-source{display:flex;flex-direction:column;gap:4px;padding:9px 0;border-top:1px solid rgba(226,185,67,.12)}.hepm a{color:#f3d98c;overflow-wrap:anywhere}.hepm-context h3{font-size:12px;margin:0 0 7px}.hepm-context .hepm-note{padding:8px 0;border-top:1px solid rgba(226,185,67,.13);font-size:10px;line-height:1.5;opacity:.76}',
      '.hepm-view[hidden]{display:none!important}.hepm-warning{border-left:3px solid #e4b943;background:rgba(226,185,67,.07);padding:10px;border-radius:7px;font-size:11px;line-height:1.55}.hepm-red{color:#ffb6bb}.hepm-gold{color:#f5dc8c}',
      '.hepm-domain-intro{padding:14px;border:1px solid rgba(226,185,67,.2);border-radius:13px;background:linear-gradient(130deg,rgba(169,35,53,.13),rgba(226,185,67,.07),rgba(25,124,111,.1));margin-bottom:10px}.hepm-domain-intro p{font-size:13px;line-height:1.75}.hepm-az-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}.hepm-az-card{display:flex;flex-direction:column;gap:6px;min-width:0;padding:11px;border:1px solid rgba(226,185,67,.17);border-radius:11px;background:rgba(0,0,0,.13)}.hepm-az-card button{align-self:flex-start}.hepm-az-letter{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:rgba(226,185,67,.14);color:#ffe8a6;font-weight:900}.hepm-alphabet{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0}.hepm-alphabet button{min-width:30px;min-height:32px;border:1px solid rgba(226,185,67,.2);border-radius:7px;background:rgba(0,0,0,.15);color:inherit}.hepm-alphabet button[aria-pressed=true]{background:rgba(226,185,67,.22);border-color:#e4b943}.hepm-alphabet button:disabled{opacity:.25;cursor:not-allowed}.hepm-article{padding:14px;border:1px solid rgba(226,185,67,.19);border-radius:13px;background:rgba(0,0,0,.13);margin:10px 0}.hepm-article p{font-size:13px;line-height:1.8}.hepm-actions{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.hepm-chat{display:flex;flex-direction:column;gap:9px}.hepm-chat textarea{min-height:100px;resize:vertical}.hepm-chat textarea,.hepm-chat input{width:100%;min-width:0;padding:10px;border:1px solid rgba(226,185,67,.22);border-radius:9px;background:rgba(0,0,0,.2);color:inherit;font:inherit}.hepm-chat-reply{min-height:65px;padding:11px;border:1px solid rgba(226,185,67,.17);border-radius:10px;background:rgba(0,0,0,.15);white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65}.hepm-personas{display:flex;flex-wrap:wrap;gap:6px}.hepm-word-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.hepm-word{padding:8px;border:1px solid rgba(226,185,67,.15);border-radius:8px;background:rgba(0,0,0,.14);text-align:left;color:inherit;cursor:pointer}.hepm-chapter-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}.hepm-chapter-list .hepm-card{min-height:125px}',
      '@media(max-width:900px){.hepm-shell{grid-template-columns:minmax(145px,180px) minmax(0,1fr);grid-template-areas:"nav main" "context context";min-height:0}.hepm-context{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:7px}.hepm-context h3{grid-column:1/-1}}',
      '@media(max-width:620px){.hepm{padding:7px}.hepm-shell{display:flex;flex-direction:column;gap:7px}.hepm-nav{max-height:230px}.hepm-nav button{width:auto;display:inline-flex;align-items:center;margin:2px}.hepm-hero{grid-template-columns:1fr}.hepm-hero img{max-width:155px;justify-self:center;max-height:100px}.hepm-hero h2{font-size:17px}.hepm-context{display:block}.hepm-timeline{grid-template-columns:1fr;gap:3px}.hepm-letter-grid{grid-template-columns:repeat(auto-fill,minmax(52px,1fr))}}',
      '@media(prefers-reduced-motion:reduce){.hepm *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}',
      '</style>',
      '<section class="hepm hepm-root"><div class="hepm-shell">',
      '<nav class="hepm-nav" aria-label="HalDo Êzîdî Navigation">',
      '<div class="hepm-brand"><img src="' + BASE + 'assets/haldo-ezidi-emblem.svg" alt="HalDo Êzîdî Pro Max Symbolentwurf"><div><b>HalDo Êzîdî Pro Max</b><small>Wissen · Kultur · Geschichte</small></div></div>',
      '<button type="button" data-tab="overview" aria-pressed="true">🦚 Übersicht</button>',
      '<button type="button" data-tab="symbols" aria-pressed="false">☀️ Symbole & Entwürfe</button>',
      '<button type="button" data-tab="faith" aria-pressed="false">🦚 Glaube A–Z</button>',
      '<button type="button" data-tab="history" aria-pressed="false">🏺 Geschichte A–Z</button>',
      '<button type="button" data-tab="language" aria-pressed="false">💬 Sprache A–Z</button>',
      '<button type="button" data-tab="regions" aria-pressed="false">🗺 Regionen A–Z</button>',
      '<button type="button" data-tab="festivals" aria-pressed="false">🎉 Feste A–Z</button>',
      '<button type="button" data-tab="books" aria-pressed="false">📚 Bücher A–Z</button>',
      '<button type="button" data-tab="az" aria-pressed="false">🔤 Gesamtlexikon A–Z</button>',
      '<button type="button" data-tab="script" aria-pressed="false">𐺀 Schrift & Alphabet</button>',
      '<button type="button" data-tab="timeline" aria-pressed="false">🏺 Geschichte</button>',
      '<button type="button" data-tab="milet" aria-pressed="false">🌍 72 Milet</button>',
      '<button type="button" data-tab="ferman" aria-pressed="false">🕊️ Ferman & Erinnerung</button>',
      '<button type="button" data-tab="traditions" aria-pressed="false">📜 Qewls & Tradition</button>',
      '<button type="button" data-tab="sources" aria-pressed="false">🔎 Quellen</button>',
      '<button type="button" data-tab="assistant" aria-pressed="false">🤖 HalDo AI / KI / Jarvis</button>',
      '<div class="hepm-muted" style="margin-top:auto">Einordnung sichtbar halten: Quelle · Überlieferung · Deutung · HalDo-Entwurf.</div>',
      '</nav>',
      '<main class="hepm-main">',
      '<div class="hepm-view" data-view="overview"></div>',
      '<div class="hepm-view" data-view="symbols" hidden></div>',
      '<div class="hepm-view" data-view="faith" hidden></div>',
      '<div class="hepm-view" data-view="history" hidden></div>',
      '<div class="hepm-view" data-view="language" hidden></div>',
      '<div class="hepm-view" data-view="regions" hidden></div>',
      '<div class="hepm-view" data-view="festivals" hidden></div>',
      '<div class="hepm-view" data-view="books" hidden></div>',
      '<div class="hepm-view" data-view="az" hidden></div>',
      '<div class="hepm-view" data-view="script" hidden></div>',
      '<div class="hepm-view" data-view="timeline" hidden></div>',
      '<div class="hepm-view" data-view="milet" hidden></div>',
      '<div class="hepm-view" data-view="ferman" hidden></div>',
      '<div class="hepm-view" data-view="traditions" hidden></div>',
      '<div class="hepm-view" data-view="sources" hidden></div>',
      '<div class="hepm-view" data-view="assistant" hidden></div>',
      '</main>',
      '<aside class="hepm-context" aria-label="Quellenstatus und Grundregeln">',
      '<section><h3>Quellenstatus</h3><div class="hepm-note">Unicode / Primärquelle</div><div class="hepm-note">Fachliteratur</div><div class="hepm-note">Mündliche Überlieferung</div><div class="hepm-note">Offene Frage / Deutung</div><div class="hepm-note">HalDo-Entwurf</div></section>',
      '<section><h3>Wichtige Trennung</h3><div class="hepm-note">Sprache ≠ Religion ≠ Schrift ≠ politische Zugehörigkeit.</div><div class="hepm-note">Eine alte mesopotamische Schrift ist kein Abstammungsnachweis für eine moderne Gemeinschaft.</div></section>',
      '<section><h3>Unicode Êzîdî</h3><div class="hepm-note">42 reguläre Buchstaben · 2 historische Buchstaben · 2 kombinierende Zeichen · 1 Trennzeichen.</div><div class="hepm-note"><a href="https://www.unicode.org/Public/18.0.0/charts/PDF/U10E80.pdf" target="_blank" rel="noopener noreferrer">Unicode 18.0 Zeichentafel öffnen</a></div></section>',
      '</aside>',
      '</div></section>'
    ].join("");

    var root = mount.querySelector(".hepm");
    var main = root.querySelector(".hepm-main");
    function setTab(tab) {
      state.tab = tab;
      root.querySelectorAll("[data-tab]").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.tab === tab));
      });
      root.querySelectorAll("[data-view]").forEach(function (view) {
        view.hidden = view.dataset.view !== tab;
      });
      renderTab(tab);
    }
    function overview() {
      return '<div class="hepm-hero"><div><span class="hepm-tag">EIGENSTÄNDIGE FACH-APP</span><span class="hepm-tag">QUELLEN SICHTBAR</span><h2>HalDo Êzîdî Pro Max Professional</h2><p>Eine respektvolle, quellengeführte Wissensplattform zu Êzîdî-Kultur, Religion, Geschichte, Schrift und Überlieferung. Historische Nachbarkulturen werden eingeordnet, nicht automatisch gleichgesetzt.</p></div><img src="' + BASE + 'assets/haldo-ezidi-emblem.svg" alt="Eigener HalDo-Emblementwurf mit Sonne und Pfauenmotiv"></div>' +
        '<div class="hepm-grid">' +
        '<article class="hepm-card"><strong>𐺀 Schrift & Unicode</strong><span class="hepm-muted">42 Buchstaben, historische Formen, Kombinationszeichen und Zeichentests.</span><button class="hepm-button" data-go="script">Schrift öffnen</button></article>' +
        '<article class="hepm-card"><strong>🌍 72 Milet</strong><span class="hepm-muted">Religiöse Kosmologie, Qewl-Varianten und wissenschaftliche Einordnung.</span><button class="hepm-button" data-go="milet">Überlieferung lesen</button></article>' +
        '<article class="hepm-card"><strong>🕊️ Ferman & Erinnerung</strong><span class="hepm-muted">Kollektive Erinnerung und einzeln belegte historische Ereignisse.</span><button class="hepm-button" data-go="ferman">Einordnung öffnen</button></article>' +
        '<article class="hepm-card"><strong>☀️ HalDo Symbolstudio</strong><span class="hepm-muted">Eigene Logo- und Flaggenentwürfe – nicht als offiziell verabschiedet gekennzeichnet.</span><button class="hepm-button" data-go="symbols">Entwürfe ansehen</button></article>' +
        '</div>' +
        '<div class="hepm-panel"><h3>Worum es hier geht</h3><p>Die App bewahrt Sprache, religiöse Überlieferung, historische Forschung, Orte und kulturelle Gestaltung in einem gemeinsamen Bereich. Jede Aussage zeigt, ob sie aus einer Primärquelle, einer Fachpublikation, einer mündlichen Überlieferung oder einem HalDo-Entwurf stammt.</p><div class="hepm-warning">Wichtig: Die 72-Milet-Erzählung ist eine religiöse Kosmologie. Sie ist kein historischer Beweis, dass alle Kurden oder alle Menschen früher Êzîdî gewesen seien. Historische Verfolgungen und Zwangskonversionen werden trotzdem ernst genommen und einzeln dokumentiert.</div></div>';
    }
    function symbols() {
      return '<div class="hepm-panel"><span class="hepm-tag">HALDO-ENTWURF</span><h3>HalDo Êzîdî Logo- und Flaggenstudio</h3><p>Diese Vektorgrafiken sind eigene HalDo-Designkonzepte mit Sonne, Licht und Pfauenmotiv. Sie sind keine Behauptung, dass eine einzige Flagge oder ein Logo offiziell für alle Êzîdî verabschiedet wurde.</p></div>' +
        '<div class="hepm-grid">' +
        '<article class="hepm-card"><strong>HalDo Emblem · Goldene Sonne und Pfau</strong><img src="' + BASE + 'assets/haldo-ezidi-emblem.svg" alt="HalDo eigener Emblementwurf mit Sonne und Pfau"><span class="hepm-muted">Eigenes App-Emblem, SVG und skalierbar.</span></article>' +
        '<article class="hepm-card"><strong>Flaggenstudie A · Vertikale Teilung</strong><img src="' + BASE + 'assets/haldo-ezidi-flag-vertical-concept.svg" alt="HalDo Flaggenentwurf A mit rotem und weißem Feld und goldener Sonne"><span class="hepm-muted">HalDo-Entwurf, inspiriert von einer dokumentierten roten und weißen Flaggenvariante mit Sonne.</span></article>' +
        '<article class="hepm-card"><strong>Flaggenstudie B · Drei horizontale Felder</strong><img src="' + BASE + 'assets/haldo-ezidi-flag-horizontal-concept.svg" alt="HalDo Flaggenentwurf B mit weiß-roten horizontalen Feldern und Sonne"><span class="hepm-muted">HalDo-Entwurf, als eigenständige Komposition.</span></article>' +
        '<article class="hepm-card"><strong>Flaggenstudie C · Pfauenmotiv</strong><img src="' + BASE + 'assets/haldo-ezidi-flag-peacock-concept.svg" alt="HalDo Flaggenentwurf C mit Sonne und Pfauenmotiv"><span class="hepm-muted">HalDo-Entwurf mit Tawûsî-Melek-inspiriertem Pfauenmotiv.</span></article>' +
        '</div>' +
        '<div class="hepm-panel"><h3>Dokumentierte Flaggenvarianten</h3><p>Eine sekundäre kulturelle Dokumentation beschreibt mehrere heute unter Êzîdî verwendete Varianten. Rote, weiße und gelbe Elemente sowie die Sonne kommen wiederholt vor; die Urheberschaft und ein formeller universeller Beschluss sind nicht ausreichend belegt. Die HalDo-Entwürfe bleiben deshalb ausdrücklich als eigene Designs bezeichnet.</p><a href="https://ezdiki.com/en/volk-kultur/symbolik/flaggen-der-eziden/" target="_blank" rel="noopener noreferrer">Flaggenrecherche und offene Fragen lesen</a></div>';
    }
    function script() {
      var letters = LETTERS.filter(function (item) { return !state.query || (item[1] + " " + item[2] + " " + item[0]).toLowerCase().indexOf(state.query.toLowerCase()) >= 0; });
      var letterHtml = letters.map(function (item) {
        return '<button type="button" class="hepm-letter" data-copy-char="' + esc(item[1]) + '" data-char-name="' + esc(item[2]) + '" title="' + esc(item[2] + " · " + codepoint(item[0])) + '"><strong>' + esc(item[1]) + '</strong><small>' + esc(item[2]) + '</small><small>' + codepoint(item[0]) + '</small></button>';
      }).join("");
      return '<div class="hepm-panel"><span class="hepm-tag">UNICODE 18.0</span><h3>Êzîdî-Schrift – reguläre Buchstaben</h3><p>Die Unicode-Tafel führt 42 reguläre Buchstaben. Die Codepoints und Namen unten stammen aus der offiziellen Zeichentafel.</p><input class="hepm-search" type="search" data-letter-search placeholder="Buchstabe oder Codepoint suchen …" value="' + esc(state.query) + '"><div class="hepm-letter-grid" style="margin-top:10px">' + letterHtml + '</div></div>' +
        '<div class="hepm-panel"><h3>Historische Buchstaben mit Diakritika</h3><div class="hepm-letter-grid">' + HISTORIC_LETTERS.map(function (item) { return '<button type="button" class="hepm-letter" data-copy-char="' + esc(item[1]) + '" title="' + esc(item[2] + " · " + codepoint(item[0])) + '"><strong>' + esc(item[1]) + '</strong><small>' + esc(item[2]) + '</small><small>' + codepoint(item[0]) + '</small></button>'; }).join("") + '</div></div>' +
        '<div class="hepm-panel"><h3>Kombinierende Zeichen und Interpunktion</h3><p>Diese Zeichen sind keine zusätzlichen regulären Buchstaben. Kombinationszeichen werden zusammen mit dem Buchstaben davor eingegeben.</p><div class="hepm-grid">' +
        COMBINING.map(function (item) { return '<article class="hepm-card"><strong style="font-size:24px">' + esc(item[1]) + '</strong><b>' + esc(item[2]) + '</b><span class="hepm-muted">' + esc(item[3]) + ' · ' + codepoint(item[0]) + '</span><button class="hepm-button" type="button" data-copy-char="' + esc(item[1].slice(1)) + '">Zeichen kopieren</button></article>'; }).join("") +
        '<article class="hepm-card"><strong style="font-size:24px">' + esc(PUNCTUATION[1]) + '</strong><b>' + esc(PUNCTUATION[2]) + '</b><span class="hepm-muted">' + codepoint(PUNCTUATION[0]) + '</span><button class="hepm-button" type="button" data-copy-char="' + esc(PUNCTUATION[1]) + '">Zeichen kopieren</button></article>' +
        '</div></div>' +
        '<div class="hepm-panel"><h3>Zeichen ausprobieren</h3><textarea data-script-output rows="3" dir="rtl" style="width:100%;padding:10px;border-radius:8px;background:#071126;color:#fff;border:1px solid rgba(226,185,67,.25)" placeholder="Êzîdî-Zeichen hier testen …"></textarea><div class="hepm-muted">Einfügen und Kopieren hängt von Browser und installierter Schrift ab. Auf Geräten ohne passende Glyphen kann ein leeres Kästchen erscheinen; der Unicode-Text bleibt trotzdem erhalten.</div></div>';
    }

    var DOMAIN_GUIDES = {
      faith: {
        title:"Glaube und religiöse Praxis",
        subtitle:"Xwedê · Melek Tawûs · Haft Sirr · Reinheit · Gebet · Lebenspraxis",
        sourceIds:["iranica","oxford","kreyenbroek","nicolaus"],
        paragraphs:[
          "Die Êzîdî-Religion ist eine eigenständige, nicht missionierende Religionsgemeinschaft mit einer langen mündlichen Überlieferung. Eine einzige, für alle verbindliche schriftliche Glaubensformel oder ein vollständiger Katechismus ist in der Fachliteratur nicht belegt. Religiöse Zugehörigkeit wird traditionell durch Geburt und Gemeinschaft vermittelt. Regionale Praxis, Familienüberlieferung und die Auslegung religiöser Personen spielen eine wichtige Rolle.",
          "Xwedê ist der Schöpfer und Ursprung der Welt. In vielen Überlieferungen vertraut Gott die Welt sieben heiligen Wesen an, die in der Forschung häufig als Seven Holy Beings, Haft Sirr oder Engel bezeichnet werden. An herausragender Stelle steht Melek Tawûs / Tawûsî Melek, der Pfau. Fremde Bezeichnungen, die ihn mit einem bösen Prinzip anderer Religionen gleichsetzen, geben die Êzîdî-Sicht nicht wieder und werden von vielen Êzîdî als verletzend empfunden.",
          "Die sieben heiligen Wesen werden in unterschiedlichen Namen und Erscheinungsformen überliefert. Eine in der Fachliteratur beschriebene Liste nennt Melek Tawûs, Şêx Adî, Şêx Hasan sowie Şemsadîn, Fexradîn, Sajadîn und Nasirdîn. Andere Überlieferungen setzen Namen gleich, verschieben Zuordnungen oder nennen Şêxûbekir. HalDo kennzeichnet jede Liste als eine bestimmte Überlieferungs- oder Forschungsversion und behauptet keine einzige universell identische Liste.",
          "Zu den zentralen religiösen Themen gehören Reinheit, die Bedeutung heiliger Orte, Gebete, Fasten, Gelübde, Pilgerfahrt, Übergangsriten und die Beziehung zu religiösen Linien. Vorstellungen von Wiedergeburt werden unter anderem mit der Metapher Kirâs guhertin – dem Wechseln des Hemdes – beschrieben. Die Überlieferungen zu Wiedergeburt, Himmel und Hölle sind komplex; eine einzige Kurzformel würde die unterschiedlichen Erklärungen verkürzen.",
          "Die traditionelle soziale Ordnung unterscheidet religiöse Gruppen wie Şêx und Pîr sowie die Murîd-Gemeinschaft. Einzelne Personen und Familien haben jeweils spezifische Beziehungen und Aufgaben. Diese Ordnung ist historisch gewachsen und wird in der Gegenwart diskutiert und verändert. HalDo erklärt die Begriffe, spricht aber niemandem religiöse Zuständigkeit oder Familienzugehörigkeit zu.",
          "Gebete und religiöse Texte wurden über lange Zeit vor allem mündlich weitergegeben. Formale Gebete sind nicht in allen Situationen als starre Pflicht zu verstehen; Praxis und Auslegung unterscheiden sich. Heilige Quellen, Schreine und Orte werden durch lokale Traditionen geprägt. Regionale Bräuche müssen daher immer mit ihrer jeweiligen Quelle und ihrem Kontext beschrieben werden."
        ]
      },
      history: {
        title:"Geschichte und historische Entwicklung",
        subtitle:"Nordmesopotamien · Lalish · Fürstentümer · Verfolgungen · Diaspora",
        sourceIds:["iranica","oxford","potsdam","niod","mişur"],
        paragraphs:[
          "Die Geschichte der Êzîdî lässt sich nicht seriös auf eine einzige Jahreszahl oder eine einzige antike Abstammungslinie reduzieren. Die Forschung beschreibt die Entstehung der Religion als längeren Prozess, in dem lokale kurdische Berggemeinschaften, die ʿAdawiyya-Tradition um Şêx Adî und ältere iranische Vorstellungen aufeinander einwirkten. Ähnlichkeiten mit antiken Religionen sind Forschungsfragen, aber kein Beweis für eine lückenlose institutionelle Kontinuität seit Sumer oder den Medern.",
          "Şêx Adî ibn Musafir wurde ungefähr 1075 geboren, kam im frühen 12. Jahrhundert nach Lalish und starb 1162. Sein Grab wurde zum Zentrum der Pilgerfahrt. Seine Nachfolger und die Gemeinschaft um Lalish prägten die Entwicklung der späteren Êzîdî-Gemeinschaft. Im 13. Jahrhundert kam es zu Konflikten mit der Herrschaft von Mosul; weitere politische und religiöse Auseinandersetzungen prägten die mittelalterliche Geschichte.",
          "Im 14. bis 17. Jahrhundert nennen Chroniken kurdische Stämme und politische Gruppen, die zeitweise Êzîdî waren oder von Êzîdî-Fürsten geführt wurden. Dazu gehören unter anderem Gruppen in Jazira, Dasinî und Soran. Solche Belege zeigen die historische Vielfalt kurdischer Religionszugehörigkeiten in bestimmten Zeiten. Sie beweisen nicht, dass alle Kurden einer einzigen Religion angehörten oder dass heutige Identitäten unverändert aus einer mittelalterlichen Stammeszuordnung folgen.",
          "Im 19. Jahrhundert führten politische Zentralisierung, lokale Machtkämpfe und religiöse Intoleranz zu schweren Angriffen und Zwangsmaßnahmen. Fachliteratur dokumentiert unter anderem den Feldzug von Moḥammed Beg aus Rawanduz 1832, Gewalt unter Bedir Khan Beg in den 1840er Jahren und die Kampagne von ʿOmar Wahbi Pascha 1892/93. Die Motive und Folgen müssen je Ereignis einzeln beschrieben werden; sie dürfen nicht zu einer erfundenen Liste mit identischen Ursachen zusammengezogen werden.",
          "Im späten 19. und frühen 20. Jahrhundert flohen viele Êzîdî in den Kaukasus, nach Armenien und Georgien. Im 20. Jahrhundert wanderten viele aus der Türkei nach Deutschland aus. Seit den 1990er Jahren entstanden größere Diasporagemeinschaften, die religiöse und kulturelle Verbindungen zu Irak und Kaukasus aufrechterhalten. Diaspora ist damit auch eine Geschichte von Vereinen, Schulen, Publikationen und neuen Debatten über Identität.",
          "Der Genozid durch den sogenannten Islamischen Staat ab 2014 traf insbesondere die Êzîdî-Gemeinschaft in Şengal. Die App beschreibt Tatorte, Vertreibung, Versklavung, Überlebendenzeugnisse, internationale Anerkennungs- und Ermittlungsarbeit anhand institutioneller Quellen. Die Bezeichnung Ferman 74 wird als bestimmte Erinnerungs- und Forschungsbezeichnung erklärt, nicht als universell verbindliche Nummerierung aller früheren Ereignisse."
        ]
      },
      language: {
        title:"Sprache, Dialekte und Schrift",
        subtitle:"Kurmancî · regionale Varianten · mündliche Überlieferung · Unicode",
        sourceIds:["iranica","oxford","unicode","unicode-chapter","kreyenbroek"],
        paragraphs:[
          "Viele Êzîdî sprechen Kurmancî, auch Nordkurdisch genannt. Kurmancî ist zugleich die wichtigste Sprache eines großen Teils der religiösen mündlichen Überlieferung. Die Bezeichnung Êzîdî ist dagegen keine eigenständige Sprache: Sie bezeichnet die Religionsgemeinschaft und ihr kulturelles Selbstverständnis. HalDo trennt daher Religionsbegriffe von sprachwissenschaftlichen Kategorien.",
          "Die Sprachlandschaft ist vielfältig. In den Dörfern Başîqa und Bahzanê im Nordirak wird auch Arabisch als Alltagssprache gesprochen. In Armenien und Georgien sowie in Diasporagemeinschaften werden neben Kurmancî beispielsweise Russisch, Armenisch, Deutsch und weitere Sprachen genutzt. Aussprache, Wortschatz und religiöse Fachbegriffe unterscheiden sich nach Region, Familie und Überlieferung.",
          "Kurmancî wird in verschiedenen Regionen mit lateinischer Schrift geschrieben; Soranî wird überwiegend mit einer arabischbasierten Schrift geschrieben. Historisch gab es regional weitere Schreibtraditionen. Die Êzîdî-Schrift ist ein eigenes Alphabet im Unicode-Bereich U+10E80–U+10EBF. Sie wird von rechts nach links geschrieben und muss von den modernen kurdischen Standardorthografien getrennt erklärt werden.",
          "Ein großer Teil religiöser Texte wurde mündlich überliefert. Qewls enthalten dichte, oft symbolische Sprache; für das Verständnis braucht man Erzählungen, Kommentare und Kenntnis des Aufführungskontexts. Schriftliche Aufzeichnungen sind wichtig, bilden aber nicht automatisch jede Variante einer mündlichen Tradition ab. HalDo bewahrt bei Wörtern und Texten deshalb Dialekt, Schreibvariante, Bedeutung, Aussprache, Aufnahmequelle und Übersetzungsstatus.",
          "Der vorhandene HalDo-Wortschatz aus der älteren App bleibt erhalten. Er wird schrittweise um ausführliche Bedeutungen, Beispielsätze, Wortfamilien, Aussprachehilfen und Quellen ergänzt. Eine automatische Aussprache über den gemeinsamen Voice Hub ist möglich; ob das Gerät eine gute Kurmancî- oder Êzîdî-Stimme bereitstellt, hängt von den installierten Stimmen und dem Browser ab."
        ]
      },
      regions: {
        title:"Regionen, Heiligtümer und Diaspora",
        subtitle:"Şêxan · Şengal · Lalish · Syrien · Türkei · Kaukasus · Europa",
        sourceIds:["iranica","oxford","cambridge"],
        paragraphs:[
          "Das historische Kerngebiet der Êzîdî liegt in Nordmesopotamien. In Nordirak sind besonders Şêxan im Nordosten von Mosul und das Şengal-/Sinjar-Gebirge westlich von Mosul wichtig. Beide Regionen besitzen eigene Gemeinschaftsgeschichten, religiöse Netzwerke und lokale Heiligtümer. Ihre Geschichte darf nicht als einheitliche Siedlungsstruktur behandelt werden.",
          "Şêxan umfasst Dörfer und kleinere Städte in der Nähe von Lalish. Baʿšiqa und Bahzanê sind als Orte mit qawwāls und arabischsprachigen Gemeinschaften in der Fachliteratur erwähnt. Baʿdrê ist historisch mit der Mîr-Familie verbunden. Lalish selbst ist das wichtigste Heiligtum und Zentrum der Pilgerfahrt.",
          "Şengal ist eine Bergregion mit zahlreichen Êzîdî-Dörfern und Schreinen. Der Berg wurde 2014 zum zentralen Schauplatz des Genozids und der Vertreibung. In der Region leben und lebten unterschiedliche Stammes- und Familiengemeinschaften. Für jedes Dorf sollen Lage, lokale Selbstbezeichnung, historische Quellen und heutiger Zustand separat geführt werden.",
          "In Syrien sind insbesondere die Regionen Jazira und Kurd Dagh/Afrin historisch mit Êzîdî-Gemeinschaften verbunden. In der Türkei blieben Gemeinschaften unter anderem in Teilen von Tur Abdin und im Südosten zurück; viele Menschen wanderten aus. Der Kaukasus, insbesondere Armenien und Georgien, wurde durch Migrationen des 19. und frühen 20. Jahrhunderts geprägt.",
          "In Europa und besonders in Deutschland bestehen große Diasporagemeinschaften. Niedersachsen und Nordrhein-Westfalen sind in älteren Forschungsübersichten als wichtige Siedlungsräume genannt. Diese älteren Zahlen dürfen nicht als aktuelle Statistik verwendet werden. Aktuelle Einwohnerzahlen, Gemeindeorte und Institutionen brauchen jeweils frische amtliche oder wissenschaftliche Quellen."
        ]
      },
      festivals: {
        title:"Feste, Fastenzeiten und Jahreskreis",
        subtitle:"Çarşema Sor · Jamaʿiyya · Fasten · Dorf- und Winterfeste",
        sourceIds:["iranica","oxford"],
        paragraphs:[
          "Der Êzîdî-Jahreskreis umfasst Feste, Fastenzeiten, Pilgertermine und lokale Dorfversammlungen. Manche Termine folgen saisonalen Regeln, andere dem religiösen Kalender und können sich relativ zu anderen Festtagen verschieben. Nicht alle Bräuche werden in jeder Gemeinschaft gleich gefeiert; Diaspora, Kaukasus und Nordirak bewahren teils eigene Varianten.",
          "Das Neujahrsfest fällt traditionell auf den ersten Mittwoch im April. Es wird in vielen Gemeinschaften mit dem Besuch von Ahnen- und Familiengräbern, geschmückten Häusern, Feuer, farbigen Eiern, Musik und gemeinschaftlichem Essen begangen. Im Kaukasus wurde das Fest in manchen Orten mit dem Frühlingsbeginn und Newroz verbunden; beide Feste sind dennoch nicht identisch.",
          "Die Jamaʿiyya, das große Herbstfest bzw. die Versammlung in Lalish, findet im Oktober statt und ist das größte Fest des Jahres. Viele Êzîdî pilgern, soweit möglich, nach Lalish. Zur Feier gehören Prozessionen, Rezitation religiöser Texte, Musik und Rituale. Die Überlieferung verbindet die Versammlung mit dem Zusammentreffen der Sieben heiligen Wesen und der Ordnung des kommenden Jahres.",
          "Zu den Sommerbräuchen gehört Çileyê Havînê, ein vierzigtägiges Fasten, das vor allem von besonders observanten Menschen vollständig eingehalten wird und mit Feierlichkeiten in Lalish endet. Im Winter folgen bestimmte eintägige Fasten und das dreitägige Fasten für Êzîd; das vierzigtägige Winterfasten ist vor allem mit religiösen Spezialisten verbunden. Die App muss klar sagen, dass die Praxis je nach Tradition variiert.",
          "Belinda/Bêlenda wird in einigen Gemeinschaften Anfang Januar mit einem Feuer vor dem Haus und speziellem Brot begangen. Xidir Nebî wird in Teilen des Kaukasus im Februar gefeiert; Kiloç ist dort um den 8. März belegt. Lokale Tiwaf-Feste im Frühling umfassen Mahlzeiten, Musik und Verehrung an örtlichen Schreinen. HalDo führt diese regionalen Bräuche nicht als überall verbindliche Feiertage auf."
        ]
      },
      books: {
        title:"Bücher, Qewls, Handschriften und mündliche Texte",
        subtitle:"Qewl · Beyt · Mişûr · Keshkûl · Maṣḥefā Reş · Kitêba Cilwe",
        sourceIds:["oxford","iranica","kreyenbroek","mişur"],
        paragraphs:[
          "Die Êzîdî-Religion hat eine starke mündliche Überlieferung. Qewls sind religiöse Hymnen in Kurmancî, die in Versform überliefert werden und oft symbolische Begriffe und Anspielungen enthalten. Zum Verständnis braucht man Kenntnisse von Erzählungen und Auslegungen, die nicht immer im Qewl selbst erklärt werden. Qewwals haben traditionell eine wichtige Rolle bei Memorierung und Aufführung gespielt.",
          "Beyts sind eine weitere religiöse Textgattung. Ihre Form kann einem Qewl ähneln, doch die Tradition unterscheidet die Gattungen. Bei der Aufführung können erklärende Çîrok-Erzählungen und bei formellen Anlässen ein Mishabet hinzukommen. Musik und Instrumente wie Def und Şebab begleiten manche Aufführungen. Regionale Varianten sind ein normaler Teil mündlicher Überlieferung.",
          "Mişûrs sind Manuskripte, die häufig von Pîr-Familien verwahrt wurden und Genealogien, Linien, Murîd-Gruppen oder historische Angaben enthalten können. Ein wissenschaftlich untersuchtes Mişûr ist in mehreren Fassungen überliefert; eine Fassung wird auf 1207/1208 datiert. Jedes konkrete Manuskript benötigt eine Provenienz- und Editionsgeschichte. Ein Mişûr ist nicht einfach ein universelles heiliges Gesetzbuch.",
          "Keshkûls sind Sammlungen religiöser und historischer Texte, etwa Gebete, Erzählungen und einzelne Qewls. Sie dokumentieren schriftliche Wissensformen, ersetzen aber nicht die mündlichen Lehrer-Schüler-Beziehungen und die Aufführung. Die Forschung beschreibt, dass solche Handschriften in der vormodernen religiösen Praxis nicht dieselbe zentrale Rolle hatten wie die mündlichen Qewls.",
          "Maṣḥefā Reş (Schwarzes Buch) und Kitêba Cilwe (Buch der Offenbarung/Erleuchtung) werden häufig als die zwei heiligen Bücher der Êzîdî bezeichnet. Ihre Manuskriptgeschichte, Datierung, Zuschreibung und Authentizität bestimmter veröffentlichter Fassungen sind jedoch wissenschaftlich umstritten. HalDo stellt sie deshalb mit Textgeschichte, Edition, Quelle und Forschungskontroversen dar und behauptet nicht, dass jede heute kursierende Fassung ein unverändert erhaltenes mittelalterliches Original sei."
        ]
      }
    };
    function refsFor(ids) {
      return SOURCES.filter(function (source) { return (ids || []).indexOf(source.id) >= 0; });
    }
    function sourceMarkup(ids) {
      return refsFor(ids).map(function (source) {
        return '<article class="hepm-source"><b>' + esc(source.name) + '</b><span class="hepm-muted">' + esc(source.type) + ' · ' + esc(source.note) + '</span><a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">Quelle öffnen</a></article>';
      }).join("");
    }
    function articleById(id) {
      return AZ_ARTICLES.find(function (item) { return item.id === id; }) || null;
    }
    function articleDetail(article, backDomain) {
      var backButton = backDomain
        ? '<button type="button" class="hepm-button" data-back-domain="' + esc(backDomain.key) + '">← Zurück zu ' + esc(backDomain.title) + '</button>'
        : '<button type="button" class="hepm-button" data-back-az>← Zurück zum Gesamtlexikon</button>';
      return '<div class="hepm-actions">' + backButton + '<button type="button" class="hepm-button" data-read-article="' + esc(article.id) + '">🔊 Erklärung vorlesen</button><button type="button" class="hepm-button" data-discuss-article="' + esc(article.id) + '">🤖 Mit HalDo besprechen</button></div>' +
        '<article class="hepm-article"><span class="hepm-tag">BUCHSTABE ' + esc(article.letter) + '</span><span class="hepm-tag">' + esc(article.status) + '</span><h2>' + esc(article.title) + '</h2>' +
        article.body.map(function (paragraph) { return '<p>' + esc(paragraph) + '</p>'; }).join("") + '</article>' +
        '<div class="hepm-panel"><h3>Quellen zu diesem Thema</h3>' + sourceMarkup(article.sources) + '</div>';
    }
    function legacyCarryOver(key) {
      var entries = [];
      var heading = "Übernommener Bestand aus der bisherigen Êzîdî-Wissen-App";
      if (key === "faith" && Array.isArray(LegacyEzidi.ANGELS)) {
        entries = LegacyEzidi.ANGELS.map(function (item) { return {title:item.n,body:item.d}; });
      } else if (key === "regions" && Array.isArray(LegacyEzidi.REGIONS)) {
        entries = LegacyEzidi.REGIONS.map(function (item) { return {title:item.n,body:item.d,icon:item.ic}; });
      } else if (key === "festivals" && Array.isArray(LegacyEzidi.FESTIVALS)) {
        entries = LegacyEzidi.FESTIVALS.map(function (item) { return {title:item.n,body:item.d,icon:item.ic}; });
      } else if (key === "books" && Array.isArray(LegacyEzidi.BOOKS)) {
        entries = LegacyEzidi.BOOKS.map(function (item) { return {title:item.n,body:item.d}; });
      }
      if (!entries.length) return "";
      return '<div class="hepm-panel"><h3>' + heading + '</h3><div class="hepm-warning">Diese Einträge stammen aus dem vorhandenen Altbestand und werden nicht gelöscht. Ihre Bezeichnungen und Kurzbeschreibungen werden einzeln mit Fachliteratur und regionalen Gemeinschaftsquellen abgeglichen; sie gelten hier nicht automatisch als abschließend oder überall verbindlich.</div><div class="hepm-chapter-list">' +
        entries.map(function (item) { return '<article class="hepm-card">' + (item.icon ? '<span style="font-size:22px">' + esc(item.icon) + '</span>' : '') + '<strong>' + esc(item.title) + '</strong><p>' + esc(item.body) + '</p><span class="hepm-muted">Altbestand · redaktionelle Prüfung offen</span></article>'; }).join("") +
        '</div></div>';
    }

    function domainPage(key) {
      var guide = DOMAIN_GUIDES[key];
      var articles = AZ_ARTICLES.filter(function (item) { return (item.categories || []).indexOf(key) >= 0; });
      var selected = state.articleId ? articleById(state.articleId) : null;
      if (selected && (selected.categories || []).indexOf(key) >= 0) {
        return articleDetail(selected,{key:key,title:guide.title});
      }
      var query = String(state.domainSearch || "").toLocaleLowerCase().trim();
      var list = articles.filter(function (item) {
        return !query || (item.title + " " + item.body.join(" ") + " " + item.letter).toLocaleLowerCase().indexOf(query) >= 0;
      });
      return '<section class="hepm-domain-intro"><span class="hepm-tag">FACHBEREICH · A–Z</span><h2>' + esc(guide.title) + '</h2><p>' + esc(guide.subtitle) + '</p>' +
        guide.paragraphs.map(function (paragraph) { return '<p>' + esc(paragraph) + '</p>'; }).join("") +
        '<div class="hepm-warning">Die A–Z-Fassung wird laufend durch themenspezifische Artikel erweitert. Nicht belegte Buchstaben und offene Forschungsfragen werden sichtbar gekennzeichnet, statt mit erfundenen Inhalten gefüllt.</div></section>' +
        '<div class="hepm-panel"><input class="hepm-search" type="search" data-domain-search placeholder="In ' + esc(guide.title) + ' suchen …" value="' + esc(state.domainSearch || "") + '">' +
        '<div class="hepm-alphabet">' + "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(function (letter) {
          var count = list.filter(function (item) { return item.letter === letter; }).length;
          return '<button type="button" data-domain-letter="' + letter + '" aria-label="Buchstabe ' + letter + '" aria-pressed="' + String(state.letterFilter === letter) + '" ' + (count ? "" : "disabled") + '>' + letter + '</button>';
        }).join("") + '<button type="button" data-domain-letter="" aria-pressed="' + String(!state.letterFilter) + '">Alle</button></div>' +
        '<div class="hepm-muted">' + articles.length + ' thematisch zugeordnete A–Z-Artikel · ' + list.length + ' nach Suche</div></div>' +
        '<div class="hepm-az-grid">' + list.filter(function (item) { return !state.letterFilter || item.letter === state.letterFilter; }).map(function (item) {
          return '<article class="hepm-az-card"><span class="hepm-az-letter">' + esc(item.letter) + '</span><strong>' + esc(item.title) + '</strong><span class="hepm-muted">' + esc(item.status) + '</span><p>' + esc(item.body[0]) + '</p><button class="hepm-button" data-open-article="' + esc(item.id) + '" data-domain="' + key + '">Vollständige Erklärung →</button></article>';
        }).join("") + '</div>' + legacyCarryOver(key) + '<div class="hepm-panel"><h3>Fachquellen</h3>' + sourceMarkup(guide.sourceIds) + '</div>';
    }
    function fullAz() {
      if (state.articleId) {
        var item = articleById(state.articleId);
        if (item) return articleDetail(item);
        state.articleId = null;
      }
      var query = String(state.azSearch || "").toLocaleLowerCase().trim();
      var list = AZ_ARTICLES.filter(function (item) {
        return !query || (item.title + " " + item.body.join(" ") + " " + item.letter).toLocaleLowerCase().indexOf(query) >= 0;
      });
      return '<div class="hepm-domain-intro"><span class="hepm-tag">GESAMTLEXIKON A–Z</span><h2>Êzîdî-Wissen von A bis Z</h2><p>Alle sechs Fachbereiche teilen sich eine Suche und ein gemeinsames Quellenregister. Wähle einen Buchstaben oder suche nach einem Begriff.</p></div>' +
        '<div class="hepm-panel"><input class="hepm-search" type="search" data-az-search placeholder="Thema, Begriff oder Buchstabe suchen …" value="' + esc(state.azSearch || "") + '">' +
        '<div class="hepm-alphabet">' + "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(function (letter) { return '<button type="button" data-letter-filter="' + letter + '" aria-pressed="' + String(state.letterFilter === letter) + '">' + letter + '</button>'; }).join("") +
        '<button type="button" data-letter-filter="" aria-pressed="' + String(!state.letterFilter) + '">Alle</button></div></div>' +
        '<div class="hepm-az-grid">' + list.filter(function (item) { return !state.letterFilter || item.letter === state.letterFilter; }).map(function (item) {
          return '<article class="hepm-az-card"><span class="hepm-az-letter">' + esc(item.letter) + '</span><strong>' + esc(item.title) + '</strong><span class="hepm-muted">' + esc(item.status) + '</span><p>' + esc(item.body[0]) + '</p><button class="hepm-button" data-open-article="' + esc(item.id) + '">Vollständige Erklärung →</button></article>';
        }).join("") + '</div>';
    }
    function languagePage() {
      var words = Array.isArray(LegacyEzidi.VOCAB) ? LegacyEzidi.VOCAB : [];
      var cats = {};
      words.forEach(function (item) { var category = item.cat || "Wortschatz"; (cats[category] = cats[category] || []).push(item); });
      return '<div class="hepm-domain-intro"><h2>Sprache und lebendiger Wortschatz</h2><p>Kurmancî und Êzdîkî sind wichtige Sprachkontexte vieler Êzîdî. Der vorhandene ältere HalDo-Wortschatz bleibt erhalten. Dialekt, Schreibweise und Aussprache werden nicht als überall identisch ausgegeben.</p><div class="hepm-tag">' + words.length + ' vorhandene Wörter und Phrasen übernommen</div><div class="hepm-muted">Vorlesen nutzt den gemeinsamen HalDo Voice Hub; eine passende installierte Browserstimme ist geräteabhängig.</div></div>' +
        Object.keys(cats).map(function (category) {
          return '<div class="hepm-panel"><h3>' + esc(category) + '</h3><div class="hepm-word-grid">' + cats[category].map(function (word) {
            return '<button class="hepm-word" type="button" data-speak-word="' + esc(word.ku || "") + '"><span class="hepm-muted">' + esc(word.de || "") + '</span><b>' + esc(word.ku || "") + '</b><span class="hepm-muted">🔊 Vorlesen</span></button>';
          }).join("") + '</div></div>';
        }).join("");
    }
    function assistantPage() {
      var snapshot = H.AssistantCore && typeof H.AssistantCore.getSnapshot === "function" ? H.AssistantCore.getSnapshot() : null;
      var integrations = snapshot && snapshot.integrations || {};
      var backend = snapshot && snapshot.backend || "unavailable";
      var backendLabel = backend === "not-configured" ? "Kein freier KI-Backend-Dienst eingerichtet. Die lokalen Artikel können trotzdem gelesen und vorgelesen werden." :
        backend === "configured-unverified" ? "Backend-URL vorhanden; Verbindung und Antwortqualität sind noch nicht verifiziert." :
        "KI-Backend-Status derzeit nicht verfügbar.";
      return '<div class="hepm-panel"><span class="hepm-tag">EIN GEMEINSAMER ASSISTENT</span><h2>Mit HalDo AI, KI, Jarvis und Cyborg sprechen</h2><p>Die Wissens-App nutzt den vorhandenen Assistant Core und Voice Hub. Es wird keine zweite Mikrofon-Engine erzeugt.</p>' +
        '<div class="hepm-personas"><button class="hepm-button" data-persona="ai">HalDo AI</button><button class="hepm-button" data-persona="ki">HalDo KI</button><button class="hepm-button" data-persona="jarvis">Jarvis</button><button class="hepm-button" data-persona="cyborg">Cyborg</button><button class="hepm-button" data-persona="robot">Robot</button><button class="hepm-button" data-persona="hologram">Hologramm</button></div>' +
        '<div class="hepm-warning">' + esc(backendLabel) + '</div><div class="hepm-muted">Voice Hub: ' + (integrations.voiceHub ? "verfügbar" : "nicht verfügbar") + ' · Jarvis: ' + (integrations.jarvis ? "verfügbar" : "nicht verfügbar") + ' · Living Avatar: ' + (integrations.livingAvatar ? "verfügbar" : "nicht verfügbar") + '</div></div>' +
        '<div class="hepm-panel hepm-chat"><h3>Frage zum Êzîdî-Wissen stellen</h3><textarea data-ezidi-question placeholder="Bitte Thema und Frage eingeben oder den Mikrofonknopf nutzen.">' + esc(state.question || "") + '</textarea>' +
        '<div class="hepm-actions"><button class="hepm-button" data-assistant-send>➤ Frage stellen</button><button class="hepm-button" data-assistant-listen>🎤 Sprechen</button><button class="hepm-button" data-assistant-read>🔊 Antwort vorlesen</button><button class="hepm-button" data-open-jarvis>🤖 Jarvis öffnen</button><button class="hepm-button" data-stop-voice>⏹ Stop</button></div>' +
        '<div class="hepm-chat-reply" data-assistant-response aria-live="polite">' + esc(state.response || "Hier erscheinen lokale Wissenshinweise oder Antworten des verbundenen KI-Dienstes.") + '</div></div>';
    }
    function timeline() {
      return '<div class="hepm-panel"><h3>Geschichte in Zeiträumen</h3><div class="hepm-warning">Ältere mesopotamische Völker und Schriften werden als Geschichte der Region eingeordnet. Sie werden nicht automatisch als Kurden oder Êzîdî bezeichnet.</div>' +
        HISTORY.map(function (item) {
          return '<article class="hepm-timeline"><time>' + esc(item.date) + '</time><div><strong>' + esc(item.title) + '</strong><div class="hepm-muted">' + esc(item.region) + ' · ' + esc(item.status) + '</div>' + (item.signs ? '<div style="font-size:22px;margin-top:4px">' + esc(item.signs) + '</div>' : '') + '<p>' + esc(item.text) + '</p></div></article>';
        }).join("") + '</div>';
    }
    function milet() {
      return '<div class="hepm-panel"><span class="hepm-tag">RELIGIÖSE ÜBERLIEFERUNG</span><h3>72 Milet – die Erzählungen über die Völker</h3>' +
        MILET_TEXT.map(function (paragraph) { return '<p>' + esc(paragraph) + '</p>'; }).join("") +
        '<div class="hepm-warning">Die 72-Milet-Überlieferung wird hier nicht abgewertet. Sie wird als religiöse Kosmologie respektvoll dokumentiert und von einer modernen historischen Bevölkerungs- oder Abstammungsstatistik getrennt.</div>' +
        '<div class="hepm-source"><b>Wissenschaftliche Einordnung</b><a href="https://doi.org/10.1163/1573384X-02704016" target="_blank" rel="noopener noreferrer">Nicolaus &amp; Rodziewicz (2023), Iran and the Caucasus 27, 500–512</a><span class="hepm-muted">Artikel zur Symbolik der 72, den Qewl-Varianten und der Vorstellung von 72 plus einer Êzîdî-Nation.</span></div></div>';
    }
    function ferman() {
      return '<div class="hepm-panel"><span class="hepm-tag">KOLLEKTIVE ERINNERUNG</span><h3>72 Ferman – Verfolgung und Überleben</h3>' +
        FERMAN_TEXT.map(function (paragraph) { return '<p>' + esc(paragraph) + '</p>'; }).join("") +
        '<div class="hepm-warning">Die Zahl 72 steht in der Erinnerungsüberlieferung für viele Verfolgungen. Sie wird nicht als vollständig archivisch bewiesene Liste genau 72 Einzelerlasse dargestellt. Konkrete Ereignisse brauchen je einen nachvollziehbaren historischen Beleg.</div>' +
        '<div class="hepm-source"><b>Forschung zur 72-Ferman-Erinnerung</b><a href="https://www.niod.nl/en/longreads/ten-years-of-ongoing-genocide-against-the-yazidis/" target="_blank" rel="noopener noreferrer">NIOD – Ten years of ongoing genocide against the Yazidis</a></div>' +
        '<div class="hepm-source"><b>Ferman 74 / Genozid 2014</b><a href="https://www.uni-potsdam.de/de/js-rw/religionswissenschaft/forschungsprojekte/ferman-74-der-genozid-an-den-jesiden-2014/15" target="_blank" rel="noopener noreferrer">Universität Potsdam – Forschungsprojekt Ferman 74</a></div>' +
        '<div class="hepm-source"><b>19. Jahrhundert</b><a href="https://www.iranicaonline.org/articles/yazidis/yazidis-i-general-1/" target="_blank" rel="noopener noreferrer">Encyclopaedia Iranica – historische Verfolgungen und Konversionen</a></div></div>';
    }
    function traditions() {
      return '<div class="hepm-panel"><h3>Qewls, Beyts und religiöse Überlieferung</h3><p>Qewls sind religiöse Hymnen und zentrale Träger mündlicher Êzîdî-Tradition. Beyts und weitere Formen der mündlichen Poesie gehören ebenfalls zur kulturellen Überlieferung. Datierung, Überlieferungsort, Dialekt und Textvariante müssen bei jedem Eintrag angegeben werden.</p><div class="hepm-warning">Es werden keine vollständigen heiligen Texte oder fremdveröffentlichten Sammlungen ohne geklärte Nutzungsrechte kopiert. Die App kann Titel, Zusammenfassungen, Quellenangaben und autorisierte Auszüge führen.</div><h3>Begriffe und Orte</h3><div class="hepm-grid"><article class="hepm-card"><b>🦚 Tawûsî Melek</b><span class="hepm-muted">Zentraler Begriff der Êzîdî-Religion und Symbolik; Deutungen aus der eigenen Tradition werden nicht mit fremden Dämonisierungsbildern gleichgesetzt.</span></article><article class="hepm-card"><b>📍 Lalish</b><span class="hepm-muted">Zentrales Heiligtum und Pilgerort; mit Şêx Adî verbunden.</span></article><article class="hepm-card"><b>📜 Mushafā Reş / Kitêba Cilwe</b><span class="hepm-muted">Religiöse Schriften, deren Überlieferungsgeschichte, Handschriften und Zuschreibungen in der Fachliteratur differenziert behandelt werden.</span></article><article class="hepm-card"><b>🌅 Çarşema Sor</b><span class="hepm-muted">Feier- und Kalendertraditionen; regionale Praxis und Datierung sichtbar kennzeichnen.</span></article></div></div>';
    }
    function sources() {
      return '<div class="hepm-panel"><h3>Quellenbibliothek</h3><p>Jede Quelle hat einen klaren Zweck. Unicode belegt Codepoints, Fachliteratur ordnet historische und religiöse Entwicklungen ein, institutionelle Projekte dokumentieren Verfolgung und Überlebendenberichte.</p>' +
        SOURCES.map(function (item) {
          return '<article class="hepm-source"><b>' + esc(item.name) + '</b><span class="hepm-muted">' + esc(item.type) + '</span><span class="hepm-muted">' + esc(item.note) + '</span><a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">Quelle öffnen</a></article>';
        }).join("") + '</div>';
    }
    function renderTab(tab) {
      var view = root.querySelector('[data-view="' + tab + '"]');
      if (!view) return;
      var renderers = {
        overview:overview, symbols:symbols, faith:function(){return domainPage("faith");}, history:function(){return domainPage("history");},
        language:languagePage, regions:function(){return domainPage("regions");}, festivals:function(){return domainPage("festivals");},
        books:function(){return domainPage("books");}, az:fullAz, script:script, timeline:timeline,
        milet:milet, ferman:ferman, traditions:traditions, sources:sources, assistant:assistantPage
      };
      view.innerHTML = renderers[tab] ? renderers[tab]() : "";
    }

    var answerQuestion = async function (question) {
      state.question = String(question || "").trim();
      if (!state.question) return;
      var local = findKnowledgeAnswer(state.question);
      if (local) {
        state.response = local + "\n\nHinweis: Dies ist eine Antwort aus den lokal hinterlegten HalDo-Artikeln. Für weitergehende freie Rückfragen muss ein sicherer KI-Backend-Dienst verbunden sein.";
        renderTab("assistant");
        return state.response;
      }
      if (H.AssistantCore && typeof H.AssistantCore.process === "function") {
        state.response = "HalDo verarbeitet deine Frage über den gemeinsamen Assistant Core …";
        renderTab("assistant");
        try {
          var answer = await H.AssistantCore.process(state.question);
          state.response = typeof answer === "string" ? answer : JSON.stringify(answer);
        } catch (error) {
          state.response = "Die gemeinsame KI-Verarbeitung ist derzeit nicht verfügbar: " + error.message;
        }
      } else {
        state.response = "Der gemeinsame HalDo Assistant Core ist nicht verfügbar. Lokale Artikel und Vorlesen bleiben nutzbar.";
      }
      renderTab("assistant");
      return state.response;
    };
    root.addEventListener("click", function (event) {
      var target = event.target.closest("button");
      if (!target) return;
      var tabButton = target.closest("[data-tab]");
      if (tabButton) { state.articleId = null; state.letterFilter = ""; state.domainSearch = ""; setTab(tabButton.dataset.tab); return; }
      var goButton = target.closest("[data-go]");
      if (goButton) { setTab(goButton.dataset.go); return; }
      if (target.hasAttribute("data-open-article")) {
        state.articleId = target.dataset.openArticle;
        var nextTab = target.dataset.domain || state.tab;
        setTab(nextTab === "az" ? "az" : nextTab);
        return;
      }
      if (target.hasAttribute("data-back-az")) { state.articleId = null; setTab("az"); return; }
      if (target.hasAttribute("data-back-domain")) { state.articleId = null; setTab(target.dataset.backDomain); return; }
      if (target.hasAttribute("data-domain-letter")) { state.letterFilter = target.dataset.domainLetter || ""; renderTab(state.tab); return; }
      if (target.hasAttribute("data-letter-filter")) { state.letterFilter = target.dataset.letterFilter || ""; renderTab("az"); return; }
      if (target.hasAttribute("data-read-article")) {
        var article = articleById(target.dataset.readArticle);
        if (article && H.AssistantCore && typeof H.AssistantCore.speak === "function") {
          var spokenText = article.title + ". " + article.body.join(" ");
          var started = H.AssistantCore.speak(spokenText);
          notify(started ? "HalDo liest die Erklärung vor." : "Die Sprachausgabe konnte nicht gestartet werden.", started ? "success" : "error");
        } else notify("Die gemeinsame HalDo-Sprachausgabe ist nicht verfügbar.", "error");
        return;
      }
      if (target.hasAttribute("data-discuss-article")) {
        var discuss = articleById(target.dataset.discussArticle);
        state.articleId = target.dataset.discussArticle;
        state.question = discuss ? "Bitte erkläre mir ausführlicher: " + discuss.title : "";
        state.response = "";
        setTab("assistant");
        return;
      }
      if (target.hasAttribute("data-speak-word")) {
        var word = target.dataset.speakWord || "";
        if (H.AssistantCore && typeof H.AssistantCore.speak === "function") H.AssistantCore.speak(word);
        else notify("Voice Hub nicht verfügbar.", "error");
        return;
      }
      if (target.hasAttribute("data-assistant-send")) {
        answerQuestion(root.querySelector("[data-ezidi-question]")?.value || state.question);
        return;
      }
      if (target.hasAttribute("data-assistant-listen")) {
        var listenMethod = H.VoiceCore && typeof H.VoiceCore.listen === "function"
          ? H.VoiceCore.listen
          : (H.AssistantCore && typeof H.AssistantCore.listen === "function" ? H.AssistantCore.listen : null);
        if (!listenMethod) {
          state.response = "Die gemeinsame HalDo-Spracherkennung ist nicht verfügbar.";
          renderTab("assistant");
          return;
        }
        state.response = "HalDo Voice Hub hört zu. Sprich deine Frage.";
        renderTab("assistant");
        try {
          var language = H.AssistantCore && typeof H.AssistantCore.getLanguage === "function"
            ? H.AssistantCore.getLanguage() : undefined;
          var listeningResult = listenMethod.call(H.VoiceCore || H.AssistantCore, language ? {language:language} : {});
          if (listeningResult === false) throw new Error("Mikrofon konnte nicht gestartet werden.");
          Promise.resolve(listeningResult).then(function (transcript) {
            var spokenQuestion = typeof transcript === "string" ? transcript :
              transcript && typeof transcript.text === "string" ? transcript.text : "";
            if (!spokenQuestion.trim()) {
              state.response = "Es wurde kein verständlicher Sprachtext erkannt. Du kannst es erneut versuchen oder deine Frage eintippen.";
              renderTab("assistant");
              return;
            }
            state.question = spokenQuestion.trim();
            renderTab("assistant");
            answerQuestion(state.question);
          }).catch(function (error) {
            state.response = "Spracherkennung fehlgeschlagen: " + error.message;
            renderTab("assistant");
          });
        } catch (error) {
          state.response = "Mikrofon konnte nicht gestartet werden: " + error.message;
          renderTab("assistant");
        }
        return;
      }
      if (target.hasAttribute("data-assistant-read")) {
        if (state.response && H.AssistantCore && typeof H.AssistantCore.speak === "function") H.AssistantCore.speak(state.response);
        return;
      }
      if (target.hasAttribute("data-open-jarvis")) {
        var opened = H.AssistantCore && typeof H.AssistantCore.openJarvis === "function" ? H.AssistantCore.openJarvis() : false;
        notify(opened ? "Jarvis wurde geöffnet." : "Jarvis ist derzeit nicht verfügbar.", opened ? "success" : "error");
        return;
      }
      if (target.hasAttribute("data-stop-voice")) {
        if (H.VoiceCore && typeof H.VoiceCore.stop === "function") H.VoiceCore.stop();
        else if (H.VoiceHub && typeof H.VoiceHub.stop === "function") H.VoiceHub.stop();
        state.response = "Sprachwiedergabe und Zuhören wurden gestoppt.";
        renderTab("assistant");
        return;
      }
      if (target.hasAttribute("data-persona")) {
        var persona = target.dataset.persona;
        var personaOpened = persona === "jarvis"
          ? (H.AssistantCore && H.AssistantCore.openJarvis && H.AssistantCore.openJarvis())
          : (H.AssistantCore && H.AssistantCore.openPersona && H.AssistantCore.openPersona(persona));
        notify(personaOpened ? "HalDo " + persona + " wurde geöffnet." : "Diese HalDo-Identität ist derzeit nicht verfügbar.", personaOpened ? "success" : "error");
        return;
      }
      if (target.hasAttribute("data-copy-char")) {
        var value = target.dataset.copyChar;
        var textarea = root.querySelector("[data-script-output]");
        if (textarea && textarea.isConnected) {
          textarea.value += value;
          textarea.focus();
          textarea.dispatchEvent(new Event("input",{bubbles:true}));
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(function(){notify("Zeichen kopiert.","success");}).catch(function(){notify("Kopieren wurde vom Browser blockiert.","error");});
        }
      }
    });
    root.addEventListener("input", function (event) {
      if (event.target.matches("[data-letter-search]")) {
        var position = event.target.selectionStart;
        state.query = event.target.value;
        var view = root.querySelector('[data-view="script"]');
        if (view) {
          var scrollTop = view.scrollTop;
          view.innerHTML = script();
          view.scrollTop = scrollTop;
          var input = view.querySelector("[data-letter-search]");
          if (input) { input.focus(); input.setSelectionRange(position,position); }
        }
      } else if (event.target.matches("[data-az-search]")) {
        state.azSearch = event.target.value;
        renderTab("az");
        var azInput = root.querySelector("[data-az-search]");
        if (azInput) { azInput.focus(); azInput.setSelectionRange(state.azSearch.length,state.azSearch.length); }
      } else if (event.target.matches("[data-domain-search]")) {
        state.domainSearch = event.target.value;
        var active = state.tab;
        renderTab(active);
        var domainInput = root.querySelector("[data-domain-search]");
        if (domainInput) { domainInput.focus(); domainInput.setSelectionRange(state.domainSearch.length,state.domainSearch.length); }
      } else if (event.target.matches("[data-ezidi-question]")) {
        state.question = event.target.value;
      }
    });
    root.querySelectorAll("[data-view]").forEach(function (view) {
      if (view.dataset.view !== "overview") view.hidden = true;
    });
    renderTab("overview");
  }

  H.EzidiProMax = {
    version:"1.2.0",
    appId:"ezidi",
    open:open,
    answer:findKnowledgeAnswer,
    getSummary:function () {
      return {
        version:"1.2.0",
        regularYezidiLetters:LETTERS.length,
        historicLetters:HISTORIC_LETTERS.length,
        combiningMarks:COMBINING.length,
        sources:SOURCES.length,
        historyItems:HISTORY.length,
        azArticleCount:AZ_ARTICLES.length,
        domainArticleCounts:Object.keys(ARTICLE_CATEGORIES).reduce(function (result,id) { ARTICLE_CATEGORIES[id].forEach(function (key) { result[key]=(result[key]||0)+1; }); return result; }, {}),
        legacyWordCount:Array.isArray(LegacyEzidi.VOCAB) ? LegacyEzidi.VOCAB.length : 0,
        assistantCore:!!(H.AssistantCore && typeof H.AssistantCore.process === "function"),
        voiceHub:!!(H.VoiceHub && typeof H.VoiceHub.listen === "function"),
        voiceAdapter:typeof H.EzidiProMax.voiceAdapterUnregister === "function"
      };
    }
  };
  if (LegacyEzidi && typeof LegacyEzidi === "object") {
    if (typeof LegacyEzidi.open === "function" && LegacyEzidi.open !== open) {
      LegacyEzidi.openLegacy = LegacyEzidi.open;
    }
    LegacyEzidi.open = open;
    LegacyEzidi.openProMax = open;
    LegacyEzidi.getProMaxSummary = H.EzidiProMax.getSummary;
  }
  H["ezidi"] = H["ezidi"] || {};
  H["ezidi"].open = open;

  if (H.AppVoice && typeof H.AppVoice.register === "function" && !H.EzidiProMax.voiceAdapterUnregister) {
    H.EzidiProMax.voiceAdapterUnregister = H.AppVoice.register("ezidi", {
      commands:[{
        phrases:["erkläre","erklär mir","erzaehle mir","erzähle mir","was bedeutet","was ist","wer ist","wo liegt","geschichte von","erzähl über"],
        run:function (context) {
          var answer = findKnowledgeAnswer(context && context.text);
          return answer ? {speech:answer} : {speech:"Zu dieser Frage habe ich noch keinen passenden geprüften Artikel im HalDo Êzîdî-Wissensbestand gefunden. Bitte versuche einen Begriff oder ein Thema aus Glaube, Geschichte, Sprache, Regionen, Feste oder Bücher."};
        }
      }]
    });
  }

  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var featured = H.Registry.featured;
    var canonical = null;
    for (var index = featured.length - 1; index >= 0; index--) {
      if (featured[index] && featured[index].id === "ezidi") {
        if (!canonical) canonical = featured[index];
        else featured.splice(index, 1);
      }
    }
    if (!canonical) {
      canonical = { id:"ezidi", n:"HalDo Êzîdî Pro Max Professional", i:"🦚" };
      featured.push(canonical);
    }
    canonical.n = "HalDo Êzîdî Pro Max Professional";
    canonical.i = "🦚";
  }

  var previousLaunch = H.Launch;
  H.Launch = function (app) {
    if (app && app.id === "ezidi") return open();
    if (typeof previousLaunch === "function") return previousLaunch.apply(this, arguments);
  };
  console.info("[HalDo Êzîdî Pro Max] v1.0.0 · Kultur-/Geschichts-App unter bestehender ID ezidi registriert.");
})(window);

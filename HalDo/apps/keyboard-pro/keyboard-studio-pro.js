/* HalDo Keyboard Studio Pro v2.0
 * Multilingual in-app keyboard + living Emoji Studio.
 * Does not replace or control the native OS keyboard.
 */
(function (global) {
  "use strict";
  var H = global.HalDo;
  if (!H || !H.Win || !H.Store) return;
  if (H.KeyboardStudio && H.KeyboardStudio.version === "2.3.0") return;

  var PREF_KEY = "haldo_keyboard_studio_v2";
  var FAVORITES_KEY = "haldo_keyboard_emoji_favorites_v1";
  var RECENTS_KEY = "haldo_keyboard_emoji_recents_v1";
  var DEFAULTS = { layout: "de", tab: "keyboard", emojiCategory: "Alle", motion: true };
  var state = read(PREF_KEY, DEFAULTS);
  var favorites = read(FAVORITES_KEY, []);
  var recents = read(RECENTS_KEY, []);
  if (!state || typeof state !== "object") state = Object.assign({}, DEFAULTS);
  if (!Array.isArray(favorites)) favorites = [];
  if (!Array.isArray(recents)) recents = [];

  function read(key, fallback) {
    try {
      var value = H.Store.get(key, fallback);
      return value == null ? fallback : value;
    } catch (error) { return fallback; }
  }
  function save(key, value) {
    try { return H.Store.set(key, value) === true; } catch (error) { return false; }
  }
  function persistState() { return save(PREF_KEY, state); }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function uid() { return "hkb-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); }
  function toast(message, type) {
    try { if (H.Toast && typeof H.Toast.show === "function") H.Toast.show(message, 2300, type || "info"); } catch (error) {}
  }
  function normalizeSearch(value) {
    return String(value == null ? "" : value).toLocaleLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }
  function fromCodePoints(list) {
    return list.map(function (hex) { return String.fromCodePoint(parseInt(hex, 16)); });
  }

  /* Unicode 18 Yezidi block: 42 regular letters, two historical letter variants,
     two combining marks and one punctuation mark are kept in separate groups. */
  var yezidiLetters = fromCodePoints([
    "10E80","10E81","10E82","10E83","10E84","10E85","10E86","10E87","10E88","10E89",
    "10E8A","10E8B","10E8C","10E8D","10E8E","10E8F","10E90","10E91","10E92","10E93",
    "10E94","10E95","10E96","10E97","10E98","10E99","10E9A","10E9B","10E9C","10E9D",
    "10E9E","10E9F","10EA0","10EA1","10EA2","10EA3","10EA4","10EA5","10EA6","10EA7",
    "10EA8","10EA9"
  ]);
  var yezidiHistoricalLetters = fromCodePoints(["10EB0","10EB1"]);
  var yezidiCombiningMarks = fromCodePoints(["10EAB","10EAC"]);
  var yezidiPunctuation = fromCodePoints(["10EAD"]);

  var LAYOUTS = {
    de: { name:"Deutsch · QWERTZ", locale:"de-DE", dir:"ltr",
      rows:["qwertzuiop","asdfghjkl","yxcvbnm"], extras:["ä","ö","ü","ß","Ä","Ö","Ü","ẞ","€","@","-","_"] },
    en: { name:"English · QWERTY", locale:"en-US", dir:"ltr",
      rows:["qwertyuiop","asdfghjkl","zxcvbnm"], extras:["@","#","$","%","&","*","-","_","'","\""] },
    tr: { name:"Türkçe · Q", locale:"tr-TR", dir:"ltr",
      rows:["qwertyuiopğü","asdfghjklşi","zxcvbnmöç"], extras:["ı","İ","I","Ğ","Ü","Ş","Ö","Ç","â","î"] },
    ku: { name:"Kurmancî · Latînî", locale:"ku-TR", dir:"ltr",
      rows:["qwertyuiop","asdfghjkl","zxcvbnm"], extras:["ç","Ç","ê","Ê","î","Î","ş","Ş","û","Û","x","w","q"] },
    so: { name:"Soranî · کوردی", locale:"ckb-IQ", dir:"rtl",
      rows:["ضصثقفغعهخح","شسیبلاتنم","ئءؤرڵکگ","ڤژچپدەوو"], extras:["ە","ۆ","ێ","ڕ","ڵ","ژ","گ","ک","پ","چ","ڤ","ء","؟","،"] },
    he: { name:"עברית · Hebrew", locale:"he-IL", dir:"rtl",
      rows:["קראטוןםפ","שדגכעיחלךף","זסבהנמצתץ"], extras:["ך","ם","ן","ף","ץ","ְ","ֱ","ֲ","ֳ","ִ","ֵ","ֶ","ַ","ָ","ֹ","ֻ","ּ","־"] },
    ar: { name:"العربية · Arabic", locale:"ar-SA", dir:"rtl",
      rows:["ضصثقفغعهخح","شسيبلاتنم","ئءؤرلاىةوز"], extras:["أ","إ","آ","ؤ","ئ","ة","ى","لا","؟","،","؛"] },
    fa: { name:"فارسی · Persian", locale:"fa-IR", dir:"rtl",
      rows:["ضصثقفغعهخح","شسیبلاتنم","ظطزرذدئوپ"], extras:["گ","ک","ی","ا","آ","ؤ","ئ","ۀ","ژ","چ","پ","؟","،"] },
    ph: { name:"Phoenician · 𐤀𐤁", locale:"und", dir:"rtl",
      rows:[fromCodePoints(["10900","10901","10902","10903","10904","10905","10906","10907"]),
            fromCodePoints(["10908","10909","1090A","1090B","1090C","1090D","1090E"]),
            fromCodePoints(["1090F","10910","10911","10912","10913","10914","10915"])], extras:[] },
    ira: { name:"Imperial Aramaic · 𐡀𐡁", locale:"arc", dir:"rtl",
      rows:[fromCodePoints(["10840","10841","10842","10843","10844","10845","10846","10847"]),
            fromCodePoints(["10848","10849","1084A","1084B","1084C","1084D","1084E"]),
            fromCodePoints(["1084F","10850","10851","10852","10853","10854","10855"])], extras:[] },
    op: { name:"Old Persian Cuneiform · 𐎠", locale:"peo", dir:"ltr",
      rows:[fromCodePoints(["103A0","103A1","103A2","103A3","103A4","103A5","103A6","103A7","103A8","103A9"]),
            fromCodePoints(["103AA","103AB","103AC","103AD","103AE","103AF","103B0","103B1","103B2","103B3"]),
            fromCodePoints(["103B4","103B5","103B6","103B7","103B8","103B9","103BA","103BB","103BC","103BD"]),
            fromCodePoints(["103BE","103BF","103C0","103C1","103C2","103C3"])],
      extras:fromCodePoints(["103C8","103C9","103CA","103CB","103CC","103CD","103CE","103CF","103D0","103D1","103D2","103D3","103D4","103D5"]) },
    sux: { name:"Sumerisch · Keilschrift", locale:"sux", dir:"ltr",
      rows:[fromCodePoints(["12000","1202D","121A0","12217"]),
            fromCodePoints(["1208D","12313","12337","12097"])],
      extras:[] },
    ez: { name:"Êzdîkî · Yezidi Unicode 18", locale:"ku-TR", dir:"rtl",
      rows:[yezidiLetters.slice(0,11),yezidiLetters.slice(11,22),yezidiLetters.slice(22,33),yezidiLetters.slice(33)],
      extras:yezidiHistoricalLetters.concat(yezidiCombiningMarks,yezidiPunctuation,["،","؛","؟"]) }
  };

  /* Historical context lives in the dedicated HalDo Êzîdî Pro Max app. */

  var EMOJI = [
    {id:"hd-peacock",e:"🦚",name:"HalDo Pfauenglanz",cat:"HalDo Originale",terms:"ezidi êzîdî yezidi tawusi melek pfau engel stolz kultur licht",motion:"float"},
    {id:"hd-golden-angel",e:"👼✨",name:"HalDo Goldengel",cat:"HalDo Originale",terms:"engel tawusi melek golden angel liebe schutz licht frieden",motion:"glow"},
    {id:"hd-cosmos",e:"🌌☀️",name:"HalDo Kosmos",cat:"HalDo Originale",terms:"galaxie milchstraße weltall sonne universum sterne magie",motion:"float"},
    {id:"hd-ai",e:"🤖💙",name:"HalDo AI",cat:"HalDo Originale",terms:"ai künstliche intelligenz helfer assistant digital",motion:"pulse"},
    {id:"hd-cyborg",e:"🦾⚡",name:"HalDo Cyborg",cat:"HalDo Originale",terms:"cyborg roboter power technik energie stark",motion:"pulse"},
    {id:"hd-jarvis",e:"🧠✨",name:"HalDo Jarvis",cat:"HalDo Originale",terms:"jarvis gehirn wissen ki denken ideen",motion:"glow"},
    {id:"hd-love",e:"💛🦚",name:"HalDo Herzgruß",cat:"HalDo Originale",terms:"liebe herz ezidi kultur freundschaft danke ich vermisse dich ich denke an dich du bist mir wichtig",motion:"pulse"},
    {id:"hd-hologram",e:"👤💎",name:"HalDo Hologramm",cat:"HalDo Originale",terms:"hologramm avatar mensch digital spiegel",motion:"float"},
    {id:"hd-laugh",e:"😂✨",name:"HalDo Lachflash",cat:"HalDo Originale",terms:"lachen lustig witz humor spaß freude",motion:"wiggle"},
    {id:"hd-fire",e:"🔥🚀",name:"HalDo Turbo",cat:"HalDo Originale",terms:"krass extrem stark genial wow beeindruckend",motion:"pulse"},
    {id:"hd-hug",e:"🫂💛",name:"HalDo Umarmung",cat:"HalDo Originale",terms:"umarmung trost freundschaft liebe da sein",motion:"float"},
    {id:"hd-peace",e:"🕊️🌈",name:"HalDo Frieden",cat:"HalDo Originale",terms:"frieden hoffnung respekt versöhnung",motion:"float"},

    {id:"smile",e:"😀",name:"Grinsen",cat:"Gefühle",terms:"lachen lächeln froh glücklich happy smile",motion:"bob"},
    {id:"joy",e:"😂",name:"Tränen lachen",cat:"Gefühle",terms:"haha lustig lachen tränen witz",motion:"wiggle"},
    {id:"rofl",e:"🤣",name:"Bodenlos lachen",cat:"Gefühle",terms:"rofl sehr lustig totlachen brüller",motion:"wiggle"},
    {id:"wink",e:"😉",name:"Zwinkern",cat:"Gefühle",terms:"zwinkern geheimnis augenzwinkern frech",motion:"wink"},
    {id:"heart-eyes",e:"😍",name:"Verliebt schauen",cat:"Liebe",terms:"verliebt schwärmen wunderschön liebe",motion:"pulse"},
    {id:"kiss",e:"😘",name:"Kuss",cat:"Liebe",terms:"kuss küsschen liebe zuneigung",motion:"float"},
    {id:"blush",e:"🥰",name:"Warmes Herz",cat:"Liebe",terms:"glücklich verliebt geborgen liebevoll",motion:"pulse"},
    {id:"hearts",e:"💕",name:"Zwei Herzen",cat:"Liebe",terms:"liebe paar verliebt freundschaft",motion:"float"},
    {id:"broken",e:"💔",name:"Gebrochenes Herz",cat:"Liebe",terms:"traurig trennung herzschmerz liebeskummer",motion:"bob"},
    {id:"hug",e:"🤗",name:"Umarmung",cat:"Liebe",terms:"umarmung willkommen trost herzlich",motion:"float"},
    {id:"fire-heart",e:"❤️‍🔥",name:"Brennendes Herz",cat:"Liebe",terms:"leidenschaft begeisterung feuer liebe",motion:"pulse"},
    {id:"sparkle-heart",e:"💖",name:"Funkelndes Herz",cat:"Liebe",terms:"herz liebe glitzer romantisch",motion:"glow"},

    {id:"party",e:"🥳",name:"Party",cat:"Freude",terms:"party feiern geburtstag jubiläum glückwunsch",motion:"wiggle"},
    {id:"champagne",e:"🎉",name:"Konfetti",cat:"Freude",terms:"feier erfolg party gewonnen hurra",motion:"wiggle"},
    {id:"hands",e:"🙌",name:"Hände hoch",cat:"Freude",terms:"jubel geschafft super hurra",motion:"bob"},
    {id:"clap",e:"👏",name:"Applaus",cat:"Freude",terms:"klatschen bravo anerkennung lob",motion:"wiggle"},
    {id:"trophy",e:"🏆",name:"Pokal",cat:"Freude",terms:"sieg gewonnen champion erfolg",motion:"glow"},
    {id:"pray",e:"🙏",name:"Danke / Bitte",cat:"Gefühle",terms:"danke bitte gebet respekt dankbar",motion:"bob"},
    {id:"strong",e:"💪",name:"Stärke",cat:"Reaktionen",terms:"stark mut kraft schaffen motiviert",motion:"pulse"},
    {id:"ok",e:"👌",name:"Alles klar",cat:"Reaktionen",terms:"ok okay passt perfekt alles klar",motion:"bob"},
    {id:"yes",e:"✅",name:"Erledigt",cat:"Reaktionen",terms:"ja fertig erledigt bestätigt korrekt",motion:"glow"},
    {id:"no",e:"❌",name:"Nein",cat:"Reaktionen",terms:"nein falsch stop nicht erlaubt",motion:"wiggle"},
    {id:"question",e:"🤔",name:"Nachdenken",cat:"Reaktionen",terms:"denken überlegen frage unsicher hmm",motion:"bob"},
    {id:"shock",e:"😱",name:"Schock",cat:"Reaktionen",terms:"schock unglaublich oh mein gott überrascht",motion:"wiggle"},
    {id:"sweat",e:"😅",name:"Knapp geschafft",cat:"Gefühle",terms:"peinlich erleichtert knapp stress",motion:"bob"},
    {id:"cry",e:"😭",name:"Weinen",cat:"Gefühle",terms:"traurig weinen tränen traurig sein",motion:"bob"},
    {id:"angry",e:"😡",name:"Wütend",cat:"Gefühle",terms:"wut sauer zorn ärger",motion:"wiggle"},
    {id:"sleep",e:"😴",name:"Schlafen",cat:"Alltag",terms:"müde schlafen gute nacht ruhe",motion:"float"},
    {id:"cool",e:"😎",name:"Cool",cat:"Humor & frech",terms:"cool lässig souverän sonnenbrille",motion:"bob"},
    {id:"smirk",e:"😏",name:"Frech grinsen",cat:"Humor & frech",terms:"frech schelmisch necken doppeldeutig",motion:"wink"},
    {id:"clown",e:"🤡",name:"Clownmoment",cat:"Humor & frech",terms:"clown quatsch albern peinlich blödsinn",motion:"wiggle"},
    {id:"poop",e:"💩",name:"Kackhaufen",cat:"Humor & frech",terms:"kacke mist quatsch frech toilettenhumor",motion:"wiggle"},
    {id:"devil",e:"😈",name:"Schelm",cat:"Humor & frech",terms:"teufel schelm böse frech scherz",motion:"wiggle"},
    {id:"eggplant",e:"🍆",name:"Aubergine",cat:"Humor & frech",terms:"aubergine gemüse essen frecher scherz",motion:"bob"},
    {id:"peach",e:"🍑",name:"Pfirsich",cat:"Humor & frech",terms:"pfirsich frucht obst frecher scherz",motion:"bob"},
    {id:"ghost",e:"👻",name:"Geist",cat:"Humor & frech",terms:"geist spuk grusel halloween",motion:"float"},

    {id:"sun",e:"☀️",name:"Sonne",cat:"Natur & Alltag",terms:"sonne sonnenschein morgen licht warm",motion:"glow"},
    {id:"moon",e:"🌙",name:"Mond",cat:"Natur & Alltag",terms:"mond nacht abend dunkel",motion:"float"},
    {id:"rainbow",e:"🌈",name:"Regenbogen",cat:"Natur & Alltag",terms:"regenbogen farben hoffnung bunt",motion:"float"},
    {id:"flower",e:"🌺",name:"Blume",cat:"Natur & Alltag",terms:"blume blüte natur schön",motion:"bob"},
    {id:"rose",e:"🌹",name:"Rose",cat:"Liebe",terms:"rose blume romantik geschenk",motion:"float"},
    {id:"tree",e:"🌳",name:"Baum",cat:"Natur & Alltag",terms:"baum natur leben umwelt",motion:"bob"},
    {id:"water",e:"💧",name:"Wassertropfen",cat:"Natur & Alltag",terms:"wasser trinken regen träne",motion:"float"},
    {id:"coffee",e:"☕",name:"Kaffee",cat:"Natur & Alltag",terms:"kaffee tee pause morgen trinken",motion:"bob"},
    {id:"home",e:"🏡",name:"Zuhause",cat:"Natur & Alltag",terms:"haus zuhause familie heim",motion:"bob"},
    {id:"car",e:"🚗",name:"Auto",cat:"Natur & Alltag",terms:"auto fahren mercedes unterwegs",motion:"wiggle"},
    {id:"music",e:"🎶",name:"Musik",cat:"Natur & Alltag",terms:"musik lied singen tanzen melodie",motion:"float"},
    {id:"book",e:"📚",name:"Wissen",cat:"Natur & Alltag",terms:"buch lernen lesen wissen",motion:"bob"},
    {id:"rocket",e:"🚀",name:"Rakete",cat:"KI & Technik",terms:"rakete start zukunft schnell technik",motion:"pulse"},
    {id:"robot",e:"🤖",name:"Roboter",cat:"KI & Technik",terms:"roboter maschine android ai ki",motion:"bob"},
    {id:"brain",e:"🧠",name:"Gehirn",cat:"KI & Technik",terms:"gehirn wissen denken klug idee",motion:"pulse"},
    {id:"computer",e:"💻",name:"Laptop",cat:"KI & Technik",terms:"computer laptop pc schreiben arbeit",motion:"bob"},
    {id:"phone",e:"📱",name:"Smartphone",cat:"KI & Technik",terms:"handy smartphone iphone android mobil",motion:"wiggle"},
    {id:"bulb",e:"💡",name:"Geistesblitz",cat:"KI & Technik",terms:"idee einfall lösung kreativ",motion:"glow"},
    {id:"lock",e:"🔐",name:"Sicher",cat:"KI & Technik",terms:"sicherheit passwort schloss privat",motion:"pulse"},
    {id:"eyes",e:"👀",name:"Ich sehe dich",cat:"Reaktionen",terms:"sehen beobachten neugierig gucken",motion:"wink"},
    {id:"sparkles",e:"✨",name:"Magie",cat:"Reaktionen",terms:"magie glitzer schön wow zauber",motion:"glow"},
    {id:"fire",e:"🔥",name:"Feuer",cat:"Reaktionen",terms:"feuer heiß genial krass trend",motion:"pulse"},
    {id:"hundred",e:"💯",name:"Hundert Prozent",cat:"Reaktionen",terms:"100 prozent genau richtig stark",motion:"pulse"},
    {id:"infinity",e:"♾️",name:"Unendlich",cat:"Reaktionen",terms:"unendlich für immer ohne ende",motion:"float"},
    {id:"u18-cracking",e:String.fromCodePoint(0x1FAEB),name:"Aufbrechendes Gesicht",cat:"Neu in Unicode 18.0",terms:"cracking face risse aufbrechen belastung überraschung veränderung resilient",motion:"wiggle"},
    {id:"u18-thumb-left",e:String.fromCodePoint(0x1FAF9),name:"Daumen nach links",cat:"Neu in Unicode 18.0",terms:"links zeigen hinweis richtung daumen zustimmung",motion:"bob"},
    {id:"u18-thumb-right",e:String.fromCodePoint(0x1FAFA),name:"Daumen nach rechts",cat:"Neu in Unicode 18.0",terms:"rechts zeigen hinweis richtung daumen zustimmung",motion:"bob"},
    {id:"u18-monarch",e:String.fromCodePoint(0x1FACC),name:"Monarchfalter",cat:"Neu in Unicode 18.0",terms:"schmetterling natur verwandlung hoffnung migration",motion:"float"},
    {id:"u18-pickle",e:String.fromCodePoint(0x1FADD),name:"Gewürzgurke",cat:"Neu in Unicode 18.0",terms:"gurke pickle eingelegt essen snack",motion:"bob"},
    {id:"u18-lighthouse",e:String.fromCodePoint(0x1F6D9),name:"Leuchtturm",cat:"Neu in Unicode 18.0",terms:"leuchtturm licht meer orientierung hoffnung signal",motion:"glow"},
    {id:"u18-meteor",e:String.fromCodePoint(0x1FA8B),name:"Meteor",cat:"Neu in Unicode 18.0",terms:"meteor sternschnuppe weltall feuerball kosmos",motion:"float"},
    {id:"u18-eraser",e:String.fromCodePoint(0x1FA8C),name:"Radiergummi",cat:"Neu in Unicode 18.0",terms:"radiergummi fehler löschen korrektur schreiben",motion:"bob"},
    {id:"u18-net",e:String.fromCodePoint(0x1FA8D),name:"Netz mit Griff",cat:"Neu in Unicode 18.0",terms:"netz fangen sammeln werkzeug",motion:"wiggle"}
  ];

  function addRecent(id) {
    recents = [id].concat(recents.filter(function (item) { return item !== id; })).slice(0, 24);
    save(RECENTS_KEY, recents);
  }
  function toggleFavorite(id) {
    favorites = favorites.indexOf(id) >= 0
      ? favorites.filter(function (item) { return item !== id; })
      : [id].concat(favorites);
    save(FAVORITES_KEY, favorites);
  }
  function insertText(textarea, value) {
    textarea.focus();
    var start = typeof textarea.selectionStart === "number" ? textarea.selectionStart : textarea.value.length;
    var end = typeof textarea.selectionEnd === "number" ? textarea.selectionEnd : start;
    if (typeof textarea.setRangeText === "function") textarea.setRangeText(value, start, end, "end");
    else {
      textarea.value = textarea.value.slice(0, start) + value + textarea.value.slice(end);
      textarea.selectionStart = textarea.selectionEnd = start + value.length;
    }
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function backspace(textarea) {
    textarea.focus();
    var start = textarea.selectionStart, end = textarea.selectionEnd;
    if (start === end && start > 0) {
      var before = Array.from(textarea.value.slice(0, start));
      before.pop();
      start = before.join("").length;
    }
    if (typeof textarea.setRangeText === "function") textarea.setRangeText("", start, end, "end");
    else {
      textarea.value = textarea.value.slice(0, start) + textarea.value.slice(end);
      textarea.selectionStart = textarea.selectionEnd = start;
    }
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }

  var CSS = [
    ".hkb-root{font:13px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--text,#edf6ff);min-width:0}",
    ".hkb-root *{box-sizing:border-box}.hkb-hero{padding:14px 16px;border:1px solid rgba(120,205,255,.25);border-radius:16px;background:linear-gradient(115deg,rgba(4,132,180,.20),rgba(112,66,190,.18));margin-bottom:12px}",
    ".hkb-muted{font-size:11px;opacity:.7}.hkb-toolbar,.hkb-row{display:flex;gap:7px;align-items:center;flex-wrap:wrap}",
    ".hkb-root button,.hkb-root select,.hkb-root input,.hkb-root textarea{font:inherit}",
    ".hkb-root button{border:1px solid var(--border,rgba(140,200,255,.22));border-radius:10px;background:rgba(70,140,210,.13);color:inherit;cursor:pointer;min-height:38px;padding:7px 10px}",
    ".hkb-root button:focus-visible,.hkb-root input:focus-visible,.hkb-root select:focus-visible,.hkb-root textarea:focus-visible{outline:2px solid var(--accent,#69d8ff);outline-offset:2px}",
    ".hkb-root select,.hkb-root input,.hkb-root textarea{width:100%;min-width:0;border:1px solid var(--border,rgba(140,200,255,.22));border-radius:10px;background:rgba(0,0,0,.20);color:inherit;padding:10px}",
    ".hkb-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 12px}.hkb-tabs button[aria-pressed=true],.hkb-cats button[aria-pressed=true]{background:linear-gradient(120deg,rgba(0,185,225,.30),rgba(135,85,220,.3));border-color:var(--accent,#69d8ff)}",
    ".hkb-text{min-height:122px;resize:vertical;line-height:1.75;font-size:17px}",
    ".hkb-lang-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;margin-bottom:8px}",
    ".hkb-keyrows{display:grid;gap:6px;margin-top:8px}.hkb-keyrow{display:flex;justify-content:center;gap:5px;flex-wrap:wrap}",
    ".hkb-key{flex:1 1 36px;max-width:62px;min-width:30px;min-height:44px!important;padding:5px 2px!important;font-size:17px!important;font-weight:650;touch-action:manipulation}",
    ".hkb-key.wide{flex:1.8 1 76px;max-width:110px}.hkb-specials{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}.hkb-specials button{min-width:40px;font-size:16px}",
    ".hkb-panel{padding:12px;border:1px solid var(--border,rgba(140,200,255,.18));border-radius:14px;background:rgba(255,255,255,.035);margin:10px 0}",
    ".hkb-cats{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:thin}",
    ".hkb-emoji-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:7px}",
    ".hkb-emoji-card{position:relative;display:grid;grid-template-columns:1fr;justify-items:center;align-content:center;gap:4px;min-height:94px;padding:8px 5px;border:1px solid var(--border,rgba(140,200,255,.22));border-radius:12px;background:rgba(70,140,210,.10)}",
    ".hkb-emoji-main{width:100%;min-height:70px!important;display:grid;justify-items:center;align-content:center;gap:4px;border:0!important;background:transparent!important;padding:5px!important}",
    ".hkb-emoji-main .hkb-art{font-size:31px;line-height:1.2;filter:drop-shadow(0 2px 7px rgba(0,0,0,.25));display:inline-block}",
    ".hkb-emoji-main small{font-size:10px;line-height:1.2;opacity:.76}.hkb-fav{position:absolute;right:3px;top:2px;min-height:25px!important;padding:1px 5px!important;border:0!important;background:transparent!important;font-size:13px!important}",
    ".hkb-emoji-card.is-fav{border-color:rgba(255,115,170,.55)}",
    ".hkb-art.float{animation:hkb-float 2.8s ease-in-out infinite}.hkb-art.glow{animation:hkb-glow 2.2s ease-in-out infinite}.hkb-art.pulse{animation:hkb-pulse 1.65s ease-in-out infinite}.hkb-art.bob{animation:hkb-bob 2.3s ease-in-out infinite}.hkb-art.wiggle{animation:hkb-wiggle 1.8s ease-in-out infinite}.hkb-art.wink{animation:hkb-wink 2.2s ease-in-out infinite}",
    "@keyframes hkb-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}@keyframes hkb-glow{0%,100%{filter:drop-shadow(0 0 2px rgba(255,210,90,.25))}50%{filter:drop-shadow(0 0 13px rgba(255,220,110,.75))}}",
    "@keyframes hkb-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.13)}}@keyframes hkb-bob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-3px) rotate(2deg)}}",
    "@keyframes hkb-wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}@keyframes hkb-wink{0%,88%,100%{transform:scaleY(1)}92%{transform:scaleY(.75)}}",
    ".hkb-footer{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px}.hkb-status{min-height:18px;font-size:10px;opacity:.68}.hkb-rtl{direction:rtl;text-align:right}",
    "@media(max-width:520px){.hkb-lang-row{grid-template-columns:1fr}.hkb-emoji-grid{grid-template-columns:repeat(auto-fill,minmax(78px,1fr))}.hkb-emoji-card{min-height:86px}.hkb-key{min-height:42px!important;flex-basis:31px}}",
    "@media(prefers-reduced-motion:reduce){.hkb-art{animation:none!important}}"
  ].join("\n");

  function openKeyboard() {
    var id = uid();
    H.Win.open("⌨️ HalDo Keyboard & Emoji Studio Pro", '<div id="' + id + '" style="height:100%;overflow:auto;padding:12px"></div>', { w: 760, h: 720 });
    global.setTimeout(function () {
      var mount = global.document.getElementById(id);
      if (!mount) return;
      var root = global.document.createElement("section");
      root.className = "hkb-root";
      root.innerHTML = '<style>' + CSS + '</style><div class="hkb-hero"><div style="font-size:18px;font-weight:850">⌨️ HalDo Keyboard Studio Pro</div><div class="hkb-muted">Mehrsprachig schreiben · Êzîdî-Schrift · lebendige HalDo-Emojis · alles lokal auf diesem Gerät</div></div>' +
        '<div class="hkb-tabs"><button type="button" data-tab="keyboard">⌨️ Tastatur</button><button type="button" data-tab="emoji">✨ Emoji Studio</button></div>' +
        '<div class="hkb-panel"><label for="' + id + '-text">Dein Text</label><textarea class="hkb-text" id="' + id + '-text" spellcheck="true" placeholder="Hier schreiben oder Buchstaben und Emojis unten auswählen …"></textarea><div class="hkb-toolbar" style="margin-top:7px"><button type="button" data-action="copy">Text kopieren</button><button type="button" data-action="clear">Leeren</button><button type="button" data-action="download">TXT speichern</button><span class="hkb-status" data-status role="status" aria-live="polite"></span></div></div>' +
        '<div data-view="keyboard"></div><div data-view="emoji" hidden></div>';
      mount.appendChild(root);
      var textarea = root.querySelector(".hkb-text");
      var status = root.querySelector("[data-status]");
      var activeView = state.tab === "emoji" ? "emoji" : "keyboard";
      var query = "", onlyFavorites = false, shift = false;

      function statusText(message) { status.textContent = message; }
      function setTab(tab) {
        activeView = tab;
        state.tab = tab;
        persistState();
        root.querySelectorAll("[data-tab]").forEach(function (button) {
          button.setAttribute("aria-pressed", String(button.dataset.tab === tab));
        });
        root.querySelectorAll("[data-view]").forEach(function (view) { view.hidden = view.dataset.view !== tab; });
      }
      function currentLayout() { return LAYOUTS[state.layout] || LAYOUTS.de; }
      function insert(value) { insertText(textarea, value); statusText("Eingefügt: " + value); }
      function chooseLayout(layoutId) {
        if (!LAYOUTS[layoutId]) return;
        state.layout = layoutId;
        persistState();
        drawKeyboard();
      }
      function makeKey(label, value, wide) {
        return '<button type="button" class="hkb-key' + (wide ? ' wide' : '') + '" data-key="' + esc(value) + '" aria-label="' + esc(label || value) + '">' + esc(label || value) + '</button>';
      }
      function drawKeyboard() {
        var layout = currentLayout();
        var view = root.querySelector('[data-view="keyboard"]');
        textarea.dir = layout.dir;
        textarea.lang = layout.locale;
        textarea.classList.toggle("hkb-rtl", layout.dir === "rtl");
        var options = Object.keys(LAYOUTS).map(function (key) {
          return '<option value="' + key + '"' + (state.layout === key ? ' selected' : '') + '>' + esc(LAYOUTS[key].name) + '</option>';
        }).join("");
        var rows = layout.rows.map(function (row) {
          return '<div class="hkb-keyrow">' + Array.from(row).map(function (value) {
            var out = shift ? value.toLocaleUpperCase(layout.locale) : value;
            return makeKey(out, out, false);
          }).join("") + '</div>';
        }).join("");
        var special = layout.extras.map(function (value) {
          return makeKey(shift ? value.toLocaleUpperCase(layout.locale) : value, shift ? value.toLocaleUpperCase(layout.locale) : value, false);
        }).join("");
        var actions = makeKey("⇧", "__shift", true) + makeKey("⌫", "__back", true) + makeKey("Leertaste", " ", true) + makeKey("↵", "\n", true) + makeKey("Punkt", ".", false);
        view.innerHTML = '<div class="hkb-lang-row"><div><label for="' + id + '-layout">Sprache / Schrift auswählen</label><select id="' + id + '-layout">' + options + '</select></div><div class="hkb-muted">Richtung: ' + (layout.dir === "rtl" ? 'Rechts nach links' : 'Links nach rechts') + '</div></div>' +
          '<div class="hkb-panel"><div class="hkb-keyrows">' + rows + '</div><div class="hkb-specials">' + special + '</div><div class="hkb-specials">' + actions + '</div></div>' +
          '<div class="hkb-muted">Diese HalDo-Tastatur schreibt innerhalb der App. Die native Geräte-Tastatur bleibt zusätzlich verfügbar. Auf Geräten ohne passende Schrift können seltene historische Zeichen als Kästchen erscheinen. Êzîdî-Zeichen 𐺀–𐺱 sind echte Unicode-Zeichen; historische Formen und Kombinationszeichen werden getrennt angeboten.</div>';
        view.querySelector("select").onchange = function (event) { chooseLayout(event.target.value); };
        view.querySelectorAll("[data-key]").forEach(function (button) {
          button.onclick = function () {
            var value = button.dataset.key;
            if (value === "__shift") { shift = !shift; drawKeyboard(); return; }
            if (value === "__back") { backspace(textarea); return; }
            insert(value);
          };
        });
      }
      function emojiCategories() {
        var list = ["Alle","Favoriten","Zuletzt"];
        EMOJI.forEach(function (item) { if (list.indexOf(item.cat) < 0) list.push(item.cat); });
        return list;
      }
      function getEmojiList() {
        var items = EMOJI.slice();
        if (state.emojiCategory === "Favoriten") items = items.filter(function (item) { return favorites.indexOf(item.id) >= 0; });
        else if (state.emojiCategory === "Zuletzt") items = items.filter(function (item) { return recents.indexOf(item.id) >= 0; }).sort(function (a,b) { return recents.indexOf(a.id) - recents.indexOf(b.id); });
        else if (state.emojiCategory !== "Alle") items = items.filter(function (item) { return item.cat === state.emojiCategory; });
        if (onlyFavorites) items = items.filter(function (item) { return favorites.indexOf(item.id) >= 0; });
        var terms = normalizeSearch(query);
        if (terms) items = items.filter(function (item) {
          return normalizeSearch(item.name + " " + item.cat + " " + item.terms + " " + item.e).indexOf(terms) >= 0;
        });
        return items;
      }
      function drawEmoji() {
        var view = root.querySelector('[data-view="emoji"]');
        var categories = emojiCategories();
        if (categories.indexOf(state.emojiCategory) < 0) state.emojiCategory = "Alle";
        var list = getEmojiList();
        view.innerHTML = '<div class="hkb-panel"><div class="hkb-row"><div style="flex:1;min-width:180px"><label for="' + id + '-emoji-search">Emoji nach Wort, Satz oder Bedeutung suchen</label><input id="' + id + '-emoji-search" type="search" placeholder="z. B. Danke, ich vermisse dich, Tawûsî Melek, frech …" value="' + esc(query) + '"></div><button type="button" data-fav-filter aria-pressed="' + String(onlyFavorites) + '">♥ Favoritenfilter</button></div><div class="hkb-cats">' + categories.map(function (cat) {
          return '<button type="button" data-category="' + esc(cat) + '" aria-pressed="' + String(state.emojiCategory === cat) + '">' + esc(cat) + '</button>';
        }).join("") + '</div><div class="hkb-muted">' + list.length + ' Motive · 12 HalDo-Originale · Unicode-18-Neuheiten je nach Geräte-Schrift verfügbar · keine pornografischen oder expliziten Sex-Sticker</div></div>' +
        '<div class="hkb-emoji-grid">' + list.map(function (item) {
          var isFavorite = favorites.indexOf(item.id) >= 0;
          var motion = state.motion && item.motion ? item.motion : "";
          return '<article class="hkb-emoji-card' + (isFavorite ? ' is-fav' : '') + '">' +
            '<button type="button" class="hkb-emoji-main" data-emoji="' + item.id + '" title="' + esc(item.name + " · " + item.terms) + '">' +
            '<span class="hkb-art ' + esc(motion) + '">' + esc(item.e) + '</span><small>' + esc(item.name) + '</small></button>' +
            '<button type="button" class="hkb-fav" data-favorite="' + item.id + '" aria-pressed="' + String(isFavorite) + '" aria-label="' + (isFavorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen') + '">' + (isFavorite ? "♥" : "♡") + '</button></article>';
        }).join("") + '</div><div class="hkb-footer"><button type="button" data-motion aria-pressed="' + String(state.motion) + '">' + (state.motion ? "✨ Bewegung an" : "Bewegung aus") + '</button><span class="hkb-muted">Tippen fügt das Emoji an der Cursorposition ein.</span></div>';
        view.querySelector("#" + id + "-emoji-search").oninput = function (event) {
          query = event.target.value;
          drawEmoji();
          var input = view.querySelector("#" + id + "-emoji-search");
          input.focus();
          input.setSelectionRange(query.length, query.length);
        };
        view.querySelectorAll("[data-category]").forEach(function (button) {
          button.onclick = function () { state.emojiCategory = button.dataset.category; persistState(); drawEmoji(); };
        });
        view.querySelector("[data-fav-filter]").onclick = function () { onlyFavorites = !onlyFavorites; drawEmoji(); };
        view.querySelector("[data-motion]").onclick = function () { state.motion = !state.motion; persistState(); drawEmoji(); };
        view.querySelectorAll("[data-favorite]").forEach(function (button) {
          button.onclick = function () { toggleFavorite(button.dataset.favorite); drawEmoji(); };
        });
        view.querySelectorAll("[data-emoji]").forEach(function (button) {
          button.onclick = function () {
            var item = EMOJI.find(function (entry) { return entry.id === button.dataset.emoji; });
            if (!item) return;
            insert(item.e);
            addRecent(item.id);
            statusText(item.name + " eingefügt.");
          };
        });
      }

      root.querySelectorAll("[data-tab]").forEach(function (button) {
        button.onclick = function () { setTab(button.dataset.tab); if (activeView === "emoji") drawEmoji(); };
      });
      root.querySelectorAll("[data-action]").forEach(function (button) {
        button.onclick = function () {
          var action = button.dataset.action;
          if (action === "clear") { textarea.value = ""; textarea.focus(); statusText("Text geleert."); }
          else if (action === "copy") {
            if (!textarea.value) { statusText("Das Textfeld ist leer."); return; }
            if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
              global.navigator.clipboard.writeText(textarea.value).then(function () { statusText("Text kopiert."); }).catch(function () {
                textarea.select(); global.document.execCommand("copy"); statusText("Text zum Kopieren markiert.");
              });
            } else {
              textarea.select(); try { global.document.execCommand("copy"); } catch (error) {}
              statusText("Text zum Kopieren markiert.");
            }
          } else if (action === "download") {
            var blob = new Blob([textarea.value], { type: "text/plain;charset=utf-8" });
            var url = URL.createObjectURL(blob), link = global.document.createElement("a");
            link.href = url; link.download = "haldo-text.txt"; link.click();
            global.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
            statusText("Textdatei erstellt.");
          }
        };
      });
      setTab(activeView);
      drawKeyboard();
      drawEmoji();
    }, 60);
  }

  H.KeyboardStudio = { version:"2.3.0", layouts:Object.keys(LAYOUTS), emojiCount:EMOJI.length, yezidiLetterCount:yezidiLetters.length, yezidiHistoricalLetterCount:yezidiHistoricalLetters.length, yezidiCombiningMarkCount:yezidiCombiningMarks.length, open:openKeyboard };
  H["keyboard-pro"] = { open:openKeyboard };
  console.info("[HalDo Keyboard Studio] v2.3.0 · 13 Sprach-/Schriftlayouts · Unicode-Êzîdî-Eingabe · lebendiges Emoji-Studio; historische Inhalte liegen in HalDo Êzîdî Pro Max.");
})(window);

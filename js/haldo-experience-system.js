/* ============================================================
   HALDO EXPERIENCE SYSTEM — v1.0.0
   Unified visual presets, compact shell chrome, spacious windows,
   and a shared living-photo companion entry point.
   Reuses HalDo.LivingAvatar, LivingIdentity and Theme APIs.
   The original logo.png remains untouched.
   ============================================================ */
(function (window, document) {
  "use strict";
  if (window.HalDoExperienceSystemLoaded) return;
  window.HalDoExperienceSystemLoaded = true;

  var H = window.HalDo = window.HalDo || {};
  var STYLE_ID = "haldo-experience-system-styles-v1";
  var OVERLAY_ID = "haldo-display-overlay";
  var PREF_KEY = "haldo_experience_system_v1";
  var DEFAULTS = { style: "cosmos", density: "compact", windowFill: "roomy", windowDock: "floating", windowRail: "left", fontFamily: "system", fontSize: "normal", menuSize: "normal", iconSize: "normal", accentColor: "" };
  var FONT_FAMILIES = { system:"-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif", arial:"Arial,Helvetica,sans-serif", serif:"Georgia,Times New Roman,serif", mono:"ui-monospace,SFMono-Regular,Consolas,monospace" };
  var FONT_SIZES = { small:"13px", normal:"14px", large:"16px", xlarge:"18px" };

  var PRESETS = {
    cosmos: ["Kosmos Glass","🌌","Kosmisches Glas, klare Leuchtkanten und tiefe Ebenen."],
    aurora: ["Aurora Hologramm","💠","Hologrammflächen mit sanften Aurora-Verläufen."],
    studio: ["Studio Pro","◼️","Ruhige Profi-Oberfläche mit sauberen Arbeitsflächen."],
    gold: ["Golden Angel","✨","Warme Goldakzente und elegante Lichtwirkung."],
    cyborg: ["Cyborg Neon","🦾","Technische Magenta-Cyan-Kanten und Maschinenlook."],
    minimal: ["Minimal Focus","◻️","Flache, ruhige Oberfläche für konzentriertes Arbeiten."],
    light: ["Light Professional","☀️","Helle Arbeitsflächen mit klaren Rändern."],
    glass: ["Crystal Glass","◇","Kristallklares, dunkles Glas mit transparenter Tiefe und cyanfarbenen Lichtkanten."],
    glassLight: ["Glass Light","☼","Helles Milchglas mit hoher Transparenz, weichen Schatten und gut lesbarer dunkler Schrift."],
    ocean: ["Ocean Glass","🌊","Tiefes Ozeanblau mit türkisfarbenen Glasflächen und kühlen Lichtreflexen."],
    rose: ["Rose Titanium","🌸","Modernes Roséglas mit Magenta-Akzenten und sanften Metallreflexen."]
  };
  /* Per-app visual tokens mirror the existing global presets. They are
     applied only to the selected window, never to the document or other apps. */
  var STYLE_TOKENS = {
    cosmos:{accent:"#48d9ff",surface:"rgba(7,18,42,.88)",chrome:"rgba(5,12,30,.82)",line:"rgba(88,190,255,.28)",shadow:"0 18px 56px rgba(0,0,0,.42)",radius:"18px",glow:"0 0 22px rgba(0,190,255,.18)",text:"#eaf6ff",muted:"#9bb6d1",page:"#030917"},
    aurora:{accent:"#75f0dc",surface:"rgba(7,24,40,.86)",chrome:"rgba(5,21,34,.86)",line:"rgba(102,234,222,.30)",shadow:"0 18px 54px rgba(0,0,0,.36),0 0 30px rgba(79,222,210,.16)",radius:"22px",glow:"0 0 26px rgba(79,222,210,.20)",text:"#e9fffc",muted:"#a7d6d2",page:"#04151d"},
    studio:{accent:"#86b9ff",surface:"rgba(20,29,44,.97)",chrome:"rgba(12,20,34,.96)",line:"rgba(150,180,220,.22)",shadow:"0 14px 42px rgba(0,0,0,.34)",radius:"12px",glow:"none",text:"#f1f5fb",muted:"#a5b4ca",page:"#0b1220"},
    gold:{accent:"#f4d28a",surface:"rgba(27,22,18,.96)",chrome:"rgba(22,18,15,.94)",line:"rgba(244,210,138,.30)",shadow:"0 18px 52px rgba(0,0,0,.42),0 0 24px rgba(244,210,138,.10)",radius:"18px",glow:"0 0 22px rgba(244,210,138,.15)",text:"#fff5df",muted:"#d0bd9b",page:"#100d09"},
    cyborg:{accent:"#ff7bd5",surface:"rgba(25,12,39,.94)",chrome:"rgba(18,9,30,.94)",line:"rgba(255,123,213,.30)",shadow:"0 18px 54px rgba(0,0,0,.44),0 0 26px rgba(255,80,190,.15)",radius:"16px",glow:"0 0 25px rgba(255,80,190,.19)",text:"#fff0fb",muted:"#d3a9c8",page:"#100817"},
    minimal:{accent:"#9bb4cc",surface:"rgba(22,28,38,.98)",chrome:"rgba(15,21,31,.98)",line:"rgba(170,190,215,.15)",shadow:"0 12px 32px rgba(0,0,0,.28)",radius:"10px",glow:"none",text:"#edf2f8",muted:"#a8b3c2",page:"#101722"},
    light:{accent:"#176fc1",surface:"rgba(255,255,255,.98)",chrome:"rgba(246,249,253,.97)",line:"rgba(54,85,125,.18)",shadow:"0 16px 42px rgba(35,55,80,.15)",radius:"14px",glow:"none",text:"#17243a",muted:"#5b6d84",page:"#edf2f8"},
    glass:{accent:"#81e7ff",surface:"rgba(8,24,44,.48)",chrome:"rgba(8,25,48,.46)",line:"rgba(148,230,255,.52)",shadow:"0 22px 64px rgba(0,0,0,.32),0 0 28px rgba(85,210,255,.16)",radius:"20px",glow:"0 0 28px rgba(90,220,255,.20)",text:"#ecfbff",muted:"#b6d5e0",page:"#071522"},
    glassLight:{accent:"#3d82b7",surface:"rgba(247,252,255,.68)",chrome:"rgba(239,248,255,.62)",line:"rgba(65,130,180,.28)",shadow:"0 20px 56px rgba(38,75,105,.17)",radius:"20px",glow:"0 0 22px rgba(80,145,190,.12)",text:"#183047",muted:"#526d82",page:"#dceaf5"},
    ocean:{accent:"#39c7d7",surface:"rgba(2,34,54,.78)",chrome:"rgba(3,43,65,.72)",line:"rgba(75,220,230,.34)",shadow:"0 20px 56px rgba(0,0,0,.34),0 0 26px rgba(30,190,220,.16)",radius:"18px",glow:"0 0 24px rgba(30,190,220,.18)",text:"#e9fcff",muted:"#a8d7e0",page:"#031b2c"},
    rose:{accent:"#ff8cb8",surface:"rgba(54,22,44,.78)",chrome:"rgba(43,15,37,.74)",line:"rgba(255,155,204,.34)",shadow:"0 20px 56px rgba(0,0,0,.34),0 0 24px rgba(255,110,180,.16)",radius:"18px",glow:"0 0 24px rgba(255,110,180,.18)",text:"#fff0f8",muted:"#d9b3c9",page:"#1a0d19"}
  };
  var WINDOW_STYLE_PROPERTIES = [
    "--haldo-style-accent","--haldo-style-surface","--haldo-style-chrome","--haldo-style-line",
    "--haldo-style-shadow","--haldo-style-radius","--haldo-style-glow","--haldo-style-text","--haldo-style-muted","--haldo-style-page",
    "--accent","--accent2","--accent3","--p1","--p2","--p3","--border","--border-soft","--glow",
    "--text","--text-dim","--text-mute","--glass","--glass2","--bg"
  ];
  var ROLES = [
    ["ai","HalDo AI","🧠","Persönlicher KI-Begleiter"],
    ["ki","HalDo KI","✨","Intelligente Assistenz"],
    ["jarvis","Jarvis","🎙️","Sprach- und Systemassistent"],
    ["cyborg","Cyborg","🦾","Mensch und Technik"],
    ["robot","Roboter","🤖","Technologische Rolle"],
    ["hologram","Hologramm","💠","Holografische Darstellung"]
  ];

  function readPrefs() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(PREF_KEY) || "{}");
      var appOverrides = saved.appOverrides && typeof saved.appOverrides === "object" && !Array.isArray(saved.appOverrides) ? saved.appOverrides : {};
      var cleanOverrides = {};
      Object.keys(appOverrides).forEach(function (key) {
        if (!/^[a-z0-9][a-z0-9._:-]{0,95}$/i.test(key)) return;
        var item = appOverrides[key];
        if (!item || typeof item !== "object" || Array.isArray(item)) return;
        var clean = {};
        if (item.style === "global" || Object.prototype.hasOwnProperty.call(PRESETS, item.style)) clean.style = item.style;
        if (item.density === "global" || item.density === "compact" || item.density === "comfortable") clean.density = item.density;
        if (item.windowFill === "global" || item.windowFill === "compact" || item.windowFill === "roomy" || item.windowFill === "balanced" || item.windowFill === "focus") clean.windowFill = item.windowFill;
        if (item.fontFamily === "global" || Object.prototype.hasOwnProperty.call(FONT_FAMILIES,item.fontFamily)) clean.fontFamily = item.fontFamily;
        if (item.fontSize === "global" || Object.prototype.hasOwnProperty.call(FONT_SIZES,item.fontSize)) clean.fontSize = item.fontSize;
        if (item.iconSize === "global" || item.iconSize === "small" || item.iconSize === "normal" || item.iconSize === "large") clean.iconSize = item.iconSize;
        if (typeof item.accentColor === "string" && /^#[0-9a-f]{6}$/i.test(item.accentColor)) clean.accentColor = item.accentColor.toLowerCase();
        if (item.windowDock === "global" || item.windowDock === "floating" || item.windowDock === "left" || item.windowDock === "right") clean.windowDock = item.windowDock;
        if (item.windowRail === "global" || item.windowRail === "left" || item.windowRail === "right") clean.windowRail = item.windowRail;
        if (Object.keys(clean).length) cleanOverrides[key] = clean;
      });
      return {
        style: Object.prototype.hasOwnProperty.call(PRESETS, saved.style) ? saved.style : DEFAULTS.style,
        density: saved.density === "comfortable" ? "comfortable" : "compact",
        windowFill: ["compact","balanced","focus"].indexOf(saved.windowFill) >= 0 ? saved.windowFill : "roomy",
        windowDock: saved.windowDock === "left" || saved.windowDock === "right" ? saved.windowDock : DEFAULTS.windowDock,
        windowRail: saved.windowRail === "right" ? "right" : DEFAULTS.windowRail,
        fontFamily: Object.prototype.hasOwnProperty.call(FONT_FAMILIES,saved.fontFamily) ? saved.fontFamily : DEFAULTS.fontFamily,
        fontSize: Object.prototype.hasOwnProperty.call(FONT_SIZES,saved.fontSize) ? saved.fontSize : DEFAULTS.fontSize,
        menuSize: ["compact","normal","large"].indexOf(saved.menuSize) >= 0 ? saved.menuSize : DEFAULTS.menuSize,
        iconSize: ["small","normal","large"].indexOf(saved.iconSize) >= 0 ? saved.iconSize : DEFAULTS.iconSize,
        accentColor: typeof saved.accentColor === "string" && /^#[0-9a-f]{6}$/i.test(saved.accentColor) ? saved.accentColor.toLowerCase() : "",
        appOverrides: cleanOverrides
      };
    } catch (error) { return {style:DEFAULTS.style,density:DEFAULTS.density,windowFill:DEFAULTS.windowFill,windowDock:DEFAULTS.windowDock,windowRail:DEFAULTS.windowRail,fontFamily:DEFAULTS.fontFamily,fontSize:DEFAULTS.fontSize,menuSize:DEFAULTS.menuSize,iconSize:DEFAULTS.iconSize,accentColor:"",appOverrides:{}}; }
  }
  var APP_MENU_REGISTRY = Object.create(null);
  var settings = readPrefs();

  function savePrefs() {
    try { window.localStorage.setItem(PREF_KEY, JSON.stringify(settings)); return true; }
    catch (error) { console.warn("[HalDo Experience] Anzeige-Einstellungen nicht dauerhaft speicherbar.", error); return false; }
  }

  function injectStyles() {
    var style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = [
      ":root{--haldo-topbar-core:52px;--haldo-bottombar-core:58px;--haldo-safe-top:env(safe-area-inset-top,0px);--haldo-safe-bottom:env(safe-area-inset-bottom,0px);--haldo-work-top:calc(var(--haldo-topbar-core) + var(--haldo-safe-top));--haldo-work-bottom:calc(var(--haldo-bottombar-core) + var(--haldo-safe-bottom));--haldo-style-accent:#48d9ff;--haldo-style-surface:rgba(7,18,42,.88);--haldo-style-chrome:rgba(5,12,30,.82);--haldo-style-line:rgba(88,190,255,.28);--haldo-style-shadow:0 18px 56px rgba(0,0,0,.42);--haldo-style-radius:18px;--haldo-style-glow:0 0 22px rgba(0,190,255,.18);--haldo-style-text:#eaf6ff;--haldo-style-muted:#9bb6d1;--haldo-style-page:#030917}",
      "body[data-haldo-density=comfortable]{--haldo-topbar-core:56px;--haldo-bottombar-core:66px}",
      "body[data-haldo-style=aurora]{--haldo-style-accent:#75f0dc;--haldo-style-surface:rgba(7,24,40,.86);--haldo-style-chrome:rgba(5,21,34,.86);--haldo-style-line:rgba(102,234,222,.30);--haldo-style-shadow:0 18px 54px rgba(0,0,0,.36),0 0 30px rgba(79,222,210,.16);--haldo-style-radius:22px;--haldo-style-glow:0 0 26px rgba(79,222,210,.20);--haldo-style-text:#e9fffc;--haldo-style-muted:#a7d6d2;--haldo-style-page:#04151d}",
      "body[data-haldo-style=studio]{--haldo-style-accent:#86b9ff;--haldo-style-surface:rgba(20,29,44,.97);--haldo-style-chrome:rgba(12,20,34,.96);--haldo-style-line:rgba(150,180,220,.22);--haldo-style-shadow:0 14px 42px rgba(0,0,0,.34);--haldo-style-radius:12px;--haldo-style-glow:none;--haldo-style-text:#f1f5fb;--haldo-style-muted:#a5b4ca;--haldo-style-page:#0b1220}",
      "body[data-haldo-style=gold]{--haldo-style-accent:#f4d28a;--haldo-style-surface:rgba(27,22,18,.96);--haldo-style-chrome:rgba(22,18,15,.94);--haldo-style-line:rgba(244,210,138,.30);--haldo-style-shadow:0 18px 52px rgba(0,0,0,.42),0 0 24px rgba(244,210,138,.10);--haldo-style-radius:18px;--haldo-style-glow:0 0 22px rgba(244,210,138,.15);--haldo-style-text:#fff5df;--haldo-style-muted:#d0bd9b;--haldo-style-page:#100d09}",
      "body[data-haldo-style=cyborg]{--haldo-style-accent:#ff7bd5;--haldo-style-surface:rgba(25,12,39,.94);--haldo-style-chrome:rgba(18,9,30,.94);--haldo-style-line:rgba(255,123,213,.30);--haldo-style-shadow:0 18px 54px rgba(0,0,0,.44),0 0 26px rgba(255,80,190,.15);--haldo-style-radius:16px;--haldo-style-glow:0 0 25px rgba(255,80,190,.19);--haldo-style-text:#fff0fb;--haldo-style-muted:#d3a9c8;--haldo-style-page:#100817}",
      "body[data-haldo-style=minimal]{--haldo-style-accent:#9bb4cc;--haldo-style-surface:rgba(22,28,38,.98);--haldo-style-chrome:rgba(15,21,31,.98);--haldo-style-line:rgba(170,190,215,.15);--haldo-style-shadow:0 12px 32px rgba(0,0,0,.28);--haldo-style-radius:10px;--haldo-style-glow:none;--haldo-style-text:#edf2f8;--haldo-style-muted:#a8b3c2;--haldo-style-page:#101722}",
      "body[data-haldo-style=light]{--haldo-style-accent:#176fc1;--haldo-style-surface:rgba(255,255,255,.98);--haldo-style-chrome:rgba(246,249,253,.97);--haldo-style-line:rgba(54,85,125,.18);--haldo-style-shadow:0 16px 42px rgba(35,55,80,.15);--haldo-style-radius:14px;--haldo-style-glow:none;--haldo-style-text:#17243a;--haldo-style-muted:#5b6d84;--haldo-style-page:#edf2f8}",
      "body[data-haldo-style=glass]{--haldo-style-accent:#81e7ff;--haldo-style-surface:rgba(8,24,44,.48);--haldo-style-chrome:rgba(8,25,48,.46);--haldo-style-line:rgba(148,230,255,.52);--haldo-style-shadow:0 22px 64px rgba(0,0,0,.32),0 0 28px rgba(85,210,255,.16);--haldo-style-radius:20px;--haldo-style-glow:0 0 28px rgba(90,220,255,.20);--haldo-style-text:#ecfbff;--haldo-style-muted:#b6d5e0;--haldo-style-page:#071522}",
      "body[data-haldo-style=glassLight]{--haldo-style-accent:#3d82b7;--haldo-style-surface:rgba(247,252,255,.68);--haldo-style-chrome:rgba(239,248,255,.62);--haldo-style-line:rgba(65,130,180,.28);--haldo-style-shadow:0 20px 56px rgba(38,75,105,.17);--haldo-style-radius:20px;--haldo-style-glow:0 0 22px rgba(80,145,190,.12);--haldo-style-text:#183047;--haldo-style-muted:#526d82;--haldo-style-page:#dceaf5}",
      "body[data-haldo-style=ocean]{--haldo-style-accent:#39c7d7;--haldo-style-surface:rgba(2,34,54,.78);--haldo-style-chrome:rgba(3,43,65,.72);--haldo-style-line:rgba(75,220,230,.34);--haldo-style-shadow:0 20px 56px rgba(0,0,0,.34),0 0 26px rgba(30,190,220,.16);--haldo-style-radius:18px;--haldo-style-glow:0 0 24px rgba(30,190,220,.18);--haldo-style-text:#e9fcff;--haldo-style-muted:#a8d7e0;--haldo-style-page:#031b2c}",
      "body[data-haldo-style=rose]{--haldo-style-accent:#ff8cb8;--haldo-style-surface:rgba(54,22,44,.78);--haldo-style-chrome:rgba(43,15,37,.74);--haldo-style-line:rgba(255,155,204,.34);--haldo-style-shadow:0 20px 56px rgba(0,0,0,.34),0 0 24px rgba(255,110,180,.16);--haldo-style-radius:18px;--haldo-style-glow:0 0 24px rgba(255,110,180,.18);--haldo-style-text:#fff0f8;--haldo-style-muted:#d9b3c9;--haldo-style-page:#1a0d19}",
      "body[data-haldo-style=glass] #topbar,body[data-haldo-style=glass] #sidebar,body[data-haldo-style=glass] #bottombar,body[data-haldo-style=glass] #winLayer .window,body[data-haldo-style=glass] #winLayer .win-pro,body[data-haldo-style=ocean] #topbar,body[data-haldo-style=ocean] #sidebar,body[data-haldo-style=ocean] #bottombar,body[data-haldo-style=ocean] #winLayer .window,body[data-haldo-style=ocean] #winLayer .win-pro,body[data-haldo-style=rose] #topbar,body[data-haldo-style=rose] #sidebar,body[data-haldo-style=rose] #bottombar,body[data-haldo-style=rose] #winLayer .window,body[data-haldo-style=rose] #winLayer .win-pro{backdrop-filter:blur(26px) saturate(1.45);-webkit-backdrop-filter:blur(26px) saturate(1.45)}body[data-haldo-style=glassLight] #topbar,body[data-haldo-style=glassLight] #sidebar,body[data-haldo-style=glassLight] #bottombar,body[data-haldo-style=glassLight] #winLayer .window,body[data-haldo-style=glassLight] #winLayer .win-pro{backdrop-filter:blur(30px) saturate(1.35);-webkit-backdrop-filter:blur(30px) saturate(1.35)}body[data-haldo-style=glassLight] #haldo-display-overlay,body[data-haldo-style=glassLight] #haldo-display-panel{color:#183047}",
      "#winLayer .window[data-haldo-app-style=glass],#winLayer .win-pro[data-haldo-app-style=glass],#winLayer .window[data-haldo-app-style=glassLight],#winLayer .win-pro[data-haldo-app-style=glassLight],#winLayer .window[data-haldo-app-style=ocean],#winLayer .win-pro[data-haldo-app-style=ocean],#winLayer .window[data-haldo-app-style=rose],#winLayer .win-pro[data-haldo-app-style=rose]{backdrop-filter:blur(28px) saturate(1.45);-webkit-backdrop-filter:blur(28px) saturate(1.45)}#winLayer .window[data-haldo-app-style=glassLight],#winLayer .win-pro[data-haldo-app-style=glassLight]{color:#183047}",
      "body[data-haldo-style]{--accent:var(--haldo-style-accent);--accent2:var(--haldo-style-accent);--accent3:var(--haldo-style-accent);--p1:var(--haldo-style-accent);--p2:var(--haldo-style-accent);--p3:var(--haldo-style-accent);--border:var(--haldo-style-line);--border-soft:1px solid var(--haldo-style-line);--glow:var(--haldo-style-glow);--text:var(--haldo-style-text);--text-dim:var(--haldo-style-muted);--text-mute:var(--haldo-style-muted);color:var(--haldo-style-text)}body[data-haldo-style=light]{background:var(--haldo-style-page)}",
      "#topbar{height:calc(var(--haldo-topbar-core) + var(--haldo-safe-top));min-height:calc(var(--haldo-topbar-core) + var(--haldo-safe-top));padding-top:var(--haldo-safe-top);background:var(--haldo-style-chrome);border-bottom:1px solid var(--haldo-style-line)}",
      "#topbar-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#topbar-actions{align-items:center;gap:6px;min-width:0}",
      "body[data-haldo-font-family=system]{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif}body[data-haldo-font-family=arial]{font-family:Arial,Helvetica,sans-serif}body[data-haldo-font-family=serif]{font-family:Georgia,Times New Roman,serif}body[data-haldo-font-family=mono]{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}",
      "#winLayer .window,#winLayer .win-pro{font-family:var(--haldo-ui-font-family,inherit)}#winLayer .window .win-body,#winLayer .win-pro .win-body-pro{font-size:var(--haldo-ui-font-size,14px)}",
      "body[data-haldo-font-size=small] #winLayer .window .win-body,body[data-haldo-font-size=small] #winLayer .win-pro .win-body-pro{font-size:13px!important}body[data-haldo-font-size=normal] #winLayer .window .win-body,body[data-haldo-font-size=normal] #winLayer .win-pro .win-body-pro{font-size:14px!important}body[data-haldo-font-size=large] #winLayer .window .win-body,body[data-haldo-font-size=large] #winLayer .win-pro .win-body-pro{font-size:16px!important}body[data-haldo-font-size=xlarge] #winLayer .window .win-body,body[data-haldo-font-size=xlarge] #winLayer .win-pro .win-body-pro{font-size:18px!important}",
      "body[data-haldo-menu-size=compact] #sidebar{width:176px!important}body[data-haldo-menu-size=normal] #sidebar{width:204px!important}body[data-haldo-menu-size=large] #sidebar{width:236px!important}body[data-haldo-menu-size=compact] #sidebar .side-item{min-height:36px;padding:7px 8px;font-size:12px}body[data-haldo-menu-size=large] #sidebar .side-item{min-height:52px;padding:12px 12px;font-size:15px}",
      "body[data-haldo-icon-size=small] .app-tile .ico,body[data-haldo-icon-size=small] #sidebar .side-item .icon{font-size:24px!important}body[data-haldo-icon-size=normal] .app-tile .ico{font-size:32px!important}body[data-haldo-icon-size=large] .app-tile .ico{font-size:42px!important}body[data-haldo-icon-size=large] #sidebar .side-item .icon{font-size:26px!important}",
      "#winLayer .window[data-haldo-app-font-family=arial],#winLayer .win-pro[data-haldo-app-font-family=arial]{font-family:Arial,Helvetica,sans-serif!important}#winLayer .window[data-haldo-app-font-family=serif],#winLayer .win-pro[data-haldo-app-font-family=serif]{font-family:Georgia,Times New Roman,serif!important}#winLayer .window[data-haldo-app-font-family=mono],#winLayer .win-pro[data-haldo-app-font-family=mono]{font-family:ui-monospace,SFMono-Regular,Consolas,monospace!important}#winLayer .window[data-haldo-app-font-family=system],#winLayer .win-pro[data-haldo-app-font-family=system]{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif!important}",
      "#winLayer .window[data-haldo-app-font-size=small] .win-body,#winLayer .win-pro[data-haldo-app-font-size=small] .win-body-pro{font-size:13px!important}#winLayer .window[data-haldo-app-font-size=normal] .win-body,#winLayer .win-pro[data-haldo-app-font-size=normal] .win-body-pro{font-size:14px!important}#winLayer .window[data-haldo-app-font-size=large] .win-body,#winLayer .win-pro[data-haldo-app-font-size=large] .win-body-pro{font-size:16px!important}#winLayer .window[data-haldo-app-font-size=xlarge] .win-body,#winLayer .win-pro[data-haldo-app-font-size=xlarge] .win-body-pro{font-size:18px!important}",
      "#winLayer .window[data-haldo-app-icon-size=small] .win-body .ico,#winLayer .win-pro[data-haldo-app-icon-size=small] .win-body-pro .ico{font-size:24px!important}#winLayer .window[data-haldo-app-icon-size=large] .win-body .ico,#winLayer .win-pro[data-haldo-app-icon-size=large] .win-body-pro .ico{font-size:42px!important}",
      "#topbar .top-icon{width:44px;height:44px;min-width:44px;min-height:44px;border-radius:13px;border:1px solid var(--haldo-style-line);background:color-mix(in srgb,var(--haldo-style-accent) 10%,transparent)}",
      "#winLayer .hdx-app-persona-photo{display:block;width:44px;height:44px;flex:0 0 44px;object-fit:cover;object-position:center 28%;border-radius:50%;border:1px solid var(--haldo-style-accent);box-shadow:0 0 14px color-mix(in srgb,var(--haldo-style-accent) 34%,transparent);pointer-events:none}",
      "#bottombar{height:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;overflow:hidden!important;pointer-events:none;background:transparent}",
      "#bottombar .bottom-btn{display:none!important}",
      "#sidebar{top:calc(var(--haldo-topbar-core) + var(--haldo-safe-top));bottom:0!important;width:204px;padding:9px;background:var(--haldo-style-chrome);border-right:1px solid var(--haldo-style-line)}",
      "#sidebar .side-item{min-height:42px;padding:9px 10px;border-radius:12px}#sidebar .side-item:hover,#sidebar .side-item:focus-visible{transform:none}",
      "#winLayer{position:fixed;inset:0;z-index:180;pointer-events:none}#winLayer .window,#winLayer .win-pro{box-sizing:border-box;max-width:calc(100vw - 16px);max-height:calc(100dvh - var(--haldo-work-top) - var(--haldo-work-bottom) - 16px);border:1px solid var(--haldo-style-line);border-radius:var(--haldo-style-radius);background:var(--haldo-style-surface);color:var(--haldo-style-text);box-shadow:var(--haldo-style-shadow),var(--haldo-style-glow);--accent:var(--haldo-style-accent);--border:var(--haldo-style-line);--text:var(--haldo-style-text)}",
      "#winLayer .window.active,#winLayer .win-pro.active{border-color:var(--haldo-style-accent);box-shadow:var(--haldo-style-shadow),var(--haldo-style-glow)}#winLayer .window[data-haldo-dock-active=left],#winLayer .win-pro[data-haldo-dock-active=left]{border-left:3px solid var(--haldo-style-accent)}#winLayer .window[data-haldo-dock-active=right],#winLayer .win-pro[data-haldo-dock-active=right]{border-right:3px solid var(--haldo-style-accent)}#winLayer .window .win-header,#winLayer .win-pro .win-header-pro{min-height:48px;padding:5px 8px;background:linear-gradient(110deg,color-mix(in srgb,var(--haldo-style-accent) 16%,transparent),color-mix(in srgb,var(--haldo-style-accent) 4%,transparent));border-bottom:1px solid var(--haldo-style-line);gap:6px}",
      "#winLayer .window .win-title,#winLayer .win-pro .win-title-pro{font-size:13px;letter-spacing:.01em;color:var(--haldo-style-text)}#winLayer .window .win-btn,#winLayer .win-pro .wc-btn{display:inline-flex;align-items:center;justify-content:center;width:40px;min-width:40px;height:40px;min-height:40px;padding:0;border-radius:10px;border:1px solid var(--haldo-style-line);background:color-mix(in srgb,var(--haldo-style-accent) 10%,transparent);color:var(--haldo-style-text);font:inherit;cursor:pointer}",
      "#winLayer .window .win-body,#winLayer .win-pro .win-body-pro{flex:1 1 auto;min-width:0;min-height:0;padding:clamp(10px,1.15vw,18px);overflow:auto;overscroll-behavior:contain;color:var(--haldo-style-text);--accent:var(--haldo-style-accent);--accent2:var(--haldo-style-accent);--accent3:var(--haldo-style-accent);--border:var(--haldo-style-line);--text:var(--haldo-style-text);--text-dim:var(--haldo-style-muted);--text-mute:var(--haldo-style-muted);--glass:var(--haldo-style-surface);--glass2:var(--haldo-style-surface);--bg:var(--haldo-style-page)}",
      "#winLayer .window .win-body .card,#winLayer .win-pro .win-body-pro .card,#winLayer .window .win-body .hdx-card,#winLayer .win-pro .win-body-pro .hdx-card,#winLayer .window .win-body .hdp153-card,#winLayer .win-pro .win-body-pro .hdp153-card,#winLayer .window .win-body .hdp154-panel,#winLayer .win-pro .win-body-pro .hdp154-panel,#winLayer .window .win-body .hdp155-panel,#winLayer .win-pro .win-body-pro .hdp155-panel,#winLayer .window .win-body .hdp157-panel,#winLayer .win-pro .win-body-pro .hdp157-panel{border-radius:calc(var(--haldo-style-radius) - 3px)}",
      "#winLayer .window .win-body .card,#winLayer .win-pro .win-body-pro .card{color:var(--haldo-style-text);border-color:var(--haldo-style-line);background:color-mix(in srgb,var(--haldo-style-accent) 5%,var(--haldo-style-surface));box-shadow:0 10px 24px rgba(0,0,0,.12)}",
      "#winLayer .window .win-body .chat-log,#winLayer .win-pro .win-body-pro .chat-log{flex:1 1 auto;min-height:120px;max-height:none;overflow:auto;border:1px solid var(--haldo-style-line);border-radius:14px;background:color-mix(in srgb,var(--haldo-style-accent) 5%,var(--haldo-style-surface));padding:12px}",
      "#chat-log{flex:1 1 auto;min-height:0;max-height:none!important;max-block-size:none!important;overflow:auto;overscroll-behavior:contain}",
      "#winLayer .window .win-body .msg,#winLayer .win-pro .win-body-pro .msg{max-width:min(86%,680px);border-radius:15px;padding:10px 13px;color:var(--haldo-style-text);line-height:1.55;overflow-wrap:anywhere}",
      "#winLayer .window .win-body .msg.ai,#winLayer .win-pro .win-body-pro .msg.ai{border:1px solid var(--haldo-style-line);background:color-mix(in srgb,var(--haldo-style-accent) 12%,var(--haldo-style-surface))}",
      "#winLayer .window .win-body .msg.user,#winLayer .win-pro .win-body-pro .msg.user{border:1px solid var(--haldo-style-line);background:color-mix(in srgb,var(--haldo-style-accent) 22%,var(--haldo-style-surface))}",
      "#winLayer .window .win-body .chat-input,#winLayer .win-pro .win-body-pro .chat-input{display:flex;align-items:center;gap:8px;padding:9px;border:1px solid var(--haldo-style-line);border-radius:15px;background:var(--haldo-style-chrome)}",
      "#winLayer .window .win-body .chat-input input,#winLayer .win-pro .win-body-pro .chat-input input{min-width:0;flex:1 1 auto;min-height:44px;background:var(--haldo-style-surface);border:1px solid var(--haldo-style-line);border-radius:11px;color:var(--haldo-style-text);padding:10px 12px}",
      "#winLayer .window .win-body .chat-input input::placeholder,#winLayer .win-pro .win-body-pro .chat-input input::placeholder{color:var(--haldo-style-muted);opacity:.8}",
      "#winLayer .window .win-body .chat-input button,#winLayer .win-pro .win-body-pro .chat-input button{min-width:44px;min-height:44px;border-radius:11px}",
      "#winLayer .window .win-body input,#winLayer .window .win-body textarea,#winLayer .window .win-body select,#winLayer .win-pro .win-body-pro input,#winLayer .win-pro .win-body-pro textarea,#winLayer .win-pro .win-body-pro select{max-width:100%;min-width:0}",
      "#winLayer .window .win-body :focus-visible,#topbar :focus-visible,#bottombar :focus-visible,#sidebar :focus-visible{outline:2px solid var(--haldo-style-accent);outline-offset:2px}",
      ".hdx-living-trigger{position:relative;overflow:visible;padding:3px!important;border-radius:50%!important;background:transparent!important;border:1px solid var(--haldo-style-line)!important}",
      "#topbar .top-icon.hdx-living-trigger{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;flex:0 0 44px;display:flex;align-items:center;justify-content:center}",
      ".hdx-living-trigger img{position:relative!important;inset:auto!important;width:32px!important;height:32px!important;min-width:32px!important;max-width:32px!important;min-height:32px!important;max-height:32px!important;display:block;flex:0 0 32px;pointer-events:none!important;border-radius:50%;object-fit:cover;object-position:50% 28%;border:1px solid color-mix(in srgb,var(--haldo-style-accent) 70%,white);animation:hdx-living-breathe 4.8s ease-in-out infinite}",
      ".hdx-living-trigger:after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1px solid color-mix(in srgb,var(--haldo-style-accent) 56%,transparent);pointer-events:none;animation:hdx-living-ring 3.2s ease-out infinite}",
      ".hdx-living-trigger .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}",
      "@keyframes hdx-living-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-1px) scale(1.035)}}@keyframes hdx-living-ring{0%{opacity:.7;transform:scale(.94)}100%{opacity:0;transform:scale(1.22)}}",
      "#haldo-display-overlay{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top,0px)) 12px max(12px,env(safe-area-inset-bottom,0px));background:rgba(2,7,18,.72);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);color:var(--haldo-style-text)}#haldo-display-overlay.active{display:flex}",
      "#haldo-display-panel{width:min(940px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;border:1px solid var(--haldo-style-line);border-radius:calc(var(--haldo-style-radius) + 4px);background:var(--haldo-style-surface);box-shadow:var(--haldo-style-shadow),var(--haldo-style-glow);padding:clamp(14px,2vw,24px)}",
      ".hde-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}.hde-head h2{margin:0;font-size:clamp(18px,2.4vw,25px);color:var(--haldo-style-text)}.hde-head p{margin:5px 0 0;color:var(--haldo-style-muted);font-size:12px;line-height:1.5;max-width:620px}",
      ".hde-close{flex:0 0 42px;width:42px;height:42px;border:1px solid var(--haldo-style-line);border-radius:12px;background:transparent;color:inherit;font-size:24px;cursor:pointer}.hde-section{margin-top:18px}.hde-section h3{margin:0 0 9px;font-size:13px;letter-spacing:.04em}",
      ".hde-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.hde-style,.hde-persona,.hde-choice{min-width:0;text-align:left;color:inherit;cursor:pointer;border:1px solid var(--haldo-style-line);border-radius:13px;background:color-mix(in srgb,var(--haldo-style-accent) 7%,transparent);padding:11px;font:inherit;transition:transform .16s ease,border-color .16s ease,background .16s ease}",
      ".hde-style[aria-pressed=true],.hde-persona[aria-pressed=true],.hde-choice[aria-pressed=true]{border-color:var(--haldo-style-accent);box-shadow:inset 0 0 0 1px var(--haldo-style-accent),var(--haldo-style-glow);background:color-mix(in srgb,var(--haldo-style-accent) 15%,transparent)}",
      ".hde-style strong,.hde-persona strong{display:block;font-size:12px;margin-top:5px}.hde-style small,.hde-persona small{display:block;margin-top:4px;color:var(--haldo-style-muted);font-size:10px;line-height:1.4}.hde-style-icon{display:block;font-size:22px}.hde-style-swatch{display:block;width:100%;height:13px;margin-bottom:6px;border:1px solid var(--hde-preview-accent,var(--haldo-style-accent));border-radius:7px;background:var(--hde-preview-surface,var(--haldo-style-surface));box-shadow:inset 0 0 12px var(--hde-preview-accent,var(--haldo-style-accent))}",
      ".hde-choice-row{display:flex;flex-wrap:wrap;gap:8px}.hde-choice{min-height:42px;padding:9px 13px;font-size:11px;font-weight:800}.hde-controls-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;align-items:end}.hde-controls-grid label{display:flex;flex-direction:column;gap:5px;min-width:0;color:var(--haldo-style-muted);font-size:10px;font-weight:800}.hde-controls-grid select,.hde-controls-grid input[type=color]{width:100%;min-width:0;min-height:40px;padding:8px;border:1px solid var(--haldo-style-line);border-radius:9px;background:var(--haldo-style-chrome);color:var(--haldo-style-text);font:inherit}.hde-controls-grid input[type=color]{padding:4px}.hde-accent-control{grid-column:span 1}.hde-persona-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.hde-persona{display:flex;flex-direction:column;align-items:center;text-align:center;min-height:90px}.hde-persona-icon{font-size:22px}",
      ".hde-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:18px;padding-top:12px;border-top:1px solid var(--haldo-style-line)}.hde-note{color:var(--haldo-style-muted);font-size:10px;line-height:1.5}.hde-reset{border:1px solid var(--haldo-style-line);background:transparent;color:inherit;border-radius:11px;min-height:40px;padding:8px 12px;cursor:pointer;font:inherit;font-size:11px;font-weight:800}",
      "body[data-haldo-style=light] #haldo-display-overlay,body[data-haldo-style=light] #haldo-display-panel{color:#17243a}body[data-haldo-style=light] #topbar-title{color:#17243a;text-shadow:none}body[data-haldo-style=light] #sidebar .side-item{color:#17243a;background:rgba(23,60,100,.045);border-color:rgba(23,60,100,.15)}body[data-haldo-style=light] #bottombar .bottom-btn{color:#17243a}body[data-haldo-style=light] #winLayer .window .win-header,body[data-haldo-style=light] #winLayer .win-pro .win-header-pro{background:rgba(23,60,100,.06)}body[data-haldo-style=light] #winLayer .window .win-title,body[data-haldo-style=light] #winLayer .win-pro .win-title-pro{color:#17243a;text-shadow:none}body[data-haldo-style=light] #winLayer .window .win-btn,body[data-haldo-style=light] #winLayer .win-pro .wc-btn,body[data-haldo-style=light] #winLayer .window .win-body,body[data-haldo-style=light] #winLayer .win-pro .win-body-pro{color:#17243a}",
      "#winLayer .window[data-haldo-app-density=compact] .win-body,#winLayer .win-pro[data-haldo-app-density=compact] .win-body-pro{padding:7px!important}#winLayer .window[data-haldo-app-density=comfortable] .win-body,#winLayer .win-pro[data-haldo-app-density=comfortable] .win-body-pro{padding:18px!important}",
      "#winLayer .window[data-haldo-app-style=light] .win-header,#winLayer .win-pro[data-haldo-app-style=light] .win-header-pro{background:rgba(23,60,100,.06)}#winLayer .window[data-haldo-app-style=light] .win-title,#winLayer .win-pro[data-haldo-app-style=light] .win-title-pro{color:#17243a;text-shadow:none}#winLayer .window[data-haldo-app-style=light] .win-btn,#winLayer .win-pro[data-haldo-app-style=light] .wc-btn{color:#17243a}",
      "#winLayer .window[data-haldo-app-style] .win-body,#winLayer .win-pro[data-haldo-app-style] .win-body-pro{color:var(--haldo-style-text)}#winLayer .window[data-haldo-app-style] .win-title,#winLayer .win-pro[data-haldo-app-style] .win-title-pro{color:var(--haldo-style-text);text-shadow:none}#winLayer .window[data-haldo-app-style] .win-btn,#winLayer .win-pro[data-haldo-app-style] .wc-btn{color:var(--haldo-style-text)}#winLayer .window[data-haldo-app-style] .win-header,#winLayer .win-pro[data-haldo-app-style] .win-header-pro{background:linear-gradient(110deg,color-mix(in srgb,var(--haldo-style-accent) 16%,transparent),color-mix(in srgb,var(--haldo-style-accent) 4%,transparent))}",
      ".hde-app-settings-button{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:0 0 36px;width:36px;min-width:36px;height:36px;min-height:36px;padding:0;border:1px solid var(--haldo-style-line);border-radius:10px;background:color-mix(in srgb,var(--haldo-style-accent) 9%,transparent);color:var(--haldo-style-text);font:inherit;font-size:16px;cursor:pointer}",
      ".hde-app-settings-panel{position:absolute;top:54px;right:8px;z-index:90;width:min(330px,calc(100% - 16px));max-height:calc(100% - 64px);overflow:auto;padding:13px;border:1px solid var(--haldo-style-line);border-radius:15px;background:var(--haldo-style-surface);color:var(--haldo-style-text);box-shadow:var(--haldo-style-shadow);backdrop-filter:blur(16px)}.hde-app-settings-panel[hidden]{display:none!important}.hde-app-settings-panel h3{margin:0 0 5px;font-size:13px}.hde-app-settings-panel p{margin:0 0 10px;color:var(--haldo-style-muted);font-size:10px;line-height:1.45}.hde-app-settings-panel label{display:block;margin:10px 0 4px;font-size:10px;font-weight:800}.hde-app-settings-panel select{display:block;width:100%;min-height:38px;padding:8px 9px;border:1px solid var(--haldo-style-line);border-radius:9px;background:var(--haldo-style-chrome);color:var(--haldo-style-text);font:inherit;font-size:11px}.hde-app-settings-panel .hde-app-settings-actions{display:flex;justify-content:space-between;gap:7px;margin-top:12px}.hde-app-settings-panel button{min-height:36px;padding:7px 10px;border:1px solid var(--haldo-style-line);border-radius:9px;background:color-mix(in srgb,var(--haldo-style-accent) 10%,transparent);color:var(--haldo-style-text);font:inherit;font-size:10px;font-weight:800;cursor:pointer}",
      "body[data-haldo-style=light] #winLayer .window .hde-app-settings-panel,body[data-haldo-style=light] #winLayer .win-pro .hde-app-settings-panel{color:#17243a}",
      "@media(max-width:900px){.hde-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hde-persona-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:620px){.hde-controls-grid{grid-template-columns:1fr}.hde-accent-control{grid-column:auto}}",
      "@media(max-width:620px){#winLayer .hdx-app-persona-photo{width:36px;height:36px;flex-basis:36px}#winLayer .window,#winLayer .win-pro{max-width:none!important}#topbar-title{display:none}#topbar{justify-content:space-between;padding-left:8px;padding-right:8px}#topbar-actions{gap:4px}#topbar .top-icon{width:40px;min-width:40px;height:40px;min-height:40px}#sidebar{width:min(278px,86vw)}#bottombar{gap:5px;padding-left:7px;padding-right:7px}#bottombar .bottom-btn{flex:1;min-width:0;padding:4px 5px;font-size:12px}#winLayer .window,#winLayer .win-pro{border-radius:13px}#winLayer .window .win-body,#winLayer .win-pro .win-body-pro{padding:10px}#haldo-display-panel{padding:13px}.hde-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.hde-persona-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}",
      /* Shared compact horizontal window controls on the top edge. */
      "#winLayer .window[data-haldo-window-rail],#winLayer .win-pro[data-haldo-window-rail]{display:flex!important;flex-direction:column!important;min-width:280px;min-height:180px}",
      "#winLayer .window[data-haldo-window-rail][style*='display: none'],#winLayer .win-pro[data-haldo-window-rail][style*='display: none']{display:none!important}",
      "#winLayer .window[data-haldo-window-rail]>.win-header,#winLayer .win-pro[data-haldo-window-rail]>.win-header-pro,#winLayer .window[data-haldo-window-rail]>.titlebar{position:relative;display:flex!important;flex-direction:row!important;align-items:center;justify-content:space-between;gap:7px;width:100%;min-width:0;max-width:none;height:auto;min-height:44px;max-height:none;box-sizing:border-box;padding:5px 8px;overflow:visible;border-bottom:1px solid var(--haldo-style-line);cursor:move}",
      "#winLayer .window[data-haldo-window-rail] .win-title,#winLayer .win-pro[data-haldo-window-rail] .win-title-pro{order:1;flex:1 1 auto;min-width:0;min-height:0;width:auto;max-width:none;max-height:none;display:flex;align-items:center;justify-content:flex-start;writing-mode:horizontal-tb!important;transform:none!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left;font-size:13px;line-height:1.25}",
      "#winLayer .window[data-haldo-window-rail] .win-controls,#winLayer .win-pro[data-haldo-window-rail] .win-controls,#winLayer .window[data-haldo-window-rail] .hde-window-controls,#winLayer .win-pro[data-haldo-window-rail] .hde-window-controls{display:flex!important;flex-direction:row!important;align-items:center;justify-content:flex-start;gap:4px;flex:0 0 auto;width:auto;max-width:none;margin:0;order:2}",
      "#winLayer .window[data-haldo-window-rail=left] .win-controls,#winLayer .win-pro[data-haldo-window-rail=left] .win-controls,#winLayer .window[data-haldo-window-rail=left] .hde-window-controls,#winLayer .win-pro[data-haldo-window-rail=left] .hde-window-controls{order:-1;margin-right:6px;margin-left:0}#winLayer .window[data-haldo-window-rail=right] .win-controls,#winLayer .win-pro[data-haldo-window-rail=right] .win-controls,#winLayer .window[data-haldo-window-rail=right] .hde-window-controls,#winLayer .win-pro[data-haldo-window-rail=right] .hde-window-controls{order:2;margin-left:6px;margin-right:0}",
      "#winLayer .window[data-haldo-window-rail] .win-btn,#winLayer .win-pro[data-haldo-window-rail] .wc-btn,#winLayer .window[data-haldo-window-rail] .hde-app-settings-button,#winLayer .win-pro[data-haldo-window-rail] .hde-app-settings-button{flex:0 0 32px;width:32px;min-width:32px;height:32px;min-height:32px;max-width:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;font-size:13px}",
      "#winLayer .window[data-haldo-window-rail] .win-dots{display:none}",
      "#winLayer .window[data-haldo-window-rail] .hv-window-tools,#winLayer .win-pro[data-haldo-window-rail] .hv-window-tools{display:flex;flex-direction:row;align-items:center;gap:4px;margin:0;flex:0 0 auto;order:2}",
      "#winLayer .window[data-haldo-window-rail=left] .hv-window-tools,#winLayer .win-pro[data-haldo-window-rail=left] .hv-window-tools{order:-1;margin-right:4px}#winLayer .window[data-haldo-window-rail=right] .hv-window-tools,#winLayer .win-pro[data-haldo-window-rail=right] .hv-window-tools{order:2;margin-left:4px}",
      "#winLayer .window[data-haldo-window-rail]>.win-body,#winLayer .win-pro[data-haldo-window-rail]>.win-body-pro{flex:1 1 auto;min-width:0;min-height:0;width:100%;height:auto;overflow:auto;overscroll-behavior:contain}",
      ".hde-window-menu-panel{position:absolute;top:50px;left:7px;z-index:220;width:min(340px,calc(100vw - 18px));max-height:min(76vh,760px);overflow:auto;overscroll-behavior:contain;padding:12px;border:1px solid var(--haldo-style-line);border-radius:15px;background:var(--haldo-style-surface);color:var(--haldo-style-text);box-shadow:var(--haldo-style-shadow);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}.hde-window-menu-panel[hidden]{display:none!important}.hde-app-menu-head{display:flex;align-items:center;justify-content:space-between;gap:9px;padding-bottom:10px;border-bottom:1px solid var(--haldo-style-line)}.hde-app-menu-identity{display:flex;align-items:center;gap:10px;min-width:0}.hde-app-menu-portrait{display:block;width:56px;height:56px;flex:0 0 56px;border:2px solid var(--haldo-style-accent);border-radius:50%;object-fit:cover;object-position:50% 25%;box-shadow:0 0 16px color-mix(in srgb,var(--haldo-style-accent) 24%,transparent)}.hde-app-menu-title{display:flex;flex-direction:column;gap:3px;min-width:0}.hde-app-menu-title small{font-size:9px;letter-spacing:.11em;color:var(--haldo-style-accent);font-weight:850}.hde-app-menu-title strong{font-size:13px;overflow-wrap:anywhere}.hde-app-menu-title span{font-size:10px;color:var(--haldo-style-muted)}.hde-app-menu-close{width:32px!important;min-width:32px!important;height:32px!important;min-height:32px!important;padding:0!important;border-radius:9px!important;font-size:19px!important}.hde-app-menu-photos{padding:10px 0;border-bottom:1px solid var(--haldo-style-line)}.hde-app-menu-section-title{font-size:10px;font-weight:800;margin-bottom:7px}.hde-app-menu-photo-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.hde-app-menu-photo{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;min-height:68px;padding:5px 3px!important;text-align:center!important;border:1px solid var(--haldo-style-line)!important;border-radius:9px!important;background:color-mix(in srgb,var(--haldo-style-accent) 5%,transparent)!important;color:inherit!important;font-size:9px!important}.hde-app-menu-photo[aria-pressed=true]{border-color:var(--haldo-style-accent)!important;background:color-mix(in srgb,var(--haldo-style-accent) 15%,transparent)!important;box-shadow:inset 0 0 0 1px var(--haldo-style-accent)}.hde-app-menu-photo img{width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:50% 25%}.hde-app-menu-photo span{width:100%;font-size:9px;line-height:1.2;overflow-wrap:anywhere}.hde-app-menu-photo-reset{width:100%;margin-top:7px;min-height:30px;padding:6px 8px!important;font-size:10px!important}.hde-app-menu-search-label{display:block;padding:10px 0 8px;font-size:10px;font-weight:800}.hde-app-menu-search{display:block;width:100%;min-height:38px;margin-top:5px;padding:8px 10px;border:1px solid var(--haldo-style-line);border-radius:9px;background:var(--haldo-style-chrome);color:var(--haldo-style-text);font:inherit;font-size:12px}.hde-app-menu-search:focus-visible,.hde-window-menu-panel button:focus-visible{outline:2px solid var(--haldo-style-accent);outline-offset:2px}.hde-app-menu-list{display:grid;gap:9px}.hde-app-menu-group h4{margin:0 0 5px;padding:0 2px;color:var(--haldo-style-accent);font-size:10px;font-weight:850;letter-spacing:.08em;text-transform:uppercase}.hde-app-menu-group[hidden]{display:none!important}.hde-app-menu-item{display:flex!important;flex-direction:column;align-items:flex-start;gap:2px;width:100%;min-height:37px;margin:3px 0;padding:7px 9px!important;text-align:left!important;border:1px solid var(--haldo-style-line)!important;border-radius:8px!important;background:color-mix(in srgb,var(--haldo-style-accent) 7%,transparent)!important;color:var(--haldo-style-text)!important;font:inherit!important;font-size:11px!important;cursor:pointer}.hde-app-menu-item small{font-size:9px;line-height:1.35;color:var(--haldo-style-muted);font-weight:500}.hde-app-menu-item:disabled{opacity:.55;cursor:not-allowed}.hde-app-menu-empty,.hde-app-menu-status{font-size:10px;line-height:1.4;color:var(--haldo-style-muted);margin:7px 2px}.hde-app-menu-status{min-height:0;color:var(--haldo-style-accent)}.hde-app-menu-status:empty{display:none}.hde-app-menu-item[hidden]{display:none!important}",
      "#winLayer .window[data-haldo-window-rail=right] .hde-window-menu-panel,#winLayer .win-pro[data-haldo-window-rail=right] .hde-window-menu-panel{left:auto;right:8px}#winLayer .window[data-haldo-window-rail=left] .hde-app-settings-panel,#winLayer .win-pro[data-haldo-window-rail=left] .hde-app-settings-panel{left:8px;right:auto}",
      "@media(max-width:620px){#winLayer .window[data-haldo-window-rail]>.win-header,#winLayer .win-pro[data-haldo-window-rail]>.win-header-pro,#winLayer .window[data-haldo-window-rail]>.titlebar{min-height:42px;padding:4px 6px;gap:5px}#winLayer .window[data-haldo-window-rail] .win-btn,#winLayer .win-pro[data-haldo-window-rail] .wc-btn,#winLayer .window[data-haldo-window-rail] .hde-app-settings-button,#winLayer .win-pro[data-haldo-window-rail] .hde-app-settings-button{flex-basis:32px;width:32px;min-width:32px;height:32px;min-height:32px;max-width:32px}#winLayer .window[data-haldo-window-rail] .win-title,#winLayer .win-pro[data-haldo-window-rail] .win-title-pro{font-size:12px}#winLayer .window[data-haldo-window-rail] .rs,#winLayer .win-pro[data-haldo-window-rail] .rs{touch-action:none}#winLayer .window[data-haldo-window-rail] .rs-n,#winLayer .win-pro[data-haldo-window-rail] .rs-n,#winLayer .window[data-haldo-window-rail] .rs-s,#winLayer .win-pro[data-haldo-window-rail] .rs-s{height:20px;left:18px;right:18px}#winLayer .window[data-haldo-window-rail] .rs-e,#winLayer .win-pro[data-haldo-window-rail] .rs-e,#winLayer .window[data-haldo-window-rail] .rs-w,#winLayer .win-pro[data-haldo-window-rail] .rs-w{width:20px;top:18px;bottom:18px}#winLayer .window[data-haldo-window-rail] .rs-ne,#winLayer .win-pro[data-haldo-window-rail] .rs-ne,#winLayer .window[data-haldo-window-rail] .rs-nw,#winLayer .win-pro[data-haldo-window-rail] .rs-nw,#winLayer .window[data-haldo-window-rail] .rs-se,#winLayer .win-pro[data-haldo-window-rail] .rs-se,#winLayer .window[data-haldo-window-rail] .rs-sw,#winLayer .win-pro[data-haldo-window-rail] .rs-sw{width:24px;height:24px}}",
      "@supports not (height:100dvh){#winLayer .window,#winLayer .win-pro{max-height:calc(100vh - var(--haldo-work-top) - var(--haldo-work-bottom) - 16px)}}",
      "@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){body[data-haldo-style=glass] #winLayer .window,body[data-haldo-style=glass] #winLayer .win-pro,#winLayer .window[data-haldo-app-style=glass],#winLayer .win-pro[data-haldo-app-style=glass]{background:rgba(8,24,44,.96)!important}body[data-haldo-style=glassLight] #winLayer .window,body[data-haldo-style=glassLight] #winLayer .win-pro,#winLayer .window[data-haldo-app-style=glassLight],#winLayer .win-pro[data-haldo-app-style=glassLight]{background:rgba(247,252,255,.97)!important;color:#183047}body[data-haldo-style=ocean] #winLayer .window,body[data-haldo-style=ocean] #winLayer .win-pro,#winLayer .window[data-haldo-app-style=ocean],#winLayer .win-pro[data-haldo-app-style=ocean]{background:rgba(2,34,54,.97)!important}body[data-haldo-style=rose] #winLayer .window,body[data-haldo-style=rose] #winLayer .win-pro,#winLayer .window[data-haldo-app-style=rose],#winLayer .win-pro[data-haldo-app-style=rose]{background:rgba(54,22,44,.97)!important}}",
      "@media(prefers-reduced-motion:reduce){.hdx-living-trigger img,.hdx-living-trigger:after{animation:none!important}.hde-style,.hde-persona,.hde-choice{transition:none!important}}"
    ].join("\n");
  }

  function appKeyFromTitle(title) {
    var value = String(title || "").toLowerCase().replace(/^[^a-z0-9]+/i, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0,80);
    return value ? "window:" + value : "window:untitled";
  }
  function appKeyForWindow(win) {
    if (!win) return "window:untitled";
    if (win.dataset && win.dataset.haldoAppKey) return win.dataset.haldoAppKey;
    var explicit = win.dataset && (win.dataset.haldoAppId || win.dataset.appId || win.dataset.app);
    if (explicit && /^[a-z0-9][a-z0-9._:-]{0,95}$/i.test(String(explicit))) {
      return String(explicit).toLowerCase();
    }
    var titleNode = win.querySelector(".win-title,.win-title-pro,.titlebar .title,.haldo-win-title");
    var title = titleNode ? titleNode.textContent : win.getAttribute("aria-label") || "";
    var normalized = String(title || "").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    var featured = H.Registry && Array.isArray(H.Registry.featured) ? H.Registry.featured : [];
    var registryMatch = null, registryMatchLength = 0;
    for (var i = 0; i < featured.length; i++) {
      var app = featured[i];
      if (!app || !app.id || !app.n) continue;
      var name = String(app.n).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      if (name.length > registryMatchLength && normalized.indexOf(name) >= 0) {
        registryMatch = app;
        registryMatchLength = name.length;
      }
    }
    return registryMatch ? String(registryMatch.id).toLowerCase() : appKeyFromTitle(title);
  }
  function normalizeAppKey(value) {
    if (value && typeof value === "object") {
      if (value.nodeType === 1) return appKeyForWindow(value);
      if (value.id) {
        var valueElement = document.getElementById(value.id);
        if (valueElement && valueElement.classList && (valueElement.classList.contains("window") || valueElement.classList.contains("win-pro"))) return appKeyForWindow(valueElement);
      }
    }
    var key = String(value || "").toLowerCase().trim();
    if (!key) return "window:untitled";
    var keyedElement = document.getElementById(key);
    if (keyedElement && keyedElement.classList && (keyedElement.classList.contains("window") || keyedElement.classList.contains("win-pro"))) return appKeyForWindow(keyedElement);
    if (/^[a-z0-9][a-z0-9._:-]{0,95}$/i.test(key)) return key;
    return appKeyFromTitle(key);
  }
  function getAppOverride(key) {
    key = normalizeAppKey(key);
    var overrides = settings.appOverrides && typeof settings.appOverrides === "object" ? settings.appOverrides : {};
    var item = overrides[key];
    return item && typeof item === "object" && !Array.isArray(item) ? item : {};
  }
  function getAppSettings(key) {
    var override = getAppOverride(key);
    return {
      appId: normalizeAppKey(key),
      style: override.style && override.style !== "global" ? override.style : "global",
      density: override.density && override.density !== "global" ? override.density : "global",
      windowFill: override.windowFill && override.windowFill !== "global" ? override.windowFill : "global",
      windowDock: override.windowDock && override.windowDock !== "global" ? override.windowDock : "global",
      windowRail: override.windowRail && override.windowRail !== "global" ? override.windowRail : "global",
      fontFamily: override.fontFamily && override.fontFamily !== "global" ? override.fontFamily : "global",
      fontSize: override.fontSize && override.fontSize !== "global" ? override.fontSize : "global",
      iconSize: override.iconSize && override.iconSize !== "global" ? override.iconSize : "global",
      accentColor: typeof override.accentColor === "string" && /^#[0-9a-f]{6}$/i.test(override.accentColor) ? override.accentColor : ""
    };
  }
  function saveAppSettings(key, partial) {
    key = normalizeAppKey(key);
    if (!/^[a-z0-9][a-z0-9._:-]{0,95}$/i.test(key)) return false;
    settings.appOverrides = settings.appOverrides && typeof settings.appOverrides === "object" ? settings.appOverrides : {};
    partial = partial && typeof partial === "object" ? partial : {};
    var previous = settings.appOverrides[key] ? Object.assign({}, settings.appOverrides[key]) : {};
    var next = Object.assign({}, previous);
    if (Object.prototype.hasOwnProperty.call(partial,"style")) {
      if (partial.style === "global" || partial.style === "") delete next.style;
      else if (Object.prototype.hasOwnProperty.call(PRESETS,partial.style)) next.style = partial.style;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"density")) {
      if (partial.density === "global" || partial.density === "") delete next.density;
      else if (partial.density === "compact" || partial.density === "comfortable") next.density = partial.density;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"windowFill")) {
      if (partial.windowFill === "global" || partial.windowFill === "") delete next.windowFill;
      else if (partial.windowFill === "compact" || partial.windowFill === "roomy" || partial.windowFill === "balanced" || partial.windowFill === "focus") next.windowFill = partial.windowFill;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"windowDock")) {
      if (partial.windowDock === "global" || partial.windowDock === "") delete next.windowDock;
      else if (partial.windowDock === "floating" || partial.windowDock === "left" || partial.windowDock === "right") next.windowDock = partial.windowDock;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"windowRail")) {
      if (partial.windowRail === "global" || partial.windowRail === "") delete next.windowRail;
      else if (partial.windowRail === "left" || partial.windowRail === "right") next.windowRail = partial.windowRail;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"fontFamily")) {
      if (partial.fontFamily === "global" || partial.fontFamily === "") delete next.fontFamily;
      else if (Object.prototype.hasOwnProperty.call(FONT_FAMILIES,partial.fontFamily)) next.fontFamily = partial.fontFamily;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"fontSize")) {
      if (partial.fontSize === "global" || partial.fontSize === "") delete next.fontSize;
      else if (Object.prototype.hasOwnProperty.call(FONT_SIZES,partial.fontSize)) next.fontSize = partial.fontSize;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"iconSize")) {
      if (partial.iconSize === "global" || partial.iconSize === "") delete next.iconSize;
      else if (["small","normal","large"].indexOf(partial.iconSize)>=0) next.iconSize = partial.iconSize;
      else return false;
    }
    if (Object.prototype.hasOwnProperty.call(partial,"accentColor")) {
      if (partial.accentColor === "global" || partial.accentColor === "") delete next.accentColor;
      else if (typeof partial.accentColor === "string" && /^#[0-9a-f]{6}$/i.test(partial.accentColor)) next.accentColor = partial.accentColor.toLowerCase();
      else return false;
    }
    if (Object.keys(next).length) settings.appOverrides[key] = next;
    else delete settings.appOverrides[key];
    if (!savePrefs()) {
      if (Object.keys(previous).length) settings.appOverrides[key] = previous;
      else delete settings.appOverrides[key];
      return false;
    }
    refreshAppWindows(key);
    return true;
  }
  function resetAppSettings(key) {
    key = normalizeAppKey(key);
    settings.appOverrides = settings.appOverrides && typeof settings.appOverrides === "object" ? settings.appOverrides : {};
    var previous = settings.appOverrides[key] ? Object.assign({},settings.appOverrides[key]) : null;
    if (settings.appOverrides[key]) delete settings.appOverrides[key];
    if (!savePrefs()) {
      if (previous) settings.appOverrides[key] = previous;
      return false;
    }
    refreshAppWindows(key);
    return true;
  }
  function applyWindowSettings(win) {
    if (!win || !win.style) return;
    var key = appKeyForWindow(win);
    win.dataset.haldoAppKey = key;
    var override = getAppOverride(key);
    var styleId = override.style && override.style !== "global" ? override.style : "";
    var tokens = styleId && STYLE_TOKENS[styleId] ? STYLE_TOKENS[styleId] : null;
    if (win.dataset.haldoAppStyleApplied === "true") {
      WINDOW_STYLE_PROPERTIES.forEach(function (property) { win.style.removeProperty(property); });
      delete win.dataset.haldoAppStyleApplied;
    }
    if (win.dataset.haldoAppAccentApplied === "true") {
      ["--haldo-style-accent","--haldo-style-line","--haldo-style-glow"].forEach(function(property){win.style.removeProperty(property);});
      delete win.dataset.haldoAppAccentApplied;
    }
    if (tokens) {
      win.dataset.haldoAppStyle = styleId;
      win.dataset.haldoAppStyleApplied = "true";
      var values = {
        "--haldo-style-accent":tokens.accent,"--haldo-style-surface":tokens.surface,"--haldo-style-chrome":tokens.chrome,
        "--haldo-style-line":tokens.line,"--haldo-style-shadow":tokens.shadow,"--haldo-style-radius":tokens.radius,
        "--haldo-style-glow":tokens.glow,"--haldo-style-text":tokens.text,"--haldo-style-muted":tokens.muted,"--haldo-style-page":tokens.page,
        "--accent":tokens.accent,"--accent2":tokens.accent,"--accent3":tokens.accent,
        "--p1":tokens.accent,"--p2":tokens.accent,"--p3":tokens.accent,
        "--border":tokens.line,"--border-soft":"1px solid " + tokens.line,"--glow":tokens.glow,
        "--text":tokens.text,"--text-dim":tokens.muted,"--text-mute":tokens.muted,
        "--glass":tokens.surface,"--glass2":tokens.surface,"--bg":tokens.page
      };
      Object.keys(values).forEach(function (property) { win.style.setProperty(property,values[property]); });
    } else {
      delete win.dataset.haldoAppStyle;
    }
    if (override.density && override.density !== "global") win.dataset.haldoAppDensity = override.density;
    else delete win.dataset.haldoAppDensity;
    if (override.fontFamily && override.fontFamily !== "global") win.dataset.haldoAppFontFamily = override.fontFamily;
    else delete win.dataset.haldoAppFontFamily;
    if (override.fontSize && override.fontSize !== "global") win.dataset.haldoAppFontSize = override.fontSize;
    else delete win.dataset.haldoAppFontSize;
    if (override.iconSize && override.iconSize !== "global") win.dataset.haldoAppIconSize = override.iconSize;
    else delete win.dataset.haldoAppIconSize;
    if (override.accentColor && /^#[0-9a-f]{6}$/i.test(override.accentColor)) {
      var appAccent=override.accentColor.toLowerCase();
      win.dataset.haldoAppAccentColor=appAccent;
      win.dataset.haldoAppAccentApplied="true";
      win.style.setProperty("--haldo-style-accent",appAccent);
      win.style.setProperty("--haldo-style-line","color-mix(in srgb,"+appAccent+" 42%,transparent)");
      win.style.setProperty("--haldo-style-glow","0 0 22px color-mix(in srgb,"+appAccent+" 24%,transparent)");
    } else delete win.dataset.haldoAppAccentColor;
    if (override.windowFill && override.windowFill !== "global") win.dataset.haldoAppWindowFill = override.windowFill;
    else delete win.dataset.haldoAppWindowFill;
    if (override.windowDock && override.windowDock !== "global") win.dataset.haldoAppWindowDock = override.windowDock;
    else delete win.dataset.haldoAppWindowDock;
    if (override.windowRail && override.windowRail !== "global") win.dataset.haldoAppWindowRail = override.windowRail;
    else delete win.dataset.haldoAppWindowRail;
    win.dataset.haldoWindowDock = override.windowDock && override.windowDock !== "global" ? override.windowDock : settings.windowDock;
    win.dataset.haldoWindowRail = override.windowRail && override.windowRail !== "global" ? override.windowRail : settings.windowRail;
    return key;
  }
  function refreshAppWindows(key) {
    var layer = document.getElementById("winLayer");
    if (!layer) return;
    layer.querySelectorAll(".window,.win-pro").forEach(function (win) {
      if (appKeyForWindow(win) === key) {
        applyWindowSettings(win);
        fitWindow(win, win.dataset.haldoMaximized === "true");
      }
    });
  }
  function getWindowControlGroup(win, header) {
    var group = header.querySelector(".win-controls,.hde-window-controls");
    if (group) return group;
    group = document.createElement("div");
    group.className = "hde-window-controls";
    Array.prototype.slice.call(header.children).forEach(function (child) {
      if (child && child.tagName === "BUTTON") group.appendChild(child);
    });
    header.appendChild(group);
    return group;
  }
  function appSettingsMarkup(key, win) {
    var fieldPrefix = "hde-app-display-" + String(win && win.id || key).replace(/[^a-z0-9_-]/gi,"-");
    var styleOptions = '<option value="global">Systemstandard übernehmen</option>' +
      Object.keys(PRESETS).map(function (id) { return '<option value="' + id + '">' + PRESETS[id][0] + '</option>'; }).join("");
    return '<aside class="hde-app-settings-panel" data-hde-app-settings-panel hidden aria-label="App-Darstellungseinstellungen">' +
      '<h3>Darstellung dieser App</h3><p>Diese Auswahl gilt nur für dieses Fenster. Andere HalDo-Fenster behalten ihre eigenen Einstellungen oder den Systemstandard.</p>' +
      '<label for="' + fieldPrefix + '-style">Oberflächenstil</label><select id="' + fieldPrefix + '-style" aria-label="Oberflächenstil dieser App" data-hde-app-setting="style">' + styleOptions + '</select>' +
      '<label for="' + fieldPrefix + '-density">Abstände und Dichte</label><select id="' + fieldPrefix + '-density" aria-label="Abstände und Dichte dieser App" data-hde-app-setting="density"><option value="global">Systemstandard übernehmen</option><option value="compact">Kompakt</option><option value="comfortable">Komfortabel</option></select>' +
      '<label for="' + fieldPrefix + '-window-fill">Fenstergröße</label><select id="' + fieldPrefix + '-window-fill" aria-label="Fenstergröße dieser App" data-hde-app-setting="windowFill"><option value="global">Systemstandard übernehmen</option><option value="compact">Kleines Fenster</option><option value="roomy">Großes Arbeitsfenster</option><option value="balanced">Ausgewogen</option><option value="focus">Maximaler Arbeitsbereich</option></select>' +
      '<label for="' + fieldPrefix + '-window-dock">Fensterposition</label><select id="' + fieldPrefix + '-window-dock" aria-label="Fensterposition dieser App" data-hde-app-setting="windowDock"><option value="global">Systemstandard übernehmen</option><option value="floating">Frei schwebend</option><option value="left">Am linken Rand andocken</option><option value="right">Am rechten Rand andocken</option></select>' +
      '<label for="' + fieldPrefix + '-window-rail">Fenstersteuerung oben</label><select id="' + fieldPrefix + '-window-rail" aria-label="Position der Fenstersteuerung dieser App" data-hde-app-setting="windowRail"><option value="global">Systemstandard übernehmen</option><option value="left">Oben links</option><option value="right">Oben rechts</option></select>' +
      '<label for="' + fieldPrefix + '-font-family">Schriftart</label><select id="' + fieldPrefix + '-font-family" aria-label="Schriftart dieser App" data-hde-app-setting="fontFamily"><option value="global">Systemstandard übernehmen</option><option value="system">Systemschrift</option><option value="arial">Arial</option><option value="serif">Serifenschrift</option><option value="mono">Monospace</option></select>' +
      '<label for="' + fieldPrefix + '-font-size">Schriftgröße</label><select id="' + fieldPrefix + '-font-size" aria-label="Schriftgröße dieser App" data-hde-app-setting="fontSize"><option value="global">Systemstandard übernehmen</option><option value="small">Klein</option><option value="normal">Normal</option><option value="large">Groß</option><option value="xlarge">Extra groß</option></select>' +
      '<label for="' + fieldPrefix + '-icon-size">Symbolgröße</label><select id="' + fieldPrefix + '-icon-size" aria-label="Symbolgröße dieser App" data-hde-app-setting="iconSize"><option value="global">Systemstandard übernehmen</option><option value="small">Klein</option><option value="normal">Normal</option><option value="large">Groß</option></select>' +
      '<label for="' + fieldPrefix + '-accent">Eigene Akzentfarbe</label><input id="' + fieldPrefix + '-accent" type="color" aria-label="Eigene Akzentfarbe dieser App" data-hde-app-setting="accentColor" value="#48d9ff">' +
      '<div class="hde-app-settings-actions"><button type="button" data-hde-app-reset>Zurücksetzen</button><button type="button" data-hde-app-close>Schließen</button></div></aside>';
  }
  function syncAppSettingsPanel(win) {
    var panel = win && win.querySelector("[data-hde-app-settings-panel]");
    if (!panel) return;
    var values = getAppSettings(win.dataset.haldoAppKey);
    ["style","density","windowFill","windowDock","windowRail","fontFamily","fontSize","iconSize"].forEach(function (name) {
      var select = panel.querySelector('[data-hde-app-setting="' + name + '"]');
      if (select) select.value = values[name];
    });
    var accentField=panel.querySelector('[data-hde-app-setting="accentColor"]');
    if(accentField) accentField.value=values.accentColor || (STYLE_TOKENS[settings.style]&&STYLE_TOKENS[settings.style].accent) || STYLE_TOKENS.cosmos.accent;
  }
  function bindAppSettings(win) {
    if (!win) return;
    if (win.dataset.haldoAppSettingsBound === "true") { applyWindowSettings(win); syncAppSettingsPanel(win); return; }
    var key = applyWindowSettings(win);
    var header = win.querySelector(".win-header,.win-header-pro,.titlebar");
    if (!header) return;
    var controlGroup = getWindowControlGroup(win,header);
    var closeButton = controlGroup.querySelector('[data-act="close"],.wc-close,.win-btn.close,.window-close');
    var settingsButton = win.querySelector("[data-hde-app-settings-button]");
    if (!settingsButton) {
      settingsButton = document.createElement("button");
      settingsButton.type = "button";
      settingsButton.className = win.classList.contains("win-pro") ? "wc-btn hde-app-settings-button" : "win-btn hde-app-settings-button";
      settingsButton.textContent = "⚙";
      settingsButton.title = "Darstellung dieser App anpassen";
      settingsButton.setAttribute("aria-label","Darstellung dieser App anpassen");
      settingsButton.setAttribute("data-hde-app-settings-button","");
      settingsButton.addEventListener("mousedown",function(event){event.preventDefault();event.stopPropagation();});
      settingsButton.addEventListener("touchstart",function(event){event.stopPropagation();},{passive:true});
      settingsButton.addEventListener("click",function(event){
        event.preventDefault();event.stopPropagation();
        bringWindowToFront(win);
        var panel=win.querySelector("[data-hde-app-settings-panel]");
        if(panel){panel.hidden=!panel.hidden;if(!panel.hidden)syncAppSettingsPanel(win);}
      });
      if(closeButton && closeButton.parentNode===controlGroup) controlGroup.insertBefore(settingsButton,closeButton);
      else controlGroup.appendChild(settingsButton);
    }
    if(!win.querySelector("[data-hde-app-settings-panel]")) win.insertAdjacentHTML("beforeend",appSettingsMarkup(key,win));
    var panel = win.querySelector("[data-hde-app-settings-panel]");
    if(panel) {
      panel.addEventListener("change",function(event){
        var select = event.target && event.target.closest ? event.target.closest("[data-hde-app-setting]") : null;
        if(!select)return;
        var name=select.getAttribute("data-hde-app-setting");
        var update={};update[name]=select.value;
        if(!saveAppSettings(appKeyForWindow(win),update)){
          syncAppSettingsPanel(win);
          notify("App-Darstellung konnte nicht dauerhaft gespeichert werden. Die bisherige Auswahl bleibt aktiv.","warning");
          return;
        }
        syncAppSettingsPanel(win);
      });
      panel.addEventListener("click",function(event){
        var button=event.target&&event.target.closest?event.target.closest("button"):null;
        if(!button)return;
        if(button.hasAttribute("data-hde-app-close")){panel.hidden=true;return;}
        if(button.hasAttribute("data-hde-app-reset")){
          if(!resetAppSettings(appKeyForWindow(win)))notify("App-Einstellungen konnten nicht zurückgesetzt werden.","warning");
          syncAppSettingsPanel(win);
        }
      });
      syncAppSettingsPanel(win);
    }
    win.dataset.haldoAppSettingsBound="true";
  }

  function menuAppId(win) {
    var key=normalizeAppKey(win && (win.dataset.haldoAppId || win.dataset.appId || win.dataset.app) || appKeyForWindow(win));
    return key.replace(/^window:/,"");
  }
  function menuText(value) {
    return String(value == null ? "" : value).replace(/\s+/g," ").trim().slice(0,100);
  }
  function queryMenuTarget(win, selector) {
    if (!win || !selector || typeof selector !== "string" || selector.length > 220) return null;
    try { return win.querySelector(selector); } catch (error) { return null; }
  }
  function menuTargetDisabled(node) {
    if(!node)return false;
    if(node.disabled===true||node.getAttribute("aria-disabled")==="true")return true;
    try{return typeof node.matches==="function"&&node.matches(":disabled");}
    catch(error){return false;}
  }
  function menuNodeInAriaHiddenRegion(win,node) {
    var ancestor=node;
    while(ancestor&&ancestor!==win){
      if(ancestor.getAttribute&&ancestor.getAttribute("aria-hidden")==="true")return true;
      ancestor=ancestor.parentElement;
    }
    return false;
  }
  function bringWindowToFront(win) {
    if(!win||!win.isConnected)return false;
    var windows=Array.prototype.slice.call(document.querySelectorAll("#winLayer .window,#winLayer .win-pro"));
    var highest=windows.reduce(function(value,item){
      var z=Number.parseInt(window.getComputedStyle(item).zIndex,10);
      return Number.isFinite(z)?Math.max(value,z):value;
    },0);
    var current=Number.parseInt(window.getComputedStyle(win).zIndex,10);
    if(win.classList.contains("active")&&Number.isFinite(current)&&current>=highest)return true;
    windows.forEach(function(item){item.classList.toggle("active",item===win);});
    win.style.zIndex=String(highest+1);
    return true;
  }
  function inactiveTabTargetForMenuAction(win,node) {
    var ancestor=node&&node.parentElement;
    while(ancestor&&ancestor!==win){
      var style=window.getComputedStyle(ancestor);
      var hidden=ancestor.hidden||ancestor.getAttribute("aria-hidden")==="true"||
        style.display==="none"||style.visibility==="hidden";
      if(hidden){
        var tabs=Array.prototype.slice.call(win.querySelectorAll("[role='tab'],[data-tab]"));
        var panelId=ancestor.id;
        var labelledBy=(ancestor.getAttribute("aria-labelledby")||"").split(/\s+/).filter(Boolean);
        var tab=tabs.find(function(candidate){
          return (panelId&&candidate.getAttribute("aria-controls")===panelId)||
            (candidate.id&&labelledBy.indexOf(candidate.id)>=0);
        });
        if(!tab){
          var routeKey=ancestor.getAttribute("data-view")||ancestor.getAttribute("data-tab-panel");
          if(routeKey)tab=tabs.find(function(candidate){return candidate.getAttribute("data-tab")===routeKey;});
        }
        if(!tab){
          Array.prototype.some.call(ancestor.attributes,function(attribute){
            var match=attribute.name.match(/^data-(.+)-panel$/);
            if(!match)return false;
            var tabAttribute="data-"+match[1]+"-tab";
            tab=tabs.find(function(candidate){return candidate.getAttribute(tabAttribute)===attribute.value;});
            return !!tab;
          });
        }
        if(!tab||menuTargetDisabled(tab)||tab.hidden||tab.getAttribute("aria-hidden")==="true")return null;
        return tab;
      }
      ancestor=ancestor.parentElement;
    }
    return null;
  }


  function buildAppMenuEntries(win) {
    var appId = menuAppId(win), entries = [], seen = Object.create(null);
    function push(item) {
      if (!item || typeof item !== "object") return;
      var label = menuText(item.label);
      if (!label) return;
      var id = menuText(item.id) || ((item.category || "App") + ":" + label.toLocaleLowerCase());
      if (seen[id]) return;
      var target = item.target || queryMenuTarget(win, item.targetSelector || item.selector);
      var tabTarget = item.tabTarget || queryMenuTarget(win, item.tabSelector);
      var focusTarget = item.focusTarget || queryMenuTarget(win, item.focusSelector);
      /* One physical action control must produce one menu entry even when
         an app exposes it through both a data attribute and the app registry.
         A shared navigation tab is only a route, not the action target, so
         several distinct actions may legitimately use the same tabTarget. */
      if (entries.some(function(existing) {
        if (target && (existing.target===target || existing.tabTarget===target || existing.focusTarget===target)) return true;
        if (focusTarget && (existing.target===focusTarget || existing.tabTarget===focusTarget || existing.focusTarget===focusTarget)) return true;
        /* An unresolved targetSelector may become real after switching to
           tabTarget. Do not drop that registered cross-tab action merely
           because its navigation route is already listed as a workspace. */
        if (!target && !focusTarget && !item.targetSelector && !item.selector && !item.focusSelector &&
            tabTarget && (existing.target===tabTarget || existing.focusTarget===tabTarget)) return true;
        return false;
      })) return;
      if (item.targetSelector && !target && !tabTarget && !item.tabSelector) return;
      if (item.focusSelector && !focusTarget && !tabTarget && !item.tabSelector) return;
      var enabled = item.enabled !== false && !menuTargetDisabled(target);
      if (typeof item.isEnabled === "function") {
        try { enabled = enabled && item.isEnabled(win, appId) !== false; }
        catch (error) { enabled = false; }
      }
      seen[id] = true;
      entries.push({
        id:id, label:label,
        category:menuText(item.category) || "Schnellaktionen",
        hint:menuText(item.hint),
        target:target,
        targetSelector:item.targetSelector || item.selector || "",
        tabTarget:tabTarget,
        tabSelector:item.tabSelector || "",
        focusTarget:focusTarget,
        focusSelector:item.focusSelector || "",
        type:item.type || "app",
        action:item.action || "",
        disabled:!enabled,
        disabledReason:menuText(item.disabledReason)
      });
    }

    /* Every real app tab exposed by the app's own navigation becomes a menu
       destination. We do not invent entries for unavailable or empty views. */
    Array.prototype.forEach.call(win.querySelectorAll("[data-tab], [role='tab']"), function(node) {
      if (node.closest("[data-hde-window-menu-panel],[data-hde-app-settings-panel],[data-hde-menu-ignore]")) return;
      push({
        id:"tab:" + (node.getAttribute("data-tab") || node.id || menuText(node.textContent)),
        label:node.getAttribute("data-hde-menu-label") || node.getAttribute("aria-label") || node.title || node.textContent,
        category:"Arbeitsbereiche",
        hint:"Diesen App-Bereich öffnen",
        target:node
      });
    });

    /* App modules can mark genuine quick actions in their rendered workspace. */
    Array.prototype.forEach.call(win.querySelectorAll("[data-hde-menu-label]"), function(node) {
      if (node.closest("[data-hde-window-menu-panel],[data-hde-app-settings-panel],[data-hde-menu-ignore]")) return;
      var style=window.getComputedStyle(node);
      var visible=style.display!=="none"&&style.visibility!=="hidden"&&!node.hidden&&
        !menuNodeInAriaHiddenRegion(win,node)&&node.getClientRects().length>0;
      var tabRoute=visible?null:inactiveTabTargetForMenuAction(win,node);
      if(!visible&&!tabRoute)return;
      push({
        id:node.getAttribute("data-hde-menu-id") || "action:" + (node.id || node.getAttribute("data-hde-menu-label")),
        label:node.getAttribute("data-hde-menu-label"),
        category:node.getAttribute("data-hde-menu-category") || "Schnellaktionen",
        hint:node.getAttribute("data-hde-menu-hint") || "",
        target:node,
        tabTarget:tabRoute,
        enabled:!menuTargetDisabled(node)
      });
    });

    /* Cross-rail context links remain reachable without duplicating their UI. */
    Array.prototype.forEach.call(win.querySelectorAll("[data-context-tab]"), function(node) {
      if (node.closest("[data-hde-window-menu-panel],[data-hde-app-settings-panel],[data-hde-menu-ignore]")) return;
      push({
        id:"context:" + (node.getAttribute("data-context-tab") || menuText(node.textContent)),
        label:node.getAttribute("aria-label") || node.title || node.textContent,
        category:"Schnellzugriffe",
        hint:"Den passenden Arbeitsbereich öffnen",
        target:node
      });
    });

    (APP_MENU_REGISTRY[appId] || []).forEach(push);

    /* Visible buttons and buttons inside a tab panel that can be opened.
       A hidden target is included only when a real ARIA/data-tab control can
       reveal its panel; unrelated hidden or inaccessible actions stay out. */
    Array.prototype.forEach.call(win.querySelectorAll("button,[role='button']"), function(node) {
      if (node.closest("[data-hde-window-menu-panel],[data-hde-app-settings-panel],[data-hde-menu-ignore]")) return;
      if (node.matches("[data-tab],[role='tab'],[data-hde-window-menu-button],[data-hde-app-settings-button],[data-haldo-window-maximize],[data-act='min'],[data-act='maximize'],[data-act='close'],.hde-window-menu-button,.wc-min,.wc-max,.wc-close,.win-btn.min,.win-btn.max,.win-btn.close")) return;
      if (entries.some(function(entry) {
        return entry.target===node||entry.tabTarget===node||entry.focusTarget===node;
      })) return;
      if (node.hidden||node.getAttribute("aria-hidden")==="true") return;
      var style=window.getComputedStyle(node);
      var visible=style.display!=="none"&&style.visibility!=="hidden"&&
        !menuNodeInAriaHiddenRegion(win,node)&&node.getClientRects().length>0;
      var tabRoute=visible?null:inactiveTabTargetForMenuAction(win,node);
      if(!visible&&!tabRoute)return;
      var label=menuText(node.getAttribute("aria-label")||node.title||node.innerText||node.textContent);
      if(!label||!/[\p{L}\p{N}]/u.test(label))return;
      var categoryNode=node.closest("[data-hde-menu-category]");
      var category=categoryNode?menuText(categoryNode.getAttribute("data-hde-menu-category")):"Schnellaktionen";
      var disabled=menuTargetDisabled(node);
      push({
        id:node.getAttribute("data-hde-menu-id")||"auto-button:"+(node.id||category.toLocaleLowerCase("de")+":"+label.toLocaleLowerCase("de")),
        label:label,
        category:category,
        hint:node.getAttribute("aria-description")||node.getAttribute("title")||"",
        target:node,
        tabTarget:tabRoute,
        enabled:!disabled,
        disabledReason:node.getAttribute("data-hde-disabled-reason")||(disabled?"Diese App-Aktion ist derzeit deaktiviert.":"")
      });
    });


    /* Common window commands are part of the same searchable A–Z menu. */
    push({id:"window:front",label:"Fenster nach vorn holen",category:"Fenster",hint:"Dieses App-Fenster aktivieren",type:"system",action:"front"});
    push({id:"window:fit",label:"Arbeitsfläche anpassen",category:"Fenster",hint:"Fenster an den verfügbaren Bereich anpassen",type:"system",action:"fit"});
    if (win.querySelector("[data-hde-app-settings-button]")) {
      push({id:"window:appearance",label:"Darstellung dieser App",category:"Fenster",hint:"Stil, Größe, Schrift und Farbe für diese App einstellen",type:"system",action:"appearance"});
    }
    if (win.querySelector(".wc-min,.win-btn.min,[data-act='min']")) {
      push({id:"window:minimize",label:"Fenster minimieren",category:"Fenster",hint:"In das HalDo-Fensterdock legen",type:"system",action:"minimize"});
    }
    if (win.querySelector("[data-haldo-window-maximize]")) {
      push({id:"window:maximize",label:"Fenster maximieren / wiederherstellen",category:"Fenster",hint:"Arbeitsfläche vergrößern oder Normalgröße wiederherstellen",type:"system",action:"maximize"});
    }
    if (win.querySelector('[data-act="close"],.wc-close,.win-btn.close,.window-close')) {
      push({id:"window:close",label:"App-Fenster schließen",category:"Fenster",hint:"Dieses Fenster schließen",type:"system",action:"close"});
    }

    var groupOrder = ["Arbeitsbereiche","Schnellaktionen","Erstellen","Wiedergabe","Import & Export","Fahrzeug","Cyborg","Fenster"];
    entries.sort(function(a,b) {
      var ai=groupOrder.indexOf(a.category),bi=groupOrder.indexOf(b.category);
      if(ai<0)ai=groupOrder.length;
      if(bi<0)bi=groupOrder.length;
      if(ai!==bi)return ai-bi;
      return a.label.localeCompare(b.label,"de",{sensitivity:"base"});
    });
    return entries;
  }
  function applyAppMenuFilter(panel) {
    if (!panel) return;
    var input=panel.querySelector("[data-hde-menu-search]"), query=menuText(input && input.value).toLocaleLowerCase("de");
    var visible=0;
    panel.querySelectorAll("[data-hde-menu-group]").forEach(function(group) {
      var groupVisible=0;
      group.querySelectorAll("[data-hde-app-menu-item]").forEach(function(button) {
        var entry=panel.__hdeMenuEntries && panel.__hdeMenuEntries[Number(button.dataset.hdeAppMenuItem)];
        var match=!query || (entry && (entry.label+" "+entry.category+" "+entry.hint).toLocaleLowerCase("de").includes(query));
        button.hidden=!match;
        if(match)groupVisible++;
      });
      group.hidden=groupVisible===0;
      visible+=groupVisible;
    });
    var empty=panel.querySelector("[data-hde-menu-empty]");
    if(empty)empty.hidden=visible!==0;
  }
  function renderAppMenu(win,panel) {
    if(!win||!panel)return;
    var appId=menuAppId(win),titleNode=win.querySelector(".win-title-pro,.win-title,.titlebar .title,.haldo-win-title");
    var title=menuText(titleNode&&titleNode.textContent)||"HalDo App";
    panel.textContent="";
    panel.__hdeMenuEntries=buildAppMenuEntries(win);

    var head=document.createElement("div");head.className="hde-app-menu-head";
    var identity=document.createElement("div");identity.className="hde-app-menu-identity";
    var currentPhoto=H.PersonalPhotoLibrary&&typeof H.PersonalPhotoLibrary.getForApp==="function"
      ? H.PersonalPhotoLibrary.getForApp(appId) : null;
    var portrait=document.createElement("img");
    portrait.className="hde-app-menu-portrait";
    portrait.setAttribute("data-avatar-photo","");
    portrait.setAttribute("data-avatar-app",appId);
    portrait.setAttribute("data-personal-photo-decorative","true");
    portrait.alt="";
    if(currentPhoto)portrait.src=currentPhoto.src;
    var copy=document.createElement("div");copy.className="hde-app-menu-title";
    var eyebrow=document.createElement("small");eyebrow.textContent="APP-MENÜ · FUNKTIONEN A–Z";
    var appTitle=document.createElement("strong");appTitle.textContent=title;
    var appCaption=document.createElement("span");appCaption.textContent="Bereiche, Schnellaktionen und Fenster";
    copy.appendChild(eyebrow);copy.appendChild(appTitle);copy.appendChild(appCaption);
    identity.appendChild(portrait);identity.appendChild(copy);
    var close=document.createElement("button");close.type="button";close.className="hde-app-menu-close";
    close.textContent="×";close.title="Menü schließen";close.setAttribute("aria-label","App-Menü schließen");
    close.setAttribute("data-hde-app-menu-close","");
    head.appendChild(identity);head.appendChild(close);panel.appendChild(head);

    if(H.PersonalPhotoLibrary&&typeof H.PersonalPhotoLibrary.list==="function"){
      var photoSection=document.createElement("section");photoSection.className="hde-app-menu-photos";
      var photoHeading=document.createElement("div");photoHeading.className="hde-app-menu-section-title";
      photoHeading.textContent="Persönliches Foto dieser App";
      photoSection.appendChild(photoHeading);
      var photoGrid=document.createElement("div");photoGrid.className="hde-app-menu-photo-grid";
      var selected=currentPhoto&&currentPhoto.id;
      H.PersonalPhotoLibrary.list().forEach(function(photo) {
        var choice=document.createElement("button");choice.type="button";choice.className="hde-app-menu-photo";
        choice.setAttribute("data-hde-photo-choice",photo.id);
        choice.setAttribute("aria-label",photo.label);
        choice.setAttribute("aria-pressed",String(photo.id===selected));
        choice.title=photo.label;
        var image=document.createElement("img");image.src=photo.src;image.alt="";
        image.loading="lazy";image.decoding="async";
        var label=document.createElement("span");label.textContent=photo.label;
        choice.appendChild(image);choice.appendChild(label);photoGrid.appendChild(choice);
      });
      var reset=document.createElement("button");reset.type="button";reset.className="hde-app-menu-photo-reset";
      reset.textContent="App-Standardbild wiederherstellen";reset.setAttribute("data-hde-photo-reset","");
      var overrides=typeof H.PersonalPhotoLibrary.getAppPhotoOverrides==="function"?H.PersonalPhotoLibrary.getAppPhotoOverrides():{};
      reset.hidden=!Object.prototype.hasOwnProperty.call(overrides,appId);
      photoSection.appendChild(photoGrid);photoSection.appendChild(reset);panel.appendChild(photoSection);
    }

    var searchLabel=document.createElement("label");searchLabel.className="hde-app-menu-search-label";
    searchLabel.textContent="Menü durchsuchen";
    var search=document.createElement("input");search.type="search";search.className="hde-app-menu-search";
    search.placeholder="Funktion, Bereich oder Aktion …";search.setAttribute("aria-label","App-Funktionen A bis Z durchsuchen");
    search.setAttribute("data-hde-menu-search","");
    searchLabel.appendChild(search);panel.appendChild(searchLabel);

    var list=document.createElement("div");list.className="hde-app-menu-list";
    var byGroup=Object.create(null);
    panel.__hdeMenuEntries.forEach(function(entry,index) {
      if(!byGroup[entry.category]) {
        var section=document.createElement("section");section.className="hde-app-menu-group";
        section.setAttribute("data-hde-menu-group",entry.category);
        var heading=document.createElement("h4");heading.textContent=entry.category;
        section.appendChild(heading);byGroup[entry.category]=section;list.appendChild(section);
      }
      var action=document.createElement("button");action.type="button";action.className="hde-app-menu-item";
      action.setAttribute("data-hde-app-menu-item",String(index));
      action.setAttribute("aria-label",entry.label+(entry.disabledReason?". "+entry.disabledReason:""));
      action.disabled=entry.disabled;
      var textNode=document.createElement("span");textNode.className="hde-app-menu-item-label";textNode.textContent=entry.label;
      action.appendChild(textNode);
      if(entry.hint||entry.disabledReason){
        var hint=document.createElement("small");hint.textContent=entry.disabledReason||entry.hint;action.appendChild(hint);
      }
      byGroup[entry.category].appendChild(action);
    });
    panel.appendChild(list);
    var empty=document.createElement("p");empty.className="hde-app-menu-empty";
    empty.setAttribute("data-hde-menu-empty","");empty.hidden=true;
    empty.textContent="Keine passende Funktion gefunden.";
    panel.appendChild(empty);
    var note=document.createElement("div");note.className="hde-app-menu-status";
    note.setAttribute("data-hde-menu-status","");note.setAttribute("role","status");note.setAttribute("aria-live","polite");
    panel.appendChild(note);

  }
  function registerAppMenuItems(appId,items) {
    var key=normalizeAppKey(appId);
    if(!key||!Array.isArray(items))return false;
    APP_MENU_REGISTRY[key]=items.slice(0,80).filter(function(item) {
      return item&&typeof item==="object"&&menuText(item.label)&&
        (!item.targetSelector||typeof item.targetSelector==="string")&&
        (!item.tabSelector||typeof item.tabSelector==="string")&&
        (!item.focusSelector||typeof item.focusSelector==="string");
    }).map(function(item) {
      return {
        id:menuText(item.id),label:menuText(item.label),category:menuText(item.category)||"Schnellaktionen",
        hint:menuText(item.hint),disabledReason:menuText(item.disabledReason),
        targetSelector:item.targetSelector||"",tabSelector:item.tabSelector||"",focusSelector:item.focusSelector||"",
        isEnabled:typeof item.isEnabled==="function"?item.isEnabled:null,
        enabled:item.enabled!==false,type:"app"
      };
    });
    var layer=document.getElementById("winLayer");
    if(layer)layer.querySelectorAll(".window,.win-pro").forEach(function(win) {
      if(menuAppId(win)===key){
        var panel=win.querySelector("[data-hde-window-menu-panel]");
        if(panel&&!panel.hidden)renderAppMenu(win,panel);
      }
    });
    return true;
  }
  function refreshAppMenu(winOrId) {
    var win=typeof winOrId==="string"?document.getElementById(winOrId):winOrId;
    var panel=win&&win.querySelector&&win.querySelector("[data-hde-window-menu-panel]");
    if(!win||!panel)return false;
    renderAppMenu(win,panel);
    return true;
  }
  function bindWindowMenu(win, header) {
    var controls = getWindowControlGroup(win,header);
    var button = win.querySelector("[data-hde-window-menu-button]");
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = win.classList.contains("win-pro") ? "wc-btn hde-window-menu-button" : "win-btn hde-window-menu-button";
      button.textContent = "☰";
      button.title = "App-Menü und Fensterfunktionen";
      button.setAttribute("aria-label","App-Menü und Fensterfunktionen öffnen");
      button.setAttribute("aria-haspopup","dialog");
      button.setAttribute("aria-expanded","false");
      button.setAttribute("data-hde-window-menu-button","");
      button.addEventListener("mousedown",function(event){event.preventDefault();event.stopPropagation();});
      button.addEventListener("touchstart",function(event){event.stopPropagation();},{passive:true});
      button.addEventListener("click",function(event){
        event.preventDefault();event.stopPropagation();
        bringWindowToFront(win);
        var menu=win.querySelector("[data-hde-window-menu-panel]");
        if(!menu)return;
        menu.hidden=!menu.hidden;
        button.setAttribute("aria-expanded",String(!menu.hidden));
        if(!menu.hidden){
          renderAppMenu(win,menu);
          var search=menu.querySelector("[data-hde-menu-search]");if(search)search.focus();
        }
      });
      controls.insertBefore(button,controls.firstChild);
    }
    var panel=win.querySelector("[data-hde-window-menu-panel]");
    if(!panel){
      panel=document.createElement("section");
      panel.className="hde-window-menu-panel";
      panel.hidden=true;
      panel.setAttribute("role","dialog");
      panel.setAttribute("aria-label","App-Menü und Fensterfunktionen");
      panel.setAttribute("data-hde-window-menu-panel","");
      win.appendChild(panel);
    }
    if(panel.dataset.hdeBound!=="true"){
      panel.dataset.hdeBound="true";
      panel.addEventListener("input",function(event) {
        if(event.target&&event.target.matches("[data-hde-menu-search]"))applyAppMenuFilter(panel);
      });
      panel.addEventListener("click",function(event) {
        var closeButton=event.target&&event.target.closest?event.target.closest("[data-hde-app-menu-close]"):null;
        if(closeButton){panel.hidden=true;button.setAttribute("aria-expanded","false");button.focus();return;}
        var photoButton=event.target&&event.target.closest?event.target.closest("[data-hde-photo-choice]"):null;
        if(photoButton&&panel.contains(photoButton)){
          var photoApi=H.PersonalPhotoLibrary,photoId=photoButton.getAttribute("data-hde-photo-choice");
          if(!photoApi||typeof photoApi.selectForApp!=="function"){
            var status=panel.querySelector("[data-hde-menu-status]");if(status)status.textContent="Die app-spezifische Fotoauswahl ist nicht verfügbar.";
            return;
          }
          var chosen=photoApi.selectForApp(menuAppId(win),photoId);
          if(!chosen){
            var failed=panel.querySelector("[data-hde-menu-status]");if(failed)failed.textContent="Das Foto konnte für diese App nicht gespeichert werden.";
            return;
          }
          panel.querySelectorAll("[data-hde-photo-choice]").forEach(function(item){item.setAttribute("aria-pressed",String(item===photoButton));});
          var resetButton=panel.querySelector("[data-hde-photo-reset]");if(resetButton)resetButton.hidden=false;
          var photoStatus=panel.querySelector("[data-hde-menu-status]");if(photoStatus)photoStatus.textContent=chosen.label+" wurde für diese App gespeichert.";
          return;
        }
        var photoReset=event.target&&event.target.closest?event.target.closest("[data-hde-photo-reset]"):null;
        if(photoReset){
          if(H.PersonalPhotoLibrary&&H.PersonalPhotoLibrary.resetForApp&&H.PersonalPhotoLibrary.resetForApp(menuAppId(win))){
            renderAppMenu(win,panel);
            button.setAttribute("aria-expanded","true");
          }else{
            var resetStatus=panel.querySelector("[data-hde-menu-status]");if(resetStatus)resetStatus.textContent="Das Standardfoto konnte nicht wiederhergestellt werden.";
          }
          return;
        }
        var itemButton=event.target&&event.target.closest?event.target.closest("[data-hde-app-menu-item]"):null;
        if(!itemButton||!panel.contains(itemButton)||itemButton.disabled)return;
        var index=Number(itemButton.dataset.hdeAppMenuItem);
        var entry=panel.__hdeMenuEntries&&panel.__hdeMenuEntries[index];
        if(!entry)return;
        panel.hidden=true;button.setAttribute("aria-expanded","false");
        var run=function(){
          if(entry.type==="system"){
            if(entry.action==="front"){
              bringWindowToFront(win);
            }else if(entry.action==="fit"){
              fitWindow(win,win.dataset.haldoMaximized==="true");
            }else if(entry.action==="appearance"){
              var appPanel=win.querySelector("[data-hde-app-settings-panel]");
              if(appPanel){appPanel.hidden=false;syncAppSettingsPanel(win);}
            }else if(entry.action==="minimize"){
              var minButton=win.querySelector(".wc-min,.win-btn.min,[data-act='min']");if(minButton)minButton.click();
            }else if(entry.action==="maximize"){
              var maxButton=win.querySelector("[data-haldo-window-maximize]");if(maxButton)maxButton.click();
            }else if(entry.action==="close"){
              var closeControl=win.querySelector('[data-act="close"],.wc-close,.win-btn.close,.window-close');if(closeControl)closeControl.click();
            }
            return;
          }
          var target=entry.target&&entry.target.isConnected?entry.target:null;
          if(entry.tabTarget&&entry.tabTarget.isConnected)entry.tabTarget.click();
          else if(entry.tabSelector){var tab=queryMenuTarget(win,entry.tabSelector);if(tab&&!menuTargetDisabled(tab))tab.click();}
          function activateTarget(){
            target=target&&target.isConnected?target:queryMenuTarget(win,entry.targetSelector);
            if(entry.focusTarget&&entry.focusTarget.isConnected)target=entry.focusTarget;
            else if(entry.focusSelector)target=queryMenuTarget(win,entry.focusSelector);
            if(!target||menuTargetDisabled(target))return;
            if(entry.focusSelector||entry.focusTarget){
              if(typeof target.focus==="function")target.focus();
              if(typeof target.scrollIntoView==="function")target.scrollIntoView({block:"nearest"});
            }else{
              target.click();
            }
          }
          if(entry.tabTarget||entry.tabSelector)window.setTimeout(activateTarget,55);
          else activateTarget();
        };
        run();
      });
      panel.addEventListener("keydown",function(event) {
        if(event.key==="Escape"){
          panel.hidden=true;button.setAttribute("aria-expanded","false");button.focus();
        }
      });
    }
  }
  function normalizeWindowControls(win, header) {
    var group=getWindowControlGroup(win,header);
    [
      group.querySelector("[data-hde-window-menu-button]"),
      group.querySelector("[data-hde-app-settings-button]"),
      group.querySelector(".wc-min,.win-btn.min,[data-act=min]"),
      group.querySelector("[data-haldo-window-maximize]"),
      group.querySelector('[data-act="close"],.wc-close,.win-btn.close,.window-close')
    ].forEach(function(button){if(button&&button.parentNode===group)group.appendChild(button);});
  }
  function applySettings() {
    document.body.dataset.haldoStyle = settings.style;
    document.body.dataset.haldoDensity = settings.density;
    document.body.dataset.haldoWindowDock = settings.windowDock;
    document.body.dataset.haldoWindowRail = settings.windowRail;
    document.body.dataset.haldoFontFamily = settings.fontFamily;
    document.body.dataset.haldoFontSize = settings.fontSize;
    document.body.dataset.haldoMenuSize = settings.menuSize;
    document.body.dataset.haldoIconSize = settings.iconSize;
    document.documentElement.style.setProperty("--haldo-ui-font-family",FONT_FAMILIES[settings.fontFamily] || FONT_FAMILIES.system);
    document.documentElement.style.setProperty("--haldo-ui-font-size",FONT_SIZES[settings.fontSize] || FONT_SIZES.normal);
    if(settings.accentColor){
      document.body.style.setProperty("--haldo-style-accent",settings.accentColor);
      document.body.style.setProperty("--haldo-style-line","color-mix(in srgb,"+settings.accentColor+" 42%,transparent)");
      document.body.style.setProperty("--haldo-style-glow","0 0 22px color-mix(in srgb,"+settings.accentColor+" 24%,transparent)");
    }else{
      document.body.style.removeProperty("--haldo-style-accent");
      document.body.style.removeProperty("--haldo-style-line");
      document.body.style.removeProperty("--haldo-style-glow");
    }
    var fillScale = settings.windowFill === "compact" ? "0.62" : settings.windowFill === "balanced" ? "0.76" : settings.windowFill === "focus" ? "1" : "0.88";
    document.documentElement.style.setProperty("--haldo-window-fill",fillScale);
    var layer = document.getElementById("winLayer");
    if (layer) layer.querySelectorAll(".window,.win-pro").forEach(applyWindowSettings);
    return Object.assign({}, settings);
  }
  function updatePanelSelection() {
    var panel = document.getElementById(OVERLAY_ID);
    if (!panel) return;
    panel.querySelectorAll("[data-haldo-global-setting]").forEach(function (field) { field.value = settings[field.getAttribute("data-haldo-global-setting")] || ""; });
    var accentField=panel.querySelector("[data-haldo-global-accent]");
    if(accentField) accentField.value=settings.accentColor || (STYLE_TOKENS[settings.style]&&STYLE_TOKENS[settings.style].accent) || STYLE_TOKENS.cosmos.accent;
    panel.querySelectorAll("[data-haldo-style-choice]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-haldo-style-choice") === settings.style)); });
    panel.querySelectorAll("[data-haldo-density-choice]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-haldo-density-choice") === settings.density)); });
    panel.querySelectorAll("[data-haldo-window-fill-choice]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-haldo-window-fill-choice") === settings.windowFill)); });
    panel.querySelectorAll("[data-haldo-window-dock-choice]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-haldo-window-dock-choice") === settings.windowDock)); });
    panel.querySelectorAll("[data-haldo-window-rail-choice]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-haldo-window-rail-choice") === settings.windowRail)); });
  }
  function setGlobalPreference(name,value) {
    var allowed={fontFamily:Object.keys(FONT_FAMILIES),fontSize:Object.keys(FONT_SIZES),menuSize:["compact","normal","large"],iconSize:["small","normal","large"]};
    if(name==="accentColor"){
      if(value!==""&&(typeof value!=="string"||!/^#[0-9a-f]{6}$/i.test(value)))return false;
    }else if(!allowed[name]||allowed[name].indexOf(value)===-1)return false;
    var previous=settings[name];settings[name]=name==="accentColor"?String(value||"").toLowerCase():value;
    if(!savePrefs()){settings[name]=previous;applySettings();updatePanelSelection();return false;}
    applySettings();updatePanelSelection();reflowWindows();return true;
  }
  function setStyle(id) {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, id)) return false;
    settings.style = id; savePrefs(); applySettings(); updatePanelSelection(); return true;
  }
  function setDensity(id) {
    if (id !== "compact" && id !== "comfortable") return false;
    settings.density = id; savePrefs(); applySettings(); updatePanelSelection(); reflowWindows(); return true;
  }
  function setWindowFill(id) {
    if (["compact","roomy","balanced","focus"].indexOf(id) === -1) return false;
    settings.windowFill = id; savePrefs(); applySettings(); updatePanelSelection(); reflowWindows(); return true;
  }
  function setWindowDock(id) {
    if (id !== "floating" && id !== "left" && id !== "right") return false;
    var previous = settings.windowDock;
    settings.windowDock = id;
    if (!savePrefs()) {
      settings.windowDock = previous;
      applySettings(); updatePanelSelection(); reflowWindows();
      notify("Fensterposition konnte nicht gespeichert werden. Die bisherige Anordnung bleibt aktiv.", "warning");
      return false;
    }
    applySettings(); updatePanelSelection(); reflowWindows();
    return true;
  }

  function setWindowRail(id) {
    if (id !== "left" && id !== "right") return false;
    var previous = settings.windowRail;
    settings.windowRail = id;
    if (!savePrefs()) {
      settings.windowRail = previous;
      applySettings(); updatePanelSelection();
      notify("Fensterleiste konnte nicht gespeichert werden. Die bisherige Position bleibt aktiv.", "warning");
      return false;
    }
    applySettings(); updatePanelSelection();
    return true;
  }

  function ensurePanel() {
    var panel = document.getElementById(OVERLAY_ID);
    if (panel) return panel;
    function styleCard(id) {
      var p = PRESETS[id];
      var token = STYLE_TOKENS[id] || STYLE_TOKENS.cosmos;
      return '<button type="button" class="hde-style" data-haldo-style-choice="' + id + '" style="--hde-preview-accent:' + token.accent + ';--hde-preview-surface:' + token.surface + '" aria-pressed="' + String(settings.style === id) + '">'
        + '<span class="hde-style-swatch" aria-hidden="true"></span><span class="hde-style-icon">' + p[1] + '</span><strong>' + p[0] + '</strong><small>' + p[2] + '</small></button>';
    }
    function roleCard(role) {
      return '<button type="button" class="hde-persona" data-haldo-persona-choice="' + role[0] + '" aria-label="' + role[1] + ' öffnen">'
        + '<span class="hde-persona-icon">' + role[2] + '</span><strong>' + role[1] + '</strong><small>' + role[3] + '</small></button>';
    }
    panel = document.createElement("div");
    panel.id = OVERLAY_ID;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "haldo-display-title");
    panel.style.setProperty("position", "fixed", "important");
    panel.style.setProperty("inset", "0", "important");
    panel.style.setProperty("z-index", "2147483647", "important");
    panel.style.setProperty("display", "none", "important");
    panel.style.setProperty("align-items", "center");
    panel.style.setProperty("justify-content", "center");
    panel.style.setProperty("pointer-events", "auto");
    panel.innerHTML = '<section id="haldo-display-panel">'
      + '<div class="hde-head"><div><h2 id="haldo-display-title">HalDo Display & Design Studio</h2>'
      + '<p>Wähle die gesamte Erscheinung des Betriebssystems. Stil, Leisten und Fenster werden appübergreifend angepasst.</p></div>'
      + '<button type="button" class="hde-close" data-haldo-display-close aria-label="Schließen">×</button></div>'
      + '<div class="hde-section"><h3>🎨 Elf Oberflächen-Stile · Farben & Glas</h3><div class="hde-grid">' + Object.keys(PRESETS).map(styleCard).join("") + '</div></div>'
      + '<div class="hde-section"><h3>📐 Bildschirmfläche & Leisten</h3><div class="hde-choice-row">'
      + '<button type="button" class="hde-choice" data-haldo-density-choice="compact" aria-pressed="' + String(settings.density === "compact") + '">Kompakte Leisten · mehr Platz</button>'
      + '<button type="button" class="hde-choice" data-haldo-density-choice="comfortable" aria-pressed="' + String(settings.density === "comfortable") + '">Komfort-Leisten</button></div>'
      + '<div class="hde-choice-row" style="margin-top:8px">'
      + '<button type="button" class="hde-choice" data-haldo-window-fill-choice="compact" aria-pressed="' + String(settings.windowFill === "compact") + '">Kleine Fenster</button>'
      + '<button type="button" class="hde-choice" data-haldo-window-fill-choice="balanced" aria-pressed="' + String(settings.windowFill === "balanced") + '">Ausgewogene Fenster</button>'
      + '<button type="button" class="hde-choice" data-haldo-window-fill-choice="roomy" aria-pressed="' + String(settings.windowFill === "roomy") + '">Große App-Fenster</button>'
      + '<button type="button" class="hde-choice" data-haldo-window-fill-choice="focus" aria-pressed="' + String(settings.windowFill === "focus") + '">Maximaler Arbeitsbereich</button></div></div>'
      + '<div class="hde-section"><h3>🧭 Fensterpositionen</h3><div class="hde-choice-row">'
      + '<button type="button" class="hde-choice" data-haldo-window-dock-choice="floating" aria-pressed="' + String(settings.windowDock === "floating") + '">Frei schwebend</button>'
      + '<button type="button" class="hde-choice" data-haldo-window-dock-choice="left" aria-pressed="' + String(settings.windowDock === "left") + '">Linker Rand</button>'
      + '<button type="button" class="hde-choice" data-haldo-window-dock-choice="right" aria-pressed="' + String(settings.windowDock === "right") + '">Rechter Rand</button></div><p class="hde-note">Auf schmalen Displays wird automatisch die volle Arbeitsbreite genutzt.</p></div>'
      + '<div class="hde-section"><h3>🧭 Fenstersteuerung oben</h3><div class="hde-choice-row">'
      + '<button type="button" class="hde-choice" data-haldo-window-rail-choice="left" aria-pressed="' + String(settings.windowRail === "left") + '">Oben links</button>'
      + '<button type="button" class="hde-choice" data-haldo-window-rail-choice="right" aria-pressed="' + String(settings.windowRail === "right") + '">Oben rechts</button></div><p class="hde-note">Menü, Darstellung, Minimieren, Maximieren und Schließen liegen kompakt am oberen Fensterrand. Jede App kann die globale Position übernehmen oder abweichend einstellen.</p></div>'
      + '<div class="hde-section"><h3>🔤 Schrift, Farben, Menüs & Symbole</h3><div class="hde-controls-grid">'
      + '<label>Schriftfamilie<select data-haldo-global-setting="fontFamily"><option value="system">Systemschrift</option><option value="arial">Arial</option><option value="serif">Serifenschrift</option><option value="mono">Monospace</option></select></label>'
      + '<label>Schriftgröße<select data-haldo-global-setting="fontSize"><option value="small">Klein</option><option value="normal">Normal</option><option value="large">Groß</option><option value="xlarge">Extra groß</option></select></label>'
      + '<label>Menü- und Leistenbreite<select data-haldo-global-setting="menuSize"><option value="compact">Schmal</option><option value="normal">Standard</option><option value="large">Groß</option></select></label>'
      + '<label>App-Symbolgröße<select data-haldo-global-setting="iconSize"><option value="small">Klein</option><option value="normal">Normal</option><option value="large">Groß</option></select></label>'
      + '<label class="hde-accent-control">Eigene Akzentfarbe<input type="color" data-haldo-global-accent value="' + ((settings.accentColor || (STYLE_TOKENS[settings.style]&&STYLE_TOKENS[settings.style].accent)) || STYLE_TOKENS.cosmos.accent) + '" aria-label="Eigene globale Akzentfarbe"></label>'
      + '<button type="button" class="hde-choice" data-haldo-accent-reset>Themefarbe wiederherstellen</button></div><p class="hde-note">Die Schrift- und Menüeinstellungen gelten für das ganze System. Jede App kann Schrift, Symbolgröße und Akzentfarbe im eigenen Fenstermenü abweichend speichern.</p></div>'
      + '<div class="hde-section"><h3>🤖 Lebendige HalDo-Identität</h3><p class="hde-note" style="margin-bottom:9px">Dein unverändertes Originalporträt <strong>logo.png</strong> bleibt die gemeinsame Foto-Identität. Öffne dieselbe HalDo-Living-Avatar- und Voice-Hub-Engine in verschiedenen Rollen.</p>'
      + '<div class="hde-persona-grid">' + ROLES.map(roleCard).join("") + '</div></div>'
      + '<div class="hde-footer"><span class="hde-note">Fenster passen sich an den sichtbaren Arbeitsbereich an. Einstellungen werden lokal gespeichert, soweit der Browser-Speicher verfügbar ist.</span>'
      + '<button type="button" class="hde-reset" data-haldo-display-reset>Anzeige zurücksetzen</button></div></section>';
    panel.addEventListener("click", handlePanelClick);
    panel.addEventListener("change",function(event){
      var field=event.target&&event.target.closest?event.target.closest("[data-haldo-global-setting]"):null;
      if(field){var name=field.getAttribute("data-haldo-global-setting");if(!setGlobalPreference(name,field.value)){updatePanelSelection();notify("Diese Anzeigeeinstellung konnte nicht gespeichert werden.","warning");}return;}
      var accent=event.target&&event.target.closest?event.target.closest("[data-haldo-global-accent]"):null;
      if(accent&&!setGlobalPreference("accentColor",accent.value)){updatePanelSelection();notify("Die Akzentfarbe konnte nicht gespeichert werden.","warning");}
    });
    panel.addEventListener("click", function (event) { if (event.target === panel) closePanel(); });
    document.body.appendChild(panel);
    return panel;
  }

  function notify(message, type) {
    try {
      if (H.Toast && typeof H.Toast.show === "function") H.Toast.show(message, 2200, type || "success");
      else if (H.Notify && typeof H.Notify.info === "function") H.Notify.info(message);
      else console.info("[HalDo Experience]", message);
    } catch (error) { console.info("[HalDo Experience]", message); }
  }

  function handlePanelClick(event) {
    var button = event.target && event.target.closest ? event.target.closest("button") : null;
    if (!button) return;
    if (button.hasAttribute("data-haldo-display-close")) { closePanel(); return; }
    var style = button.getAttribute("data-haldo-style-choice");
    if (style) { setStyle(style); return; }
    var density = button.getAttribute("data-haldo-density-choice");
    if (density) { setDensity(density); return; }
    var fill = button.getAttribute("data-haldo-window-fill-choice");
    if (fill) { setWindowFill(fill); return; }
    var dock = button.getAttribute("data-haldo-window-dock-choice");
    if (dock) { if (!setWindowDock(dock)) notify("Fensterposition wurde nicht geändert.", "warning"); return; }
    var rail = button.getAttribute("data-haldo-window-rail-choice");
    if (rail) { if (!setWindowRail(rail)) notify("Fensterleiste wurde nicht geändert.", "warning"); return; }
    if (button.hasAttribute("data-haldo-accent-reset")) { setGlobalPreference("accentColor",""); return; }
    if (button.hasAttribute("data-haldo-display-reset")) {
      settings = {style:DEFAULTS.style,density:DEFAULTS.density,windowFill:DEFAULTS.windowFill,windowDock:DEFAULTS.windowDock,windowRail:DEFAULTS.windowRail,fontFamily:DEFAULTS.fontFamily,fontSize:DEFAULTS.fontSize,menuSize:DEFAULTS.menuSize,iconSize:DEFAULTS.iconSize,accentColor:"",appOverrides:{}}; savePrefs(); applySettings(); updatePanelSelection(); reflowWindows(); return;
    }
    var persona = button.getAttribute("data-haldo-persona-choice");
    if (persona) {
      closePanel();
      try {
        if (H.LivingAvatar && typeof H.LivingAvatar.open === "function") H.LivingAvatar.open(persona);
        else if (H.LivingIdentity && typeof H.LivingIdentity.open === "function") H.LivingIdentity.open();
        else if (H.Chat && typeof H.Chat.open === "function") H.Chat.open();
        else notify("Die HalDo-Avatar-Engine ist in diesem Build noch nicht verfügbar.", "warning");
      } catch (error) { console.warn("[HalDo Experience] Living Avatar konnte nicht geöffnet werden:", error); notify("Der persönliche HalDo-Avatar konnte nicht geöffnet werden.", "warning"); }
    }
  }

  function openPanel() {
    var panel = ensurePanel();
    updatePanelSelection();
    panel.style.setProperty("position", "fixed", "important");
    panel.style.setProperty("inset", "0", "important");
    panel.style.setProperty("z-index", "2147483647", "important");
    panel.style.setProperty("display", "flex", "important");
    panel.style.setProperty("visibility", "visible", "important");
    panel.style.setProperty("opacity", "1", "important");
    panel.style.setProperty("pointer-events", "auto", "important");
    panel.classList.add("active");
    var closeButton = panel.querySelector("[data-haldo-display-close]");
    if (closeButton) closeButton.focus();
    var trigger = document.getElementById("haldo-display-trigger");
    if (trigger) trigger.setAttribute("aria-expanded", "true");
    return true;
  }
  function closePanel() {
    var panel = document.getElementById(OVERLAY_ID);
    if (panel) { panel.classList.remove("active"); panel.style.setProperty("display", "none", "important"); }
    var trigger = document.getElementById("haldo-display-trigger");
    if (trigger) { trigger.setAttribute("aria-expanded", "false"); trigger.focus(); }
    return true;
  }

  function viewport() {
    var root = document.documentElement;
    return {
      width: root ? root.clientWidth : window.innerWidth,
      height: root ? root.clientHeight : window.innerHeight
    };
  }
  function workspace() {
    var layer = document.getElementById("winLayer");
    var bounds = layer ? layer.getBoundingClientRect() : {
      left: 0, top: 0, right: viewport().width, bottom: viewport().height,
      width: viewport().width, height: viewport().height
    };
    var topbar = document.getElementById("topbar");
    var bottombar = document.getElementById("bottombar");
    var sidebar = document.getElementById("sidebar");
    var topRect = topbar ? topbar.getBoundingClientRect() : null;
    var bottomRect = bottombar ? bottombar.getBoundingClientRect() : null;
    var width = Math.max(1, bounds.width || viewport().width);
    var height = Math.max(1, bounds.height || viewport().height);
    /* Only visible horizontal shell bars reserve workspace height. The shared
       phone/desktop sidebar is overlay/navigation chrome; its app-window offset
       is handled independently below. Internal window controls remain side rails. */
    var topIsHorizontal = !!(topRect && topRect.width >= width * 0.6 && topRect.height <= 120);
    var bottomIsHorizontal = !!(bottomRect && bottomRect.height > 1 && bottomRect.width >= width * 0.6 && bottomRect.height <= 120);
    var workTop = topIsHorizontal ? Math.max(0, topRect.bottom - bounds.top) + 6 : 0;
    var workBottom = bottomIsHorizontal ? Math.max(0, bounds.bottom - bottomRect.top) + 6 : 0;
    var workLeft = 0;
    /* On desktop, keep the persistent navigation and pinned app shortcuts
       reachable by starting app windows to its right. On narrow screens the
       sidebar acts as an overlay menu, so windows keep the full viewport. */
    if (sidebar && width >= 680) {
      var sidebarRect = sidebar.getBoundingClientRect();
      var sidebarStyle = window.getComputedStyle(sidebar);
      var sidebarVisible = sidebarStyle.display !== "none" &&
        sidebarStyle.visibility !== "hidden" && sidebarRect.right > bounds.left + 1;
      if (sidebarVisible) {
        workLeft = Math.min(width, Math.max(0, sidebarRect.right - bounds.left) + 6);
      }
    }
    return {
      width: width,
      height: height,
      left: workLeft,
      workWidth: Math.max(1, width - workLeft),
      top: workTop,
      bottom: workBottom,
      workHeight: Math.max(220, height - workTop - workBottom),
      layerLeft: bounds.left,
      layerTop: bounds.top
    };
  }
  function setRect(win, rect) {
    win.style.position = "absolute";
    win.style.left = Math.round(rect.left) + "px";
    win.style.top = Math.round(rect.top) + "px";
    win.style.width = Math.round(rect.width) + "px";
    win.style.height = Math.round(rect.height) + "px";
    win.style.maxHeight = "none";
  }
  function fitWindow(win, maximized) {
    if (!win || !win.isConnected) return false;
    var area = workspace();
    var availableWidth = Math.max(280, area.workWidth - 16);
    var availableHeight = area.workHeight;
    var rect = win.getBoundingClientRect();
    var override = getAppOverride(appKeyForWindow(win));
    var appFill = override.windowFill && override.windowFill !== "global" ? override.windowFill : settings.windowFill;
    var appDock = override.windowDock && override.windowDock !== "global" ? override.windowDock : settings.windowDock;
    var fill = appFill === "compact" ? 0.62 : appFill === "balanced" ? 0.76 : appFill === "focus" ? 1 : 0.88;
    var mobile = area.width < 680;
    var tablet = area.width >= 680 && area.width < 980;
    var docked = !maximized && !mobile && !tablet && (appDock === "left" || appDock === "right");
    var width, height, left, top;
    if (mobile) {
      /* Every phone window is edge-to-edge, even if an app was opened before
         its shared rail metadata was decorated. A rail-equipped window keeps
         its 54px inner column; other windows still avoid an 8/16px overflow. */
      width = area.width; height = availableHeight; left = area.left; top = area.top;
    } else if (maximized || tablet) {
      width = availableWidth; height = availableHeight; left = area.left + 8; top = area.top;
    } else if (docked) {
      width = Math.min(availableWidth, Math.max(320, Math.min(560, Math.round(area.workWidth * 0.42))));
      height = availableHeight;
      left = appDock === "left" ? area.left + 8 : area.left + area.workWidth - width - 8;
      top = area.top;
      win.dataset.haldoDockActive = appDock;
    } else if (appFill === "focus") {
      width = availableWidth; height = availableHeight; left = area.left + 8; top = area.top;
    } else if (appFill === "compact") {
      width = Math.min(availableWidth, Math.max(360, Math.min(rect.width || 480, 520)));
      height = Math.min(availableHeight, Math.max(360, availableHeight * fill));
      left = area.left + Math.max(8, (area.workWidth - width) / 2);
      top = area.top + Math.max(0, (availableHeight - height) / 2);
    } else {
      width = Math.min(availableWidth, Math.max(rect.width || 540, 520));
      height = Math.min(availableHeight, Math.max(rect.height || 560, availableHeight * fill));
      left = area.left + Math.max(8, (area.workWidth - width) / 2);
      top = area.top + Math.max(0, (availableHeight - height) / 2);
    }
    if (!docked) delete win.dataset.haldoDockActive;
    setRect(win, { left: left, top: top, width: width, height: height });
    if (maximized) win.dataset.haldoMaximized = "true";
    else {
      delete win.dataset.haldoMaximized;
      win.dataset.haldoNormalRect = JSON.stringify({ left: left, top: top, width: width, height: height });
    }
    return true;
  }
  function toggleMaximize(win, button) {
    if (win.dataset.haldoMaximized === "true") {
      var saved = null;
      try { saved = JSON.parse(win.dataset.haldoNormalRect || "null"); } catch (error) {}
      if (saved) setRect(win, saved);
      else fitWindow(win, false);
      delete win.dataset.haldoMaximized;
      win.classList.remove("maximized");
      if (button) {
        button.textContent = win.classList.contains("win-pro") ? "⛶" : "□";
        button.title = "Maximieren";
        button.setAttribute("aria-label", "Fenster maximieren");
      }
    } else {
      var rect = win.getBoundingClientRect();
      win.dataset.haldoNormalRect = JSON.stringify({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
      fitWindow(win, true);
      win.classList.add("maximized");
      if (button) {
        button.textContent = "❐";
        button.title = "Wiederherstellen";
        button.setAttribute("aria-label", "Fenster wiederherstellen");
      }
    }
  }
  function bindTouchResize(win) {
    if (!win || win.dataset.haldoTouchResizeBound === "true") return;
    win.dataset.haldoTouchResizeBound = "true";
    win.querySelectorAll(".rs[data-rs]").forEach(function(handle) {
      var direction = handle.dataset.rs || "";
      handle.addEventListener("touchstart",function(event) {
        if (win.dataset.haldoMaximized === "true" || !event.touches || !event.touches.length) return;
        var touch = event.touches[0];
        var rect = win.getBoundingClientRect();
        var startX = touch.clientX, startY = touch.clientY;
        var startLeft = rect.left, startTop = rect.top;
        var startWidth = rect.width, startHeight = rect.height;
        event.preventDefault();
        event.stopPropagation();
        function move(moveEvent) {
          if (!moveEvent.touches || !moveEvent.touches.length) return;
          moveEvent.preventDefault();
          var point = moveEvent.touches[0];
          var dx = point.clientX - startX, dy = point.clientY - startY;
          var minWidth = Math.min(280,Math.max(240,window.innerWidth));
          var nextWidth = startWidth, nextHeight = startHeight;
          var nextLeft = startLeft, nextTop = startTop;
          if (direction.indexOf("e") !== -1) nextWidth = Math.min(window.innerWidth,Math.max(minWidth,startWidth+dx));
          if (direction.indexOf("s") !== -1) nextHeight = Math.min(window.innerHeight,Math.max(180,startHeight+dy));
          if (direction.indexOf("w") !== -1) {
            nextWidth = Math.min(window.innerWidth,Math.max(minWidth,startWidth-dx));
            nextLeft = Math.max(0,startLeft+(startWidth-nextWidth));
          }
          if (direction.indexOf("n") !== -1) {
            nextHeight = Math.max(180,startHeight-dy);
            nextTop = Math.max(0,startTop+(startHeight-nextHeight));
          }
          win.style.left = Math.round(nextLeft) + "px";
          win.style.top = Math.round(nextTop) + "px";
          win.style.width = Math.round(nextWidth) + "px";
          win.style.height = Math.round(nextHeight) + "px";
        }
        function end() {
          document.removeEventListener("touchmove",move);
          document.removeEventListener("touchend",end);
          document.removeEventListener("touchcancel",end);
        }
        document.addEventListener("touchmove",move,{passive:false});
        document.addEventListener("touchend",end);
        document.addEventListener("touchcancel",end);
      },{passive:false});
    });
  }
  function decorateWindow(win) {
    if (!win || win.dataset.haldoExperienceDecorated === "true" || !win.classList ||
        !(win.classList.contains("window") || win.classList.contains("win-pro"))) return;
    /* App adapters may append an empty window first and populate its header in a
       later task. Do not mark it complete until the shared shell can decorate it. */
    var initialHeader = win.querySelector(".win-header, .win-header-pro, .titlebar");
    if (!initialHeader) return;
    win.dataset.haldoExperienceDecorated = "true";
    bindAppSettings(win);
    bindTouchResize(win);
    var header = win.querySelector(".win-header, .win-header-pro, .titlebar");
    if (header) bindWindowMenu(win,header);
    /* The legacy Chat stylesheet caps history at 340px. Remove that cap at
       the actual app window, so the chat can consume the available workspace. */
    win.querySelectorAll("#chat-log, .chat-log").forEach(function (log) {
      log.style.setProperty("max-height", "none", "important");
      log.style.setProperty("max-block-size", "none", "important");
      log.style.setProperty("min-height", "120px", "important");
      log.style.setProperty("flex", "1 1 auto", "important");
      log.style.setProperty("overflow-y", "auto", "important");
    });
    header = win.querySelector(".win-header, .win-header-pro, .titlebar");
    var appPersonaKey = appKeyForWindow(win);
    if (header && !header.querySelector(".hdx-app-persona-photo")) {
      var personaPhoto = document.createElement("img");
      personaPhoto.className = "hdx-app-persona-photo";
      personaPhoto.setAttribute("data-avatar-photo", "");
      personaPhoto.setAttribute("data-avatar-app", appPersonaKey);
      personaPhoto.setAttribute("data-personal-photo-decorative", "true");
      personaPhoto.setAttribute("aria-hidden", "true");
      personaPhoto.alt = "";
      personaPhoto.src = "assets/avatars/personal/haldo-portrait.webp";
      var titleNode = header.querySelector(".win-title-pro,.win-title,.titlebar .title,.haldo-win-title");
      if (titleNode) header.insertBefore(personaPhoto, titleNode);
      else header.insertBefore(personaPhoto, header.firstChild);
    }
    if (H.PersonalPhotoLibrary && typeof H.PersonalPhotoLibrary.sync === "function") {
      H.PersonalPhotoLibrary.sync(win);
    }
    var controlGroup = header ? getWindowControlGroup(win,header) : null;
    var closeButton = win.querySelector('[data-act="close"], .wc-close, .window-close');
    var maxButton = win.querySelector('[data-act="max"], .wc-max, [data-haldo-window-maximize]');
    if (maxButton) {
      maxButton.setAttribute("data-haldo-window-maximize", "");
      maxButton.setAttribute("aria-label", "Fenster maximieren");
      maxButton.addEventListener("mousedown", function (event) { event.stopPropagation(); });
      maxButton.addEventListener("touchstart", function (event) { event.stopPropagation(); }, { passive: true });
      maxButton.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopImmediatePropagation();
        event.stopPropagation();
        toggleMaximize(win, maxButton);
      }, true);
    } else if (header) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = win.classList.contains("win-pro") ? "wc-btn" : "win-btn";
      button.setAttribute("data-haldo-window-maximize", "");
      button.setAttribute("aria-label", "Fenster maximieren");
      button.title = "Maximieren";
      button.textContent = "□";
      button.addEventListener("mousedown", function (event) { event.stopPropagation(); });
      button.addEventListener("touchstart", function (event) { event.stopPropagation(); }, { passive: true });
      button.addEventListener("click", function (event) { event.preventDefault(); event.stopPropagation(); toggleMaximize(win, button); });
      if (controlGroup && closeButton && closeButton.parentNode === controlGroup) controlGroup.insertBefore(button, closeButton);
      else if (controlGroup) controlGroup.appendChild(button);
      else header.appendChild(button);
    }
    if (header) normalizeWindowControls(win,header);
    fitWindow(win, false);
  }
  function observeWindows() {
    var layer = document.getElementById("winLayer");
    if (!layer || layer.dataset.haldoExperienceObserved === "true") return;
    layer.dataset.haldoExperienceObserved = "true";
    layer.querySelectorAll(".window, .win-pro").forEach(decorateWindow);
    if (window.MutationObserver) {
      var observer = new MutationObserver(function (records) {
        records.forEach(function (record) {
          (record.addedNodes || []).forEach(function (node) {
            if (node.nodeType !== 1) return;
            if (node.matches && node.matches(".window, .win-pro")) decorateWindow(node);
            if (node.querySelectorAll) node.querySelectorAll(".window, .win-pro").forEach(decorateWindow);
            /* Also retry the containing app window when its header/body arrives
               after the window element has already entered #winLayer. */
            var ownerWindow = node.closest && node.closest("#winLayer .window, #winLayer .win-pro");
            if (ownerWindow) decorateWindow(ownerWindow);
          });
        });
      });
      observer.observe(layer, { childList: true, subtree: true });
    }
  }
  function reflowWindows() {
    var layer = document.getElementById("winLayer");
    if (!layer) return;
    layer.querySelectorAll(".window, .win-pro").forEach(function (win) {
      if (win.dataset.haldoMaximized === "true") fitWindow(win, true);
      else fitWindow(win, false);
    });
  }
  function clampDraggedWindows() {
    var layer = document.getElementById("winLayer");
    if (!layer) return;
    var area = workspace();
    layer.querySelectorAll(".window, .win-pro").forEach(function (win) {
      if (win.dataset.haldoMaximized === "true") return;
      var rect = win.getBoundingClientRect();
      var currentLeft = rect.left - area.layerLeft;
      var currentTop = rect.top - area.layerTop;
      /* Full-bleed phone windows must stay at x=0. The desktop safety gutter
         is useful for floating windows but creates an 8px overflow when a
         mobile window already occupies the complete viewport width. */
      var mobile = area.width < 680;
      var horizontalGutter = mobile ? 0 : 8;
      var minLeft = area.left + horizontalGutter;
      var maxLeft = Math.max(minLeft, area.left + area.workWidth - rect.width - horizontalGutter);
      var maxTop = Math.max(area.top, area.height - area.bottom - rect.height);
      var left = Math.min(maxLeft, Math.max(minLeft, currentLeft));
      var top = Math.min(maxTop, Math.max(area.top, currentTop));
      if (Math.abs(left - currentLeft) > 1 || Math.abs(top - currentTop) > 1) {
        win.style.left = Math.round(left) + "px";
        win.style.top = Math.round(top) + "px";
      }
    });
  }
  function installTopbarButtons() {
    var actions = document.getElementById("topbar-actions");
    if (!actions) return;
    var living = document.getElementById("haldo-living-trigger");
    if (!living) {
      living = document.createElement("button");
      living.id = "haldo-living-trigger"; living.type = "button";
      living.className = "top-icon hdx-living-trigger";
      living.title = "HalDo AI – persönlicher lebendiger Avatar";
      living.setAttribute("aria-label", "HalDo AI mit persönlichem Originalporträt öffnen");
      living.innerHTML = '<img src="logo.png" alt="" aria-hidden="true"><span class="sr-only">HalDo AI</span>';
      living.addEventListener("click", function () {
        try {
          if (H.LivingAvatar && typeof H.LivingAvatar.open === "function") H.LivingAvatar.open();
          else if (H.LivingIdentity && typeof H.LivingIdentity.open === "function") H.LivingIdentity.open();
          else if (H.Chat && typeof H.Chat.open === "function") H.Chat.open();
          else notify("Die HalDo-Avatar-Engine ist in diesem Build noch nicht verfügbar.", "warning");
        } catch (error) { console.warn("[HalDo Experience] Living Companion konnte nicht geöffnet werden:", error); notify("Der persönliche HalDo-Avatar konnte nicht geöffnet werden.", "warning"); }
      });
      var themeButton = document.getElementById("btn-theme");
      actions.insertBefore(living, themeButton || actions.firstChild);
    }
    /* A prior shell module may already have made the portrait shortcut. Normalize
       that existing element too; never let a full intrinsic-size photo steal app clicks. */
    living.classList.add("top-icon", "hdx-living-trigger");
    living.style.setProperty("width", "44px", "important");
    living.style.setProperty("height", "44px", "important");
    living.style.setProperty("min-width", "44px", "important");
    living.style.setProperty("min-height", "44px", "important");
    living.style.setProperty("flex", "0 0 44px");
    var portrait = living.querySelector("img");
    if (portrait) {
      portrait.setAttribute("data-personal-photo", "true");
      portrait.setAttribute("data-personal-photo-decorative", "true");
      if (H.PersonalPhotoLibrary && typeof H.PersonalPhotoLibrary.sync === "function") H.PersonalPhotoLibrary.sync(living);
      portrait.style.setProperty("position", "relative", "important");
      portrait.style.setProperty("inset", "auto", "important");
      portrait.style.setProperty("width", "32px", "important");
      portrait.style.setProperty("height", "32px", "important");
      portrait.style.setProperty("min-width", "32px", "important");
      portrait.style.setProperty("max-width", "32px", "important");
      portrait.style.setProperty("min-height", "32px", "important");
      portrait.style.setProperty("max-height", "32px", "important");
      portrait.style.setProperty("pointer-events", "none", "important");
      portrait.style.setProperty("object-fit", "cover", "important");
    }
    var trigger = document.getElementById("haldo-display-trigger");
    if (!trigger) {
      trigger = document.createElement("button");
      trigger.id = "haldo-display-trigger"; trigger.type = "button";
      trigger.className = "top-icon"; trigger.textContent = "🪄";
      trigger.title = "HalDo Display & Design Studio";
      trigger.setAttribute("aria-label", "HalDo Display- und Design-Einstellungen öffnen");
      trigger.setAttribute("aria-haspopup", "dialog");
      var settingsButton = document.getElementById("btn-settings");
      actions.insertBefore(trigger, settingsButton || actions.lastChild);
    }
    trigger.classList.add("top-icon");
    trigger.type = "button";
    trigger.setAttribute("aria-haspopup", "dialog");
    if (trigger.dataset.haldoExperienceBound !== "true") {
      trigger.addEventListener("click", openPanel);
      trigger.dataset.haldoExperienceBound = "true";
    }
  }
  function installKeyboardSupport() {
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        var panel = document.getElementById(OVERLAY_ID);
        if (panel && panel.classList.contains("active")) { event.preventDefault(); closePanel(); }
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "d") {
        event.preventDefault(); openPanel();
      }
    });
    ["mouseup","touchend","pointerup"].forEach(function (name) {
      window.addEventListener(name, function () { window.setTimeout(clampDraggedWindows, 0); }, { passive: true });
    });
    window.addEventListener("resize", function () { window.setTimeout(reflowWindows, 50); });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", function () { window.setTimeout(reflowWindows, 50); });
    var sidebar = document.getElementById("sidebar");
    if (sidebar && window.MutationObserver && sidebar.dataset.haldoWorkspaceObserved !== "true") {
      sidebar.dataset.haldoWorkspaceObserved = "true";
      var sidebarObserver = new MutationObserver(function () {
        window.setTimeout(reflowWindows, 0);
      });
      sidebarObserver.observe(sidebar, { attributes: true, attributeFilter: ["class", "style"] });
      sidebar.addEventListener("transitionend", function (event) {
        if (event.target === sidebar && event.propertyName === "transform") {
          window.setTimeout(reflowWindows, 0);
        }
      });
    }
  }

  function init() {
    injectStyles(); applySettings(); installTopbarButtons(); observeWindows(); installKeyboardSupport();
    if (H.Win && typeof H.Win.open === "function" && !H.Win.open.__haldoExperienceWrapped) {
      var originalOpen = H.Win.open;
      var wrappedOpen = function () {
        var id = originalOpen.apply(this, arguments);
        var win = document.getElementById(id);
        if (win) decorateWindow(win);
        return id;
      };
      wrappedOpen.__haldoExperienceWrapped = true; H.Win.open = wrappedOpen;
    }
    console.info("[HalDo Experience] v1.5.0 bereit · App-Menü A–Z · elf Stilvarianten mit Glasoptionen · gemeinsame obere Fenstersteuerung links/rechts · adaptive App-Fenster.");
  }

  var API = {
    version: "1.5.0", open: openPanel, close: closePanel, setStyle: setStyle,
    setDensity: setDensity, setWindowFill: setWindowFill, setWindowDock: setWindowDock,
    getSettings: function () { return Object.assign({}, settings, {appOverrides:Object.assign({},settings.appOverrides)}); },
    setWindowRail: setWindowRail,
    setGlobalPreference: setGlobalPreference,
    getAppSettings: getAppSettings,
    setAppSettings: saveAppSettings,
    resetAppSettings: resetAppSettings,
    bindWindow: function (winOrId, appId) {
      var win = typeof winOrId === "string" ? document.getElementById(winOrId) : winOrId;
      if (!win || !win.classList || !(win.classList.contains("window") || win.classList.contains("win-pro"))) return false;
      if (appId) { win.dataset.haldoAppId = String(appId); delete win.dataset.haldoAppKey; }
      bindAppSettings(win); applyWindowSettings(win); fitWindow(win,win.dataset.haldoMaximized === "true"); return true;
    },
    presets: PRESETS, personas: ROLES
  };
  H.Experience = API; H.Appearance = API;
  H.AppMenu = Object.freeze({version:"1.0.0",register:registerAppMenuItems,refresh:refreshAppMenu});
  /* This script is loaded after the complete shell markup, so install synchronously.
     This guarantees the window adapter exists before any user can launch an app. */
  init();
})(window, document);

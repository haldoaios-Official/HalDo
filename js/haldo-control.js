/* HalDo Control v1 — shared, consent-gated input event contract.
 * This module normalizes existing keyboard/pointer/touch/Voice Hub events
 * and provides a lifecycle for future local gaze/blink/face/head/hand adapters.
 * It does not claim that sensor detectors are installed when no adapter exists.
 */
(function (global) {
  "use strict";

  var H = global.HalDo = global.HalDo || {};
  if (H.Control) return;

  var VERSION = "1.0.0";
  var REQUIRED_EVENTS = [
    "pointer.move", "focus.enter", "focus.leave", "action.select",
    "action.cancel", "navigation.scroll", "navigation.back",
    "view.zoom.in", "view.zoom.out", "view.rotate", "view.pan",
    "text.dictation", "voice.command"
  ];
  var SENSOR_MODES = ["gaze", "blink", "face", "head", "hands"];
  var CAMERA_MODES = new Set(SENSOR_MODES);
  var MODE_LABELS = {
    gaze: "Blicksteuerung",
    blink: "Absichtliches Blinzeln",
    face: "Gesichtsbewegungen",
    head: "Kopfbewegungen",
    hands: "Handgesten"
  };
  var MODE_EVENTS = {
    gaze: ["pointer.move", "focus.enter"],
    blink: ["action.select", "action.cancel"],
    face: ["action.select", "action.cancel"],
    head: ["pointer.move", "navigation.scroll", "navigation.back", "view.rotate", "view.pan"],
    hands: ["pointer.move", "action.select", "action.cancel", "navigation.scroll",
      "view.zoom.in", "view.zoom.out", "view.rotate", "view.pan"]
  };

  var profiles = new Map();
  var listeners = new Map();
  var adapters = new Map();
  var enabled = new Set();
  var starting = new Map();
  var cameraUsers = new Set();
  var cameraStream = null;
  var cameraRequest = null;
  var activeAppId = null;
  var paused = false;
  var lastSelectAt = 0;
  var lastPointerAt = 0;
  var panel = null;
  var adapterErrors = {};

  function safeText(value, limit) {
    return String(value == null ? "" : value).slice(0, limit || 300);
  }

  function monotonicNow() {
    var perf = global.performance;
    if (perf && typeof perf.now === "function") return perf.now();
    return Date.now();
  }

  function eventTimestamp() {
    var perf = global.performance;
    if (perf && typeof perf.now === "function" && Number.isFinite(perf.timeOrigin)) {
      return perf.timeOrigin + perf.now();
    }
    return Date.now();
  }

  function escapeHtml(value) {
    return safeText(value, 120).replace(/[&<>"']/g, function (ch) {
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch];
    });
  }

  function activeWindowFor(target) {
    if (target && typeof target.closest === "function") {
      var win = target.closest(".window,.window-pro,.win-pro");
      if (win) return win;
    }
    return null;
  }

  function resolveAppId(target) {
    var win = activeWindowFor(target);
    if (win && win.dataset && win.dataset.haldoAppId) return win.dataset.haldoAppId;
    if (H.VoiceHub && typeof H.VoiceHub.getContext === "function") {
      try {
        var ctx = H.VoiceHub.getContext();
        if (ctx && ctx.appId) return String(ctx.appId);
      } catch (_) {}
    }
    return activeAppId;
  }

  function ensureProfile(appId, source) {
    var id = String(appId || "").trim();
    if (!id) throw new Error("HalDo.Control benötigt eine stabile App-ID.");
    var old = profiles.get(id);
    var app = (H.Registry && Array.isArray(H.Registry.featured))
      ? H.Registry.featured.find(function (item) { return item && item.id === id; })
      : null;
    var profile = {
      appId: id,
      name: safeText(source && source.name || app && app.n || id, 100),
      contractVersion: VERSION,
      requiredEvents: REQUIRED_EVENTS.slice(),
      nativeFallbacks: ["keyboard", "mouse", "touch"],
      subscribers: old ? old.subscribers : 0,
      sensorConsent: old ? Object.assign({}, old.sensorConsent || {}) : {},
      status: old && old.subscribers > 0 ? "subscribed" : "contract-available"
    };
    profiles.set(id, profile);
    return profile;
  }

  function notify(event, payload) {
    var set = listeners.get(event);
    if (!set) return;
    Array.from(set).forEach(function (handler) {
      try { handler(payload); }
      catch (error) { console.error("[HalDo.Control] Listener-Fehler:", error); }
    });
  }

  function dispatch(appId, type, source, payload) {
    if (!appId || !REQUIRED_EVENTS.includes(type)) return false;
    var profile = profiles.get(String(appId)) || ensureProfile(appId);
    var event = Object.freeze({
      appId: String(appId),
      type: type,
      source: source,
      timestamp: eventTimestamp(),
      payload: payload
    });
    var direct = listeners.get(String(appId));
    var all = listeners.get("*");
    [direct, all].forEach(function (set) {
      if (!set) return;
      Array.from(set).forEach(function (handler) {
        try { handler(event); }
        catch (error) { console.error("[HalDo.Control] App-Handler-Fehler:", error); }
      });
    });
    notify("event", event);
    profile.status = profile.subscribers > 0 ? "subscribed" : "contract-available";
    return true;
  }

  function basicPayload(input) {
    var p = input && typeof input === "object" ? input : {};
    var out = {};
    ["x", "y", "dx", "dy", "deltaY", "confidence"].forEach(function (key) {
      if (Number.isFinite(Number(p[key]))) out[key] = Number(p[key]);
    });
    ["direction", "gesture", "key", "text"].forEach(function (key) {
      if (typeof p[key] === "string") out[key] = safeText(p[key], key === "text" ? 2000 : 80);
    });
    if (typeof p.intentional === "boolean") out.intentional = p.intentional;
    if (typeof p.final === "boolean") out.final = p.final;
    if (typeof p.language === "string") out.language = safeText(p.language, 24);
    return out;
  }

  function hasConsent(appId, mode) {
    if (!appId) return false;
    var profile = profiles.get(String(appId));
    return !!(profile && profile.sensorConsent && profile.sensorConsent[mode] === true);
  }

  function grantConsent(appId, mode) {
    if (!navigator.userActivation || !navigator.userActivation.isActive) {
      return { ok:false, status:"user-activation-required" };
    }
    if (!appId || String(appId) !== String(activeAppId) || !SENSOR_MODES.includes(mode) || !adapters.has(mode)) {
      return { ok:false, status:"invalid-consent-request" };
    }
    var profile = profiles.get(String(appId)) || ensureProfile(appId);
    profile.sensorConsent[mode] = true;
    refreshPanel();
    notify("consent", { appId:String(appId), mode:mode, granted:true });
    return { ok:true, status:"granted" };
  }

  function revokeConsent(appId, mode) {
    if (!appId || String(appId) !== String(activeAppId) || !SENSOR_MODES.includes(mode)) return false;
    var profile = profiles.get(String(appId));
    if (profile) delete profile.sensorConsent[mode];
    cancelPendingMode(mode);
    if (enabled.has(mode)) disableMode(mode);
    refreshPanel();
    notify("consent", { appId:String(appId), mode:mode, granted:false });
    return true;
  }

  function emitFromAdapter(mode, type, input) {
    if (paused || !enabled.has(mode) || !MODE_EVENTS[mode] || !MODE_EVENTS[mode].includes(type)) return false;
    if (!activeAppId || !hasConsent(activeAppId, mode)) return false;
    var payload = basicPayload(input);
    var confidence = Number(payload.confidence);
    if (!Number.isFinite(confidence) || confidence < 0.75) return false;

    // Sensor selection/cancellation must always be explicitly intentional.
    if ((type === "action.select" || type === "action.cancel") && payload.intentional !== true) return false;
    // A blink selection requires the separately detected intentional double-blink gesture.
    if (mode === "blink" && type === "action.select" &&
        payload.gesture !== "intentional-double-blink") return false;

    if (type === "action.select") {
      var now = monotonicNow();
      if (now - lastSelectAt < 650) return false;
      lastSelectAt = now;
    }
    return dispatch(activeAppId, type, mode, payload);
  }

  function stopCameraIfUnused() {
    if (cameraUsers.size || !cameraStream) return;
    try {
      cameraStream.getTracks().forEach(function (track) {
        try { track.stop(); } catch (_) {}
      });
    } catch (_) {}
    cameraStream = null;
  }

  function releaseCamera(mode) {
    cameraUsers.delete(mode);
    stopCameraIfUnused();
  }

  function cancelPendingMode(mode) {
    var pending = starting.get(mode);
    if (!pending) return false;
    try { pending.controller.abort(); } catch (_) {}
    releaseCamera(mode);
    return true;
  }

  function requestCameraStream() {
    if (cameraStream) return Promise.resolve(cameraStream);
    if (cameraRequest) {
      var pendingError = new Error("Ein anderer Kamerastart wartet noch auf die Browserfreigabe.");
      pendingError.kind = "camera-request-pending";
      return Promise.reject(pendingError);
    }
    var request = navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    }).then(function (stream) {
      cameraStream = stream;
      return stream;
    });
    cameraRequest = request;
    request.then(function () {
      if (cameraRequest === request) cameraRequest = null;
    }, function () {
      if (cameraRequest === request) cameraRequest = null;
    });
    return request;
  }

  async function disableMode(mode) {
    cancelPendingMode(mode);
    var adapter = adapters.get(mode);
    if (!adapter || !enabled.has(mode)) {
      releaseCamera(mode);
      return { ok: true, status: "already-disabled" };
    }
    enabled.delete(mode);
    try {
      await adapter.stop();
    } catch (error) {
      adapterErrors[mode] = "Der Eingabeadapter konnte nicht sauber beendet werden.";
    }
    releaseCamera(mode);
    notify("capability", status());
    refreshPanel();
    return { ok: true, status: "disabled" };
  }

  async function enableMode(mode) {
    if (paused) return { ok: false, status: "paused", message: "Die Steuerung ist pausiert." };
    if (!SENSOR_MODES.includes(mode)) return { ok: false, status: "invalid-mode" };
    var adapter = adapters.get(mode);
    if (!adapter) return { ok: false, status: "not-available", message: MODE_LABELS[mode] + " ist noch nicht integriert." };
    if (!activeAppId) return { ok:false, status:"no-active-app", message:"Öffne zuerst eine HalDo-App." };
    var requestedAppId = String(activeAppId);
    if (!hasConsent(requestedAppId, mode)) return { ok:false, status:"consent-required", message:"Bitte erlaube diesen Sensor zuerst ausdrücklich für die aktive App." };
    if (enabled.has(mode)) return { ok: true, status: "enabled" };
    if (starting.has(mode)) return { ok:false, status:"already-starting", message:"Der Sensormodus wird bereits gestartet." };
    if (typeof AbortController !== "function") {
      return { ok:false, status:"abort-controller-unavailable", message:"Der Browser kann einen laufenden Sensorstart nicht sicher abbrechen." };
    }

    var controller = new AbortController();
    var pending = { appId:requestedAppId, controller:controller };
    starting.set(mode, pending);
    var stream = null;
    function consentStillValid() {
      return !controller.signal.aborted && !paused &&
        String(activeAppId || "") === requestedAppId && hasConsent(requestedAppId, mode);
    }
    function cancelledResult() {
      return { ok:false, status:"consent-revoked", message:"Der App-Kontext oder die Sensorfreigabe hat sich während des Starts geändert. Der Sensor wurde nicht aktiviert." };
    }
    try {
      if (CAMERA_MODES.has(mode)) {
        if (!global.navigator || !navigator.mediaDevices ||
            typeof navigator.mediaDevices.getUserMedia !== "function") {
          return { ok: false, status: "device-unavailable", message: "Kamerazugriff wird von diesem Browser nicht unterstützt." };
        }
        // Require a genuine transient browser user activation as well as a visible UI consent.
        if (!navigator.userActivation || !navigator.userActivation.isActive) {
          return { ok:false, status:"user-activation-required", message:"Bitte starte den Kameramodus direkt über die sichtbare HalDo-Schaltfläche." };
        }
        // Browser permission prompts cannot be dismissed by script. If consent changes
        // while one is open, a late stream is stopped before an adapter ever receives it.
        stream = await requestCameraStream();
        if (!consentStillValid()) {
          stopCameraIfUnused();
          return cancelledResult();
        }
        cameraUsers.add(mode);
      }
      if (!consentStillValid()) {
        releaseCamera(mode);
        return cancelledResult();
      }
      var result = await adapter.start({
        stream: stream,
        appId: requestedAppId,
        signal: controller.signal,
        emit: function (type, payload) { return emitFromAdapter(mode, type, payload); }
      });
      if (!consentStillValid()) {
        try { await adapter.stop(); } catch (_) {}
        releaseCamera(mode);
        return cancelledResult();
      }
      if (result === false) throw new Error("Adapter-Start wurde abgelehnt.");
      enabled.add(mode);
      delete adapterErrors[mode];
      notify("capability", status());
      refreshPanel();
      return { ok: true, status: "enabled" };
    } catch (error) {
      try { await adapter.stop(); } catch (_) {}
      releaseCamera(mode);
      if (!consentStillValid()) return cancelledResult();
      if (error && error.kind === "camera-request-pending") {
        return { ok:false, status:"camera-request-pending", message:"Ein anderer Kamerastart wartet noch auf die Browserfreigabe. Bitte versuche es danach erneut." };
      }
      adapterErrors[mode] = "Der Eingabeadapter konnte nicht gestartet werden.";
      refreshPanel();
      return { ok: false, status: "error", message: adapterErrors[mode] };
    } finally {
      if (starting.get(mode) === pending) starting.delete(mode);
      refreshPanel();
    }
  }

  function registerAdapter(mode, adapter) {
    if (!SENSOR_MODES.includes(mode)) throw new Error("Unbekannter HalDo-Steuerungsmodus.");
    if (!adapter || typeof adapter.start !== "function" || typeof adapter.stop !== "function") {
      throw new Error("Ein Eingabeadapter benötigt start() und stop().");
    }
    if (enabled.has(mode)) throw new Error("Aktiven Eingabeadapter zuerst stoppen.");
    adapters.set(mode, adapter);
    delete adapterErrors[mode];
    refreshPanel();
    notify("capability", status());
    return function () {
      disableMode(mode).finally(function () {
        adapters.delete(mode);
        refreshPanel();
        notify("capability", status());
      });
    };
  }

  function registerApp(appId, profile) {
    var next = ensureProfile(appId, profile || {});
    refreshPanel();
    return Object.assign({}, next, { requiredEvents: next.requiredEvents.slice() });
  }

  function subscribe(appId, handler) {
    if (typeof handler !== "function") throw new Error("HalDo.Control.subscribe benötigt eine Funktion.");
    var id = String(appId || "");
    if (id !== "*") ensureProfile(id);
    if (!listeners.has(id)) listeners.set(id, new Set());
    var set = listeners.get(id);
    set.add(handler);
    if (id !== "*") {
      var profile = profiles.get(id);
      profile.subscribers = set.size;
      profile.status = "subscribed";
    }
    return function () {
      set.delete(handler);
      if (id !== "*") {
        var profile = profiles.get(id);
        if (profile) {
          profile.subscribers = set.size;
          profile.status = set.size ? "subscribed" : "contract-available";
        }
      }
    };
  }

  function setActiveApp(appId) {
    var previousId = activeAppId;
    activeAppId = appId ? String(appId) : null;
    if (activeAppId) ensureProfile(activeAppId);
    if (previousId !== activeAppId) {
      SENSOR_MODES.forEach(function (mode) {
        var pending = starting.get(mode);
        if (pending && pending.appId !== activeAppId) cancelPendingMode(mode);
        if (enabled.has(mode) && !hasConsent(activeAppId, mode)) disableMode(mode);
      });
    }
    notify("active-app", { appId: activeAppId });
    refreshPanel();
    return activeAppId;
  }

  function status() {
    var registered = (H.Registry && Array.isArray(H.Registry.featured))
      ? H.Registry.featured.filter(function (app) { return app && app.id; }).length
      : profiles.size;
    return {
      version: VERSION,
      activeAppId: activeAppId,
      registeredApps: profiles.size,
      registryApps: registered,
      subscribedApps: Array.from(profiles.values()).filter(function (p) { return p.subscribers > 0; }).length,
      requiredEvents: REQUIRED_EVENTS.slice(),
      paused: paused,
      manualInput: { keyboard: true, mouse: true, touch: true },
      voiceHub: !!(H.VoiceHub && typeof H.VoiceHub.on === "function"),
      modalities: SENSOR_MODES.map(function (mode) {
        return {
          id: mode,
          name: MODE_LABELS[mode],
          available: adapters.has(mode),
          enabled: enabled.has(mode),
          consented: hasConsent(activeAppId, mode),
          consentAppId: hasConsent(activeAppId, mode) ? activeAppId : null,
          starting: starting.has(mode),
          status: enabled.has(mode) ? "enabled" : starting.has(mode) ? "starting" : adapters.has(mode) ? "ready" : "not-integrated",
          error: adapterErrors[mode] || null
        };
      })
    };
  }

  function statusText() {
    var s = status();
    return [
      "HalDo Control v" + VERSION,
      "Registrierte Apps: " + s.registeredApps + " · Apps mit Control-Abonnement: " + s.subscribedApps,
      "Standardsteuerung: Tastatur, Maus und Touch verfügbar",
      "HalDo Voice Hub: " + (s.voiceHub ? "verbunden" : "nicht verfügbar"),
      s.modalities.map(function (m) { return m.name + ": " + (m.enabled ? "aktiv" : m.available ? "bereit, noch nicht aktiviert" : "Erkennungsmodul noch nicht integriert"); }).join("\n"),
      "Kamera und Mikrofon werden nicht im Hintergrund gestartet."
    ].join("\n");
  }

  function renderPanel() {
    if (!panel || !panel.isConnected) return;
    var s = status();
    var modes = s.modalities.map(function (mode) {
      var state = mode.enabled ? "Aktiv" : mode.starting ? "Startvorgang läuft" : mode.available ? (mode.consented ? "Für diese App freigegeben" : "Freigabe für aktive App fehlt") : "Noch nicht integriert";
      var action = !mode.available
        ? '<button type="button" class="hc-btn" disabled>Erkennungsmodul fehlt</button>'
        : !s.activeAppId
          ? '<button type="button" class="hc-btn" disabled>Erst App öffnen</button>'
          : mode.starting
            ? '<button type="button" class="hc-btn" disabled>Start wird geprüft …</button>'
            : mode.enabled
              ? '<button type="button" class="hc-btn" data-control-disable="' + mode.id + '">Deaktivieren</button>'
              : !mode.consented
                ? '<button type="button" class="hc-btn hc-primary" data-control-consent="' + mode.id + '">Für aktive App freigeben</button>'
                : '<div class="hc-actions"><button type="button" class="hc-btn hc-primary" data-control-enable="' + mode.id + '">Mit Kamera starten</button><button type="button" class="hc-btn" data-control-revoke="' + mode.id + '">Freigabe entziehen</button></div>';
      return '<div class="hc-mode"><div><strong>' + MODE_LABELS[mode.id] + '</strong><div class="hc-muted">' + state + '</div></div>' + action + '</div>';
    }).join("");
    panel.innerHTML =
      '<div class="hc-dialog" role="dialog" aria-modal="true" aria-labelledby="hc-title">' +
        '<div class="hc-header"><div><h2 id="hc-title">HalDo gemeinsame Steuerung</h2><p>Eine Eingabeschnittstelle für alle HalDo-Apps A–Z</p></div>' +
        '<button type="button" class="hc-close" data-control-close aria-label="Steuerung schließen">×</button></div>' +
        '<div class="hc-summary"><strong>' + s.registeredApps + ' registrierte Apps</strong><span> · ' + s.subscribedApps + ' mit aktivem Control-Abonnement</span><p>' + (s.activeAppId ? "Aktive App: " + escapeHtml(s.activeAppId) : "Noch keine aktive App erkannt") + '</p></div>' +
        '<div class="hc-native"><strong>Standardsteuerung verfügbar</strong><p>Tastatur · Maus · Touch · ' + (s.voiceHub ? "HalDo Voice Hub verbunden" : "Voice Hub nicht verfügbar") + '</p></div>' +
        '<h3>Optionale Sensoreingaben</h3>' + modes +
        '<p class="hc-muted">Jeder Sensormodus braucht zuerst eine ausdrückliche Freigabe für die aktive App und danach einen eigenen Start. Beim Wechsel zu einer App ohne Freigabe wird der Sensor beendet. Kamera und Mikrofon bleiben aus, solange du keinen verfügbaren Modus ausdrücklich startest.</p>' +
        '<div class="hc-actions"><button type="button" class="hc-btn" data-control-pause>' + (s.paused ? "Fortsetzen" : "Alle Sensoren pausieren") + '</button>' +
        '<button type="button" class="hc-btn hc-danger" data-control-stop>Alle Sensoren stoppen</button></div>' +
        '<div class="hc-muted" role="status" aria-live="polite" data-control-feedback></div>' +
      '</div>';
  }

  function ensureStyles() {
    if (document.getElementById("haldo-control-styles")) return;
    var style = document.createElement("style");
    style.id = "haldo-control-styles";
    style.textContent =
      ".haldo-control-overlay{position:fixed;inset:0;z-index:100020;background:rgba(1,7,18,.78);display:grid;place-items:center;padding:18px;}" +
      ".hc-dialog{width:min(620px,100%);max-height:min(86vh,760px);overflow:auto;border:1px solid var(--accent,#00e5ff);border-radius:18px;background:#071528;color:#eef8ff;padding:18px;box-shadow:0 20px 70px rgba(0,0,0,.62);font:14px/1.5 system-ui,sans-serif;}" +
      ".hc-header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.hc-header h2{margin:0;color:var(--accent,#00e5ff);font-size:20px}.hc-header p,.hc-muted,.hc-summary p{margin:5px 0;color:#b9c9d8;font-size:12px;line-height:1.55}.hc-close{width:38px;height:38px;border-radius:10px;border:1px solid #496179;background:#102842;color:#fff;font-size:22px;cursor:pointer;}" +
      ".hc-summary,.hc-native{margin:14px 0;padding:12px;border:1px solid rgba(0,229,255,.25);border-radius:12px;background:rgba(0,229,255,.06)}.hc-dialog h3{margin:18px 0 8px;font-size:14px}.hc-mode{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid rgba(180,210,230,.16)}.hc-mode strong{display:block}.hc-btn{min-height:38px;padding:8px 11px;border:1px solid #45627e;border-radius:10px;background:#102842;color:#fff;font:600 12px system-ui,sans-serif;cursor:pointer}.hc-primary{border-color:var(--accent,#00e5ff);background:rgba(0,229,255,.16)}.hc-danger{border-color:#db6372;color:#ffdce0}.hc-btn:disabled{opacity:.55;cursor:not-allowed}.hc-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.hc-dialog button:focus-visible{outline:2px solid #fff;outline-offset:3px}@media(max-width:520px){.haldo-control-overlay{padding:8px}.hc-dialog{padding:13px}.hc-mode{align-items:flex-start;flex-direction:column}.hc-mode .hc-btn{width:100%}}";
    document.head.appendChild(style);
  }

  function open() {
    if (panel && panel.isConnected) {
      renderPanel();
      return panel;
    }
    ensureStyles();
    panel = document.createElement("section");
    panel.id = "haldo-control-center";
    panel.className = "haldo-control-overlay";
    panel.addEventListener("click", async function (event) {
      var button = event.target.closest("button");
      if (!button) return;
      var feedback = panel.querySelector("[data-control-feedback]");
      if (button.hasAttribute("data-control-close")) {
        panel.remove();
        panel = null;
        return;
      }
      if (button.dataset.controlConsent) {
        var consentResult = grantConsent(activeAppId, button.dataset.controlConsent);
        if (feedback && panel) feedback.textContent = consentResult.ok ? "Sensorzugriff für diese App freigegeben. Du kannst den Modus jetzt separat starten." : "Die App-Freigabe konnte nicht erteilt werden.";
        refreshPanel();
        return;
      }
      if (button.dataset.controlRevoke) {
        revokeConsent(activeAppId, button.dataset.controlRevoke);
        if (feedback && panel) feedback.textContent = "Sensorfreigabe für diese App entzogen.";
        refreshPanel();
        return;
      }
      if (button.dataset.controlEnable) {
        var result = await enableMode(button.dataset.controlEnable);
        if (feedback && panel) feedback.textContent = result.message || (result.ok ? "Steuerungsmodus aktiviert." : "Steuerungsmodus konnte nicht aktiviert werden.");
        refreshPanel();
        return;
      }
      if (button.dataset.controlDisable) {
        await disableMode(button.dataset.controlDisable);
        if (feedback && panel) feedback.textContent = "Steuerungsmodus beendet.";
        refreshPanel();
        return;
      }
      if (button.hasAttribute("data-control-pause")) {
        if (paused) {
          paused = false;
          if (feedback) feedback.textContent = "Steuerung fortgesetzt. Sensormodi müssen einzeln erneut aktiviert werden.";
        } else {
          await pauseAll();
          if (feedback) feedback.textContent = "Alle Sensormodi pausiert.";
        }
        refreshPanel();
        return;
      }
      if (button.hasAttribute("data-control-stop")) {
        await stopAll();
        if (feedback) feedback.textContent = "Alle Sensormodi gestoppt; Kamerastream freigegeben.";
        refreshPanel();
      }
    });
    document.body.appendChild(panel);
    renderPanel();
    panel.querySelector("[data-control-close]")?.focus();
    return panel;
  }

  function refreshPanel() {
    if (panel && panel.isConnected) renderPanel();
  }

  async function pauseAll() {
    paused = true;
    await Promise.all(SENSOR_MODES.map(disableMode));
    notify("paused", { paused: true });
    refreshPanel();
    return true;
  }

  async function stopAll() {
    await Promise.all(SENSOR_MODES.map(disableMode));
    paused = true;
    if (cameraStream) {
      try { cameraStream.getTracks().forEach(function (track) { track.stop(); }); } catch (_) {}
      cameraStream = null;
    }
    cameraUsers.clear();
    notify("paused", { paused: true });
    refreshPanel();
    return true;
  }

  function resume() {
    paused = false;
    notify("paused", { paused: false });
    refreshPanel();
    return true;
  }

  function emitNative(type, target, payload, source) {
    var appId = resolveAppId(target);
    if (!appId) return false;
    if (!profiles.has(String(appId))) ensureProfile(appId);
    return dispatch(appId, type, source, basicPayload(payload));
  }

  function onPointerMove(event) {
    var now = monotonicNow();
    if (now - lastPointerAt < 25) return;
    lastPointerAt = now;
    var win = activeWindowFor(event.target);
    if (!win) return;
    var rect = win.getBoundingClientRect();
    var width = Math.max(1, rect.width), height = Math.max(1, rect.height);
    emitNative("pointer.move", event.target, {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / height))
    }, event.pointerType === "touch" ? "touch" : "pointer");
  }

  function installNativeInputs() {
    document.addEventListener("pointermove", onPointerMove, { passive: true, capture: true });
    document.addEventListener("click", function (event) {
      var win = activeWindowFor(event.target);
      if (!win) return;
      var target = event.target.closest && event.target.closest("button,a,[role='button'],input,select,textarea,[tabindex]");
      if (!target) return;
      emitNative("action.select", event.target, {
        gesture: "native-click",
        key: target.getAttribute("aria-label") || target.textContent || target.tagName
      }, event.pointerType === "touch" ? "touch" : "pointer");
    }, true);
    document.addEventListener("focusin", function (event) {
      var win = activeWindowFor(event.target);
      if (!win) return;
      if (win.dataset && win.dataset.haldoAppId) setActiveApp(win.dataset.haldoAppId);
      emitNative("focus.enter", event.target, { key: event.target.getAttribute("aria-label") || event.target.tagName }, "keyboard");
    }, true);
    document.addEventListener("focusout", function (event) {
      if (activeWindowFor(event.target)) emitNative("focus.leave", event.target, {}, "keyboard");
    }, true);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") emitNative("action.cancel", event.target, { key: "Escape" }, "keyboard");
      if (event.altKey && event.key === "ArrowLeft") emitNative("navigation.back", event.target, { key: "Alt+ArrowLeft" }, "keyboard");
    }, true);
    document.addEventListener("wheel", function (event) {
      if (activeWindowFor(event.target)) emitNative("navigation.scroll", event.target, { deltaY: event.deltaY }, "pointer");
    }, { passive: true, capture: true });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") pauseAll();
    });
    global.addEventListener("pagehide", stopAll);
  }

  function bridgeVoiceHub() {
    if (!H.VoiceHub || typeof H.VoiceHub.on !== "function") return;
    H.VoiceHub.on("app:opened", function (payload) {
      if (payload && payload.app && payload.app.id) setActiveApp(payload.app.id);
    });
    H.VoiceHub.on("transcript", function (payload) {
      if (!payload || !payload.text) return;
      var context = payload.context || {};
      var appId = context.appId || activeAppId;
      if (appId && appId !== activeAppId) setActiveApp(appId);
      var voiceState = H.VoiceHub.getState ? H.VoiceHub.getState() : {};
      var type = voiceState && voiceState.dictation ? "text.dictation" : "voice.command";
      dispatch(appId, type, "voice", basicPayload({
        text: payload.text,
        language: payload.language || "",
        final: true
      }));
    });
  }

  function init() {
    if (H.Registry && Array.isArray(H.Registry.featured)) {
      H.Registry.featured.forEach(function (app) {
        if (app && app.id) ensureProfile(app.id, { name: app.n });
      });
    }
    installNativeInputs();
    bridgeVoiceHub();
    var dock = document.getElementById("haldoVoiceHub");
    var voiceRow = dock && dock.querySelector(".hv-panel .hv-row");
    if (voiceRow && !voiceRow.querySelector("[data-hc-open]")) {
      var controlButton = document.createElement("button");
      controlButton.type = "button";
      controlButton.className = "hv-btn";
      controlButton.setAttribute("data-hc-open", "");
      controlButton.textContent = "🎛️ Steuerung";
      voiceRow.appendChild(controlButton);
      dock.addEventListener("click", function (event) {
        if (event.target.closest("[data-hc-open]")) open();
      });
    }
    var previousLaunch = H.Launch;
    if (typeof previousLaunch === "function") {
      H.Launch = function (app) {
        if (app && app.id) setActiveApp(app.id);
        return previousLaunch.apply(this, arguments);
      };
    }
    if (H.AppVoice && typeof H.AppVoice.command === "function") {
      H.AppVoice.command("haldo-control-center",
        ["öffne haldo steuerung", "öffne steuerungszentrum", "öffne control center"],
        function () { open(); return "HalDo gemeinsame Steuerung wurde geöffnet."; });
    }
    console.info("[HalDo.Control] Shared input contract v" + VERSION + " bereit. Sensoradapter:",
      adapters.size, "Apps:", profiles.size);
  }

  H.Control = Object.freeze({
    version: VERSION,
    requiredEvents: REQUIRED_EVENTS.slice(),
    sensorModes: SENSOR_MODES.slice(),
    registerApp: registerApp,
    subscribe: subscribe,
    registerAdapter: registerAdapter,
    activateApp: setActiveApp,
    getAppProfile: function (id) {
      var p = profiles.get(String(id));
      return p ? Object.assign({}, p, {
        requiredEvents: p.requiredEvents.slice(),
        nativeFallbacks: p.nativeFallbacks.slice(),
        sensorConsent: Object.assign({}, p.sensorConsent || {})
      }) : null;
    },
    enable: enableMode,
    disable: disableMode,
    pause: pauseAll,
    resume: resume,
    stop: stopAll,
    status: status,
    summary: statusText,
    open: open
  });
  global.HalDoControl = H.Control;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);

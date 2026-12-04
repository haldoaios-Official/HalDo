/* HalDo Central Device Hub — shared, capability-gated app integration core.
 * The hub never invents connectivity. A module reports only evidence it owns.
 */
(function (global) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (H.DeviceHub && H.DeviceHub.version === '1.0.0') return;

  var modules = Object.create(null);
  var adapters = Object.create(null);
  var listeners = [];
  var sequence = 0;
  var ALLOWED_STATUS = ['ready', 'inventory-only', 'permission-required', 'restricted', 'unavailable', 'error'];

  function validId(value) {
    return /^[a-z0-9][a-z0-9._-]{1,63}$/.test(String(value || ''));
  }
  function cleanText(value, max) {
    return String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 160);
  }
  function emit(type, payload) {
    sequence += 1;
    var event = { type: type, sequence: sequence, emittedAt: new Date().toISOString(), payload: payload || {} };
    listeners.slice().forEach(function (listener) {
      try { listener(event); } catch (error) { console.warn('[HalDo Device Hub] listener failed:', error); }
    });
    try {
      if (H.Events && typeof H.Events.emit === 'function') H.Events.emit('device-hub:' + type, event);
    } catch (_) {}
    return event;
  }
  function subscribe(callback) {
    if (typeof callback !== 'function') throw new TypeError('Device Hub subscriber muss eine Funktion sein.');
    listeners.push(callback);
    return function () {
      var index = listeners.indexOf(callback);
      if (index >= 0) listeners.splice(index, 1);
    };
  }
  function registerModule(descriptor) {
    if (!descriptor || !validId(descriptor.id) || !cleanText(descriptor.name, 120)) {
      throw new TypeError('Device-Hub-Modul benötigt eine gültige ID und einen Namen.');
    }
    if (modules[descriptor.id]) return false;
    if (typeof descriptor.getStatus !== 'function') throw new TypeError('Device-Hub-Modul benötigt getStatus().');
    var actions = Object.create(null);
    (Array.isArray(descriptor.actions) ? descriptor.actions : []).forEach(function (action) {
      if (!action || !validId(action.id) || typeof action.run !== 'function') return;
      var risk = action.risk || 'safe';
      if (['safe', 'confirm', 'blocked'].indexOf(risk) < 0) return;
      actions[action.id] = { id: action.id, name: cleanText(action.name || action.id, 120), risk: risk, run: action.run };
    });
    modules[descriptor.id] = {
      id: descriptor.id,
      name: cleanText(descriptor.name, 120),
      domain: cleanText(descriptor.domain || 'device', 40),
      version: cleanText(descriptor.version || 'unknown', 40),
      description: cleanText(descriptor.description || '', 240),
      getStatus: descriptor.getStatus,
      open: typeof descriptor.open === 'function' ? descriptor.open : null,
      actions: actions,
      registeredAt: new Date().toISOString()
    };
    emit('module-registered', { id: descriptor.id, name: modules[descriptor.id].name, domain: modules[descriptor.id].domain });
    return true;
  }
  function registerAdapter(descriptor) {
    if (!descriptor || !validId(descriptor.id) || !cleanText(descriptor.name || descriptor.id, 120) ||
        typeof descriptor.getStatus !== 'function') {
      throw new TypeError('Adapter benötigt ID, Name und getStatus().');
    }
    if (adapters[descriptor.id]) return false;
    adapters[descriptor.id] = {
      id: descriptor.id,
      name: cleanText(descriptor.name || descriptor.id, 120),
      domain: cleanText(descriptor.domain || 'device', 40),
      getStatus: descriptor.getStatus
    };
    emit('adapter-registered', { id: descriptor.id, name: adapters[descriptor.id].name });
    return true;
  }
  function safeStatus(provider, fallbackId) {
    try {
      var result = provider();
      if (!result || typeof result !== 'object') throw new Error('Statusantwort fehlt.');
      var status = ALLOWED_STATUS.indexOf(result.status) >= 0 ? result.status : 'unavailable';
      return {
        status: status,
        source: cleanText(result.source || fallbackId, 120),
        observedAt: cleanText(result.observedAt || new Date().toISOString(), 40),
        summary: cleanText(result.summary || '', 240),
        live: result.live === true,
        capabilities: Array.isArray(result.capabilities) ? result.capabilities.map(function (item) { return cleanText(item, 80); }).slice(0, 40) : []
      };
    } catch (error) {
      return { status: 'error', source: fallbackId, observedAt: new Date().toISOString(), summary: cleanText(error && error.message || 'Status konnte nicht gelesen werden.', 240), live: false, capabilities: [] };
    }
  }
  function getSnapshot() {
    var moduleRows = Object.keys(modules).map(function (id) {
      var module = modules[id];
      return {
        id: module.id, name: module.name, domain: module.domain, version: module.version,
        description: module.description, open: !!module.open,
        status: safeStatus(module.getStatus, module.id),
        actions: Object.keys(module.actions).map(function (key) {
          var action = module.actions[key];
          return { id: action.id, name: action.name, risk: action.risk };
        })
      };
    });
    var adapterRows = Object.keys(adapters).map(function (id) {
      var adapter = adapters[id];
      return { id: adapter.id, name: adapter.name, domain: adapter.domain, status: safeStatus(adapter.getStatus, adapter.id) };
    });
    return {
      version: '1.0.0',
      observedAt: new Date().toISOString(),
      moduleCount: moduleRows.length,
      adapterCount: adapterRows.length,
      liveModuleCount: moduleRows.filter(function (item) { return item.status.live; }).length,
      modules: moduleRows,
      adapters: adapterRows,
      assistant: {
        jarvis: !!(H.Jarvis && typeof H.Jarvis.runSkill === 'function'),
        voiceHub: !!(H.VoiceHub && (typeof H.VoiceHub.readActive === 'function' || typeof H.VoiceHub.speak === 'function')),
        livingIdentity: !!(H.LivingIdentity && typeof H.LivingIdentity.setActivity === 'function'),
        identityBridge: !!(H.IdentityBridge && typeof H.IdentityBridge.sync === 'function'),
        cyborgVisual: !!(H.LivingIdentity && typeof H.LivingIdentity.setActivity === 'function')
      }
    };
  }
  async function requestAction(moduleId, actionId, options) {
    var module = modules[moduleId];
    var action = module && module.actions[actionId];
    if (!action) return { ok: false, status: 'unavailable', message: 'Aktion ist für dieses Modul nicht registriert.' };
    if (action.risk === 'blocked') return { ok: false, status: 'blocked', message: 'Diese Aktion ist gesperrt.' };
    if (action.risk === 'confirm' && !(options && options.confirmed === true)) {
      return { ok: false, status: 'confirmation-required', message: 'Diese Aktion benötigt eine ausdrückliche Bestätigung.' };
    }
    try {
      var result = await action.run(options && options.payload || {});
      emit('action-completed', { moduleId: moduleId, actionId: actionId, status: 'completed' });
      return { ok: true, status: 'completed', result: result == null ? null : result };
    } catch (error) {
      emit('action-failed', { moduleId: moduleId, actionId: actionId, message: cleanText(error && error.message || error, 180) });
      return { ok: false, status: 'error', message: cleanText(error && error.message || error, 240) };
    }
  }
  function openModule(id) {
    var module = modules[id];
    if (!module || !module.open) return false;
    module.open();
    emit('module-opened', { id: id });
    return true;
  }
  function assistantSummary() {
    var snapshot = getSnapshot();
    return 'HalDo Device Hub: ' + snapshot.moduleCount + ' App-Module, ' + snapshot.adapterCount +
      ' Adapter, ' + snapshot.liveModuleCount + ' Module mit ausdrücklich gemeldetem Live-Status. ' +
      'Browser-Inventar ist kein Nachweis einer aktiven Geräteverbindung.';
  }

  H.DeviceHub = {
    version: '1.0.0',
    registerModule: registerModule,
    registerAdapter: registerAdapter,
    subscribe: subscribe,
    getSnapshot: getSnapshot,
    assistantSummary: assistantSummary,
    openModule: openModule,
    requestAction: requestAction
  };
  console.info('[HalDo Device Hub] Shared integration core ready; device links require trusted adapters.');
})(window);

/* HalDo AI / KI / Jarvis / Voice / Cyborg integration bridge.
 * Assistant skills are read-only by default. Device changes remain app-owned and confirmation-gated.
 */
(function (global) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (!H.DeviceHub || H.AIDeviceBridge) return;
  var skillIds = [];
  function registerSkill(skill) {
    if (!H.Jarvis || typeof H.Jarvis.registerSkill !== 'function') return false;
    try {
      H.Jarvis.registerSkill(skill);
      skillIds.push(skill.id);
      return true;
    } catch (error) {
      console.warn('[HalDo AI Bridge] Skill konnte nicht registriert werden:', skill.id, error);
      return false;
    }
  }
  registerSkill({
    id: 'device-hub-summary',
    name: 'HalDo Geräte-Hub Status lesen',
    description: 'Liest die registrierten HalDo-Gerätemodule und deren gemeldeten Status. Keine Geräteänderung.',
    permission: 'system.read',
    run: function () { return H.DeviceHub.assistantSummary(); }
  });
  registerSkill({
    id: 'device-hub-connected-apps',
    name: 'Verknüpfte HalDo-Geräte-Apps auflisten',
    description: 'Listet K.I.T.T., Kamera-Verwaltung und weitere angemeldete HalDo-Module. Inventar ist kein Pairing-Nachweis.',
    permission: 'system.read',
    run: function () {
      var snapshot = H.DeviceHub.getSnapshot();
      return snapshot.modules.map(function (item) {
        return item.name + ': ' + item.status.status + (item.status.live ? ' (Live-Status gemeldet)' : ' (kein Live-Gerätenachweis)');
      }).join('\n') || 'Noch keine Module registriert.';
    }
  });
  registerSkill({
    id: 'device-hub-device-control',
    name: 'Geräte-Konfiguration oder Fernsteuerung',
    description: 'Über Jarvis in dieser Browser-Version gesperrt. Erfordert einen nativ authentifizierten Adapter, Vorschau und explizite Bestätigung.',
    permission: 'system.admin',
    run: function () { throw new Error('Fernsteuerung ist ohne geprüften nativen Geräteadapter nicht verfügbar.'); }
  });

  var allowedCyborgStates = ['friendly', 'happy', 'thinking', 'surprised', 'serious', 'listening', 'speaking'];
  function setCyborgActivity(activity) {
    var next = String(activity || '').toLowerCase();
    if (allowedCyborgStates.indexOf(next) === -1) return false;
    if (!H.LivingIdentity || typeof H.LivingIdentity.setActivity !== 'function') return false;
    try { return H.LivingIdentity.setActivity(next) === true; }
    catch (error) {
      console.warn('[HalDo AI Bridge] Cyborg visual state was not applied:', error);
      return false;
    }
  }
  registerSkill({
    id: 'device-hub-cyborg-activity',
    name: 'Cyborg-Avatar-Zustand setzen',
    description: 'Setzt nur einen erlaubten visuellen Living-Identity-Zustand (freundlich, zuhören, denken, sprechen usw.); keine Geräte- oder Systemrechte.',
    permission: 'avatar.update',
    run: function (context) {
      var activity = context && context.activity ? context.activity : 'friendly';
      if (!setCyborgActivity(activity)) throw new Error('Living Identity ist nicht verfügbar oder der Avatar-Zustand ist nicht erlaubt.');
      return 'Cyborg-Avatarzustand gesetzt: ' + activity;
    }
  });

  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try {
      H.AppVoice.command('cyborg-listening', ['cyborg zuhören', 'cyborg hört zu', 'cyborg listening'], function () {
        return setCyborgActivity('listening') ? 'Cyborg hört zu.' : 'Living Identity ist nicht verfügbar.';
      });
      H.AppVoice.command('cyborg-thinking', ['cyborg denken', 'cyborg denkt', 'cyborg thinking'], function () {
        return setCyborgActivity('thinking') ? 'Cyborg denkt nach.' : 'Living Identity ist nicht verfügbar.';
      });
      H.AppVoice.command('cyborg-friendly', ['cyborg freundlich', 'cyborg normal', 'cyborg freundlich sein'], function () {
        return setCyborgActivity('friendly') ? 'Cyborg ist wieder freundlich.' : 'Living Identity ist nicht verfügbar.';
      });
      H.AppVoice.command('device-hub-status', [
        'geräte hub status', 'device hub status', 'welche geräte sind verbunden', 'haldo geräte status'
      ], function () { return H.DeviceHub.assistantSummary(); });
    } catch (error) {
      console.warn('[HalDo AI Bridge] Voice-Befehl konnte nicht registriert werden:', error);
    }
  }

  H.AIDeviceBridge = {
    version: '1.0.0',
    skillIds: function () { return skillIds.slice(); },
    setCyborgActivity: setCyborgActivity,
    getContext: function () {
      var snapshot = H.DeviceHub.getSnapshot();
      return {
        deviceHub: snapshot,
        identityBridge: snapshot.assistant.identityBridge,
        livingIdentity: snapshot.assistant.livingIdentity,
        cyborgVisual: snapshot.assistant.cyborgVisual,
        voiceHub: snapshot.assistant.voiceHub,
        jarvis: snapshot.assistant.jarvis
      };
    }
  };
  console.info('[HalDo AI Bridge] Read-only assistant and voice skills connected.');
})(window);

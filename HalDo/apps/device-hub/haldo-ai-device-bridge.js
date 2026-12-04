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
    risk: 'safe',
    run: function () { return H.DeviceHub.assistantSummary(); }
  });
  registerSkill({
    id: 'device-hub-connected-apps',
    name: 'Verknüpfte HalDo-Geräte-Apps auflisten',
    description: 'Listet K.I.T.T., Kamera-Verwaltung und weitere angemeldete HalDo-Module. Inventar ist kein Pairing-Nachweis.',
    risk: 'safe',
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
    risk: 'blocked',
    run: function () { throw new Error('Fernsteuerung ist ohne geprüften nativen Geräteadapter nicht verfügbar.'); }
  });

  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try {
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
    getContext: function () {
      var snapshot = H.DeviceHub.getSnapshot();
      return {
        deviceHub: snapshot,
        identityBridge: !!H.IdentityBridge,
        cyborgVisual: !!(H.Cyborg || H['visual-experience'] || H.IdentityBridge),
        voiceHub: snapshot.assistant.voiceHub,
        jarvis: snapshot.assistant.jarvis
      };
    }
  };
  console.info('[HalDo AI Bridge] Read-only assistant and voice skills connected.');
})(window);

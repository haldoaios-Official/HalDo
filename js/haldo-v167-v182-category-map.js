/* HalDo v167-v182 shared A-Z category integration.
 * Keep one canonical placement per stable app ID, including modules whose older
 * registration API was optional or unavailable in the current shell.
 */
(function (window) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Master || typeof H.Master.getCategoryApps !== 'function') return;
  if (H.__v167v182CategoryMap) return;
  H.__v167v182CategoryMap = true;

  var additions = Object.freeze({
    D: ['pflegeprotokoll-pro', 'arzttermine-pro', 'document-scanner', 'data-vault'],
    K: ['krankheitslexikon-pro'],
    L: ['laborwerte-pro'],
    M: ['medikamentenplan-pro', 'medikamentenlexikon-pro'],
    P: ['privacy-center'],
    S: ['pdf-center']
  });
  var previous = H.Master.getCategoryApps.bind(H.Master);
  H.Master.getCategoryApps = function (letter) {
    var registry = H.Registry && Array.isArray(H.Registry.featured) ? H.Registry.featured : [];
    var byId = Object.create(null);
    registry.forEach(function (app) {
      if (app && typeof app.id === 'string') byId[app.id] = app;
    });

    var result = [];
    var seen = Object.create(null);
    (previous(letter) || []).forEach(function (entry) {
      if (!entry || typeof entry.id !== 'string' || seen[entry.id]) return;
      seen[entry.id] = true;
      result.push(entry);
    });

    (additions[letter] || []).forEach(function (id) {
      if (seen[id] || !byId[id]) return;
      seen[id] = true;
      result.push({
        id: id,
        name: byId[id].n || byId[id].name || id,
        icon: byId[id].i || byId[id].icon || '📱'
      });
    });
    return result;
  };

  H.Master.v167v182CategoryMap = additions;
  console.info('[HalDo v167-v182] A-Z category ownership normalized; duplicate placements removed.');
})(window);

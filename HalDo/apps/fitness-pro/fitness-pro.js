/* HalDo Fitness Pro — canonical app module.
 * Keeps the legacy haldo_fitness_v1 data key and uses the shared HalDo shell services.
 * This is a basic local session counter, not a medical monitor or full training planner.
 */
(function (window) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Store || !H.Win) {
    console.error('[HalDo Fitness] HalDo core, Store or Window Manager unavailable.');
    return;
  }
  if (H.Fitness && H.Fitness.__canonicalFitnessPro) return;

  var KEY = 'haldo_fitness_v1';
  var EXERCISES = [
    { name: 'Push-ups', id: 'pushups', icon: '💪' },
    { name: 'Squats', id: 'squats', icon: '🦵' },
    { name: 'Sit-ups', id: 'situps', icon: '🧘' }
  ];

  function readAll() {
    var value = H.Store.get(KEY, []);
    return Array.isArray(value) ? value : [];
  }

  function notifyStorageFailure(error) {
    var detail = error && error.message ? error.message : String(error || 'Unbekannter Speicherfehler');
    var message = 'Training konnte nicht gespeichert werden: ' + detail;
    if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(message, 3200, 'error');
    else console.warn('[HalDo Fitness]', message);
  }

  function saveAll(value) {
    try {
      if (typeof H.Store.setOrThrow === 'function') {
        H.Store.setOrThrow(KEY, value);
      } else if (H.Store.set(KEY, value) === false) {
        throw new Error('Der HalDo-Speicher hat den Schreibvorgang abgelehnt.');
      }
      return true;
    } catch (error) {
      notifyStorageFailure(error);
      return false;
    }
  }

  function totalFor(entries, exerciseId) {
    return entries.reduce(function (sum, item) {
      return sum + (item && item.t === exerciseId && Number.isFinite(item.n) ? item.n : 0);
    }, 0);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function render(root) {
    var entries = readAll();
    var cards = EXERCISES.map(function (exercise) {
      return '<article class="hdfit-card" style="padding:10px;background:rgba(0,229,255,.08);border-radius:10px;text-align:center;border:1px solid var(--border)">' +
        '<div style="font-size:22px">' + exercise.icon + '</div>' +
        '<div style="font-size:11px;margin-top:2px">' + escapeHtml(exercise.name) + '</div>' +
        '<div data-fit-total="' + exercise.id + '" style="font-size:16px;font-weight:bold;color:var(--accent);margin-top:4px">' + totalFor(entries, exercise.id) + '</div>' +
        '<button type="button" data-fit="' + exercise.id + '" class="chip" style="font-size:11px;margin-top:6px;width:100%">+10</button>' +
        '</article>';
    }).join('');

    var history = entries.slice(0, 20).map(function (entry) {
      var exercise = EXERCISES.find(function (item) { return item.id === entry.t; });
      var name = exercise ? exercise.name : 'Unbekannte Übung';
      var date = entry.ts ? new Date(entry.ts).toLocaleDateString('de-DE') : 'Ohne Datum';
      return '<div style="padding:8px;background:rgba(0,255,136,.06);border-radius:8px;margin-bottom:4px;display:flex;justify-content:space-between;gap:8px;font-size:12px">' +
        '<span>' + escapeHtml(name) + '</span><span style="color:var(--accent)">+' + (Number.isFinite(entry.n) ? entry.n : 0) + '</span><span style="opacity:.6">' + escapeHtml(date) + '</span></div>';
    }).join('');

    root.innerHTML =
      '<section class="hdfit-app" style="padding:6px">' +
        '<header style="padding:12px;margin-bottom:12px;border:1px solid var(--border);border-radius:12px;background:rgba(0,229,255,.06)">' +
          '<strong style="font-size:16px;color:var(--accent)">💪 HalDo Fitness Pro</strong>' +
          '<p style="font-size:11px;opacity:.72;margin-top:5px">Einfache Trainings-Sessions lokal auf diesem Gerät erfassen</p>' +
        '</header>' +
        '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:12px">' + cards + '</div>' +
        '<div style="font-size:12px;font-weight:600;margin-bottom:8px">📊 Letzte 20 Sessions</div>' +
        '<div data-fit-history style="max-height:280px;overflow-y:auto">' + (history || '<p style="text-align:center;opacity:.5;padding:20px">Keine Einträge</p>') + '</div>' +
        '<p style="font-size:10px;opacity:.58;margin-top:10px">Die Daten bleiben lokal im HalDo-Browserspeicher. Kein Cloud-Sync, keine medizinische Bewertung und kein vollständiger Trainingsplan.</p>' +
      '</section>';

    root.querySelectorAll('[data-fit]').forEach(function (button) {
      button.addEventListener('click', function () {
        var current = readAll();
        current.unshift({ t: button.dataset.fit, n: 10, ts: Date.now() });
        if (!saveAll(current)) return;
        if (H.Sound && typeof H.Sound.play === 'function') H.Sound.play('success');
        render(root);
      });
    });
  }

  H.Fitness = {
    __canonicalFitnessPro: true,
    version: '1.0.0',
    open: function () {
      var rootId = 'haldo-fitness-root-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      H.Win.open('💪 HalDo Fitness Pro', '<div id="' + rootId + '" style="height:100%;overflow:auto"></div>', { w: 460, h: 600 });
      window.setTimeout(function () {
        var root = document.getElementById(rootId);
        if (root && root.isConnected) render(root);
      }, 80);
    },
    all: readAll
  };

  console.info('[HalDo Fitness] Canonical module v1.0.0 ready; legacy storage key preserved.');
})(window);

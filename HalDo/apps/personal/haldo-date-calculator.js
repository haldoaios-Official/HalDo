/* HalDo Date Calculator Pro — canonical Registry app implementation.
 * Pure calendar arithmetic; no network access and no guessed public holidays.
 */
(function (window, document) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Store) {
    console.error('[HalDo Date Calculator] Shared Window/Store APIs are unavailable.');
    return;
  }
  var VERSION = '1.0.0';
  if (H.PersonalDateCalculator && H.PersonalDateCalculator.version === VERSION) return;
  var HISTORY_KEY = 'personal_datecalc_history_v1';

  function uid() {
    return 'date-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch];
    });
  }
  function localDateValue(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function parseDate(value, label) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) throw new Error(label + ': bitte ein gültiges Datum auswählen.');
    var year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    var date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      throw new Error(label + ': das Datum ist ungültig.');
    }
    return date;
  }
  function dateString(date) {
    return date.getUTCFullYear() + '-' + String(date.getUTCMonth() + 1).padStart(2, '0') + '-' + String(date.getUTCDate()).padStart(2, '0');
  }
  function addMonthsClamped(date, months) {
    var originalDay = date.getUTCDate();
    var first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
    var lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(originalDay, lastDay)));
  }
  function addDateUnits(date, amount, unit, direction) {
    var signed = amount * (direction === 'subtract' ? -1 : 1);
    var result = new Date(date.getTime());
    if (unit === 'days') result.setUTCDate(result.getUTCDate() + signed);
    else if (unit === 'weeks') result.setUTCDate(result.getUTCDate() + signed * 7);
    else if (unit === 'months') result = addMonthsClamped(result, signed);
    else if (unit === 'years') result = addMonthsClamped(result, signed * 12);
    else throw new Error('Bitte eine gültige Zeiteinheit auswählen.');
    if (!Number.isFinite(result.getTime())) throw new Error('Das Ergebnis liegt außerhalb des unterstützten Kalenderbereichs.');
    return result;
  }
  function weekdayName(date) {
    return new Intl.DateTimeFormat('de-DE', { weekday:'long', timeZone:'UTC' }).format(date);
  }
  function isoWeek(date) {
    var target = new Date(date.getTime());
    target.setUTCDate(target.getUTCDate() + 4 - (target.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
    return Math.ceil((((target - yearStart) / 86400000) + 1) / 7);
  }
  function isLeapYear(year) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  }
  function countWorkingDays(start, end) {
    var first = new Date(start.getTime()), last = new Date(end.getTime());
    if (first > last) { var temp = first; first = last; last = temp; }
    var count = 0;
    for (var cursor = new Date(first.getTime() + 86400000); cursor <= last; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      var day = cursor.getUTCDay();
      if (day !== 0 && day !== 6) count += 1;
    }
    return count;
  }
  function readHistory() {
    try {
      var value = H.Store.get(HISTORY_KEY, []);
      if (!Array.isArray(value)) return [];
      return value.filter(function (item) {
        return item && typeof item.id === 'string' && typeof item.label === 'string' &&
          typeof item.result === 'string' && typeof item.at === 'string';
      }).slice(0, 20);
    } catch (error) {
      console.warn('[HalDo Date Calculator] History read failed:', error);
      return [];
    }
  }
  function writeHistory(list) {
    if (typeof H.Store.setOrThrow === 'function') {
      if (H.Store.setOrThrow(HISTORY_KEY, list) === false) throw new Error('Der lokale Speicher hat den Schreibvorgang abgelehnt.');
      return true;
    }
    if (typeof H.Store.set !== 'function' || H.Store.set(HISTORY_KEY, list) === false) {
      throw new Error('Der lokale Speicher hat den Schreibvorgang abgelehnt.');
    }
    return true;
  }
  function open() {
    var id = 'hd-datecalc-' + uid();
    H.Win.open('📅 HalDo Datumsrechner Pro',
      '<div class="hddc-root" data-hd-app="datecalc" id="' + esc(id) + '" style="height:100%;overflow:auto;padding:12px"></div>',
      { w:760, h:740 });
    window.setTimeout(function () { mount(id); }, 70);
  }
  function mount(id) {
    var root = document.getElementById(id);
    if (!root || !root.isConnected) return;
    var history = readHistory();
    var activeTab = 'add';

    function setStatus(message, isError) {
      var node = root.querySelector('[data-dc-status]');
      if (!node) return;
      node.textContent = message || '';
      node.classList.toggle('error', !!isError);
    }
    function addHistory(label, result) {
      var next = [{ id:uid(), label:label, result:result, at:new Date().toISOString() }].concat(history).slice(0, 20);
      try {
        writeHistory(next);
        history = next;
        renderHistory();
      } catch (error) {
        setStatus('Berechnung angezeigt, Verlauf aber nicht gespeichert: ' + error.message, true);
      }
    }
    function renderHistory() {
      var list = root.querySelector('[data-dc-history]');
      if (!list) return;
      list.innerHTML = history.length ? history.slice(0, 10).map(function (item) {
        return '<li><span>' + esc(item.label) + '</span><strong>' + esc(item.result) + '</strong></li>';
      }).join('') : '<li class="hddc-empty">Noch keine Berechnungen gespeichert.</li>';
      var count = root.querySelector('[data-dc-history-count]');
      if (count) count.textContent = history.length + ' gespeichert';
    }
    function renderTool() {
      if (activeTab === 'add') {
        return '<section class="hddc-panel"><h3>Datum addieren oder abziehen</h3>' +
          '<label class="hddc-label" for="' + id + '-base">Ausgangsdatum</label><input id="' + id + '-base" class="hddc-field" type="date" data-dc-base value="' + localDateValue() + '">' +
          '<div class="hddc-grid"><div><label class="hddc-label" for="' + id + '-amount">Anzahl</label><input id="' + id + '-amount" class="hddc-field" type="number" min="0" max="100000" step="1" value="1" data-dc-amount></div>' +
          '<div><label class="hddc-label" for="' + id + '-unit">Einheit</label><select id="' + id + '-unit" class="hddc-field" data-dc-unit><option value="days">Tage</option><option value="weeks">Wochen</option><option value="months">Monate</option><option value="years">Jahre</option></select></div>' +
          '<div><label class="hddc-label" for="' + id + '-direction">Richtung</label><select id="' + id + '-direction" class="hddc-field" data-dc-direction><option value="add">Hinzufügen</option><option value="subtract">Abziehen</option></select></div></div>' +
          '<button type="button" class="hddc-btn primary" data-dc-calculate>Berechnen</button>' +
          '<div class="hddc-result" data-dc-result role="status">Wähle Datum und Zeitraum.</div>' +
          '<p class="hddc-muted">Monate und Jahre werden auf den letzten gültigen Kalendertag begrenzt, z. B. 31. Januar → 29. Februar im Schaltjahr.</p></section>';
      }
      if (activeTab === 'difference') {
        return '<section class="hddc-panel"><h3>Datumsabstand und Arbeitstage</h3>' +
          '<label class="hddc-label" for="' + id + '-start">Startdatum</label><input id="' + id + '-start" class="hddc-field" type="date" data-dc-start value="' + localDateValue() + '">' +
          '<label class="hddc-label" for="' + id + '-end">Enddatum</label><input id="' + id + '-end" class="hddc-field" type="date" data-dc-end value="' + localDateValue() + '">' +
          '<button type="button" class="hddc-btn primary" data-dc-gap-calc>Abstand berechnen</button>' +
          '<div class="hddc-result" data-dc-result role="status">Wähle beide Daten.</div>' +
          '<p class="hddc-muted">Arbeitstage: Montag bis Freitag nach dem Startdatum bis einschließlich Enddatum. Gesetzliche Feiertage und regionale Sondertage sind nicht abgezogen.</p></section>';
      }
      return '<section class="hddc-panel"><h3>Kalenderinformationen</h3>' +
        '<label class="hddc-label" for="' + id + '-info-date">Datum</label><input id="' + id + '-info-date" class="hddc-field" type="date" data-dc-info-date value="' + localDateValue() + '">' +
        '<button type="button" class="hddc-btn primary" data-dc-info-calc>Kalenderdaten anzeigen</button>' +
        '<div class="hddc-result" data-dc-result role="status">Wähle ein Datum.</div></section>';
    }
    function render() {
      root.innerHTML = '<style>' +
        '.hddc{color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif;display:grid;gap:12px}.hddc *{box-sizing:border-box}' +
        '.hddc-hero{padding:16px;border:1px solid rgba(0,229,255,.24);border-radius:15px;background:linear-gradient(120deg,rgba(0,160,220,.14),rgba(145,90,220,.12))}.hddc-title{font-size:19px;font-weight:850;color:var(--accent,#00e5ff)}' +
        '.hddc-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.hddc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.hddc-panel{padding:14px;border:1px solid rgba(0,229,255,.18);border-radius:13px;background:rgba(5,20,42,.55);min-width:0}' +
        '.hddc-field{width:100%;min-width:0;padding:9px;border:1px solid rgba(0,229,255,.2);border-radius:9px;background:rgba(0,8,24,.65);color:inherit;font:inherit}.hddc-label{display:block;margin:8px 0 4px;font-size:11px;opacity:.82}' +
        '.hddc-btn{padding:8px 11px;border:1px solid rgba(0,229,255,.28);border-radius:9px;background:rgba(0,160,220,.12);color:inherit;font:inherit;cursor:pointer}.hddc-btn:focus-visible{outline:2px solid var(--accent,#00e5ff);outline-offset:2px}.hddc-btn.primary{background:linear-gradient(110deg,#00d8ef,#65aaff);color:#031320;font-weight:800;border:0}' +
        '.hddc-result{padding:14px;margin-top:12px;border:1px solid rgba(0,229,255,.22);border-radius:11px;background:rgba(0,150,210,.08);font-size:18px;font-weight:800;color:var(--accent,#00e5ff);overflow-wrap:anywhere}.hddc-muted{font-size:11px;opacity:.72}.hddc-history{padding-left:20px}.hddc-history li{margin:7px 0}.hddc-history li strong{display:block;color:var(--accent,#00e5ff)}.hddc-status{min-height:18px;font-size:11px;color:#8fffd0}.hddc-status.error{color:#ff9eae}.hddc-empty{padding:8px;opacity:.65}' +
        '@media(max-width:580px){.hddc-grid{grid-template-columns:1fr}}' +
        '</style><div class="hddc"><header class="hddc-hero"><div class="hddc-title">📅 HalDo Datumsrechner Pro</div><div class="hddc-muted">Kalenderarithmetik, Datumsabstände und Kalenderdaten – lokal und ohne externe Dienste.</div></header>' +
        '<nav class="hddc-row" aria-label="Datumsrechner-Funktionen"><button type="button" class="hddc-btn' + (activeTab === 'add' ? ' primary' : '') + '" data-dc-tab="add">Datum verschieben</button>' +
        '<button type="button" class="hddc-btn' + (activeTab === 'difference' ? ' primary' : '') + '" data-dc-tab="difference">Abstand</button>' +
        '<button type="button" class="hddc-btn' + (activeTab === 'calendar' ? ' primary' : '') + '" data-dc-tab="calendar">Kalenderdaten</button></nav>' +
        renderTool() +
        '<section class="hddc-panel"><div class="hddc-row"><strong>Letzte Berechnungen</strong><span class="hddc-muted" data-dc-history-count></span><button type="button" class="hddc-btn" data-dc-clear-history>Verlauf löschen</button></div><ol class="hddc-history" data-dc-history></ol></section>' +
        '<div class="hddc-status" data-dc-status role="status" aria-live="polite"></div></div>';
      renderHistory();
    }
    root.addEventListener('click', function (event) {
      var button = event.target.closest('button');
      if (!button || !root.contains(button)) return;
      if (button.dataset.dcTab) { activeTab = button.dataset.dcTab; render(); return; }
      if (button.hasAttribute('data-dc-calculate')) {
        try {
          var base = parseDate(root.querySelector('[data-dc-base]').value, 'Ausgangsdatum');
          var amount = Number(root.querySelector('[data-dc-amount]').value);
          var unit = root.querySelector('[data-dc-unit]').value;
          var direction = root.querySelector('[data-dc-direction]').value;
          if (!Number.isInteger(amount) || amount < 0 || amount > 100000) throw new Error('Bitte eine ganze Anzahl zwischen 0 und 100.000 eingeben.');
          var resultDate = addDateUnits(base, amount, unit, direction);
          var result = dateString(resultDate) + ' (' + weekdayName(resultDate) + ')';
          root.querySelector('[data-dc-result]').textContent = result;
          addHistory(dateString(base) + ' · ' + (direction === 'add' ? '+' : '−') + amount + ' ' + unit, result);
          setStatus('Datum erfolgreich berechnet.');
        } catch (error) { setStatus(error.message || 'Berechnung fehlgeschlagen.', true); }
        return;
      }
      if (button.hasAttribute('data-dc-gap-calc')) {
        try {
          var start = parseDate(root.querySelector('[data-dc-start]').value, 'Startdatum');
          var end = parseDate(root.querySelector('[data-dc-end]').value, 'Enddatum');
          var rawDays = Math.abs(Math.round((end.getTime() - start.getTime()) / 86400000));
          var workingDays = countWorkingDays(start, end);
          var resultText = rawDays + ' Kalendertage · ' + workingDays + (workingDays === 1 ? ' Arbeitstag' : ' Arbeitstage') + ' (Mo–Fr)';
          root.querySelector('[data-dc-result]').textContent = resultText;
          addHistory(dateString(start) + ' → ' + dateString(end), resultText);
          setStatus('Datumsabstand berechnet.');
        } catch (error) { setStatus(error.message || 'Berechnung fehlgeschlagen.', true); }
        return;
      }
      if (button.hasAttribute('data-dc-info-calc')) {
        try {
          var date = parseDate(root.querySelector('[data-dc-info-date]').value, 'Datum');
          var year = date.getUTCFullYear();
          var resultInfo = weekdayName(date) + ' · ISO-KW ' + isoWeek(date) + ' · ' +
            (isLeapYear(year) ? 'Schaltjahr' : 'Kein Schaltjahr') + ' · ' + year;
          root.querySelector('[data-dc-result]').textContent = resultInfo;
          addHistory(dateString(date), resultInfo);
          setStatus('Kalenderinformationen berechnet.');
        } catch (error) { setStatus(error.message || 'Berechnung fehlgeschlagen.', true); }
        return;
      }
      if (button.hasAttribute('data-dc-clear-history')) {
        try {
          writeHistory([]);
          history = [];
          renderHistory();
          setStatus('Berechnungsverlauf gelöscht.');
        } catch (error) { setStatus('Der Verlauf konnte nicht gelöscht werden: ' + error.message, true); }
      }
    });
    render();
  }

  var api = { version:VERSION, open:open, parseDate:parseDate, addDateUnits:addDateUnits, isoWeek:isoWeek };
  H.PersonalDateCalculator = api;
  H.datecalc = { open:open, version:VERSION, isGenericFallback:false };
  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var app = H.Registry.featured.find(function (item) { return item && item.id === 'datecalc'; });
    if (app) { app.n = 'HalDo Datumsrechner Pro'; app.i = '📅'; }
  }
  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try { H.AppVoice.command('haldo-open-date-calculator',['öffne datumsrechner','starte datumsrechner','datum berechnen'],function () { open(); return 'HalDo Datumsrechner Pro wird geöffnet.'; }); }
    catch (error) { console.warn('[HalDo Date Calculator] Voice command registration failed:', error); }
  }
  console.info('[HalDo Date Calculator] Existing datecalc Registry entry now has a tested app implementation.');
})(window, document);

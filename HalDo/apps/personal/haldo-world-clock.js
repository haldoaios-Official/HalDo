/* HalDo World Clock Pro — existing Registry app, local IANA time zones only. */
(function (window, document) {
  'use strict';

  var H = window.HalDo;
  if (!H || !H.Win || !H.Store) {
    console.error('[HalDo World Clock] Shared Window/Store APIs are unavailable.');
    return;
  }

  var VERSION = '1.0.0';
  var STORAGE_KEY = 'personal_world_clock_v1';
  var DEFAULT_ZONES = [
    { zone: 'Europe/Berlin', label: 'Berlin' },
    { zone: 'Europe/London', label: 'London' },
    { zone: 'America/New_York', label: 'New York' },
    { zone: 'Asia/Tokyo', label: 'Tokyo' }
  ];
  var PRESETS = [
    ['Europe/Berlin', 'Berlin'],
    ['Europe/London', 'London'],
    ['Europe/Paris', 'Paris'],
    ['Europe/Istanbul', 'Istanbul'],
    ['Europe/Moscow', 'Moskau'],
    ['Africa/Cairo', 'Kairo'],
    ['Asia/Dubai', 'Dubai'],
    ['Asia/Kolkata', 'Mumbai / Kolkata'],
    ['Asia/Bangkok', 'Bangkok'],
    ['Asia/Singapore', 'Singapur'],
    ['Asia/Tokyo', 'Tokio'],
    ['Asia/Seoul', 'Seoul'],
    ['Asia/Shanghai', 'Shanghai'],
    ['Australia/Sydney', 'Sydney'],
    ['Pacific/Auckland', 'Auckland'],
    ['America/Los_Angeles', 'Los Angeles'],
    ['America/Denver', 'Denver'],
    ['America/Chicago', 'Chicago'],
    ['America/New_York', 'New York'],
    ['America/Sao_Paulo', 'São Paulo'],
    ['America/Toronto', 'Toronto'],
    ['Pacific/Honolulu', 'Honolulu']
  ];

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function normalizeTimeZone(value) {
    var zone = String(value == null ? '' : value).trim();
    if (!zone || zone.length > 96) {
      throw new Error('Bitte eine IANA-Zeitzone eingeben, zum Beispiel Europe/Berlin.');
    }
    try {
      return new Intl.DateTimeFormat('en-US', { timeZone: zone }).resolvedOptions().timeZone;
    } catch (_) {
      throw new Error('Diese Zeitzone ist ungültig. Bitte einen IANA-Namen wie Europe/Berlin verwenden.');
    }
  }

  function normalizeLabel(value, zone) {
    var label = String(value == null ? '' : value).trim();
    if (!label) label = zone.split('/').pop().replace(/_/g, ' ');
    if (label.length > 48) throw new Error('Der Ortsname darf höchstens 48 Zeichen lang sein.');
    return label;
  }

  function defaultState() {
    return {
      version: 1,
      hourCycle: 'h23',
      zones: DEFAULT_ZONES.map(function (item) {
        return { zone: item.zone, label: item.label };
      })
    };
  }

  function readState() {
    var saved = null;
    try {
      saved = H.Store.get(STORAGE_KEY, null);
    } catch (error) {
      console.warn('[HalDo World Clock] Stored settings could not be read:', error);
    }
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaultState();

    var next = {
      version: 1,
      hourCycle: saved.hourCycle === 'h12' ? 'h12' : 'h23',
      zones: []
    };
    var seen = new Set();
    if (!Array.isArray(saved.zones)) return defaultState();
    if (saved.zones.length === 0) return next;

    saved.zones.slice(0, 40).forEach(function (item) {
      if (!item || typeof item !== 'object') return;
      try {
        var zone = normalizeTimeZone(item.zone);
        if (seen.has(zone)) return;
        var label = normalizeLabel(item.label, zone);
        seen.add(zone);
        next.zones.push({ zone: zone, label: label });
      } catch (_) {
        // Ignore invalid or obsolete saved entries without blocking the remaining clocks.
      }
    });
    if (!next.zones.length) next.zones = defaultState().zones;
    return next;
  }

  function writeState(state) {
    if (typeof H.Store.setOrThrow === 'function') {
      if (H.Store.setOrThrow(STORAGE_KEY, state) === false) {
        throw new Error('Der lokale HalDo-Speicher hat den Schreibvorgang abgelehnt.');
      }
      return true;
    }
    if (typeof H.Store.set !== 'function' || H.Store.set(STORAGE_KEY, state) === false) {
      throw new Error('Der lokale HalDo-Speicher hat den Schreibvorgang abgelehnt.');
    }
    return true;
  }

  function getOffsetName(zone, date) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        timeZoneName: 'shortOffset'
      }).formatToParts(date);
      var item = parts.find(function (part) { return part.type === 'timeZoneName'; });
      return item ? item.value : '';
    } catch (_) {
      return '';
    }
  }

  function formatAt(zoneValue, dateValue, hourCycle) {
    var zone = normalizeTimeZone(zoneValue);
    var date = dateValue instanceof Date ? dateValue : new Date(dateValue == null ? Date.now() : dateValue);
    if (!Number.isFinite(date.getTime())) throw new Error('Ungültiger Zeitpunkt für die Zeitzonenanzeige.');
    var cycle = hourCycle === 'h12' ? 'h12' : 'h23';
    return {
      time: new Intl.DateTimeFormat('de-DE', {
        timeZone: zone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: cycle
      }).format(date),
      date: new Intl.DateTimeFormat('de-DE', {
        timeZone: zone,
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      }).format(date),
      offset: getOffsetName(zone, date)
    };
  }

  function open() {
    var id = 'hd-world-clock-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    H.Win.open('🌍 HalDo Weltuhr Pro',
      '<div class="hdwc-root" data-hd-app="worldclock" id="' + escapeHtml(id) + '" style="height:100%;overflow:auto;padding:12px"></div>',
      { w: 940, h: 760 });
    window.setTimeout(function () { mount(id); }, 70);
  }

  function mount(id) {
    var root = document.getElementById(id);
    if (!root || !root.isConnected) return;

    var state = readState();
    var timer = null;
    var observer = null;
    var disposed = false;

    function setStatus(message, isError) {
      var node = root.querySelector('[data-wc-status]');
      if (!node) return;
      node.textContent = message || '';
      node.classList.toggle('error', !!isError);
    }

    function cleanup() {
      if (disposed) return;
      disposed = true;
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
      if (observer) {
        observer.disconnect();
        observer = null;
      }
    }

    function updateClockDisplay() {
      if (disposed || !root.isConnected) {
        cleanup();
        return;
      }
      var now = new Date();
      root.querySelectorAll('[data-wc-card]').forEach(function (card) {
        var zone = card.getAttribute('data-wc-zone');
        try {
          var formatted = formatAt(zone, now, state.hourCycle);
          var timeNode = card.querySelector('[data-wc-time]');
          var dateNode = card.querySelector('[data-wc-date]');
          var offsetNode = card.querySelector('[data-wc-offset]');
          if (timeNode) {
            timeNode.textContent = formatted.time;
            timeNode.setAttribute('datetime', now.toISOString());
          }
          if (dateNode) dateNode.textContent = formatted.date;
          if (offsetNode) offsetNode.textContent = formatted.offset;
        } catch (error) {
          var timeNodeFallback = card.querySelector('[data-wc-time]');
          if (timeNodeFallback) timeNodeFallback.textContent = 'Nicht verfügbar';
        }
      });
    }

    function renderCards() {
      var list = root.querySelector('[data-wc-cards]');
      var search = root.querySelector('[data-wc-search]');
      var count = root.querySelector('[data-wc-count]');
      if (!list) return;
      var query = search ? search.value.trim().toLocaleLowerCase('de-DE') : '';
      var visible = state.zones.filter(function (item) {
        return !query || (item.label + ' ' + item.zone).toLocaleLowerCase('de-DE').includes(query);
      });
      list.textContent = '';

      if (count) count.textContent = visible.length + ' von ' + state.zones.length + ' Orten';
      if (!visible.length) {
        var empty = document.createElement('p');
        empty.className = 'hdwc-empty';
        empty.textContent = 'Keine passenden Orte gefunden.';
        list.appendChild(empty);
      }

      visible.forEach(function (item) {
        var card = document.createElement('article');
        card.className = 'hdwc-card';
        card.setAttribute('data-wc-card', '');
        card.setAttribute('data-wc-zone', item.zone);

        var top = document.createElement('div');
        top.className = 'hdwc-card-top';
        var titleWrap = document.createElement('div');
        var title = document.createElement('h3');
        title.className = 'hdwc-city';
        title.textContent = item.label;
        var zoneLabel = document.createElement('p');
        zoneLabel.className = 'hdwc-zone';
        zoneLabel.textContent = item.zone;
        titleWrap.appendChild(title);
        titleWrap.appendChild(zoneLabel);

        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'hdwc-remove';
        remove.setAttribute('data-wc-remove', item.zone);
        remove.setAttribute('aria-label', item.label + ' entfernen');
        remove.textContent = 'Entfernen';
        top.appendChild(titleWrap);
        top.appendChild(remove);

        var time = document.createElement('time');
        time.className = 'hdwc-time';
        time.setAttribute('data-wc-time', '');
        time.setAttribute('aria-label', 'Lokale Uhrzeit für ' + item.label);

        var date = document.createElement('p');
        date.className = 'hdwc-date';
        date.setAttribute('data-wc-date', '');

        var footer = document.createElement('div');
        footer.className = 'hdwc-card-footer';
        var offset = document.createElement('span');
        offset.className = 'hdwc-offset';
        offset.setAttribute('data-wc-offset', '');
        offset.textContent = 'Zeitzonenoffset wird berechnet';
        footer.appendChild(offset);

        card.appendChild(top);
        card.appendChild(time);
        card.appendChild(date);
        card.appendChild(footer);
        list.appendChild(card);
      });

      var cycleButton = root.querySelector('[data-wc-cycle]');
      if (cycleButton) {
        cycleButton.textContent = state.hourCycle === 'h12' ? '12-Stunden-Ansicht' : '24-Stunden-Ansicht';
        cycleButton.setAttribute('aria-pressed', state.hourCycle === 'h12' ? 'true' : 'false');
      }
      updateClockDisplay();
    }

    function persist(nextState) {
      try {
        writeState(nextState);
        state = nextState;
        renderCards();
        return true;
      } catch (error) {
        setStatus('Nicht gespeichert: ' + (error.message || error), true);
        return false;
      }
    }

    function addZone() {
      try {
        var select = root.querySelector('[data-wc-preset]');
        var custom = root.querySelector('[data-wc-custom-zone]');
        var labelInput = root.querySelector('[data-wc-display-label]');
        var rawZone = custom && custom.value.trim() ? custom.value : (select ? select.value : '');
        var zone = normalizeTimeZone(rawZone);
        if (state.zones.some(function (item) { return item.zone === zone; })) {
          throw new Error('Diese Zeitzone ist bereits in deiner Weltuhr vorhanden.');
        }
        if (state.zones.length >= 40) throw new Error('Du kannst höchstens 40 Orte speichern.');
        var selectedLabel = '';
        if (select && select.value === rawZone && select.selectedOptions[0]) {
          selectedLabel = select.selectedOptions[0].getAttribute('data-wc-label') || '';
        }
        var label = normalizeLabel(labelInput && labelInput.value ? labelInput.value : selectedLabel, zone);
        var next = {
          version: 1,
          hourCycle: state.hourCycle,
          zones: state.zones.concat([{ zone: zone, label: label }])
        };
        if (!persist(next)) return;
        if (custom) custom.value = '';
        if (labelInput) labelInput.value = '';
        if (select) select.value = '';
        setStatus(label + ' wurde hinzugefügt.');
      } catch (error) {
        setStatus(error.message || 'Die Zeitzone konnte nicht hinzugefügt werden.', true);
      }
    }

    function removeZone(zoneValue) {
      var zone = String(zoneValue || '');
      var next = {
        version: 1,
        hourCycle: state.hourCycle,
        zones: state.zones.filter(function (item) { return item.zone !== zone; })
      };
      if (next.zones.length === state.zones.length) return;
      if (persist(next)) setStatus('Ort wurde aus deiner Weltuhr entfernt.');
    }

    function toggleHourCycle() {
      var next = {
        version: 1,
        hourCycle: state.hourCycle === 'h23' ? 'h12' : 'h23',
        zones: state.zones.slice()
      };
      if (persist(next)) setStatus(next.hourCycle === 'h12' ? '12-Stunden-Ansicht aktiviert.' : '24-Stunden-Ansicht aktiviert.');
    }

    root.innerHTML = '<style>' +
      '.hdwc{color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif;display:grid;gap:12px;min-width:0}.hdwc *{box-sizing:border-box}' +
      '.hdwc-hero{padding:16px;border:1px solid rgba(0,229,255,.25);border-radius:16px;background:linear-gradient(120deg,rgba(0,160,220,.16),rgba(145,90,220,.12));display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}' +
      '.hdwc-title{font-size:20px;font-weight:850;color:var(--accent,#00e5ff)}.hdwc-sub{font-size:11px;opacity:.76}.hdwc-count{font-size:11px;border:1px solid rgba(0,229,255,.22);border-radius:999px;padding:5px 9px}' +
      '.hdwc-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end}.hdwc-field{width:100%;min-width:0;padding:10px;border:1px solid rgba(0,229,255,.22);border-radius:10px;background:rgba(0,8,24,.66);color:inherit;font:inherit}.hdwc-label{display:block;font-size:11px;opacity:.8;margin:0 0 5px}' +
      '.hdwc-button{padding:9px 12px;border:1px solid rgba(0,229,255,.28);border-radius:10px;background:rgba(0,160,220,.12);color:inherit;font:inherit;cursor:pointer}.hdwc-button.primary{background:linear-gradient(110deg,#00d8ef,#65aaff);color:#031320;border:0;font-weight:850}.hdwc-button:focus-visible,.hdwc-field:focus-visible,.hdwc-remove:focus-visible{outline:2px solid var(--accent,#00e5ff);outline-offset:2px}' +
      '.hdwc-panel{padding:14px;border:1px solid rgba(0,229,255,.18);border-radius:13px;background:rgba(5,20,42,.5);min-width:0}.hdwc-panel h3{margin:0 0 10px;font-size:14px}.hdwc-add-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(130px,.7fr) auto;gap:8px;align-items:end}.hdwc-hint{font-size:10px;opacity:.68;margin:8px 0 0}' +
      '.hdwc-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;min-width:0}.hdwc-card{padding:14px;border:1px solid rgba(0,229,255,.2);border-radius:14px;background:linear-gradient(145deg,rgba(6,25,48,.84),rgba(10,34,65,.56));min-width:0;overflow:hidden}.hdwc-card-top{display:flex;justify-content:space-between;align-items:flex-start;gap:9px}.hdwc-city{margin:0;font-size:15px;font-weight:850;overflow-wrap:anywhere}.hdwc-zone{font-size:10px;opacity:.66;margin:2px 0 0;overflow-wrap:anywhere}.hdwc-time{display:block;margin:10px 0 0;color:var(--accent,#00e5ff);font-size:clamp(28px,5vw,39px);font-weight:900;letter-spacing:-1px;font-variant-numeric:tabular-nums;line-height:1.2}.hdwc-date{font-size:11px;opacity:.82;margin:6px 0 0}.hdwc-card-footer{display:flex;justify-content:space-between;gap:8px;margin-top:12px;padding-top:9px;border-top:1px solid rgba(0,229,255,.12)}.hdwc-offset{font-size:10px;opacity:.72}.hdwc-remove{padding:5px 8px;border:1px solid rgba(255,130,150,.25);border-radius:8px;background:rgba(255,90,120,.08);color:inherit;font:inherit;font-size:10px;cursor:pointer;white-space:nowrap}.hdwc-status{min-height:18px;font-size:11px;color:#8fffd0}.hdwc-status.error{color:#ff9eae}.hdwc-empty{padding:14px;opacity:.7;text-align:center}' +
      '@media(max-width:620px){.hdwc-add-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.hdwc-add-grid .wide{grid-column:1/-1}.hdwc-toolbar{grid-template-columns:minmax(0,1fr)}.hdwc-cards{grid-template-columns:minmax(0,1fr)}}' +
      '</style>' +
      '<div class="hdwc">' +
      '<header class="hdwc-hero"><div><div class="hdwc-title">🌍 HalDo Weltuhr Pro</div><div class="hdwc-sub">Weltzeiten in Echtzeit · IANA-Zeitzonen · automatische Sommer-/Winterzeit · lokal gespeichert</div></div><span class="hdwc-count" data-wc-count></span></header>' +
      '<div class="hdwc-toolbar"><div><label class="hdwc-label" for="' + id + '-search">Orte und Zeitzonen suchen</label><input class="hdwc-field" id="' + id + '-search" data-wc-search type="search" placeholder="Berlin, Tokyo, America/New_York …" autocomplete="off"></div><button type="button" class="hdwc-button" data-wc-cycle aria-pressed="false">24-Stunden-Ansicht</button></div>' +
      '<section class="hdwc-panel"><h3>Ort hinzufügen</h3><div class="hdwc-add-grid">' +
      '<div><label class="hdwc-label" for="' + id + '-preset">Vorgeschlagene Zeitzonen</label><select class="hdwc-field" id="' + id + '-preset" data-wc-preset><option value="">Zeitzone auswählen …</option>' +
      PRESETS.map(function (item) { return '<option value="' + escapeHtml(item[0]) + '" data-wc-label="' + escapeHtml(item[1]) + '">' + escapeHtml(item[1]) + ' · ' + escapeHtml(item[0]) + '</option>'; }).join('') +
      '</select></div>' +
      '<div><label class="hdwc-label" for="' + id + '-custom-zone">Eigene IANA-Zeitzone</label><input class="hdwc-field" id="' + id + '-custom-zone" data-wc-custom-zone type="text" placeholder="z. B. Australia/Sydney" autocomplete="off"></div>' +
      '<div class="wide"><label class="hdwc-label" for="' + id + '-label">Anzeigename</label><input class="hdwc-field" id="' + id + '-label" data-wc-display-label type="text" maxlength="48" placeholder="z. B. Sydney"></div>' +
      '<button type="button" class="hdwc-button primary" data-wc-add>Hinzufügen</button></div><p class="hdwc-hint">Zeitzonen werden durch den Browser formatiert. Die Sommer-/Winterzeit folgt automatisch den IANA-Regeln. Es werden weder Standort noch Netzwerkdienste benötigt.</p></section>' +
      '<div class="hdwc-status" data-wc-status role="status" aria-live="polite"></div>' +
      '<section class="hdwc-cards" data-wc-cards aria-label="Gespeicherte Weltzeiten"></section>' +
      '</div>';

    root.addEventListener('click', function (event) {
      var button = event.target.closest('button');
      if (!button || !root.contains(button)) return;
      if (button.hasAttribute('data-wc-add')) addZone();
      else if (button.hasAttribute('data-wc-cycle')) toggleHourCycle();
      else if (button.hasAttribute('data-wc-remove')) removeZone(button.getAttribute('data-wc-remove'));
    });
    root.addEventListener('input', function (event) {
      if (event.target && event.target.hasAttribute('data-wc-search')) renderCards();
    });

    renderCards();
    timer = window.setInterval(updateClockDisplay, 1000);
    if (typeof MutationObserver === 'function' && document.body) {
      observer = new MutationObserver(function () {
        if (!root.isConnected) cleanup();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  var api = {
    version: VERSION,
    open: open,
    normalizeTimeZone: normalizeTimeZone,
    formatAt: formatAt,
    readState: function () {
      var value = readState();
      return {
        version: value.version,
        hourCycle: value.hourCycle,
        zones: value.zones.map(function (item) { return { zone: item.zone, label: item.label }; })
      };
    }
  };

  H.PersonalWorldClock = api;
  H.worldclock = api;
  H.WorldClock = api;

  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try {
      H.AppVoice.command('haldo-open-world-clock',
        ['öffne weltuhr', 'starte weltuhr', 'zeige weltzeiten', 'öffne world clock'],
        function () {
          open();
          return 'HalDo Weltuhr Pro wird geöffnet.';
        });
    } catch (error) {
      console.warn('[HalDo World Clock] Voice command registration failed:', error);
    }
  }

  console.info('[HalDo World Clock] Existing worldclock Registry entry now has a local IANA world-clock implementation.');
})(window, document);

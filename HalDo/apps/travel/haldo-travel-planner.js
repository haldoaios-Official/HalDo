/* HalDo Travel Planner + Packing — canonical module.
   Keeps legacy local Store keys for backwards compatibility.
   No booking provider, live map or external travel API is claimed here. */
(function (window) {
  'use strict';
  var H = window.HalDo = window.HalDo || {};
  if (H.__travelPlannerPackingV1) return;
  if (!H.Win || typeof H.Win.open !== 'function' || !H.Store) {
    console.error('[HalDo Travel] Window or Store core is unavailable.');
    return;
  }
  H.__travelPlannerPackingV1 = true;

  var TRIP_KEY = 'haldo_trips_v1';
  var PACK_KEY = 'haldo_packing_v1';
  var VERSION = '1.0.0';
  var templates = {
    'Strand': ['Badeschuhe','Badehose','Sonnenbrille','Sonnencreme','Sonnenhut','T-Shirts','After-Sun','Buch'],
    'Stadt': ['T-Shirts','Jeans','Sneaker','Jacke','Rucksack','Kamera','Powerbank','Karten'],
    'Winter': ['Winterjacke','Handschuhe','Schal','Winterstiefel','Wollsocken','Thermoskanne','Lippenbalsam','Ski-Brille'],
    'Business': ['Hemd','Anzughose','Anzugschuhe','Aktentasche','Laptop','Ladegerät','Visitenkarten','Uhr'],
    'Wandern': ['Wanderschuhe','Rucksack','Kompass','Trinkflasche','Proviant','Sonnencreme','Regenjacke','Karte']
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }
  function openProviderDirectory(type, title, providers, width, height) {
    var links = providers.map(function (provider) {
      if (!/^https:\/\//i.test(provider.url)) return '';
      return '<a href="' + esc(provider.url) + '" target="_blank" rel="noopener noreferrer" ' +
        'style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px;' +
        'border:1px solid var(--border,rgba(0,229,255,.2));border-radius:11px;' +
        'background:rgba(0,229,255,.045);color:var(--text);text-decoration:none">' +
        '<span><strong>' + esc(provider.name) + '</strong><span style="display:block;font-size:11px;opacity:.7">' +
        esc(provider.description) + '</span></span><span aria-hidden="true">↗</span></a>';
    }).join('');
    var content = '<div class="htrav-directory" data-travel-provider-directory="' + esc(type) +
      '" style="display:grid;gap:8px;padding:8px">' +
      '<p style="font-size:11px;opacity:.7;margin:0 0 4px">Externe Anbieter-Websites. Verfügbarkeit, Preise und Buchungen werden direkt beim Anbieter geprüft; HalDo übermittelt keine Buchung.</p>' +
      links + '</div>';
    return H.Win.open(title, content, {w:width || 420,h:height || 600});
  }

  var flightProviders = [
    {name:'Google Flights',url:'https://www.google.com/travel/flights',description:'Flugsuche und Preisübersicht'},
    {name:'Skyscanner',url:'https://www.skyscanner.de',description:'Flug- und Preisvergleich'},
    {name:'Kayak',url:'https://www.kayak.de',description:'Metasuche für Reisen'},
    {name:'Momondo',url:'https://www.momondo.de',description:'Reise- und Flugvergleich'},
    {name:'Ryanair',url:'https://www.ryanair.com',description:'Direkt beim Flug-Anbieter'},
    {name:'Turkish Airlines',url:'https://www.turkishairlines.com',description:'Flüge und Airline-Service'},
    {name:'Pegasus',url:'https://www.flypgs.com',description:'Direkt beim Flug-Anbieter'},
    {name:'Eurowings',url:'https://www.eurowings.com',description:'Direkt beim Flug-Anbieter'}
  ];
  var hotelProviders = [
    {name:'Booking.com',url:'https://www.booking.com',description:'Unterkünfte und Hotels'},
    {name:'Airbnb',url:'https://www.airbnb.de',description:'Ferienwohnungen und Unterkünfte'},
    {name:'Trivago',url:'https://www.trivago.de',description:'Hotel-Preisvergleich'},
    {name:'Expedia',url:'https://www.expedia.de',description:'Hotels und Reisepakete'},
    {name:'Agoda',url:'https://www.agoda.com',description:'Unterkünfte und Hotels'},
    {name:'HRS',url:'https://www.hrs.de',description:'Hotel- und Business-Reisen'}
  ];
  H.Flights = H.Flights || {
    open:function () { return openProviderDirectory('flights','🛫 Flüge',flightProviders,420,600); }
  };
  H.Hotels = H.Hotels || {
    open:function () { return openProviderDirectory('hotels','🏨 Hotels',hotelProviders,420,560); }
  };
  function uid(prefix) {
    var random = window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    return prefix + '-' + random;
  }
  function notify(message, type) {
    try {
      if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(String(message), 2600, type || 'info');
      else if (typeof H.Notify === 'function') H.Notify(String(message), type || 'info');
      else console.info('[HalDo Travel]', message);
    } catch (error) { console.info('[HalDo Travel]', message); }
  }
  function read(key, fallback) {
    try {
      var value = H.Store.get(key, fallback);
      return value == null ? fallback : value;
    } catch (error) {
      notify('Gespeicherte Reisedaten konnten nicht gelesen werden: ' + (error.message || error), 'error');
      return fallback;
    }
  }
  function write(key, value) {
    if (typeof H.Store.setOrThrow === 'function') {
      H.Store.setOrThrow(key, value);
      return true;
    }
    if (H.Store.set(key, value) === false) throw new Error('Der HalDo-Speicher hat den Schreibvorgang abgelehnt.');
    return true;
  }
  function isDate(value) {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
    var d = new Date(value + 'T12:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }
  function dateLabel(value) {
    if (!value) return 'Ohne Datum';
    var d = new Date(value + 'T12:00:00');
    return isNaN(d.getTime()) ? 'Ungültiges Datum' : d.toLocaleDateString('de-DE');
  }
  function money(value, currency) {
    if (value === '' || value == null || !isFinite(Number(value))) return '—';
    try { return new Intl.NumberFormat('de-DE', {style:'currency',currency:currency || 'EUR'}).format(Number(value)); }
    catch (error) { return Number(value).toFixed(2) + ' ' + (currency || 'EUR'); }
  }
  function normalizeStop(stop, index) {
    stop = stop && typeof stop === 'object' ? stop : {};
    return {
      id: String(stop.id || ('legacy-stop-' + index)),
      date: String(stop.date || ''),
      time: String(stop.time || ''),
      place: String(stop.place || stop.title || '').slice(0, 160),
      notes: String(stop.notes || stop.note || '').slice(0, 1000),
      cost: stop.cost == null ? '' : String(stop.cost)
    };
  }
  function normalizeTrip(trip, index) {
    trip = trip && typeof trip === 'object' ? trip : {};
    var destination = String(trip.destination || trip.dest || '').slice(0, 160);
    var startDate = String(trip.startDate || trip.date || '');
    var endDate = String(trip.endDate || '');
    return {
      id: String(trip.id || ('legacy-trip-' + String(trip.ts || index) + '-' + index)),
      destination: destination,
      dest: destination,
      startDate: startDate,
      endDate: endDate,
      date: startDate,
      notes: String(trip.notes || '').slice(0, 3000),
      budget: trip.budget == null ? '' : String(trip.budget),
      currency: String(trip.currency || 'EUR'),
      stops: Array.isArray(trip.stops) ? trip.stops.map(normalizeStop) : [],
      ts: Number(trip.ts) || Date.now(),
      updatedAt: Number(trip.updatedAt) || Number(trip.ts) || Date.now()
    };
  }
  function trips() {
    var value = read(TRIP_KEY, []);
    if (!Array.isArray(value)) return [];
    return value.map(normalizeTrip);
  }
  function persistTrips(value) {
    return write(TRIP_KEY, value.map(function (trip, index) {
      var normalized = normalizeTrip(trip, index);
      // Keep old properties so existing consumers of haldo_trips_v1 can still read them.
      normalized.dest = normalized.destination;
      normalized.date = normalized.startDate;
      return normalized;
    }));
  }
  function normalizePacking(raw) {
    if (raw && raw.schemaVersion === 2 && Array.isArray(raw.lists)) {
      return {
        schemaVersion: 2,
        activeListId: String(raw.activeListId || ''),
        lists: raw.lists.map(function (list, listIndex) {
          list = list && typeof list === 'object' ? list : {};
          return {
            id: String(list.id || ('legacy-list-' + listIndex)),
            name: String(list.name || 'Packliste').slice(0, 100),
            tripId: String(list.tripId || ''),
            items: (Array.isArray(list.items) ? list.items : []).map(function (item, itemIndex) {
              item = item && typeof item === 'object' ? item : {};
              return {
                id: String(item.id || ('legacy-item-' + listIndex + '-' + itemIndex)),
                name: String(item.name || item.text || '').slice(0, 160),
                quantity: Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1))),
                done: Boolean(item.done),
                ts: Number(item.ts) || Date.now()
              };
            }).filter(function (item) { return item.name; })
          };
        })
      };
    }
    var lists = [];
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      var keys = Object.keys(raw);
      if (keys.length) {
        lists.push({
          id: 'legacy-packing-v1',
          name: 'Meine Packliste (Altbestand)',
          tripId: '',
          items: keys.map(function (name, index) {
            var value = raw[name];
            var done = typeof value === 'boolean' ? value : Boolean(value && value.done);
            return {id:'legacy-pack-item-' + index,name:String(name).slice(0,160),quantity:1,done:done,ts:Date.now()};
          })
        });
      }
    }
    return {schemaVersion:2,activeListId:lists[0] ? lists[0].id : '',lists:lists};
  }
  function packing() {
    return normalizePacking(read(PACK_KEY, {}));
  }
  function persistPacking(value) {
    var next = normalizePacking(value);
    if (!next.activeListId && next.lists.length) next.activeListId = next.lists[0].id;
    return write(PACK_KEY, next);
  }
  function openRoot(title, id, width, height, mount) {
    H.Win.open(title, '<div class="htrav-root" id="' + esc(id) + '" data-travel-root></div>', {w:width || 760,h:height || 720});
    window.setTimeout(function () {
      var root = document.getElementById(id);
      if (root && root.isConnected) mount(root);
    }, 75);
  }

  var CSS = '<style>' +
    '.htrav-root{box-sizing:border-box;padding:12px;color:var(--text,#eaf4ff);font:13px/1.45 system-ui,sans-serif;min-height:100%;overflow:auto;}' +
    '.htrav-root *{box-sizing:border-box;min-width:0;}' +
    '.htrav-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px;border:1px solid var(--border,rgba(0,229,255,.25));border-radius:14px;background:linear-gradient(135deg,rgba(0,205,255,.12),rgba(115,90,255,.08));margin-bottom:12px;}' +
    '.htrav-head strong{font-size:17px;color:var(--accent,#00e5ff)}.htrav-muted{opacity:.72;font-size:11px;}' +
    '.htrav-grid{display:grid;grid-template-columns:minmax(210px,.85fr) minmax(0,1.5fr);gap:10px;align-items:start;}' +
    '.htrav-card{padding:12px;border:1px solid var(--border,rgba(0,229,255,.2));border-radius:12px;background:rgba(0,229,255,.045);margin-bottom:10px;}' +
    '.htrav-card h3{margin:0 0 9px;font-size:14px}.htrav-field{display:block;width:100%;padding:9px 10px;margin:5px 0 9px;border-radius:8px;border:1px solid var(--border,rgba(0,229,255,.25));background:rgba(0,20,40,.55);color:var(--text,#eaf4ff);font:inherit;}' +
    '.htrav-row{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.htrav-row>.htrav-field{flex:1 1 130px;}' +
    '.htrav-btn{border:1px solid var(--border,rgba(0,229,255,.3));background:rgba(0,229,255,.09);color:inherit;border-radius:8px;padding:8px 11px;cursor:pointer;font:inherit;}' +
    '.htrav-btn.primary{background:rgba(0,229,255,.2);border-color:var(--accent,#00e5ff);font-weight:650}.htrav-btn.danger{border-color:rgba(255,100,100,.5);background:rgba(255,50,50,.08);}' +
    '.htrav-btn[aria-pressed=true]{border-color:var(--accent,#00e5ff);background:rgba(0,229,255,.2);}' +
    '.htrav-list{display:grid;gap:7px}.htrav-listitem{padding:10px;border:1px solid var(--border,rgba(0,229,255,.18));border-radius:10px;background:rgba(0,229,255,.035);}' +
    '.htrav-listitem.selected{border-color:var(--accent,#00e5ff);background:rgba(0,229,255,.10);}' +
    '.htrav-stop{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:9px 0;border-top:1px solid var(--border,rgba(0,229,255,.12));}' +
    '.htrav-status{min-height:18px;margin:7px 0;color:var(--accent,#00e5ff);font-size:11px;}' +
    '.htrav-empty{padding:18px;text-align:center;opacity:.65;border:1px dashed var(--border,rgba(0,229,255,.25));border-radius:10px;}' +
    '.htrav-done{text-decoration:line-through;opacity:.55}.htrav-item{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
    '.htrav-item .htrav-item-name{flex:1 1 120px;overflow-wrap:anywhere;}' +
    '@media(max-width:620px){.htrav-grid{grid-template-columns:minmax(0,1fr)}.htrav-head{display:block}.htrav-head .htrav-row{margin-top:8px}.htrav-root{padding:8px}.htrav-field{font-size:16px;}}' +
    '</style>';

  function openTripPlanner() {
    var state = {selectedId:'',editId:'',status:''};
    var rootId = uid('haldo-trips');
    function current() {
      var list = trips();
      return list.find(function (item) { return item.id === state.selectedId; }) || null;
    }
    function render(root) {
      if (!root || !root.isConnected) return;
      var list = trips();
      if (!state.selectedId && list.length) state.selectedId = list[0].id;
      var selected = current();
      var editing = state.editId ? list.find(function (item) { return item.id === state.editId; }) : null;
      var formTrip = editing || {destination:'',startDate:'',endDate:'',notes:'',budget:'',currency:'EUR'};
      root.innerHTML = CSS +
        '<div class="htrav-head"><div><strong>✈️ HalDo Reiseplaner</strong><div class="htrav-muted">Reisen, Zeiträume, Stopps, Notizen und eigenes Budget – lokal gespeichert.</div></div><div class="htrav-row"><button type="button" class="htrav-btn" data-trip-export>JSON exportieren</button></div></div>' +
        '<div class="htrav-grid"><section>' +
          '<div class="htrav-card"><h3>' + (editing ? 'Reise bearbeiten' : '＋ Neue Reise') + '</h3>' +
            '<form data-trip-form>' +
              '<label for="' + rootId + '-destination">Reiseziel</label><input id="' + rootId + '-destination" class="htrav-field" name="destination" maxlength="160" required value="' + esc(formTrip.destination) + '" placeholder="z. B. Berlin">' +
              '<div class="htrav-row"><div style="flex:1"><label for="' + rootId + '-start">Anreise / Beginn</label><input id="' + rootId + '-start" class="htrav-field" type="date" name="startDate" value="' + esc(formTrip.startDate) + '"></div><div style="flex:1"><label for="' + rootId + '-end">Abreise / Ende</label><input id="' + rootId + '-end" class="htrav-field" type="date" name="endDate" value="' + esc(formTrip.endDate) + '"></div></div>' +
              '<div class="htrav-row"><div style="flex:1"><label for="' + rootId + '-budget">Budget (optional)</label><input id="' + rootId + '-budget" class="htrav-field" type="number" min="0" max="10000000" step="0.01" name="budget" value="' + esc(formTrip.budget) + '"></div><div style="flex:1"><label for="' + rootId + '-currency">Währung</label><select id="' + rootId + '-currency" class="htrav-field" name="currency"><option value="EUR" ' + (formTrip.currency === 'EUR' ? 'selected' : '') + '>EUR</option><option value="TRY" ' + (formTrip.currency === 'TRY' ? 'selected' : '') + '>TRY</option><option value="USD" ' + (formTrip.currency === 'USD' ? 'selected' : '') + '>USD</option><option value="GBP" ' + (formTrip.currency === 'GBP' ? 'selected' : '') + '>GBP</option></select></div></div>' +
              '<label for="' + rootId + '-notes">Notizen</label><textarea id="' + rootId + '-notes" class="htrav-field" name="notes" rows="3" maxlength="3000" placeholder="Unterkunft, Hinweise, Reservierungen …">' + esc(formTrip.notes) + '</textarea>' +
              '<div class="htrav-row"><button class="htrav-btn primary" type="submit">' + (editing ? 'Änderungen speichern' : 'Reise hinzufügen') + '</button>' +
              (editing ? '<button class="htrav-btn" type="button" data-trip-cancel>Abbrechen</button>' : '') + '</div>' +
            '</form><div class="htrav-status" role="status" data-trip-status>' + esc(state.status) + '</div>' +
          '</div>' +
          '<div class="htrav-card"><h3>Meine Reisen (' + list.length + ')</h3><div class="htrav-list">' +
            (list.length ? list.map(function (item) {
              return '<div class="htrav-listitem ' + (selected && selected.id === item.id ? 'selected' : '') + '">' +
                '<button type="button" class="htrav-btn" style="width:100%;text-align:left" data-trip-select="' + esc(item.id) + '" aria-pressed="' + Boolean(selected && selected.id === item.id) + '"><strong>✈️ ' + esc(item.destination || '(ohne Ziel)') + '</strong><div class="htrav-muted">' + esc(dateLabel(item.startDate)) + ' – ' + esc(dateLabel(item.endDate)) + '</div></button>' +
                '<div class="htrav-row" style="margin-top:7px"><button type="button" class="htrav-btn" data-trip-edit="' + esc(item.id) + '">Bearbeiten</button><button type="button" class="htrav-btn danger" data-trip-delete="' + esc(item.id) + '">Löschen</button></div>' +
              '</div>';
            }).join('') : '<div class="htrav-empty">Noch keine Reisen gespeichert.</div>') +
          '</div></div></section>' +
          '<section><div class="htrav-card"><h3>Reiseplan / Stopps</h3>' +
            (selected ? '<div class="htrav-row" style="justify-content:space-between"><strong>' + esc(selected.destination) + '</strong><span class="htrav-muted">Budget: ' + esc(money(selected.budget, selected.currency)) + '</span></div>' +
              '<p class="htrav-muted">' + esc(selected.notes || 'Noch keine Notizen.') + '</p>' +
              '<form data-stop-form><div class="htrav-row"><input class="htrav-field" style="flex:2" name="place" maxlength="160" required placeholder="Ort / Aktivität"><input class="htrav-field" type="date" name="date" value="' + esc(selected.startDate) + '"><input class="htrav-field" style="max-width:100px" type="time" name="time"></div>' +
              '<textarea class="htrav-field" name="notes" rows="2" maxlength="1000" placeholder="Notiz (optional)"></textarea>' +
              '<div class="htrav-row"><input class="htrav-field" style="max-width:180px" type="number" min="0" max="1000000" step="0.01" name="cost" placeholder="Kosten (optional)"><button class="htrav-btn primary" type="submit">Stopp hinzufügen</button></div></form>' +
              '<div class="htrav-status" role="status" data-stop-status></div>' +
              (selected.stops.length ? selected.stops.map(function (stop) {
                return '<div class="htrav-stop"><div><strong>' + esc(stop.place) + '</strong><div class="htrav-muted">' + esc(dateLabel(stop.date)) + (stop.time ? ' · ' + esc(stop.time) : '') + (stop.cost !== '' ? ' · ' + esc(money(stop.cost, selected.currency)) : '') + '</div>' + (stop.notes ? '<div>' + esc(stop.notes) + '</div>' : '') + '</div><button type="button" class="htrav-btn danger" data-stop-delete="' + esc(stop.id) + '">Entfernen</button></div>';
              }).join('') : '<div class="htrav-empty">Für diese Reise sind noch keine Stopps geplant.</div>') :
              '<div class="htrav-empty">Wähle eine Reise aus oder lege zuerst eine neue an. Anschließend kannst du Stopps, Datum, Zeit und Notizen ergänzen.</div>') +
          '</div><div class="htrav-card"><div class="htrav-muted">Funktionsgrenze</div><p>Der Reiseplaner speichert deine eigenen Einträge. Flug-/Hotelbuchungen, Live-Verkehr, Kartenrouten und automatische Synchronisierung sind hier nicht verbunden.</p></div></section></div>';
    }
    openRoot('✈️ HalDo Reiseplaner', rootId, 760, 760, function (root) {
      root.addEventListener('click', function (event) {
        var button = event.target.closest('button');
        if (!button) return;
        var id;
        if (button.hasAttribute('data-trip-select')) {
          state.selectedId = button.getAttribute('data-trip-select'); state.status = ''; render(root); return;
        }
        if (button.hasAttribute('data-trip-edit')) {
          state.editId = button.getAttribute('data-trip-edit'); state.selectedId = state.editId; state.status = ''; render(root); return;
        }
        if (button.hasAttribute('data-trip-cancel')) { state.editId = ''; state.status = ''; render(root); return; }
        if (button.hasAttribute('data-trip-delete')) {
          id = button.getAttribute('data-trip-delete');
          if (!window.confirm('Diese Reise und ihre Stopps wirklich löschen?')) return;
          var next = trips().filter(function (item) { return item.id !== id; });
          try { persistTrips(next); state.selectedId = next[0] ? next[0].id : ''; state.editId = ''; state.status = 'Reise gelöscht.'; render(root); }
          catch (error) { state.status = 'Löschen fehlgeschlagen: ' + (error.message || error); render(root); }
          return;
        }
        if (button.hasAttribute('data-stop-delete')) {
          var selected = current(); if (!selected) return;
          var nextTrips = trips().map(function (item) {
            if (item.id !== selected.id) return item;
            item.stops = item.stops.filter(function (stop) { return stop.id !== button.getAttribute('data-stop-delete'); });
            item.updatedAt = Date.now(); return item;
          });
          try { persistTrips(nextTrips); state.status = 'Stopp entfernt.'; render(root); }
          catch (error) { state.status = 'Stopp konnte nicht entfernt werden: ' + (error.message || error); render(root); }
          return;
        }
        if (button.hasAttribute('data-trip-export')) {
          var blob = new Blob([JSON.stringify({format:'haldo-trips-v1',exportedAt:new Date().toISOString(),trips:trips()}, null, 2)], {type:'application/json'});
          var url = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = url; a.download = 'haldo-reiseplan.json'; a.click(); URL.revokeObjectURL(url); return;
        }
      });
      root.addEventListener('submit', function (event) {
        if (event.target.matches('[data-trip-form]')) {
          event.preventDefault();
          var form = event.target;
          var data = new FormData(form);
          var destination = String(data.get('destination') || '').trim();
          var startDate = String(data.get('startDate') || '');
          var endDate = String(data.get('endDate') || '');
          var budget = String(data.get('budget') || '');
          if (!destination) { state.status = 'Bitte ein Reiseziel angeben.'; render(root); return; }
          if (!isDate(startDate) || !isDate(endDate) || (startDate && endDate && endDate < startDate)) {
            state.status = 'Bitte gültige Reisedaten eingeben. Das Enddatum darf nicht vor dem Startdatum liegen.'; render(root); return;
          }
          if (budget !== '' && (!isFinite(Number(budget)) || Number(budget) < 0 || Number(budget) > 10000000)) {
            state.status = 'Das Budget muss eine gültige positive Zahl sein.'; render(root); return;
          }
          var currentList = trips();
          var nextList;
          if (state.editId) {
            nextList = currentList.map(function (item) {
              if (item.id !== state.editId) return item;
              item.destination = destination; item.dest = destination; item.startDate = startDate; item.date = startDate;
              item.endDate = endDate; item.notes = String(data.get('notes') || '').trim(); item.budget = budget;
              item.currency = String(data.get('currency') || 'EUR'); item.updatedAt = Date.now(); return item;
            });
          } else {
            var created = normalizeTrip({
              id:uid('trip'),destination:destination,dest:destination,startDate:startDate,date:startDate,endDate:endDate,
              notes:String(data.get('notes') || '').trim(),budget:budget,currency:String(data.get('currency') || 'EUR'),stops:[],ts:Date.now()
            }, currentList.length);
            nextList = [created].concat(currentList); state.selectedId = created.id;
          }
          try {
            persistTrips(nextList); state.editId = ''; state.status = 'Reise gespeichert.'; render(root);
          } catch (error) { state.status = 'Speichern fehlgeschlagen: ' + (error.message || error); render(root); }
          return;
        }
        if (event.target.matches('[data-stop-form]')) {
          event.preventDefault();
          var selectedTrip = current(); if (!selectedTrip) return;
          var formData = new FormData(event.target);
          var place = String(formData.get('place') || '').trim();
          var stopDate = String(formData.get('date') || '');
          var cost = String(formData.get('cost') || '');
          if (!place) { state.status = 'Bitte einen Ort oder eine Aktivität angeben.'; render(root); return; }
          if (!isDate(stopDate)) { state.status = 'Das Stopp-Datum ist ungültig.'; render(root); return; }
          if (cost !== '' && (!isFinite(Number(cost)) || Number(cost) < 0 || Number(cost) > 1000000)) {
            state.status = 'Die Stopp-Kosten müssen eine gültige positive Zahl sein.'; render(root); return;
          }
          var nextTrips = trips().map(function (item) {
            if (item.id !== selectedTrip.id) return item;
            item.stops.push({id:uid('stop'),place:place,date:stopDate,time:String(formData.get('time') || ''),notes:String(formData.get('notes') || '').trim(),cost:cost});
            item.updatedAt = Date.now(); return item;
          });
          try { persistTrips(nextTrips); state.status = 'Stopp gespeichert.'; render(root); }
          catch (error) { state.status = 'Stopp konnte nicht gespeichert werden: ' + (error.message || error); render(root); }
        }
      });
      render(root);
    });
  }

  function openPacking() {
    var state = {activeListId:'',status:''};
    var rootId = uid('haldo-packing');
    function active(data) {
      return data.lists.find(function (list) { return list.id === state.activeListId; }) || null;
    }
    function render(root) {
      if (!root || !root.isConnected) return;
      var data = packing();
      if (!state.activeListId || !data.lists.some(function (list) { return list.id === state.activeListId; })) {
        state.activeListId = data.activeListId || (data.lists[0] && data.lists[0].id) || '';
      }
      var list = active(data);
      var tripList = trips();
      root.innerHTML = CSS +
        '<div class="htrav-head"><div><strong>🧳 HalDo Packliste</strong><div class="htrav-muted">Mehrere Listen, Reisezuordnung, Vorlagen, eigene Dinge und Mengen.</div></div><div class="htrav-row"><button class="htrav-btn" type="button" data-pack-export>JSON exportieren</button></div></div>' +
        '<div class="htrav-grid"><section><div class="htrav-card"><h3>＋ Packliste erstellen</h3><form data-pack-list-form><label for="' + rootId + '-listname">Name</label><input class="htrav-field" id="' + rootId + '-listname" name="name" maxlength="100" required placeholder="z. B. Sommerurlaub"><label for="' + rootId + '-trip">Mit Reise verbinden (optional)</label><select class="htrav-field" id="' + rootId + '-trip" name="tripId"><option value="">Keine Reiseverknüpfung</option>' +
          tripList.map(function (trip) { return '<option value="' + esc(trip.id) + '">' + esc(trip.destination) + '</option>'; }).join('') +
          '</select><button class="htrav-btn primary" type="submit">Liste anlegen</button></form></div>' +
          '<div class="htrav-card"><h3>Meine Packlisten (' + data.lists.length + ')</h3><div class="htrav-list">' +
            (data.lists.length ? data.lists.map(function (item) {
              var checked = item.items.filter(function (entry) { return entry.done; }).length;
              return '<div class="htrav-listitem ' + (list && list.id === item.id ? 'selected' : '') + '"><button type="button" class="htrav-btn" style="width:100%;text-align:left" data-pack-select="' + esc(item.id) + '" aria-pressed="' + Boolean(list && list.id === item.id) + '"><strong>' + esc(item.name) + '</strong><div class="htrav-muted">' + checked + ' / ' + item.items.length + ' erledigt' + (item.tripId ? ' · Reise verknüpft' : '') + '</div></button></div>';
            }).join('') : '<div class="htrav-empty">Noch keine Packlisten. Erstelle eine Liste oder importiere erst später aus einem Backup.</div>') +
          '</div></div></section><section>' +
          (list ? '<div class="htrav-card"><div class="htrav-row" style="justify-content:space-between"><h3>' + esc(list.name) + '</h3><button type="button" class="htrav-btn danger" data-pack-list-delete="' + esc(list.id) + '">Liste löschen</button></div>' +
            '<div class="htrav-muted">' + (list.tripId ? 'Verknüpfte Reise: ' + esc((tripList.find(function (trip) { return trip.id === list.tripId; }) || {}).destination || 'Nicht mehr vorhanden') : 'Keine Reise verknüpft') + '</div>' +
            '<form data-pack-item-form><div class="htrav-row"><input class="htrav-field" style="flex:2" name="name" maxlength="160" required placeholder="Eigenen Gegenstand hinzufügen"><input class="htrav-field" style="max-width:100px" name="quantity" type="number" min="1" max="99" step="1" value="1" required><button class="htrav-btn primary" type="submit">Hinzufügen</button></div></form>' +
            '<div class="htrav-row" style="margin:5px 0 10px">' + Object.keys(templates).map(function (name) { return '<button type="button" class="htrav-btn" data-pack-template="' + esc(name) + '">' + esc(name) + '</button>'; }).join('') + '</div>' +
            (list.items.length ? list.items.map(function (item) {
              return '<div class="htrav-stop"><div class="htrav-item"><input type="checkbox" data-pack-toggle="' + esc(item.id) + '" ' + (item.done ? 'checked' : '') + ' aria-label="Erledigt: ' + esc(item.name) + '"><span class="htrav-item-name ' + (item.done ? 'htrav-done' : '') + '">' + esc(item.name) + ' <span class="htrav-muted">× ' + item.quantity + '</span></span><input aria-label="Menge ' + esc(item.name) + '" class="htrav-field" style="width:72px;margin:0" type="number" min="1" max="99" step="1" value="' + item.quantity + '" data-pack-quantity="' + esc(item.id) + '"><button type="button" class="htrav-btn danger" data-pack-item-delete="' + esc(item.id) + '">Entfernen</button></div></div>';
            }).join('') : '<div class="htrav-empty">Diese Liste ist noch leer. Nutze eine Vorlage oder füge eigene Gegenstände hinzu.</div>') +
            '<div class="htrav-status" role="status" data-pack-status>' + esc(state.status) + '</div></div>' :
            '<div class="htrav-card"><div class="htrav-empty">Wähle links eine Liste oder erstelle eine neue.</div></div>') +
          '<div class="htrav-card"><div class="htrav-muted">Funktionsgrenze</div><p>Diese Packliste verwaltet deine eigenen Gegenstände. Reisebuchungen, Anbieterbestände und automatische Gepäckvorschläge sind nicht verbunden.</p></div></section></div>';
    }
    openRoot('🧳 HalDo Packliste', rootId, 760, 720, function (root) {
      root.addEventListener('click', function (event) {
        var button = event.target.closest('button');
        if (!button) return;
        if (button.hasAttribute('data-pack-select')) {
          state.activeListId = button.getAttribute('data-pack-select'); state.status = ''; render(root); return;
        }
        if (button.hasAttribute('data-pack-list-delete')) {
          if (!window.confirm('Diese Packliste und alle ihre Einträge löschen?')) return;
          var currentData = packing();
          var next = {schemaVersion:2,activeListId:'',lists:currentData.lists.filter(function (item) { return item.id !== button.getAttribute('data-pack-list-delete'); })};
          if (!next.activeListId && next.lists.length) next.activeListId = next.lists[0].id;
          try { persistPacking(next); state.activeListId = next.activeListId; state.status = 'Packliste gelöscht.'; render(root); }
          catch (error) { state.status = 'Löschen fehlgeschlagen: ' + (error.message || error); render(root); }
          return;
        }
        if (button.hasAttribute('data-pack-template')) {
          var templateName = button.getAttribute('data-pack-template'), current = packing(), selected = active(current);
          if (!selected || !templates[templateName]) return;
          var names = new Set(selected.items.map(function (item) { return item.name.toLowerCase(); }));
          templates[templateName].forEach(function (name) {
            if (!names.has(name.toLowerCase())) selected.items.push({id:uid('pack'),name:name,quantity:1,done:false,ts:Date.now()});
          });
          try { persistPacking(current); state.status = 'Vorlage ergänzt (' + templateName + ').'; render(root); }
          catch (error) { state.status = 'Vorlage konnte nicht gespeichert werden: ' + (error.message || error); render(root); }
          return;
        }
        if (button.hasAttribute('data-pack-item-delete')) {
          var packId = button.getAttribute('data-pack-item-delete'), currentData = packing(), selectedList = active(currentData);
          if (!selectedList) return;
          selectedList.items = selectedList.items.filter(function (item) { return item.id !== packId; });
          try { persistPacking(currentData); state.status = 'Gegenstand entfernt.'; render(root); }
          catch (error) { state.status = 'Gegenstand konnte nicht entfernt werden: ' + (error.message || error); render(root); }
          return;
        }
        if (button.hasAttribute('data-pack-export')) {
          var blob = new Blob([JSON.stringify(packing(), null, 2)], {type:'application/json'});
          var url = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = url; a.download = 'haldo-packlisten.json'; a.click(); URL.revokeObjectURL(url); return;
        }
      });
      root.addEventListener('change', function (event) {
        var target = event.target;
        var id = target.getAttribute('data-pack-toggle') || target.getAttribute('data-pack-quantity');
        if (!id) return;
        var data = packing(), selected = active(data); if (!selected) return;
        var item = selected.items.find(function (entry) { return entry.id === id; });
        if (!item) return;
        if (target.hasAttribute('data-pack-toggle')) item.done = target.checked;
        else {
          var quantity = Number(target.value);
          if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
            state.status = 'Die Menge muss eine ganze Zahl zwischen 1 und 99 sein.'; render(root); return;
          }
          item.quantity = quantity;
        }
        try { persistPacking(data); state.status = 'Packliste gespeichert.'; render(root); }
        catch (error) { state.status = 'Änderung konnte nicht gespeichert werden: ' + (error.message || error); render(root); }
      });
      root.addEventListener('submit', function (event) {
        if (event.target.matches('[data-pack-list-form]')) {
          event.preventDefault();
          var form = new FormData(event.target), name = String(form.get('name') || '').trim();
          if (!name) return;
          var data = packing(), list = {id:uid('pack-list'),name:name.slice(0,100),tripId:String(form.get('tripId') || ''),items:[]};
          data.lists.unshift(list); data.activeListId = list.id;
          try { persistPacking(data); state.activeListId = list.id; state.status = 'Packliste angelegt.'; render(root); }
          catch (error) { state.status = 'Packliste konnte nicht angelegt werden: ' + (error.message || error); render(root); }
          return;
        }
        if (event.target.matches('[data-pack-item-form]')) {
          event.preventDefault();
          var formData = new FormData(event.target), name = String(formData.get('name') || '').trim(), quantity = Number(formData.get('quantity') || 1);
          if (!name || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
            state.status = 'Bitte Gegenstand und eine ganze Menge zwischen 1 und 99 angeben.'; render(root); return;
          }
          var data = packing(), selected = active(data); if (!selected) return;
          selected.items.push({id:uid('pack-item'),name:name.slice(0,160),quantity:quantity,done:false,ts:Date.now()});
          try { persistPacking(data); state.status = 'Gegenstand hinzugefügt.'; render(root); }
          catch (error) { state.status = 'Gegenstand konnte nicht gespeichert werden: ' + (error.message || error); render(root); }
        }
      });
      render(root);
    });
  }

  H.TripPlanner = {version:VERSION,open:openTripPlanner,all:trips};
  H.Packing = {version:VERSION,open:openPacking,all:packing};
  if (H.Registry && Array.isArray(H.Registry.featured)) {
    [
      {id:'trip',n:'HalDo Reiseplaner Pro',i:'✈️'},
      {id:'packing',n:'HalDo Packliste Pro',i:'🧳'}
    ].forEach(function (app) {
      var existing = H.Registry.featured.find(function (item) { return item && item.id === app.id; });
      if (existing) { existing.n = app.n; existing.i = app.i; }
      else H.Registry.featured.push(app);
    });
    if (H.Master) H.Master.namedCoreApps = H.Registry.featured.length;
  }
  console.info('[HalDo Travel] Reiseplaner und Packliste geladen (' + VERSION + ').');
})(window);

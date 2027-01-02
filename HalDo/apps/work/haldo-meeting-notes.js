/* HalDo Meeting Notes — structured local workspace
 * Preserves the legacy meetings_v1 data key and body field.
 * Uses the shared H.Win and H.Store APIs; no second window manager or backend.
 */
(function(window, document){
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || typeof H.Win.open !== 'function' || !H.Store) {
    console.error('[HalDo Meeting Notes] Shared Window/Store APIs are unavailable.');
    return;
  }
  var VERSION = '1.0.0';
  var KEY = 'meetings_v1';
  var STYLE_ID = 'haldo-meeting-notes-style-v1';

  function uid(){
    return 'meeting-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function esc(value){
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(ch){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }
  function localDate(timestamp){
    var d = timestamp ? new Date(Number(timestamp)) : new Date();
    if (!Number.isFinite(d.getTime())) d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }
  function parseTime(value){
    var text = String(value || '').trim();
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(text) ? text : '';
  }
  function statusLabel(value){
    return value === 'in-progress' ? 'Läuft' : value === 'done' ? 'Abgeschlossen' : 'Geplant';
  }
  function hashText(value){
    var hash = 2166136261;
    var text = String(value || '');
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }
  function storeRead(){
    try {
      var value = H.Store.get(KEY, []);
      return Array.isArray(value) ? value.filter(function(item){ return item && typeof item === 'object'; }) : [];
    } catch (error) {
      console.warn('[HalDo Meeting Notes] Existing records could not be read:', error);
      return [];
    }
  }
  function normalise(item, occurrence){
    var ts = Number(item.ts || item.updatedAt || item.createdAt || 0);
    if (!Number.isFinite(ts) || ts < 0) ts = 0;
    var title = String(item.title || '').slice(0, 120);
    var legacyBody = String(item.body || '');
    var agenda = item.agenda == null ? legacyBody : String(item.agenda);
    var status = ['planned', 'in-progress', 'done'].includes(item.status) ? item.status : 'planned';
    var identity = String(item.id || ('legacy-' + hashText(ts + '|' + title + '|' + legacyBody) + '-' + (occurrence || 0)));
    return {
      id: identity,
      title: title,
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(item.date || '')) ? String(item.date) : localDate(ts),
      startTime: parseTime(item.startTime),
      endTime: parseTime(item.endTime),
      location: String(item.location || ''),
      participants: Array.isArray(item.participants) ? item.participants.map(String) : [],
      agenda: agenda,
      decisions: String(item.decisions || ''),
      actionItems: String(item.actionItems || ''),
      followUp: String(item.followUp || ''),
      status: status,
      createdAt: Number(item.createdAt || ts || Date.now()),
      updatedAt: Number(item.updatedAt || ts || Date.now()),
      ts: Number(item.ts || item.updatedAt || item.createdAt || Date.now()),
      body: legacyBody
    };
  }
  function normaliseList(items){
    var occurrences = Object.create(null);
    return items.map(function(item){
      var ts = Number(item.ts || item.updatedAt || item.createdAt || 0);
      var fingerprint = hashText(ts + '|' + String(item.title || '') + '|' + String(item.body || ''));
      var occurrence = occurrences[fingerprint] || 0;
      occurrences[fingerprint] = occurrence + 1;
      return normalise(item, occurrence);
    });
  }
  function all(){
    return normaliseList(storeRead()).sort(function(a, b){
      return String(b.date).localeCompare(String(a.date)) || b.updatedAt - a.updatedAt;
    });
  }
  function save(items){
    if (H.Store.setOrThrow) {
      H.Store.setOrThrow(KEY, items);
      return true;
    }
    if (typeof H.Store.set === 'function' && H.Store.set(KEY, items) !== false) return true;
    throw new Error('Der gemeinsame HalDo-Speicher hat den Schreibvorgang abgelehnt.');
  }
  function ensureStyles(){
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.hmn-root{height:100%;min-height:0;color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif;box-sizing:border-box}',
      '.hmn-root *{box-sizing:border-box}',
      '.hmn-layout{display:grid;grid-template-columns:minmax(185px,230px) minmax(300px,1.25fr) minmax(210px,.8fr);grid-template-areas:"nav editor summary";gap:10px;height:100%;min-height:0}',
      '.hmn-panel{min-width:0;min-height:0;overflow:auto;padding:12px;border:1px solid rgba(0,220,255,.18);border-radius:14px;background:linear-gradient(155deg,rgba(7,22,44,.94),rgba(7,14,30,.9))}',
      '.hmn-nav{grid-area:nav;display:flex;flex-direction:column;gap:10px}.hmn-editor{grid-area:editor;display:flex;flex-direction:column;gap:10px}.hmn-summary{grid-area:summary;display:flex;flex-direction:column;gap:10px}',
      '.hmn-brand{padding:2px 2px 10px;border-bottom:1px solid rgba(255,215,0,.18)}.hmn-brand strong{display:block;font-size:15px;color:var(--accent,#00e5ff)}.hmn-brand span{font-size:10px;opacity:.68}',
      '.hmn-toolbar{display:flex;gap:6px;flex-wrap:wrap}.hmn-field{display:grid;gap:4px;min-width:0}.hmn-field label,.hmn-label{font-size:10px;font-weight:800;opacity:.78}',
      '.hmn-input,.hmn-select,.hmn-textarea{width:100%;min-width:0;min-height:38px;padding:8px 9px;border:1px solid rgba(0,220,255,.2);border-radius:9px;background:rgba(0,8,24,.82);color:inherit;font:inherit;font-size:12px}',
      '.hmn-textarea{min-height:82px;resize:vertical;line-height:1.5}.hmn-input:focus,.hmn-select:focus,.hmn-textarea:focus{outline:2px solid rgba(0,220,255,.48);outline-offset:1px}',
      '.hmn-btn{min-height:36px;padding:7px 10px;border:1px solid rgba(0,220,255,.24);border-radius:9px;background:rgba(0,220,255,.08);color:inherit;font:inherit;font-size:10px;font-weight:800;cursor:pointer}',
      '.hmn-btn.primary{border-color:rgba(0,220,255,.5);background:linear-gradient(110deg,rgba(0,195,225,.23),rgba(145,90,220,.2))}',
      '.hmn-btn.danger{border-color:rgba(255,120,120,.32);background:rgba(255,80,80,.08)}.hmn-btn:disabled{opacity:.42;cursor:not-allowed}.hmn-btn:focus-visible,.hmn-item:focus-visible{outline:2px solid var(--accent,#00e5ff);outline-offset:2px}',
      '.hmn-search{width:100%;min-height:38px;padding:8px 10px;border:1px solid rgba(0,220,255,.18);border-radius:9px;background:rgba(0,8,24,.82);color:inherit;font:inherit;font-size:12px}',
      '.hmn-list{display:grid;gap:6px}.hmn-item{display:grid;gap:3px;width:100%;padding:9px;border:1px solid rgba(0,220,255,.12);border-radius:10px;background:rgba(0,10,26,.42);color:inherit;text-align:left;cursor:pointer}',
      '.hmn-item[aria-current="true"]{border-color:rgba(255,220,140,.62);background:linear-gradient(120deg,rgba(143,94,32,.24),rgba(0,180,210,.08))}.hmn-item strong{font-size:11px;overflow-wrap:anywhere}.hmn-item small{font-size:9px;opacity:.67}',
      '.hmn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.hmn-form{display:grid;gap:9px}.hmn-status{min-height:20px;font-size:10px;color:#91f0ca}.hmn-status.error{color:#ff9b9b}',
      '.hmn-metric{padding:10px;border:1px solid rgba(0,220,255,.13);border-radius:10px;background:rgba(0,220,255,.045)}.hmn-metric strong{display:block;font-size:22px;color:var(--accent,#00e5ff);font-variant-numeric:tabular-nums}.hmn-metric span{font-size:9px;opacity:.7}',
      '.hmn-detail{padding:10px;border:1px solid rgba(0,220,255,.12);border-radius:10px;background:rgba(0,10,26,.35);overflow-wrap:anywhere}.hmn-detail b{display:block;margin-bottom:3px;font-size:10px;color:var(--accent,#00e5ff)}.hmn-detail p{margin:0;white-space:pre-wrap;font-size:11px}',
      '.hmn-empty{padding:16px 8px;text-align:center;border:1px dashed rgba(0,220,255,.2);border-radius:10px;opacity:.7;font-size:11px}',
      '.hmn-hint{font-size:10px;line-height:1.55;opacity:.68}',
      '@media(max-width:900px){.hmn-layout{grid-template-columns:minmax(0,1fr);grid-template-areas:"nav" "editor" "summary";height:auto}.hmn-panel{overflow:visible}.hmn-nav{min-height:250px}.hmn-editor{min-height:480px}}',
      '@media(max-width:520px){.hmn-grid{grid-template-columns:minmax(0,1fr)}.hmn-toolbar .hmn-btn{flex:1 1 auto}}'
    ].join('');
    document.head.appendChild(style);
  }
  function formatDate(value){
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return 'Datum offen';
    var parts = value.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    return Number.isFinite(d.getTime()) ? d.toLocaleDateString('de-DE') : 'Datum offen';
  }
  function download(name, text, type){
    var blob = new Blob([text], {type:type || 'text/plain;charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  }
  function notify(message, error){
    if (H.Toast && typeof H.Toast.show === 'function') {
      try { H.Toast.show(message, 2600, error ? 'error' : 'success'); } catch (_) {}
    }
  }

  H.MeetingNotizen = {
    version: VERSION,
    open: function(){
      var rootId = uid();
      H.Win.open('📝 HalDo Meeting Notes Pro', '<div id="' + esc(rootId) + '" class="hmn-root" style="height:100%;min-height:0;padding:10px"></div>', {w:1160,h:780});
      window.setTimeout(function(){
        var root = document.getElementById(rootId);
        if (!root || !root.isConnected) return;
        ensureStyles();
        root.innerHTML = [
          '<div class="hmn-layout" data-meeting-workspace>',
            '<aside class="hmn-panel hmn-nav">',
              '<div class="hmn-brand"><strong>📝 Meeting Notes Pro</strong><span>Protokolle, Beschlüsse und Aufgaben · lokal gespeichert</span></div>',
              '<div class="hmn-toolbar"><button type="button" class="hmn-btn primary" data-meeting-new>＋ Neues Meeting</button><button type="button" class="hmn-btn" data-meeting-export-all>Alle exportieren</button></div>',
              '<input class="hmn-search" type="search" data-meeting-search placeholder="Meetings durchsuchen…" aria-label="Meetings durchsuchen">',
              '<div class="hmn-hint" data-meeting-count>0 Meetings</div>',
              '<div class="hmn-list" data-meeting-list aria-live="polite"></div>',
            '</aside>',
            '<main class="hmn-panel hmn-editor">',
              '<div class="hmn-toolbar"><button type="button" class="hmn-btn primary" data-meeting-save>💾 Meeting speichern</button><button type="button" class="hmn-btn" data-meeting-export>⬇ Dieses Protokoll exportieren</button><button type="button" class="hmn-btn danger" data-meeting-delete disabled>Meeting löschen</button></div>',
              '<div class="hmn-form">',
                '<div class="hmn-field"><label for="' + rootId + '-title">Meeting-Titel *</label><input id="' + rootId + '-title" class="hmn-input" type="text" maxlength="120" data-field="title" placeholder="z. B. Projektbesprechung"></div>',
                '<div class="hmn-grid">',
                  '<div class="hmn-field"><label for="' + rootId + '-date">Datum *</label><input id="' + rootId + '-date" class="hmn-input" type="date" data-field="date"></div>',
                  '<div class="hmn-field"><label for="' + rootId + '-status">Status</label><select id="' + rootId + '-status" class="hmn-select" data-field="status"><option value="planned">Geplant</option><option value="in-progress">Läuft</option><option value="done">Abgeschlossen</option></select></div>',
                  '<div class="hmn-field"><label for="' + rootId + '-start">Beginn</label><input id="' + rootId + '-start" class="hmn-input" type="time" data-field="startTime"></div>',
                  '<div class="hmn-field"><label for="' + rootId + '-end">Ende</label><input id="' + rootId + '-end" class="hmn-input" type="time" data-field="endTime"></div>',
                '</div>',
                '<div class="hmn-field"><label for="' + rootId + '-location">Ort / Besprechungslink</label><input id="' + rootId + '-location" class="hmn-input" type="text" maxlength="180" data-field="location" placeholder="Raum oder Link (wird nicht automatisch geöffnet)"></div>',
                '<div class="hmn-field"><label for="' + rootId + '-participants">Teilnehmer · durch Komma oder Zeilenumbruch trennen</label><textarea id="' + rootId + '-participants" class="hmn-textarea" rows="2" maxlength="1500" data-field="participants" placeholder="Name 1, Name 2"></textarea></div>',
                '<div class="hmn-field"><label for="' + rootId + '-agenda">Agenda / Themen</label><textarea id="' + rootId + '-agenda" class="hmn-textarea" rows="3" maxlength="12000" data-field="agenda" placeholder="1. Begrüßung&#10;2. Themen&#10;3. Nächste Schritte"></textarea></div>',
                '<div class="hmn-field"><label for="' + rootId + '-decisions">Beschlüsse</label><textarea id="' + rootId + '-decisions" class="hmn-textarea" rows="3" maxlength="12000" data-field="decisions" placeholder="Welche Entscheidungen wurden getroffen?"></textarea></div>',
                '<div class="hmn-field"><label for="' + rootId + '-actions">Aufgaben / Verantwortliche / Fristen</label><textarea id="' + rootId + '-actions" class="hmn-textarea" rows="3" maxlength="12000" data-field="actionItems" placeholder="Aufgabe — verantwortlich — Termin"></textarea></div>',
                '<div class="hmn-field"><label for="' + rootId + '-followup">Nächster Termin / Nachverfolgung</label><input id="' + rootId + '-followup" class="hmn-input" type="text" maxlength="240" data-field="followUp" placeholder="z. B. nächste Woche"></div>',
              '</div>',
              '<div class="hmn-status" data-meeting-status role="status" aria-live="polite"></div>',
            '</main>',
            '<aside class="hmn-panel hmn-summary">',
              '<div class="hmn-brand"><strong>📌 Meeting-Übersicht</strong><span>Gespeicherte Daten im Blick</span></div>',
              '<div class="hmn-metric"><strong data-meeting-total>0</strong><span>Gespeicherte Meetings</span></div>',
              '<div class="hmn-detail"><b>Aktueller Termin</b><p data-summary-date>—</p></div>',
              '<div class="hmn-detail"><b>Teilnehmer</b><p data-summary-participants>—</p></div>',
              '<div class="hmn-detail"><b>Beschlüsse</b><p data-summary-decisions>—</p></div>',
              '<div class="hmn-detail"><b>Aufgaben</b><p data-summary-actions>—</p></div>',
              '<div class="hmn-detail"><b>Status</b><p data-summary-status>—</p></div>',
              '<p class="hmn-hint">Die App speichert ausschließlich lokal im vorhandenen HalDo-Speicher. Es gibt keinen Serverversand, keine automatische Einladung und keine Kalender-Synchronisierung.</p>',
            '</aside>',
          '</div>'
        ].join('');

        var selectedId = null;
        var searchTerm = '';
        var latest = null;
        var search = root.querySelector('[data-meeting-search]');
        var list = root.querySelector('[data-meeting-list]');
        var count = root.querySelector('[data-meeting-count]');
        var statusNode = root.querySelector('[data-meeting-status]');
        function setStatus(message, isError){
          statusNode.textContent = String(message || '');
          statusNode.classList.toggle('error', !!isError);
        }
        function currentItems(){ return all(); }
        function findSelected(){
          var items = currentItems();
          return items.find(function(item){ return item.id === selectedId; }) || null;
        }
        function values(){
          var result = {};
          root.querySelectorAll('[data-field]').forEach(function(field){
            result[field.getAttribute('data-field')] = field.value;
          });
          result.participants = String(result.participants || '').split(/[,;\n]+/)
            .map(function(name){ return name.trim(); }).filter(Boolean).slice(0, 80);
          return result;
        }
        function setForm(item){
          var record = item || {
            title:'', date:localDate(), startTime:'', endTime:'', location:'',
            participants:[], agenda:'', decisions:'', actionItems:'', followUp:'', status:'planned'
          };
          root.querySelector('[data-field="title"]').value = record.title || '';
          root.querySelector('[data-field="date"]').value = record.date || localDate();
          root.querySelector('[data-field="startTime"]').value = record.startTime || '';
          root.querySelector('[data-field="endTime"]').value = record.endTime || '';
          root.querySelector('[data-field="status"]').value = record.status || 'planned';
          root.querySelector('[data-field="location"]').value = record.location || '';
          root.querySelector('[data-field="participants"]').value = (record.participants || []).join('\n');
          root.querySelector('[data-field="agenda"]').value = record.agenda || '';
          root.querySelector('[data-field="decisions"]').value = record.decisions || '';
          root.querySelector('[data-field="actionItems"]').value = record.actionItems || '';
          root.querySelector('[data-field="followUp"]').value = record.followUp || '';
          root.querySelector('[data-meeting-delete]').disabled = !item;
          root.querySelector('[data-meeting-export]').disabled = !item;
          renderSummary(item);
        }
        function renderSummary(item){
          var target = item || values();
          root.querySelector('[data-meeting-total]').textContent = String(currentItems().length);
          root.querySelector('[data-summary-date]').textContent =
            (target.date ? formatDate(target.date) : 'Datum offen') +
            (target.startTime ? ' · ' + target.startTime + (target.endTime ? '–' + target.endTime : '') : '');
          root.querySelector('[data-summary-participants]').textContent =
            (target.participants || []).join(', ') || 'Noch keine Teilnehmer eingetragen';
          root.querySelector('[data-summary-decisions]').textContent = target.decisions || 'Noch keine Beschlüsse eingetragen';
          root.querySelector('[data-summary-actions]').textContent = target.actionItems || 'Noch keine Aufgaben eingetragen';
          root.querySelector('[data-summary-status]').textContent = statusLabel(target.status);
        }
        function renderList(){
          var items = currentItems();
          var term = searchTerm.toLocaleLowerCase('de-DE');
          var filtered = items.filter(function(item){
            if (!term) return true;
            return [item.title,item.location,(item.participants || []).join(' '),item.agenda,item.decisions,item.actionItems]
              .join(' ').toLocaleLowerCase('de-DE').includes(term);
          });
          count.textContent = filtered.length + ' von ' + items.length + ' Meetings';
          if (!filtered.length) {
            list.innerHTML = '<div class="hmn-empty">' +
              (items.length ? 'Keine passenden Meetings gefunden.' : 'Noch keine Meetings. Erstelle dein erstes Protokoll.') +
              '</div>';
            return;
          }
          list.innerHTML = filtered.map(function(item){
            var active = item.id === selectedId;
            return '<button type="button" class="hmn-item" data-meeting-select="' + esc(item.id) +
              '" aria-current="' + String(active) + '"><strong>' + esc(item.title || '(ohne Titel)') +
              '</strong><small>' + esc(formatDate(item.date)) + ' · ' + esc(statusLabel(item.status)) +
              '</small><small>' + esc(item.location || 'Ort nicht angegeben') + '</small></button>';
          }).join('');
        }
        function validate(data){
          if (!String(data.title || '').trim()) throw new Error('Bitte gib einen Meeting-Titel ein.');
          if (String(data.title).length > 120) throw new Error('Der Titel darf höchstens 120 Zeichen enthalten.');
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date || ''))) throw new Error('Bitte wähle ein gültiges Datum.');
          if (data.startTime && data.endTime && data.endTime <= data.startTime) {
            throw new Error('Die Endzeit muss nach der Startzeit liegen.');
          }
          if (String(data.location || '').length > 180) throw new Error('Der Ort darf höchstens 180 Zeichen enthalten.');
          return data;
        }
        function renderAll(){
          var item = findSelected();
          renderList();
          renderSummary(item);
        }
        function saveForm(){
          try {
            var data = validate(values());
            var raw = storeRead();
            var items = normaliseList(raw);
            var position = selectedId ? items.findIndex(function(item){ return item.id === selectedId; }) : -1;
            var old = position >= 0 ? items[position] : null;
            var now = Date.now();
            var record = {
              id: old ? old.id : uid(),
              title: String(data.title).trim(),
              date: data.date,
              startTime: data.startTime,
              endTime: data.endTime,
              location: String(data.location || '').trim(),
              participants: data.participants,
              agenda: String(data.agenda || ''),
              decisions: String(data.decisions || ''),
              actionItems: String(data.actionItems || ''),
              followUp: String(data.followUp || '').trim(),
              status: data.status,
              createdAt: old ? old.createdAt : now,
              updatedAt: now,
              ts: now,
              body: old ? old.body : String(data.agenda || '')
            };
            if (position >= 0) items[position] = record;
            else items.unshift(record);
            save(items);
            selectedId = record.id;
            latest = record;
            setStatus('Meeting wurde lokal gespeichert.', false);
            setForm(normalise(record, 0));
            renderAll();
            notify('Meeting wurde lokal gespeichert.', false);
          } catch (error) {
            setStatus(error && error.message || String(error), true);
            notify(error && error.message || String(error), true);
          }
        }
        function exportSelected(){
          var item = findSelected();
          if (!item) { setStatus('Bitte zuerst ein gespeichertes Meeting auswählen.', true); return; }
          var text = [
            item.title,
            'Datum: ' + formatDate(item.date),
            'Zeit: ' + (item.startTime || '—') + (item.endTime ? '–' + item.endTime : ''),
            'Ort: ' + (item.location || '—'),
            'Status: ' + statusLabel(item.status),
            '',
            'Teilnehmer', (item.participants || []).join('\n') || '—',
            '',
            'Agenda', item.agenda || '—',
            '',
            'Beschlüsse', item.decisions || '—',
            '',
            'Aufgaben', item.actionItems || '—',
            '',
            'Nachverfolgung', item.followUp || '—'
          ].join('\n');
          download('haldo-meeting-' + item.date + '.txt', text, 'text/plain;charset=utf-8');
          setStatus('Das ausgewählte Protokoll wurde als TXT exportiert.', false);
        }
        function exportAll(){
          var items = currentItems();
          if (!items.length) { setStatus('Es gibt noch keine Meetings zum Exportieren.', true); return; }
          download('haldo-meetings-backup.json', JSON.stringify(items, null, 2), 'application/json;charset=utf-8');
          setStatus('Alle Meetings wurden als JSON exportiert.', false);
        }
        function deleteSelected(){
          if (!selectedId) return;
          var item = findSelected();
          if (!item) return;
          if (!window.confirm('Meeting „' + item.title + '“ wirklich löschen?')) return;
          try {
            var remaining = currentItems().filter(function(entry){ return entry.id !== selectedId; });
            save(remaining);
            selectedId = remaining.length ? remaining[0].id : null;
            setForm(findSelected());
            renderAll();
            setStatus('Meeting wurde gelöscht.', false);
          } catch (error) {
            setStatus(error && error.message || String(error), true);
          }
        }
        root.addEventListener('input', function(event){
          if (event.target === search) {
            searchTerm = search.value;
            renderList();
          } else if (event.target && event.target.hasAttribute('data-field')) {
            renderSummary(null);
          }
        });
        root.addEventListener('click', function(event){
          var button = event.target.closest('button');
          if (!button || !root.contains(button)) return;
          if (button.hasAttribute('data-meeting-new')) {
            selectedId = null;
            setStatus('Neuer Entwurf. Deine Eingaben werden erst nach dem Speichern übernommen.', false);
            setForm(null);
            renderList();
          } else if (button.hasAttribute('data-meeting-select')) {
            selectedId = button.getAttribute('data-meeting-select');
            setForm(findSelected());
            renderList();
            setStatus('Gespeichertes Meeting geladen.', false);
          } else if (button.hasAttribute('data-meeting-save')) {
            saveForm();
          } else if (button.hasAttribute('data-meeting-export')) {
            exportSelected();
          } else if (button.hasAttribute('data-meeting-export-all')) {
            exportAll();
          } else if (button.hasAttribute('data-meeting-delete')) {
            deleteSelected();
          }
        });
        var initial = currentItems();
        selectedId = initial.length ? initial[0].id : null;
        setForm(findSelected());
        renderAll();
        var ownerWindow = root.closest('.win-pro,.window');
        if (ownerWindow && H.AppMenu && typeof H.AppMenu.refresh === 'function') H.AppMenu.refresh(ownerWindow);
      }, 75);
      return rootId;
    },
    all: all
  };

  H.MeetingNotes = H.MeetingNotizen;
  H.meeting = H.meeting && typeof H.meeting.open === 'function' ? H.meeting : H.MeetingNotizen;

  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var matches = H.Registry.featured.filter(function(app){ return app && app.id === 'meeting'; });
    if (matches.length === 0) {
      H.Registry.featured.push({id:'meeting', n:'HalDo Meeting Notes Pro', i:'📝'});
    } else if (matches.length === 1) {
      matches[0].n = 'HalDo Meeting Notes Pro';
      matches[0].i = '📝';
    } else {
      console.error('[HalDo Meeting Notes] Duplicate Registry IDs detected; no additional entry was added.');
    }
  }
  console.info('[HalDo Meeting Notes] Structured local meeting workspace is connected to the shared window manager.');
})(window, document);

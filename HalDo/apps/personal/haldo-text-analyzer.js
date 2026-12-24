/* HalDo Text Analyzer Pro — browser-local text statistics.
 * The entered source text stays in memory; history stores summary metrics only.
 */
(function (window, document) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Store) {
    console.error('[HalDo Text Analyzer] Shared Window/Store APIs are unavailable.');
    return;
  }
  var VERSION = '1.0.0';
  if (H.PersonalTextAnalyzer && H.PersonalTextAnalyzer.version === VERSION) return;
  var HISTORY_KEY = 'personal_text_analyzer_history_v1';
  var MAX_TEXT_LENGTH = 100000;
  var STOP_WORDS = new Set([
    'und','der','die','das','ein','eine','einer','eines','mit','von','für','auf','ist','im','in','am','an','zu','den','dem','des',
    'the','and','or','of','to','a','is','are','was','were','be','been','this','that'
  ]);

  function uid() {
    return 'analysis-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function readHistory() {
    try {
      var value = H.Store.get(HISTORY_KEY, []);
      if (!Array.isArray(value)) return [];
      return value.filter(function (item) {
        return item && typeof item.id === 'string' && typeof item.title === 'string' &&
          Number.isInteger(item.words) && Number.isInteger(item.characters) &&
          Number.isInteger(item.sentences) && Number.isInteger(item.paragraphs) &&
          Number.isInteger(item.readingMinutes) && typeof item.createdAt === 'string';
      }).slice(0, 50);
    } catch (error) {
      console.warn('[HalDo Text Analyzer] History read failed:', error);
      return [];
    }
  }
  function writeHistory(value) {
    if (typeof H.Store.setOrThrow === 'function') {
      if (H.Store.setOrThrow(HISTORY_KEY, value) === false) throw new Error('Der lokale Speicher hat den Schreibvorgang abgelehnt.');
      return true;
    }
    if (typeof H.Store.set !== 'function' || H.Store.set(HISTORY_KEY, value) === false) {
      throw new Error('Der lokale Speicher hat den Schreibvorgang abgelehnt.');
    }
    return true;
  }
  function analyzeText(input) {
    var value = String(input == null ? '' : input).slice(0, MAX_TEXT_LENGTH);
    var trimmed = value.trim();
    var words = trimmed ? (trimmed.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) || []) : [];
    var sentences = trimmed ? (trimmed.match(/[.!?…]+(?=\s|$)/gu) || []).length : 0;
    var paragraphs = trimmed ? trimmed.split(/\n\s*\n/u).filter(function (part) { return part.trim().length > 0; }).length : 0;
    var lines = value ? value.split(/\r\n|\r|\n/u).length : 0;
    var characters = Array.from(value).length;
    var charactersNoWhitespace = Array.from(value).filter(function (char) { return !/\s/u.test(char); }).length;
    var totalWordLength = words.reduce(function (sum, word) { return sum + Array.from(word).length; }, 0);
    var frequencies = new Map();
    words.forEach(function (word) {
      var normalized = word.toLocaleLowerCase('de-DE');
      frequencies.set(normalized, (frequencies.get(normalized) || 0) + 1);
    });
    var topWords = Array.from(frequencies.entries()).filter(function (entry) {
      return Array.from(entry[0]).length > 2 && !STOP_WORDS.has(entry[0]);
    }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0], 'de'); }).slice(0, 8);
    return {
      characters:characters,
      charactersNoWhitespace:charactersNoWhitespace,
      words:words.length,
      sentences:sentences,
      paragraphs:paragraphs,
      lines:lines,
      averageWordLength:words.length ? totalWordLength / words.length : 0,
      readingMinutes:words.length ? Math.max(1, Math.ceil(words.length / 200)) : 0,
      topWords:topWords
    };
  }
  function open() {
    var id = 'hd-analyzer-' + uid();
    H.Win.open('📊 HalDo Text Analyzer Pro',
      '<div class="hdta-root" data-hd-app="analyzer" id="' + id + '" style="height:100%;overflow:auto;padding:12px"></div>',
      { w:820, h:760 });
    window.setTimeout(function () { mount(id); }, 70);
  }
  function mount(id) {
    var root = document.getElementById(id);
    if (!root || !root.isConnected) return;
    var history = readHistory();
    var lastStats = null;

    function setStatus(message, isError) {
      var status = root.querySelector('[data-ta-status]');
      if (!status) return;
      status.textContent = message || '';
      status.classList.toggle('error', !!isError);
    }
    function renderTopWords(stats) {
      var list = root.querySelector('[data-ta-top-words]');
      if (!list) return;
      list.textContent = '';
      if (!stats.topWords.length) {
        var empty = document.createElement('li');
        empty.className = 'hdta-empty';
        empty.textContent = 'Noch keine häufigen Wörter.';
        list.appendChild(empty);
        return;
      }
      stats.topWords.forEach(function (entry) {
        var item = document.createElement('li');
        var word = document.createElement('span');
        var count = document.createElement('strong');
        word.textContent = entry[0];
        count.textContent = entry[1] + '×';
        item.appendChild(word);
        item.appendChild(count);
        list.appendChild(item);
      });
    }
    function updateResults() {
      var input = root.querySelector('[data-ta-text]');
      var stats = analyzeText(input ? input.value : '');
      lastStats = stats;
      var targets = {
        characters:'[data-ta-characters]',
        charactersNoWhitespace:'[data-ta-no-space]',
        words:'[data-ta-words]',
        sentences:'[data-ta-sentences]',
        paragraphs:'[data-ta-paragraphs]',
        lines:'[data-ta-lines]',
        averageWordLength:'[data-ta-average]',
        readingMinutes:'[data-ta-reading]'
      };
      Object.keys(targets).forEach(function (key) {
        var element = root.querySelector(targets[key]);
        if (element) element.textContent = key === 'averageWordLength' ? stats[key].toFixed(1) : String(stats[key]);
      });
      renderTopWords(stats);
      var saveButton = root.querySelector('[data-ta-save]');
      if (saveButton) saveButton.disabled = stats.words === 0;
      var limit = root.querySelector('[data-ta-length]');
      if (limit) limit.textContent = input ? input.value.length + ' / ' + MAX_TEXT_LENGTH : '0';
      return stats;
    }
    function renderHistory() {
      var list = root.querySelector('[data-ta-history]');
      if (!list) return;
      list.textContent = '';
      if (!history.length) {
        var empty = document.createElement('li');
        empty.className = 'hdta-empty';
        empty.textContent = 'Noch keine Analysen gespeichert.';
        list.appendChild(empty);
      } else {
        history.slice(0, 12).forEach(function (entry) {
          var item = document.createElement('li');
          var title = document.createElement('strong');
          var details = document.createElement('span');
          title.textContent = entry.title;
          details.textContent = entry.words + ' Wörter · ' + entry.characters + ' Zeichen · ca. ' + entry.readingMinutes + ' Min.';
          item.appendChild(title);
          item.appendChild(details);
          list.appendChild(item);
        });
      }
      var count = root.querySelector('[data-ta-history-count]');
      if (count) count.textContent = history.length + ' gespeichert';
    }

    root.innerHTML = '<style>' +
      '.hdta{color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif;display:grid;gap:12px}.hdta *{box-sizing:border-box}' +
      '.hdta-hero{padding:16px;border:1px solid rgba(0,229,255,.24);border-radius:15px;background:linear-gradient(120deg,rgba(0,160,220,.14),rgba(145,90,220,.12))}.hdta-title{font-size:19px;font-weight:850;color:var(--accent,#00e5ff)}' +
      '.hdta-panel{padding:13px;border:1px solid rgba(0,229,255,.18);border-radius:13px;background:rgba(5,20,42,.55);min-width:0}.hdta-field{width:100%;min-width:0;padding:9px;border:1px solid rgba(0,229,255,.2);border-radius:9px;background:rgba(0,8,24,.65);color:inherit;font:inherit}' +
      '.hdta-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.hdta-muted{font-size:11px;opacity:.72}.hdta-btn{padding:8px 11px;border:1px solid rgba(0,229,255,.28);border-radius:9px;background:rgba(0,160,220,.12);color:inherit;font:inherit;cursor:pointer}.hdta-btn:focus-visible{outline:2px solid var(--accent,#00e5ff);outline-offset:2px}.hdta-btn.primary{background:linear-gradient(110deg,#00d8ef,#65aaff);color:#031320;font-weight:800;border:0}.hdta-btn:disabled{opacity:.4;cursor:not-allowed}' +
      '.hdta-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.hdta-metric{padding:10px;border:1px solid rgba(0,229,255,.16);border-radius:10px;background:rgba(0,10,28,.35);min-width:0}.hdta-metric strong{display:block;font-size:20px;color:var(--accent,#00e5ff);overflow-wrap:anywhere}.hdta-metric span{font-size:10px;opacity:.75}.hdta-list{padding-left:20px}.hdta-list li{display:flex;justify-content:space-between;gap:12px;margin:6px 0}.hdta-status{min-height:18px;font-size:11px;color:#8fffd0}.hdta-status.error{color:#ff9eae}.hdta-history{padding-left:20px}.hdta-history li{margin:7px 0}.hdta-history span{display:block;font-size:11px;opacity:.72}.hdta-empty{padding:8px;opacity:.65}' +
      '@media(max-width:650px){.hdta-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
      '</style><div class="hdta"><header class="hdta-hero"><div class="hdta-title">📊 HalDo Text Analyzer Pro</div>' +
      '<div class="hdta-muted">Die Analyse läuft vollständig in deinem Browser. Beim Speichern wird nur die Statistik abgelegt – nicht der eingegebene Originaltext.</div></header>' +
      '<section class="hdta-panel"><div class="hdta-row"><strong>Text eingeben</strong><span class="hdta-muted">Keine automatische Übertragung</span></div>' +
      '<label class="hdta-muted" for="' + id + '-title">Titel für den Analyseverlauf</label><input id="' + id + '-title" class="hdta-field" data-ta-title maxlength="100" placeholder="z. B. Einleitung Kapitel 1">' +
      '<label class="hdta-muted" for="' + id + '-text">Text (maximal ' + MAX_TEXT_LENGTH + ' Zeichen)</label><textarea id="' + id + '-text" class="hdta-field" data-ta-text rows="9" maxlength="' + MAX_TEXT_LENGTH + '" placeholder="Text hier einfügen …"></textarea>' +
      '<div class="hdta-row"><span class="hdta-muted" data-ta-length>0 / ' + MAX_TEXT_LENGTH + '</span><div class="hdta-row"><button type="button" class="hdta-btn" data-ta-clear>Text leeren</button><button type="button" class="hdta-btn primary" data-ta-save disabled>Analyse speichern</button></div></div></section>' +
      '<section class="hdta-panel"><strong>Analyse-Ergebnis</strong><div class="hdta-metrics">' +
      '<div class="hdta-metric"><strong data-ta-words>0</strong><span>Wörter</span></div><div class="hdta-metric"><strong data-ta-characters>0</strong><span>Zeichen (Codepunkte)</span></div>' +
      '<div class="hdta-metric"><strong data-ta-no-space>0</strong><span>Ohne Leerzeichen</span></div><div class="hdta-metric"><strong data-ta-sentences>0</strong><span>Sätze</span></div>' +
      '<div class="hdta-metric"><strong data-ta-paragraphs>0</strong><span>Absätze</span></div><div class="hdta-metric"><strong data-ta-lines>0</strong><span>Zeilen</span></div>' +
      '<div class="hdta-metric"><strong data-ta-average>0.0</strong><span>Ø Wortlänge</span></div><div class="hdta-metric"><strong data-ta-reading>0</strong><span>Min. Lesezeit (ca.)</span></div>' +
      '</div><h4>Häufige Wörter</h4><ol class="hdta-list" data-ta-top-words></ol></section>' +
      '<section class="hdta-panel"><div class="hdta-row"><strong>Gespeicherte Analyse-Zusammenfassungen</strong><span class="hdta-muted" data-ta-history-count></span><button class="hdta-btn" type="button" data-ta-clear-history>Verlauf löschen</button></div><ol class="hdta-history" data-ta-history></ol></section>' +
      '<div class="hdta-status" data-ta-status role="status" aria-live="polite"></div></div>';

    root.addEventListener('input', function (event) {
      if (event.target.matches('[data-ta-text]')) updateResults();
    });
    root.addEventListener('click', function (event) {
      var button = event.target.closest('button');
      if (!button || !root.contains(button)) return;
      if (button.hasAttribute('data-ta-clear')) {
        root.querySelector('[data-ta-text]').value = '';
        root.querySelector('[data-ta-title]').value = '';
        updateResults();
        setStatus('Texteingabe geleert.');
        return;
      }
      if (button.hasAttribute('data-ta-save')) {
        var stats = updateResults();
        if (!stats || stats.words === 0) { setStatus('Bitte zuerst einen Text eingeben.', true); return; }
        var title = root.querySelector('[data-ta-title]').value.trim().slice(0, 100) || 'Textanalyse';
        var next = [{
          id:uid(), title:title, characters:stats.characters, words:stats.words,
          sentences:stats.sentences, paragraphs:stats.paragraphs,
          readingMinutes:stats.readingMinutes, createdAt:new Date().toISOString()
        }].concat(history).slice(0, 50);
        try {
          writeHistory(next);
          history = next;
          renderHistory();
          setStatus('Statistik gespeichert. Der Originaltext wurde nicht gespeichert.');
        } catch (error) {
          setStatus('Die Analyse-Zusammenfassung konnte nicht gespeichert werden: ' + error.message, true);
        }
        return;
      }
      if (button.hasAttribute('data-ta-clear-history')) {
        try {
          writeHistory([]);
          history = [];
          renderHistory();
          setStatus('Gespeicherte Analyse-Zusammenfassungen gelöscht.');
        } catch (error) {
          setStatus('Der Verlauf konnte nicht gelöscht werden: ' + error.message, true);
        }
      }
    });
    updateResults();
    renderHistory();
  }

  var api = { version:VERSION, open:open, analyze:analyzeText };
  H.PersonalTextAnalyzer = api;
  H.analyzer = { open:open, version:VERSION, isGenericFallback:false };
  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var app = H.Registry.featured.find(function (item) { return item && item.id === 'analyzer'; });
    if (app) { app.n = 'HalDo Text Analyzer Pro'; app.i = '📊'; }
  }
  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try { H.AppVoice.command('haldo-open-text-analyzer',['öffne text analyse','starte text analyzer','text analysieren'],function () { open(); return 'HalDo Text Analyzer Pro wird geöffnet.'; }); }
    catch (error) { console.warn('[HalDo Text Analyzer] Voice command registration failed:', error); }
  }
  console.info('[HalDo Text Analyzer] Existing analyzer Registry entry now has a tested app implementation.');
})(window, document);

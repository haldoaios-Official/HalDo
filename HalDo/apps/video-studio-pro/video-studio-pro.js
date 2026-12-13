/* HalDo Video Studio Pro — native browser editor for v166 */
(function () {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Store) return;

  var STORE_KEY = 'haldo_video_studio_pro_v1';
  var MAX_CLIPS = 60;
  var MAX_PROJECT_BYTES = 2 * 1024 * 1024;

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function safeName(v, fallback) {
    return String(v || fallback || 'HalDo-Projekt').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80) || (fallback || 'HalDo-Projekt');
  }
  function download(name, blob) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function loadMeta() {
    var saved = H.Store.get(STORE_KEY, null);
    return saved && typeof saved === 'object' ? saved : {};
  }
  function saveMeta(name, title, position) {
    var value = {
      projectName: String(name || 'Mein Video-Projekt').slice(0, 80),
      title: String(title || '').slice(0, 120),
      titlePosition: position === 'top' || position === 'bottom' ? position : 'center',
      updatedAt: new Date().toISOString()
    };
    try {
      if (H.Store && typeof H.Store.setOrThrow === 'function') H.Store.setOrThrow(STORE_KEY, value);
      else if (H.Store.set(STORE_KEY, value) === false) throw new Error('Der HalDo-Speicher hat den Schreibvorgang abgelehnt.');
      return '';
    } catch (error) {
      return String(error && error.message || error);
    }
  }
  function open() {
    var meta = loadMeta();
    var rootId = 'haldo-video-' + Date.now() + '-root';
    var projectName = String(meta.projectName || 'Mein Video-Projekt').slice(0, 80);
    var overlayTitle = String(meta.title || '').slice(0, 120);
    var titlePosition = meta.titlePosition === 'top' || meta.titlePosition === 'bottom' ? meta.titlePosition : 'center';
    var html = '<div id="' + rootId + '" class="hdvs-root"><style>' +
      '.hdvs-root{height:100%;min-height:0;overflow:hidden;box-sizing:border-box;padding:12px;color:var(--text,#eaf4ff);font:13px/1.45 system-ui,sans-serif}.hdvs-root *{box-sizing:border-box}' +
      '.hdvs-workspace{display:grid;grid-template-columns:minmax(210px,240px) minmax(0,1fr) minmax(240px,280px);grid-template-areas:"library editor inspector";gap:12px;width:100%;height:100%;min-height:0;overflow:hidden}' +
      '.hdvs-rail{display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0;overflow:auto;padding:12px;border:1px solid var(--border,rgba(120,180,220,.2));border-radius:14px;background:linear-gradient(160deg,rgba(3,18,38,.78),rgba(15,20,45,.62))}' +
      '.hdvs-library{grid-area:library}.hdvs-inspector{grid-area:inspector}.hdvs-editor{grid-area:editor;display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;overflow:auto;padding:2px}' +
      '.hdvs-brand{display:flex;flex-direction:column;gap:4px;padding:2px 2px 12px;border-bottom:1px solid var(--border,rgba(120,180,220,.18))}.hdvs-brand small,.hdvs-kicker{font-size:9px;font-weight:850;letter-spacing:.14em;opacity:.62}.hdvs-title{font-size:16px;font-weight:850}.hdvs-sub{font-size:10px;opacity:.66;line-height:1.45}' +
      '.hdvs-card{padding:11px;border:1px solid var(--border,rgba(120,180,220,.2));border-radius:12px;background:rgba(8,28,50,.28)}.hdvs-cardhead{font-size:11px;font-weight:850;letter-spacing:.06em;margin-bottom:9px}.hdvs-muted{font-size:11px;opacity:.68;line-height:1.5}' +
      '.hdvs-btn{border:1px solid var(--border,rgba(120,180,220,.25));background:rgba(25,55,85,.55);color:inherit;border-radius:9px;padding:8px 11px;cursor:pointer;font:inherit}.hdvs-btn.primary{background:var(--accent,rgba(0,190,220,.22));border-color:var(--accent,#00d5ed)}.hdvs-btn:disabled{opacity:.42;cursor:not-allowed}.hdvs-btn:focus-visible,.hdvs-in:focus-visible,.hdvs-clip-select:focus-visible{outline:2px solid var(--accent,#00d5ed);outline-offset:2px}.hdvs-in{width:100%;min-width:0;padding:8px 9px;border-radius:8px;border:1px solid var(--border,rgba(120,180,220,.3));background:rgba(0,0,0,.24);color:inherit;font:inherit}.hdvs-project{margin-top:5px}.hdvs-file{display:none}.hdvs-control-stack{display:flex;flex-direction:column;gap:8px}.hdvs-control-row{display:flex;gap:7px;flex-wrap:wrap}.hdvs-control-row>.hdvs-btn{flex:1;min-width:0}' +
      '.hdvs-stage{position:relative;width:100%;background:#05080e;border:1px solid rgba(120,180,220,.2);border-radius:13px;overflow:hidden;min-height:180px;display:grid;place-items:center}.hdvs-stage video{display:block;width:100%;max-height:460px;aspect-ratio:16/9;object-fit:contain;background:#05080e}.hdvs-overlay{position:absolute;left:5%;right:5%;pointer-events:none;text-align:center;color:#fff;font-size:clamp(18px,3vw,34px);font-weight:850;line-height:1.15;text-shadow:0 2px 6px #000,0 0 16px #000;white-space:pre-wrap;overflow-wrap:anywhere}.hdvs-overlay.top{top:8%}.hdvs-overlay.center{top:50%;transform:translateY(-50%)}.hdvs-overlay.bottom{bottom:9%}' +
      '.hdvs-transport{display:flex;gap:7px;flex-wrap:wrap;align-items:center}.hdvs-transport .hdvs-btn{flex:1;min-width:95px}.hdvs-progress{height:6px;background:rgba(255,255,255,.1);border-radius:8px;overflow:hidden}.hdvs-progress>div{height:100%;width:0;background:var(--accent,#00d5ed);transition:width .15s}.hdvs-status{min-height:18px;font-size:11px;opacity:.78;margin-top:-3px}' +
      '.hdvs-timeline{min-height:130px;padding:12px;border:1px solid var(--border,rgba(120,180,220,.2));border-radius:13px;background:rgba(8,28,50,.24)}.hdvs-timeline-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}.hdvs-clip{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:9px;border:1px solid rgba(120,180,220,.16);border-radius:9px;background:rgba(0,0,0,.16);margin:6px 0}.hdvs-clip.selected{border-color:var(--accent,#00d5ed);background:rgba(0,170,210,.1)}.hdvs-clip-select{display:flex;flex-direction:column;gap:3px;min-width:0;padding:3px;border:0;background:transparent;color:inherit;text-align:left;font:inherit;cursor:pointer}.hdvs-clipname{font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hdvs-clip-actions{display:flex;gap:5px;align-items:center}.hdvs-mini{padding:5px 8px;font-size:11px}.hdvs-missing{color:#fbbf24;font-size:11px}.hdvs-empty{padding:22px;text-align:center;opacity:.62;border:1px dashed rgba(120,180,220,.25);border-radius:10px}' +
      '.hdvs-inspector-field{display:flex;flex-direction:column;gap:5px;margin:9px 0}.hdvs-inspector-field>span{font-size:10px;font-weight:750;opacity:.68}.hdvs-inspector-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}.hdvs-inspector-note{padding:9px;border:1px solid rgba(120,180,220,.15);border-radius:9px;background:rgba(0,0,0,.13);font-size:11px;line-height:1.5}.hdvs-inspector-empty{padding:14px;text-align:center;border:1px dashed rgba(120,180,220,.2);border-radius:10px;opacity:.68;font-size:11px}.hdvs-status[aria-live]{overflow-wrap:anywhere}' +
      '@media(max-width:980px){.hdvs-workspace{grid-template-columns:minmax(200px,230px) minmax(0,1fr);grid-template-areas:"library editor" "inspector inspector";grid-template-rows:minmax(0,1fr) auto;overflow:auto}.hdvs-inspector{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start}.hdvs-inspector .hdvs-cardhead:first-child{grid-column:1/-1}.hdvs-editor{overflow:visible}}' +
      '@media(max-width:680px){.hdvs-root{height:auto;min-height:100%;overflow:visible;padding:8px}.hdvs-workspace{height:auto;min-height:0;grid-template-columns:minmax(0,1fr);grid-template-areas:"library" "editor" "inspector";grid-template-rows:auto auto auto;overflow:visible}.hdvs-rail{overflow:visible}.hdvs-editor{overflow:visible}.hdvs-stage video{max-height:300px}.hdvs-inspector{display:flex}.hdvs-transport .hdvs-btn{min-width:calc(50% - 6px)}.hdvs-clip{grid-template-columns:minmax(0,1fr) auto}.hdvs-clip-actions{flex-wrap:wrap;justify-content:flex-end}}' +
      '</style>' +
      '<div class="hdvs-workspace" data-hdvs-workspace>' +
        '<aside class="hdvs-rail hdvs-library" data-hdvs-area="library" aria-label="Projekt und Medienbibliothek">' +
          '<div class="hdvs-brand"><small>HALDO CREATIVE</small><div class="hdvs-title">🎥 Video Studio Pro</div><div class="hdvs-sub">Projekt, Medienquellen und Clipzugriff</div></div>' +
          '<section class="hdvs-card"><div class="hdvs-cardhead">PROJEKT</div>' +
            '<label class="hdvs-inspector-field"><span>Projektname</span><input class="hdvs-in hdvs-project" id="hdvs-project-name" maxlength="80" value="' + esc(projectName) + '"></label>' +
            '<div class="hdvs-control-stack"><button class="hdvs-btn primary" id="hdvs-add" type="button">＋ Videos importieren</button>' +
            '<button class="hdvs-btn" id="hdvs-save" type="button">⬇ Projektdatei sichern</button><button class="hdvs-btn" id="hdvs-open" type="button">⬆ Projektdatei öffnen</button></div>' +
            '<input class="hdvs-file" id="hdvs-files" type="file" accept="video/*,.mp4,.webm,.mov,.m4v" multiple><input class="hdvs-file" id="hdvs-project-file" type="file" accept=".json,application/json">' +
          '</section>' +
          '<section class="hdvs-card"><div class="hdvs-cardhead">MEDIENQUELLEN</div><div class="hdvs-muted">Videodateien werden lokal im Browser verarbeitet. Ein Projekt-JSON enthält keine Videodateien. Beim nächsten Öffnen importierst du die Originalquellen erneut; vorhandene Clipnamen werden zugeordnet.</div></section>' +
        '</aside>' +
        '<main class="hdvs-editor" data-hdvs-area="editor" aria-label="Videomonitor und Clip-Timeline">' +
          '<div class="hdvs-stage"><video id="hdvs-preview" controls playsinline preload="metadata"></video><div id="hdvs-overlay" class="hdvs-overlay ' + titlePosition + '">' + esc(overlayTitle) + '</div></div>' +
          '<div class="hdvs-transport" aria-label="Videotransport"><button class="hdvs-btn primary" id="hdvs-play-clip" type="button">▶ Clip abspielen</button><button class="hdvs-btn" id="hdvs-play-all" type="button">▶ Filmvorschau</button><button class="hdvs-btn" id="hdvs-stop" type="button">■ Stop</button><button class="hdvs-btn" id="hdvs-export" type="button">🎬 Video exportieren</button></div>' +
          '<div class="hdvs-progress"><div id="hdvs-progress-fill"></div></div><div class="hdvs-status" id="hdvs-status" aria-live="polite">Bereit. Importiere links deine Videos, um eine Timeline aufzubauen.</div>' +
          '<section class="hdvs-timeline"><div class="hdvs-timeline-head"><div class="hdvs-cardhead">CLIP-TIMELINE</div><span class="hdvs-muted">Reihenfolge und Auswahl</span></div><div id="hdvs-clips"></div></section>' +
        '</main>' +
        '<aside class="hdvs-rail hdvs-inspector" data-hdvs-area="inspector" aria-label="Clip-Eigenschaften und Titel">' +
          '<section class="hdvs-card"><div class="hdvs-cardhead">AUSGEWÄHLTER CLIP</div><div id="hdvs-clip-inspector"><div class="hdvs-inspector-empty">Wähle einen Clip in der Timeline aus.</div></div></section>' +
          '<section class="hdvs-card"><div class="hdvs-cardhead">TITEL & EINBLENDUNG</div>' +
            '<label class="hdvs-inspector-field"><span>Titeltext</span><input class="hdvs-in" id="hdvs-title-text" maxlength="120" value="' + esc(overlayTitle) + '" placeholder="Dein Titel…"></label>' +
            '<label class="hdvs-inspector-field"><span>Position im Bild</span><select class="hdvs-in" id="hdvs-title-position"><option value="top"' + (titlePosition === 'top' ? ' selected' : '') + '>Oben</option><option value="center"' + (titlePosition === 'center' ? ' selected' : '') + '>Mitte</option><option value="bottom"' + (titlePosition === 'bottom' ? ' selected' : '') + '>Unten</option></select></label>' +
            '<div class="hdvs-muted">Der Titel wird während des gesamten Exports eingeblendet. Es werden keine Videos auf einen Server hochgeladen.</div>' +
          '</section>' +
        '</aside>' +
      '</div></div>';

    H.Win.open('🎥 HalDo Video Studio Pro', html, {w: 1280, h: 840});
    window.setTimeout(function () {
      var root = document.getElementById(rootId);
      if (!root) return;
      var win = root.closest('.win-pro, .window, .window-pro');
      var video = root.querySelector('#hdvs-preview');
      var overlay = root.querySelector('#hdvs-overlay');
      var status = root.querySelector('#hdvs-status');
      var clipsNode = root.querySelector('#hdvs-clips');
      var inspectorNode = root.querySelector('#hdvs-clip-inspector');
      var progress = root.querySelector('#hdvs-progress-fill');
      var clips = [];
      var selectedId = null;
      var objectUrls = [];
      var playlist = false;
      var playingIndex = -1;
      var advancing = false;
      var exporting = false;
      var closed = false;
      var metadataSaveError = '';
      var observer = null;
      var audioContext = null;
      var mediaSource = null;
      var audioDestination = null;
      var recorder = null;
      var exportCanvas = null;
      var exportRaf = 0;

      function say(message) { if (status && !closed) status.textContent = metadataSaveError ? 'Speichern fehlgeschlagen: ' + metadataSaveError : message; }
      function selectedIndex() { return clips.findIndex(function (c) { return c.id === selectedId; }); }
      function selectedClip() { var i = selectedIndex(); return i >= 0 ? clips[i] : null; }
      function updateOverlay() {
        var input = root.querySelector('#hdvs-title-text');
        var pos = root.querySelector('#hdvs-title-position');
        overlay.textContent = input ? input.value : overlayTitle;
        overlay.className = 'hdvs-overlay ' + (pos ? pos.value : titlePosition);
      }
      function persist() {
        var name = root.querySelector('#hdvs-project-name').value;
        var title = root.querySelector('#hdvs-title-text').value;
        var pos = root.querySelector('#hdvs-title-position').value;
        projectName = name; overlayTitle = title; titlePosition = pos;
        var previousSaveError = metadataSaveError;
        metadataSaveError = saveMeta(name, title, pos);
        if (metadataSaveError) say('Projektinformationen konnten nicht dauerhaft gespeichert werden.');
        else if (previousSaveError) say('Metadaten-Speicherung wiederhergestellt.');
      }
      function renderInspector() {
        if (!inspectorNode) return;
        var clip = selectedClip();
        if (!clip) {
          inspectorNode.innerHTML = '<div class="hdvs-inspector-empty">Noch kein Clip ausgewählt. Importiere links ein Video und wähle es in der Timeline aus.</div>';
          return;
        }
        var missing = !!clip.missing || !clip.url;
        inspectorNode.innerHTML = '<div class="hdvs-inspector-note"><strong>' + esc(clip.name) + '</strong><br>' +
          (missing ? '<span class="hdvs-missing">Quelldatei erneut importieren</span>' : 'Quelldatei geladen · ' + Number(clip.duration || 0).toFixed(2) + ' Sekunden') + '</div>' +
          '<div class="hdvs-inspector-pair">' +
            '<label class="hdvs-inspector-field"><span>Start (Sek.)</span><input class="hdvs-in" data-inspector-trim="start" data-id="' + esc(clip.id) + '" type="number" min="0" max="' + Number(clip.duration || 0).toFixed(2) + '" step="0.1" value="' + Number(clip.start || 0).toFixed(2) + '"' + (missing ? ' disabled' : '') + '></label>' +
            '<label class="hdvs-inspector-field"><span>Ende (Sek.)</span><input class="hdvs-in" data-inspector-trim="end" data-id="' + esc(clip.id) + '" type="number" min="0" max="' + Number(clip.duration || 0).toFixed(2) + '" step="0.1" value="' + Number(clip.end || 0).toFixed(2) + '"' + (missing ? ' disabled' : '') + '></label>' +
          '</div>' +
          '<div class="hdvs-muted">Die Schnittmarken gelten für die Vorschau und den exportierten Clip.</div>';
      }
      function renderClips() {
        if (!clips.length) {
          clipsNode.innerHTML = '<div class="hdvs-empty">Noch keine Clips. Über „Videos importieren“ links kannst du MP4-, WebM- und andere Browser-kompatible Videodateien hinzufügen.</div>';
          renderInspector();
          return;
        }
        var out = '';
        clips.forEach(function (c, i) {
          var active = c.id === selectedId;
          var missing = !!c.missing || !c.url;
          out += '<article class="hdvs-clip' + (active ? ' selected' : '') + '" data-clip-id="' + esc(c.id) + '">' +
            '<button type="button" class="hdvs-clip-select" data-clip-select="' + esc(c.id) + '" aria-pressed="' + String(active) + '">' +
              '<strong class="hdvs-clipname">' + (i + 1) + '. ' + esc(c.name) + '</strong><span class="hdvs-muted">' + (missing ? '<span class="hdvs-missing">Quelldatei erneut importieren</span>' : (Number(c.duration || 0).toFixed(2) + ' s')) + '</span>' +
            '</button>' +
            '<div class="hdvs-clip-actions"><button type="button" class="hdvs-btn hdvs-mini" data-action="up" data-id="' + esc(c.id) + '" aria-label="Clip nach oben verschieben"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="hdvs-btn hdvs-mini" data-action="down" data-id="' + esc(c.id) + '" aria-label="Clip nach unten verschieben"' + (i === clips.length - 1 ? ' disabled' : '') + '>↓</button><button type="button" class="hdvs-btn hdvs-mini" data-action="remove" data-id="' + esc(c.id) + '">Entfernen</button></div></article>';
        });
        clipsNode.innerHTML = out;
        renderInspector();
      }
      function getClipById(id) { return clips.find(function (c) { return c.id === id; }); }
      function probeFile(file, existing) {
        var url = URL.createObjectURL(file);
        objectUrls.push(url);
        var clip = existing || {id:'clip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), name:file.name, start:0, end:0, duration:0};
        clip.name = file.name; clip.file = file; clip.url = url; clip.missing = false;
        var probe = document.createElement('video');
        probe.preload = 'metadata';
        probe.muted = true;
        // Register listeners before assigning the object URL so fast local metadata
        // loads cannot race past the handler. Explicit load() makes the probe start
        // consistently across Chromium and browser engines.
        probe.onloadedmetadata = function () {
          probe.onloadedmetadata = null;
          probe.onerror = null;
          var duration = Number.isFinite(probe.duration) ? probe.duration : 0;
          clip.duration = duration;
          clip.start = clamp(Number(clip.start) || 0, 0, Math.max(0, duration - 0.1));
          clip.end = clip.end > clip.start ? clamp(Number(clip.end), clip.start + 0.1, duration) : duration;
          probe.removeAttribute('src');
          probe.load();
          renderClips();
          if (!selectedId) selectedId = clip.id;
          say('Video importiert: ' + clip.name);
          persist();
          renderClips();
        };
        probe.onerror = function () {
          probe.onloadedmetadata = null;
          probe.onerror = null;
          clip.missing = true;
          clip.url = null;
          probe.removeAttribute('src');
          probe.load();
          say('Die Datei „' + clip.name + '“ kann dieser Browser nicht decodieren.');
          renderClips();
        };
        probe.src = url;
        probe.load();
      }
      function importFiles(fileList) {
        var files = Array.prototype.slice.call(fileList || []);
        if (!files.length) return;
        files.forEach(function (file) {
          if (clips.length >= MAX_CLIPS) { say('Maximal ' + MAX_CLIPS + ' Clips pro Projekt.'); return; }
          if (!file.type || file.type.indexOf('video/') !== 0) { say('Übersprungen: ' + file.name + ' ist keine erkannte Videodatei.'); return; }
          var match = clips.find(function (c) { return c.missing && c.name === file.name; });
          if (match) {
            probeFile(file, match);
          } else {
            var clip = {id:'clip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),name:file.name,start:0,end:0,duration:0};
            clips.push(clip);
            if (!selectedId) selectedId = clip.id;
            probeFile(file, clip);
          }
        });
        renderClips();
      }
      function loadPreviewClip(index) {
        var c = clips[index];
        if (!c || !c.url || c.missing) return Promise.reject(new Error('Quelldatei fehlt.'));
        return new Promise(function (resolve, reject) {
          function ready() { video.onloadedmetadata = null; video.onerror = null; resolve(); }
          if (video.dataset.sourceUrl === c.url && video.readyState >= 1) { resolve(); return; }
          video.pause();
          video.onloadedmetadata = ready;
          video.onerror = function () { video.onloadedmetadata = null; reject(new Error('Video konnte nicht geladen werden: ' + c.name)); };
          video.dataset.sourceUrl = c.url;
          video.src = c.url;
          video.load();
        });
      }
      function seekVideo(seconds) {
        return new Promise(function (resolve) {
          var target = clamp(seconds, 0, Math.max(0, (video.duration || seconds) - 0.05));
          if (Math.abs(video.currentTime - target) < 0.04) { resolve(); return; }
          var done = function () { video.removeEventListener('seeked', done); resolve(); };
          video.addEventListener('seeked', done);
          video.currentTime = target;
          window.setTimeout(done, 1500);
        });
      }
      async function playClip(index, asPlaylist) {
        if (index >= clips.length) { playlist = false; playingIndex = -1; say('Filmvorschau beendet.'); return; }
        var c = clips[index];
        if (!c || !c.url || c.missing) {
          if (asPlaylist) return playClip(index + 1, true);
          say('Bitte zuerst die Quelldatei dieses Clips erneut importieren.');
          return;
        }
        playlist = !!asPlaylist; playingIndex = index; selectedId = c.id; renderClips();
        try {
          await loadPreviewClip(index);
          await seekVideo(c.start);
          video.onended = null;
          video.ontimeupdate = function () {
            if (playingIndex !== index || advancing) return;
            if (video.currentTime >= c.end - 0.04) {
              advancing = true; video.pause();
              if (playlist) {
                window.setTimeout(function () { advancing = false; playClip(index + 1, true); }, 80);
              } else {
                advancing = false; say('Clip-Vorschau beendet: ' + c.name);
              }
            }
          };
          await video.play();
          say((playlist ? 'Filmvorschau' : 'Clip-Vorschau') + ': ' + c.name);
        } catch (e) { playlist = false; say('Wiedergabe nicht möglich: ' + e.message); }
      }
      function stopPreview() {
        playlist = false; advancing = false; playingIndex = -1;
        video.pause(); video.ontimeupdate = null; video.onended = null;
      }
      function ensureAudioGraph() {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (audioContext) return audioDestination;
        try {
          audioContext = new AC();
          mediaSource = audioContext.createMediaElementSource(video);
          audioDestination = audioContext.createMediaStreamDestination();
          mediaSource.connect(audioContext.destination);
          mediaSource.connect(audioDestination);
          return audioDestination;
        } catch (e) { return null; }
      }
      function drawFrame(ctx, canvas, clip) {
        var w = canvas.width, h = canvas.height;
        ctx.fillStyle = '#070b13'; ctx.fillRect(0, 0, w, h);
        if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
          var vw = video.videoWidth, vh = video.videoHeight;
          var scale = Math.min(w / vw, h / vh), dw = vw * scale, dh = vh * scale;
          ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
        }
        var title = root.querySelector('#hdvs-title-text').value.trim();
        var pos = root.querySelector('#hdvs-title-position').value;
        if (title) {
          var lines = [], words = title.split(/\s+/), line = '';
          ctx.font = 'bold 52px system-ui, sans-serif';
          words.forEach(function (word) {
            var test = line ? line + ' ' + word : word;
            if (line && ctx.measureText(test).width > w * 0.84) { lines.push(line); line = word; } else line = test;
          });
          if (line) lines.push(line);
          var lineHeight = 62, total = lines.length * lineHeight;
          var y = pos === 'top' ? 100 : (pos === 'bottom' ? h - total - 90 : (h - total) / 2);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          lines.forEach(function (txt, i) {
            var yy = y + i * lineHeight + lineHeight / 2;
            ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.82)'; ctx.strokeText(txt, w / 2, yy, w * .9);
            ctx.fillStyle = '#ffffff'; ctx.fillText(txt, w / 2, yy, w * .9);
          });
        }
        if (clip && status) {
          var pct = clip.end > clip.start ? clamp((video.currentTime - clip.start) / (clip.end - clip.start), 0, 1) : 0;
          progress.style.width = Math.round(pct * 100) + '%';
        }
      }
      function waitForExportClip(c) {
        return loadPreviewClip(clips.indexOf(c)).then(function () { return seekVideo(c.start); });
      }
      async function renderExportClip(c, ctx, canvas, canvasTrack) {
        await waitForExportClip(c);
        await new Promise(function (resolve, reject) {
          var settled = false;
          var beganAt = performance.now();
          var minimumCaptureMs = Math.max(300, Math.min(800, (c.end - c.start) * 250));
          var expectedMs = Math.max(8000, Math.ceil(Math.max(0.1, c.end - c.start) * 8000));
          var watchdog = window.setTimeout(function () {
            finish(new Error('Videowiedergabe ist beim Export stehen geblieben (Timeout nach ' + expectedMs + ' ms).'));
          }, expectedMs);
          function finish(error) {
            if (settled) return;
            settled = true;
            window.clearTimeout(watchdog);
            if (exportRaf) window.cancelAnimationFrame(exportRaf);
            exportRaf = 0;
            if (error) reject(error); else resolve();
          }
          function tick() {
            if (closed) { finish(new Error('Studio wurde geschlossen.')); return; }
            drawFrame(ctx, canvas, c);
            // Explicitly request a canvas frame in addition to the 30-fps clock.
            // Headless Chromium can otherwise mux only the initial frame while the
            // source video reaches its end before the capture track emits updates.
            if (canvasTrack && typeof canvasTrack.requestFrame === 'function') {
              try { canvasTrack.requestFrame(); } catch (e) {}
            }
            var reachedEnd = video.currentTime >= c.end - 0.025;
            var capturedLongEnough = performance.now() - beganAt >= minimumCaptureMs;
            if (reachedEnd && capturedLongEnough) {
              video.pause();
              drawFrame(ctx, canvas, c);
              if (canvasTrack && typeof canvasTrack.requestFrame === 'function') {
                try { canvasTrack.requestFrame(); } catch (e) {}
              }
              finish();
            } else {
              exportRaf = window.requestAnimationFrame(tick);
            }
          }
          try { video.currentTime = c.start; } catch (e) {}
          var startPromise;
          try { startPromise = video.play(); } catch (e) { finish(e); return; }
          Promise.resolve(startPromise).then(tick).catch(finish);
        });
      }
      async function exportVideo() {
        if (exporting) return;
        var valid = clips.filter(function (c) { return c.url && !c.missing && c.end > c.start; });
        if (!valid.length) { say('Für den Export wird mindestens ein gültiger Clip benötigt.'); return; }
        if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
          say('Dieser Browser unterstützt den WebM-Export über MediaRecorder/Canvas nicht.');
          return;
        }
        var button = root.querySelector('#hdvs-export');
        if (!button) { say('Exportoberfläche ist nicht verfügbar.'); return; }
        exporting = true;
        button.disabled = true;
        stopPreview();
        var canvas = null, ctx = null, canvasStream = null, stream = null, canvasTrack = null;
        try {
          // All fallible setup belongs inside the same try/finally as rendering.
          // In particular, MediaStream() may throw in restricted browser runtimes.
          canvas = document.createElement('canvas');
          canvas.width = 1280;
          canvas.height = 720;
          // Keep the capture source attached to the document during MediaRecorder.
          // Some browser engines do not reliably emit frames from a detached canvas.
          canvas.setAttribute('aria-hidden', 'true');
          canvas.style.cssText = 'position:fixed;left:-10000px;top:0;width:1280px;height:720px;pointer-events:none;opacity:0.01;z-index:-1';
          document.body.appendChild(canvas);
          ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas-2D-Kontext ist nicht verfügbar.');
          drawFrame(ctx, canvas, null);
          // Use a clocked capture track rather than manual captureStream(0).
          // Chromium can expose requestFrame() without producing a timed video
          // sequence reliably for short local clips; the 30-fps track keeps the
          // WebM video timeline moving while renderExportClip updates the canvas.
          canvasStream = canvas.captureStream(30);
          if (!canvasStream) throw new Error('Canvas-Aufzeichnung konnte nicht gestartet werden.');
          canvasTrack = canvasStream.getVideoTracks()[0] || null;
          if (!canvasTrack) throw new Error('Canvas-Videospur konnte nicht erstellt werden.');
          var audio = ensureAudioGraph();
          if (audioContext) { try { await audioContext.resume(); } catch (e) {} }
          var tracks = canvasStream.getVideoTracks().slice();
          if (audio && audio.stream) tracks = tracks.concat(audio.stream.getAudioTracks());
          stream = new MediaStream(tracks);
          var mime = '';
          ['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'].some(function (type) {
            if (MediaRecorder.isTypeSupported(type)) { mime = type; return true; }
            return false;
          });
          var chunks = [];
          recorder = mime ? new MediaRecorder(stream, {mimeType:mime}) : new MediaRecorder(stream);
          var finished = new Promise(function (resolve, reject) {
            recorder.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
            recorder.onerror = function (e) { reject(e.error || new Error('MediaRecorder-Fehler')); };
            recorder.onstop = resolve;
          });
          recorder.start(500);
          for (var i = 0; i < valid.length; i++) {
            say('Export läuft: Clip ' + (i + 1) + ' von ' + valid.length + ' · ' + valid[i].name);
            await renderExportClip(valid[i], ctx, canvas, canvasTrack);
          }
          // Keep the recorder alive briefly after the final requested frame and ask
          // for the pending media segment before stopping the muxer.
          // Keep the output track alive long enough to mux a real, timed frame
          // sequence even when headless playback reaches the end very quickly.
          await new Promise(function (resolve) {
            var flushFrames = 0;
            function flushFrame() {
              if (canvasTrack && typeof canvasTrack.requestFrame === 'function') {
                try { canvasTrack.requestFrame(); } catch (e) {}
              }
              flushFrames++;
              if (flushFrames >= 6) { resolve(); return; }
              window.setTimeout(flushFrame, 100);
            }
            flushFrame();
          });
          if (recorder && typeof recorder.requestData === 'function') recorder.requestData();
          await new Promise(function (resolve) { window.setTimeout(resolve, 250); });
          recorder.stop();
          await finished;
          var blob = new Blob(chunks, {type:mime || 'video/webm'});
          if (!blob.size) throw new Error('Der Browser hat keine Videodaten erstellt.');
          download(safeName(root.querySelector('#hdvs-project-name').value, 'HalDo-Video') + '.webm', blob);
          say('Export abgeschlossen: ' + (blob.size / (1024 * 1024)).toFixed(1) + ' MB · WebM.');
        } catch (e) {
          if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch (ignore) {} }
          say('Videoexport fehlgeschlagen: ' + (e && e.message ? e.message : 'unbekannter Fehler'));
        } finally {
          window.cancelAnimationFrame(exportRaf);
          try { video.pause(); } catch (e) {}
          recorder = null;
          if (stream) stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          if (canvasStream) canvasStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
          exporting = false;
          button.disabled = false;
          progress.style.width = '0%';
        }
      }
      function saveProject() {
        var data = {
          format:'haldo-video-project',
          version:1,
          projectName:root.querySelector('#hdvs-project-name').value,
          title:root.querySelector('#hdvs-title-text').value,
          titlePosition:root.querySelector('#hdvs-title-position').value,
          clips:clips.map(function (c) { return {name:c.name,start:c.start,end:c.end,duration:c.duration}; })
        };
        var blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
        download(safeName(data.projectName, 'HalDo-Video-Projekt') + '.haldo-video.json', blob);
        say('Projektdatei gespeichert. Videodateien müssen beim nächsten Öffnen erneut importiert werden.');
      }
      function openProject(file) {
        if (!file || file.size > MAX_PROJECT_BYTES) { say('Projektdatei fehlt oder überschreitet 2 MB.'); return; }
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var data = JSON.parse(String(reader.result || ''));
            if (!data || data.format !== 'haldo-video-project' || data.version !== 1 || !Array.isArray(data.clips) || data.clips.length > MAX_CLIPS) {
              throw new Error('Ungültiges HalDo-Video-Projektformat.');
            }
            stopPreview();
            clips.forEach(function (c) { if (c.url) URL.revokeObjectURL(c.url); });
            objectUrls = []; clips = [];
            projectName = String(data.projectName || 'Mein Video-Projekt').slice(0, 80);
            overlayTitle = String(data.title || '').slice(0, 120);
            titlePosition = data.titlePosition === 'top' || data.titlePosition === 'bottom' ? data.titlePosition : 'center';
            root.querySelector('#hdvs-project-name').value = projectName;
            root.querySelector('#hdvs-title-text').value = overlayTitle;
            root.querySelector('#hdvs-title-position').value = titlePosition;
            updateOverlay();
            data.clips.forEach(function (c) {
              if (!c || typeof c.name !== 'string') return;
              clips.push({
                id:'missing-' + Date.now().toString(36) + '-' + clips.length,
                name:String(c.name).slice(0, 255),
                start:Math.max(0, Number(c.start) || 0),
                end:Math.max(0, Number(c.end) || 0),
                duration:Math.max(0, Number(c.duration) || 0),
                url:null,file:null,missing:true
              });
            });
            selectedId = clips.length ? clips[0].id : null;
            persist(); renderClips();
            say('Projekt geöffnet. Importiere jetzt die Quelldateien erneut; passende Dateinamen werden automatisch zugeordnet.');
          } catch (e) { say('Projekt konnte nicht geöffnet werden: ' + e.message); }
        };
        reader.onerror = function () { say('Projektdatei konnte nicht gelesen werden.'); };
        reader.readAsText(file);
      }

      root.querySelector('#hdvs-add').addEventListener('click', function () { root.querySelector('#hdvs-files').click(); });
      root.querySelector('#hdvs-files').addEventListener('change', function (e) { importFiles(e.target.files); e.target.value = ''; });
      root.querySelector('#hdvs-save').addEventListener('click', saveProject);
      root.querySelector('#hdvs-open').addEventListener('click', function () { root.querySelector('#hdvs-project-file').click(); });
      root.querySelector('#hdvs-project-file').addEventListener('change', function (e) { openProject(e.target.files[0]); e.target.value = ''; });
      root.querySelector('#hdvs-play-clip').addEventListener('click', function () {
        var index = selectedIndex(); if (index < 0) { say('Wähle zuerst einen Clip.'); return; } playClip(index, false);
      });
      root.querySelector('#hdvs-play-all').addEventListener('click', function () { if (!clips.length) { say('Importiere zuerst Videos.'); return; } playClip(0, true); });
      root.querySelector('#hdvs-stop').addEventListener('click', function () { stopPreview(); say('Wiedergabe gestoppt.'); });
      root.querySelector('#hdvs-export').addEventListener('click', exportVideo);
      root.querySelector('#hdvs-project-name').addEventListener('change', persist);
      root.querySelector('#hdvs-title-text').addEventListener('input', function () { updateOverlay(); persist(); });
      root.querySelector('#hdvs-title-position').addEventListener('change', function () { updateOverlay(); persist(); });

      clipsNode.addEventListener('click', function (e) {
        var action = e.target.closest('[data-action]');
        var row = e.target.closest('[data-clip-id]');
        if (action) {
          var id = action.dataset.id, index = clips.findIndex(function (c) { return c.id === id; });
          if (index < 0) return;
          var kind = action.dataset.action;
          if (kind === 'remove') {
            var removed = clips.splice(index, 1)[0];
            if (removed.url) URL.revokeObjectURL(removed.url);
            if (selectedId === id) selectedId = clips.length ? clips[Math.min(index, clips.length - 1)].id : null;
            stopPreview(); renderClips(); persist(); say('Clip entfernt.'); return;
          }
          var next = kind === 'up' ? index - 1 : index + 1;
          if (next >= 0 && next < clips.length) {
            var temp = clips[index]; clips[index] = clips[next]; clips[next] = temp;
            renderClips(); persist();
          }
          return;
        }
        if (row) {
          selectedId = row.dataset.clipId; renderClips();
          var index = selectedIndex();
          if (index >= 0 && clips[index].url) {
            loadPreviewClip(index).then(function () { return seekVideo(clips[index].start); }).catch(function (e) { say(e.message); });
            say('Ausgewählt: ' + clips[index].name);
          }
        }
      });
      inspectorNode.addEventListener('change', function (e) {
        var field = e.target.dataset.inspectorTrim;
        if (!field) return;
        var c = getClipById(e.target.dataset.id);
        if (!c || c.missing) return;
        var v = Math.max(0, Number(e.target.value) || 0);
        if (field === 'start') c.start = clamp(v, 0, Math.max(0, c.end - 0.1));
        else c.end = clamp(v, c.start + 0.1, c.duration);
        renderClips(); persist(); say('Schnittmarke aktualisiert: ' + c.name);
      });
      video.addEventListener('ended', function () {
        if (playlist && !advancing) { advancing = true; var next = playingIndex + 1; window.setTimeout(function () { advancing = false; playClip(next, true); }, 80); }
      });
      updateOverlay();
      renderClips();
      /* Release playback, recorder, media tracks and Blob URLs when this desktop window closes. */
      if (typeof MutationObserver === 'function' && win) {
        observer = new MutationObserver(function () {
          if (!win.isConnected && !closed) {
            closed = true; stopPreview();
            if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch (e) {} }
            if (exportRaf) window.cancelAnimationFrame(exportRaf);
            if (audioContext) { try { audioContext.close(); } catch (e) {} }
            objectUrls.forEach(function (url) { try { URL.revokeObjectURL(url); } catch (e) {} });
            if (observer) observer.disconnect();
          }
        });
        observer.observe(document.body, {childList:true, subtree:true});
      }
    }, 90);
  }

  H.VideoStudio = {__nativePro:true, open:open};
  H['video-studio'] = H.VideoStudio;
  console.info('HalDo Video Studio Pro: native module registered.');
})();
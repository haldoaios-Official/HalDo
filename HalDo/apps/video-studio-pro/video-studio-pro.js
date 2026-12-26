/* HalDo Video Studio Pro — native browser editor for v166 */
(function () {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Store) return;

  var STORE_KEY = 'haldo_video_studio_pro_v1';
  var MAX_CLIPS = 60;
  var MAX_PROJECT_BYTES = 2 * 1024 * 1024;
  var MAX_AI_REFERENCE_BYTES = 25 * 1024 * 1024;
  var MAX_AI_VIDEO_BYTES = 100 * 1024 * 1024;

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function cleanClipVolume(value) {
    if (value == null || value === '') return 1;
    var number = Number(value);
    return Number.isFinite(number) ? clamp(number, 0, 2) : 1;
  }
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
      '.hdvs-root{height:100%;overflow:auto;box-sizing:border-box;padding:12px;color:var(--text,#eaf4ff);font:13px/1.45 system-ui,sans-serif}.hdvs-root *{box-sizing:border-box}.hdvs-hero{padding:14px;border:1px solid rgba(0,210,240,.25);border-radius:15px;background:linear-gradient(120deg,rgba(0,170,210,.16),rgba(110,75,210,.18));margin-bottom:10px}.hdvs-title{font-size:19px;font-weight:850}.hdvs-sub{font-size:11px;opacity:.72;margin-top:3px}.hdvs-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:9px}.hdvs-btn{border:1px solid var(--border,rgba(120,180,220,.25));background:rgba(25,55,85,.55);color:inherit;border-radius:9px;padding:8px 11px;cursor:pointer}.hdvs-btn.primary{background:var(--accent,rgba(0,190,220,.22));border-color:var(--accent,#00d5ed)}.hdvs-btn:disabled{opacity:.45;cursor:not-allowed}.hdvs-in{min-width:0;padding:8px 9px;border-radius:8px;border:1px solid var(--border,rgba(120,180,220,.3));background:rgba(0,0,0,.24);color:inherit}.hdvs-project{width:190px}.hdvs-stage{position:relative;background:#05080e;border:1px solid rgba(120,180,220,.2);border-radius:13px;overflow:hidden;min-height:180px;display:grid;place-items:center}.hdvs-stage video{display:block;width:100%;max-height:420px;aspect-ratio:16/9;object-fit:contain;background:#05080e}.hdvs-overlay{position:absolute;left:5%;right:5%;pointer-events:none;text-align:center;color:#fff;font-size:clamp(18px,3vw,34px);font-weight:850;line-height:1.15;text-shadow:0 2px 6px #000,0 0 16px #000;white-space:pre-wrap;overflow-wrap:anywhere}.hdvs-overlay.top{top:8%}.hdvs-overlay.center{top:50%;transform:translateY(-50%)}.hdvs-overlay.bottom{bottom:9%}.hdvs-card{margin-top:10px;padding:12px;border:1px solid var(--border,rgba(120,180,220,.2));border-radius:12px;background:rgba(8,28,50,.28)}.hdvs-cardhead{font-weight:800;margin-bottom:8px}.hdvs-muted{font-size:11px;opacity:.68}.hdvs-status{min-height:18px;font-size:11px;opacity:.78;margin-top:8px}.hdvs-clip{display:grid;grid-template-columns:minmax(90px,1.3fr) minmax(140px,2fr) auto;gap:8px;align-items:center;padding:9px;border:1px solid rgba(120,180,220,.16);border-radius:9px;background:rgba(0,0,0,.16);margin:6px 0}.hdvs-clip.selected{border-color:var(--accent,#00d5ed);background:rgba(0,170,210,.1)}.hdvs-clipname{font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hdvs-trim{display:flex;gap:5px;align-items:center;flex-wrap:wrap}.hdvs-trim input:not([type=range]){width:68px}.hdvs-trim input[type=range]{width:94px;accent-color:var(--accent,#00d5ed)}.hdvs-clip-volume{min-width:120px}.hdvs-audio-toggle{display:flex;align-items:center;gap:4px;white-space:nowrap}.hdvs-clip-volume output{font-variant-numeric:tabular-nums;color:var(--text,#eaf4ff)}.hdvs-mini{padding:5px 8px;font-size:11px}.hdvs-missing{color:#fbbf24;font-size:11px}.hdvs-empty{padding:22px;text-align:center;opacity:.62;border:1px dashed rgba(120,180,220,.25);border-radius:10px}.hdvs-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.hdvs-ai-card summary{font-weight:850;cursor:pointer;list-style-position:inside}.hdvs-ai-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:10px}.hdvs-ai-fields label{display:flex;flex-direction:column;gap:5px;min-width:0;font-size:11px}.hdvs-ai-fields textarea{width:100%;min-height:74px;resize:vertical}.hdvs-ai-fields .hdvs-ai-wide{grid-column:1/-1}.hdvs-ai-fields [hidden]{display:none!important}.hdvs-ai-status{min-height:18px;margin-top:8px;font-size:11px;color:var(--text,#eaf4ff);opacity:.86}.hdvs-ai-note{margin-top:7px;font-size:10px;opacity:.68}.hdvs-ai-generate{min-height:38px}.hdvs-progress{height:6px;background:rgba(255,255,255,.1);border-radius:8px;overflow:hidden;margin-top:7px}.hdvs-progress>div{height:100%;width:0;background:var(--accent,#00d5ed);transition:width .15s}.hdvs-file{display:none}@media(max-width:680px){.hdvs-clip{grid-template-columns:1fr}.hdvs-grid2{grid-template-columns:1fr}.hdvs-root{padding:8px}.hdvs-project{width:145px}}' +
      '</style><div class="hdvs-hero"><div class="hdvs-title">🎥 HalDo Video Studio Pro</div><div class="hdvs-sub">Multi-Clip Timeline · Schnitt/Trim · Clip-Audio-Mixer · Titel-Overlay · WebM-Export</div>' +
      '<div class="hdvs-row"><label>Projekt <input class="hdvs-in hdvs-project" id="hdvs-project-name" maxlength="80" value="' + esc(projectName) + '"></label>' +
      '<button class="hdvs-btn primary" id="hdvs-add">＋ Videos importieren</button><input class="hdvs-file" id="hdvs-files" type="file" accept="video/*,.mp4,.webm,.mov,.m4v" multiple>' +
      '<button class="hdvs-btn" id="hdvs-save">⬇ Projektdatei sichern</button><button class="hdvs-btn" id="hdvs-open">⬆ Projektdatei öffnen</button><input class="hdvs-file" id="hdvs-project-file" type="file" accept=".json,application/json"></div>' +
      '<div class="hdvs-muted" style="margin-top:7px">Videodateien werden lokal im Browser verarbeitet. Für ein exportiertes Projekt müssen die Quelldateien beim nächsten Öffnen erneut importiert werden.</div></div>' +
      '<details class="hdvs-card hdvs-ai-card" id="hdvs-ai-card" open><summary>✨ KI-Videoproduktion · Text, Bild oder Audio zu Video</summary>' +
      '<div class="hdvs-muted" style="margin-top:7px">Erstelle einen neuen Clip aus deiner Beschreibung oder einer Bild-/Audio-Referenz. Ein verbundener KI-Dienst muss die Generierung serverseitig abschließen; fertige Clips werden anschließend in diese Timeline übernommen.</div>' +
      '<div class="hdvs-ai-fields"><label class="hdvs-ai-wide" for="hdvs-ai-prompt">Szene / Prompt<textarea id="hdvs-ai-prompt" class="hdvs-in" maxlength="4000" rows="3" placeholder="Beschreibe Szene, Personen, Umgebung, Kamerafahrt, Bewegung, Licht und gewünschte Stimmung …"></textarea></label>' +
      '<label for="hdvs-ai-mode">Generierungsart<select class="hdvs-in" id="hdvs-ai-mode"><option value="text-to-video">Text zu Video</option><option value="image-to-video">Bild animieren</option><option value="audio-to-video">Audio zu Video</option></select></label>' +
      '<label for="hdvs-ai-duration">Clipdauer<select class="hdvs-in" id="hdvs-ai-duration"><option value="5">5 Sekunden</option><option value="10" selected>10 Sekunden</option><option value="20">20 Sekunden · Providerlimit prüfen</option></select></label>' +
      '<label for="hdvs-ai-ratio">Bildformat<select class="hdvs-in" id="hdvs-ai-ratio"><option value="16:9">16:9 · Querformat</option><option value="9:16">9:16 · Hochformat</option><option value="1:1">1:1 · Quadrat</option></select></label>' +
      '<label for="hdvs-ai-resolution">Auflösung<select class="hdvs-in" id="hdvs-ai-resolution"><option value="720p">720p</option><option value="1080p" selected>1080p</option><option value="2160p">4K · Providerlimit prüfen</option></select></label>' +
      '<label class="hdvs-ai-wide" id="hdvs-ai-image-wrap" for="hdvs-ai-image" hidden>Referenzbild<input class="hdvs-in" id="hdvs-ai-image" type="file" accept="image/png,image/jpeg,image/webp"><span class="hdvs-muted">PNG, JPEG oder WebP · maximal 25 MiB</span></label>' +
      '<label class="hdvs-ai-wide" id="hdvs-ai-audio-wrap" for="hdvs-ai-audio" hidden>Referenzton / Musik<input class="hdvs-in" id="hdvs-ai-audio" type="file" accept="audio/*,.wav,.mp3,.m4a,.flac"><span class="hdvs-muted">Audio-Datei · maximal 25 MiB</span></label>' +
      '<label class="hdvs-ai-wide" style="flex-direction:row;align-items:center"><input id="hdvs-ai-sync-audio" type="checkbox" checked> Synchronisiertes Audio erzeugen, sofern der Provider dies unterstützt</label></div>' +
      '<div class="hdvs-row"><button class="hdvs-btn primary hdvs-ai-generate" id="hdvs-ai-generate" type="button" disabled>✨ KI-Video generieren</button><button class="hdvs-btn" id="hdvs-ai-cancel" type="button" hidden>■ Generierung abbrechen</button></div>' +
      '<div class="hdvs-ai-status" id="hdvs-ai-status" role="status" aria-live="polite">KI-Video-Dienst nicht verbunden. Die Generierung bleibt deaktiviert, bis ein sicherer HalDo-Provider bereitsteht.</div>' +
      '<div class="hdvs-ai-note">Referenzdateien werden nur nach deinem Klick an den ausdrücklich verbundenen HalDo-Dienst übergeben. Anbieter-Schlüssel bleiben serverseitig. Der Provider muss den fertigen Clip liefern; ein Warteschlangen-Token gilt nicht als fertiges Video.</div></details>' +
      '<div class="hdvs-stage"><video id="hdvs-preview" aria-label="Videovorschau" controls playsinline preload="metadata"></video><div id="hdvs-overlay" class="hdvs-overlay ' + titlePosition + '">' + esc(overlayTitle) + '</div></div>' +
      '<div class="hdvs-row"><button class="hdvs-btn primary" id="hdvs-play-clip">▶ Clip abspielen</button><button class="hdvs-btn" id="hdvs-play-all">▶ Filmvorschau</button><button class="hdvs-btn" id="hdvs-stop">■ Stop</button><button class="hdvs-btn" id="hdvs-split" title="Ausgewählten Clip an der aktuellen Abspielkopfposition teilen" disabled>✂ Clip teilen</button><button class="hdvs-btn" id="hdvs-export">🎬 Video exportieren</button></div>' +
      '<div class="hdvs-progress" id="hdvs-progress" role="progressbar" aria-label="Videoexport-Fortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="hdvs-progress-fill"></div></div><div class="hdvs-status" id="hdvs-status" role="status" aria-live="polite">Bereit. Importiere deine Videos, um eine Timeline aufzubauen.</div>' +
      '<div class="hdvs-card"><div class="hdvs-cardhead">🎞 Timeline und Clip-Schnitt</div><div class="hdvs-muted">Clips auswählen, sortieren und Start-/Endzeit festlegen. Der Filmexport setzt die Clips in dieser Reihenfolge zusammen.</div><div id="hdvs-clips"></div></div>' +
      '<div class="hdvs-card"><div class="hdvs-cardhead">✨ Titel und Einblendung</div><div class="hdvs-grid2"><label>Titeltext<input class="hdvs-in" id="hdvs-title-text" maxlength="120" style="width:100%" value="' + esc(overlayTitle) + '" placeholder="Dein Titel…"></label>' +
      '<label>Position<select class="hdvs-in" id="hdvs-title-position" style="width:100%"><option value="top"' + (titlePosition === 'top' ? ' selected' : '') + '>Oben</option><option value="center"' + (titlePosition === 'center' ? ' selected' : '') + '>Mitte</option><option value="bottom"' + (titlePosition === 'bottom' ? ' selected' : '') + '>Unten</option></select></label></div>' +
      '<div class="hdvs-muted" style="margin-top:7px">Der Titel wird während des gesamten Exports eingeblendet. Die Videodateien bleiben auf deinem Gerät; es wird nichts auf einen Server hochgeladen.</div></div></div>';

    H.Win.open('🎥 HalDo Video Studio Pro', html, {w: 1000, h: 800});
    window.setTimeout(function () {
      var root = document.getElementById(rootId);
      if (!root) return;
      var win = root.closest('.win-pro, .window, .window-pro');
      var video = root.querySelector('#hdvs-preview');
      var overlay = root.querySelector('#hdvs-overlay');
      var status = root.querySelector('#hdvs-status');
      var clipsNode = root.querySelector('#hdvs-clips');
      var progress = root.querySelector('#hdvs-progress-fill');
      var clips = [];
      var selectedId = null;
      var objectUrls = [];
      var playlist = false;
      var playingIndex = -1;
      var advancing = false;
      var exporting = false;
      var generatingVideo = false;
      var aiGenerationController = null;
      var aiGenerationTask = null;
      var closed = false;
      var metadataSaveError = '';
      var observer = null;
      var audioContext = null;
      var mediaSource = null;
      var audioGain = null;
      var audioDestination = null;
      var recorder = null;
      var exportCanvas = null;
      var exportRaf = 0;
      var exportAbortController = null;

      if (win) {
        win.dataset.haldoAppId = 'video-studio';
        root.dataset.haldoAppId = 'video-studio';
        if (H.Experience && typeof H.Experience.bindWindow === 'function') {
          H.Experience.bindWindow(win, 'video-studio');
        }
        if (H.PersonalPhotoLibrary && typeof H.PersonalPhotoLibrary.sync === 'function') {
          H.PersonalPhotoLibrary.sync(win, 'video-studio');
        }
      }
      if (H.AppMenu && typeof H.AppMenu.register === 'function') {
        H.AppMenu.register('video-studio', [
          {id:'video-import-files',label:'Videos importieren',category:'Import & Export',hint:'Lokale Videoquellen zur Timeline hinzufügen.',targetSelector:'#hdvs-add',isEnabled:function(){return !closed&&!exporting;},disabledReason:'Während des Exports ist der Import gesperrt.'},
          {id:'video-save-project',label:'Projektdatei sichern',category:'Import & Export',hint:'Projektname, Titel und Clip-Schnitt als JSON speichern.',targetSelector:'#hdvs-save',isEnabled:function(){return !closed;}},
          {id:'video-open-project',label:'Projektdatei öffnen',category:'Import & Export',hint:'Eine vorhandene Video-Projektdatei laden.',targetSelector:'#hdvs-open',isEnabled:function(){return !closed&&!exporting;},disabledReason:'Während des Exports kann kein Projekt geöffnet werden.'},
          {id:'video-play-selected',label:'Ausgewählten Clip abspielen',category:'Wiedergabe',hint:'Vorschau des aktuell ausgewählten Clips starten.',targetSelector:'#hdvs-play-clip',isEnabled:function(){var clip=selectedClip();return !closed&&!exporting&&!!(clip&&clip.url&&!clip.missing);},disabledReason:'Wähle zuerst einen Clip mit verfügbarer Quelldatei aus.'},
          {id:'video-play-film',label:'Gesamte Filmvorschau starten',category:'Wiedergabe',hint:'Alle Timeline-Clips in ihrer aktuellen Reihenfolge abspielen.',targetSelector:'#hdvs-play-all',isEnabled:function(){return !closed&&!exporting&&clips.length>0&&clips.every(function(clip){return !!(clip.url&&!clip.missing);});},disabledReason:'Importiere alle Quelldateien der Timeline erneut.'},
          {id:'video-stop-preview',label:'Videovorschau stoppen',category:'Wiedergabe',hint:'Aktuelle Clip- oder Filmwiedergabe beenden.',targetSelector:'#hdvs-stop',isEnabled:function(){return !closed&&!video.paused;},disabledReason:'Es läuft gerade keine Vorschau.'},
          {id:'video-export-webm',label:'Video als WebM exportieren',category:'Import & Export',hint:'Die Timeline als echte WebM-Datei rendern.',targetSelector:'#hdvs-export',isEnabled:function(){return !closed&&!exporting&&clips.length>0&&clips.every(function(clip){return !!(clip.url&&!clip.missing);})&&typeof window.MediaRecorder==='function'&&typeof window.HTMLCanvasElement!=='undefined'&&typeof window.HTMLCanvasElement.prototype.captureStream==='function';},disabledReason:'Für den Export müssen alle Quelldateien verfügbar sein und MediaRecorder unterstützt werden.'},
          {id:'video-edit-title',label:'Titeltext bearbeiten',category:'Titel & Einblendung',hint:'Den sichtbaren Titel für Vorschau und Export ändern.',focusSelector:'#hdvs-title-text',isEnabled:function(){return !closed;}},
          {id:'video-edit-title-position',label:'Titelposition einstellen',category:'Titel & Einblendung',hint:'Titel oben, mittig oder unten platzieren.',focusSelector:'#hdvs-title-position',isEnabled:function(){return !closed;}},
          {id:'video-edit-project-name',label:'Projektnamen bearbeiten',category:'Projekt',hint:'Den Namen des aktuellen Video-Projekts ändern.',focusSelector:'#hdvs-project-name',isEnabled:function(){return !closed;}},
          {id:'video-edit-clip-start',label:'Start-Schnittmarke bearbeiten',category:'Timeline',hint:'Startzeit des ausgewählten Clips ändern.',focusSelector:'#hdvs-clips .hdvs-clip.selected [data-trim="start"]',isEnabled:function(){var clip=selectedClip();return !closed&&!!(clip&&clip.url&&!clip.missing);},disabledReason:'Wähle zuerst einen verfügbaren Clip aus.'},
          {id:'video-edit-clip-end',label:'End-Schnittmarke bearbeiten',category:'Timeline',hint:'Endzeit des ausgewählten Clips ändern.',focusSelector:'#hdvs-clips .hdvs-clip.selected [data-trim="end"]',isEnabled:function(){var clip=selectedClip();return !closed&&!!(clip&&clip.url&&!clip.missing);},disabledReason:'Wähle zuerst einen verfügbaren Clip aus.'},
          {id:'video-split-clip',label:'Ausgewählten Clip am Abspielkopf teilen',category:'Timeline',hint:'Teilt den ausgewählten Clip an der aktuellen Abspielkopfposition in zwei direkt aufeinanderfolgende Abschnitte.',targetSelector:'#hdvs-split:not([hidden])',isEnabled:function(){return canSplitSelectedClip();},disabledReason:'Setze den Abspielkopf innerhalb des ausgewählten Clips.'},
          {id:'video-edit-clip-volume',label:'Clip-Lautstärke einstellen',category:'Audio-Mixer',hint:'Die Lautstärke des ausgewählten Clips zwischen 0 und 200 Prozent einstellen.',focusSelector:'#hdvs-clips .hdvs-clip.selected [data-audio="volume"]',isEnabled:function(){var clip=selectedClip();return !closed&&!exporting&&!!(clip&&clip.url&&!clip.missing);},disabledReason:'Wähle zuerst einen verfügbaren Clip aus.'},
          {id:'video-toggle-clip-mute',label:'Ausgewählten Clip stummschalten oder Ton aktivieren',category:'Audio-Mixer',hint:'Die Audiospur des ausgewählten Clips stummschalten oder wieder einschalten.',targetSelector:'#hdvs-clips .hdvs-clip.selected [data-audio="muted"]',isEnabled:function(){var clip=selectedClip();return !closed&&!exporting&&!!(clip&&clip.url&&!clip.missing);},disabledReason:'Wähle zuerst einen verfügbaren Clip aus.'},
          {id:'video-move-clip-up',label:'Ausgewählten Clip nach oben verschieben',category:'Timeline',hint:'Clip in der Timeline um eine Position nach oben setzen.',targetSelector:'#hdvs-clips .hdvs-clip.selected [data-action="up"]',isEnabled:function(){return !closed&&!exporting&&selectedIndex()>0;},disabledReason:'Wähle einen Clip außer dem ersten Timeline-Eintrag aus.'},
          {id:'video-move-clip-down',label:'Ausgewählten Clip nach unten verschieben',category:'Timeline',hint:'Clip in der Timeline um eine Position nach unten setzen.',targetSelector:'#hdvs-clips .hdvs-clip.selected [data-action="down"]',isEnabled:function(){return !closed&&!exporting&&selectedIndex()>=0&&selectedIndex()<clips.length-1;},disabledReason:'Wähle einen Clip außer dem letzten Timeline-Eintrag aus.'},
          {id:'video-remove-selected-clip',label:'Ausgewählten Clip entfernen',category:'Timeline',hint:'Nur den aktuell ausgewählten lokalen Timeline-Clip entfernen.',targetSelector:'#hdvs-clips .hdvs-clip.selected [data-action="remove"]',isEnabled:function(){return !closed&&!exporting&&selectedIndex()>=0;},disabledReason:'Wähle zuerst einen Timeline-Clip aus.'},
          {id:'video-ai-generate',label:'KI-Video aus Text, Bild oder Audio generieren',category:'KI-Produktion',hint:'Ruft den verbundenen HalDo-Video-Provider auf und fügt das fertige Video in die Timeline ein.',targetSelector:'#hdvs-ai-generate',isEnabled:function(){return canGenerateAiVideo();},disabledReason:'Verbinde zuerst einen sicheren KI-Video-Dienst und vervollständige die Eingaben.'}
        ]);
      }

      function say(message) { if (status && !closed) status.textContent = metadataSaveError ? 'Speichern fehlgeschlagen: ' + metadataSaveError : message; }
      function getVideoAIService() {
        var services = window.HalDoServices;
        return services && services.video && typeof services.video.generateVideo === 'function' ? services.video : null;
      }
      function selectedAIMode() {
        var field = root.querySelector('#hdvs-ai-mode');
        return field ? field.value : 'text-to-video';
      }
      function canGenerateAiVideo() {
        if (closed || exporting || generatingVideo || aiGenerationController || clips.length >= MAX_CLIPS) return false;
        var api = getVideoAIService();
        if (!api) return false;
        var prompt = String(root.querySelector('#hdvs-ai-prompt')?.value || '').trim();
        if (!prompt) return false;
        var mode = selectedAIMode();
        var image = root.querySelector('#hdvs-ai-image')?.files?.[0] || null;
        var audio = root.querySelector('#hdvs-ai-audio')?.files?.[0] || null;
        if (mode === 'image-to-video' && (!image || !/^image\/(png|jpeg|webp)$/i.test(image.type) || image.size > MAX_AI_REFERENCE_BYTES)) return false;
        if (mode === 'audio-to-video' && (!audio || !/^audio\//i.test(audio.type) || audio.size > MAX_AI_REFERENCE_BYTES)) return false;
        return true;
      }
      function updateAiFields() {
        var mode = selectedAIMode();
        var imageWrap = root.querySelector('#hdvs-ai-image-wrap');
        var audioWrap = root.querySelector('#hdvs-ai-audio-wrap');
        if (imageWrap) imageWrap.hidden = mode !== 'image-to-video';
        if (audioWrap) audioWrap.hidden = mode !== 'audio-to-video';
      }
      function updateAiControls() {
        var button = root.querySelector('#hdvs-ai-generate');
        var cancelButton = root.querySelector('#hdvs-ai-cancel');
        var message = root.querySelector('#hdvs-ai-status');
        if (!button || !message) return;
        var api = getVideoAIService();
        var mode = selectedAIMode();
        var prompt = String(root.querySelector('#hdvs-ai-prompt')?.value || '').trim();
        var image = root.querySelector('#hdvs-ai-image')?.files?.[0] || null;
        var audio = root.querySelector('#hdvs-ai-audio')?.files?.[0] || null;
        button.disabled = !canGenerateAiVideo();
        button.textContent = generatingVideo ? 'KI erstellt …' : '✨ KI-Video generieren';
        if(cancelButton)cancelButton.hidden=!generatingVideo;
        if (generatingVideo) message.textContent = 'Produktionsauftrag wird vorbereitet. Der Clip wird erst nach Rückgabe und Browser-Decodierung importiert.';
        else if (!api) message.textContent = 'KI-Video-Dienst nicht verbunden. Die Generierung bleibt deaktiviert; HalDo zeigt keinen simulierten KI-Erfolg.';
        else if (!prompt) message.textContent = 'Beschreibe zuerst deine Szene.';
        else if (mode === 'image-to-video' && !image) message.textContent = 'Wähle ein Referenzbild für Bild-zu-Video.';
        else if (mode === 'image-to-video' && !/^image\/(png|jpeg|webp)$/i.test(image.type)) message.textContent = 'Bitte ein PNG-, JPEG- oder WebP-Bild verwenden.';
        else if (mode === 'audio-to-video' && !audio) message.textContent = 'Wähle eine Referenz-Audiodatei für Audio-zu-Video.';
        else if (mode === 'audio-to-video' && !/^audio\//i.test(audio.type)) message.textContent = 'Bitte eine unterstützte Audio-Datei auswählen.';
        else if ((image && image.size > MAX_AI_REFERENCE_BYTES) || (audio && audio.size > MAX_AI_REFERENCE_BYTES)) message.textContent = 'Die Referenzdatei ist größer als 25 MiB.';
        else if (clips.length >= MAX_CLIPS) message.textContent = 'Das Projekt hat bereits die maximale Clip-Anzahl erreicht.';
        else message.textContent = 'KI-Provider bereit. Deine Angaben werden erst nach dem Klick übertragen.';
      }
      function waitForAbortable(operationFactory,signal){return new Promise(function(resolve,reject){var settled=false;function cleanup(){if(signal)signal.removeEventListener('abort',onAbort);}function finish(error,value){if(settled)return;settled=true;cleanup();if(error)reject(error);else resolve(value);}function onAbort(){var error=new Error('Die lokale Video-Anfrage wurde abgebrochen.');error.name='AbortError';finish(error);}if(signal&&signal.aborted){onAbort();return;}if(signal)signal.addEventListener('abort',onAbort,{once:true});Promise.resolve().then(operationFactory).then(function(value){finish(null,value);},function(error){finish(error);});});}
      function createVideoProductionTask(api){return H.LiveProductionWorld&&typeof H.LiveProductionWorld.createTask==='function'?H.LiveProductionWorld.createTask('video','video-generation',api):{taskId:'video-'+Date.now().toString(36),providerId:String(api&&(api.providerId||api.id||api.kind)||'connected-video-provider'),taskType:'video-generation',progress:null};}
      function cancelAiVideo(){var controller=aiGenerationController,task=aiGenerationTask;if(!controller||controller.signal.aborted)return;controller.__haldoUserCancelled=true;try{controller.abort();}catch(error){}messageText('Lokale Video-Anfrage abgebrochen. Ein bereits gestarteter Providerauftrag kann serverseitig weiterlaufen; ein spätes Ergebnis wird nicht importiert.');if(H.LiveProductionWorld)H.LiveProductionWorld.publish('video','cancelled',Object.assign({},task||{},{detail:'Die lokale Video-Anfrage wurde vom Nutzer abgebrochen. Ein entfernter Providerjob kann weiterlaufen.'}));}
      function publishVideoProviderAvailability(){var api=getVideoAIService();if(!H.LiveProductionWorld)return;if(!api)H.LiveProductionWorld.publish('video','not-configured',{detail:'Kein verbundener KI-Video-Provider. Import, Vorschau und lokaler Schnitt bleiben verfügbar.'});else H.LiveProductionWorld.publish('video','ready',{detail:'KI-Video-Provideradapter ist verbunden; noch läuft kein Produktionsauftrag.'});}
      async function normalizeGeneratedVideo(result, signal) {
        if (!result || typeof result !== 'object') throw new Error('Der KI-Provider hat kein Videoergebnis geliefert.');
        var blob = result.videoBlob instanceof Blob ? result.videoBlob : null;
        var responseType = '';
        if (!blob && typeof result.videoUrl === 'string') {
          var target;
          try { target = new URL(result.videoUrl, window.location.href); }
          catch (error) { throw new Error('Der Provider hat eine ungültige Video-URL geliefert.'); }
          if (target.origin !== window.location.origin) throw new Error('Video-Downloads sind nur über eine HalDo-URL erlaubt.');
          var response = await fetch(target.href, {method:'GET',credentials:'same-origin',redirect:'error',signal:signal});
          if (!response.ok) throw new Error('Der fertige KI-Clip konnte nicht heruntergeladen werden (HTTP ' + response.status + ').');
          if (response.url && new URL(response.url).origin !== window.location.origin) throw new Error('Der Video-Download hat den HalDo-Origin verlassen.');
          responseType = response.headers.get('Content-Type') || '';
          var length = Number(response.headers.get('Content-Length') || 0);
          if (length > MAX_AI_VIDEO_BYTES) throw new Error('Der generierte Video-Clip überschreitet 100 MiB.');
          if (response.body && typeof response.body.getReader === 'function') {
            var reader = response.body.getReader(), chunks = [], total = 0;
            while (true) {
              var part = await reader.read();
              if (part.done) break;
              total += part.value.byteLength;
              if (total > MAX_AI_VIDEO_BYTES) {
                try { await reader.cancel(); } catch (ignore) {}
                throw new Error('Der generierte Video-Clip überschreitet 100 MiB.');
              }
              chunks.push(part.value);
            }
            blob = new Blob(chunks, {type:responseType});
          } else {
            blob = await response.blob();
          }
        }
        if (!blob) throw new Error('Der Provider muss fertige Video-Bytes liefern. Ein Job- oder Warteschlangenstatus ist kein fertiger Clip.');
        if (!blob.size || blob.size > MAX_AI_VIDEO_BYTES) throw new Error('Die Video-Datei ist leer oder überschreitet 100 MiB.');
        var mime = String(result.mimeType || responseType || blob.type || '').split(';')[0].trim().toLowerCase();
        if (!/^video\/(mp4|webm|quicktime|x-m4v)$/i.test(mime)) throw new Error('Der Provider hat kein unterstütztes Videoformat geliefert.');
        var name = safeName(result.fileName || 'HalDo-KI-Video', 'HalDo-KI-Video');
        if (!/\.(mp4|webm|mov|m4v)$/i.test(name)) name += mime === 'video/mp4' ? '.mp4' : mime === 'video/quicktime' ? '.mov' : '.webm';
        return new File([blob], name, {type:mime});
      }
      async function generateAiVideo() {
        if (!canGenerateAiVideo()) { updateAiControls(); return; }
        var api = getVideoAIService();
        var mode = selectedAIMode();
        var image = root.querySelector('#hdvs-ai-image')?.files?.[0] || null;
        var audio = root.querySelector('#hdvs-ai-audio')?.files?.[0] || null;
        var controller = new AbortController();
        aiGenerationController = controller;
        var task=aiGenerationTask=createVideoProductionTask(api);
        generatingVideo = true;
        if(H.LiveProductionWorld)H.LiveProductionWorld.publish('video','preparing',Object.assign({},task,{detail:'Szene, Referenzmedien und Provider werden vorbereitet.'}));
        updateAiControls();
        try {
          var request = {
            mode:mode,
            prompt:String(root.querySelector('#hdvs-ai-prompt').value || '').trim(),
            durationSeconds:Number(root.querySelector('#hdvs-ai-duration').value) || 10,
            aspectRatio:root.querySelector('#hdvs-ai-ratio').value,
            resolution:root.querySelector('#hdvs-ai-resolution').value,
            synchronizedAudio:!!root.querySelector('#hdvs-ai-sync-audio').checked,
            referenceImage:mode === 'image-to-video' ? image : null,
            referenceAudio:mode === 'audio-to-video' ? audio : null,
            signal:controller.signal
          };
          if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','generating',Object.assign({},task,{detail:mode + ' · ' + request.durationSeconds + ' Sekunden · ' + request.resolution}));
          messageText('Der KI-Provider wurde tatsächlich aufgerufen. HalDo wartet auf fertige Video-Bytes und die Browser-Decodierung.');
          var result = await waitForAbortable(function(){return api.generateVideo(request);},controller.signal);
          if(result&&['queued','pending','waiting'].indexOf(String(result.status||'').toLowerCase())>=0){var queuedId=result.jobId||result.id||task.taskId;if(H.LiveProductionWorld)H.LiveProductionWorld.publish('video','queued',Object.assign({},task,{taskId:String(queuedId),detail:'Der Provider hat den Auftrag angenommen und in die Warteschlange gestellt. HalDo bietet für diesen Provider noch kein Status-Polling; ohne fertige Video-Bytes wird nichts importiert.'}));throw new Error('Der Provider hat nur einen Warteschlangen-Job zurückgegeben. Für diesen Provider ist noch kein Job-Polling angebunden; es wurden keine fertigen Video-Bytes geliefert.');}
          if (closed || controller.signal.aborted) return;
          var file = await normalizeGeneratedVideo(result, controller.signal);
          if (closed || controller.signal.aborted) return;
          if (clips.length >= MAX_CLIPS) throw new Error('Das Projekt hat während der Generierung die maximale Clip-Anzahl erreicht.');
          var clip = {id:'clip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),name:file.name,start:0,end:0,duration:0,volume:1,muted:false};
          clip.sourceId = clip.id;
          messageText('KI-Video erhalten. Browser-Decodierung läuft; die Timeline wird erst nach gültigen Metadaten verändert.');
          await waitForAbortable(function(){return new Promise(function(resolve,reject){probeFile(file,clip,{onLoaded:function(loadedClip){
            if(closed||controller.signal.aborted){
              if(loadedClip.url){releaseObjectUrl(loadedClip.url);loadedClip.url=null;}
              loadedClip.file=null;loadedClip.missing=true;
              if(selectedId===loadedClip.id)selectedId=clips.length?clips[0].id:null;
              reject(new Error('Die lokale Video-Anfrage wurde vor dem Timeline-Import abgebrochen.'));
              return;
            }
            clips.push(loadedClip);selectedId=loadedClip.id;renderClips();persist();
            messageText('KI-Video erstellt und als Clip in die Timeline eingefügt: '+loadedClip.name);
            if(H.LiveProductionWorld)H.LiveProductionWorld.publish('video','completed',Object.assign({},task,{detail:'KI-Video erfolgreich decodiert und in die Timeline übernommen: '+loadedClip.name}));
            resolve();
          },onError:function(errorText){
            if(selectedId===clip.id)selectedId=clips.length?clips[0].id:null;
            if(!closed&&!controller.signal.aborted){persist();renderClips();messageText('KI-Video konnte nicht importiert werden: '+errorText);if(H.LiveProductionWorld)H.LiveProductionWorld.publish('video','failed',Object.assign({},task,{detail:'KI-Video konnte nicht decodiert oder importiert werden: '+errorText}));}
            reject(new Error(errorText));
          }});});},controller.signal);
        } catch (error) {
          if(!closed&&controller.signal.aborted&&controller.__haldoUserCancelled){messageText('Lokale Video-Anfrage abgebrochen. Ein spätes Provider-Ergebnis wird verworfen.');}
          else if (!closed && !controller.signal.aborted) {
            var reason = String(error && error.message || error || 'Unbekannter Providerfehler');
            messageText('KI-Generierung fehlgeschlagen: ' + reason);
            say('KI-Video fehlgeschlagen: ' + reason);
            if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','failed',Object.assign({},task,{detail:'KI-Video: ' + reason}));
          }
        } finally {
          if (aiGenerationController === controller) aiGenerationController = null;
          if(aiGenerationTask===task)aiGenerationTask=null;
          generatingVideo = false;
          if (!closed) {
            // Preserve a real success/error message written by the generation
            // workflow; only refresh the action's enabled/busy presentation.
            var activeButton = root.querySelector('#hdvs-ai-generate'),cancelButton=root.querySelector('#hdvs-ai-cancel');
            if(cancelButton)cancelButton.hidden=true;
            if (activeButton) {
              activeButton.disabled = !canGenerateAiVideo();
              activeButton.textContent = '✨ KI-Video generieren';
            }
          }
        }
      }
      function messageText(value) {
        var node = root.querySelector('#hdvs-ai-status');
        if (node && !closed) node.textContent = String(value || '');
      }
      function setProgress(value) {
        var percent = Math.round(clamp(Number(value) || 0, 0, 100));
        if (progress) progress.style.width = percent + '%';
        var bar = root.querySelector('#hdvs-progress');
        if (bar) bar.setAttribute('aria-valuenow', String(percent));
      }
      function waitForExportOperation(operation, signal) {
        return new Promise(function (resolve, reject) {
          var settled = false;
          function cleanup() {
            if (signal) signal.removeEventListener('abort', onAbort);
          }
          function finish(error, value) {
            if (settled) return;
            settled = true;
            cleanup();
            if (error) reject(error); else resolve(value);
          }
          function onAbort() { finish(new Error('Das Studiofenster wurde während des Exports geschlossen.')); }
          if (signal && signal.aborted) { onAbort(); return; }
          if (signal) signal.addEventListener('abort', onAbort, {once:true});
          Promise.resolve(operation).then(function (value) { finish(null, value); }, finish);
        });
      }
      function selectedIndex() { return clips.findIndex(function (c) { return c.id === selectedId; }); }
      function selectedClip() { var i = selectedIndex(); return i >= 0 ? clips[i] : null; }
      function canSplitSelectedClip() {
        var clip = selectedClip();
        if (closed || exporting || !clip || !clip.url || clip.missing || clips.length >= MAX_CLIPS) return false;
        if (video.dataset.sourceUrl !== clip.url || video.readyState < 1) return false;
        var at = Number(video.currentTime);
        return Number.isFinite(at) && at > Number(clip.start || 0) + 0.1 && at < Number(clip.end || 0) - 0.1;
      }
      function updateSplitButton() {
        var button = root.querySelector('#hdvs-split');
        if (!button) return;
        var clip = selectedClip();
        button.hidden = !(clip && clip.url && !clip.missing);
        button.disabled = !canSplitSelectedClip();
      }
      function applyClipAudioSettings(clip) {
        var target = clip || selectedClip();
        var volume = target ? cleanClipVolume(target.volume) : 1;
        var muted = !!(target && target.muted);
        if (audioGain && audioContext) {
          audioGain.gain.setTargetAtTime(muted ? 0 : volume, audioContext.currentTime, 0.02);
        } else {
          video.muted = muted;
          video.volume = muted ? 0 : clamp(volume, 0, 1);
        }
      }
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
      function renderClips() {
        if (!clips.length) {
          clipsNode.innerHTML = '<div class="hdvs-empty">Noch keine Clips. Über „Videos importieren“ kannst du MP4-, WebM- und andere Browser-kompatible Videodateien hinzufügen.</div>';
          updateSplitButton();
          return;
        }
        var out = '';
        clips.forEach(function (c, i) {
          var active = c.id === selectedId;
          var missing = !!c.missing || !c.url;
          var clipVolume = Math.round(cleanClipVolume(c.volume) * 100);
          var clipMuted = c.muted === true;
          out += '<div class="hdvs-clip' + (active ? ' selected' : '') + '" data-clip-id="' + esc(c.id) + '">' +
            '<div><div class="hdvs-clipname">' + (i + 1) + '. ' + esc(c.name) + '</div><div class="hdvs-muted">' + (missing ? '<span class="hdvs-missing">Quelldatei erneut importieren</span>' : (Number(c.duration || 0).toFixed(2) + ' s')) + '</div></div>' +
            '<div class="hdvs-trim"><label class="hdvs-muted">Start <input class="hdvs-in" data-trim="start" data-id="' + esc(c.id) + '" type="number" min="0" step="0.1" value="' + Number(c.start || 0).toFixed(1) + '"' + (missing ? ' disabled' : '') + '></label>' +
            '<label class="hdvs-muted">Ende <input class="hdvs-in" data-trim="end" data-id="' + esc(c.id) + '" type="number" min="0" step="0.1" value="' + Number(c.end || 0).toFixed(1) + '"' + (missing ? ' disabled' : '') + '></label>' +
            '<label class="hdvs-muted hdvs-clip-volume">Audio <output data-audio-volume-value>' + clipVolume + ' %</output><input class="hdvs-in" data-audio="volume" data-id="' + esc(c.id) + '" aria-label="Clip-Lautstärke ' + esc(c.name) + '" type="range" min="0" max="200" step="5" value="' + clipVolume + '"' + (missing ? ' disabled' : '') + '></label>' +
            '<label class="hdvs-muted hdvs-audio-toggle"><input data-audio="muted" data-id="' + esc(c.id) + '" aria-label="Clip ' + esc(c.name) + ' stummschalten" type="checkbox"' + (clipMuted ? ' checked' : '') + (missing ? ' disabled' : '') + '> Stumm</label></div>' +
            '<div class="hdvs-row" style="margin:0;justify-content:flex-end"><button class="hdvs-btn hdvs-mini" data-action="up" aria-label="Clip ' + esc(c.name) + ' nach oben verschieben" title="Nach oben verschieben" data-id="' + esc(c.id) + '"' + (i === 0 ? ' disabled' : '') + '>↑</button><button class="hdvs-btn hdvs-mini" data-action="down" aria-label="Clip ' + esc(c.name) + ' nach unten verschieben" title="Nach unten verschieben" data-id="' + esc(c.id) + '"' + (i === clips.length - 1 ? ' disabled' : '') + '>↓</button><button class="hdvs-btn hdvs-mini" data-action="remove" data-id="' + esc(c.id) + '">Entfernen</button></div></div>';
        });
        clipsNode.innerHTML = out;
        updateSplitButton();
      }
      function getClipById(id) { return clips.find(function (c) { return c.id === id; }); }
      function releaseObjectUrl(url) {
        if (!url) return false;
        var index = objectUrls.indexOf(url);
        if (index < 0) return false;
        while ((index = objectUrls.indexOf(url)) !== -1) objectUrls.splice(index, 1);
        try { URL.revokeObjectURL(url); return true; }
        catch (error) { say('Temporäre Videoquelle konnte nicht freigegeben werden: ' + (error.message || error)); return false; }
      }
      function releaseAllObjectUrls() {
        var pending = objectUrls.slice();
        objectUrls.length = 0;
        pending.filter(function (url, index, list) { return list.indexOf(url) === index; })
          .forEach(function (url) { try { URL.revokeObjectURL(url); } catch (error) { say('Temporäre Videoquelle konnte nicht freigegeben werden: ' + (error.message || error)); } });
      }
      function probeFile(file, existing, callbacks) {
        var url = URL.createObjectURL(file);
        objectUrls.push(url);
        var clip = existing || {id:'clip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), name:file.name, start:0, end:0, duration:0, volume:1, muted:false};
        clip.sourceId = String(clip.sourceId || clip.id || '').slice(0, 100);
        clip.name = file.name; clip.file = file; clip.url = url; clip.missing = false;
        clip.volume = cleanClipVolume(clip.volume);
        clip.muted = clip.muted === true;
        var probe = document.createElement('video');
        probe.preload = 'metadata';
        probe.muted = true;
        // Register listeners before assigning the object URL so fast local metadata
        // loads cannot race past the handler. Explicit load() makes the probe start
        // consistently across Chromium and browser engines.
        probe.onloadedmetadata = function () {
          probe.onloadedmetadata = null;
          probe.onerror = null;
          if (closed || !root.isConnected) {
            clip.url = null; clip.file = null; clip.missing = true;
            releaseObjectUrl(url);
            var abandonedIndex = clips.indexOf(clip);
            if (abandonedIndex >= 0) clips.splice(abandonedIndex, 1);
            if (callbacks && typeof callbacks.onError === 'function') callbacks.onError('Studio wurde geschlossen.');
            return;
          }
          var duration = Number.isFinite(probe.duration) ? probe.duration : 0;
          clip.duration = duration;
          clip.start = clamp(Number(clip.start) || 0, 0, Math.max(0, duration - 0.1));
          clip.end = clip.end > clip.start ? clamp(Number(clip.end), clip.start + 0.1, duration) : duration;
          probe.removeAttribute('src');
          probe.load();
          renderClips();
          if (!selectedId) selectedId = clip.id;
          say('Video importiert: ' + clip.name);
          if (H.LiveProductionWorld && !(callbacks && typeof callbacks.onLoaded === 'function')) H.LiveProductionWorld.publish('video','imported',{detail:clip.name});
          persist();
          renderClips();
          if (callbacks && typeof callbacks.onLoaded === 'function') callbacks.onLoaded(clip);
        };
        probe.onerror = function () {
          probe.onloadedmetadata = null;
          probe.onerror = null;
          if (closed || !root.isConnected) {
            clip.url = null; clip.file = null; clip.missing = true;
            releaseObjectUrl(url);
            var abandonedIndex = clips.indexOf(clip);
            if (abandonedIndex >= 0) clips.splice(abandonedIndex, 1);
            if (callbacks && typeof callbacks.onError === 'function') callbacks.onError('Studio wurde geschlossen.');
            return;
          }
          clip.missing = true;
          clip.url = null;
          releaseObjectUrl(url);
          probe.removeAttribute('src');
          probe.load();
          say('Die Datei „' + clip.name + '“ kann dieser Browser nicht decodieren.');
          if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','error',{detail:'Datei kann nicht decodiert werden: ' + clip.name});
          renderClips();
          if (callbacks && typeof callbacks.onError === 'function') callbacks.onError('Datei kann nicht decodiert werden: ' + clip.name);
        };
        probe.src = url;
        probe.load();
      }
      function importFiles(fileList) {
        var files = Array.prototype.slice.call(fileList || []);
        if (!files.length) return;
        files.forEach(function (file) {
          if (!file.type || file.type.indexOf('video/') !== 0) { say('Übersprungen: ' + file.name + ' ist keine erkannte Videodatei.'); return; }
          var match = clips.find(function (c) { return c.missing && c.name === file.name; });
          if (match) {
            var sourceId = String(match.sourceId || match.id);
            var linkedSegments = clips.filter(function (c) {
              return c.missing && c.name === file.name && String(c.sourceId || c.id) === sourceId;
            });
            linkedSegments.forEach(function (segment) { probeFile(file, segment); });
          } else {
            if (clips.length >= MAX_CLIPS) { say('Maximal ' + MAX_CLIPS + ' Clips pro Projekt.'); return; }
            var clip = {id:'clip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),name:file.name,start:0,end:0,duration:0,volume:1,muted:false};
            clip.sourceId = clip.id;
            clips.push(clip);
            if (!selectedId) selectedId = clip.id;
            probeFile(file, clip);
          }
        });
        renderClips();
      }
      function loadPreviewClip(index, signal) {
        var c = clips[index];
        if (!c || !c.url || c.missing) return Promise.reject(new Error('Quelldatei fehlt.'));
        return new Promise(function (resolve, reject) {
          var settled = false;
          function cleanup() {
            if (video.onloadedmetadata === ready) video.onloadedmetadata = null;
            if (video.onerror === failed) video.onerror = null;
            if (signal) signal.removeEventListener('abort', aborted);
          }
          function finish(error) {
            if (settled) return;
            settled = true;
            cleanup();
            if (error) reject(error); else resolve();
          }
          function ready() { applyClipAudioSettings(c); updateSplitButton(); finish(); }
          function failed() { finish(new Error('Video konnte nicht geladen werden: ' + c.name)); }
          function aborted() { finish(new Error('Studio wurde geschlossen.')); }
          if (signal && signal.aborted) { aborted(); return; }
          if (video.dataset.sourceUrl === c.url && video.readyState >= 1) { applyClipAudioSettings(c); updateSplitButton(); resolve(); return; }
          video.pause();
          video.onloadedmetadata = ready;
          video.onerror = failed;
          if (signal) signal.addEventListener('abort', aborted, {once:true});
          video.dataset.sourceUrl = c.url;
          video.src = c.url;
          video.load();
        });
      }
      function seekVideo(seconds, signal) {
        return new Promise(function (resolve, reject) {
          var settled = false, timer = 0;
          function cleanup() {
            video.removeEventListener('seeked', done);
            if (signal) signal.removeEventListener('abort', aborted);
            if (timer) window.clearTimeout(timer);
          }
          function finish(error) {
            if (settled) return;
            settled = true;
            cleanup();
            if (error) reject(error); else resolve();
          }
          function done() { finish(); }
          function aborted() { finish(new Error('Studio wurde geschlossen.')); }
          if (signal && signal.aborted) { aborted(); return; }
          var target = clamp(seconds, 0, Math.max(0, (video.duration || seconds) - 0.05));
          if (Math.abs(video.currentTime - target) < 0.04) { resolve(); return; }
          video.addEventListener('seeked', done);
          if (signal) signal.addEventListener('abort', aborted, {once:true});
          timer = window.setTimeout(done, 1500);
          try { video.currentTime = target; } catch (error) { finish(error); }
        });
      }
      async function playClip(index, asPlaylist) {
        if (index >= clips.length) { playlist = false; playingIndex = -1; say('Filmvorschau beendet.'); if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','stopped',{detail:'Die Filmvorschau wurde beendet.'}); return; }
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
                if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','stopped',{detail:'Clip-Vorschau beendet: ' + c.name});
              }
            }
          };
          await video.play();
          say((playlist ? 'Filmvorschau' : 'Clip-Vorschau') + ': ' + c.name);
          if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','preview',{detail:c.name});
        } catch (e) { playlist = false; say('Wiedergabe nicht möglich: ' + e.message); if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','error',{detail:e.message}); }
      }
      function stopPreview() {
        playlist = false; advancing = false; playingIndex = -1;
        video.pause(); video.ontimeupdate = null; video.onended = null;
        updateSplitButton();
        if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','stopped',{detail:'Die Videowiedergabe wurde gestoppt.'});
      }
      function splitSelectedClipAtPlayhead() {
        var clip = selectedClip(), index = selectedIndex(), at = Number(video.currentTime);
        if (!canSplitSelectedClip() || !clip || index < 0) {
          say('Zum Teilen muss der Abspielkopf innerhalb des ausgewählten Clips stehen.');
          updateSplitButton();
          return false;
        }
        if (clips.length >= MAX_CLIPS) {
          say('Maximal ' + MAX_CLIPS + ' Clips pro Projekt. Entferne zuerst einen Clip.');
          updateSplitButton();
          return false;
        }
        var second = {
          id:'clip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
          name:clip.name, start:at, end:clip.end, duration:clip.duration,
          volume:clip.volume, muted:clip.muted, sourceId:String(clip.sourceId || clip.id), url:clip.url, file:clip.file, missing:false
        };
        clip.end = at;
        clips.splice(index + 1, 0, second);
        stopPreview();
        selectedId = second.id;
        renderClips();
        persist();
        updateSplitButton();
        say('Clip geteilt: ' + clip.name + ' · zwei aufeinanderfolgende Abschnitte erstellt.');
        return true;
      }
      function ensureAudioGraph() {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (audioContext) return audioDestination;
        try {
          audioContext = new AC();
          mediaSource = audioContext.createMediaElementSource(video);
          audioGain = audioContext.createGain();
          audioDestination = audioContext.createMediaStreamDestination();
          mediaSource.connect(audioGain);
          audioGain.connect(audioContext.destination);
          audioGain.connect(audioDestination);
          // Once routed through Web Audio, the per-clip gain node is the single
          // volume authority; do not apply the same attenuation twice.
          video.muted = false;
          video.volume = 1;
          applyClipAudioSettings(selectedClip());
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
          setProgress(pct * 100);
        }
      }
      function waitForExportClip(c, signal) {
        return loadPreviewClip(clips.indexOf(c), signal).then(function () { return seekVideo(c.start, signal); });
      }
      async function renderExportClip(c, ctx, canvas, canvasTrack, signal) {
        await waitForExportOperation(waitForExportClip(c, signal), signal);
        applyClipAudioSettings(c);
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
            if (signal) signal.removeEventListener('abort', aborted);
            if (exportRaf) window.cancelAnimationFrame(exportRaf);
            exportRaf = 0;
            if (error) reject(error); else resolve();
          }
          function aborted() { finish(new Error('Studio wurde geschlossen.')); }
          if (signal && signal.aborted) { aborted(); return; }
          if (signal) signal.addEventListener('abort', aborted, {once:true});
          function tick() {
            if (closed || (signal && signal.aborted)) { finish(new Error('Studio wurde geschlossen.')); return; }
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
          waitForExportOperation(startPromise, signal).then(tick).catch(finish);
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
        updateAiControls();
        stopPreview();
        if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','rendering',{detail:valid.length + ' Clip(s) werden als WebM gerendert.'});
        var canvas = null, ctx = null, canvasStream = null, stream = null, canvasTrack = null;
        var reusableAudioTracks = [];
        var exportController = null, exportSignal = null;
        try {
          if (typeof AbortController !== 'function') throw new Error('Der Browser unterstützt keinen abbrechbaren Videoexport.');
          exportController = new AbortController();
          exportSignal = exportController.signal;
          exportAbortController = exportController;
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
          if (audioContext) { try { await waitForExportOperation(audioContext.resume(), exportSignal); } catch (e) { if (closed || exportSignal.aborted) throw e; } }
          if (closed || exportSignal.aborted) throw new Error('Studio wurde geschlossen.');
          var tracks = canvasStream.getVideoTracks().slice();
          if (audio && audio.stream) {
            // The AudioContext destination belongs to the editor and is reused
            // across exports. Give each recorder its own cloned track so export
            // cleanup cannot end the persistent source track.
            reusableAudioTracks = audio.stream.getAudioTracks();
            tracks = tracks.concat(reusableAudioTracks.map(function (track) {
              return typeof track.clone === 'function' ? track.clone() : track;
            }));
          }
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
            await renderExportClip(valid[i], ctx, canvas, canvasTrack, exportSignal);
          }
          // Keep the recorder alive briefly after the final requested frame and ask
          // for the pending media segment before stopping the muxer.
          // Keep the output track alive long enough to mux a real, timed frame
          // sequence even when headless playback reaches the end very quickly.
          await new Promise(function (resolve, reject) {
            var flushFrames = 0, timer = 0, settled = false;
            function cleanup() {
              if (timer) window.clearTimeout(timer);
              if (exportSignal) exportSignal.removeEventListener('abort', aborted);
            }
            function finish(error) {
              if (settled) return;
              settled = true; cleanup();
              if (error) reject(error); else resolve();
            }
            function aborted() { finish(new Error('Studio wurde geschlossen.')); }
            if (exportSignal.aborted) { aborted(); return; }
            exportSignal.addEventListener('abort', aborted, {once:true});
            function flushFrame() {
              if (closed || exportSignal.aborted) { aborted(); return; }
              if (canvasTrack && typeof canvasTrack.requestFrame === 'function') {
                try { canvasTrack.requestFrame(); } catch (e) {}
              }
              flushFrames++;
              if (flushFrames >= 6) { finish(); return; }
              timer = window.setTimeout(flushFrame, 100);
            }
            flushFrame();
          });
          if (recorder && typeof recorder.requestData === 'function') recorder.requestData();
          await waitForExportOperation(new Promise(function (resolve) { window.setTimeout(resolve, 250); }), exportSignal);
          if (closed || exportSignal.aborted) throw new Error('Studio wurde geschlossen.');
          recorder.stop();
          await waitForExportOperation(finished, exportSignal);
          // Closing the owning desktop window stops MediaRecorder and resolves
          // its onstop promise. That is a cleanup signal, not a successful export:
          // never offer a partial download after the user has closed the studio.
          if (closed) throw new Error('Das Studiofenster wurde während des Exports geschlossen.');
          var blob = new Blob(chunks, {type:mime || 'video/webm'});
          if (!blob.size) throw new Error('Der Browser hat keine Videodaten erstellt.');
          if (closed) throw new Error('Das Studiofenster wurde vor dem Download geschlossen.');
          download(safeName(root.querySelector('#hdvs-project-name').value, 'HalDo-Video') + '.webm', blob);
          say('Export abgeschlossen: ' + (blob.size / (1024 * 1024)).toFixed(1) + ' MB · WebM.');
          if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','exported',{detail:'WebM · ' + (blob.size / (1024 * 1024)).toFixed(1) + ' MB'});
        } catch (e) {
          if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch (ignore) {} }
          say('Videoexport fehlgeschlagen: ' + (e && e.message ? e.message : 'unbekannter Fehler'));
          if (H.LiveProductionWorld) H.LiveProductionWorld.publish('video','error',{detail:e && e.message ? e.message : 'Unbekannter Fehler'});
        } finally {
          window.cancelAnimationFrame(exportRaf);
          try { video.pause(); } catch (e) {}
          recorder = null;
          if (stream) stream.getTracks().forEach(function (t) {
            // Older engines without MediaStreamTrack.clone() may put the
            // persistent destination track directly into the recorder stream.
            if (reusableAudioTracks.indexOf(t) !== -1) return;
            try { t.stop(); } catch (e) {}
          });
          if (canvasStream) canvasStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
          exporting = false;
          button.disabled = false;
          updateAiControls();
          setProgress(0);
          if (exportAbortController === exportController) exportAbortController = null;
        }
      }
      function saveProject() {
        var data = {
          format:'haldo-video-project',
          version:1,
          projectName:root.querySelector('#hdvs-project-name').value,
          title:root.querySelector('#hdvs-title-text').value,
          titlePosition:root.querySelector('#hdvs-title-position').value,
          clips:clips.map(function (c) { return {name:c.name,sourceId:String(c.sourceId || c.id),start:c.start,end:c.end,duration:c.duration,volume:cleanClipVolume(c.volume),muted:c.muted===true}; })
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
            releaseAllObjectUrls();
            clips = [];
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
                sourceId:typeof c.sourceId === 'string' && c.sourceId ? c.sourceId.slice(0, 100) : 'legacy-source-' + clips.length,
                name:String(c.name).slice(0, 255),
                start:Math.max(0, Number(c.start) || 0),
                end:Math.max(0, Number(c.end) || 0),
                duration:Math.max(0, Number(c.duration) || 0),
                volume:cleanClipVolume(c.volume),
                muted:c.muted===true,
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
      root.querySelector('#hdvs-split').addEventListener('click', splitSelectedClipAtPlayhead);
      root.querySelector('#hdvs-export').addEventListener('click', exportVideo);
      var aiModeField = root.querySelector('#hdvs-ai-mode');
      var aiPromptField = root.querySelector('#hdvs-ai-prompt');
      var aiImageField = root.querySelector('#hdvs-ai-image');
      var aiAudioField = root.querySelector('#hdvs-ai-audio');
      var aiGenerateButton = root.querySelector('#hdvs-ai-generate');
      var aiCancelButton = root.querySelector('#hdvs-ai-cancel');
      function onVideoServicesChanged() { if(!aiGenerationController)publishVideoProviderAvailability(); updateAiControls(); }
      aiModeField.addEventListener('change',function(){updateAiFields();updateAiControls();});
      aiPromptField.addEventListener('input',updateAiControls);
      aiImageField.addEventListener('change',updateAiControls);
      aiAudioField.addEventListener('change',updateAiControls);
      aiGenerateButton.addEventListener('click',generateAiVideo);
      if(aiCancelButton)aiCancelButton.addEventListener('click',cancelAiVideo);
      window.addEventListener('haldo:services:changed',onVideoServicesChanged);
      updateAiFields();
      publishVideoProviderAvailability();
      updateAiControls();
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
            if (removed.url && !clips.some(function (clip) { return clip.url === removed.url; })) releaseObjectUrl(removed.url);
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
        // Inputs inside a clip row control that clip; they must not bubble into
        // row selection, which rebuilds the timeline and would detach the control
        // during a native checkbox/range interaction.
        if (e.target.closest('input, label, select, textarea')) return;
        if (row) {
          selectedId = row.dataset.clipId; renderClips();
          var index = selectedIndex();
          if (index >= 0 && clips[index].url) {
            loadPreviewClip(index).then(function () { return seekVideo(clips[index].start); }).catch(function (e) { say(e.message); });
            say('Ausgewählt: ' + clips[index].name);
          }
        }
      });
      clipsNode.addEventListener('input', function (e) {
        if (e.target.dataset.audio !== 'volume') return;
        var clip = getClipById(e.target.dataset.id);
        if (!clip) return;
        clip.volume = cleanClipVolume(Number(e.target.value) / 100);
        applyClipAudioSettings(clip);
        var output = e.target.parentNode.querySelector('[data-audio-volume-value]');
        if (output) output.value = Math.round(clip.volume * 100) + ' %';
      });
      clipsNode.addEventListener('change', function (e) {
        var audioField = e.target.dataset.audio;
        if (audioField) {
          var audioClip = getClipById(e.target.dataset.id);
          if (!audioClip) return;
          if (audioField === 'volume') audioClip.volume = cleanClipVolume(Number(e.target.value) / 100);
          else if (audioField === 'muted') audioClip.muted = !!e.target.checked;
          applyClipAudioSettings(audioClip);
          // Keep the active range/checkbox node mounted. Re-rendering the entire
          // clip list during its own change event drops focus and can interrupt
          // native checkbox activation in Chromium and assistive technologies.
          persist();
          say(audioClip.muted ? 'Clip stummgeschaltet: ' + audioClip.name : 'Clip-Audio aktualisiert: ' + audioClip.name + ' · ' + Math.round(cleanClipVolume(audioClip.volume) * 100) + ' %.');
          return;
        }
        var field = e.target.dataset.trim;
        if (!field) return;
        var c = getClipById(e.target.dataset.id);
        if (!c) return;
        var v = Math.max(0, Number(e.target.value) || 0);
        if (field === 'start') c.start = clamp(v, 0, Math.max(0, c.end - 0.1));
        else c.end = clamp(v, c.start + 0.1, c.duration);
        renderClips(); persist(); say('Schnittmarke aktualisiert: ' + c.name);
      });
      video.addEventListener('timeupdate', updateSplitButton);
      video.addEventListener('seeked', updateSplitButton);
      video.addEventListener('loadedmetadata', updateSplitButton);
      video.addEventListener('ended', function () {
        updateSplitButton();
        if (playlist && !advancing) { advancing = true; var next = playingIndex + 1; window.setTimeout(function () { advancing = false; playClip(next, true); }, 80); }
      });
      updateOverlay();
      renderClips();
      /* Release playback, recorder, media tracks and Blob URLs when this desktop window closes. */
      if (typeof MutationObserver === 'function' && win) {
        observer = new MutationObserver(function () {
          if (!win.isConnected && !closed) {
            closed = true;
            var pendingVideoGeneration = aiGenerationController;
            var interruptedVideoTask = aiGenerationTask;
            var shouldPublishVideoInterrupted = !!(pendingVideoGeneration && !pendingVideoGeneration.signal.aborted && !pendingVideoGeneration.__haldoUserCancelled);
            if (pendingVideoGeneration) {
              try { pendingVideoGeneration.abort(); } catch (e) {}
              aiGenerationController = null;
            }
            window.removeEventListener('haldo:services:changed', onVideoServicesChanged);
            if (exportAbortController) { try { exportAbortController.abort(); } catch (e) {} }
            // stopPreview publishes "stopped"; run it before the terminal provider state
            // so closing the window cannot overwrite "interrupted" with a playback status.
            stopPreview();
            if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch (e) {} }
            if (exportRaf) window.cancelAnimationFrame(exportRaf);
            if (audioContext) { try { audioContext.close(); } catch (e) {} }
            releaseAllObjectUrls();
            if (shouldPublishVideoInterrupted && H.LiveProductionWorld) {
              H.LiveProductionWorld.publish('video','interrupted',Object.assign({},interruptedVideoTask||{},{detail:'Die lokale Video-Anfrage wurde beim Schließen des Studios unterbrochen; ein bereits gestarteter Providerjob kann serverseitig weiterlaufen.'}));
            }
            if (observer) observer.disconnect();
          }
        });
        observer.observe(document.body, {childList:true, subtree:true});
      }
      // Publish readiness only after provider checks, controls and cleanup hooks are bound.
      root.setAttribute('data-hdvs-ready','true');
    }, 90);
  }

  H.VideoStudio = {__nativePro:true, open:open};
  H['video-studio'] = H.VideoStudio;
  console.info('HalDo Video Studio Pro: native module registered.');
})();
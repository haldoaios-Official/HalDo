/* HalDo Creative Image Studio — browser-side workspace.
 * No provider secrets are stored here. AI generation requires a same-origin
 * backend endpoint configured by the host application.
 */
(function (window, document) {
  'use strict';
  var H = window.HalDo;
  if (!H || H.CreativeImageStudio) return;

  var ENDPOINT = '/api/creative-images/generate';
  var records = [];
  var activeWorld = 'music';
  var objectUrls = [];
  var root = null;
  var worlds = [
    { id:'music', title:'Music Studio', prompt:'Professional music production studio, musicians performing, mixing console, cinematic editorial photography' },
    { id:'video', title:'Video Studio', prompt:'Professional film production stage, director, camera crew, cinema camera, cinematic editorial photography' },
    { id:'human', title:'Living Humans', prompt:'Authentic human creative team, natural expressions, realistic skin, documentary photography' },
    { id:'android', title:'Android Lab', prompt:'Premium humanoid android creative assistant, refined industrial design, studio environment' },
    { id:'cyborg', title:'Cyborg World', prompt:'Human and cyborg creative collaborators, sophisticated cybernetic details, cinematic studio lighting' },
    { id:'hologram', title:'Hologram Stage', prompt:'Elegant holographic creative performer on futuristic stage, volumetric light, premium visual design' }
  ];

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function world(id) {
    return worlds.find(function (item) { return item.id === id; }) || worlds[0];
  }
  function message(text, isError) {
    var node = root && root.querySelector('[data-cis-message]');
    if (node) {
      node.textContent = text;
      node.setAttribute('role', isError ? 'alert' : 'status');
    }
  }
  function releaseUrls() {
    objectUrls.forEach(function (url) { try { URL.revokeObjectURL(url); } catch (e) {} });
    objectUrls = [];
  }
  function renderGallery() {
    var gallery = root && root.querySelector('[data-cis-gallery]');
    if (!gallery) return;
    if (!records.length) {
      gallery.innerHTML = '<div class="cis-empty">Noch keine Bilder. Importiere eigene Motive oder erstelle einen Prompt für den verbundenen KI-Dienst.</div>';
      return;
    }
    gallery.innerHTML = records.map(function (item, index) {
      return '<article class="cis-card"><img src="' + escapeHtml(item.url) + '" alt="' + escapeHtml(item.name) + '" loading="lazy"><div class="cis-card-meta"><strong>' + escapeHtml(item.name) + '</strong><small>' + escapeHtml(item.source) + '</small><button type="button" data-remove="' + index + '">Entfernen</button></div></article>';
    }).join('');
    gallery.querySelectorAll('[data-remove]').forEach(function (button) {
      button.addEventListener('click', function () {
        var index = Number(button.dataset.remove);
        var item = records[index];
        if (item && item.ownedUrl) URL.revokeObjectURL(item.url);
        records.splice(index, 1);
        renderGallery();
      });
    });
  }
  function addFiles(fileList) {
    Array.prototype.forEach.call(fileList || [], function (file) {
      if (!file || !/^image\/(png|jpeg|webp|gif|avif)$/i.test(file.type)) return;
      if (file.size > 15 * 1024 * 1024) {
        message('Übersprungen: ' + file.name + ' ist größer als 15 MB.', true);
        return;
      }
      var url = URL.createObjectURL(file);
      objectUrls.push(url);
      records.unshift({ name:file.name, url:url, source:'Eigener Import', ownedUrl:true });
    });
    renderGallery();
    message('Bildimport abgeschlossen. ' + records.length + ' Bild(er) in der Galerie.');
  }
  function selectWorld(id) {
    activeWorld = id;
    var selected = world(id);
    root.querySelectorAll('[data-world]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.world === id));
    });
    var prompt = root.querySelector('[data-cis-prompt]');
    if (prompt && !prompt.dataset.edited) prompt.value = selected.prompt;
    root.querySelector('[data-cis-world-title]').textContent = selected.title;
  }
  async function generate() {
    var prompt = root.querySelector('[data-cis-prompt]').value.trim();
    var button = root.querySelector('[data-cis-generate]');
    if (!prompt) { message('Bitte zuerst eine Bildbeschreibung eingeben.', true); return; }
    button.disabled = true;
    message('Verbindung zum sicheren HalDo-Bilddienst wird geprüft …');
    try {
      var response = await fetch(ENDPOINT, {
        method:'POST',
        credentials:'same-origin',
        headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify({ prompt:prompt, world:activeWorld, output:'image' })
      });
      if (!response.ok) throw new Error(response.status === 404 ? 'Der Bilddienst ist noch nicht auf dem Server eingerichtet.' : 'Bilddienst antwortet mit HTTP ' + response.status + '.');
      var data = await response.json();
      if (!data || typeof data.imageUrl !== 'string' || !/^https:\/\//i.test(data.imageUrl)) {
        throw new Error('Der Server hat keine gültige HTTPS-Bildadresse geliefert.');
      }
      records.unshift({ name:world(activeWorld).title + ' – KI-Bild', url:data.imageUrl, source:'HalDo KI-Bilddienst', ownedUrl:false });
      renderGallery();
      message('Bild vom verbundenen Dienst empfangen.');
    } catch (error) {
      message(error.message || 'KI-Bildgenerierung fehlgeschlagen.', true);
    } finally {
      button.disabled = false;
    }
  }
  function open() {
    if (!H.Win || typeof H.Win.open !== 'function') {
      if (H.Toast && H.Toast.show) H.Toast.show('Fensterverwaltung ist nicht verfügbar.', 3000, 'warning');
      return;
    }
    var id = 'haldo-creative-image-' + Date.now();
    H.Win.open('🎨 HalDo Creative Image Studio', '<div id="' + id + '"></div>', { w: 1080, h: 850 });
    window.setTimeout(function () { mount(id); }, 80);
  }
  function mount(id) {
    root = document.getElementById(id);
    if (!root) return;
    root.innerHTML = '<style>' +
      '#' + id + '{height:100%;overflow:auto;padding:16px;box-sizing:border-box;color:var(--text,#eaf4ff);background:radial-gradient(ellipse at 10% 0%,rgba(0,190,220,.13),transparent 40%),#081525;font:13px/1.5 system-ui,sans-serif}' +
      '#' + id + ' *{box-sizing:border-box}#' + id + ' .cis-hero{padding:20px;border:1px solid rgba(75,210,235,.3);border-radius:17px;background:linear-gradient(120deg,rgba(0,150,190,.2),rgba(83,58,150,.22))}' +
      '#' + id + ' h2{font-size:25px;margin:0;font-weight:900}#' + id + ' .cis-muted{opacity:.7;font-size:11px}' +
      '#' + id + ' .cis-worlds{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px;margin:13px 0}' +
      '#' + id + ' button,#' + id + ' textarea{font:inherit}#' + id + ' button{color:inherit;background:#18334d;border:1px solid rgba(130,190,220,.28);padding:9px 11px;border-radius:10px;cursor:pointer}' +
      '#' + id + ' button[aria-pressed=true],#' + id + ' .cis-primary{border-color:#4bd6e8;background:rgba(0,180,210,.22)}#' + id + ' button:disabled{opacity:.5;cursor:wait}' +
      '#' + id + ' .cis-panel{padding:14px;margin:12px 0;border:1px solid rgba(120,180,220,.2);border-radius:14px;background:rgba(9,28,48,.75)}' +
      '#' + id + ' .cis-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#' + id + ' textarea{width:100%;min-height:100px;margin:8px 0;padding:12px;color:inherit;background:#0a1c30;border:1px solid rgba(130,190,220,.3);border-radius:10px;resize:vertical}' +
      '#' + id + ' .cis-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}#' + id + ' .cis-card{overflow:hidden;border:1px solid rgba(120,180,220,.2);border-radius:12px;background:#102840}' +
      '#' + id + ' .cis-card img{width:100%;height:145px;object-fit:cover;display:block}#' + id + ' .cis-card-meta{padding:8px;display:grid;gap:4px}#' + id + ' .cis-card-meta small{opacity:.65}#' + id + ' .cis-empty{padding:24px;text-align:center;opacity:.65;border:1px dashed rgba(130,190,220,.3);border-radius:12px}' +
      '#' + id + ' [data-cis-message]{margin-top:8px;color:#8ce4d0;min-height:20px}#' + id + ' .cis-warning{color:#f3ce77}#' + id + ' input[type=file]{max-width:100%}' +
      '@media(max-width:520px){#' + id + ' h2{font-size:20px}#' + id + ' .cis-worlds{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
      '</style>' +
      '<header class="cis-hero"><h2>HALDO CREATIVE IMAGE STUDIO</h2><div class="cis-muted">Bildwelten · Import · Galerie · sichere KI-Anbindung</div></header>' +
      '<section class="cis-panel"><strong>Wähle deine Bildwelt</strong><div class="cis-worlds">' + worlds.map(function (item) {
        return '<button type="button" data-world="' + item.id + '" aria-pressed="' + (item.id === activeWorld) + '">' + item.title + '</button>';
      }).join('') + '</div><div class="cis-muted">Aktive Bildwelt: <strong data-cis-world-title>' + world(activeWorld).title + '</strong></div></section>' +
      '<section class="cis-panel"><strong>Bildbeschreibung</strong><textarea data-cis-prompt aria-label="Bildbeschreibung">' + escapeHtml(world(activeWorld).prompt) + '</textarea><div class="cis-row"><button type="button" data-cis-generate class="cis-primary">✧ KI-Bild erstellen</button><span class="cis-muted">Der Server-Endpunkt ist standardmäßig noch nicht konfiguriert.</span></div><div class="cis-warning" data-cis-message role="status">KI-Status: nicht verbunden, bis ein Backend erfolgreich antwortet.</div></section>' +
      '<section class="cis-panel"><div class="cis-row"><strong>Eigene Bilder importieren</strong><input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" multiple data-cis-files></div><div class="cis-muted">Unterstützt PNG, JPG, WebP, GIF und AVIF bis 15 MB pro Datei. Bilder bleiben zunächst lokal im Browser.</div></section>' +
      '<section class="cis-panel"><div class="cis-row"><strong>Meine Galerie</strong><span class="cis-muted">Temporäre Sitzungsgalerie</span></div><div class="cis-gallery" data-cis-gallery></div></section>' +
      '<div class="cis-muted">Datenschutz: Keine API-Schlüssel im Browser. Für KI-Generierung muss ein serverseitiger Anbieteradapter mit Authentifizierung, Größenlimits, Moderation und Nutzungsprotokoll eingerichtet werden.</div>';

    root.querySelectorAll('[data-world]').forEach(function (button) {
      button.addEventListener('click', function () { selectWorld(button.dataset.world); });
    });
    root.querySelector('[data-cis-prompt]').addEventListener('input', function (event) { event.target.dataset.edited = 'true'; });
    root.querySelector('[data-cis-files]').addEventListener('change', function (event) { addFiles(event.target.files); event.target.value = ''; });
    root.querySelector('[data-cis-generate]').addEventListener('click', generate);
    renderGallery();
    selectWorld(activeWorld);
  }

  H.CreativeImageStudio = { open:open, getWorlds:function () { return worlds.map(function (item) { return {id:item.id,title:item.title}; }); } };
  // Stable app-ID alias lets the AppStore detect this real open() module.
  H['creative-image-studio'] = H.CreativeImageStudio;
  if (H.Registry && Array.isArray(H.Registry.featured) && !H.Registry.featured.some(function (item) { return item.id === 'creative-image-studio'; })) {
    H.Registry.featured.push({ id:'creative-image-studio', n:'Creative Image Studio', i:'🎨', category:'P' });
  }
  var previousLaunch = H.Launch;
  if (typeof previousLaunch === 'function') {
    H.Launch = function (app) {
      if (app && app.id === 'creative-image-studio') return H.CreativeImageStudio.open();
      return previousLaunch.call(H, app);
    };
  }
  console.info('HalDo Creative Image Studio registered; AI provider status remains disconnected until backend is configured.');
})(window, document);

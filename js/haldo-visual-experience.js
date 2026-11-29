/* HalDo Visual Experience — version 1.0.0
 * Uses only repository-tracked artwork. Keeps the original logo.png intact.
 * A visual preview is never represented as a live/animated avatar.
 */
(function (window, document) {
  'use strict';
  if (window.HalDoVisualExperienceLoaded) return;
  window.HalDoVisualExperienceLoaded = true;

  var H = window.HalDo;
  if (!H) {
    console.error('[HalDo Visual Experience] HalDo core is unavailable.');
    return;
  }

  var assets = [
    { id: 'brand', name: 'HalDo Originalporträt', path: 'logo.png',
      icon: '👑', role: 'Dein originales Markenbild',
      description: 'Das persönliche HalDo-Markenporträt bleibt unverändert und ist das zentrale Wiedererkennungszeichen.' },
    { id: 'cyborg', name: 'HalDo Cyborg', path: 'cyborg.png',
      icon: '🦾', role: 'Cyborg-Konzept',
      description: 'Das Cyborg-Motiv dient als visuelle Vorschau. Eine echte interaktive Cyborg-Figur benötigt zusätzlich ein separates 3D-Modell und Animationen.' },
    { id: 'cosmos', name: 'HalDo Kosmos', path: 'earth.png',
      icon: '🌍', role: 'Erde und Weltraum',
      description: 'Das Erdmotiv ergänzt die kosmische Oberfläche. Interaktive Globusfunktionen werden davon getrennt entwickelt.' }
  ];

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function enhanceBrandMarks() {
    var portrait = document.querySelector('#logo-btn');
    if (portrait && !portrait.querySelector('img')) {
      portrait.textContent = '';
      var img = document.createElement('img');
      img.src = 'logo.png';
      img.alt = 'HalDo – originales Markenporträt';
      img.decoding = 'async';
      img.loading = 'eager';
      img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:50% 24%;display:block';
      portrait.appendChild(img);
      portrait.setAttribute('aria-label', 'HalDo-Menü');
      portrait.setAttribute('role', 'button');
      portrait.setAttribute('tabindex', '0');
    }
    var loader = document.querySelector('#loader-logo');
    if (loader && !loader.querySelector('img')) {
      loader.textContent = '';
      var mark = document.createElement('img');
      mark.src = 'logo.png';
      mark.alt = 'HalDo';
      mark.decoding = 'async';
      mark.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:50% 24%;display:block;border:2px solid rgba(255,215,120,.9);box-shadow:0 0 34px rgba(255,195,90,.7)';
      loader.appendChild(mark);
    }
  }

  function open() {
    if (!H.Win || typeof H.Win.open !== 'function') {
      if (H.Toast) H.Toast.show('HalDo Fensterverwaltung ist noch nicht bereit.', 3000, 'error');
      return;
    }
    var mountId = 'haldo-visual-experience-' + Math.random().toString(36).slice(2, 9);
    var html = '<section class="hdv1" id="' + mountId + '">' +
      '<style>' +
      '.hdv1{color:#eef6ff;font:14px/1.5 system-ui,sans-serif}.hdv1 *{box-sizing:border-box}' +
      '.hdv1 .hero{position:relative;overflow:hidden;border:1px solid rgba(255,211,125,.36);border-radius:18px;padding:18px;background:radial-gradient(circle at 50% 0,rgba(255,195,95,.2),transparent 58%),linear-gradient(135deg,#07172a,#100b27 75%)}' +
      '.hdv1 .hero h2{color:#ffe0a0;font-size:19px;margin-bottom:4px}.hdv1 .hero p,.hdv1 .muted{opacity:.76;font-size:12px}' +
      '.hdv1 .stage{margin:14px auto 10px;max-width:560px;height:250px;display:grid;place-items:center;border-radius:16px;background:radial-gradient(ellipse,rgba(255,211,125,.14),rgba(0,0,0,.4));border:1px solid rgba(255,255,255,.1);overflow:hidden}' +
      '.hdv1 .stage img{max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 18px rgba(255,205,120,.22))}' +
      '.hdv1 .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px;margin:12px 0}' +
      '.hdv1 button{border:1px solid rgba(110,190,255,.32);background:rgba(30,100,150,.16);color:inherit;border-radius:11px;padding:11px;cursor:pointer;text-align:left;min-height:44px}' +
      '.hdv1 button[aria-pressed=true]{border-color:#ffd47d;background:rgba(255,195,95,.15);box-shadow:0 0 16px rgba(255,195,95,.13)}' +
      '.hdv1 .info{padding:13px;border:1px solid rgba(255,255,255,.12);border-radius:13px;background:rgba(255,255,255,.045)}' +
      '.hdv1 .pill{display:inline-block;padding:4px 8px;border-radius:20px;background:rgba(255,211,125,.12);color:#ffe0a0;font-size:11px;margin-bottom:7px}' +
      '@media(max-width:520px){.hdv1 .stage{height:210px}.hdv1 .choices{grid-template-columns:1fr}}' +
      '@media(prefers-reduced-motion:reduce){.hdv1 *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}' +
      '</style>' +
      '<div class="hero"><h2>✨ HalDo Visual Experience</h2><p>Markenwelt · Cyborg-Konzept · Kosmos</p>' +
      '<div class="stage"><img data-visual-image src="logo.png" alt="HalDo – originales Markenporträt"></div></div>' +
      '<div class="choices" role="group" aria-label="HalDo-Bildwelten">' +
      assets.map(function (asset) { return '<button type="button" data-visual-choice="' + esc(asset.id) + '" aria-pressed="' + (asset.id === 'brand' ? 'true' : 'false') + '">' + esc(asset.icon) + ' ' + esc(asset.name) + '</button>'; }).join('') +
      '</div><div class="info" aria-live="polite"><span class="pill" data-visual-role>Dein originales Markenbild</span><h3 data-visual-title>HalDo Originalporträt</h3><p class="muted" data-visual-description>Das persönliche HalDo-Markenporträt bleibt unverändert und ist das zentrale Wiedererkennungszeichen.</p></div>' +
      '<p class="muted" style="margin-top:12px">Hinweis: Diese Ansicht zeigt die im Repository vorhandenen Originaldateien. Frühere Chat-Bilder, die nicht als Dateien im Repository liegen, sind hier noch nicht enthalten.</p>' +
      '</section>';

    H.Win.open('✨ HalDo Visual Experience', html, { w: 720, h: 700 });
    window.setTimeout(function () {
      var root = document.getElementById(mountId);
      if (!root || root.dataset.ready === '1') return;
      root.dataset.ready = '1';
      var image = root.querySelector('[data-visual-image]');
      var title = root.querySelector('[data-visual-title]');
      var role = root.querySelector('[data-visual-role]');
      var description = root.querySelector('[data-visual-description]');
      root.addEventListener('click', function (event) {
        var button = event.target.closest('[data-visual-choice]');
        if (!button) return;
        var asset = assets.find(function (item) { return item.id === button.dataset.visualChoice; });
        if (!asset) return;
        image.src = asset.path;
        image.alt = asset.name;
        title.textContent = asset.name;
        role.textContent = asset.role;
        description.textContent = asset.description;
        root.querySelectorAll('[data-visual-choice]').forEach(function (item) {
          item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
        });
      });
    }, 60);
  }

  var app = { open: open };
  H['visual-experience'] = app;
  if (H.Registry && Array.isArray(H.Registry.featured) &&
      !H.Registry.featured.some(function (item) { return item.id === 'visual-experience'; })) {
    H.Registry.featured.push({ id: 'visual-experience', n: 'HalDo Visual Experience', i: '🌌' });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceBrandMarks, { once: true });
  } else {
    enhanceBrandMarks();
  }
  console.info('[HalDo Visual Experience] Bildwelt und Originalporträt eingebunden.');
})(window, document);

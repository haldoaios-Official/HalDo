/* HalDo 3D Anatomy Integration — version 1.1.0
 * Opens the local anatomy profile viewer inside the HalDo window manager.
 * Anatomy models stay separate from avatar, robot and cyborg assets.
 */
(function (window) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || typeof H.Win.open !== 'function') {
    console.error('[HalDo Anatomy 3D] HalDo window manager is unavailable.');
    return;
  }
  if (H.Anatomy3D && H.Anatomy3D.version === '1.1.0') return;

  var app = {
    version: '1.1.0',
    open: function (entry) {
      var enterAnatomy = function () {
        var frameId = 'haldo-anatomy3d-' + Date.now().toString(36);
        var html = '<section id="' + frameId + '" style="display:flex;width:100%;height:min(78vh,820px);min-height:420px;overflow:hidden;border-radius:12px;background:#0a0e17">' +
          '<iframe src="./anatomie.html" title="HalDo 3D Anatomie Pro Max" loading="eager" allow="fullscreen" style="display:block;flex:1 1 auto;width:100%;height:100%;min-height:420px;border:0;background:#0a0e17"></iframe>' +
          '</section>';
        var windowId = H.Win.open('🦴 HalDo 3D Anatomie Pro Max', html, { w: 1120, h: 820 });
        var appWindow = typeof windowId === 'string' ? document.getElementById(windowId) : null;
        var body = appWindow && appWindow.querySelector('.win-body-pro, .win-body');
        if (body) {
          body.style.display = 'flex';
          body.style.flex = '1 1 auto';
          body.style.minHeight = '0';
          body.style.padding = '0';
          body.style.overflow = 'hidden';
        }
        return windowId;
      };
      var appEntry = entry || { id: 'anatomy', n: 'HalDo 3D Anatomie Pro Max', i: '🦴' };
      if (H.WelcomeExperience && typeof H.WelcomeExperience.openApp === 'function') {
        return H.WelcomeExperience.openApp(appEntry, enterAnatomy);
      }
      return enterAnatomy();
    }
  };

  H.Anatomy3D = app;
  var previousLaunch = H.Launch;
  if (typeof previousLaunch === 'function') {
    H.Launch = function (entry) {
      if (entry && entry.id === 'anatomy') return H.Anatomy3D.open(entry);
      return previousLaunch.apply(this, arguments);
    };
  }
  console.info('[HalDo Anatomy 3D] Lokaler Profil-Viewer mit HalDo-Begrüßung registriert.');
})(window);

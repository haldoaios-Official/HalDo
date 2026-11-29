/* HalDo 3D Anatomy Integration — version 1.0.0
 * Opens the existing standalone anatomy viewer inside the HalDo window manager.
 * The anatomy model remains separate from all avatar/cyborg assets.
 */
(function (window) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || typeof H.Win.open !== 'function') {
    console.error('[HalDo Anatomy 3D] HalDo window manager is unavailable.');
    return;
  }
  if (H.Anatomy3D && H.Anatomy3D.version === '1.0.0') return;

  var app = {
    version: '1.0.0',
    open: function () {
      var rootId = 'haldo-anatomy3d-' + Date.now().toString(36);
      var html = '<section id="' + rootId + '" style="width:100%;height:min(74vh,760px);min-height:420px;overflow:hidden;border-radius:12px;background:#0a0e17">' +
        '<iframe src="anatomie.html" title="HalDo 3D Anatomie Pro Max" loading="eager" allow="fullscreen" style="display:block;width:100%;height:100%;min-height:420px;border:0;background:#0a0e17"></iframe>' +
        '</section>';
      H.Win.open('🦴 HalDo 3D Anatomie Pro Max', html, { w: 1120, h: 820 });
    }
  };

  H.Anatomy3D = app;
  var previousLaunch = H.Launch;
  if (typeof previousLaunch === 'function') {
    H.Launch = function (entry) {
      if (entry && entry.id === 'anatomy') return H.Anatomy3D.open();
      return previousLaunch.apply(this, arguments);
    };
  }
  console.info('[HalDo Anatomy 3D] Direkter Startweg registriert.');
})(window);

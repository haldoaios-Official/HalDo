/* HalDo Side Workspace — shared left/right rails and deterministic app-window bounds.
   One shell layout for every main-shell app; app contents remain untouched. */
(function (window, document) {
  'use strict';
  if (window.HalDoSideWorkspaceLoaded) return;
  window.HalDoSideWorkspaceLoaded = true;

  var STYLE_ID = 'haldo-side-workspace-v1-styles';
  var SCRIM_ID = 'haldo-side-workspace-scrim';
  var H = window.HalDo = window.HalDo || {};

  var css = [
    ':root{--haldo-left-rail:232px;--haldo-right-rail:76px;--haldo-rail-border:rgba(95,197,255,.24)}',
    'html,body{overflow:hidden}',
    '#topbar{top:0!important;right:0!important;left:auto!important;bottom:auto!important;width:var(--haldo-right-rail)!important;height:auto!important;min-height:188px!important;max-height:calc(100dvh - 240px)!important;overflow-y:auto!important;overscroll-behavior:contain;scrollbar-width:thin;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;gap:12px!important;padding:calc(12px + var(--safe-t,0px)) 8px 14px!important;background:linear-gradient(180deg,rgba(5,15,34,.97),rgba(9,18,40,.88))!important;border:0!important;border-left:1px solid var(--haldo-rail-border)!important;border-bottom:1px solid var(--haldo-rail-border)!important;border-radius:0 0 0 18px;backdrop-filter:blur(24px) saturate(1.3);-webkit-backdrop-filter:blur(24px) saturate(1.3);box-shadow:-12px 0 34px rgba(0,0,0,.2);z-index:320!important}',
    '#logo-btn{width:48px!important;height:48px!important;min-width:48px!important;flex:0 0 48px!important;display:grid!important;place-items:center!important;border-radius:15px!important;font-size:27px!important;cursor:pointer;touch-action:manipulation}',
    '#topbar-title{writing-mode:vertical-rl;text-orientation:mixed;font-size:10px!important;letter-spacing:.18em!important;line-height:1.2;opacity:.72;text-shadow:0 0 14px var(--accent)}',
    '#topbar-actions{display:flex!important;flex-direction:column!important;align-items:center!important;gap:9px!important}',
    '#topbar-actions .top-icon{width:44px!important;height:44px!important;min-width:44px!important;border-radius:13px!important;font-size:19px!important;display:grid;place-items:center}',
    '#sidebar{top:0!important;left:0!important;bottom:0!important;width:var(--haldo-left-rail)!important;height:100vh;height:100dvh;max-height:100dvh;padding:calc(12px + var(--safe-t,0px)) 10px calc(12px + var(--safe-b,0px))!important;gap:7px!important;background:linear-gradient(180deg,rgba(4,13,31,.96),rgba(5,15,34,.9))!important;border:0!important;border-right:1px solid var(--haldo-rail-border)!important;border-radius:0 18px 18px 0;box-shadow:12px 0 34px rgba(0,0,0,.18);z-index:320!important;transition:width .22s ease,transform .22s ease!important}',
    '#sidebar .side-item{min-height:44px;border-radius:12px!important}',
    '#sidebar .side-item:focus-visible,#logo-btn:focus-visible,#topbar-actions .top-icon:focus-visible,#bottombar .bottom-btn:focus-visible{outline:2px solid var(--gold,#ffd700)!important;outline-offset:3px!important}',
    '#sidebar .hdx-pinned-launch{min-height:52px!important}',
    '#winLayer{position:fixed!important;inset:0 var(--haldo-right-rail) 0 var(--haldo-left-rail)!important;overflow:hidden!important;z-index:100!important;pointer-events:none}',
    '#winLayer>.window,#winLayer>.win-pro{max-width:calc(100% - 16px);max-height:calc(100% - 16px)}',
    '#winLayer>.window[data-maxed="1"],#winLayer>.win-pro.maximized{left:0!important;top:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;border-radius:0!important}',
    '#bottombar{top:auto!important;right:0!important;left:auto!important;bottom:0!important;width:var(--haldo-right-rail)!important;height:auto!important;min-height:220px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-end!important;gap:10px!important;padding:14px 8px calc(14px + var(--safe-b,0px))!important;background:linear-gradient(0deg,rgba(5,15,34,.98),rgba(9,18,40,.9))!important;border:0!important;border-left:1px solid var(--haldo-rail-border)!important;border-top:1px solid var(--haldo-rail-border)!important;border-radius:18px 0 0 0;backdrop-filter:blur(24px) saturate(1.3);-webkit-backdrop-filter:blur(24px) saturate(1.3);z-index:320!important}',
    '#bottombar .bottom-btn{width:54px!important;min-width:54px!important;max-width:54px!important;height:58px!important;min-height:58px!important;flex:0 0 58px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;padding:5px 3px!important;border-radius:14px!important;font-size:10px!important;line-height:1.15!important;white-space:normal!important;text-align:center}',
    '#toasts{left:calc(var(--haldo-left-rail) + (100vw - var(--haldo-left-rail) - var(--haldo-right-rail))/2)!important;bottom:12px!important;transform:translateX(-50%)!important}',
    '#minDock{left:calc(var(--haldo-left-rail) + (100vw - var(--haldo-left-rail) - var(--haldo-right-rail))/2)!important;bottom:12px!important;max-width:calc(100vw - var(--haldo-left-rail) - var(--haldo-right-rail) - 24px)!important}',
    '#haldo-side-workspace-scrim{display:none;position:fixed;inset:0;z-index:910;background:rgba(0,4,15,.58);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);border:0;padding:0}',
    'body.haldo-side-drawer-open #haldo-side-workspace-scrim{display:block}',
    '#sidebar.haldo-rail-expanded,#sidebar.haldo-mobile-open{width:min(248px,calc(100vw - var(--haldo-right-rail) - 12px))!important;transform:translateX(0)!important;z-index:920!important;box-shadow:18px 0 48px rgba(0,0,0,.48)}',
    '@media(max-width:960px){:root{--haldo-left-rail:64px;--haldo-right-rail:64px}#sidebar{width:64px!important;padding-left:7px!important;padding-right:7px!important;align-items:stretch}#sidebar .side-item{justify-content:center!important;padding:8px 5px!important;gap:0!important}#sidebar .side-item>span:not(.icon),#sidebar .hdx-pinned-heading,#sidebar .hdx-pinned-copy{display:none!important}#sidebar .side-item .icon{width:auto!important;font-size:22px!important}#sidebar.haldo-rail-expanded .side-item{justify-content:flex-start!important;padding:9px 10px!important;gap:8px!important}#sidebar.haldo-rail-expanded .side-item>span:not(.icon),#sidebar.haldo-rail-expanded .hdx-pinned-copy{display:flex!important}#sidebar.haldo-rail-expanded .hdx-pinned-heading{display:block!important}#sidebar.haldo-rail-expanded .side-item .icon{width:28px!important}#topbar,#bottombar{width:64px!important}#topbar-actions .top-icon{width:42px!important;height:42px!important}#bottombar .bottom-btn{width:48px!important;min-width:48px!important;max-width:48px!important;height:54px!important;min-height:54px!important;flex-basis:54px!important;font-size:9px!important}}',
    '@media(max-width:640px){:root{--haldo-left-rail:0px;--haldo-right-rail:56px}#sidebar{top:0!important;bottom:0!important;left:0!important;width:min(280px,84vw)!important;max-width:calc(100vw - 64px)!important;transform:translateX(-105%)!important;padding:calc(12px + var(--safe-t,0px)) 10px calc(12px + var(--safe-b,0px))!important;align-items:stretch!important}#sidebar.haldo-mobile-open{width:min(280px,84vw)!important;transform:translateX(0)!important}#sidebar .side-item{justify-content:flex-start!important;padding:9px 11px!important;gap:9px!important}#sidebar .side-item>span:not(.icon),#sidebar .hdx-pinned-copy{display:flex!important}#sidebar .hdx-pinned-heading{display:block!important}#sidebar .side-item .icon{width:28px!important}#topbar,#bottombar{width:56px!important;padding-left:5px!important;padding-right:5px!important}#topbar{min-height:176px!important;padding-top:calc(8px + var(--safe-t,0px))!important;gap:8px!important}#logo-btn{width:42px!important;height:42px!important;min-width:42px!important;flex-basis:42px!important;font-size:23px!important}#topbar-title{font-size:8px!important;letter-spacing:.1em!important}#topbar-actions{gap:7px!important}#topbar-actions .top-icon{width:38px!important;height:38px!important;min-width:38px!important;font-size:16px!important}#bottombar{min-height:206px!important;gap:7px!important;padding:10px 4px calc(10px + var(--safe-b,0px))!important}#bottombar .bottom-btn{width:46px!important;min-width:46px!important;max-width:46px!important;height:52px!important;min-height:52px!important;flex-basis:52px!important;font-size:8px!important}#toasts{max-width:calc(100vw - 76px)!important}#minDock{max-width:calc(100vw - 76px)!important}}',
    '@media(max-height:430px){#topbar,#bottombar{min-height:0!important;max-height:calc(50dvh - 8px)!important;overflow-y:auto!important;gap:4px!important;padding-top:4px!important;padding-bottom:4px!important}#logo-btn{width:36px!important;height:36px!important;min-width:36px!important;flex-basis:36px!important;font-size:20px!important}#topbar-actions{gap:4px!important}#topbar-actions .top-icon{width:32px!important;height:32px!important;min-width:32px!important;font-size:14px!important}#bottombar .bottom-btn{width:40px!important;min-width:40px!important;max-width:40px!important;height:42px!important;min-height:42px!important;flex-basis:42px!important;font-size:8px!important}}\n@media(prefers-reduced-motion:reduce){#sidebar,#topbar,#bottombar,#winLayer>.window,#winLayer>.win-pro{transition:none!important;animation:none!important}}'
  ].join('\n');

  function installStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }
  function layer() { return document.getElementById('winLayer'); }
  function sidebar() { return document.getElementById('sidebar'); }
  function isMobile() { return window.matchMedia('(max-width:640px)').matches; }
  function isCompact() { return window.matchMedia('(max-width:960px)').matches; }

  function setDrawerOpen(open) {
    var sb = sidebar();
    if (!sb) return;
    if (isMobile()) {
      sb.classList.toggle('haldo-mobile-open', !!open);
      sb.classList.remove('haldo-rail-expanded');
      sb.setAttribute('aria-hidden', open ? 'false' : 'true');
      sb.inert = !open;
    } else if (isCompact()) {
      sb.classList.toggle('haldo-rail-expanded', !!open);
      sb.classList.remove('haldo-mobile-open');
      /* A fixed inline compact width would outrank the expanded drawer CSS. */
      if (open) sb.style.removeProperty('width');
      else sb.style.setProperty('width', '64px', 'important');
      sb.setAttribute('aria-hidden', 'false');
      sb.inert = false;
    }
    if (isMobile()) sb.style.removeProperty('width');
    document.body.classList.toggle('haldo-side-drawer-open', !!open);
    var menu = document.getElementById('logo-btn');
    if (menu) menu.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function syncLayout() {
    var sb = sidebar();
    if (!sb) return;
    var comfortable = document.body.getAttribute('data-haldo-density') === 'comfortable';
    var leftRail = comfortable ? 248 : 232;
    var rightRail = comfortable ? 88 : 76;

    if (isMobile()) {
      leftRail = 0;
      rightRail = 56;
      sb.classList.remove('collapsed', 'haldo-rail-expanded');
      sb.setAttribute('aria-hidden', sb.classList.contains('haldo-mobile-open') ? 'false' : 'true');
      sb.inert = !sb.classList.contains('haldo-mobile-open');
    } else if (isCompact()) {
      leftRail = 64;
      rightRail = 64;
      sb.classList.remove('collapsed', 'haldo-mobile-open');
      sb.setAttribute('aria-hidden', 'false');
      sb.inert = false;
    } else {
      sb.classList.remove('haldo-mobile-open', 'haldo-rail-expanded');
      sb.setAttribute('aria-hidden', sb.classList.contains('collapsed') ? 'true' : 'false');
      sb.inert = sb.classList.contains('collapsed');
      if (sb.classList.contains('collapsed')) leftRail = 0;
    }

    /* Write both rail tokens to :root together. This keeps the window layer,
       left navigation and right utility controls in the same measured geometry
       when the user changes density without resizing the browser. */
    document.documentElement.style.setProperty('--haldo-left-rail', leftRail + 'px');
    document.documentElement.style.setProperty('--haldo-right-rail', rightRail + 'px');

    /* Some legacy shell rules set explicit rail widths. Keep the actual boxes
       synchronized with the workspace tokens; let the mobile drawer stylesheet
       own the expanded overlay width instead of reserving a left column. */
    var topRail = document.getElementById('topbar');
    var bottomRail = document.getElementById('bottombar');
    if (isMobile() || sb.classList.contains('haldo-mobile-open') ||
        (isCompact() && sb.classList.contains('haldo-rail-expanded'))) {
      sb.style.removeProperty('width');
    } else {
      sb.style.setProperty('width', leftRail + 'px', 'important');
    }
    if (topRail) topRail.style.setProperty('width', rightRail + 'px', 'important');
    if (bottomRail) bottomRail.style.setProperty('width', rightRail + 'px', 'important');

    if (!isCompact()) setDrawerOpen(false);
    else if (!sb.classList.contains('haldo-mobile-open') && !sb.classList.contains('haldo-rail-expanded')) {
      document.body.classList.remove('haldo-side-drawer-open');
      var menu = document.getElementById('logo-btn');
      if (menu) menu.setAttribute('aria-expanded', 'false');
    }
  }
  function closeDrawer() { setDrawerOpen(false); }

  function prepareAccessibility() {
    var sb = sidebar();
    var menu = document.getElementById('logo-btn');
    if (menu) {
      menu.setAttribute('role', 'button');
      menu.setAttribute('tabindex', '0');
      menu.setAttribute('aria-label', 'Navigation öffnen oder schließen');
      menu.setAttribute('aria-controls', 'sidebar');
      menu.setAttribute('aria-expanded', 'false');
    }
    if (sb) {
      sb.querySelectorAll('.side-item').forEach(function (item) {
        var label = (item.innerText || item.textContent || '').replace(/\s+/g, ' ').trim();
        if (!item.getAttribute('aria-label') && label) item.setAttribute('aria-label', label);
        if (!item.getAttribute('title') && label) item.setAttribute('title', label);
        if (item.tagName !== 'BUTTON') {
          item.setAttribute('role', 'button');
          item.setAttribute('tabindex', '0');
          item.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              item.click();
            }
          });
        }
      });
      sb.addEventListener('click', function (event) {
        if (isCompact() && event.target.closest('.side-item')) closeDrawer();
      });
    }
    ['btn-theme', 'btn-settings'].forEach(function (id) {
      var element = document.getElementById(id);
      if (!element) return;
      element.setAttribute('role', 'button');
      element.setAttribute('tabindex', '0');
      element.setAttribute('aria-label', element.getAttribute('title') || element.textContent.trim());
      element.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          element.click();
        }
      });
    });
    if (menu) {
      menu.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          menu.click();
        }
      });
    }
  }
  function installScrim() {
    if (document.getElementById(SCRIM_ID)) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.id = SCRIM_ID;
    button.setAttribute('aria-label', 'Navigation schließen');
    button.addEventListener('click', closeDrawer);
    document.body.appendChild(button);
  }
  function bindMenu() {
    var menu = document.getElementById('logo-btn');
    var sb = sidebar();
    if (!menu || !sb || menu.dataset.haldoWorkspaceMenu === '1') return;
    menu.dataset.haldoWorkspaceMenu = '1';
    menu.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (isMobile()) setDrawerOpen(!sb.classList.contains('haldo-mobile-open'));
      else if (isCompact()) setDrawerOpen(!sb.classList.contains('haldo-rail-expanded'));
      else {
        sb.classList.toggle('collapsed');
        syncLayout();
      }
      /* The navigation action is deliberately independent of optional audio. */
    }, true);
  }
  function areaRect() {
    var host = layer();
    return host ? host.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  }
  function fitWindow(node, requested) {
    if (!node || !node.isConnected) return;
    var area = areaRect();
    if (area.width < 1 || area.height < 1) return;
    var padding = 16;
    var maxWidth = Math.max(160, area.width - padding);
    var maxHeight = Math.max(160, area.height - padding);
    var minWidth = node.classList.contains('win-pro') ? Math.min(320, maxWidth) : Math.min(280, maxWidth);
    var minHeight = node.classList.contains('win-pro') ? Math.min(240, maxHeight) : Math.min(200, maxHeight);
    var wantedWidth = Number(requested && requested.w) || Math.min(860, maxWidth * 0.9);
    var wantedHeight = Number(requested && requested.h) || Math.min(820, maxHeight * 0.9);
    node.style.minWidth = minWidth + 'px';
    node.style.minHeight = minHeight + 'px';
    if (node.classList.contains('maximized') || node.dataset.maxed === '1') {
      node.style.left = '0px';
      node.style.top = '0px';
      node.style.width = '100%';
      node.style.height = '100%';
      return;
    }
    var width = Math.min(maxWidth, Math.max(minWidth, wantedWidth));
    var height = Math.min(maxHeight, Math.max(minHeight, wantedHeight));
    node.style.width = width + 'px';
    node.style.height = height + 'px';
    node.style.left = Math.max(8, (area.width - width) / 2) + 'px';
    node.style.top = Math.max(8, (area.height - height) / 2) + 'px';
    node.dataset.haldoWorkspaceManaged = '1';
  }
  function bindDrag(node, event, touch) {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target.closest('button,a,input,select,textarea,[data-act],.wc-btn,.win-btn,.win-controls')) return;
    if (node.classList.contains('maximized') || node.dataset.maxed === '1') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    var point = touch ? event.touches[0] : event;
    var area = areaRect();
    var rect = node.getBoundingClientRect();
    var startX = point.clientX, startY = point.clientY;
    /* offset* dimensions are not affected by the window's entrance scale
       animation. BoundingClientRect can be smaller during the first frames,
       which otherwise lets a drag place the fully rendered window off-screen. */
    var startLeft = Number.isFinite(node.offsetLeft) ? node.offsetLeft : rect.left - area.left;
    var startTop = Number.isFinite(node.offsetTop) ? node.offsetTop : rect.top - area.top;
    var dragWidth = node.offsetWidth || rect.width;
    var dragHeight = node.offsetHeight || rect.height;
    function move(moveEvent) {
      var next = touch ? moveEvent.touches[0] : moveEvent;
      if (!next) return;
      if (touch) moveEvent.preventDefault();
      var bounds = areaRect();
      var maxLeft = Math.max(0, bounds.width - dragWidth);
      var maxTop = Math.max(0, bounds.height - dragHeight);
      node.style.left = Math.max(0, Math.min(maxLeft, startLeft + next.clientX - startX)) + 'px';
      node.style.top = Math.max(0, Math.min(maxTop, startTop + next.clientY - startY)) + 'px';
    }
    function end() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', end);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
    }
    if (touch) {
      document.addEventListener('touchmove', move, { passive: false });
      document.addEventListener('touchend', end, { once: true });
    } else {
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', end, { once: true });
    }
  }
  function bindResize(node, direction, event, touch) {
    if (node.classList.contains('maximized') || node.dataset.maxed === '1') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    var point = touch ? event.touches[0] : event;
    var area = areaRect();
    var rect = node.getBoundingClientRect();
    var startX = point.clientX, startY = point.clientY;
    var left = Number.isFinite(node.offsetLeft) ? node.offsetLeft : rect.left - area.left;
    var top = Number.isFinite(node.offsetTop) ? node.offsetTop : rect.top - area.top;
    var width = node.offsetWidth || rect.width;
    var height = node.offsetHeight || rect.height;
    function move(moveEvent) {
      var next = touch ? moveEvent.touches[0] : moveEvent;
      if (!next) return;
      if (touch) moveEvent.preventDefault();
      var dx = next.clientX - startX, dy = next.clientY - startY;
      var nextLeft = left, nextTop = top, nextWidth = width, nextHeight = height;
      if (direction.indexOf('e') !== -1) nextWidth = width + dx;
      if (direction.indexOf('s') !== -1) nextHeight = height + dy;
      if (direction.indexOf('w') !== -1) { nextWidth = width - dx; nextLeft = left + dx; }
      if (direction.indexOf('n') !== -1) { nextHeight = height - dy; nextTop = top + dy; }
      var bounds = areaRect();
      var minWidth = node.classList.contains('win-pro') ? 320 : 280;
      var minHeight = node.classList.contains('win-pro') ? 240 : 200;
      nextLeft = Math.max(0, Math.min(bounds.width - 1, nextLeft));
      nextTop = Math.max(0, Math.min(bounds.height - 1, nextTop));
      nextWidth = Math.max(Math.min(minWidth, bounds.width - 8), Math.min(bounds.width - nextLeft - 8, nextWidth));
      nextHeight = Math.max(Math.min(minHeight, bounds.height - 8), Math.min(bounds.height - nextTop - 8, nextHeight));
      nextLeft = Math.max(0, Math.min(bounds.width - nextWidth, nextLeft));
      nextTop = Math.max(0, Math.min(bounds.height - nextHeight, nextTop));
      node.style.left = nextLeft + 'px';
      node.style.top = nextTop + 'px';
      node.style.width = nextWidth + 'px';
      node.style.height = nextHeight + 'px';
    }
    function end() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', end);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
    }
    if (touch) {
      document.addEventListener('touchmove', move, { passive: false });
      document.addEventListener('touchend', end, { once: true });
    } else {
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', end, { once: true });
    }
  }
  function wireWindow(node) {
    if (!node || node.dataset.haldoWorkspaceWired === '1') return;
    node.dataset.haldoWorkspaceWired = '1';
    var header = node.querySelector('.win-header-pro,.win-header');
    if (header) {
      header.addEventListener('mousedown', function (event) { bindDrag(node, event, false); }, true);
      header.addEventListener('touchstart', function (event) { bindDrag(node, event, true); }, { capture: true, passive: false });
      header.style.touchAction = 'none';
    }
    node.querySelectorAll('.rs[data-rs]').forEach(function (handle) {
      var direction = handle.getAttribute('data-rs') || 'se';
      handle.addEventListener('mousedown', function (event) { bindResize(node, direction, event, false); }, true);
      handle.addEventListener('touchstart', function (event) { bindResize(node, direction, event, true); }, { capture: true, passive: false });
    });
    var corner = node.querySelector('.win-resize');
    if (corner) {
      corner.addEventListener('mousedown', function (event) { bindResize(node, 'se', event, false); }, true);
      corner.addEventListener('touchstart', function (event) { bindResize(node, 'se', event, true); }, { capture: true, passive: false });
    }
  }
  function patchWindowOpen() {
    if (!H.Win || typeof H.Win.open !== 'function' || H.Win.open.__haldoSideWorkspaceWrapped) return;
    var original = H.Win.open;
    var wrapped = function (title, html, options) {
      var result = original.apply(this, arguments);
      var node = typeof result === 'string' ? document.getElementById(result) : null;
      if (node) { fitWindow(node, options || {}); wireWindow(node); }
      return result;
    };
    wrapped.__haldoSideWorkspaceWrapped = true;
    /* Preserve markers from inner adapters; Experience still decorates new windows. */
    if (original.__haldoExperienceWrapped === true) wrapped.__haldoExperienceWrapped = true;
    wrapped.__haldoOriginal = original;
    H.Win.open = wrapped;
  }
  function clampExistingWindows() {
    var area = areaRect();
    if (area.width < 1 || area.height < 1) return;
    document.querySelectorAll('#winLayer>.window,#winLayer>.win-pro').forEach(function (node) {
      wireWindow(node);
      if (node.classList.contains('maximized') || node.dataset.maxed === '1') return;
      var rect = node.getBoundingClientRect();
      var width = Math.min(rect.width, Math.max(160, area.width - 8));
      var height = Math.min(rect.height, Math.max(160, area.height - 8));
      var left = Math.max(0, Math.min(Math.max(0, area.width - width), rect.left - area.left));
      var top = Math.max(0, Math.min(Math.max(0, area.height - height), rect.top - area.top));
      node.style.left = left + 'px';
      node.style.top = top + 'px';
      node.style.width = width + 'px';
      node.style.height = height + 'px';
    });
  }
  function boot() {
    installStyles();
    installScrim();
    prepareAccessibility();
    syncLayout();
    bindMenu();
    var observedSidebar = sidebar();
    if (observedSidebar && window.MutationObserver && observedSidebar.dataset.haldoWorkspaceLayoutObserved !== '1') {
      observedSidebar.dataset.haldoWorkspaceLayoutObserved = '1';
      var lastObservedSidebarClass = observedSidebar.className;
      var layoutObserver = new MutationObserver(function () {
        var currentSidebarClass = observedSidebar.className;
        if (currentSidebarClass === lastObservedSidebarClass) return;
        lastObservedSidebarClass = currentSidebarClass;
        syncLayout();
        /* syncLayout may normalize shell classes itself. Remember that final
           state so the observer does not reschedule itself indefinitely. */
        lastObservedSidebarClass = observedSidebar.className;
      });
      layoutObserver.observe(observedSidebar, { attributes: true, attributeFilter: ['class'] });
    }
    patchWindowOpen();
    var host = layer();
    if (host && window.MutationObserver) {
      var observer = new MutationObserver(function (records) {
        records.forEach(function (record) {
          record.addedNodes.forEach(function (added) {
            if (added.nodeType !== 1) return;
            if (added.matches && added.matches('.window,.win-pro')) wireWindow(added);
            if (added.querySelectorAll) added.querySelectorAll('.window,.win-pro').forEach(wireWindow);
          });
        });
      });
      observer.observe(host, { childList: true, subtree: true });
    }
    window.addEventListener('resize', function () {
      syncLayout();
      window.requestAnimationFrame(clampExistingWindows);
    }, { passive: true });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && document.body.classList.contains('haldo-side-drawer-open')) closeDrawer();
    });
    if (host) host.querySelectorAll('.window,.win-pro').forEach(wireWindow);
  }
  boot();
  H.SideWorkspace = { version: '1.0.0', sync: syncLayout, fitWindow: fitWindow, closeDrawer: closeDrawer };
})(window, document);

/* HalDo App Welcome Router v1.1
 * The full cosmic Welcome is the one-time OS startup experience.
 * Normal app launches must not insert another full-screen modal between the
 * user and the workspace. Each app keeps its name, portrait and functions in
 * the shared window/App menu. A full app Welcome remains an explicit preview.
 */
(function(window, document){
  'use strict';
  var H=window.HalDo=window.HalDo||{};
  if(H.AppWelcomeRouter&&H.AppWelcomeRouter.version==='1.1.0')return;
  if(typeof H.Launch!=='function')return;

  var directLaunch=H.Launch;

  function canLaunch(app){
    if(!app||!app.id)return false;
    var id=String(app.id);
    if(H.SystemV157&&typeof H.SystemV157.canLaunch==='function')return H.SystemV157.canLaunch(id)===true;
    if(H[id]&&typeof H[id].open==='function')return true;
    return id==='anatomy'&&!!(H.Anatomy3D&&typeof H.Anatomy3D.open3D==='function');
  }

  function launch(app){
    // Preserve all arguments/context and the canonical original dispatcher.
    // No repeated full-screen app greeting is shown on normal app launches.
    return directLaunch.apply(this,arguments);
  }

  function openPreview(app,callback){
    if(!canLaunch(app))return null;
    var welcome=H.WelcomeExperience;
    if(!welcome||typeof welcome.openApp!=='function')return null;
    var dispatch=typeof callback==='function'
      ?callback
      :function(){return directLaunch.call(H,app);};
    var overlay=welcome.openApp(app,dispatch);
    if(overlay){
      overlay.setAttribute('data-haldo-app-welcome','true');
      overlay.setAttribute('data-haldo-welcome-app-id',String(app.id));
      overlay.setAttribute('data-haldo-welcome-preview','true');
    }
    return overlay;
  }

  launch.__haldoAppWelcomeRouter=true;
  launch.__haldoDirectLaunch=directLaunch;
  H.LaunchDirect=function(app){return directLaunch.apply(this,arguments);};
  H.Launch=launch;
  H.AppWelcomeRouter=Object.freeze({
    version:'1.1.0',
    policy:'one-os-startup-welcome-no-repeated-app-overlay',
    canLaunch:canLaunch,
    openPreview:openPreview,
    hasPending:function(){return false;},
    getPendingAppId:function(){return null;}
  });
  console.info('[HalDo App Welcome] OS-Welcome einmalig beim Systemstart; normale Apps öffnen direkt. App-Vorschauen bleiben explizit aufrufbar.');
})(window,document);

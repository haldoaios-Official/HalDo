/* HalDo App Welcome Router v2
 * The full-screen cosmic Welcome is the one-time OS startup experience only.
 * Normal app launches pass through immediately to the existing shared
 * dispatcher. App identity and help belong inside the app workspace/menu.
 * This module intentionally does not create or stack per-app full-screen
 * welcome overlays.
 */
(function(window, document){
  'use strict';
  var H=window.HalDo=window.HalDo||{};
  if(H.AppWelcomeRouter&&H.AppWelcomeRouter.version==='2.0.0')return;
  if(typeof H.Launch!=='function')return;

  var directLaunch=H.Launch;

  function canLaunch(app){
    if(!app||!app.id)return false;
    var id=String(app.id);
    if(H.SystemV157&&typeof H.SystemV157.canLaunch==='function')return H.SystemV157.canLaunch(id)===true;
    if(H[id]&&typeof H[id].open==='function')return true;
    return id==='anatomy'&&!!(H.Anatomy3D&&typeof H.Anatomy3D.open3D==='function');
  }

  function launch(){
    return directLaunch.apply(this,arguments);
  }
  launch.__haldoAppWelcomeRouter=true;
  launch.__haldoDirectLaunch=directLaunch;

  H.LaunchDirect=function(){
    return directLaunch.apply(this,arguments);
  };
  H.Launch=launch;
  H.AppWelcomeRouter=Object.freeze({
    version:'2.0.0',
    policy:'os-startup-only',
    canLaunch:canLaunch,
    hasPending:function(){return false;},
    getPendingAppId:function(){return null;}
  });
  console.info('[HalDo App Welcome] Vollbild-Welcome nur beim OS-Start; App-Starts werden direkt an den gemeinsamen Launcher übergeben.');
})(window,document);

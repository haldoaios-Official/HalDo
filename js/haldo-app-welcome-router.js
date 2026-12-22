/* HalDo App Welcome Router
 * One app-start gateway: show the existing shared Welcome once, then dispatch
 * the real app only after the user activates its single primary action.
 * The startup Welcome remains owned by v161; this module does not create a
 * second Welcome engine or modify any app implementation.
 */
(function(window, document){
  'use strict';
  var H=window.HalDo=window.HalDo||{};
  var OVERLAY_ID='haldo-v161-welcome';
  if(H.AppWelcomeRouter&&H.AppWelcomeRouter.version==='1.0.0')return;
  if(typeof H.Launch!=='function')return;

  var directLaunch=H.Launch;
  var activeRequest=null;

  function canLaunch(app){
    if(!app||!app.id)return false;
    var id=String(app.id);
    if(H.SystemV157&&typeof H.SystemV157.canLaunch==='function')return H.SystemV157.canLaunch(id)===true;
    if(H[id]&&typeof H[id].open==='function')return true;
    return id==='anatomy'&&!!(H.Anatomy3D&&typeof H.Anatomy3D.open3D==='function');
  }

  function dispatchDirect(app, context, args){
    return directLaunch.apply(context||H,args||[app]);
  }

  function launch(app){
    if(!app||!app.id)return dispatchDirect(app,this,arguments);
    if(!canLaunch(app))return dispatchDirect(app,this,arguments);
    var welcome=H.WelcomeExperience;
    if(!welcome||typeof welcome.openApp!=='function')return dispatchDirect(app,this,arguments);

    var existing=document.getElementById(OVERLAY_ID);
    if(existing){
      // Never stack two full-screen greetings. Repeated launch requests while
      // an app greeting is visible share the first pending launch.
      if(existing.dataset.haldoAppWelcome==='true')return existing;
      // The one-time OS startup greeting has priority over app greetings.
      // The user can launch an app normally after entering the system.
      return existing;
    }
    if(activeRequest){
      if(activeRequest.overlay&&activeRequest.overlay.isConnected)return activeRequest.overlay;
      activeRequest=null;
    }

    var request={appId:String(app.id),overlay:null,dispatched:false};
    function dispatchOnce(){
      if(request.dispatched)return;
      request.dispatched=true;
      if(activeRequest===request)activeRequest=null;
      if(request.overlay&&request.overlay.isConnected)request.overlay.remove();
      return dispatchDirect(app,H,[app]);
    }

    try{
      var overlay=welcome.openApp(app,dispatchOnce);
      if(!overlay)return dispatchDirect(app,this,arguments);
      overlay.setAttribute('data-haldo-app-welcome','true');
      overlay.setAttribute('data-haldo-welcome-app-id',request.appId);
      request.overlay=overlay;
      activeRequest=request;
      return overlay;
    }catch(error){
      console.error('[HalDo App Welcome] Begrüßung konnte nicht geöffnet werden; App wird direkt gestartet.',error);
      if(typeof H.Notify==='function')H.Notify('App-Willkommen nicht verfügbar. Die App wird direkt geöffnet.','warning');
      return dispatchDirect(app,this,arguments);
    }
  }

  launch.__haldoAppWelcomeRouter=true;
  launch.__haldoDirectLaunch=directLaunch;
  H.LaunchDirect=function(app){return directLaunch.apply(this,arguments);};
  H.Launch=launch;
  H.AppWelcomeRouter=Object.freeze({
    version:'1.0.0',
    canLaunch:canLaunch,
    hasPending:function(){return !!(activeRequest&&activeRequest.overlay&&activeRequest.overlay.isConnected);},
    getPendingAppId:function(){return activeRequest&&activeRequest.overlay&&activeRequest.overlay.isConnected?activeRequest.appId:null;}
  });
  console.info('[HalDo App Welcome] Gemeinsamer App-Start bereit; keine gestapelten Welcome-Overlays.');
})(window,document);

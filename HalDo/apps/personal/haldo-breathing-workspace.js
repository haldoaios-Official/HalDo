/* HalDo Atemtrainer — richer patterns on the existing breathing Registry identity.
   Keeps HalDo.Breathing and the shared MentalHealth core; no second app ID or medical vault. */
(function (window, document) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || !H.Store || !H.Breathing || typeof H.Breathing.open !== 'function') {
    console.error('[HalDo Breathing] Existing breathing app contract is unavailable.');
    return;
  }
  if (H.__breathingWorkspaceV2) return;
  H.__breathingWorkspaceV2 = true;

  var PREF_KEY = 'haldo_breathing_preferences_v2';
  var HISTORY_KEY = 'haldo_breathing_sessions_v2';
  var PATTERNS = Object.freeze({
    calm: { id:'calm', name:'Ruhige Atmung', description:'Sanft ein- und ausatmen · 5 Sekunden je Phase', phases:[
      {label:'Einatmen',seconds:5,color:'inhale'},{label:'Ausatmen',seconds:5,color:'exhale'}
    ]},
    box: { id:'box', name:'Box-Atmung', description:'Vier gleichmäßige Phasen · je 4 Sekunden', phases:[
      {label:'Einatmen',seconds:4,color:'inhale'},{label:'Sanft halten',seconds:4,color:'hold'},
      {label:'Ausatmen',seconds:4,color:'exhale'},{label:'Pause',seconds:4,color:'hold'}
    ]},
    fourSevenEight: { id:'fourSevenEight', name:'4-7-8-Rhythmus', description:'Einatmen 4 · sanft halten 7 · ausatmen 8 Sekunden', phases:[
      {label:'Einatmen',seconds:4,color:'inhale'},{label:'Sanft halten',seconds:7,color:'hold'},
      {label:'Langsam ausatmen',seconds:8,color:'exhale'}
    ]}
  });

  function makeId() {
    return 'breath-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,8);
  }
  function read(key,fallback) {
    try {
      var value=H.Store.get(key,fallback);
      return value==null?fallback:value;
    } catch (error) {
      console.warn('[HalDo Breathing] Store read failed:',error);
      return fallback;
    }
  }
  function write(key,value) {
    if (typeof H.Store.setOrThrow==='function') {
      if (H.Store.setOrThrow(key,value)!==true) throw new Error('Speicherung wurde nicht bestätigt.');
      return true;
    }
    if (typeof H.Store.set==='function' && H.Store.set(key,value)!==false) return true;
    throw new Error('Der lokale HalDo-Speicher ist nicht verfügbar.');
  }
  function open() {
    var id=makeId();
    var html='<div id="'+id+'" class="hbreath-root" data-breathing-root data-state="ready" style="height:100%;overflow:auto;padding:14px;box-sizing:border-box"></div>';
    var result=H.Win.open('🌬️ HalDo Atemübung Pro',html,{w:570,h:690});
    var attempts=0;
    function mount() {
      var root=document.getElementById(id);
      if (!root || !root.isConnected) {
        attempts+=1;
        if (attempts<30) window.setTimeout(mount,50);
        return;
      }
      initialize(root);
    }
    window.setTimeout(mount,60);
    return result;
  }

  function initialize(root) {
    var savedPrefs=read(PREF_KEY,{pattern:'fourSevenEight',cycles:4});
    if (!savedPrefs || typeof savedPrefs!=='object') savedPrefs={pattern:'fourSevenEight',cycles:4};
    var patternId=PATTERNS[savedPrefs.pattern]?savedPrefs.pattern:'fourSevenEight';
    var cycles=Number.isInteger(savedPrefs.cycles)&&savedPrefs.cycles>=1&&savedPrefs.cycles<=12?savedPrefs.cycles:4;
    var storedHistory=read(HISTORY_KEY,[]);
    var history=Array.isArray(storedHistory)?storedHistory.slice(0,20):[];
    var active=false,paused=false,phaseIndex=0,cycleIndex=0,deadline=0,remainingMs=0,startedAt=0,timer=null,observer=null,disposed=false;

    root.innerHTML=
      '<style>'+
      '.hbreath{font:13px/1.5 system-ui,sans-serif;color:var(--text,#eaf5ff);display:grid;gap:12px;min-width:0}'+
      '.hbreath *{box-sizing:border-box}.hbreath .hero,.hbreath .panel{border:1px solid rgba(0,229,255,.2);border-radius:14px;padding:14px;background:rgba(4,20,42,.48);min-width:0}'+
      '.hbreath .hero{background:linear-gradient(120deg,rgba(0,150,210,.16),rgba(130,75,210,.14))}.hbreath h2{font-size:19px;margin:0 0 4px;color:var(--accent,#00e5ff)}'+
      '.hbreath .muted{font-size:11px;opacity:.72}.hbreath .settings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}'+
      '.hbreath label{display:grid;gap:5px;font-size:11px;min-width:0}.hbreath select,.hbreath button{font:inherit;color:inherit;min-width:0}'+
      '.hbreath select{width:100%;padding:9px;border-radius:8px;border:1px solid rgba(0,229,255,.24);background:#102033}'+
      '.hbreath button{padding:10px 12px;border:1px solid rgba(0,229,255,.3);border-radius:9px;background:rgba(0,150,210,.13);cursor:pointer}'+
      '.hbreath button.primary{background:linear-gradient(110deg,#00d8ef,#65aaff);color:#031320;border:0;font-weight:800}'+
      '.hbreath button:disabled{opacity:.42;cursor:not-allowed}.hbreath .stage{text-align:center;padding:18px 8px}'+
      '.hbreath .timer{font:700 56px/1.1 ui-monospace,monospace;color:var(--accent,#00e5ff);margin:10px 0}'+
      '.hbreath .phase{font-weight:750;font-size:18px;min-height:28px}.hbreath .progress{height:7px;border-radius:9px;background:rgba(255,255,255,.09);overflow:hidden;margin:12px 0}'+
      '.hbreath .progress>span{display:block;height:100%;width:0;background:linear-gradient(90deg,#00e5ff,#9a88ff);transition:width .1s linear}'+
      '.hbreath .actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.hbreath .actions button{flex:1 1 105px}'+
      '.hbreath .history{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:7px}.hbreath .history li{padding:9px;border-radius:8px;background:rgba(255,255,255,.04);display:flex;justify-content:space-between;gap:10px;overflow-wrap:anywhere}'+
      '@media(max-width:420px){.hbreath .settings{grid-template-columns:1fr}.hbreath .timer{font-size:46px}.hbreath .panel,.hbreath .hero{padding:11px}}'+
      '</style>'+
      '<div class="hbreath">'+
        '<section class="hero"><h2>🌬️ HalDo Atemtrainer Pro</h2><div class="muted">Drei frei wählbare Atemrhythmen · Sitzungszähler · lokaler Verlauf</div>'+
          '<div class="settings"><label for="'+root.id+'-pattern">Atemrhythmus<select id="'+root.id+'-pattern" data-breathing-pattern>'+
            '<option value="fourSevenEight">4-7-8-Rhythmus</option><option value="box">Box-Atmung</option><option value="calm">Ruhige Atmung</option></select></label>'+
            '<label for="'+root.id+'-cycles">Runden<select id="'+root.id+'-cycles" data-breathing-cycles>'+[1,2,3,4,6,8,10,12].map(function(n){return '<option value="'+n+'">'+n+' Runden</option>';}).join('')+'</select></label></div>'+
          '<p class="muted" data-breathing-description style="margin:9px 0 0"></p></section>'+
        '<section class="panel stage"><div class="muted">HalDo Atemübung · Phase und verbleibende Zeit</div>'+
          '<div class="muted" data-breathing-title>4-7-8 Atemübung</div>'+
          '<div id="mh-phase" class="phase" data-breathing-phase aria-live="polite">Bereit</div>'+
          '<div id="mh-timer" class="timer" data-breathing-timer>--</div>'+
          '<div class="progress"><span data-breathing-progress></span></div>'+
          '<div class="muted" data-breathing-cycle>0 / '+cycles+' Runden</div>'+
          '<div class="actions" style="margin-top:14px"><button id="mh-start" class="primary" data-breathing-start>▶ Starten</button>'+
          '<button type="button" data-breathing-pause disabled>Ⅱ Pause</button><button type="button" data-breathing-reset>↺ Zurücksetzen</button></div>'+
          '<div class="muted" data-breathing-status role="status" aria-live="polite" style="margin-top:10px">Bereit. Wähle einen Rhythmus und starte in deinem eigenen Tempo.</div></section>'+
        '<section class="panel"><strong>Letzte Sitzungen</strong><ul class="history" data-breathing-history></ul></section>'+
        '<p class="muted">Wohlfühl-Übung ohne Diagnose- oder Therapieanspruch. Nicht erzwingen; bei Unwohlsein jederzeit stoppen.</p>'+
      '</div>';

    var patternSelect=root.querySelector('[data-breathing-pattern]');
    var cycleSelect=root.querySelector('[data-breathing-cycles]');
    var phaseLabel=root.querySelector('#mh-phase');
    var timeLabel=root.querySelector('#mh-timer');
    var startButton=root.querySelector('#mh-start');
    var pauseButton=root.querySelector('[data-breathing-pause]');
    var resetButton=root.querySelector('[data-breathing-reset]');
    var statusLabel=root.querySelector('[data-breathing-status]');
    var progress=root.querySelector('[data-breathing-progress]');
    var cycleLabel=root.querySelector('[data-breathing-cycle]');
    var description=root.querySelector('[data-breathing-description]');
    var historyList=root.querySelector('[data-breathing-history]');

    patternSelect.value=patternId;
    cycleSelect.value=String(cycles);

    function setStatus(message) { statusLabel.textContent=String(message); }
    function phase() { return PATTERNS[patternId].phases[phaseIndex] || PATTERNS[patternId].phases[0]; }
    function renderHistory() {
      historyList.replaceChildren();
      if (!history.length) {
        var empty=document.createElement('li');
        empty.textContent='Noch keine abgeschlossene Sitzung.';
        historyList.appendChild(empty);
      } else {
        history.slice(0,8).forEach(function(item) {
          var row=document.createElement('li');
          var left=document.createElement('span');
          var right=document.createElement('span');
          left.textContent=String(item.pattern||'Atemübung')+' · '+String(item.cycles||0)+' Runden';
          var date=new Date(item.completedAt);
          right.textContent=(Number.isFinite(date.getTime())?date.toLocaleString('de-DE'):'')+' · '+String(item.durationSeconds||0)+' s';
          row.appendChild(left);row.appendChild(right);historyList.appendChild(row);
        });
      }
      root.dataset.sessionCount=String(history.length);
    }
    function updateView() {
      var p=phase();
      root.querySelector('[data-breathing-title]').textContent=patternId==='fourSevenEight'?'4-7-8 Atemübung':(patternId==='box'?'Box-Atmung':'Ruhige Atmung');
      phaseLabel.textContent=active?(paused?'Pausiert · '+p.label:p.label):'Bereit';
      timeLabel.textContent=active?String(Math.max(1,Math.ceil(remainingMs/1000))):'--';
      cycleLabel.textContent=(active?Math.min(cycleIndex+1,cycles):0)+' / '+cycles+' Runden';
      description.textContent=PATTERNS[patternId].description;
      progress.style.width=active?Math.max(0,Math.min(100,(1-remainingMs/(p.seconds*1000))*100))+'%':'0%';
      root.dataset.state=active?(paused?'paused':'running'):'ready';
      patternSelect.disabled=active;
      cycleSelect.disabled=active;
      pauseButton.disabled=!active;
      pauseButton.textContent=paused?'▶ Fortsetzen':'Ⅱ Pause';
      startButton.textContent=active?'■ Stoppen':'▶ Starten';
    }
    function clearTimer() {
      if (timer!==null) { window.clearInterval(timer);timer=null; }
    }
    function resetView(message) {
      clearTimer();active=false;paused=false;phaseIndex=0;cycleIndex=0;remainingMs=0;startedAt=0;
      updateView();
      if (message) setStatus(message);
    }
    function savePreferences(nextPattern,nextCycles) {
      try { write(PREF_KEY,{pattern:nextPattern,cycles:nextCycles});return true; }
      catch (error) { setStatus('Einstellungen konnten nicht gespeichert werden: '+error.message);return false; }
    }
    function saveCompletedSession() {
      var next=[{
        id:makeId(),pattern:PATTERNS[patternId].name,cycles:cycles,
        durationSeconds:Math.max(0,Math.round((Date.now()-startedAt)/1000)),
        completedAt:new Date().toISOString()
      }].concat(history).slice(0,20);
      try { write(HISTORY_KEY,next);history=next;renderHistory();return true; }
      catch (error) { setStatus('Sitzung beendet, aber der Verlauf konnte nicht gespeichert werden: '+error.message);return false; }
    }
    function tick() {
      if (disposed || !root.isConnected) { cleanup();return; }
      remainingMs=Math.max(0,deadline-Date.now());
      if (remainingMs<=0) {
        var phases=PATTERNS[patternId].phases;
        if (phaseIndex+1<phases.length) phaseIndex+=1;
        else if (cycleIndex+1<cycles) { cycleIndex+=1;phaseIndex=0; }
        else {
          saveCompletedSession();
          resetView('Runde abgeschlossen. Gut gemacht; pausiere oder starte nach deinem Gefühl.');
          return;
        }
        remainingMs=phase().seconds*1000;
        deadline=Date.now()+remainingMs;
      }
      updateView();
    }
    function begin() {
      if (disposed || !root.isConnected || active) return;
      if (!savePreferences(patternId,cycles)) return;
      active=true;paused=false;phaseIndex=0;cycleIndex=0;
      remainingMs=phase().seconds*1000;startedAt=Date.now();deadline=Date.now()+remainingMs;
      updateView();setStatus('Sitzung läuft. Du kannst jederzeit pausieren oder stoppen.');
      clearTimer();timer=window.setInterval(tick,100);
    }
    function stop() { resetView('Gestoppt. Es wurde keine Sitzung als abgeschlossen gespeichert.'); }
    function pauseResume() {
      if (!active) return;
      if (!paused) {
        remainingMs=Math.max(1,deadline-Date.now());paused=true;clearTimer();
        updateView();setStatus('Pausiert. Fortsetzen startet mit der verbleibenden Zeit.');
      } else {
        paused=false;deadline=Date.now()+remainingMs;
        updateView();setStatus('Sitzung fortgesetzt.');timer=window.setInterval(tick,100);
      }
    }
    function cleanup() {
      if (disposed) return;
      disposed=true;clearTimer();
      if (observer) { observer.disconnect();observer=null; }
      active=false;paused=false;
    }

    patternSelect.addEventListener('change',function() {
      var next=patternSelect.value;
      if (!PATTERNS[next]) { patternSelect.value=patternId;return; }
      if (!savePreferences(next,cycles)) { patternSelect.value=patternId;return; }
      patternId=next;phaseIndex=0;updateView();
    });
    cycleSelect.addEventListener('change',function() {
      var next=Number(cycleSelect.value);
      if (!Number.isInteger(next)||next<1||next>12) { cycleSelect.value=String(cycles);return; }
      if (!savePreferences(patternId,next)) { cycleSelect.value=String(cycles);return; }
      cycles=next;updateView();
    });
    startButton.addEventListener('click',function(){if(active)stop();else begin();});
    pauseButton.addEventListener('click',pauseResume);
    resetButton.addEventListener('click',function(){resetView('Zurückgesetzt.');});
    observer=new MutationObserver(function() {
      if (!root.isConnected) cleanup();
    });
    observer.observe(document.body,{childList:true,subtree:true});
    renderHistory();updateView();
    root.dataset.breathingReady='true';
  }

  // Upgrade the one existing Registry/dispatcher handler. MentalHealth remains available.
  H.Breathing.open=open;
  H.Breathing.getStatus=function(){return {implementation:'multi-pattern',patterns:Object.keys(PATTERNS),historyKey:HISTORY_KEY};};
  console.info('[HalDo Breathing] Existing breathing app upgraded with three patterns and local session history.');
})(window,document);

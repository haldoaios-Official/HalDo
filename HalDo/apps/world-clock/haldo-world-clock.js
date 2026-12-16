/* HalDo Weltuhr Pro — separate local-only app handler, preserving the existing Registry ID. */
(function (window, document) {
  'use strict';
  var H=window.HalDo;
  if(!H||!H.Win||!H.Store||H.__worldClockPro) return;
  H.__worldClockPro=true;

  var STORE_KEY='haldo_world_clock_zones_v1';
  var LEGACY_KEY='haldo_v168_world_clock_zones';
  var MAX_ZONES=16;
  var DEFAULTS=[
    {id:'berlin',city:'Berlin',timeZone:'Europe/Berlin'},
    {id:'london',city:'London',timeZone:'Europe/London'},
    {id:'new-york',city:'New York',timeZone:'America/New_York'},
    {id:'tokyo',city:'Tokyo',timeZone:'Asia/Tokyo'}
  ];
  var CHOICES=[
    ['Europe/Berlin','Berlin'],['Europe/London','London'],['Europe/Paris','Paris'],['Europe/Madrid','Madrid'],
    ['Europe/Rome','Rom'],['Europe/Istanbul','Istanbul'],['Europe/Amsterdam','Amsterdam'],
    ['America/New_York','New York'],['America/Los_Angeles','Los Angeles'],['America/Chicago','Chicago'],
    ['America/Toronto','Toronto'],['America/Vancouver','Vancouver'],['Asia/Dubai','Dubai'],
    ['Asia/Riyadh','Riad'],['Asia/Jerusalem','Jerusalem'],['Asia/Kolkata','Kolkata'],
    ['Asia/Singapore','Singapur'],['Asia/Tokyo','Tokio'],['Asia/Seoul','Seoul'],['Asia/Shanghai','Shanghai'],
    ['Australia/Sydney','Sydney'],['Pacific/Auckland','Auckland'],['UTC','UTC']
  ];

  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(ch){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }
  function uid(){
    return 'zone-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  }
  function validZone(value){
    if(typeof value!=='string'||!value.trim()||value.length>100) return false;
    try{new Intl.DateTimeFormat('en-US',{timeZone:value});return true;}catch(_){return false;}
  }
  function sanitizeZones(value){
    if(!Array.isArray(value)) return [];
    var seen=new Set(),out=[];
    value.slice(0,MAX_ZONES*2).forEach(function(item){
      if(!item||typeof item!=='object')return;
      var zone=item.timeZone;
      var city=typeof item.city==='string'?item.city.trim().slice(0,48):'';
      if(!validZone(zone)||!city||seen.has(zone)||out.length>=MAX_ZONES)return;
      seen.add(zone);
      out.push({id:typeof item.id==='string'&&item.id.length<90?item.id:uid(),city:city,timeZone:zone});
    });
    return out;
  }
  function read(key,fallback){
    try{return H.Store.get(key,fallback);}catch(error){console.warn('[HalDo World Clock] read failed',error);return fallback;}
  }
  function write(value){
    try{
      if(typeof H.Store.set!=='function'||H.Store.set(STORE_KEY,value)!==true) throw new Error('Lokaler Speicher hat den Schreibvorgang nicht bestätigt.');
      return true;
    }catch(error){console.warn('[HalDo World Clock] save failed',error);return false;}
  }
  function loadZones(){
    var saved=read(STORE_KEY,null);
    if(Array.isArray(saved)) return sanitizeZones(saved);
    var legacy=read(LEGACY_KEY,null);
    var migrated=sanitizeZones(legacy);
    var initial=migrated.length?migrated:DEFAULTS.map(function(x){return Object.assign({},x);});
    write(initial);
    return initial;
  }
  function installStyles(){
    if(document.getElementById('haldo-world-clock-styles'))return;
    var style=document.createElement('style');style.id='haldo-world-clock-styles';
    style.textContent=[
      '.hworld{display:grid;gap:12px;color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif;min-width:0}',
      '.hworld *{box-sizing:border-box}.hworld .hero,.hworld .panel{border:1px solid rgba(0,229,255,.2);border-radius:14px;padding:14px;background:rgba(4,20,42,.48);min-width:0}',
      '.hworld .hero{background:linear-gradient(120deg,rgba(0,150,210,.16),rgba(130,75,210,.14))}.hworld h2{margin:0 0 4px;color:var(--accent,#00e5ff);font-size:19px}',
      '.hworld .muted{opacity:.7;font-size:11px}.hworld .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.hworld input,.hworld select,.hworld button{font:inherit;color:inherit;min-width:0}',
      '.hworld input,.hworld select{padding:9px;border-radius:8px;border:1px solid rgba(0,229,255,.22);background:#102033;max-width:100%}',
      '.hworld button{padding:9px 12px;border:1px solid rgba(0,229,255,.3);border-radius:9px;background:rgba(0,150,210,.12);cursor:pointer}',
      '.hworld button.primary{background:linear-gradient(110deg,#00d8ef,#65aaff);color:#031320;border:0;font-weight:800}.hworld button.danger{border-color:rgba(255,100,120,.4);color:#ffb6c0}',
      '.hworld .zones{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:9px}',
      '.hworld .zone{border:1px solid rgba(0,229,255,.19);border-radius:12px;padding:12px;background:rgba(0,12,30,.5);min-width:0}',
      '.hworld .city{font-weight:800;overflow-wrap:anywhere}.hworld .time{font:800 28px/1.2 ui-monospace,monospace;color:var(--accent,#00e5ff);margin:7px 0;font-variant-numeric:tabular-nums}',
      '.hworld .zone-name{font-size:10px;opacity:.62;overflow-wrap:anywhere}.hworld .status{min-height:18px;margin-top:8px;font-size:11px;color:#8fffd0}.hworld .status.error{color:#ff9eae}',
      '.hworld .field{display:grid;gap:4px;flex:1 1 190px;min-width:0}.hworld .field label{font-size:11px;opacity:.72}',
      '@media(max-width:420px){.hworld .hero,.hworld .panel{padding:11px}.hworld .time{font-size:24px}.hworld .row>*{max-width:100%}}'
    ].join('');
    document.head.appendChild(style);
  }
  function open(){
    installStyles();
    var id='haldo-world-clock-'+uid();
    H.Win.open('🌐 HalDo Weltuhr Pro','<div id="'+esc(id)+'" data-world-clock-root style="height:100%;overflow:auto;padding:14px"></div>',{w:760,h:700});
    var tries=0;
    function mount(){
      var root=document.getElementById(id);
      if(root&&root.isConnected){initialize(root);return;}
      if(++tries<30)window.setTimeout(mount,50);
    }
    window.setTimeout(mount,60);
  }
  function initialize(root){
    var zones=loadZones(),search='',timer=null,observer=null,disposed=false;
    function status(message,error){
      var node=root.querySelector('[data-world-status]');
      if(node){node.textContent=String(message||'');node.classList.toggle('error',!!error);}
    }
    function render(){
      var options=CHOICES.map(function(item){
        var used=zones.some(function(zone){return zone.timeZone===item[0];});
        return '<option value="'+esc(item[0])+'"'+(used?' disabled':'')+'>'+esc(item[1])+' · '+esc(item[0])+(used?' (bereits vorhanden)':'')+'</option>';
      }).join('');
      var cards=zones.map(function(zone){
        return '<article class="zone" data-world-card="'+esc(zone.id)+'"><div class="row" style="justify-content:space-between"><div class="city">'+esc(zone.city)+'</div><button class="danger" type="button" data-world-remove="'+esc(zone.id)+'" aria-label="'+esc(zone.city)+' entfernen">Entfernen</button></div><div class="time" data-world-time="'+esc(zone.id)+'">--:--:--</div><div class="muted" data-world-date="'+esc(zone.id)+'">Datum wird geladen …</div><div class="zone-name">'+esc(zone.timeZone)+'</div></article>';
      }).join('');
      root.innerHTML='<div class="hworld">'+
        '<section class="hero"><h2>🌐 HalDo Weltuhr Pro</h2><div class="muted">Lokale IANA-Zeitzonen · Sommerzeit wird vom Browser automatisch berücksichtigt · keine Netzwerkverbindung erforderlich</div></section>'+
        '<section class="panel"><div class="row">'+
          '<div class="field"><label for="'+esc(root.id)+'-zone">Zeitzone hinzufügen</label><select id="'+esc(root.id)+'-zone" data-world-select><option value="">Stadt / Zeitzone auswählen …</option>'+options+'</select></div>'+
          '<button class="primary" type="button" data-world-add>Hinzufügen</button></div>'+
          '<div class="row" style="margin-top:9px"><div class="field"><label for="'+esc(root.id)+'-custom">Eigene IANA-Zeitzone</label><input id="'+esc(root.id)+'-custom" data-world-custom placeholder="z. B. America/Vancouver"></div>'+
          '<div class="field"><label for="'+esc(root.id)+'-city">Anzeigename</label><input id="'+esc(root.id)+'-city" data-world-city maxlength="48" placeholder="z. B. Vancouver"></div>'+
          '<button type="button" data-world-add-custom>Eigene Zone</button></div>'+
          '<input type="search" data-world-search placeholder="Städte oder Zeitzonen filtern …" aria-label="Weltuhr filtern" style="width:100%;margin-top:9px">'+
          '<div class="status" data-world-status role="status" aria-live="polite">Alle Zeiten werden lokal berechnet.</div></section>'+
        '<section class="zones" data-world-zones>'+(cards||'<div class="panel muted">Noch keine Zeitzonen vorhanden.</div>')+'</section></div>';
      updateTimes();applySearch();
    }
    function updateTimes(){
      var now=new Date();
      zones.forEach(function(zone){
        var t=root.querySelector('[data-world-time="'+zone.id+'"]');
        var d=root.querySelector('[data-world-date="'+zone.id+'"]');
        if(!t||!d)return;
        try{
          t.textContent=new Intl.DateTimeFormat('de-DE',{timeZone:zone.timeZone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(now);
          d.textContent=new Intl.DateTimeFormat('de-DE',{timeZone:zone.timeZone,weekday:'long',day:'2-digit',month:'long',year:'numeric'}).format(now);
        }catch(_){t.textContent='--:--:--';d.textContent='Zeitzone nicht verfügbar';}
      });
    }
    function applySearch(){
      var query=search.toLocaleLowerCase('de-DE').trim();
      root.querySelectorAll('[data-world-card]').forEach(function(card){
        var zone=zones.find(function(item){return item.id===card.dataset.worldCard;});
        var text=zone?(zone.city+' '+zone.timeZone).toLocaleLowerCase('de-DE'):'';
        card.hidden=!!query&&text.indexOf(query)===-1;
      });
    }
    function save(next,message){
      if(!write(next)){status('Speichern fehlgeschlagen. Die bisherige Liste bleibt unverändert.',true);return false;}
      zones=next;render();status(message||'Zeitzonen gespeichert.');return true;
    }
    function add(timeZone,city){
      timeZone=String(timeZone||'').trim();
      if(!timeZone||!validZone(timeZone)){status('Ungültige IANA-Zeitzone. Beispiel: Europe/Berlin.',true);return;}
      if(zones.length>=MAX_ZONES){status('Die Weltuhr ist auf '+MAX_ZONES+' Zeitzonen begrenzt.',true);return;}
      if(zones.some(function(zone){return zone.timeZone===timeZone;})){status('Diese Zeitzone ist bereits vorhanden.',true);return;}
      var defaultCity=timeZone.split('/').pop().replace(/_/g,' ');
      var label=String(city||defaultCity).trim().slice(0,48)||defaultCity;
      save(zones.concat([{id:uid(),city:label,timeZone:timeZone}]),'Zeitzone hinzugefügt.');
    }
    root.addEventListener('click',function(event){
      var button=event.target.closest('button');
      if(!button||!root.contains(button))return;
      if(button.hasAttribute('data-world-add')){
        var select=root.querySelector('[data-world-select]');
        if(select&&select.value)add(select.value,'');
        else status('Bitte zuerst eine Zeitzone auswählen.',true);
      }else if(button.hasAttribute('data-world-add-custom')){
        add(root.querySelector('[data-world-custom]').value,root.querySelector('[data-world-city]').value);
      }else if(button.dataset.worldRemove){
        save(zones.filter(function(zone){return zone.id!==button.dataset.worldRemove;}),'Zeitzone entfernt.');
      }
    });
    root.addEventListener('input',function(event){
      if(event.target.matches('[data-world-search]')){search=event.target.value;applySearch();}
    });
    observer=new MutationObserver(function(){if(!root.isConnected)cleanup();});
    observer.observe(document.body,{childList:true,subtree:true});
    function cleanup(){
      if(disposed)return;disposed=true;
      if(timer!==null){window.clearInterval(timer);timer=null;}
      if(observer){observer.disconnect();observer=null;}
    }
    render();timer=window.setInterval(function(){if(!root.isConnected){cleanup();return;}updateTimes();},1000);
  }

  H.worldclock={open:open};
  H.WorldClock={open:open};
  console.info('[HalDo World Clock] Existing worldclock identity registered.');
})(window,document);

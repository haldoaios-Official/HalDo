/* HalDo Utility Workspaces — canonical app modules for existing Registry IDs.
 * Uses the shared H.Win window manager and H.Store / H.Habits APIs.
 * It does not load the legacy HalDo.Runtime or create a second window system.
 */
(function(window, document){
  'use strict';
  var H=window.HalDo;
  if(!H||!H.Win||typeof H.Win.open!=='function'||!H.Store){
    console.error('[HalDo Utility Workspaces] Shared Window/Store APIs are unavailable.');
    return;
  }
  var VERSION='1.0.0';
  if(H.UtilityWorkspaces&&H.UtilityWorkspaces.version===VERSION)return;

  function uid(prefix){
    return String(prefix||'hdu')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  }
  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(char){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }
  function storeGet(key,fallback){
    try{
      var value=H.Store.get(key,fallback);
      return value===undefined?fallback:value;
    }catch(error){return fallback;}
  }
  function storeSet(key,value){
    if(H.Store.setOrThrow){H.Store.setOrThrow(key,value);return true;}
    if(typeof H.Store.set==='function'&&H.Store.set(key,value)!==false)return true;
    throw new Error('Der gemeinsame HalDo-Speicher hat den Schreibvorgang abgelehnt.');
  }
  function openWindow(appId,title,body,options,mount){
    var id=uid('hd-'+appId);
    var root='<div class="hdu-root hdu-'+esc(appId)+'" data-hd-app="'+esc(appId)+'" id="'+esc(id)+'" style="height:100%;min-height:0;overflow:auto;padding:12px;box-sizing:border-box"></div>';
    H.Win.open(title,root,options||{w:820,h:720});
    window.setTimeout(function(){
      var node=document.getElementById(id);
      if(!node||!node.isConnected)return;
      node.innerHTML=styles()+body;
      if(typeof mount==='function')mount(node,id);
      // App windows are opened before this deferred content mount completes.
      // Refresh the shared menu now so a menu opened during startup receives
      // the real controls that were just rendered into this workspace.
      var ownerWindow=node.closest('.win-pro,.window');
      if(ownerWindow&&H.AppMenu&&typeof H.AppMenu.refresh==='function')H.AppMenu.refresh(ownerWindow);
    },75);
    return id;
  }
  var STYLE_ID='haldo-utility-workspaces-style-v1';
  function styles(){
    if(document.getElementById(STYLE_ID))return '';
    var style=document.createElement('style');
    style.id=STYLE_ID;
    style.textContent=[
      '.hdu-root{color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif}.hdu-root *{box-sizing:border-box}',
      '.hdu-shell{display:grid;gap:12px;max-width:1120px;margin:0 auto}',
      '.hdu-hero{padding:16px;border:1px solid rgba(0,220,255,.22);border-radius:15px;background:linear-gradient(125deg,rgba(0,175,220,.15),rgba(145,90,220,.12))}',
      '.hdu-title{font-size:19px;font-weight:850;line-height:1.3;color:var(--accent,#00e5ff)}.hdu-sub{font-size:11px;opacity:.72;margin-top:3px}',
      '.hdu-panel{min-width:0;padding:13px;border:1px solid rgba(0,220,255,.16);border-radius:13px;background:rgba(5,20,42,.52)}',
      '.hdu-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.hdu-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
      '.hdu-field{display:grid;gap:5px;min-width:0}.hdu-field label,.hdu-label{font-size:10px;font-weight:800;opacity:.78}',
      '.hdu-input,.hdu-select{width:100%;min-width:0;min-height:40px;padding:9px 10px;border:1px solid rgba(0,220,255,.24);border-radius:9px;background:rgba(0,9,24,.82);color:inherit;font:inherit;font-size:13px}',
      '.hdu-input:focus,.hdu-select:focus{outline:2px solid rgba(0,220,255,.5);outline-offset:1px}',
      '.hdu-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
      '.hdu-btn{min-height:38px;padding:8px 12px;border:1px solid rgba(0,220,255,.28);border-radius:9px;background:rgba(0,220,255,.09);color:inherit;font:inherit;font-size:11px;font-weight:800;cursor:pointer}',
      '.hdu-btn.primary{background:linear-gradient(110deg,rgba(0,195,225,.3),rgba(150,100,235,.24));border-color:rgba(0,220,255,.5)}',
      '.hdu-btn:disabled{opacity:.42;cursor:not-allowed}.hdu-btn:focus-visible{outline:2px solid var(--accent,#00e5ff);outline-offset:2px}',
      '.hdu-result{min-height:46px;padding:12px;border:1px solid rgba(80,220,160,.25);border-radius:10px;background:rgba(50,190,130,.08);overflow-wrap:anywhere}',
      '.hdu-result strong{display:block;font-size:23px;font-variant-numeric:tabular-nums;color:#8fffd0}',
      '.hdu-status{min-height:20px;font-size:11px;line-height:1.5;color:#8fffd0}.hdu-status.error{color:#ff9b9b}',
      '.hdu-muted{font-size:11px;line-height:1.55;opacity:.72}.hdu-metric{padding:11px;border:1px solid rgba(0,220,255,.14);border-radius:10px;background:rgba(0,220,255,.045);min-width:0}',
      '.hdu-metric strong{display:block;font-size:18px;font-variant-numeric:tabular-nums;color:var(--accent,#00e5ff);overflow-wrap:anywhere}.hdu-metric span{font-size:9px;opacity:.7}',
      '.hdu-table{display:grid;gap:6px}.hdu-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border:1px solid rgba(0,220,255,.12);border-radius:9px;background:rgba(0,10,26,.34)}.hdu-row span{opacity:.72}.hdu-row strong{text-align:right;overflow-wrap:anywhere}',
      '.hdu-heat-grid{display:grid;grid-template-columns:repeat(52,minmax(7px,1fr));grid-auto-flow:column;grid-template-rows:repeat(7,11px);gap:3px;overflow-x:auto;padding:8px 2px}',
      '.hdu-heat-cell{width:11px;height:11px;min-width:11px;padding:0;border:0;border-radius:3px;background:rgba(255,255,255,.055);cursor:pointer}',
      '.hdu-heat-cell[data-level="1"]{background:rgba(74,222,128,.3)}.hdu-heat-cell[data-level="2"]{background:rgba(74,222,128,.55)}.hdu-heat-cell[data-level="3"]{background:rgba(74,222,128,.8)}.hdu-heat-cell[data-level="4"]{background:#4ade80}',
      '.hdu-heat-cell[data-today="true"]{outline:1.5px solid #fff;outline-offset:1px}',
      '.hdu-info{padding:10px;border-radius:9px;border:1px solid rgba(255,210,90,.18);background:rgba(255,190,65,.06);font-size:11px;line-height:1.55}',
      '@media(max-width:620px){.hdu-grid,.hdu-grid3{grid-template-columns:minmax(0,1fr)}.hdu-hero{padding:13px}.hdu-title{font-size:17px}.hdu-panel{padding:10px}.hdu-heat-grid{grid-template-columns:repeat(52,11px)}}'
    ].join('');
    document.head.appendChild(style);
    return '';
  }
  function status(root,message,isError){
    var node=root&&root.querySelector('[data-hdu-status]');
    if(!node)return;
    node.textContent=String(message||'');
    node.classList.toggle('error',!!isError);
  }

  /* -------------------------------------------------------------
     1) Unit Converter — actual dimensional conversions, no provider.
     ------------------------------------------------------------- */
  var UNIT_CATEGORIES=[
    {id:'length',name:'Länge',units:[['Meter','m',1],['Kilometer','km',1000],['Zentimeter','cm',.01],['Millimeter','mm',.001],['Meile','mi',1609.344],['Yard','yd',.9144],['Fuß','ft',.3048],['Zoll','in',.0254]]},
    {id:'mass',name:'Gewicht / Masse',units:[['Kilogramm','kg',1],['Gramm','g',.001],['Tonne','t',1000],['Pfund','lb',.45359237],['Unze','oz',.028349523125]]},
    {id:'volume',name:'Volumen',units:[['Liter','l',1],['Milliliter','ml',.001],['Kubikmeter','m³',1000],['US-Gallone','gal',3.785411784],['US-Cup','cup',.2365882365]]},
    {id:'area',name:'Fläche',units:[['Quadratmeter','m²',1],['Quadratkilometer','km²',1000000],['Hektar','ha',10000],['Quadratfuß','ft²',.09290304],['Acre','ac',4046.8564224]]},
    {id:'time',name:'Zeit',units:[['Sekunde','s',1],['Minute','min',60],['Stunde','h',3600],['Tag','d',86400],['Woche','wk',604800],['Jahr (365 Tage)','y',31536000]]},
    {id:'speed',name:'Geschwindigkeit',units:[['Meter pro Sekunde','m/s',1],['Kilometer pro Stunde','km/h',1/3.6],['Meilen pro Stunde','mph',.44704],['Knoten','kn',.5144444444]]},
    {id:'data',name:'Datenmenge (binär)',units:[['Byte','B',1],['Kibibyte','KiB',1024],['Mebibyte','MiB',1048576],['Gibibyte','GiB',1073741824],['Tebibyte','TiB',1099511627776]]},
    {id:'temperature',name:'Temperatur',temperature:true,units:[['Celsius','°C','C'],['Fahrenheit','°F','F'],['Kelvin','K','K']]}
  ];
  function convertUnits(value,category,from,to){
    var n=Number(value);
    if(!Number.isFinite(n))throw new Error('Bitte einen gültigen Zahlenwert eingeben.');
    var item=UNIT_CATEGORIES.find(function(entry){return entry.id===category;});
    if(!item)throw new Error('Bitte eine gültige Kategorie auswählen.');
    var a=item.units.find(function(unit){return unit[1]===from;});
    var b=item.units.find(function(unit){return unit[1]===to;});
    if(!a||!b)throw new Error('Bitte gültige Ausgangs- und Zieleinheiten auswählen.');
    var result;
    if(item.temperature){
      var fromCode=a[2],toCode=b[2];
      var c=fromCode==='C'?n:(fromCode==='F'?(n-32)*5/9:n-273.15);
      result=toCode==='C'?c:(toCode==='F'?c*9/5+32:c+273.15);
    }else{
      result=n*a[2]/b[2];
    }
    if(!Number.isFinite(result))throw new Error('Das Ergebnis liegt außerhalb des darstellbaren Zahlenbereichs.');
    return result;
  }
  function unitOpen(){
    var body='<div class="hdu-shell" data-unit-shell>'+
      '<section class="hdu-hero"><div class="hdu-title">📐 HalDo Unit Converter</div><div class="hdu-sub">Länge, Masse, Volumen, Fläche, Zeit, Geschwindigkeit, Daten und Temperatur — vollständig lokal berechnet.</div></section>'+
      '<section class="hdu-panel"><div class="hdu-grid">'+
      '<div class="hdu-field"><label for="hdu-unit-category">Kategorie</label><select class="hdu-select" id="hdu-unit-category" data-unit-category></select></div>'+
      '<div class="hdu-field"><label for="hdu-unit-value">Wert</label><input class="hdu-input" id="hdu-unit-value" data-unit-value type="number" step="any" inputmode="decimal" value="1"></div>'+
      '<div class="hdu-field"><label for="hdu-unit-from">Von</label><select class="hdu-select" id="hdu-unit-from" data-unit-from></select></div>'+
      '<div class="hdu-field"><label for="hdu-unit-to">Nach</label><select class="hdu-select" id="hdu-unit-to" data-unit-to></select></div>'+
      '</div><div class="hdu-actions" style="margin-top:12px"><button type="button" class="hdu-btn primary" data-unit-convert>Umrechnen</button><button type="button" class="hdu-btn" data-unit-swap>Einheiten tauschen</button><button type="button" class="hdu-btn" data-unit-clear>Zurücksetzen</button></div></section>'+
      '<section class="hdu-result" aria-live="polite"><div class="hdu-muted">Ergebnis</div><strong data-unit-result>—</strong><div class="hdu-muted" data-unit-equation>Wähle Einheiten und starte die Umrechnung.</div></section>'+
      '<div class="hdu-status" data-hdu-status role="status" aria-live="polite"></div>'+
      '<p class="hdu-muted">Temperatur wird über Celsius umgerechnet. Datenmengen verwenden ausdrücklich binäre Einheiten (KiB = 1.024 Byte, MiB = 1.024 KiB). Die App benötigt keine Internetverbindung.</p></div>';
    openWindow('unitconv','📐 HalDo Unit Converter',body,{w:780,h:690},function(root){
      var category=root.querySelector('[data-unit-category]');
      var from=root.querySelector('[data-unit-from]');
      var to=root.querySelector('[data-unit-to]');
      var value=root.querySelector('[data-unit-value]');
      var result=root.querySelector('[data-unit-result]');
      var equation=root.querySelector('[data-unit-equation]');
      function fillUnits(){
        var item=UNIT_CATEGORIES.find(function(entry){return entry.id===category.value;})||UNIT_CATEGORIES[0];
        var oldFrom=from.value,oldTo=to.value;
        var options=item.units.map(function(unit){return '<option value="'+esc(unit[1])+'">'+esc(unit[0]+' ('+unit[1]+')')+'</option>';}).join('');
        from.innerHTML=options;to.innerHTML=options;
        from.value=item.units.some(function(u){return u[1]===oldFrom;})?oldFrom:item.units[0][1];
        to.value=item.units.some(function(u){return u[1]===oldTo;})?oldTo:item.units[1][1];
        if(!to.value)to.value=item.units[0][1];
        calculate();
      }
      function calculate(){
        try{
          if(value.value==='')throw new Error('Bitte einen Wert eingeben.');
          var converted=convertUnits(value.value,category.value,from.value,to.value);
          var item=UNIT_CATEGORIES.find(function(entry){return entry.id===category.value;});
          var formatted=new Intl.NumberFormat('de-DE',{maximumFractionDigits:10}).format(converted);
          result.textContent=formatted+' '+(item.units.find(function(u){return u[1]===to.value;})||[])[1];
          equation.textContent=value.value+' '+from.value+' = '+formatted+' '+to.value;
          status(root,'Umrechnung erfolgreich.',false);
        }catch(error){result.textContent='—';equation.textContent='';status(root,error.message,true);}
      }
      category.innerHTML=UNIT_CATEGORIES.map(function(item){return '<option value="'+item.id+'">'+esc(item.name)+'</option>';}).join('');
      category.value='length';fillUnits();
      root.addEventListener('change',function(event){
        if(event.target===category)fillUnits();
        else if(event.target===from||event.target===to)calculate();
      });
      root.addEventListener('input',function(event){if(event.target===value)calculate();});
      root.addEventListener('click',function(event){
        var button=event.target.closest('button');
        if(!button||!root.contains(button))return;
        if(button.hasAttribute('data-unit-convert'))calculate();
        else if(button.hasAttribute('data-unit-swap')){var old=from.value;from.value=to.value;to.value=old;calculate();}
        else if(button.hasAttribute('data-unit-clear')){value.value='';result.textContent='—';equation.textContent='';status(root,'Eingabe zurückgesetzt.',false);value.focus();}
      });
    });
  }

  /* -------------------------------------------------------------
     2) Science Lab — validated formulas, local deterministic math.
     ------------------------------------------------------------- */
  var SCIENCE_FORMULAS=[
    {id:'speed',cat:'Mechanik',name:'Geschwindigkeit',equation:'v = s / t',fields:[['s','Strecke (m)'],['t','Zeit (s)']],unit:'m/s',positive:['t'],calc:function(p){return p.s/p.t;}},
    {id:'acceleration',cat:'Mechanik',name:'Beschleunigung',equation:'a = Δv / t',fields:[['v','Geschwindigkeitsänderung (m/s)'],['t','Zeit (s)']],unit:'m/s²',positive:['t'],calc:function(p){return p.v/p.t;}},
    {id:'force',cat:'Mechanik',name:'Kraft (2. Newton)',equation:'F = m × a',fields:[['m','Masse (kg)'],['a','Beschleunigung (m/s²)']],unit:'N',calc:function(p){return p.m*p.a;}},
    {id:'work',cat:'Mechanik',name:'Mechanische Arbeit',equation:'W = F × s',fields:[['F','Kraft (N)'],['s','Weg (m)']],unit:'J',calc:function(p){return p.F*p.s;}},
    {id:'power',cat:'Mechanik',name:'Leistung',equation:'P = W / t',fields:[['W','Arbeit (J)'],['t','Zeit (s)']],unit:'W',positive:['t'],calc:function(p){return p.W/p.t;}},
    {id:'kinetic',cat:'Mechanik',name:'Kinetische Energie',equation:'E = ½ × m × v²',fields:[['m','Masse (kg)'],['v','Geschwindigkeit (m/s)']],unit:'J',calc:function(p){return .5*p.m*p.v*p.v;}},
    {id:'heat',cat:'Wärme',name:'Wärmeenergie (Wasser)',equation:'Q = m × c × ΔT',fields:[['m','Wassermasse (kg)'],['dT','Temperaturänderung (K)']],unit:'J',calc:function(p){return p.m*4186*p.dT;}},
    {id:'density',cat:'Stoffe',name:'Dichte',equation:'ρ = m / V',fields:[['m','Masse (kg)'],['V','Volumen (m³)']],unit:'kg/m³',positive:['V'],calc:function(p){return p.m/p.V;}},
    {id:'pressure',cat:'Stoffe',name:'Druck',equation:'p = F / A',fields:[['F','Kraft (N)'],['A','Fläche (m²)']],unit:'Pa',positive:['A'],calc:function(p){return p.F/p.A;}},
    {id:'ohm',cat:'Elektrizität',name:'Ohmsches Gesetz',equation:'U = R × I',fields:[['R','Widerstand (Ω)'],['I','Strom (A)']],unit:'V',calc:function(p){return p.R*p.I;}},
    {id:'electric-power',cat:'Elektrizität',name:'Elektrische Leistung',equation:'P = U × I',fields:[['U','Spannung (V)'],['I','Strom (A)']],unit:'W',calc:function(p){return p.U*p.I;}},
    {id:'electric-energy',cat:'Elektrizität',name:'Elektrische Energie',equation:'E = P × t',fields:[['P','Leistung (W)'],['t','Zeit (s)']],unit:'J',calc:function(p){return p.P*p.t;}},
    {id:'circle-circumference',cat:'Geometrie',name:'Kreisumfang',equation:'U = 2 × π × r',fields:[['r','Radius (m)']],unit:'m',positive:['r'],calc:function(p){return 2*Math.PI*p.r;}},
    {id:'circle-area',cat:'Geometrie',name:'Kreisfläche',equation:'A = π × r²',fields:[['r','Radius (m)']],unit:'m²',positive:['r'],calc:function(p){return Math.PI*p.r*p.r;}},
    {id:'sphere-volume',cat:'Geometrie',name:'Kugelvolumen',equation:'V = 4/3 × π × r³',fields:[['r','Radius (m)']],unit:'m³',positive:['r'],calc:function(p){return (4/3)*Math.PI*Math.pow(p.r,3);}},
    {id:'light-speed',cat:'Optik',name:'Lichtgeschwindigkeit (Vakuum)',equation:'c = 299.792.458 m/s',fields:[],unit:'m/s',calc:function(){return 299792458;}},
    {id:'light-time',cat:'Optik',name:'Lichtlaufzeit',equation:'t = s / c',fields:[['s','Strecke (m)']],unit:'s',calc:function(p){return p.s/299792458;}},
    {id:'pythagoras',cat:'Mathematik',name:'Satz des Pythagoras',equation:'c = √(a² + b²)',fields:[['a','Kathete a'],['b','Kathete b']],unit:'',calc:function(p){return Math.sqrt(p.a*p.a+p.b*p.b);}},
    {id:'rectangle-area',cat:'Mathematik',name:'Rechteckfläche',equation:'A = a × b',fields:[['a','Seite a (m)'],['b','Seite b (m)']],unit:'m²',calc:function(p){return p.a*p.b;}},
    {id:'percent',cat:'Mathematik',name:'Prozentwert',equation:'W = G × p / 100',fields:[['G','Grundwert'],['p','Prozent (%)']],unit:'',calc:function(p){return p.G*p.p/100;}}
  ];
  function scienceOpen(){
    var body='<div class="hdu-shell" data-science-shell>'+
      '<section class="hdu-hero"><div class="hdu-title">🧪 HalDo Science Lab</div><div class="hdu-sub">20 nachvollziehbare Physik-, Elektro-, Geometrie- und Mathematikformeln. Ergebnisse werden lokal berechnet.</div></section>'+
      '<section class="hdu-panel"><div class="hdu-field"><label for="hdu-science-formula">Formel auswählen</label><select class="hdu-select" id="hdu-science-formula" data-science-formula></select></div>'+
      '<div class="hdu-info" style="margin-top:10px"><strong data-science-equation></strong><div class="hdu-muted" data-science-category></div></div>'+
      '<div class="hdu-grid" data-science-fields style="margin-top:10px"></div>'+
      '<div class="hdu-actions" style="margin-top:12px"><button class="hdu-btn primary" data-science-calculate>Berechnen</button><button class="hdu-btn" data-science-reset>Felder leeren</button></div></section>'+
      '<section class="hdu-result" aria-live="polite"><div class="hdu-muted">Ergebnis</div><strong data-science-result>—</strong><div class="hdu-muted" data-science-unit></div></section>'+
      '<div class="hdu-status" data-hdu-status role="status" aria-live="polite"></div>'+
      '<p class="hdu-muted">Die Formeln sind deterministische Lern- und Rechenhilfen. Sie ersetzen keine Messung, Fachprüfung oder medizinische Bewertung.</p></div>';
    openWindow('science-lab','🧪 HalDo Science Lab',body,{w:800,h:730},function(root){
      var select=root.querySelector('[data-science-formula]');
      var fields=root.querySelector('[data-science-fields]');
      var equation=root.querySelector('[data-science-equation]');
      var category=root.querySelector('[data-science-category]');
      var result=root.querySelector('[data-science-result]');
      var unit=root.querySelector('[data-science-unit]');
      function renderFields(){
        var formula=SCIENCE_FORMULAS.find(function(item){return item.id===select.value;})||SCIENCE_FORMULAS[0];
        equation.textContent=formula.equation;
        category.textContent=formula.cat+' · '+formula.name;
        fields.innerHTML=formula.fields.map(function(field){
          return '<div class="hdu-field"><label for="hdu-science-'+field[0]+'">'+esc(field[1])+'</label><input class="hdu-input" id="hdu-science-'+field[0]+'" data-science-field="'+field[0]+'" type="number" step="any" inputmode="decimal"></div>';
        }).join('');
        result.textContent='—';unit.textContent='';
      }
      function calculate(){
        var formula=SCIENCE_FORMULAS.find(function(item){return item.id===select.value;})||SCIENCE_FORMULAS[0];
        var params={};
        for(var i=0;i<formula.fields.length;i++){
          var key=formula.fields[i][0],input=fields.querySelector('[data-science-field="'+key+'"]');
          if(!input||input.value===''){status(root,'Bitte alle Eingabefelder ausfüllen.',true);return;}
          var number=Number(input.value);
          if(!Number.isFinite(number)){status(root,'Bitte nur endliche Zahlen eingeben.',true);return;}
          if(formula.positive&&formula.positive.indexOf(key)>=0&&number<=0){status(root,formula.fields[i][1]+' muss größer als 0 sein.',true);return;}
          params[key]=number;
        }
        try{
          var value=formula.calc(params);
          if(!Number.isFinite(value))throw new Error('Das Ergebnis ist nicht endlich.');
          result.textContent=new Intl.NumberFormat('de-DE',{maximumFractionDigits:10}).format(value);
          unit.textContent=formula.unit||'Einheitenlos';
          status(root,'Berechnung abgeschlossen: '+formula.name+'.',false);
        }catch(error){result.textContent='—';status(root,error.message||'Berechnung fehlgeschlagen.',true);}
      }
      select.innerHTML=SCIENCE_FORMULAS.map(function(item){return '<option value="'+item.id+'">'+esc(item.cat+' · '+item.name)+'</option>';}).join('');
      select.value='force';renderFields();
      select.addEventListener('change',renderFields);
      root.addEventListener('click',function(event){
        var button=event.target.closest('button');
        if(!button||!root.contains(button))return;
        if(button.hasAttribute('data-science-calculate'))calculate();
        else if(button.hasAttribute('data-science-reset')){fields.querySelectorAll('input').forEach(function(input){input.value='';});result.textContent='—';unit.textContent='';status(root,'Eingaben geleert.',false);}
      });
    });
  }

  /* -------------------------------------------------------------
     3) Habit Heatmap — read-only view over the canonical Habits API.
     ------------------------------------------------------------- */
  function localDateKey(date){
    return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  }
  function readHabits(){
    try{
      if(H.Habits&&typeof H.Habits.all==='function'){
        var all=H.Habits.all();
        return Array.isArray(all)?all.filter(function(item){return item&&typeof item==='object';}):[];
      }
    }catch(error){}
    try{
      var fallback=H.Store.get('haldo_habits_v1',[]);
      return Array.isArray(fallback)?fallback.filter(function(item){return item&&typeof item==='object';}):[];
    }catch(error){return [];}
  }
  function heatmapOpen(){
    var body='<div class="hdu-shell" data-heat-shell>'+
      '<section class="hdu-hero"><div class="hdu-title">🟩 HalDo Habit Heatmap</div><div class="hdu-sub">Aktivität aus deinen vorhandenen Gewohnheits-Check-ins — nur lesend, ohne fremde App-Speicher zu durchsuchen.</div></section>'+
      '<div class="hdu-grid3"><div class="hdu-metric"><strong data-heat-total>0</strong><span>Check-ins im Zeitraum</span></div><div class="hdu-metric"><strong data-heat-days>0</strong><span>Aktive Tage</span></div><div class="hdu-metric"><strong data-heat-habits>0</strong><span>Gewohnheiten</span></div></div>'+
      '<section class="hdu-panel"><div class="hdu-actions" style="justify-content:space-between"><strong>Letzte 52 Wochen</strong><div class="hdu-actions"><button class="hdu-btn" data-heat-refresh>Aktualisieren</button><button class="hdu-btn" data-heat-open-habits>Habits öffnen</button></div></div>'+
      '<div class="hdu-heat-grid" data-heat-grid data-hde-menu-ignore role="group" aria-label="Gewohnheitsaktivität der letzten 52 Wochen"></div>'+
      '<div class="hdu-muted">Weniger · keine Aktivität bis mehr Check-ins pro Tag.</div></section>'+
      '<section class="hdu-panel"><strong>Ausgewählter Tag</strong><div class="hdu-status" data-heat-detail role="status" aria-live="polite">Wähle einen Tag im Raster aus.</div></section>'+
      '<div class="hdu-status" data-hdu-status role="status" aria-live="polite"></div></div>';
    openWindow('heatmap','🟩 HalDo Habit Heatmap',body,{w:900,h:700},function(root){
      var grid=root.querySelector('[data-heat-grid]');
      function render(){
        var habits=readHabits(),counts=Object.create(null),total=0;
        habits.forEach(function(habit){
          var checks=habit.checks&&typeof habit.checks==='object'?habit.checks:{};
          Object.keys(checks).forEach(function(key){
            if(!checks[key]||!/^\d{4}-\d{2}-\d{2}$/.test(key))return;
            var parts=key.split('-').map(Number),date=new Date(parts[0],parts[1]-1,parts[2]);
            if(date.getFullYear()!==parts[0]||date.getMonth()!==parts[1]-1||date.getDate()!==parts[2])return;
            counts[key]=(counts[key]||0)+1;total++;
          });
        });
        var today=new Date();today.setHours(0,0,0,0);
        var start=new Date(today);start.setDate(start.getDate()-(51*7)-start.getDay());
        var cells='',activeDays=Object.keys(counts).filter(function(key){return counts[key]>0;}).length;
        var max=Object.keys(counts).reduce(function(value,key){return Math.max(value,counts[key]);},0);
        for(var day=0;day<364;day++){
          var date=new Date(start);date.setDate(start.getDate()+day);
          if(date>today)continue;
          var key=localDateKey(date),count=counts[key]||0,level=count===0?0:(count/max<=.25?1:(count/max<=.5?2:(count/max<=.75?3:4)));
          cells+='<button type="button" class="hdu-heat-cell" data-heat-date="'+key+'" data-level="'+level+'" data-today="'+(key===localDateKey(today))+'" title="'+key+': '+count+' Check-ins" aria-label="'+key+': '+count+' Check-ins"></button>';
        }
        grid.innerHTML=cells;
        root.querySelector('[data-heat-total]').textContent=String(total);
        root.querySelector('[data-heat-days]').textContent=String(activeDays);
        root.querySelector('[data-heat-habits]').textContent=String(habits.length);
        status(root,'Heatmap aus '+habits.length+' vorhandenen Gewohnheiten aktualisiert.',false);
      }
      grid.addEventListener('click',function(event){
        var button=event.target.closest('[data-heat-date]');
        if(!button||!grid.contains(button))return;
        var key=button.getAttribute('data-heat-date'),count=0,names=[];
        readHabits().forEach(function(habit){
          if(habit.checks&&habit.checks[key]){count++;names.push(String(habit.name||'Gewohnheit'));}
        });
        root.querySelector('[data-heat-detail]').textContent=key+': '+count+' Check-ins'+(names.length?' · '+names.join(', '):'');
      });
      root.addEventListener('click',function(event){
        var button=event.target.closest('button');
        if(!button||!root.contains(button))return;
        if(button.hasAttribute('data-heat-refresh'))render();
        else if(button.hasAttribute('data-heat-open-habits')){
          var app=H.Registry&&H.Registry.featured&&H.Registry.featured.find(function(item){return item&&item.id==='habits';});
          if(app&&typeof H.Launch==='function')H.Launch(app);
          else status(root,'Der bestehende Habits-Startweg ist nicht verfügbar.',true);
        }
      });
      render();
    });
  }

  /* -------------------------------------------------------------
     4) Utilities — real browser/storage capabilities, no OS claims.
     ------------------------------------------------------------- */
  function utilitiesOpen(){
    var body='<div class="hdu-shell" data-utilities-shell>'+
      '<section class="hdu-hero"><div class="hdu-title">🔦 HalDo Utilities</div><div class="hdu-sub">Lokale Systemwerkzeuge und Browser-Speicherstatus. Keine versteckten Netzwerk- oder Gerätezugriffe.</div></section>'+
      '<div class="hdu-grid3"><div class="hdu-metric"><strong data-util-online>—</strong><span>Netzwerkstatus</span></div><div class="hdu-metric"><strong data-util-storage>—</strong><span>Speicherbelegung</span></div><div class="hdu-metric"><strong data-util-persist>—</strong><span>Dauerhafte Speicherung</span></div></div>'+
      '<section class="hdu-panel"><strong>Browser-Funktionen</strong><div class="hdu-table" style="margin-top:8px">'+
      '<div class="hdu-row"><span>Clipboard API</span><strong data-util-clipboard>—</strong></div>'+
      '<div class="hdu-row"><span>Storage Estimate</span><strong data-util-estimate>—</strong></div>'+
      '<div class="hdu-row"><span>Persistent Storage API</span><strong data-util-persist-api>—</strong></div>'+
      '<div class="hdu-row"><span>Network Information API</span><strong data-util-network-api>—</strong></div>'+
      '<div class="hdu-row"><span>Zeitzone</span><strong data-util-zone>—</strong></div>'+
      '</div></section>'+
      '<section class="hdu-panel"><div class="hdu-actions"><button type="button" class="hdu-btn primary" data-util-refresh>Systemstatus aktualisieren</button><button type="button" class="hdu-btn" data-util-persist-request>Dauerhafte Speicherung anfragen</button><button type="button" class="hdu-btn" data-util-copy>Status kopieren</button></div>'+
      '<div class="hdu-status" data-hdu-status role="status" aria-live="polite"></div></section>'+
      '<p class="hdu-muted">Die App kann Browser-Speicher nur schätzen und eine optionale Persistenzfreigabe anfragen. Sie kann weder das Betriebssystem konfigurieren noch Speicherplatz außerhalb des Browser-Sandbox-Bereichs verwalten.</p></div>';
    openWindow('utilities','🔦 HalDo Utilities',body,{w:780,h:680},function(root){
      function snapshot(){
        var nav=window.navigator||{},connection=nav.connection||nav.mozConnection||nav.webkitConnection||null;
        return {
          online:typeof nav.onLine==='boolean'?(nav.onLine?'Online':'Offline'):'Nicht verfügbar',
          clipboard:!!(nav.clipboard&&typeof nav.clipboard.writeText==='function'),
          estimate:!!(nav.storage&&typeof nav.storage.estimate==='function'),
          persist:!!(nav.storage&&typeof nav.storage.persist==='function'),
          network:!!connection,
          zone:Intl.DateTimeFormat().resolvedOptions().timeZone||'Unbekannt',
          effectiveType:connection&&connection.effectiveType?connection.effectiveType:'Nicht verfügbar',
          downlink:connection&&Number.isFinite(connection.downlink)?connection.downlink:null,
          rtt:connection&&Number.isFinite(connection.rtt)?connection.rtt:null
        };
      }
      var latest=snapshot();
      async function refresh(){
        latest=snapshot();
        root.querySelector('[data-util-online]').textContent=latest.online;
        root.querySelector('[data-util-clipboard]').textContent=latest.clipboard?'Verfügbar':'Nicht verfügbar';
        root.querySelector('[data-util-estimate]').textContent=latest.estimate?'Verfügbar':'Nicht verfügbar';
        root.querySelector('[data-util-persist-api]').textContent=latest.persist?'Verfügbar':'Nicht verfügbar';
        root.querySelector('[data-util-network-api]').textContent=latest.network?'Verfügbar':'Nicht verfügbar';
        root.querySelector('[data-util-zone]').textContent=latest.zone;
        var persistButton=root.querySelector('[data-util-persist-request]');
        var copyButton=root.querySelector('[data-util-copy]');
        if(persistButton)persistButton.disabled=!latest.persist;
        if(copyButton)copyButton.disabled=!latest.clipboard;
        root.querySelector('[data-util-persist]').textContent=latest.persist?'Nicht geprüft':'Nicht verfügbar';
        root.querySelector('[data-util-storage]').textContent='Nicht verfügbar';
        if(latest.estimate){
          try{
            var usage=await navigator.storage.estimate();
            var usageMb=Number.isFinite(usage.usage)?(usage.usage/1048576).toFixed(1)+' MiB':'—';
            var quotaMb=Number.isFinite(usage.quota)?(usage.quota/1048576).toFixed(1)+' MiB':'—';
            root.querySelector('[data-util-storage]').textContent=usageMb+' / '+quotaMb;
          }catch(error){root.querySelector('[data-util-storage]').textContent='Schätzung abgelehnt';}
        }
        if(latest.persist&&typeof navigator.storage.persisted==='function'){
          try{root.querySelector('[data-util-persist]').textContent=(await navigator.storage.persisted())?'Ja':'Nein';}
          catch(error){root.querySelector('[data-util-persist]').textContent='Nicht prüfbar';}
        }else if(latest.persist){
          root.querySelector('[data-util-persist]').textContent='API zur Statusabfrage fehlt';
        }
        status(root,'Browserstatus aktualisiert. Es wurden keine zusätzlichen Berechtigungen angefordert.',false);
      }
      root.addEventListener('click',function(event){
        var button=event.target.closest('button');
        if(!button||!root.contains(button))return;
        if(button.hasAttribute('data-util-refresh'))refresh();
        else if(button.hasAttribute('data-util-persist-request')){
          if(!navigator.storage||typeof navigator.storage.persist!=='function'){status(root,'Der Browser stellt keine Storage-Persistenzanfrage bereit.',true);return;}
          navigator.storage.persist().then(function(granted){
            root.querySelector('[data-util-persist]').textContent=granted?'Ja · erteilt':'Nein · nicht erteilt';
            status(root,granted?'Der Browser hat dauerhafte Speicherung erlaubt.':'Der Browser hat dauerhafte Speicherung nicht erteilt.',!granted);
          }).catch(function(error){status(root,'Persistenzanfrage fehlgeschlagen: '+String(error&&error.message||error),true);});
        }else if(button.hasAttribute('data-util-copy')){
          if(!navigator.clipboard||typeof navigator.clipboard.writeText!=='function'){status(root,'Die Clipboard API ist in diesem Kontext nicht verfügbar.',true);return;}
          var info='HalDo Utilities · '+latest.online+' · '+latest.zone+' · Network Information API: '+(latest.network?'verfügbar':'nicht verfügbar');
          navigator.clipboard.writeText(info).then(function(){status(root,'Status wurde in die Zwischenablage kopiert.',false);}).catch(function(error){status(root,'Kopieren wurde vom Browser nicht erlaubt: '+String(error&&error.message||error),true);});
        }
      });
      refresh();
    });
  }

  /* -------------------------------------------------------------
     5) WLAN/Bluetooth — browser-visible capabilities only.
     ------------------------------------------------------------- */
  function wlanOpen(){
    var body='<div class="hdu-shell" data-wlan-shell>'+
      '<section class="hdu-hero"><div class="hdu-title">📶 HalDo WLAN & Bluetooth</div><div class="hdu-sub">Browserfähigkeiten und ausdrücklich freigegebene Bluetooth-Geräteauswahl.</div></section>'+
      '<div class="hdu-grid3"><div class="hdu-metric"><strong data-wlan-online>—</strong><span>Internetstatus</span></div><div class="hdu-metric"><strong data-wlan-bluetooth>—</strong><span>Bluetooth API</span></div><div class="hdu-metric"><strong data-wlan-native>—</strong><span>Native Adapter</span></div></div>'+
      '<section class="hdu-panel"><strong>Netzwerkstatus</strong><div class="hdu-table" style="margin-top:8px">'+
      '<div class="hdu-row"><span>Verbindung</span><strong data-wlan-connection>—</strong></div>'+
      '<div class="hdu-row"><span>Effektiver Typ</span><strong data-wlan-type>—</strong></div>'+
      '<div class="hdu-row"><span>Geschätzter Downlink</span><strong data-wlan-downlink>—</strong></div>'+
      '<div class="hdu-row"><span>Geschätzte Latenz</span><strong data-wlan-rtt>—</strong></div>'+
      '<div class="hdu-row"><span>Bluetooth verfügbar</span><strong data-wlan-availability>—</strong></div>'+
      '</div></section>'+
      '<section class="hdu-panel"><div class="hdu-actions"><button type="button" class="hdu-btn primary" data-wlan-refresh>Status aktualisieren</button><button type="button" class="hdu-btn" data-wlan-select>Bluetooth-Gerät auswählen</button></div>'+
      '<div class="hdu-status" data-wlan-selected role="status" aria-live="polite">Noch kein Bluetooth-Gerät ausgewählt.</div><div class="hdu-status" data-hdu-status role="status" aria-live="polite"></div></section>'+
      '<div class="hdu-info"><strong>Wichtige Browsergrenze:</strong> Diese Web-App kann WLAN weder ein-/ausschalten noch SSID, Passwort oder Funknetzwerke auslesen. Bluetooth-Geräteauswahl ist nur verfügbar, wenn der Browser Web Bluetooth unterstützt und du den Dialog selbst startest. Der Android-Wi-Fi-Fähigkeitsadapter ist noch nicht mit einer ausgelieferten nativen Host-App verbunden.</div></div>';
    openWindow('wlan-bt','📶 HalDo WLAN & Bluetooth',body,{w:820,h:700},function(root){
      var selected=null;
      function update(){
        var nav=window.navigator||{},connection=nav.connection||nav.mozConnection||nav.webkitConnection||null;
        root.querySelector('[data-wlan-online]').textContent=typeof nav.onLine==='boolean'?(nav.onLine?'Online':'Offline'):'Nicht verfügbar';
        root.querySelector('[data-wlan-connection]').textContent=typeof nav.onLine==='boolean'?(nav.onLine?'Browser meldet online':'Browser meldet offline'):'Nicht verfügbar';
        root.querySelector('[data-wlan-type]').textContent=connection&&connection.effectiveType?connection.effectiveType:'Nicht verfügbar';
        root.querySelector('[data-wlan-downlink]').textContent=connection&&Number.isFinite(connection.downlink)?connection.downlink+' Mbit/s':'Nicht verfügbar';
        root.querySelector('[data-wlan-rtt]').textContent=connection&&Number.isFinite(connection.rtt)?connection.rtt+' ms':'Nicht verfügbar';
        root.querySelector('[data-wlan-bluetooth]').textContent=nav.bluetooth&&typeof nav.bluetooth.requestDevice==='function'?'Verfügbar':'Nicht verfügbar';
        root.querySelector('[data-wlan-native]').textContent='Nicht verbunden';
        var button=root.querySelector('[data-wlan-select]');
        if(button)button.disabled=!(nav.bluetooth&&typeof nav.bluetooth.requestDevice==='function');
      }
      async function availability(){
        var nav=window.navigator||{},node=root.querySelector('[data-wlan-availability]');
        if(!nav.bluetooth){node.textContent='API nicht verfügbar';return;}
        if(typeof nav.bluetooth.getAvailability!=='function'){
          node.textContent=typeof nav.bluetooth.requestDevice==='function'?'API verfügbar · Statusabfrage fehlt':'Status nicht prüfbar';
          return;
        }
        try{node.textContent=(await nav.bluetooth.getAvailability())?'Funk verfügbar':'Nicht verfügbar';}
        catch(error){node.textContent='Nicht prüfbar';}
      }
      root.addEventListener('click',function(event){
        var button=event.target.closest('button');
        if(!button||!root.contains(button))return;
        if(button.hasAttribute('data-wlan-refresh')){update();availability();status(root,'Browser-Netzwerkstatus aktualisiert. WLAN-Zugangsdaten wurden nicht gelesen.',false);}
        else if(button.hasAttribute('data-wlan-select')){
          if(!navigator.bluetooth||typeof navigator.bluetooth.requestDevice!=='function'){status(root,'Web Bluetooth wird von diesem Browser nicht unterstützt.',true);return;}
          navigator.bluetooth.requestDevice({acceptAllDevices:true}).then(function(device){
            selected=device;
            root.querySelector('[data-wlan-selected]').textContent='Ausgewählt: '+String(device.name||'Unbenanntes Gerät')+'. Es wurde noch keine GATT-Verbindung aufgebaut.';
            status(root,'Geräteauswahl wurde vom Nutzer bestätigt. Es wurden keine Dienste oder Daten gelesen.',false);
          }).catch(function(error){
            if(error&&error.name==='NotFoundError'){status(root,'Bluetooth-Auswahl wurde abgebrochen.',false);return;}
            status(root,'Bluetooth-Auswahl nicht möglich: '+String(error&&error.message||error),true);
          });
        }
      });
      update();availability();
    });
  }

  var modules={
    unitconv:{version:VERSION,open:unitOpen,convert:convertUnits},
    'science-lab':{version:VERSION,open:scienceOpen,formulas:SCIENCE_FORMULAS},
    heatmap:{version:VERSION,open:heatmapOpen,readHabits:readHabits},
    utilities:{version:VERSION,open:utilitiesOpen},
    'wlan-bt':{version:VERSION,open:wlanOpen}
  };
  Object.keys(modules).forEach(function(id){
    if(H[id]&&typeof H[id].open==='function')return;
    H[id]=modules[id];
  });
  H.UnitConverter=H.UnitConverter||H.unitconv;
  H.ScienceLab=H.ScienceLab||H['science-lab'];
  H.HabitHeatmap=H.HabitHeatmap||H.heatmap;
  H.Utilities=H.Utilities||H.utilities;
  H.WlanBluetooth=H.WlanBluetooth||H['wlan-bt'];
  H.UtilityWorkspaces={
    version:VERSION,
    ids:Object.keys(modules),
    convertUnits:convertUnits,
    formulas:SCIENCE_FORMULAS
  };
  console.info('[HalDo Utility Workspaces] Unit Converter, Science Lab, Habit Heatmap, Utilities and WLAN/Bluetooth are connected to the shared window manager.');
})(window, document);

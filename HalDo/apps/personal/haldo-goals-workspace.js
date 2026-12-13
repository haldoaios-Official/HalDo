/* HalDo Goals — three-zone workspace
 * Preserves haldo_goals_v1 and the existing HalDo.Goals public API.
 * Stored user text is escaped before it enters the DOM.
 */
(function(window,document){
  'use strict';
  var H=window.HalDo;
  if(!H||!H.Goals||!H.Win||typeof H.Goals.open!=='function'){
    console.warn('[HalDo Goals] Existing Goals API unavailable; legacy route retained.');
    return;
  }
  var selectedId=null,searchTerm='',sequence=0;
  var STYLE_ID='haldo-goals-three-zone-style';
  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(char){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }
  function allGoals(){
    var items=H.Goals.all();
    return Array.isArray(items)?items.filter(function(item){return item&&typeof item==='object';}):[];
  }
  function idOf(item){return String(item.id==null?'':item.id);}
  function titleOf(item){return String(item.title==null?'':item.title);}
  function numeric(value,fallback,min,max){
    var n=Number(value);
    if(!Number.isFinite(n))n=fallback;
    return Math.max(min,Math.min(max,n));
  }
  function targetOf(item){return numeric(item.target,100,1,1000000);}
  function currentOf(item){return numeric(item.current,0,0,targetOf(item));}
  function unitOf(item){return String(item.unit==null?'%':item.unit);}
  function pctOf(item){return Math.round(currentOf(item)/targetOf(item)*100);}
  function dateOf(item){return String(item.deadline==null?'':item.deadline);}
  function sound(name){if(H.Sound&&typeof H.Sound.play==='function'){try{H.Sound.play(name);}catch(_){}}}
  function toast(message,type){if(H.Toast&&typeof H.Toast.show==='function'){try{H.Toast.show(message,2400,type||'info');}catch(_){}}}
  function ensureStyles(){
    if(document.getElementById(STYLE_ID))return;
    var style=document.createElement('style');style.id=STYLE_ID;
    style.textContent=[
      '.hgw-root{width:100%;height:100%;min-height:0;box-sizing:border-box;color:var(--text);font:inherit}',
      '.hgw-workspace{display:grid;grid-template-columns:minmax(205px,235px) minmax(360px,1fr) minmax(235px,275px);grid-template-areas:"navigation goals details";gap:10px;width:100%;height:100%;min-height:0;box-sizing:border-box}',
      '.hgw-panel{min-width:0;min-height:0;overflow:auto;box-sizing:border-box;padding:13px;border:1px solid rgba(0,220,255,.2);border-radius:14px;background:linear-gradient(155deg,rgba(8,24,46,.94),rgba(7,14,30,.9));box-shadow:inset 0 1px 0 rgba(255,255,255,.035)}',
      '.hgw-nav{grid-area:navigation;display:flex;flex-direction:column;gap:12px}.hgw-center{grid-area:goals;display:flex;flex-direction:column;gap:12px}.hgw-details{grid-area:details;display:flex;flex-direction:column;gap:12px}',
      '.hgw-brand{display:flex;gap:10px;align-items:center;padding:2px 2px 11px;border-bottom:1px solid rgba(255,215,0,.2)}.hgw-mark{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:13px;background:linear-gradient(145deg,rgba(255,205,70,.23),rgba(0,215,255,.12));border:1px solid rgba(255,215,0,.35);font-size:21px}',
      '.hgw-title{font-size:14px;font-weight:850;line-height:1.35}.hgw-muted{font-size:11px;line-height:1.5;opacity:.7}.hgw-label{font-size:9px;font-weight:850;letter-spacing:.13em;text-transform:uppercase;opacity:.66}',
      '.hgw-field{width:100%;min-width:0;box-sizing:border-box;border:1px solid rgba(0,220,255,.26);border-radius:10px;background:rgba(0,9,24,.75);color:inherit;padding:10px 11px;font:inherit;font-size:12px;outline:none}.hgw-field:focus{border-color:var(--accent);box-shadow:0 0 0 2px rgba(0,220,255,.12)}',
      '.hgw-form{display:grid;grid-template-columns:minmax(0,1fr) 42px;gap:6px}.hgw-form-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(74px,.48fr);gap:6px}',
      '.hgw-btn{border:1px solid rgba(0,220,255,.3);border-radius:10px;background:rgba(0,220,255,.08);color:inherit;min-height:38px;padding:8px 10px;cursor:pointer;font:inherit;font-size:11px;font-weight:750}.hgw-btn:hover{border-color:rgba(0,220,255,.62);background:rgba(0,220,255,.14)}.hgw-btn:focus-visible,.hgw-select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.hgw-btn.primary{background:linear-gradient(120deg,rgba(0,185,220,.25),rgba(160,105,235,.2));border-color:rgba(0,220,255,.48)}.hgw-btn.danger{border-color:rgba(255,100,115,.38);background:rgba(255,70,90,.08)}',
      '.hgw-list{display:flex;flex-direction:column;gap:7px;min-height:0}.hgw-choice{display:flex;flex-direction:column;gap:8px;width:100%;min-width:0;text-align:left;border:1px solid transparent;border-radius:11px;background:rgba(255,255,255,.035);color:inherit;padding:10px;cursor:pointer;font:inherit}.hgw-choice[aria-pressed=true]{border-color:rgba(0,220,255,.4);background:linear-gradient(110deg,rgba(0,220,255,.14),rgba(160,110,240,.09))}.hgw-choice[hidden]{display:none!important}.hgw-choice-title{font-size:11px;font-weight:800;line-height:1.4;overflow-wrap:anywhere}.hgw-choice-meta{display:flex;justify-content:space-between;gap:6px;font-size:9px;opacity:.72}.hgw-progress{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;border:1px solid rgba(0,220,255,.12)}.hgw-progress>span{display:block;height:100%;background:linear-gradient(90deg,var(--accent),#59e5b3);border-radius:inherit}',
      '.hgw-heading{display:flex;flex-direction:column;gap:4px;padding:2px 2px 8px;border-bottom:1px solid rgba(0,220,255,.13)}.hgw-heading h2{margin:0;font-size:18px;line-height:1.3}.hgw-heading p{margin:0;font-size:10px;opacity:.66}',
      '.hgw-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.hgw-stat{padding:10px;border:1px solid rgba(0,220,255,.16);border-radius:11px;background:rgba(0,220,255,.055);min-width:0}.hgw-stat strong{display:block;font-size:19px;color:var(--accent);font-variant-numeric:tabular-nums}.hgw-stat span{display:block;font-size:9px;opacity:.68;margin-top:3px;line-height:1.35}',
      '.hgw-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-height:0}.hgw-card{min-width:0;padding:12px;border:1px solid rgba(0,220,255,.16);border-radius:12px;background:rgba(255,255,255,.025)}.hgw-card[hidden]{display:none!important}.hgw-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.hgw-card-head strong{font-size:12px;line-height:1.4;overflow-wrap:anywhere}.hgw-card-percent{font-size:11px;font-weight:850;color:var(--accent);white-space:nowrap}.hgw-card-foot{display:flex;justify-content:space-between;gap:6px;margin-top:8px;font-size:9px;opacity:.68}',
      '.hgw-detail-title{font-size:15px;font-weight:850;line-height:1.4;overflow-wrap:anywhere;margin:4px 0}.hgw-detail-stat{padding:10px;border-radius:10px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07)}.hgw-detail-stat strong{display:block;font-size:18px;color:var(--accent)}.hgw-detail-stat span{font-size:9px;opacity:.68}.hgw-detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}.hgw-feedback{min-height:18px;font-size:10px;line-height:1.4;opacity:.78}.hgw-empty{padding:22px 10px;border:1px dashed rgba(0,220,255,.2);border-radius:12px;text-align:center;font-size:11px;line-height:1.5;opacity:.74}',
      '@media(max-width:980px){.hgw-workspace{grid-template-columns:minmax(175px,205px) minmax(300px,1fr) minmax(205px,235px);gap:7px}.hgw-panel{padding:10px}}',
      '@media(max-width:760px){.hgw-workspace{grid-template-columns:minmax(0,1fr);grid-template-areas:"navigation" "goals" "details";height:auto;min-height:0;overflow:visible}.hgw-panel{overflow:visible}.hgw-nav{min-height:210px}.hgw-center{min-height:280px}.hgw-details{min-height:180px}.hgw-list{max-height:230px;overflow:auto}.hgw-cards{grid-template-columns:minmax(0,1fr)}}',
      '@media(max-width:430px){.hgw-summary{gap:5px}.hgw-stat{padding:8px}.hgw-stat strong{font-size:17px}}',
      '@media(prefers-reduced-motion:reduce){.hgw-workspace *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}'
    ].join('');
    document.head.appendChild(style);
  }
  function render(root,feedback){
    if(!root||!root.isConnected)return;
    var goals=allGoals();
    var active=goals.find(function(item){return idOf(item)===selectedId;})||goals[0]||null;
    selectedId=active?idOf(active):null;
    var activeGoals=goals.filter(function(item){return currentOf(item)<targetOf(item);}).length;
    var completeGoals=goals.length-activeGoals;
    var avg=goals.length?Math.round(goals.reduce(function(sum,item){return sum+pctOf(item);},0)/goals.length):0;
    var listMarkup=goals.map(function(item){
      var id=idOf(item),title=titleOf(item),pct=pctOf(item);
      return '<button type="button" class="hgw-choice" data-goal-select="'+esc(id)+'" data-goal-name="'+esc(title.toLocaleLowerCase())+'" aria-pressed="'+String(id===selectedId)+'">'+
        '<span class="hgw-choice-title">'+esc(title)+'</span><span class="hgw-progress" aria-hidden="true"><span style="width:'+pct+'%"></span></span>'+
        '<span class="hgw-choice-meta"><span>'+currentOf(item)+' / '+targetOf(item)+' '+esc(unitOf(item))+'</span><span>'+pct+'%</span></span></button>';
    }).join('');
    var cards=goals.map(function(item){
      var id=idOf(item),pct=pctOf(item),deadline=dateOf(item);
      return '<article class="hgw-card" data-goal-card="'+esc(id)+'" data-goal-name="'+esc(titleOf(item).toLocaleLowerCase())+'">'+
        '<div class="hgw-card-head"><strong>'+esc(titleOf(item))+'</strong><span class="hgw-card-percent">'+pct+'%</span></div>'+
        '<div class="hgw-progress" style="margin-top:11px" role="progressbar" aria-label="'+esc(titleOf(item))+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></div>'+
        '<div class="hgw-card-foot"><span>'+currentOf(item)+' / '+targetOf(item)+' '+esc(unitOf(item))+'</span><span>'+(deadline?'Bis '+esc(deadline):'Ohne Frist')+'</span></div>'+
        '<button type="button" class="hgw-btn" data-goal-select="'+esc(id)+'" aria-pressed="'+String(id===selectedId)+'" style="margin-top:8px;width:100%">Details ansehen</button></article>';
    }).join('');
    var details='';
    if(active){
      details='<div><div class="hgw-label">Ausgewähltes Ziel</div><h3 class="hgw-detail-title" data-goal-detail-title>'+esc(titleOf(active))+'</h3></div>'+
        '<div class="hgw-detail-grid"><div class="hgw-detail-stat"><strong>'+pctOf(active)+'%</strong><span>Fortschritt</span></div><div class="hgw-detail-stat"><strong>'+currentOf(active)+'</strong><span>'+esc(unitOf(active))+' erreicht</span></div></div>'+
        '<div><div class="hgw-row-head"><span class="hgw-label">Fortschritt ändern</span><span class="hgw-muted">Ziel: '+targetOf(active)+' '+esc(unitOf(active))+'</span></div>'+
        '<form data-goal-progress-form><input class="hgw-field" data-goal-current type="number" min="0" max="'+targetOf(active)+'" step="any" value="'+currentOf(active)+'" aria-label="Erreichter Fortschritt">'+
        '<button class="hgw-btn primary" type="submit" style="width:100%;margin-top:7px">Fortschritt speichern</button></form></div>'+
        '<div><div class="hgw-label">Frist</div><p class="hgw-muted">'+(dateOf(active)?esc(dateOf(active)):'Keine Frist festgelegt')+'</p></div>'+
        '<button type="button" class="hgw-btn danger" data-goal-delete="'+esc(idOf(active))+'">Ziel löschen</button>';
    }else details='<div class="hgw-empty">Lege links dein erstes Ziel an. Hier erscheinen Fortschritt, Frist und Details.</div>';
    root.innerHTML='<div class="hgw-workspace" data-goals-workspace>'+
      '<aside class="hgw-panel hgw-nav" data-goals-area="navigation" aria-label="Ziele und Navigation">'+
        '<div class="hgw-brand"><div class="hgw-mark" aria-hidden="true">🎯</div><div><div class="hgw-title">HalDo Goals Pro</div><div class="hgw-muted">Deine Vorhaben · lokal gespeichert</div></div></div>'+
        '<div><label class="hgw-label" for="hgw-search">Ziel finden</label><input id="hgw-search" class="hgw-field" data-goal-search type="search" placeholder="Suchen …" value="'+esc(searchTerm)+'"></div>'+
        '<div><div class="hgw-label">Neues Ziel</div><form data-goal-form>'+
          '<input class="hgw-field" data-goal-title maxlength="100" placeholder="Titel deines Ziels" aria-label="Titel deines Ziels" required>'+
          '<div class="hgw-form-grid" style="margin-top:6px"><input class="hgw-field" data-goal-target type="number" min="1" max="1000000" step="any" value="100" aria-label="Zielwert" required><input class="hgw-field" data-goal-unit maxlength="16" value="%" aria-label="Einheit"></div>'+
          '<input class="hgw-field" data-goal-deadline type="date" aria-label="Frist" style="margin-top:6px">'+
          '<button class="hgw-btn primary" type="submit" style="width:100%;margin-top:6px">+ Ziel anlegen</button></form></div>'+
        '<div class="hgw-feedback" data-goal-feedback aria-live="polite">'+esc(feedback||'Deine Ziele bleiben in diesem Browser.')+'</div>'+
        '<div class="hgw-label">Gespeicherte Ziele · '+goals.length+'</div>'+
        '<div class="hgw-list" data-goal-list>'+(listMarkup||'<div class="hgw-empty">Noch keine Ziele vorhanden.</div>')+'</div>'+
      '</aside>'+
      '<main class="hgw-panel hgw-center" data-goals-area="overview">'+
        '<div class="hgw-heading"><p>DEIN PERSÖNLICHER ARBEITSBEREICH</p><h2>Ziele und Fortschritt</h2><span class="hgw-muted">Dokumentiere deinen eigenen Fortschritt – Schritt für Schritt.</span></div>'+
        '<div class="hgw-summary"><div class="hgw-stat"><strong>'+goals.length+'</strong><span>Gesamtziele</span></div><div class="hgw-stat"><strong>'+activeGoals+'</strong><span>In Arbeit</span></div><div class="hgw-stat"><strong>'+avg+'%</strong><span>Ø Fortschritt</span></div></div>'+
        '<div class="hgw-cards" data-goal-cards>'+(cards||'<div class="hgw-empty">Deine Zielkarten erscheinen hier, sobald du ein Ziel angelegt hast.</div>')+'</div>'+
        '<div class="hgw-muted" data-goal-no-match hidden>Kein passendes Ziel gefunden.</div>'+
      '</main>'+
      '<aside class="hgw-panel hgw-details" data-goals-area="details" aria-label="Zieldetails und Fortschritt">'+
        '<div><div class="hgw-label">Dein Fokus</div><h3 class="hgw-detail-title">Ein Schritt nach dem anderen</h3><p class="hgw-muted">'+completeGoals+' von '+goals.length+' Zielen abgeschlossen.</p></div>'+
        '<div data-goal-details>'+details+'</div>'+
      '</aside></div>';
    root.querySelector('[data-goal-search]').addEventListener('input',function(){
      searchTerm=this.value;
      var term=searchTerm.trim().toLocaleLowerCase();
      root.querySelectorAll('[data-goal-name]').forEach(function(node){node.hidden=!!term&&!String(node.getAttribute('data-goal-name')||'').includes(term);});
      root.querySelector('[data-goal-no-match]').hidden=!term||goals.some(function(item){return titleOf(item).toLocaleLowerCase().includes(term);});
    });
    root.querySelector('[data-goal-form]').addEventListener('submit',function(event){
      event.preventDefault();
      var title=root.querySelector('[data-goal-title]').value.trim().slice(0,100);
      var target=Number(root.querySelector('[data-goal-target]').value);
      var unit=root.querySelector('[data-goal-unit]').value.trim().slice(0,16)||'%';
      var deadline=root.querySelector('[data-goal-deadline]').value||null;
      if(!title||!Number.isFinite(target)||target<1||target>1000000){
        toast('Bitte einen Titel und einen Zielwert zwischen 1 und 1.000.000 eingeben.','error');return;
      }
      try{
        var created=H.Goals.add(title,{target:target,current:0,unit:unit,deadline:deadline});
        if(!created||!allGoals().some(function(item){return idOf(item)===idOf(created);}))throw new Error('Der Browser-Speicher hat das neue Ziel nicht bestätigt.');
        selectedId=idOf(created);searchTerm='';sound('success');render(root,'Ziel angelegt und gespeichert.');
      }catch(error){toast('Ziel konnte nicht gespeichert werden: '+(error&&error.message||error),'error');}
    });
    root.querySelectorAll('[data-goal-select]').forEach(function(button){
      button.addEventListener('click',function(){selectedId=button.getAttribute('data-goal-select');render(root);});
    });
    var progressForm=root.querySelector('[data-goal-progress-form]');
    if(progressForm)progressForm.addEventListener('submit',function(event){
      event.preventDefault();
      var id=progressForm.getAttribute('data-goal-id')||selectedId;
      var entry=allGoals().find(function(item){return idOf(item)===id;});
      var current=Number(root.querySelector('[data-goal-current]').value);
      if(!entry||!Number.isFinite(current)||current<0){toast('Bitte einen gültigen Fortschritt von mindestens 0 eingeben.','error');return;}
      try{
        var allItems=allGoals();
        var editable=allItems.find(function(item){return idOf(item)===id;});
        if(!editable)throw new Error('Das Ziel wurde nicht gefunden.');
        var normalizedTarget=targetOf(editable);
        var nextValue=Math.min(current,normalizedTarget);
        editable.target=normalizedTarget;
        editable.current=nextValue;
        if(editable.unit==null)editable.unit='%';
        H.Store.set('haldo_goals_v1',allItems);
        var stored=allGoals().find(function(item){return idOf(item)===id;});
        if(!stored||targetOf(stored)!==normalizedTarget||currentOf(stored)!==nextValue)throw new Error('Der Browser-Speicher hat den Fortschritt nicht bestätigt.');
        selectedId=id;sound('success');render(root,'Fortschritt gespeichert.');
      }catch(error){toast('Fortschritt konnte nicht gespeichert werden: '+(error&&error.message||error),'error');}
    });
    var del=root.querySelector('[data-goal-delete]');
    if(del)del.addEventListener('click',function(){
      var id=del.getAttribute('data-goal-delete');
      if(!window.confirm('Dieses Ziel wirklich löschen?'))return;
      try{
        H.Goals.remove(id);
        if(allGoals().some(function(item){return idOf(item)===id;}))throw new Error('Das Löschen wurde im Speicher nicht bestätigt.');
        selectedId=null;sound('tap');render(root,'Ziel gelöscht.');
      }catch(error){toast('Ziel konnte nicht gelöscht werden: '+(error&&error.message||error),'error');}
    });
  }
  function windowOptions(){
    return {w:Math.max(240,Math.min(1180,window.innerWidth-20)),h:Math.max(360,Math.min(780,window.innerHeight-80))};
  }
  function placeWindow(id){
    var win=document.getElementById(id);
    if(!win)return;
    var maxLeft=Math.max(0,window.innerWidth-win.offsetWidth);
    var maxTop=Math.max(0,window.innerHeight-win.offsetHeight);
    win.style.left=Math.max(0,Math.min(maxLeft,(window.innerWidth-win.offsetWidth)/2))+'px';
    win.style.top=Math.max(0,Math.min(maxTop,Math.max(56,(window.innerHeight-win.offsetHeight)/2)))+'px';
  }
  H.Goals.open=function(){
    ensureStyles();sequence++;
    var rootId='hgw-root-'+Date.now()+'-'+sequence;
    var id=H.Win.open('🎯 HalDo Goals Pro','<div class="hgw-root" id="'+rootId+'"></div>',windowOptions());
    placeWindow(id);
    window.setTimeout(function(){var root=document.getElementById(rootId);if(root&&root.isConnected)render(root);},80);
    return id;
  };
  H.Goals.workspaceVersion='1.0.0';
  console.info('[HalDo Goals] Drei-Zonen-Arbeitsbereich bereit; haldo_goals_v1 bleibt unverändert.');
})(window,document);

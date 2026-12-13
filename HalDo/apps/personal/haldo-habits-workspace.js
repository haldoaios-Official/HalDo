/* HalDo Habits — three-zone workspace
 * Keeps the existing haldo_habits_v1 storage schema and public API.
 * User-provided text is rendered as text, never as executable markup.
 */
(function(window, document){
  'use strict';
  var H=window.HalDo;
  if(!H||!H.Habits||!H.Win||typeof H.Habits.open!=='function'){
    console.warn('[HalDo Habits] Existing Habits API is unavailable; legacy route retained.');
    return;
  }
  var selectedId=null;
  var searchTerm='';
  var sequence=0;
  var STYLE_ID='haldo-habits-three-zone-style';

  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(char){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }
  function dateKey(date){
    return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  }
  function weekDays(){
    var today=new Date();
    var start=new Date(today.getFullYear(),today.getMonth(),today.getDate());
    var result=[];
    for(var offset=6;offset>=0;offset--){
      var day=new Date(start);
      day.setDate(day.getDate()-offset);
      result.push(day);
    }
    return result;
  }
  function getHabits(){
    var items=H.Habits.all();
    return Array.isArray(items)?items.filter(function(item){return item&&typeof item==='object';}):[];
  }
  function nameOf(habit){return String(habit.name==null?'':habit.name);}
  function iconOf(habit){return String(habit.icon||'⭐');}
  function idOf(habit){return String(habit.id==null?'':habit.id);}
  function checked(habit,key){
    return !!(habit.checks&&typeof habit.checks==='object'&&habit.checks[key]);
  }
  function totalChecks(habit){
    if(!habit.checks||typeof habit.checks!=='object')return 0;
    return Object.keys(habit.checks).filter(function(key){return !!habit.checks[key];}).length;
  }
  function streak(habit){
    var current=new Date();
    current=new Date(current.getFullYear(),current.getMonth(),current.getDate());
    var count=0;
    while(count<366&&checked(habit,dateKey(current))){
      count++;
      current.setDate(current.getDate()-1);
    }
    return count;
  }
  function sound(name){
    if(H.Sound&&typeof H.Sound.play==='function'){
      try{H.Sound.play(name);}catch(_){}
    }
  }
  function toast(message,type){
    if(H.Toast&&typeof H.Toast.show==='function'){
      try{H.Toast.show(message,2200,type||'info');}catch(_){}
    }
  }
  function ensureStyles(){
    if(document.getElementById(STYLE_ID))return;
    var style=document.createElement('style');
    style.id=STYLE_ID;
    style.textContent=[
      '.hbh-root{width:100%;height:100%;min-height:0;box-sizing:border-box;color:var(--text);font:inherit}',
      '.hbh-workspace{display:grid;grid-template-columns:minmax(205px,235px) minmax(360px,1fr) minmax(235px,275px);grid-template-areas:"navigation week details";gap:10px;width:100%;height:100%;min-height:0;box-sizing:border-box}',
      '.hbh-panel{min-width:0;min-height:0;overflow:auto;box-sizing:border-box;padding:13px;border:1px solid rgba(0,220,255,.2);border-radius:14px;background:linear-gradient(155deg,rgba(8,24,46,.94),rgba(7,14,30,.9));box-shadow:inset 0 1px 0 rgba(255,255,255,.035)}',
      '.hbh-nav{grid-area:navigation;display:flex;flex-direction:column;gap:12px}',
      '.hbh-center{grid-area:week;display:flex;flex-direction:column;gap:12px}',
      '.hbh-details{grid-area:details;display:flex;flex-direction:column;gap:12px}',
      '.hbh-brand{display:flex;gap:10px;align-items:center;padding:2px 2px 11px;border-bottom:1px solid rgba(255,215,0,.2)}',
      '.hbh-brand-mark{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:13px;background:linear-gradient(145deg,rgba(255,205,70,.23),rgba(0,215,255,.12));border:1px solid rgba(255,215,0,.35);font-size:21px}',
      '.hbh-brand-title{font-size:14px;font-weight:850;line-height:1.35}.hbh-muted{font-size:11px;line-height:1.5;opacity:.7}',
      '.hbh-label{font-size:9px;font-weight:850;letter-spacing:.13em;text-transform:uppercase;opacity:.66}',
      '.hbh-field{width:100%;min-width:0;box-sizing:border-box;border:1px solid rgba(0,220,255,.26);border-radius:10px;background:rgba(0,9,24,.75);color:inherit;padding:10px 11px;font:inherit;font-size:12px;outline:none}',
      '.hbh-field:focus{border-color:var(--accent);box-shadow:0 0 0 2px rgba(0,220,255,.12)}',
      '.hbh-form{display:grid;grid-template-columns:minmax(0,1fr) 42px;gap:6px}',
      '.hbh-btn{border:1px solid rgba(0,220,255,.3);border-radius:10px;background:rgba(0,220,255,.08);color:inherit;min-height:38px;padding:8px 10px;cursor:pointer;font:inherit;font-size:11px;font-weight:750}',
      '.hbh-btn:hover{border-color:rgba(0,220,255,.62);background:rgba(0,220,255,.14)}.hbh-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}',
      '.hbh-btn.primary{background:linear-gradient(120deg,rgba(0,185,220,.25),rgba(160,105,235,.2));border-color:rgba(0,220,255,.48)}',
      '.hbh-btn.danger{border-color:rgba(255,100,115,.38);background:rgba(255,70,90,.08)}',
      '.hbh-habit-list{display:flex;flex-direction:column;gap:6px;min-height:0}',
      '.hbh-habit-choice{display:flex;align-items:center;gap:8px;width:100%;min-width:0;text-align:left;border:1px solid transparent;border-radius:10px;background:rgba(255,255,255,.035);color:inherit;padding:9px;cursor:pointer;font:inherit;font-size:11px}',
      '.hbh-habit-choice[aria-pressed=true]{border-color:rgba(0,220,255,.4);background:linear-gradient(110deg,rgba(0,220,255,.14),rgba(160,110,240,.09))}',
      '.hbh-habit-icon{display:grid;place-items:center;flex:0 0 28px;width:28px;height:28px;border-radius:8px;background:rgba(255,255,255,.06);font-size:15px}',
      '.hbh-habit-name{min-width:0;overflow-wrap:anywhere;line-height:1.4}',
      '.hbh-heading{display:flex;flex-direction:column;gap:4px;padding:2px 2px 8px;border-bottom:1px solid rgba(0,220,255,.13)}',
      '.hbh-heading h2{margin:0;font-size:18px;line-height:1.3}.hbh-heading p{margin:0;font-size:10px;opacity:.66}',
      '.hbh-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}',
      '.hbh-stat{padding:10px;border:1px solid rgba(0,220,255,.16);border-radius:11px;background:rgba(0,220,255,.055);min-width:0}',
      '.hbh-stat strong{display:block;font-size:19px;color:var(--accent);font-variant-numeric:tabular-nums}.hbh-stat span{display:block;font-size:9px;opacity:.68;margin-top:3px;line-height:1.35}',
      '.hbh-week-list{display:flex;flex-direction:column;gap:8px;min-height:0}',
      '.hbh-week-row{padding:11px;border:1px solid rgba(0,220,255,.16);border-radius:12px;background:rgba(255,255,255,.025);min-width:0}',
      '.hbh-week-row[hidden],.hbh-habit-choice[hidden]{display:none!important}',
      '.hbh-row-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}',
      '.hbh-row-select{min-width:0;display:flex;align-items:center;gap:7px;text-align:left;border:0;background:transparent;color:inherit;padding:2px;cursor:pointer;font:inherit;font-size:12px;font-weight:800}',
      '.hbh-row-select span:last-child{overflow-wrap:anywhere}',
      '.hbh-streak{flex:0 0 auto;font-size:10px;color:#ffc857}',
      '.hbh-day-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}',
      '.hbh-day{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;min-height:48px;padding:5px 2px;border:1px solid rgba(0,220,255,.19);border-radius:8px;background:rgba(0,220,255,.035);color:inherit;cursor:pointer;font:inherit}',
      '.hbh-day[aria-pressed=true]{background:linear-gradient(145deg,rgba(0,220,255,.24),rgba(0,170,140,.13));border-color:rgba(0,240,190,.58);color:#eafff8}',
      '.hbh-day-label{font-size:9px;opacity:.68}.hbh-day-value{font-size:15px;font-weight:850;line-height:1}',
      '.hbh-day:focus-visible,.hbh-row-select:focus-visible,.hbh-habit-choice:focus-visible{outline:2px solid var(--accent);outline-offset:2px}',
      '.hbh-detail-title{font-size:15px;font-weight:850;line-height:1.4;overflow-wrap:anywhere;margin:4px 0}',
      '.hbh-detail-icon{display:grid;place-items:center;width:54px;height:54px;border-radius:16px;background:linear-gradient(145deg,rgba(255,210,90,.18),rgba(0,220,255,.1));border:1px solid rgba(255,210,90,.32);font-size:27px}',
      '.hbh-detail-stats{display:grid;grid-template-columns:1fr 1fr;gap:7px}',
      '.hbh-detail-stat{padding:10px;border-radius:10px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07)}',
      '.hbh-detail-stat strong{display:block;font-size:18px;color:var(--accent)}.hbh-detail-stat span{font-size:9px;opacity:.68}',
      '.hbh-progress{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;border:1px solid rgba(0,220,255,.12)}',
      '.hbh-progress>span{display:block;height:100%;background:linear-gradient(90deg,var(--accent),#59e5b3);border-radius:inherit}',
      '.hbh-feedback{min-height:18px;font-size:10px;line-height:1.4;opacity:.78}',
      '.hbh-empty{padding:22px 10px;border:1px dashed rgba(0,220,255,.2);border-radius:12px;text-align:center;font-size:11px;line-height:1.5;opacity:.74}',
      '@media(max-width:980px){.hbh-workspace{grid-template-columns:minmax(175px,205px) minmax(300px,1fr) minmax(205px,235px);gap:7px}.hbh-panel{padding:10px}}',
      '@media(max-width:760px){.hbh-workspace{grid-template-columns:minmax(0,1fr);grid-template-areas:"navigation" "week" "details";height:auto;min-height:0;overflow:visible}.hbh-panel{overflow:visible}.hbh-nav{min-height:210px}.hbh-center{min-height:280px}.hbh-details{min-height:180px}.hbh-habit-list{max-height:230px;overflow:auto}.hbh-week-list{max-height:none}}',
      '@media(max-width:430px){.hbh-summary{gap:5px}.hbh-stat{padding:8px}.hbh-stat strong{font-size:17px}.hbh-day-grid{gap:3px}.hbh-day{min-height:44px}.hbh-week-row{padding:8px}}',
      '@media(prefers-reduced-motion:reduce){.hbh-workspace *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}'
    ].join('');
    document.head.appendChild(style);
  }
  function render(root,feedback){
    if(!root||!root.isConnected)return;
    var habits=getHabits();
    var days=weekDays();
    var today=dateKey(new Date());
    var active=habits.find(function(item){return idOf(item)===selectedId;})||habits[0]||null;
    selectedId=active?idOf(active):null;
    var doneToday=habits.filter(function(item){return checked(item,today);}).length;
    var totalWeek=habits.reduce(function(total,item){
      return total+days.filter(function(day){return checked(item,dateKey(day));}).length;
    },0);
    var listMarkup=habits.map(function(item){
      var id=idOf(item),name=nameOf(item),icon=iconOf(item);
      return '<button type="button" class="hbh-habit-choice" data-habit-select="'+esc(id)+'" data-habit-name="'+esc(name.toLocaleLowerCase())+'" aria-pressed="'+String(id===selectedId)+'">'+
        '<span class="hbh-habit-icon">'+esc(icon)+'</span><span class="hbh-habit-name">'+esc(name)+'</span></button>';
    }).join('');
    var weekMarkup=habits.map(function(item){
      var id=idOf(item),name=nameOf(item),icon=iconOf(item);
      var buttons=days.map(function(day){
        var key=dateKey(day),isDone=checked(item,key);
        var label=day.toLocaleDateString('de-DE',{weekday:'short'});
        var dateLabel=day.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'});
        var aria=name+' – '+day.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})+' – '+(isDone?'erledigt':'offen');
        return '<button type="button" class="hbh-day" data-habit-check="'+esc(id)+'" data-date="'+esc(key)+'" aria-label="'+esc(aria)+'" aria-pressed="'+String(isDone)+'" title="'+esc(dateLabel)+'">'+
          '<span class="hbh-day-label">'+esc(label)+'</span><strong class="hbh-day-value">'+(isDone?'✓':'·')+'</strong></button>';
      }).join('');
      return '<article class="hbh-week-row" data-habit-week-row="'+esc(id)+'" data-habit-name="'+esc(name.toLocaleLowerCase())+'">'+
        '<div class="hbh-row-head"><button type="button" class="hbh-row-select" data-habit-select="'+esc(id)+'" aria-pressed="'+String(id===selectedId)+'"><span>'+esc(icon)+'</span><span>'+esc(name)+'</span></button>'+
        '<span class="hbh-streak">🔥 '+streak(item)+' Tage</span></div><div class="hbh-day-grid">'+buttons+'</div></article>';
    }).join('');
    var details='';
    if(active){
      var weekDone=days.filter(function(day){return checked(active,dateKey(day));}).length;
      var weekPercent=Math.round(weekDone/7*100);
      details='<div class="hbh-detail-icon" aria-hidden="true">'+esc(iconOf(active))+'</div>'+
        '<div><div class="hbh-label">Ausgewählte Gewohnheit</div><h3 class="hbh-detail-title" data-habit-detail-name>'+esc(nameOf(active))+'</h3></div>'+
        '<div class="hbh-detail-stats"><div class="hbh-detail-stat"><strong>'+streak(active)+'</strong><span>Aktuelle Serie</span></div><div class="hbh-detail-stat"><strong>'+totalChecks(active)+'</strong><span>Check-ins gesamt</span></div></div>'+
        '<div><div class="hbh-row-head"><span class="hbh-label">Diese Woche</span><strong>'+weekPercent+'%</strong></div><div class="hbh-progress" role="progressbar" aria-label="Wochenfortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+weekPercent+'"><span style="width:'+weekPercent+'%"></span></div><p class="hbh-muted">'+weekDone+' von 7 Tagen abgehakt.</p></div>'+
        '<button type="button" class="hbh-btn primary" data-habit-today="'+esc(idOf(active))+'" aria-pressed="'+String(checked(active,today))+'">'+(checked(active,today)?'✓ Heute erledigt':'Heute abhaken')+'</button>'+
        '<button type="button" class="hbh-btn danger" data-habit-delete="'+esc(idOf(active))+'">Gewohnheit löschen</button>';
    }else{
      details='<div class="hbh-empty">Lege links deine erste Gewohnheit an. Hier erscheinen dann Serie, Check-ins und Wochenfortschritt.</div>';
    }
    root.innerHTML='<div class="hbh-workspace" data-habits-workspace>'+
      '<aside class="hbh-panel hbh-nav" data-habits-area="navigation" aria-label="Gewohnheiten und Suche">'+
        '<div class="hbh-brand"><div class="hbh-brand-mark" aria-hidden="true">🔥</div><div><div class="hbh-brand-title">HalDo Habits Pro</div><div class="hbh-muted">Deine Routinen · lokal gespeichert</div></div></div>'+
        '<div><label class="hbh-label" for="hbh-search">Gewohnheit finden</label><input id="hbh-search" class="hbh-field" data-habit-search type="search" placeholder="Suchen …" value="'+esc(searchTerm)+'"></div>'+
        '<div><div class="hbh-label">Neue Gewohnheit</div><form class="hbh-form" data-habit-form><input class="hbh-field" data-habit-input maxlength="80" autocomplete="off" placeholder="z. B. Wasser trinken" aria-label="Name der neuen Gewohnheit" required><button class="hbh-btn primary" type="submit" aria-label="Gewohnheit hinzufügen">+</button></form></div>'+
        '<div class="hbh-row-head"><span class="hbh-label">Meine Routinen</span><strong data-habit-count>'+habits.length+'</strong></div>'+
        '<div class="hbh-habit-list" data-habit-list>'+(listMarkup||'<div class="hbh-empty">Noch keine Gewohnheiten vorhanden.</div>')+'</div>'+
        '<div class="hbh-feedback" data-habit-feedback aria-live="polite">'+esc(feedback||'Deine Einträge bleiben in diesem Browser.')+'</div>'+
      '</aside>'+
      '<main class="hbh-panel hbh-center" data-habits-area="week">'+
        '<div class="hbh-heading"><p>DEIN PERSÖNLICHER ARBEITSBEREICH</p><h2>Deine Woche im Überblick</h2><span class="hbh-muted">Tippe einen Wochentag an, um einen Check-in zu setzen oder zurückzunehmen.</span></div>'+
        '<div class="hbh-summary"><div class="hbh-stat"><strong>'+habits.length+'</strong><span>Routinen</span></div><div class="hbh-stat"><strong>'+doneToday+'</strong><span>Heute erledigt</span></div><div class="hbh-stat"><strong>'+totalWeek+'</strong><span>Check-ins diese Woche</span></div></div>'+
        '<div class="hbh-week-list" data-habit-week-list>'+(weekMarkup||'<div class="hbh-empty">Deine Wochenübersicht erscheint hier, sobald du eine Gewohnheit angelegt hast.</div>')+'</div>'+
        '<div class="hbh-muted" data-habit-no-match hidden>Keine passende Gewohnheit gefunden. Ändere deinen Suchbegriff.</div>'+
      '</main>'+
      '<aside class="hbh-panel hbh-details" data-habits-area="details" aria-label="Details und Fortschritt">'+
        '<div><div class="hbh-label">Dein Fortschritt</div><h3 class="hbh-detail-title">Im eigenen Rhythmus</h3><p class="hbh-muted">Kleine Schritte zählen. HalDo zeigt dir nur deine dokumentierten Check-ins.</p></div>'+
        '<div class="hbh-details-body" data-habit-details>'+details+'</div>'+
      '</aside>'+
      '</div>';
    var search=root.querySelector('[data-habit-search]');
    search.addEventListener('input',function(){
      searchTerm=search.value;
      var term=searchTerm.trim().toLocaleLowerCase();
      root.querySelectorAll('[data-habit-name]').forEach(function(node){
        node.hidden=!!term&&!String(node.getAttribute('data-habit-name')||'').includes(term);
      });
      var matches=habits.some(function(item){return nameOf(item).toLocaleLowerCase().includes(term);});
      root.querySelector('[data-habit-no-match]').hidden=!term||matches;
    });
    root.querySelector('[data-habit-form]').addEventListener('submit',function(event){
      event.preventDefault();
      var input=root.querySelector('[data-habit-input]');
      var name=input.value.trim().slice(0,80);
      if(!name)return;
      try{
        var created=H.Habits.add(name);
        if(!created||!getHabits().some(function(item){return idOf(item)===idOf(created);})){
          throw new Error('Der Browser-Speicher hat den Eintrag nicht bestätigt.');
        }
        selectedId=idOf(created);
        searchTerm='';
        sound('success');
        render(root,'Gewohnheit angelegt und gespeichert.');
      }catch(error){
        toast('Gewohnheit konnte nicht gespeichert werden: '+(error&&error.message||error),'error');
        var feedback=root.querySelector('[data-habit-feedback]');
        if(feedback)feedback.textContent='Speichern fehlgeschlagen. Dein Eingabefeld bleibt erhalten.';
        input.focus();
      }
    });
    root.querySelectorAll('[data-habit-select]').forEach(function(button){
      button.addEventListener('click',function(){
        selectedId=button.getAttribute('data-habit-select');
        render(root);
      });
    });
    root.querySelectorAll('[data-habit-check]').forEach(function(button){
      button.addEventListener('click',function(){
        var id=button.getAttribute('data-habit-check');
        var key=button.getAttribute('data-date');
        try{
          var allItems=getHabits();
          var beforeItem=allItems.find(function(candidate){return idOf(candidate)===id;});
          if(!beforeItem)throw new Error('Die Gewohnheit wurde nicht gefunden.');
          var wasChecked=checked(beforeItem,key);
          if(!beforeItem.checks||typeof beforeItem.checks!=='object'||Array.isArray(beforeItem.checks))beforeItem.checks={};
          beforeItem.checks[key]=!wasChecked;
          H.Store.set('haldo_habits_v1',allItems);
          var savedItem=getHabits().find(function(candidate){return idOf(candidate)===id;});
          if(!savedItem||checked(savedItem,key)===wasChecked){
            throw new Error('Der Browser-Speicher hat den Check-in nicht bestätigt.');
          }
          selectedId=id;
          sound('tap');
          render(root,'Check-in aktualisiert.');
        }catch(error){
          toast('Check-in konnte nicht gespeichert werden: '+(error&&error.message||error),'error');
        }
      });
    });
    var todayButton=root.querySelector('[data-habit-today]');
    if(todayButton)todayButton.addEventListener('click',function(){
      var id=todayButton.getAttribute('data-habit-today');
      try{
        H.Habits.checkIn(id,today);
        selectedId=id;
        sound('tap');
        render(root,'Heutiger Check-in aktualisiert.');
      }catch(error){
        toast('Check-in konnte nicht gespeichert werden: '+(error&&error.message||error),'error');
      }
    });
    var deleteButton=root.querySelector('[data-habit-delete]');
    if(deleteButton)deleteButton.addEventListener('click',function(){
      var id=deleteButton.getAttribute('data-habit-delete');
      if(!window.confirm('Diese Gewohnheit wirklich löschen?'))return;
      try{
        H.Habits.remove(id);
        if(getHabits().some(function(item){return idOf(item)===id;})){
          throw new Error('Der Browser-Speicher hat das Löschen nicht bestätigt.');
        }
        selectedId=null;
        sound('tap');
        render(root,'Gewohnheit gelöscht.');
      }catch(error){
        toast('Gewohnheit konnte nicht gelöscht werden: '+(error&&error.message||error),'error');
      }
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
  H.Habits.open=function(){
    ensureStyles();
    sequence++;
    var rootId='hbh-root-'+Date.now()+'-'+sequence;
    var windowId=H.Win.open('🔥 HalDo Habits Pro','<div class="hbh-root" id="'+rootId+'"></div>',windowOptions());
    placeWindow(windowId);
    window.setTimeout(function(){
      var root=document.getElementById(rootId);
      if(root&&root.isConnected)render(root);
    },80);
    return windowId;
  };
  H.Habits.workspaceVersion='1.0.0';
  console.info('[HalDo Habits] Drei-Zonen-Arbeitsbereich bereit; haldo_habits_v1 bleibt unverändert.');
})(window,document);

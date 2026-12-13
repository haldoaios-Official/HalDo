/* HalDo Journal — three-zone timeline and detail workspace
 * Preserves haldo_journal_v1 and the existing write/remove/all APIs.
 * Existing and new personal text is rendered as text, never as HTML.
 */
(function(window,document){
  'use strict';
  var H=window.HalDo;
  if(!H||!H.Journal||!H.Win||typeof H.Journal.open!=='function'){
    console.warn('[HalDo Journal] Existing Journal API unavailable; legacy route retained.');
    return;
  }
  var selectedId=null,searchTerm='',mode='view',sequence=0;
  var STYLE_ID='haldo-journal-three-zone-style';
  var MOODS=['😊','😐','😢','😡','😴','🤩','😰','🥳'];
  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(char){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }
  function allEntries(){
    var items=H.Journal.all();
    return Array.isArray(items)?items.filter(function(item){return item&&typeof item==='object';}):[];
  }
  function idOf(item){return String(item.id==null?'':item.id);}
  function titleOf(item){return String(item.title==null?'':item.title);}
  function contentOf(item){return String(item.content==null?'':item.content);}
  function moodOf(item){return String(item.mood||'😊');}
  function timestampOf(item){
    var value=Number(item.ts);
    return Number.isFinite(value)&&value>0?value:0;
  }
  function dateText(item){
    var timestamp=timestampOf(item);
    if(!timestamp)return 'Datum nicht verfügbar';
    try{return new Date(timestamp).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'});}
    catch(_){return 'Datum nicht verfügbar';}
  }
  function sound(name){if(H.Sound&&typeof H.Sound.play==='function'){try{H.Sound.play(name);}catch(_){}}}
  function toast(message,type){if(H.Toast&&typeof H.Toast.show==='function'){try{H.Toast.show(message,2600,type||'info');}catch(_){}}}
  function ensureStyles(){
    if(document.getElementById(STYLE_ID))return;
    var style=document.createElement('style');style.id=STYLE_ID;
    style.textContent=[
      '.hjw-root{width:100%;height:100%;min-height:0;box-sizing:border-box;color:var(--text);font:inherit}',
      '.hjw-workspace{display:grid;grid-template-columns:minmax(205px,235px) minmax(360px,1fr) minmax(245px,290px);grid-template-areas:"navigation timeline details";gap:10px;width:100%;height:100%;min-height:0;box-sizing:border-box}',
      '.hjw-panel{min-width:0;min-height:0;overflow:auto;box-sizing:border-box;padding:13px;border:1px solid rgba(0,220,255,.2);border-radius:14px;background:linear-gradient(155deg,rgba(8,24,46,.94),rgba(7,14,30,.9));box-shadow:inset 0 1px 0 rgba(255,255,255,.035)}',
      '.hjw-nav{grid-area:navigation;display:flex;flex-direction:column;gap:12px}.hjw-center{grid-area:timeline;display:flex;flex-direction:column;gap:12px}.hjw-details{grid-area:details;display:flex;flex-direction:column;gap:12px}',
      '.hjw-brand{display:flex;gap:10px;align-items:center;padding:2px 2px 11px;border-bottom:1px solid rgba(255,215,0,.2)}.hjw-mark{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:13px;background:linear-gradient(145deg,rgba(255,205,70,.23),rgba(0,215,255,.12));border:1px solid rgba(255,215,0,.35);font-size:21px}',
      '.hjw-title{font-size:14px;font-weight:850;line-height:1.35}.hjw-muted{font-size:11px;line-height:1.5;opacity:.7}.hjw-label{font-size:9px;font-weight:850;letter-spacing:.13em;text-transform:uppercase;opacity:.66}',
      '.hjw-field{width:100%;min-width:0;box-sizing:border-box;border:1px solid rgba(0,220,255,.26);border-radius:10px;background:rgba(0,9,24,.75);color:inherit;padding:10px 11px;font:inherit;font-size:12px;outline:none}.hjw-field:focus{border-color:var(--accent);box-shadow:0 0 0 2px rgba(0,220,255,.12)}.hjw-field[type=search]{min-height:38px}.hjw-textarea{min-height:185px;resize:vertical;line-height:1.55}',
      '.hjw-btn{border:1px solid rgba(0,220,255,.3);border-radius:10px;background:rgba(0,220,255,.08);color:inherit;min-height:38px;padding:8px 10px;cursor:pointer;font:inherit;font-size:11px;font-weight:750}.hjw-btn:hover{border-color:rgba(0,220,255,.62);background:rgba(0,220,255,.14)}.hjw-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.hjw-btn.primary{background:linear-gradient(120deg,rgba(0,185,220,.25),rgba(160,105,235,.2));border-color:rgba(0,220,255,.48)}.hjw-btn.danger{border-color:rgba(255,100,115,.38);background:rgba(255,70,90,.08)}',
      '.hjw-heading{display:flex;flex-direction:column;gap:4px;padding:2px 2px 8px;border-bottom:1px solid rgba(0,220,255,.13)}.hjw-heading h2{margin:0;font-size:18px;line-height:1.3}.hjw-heading p{margin:0;font-size:10px;opacity:.66}',
      '.hjw-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.hjw-stat{padding:10px;border:1px solid rgba(0,220,255,.16);border-radius:11px;background:rgba(0,220,255,.055);min-width:0}.hjw-stat strong{display:block;font-size:19px;color:var(--accent);font-variant-numeric:tabular-nums}.hjw-stat span{display:block;font-size:9px;opacity:.68;margin-top:3px;line-height:1.35}',
      '.hjw-list{display:flex;flex-direction:column;gap:7px;min-height:0}.hjw-entry-choice{display:flex;align-items:flex-start;gap:9px;width:100%;min-width:0;text-align:left;border:1px solid transparent;border-radius:11px;background:rgba(255,255,255,.035);color:inherit;padding:10px;cursor:pointer;font:inherit}.hjw-entry-choice[aria-pressed=true]{border-color:rgba(0,220,255,.4);background:linear-gradient(110deg,rgba(0,220,255,.14),rgba(160,110,240,.09))}.hjw-entry-choice[hidden]{display:none!important}.hjw-entry-mood{display:grid;place-items:center;flex:0 0 32px;width:32px;height:32px;border-radius:10px;background:rgba(255,255,255,.06);font-size:17px}.hjw-entry-copy{min-width:0;display:flex;flex-direction:column;gap:3px}.hjw-entry-copy strong{font-size:11px;line-height:1.4;overflow-wrap:anywhere}.hjw-entry-copy small{font-size:9px;opacity:.65}.hjw-entry-preview{font-size:10px;line-height:1.4;opacity:.7;overflow-wrap:anywhere}',
      '.hjw-detail-title{font-size:15px;font-weight:850;line-height:1.4;overflow-wrap:anywhere;margin:4px 0}.hjw-detail-content{font-size:12px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;border:1px solid rgba(0,220,255,.15);border-radius:11px;background:rgba(255,255,255,.025);min-height:110px}.hjw-moods{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.hjw-mood{min-height:37px;border:1px solid rgba(0,220,255,.2);border-radius:9px;background:rgba(255,255,255,.035);color:inherit;cursor:pointer;font-size:18px}.hjw-mood[aria-pressed=true]{border-color:var(--accent);background:rgba(0,220,255,.16)}',
      '.hjw-feedback{min-height:18px;font-size:10px;line-height:1.4;opacity:.78}.hjw-empty{padding:22px 10px;border:1px dashed rgba(0,220,255,.2);border-radius:12px;text-align:center;font-size:11px;line-height:1.5;opacity:.74}.hjw-actions{display:flex;gap:6px;flex-wrap:wrap}',
      '@media(max-width:980px){.hjw-workspace{grid-template-columns:minmax(175px,205px) minmax(300px,1fr) minmax(210px,245px);gap:7px}.hjw-panel{padding:10px}}',
      '@media(max-width:760px){.hjw-workspace{grid-template-columns:minmax(0,1fr);grid-template-areas:"navigation" "timeline" "details";height:auto;min-height:0;overflow:visible}.hjw-panel{overflow:visible}.hjw-nav{min-height:170px}.hjw-center{min-height:290px}.hjw-details{min-height:210px}.hjw-list{max-height:300px;overflow:auto}}',
      '@media(max-width:430px){.hjw-summary{gap:5px}.hjw-stat{padding:8px}.hjw-stat strong{font-size:17px}}',
      '@media(prefers-reduced-motion:reduce){.hjw-workspace *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}'
    ].join('');
    document.head.appendChild(style);
  }
  function render(root,feedback){
    if(!root||!root.isConnected)return;
    var entries=allEntries();
    var active=entries.find(function(item){return idOf(item)===selectedId;})||entries[0]||null;
    if(mode!=='new'){selectedId=active?idOf(active):null;}
    var total=entries.length;
    var currentStreak=typeof H.Journal.streak==='function'?H.Journal.streak():0;
    var previewMarkup=entries.map(function(item){
      var id=idOf(item),title=titleOf(item)||'(Ohne Titel)',content=contentOf(item);
      var text=content.length>100?content.slice(0,100)+'…':content;
      return '<button type="button" class="hjw-entry-choice" data-journal-select="'+esc(id)+'" data-journal-search-text="'+esc((title+' '+content+' '+moodOf(item)).toLocaleLowerCase())+'" aria-pressed="'+String(mode==='view'&&id===selectedId)+'">'+
        '<span class="hjw-entry-mood">'+esc(moodOf(item))+'</span><span class="hjw-entry-copy"><strong>'+esc(title)+'</strong><small>'+esc(dateText(item))+'</small><span class="hjw-entry-preview">'+esc(text)+'</span></span></button>';
    }).join('');
    var details='';
    if(mode==='new'){
      details='<form data-journal-form>'+
        '<div><div class="hjw-label">Neuer Eintrag</div><h3 class="hjw-detail-title">Was möchtest du festhalten?</h3></div>'+
        '<label class="hjw-label" for="hjw-title">Titel</label><input id="hjw-title" class="hjw-field" data-journal-title maxlength="120" placeholder="Ein Titel (optional)">'+
        '<div><div class="hjw-label">Stimmung</div><div class="hjw-moods" data-journal-moods>'+MOODS.map(function(mood){return '<button type="button" class="hjw-mood" data-journal-mood="'+esc(mood)+'" aria-label="Stimmung '+esc(mood)+'" aria-pressed="'+String(mood==='😊')+'">'+esc(mood)+'</button>';}).join('')+'</div></div>'+
        '<label class="hjw-label" for="hjw-content">Dein Eintrag</label><textarea id="hjw-content" class="hjw-field hjw-textarea" data-journal-content maxlength="12000" placeholder="Schreib deine Gedanken auf …" required></textarea>'+
        '<div class="hjw-actions"><button class="hjw-btn primary" type="submit">Eintrag speichern</button><button type="button" class="hjw-btn" data-journal-cancel>Abbrechen</button></div></form>';
    }else if(active){
      var tags=Array.isArray(active.tags)?active.tags:[];
      details='<div class="hjw-entry-mood" style="width:54px;height:54px;font-size:27px">'+esc(moodOf(active))+'</div>'+
        '<div><div class="hjw-label">Ausgewählter Eintrag</div><h3 class="hjw-detail-title" data-journal-detail-title>'+esc(titleOf(active)||'(Ohne Titel)')+'</h3><div class="hjw-muted">'+esc(dateText(active))+'</div></div>'+
        '<div class="hjw-detail-content" data-journal-detail-content>'+esc(contentOf(active))+'</div>'+
        (tags.length?'<div class="hjw-muted">'+tags.map(function(tag){return '<span>'+esc(tag)+'</span>';}).join(' · ')+'</div>':'')+
        '<button type="button" class="hjw-btn danger" data-journal-delete="'+esc(idOf(active))+'">Eintrag löschen</button>';
    }else{
      details='<div class="hjw-empty">Wähle links oder in der Mitte einen Eintrag aus oder erstelle deinen ersten Journaleintrag.</div>';
    }
    root.innerHTML='<div class="hjw-workspace" data-journal-workspace>'+
      '<aside class="hjw-panel hjw-nav" data-journal-area="navigation" aria-label="Journal-Navigation">'+
        '<div class="hjw-brand"><div class="hjw-mark" aria-hidden="true">📓</div><div><div class="hjw-title">HalDo Journal Pro</div><div class="hjw-muted">Deine Gedanken · lokal gespeichert</div></div></div>'+
        '<div><label class="hjw-label" for="hjw-search">Einträge finden</label><input id="hjw-search" class="hjw-field" data-journal-search type="search" placeholder="Titel oder Text suchen …" value="'+esc(searchTerm)+'"></div>'+
        '<button type="button" class="hjw-btn primary" data-journal-new>+ Neuer Eintrag</button>'+
        '<div class="hjw-summary"><div class="hjw-stat"><strong>'+total+'</strong><span>Einträge</span></div><div class="hjw-stat"><strong>'+currentStreak+'</strong><span>Tage Streak</span></div><div class="hjw-stat"><strong>'+MOODS.length+'</strong><span>Stimmungen</span></div></div>'+
        '<div class="hjw-feedback" data-journal-feedback aria-live="polite">'+esc(feedback||'Deine Einträge bleiben in diesem Browser.')+'</div>'+
      '</aside>'+
      '<main class="hjw-panel hjw-center" data-journal-area="timeline">'+
        '<div class="hjw-heading"><p>DEIN PERSÖNLICHER ARBEITSBEREICH</p><h2>Dein Journal</h2><span class="hjw-muted">Deine Einträge chronologisch, deine Auswahl im rechten Detailbereich.</span></div>'+
        '<div class="hjw-list" data-journal-list>'+(previewMarkup||'<div class="hjw-empty">Noch keine Einträge. Schreibe deinen ersten Gedanken über „Neuer Eintrag“.</div>')+'</div>'+
        '<div class="hjw-muted" data-journal-no-match hidden>Keine passenden Einträge gefunden.</div>'+
      '</main>'+
      '<aside class="hjw-panel hjw-details" data-journal-area="details" aria-label="Journal-Detail und Editor">'+details+'</aside>'+
      '</div>';
    root.querySelector('[data-journal-search]').addEventListener('input',function(){
      searchTerm=this.value;
      var term=searchTerm.trim().toLocaleLowerCase();
      root.querySelectorAll('[data-journal-search-text]').forEach(function(node){
        node.hidden=!!term&&!String(node.getAttribute('data-journal-search-text')||'').includes(term);
      });
      root.querySelector('[data-journal-no-match]').hidden=!term||entries.some(function(item){
        return (titleOf(item)+' '+contentOf(item)+' '+moodOf(item)).toLocaleLowerCase().includes(term);
      });
    });
    root.querySelector('[data-journal-new]').addEventListener('click',function(){mode='new';render(root);});
    root.querySelectorAll('[data-journal-select]').forEach(function(button){
      button.addEventListener('click',function(){selectedId=button.getAttribute('data-journal-select');mode='view';render(root);});
    });
    if(mode==='new'){
      var chosenMood='😊';
      root.querySelectorAll('[data-journal-mood]').forEach(function(button){
        button.addEventListener('click',function(){
          chosenMood=button.getAttribute('data-journal-mood');
          root.querySelectorAll('[data-journal-mood]').forEach(function(item){item.setAttribute('aria-pressed',String(item===button));});
        });
      });
      root.querySelector('[data-journal-form]').addEventListener('submit',function(event){
        event.preventDefault();
        var title=root.querySelector('[data-journal-title]').value.trim().slice(0,120);
        var content=root.querySelector('[data-journal-content]').value.trim().slice(0,12000);
        if(!content){toast('Bitte schreibe zuerst einen Eintrag.','error');return;}
        try{
          var created=H.Journal.write(title,content,chosenMood,[]);
          var saved=allEntries().find(function(item){return idOf(item)===idOf(created);});
          if(!created||!saved)throw new Error('Der Browser-Speicher hat den neuen Eintrag nicht bestätigt.');
          selectedId=idOf(created);mode='view';searchTerm='';sound('success');render(root,'Eintrag gespeichert.');
        }catch(error){toast('Journal-Eintrag konnte nicht gespeichert werden: '+(error&&error.message||error),'error');}
      });
      root.querySelector('[data-journal-cancel]').addEventListener('click',function(){mode='view';render(root);});
    }
    var del=root.querySelector('[data-journal-delete]');
    if(del)del.addEventListener('click',function(){
      var id=del.getAttribute('data-journal-delete');
      if(!window.confirm('Diesen Journaleintrag wirklich löschen?'))return;
      try{
        H.Journal.remove(id);
        if(allEntries().some(function(item){return idOf(item)===id;}))throw new Error('Das Löschen wurde im Speicher nicht bestätigt.');
        selectedId=null;mode='view';sound('tap');render(root,'Eintrag gelöscht.');
      }catch(error){toast('Journal-Eintrag konnte nicht gelöscht werden: '+(error&&error.message||error),'error');}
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
  H.Journal.open=function(){
    ensureStyles();sequence++;
    var rootId='hjw-root-'+Date.now()+'-'+sequence;
    var id=H.Win.open('📓 HalDo Journal Pro','<div class="hjw-root" id="'+rootId+'"></div>',windowOptions());
    placeWindow(id);
    window.setTimeout(function(){var root=document.getElementById(rootId);if(root&&root.isConnected)render(root);},80);
    return id;
  };
  H.Journal.workspaceVersion='1.0.0';
  console.info('[HalDo Journal] Drei-Zonen-Arbeitsbereich bereit; haldo_journal_v1 bleibt unverändert.');
})(window,document);

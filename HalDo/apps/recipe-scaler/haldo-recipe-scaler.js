/* HalDo Rezept-Skalierung Pro — separate local-first recipe app on the existing Registry identity. */
(function(window,document){
  'use strict';
  var H=window.HalDo;
  if(!H||!H.Win||!H.Store||H.__recipeScalerPro)return;
  H.__recipeScalerPro=true;

  var STORE_KEY='haldo_recipe_scaler_v1';
  var LEGACY_KEY='haldo_v168_recipes';
  var MAX_RECIPES=200,MAX_INGREDIENTS=100;
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];});}
  function uid(prefix){return (prefix||'recipe')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);}
  function read(key,fallback){try{return H.Store.get(key,fallback);}catch(error){console.warn('[HalDo Recipe Scaler] read failed',error);return fallback;}}
  function validAmount(value){return typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000;}
  function cleanIngredient(item){
    if(!item||typeof item!=='object')return null;
    var name=typeof item.name==='string'?item.name.trim().slice(0,100):'';
    var amount;
    if(typeof item.amount==='number')amount=item.amount;
    else if(typeof item.amount==='string'&&item.amount.trim()!=='')amount=Number(item.amount);
    else return null;
    var unit=typeof item.unit==='string'?item.unit.trim().slice(0,32):'';
    if(!name||!validAmount(amount))return null;
    return {id:typeof item.id==='string'&&item.id.length<90?item.id:uid('ingredient'),name:name,amount:amount,unit:unit};
  }
  function cleanRecipe(item){
    if(!item||typeof item!=='object')return null;
    var id=typeof item.id==='string'&&item.id.length<90?item.id:uid('recipe');
    var name=typeof item.name==='string'?item.name.trim().slice(0,100):'';
    var servings=Number(item.baseServings);
    if(!name||!Number.isInteger(servings)||servings<1||servings>1000||!Array.isArray(item.ingredients)||!item.ingredients.length||item.ingredients.length>MAX_INGREDIENTS)return null;
    var ingredients=item.ingredients.map(cleanIngredient);
    if(!ingredients.length||ingredients.some(function(entry){return !entry;}))return null;
    return {id:id,name:name,baseServings:servings,ingredients:ingredients};
  }
  function sanitise(list){
    if(!Array.isArray(list))return [];
    var ids=new Set(),out=[];
    list.slice(0,MAX_RECIPES*2).forEach(function(item){
      var recipe=cleanRecipe(item);
      if(!recipe||ids.has(recipe.id)||out.length>=MAX_RECIPES)return;
      ids.add(recipe.id);out.push(recipe);
    });
    return out;
  }
  function write(list){
    try{
      if(typeof H.Store.set!=='function'||H.Store.set(STORE_KEY,list)!==true)throw new Error('Lokaler Speicher hat den Schreibvorgang nicht bestätigt.');
      return true;
    }catch(error){console.warn('[HalDo Recipe Scaler] save failed',error);return false;}
  }
  function loadRecipes(){
    var value=read(STORE_KEY,null);
    if(Array.isArray(value))return sanitise(value);
    var migrated=sanitise(read(LEGACY_KEY,[]));
    if(migrated.length)write(migrated);
    return migrated;
  }
  function format(value){return new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(value);}
  function downloadText(filename,content){
    var blob=new Blob([content],{type:'text/plain;charset=utf-8'});
    var url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();
    window.setTimeout(function(){URL.revokeObjectURL(url);},1500);
  }
  function installStyles(){
    if(document.getElementById('haldo-recipe-scaler-styles'))return;
    var style=document.createElement('style');style.id='haldo-recipe-scaler-styles';
    style.textContent=[
      '.hrecipe{display:grid;grid-template-columns:minmax(190px,250px) minmax(0,1fr);gap:12px;color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif;min-width:0}',
      '.hrecipe *{box-sizing:border-box}.hrecipe .panel,.hrecipe .hero{border:1px solid rgba(0,229,255,.19);border-radius:13px;padding:13px;background:rgba(5,20,42,.5);min-width:0}',
      '.hrecipe .hero{background:linear-gradient(120deg,rgba(0,150,210,.15),rgba(130,75,210,.12));margin-bottom:10px}.hrecipe h2{font-size:18px;margin:0 0 4px;color:var(--accent,#00e5ff)}',
      '.hrecipe .muted{font-size:11px;opacity:.7}.hrecipe .field{display:grid;gap:4px;margin:8px 0;min-width:0}.hrecipe label{font-size:11px;opacity:.75}',
      '.hrecipe input,.hrecipe button{font:inherit;color:inherit;min-width:0}.hrecipe input{width:100%;padding:9px;border:1px solid rgba(0,229,255,.22);border-radius:8px;background:#102033}',
      '.hrecipe button{padding:9px 11px;border:1px solid rgba(0,229,255,.28);border-radius:9px;background:rgba(0,150,210,.12);cursor:pointer}.hrecipe button.primary{background:linear-gradient(110deg,#00d8ef,#65aaff);color:#031320;border:0;font-weight:800}.hrecipe button.danger{border-color:rgba(255,100,120,.4);color:#ffb6c0}',
      '.hrecipe .list{display:grid;gap:7px}.hrecipe .recipe-choice{width:100%;text-align:left;overflow-wrap:anywhere}.hrecipe .recipe-choice[aria-pressed=true]{border-color:var(--accent,#00e5ff);background:rgba(0,180,220,.15)}',
      '.hrecipe .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.hrecipe .ingredient{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(80px,.65fr) minmax(68px,.55fr) auto;gap:7px;align-items:end;margin:8px 0}',
      '.hrecipe table{width:100%;border-collapse:collapse;margin:10px 0}.hrecipe th,.hrecipe td{text-align:left;padding:8px;border-bottom:1px solid rgba(0,229,255,.13);overflow-wrap:anywhere}',
      '.hrecipe .stat{padding:9px;border:1px solid rgba(0,229,255,.18);border-radius:9px;min-width:90px}.hrecipe .status{min-height:18px;margin-top:8px;font-size:11px;color:#8fffd0}.hrecipe .status.error{color:#ff9eae}',
      '@media(max-width:680px){.hrecipe{grid-template-columns:minmax(0,1fr)}.hrecipe .ingredient{grid-template-columns:minmax(0,1fr) minmax(0,.8fr)}.hrecipe .ingredient .ingredient-name{grid-column:1/-1}.hrecipe .row>*{max-width:100%}}'
    ].join('');
    document.head.appendChild(style);
  }
  function open(){
    installStyles();
    var id='haldo-recipe-scaler-'+uid();
    H.Win.open('🥣 HalDo Rezept-Skalierung Pro','<div id="'+esc(id)+'" data-recipe-scaler-root style="height:100%;overflow:auto;padding:14px"></div>',{w:900,h:740});
    var tries=0;
    function mount(){var root=document.getElementById(id);if(root&&root.isConnected){initialize(root);return;}if(++tries<30)window.setTimeout(mount,50);}
    window.setTimeout(mount,60);
  }
  function initialize(root){
    var recipes=loadRecipes(),activeId=recipes.length?recipes[0].id:null,draft=null,targetServings=null;
    function status(message,error){var node=root.querySelector('[data-recipe-status]');if(node){node.textContent=String(message||'');node.classList.toggle('error',!!error);}}
    function activeRecipe(){return recipes.find(function(item){return item.id===activeId;})||null;}
    function listMarkup(){
      if(!recipes.length)return '<p class="muted">Noch keine Rezepte gespeichert.</p>';
      return recipes.map(function(recipe){return '<button class="recipe-choice" type="button" data-recipe-open="'+esc(recipe.id)+'" aria-pressed="'+(recipe.id===activeId)+'"><strong>'+esc(recipe.name)+'</strong><br><span class="muted">'+recipe.ingredients.length+' Zutaten · '+recipe.baseServings+' Basis-Portionen</span></button>';}).join('');
    }
    function ingredientMarkup(items){
      return items.map(function(item,index){return '<div class="ingredient" data-recipe-ingredient="'+index+'">'+
        '<div class="field ingredient-name"><label>Zutat</label><input data-recipe-name maxlength="100" value="'+esc(item.name)+'"></div>'+
        '<div class="field"><label>Menge</label><input data-recipe-amount type="number" min="0" max="1000000000" step="any" value="'+esc(item.amount)+'"></div>'+
        '<div class="field"><label>Einheit</label><input data-recipe-unit maxlength="32" value="'+esc(item.unit)+'"></div>'+
        '<button class="danger" type="button" data-recipe-remove="'+index+'" aria-label="Zutat entfernen">×</button></div>';}).join('');
    }
    function collectDraft(){
      if(!draft)return null;
      var name=root.querySelector('[data-recipe-draft-name]');
      var base=root.querySelector('[data-recipe-base-servings]');
      var ingredients=[];
      root.querySelectorAll('[data-recipe-ingredient]').forEach(function(row){
        ingredients.push({
          id:row.dataset.recipeIngredientId||uid('ingredient'),
          name:row.querySelector('[data-recipe-name]').value.trim(),
          amount:Number(row.querySelector('[data-recipe-amount]').value),
          unit:row.querySelector('[data-recipe-unit]').value.trim()
        });
      });
      return {id:draft.id,name:name?name.value.trim():'',baseServings:base?Number(base.value):NaN,ingredients:ingredients};
    }
    function renderMain(){
      if(draft){
        return '<section class="panel"><h3>'+(recipes.some(function(x){return x.id===draft.id;})?'Rezept bearbeiten':'Neues Rezept')+'</h3>'+
          '<div class="field"><label for="'+root.id+'-draft-name">Rezeptname</label><input id="'+root.id+'-draft-name" data-recipe-draft-name maxlength="100" value="'+esc(draft.name)+'"></div>'+
          '<div class="field"><label for="'+root.id+'-base">Basis-Portionen</label><input id="'+root.id+'-base" data-recipe-base-servings type="number" min="1" max="1000" step="1" value="'+esc(draft.baseServings)+'"></div>'+
          '<div class="row" style="justify-content:space-between"><strong>Zutaten</strong><button type="button" data-recipe-add>+ Zutat</button></div>'+
          '<div data-recipe-ingredients>'+ingredientMarkup(draft.ingredients)+'</div>'+
          '<div class="row"><button class="primary" type="button" data-recipe-save>Rezept speichern</button><button type="button" data-recipe-cancel>Abbrechen</button></div>'+
          '<div class="status" data-recipe-status role="status" aria-live="polite"></div></section>';
      }
      var recipe=activeRecipe();
      if(!recipe)return '<section class="panel"><h3>Dein Rezeptbuch</h3><p class="muted">Lege Rezepte mit Zutatenmengen und Basis-Portionen an. Originalmengen bleiben erhalten.</p><button class="primary" type="button" data-recipe-new>+ Erstes Rezept anlegen</button><div class="status" data-recipe-status role="status" aria-live="polite"></div></section>';
      var servings=targetServings||recipe.baseServings, factor=servings/recipe.baseServings;
      return '<section class="panel"><div class="row" style="justify-content:space-between"><div><h3>'+esc(recipe.name)+'</h3><div class="muted">Originalmengen bleiben unverändert.</div></div><div class="stat"><div class="muted">Skalierungsfaktor</div><strong data-recipe-factor>×'+format(factor)+'</strong></div></div>'+
        '<div class="row" style="margin:10px 0"><div class="stat"><div class="muted">Basis-Portionen</div><strong>'+recipe.baseServings+'</strong></div><div class="field" style="flex:1"><label for="'+root.id+'-target">Gewünschte Portionen</label><input id="'+root.id+'-target" data-recipe-target type="number" min="1" max="1000" step="1" value="'+servings+'"></div></div>'+
        '<table data-recipe-table><thead><tr><th>Zutat</th><th>Menge</th><th>Einheit</th></tr></thead><tbody>'+recipe.ingredients.map(function(item){return '<tr><td>'+esc(item.name)+'</td><td data-recipe-scaled>'+esc(format(item.amount*factor))+'</td><td>'+esc(item.unit)+'</td></tr>';}).join('')+'</tbody></table>'+
        '<div class="row"><button type="button" data-recipe-edit>Bearbeiten</button><button type="button" data-recipe-export>Einkaufsliste exportieren</button><button type="button" class="danger" data-recipe-delete>Rezept löschen</button></div>'+
        '<div class="status" data-recipe-status role="status" aria-live="polite"></div></section>';
    }
    function render(){
      root.innerHTML='<div class="hrecipe"><aside class="panel"><h3>🥣 Rezeptbuch</h3><p class="muted">Deine Rezepte bleiben lokal gespeichert.</p><button type="button" class="primary" data-recipe-new style="width:100%">+ Neues Rezept</button><div class="list" data-recipe-list style="margin-top:9px">'+listMarkup()+'</div></aside>'+
        '<main><section class="hero"><h2>HalDo Rezept-Skalierung Pro</h2><div class="muted">Zutatenmengen für jede Portionenzahl · ohne die Basis zu verändern</div></section>'+renderMain()+'</main></div>';
    }
    function saveDraft(){
      var next=collectDraft();
      if(!next)return;
      if(!next.name){status('Bitte einen Rezeptnamen eingeben.',true);return;}
      if(!Number.isInteger(next.baseServings)||next.baseServings<1||next.baseServings>1000){status('Basis-Portionen müssen eine ganze Zahl zwischen 1 und 1000 sein.',true);return;}
      next.ingredients=next.ingredients.filter(function(item){return item.name||Number.isFinite(item.amount)||item.unit;});
      if(!next.ingredients.length||next.ingredients.some(function(item){return !item.name||!validAmount(item.amount);})){
        status('Jede Zutat braucht einen Namen und eine gültige Menge ab 0.',true);return;
      }
      var clean=cleanRecipe(next);
      if(!clean){status('Rezeptdaten sind ungültig.',true);return;}
      var updated=recipes.filter(function(item){return item.id!==clean.id;});
      if(updated.length===recipes.length&&recipes.length>=MAX_RECIPES){status('Maximal '+MAX_RECIPES+' Rezepte möglich.',true);return;}
      updated.push(clean);
      if(!write(updated)){status('Rezept konnte nicht gespeichert werden. Die bisherige Liste bleibt unverändert.',true);return;}
      recipes=updated;activeId=clean.id;targetServings=clean.baseServings;draft=null;render();
    }
    function saveDeleted(){
      var updated=recipes.filter(function(item){return item.id!==activeId;});
      if(!write(updated)){status('Rezept konnte nicht gelöscht werden. Die bisherige Liste bleibt unverändert.',true);return;}
      recipes=updated;activeId=recipes.length?recipes[0].id:null;targetServings=null;render();
    }
    root.addEventListener('click',function(event){
      var button=event.target.closest('button');
      if(!button||!root.contains(button))return;
      if(button.hasAttribute('data-recipe-new')){
        if(recipes.length>=MAX_RECIPES){status('Maximal '+MAX_RECIPES+' Rezepte möglich.',true);return;}
        draft={id:uid('recipe'),name:'',baseServings:2,ingredients:[{id:uid('ingredient'),name:'',amount:1,unit:'g'}]};render();
      }else if(button.hasAttribute('data-recipe-add')){
        var current=collectDraft();
        if(current&&current.ingredients.length<MAX_INGREDIENTS)current.ingredients.push({id:uid('ingredient'),name:'',amount:1,unit:'g'});
        else{status('Maximal '+MAX_INGREDIENTS+' Zutaten pro Rezept möglich.',true);return;}
        draft=current;render();
      }else if(button.hasAttribute('data-recipe-remove')){
        var working=collectDraft(),remove=Number(button.dataset.recipeRemove);
        if(working&&working.ingredients[remove])working.ingredients.splice(remove,1);
        draft=working;render();
      }else if(button.hasAttribute('data-recipe-save'))saveDraft();
      else if(button.hasAttribute('data-recipe-cancel')){draft=null;render();}
      else if(button.dataset.recipeOpen){
        if(recipes.some(function(item){return item.id===button.dataset.recipeOpen;})){activeId=button.dataset.recipeOpen;targetServings=null;draft=null;render();}
      }else if(button.hasAttribute('data-recipe-edit')){
        var selected=activeRecipe();if(selected){draft=JSON.parse(JSON.stringify(selected));render();}
      }else if(button.hasAttribute('data-recipe-delete'))saveDeleted();
      else if(button.hasAttribute('data-recipe-export')){
        var recipe=activeRecipe();if(!recipe)return;
        var portions=targetServings||recipe.baseServings,factor=portions/recipe.baseServings;
        var lines=['Einkaufsliste: '+recipe.name,'Portionen: '+portions,''];
        recipe.ingredients.forEach(function(item){lines.push(format(item.amount*factor)+' '+item.unit+' '+item.name);});
        downloadText('haldo-einkaufsliste.txt',lines.join('\r\n'));status('Skalierte Einkaufsliste exportiert.');
      }
    });
    root.addEventListener('input',function(event){
      if(!event.target.matches('[data-recipe-target]'))return;
      var servings=Number(event.target.value);
      if(!Number.isInteger(servings)||servings<1||servings>1000)return;
      targetServings=servings;
      var recipe=activeRecipe();if(!recipe)return;
      var factor=servings/recipe.baseServings;
      var factorNode=root.querySelector('[data-recipe-factor]');
      if(factorNode)factorNode.textContent='×'+format(factor);
      root.querySelectorAll('[data-recipe-scaled]').forEach(function(node,index){node.textContent=format(recipe.ingredients[index].amount*factor);});
    });
    render();
  }

  H['recipe-scaler']={open:open};
  H.RecipeScaler={open:open};
  console.info('[HalDo Recipe Scaler] Existing recipe-scaler identity registered.');
})(window,document);

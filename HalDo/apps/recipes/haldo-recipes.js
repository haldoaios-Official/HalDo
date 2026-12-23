/* HalDo Recipe Studio.
 * Modern single implementation for the existing recipes and recipe-scaler IDs.
 * Local-only persistence; the legacy HalDo.Runtime files are intentionally not loaded.
 */
(function (window, document) {
  'use strict';

  var H = window.HalDo = window.HalDo || {};
  if (H.Recipes && H.Recipes.version === '1.0.0') return;

  var VERSION = '1.0.0';
  var STORAGE_KEY = 'recipes_pro_v1';
  var MAX_CUSTOM_RECIPES = 300;
  var MAX_STORAGE_CHARS = 1024 * 1024;
  var MAX_INGREDIENTS = 80;
  var MAX_STEPS = 80;
  var instanceSequence = 0;

  var CATEGORIES = ['🦚 Êzîdî', '🍲 Suppen', '🍚 Hauptgerichte', '🥗 Salate', '🍰 Desserts', 'Sonstiges'];

  var BUILT_INS = [
    {id:'r1',category:'🦚 Êzîdî',title:'Kutilk (Gefüllte Teigbällchen)',time:90,portions:4,ingredients:['500g Hackfleisch','2 Zwiebeln','1 Tasse Reis','500g Mehl','Salz, Pfeffer','Wasser'],steps:['Reis 30 Min. einweichen.','Hackfleisch mit Zwiebeln anbraten.','Teig aus Mehl, Wasser und Salz kneten.','Kleine Kugeln formen, mit Fleisch füllen.','In Salzwasser 20 Min. kochen.','Mit Joghurt servieren.']},
    {id:'r2',category:'🦚 Êzîdî',title:'Dolma (Gefüllte Weinblätter)',time:120,portions:6,ingredients:['300g Weinblätter','300g Reis','200g Hackfleisch','Zwiebeln','Tomatenmark','Gewürze'],steps:['Reis und Hackfleisch mischen.','Weinblätter kurz brühen.','Füllung auf Blätter geben und aufrollen.','In einen Topf schichten und mit Wasser bedecken.','Etwa 1 Std. köcheln lassen.']},
    {id:'r3',category:'🍲 Suppen',title:'Linsen-Suppe',time:45,portions:4,ingredients:['250g rote Linsen','1 Zwiebel','2 Karotten','1 Kartoffel','Kreuzkümmel','Zitrone'],steps:['Zwiebel und Gemüse anbraten.','Linsen und Wasser zugeben.','30 Min. köcheln lassen.','Pürieren und mit Zitrone abschmecken.']},
    {id:'r4',category:'🍲 Suppen',title:'Hühnersuppe',time:60,portions:4,ingredients:['1 Huhn','Karotten','Lauch','Zwiebel','Nudeln','Salz, Pfeffer'],steps:['Huhn mit Gemüse in Wasser aufsetzen.','Etwa 1 Std. köcheln lassen.','Fleisch herausnehmen und klein schneiden.','Brühe abseihen und Nudeln kochen.','Alles zusammen servieren.']},
    {id:'r5',category:'🍚 Hauptgerichte',title:'Reis mit Hähnchen',time:40,portions:4,ingredients:['2 Tassen Basmatireis','500g Hähnchenbrust','Zwiebel','Kurkuma','Butter'],steps:['Hähnchen in Streifen schneiden.','Mit Zwiebel und Gewürzen anbraten.','Reis waschen und zugeben.','Mit Wasser kochen.','20 Min. quellen lassen.']},
    {id:'r6',category:'🍚 Hauptgerichte',title:'Kebab (Hackfleisch-Spieße)',time:35,portions:4,ingredients:['500g Hackfleisch','1 Zwiebel','Petersilie','Gewürze','Fladenbrot'],steps:['Hackfleisch mit Zwiebel und Gewürzen kneten.','30 Min. kühlen.','Auf Spieße formen.','Grillen oder braten.','Mit Fladenbrot servieren.']},
    {id:'r7',category:'🥗 Salate',title:'Fattoush',time:15,portions:4,ingredients:['Tomaten','Gurken','Radieschen','Minze','Fladenbrot','Sumach','Olivenöl'],steps:['Gemüse klein schneiden.','Fladenbrot rösten und brechen.','Alles mischen.','Mit Sumach, Olivenöl und Zitrone würzen.']},
    {id:'r8',category:'🥗 Salate',title:'Tabouleh',time:20,portions:4,ingredients:['1 Bund Petersilie','1 Bund Minze','Bulgur','Tomaten','Zitrone','Olivenöl'],steps:['Bulgur mit heißem Wasser quellen lassen.','Kräuter fein hacken.','Alles mischen.','Mit Zitrone und Öl abschmecken.']},
    {id:'r9',category:'🍰 Desserts',title:'Baklava',time:60,portions:12,ingredients:['500g Filoteig','300g Walnüsse','250g Butter','300g Zucker','200ml Wasser','Zitrone'],steps:['Filoteig mit Butter schichten.','Nüsse dazwischen verteilen.','In Rauten schneiden.','Bei 180°C etwa 45 Min. backen.','Sirup aus Zucker, Wasser und Zitrone kochen.','Heiß über die Baklava gießen.']},
    {id:'r10',category:'🍰 Desserts',title:'Knafeh',time:45,portions:8,ingredients:['500g Kadayif-Teig','500g Käse','200g Butter','Zuckersirup','Pistazien'],steps:['Teig mit Butter anbraten.','Die Hälfte in eine Form geben, Käse darauf und mit dem Rest bedecken.','Bei 180°C etwa 30 Min. backen.','Mit Sirup übergießen.','Pistazien darüberstreuen.']}
  ];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }

  function uid() {
    return 'custom-' + (window.crypto && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
  }

  function cleanLines(value, max) {
    return String(value == null ? '' : value).split(/\r?\n/)
      .map(function (line) { return line.trim(); })
      .filter(Boolean).slice(0, max);
  }

  function normaliseStoredRecipe(raw, index) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Ein gespeicherter Rezeptdatensatz ist ungültig.');
    var id = String(raw.id || '');
    if (!/^custom-[a-zA-Z0-9_-]{4,100}$/.test(id)) throw new Error('Eine gespeicherte Rezept-ID ist ungültig.');
    var title = String(raw.title || '').trim().slice(0, 120);
    var category = CATEGORIES.indexOf(String(raw.category || '')) >= 0 ? String(raw.category) : 'Sonstiges';
    var ingredients = Array.isArray(raw.ingredients) ? raw.ingredients.map(function (x) { return String(x || '').trim().slice(0, 180); }).filter(Boolean).slice(0, MAX_INGREDIENTS) : [];
    var steps = Array.isArray(raw.steps) ? raw.steps.map(function (x) { return String(x || '').trim().slice(0, 500); }).filter(Boolean).slice(0, MAX_STEPS) : [];
    var time = Number(raw.time);
    var portions = Number(raw.portions);
    if (!title || !ingredients.length || !steps.length) throw new Error('Ein gespeichertes Rezept hat Pflichtfelder verloren.');
    if (!Number.isFinite(time) || time < 0 || time > 1440 || !Number.isInteger(time)) throw new Error('Die gespeicherte Zubereitungszeit ist ungültig.');
    if (!Number.isFinite(portions) || portions < 1 || portions > 1000 || !Number.isInteger(portions)) throw new Error('Die gespeicherte Portionszahl ist ungültig.');
    return {id:id,title:title,category:category,time:time,portions:portions,ingredients:ingredients,steps:steps,createdAt:Number(raw.createdAt) || 0,updatedAt:Number(raw.updatedAt) || 0};
  }

  function readUserRecipes() {
    if (!H.Store || typeof H.Store.get !== 'function') throw new Error('Der gemeinsame HalDo-Speicher ist nicht verfügbar.');
    var stored = H.Store.get(STORAGE_KEY, null);
    if (stored == null) return [];
    if (!stored || typeof stored !== 'object' || stored.schemaVersion !== 1 || !Array.isArray(stored.recipes)) {
      throw new Error('Der lokale Rezeptbestand besitzt ein unbekanntes Format. Er wurde nicht überschrieben.');
    }
    return stored.recipes.map(normaliseStoredRecipe);
  }

  function saveUserRecipes(recipes) {
    var payload = {schemaVersion:1,updatedAt:Date.now(),recipes:recipes.map(normaliseStoredRecipe)};
    if (new Blob([JSON.stringify(payload)]).size > MAX_STORAGE_CHARS) throw new Error('Der Rezeptbestand überschreitet das lokale Speicherlimit von 1 MiB.');
    if (!H.Store) throw new Error('Der gemeinsame HalDo-Speicher ist nicht verfügbar.');
    if (typeof H.Store.setOrThrow === 'function') {
      H.Store.setOrThrow(STORAGE_KEY, payload);
      return;
    }
    if (typeof H.Store.set !== 'function' || H.Store.set(STORAGE_KEY, payload) === false) {
      throw new Error('Der HalDo-Speicher hat den Rezept-Schreibvorgang abgelehnt.');
    }
  }

  function allRecipes(userRecipes) {
    return BUILT_INS.concat(userRecipes);
  }

  function recipeFor(id, userRecipes) {
    return allRecipes(userRecipes).find(function (recipe) { return recipe.id === id; }) || null;
  }

  function scaledQuantity(value, factor) {
    var rounded = Math.round(value * factor * 100) / 100;
    var str = String(rounded);
    if (str.indexOf('.') >= 0) str = str.replace(/0+$/, '').replace(/\.$/, '');
    return str.replace('.', ',');
  }

  function scaleIngredient(ingredient, factor) {
    var source = String(ingredient);
    // Fractions and ranges stay as authored; scaling a partial quantity without
    // a proper unit parser could silently produce a misleading measurement.
    if (/^\s*\d+\s+\d+\s*\/\s*\d+/.test(source) ||
        /^\s*\d+\s*\/\s*\d+/.test(source) ||
        /^\s*\d+(?:[.,]\d+)?\s*[-–]\s*\d/.test(source) ||
        /^\s*\d+(?:[.,]\d+)?\s*°\s*[CF]/i.test(source) ||
        /^\s*\d+(?:[.,]\d+)?\s*%/.test(source)) return source;
    var match = source.match(/^(\s*)(\d+(?:[.,]\d+)?)(\s*)(.*)$/);
    if (!match) return source;
    var amount = Number(match[2].replace(',', '.'));
    if (!Number.isFinite(amount)) return String(ingredient);
    return match[1] + scaledQuantity(amount, factor) + match[3] + match[4];
  }

  function notify(message, type) {
    try {
      if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(String(message), 3000, type || 'info');
    } catch (_) { console.info('[HalDo Recipes]', message); }
  }

  function download(name, content, mime) {
    var blob = new Blob([content], {type:mime || 'application/json;charset=utf-8'});
    var url = window.URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 1500);
  }

  function open(mode) {
    if (!H.Win || typeof H.Win.open !== 'function') {
      notify('Die HalDo-Fensterverwaltung ist nicht verfügbar.', 'error');
      return false;
    }
    instanceSequence += 1;
    var rootId = 'haldo-recipe-studio-' + Date.now().toString(36) + '-' + instanceSequence;
    var scaler = mode === 'scale';
    H.Win.open(scaler ? '⚖️ HalDo Portionsskalierung' : '🍳 HalDo Recipe Studio',
      '<div id="' + rootId + '"></div>', {w:980,h:820});
    window.setTimeout(function () { mount(rootId, scaler ? 'scale' : 'library'); }, 90);
    return rootId;
  }

  function mount(rootId, initialTab) {
    var root = document.getElementById(rootId);
    if (!root || !root.isConnected) return;
    root.className = 'haldo-recipes-root';
    var state = {
      tab:initialTab,
      selectedId:'',
      search:'',
      category:'all',
      scaleId:'r1',
      targetPortions:6,
      message:'',
      messageType:'info',
      editId:''
    };

    function userRecipes() { return readUserRecipes(); }
    function showMessage(message, type) {
      state.message = String(message || '');
      state.messageType = type || 'info';
      var node = root.querySelector('[data-rs-message]');
      if (node) {
        node.textContent = state.message;
        node.setAttribute('role', type === 'error' ? 'alert' : 'status');
        node.setAttribute('data-message-type', state.messageType);
      }
    }

    function renderLibrary() {
      var users;
      try { users = userRecipes(); }
      catch (error) {
        return '<div class="hrs-error" role="alert">' + esc(error.message || error) + '</div>';
      }
      var list = allRecipes(users).filter(function (recipe) {
        var categoryOk = state.category === 'all' || recipe.category === state.category;
        var q = state.search.toLocaleLowerCase();
        var searchOk = !q || (recipe.title + ' ' + recipe.category + ' ' + recipe.ingredients.join(' ')).toLocaleLowerCase().includes(q);
        return categoryOk && searchOk;
      });
      var html = '<div class="hrs-toolbar"><label>Suche <input type="search" data-rs-search value="' + esc(state.search) + '" placeholder="Rezept oder Zutat"></label>' +
        '<label>Kategorie <select data-rs-category><option value="all">Alle Kategorien</option>' +
        CATEGORIES.map(function (category) { return '<option value="' + esc(category) + '"' + (state.category === category ? ' selected' : '') + '>' + esc(category) + '</option>'; }).join('') +
        '</select></label></div>' +
        '<div class="hrs-grid"><div class="hrs-list"><div class="hrs-muted">' + list.length + ' Rezepte · ' + BUILT_INS.length + ' eingebaute Beispiele</div>' +
        list.map(function (recipe) {
          return '<button type="button" class="hrs-recipe-card" data-rs-recipe="' + esc(recipe.id) + '">' +
            '<strong>' + esc(recipe.title) + '</strong><span>' + esc(recipe.category) + '</span>' +
            '<small>⏱ ' + esc(recipe.time) + ' Min. · 👥 ' + esc(recipe.portions) + ' Portionen · ' + recipe.ingredients.length + ' Zutaten' + (recipe.id.indexOf('custom-') === 0 ? ' · Eigenes Rezept' : '') + '</small></button>';
        }).join('') + (list.length ? '' : '<div class="hrs-muted">Keine passenden Rezepte gefunden.</div>') +
        '</div><div class="hrs-detail" data-rs-detail>';
      if (state.selectedId) {
        var selected = recipeFor(state.selectedId, users);
        if (selected) {
          html += '<h3>' + esc(selected.title) + '</h3><div class="hrs-muted">' + esc(selected.category) + ' · ' + esc(selected.time) + ' Min. · ' + esc(selected.portions) + ' Portionen</div>' +
            '<h4>Zutaten</h4><ul>' + selected.ingredients.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>' +
            '<h4>Zubereitung</h4><ol>' + selected.steps.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ol>' +
            '<div class="hrs-actions"><button type="button" data-rs-scale-selected="' + esc(selected.id) + '">⚖️ Portionen skalieren</button>' +
            (selected.id.indexOf('custom-') === 0 ? '<button type="button" data-rs-edit="' + esc(selected.id) + '">Eigenes Rezept bearbeiten</button><button type="button" class="hrs-danger" data-rs-delete="' + esc(selected.id) + '">Eigenes Rezept löschen</button>' : '') + '</div>';
        } else {
          state.selectedId = '';
        }
      } else {
        html += '<div class="hrs-empty">Wähle ein Rezept aus, um Zutaten und Zubereitung zu sehen.</div>';
      }
      html += '</div></div>';
      return html;
    }

    function renderAddForm() {
      var editing = null;
      if (state.editId) {
        try { editing = userRecipes().find(function (recipe) { return recipe.id === state.editId; }) || null; }
        catch (error) { return '<div class="hrs-error" role="alert">' + esc(error.message || error) + '</div>'; }
        if (!editing) state.editId = '';
      }
      return '<div class="hrs-form-wrap"><h3>' + (editing ? 'Eigenes Rezept bearbeiten' : 'Eigenes Rezept anlegen') + '</h3>' +
        '<form data-rs-add-form>' +
        '<label>Titel<input name="title" data-rs-field="title" maxlength="120" required value="' + esc(editing ? editing.title : '') + '"></label>' +
        '<div class="hrs-two"><label>Kategorie<select name="category" data-rs-field="category">' +
        CATEGORIES.map(function (category) { return '<option value="' + esc(category) + '"' + (editing && editing.category === category ? ' selected' : '') + '>' + esc(category) + '</option>'; }).join('') +
        '</select></label><label>Zubereitungszeit in Minuten<input name="time" data-rs-field="time" type="number" min="0" max="1440" step="1" value="' + esc(editing ? editing.time : 30) + '" required></label>' +
        '<label>Portionen<input name="portions" data-rs-field="portions" type="number" min="1" max="1000" step="1" value="' + esc(editing ? editing.portions : 4) + '" required></label></div>' +
        '<label>Zutaten – eine pro Zeile<textarea name="ingredients" data-rs-field="ingredients" rows="6" maxlength="12000" required>' + esc(editing ? editing.ingredients.join('\n') : '') + '</textarea></label>' +
        '<label>Zubereitung – ein Schritt pro Zeile<textarea name="steps" data-rs-field="steps" rows="6" maxlength="16000" required>' + esc(editing ? editing.steps.join('\n') : '') + '</textarea></label>' +
        '<div class="hrs-actions"><button type="submit" class="hrs-primary">' + (editing ? 'Änderungen speichern' : 'Rezept speichern') + '</button>' +
        (editing ? '<button type="button" data-rs-cancel-edit>Abbrechen</button>' : '') + '</div>' +
        '</form></div>';
    }

    function renderScale() {
      var users;
      try { users = userRecipes(); }
      catch (error) { return '<div class="hrs-error" role="alert">' + esc(error.message || error) + '</div>'; }
      var all = allRecipes(users);
      if (!recipeFor(state.scaleId, users)) state.scaleId = all[0] ? all[0].id : '';
      var selected = recipeFor(state.scaleId, users);
      var target = Number(state.targetPortions) || (selected ? selected.portions : 1);
      if (target < 1) target = 1;
      var factor = selected ? target / selected.portions : 1;
      var options = all.map(function (recipe) {
        return '<option value="' + esc(recipe.id) + '"' + (recipe.id === state.scaleId ? ' selected' : '') + '>' + esc(recipe.title) + '</option>';
      }).join('');
      return '<div class="hrs-form-wrap"><h3>Portionen anpassen</h3>' +
        '<label>Rezept<select data-rs-scale-recipe>' + options + '</select></label>' +
        '<div class="hrs-two"><label>Ausgangsportionen<input type="number" min="1" max="1000" step="1" value="' + esc(selected ? selected.portions : 1) + '" disabled></label>' +
        '<label>Gewünschte Portionen<input type="number" data-rs-target-portions min="1" max="1000" step="1" value="' + esc(target) + '"></label></div>' +
        '<div class="hrs-muted" data-rs-scale-summary>' + (selected ? 'Faktor ' + esc(scaledQuantity(factor, 1)) + ' · Mengen mit führender Zahl werden rechnerisch angepasst; Freitext, Brüche, Mengenbereiche, Temperaturen und Prozentwerte bleiben unverändert.' : 'Kein Rezept ausgewählt.') + '</div>' +
        '<div class="hrs-panel"><h4>Skalierte Zutaten</h4><ul data-rs-scale-output>' +
        (selected ? selected.ingredients.map(function (item) { return '<li>' + esc(scaleIngredient(item, factor)) + '</li>'; }).join('') : '') +
        '</ul></div></div>';
    }

    function render() {
      if (!root.isConnected) return;
      var nav = '<div class="hrs-head"><div><h2>🍳 HalDo Recipe Studio</h2><p>10 Beispielrezepte, eigene Einträge und Portionsskalierung · lokal im Browser gespeichert; nicht verschlüsselt oder synchronisiert</p></div>' +
        '<button type="button" data-rs-export>JSON exportieren</button></div>' +
        '<nav class="hrs-tabs" aria-label="Recipe Studio">' +
        '<button type="button" data-rs-tab="library"' + (state.tab === 'library' ? ' aria-current="page"' : '') + '>Rezepte</button>' +
        '<button type="button" data-rs-tab="scale"' + (state.tab === 'scale' ? ' aria-current="page"' : '') + '>Portionen</button>' +
        '<button type="button" data-rs-tab="add"' + (state.tab === 'add' ? ' aria-current="page"' : '') + '>Eigenes Rezept</button></nav>' +
        '<div class="hrs-message" data-rs-message role="status" data-message-type="' + esc(state.messageType) + '">' + esc(state.message) + '</div>';
      var body = '';
      if (state.tab === 'library') body = renderLibrary();
      else if (state.tab === 'add') body = renderAddForm();
      else body = renderScale();
      root.innerHTML = CSS + nav + '<main class="hrs-main">' + body + '</main>';
      bind();
    }

    function renderScaleOutput() {
      var output = root.querySelector('[data-rs-scale-output]');
      var summary = root.querySelector('[data-rs-scale-summary]');
      if (!output || !summary) return;
      try {
        var users = userRecipes();
        var selected = recipeFor(state.scaleId, users);
        if (!selected) {
          output.textContent = '';
          summary.textContent = 'Kein Rezept ausgewählt.';
          return;
        }
        var target = Number(state.targetPortions);
        if (!Number.isInteger(target) || target < 1 || target > 1000) {
          output.textContent = '';
          summary.textContent = 'Bitte eine ganze Portionszahl zwischen 1 und 1.000 eingeben.';
          return;
        }
        var factor = target / selected.portions;
        output.innerHTML = selected.ingredients.map(function (item) { return '<li>' + esc(scaleIngredient(item, factor)) + '</li>'; }).join('');
        summary.textContent = 'Faktor ' + scaledQuantity(factor, 1) + ' · Ausgang: ' + selected.portions + ' · Ziel: ' + target + ' Portionen. Mengen mit führender Zahl werden angepasst; Freitext, Brüche, Mengenbereiche, Temperaturen und Prozentwerte bleiben unverändert.';
      } catch (error) {
        output.textContent = '';
        summary.textContent = 'Skalierung nicht möglich: ' + (error.message || error);
      }
    }

    function bindLibraryControls() {
      var search = root.querySelector('[data-rs-search]');
      if (search) search.addEventListener('input', function () {
        state.search = search.value;
        renderLibraryInPlace();
      });
      var category = root.querySelector('[data-rs-category]');
      if (category) category.addEventListener('change', function () {
        state.category = category.value;
        render();
      });
    }

    function bindLibraryContent() {
      root.querySelectorAll('[data-rs-recipe]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.selectedId = button.getAttribute('data-rs-recipe');
          render();
        });
      });
      var scaleSelected = root.querySelector('[data-rs-scale-selected]');
      if (scaleSelected) scaleSelected.addEventListener('click', function () {
        state.scaleId = scaleSelected.getAttribute('data-rs-scale-selected');
        var selected = recipeFor(state.scaleId, userRecipes());
        state.targetPortions = selected ? selected.portions : 1;
        state.tab = 'scale';
        render();
      });
      var editButton = root.querySelector('[data-rs-edit]');
      if (editButton) editButton.addEventListener('click', function () {
        state.editId = editButton.getAttribute('data-rs-edit');
        state.tab = 'add';
        render();
      });
      root.querySelectorAll('[data-rs-delete]').forEach(function (button) {
        button.addEventListener('click', function () {
          var id = button.getAttribute('data-rs-delete');
          if (!window.confirm('Dieses eigene Rezept wirklich löschen?')) return;
          try {
            var next = userRecipes().filter(function (recipe) { return recipe.id !== id; });
            saveUserRecipes(next);
            state.selectedId = '';
            showMessage('Eigenes Rezept gelöscht.', 'success');
            render();
          } catch (error) {
            showMessage('Löschen fehlgeschlagen: ' + (error.message || error), 'error');
          }
        });
      });
    }

    function bind() {
      root.querySelectorAll('[data-rs-tab]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.tab = button.getAttribute('data-rs-tab');
          render();
        });
      });
      bindLibraryControls();
      bindLibraryContent();
      var cancelEdit = root.querySelector('[data-rs-cancel-edit]');
      if (cancelEdit) cancelEdit.addEventListener('click', function () {
        state.editId = '';
        state.tab = 'library';
        render();
      });
      var addForm = root.querySelector('[data-rs-add-form]');
      if (addForm) addForm.addEventListener('submit', function (event) {
        event.preventDefault();
        try {
          var title = addForm.querySelector('[data-rs-field="title"]').value.trim();
          var categoryValue = addForm.querySelector('[data-rs-field="category"]').value;
          var time = Number(addForm.querySelector('[data-rs-field="time"]').value);
          var portions = Number(addForm.querySelector('[data-rs-field="portions"]').value);
          var ingredients = cleanLines(addForm.querySelector('[data-rs-field="ingredients"]').value, MAX_INGREDIENTS);
          var steps = cleanLines(addForm.querySelector('[data-rs-field="steps"]').value, MAX_STEPS);
          if (!title || title.length > 120) throw new Error('Bitte einen Rezepttitel mit maximal 120 Zeichen eingeben.');
          if (CATEGORIES.indexOf(categoryValue) < 0) throw new Error('Bitte eine gültige Kategorie auswählen.');
          if (!Number.isInteger(time) || time < 0 || time > 1440) throw new Error('Die Zubereitungszeit muss zwischen 0 und 1.440 Minuten liegen.');
          if (!Number.isInteger(portions) || portions < 1 || portions > 1000) throw new Error('Die Portionszahl muss zwischen 1 und 1.000 liegen.');
          if (!ingredients.length || !steps.length) throw new Error('Bitte mindestens eine Zutat und einen Zubereitungsschritt eintragen.');
          var users = userRecipes();
          var existing = state.editId ? users.find(function (recipe) { return recipe.id === state.editId; }) || null : null;
          if (state.editId && !existing) throw new Error('Das zu bearbeitende Rezept wurde nicht gefunden.');
          if (!existing && users.length >= MAX_CUSTOM_RECIPES) throw new Error('Die lokale Grenze von 300 eigenen Rezepten ist erreicht.');
          var now = Date.now();
          var record = normaliseStoredRecipe({
            id:existing ? existing.id : uid(),title:title,category:categoryValue,time:time,portions:portions,
            ingredients:ingredients,steps:steps,createdAt:existing ? existing.createdAt : now,updatedAt:now
          });
          var next = existing
            ? users.map(function (recipe) { return recipe.id === existing.id ? record : recipe; })
            : users.concat([record]);
          saveUserRecipes(next);
          state.selectedId = record.id;
          state.editId = '';
          state.tab = 'library';
          showMessage(existing ? 'Rezeptänderungen lokal gespeichert.' : 'Rezept wurde lokal gespeichert.', 'success');
          render();
        } catch (error) {
          showMessage('Speichern fehlgeschlagen: ' + (error.message || error), 'error');
        }
      });
      var scalerRecipe = root.querySelector('[data-rs-scale-recipe]');
      if (scalerRecipe) scalerRecipe.addEventListener('change', function () {
        state.scaleId = scalerRecipe.value;
        var selected = recipeFor(state.scaleId, userRecipes());
        state.targetPortions = selected ? selected.portions : 1;
        render();
      });
      var target = root.querySelector('[data-rs-target-portions]');
      if (target) target.addEventListener('input', function () { state.targetPortions = target.value; renderScaleOutput(); });
      var exportButton = root.querySelector('[data-rs-export]');
      if (exportButton) exportButton.addEventListener('click', function () {
        try {
          var payload = {schemaVersion:1,format:'haldo-recipes-backup',exportedAt:new Date().toISOString(),recipes:userRecipes()};
          download('haldo-recipes-backup.json', JSON.stringify(payload, null, 2));
          showMessage('JSON-Sicherung der eigenen Rezepte exportiert.', 'success');
        } catch (error) {
          showMessage('Export fehlgeschlagen: ' + (error.message || error), 'error');
        }
      });
    }

    function renderLibraryInPlace() {
      var main = root.querySelector('.hrs-main');
      if (!main) return;
      main.innerHTML = renderLibrary();
      bindLibraryControls();
      bindLibraryContent();
      var search = root.querySelector('[data-rs-search]');
      if (search) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
    }

    render();
  }

  var CSS = '<style>' +
    '.haldo-recipes-root{height:100%;overflow:auto;padding:16px;box-sizing:border-box;color:var(--text,#e8eef8);font:13px/1.5 system-ui,sans-serif}' +
    '.haldo-recipes-root *{box-sizing:border-box}' +
    '.haldo-recipes-root .hrs-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px;border:1px solid rgba(95,180,220,.25);border-radius:14px;background:linear-gradient(130deg,rgba(0,130,180,.14),rgba(70,50,130,.14))}' +
    '.haldo-recipes-root h2{margin:0;font-size:21px}.haldo-recipes-root .hrs-head p,.haldo-recipes-root .hrs-muted{margin:3px 0 0;opacity:.72;font-size:11px}' +
    '.haldo-recipes-root button,.haldo-recipes-root input,.haldo-recipes-root select,.haldo-recipes-root textarea{font:inherit}' +
    '.haldo-recipes-root button{padding:9px 12px;border:1px solid rgba(110,190,220,.28);border-radius:9px;background:rgba(15,55,80,.65);color:inherit;cursor:pointer}' +
    '.haldo-recipes-root button:focus-visible,.haldo-recipes-root input:focus-visible,.haldo-recipes-root select:focus-visible,.haldo-recipes-root textarea:focus-visible{outline:2px solid #f4d57c;outline-offset:2px}' +
    '.haldo-recipes-root .hrs-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.haldo-recipes-root .hrs-tabs [aria-current=page]{border-color:#f0d47a;background:rgba(200,150,50,.18)}' +
    '.haldo-recipes-root .hrs-message{min-height:20px;margin:6px 0 10px}.haldo-recipes-root [data-message-type=error]{color:#ffb1b1}.haldo-recipes-root [data-message-type=success]{color:#9fe2bb}' +
    '.haldo-recipes-root .hrs-toolbar{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}.haldo-recipes-root label{display:grid;gap:5px;font-weight:650;min-width:0}' +
    '.haldo-recipes-root input,.haldo-recipes-root select,.haldo-recipes-root textarea{width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(140,180,210,.25);border-radius:8px;background:#0a1c30;color:inherit}' +
    '.haldo-recipes-root .hrs-toolbar label{flex:1;min-width:200px}.haldo-recipes-root .hrs-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}' +
    '.haldo-recipes-root .hrs-list,.haldo-recipes-root .hrs-detail,.haldo-recipes-root .hrs-form-wrap{padding:12px;border:1px solid rgba(120,180,220,.18);border-radius:12px;background:rgba(7,28,48,.45);min-width:0}' +
    '.haldo-recipes-root .hrs-recipe-card{display:grid;width:100%;text-align:left;gap:3px;margin:7px 0}.haldo-recipes-root .hrs-recipe-card strong{font-size:13px}.haldo-recipes-root .hrs-recipe-card span,.haldo-recipes-root .hrs-recipe-card small{opacity:.72;font-size:11px}' +
    '.haldo-recipes-root .hrs-detail h3{margin:0 0 4px}.haldo-recipes-root .hrs-detail h4{margin:12px 0 5px}.haldo-recipes-root .hrs-detail ul,.haldo-recipes-root .hrs-detail ol,.haldo-recipes-root .hrs-panel ul{padding-left:22px;margin:6px 0}.haldo-recipes-root li{margin:4px 0;overflow-wrap:anywhere}' +
    '.haldo-recipes-root .hrs-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.haldo-recipes-root .hrs-primary{border-color:rgba(110,220,160,.45);background:rgba(20,120,75,.22)}.haldo-recipes-root .hrs-danger{border-color:rgba(240,110,110,.4)}' +
    '.haldo-recipes-root .hrs-form-wrap{max-width:820px}.haldo-recipes-root .hrs-form-wrap form{display:grid;gap:11px}.haldo-recipes-root .hrs-two{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
    '.haldo-recipes-root .hrs-panel{padding:12px;margin-top:12px;border:1px solid rgba(120,180,220,.18);border-radius:10px;background:rgba(0,0,0,.12)}' +
    '.haldo-recipes-root .hrs-empty,.haldo-recipes-root .hrs-error{padding:16px;border:1px dashed rgba(160,190,220,.25);border-radius:10px}.haldo-recipes-root .hrs-error{color:#ffb1b1}' +
    '@media(max-width:720px){.haldo-recipes-root .hrs-grid{grid-template-columns:1fr}.haldo-recipes-root .hrs-two{grid-template-columns:repeat(2,minmax(0,1fr))}.haldo-recipes-root .hrs-head{align-items:flex-start;flex-direction:column}}' +
    '</style>';

  var API = {version:VERSION,open:function(){return open('library');}};
  var SCALER = {version:VERSION,open:function(){return open('scale');}};
  H.Recipes = API;
  H['recipes'] = API;
  H.RecipeScaler = SCALER;
  H['recipe-scaler'] = SCALER;
  console.info('[HalDo Recipe Studio] Gemeinsame Rezepte-/Portionsskalierungs-App bereit; lokale Datenhaltung, kein externer Dienst.');
})(window, document);

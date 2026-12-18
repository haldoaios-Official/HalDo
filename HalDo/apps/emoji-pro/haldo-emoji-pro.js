/* HalDo Emoji Pro Max — locally composed expressive scenes and shareable stickers.
 * A true provider-generated image requires an explicitly connected HalDoServices.emoji.generate adapter.
 * No external API key, photo, chat content or prompt is uploaded by this module by default.
 */
(function (global) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (H.EmojiPro && H.EmojiPro.version) return;

  var STORAGE_KEY = 'haldo_emoji_scenes_v1';
  var STAGING_KEY = STORAGE_KEY + '.migration-staging';
  var MAX_SCENES = 100;
  var MAX_SCENE_BYTES = 1024 * 1024;
  var VAULT_ITERATIONS = 600000;
  var VAULT_VERSION = 1;
  var encoder = new global.TextEncoder();
  var decoder = new global.TextDecoder();
  var activeInstances = 0;
  var activeWindows = new Set();
  var vaultKey = null;
  var vaultSalt = null;
  var vaultReady = false;
  var vaultScenes = [];
  var vaultGeneration = 0;
  var vaultRevision = 0;
  var persistQueue = Promise.resolve();
  var ACTIONS = [
    { id:'think', label:'💭 An dich denken', words:['denke','gedanke','vermiss','an dich','denk an','miss you'], symbol:'💭' },
    { id:'walk', label:'🚶 Aufeinander zulaufen', words:['lauf','laufen','aufeinander','zu dir kommen','entgegen'], symbol:'🚶‍♀️ ➜ 🚶‍♂️' },
    { id:'hug', label:'🫂 Umarmen', words:['umarm','hug','armen'], symbol:'🫂' },
    { id:'cuddle', label:'🛋️ Kuscheln', words:['kuschel','kuscheln','gemütlich','cozy'], symbol:'🛋️💞' },
    { id:'drink', label:'☕ Zusammen trinken', words:['tee','kaffee','kaffe','wasser','wein','bier','sekt','alkohol','spirituose','schnaps','trink','drink','cappuccino','cocktail'], symbol:'☕' },
    { id:'meal', label:'🍽️ Zusammen essen', words:['essen','pizza','restaurant','mahlzeit','frühstück','mittag','abendessen'], symbol:'🍽️' },
    { id:'heart', label:'💗 Herzgruß', words:['liebe','herz','lieb','romant','kuss','küssen'], symbol:'💗' },
    { id:'celebrate', label:'🥳 Gemeinsam feiern', words:['feier','party','geburtstag','anstoßen','prost'], symbol:'🥳' }
  ];
  var PERSONAS = [
    { id:'woman', label:'Weiblich', emoji:'👩🏻‍🦱' },
    { id:'man', label:'Männlich', emoji:'👨🏻‍🦱' },
    { id:'neutral', label:'Neutral', emoji:'🧑🏻‍🦱' },
    { id:'haldo-human', label:'HalDo Human', emoji:'🧑🏻‍🦱' },
    { id:'ai', label:'HalDo AI', emoji:'🤖💙' },
    { id:'ki', label:'HalDo KI', emoji:'🧠✨' },
    { id:'cyborg', label:'HalDo Cyborg', emoji:'🦾🤖' },
    { id:'robot', label:'HalDo Roboter', emoji:'🤖' },
    { id:'hologram', label:'HalDo Hologramm', emoji:'👤💎' }
  ];
  var DRINKS = [
    { id:'tea', label:'Tee', emoji:'🍵' },
    { id:'coffee', label:'Kaffee', emoji:'☕' },
    { id:'water', label:'Wasser', emoji:'🥛💧' },
    { id:'juice', label:'Saft', emoji:'🧃' },
    { id:'wine', label:'Wein', emoji:'🍷' },
    { id:'beer', label:'Bier', emoji:'🍺' },
    { id:'sparkling', label:'Sekt', emoji:'🥂' },
    { id:'cocktail', label:'Cocktail', emoji:'🍹' },
    { id:'alcohol', label:'Alkoholisches Getränk', emoji:'🍸' }
  ];
  var THEMES = [
    { id:'cosmic', label:'Kosmisch', background:'linear-gradient(135deg,#101d39,#34224b 55%,#111827)' },
    { id:'sunset', label:'Sonnenuntergang', background:'linear-gradient(135deg,#492c48,#b85d58 55%,#f0ad6d)' },
    { id:'garden', label:'Garten', background:'linear-gradient(135deg,#123b37,#2a6952 55%,#9fb875)' },
    { id:'dream', label:'Traumwelt', background:'linear-gradient(135deg,#293b69,#6b5b9e 55%,#d28ba5)' },
    { id:'gold', label:'Goldlicht', background:'linear-gradient(135deg,#302516,#8b642f 55%,#e0bd78)' }
  ];

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function xmlEscape(value) {
    return escapeHtml(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  }
  function uid() {
    return 'emoji-scene-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
  }
  function validateScenes(value) {
    if (!Array.isArray(value) || value.length > MAX_SCENES) return null;
    var scenes = [];
    for (var i = 0; i < value.length; i++) {
      var scene = value[i];
      if (!scene || typeof scene !== 'object' || Array.isArray(scene) ||
          typeof scene.id !== 'string' || !scene.id || scene.id.length > 120 ||
          typeof scene.summary !== 'string' || scene.summary.length > 1200) return null;
      scenes.push(cloneJson(scene));
    }
    try {
      if (encoder.encode(JSON.stringify(scenes)).byteLength > MAX_SCENE_BYTES) return null;
    } catch (error) {
      return null;
    }
    return scenes;
  }
  function readRawStorage(key) {
    try { return global.localStorage.getItem(key); }
    catch (error) { return null; }
  }
  function readLegacyScenes() {
    var raw = readRawStorage(STORAGE_KEY);
    if (raw == null) return [];
    try {
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (validateScenes(parsed) || []) : [];
    } catch (error) {
      return [];
    }
  }
  function readScenes() {
    return vaultReady ? cloneJson(vaultScenes) : [];
  }
  function toB64(bytes) {
    var binary = '';
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return global.btoa(binary);
  }
  function fromB64(value, maxBytes) {
    if (typeof value !== 'string' || !value || value.length > 4 * Math.ceil(maxBytes / 3) ||
        value.length % 4 !== 0 ||
        !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
      throw new Error('Der Emoji-Tresor enthält ungültige oder zu große Binärdaten.');
    }
    var binary = global.atob(value);
    if (binary.length > maxBytes) throw new Error('Der Emoji-Tresor überschreitet die Speichergrenze.');
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  function supportsVaultCrypto() {
    return !!(global.isSecureContext && global.crypto && global.crypto.subtle &&
      global.crypto.getRandomValues && global.TextEncoder && global.TextDecoder);
  }
  function deriveVaultKey(passphrase, salt) {
    return global.crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
      .then(function (baseKey) {
        return global.crypto.subtle.deriveKey(
          { name:'PBKDF2', salt:salt, iterations:VAULT_ITERATIONS, hash:'SHA-256' },
          baseKey, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']
        );
      });
  }
  async function buildVaultEnvelope(scenes, key, salt) {
    var validated = validateScenes(scenes);
    if (!validated) throw new Error('Die Emoji-Szenen sind ungültig oder überschreiten die Speichergrenze.');
    var plain = encoder.encode(JSON.stringify(validated));
    var iv = global.crypto.getRandomValues(new Uint8Array(12));
    var cipher = await global.crypto.subtle.encrypt({ name:'AES-GCM', iv:iv }, key, plain);
    return {
      v:VAULT_VERSION, algorithm:'AES-GCM-256', kdf:'PBKDF2-SHA-256',
      iterations:VAULT_ITERATIONS, salt:toB64(salt), iv:toB64(iv),
      cipher:toB64(new Uint8Array(cipher)), updatedAt:new Date().toISOString()
    };
  }
  function validateVaultEnvelope(envelope) {
    if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) ||
        envelope.v !== VAULT_VERSION || envelope.algorithm !== 'AES-GCM-256' ||
        envelope.kdf !== 'PBKDF2-SHA-256' || envelope.iterations !== VAULT_ITERATIONS ||
        typeof envelope.salt !== 'string' || typeof envelope.iv !== 'string' ||
        typeof envelope.cipher !== 'string') {
      throw new Error('Das gespeicherte Emoji-Tresorformat ist unbekannt oder beschädigt.');
    }
    var salt = fromB64(envelope.salt, 16);
    var iv = fromB64(envelope.iv, 12);
    var cipher = fromB64(envelope.cipher, MAX_SCENE_BYTES + 16);
    if (salt.length !== 16 || iv.length !== 12 || cipher.length < 16) {
      throw new Error('Der gespeicherte Emoji-Tresor ist unvollständig.');
    }
    return { salt:salt, iv:iv, cipher:cipher };
  }
  async function decryptVaultEnvelope(envelope, key) {
    var decoded = validateVaultEnvelope(envelope);
    var plain = await global.crypto.subtle.decrypt({ name:'AES-GCM', iv:decoded.iv }, key, decoded.cipher);
    var parsed;
    try { parsed = JSON.parse(decoder.decode(plain)); }
    catch (error) { throw new Error('Der Emoji-Tresorinhalt ist beschädigt.'); }
    var scenes = validateScenes(parsed);
    if (!scenes) throw new Error('Der entschlüsselte Emoji-Tresor hat kein gültiges Szenenformat.');
    return scenes;
  }
  function saveEnvelope(envelope) {
    var serialized = JSON.stringify(envelope);
    try {
      global.localStorage.setItem(STORAGE_KEY, serialized);
      return global.localStorage.getItem(STORAGE_KEY) === serialized;
    } catch (error) {
      return false;
    }
  }
  function detectVaultMode() {
    var raw = readRawStorage(STORAGE_KEY);
    if (raw == null) return 'setup';
    try {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return validateScenes(parsed) ? 'migrate' : 'invalid';
      if (parsed && parsed.v === VAULT_VERSION &&
          parsed.algorithm === 'AES-GCM-256' && parsed.kdf === 'PBKDF2-SHA-256') return 'unlock';
      return 'invalid';
    } catch (error) {
      return 'invalid';
    }
  }
  function emitVaultUpdate() {
    try { global.dispatchEvent(new global.CustomEvent('haldo:emoji-vault-updated')); } catch (error) {}
  }
  function lockVault(emit) {
    vaultGeneration++;
    vaultRevision++;
    vaultKey = null;
    vaultSalt = null;
    vaultReady = false;
    vaultScenes = [];
    if (emit !== false) emitVaultUpdate();
  }
  function assertVaultAttempt(attempt, id, root) {
    if (attempt !== vaultGeneration || !activeWindows.has(id) || !root || !root.isConnected) {
      var error = new Error('Der Emoji-Tresorvorgang wurde abgebrochen, weil das Fenster geschlossen wurde.');
      error.name = 'AbortError';
      throw error;
    }
  }
  async function setupVault(passphrase, confirmation, mode, oldRaw, attempt, id, root) {
    if (!supportsVaultCrypto()) throw new Error('Dieser Browser bietet in diesem sicheren Kontext keine WebCrypto-Unterstützung.');
    if (passphrase.length < 12) throw new Error('Die Tresor-Passphrase muss mindestens 12 Zeichen lang sein.');
    if (passphrase !== confirmation) throw new Error('Die Passphrasen stimmen nicht überein.');
    if (mode === 'migrate' && oldRaw == null) throw new Error('Der alte Emoji-Szenenbestand ist nicht mehr verfügbar.');
    if (mode === 'setup' && oldRaw != null) throw new Error('Der Speicherzustand hat sich geändert. Bitte öffne den Emoji-Tresor erneut.');
    var scenes = mode === 'migrate' ? readLegacyScenes() : [];
    if (mode === 'migrate' && readRawStorage(STORAGE_KEY) !== oldRaw) throw new Error('Der alte Emoji-Szenenbestand wurde parallel geändert. Bitte öffne den Tresor erneut.');
    var salt = global.crypto.getRandomValues(new Uint8Array(16));
    var key = await deriveVaultKey(passphrase, salt);
    assertVaultAttempt(attempt, id, root);
    var envelope = await buildVaultEnvelope(scenes, key, salt);
    var roundTrip = await decryptVaultEnvelope(envelope, key);
    if (JSON.stringify(roundTrip) !== JSON.stringify(scenes)) {
      throw new Error('Die interne Prüfung der verschlüsselten Szenen ist fehlgeschlagen.');
    }
    assertVaultAttempt(attempt, id, root);
    var serialized = JSON.stringify(envelope);
    var staged = false;
    try {
      if (mode === 'migrate') {
        if (global.localStorage.getItem(STORAGE_KEY) !== oldRaw) throw new Error('Der alte Szenenbestand wurde parallel geändert. Er bleibt unverändert.');
        try {
          global.localStorage.setItem(STAGING_KEY, serialized);
        } catch (stageError) {
          throw new Error('Die verschlüsselte Migrations-Zwischensicherung konnte nicht geschrieben werden. Der alte Szenenbestand bleibt erhalten.');
        }
        if (global.localStorage.getItem(STAGING_KEY) !== serialized) {
          throw new Error('Die verschlüsselte Migrations-Zwischensicherung konnte nicht bestätigt werden. Der alte Szenenbestand bleibt erhalten.');
        }
        staged = true;
        assertVaultAttempt(attempt, id, root);
        if (global.localStorage.getItem(STORAGE_KEY) !== oldRaw) throw new Error('Der alte Szenenbestand wurde während der Migration geändert.');
      }
      if (!saveEnvelope(envelope)) throw new Error('Der verschlüsselte Emoji-Tresor konnte nicht bestätigt gespeichert werden. Der alte Szenenbestand bleibt erhalten.');
      var stored = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || 'null');
      var verified = await decryptVaultEnvelope(stored, key);
      if (JSON.stringify(verified) !== JSON.stringify(scenes)) {
        throw new Error('Die Read-back-Prüfung des Emoji-Tresors ist fehlgeschlagen.');
      }
      assertVaultAttempt(attempt, id, root);
      if (staged) {
        global.localStorage.removeItem(STAGING_KEY);
        if (global.localStorage.getItem(STAGING_KEY) !== null) {
          throw new Error('Der verschlüsselte Tresor ist gespeichert, aber die Migrations-Zwischensicherung konnte nicht entfernt werden.');
        }
      }
      vaultKey = key;
      vaultSalt = salt;
      vaultScenes = scenes;
      vaultReady = true;
      vaultRevision++;
      return true;
    } catch (error) {
      try {
        if (global.localStorage.getItem(STORAGE_KEY) === serialized) {
          if (oldRaw == null) global.localStorage.removeItem(STORAGE_KEY);
          else global.localStorage.setItem(STORAGE_KEY, oldRaw);
          if (global.localStorage.getItem(STORAGE_KEY) !== oldRaw) {
            throw new Error('Der ursprüngliche Szenenbestand konnte nicht wiederhergestellt werden.');
          }
        }
        if (staged && global.localStorage.getItem(STORAGE_KEY) === oldRaw) {
          global.localStorage.removeItem(STAGING_KEY);
        }
      } catch (rollbackError) {
        throw new Error(String(error && error.message || error) + ' Wiederherstellung benötigt Aufmerksamkeit: ' + String(rollbackError && rollbackError.message || rollbackError));
      }
      throw error;
    }
  }
  async function unlockVault(passphrase, attempt, id, root) {
    if (!supportsVaultCrypto()) throw new Error('Dieser Browser bietet in diesem sicheren Kontext keine WebCrypto-Unterstützung.');
    var raw = global.localStorage.getItem(STORAGE_KEY);
    var envelope;
    try { envelope = JSON.parse(raw || 'null'); }
    catch (error) { throw new Error('Der gespeicherte Emoji-Tresor ist beschädigt.'); }
    var decoded = validateVaultEnvelope(envelope);
    var key = await deriveVaultKey(passphrase, decoded.salt);
    assertVaultAttempt(attempt, id, root);
    var scenes;
    try {
      scenes = await decryptVaultEnvelope(envelope, key);
    } catch (error) {
      if (error && error.name === 'OperationError') {
        throw new Error('Passphrase falsch oder der verschlüsselte Emoji-Tresor ist beschädigt.');
      }
      throw error;
    }
    assertVaultAttempt(attempt, id, root);
    vaultKey = key;
    vaultSalt = decoded.salt;
    vaultScenes = scenes;
    vaultReady = true;
    vaultRevision++;
    return true;
  }
  function writeScenes(nextScenes) {
    if (!vaultReady || !vaultKey || !vaultSalt) return Promise.resolve(false);
    var snapshot = validateScenes(nextScenes);
    if (!snapshot) return Promise.resolve(false);
    var expectedRevision = vaultRevision;
    var expectedGeneration = vaultGeneration;
    var key = vaultKey;
    var salt = vaultSalt;
    var operation = async function () {
      if (!vaultReady || vaultKey !== key || vaultSalt !== salt ||
          expectedGeneration !== vaultGeneration || expectedRevision !== vaultRevision) return false;
      try {
        var envelope = await buildVaultEnvelope(snapshot, key, salt);
        if (!vaultReady || vaultKey !== key || vaultSalt !== salt ||
            expectedGeneration !== vaultGeneration || expectedRevision !== vaultRevision) return false;
        if (!saveEnvelope(envelope)) return false;
        vaultScenes = snapshot;
        vaultRevision++;
        emitVaultUpdate();
        return true;
      } catch (error) {
        return false;
      }
    };
    var pending = persistQueue.then(operation, operation);
    persistQueue = pending.then(function () {}, function () {});
    return pending.then(function (value) { return value === true; }, function () { return false; });
  }
  function persona(id) {
    return PERSONAS.find(function (item) { return item.id === id; }) || PERSONAS[2];
  }
  function action(id) {
    return ACTIONS.find(function (item) { return item.id === id; }) || ACTIONS[0];
  }
  function drink(id) {
    return DRINKS.find(function (item) { return item.id === id; }) || DRINKS[0];
  }
  function theme(id) {
    return THEMES.find(function (item) { return item.id === id; }) || THEMES[0];
  }
  function inferPrompt(prompt) {
    var text = String(prompt || '').toLocaleLowerCase('de');
    var matches = ACTIONS.map(function (item) {
      var positions = item.words.map(function (word) { return text.indexOf(word); }).filter(function (position) { return position >= 0; });
      return positions.length ? { id:item.id, position:Math.min.apply(Math,positions) } : null;
    }).filter(Boolean).sort(function (a,b) { return a.position-b.position; });
    var sequence = matches.map(function (item) { return item.id; });
    if (!sequence.length) sequence = ['heart'];
    var selectedDrink = 'tea';
    if (/kaffee|kaffe|cappuccino/.test(text)) selectedDrink = 'coffee';
    else if (/wasser/.test(text)) selectedDrink = 'water';
    else if (/wein/.test(text)) selectedDrink = 'wine';
    else if (/bier/.test(text)) selectedDrink = 'beer';
    else if (/sekt|anstoßen|prost/.test(text)) selectedDrink = 'sparkling';
    else if (/cocktail/.test(text)) selectedDrink = 'cocktail';
    else if (/alkohol|spirituose|schnaps/.test(text)) selectedDrink = 'alcohol';
    else if (/saft/.test(text)) selectedDrink = 'juice';
    return { action:sequence[0], actions:sequence, drink:selectedDrink };
  }
  function glyphForAction(state,id) {
    if (id === 'drink') return drink(state.drink).emoji;
    if (id === 'meal') return '🍽️🥗🍕';
    if (id === 'celebrate') return '🎉🥂';
    if (id === 'hug') return '🫂💗';
    if (id === 'cuddle') return '🛋️💞';
    if (id === 'walk') return '👣➡️👣';
    if (id === 'think') return '💭';
    return '💗✨';
  }
  function personVisual(id) {
    var p = persona(id);
    return p.emoji;
  }
  function photoOptions() {
    var lib = H.PersonalPhotoLibrary;
    return lib && typeof lib.list === 'function' ? lib.list() : [];
  }
  function photoAsset(id) {
    if (!id || id === 'none') return null;
    var lib = H.PersonalPhotoLibrary;
    if (!lib || typeof lib.getAsset !== 'function') return null;
    var photo = lib.getAsset(id);
    if (!photo || !/^assets\/avatars\/personal\/[A-Za-z0-9._-]+\.webp$/.test(String(photo.src || ''))) return null;
    return photo;
  }
  function photoSelectMarkup(which, selected, instanceId) {
    var options = photoOptions();
    var fieldId = String(instanceId || 'hemo') + '-photo-' + which;
    var personLabel = which === 'a' ? 'Person A' : which === 'b' ? 'Person B' : 'Person ' + String(which).toUpperCase();
    return '<label class="hemo-label" for="'+escapeHtml(fieldId)+'">Persönliches Foto für '+escapeHtml(personLabel)+'</label><select id="'+escapeHtml(fieldId)+'" class="hemo-field" data-photo-'+which+'><option value="none">Nur Emoji / Figur</option>' +
      options.map(function (item) { return '<option value="'+escapeHtml(item.id)+'" '+(item.id===selected?'selected':'')+'>'+escapeHtml(item.label)+'</option>'; }).join('') +
      '</select><div class="hemo-muted">Deine freigegebenen HalDo-Porträts bleiben lokal auf der Seite und werden nicht an eine KI hochgeladen.</div>';
  }
  function personArtwork(personId, photoId, className) {
    var photo = photoAsset(photoId);
    return photo
      ? '<img class="'+className+'" src="'+escapeHtml(photo.src)+'" alt="'+escapeHtml(photo.alt)+'" loading="eager" decoding="async">'
      : '<span>'+escapeHtml(personVisual(personId))+'</span>';
  }
  function buildSummary(state) {
    var a = persona(state.personA), b = persona(state.personB);
    var ids = state.actions || [state.action];
    var sequence = ids.map(function (id) {
      return id === 'drink' ? drink(state.drink).label + ' trinken' : action(id).label.replace(/^[^\s]+\s*/, '');
    });
    var result = a.label + ' und ' + b.label + ': ' + sequence.join(' → ');
    if (state.thought) result += ' · Gedanke: ' + state.thought;
    return result;
  }
  function symbolsFor(state) {
    var a = personVisual(state.personA), b = personVisual(state.personB);
    var sequence = (state.actions || [state.action]).map(function (id) { return glyphForAction(state,id); });
    return a + ' ' + sequence.join(' ➜ ') + ' ' + b;
  }
  function defaultState() {
    return {
      id:uid(), name:'Mein HalDo Emoji', prompt:'Ich denke an dich 💙', action:'think', actions:['think'],
      personA:'haldo-human', personB:'woman', photoA:'portrait', photoB:'none', drink:'tea', theme:'cosmic',
      thought:'Ich denke an dich', thoughtPosition:'a', createdAt:new Date().toISOString()
    };
  }
  function normalizeState(state) {
    var defaults = defaultState();
    var next = Object.assign(defaults, state || {});
    if (!ACTIONS.some(function (x) { return x.id === next.action; })) next.action = 'heart';
    next.actions = Array.isArray(next.actions)
      ? next.actions.filter(function (id,index,all) { return ACTIONS.some(function (x) { return x.id === id; }) && all.indexOf(id) === index; }).slice(0,8)
      : [next.action];
    if (!next.actions.length) next.actions = [next.action];
    next.action = next.actions[0];
    if (!PERSONAS.some(function (x) { return x.id === next.personA; })) next.personA = 'woman';
    if (!PERSONAS.some(function (x) { return x.id === next.personB; })) next.personB = 'man';
    var availablePhotos = photoOptions();
    if (!availablePhotos.some(function (x) { return x.id === next.photoA; })) next.photoA = 'none';
    if (!availablePhotos.some(function (x) { return x.id === next.photoB; })) next.photoB = 'none';
    if (!DRINKS.some(function (x) { return x.id === next.drink; })) next.drink = 'tea';
    if (!THEMES.some(function (x) { return x.id === next.theme; })) next.theme = 'cosmic';
    next.name = String(next.name || 'Mein HalDo Emoji').slice(0, 60);
    next.prompt = String(next.prompt || '').slice(0, 500);
    next.thought = String(next.thought || '').slice(0, 110);
    next.thoughtPosition = next.thoughtPosition === 'b' ? 'b' : 'a';
    next.summary = buildSummary(next);
    next.symbols = symbolsFor(next);
    return next;
  }
  function normalizeProviderScene(currentState, result) {
    var scene = result && result.scene;
    if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
      throw new Error('Der Emoji-Dienst hat keine gültige Szenenbeschreibung zurückgegeben.');
    }
    var has = function (key) { return Object.prototype.hasOwnProperty.call(scene, key); };
    var patch = {};
    var supplied = false;
    if (has('actions')) {
      if (!Array.isArray(scene.actions) || scene.actions.length < 1 || scene.actions.length > 8 ||
          scene.actions.some(function (id, index, all) {
            return !ACTIONS.some(function (item) { return item.id === id; }) || all.indexOf(id) !== index;
          })) {
        throw new Error('Der Emoji-Dienst hat eine ungültige Handlungsreihenfolge geliefert.');
      }
      patch.actions = scene.actions.slice();
      supplied = true;
    }
    if (has('action')) {
      if (!ACTIONS.some(function (item) { return item.id === scene.action; })) {
        throw new Error('Der Emoji-Dienst hat eine ungültige Handlung geliefert.');
      }
      if (patch.actions && patch.actions[0] !== scene.action) {
        throw new Error('Handlung und Handlungsreihenfolge des Emoji-Dienstes widersprechen sich.');
      }
      patch.action = scene.action;
      if (!patch.actions) patch.actions = [scene.action];
      supplied = true;
    }
    if (has('personA')) {
      if (!PERSONAS.some(function (item) { return item.id === scene.personA; })) {
        throw new Error('Der Emoji-Dienst hat eine ungültige erste Figur geliefert.');
      }
      patch.personA = scene.personA;
      supplied = true;
    }
    if (has('personB')) {
      if (!PERSONAS.some(function (item) { return item.id === scene.personB; })) {
        throw new Error('Der Emoji-Dienst hat eine ungültige zweite Figur geliefert.');
      }
      patch.personB = scene.personB;
      supplied = true;
    }
    if (has('drink')) {
      if (!DRINKS.some(function (item) { return item.id === scene.drink; })) {
        throw new Error('Der Emoji-Dienst hat ein ungültiges Getränk geliefert.');
      }
      patch.drink = scene.drink;
      supplied = true;
    }
    if (has('thought')) {
      if (typeof scene.thought !== 'string' || scene.thought.length > 110) {
        throw new Error('Die Gedankenblase des Emoji-Dienstes ist ungültig oder zu lang.');
      }
      patch.thought = scene.thought;
      supplied = true;
    }
    if (has('thoughtPosition')) {
      if (scene.thoughtPosition !== 'a' && scene.thoughtPosition !== 'b') {
        throw new Error('Die Position der Gedankenblase des Emoji-Dienstes ist ungültig.');
      }
      patch.thoughtPosition = scene.thoughtPosition;
      supplied = true;
    }
    if (has('theme')) {
      if (!THEMES.some(function (item) { return item.id === scene.theme; })) {
        throw new Error('Der Emoji-Dienst hat einen ungültigen Hintergrundstil geliefert.');
      }
      patch.theme = scene.theme;
      supplied = true;
    }
    if (has('name')) {
      if (typeof scene.name !== 'string' || !scene.name.trim() || scene.name.length > 60) {
        throw new Error('Der Motivname des Emoji-Dienstes ist ungültig oder zu lang.');
      }
      patch.name = scene.name;
      supplied = true;
    }
    if (!supplied) {
      throw new Error('Der Emoji-Dienst hat keine unterstützten Szenenparameter zurückgegeben.');
    }
    // The user's prompt and selected public-persona photos are retained locally.
    // The adapter can return scene metadata, not replace photo resources or prompt text.
    return normalizeState(Object.assign({}, currentState, patch));
  }

  function createSvg(state) {
    var s = normalizeState(state), t = theme(s.theme);
    var bg = {
      cosmic:['#101d39','#34224b','#111827'],
      sunset:['#492c48','#b85d58','#f0ad6d'],
      garden:['#123b37','#2a6952','#9fb875'],
      dream:['#293b69','#6b5b9e','#d28ba5'],
      gold:['#302516','#8b642f','#e0bd78']
    }[s.theme] || ['#101d39','#34224b','#111827'];
    var a = persona(s.personA), b = persona(s.personB);
    var photoA = photoAsset(s.photoA), photoB = photoAsset(s.photoB);
    var photoDefs = '<clipPath id="photoAClip"><circle cx="280" cy="315" r="76"/></clipPath><clipPath id="photoBClip"><circle cx="720" cy="315" r="76"/></clipPath>';
    var photoMarkA = photoA ? '<image href="'+xmlEscape(photoA.src)+'" x="204" y="239" width="152" height="152" preserveAspectRatio="xMidYMid slice" clip-path="url(#photoAClip)"/>' : '<text x="280" y="355" font-size="116">'+xmlEscape(a.emoji)+'</text>';
    var photoMarkB = photoB ? '<image href="'+xmlEscape(photoB.src)+'" x="644" y="239" width="152" height="152" preserveAspectRatio="xMidYMid slice" clip-path="url(#photoBClip)"/>' : '<text x="720" y="355" font-size="116">'+xmlEscape(b.emoji)+'</text>';
    var actionGlyph = (s.actions || [s.action]).map(function (id) { return glyphForAction(s,id); }).join(' ➜ ');
    var actionFontSize = (s.actions || [s.action]).length > 2 ? 42 : (s.actions || [s.action]).length === 2 ? 60 : 88;
    var thought = s.thought ? '<g><rect x="315" y="58" width="370" height="96" rx="28" fill="#ffffff" fill-opacity=".95"/><circle cx="340" cy="164" r="13" fill="#ffffff"/><circle cx="324" cy="184" r="7" fill="#ffffff"/><text x="500" y="98" text-anchor="middle" fill="#202238" font-size="24" font-family="Arial,sans-serif">💭 '+xmlEscape(s.thought.slice(0,38))+'</text></g>' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="600" viewBox="0 0 1000 600">' +
      '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+bg[0]+'"/><stop offset=".55" stop-color="'+bg[1]+'"/><stop offset="1" stop-color="'+bg[2]+'"/></linearGradient><radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'+photoDefs+'</defs>' +
      '<rect width="1000" height="600" rx="42" fill="url(#bg)"/><circle cx="500" cy="300" r="340" fill="url(#halo)"/>' +
      '<circle cx="130" cy="100" r="3" fill="#fff" opacity=".8"/><circle cx="845" cy="95" r="4" fill="#fff" opacity=".7"/><circle cx="760" cy="470" r="3" fill="#fff" opacity=".55"/>' +
      '<text x="500" y="42" text-anchor="middle" font-family="Arial,sans-serif" fill="#fff" fill-opacity=".78" font-size="18">HALDO EMOJI PRO MAX</text>' +
      thought +
      '<g text-anchor="middle" font-family="Arial,sans-serif"><circle cx="280" cy="315" r="78" fill="#ffffff" fill-opacity=".12" stroke="#ffffff" stroke-opacity=".45" stroke-width="3"/><circle cx="720" cy="315" r="78" fill="#ffffff" fill-opacity=".12" stroke="#ffffff" stroke-opacity=".45" stroke-width="3"/>'+photoMarkA+photoMarkB+
      '<text x="500" y="290" font-size="'+actionFontSize+'">'+xmlEscape(actionGlyph)+'</text>' +
      '<text x="280" y="410" font-size="20" fill="#fff" fill-opacity=".88">'+xmlEscape(a.label)+'</text><text x="720" y="410" font-size="20" fill="#fff" fill-opacity=".88">'+xmlEscape(b.label)+'</text>' +
      '<text x="500" y="520" font-size="26" fill="#fff" font-weight="700">'+xmlEscape(s.name)+'</text></g>' +
      '<text x="500" y="558" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" fill="#fff" fill-opacity=".68">Ein lokal erstelltes HalDo Emoji Motiv</text></svg>';
  }
  function sceneHtml(state) {
    var s = normalizeState(state), t = theme(s.theme);
    var ids = s.actions || [s.action];
    var actionSequence = ids.map(function (id) { return glyphForAction(s,id); });
    var actionLabels = ids.map(function (id) {
      return id === 'drink' ? drink(s.drink).label + ' trinken' : action(id).label.replace(/^[^\s]+\s*/, '');
    });
    var prop = actionSequence.join(' ➜ ');
    var thought = s.thought ? '<div class="hemo-thought '+(s.thoughtPosition === 'b' ? 'right' : 'left')+'"><span>💭</span><strong>'+escapeHtml(s.thought)+'</strong></div>' : '';
    return '<div class="hemo-scene" style="background:'+t.background+'">' +
      '<div class="hemo-scene-brand">🦚 HALDO EMOJI PRO MAX</div>' + thought +
      '<div class="hemo-scene-stage"><div class="hemo-person">'+personArtwork(s.personA,s.photoA,'hemo-person-photo')+'<small>'+escapeHtml(persona(s.personA).label)+'</small></div>' +
      '<div class="hemo-scene-action"><span>'+escapeHtml(prop)+'</span><small>'+escapeHtml(actionLabels.join(' → '))+'</small></div>' +
      '<div class="hemo-person">'+personArtwork(s.personB,s.photoB,'hemo-person-photo')+'<small>'+escapeHtml(persona(s.personB).label)+'</small></div></div>' +
      '<div class="hemo-scene-title">'+escapeHtml(s.name)+'</div><div class="hemo-scene-caption">'+escapeHtml(s.prompt)+'</div></div>';
  }
  function baseStyles() {
    return [
      '.hemo-root{height:100%;min-height:0;overflow:auto;padding:14px;color:#eff8ff;font:13px/1.5 system-ui,sans-serif;background:radial-gradient(900px 420px at 0% 0%,rgba(0,210,220,.12),transparent 60%),#071321;box-sizing:border-box}',
      '.hemo-root *{box-sizing:border-box}.hemo-hero{padding:15px 17px;border:1px solid rgba(69,216,237,.25);border-radius:16px;background:linear-gradient(125deg,rgba(18,73,93,.55),rgba(44,34,81,.55));margin-bottom:12px}',
      '.hemo-title{font-size:20px;font-weight:850}.hemo-muted{font-size:11px;color:#a8bfd2}.hemo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}',
      '.hemo-card{min-width:0;padding:12px;border:1px solid rgba(139,190,220,.17);background:rgba(9,27,44,.88);border-radius:13px;margin:9px 0}',
      '.hemo-label{display:block;color:#b8d0df;font-size:11px;font-weight:700;margin:3px 0 5px}.hemo-field{width:100%;min-width:0;padding:9px 10px;border:1px solid rgba(139,190,220,.24);border-radius:9px;background:#071827;color:#f2f8fc;font:inherit}',
      '.hemo-btn{min-height:36px;padding:8px 11px;border:1px solid rgba(69,216,237,.3);border-radius:9px;color:#eefaff;background:rgba(18,64,87,.72);cursor:pointer;font:inherit}.hemo-btn.primary{background:linear-gradient(120deg,rgba(0,190,210,.26),rgba(135,91,197,.3));border-color:#45d8ed}.hemo-btn:focus-visible,.hemo-field:focus-visible{outline:2px solid #45d8ed;outline-offset:2px}',
      '.hemo-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.hemo-preview{min-height:300px;padding:8px;border:1px solid rgba(69,216,237,.2);border-radius:16px;background:#06101b}',
      '.hemo-scene{position:relative;display:flex;flex-direction:column;justify-content:space-between;align-items:center;min-height:300px;padding:20px 16px;border-radius:12px;overflow:hidden;text-align:center}',
      '.hemo-scene-brand{font-size:10px;font-weight:800;letter-spacing:.18em;color:rgba(255,255,255,.75)}.hemo-scene-stage{display:flex;align-items:center;justify-content:center;gap:clamp(8px,4vw,36px);width:100%;padding:36px 0 22px}',
      '.hemo-person,.hemo-scene-action{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:36%;min-width:0}.hemo-person>span{font-size:clamp(42px,8vw,82px);filter:drop-shadow(0 10px 12px rgba(0,0,0,.2))}.hemo-person-photo{width:clamp(62px,10vw,112px);height:clamp(62px,10vw,112px);border-radius:50%;object-fit:cover;object-position:50% 24%;border:3px solid rgba(255,255,255,.82);box-shadow:0 10px 22px rgba(0,0,0,.28)}.hemo-person small,.hemo-scene-action small{font-size:10px;color:rgba(255,255,255,.74)}.hemo-scene-action>span{font-size:clamp(35px,6vw,65px)}',
      '.hemo-thought{position:absolute;top:52px;left:8%;max-width:70%;display:flex;gap:8px;align-items:center;padding:11px 15px;border-radius:20px;background:#fff;color:#25243a;box-shadow:0 6px 20px rgba(0,0,0,.18);transform:rotate(-2deg)}.hemo-thought.right{left:auto;right:8%;transform:rotate(2deg)}.hemo-thought span{font-size:23px}.hemo-thought strong{font-size:13px;overflow-wrap:anywhere}',
      '.hemo-scene-title{font-size:20px;font-weight:850;color:#fff}.hemo-scene-caption{max-width:90%;font-size:11px;color:rgba(255,255,255,.72);overflow-wrap:anywhere}',
      '.hemo-status{min-height:20px;font-size:11px;color:#a9c5d8}.hemo-saved{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.hemo-saved button{display:flex;flex-direction:column;gap:6px;min-height:82px;text-align:left;white-space:normal}.hemo-saved strong{font-size:12px}.hemo-empty{padding:14px;border:1px dashed rgba(139,190,220,.2);border-radius:10px;color:#a8bfd2}',
      '@media(max-width:620px){.hemo-root{padding:8px}.hemo-grid{grid-template-columns:1fr}.hemo-preview{min-height:250px}.hemo-scene{min-height:260px;padding:14px 8px}.hemo-thought{top:42px;left:4%;max-width:78%}.hemo-person>span{font-size:46px}.hemo-scene-action>span{font-size:32px}}',
      '@media(prefers-reduced-motion:reduce){.hemo-root *{scroll-behavior:auto!important;transition:none!important}}'
    ].join('');
  }
  function blobAsDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(reader.error || new Error('Foto konnte nicht eingebettet werden.')); };
      reader.readAsDataURL(blob);
    });
  }
  async function createPortableSvg(state) {
    var normalized = normalizeState(state), svg = createSvg(normalized), ids = [normalized.photoA, normalized.photoB];
    var replacements = {};
    for (var i = 0; i < ids.length; i++) {
      var photo = photoAsset(ids[i]);
      if (!photo || replacements[photo.src]) continue;
      var response = await fetch(photo.src, { credentials:'same-origin' });
      if (!response.ok) throw new Error('Dein HalDo-Porträt konnte nicht lokal geladen werden ('+response.status+').');
      replacements[photo.src] = await blobAsDataUrl(await response.blob());
    }
    Object.keys(replacements).forEach(function (src) {
      svg = svg.split(src).join(replacements[src]);
    });
    return svg;
  }

  async function createPngBlob(state) {
    var svg = await createPortableSvg(state);
    var blob = new Blob([svg], { type:'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    try {
      var image = new Image();
      await new Promise(function (resolve, reject) {
        image.onload = resolve; image.onerror = reject; image.src = url;
      });
      var canvas = global.document.createElement('canvas');
      canvas.width = 1000; canvas.height = 600;
      var ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas ist nicht verfügbar.');
      ctx.drawImage(image, 0, 0);
      return await new Promise(function (resolve, reject) {
        canvas.toBlob(function (value) {
          if (value) resolve(value);
          else reject(new Error('PNG konnte nicht erstellt werden.'));
        }, 'image/png');
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function open(options) {
    options = options || {};
    if (!H.Win || typeof H.Win.open !== 'function') {
      if (typeof options.onSelect === 'function') options.onSelect(null);
      return null;
    }
    var id = 'hemo-' + Date.now().toString(36) + '-' + (++activeInstances);
    H.Win.open('🎭 HalDo Emoji Pro Max', '<div id="'+id+'" class="hemo-root"></div>', { w:980, h:820 });
    activeWindows.add(id);
    global.setTimeout(function () {
      var root = global.document.getElementById(id);
      if (!root) {
        activeWindows.delete(id);
        if (!activeWindows.size) lockVault();
        return;
      }
      mount(id, options);
    }, 60);
    return id;
  }
  function mount(id, options) {
    var root = global.document.getElementById(id);
    if (!root) return;
    var studioMounted = false;
    var studioCleanup = null;
    var clearStudioSession = function () {
      if (typeof studioCleanup === 'function') {
        var cleanup = studioCleanup;
        studioCleanup = null;
        cleanup();
      }
      studioMounted = false;
    };
    var render = function () {
      if (!root.isConnected) return;
      if (vaultReady) {
        if (!studioMounted) {
          studioMounted = true;
          studioCleanup = mountStudio(id, options);
        } else {
          root.dispatchEvent(new global.CustomEvent('hemo:emoji-scenes-updated'));
        }
      } else {
        clearStudioSession();
        renderVaultGate(root, id);
      }
    };
    var onVaultUpdate = function () { render(); };
    global.addEventListener('haldo:emoji-vault-updated', onVaultUpdate);
    var observer = new global.MutationObserver(function () {
      if (!root.isConnected) {
        observer.disconnect();
        global.removeEventListener('haldo:emoji-vault-updated', onVaultUpdate);
        clearStudioSession();
        activeWindows.delete(id);
        if (!activeWindows.size) lockVault();
      }
    });
    observer.observe(global.document.body, { childList:true, subtree:true });
    render();
  }
  function renderVaultGate(root, id) {
    var mode = detectVaultMode();
    var legacyCount = mode === 'migrate' ? readLegacyScenes().length : 0;
    var title = mode === 'migrate' ? 'Alte Emoji-Motive sicher migrieren' :
      mode === 'setup' ? 'Verschlüsselten Emoji-Tresor erstellen' :
      mode === 'unlock' ? 'Emoji-Tresor entsperren' : 'Emoji-Tresor kann nicht geöffnet werden';
    var description = mode === 'migrate'
      ? legacyCount + ' bisher unverschlüsselte Motive wurden gefunden. Sie werden erst nach deiner Bestätigung verschlüsselt übernommen; der alte Datensatz bleibt bis zur erfolgreichen Read-back-Prüfung erhalten.'
      : mode === 'setup'
        ? 'Deine gespeicherten Motive erhalten einen eigenen lokalen AES-GCM-256-Tresor. Die Passphrase wird nicht gespeichert und kann nicht zurückgesetzt werden.'
        : mode === 'unlock'
          ? 'Gib deine Passphrase ein, um deine lokal verschlüsselten HalDo Emoji-Motive zu öffnen.'
          : 'Das gespeicherte Format ist unbekannt oder beschädigt. HalDo verändert oder löscht diese Daten nicht automatisch.';
    var needsConfirm = mode === 'setup' || mode === 'migrate';
    root.innerHTML = '<style>'+baseStyles()+'</style>' +
      '<section class="hemo-hero"><div class="hemo-title">🔐 HalDo Emoji Pro Max · Privater Szenen-Tresor</div>' +
      '<div class="hemo-muted">Lokale Verschlüsselung · nur nach Passphrase entsperrt · keine automatische Cloud-Übertragung</div></section>' +
      '<section class="hemo-card"><h3>'+escapeHtml(title)+'</h3><p class="hemo-muted">'+escapeHtml(description)+'</p>' +
      (mode === 'invalid'
        ? '<div class="hemo-status" role="alert">Der vorhandene Datensatz bleibt unverändert. Exportiere oder untersuche ihn vor jeder manuellen Wiederherstellung.</div>'
        : '<form data-emoji-vault-form><label class="hemo-label" for="'+escapeHtml(id)+'-vault-pass">Tresor-Passphrase</label>' +
          '<input class="hemo-field" id="'+escapeHtml(id)+'-vault-pass" data-vault-pass type="password" minlength="12" maxlength="256" autocomplete="'+(mode === 'unlock' ? 'current-password' : 'new-password')+'" required>' +
          (needsConfirm ? '<label class="hemo-label" for="'+escapeHtml(id)+'-vault-confirm">Passphrase bestätigen</label><input class="hemo-field" id="'+escapeHtml(id)+'-vault-confirm" data-vault-confirm type="password" minlength="12" maxlength="256" autocomplete="new-password" required>' : '') +
          '<div class="hemo-row" style="margin-top:10px"><button class="hemo-btn primary" type="submit" data-vault-submit>'+ (mode === 'migrate' ? '🔒 Motive verschlüsseln und migrieren' : mode === 'setup' ? '🔐 Tresor erstellen' : 'Tresor entsperren') +'</button></div>' +
          '<div class="hemo-status" data-vault-error role="status" aria-live="polite"></div></form>') +
      '<div class="hemo-muted" style="margin-top:12px">Wichtig: Ohne Passphrase gibt es keinen Zugriff auf den verschlüsselten Szenenbestand. Die Passphrase wird nicht an HalDo oder einen Server übertragen. Die ausgewählten HalDo-Porträts sind weiterhin öffentliche Website-Dateien und keine privaten Uploads.</div></section>';
    var form = root.querySelector('[data-emoji-vault-form]');
    if (!form) return;
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      var passInput = form.querySelector('[data-vault-pass]');
      var confirmInput = form.querySelector('[data-vault-confirm]');
      var passphrase = passInput ? passInput.value : '';
      var confirmation = confirmInput ? confirmInput.value : '';
      var errorEl = form.querySelector('[data-vault-error]');
      var button = form.querySelector('[data-vault-submit]');
      if (button) button.disabled = true;
      if (errorEl) errorEl.textContent = 'Tresor wird lokal vorbereitet und geprüft …';
      var attempt = ++vaultGeneration;
      var oldRaw = readRawStorage(STORAGE_KEY);
      try {
        if (mode === 'unlock') await unlockVault(passphrase, attempt, id, root);
        else if (mode === 'setup' || mode === 'migrate') await setupVault(passphrase, confirmation, mode, oldRaw, attempt, id, root);
        else throw new Error('Der Emoji-Tresor kann nicht geöffnet werden.');
        if (passInput) passInput.value = '';
        if (confirmInput) confirmInput.value = '';
        emitVaultUpdate();
      } catch (error) {
        if (attempt !== vaultGeneration || !root.isConnected) return;
        if (passInput) passInput.value = '';
        if (confirmInput) confirmInput.value = '';
        if (button) button.disabled = false;
        if (errorEl) errorEl.textContent = String(error && error.message || 'Der Emoji-Tresor konnte nicht geöffnet werden.');
      }
    });
  }
  function mountStudio(id, options) {
    var root = global.document.getElementById(id);
    if (!root) return;
    var state = defaultState(), lastGeneratedBy = 'local';
    var status = '';
    var studioGeneration = 1;
    var studioActive = true;
    function isStudioActive(generation) {
      return studioActive && (generation == null || generation === studioGeneration) &&
        root.isConnected && vaultReady;
    }
    root.innerHTML = '<style>'+baseStyles()+'</style>' +
      '<header class="hemo-hero"><div class="hemo-row" style="justify-content:space-between"><div class="hemo-title">🎭 HalDo Emoji Pro Max</div><button class="hemo-btn" type="button" data-emoji-lock>🔒 Tresor sperren</button></div><div class="hemo-muted">Deine Worte werden zu besonderen HalDo-Szenen · Gedankenblasen · zwei Figuren · Gefühle · gemeinsame Momente</div></header>' +
      '<div class="hemo-muted" role="note" style="padding:10px 12px;margin:10px 0;border:1px solid rgba(69,216,237,.25);border-radius:10px">Gespeicherte Szenen werden lokal mit PBKDF2-SHA-256 und AES-GCM-256 verschlüsselt. Der Tresor wird nicht automatisch synchronisiert oder hochgeladen; deine Passphrase wird nie übertragen. Nutzt du ausdrücklich einen verbundenen Emoji-KI-Dienst, kann dieser die von dir gesendete Szenenbeschreibung erhalten. Es gibt keinen Passwort-Reset. Die ausgewählten HalDo-Porträts sind öffentliche Website-Dateien, keine privaten Uploads.</div>' +
      '<div class="hemo-grid"><section class="hemo-card">' +
      '<label class="hemo-label" for="'+id+'-prompt">Beschreibe dein Emoji wie in einem Chat</label><textarea class="hemo-field" id="'+id+'-prompt" data-prompt rows="3" maxlength="500" placeholder="z. B. Ich denke an dich. Wir laufen aufeinander zu und umarmen uns danach."></textarea>' +
      '<div class="hemo-row" style="margin-top:8px"><button class="hemo-btn primary" type="button" data-action="build">✨ HalDo AI / KI Szene erstellen</button><button class="hemo-btn" type="button" data-action="clear">Zurücksetzen</button></div>' +
      '<div class="hemo-grid"><div><label class="hemo-label" for="'+escapeHtml(id)+'-actions">Szene / Reihenfolge</label><select id="'+escapeHtml(id)+'-actions" class="hemo-field" data-action-select multiple size="4" aria-label="Szene / Reihenfolge – mehrere Handlungen auswählen">'+ACTIONS.map(function(x){return '<option value="'+x.id+'" '+(state.actions.indexOf(x.id)>=0?'selected':'')+'>'+escapeHtml(x.label)+'</option>';}).join('')+'</select><div class="hemo-muted">Mehrere Handlungen möglich: z. B. Laufen → Umarmen → Trinken.</div></div>' +
      '<div><label class="hemo-label" for="'+escapeHtml(id)+'-drink">Getränk / Requisite</label><select id="'+escapeHtml(id)+'-drink" class="hemo-field" data-drink>'+DRINKS.map(function(x){return '<option value="'+x.id+'">'+x.emoji+' '+escapeHtml(x.label)+'</option>';}).join('')+'</select></div>' +
      '<div><label class="hemo-label" for="'+escapeHtml(id)+'-person-a">Person A</label><select id="'+escapeHtml(id)+'-person-a" class="hemo-field" data-person-a>'+PERSONAS.map(function(x){return '<option value="'+x.id+'">'+x.emoji+' '+escapeHtml(x.label)+'</option>';}).join('')+'</select>'+photoSelectMarkup('a',state.photoA,id)+'</div>' +
      '<div><label class="hemo-label" for="'+escapeHtml(id)+'-person-b">Person B</label><select id="'+escapeHtml(id)+'-person-b" class="hemo-field" data-person-b>'+PERSONAS.map(function(x){return '<option value="'+x.id+'">'+x.emoji+' '+escapeHtml(x.label)+'</option>';}).join('')+'</select>'+photoSelectMarkup('b',state.photoB,id)+'</div>' +
      '<div><label class="hemo-label" for="'+escapeHtml(id)+'-thought">Gedankenblase</label><input id="'+escapeHtml(id)+'-thought" class="hemo-field" data-thought maxlength="110" placeholder="Ich denke an dich"></div>' +
      '<div><label class="hemo-label" for="'+escapeHtml(id)+'-thought-position">Gedankenblase gehört zu</label><select id="'+escapeHtml(id)+'-thought-position" class="hemo-field" data-thought-position><option value="a">Person A</option><option value="b">Person B</option></select></div>' +
      '<div><label class="hemo-label" for="'+escapeHtml(id)+'-theme">Hintergrund / Stil</label><select id="'+escapeHtml(id)+'-theme" class="hemo-field" data-theme>'+THEMES.map(function(x){return '<option value="'+x.id+'">'+escapeHtml(x.label)+'</option>';}).join('')+'</select></div>' +
      '<div><label class="hemo-label" for="'+escapeHtml(id)+'-name">Motivname</label><input id="'+escapeHtml(id)+'-name" class="hemo-field" data-name maxlength="60" placeholder="Mein HalDo Emoji"></div></div>' +
      '<div class="hemo-muted" style="margin-top:8px">Geschlechter und HalDo-Identitäten sind unabhängig auswählbar. Unicode-Emoji und lokale SVG-Sticker funktionieren ohne Upload. Echte KI-Bildgenerierung erscheint nur, wenn ein sicherer HalDo-Bilddienst verbunden ist.</div>' +
      '</section><section class="hemo-card"><div class="hemo-row" style="justify-content:space-between"><strong>Live-Vorschau</strong><span class="hemo-muted">Lokal · öffentliche Porträtdateien</span></div><div class="hemo-preview" data-preview role="img" aria-label="Vorschau des HalDo Emoji Motivs"></div>' +
      '<div class="hemo-status" data-status role="status" aria-live="polite"></div><div class="hemo-row"><button class="hemo-btn" type="button" data-action="save">💾 Motiv speichern</button><button class="hemo-btn" type="button" data-action="svg">SVG exportieren</button><button class="hemo-btn" type="button" data-action="png">PNG exportieren</button><button class="hemo-btn primary" type="button" data-action="share">↗ In Chat übernehmen / teilen</button></div></section></div>' +
      '<section class="hemo-card"><div class="hemo-row" style="justify-content:space-between"><strong>Gespeicherte HalDo Motive</strong><span class="hemo-muted" data-count></span></div><div class="hemo-saved" data-saved></div></section>';
    function pullControls() {
      if (!isStudioActive() || !state) return false;
      state.prompt = root.querySelector('[data-prompt]').value;
      var selectedActions = Array.from(root.querySelector('[data-action-select]').selectedOptions).map(function (option) { return option.value; });
      state.actions = selectedActions.length ? selectedActions : ['heart'];
      state.action = state.actions[0];
      state.drink = root.querySelector('[data-drink]').value;
      state.personA = root.querySelector('[data-person-a]').value;
      state.personB = root.querySelector('[data-person-b]').value;
      state.photoA = root.querySelector('[data-photo-a]').value;
      state.photoB = root.querySelector('[data-photo-b]').value;
      state.thought = root.querySelector('[data-thought]').value;
      state.thoughtPosition = root.querySelector('[data-thought-position]').value;
      state.theme = root.querySelector('[data-theme]').value;
      state.name = root.querySelector('[data-name]').value || 'Mein HalDo Emoji';
      state = normalizeState(state);
      return true;
    }
    function paint(message) {
      if (!isStudioActive() || !state || !root.querySelector('[data-preview]')) return;
      root.querySelector('[data-preview]').innerHTML = sceneHtml(state);
      root.querySelector('[data-status]').textContent = message || status;
      var saved = readScenes();
      root.querySelector('[data-count]').textContent = saved.length + ' Motive';
      root.querySelector('[data-saved]').innerHTML = saved.length ? saved.map(function (item) {
        return '<div class="hemo-card" style="margin:0"><strong>'+escapeHtml(item.name)+'</strong><div class="hemo-muted">'+escapeHtml(item.symbols || item.summary)+'</div><div class="hemo-row"><button class="hemo-btn" type="button" data-load="'+escapeHtml(item.id)+'">Laden</button><button class="hemo-btn" type="button" data-delete-scene="'+escapeHtml(item.id)+'">Löschen</button></div></div>';
      }).join('') : '<div class="hemo-empty">Noch keine Motive im verschlüsselten Tresor gespeichert. Erstelle deine erste Szene und speichere sie.</div>';
    }
    function syncFields() {
      if (!isStudioActive() || !state) return;
      root.querySelector('[data-prompt]').value = state.prompt;
      var actionSelect=root.querySelector('[data-action-select]');
      var actionOptions=Array.from(actionSelect.options);
      var orderedSelected=state.actions.map(function(id){return actionOptions.find(function(option){return option.value===id;});}).filter(Boolean);
      var unselected=actionOptions.filter(function(option){return state.actions.indexOf(option.value)<0;});
      orderedSelected.concat(unselected).forEach(function(option,index){
        option.selected=index<orderedSelected.length;
        actionSelect.appendChild(option);
      });
      root.querySelector('[data-drink]').value = state.drink;
      root.querySelector('[data-person-a]').value = state.personA;
      root.querySelector('[data-person-b]').value = state.personB;
      root.querySelector('[data-photo-a]').value = state.photoA;
      root.querySelector('[data-photo-b]').value = state.photoB;
      root.querySelector('[data-thought]').value = state.thought;
      root.querySelector('[data-thought-position]').value = state.thoughtPosition;
      root.querySelector('[data-theme]').value = state.theme;
      root.querySelector('[data-name]').value = state.name;
      paint();
    }
    async function buildFromPrompt() {
      if (!pullControls()) return;
      var generation = studioGeneration;
      var interpreted = inferPrompt(state.prompt);
      state.action = interpreted.action;
      state.actions = interpreted.actions;
      state.drink = interpreted.drink;
      if (!state.thought && /denk|vermiss|gedanke|think/i.test(state.prompt)) state.thought = state.prompt.slice(0, 110);
      var adapter = global.HalDoServices && global.HalDoServices.emoji;
      if (adapter && typeof adapter.generate === 'function') {
        root.querySelector('[data-status]').textContent = 'HalDo Emoji-Dienst wird angefragt …';
        try {
          var result = await adapter.generate({
            prompt:state.prompt, action:state.action, actions:state.actions, personA:state.personA, personB:state.personB,
            drink:state.drink, thought:state.thought, theme:state.theme
          });
          if (!isStudioActive(generation)) return;
          state = normalizeProviderScene(state, result);
          lastGeneratedBy = 'provider-scene';
          syncFields();
          paint('Der verbundene Emoji-Dienst hat gültige Szenenparameter geliefert. Die Sticker-Grafik wird weiterhin lokal erstellt; eine KI-Bilddatei wurde nicht übernommen.');
          return;
        } catch (error) {
          if (!isStudioActive(generation)) return;
          lastGeneratedBy = 'local';
          paint('Der verbundene Emoji-Dienst lieferte kein verwendbares Ergebnis: '+String(error && error.message || error)+'. Die Szene bleibt lokal aus deinem Text zusammengestellt; eine KI-Bilddatei wurde nicht erzeugt.');
          return;
        }
      }
      lastGeneratedBy = 'local';
      syncFields();
      paint('Szene lokal aus deinem Text zusammengestellt. Eine KI-Bilddatei ist erst verfügbar, wenn ein verbundener Dienst ein geprüftes Bildresultat und einen passenden Bildrenderer bereitstellt.');
    }
    function payload() {
      if (!pullControls() || !state) return null;
      var out = Object.assign({}, state);
      out.summary = buildSummary(out);
      out.symbols = symbolsFor(out);
      out.generatedBy = lastGeneratedBy;
      return out;
    }
    async function saveCurrent() {
      var out = payload();
      if (!out) return;
      var generation = studioGeneration;
      var list = readScenes().filter(function (item) { return item.id !== out.id; });
      list.unshift(out);
      paint('Motiv wird verschlüsselt im lokalen Emoji-Tresor gespeichert …');
      var saved = await writeScenes(list);
      if (!isStudioActive(generation)) return;
      if (!saved) {
        paint('Speichern fehlgeschlagen. Der vorherige verschlüsselte Szenenbestand bleibt erhalten.');
        return;
      }
      paint('Motiv verschlüsselt im lokalen Emoji-Tresor gespeichert.');
    }
    async function deleteSavedScene(sceneId) {
      if (!global.confirm('Dieses Motiv dauerhaft aus dem lokalen Emoji-Tresor löschen?')) return;
      if (!isStudioActive()) return;
      var generation = studioGeneration;
      var list = readScenes().filter(function (item) { return item.id !== sceneId; });
      var deleted = await writeScenes(list);
      if (!isStudioActive(generation)) return;
      if (!deleted) {
        paint('Löschen fehlgeschlagen. Der bisherige verschlüsselte Szenenbestand bleibt erhalten.');
        return;
      }
      paint('Motiv wurde aus dem verschlüsselten Emoji-Tresor gelöscht.');
    }
    function download(name, blob) {
      var url = URL.createObjectURL(blob), link = global.document.createElement('a');
      link.href = url; link.download = name; link.click();
      global.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    }
    async function exportSvg() {
      var out = payload();
      if (!out) return;
      var generation = studioGeneration;
      try {
        var svg = await createPortableSvg(out);
        if (!isStudioActive(generation)) return;
        download('haldo-emoji-'+out.id+'.svg', new Blob([svg], { type:'image/svg+xml;charset=utf-8' }));
        paint('SVG-Sticker mit eingebetteten HalDo-Porträts exportiert.');
      } catch (error) {
        if (isStudioActive(generation)) paint('SVG-Export fehlgeschlagen: '+String(error && error.message || error));
      }
    }
    async function exportPng() {
      var out = payload();
      if (!out) return;
      var generation = studioGeneration;
      try {
        var png = await createPngBlob(out);
        if (!isStudioActive(generation)) return;
        download('haldo-emoji-'+out.id+'.png', png);
        paint('PNG-Sticker mit eingebetteten HalDo-Porträts exportiert.');
      } catch (error) {
        if (isStudioActive(generation)) paint('PNG-Export fehlgeschlagen: '+String(error && error.message || error));
      }
    }
    async function shareCurrent() {
      var out = payload();
      if (!out) return;
      var generation = studioGeneration;
      if (typeof options.onSelect === 'function') {
        options.onSelect(out);
        paint('Szene wurde an das aufrufende Chatfenster übergeben. Drücke dort auf Senden.');
        return;
      }
      var shareText = out.summary + '\n' + out.thought + '\n' + out.symbols;
      if (global.navigator.share) {
        try {
          // Call Web Share synchronously in the button gesture; asynchronous PNG
          // creation beforehand can consume the browser's transient user activation.
          var shareResult = global.navigator.share({
            title:'HalDo Emoji Pro Max',
            text:shareText
          });
          await shareResult;
          if (isStudioActive(generation)) paint('Teilen-Menü mit Szenenbeschreibung geöffnet. Den PNG-Sticker kannst du separat exportieren und als Bild teilen.');
        } catch (error) {
          if (error && error.name === 'AbortError') paint('Teilen abgebrochen.');
          else paint('Teilen fehlgeschlagen: '+String(error && error.message || error));
        }
        return;
      }
      try {
        if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
          await global.navigator.clipboard.writeText(shareText);
          paint('Emoji-Szenenbeschreibung in die Zwischenablage kopiert.');
        } else {
          paint('Teilen ist in diesem Browser nicht verfügbar. Exportiere die Szene als SVG oder PNG.');
        }
      } catch (error) {
        paint('Teilen fehlgeschlagen: '+String(error && error.message || error));
      }
    }
    var onScenesUpdated = function () {
      if (isStudioActive()) paint();
    };
    var onInput = function (event) {
      if (!isStudioActive()) return;
      if (event.target.matches('[data-prompt],[data-thought],[data-name]')) {
        pullControls(); paint();
      }
    };
    var onChange = function (event) {
      if (!isStudioActive()) return;
      if (event.target.matches('[data-action-select],[data-drink],[data-person-a],[data-person-b],[data-photo-a],[data-photo-b],[data-thought-position],[data-theme]')) {
        pullControls(); paint();
      }
    };
    var onClick = function (event) {
      if (!isStudioActive()) return;
      var button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.emojiLock !== undefined) { lockVault();return; }
      if (button.dataset.deleteScene) { deleteSavedScene(button.dataset.deleteScene);return; }
      if (button.dataset.action === 'build') { buildFromPrompt(); return; }
      if (button.dataset.action === 'clear') { state=defaultState();syncFields();paint('Neues Motiv bereit.');return; }
      if (button.dataset.action === 'save') { saveCurrent();return; }
      if (button.dataset.action === 'svg') { exportSvg();return; }
      if (button.dataset.action === 'png') { exportPng();return; }
      if (button.dataset.action === 'share') { shareCurrent();return; }
      if (button.dataset.load) {
        var found=readScenes().find(function (item) { return item.id === button.dataset.load; });
        if (found) { state=normalizeState(found); syncFields(); paint('Gespeichertes Motiv geladen.'); }
      }
    };
    root.addEventListener('hemo:emoji-scenes-updated', onScenesUpdated);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    root.addEventListener('click', onClick);
    syncFields();
    paint(options.onSelect ? 'Wähle ein Motiv und übernimm es in dein Chatfenster.' : 'Bereit. Du kannst dein Motiv selbst gestalten oder aus einem Text ableiten.');
    return function cleanupEmojiStudioSession() {
      if (!studioActive) return;
      studioActive = false;
      studioGeneration++;
      root.removeEventListener('hemo:emoji-scenes-updated', onScenesUpdated);
      root.removeEventListener('input', onInput);
      root.removeEventListener('change', onChange);
      root.removeEventListener('click', onClick);
      if (state && typeof state === 'object') {
        Object.keys(state).forEach(function (key) {
          var value = state[key];
          if (Array.isArray(value)) value.length = 0;
          state[key] = null;
        });
      }
      state = null;
      lastGeneratedBy = '';
      status = '';
    };
  }

  H.EmojiPro = {
    version:'1.2.0',
    storageKey:STORAGE_KEY,
    getVaultStatus:function () {
      return { unlocked:vaultReady, savedCount:vaultReady?vaultScenes.length:0, mode:detectVaultMode() };
    },
    actionIds:ACTIONS.map(function (x) { return x.id; }),
    personaIds:PERSONAS.map(function (x) { return x.id; }),
    drinkIds:DRINKS.map(function (x) { return x.id; }),
    inferPrompt:inferPrompt,
    open:open,
    openForChat:function (callback) { return open({ onSelect:callback }); },
    getScenes:readScenes,
    createSvg:createSvg,
    createPortableSvg:createPortableSvg,
    createPngBlob:createPngBlob
  };
  global.addEventListener('pagehide', function () { lockVault(); });
  H['emoji-pro'] = { open:open };
  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var existing=H.Registry.featured.find(function (item) { return item && item.id === 'emoji-pro'; });
    if (existing) { existing.n='HalDo Emoji Pro Max'; existing.i='🎭'; }
    else H.Registry.featured.push({ id:'emoji-pro', n:'HalDo Emoji Pro Max', i:'🎭' });
  }
  console.info('[HalDo Emoji Pro Max] Local scene builder ready; provider image generation remains adapter-dependent.');
})(window);

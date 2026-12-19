(function () {
  'use strict';

  var H = window.HalDo = window.HalDo || {};
  if (H.HaldoGalleryV1) return;

  var DB_NAME = 'haldo-gallery';
  var DB_VERSION = 1;
  var STORE_NAME = 'images';
  var MAX_FILE_BYTES = 20 * 1024 * 1024;
  var ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
  var dbPromise = null;

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return 'haldo-img-' + window.crypto.randomUUID();
    }
    return 'haldo-img-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  function notify(message, type) {
    try {
      if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(message, 3200, type || 'info');
    } catch (_) {
      console.info('[HalDo Gallery]', message);
    }
  }

  function openDatabase() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error('Dieser Browser unterstützt IndexedDB nicht. Die Galerie kann hier keine Bilder dauerhaft speichern.'));
        return;
      }
      var request;
      try {
        request = window.indexedDB.open(DB_NAME, DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          var store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt', { unique: false });
          store.createIndex('name', 'name', { unique: false });
        }
      };
      request.onsuccess = function () {
        var db = request.result;
        db.onversionchange = function () { db.close(); dbPromise = null; };
        resolve(db);
      };
      request.onerror = function () {
        dbPromise = null;
        reject(request.error || new Error('Die lokale Bilddatenbank konnte nicht geöffnet werden.'));
      };
      request.onblocked = function () {
        dbPromise = null;
        reject(new Error('Die Bilddatenbank ist durch einen anderen geöffneten HalDo-Tab blockiert. Bitte andere HalDo-Tabs schließen und erneut versuchen.'));
      };
    });
    return dbPromise;
  }

  function runTransaction(mode, action) {
    return openDatabase().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx;
        var result;
        try {
          tx = db.transaction(STORE_NAME, mode);
          var request = action(tx.objectStore(STORE_NAME));
          if (request) {
            request.onsuccess = function () { result = request.result; };
            request.onerror = function () { reject(request.error || new Error('Datenbankoperation fehlgeschlagen.')); };
          }
          tx.oncomplete = function () { resolve(result); };
          tx.onerror = function () { reject(tx.error || new Error('Datenbanktransaktion fehlgeschlagen.')); };
          tx.onabort = function () { reject(tx.error || new Error('Datenbanktransaktion wurde abgebrochen.')); };
        } catch (error) {
          reject(error);
        }
      });
    });
  }

  function getAllRecords() {
    return runTransaction('readonly', function (store) { return store.getAll(); }).then(function (items) {
      return (items || []).sort(function (a, b) { return Number(b.createdAt) - Number(a.createdAt); });
    });
  }

  function putRecord(record) {
    return runTransaction('readwrite', function (store) { return store.put(record); });
  }

  function deleteRecord(id) {
    return runTransaction('readwrite', function (store) { return store.delete(id); });
  }

  function ascii(bytes, start, end) {
    var out = '';
    for (var i = start; i < end && i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return out;
  }

  function sniffMime(bytes) {
    if (!bytes || bytes.length < 12) return '';
    if (bytes[0] === 0x89 && ascii(bytes, 1, 4) === 'PNG' &&
        bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (ascii(bytes, 0, 6) === 'GIF87a' || ascii(bytes, 0, 6) === 'GIF89a') return 'image/gif';
    if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return 'image/webp';
    if (ascii(bytes, 4, 8) === 'ftyp' &&
        (ascii(bytes, 8, 12) === 'avif' || ascii(bytes, 8, 12) === 'avis')) return 'image/avif';
    return '';
  }

  function validateBlob(blob, declaredType) {
    if (!blob || typeof blob.size !== 'number' || typeof blob.slice !== 'function') {
      return Promise.reject(new Error('Die ausgewählte Datei ist kein lesbares Bild.'));
    }
    if (!blob.size) return Promise.reject(new Error('Die Bilddatei ist leer.'));
    if (blob.size > MAX_FILE_BYTES) return Promise.reject(new Error('Bilder dürfen höchstens 20 MB groß sein.'));
    return blob.slice(0, 32).arrayBuffer().then(function (buffer) {
      var detected = sniffMime(new Uint8Array(buffer));
      if (!detected || ALLOWED_MIME.indexOf(detected) === -1) {
        throw new Error('Das Dateiformat ist nicht unterstützt oder der Bilddateikopf ist ungültig. Erlaubt sind JPEG, PNG, WebP, GIF und AVIF.');
      }
      if (declaredType && declaredType !== 'application/octet-stream' &&
          declaredType !== detected && declaredType !== 'image/pjpeg') {
        throw new Error('Der deklarierte Dateityp stimmt nicht mit dem tatsächlichen Bildformat überein.');
      }
      return detected;
    });
  }

  function safeFileName(value) {
    var name = String(value || 'haldo-bild').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
    if (!name) name = 'haldo-bild';
    return name.slice(0, 120);
  }

  function createRecord(blob, name, mime, options) {
    options = options || {};
    return {
      id: makeId(),
      name: safeFileName(name),
      type: mime,
      size: blob.size,
      createdAt: Number(options.createdAt) || Date.now(),
      alt: String(options.alt || '').slice(0, 180),
      blob: blob,
      legacyKey: options.legacyKey || null,
      source: options.source || 'file-import'
    };
  }

  function importBlob(blob, name, options) {
    return validateBlob(blob, blob && blob.type).then(function (mime) {
      var record = createRecord(blob, name, mime, options);
      return putRecord(record).then(function () {
        return {
          id: record.id,
          name: record.name,
          type: record.type,
          size: record.size,
          createdAt: record.createdAt,
          alt: record.alt
        };
      });
    });
  }

  function decodeLegacyDataUrl(value) {
    var match = /^data:(image\/(?:jpeg|png|webp|gif|avif));base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(String(value || ''));
    if (!match) return Promise.reject(new Error('Altes Foto besitzt keine zulässige lokale Bilddaten-URL.'));
    try {
      var binary = window.atob(match[2].replace(/[\r\n]/g, ''));
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return Promise.resolve(new Blob([bytes], { type: match[1].toLowerCase() }));
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function migrateLegacyCameraPhotos() {
    if (!H.Store || typeof H.Store.get !== 'function') return Promise.resolve({ moved: 0, failed: 0 });
    var legacy = H.Store.get('photos_v1', []);
    if (!Array.isArray(legacy) || !legacy.length) return Promise.resolve({ moved: 0, failed: 0 });
    return getAllRecords().then(function (existing) {
      var known = new Set(existing.map(function (item) { return item.legacyKey; }).filter(Boolean));
      var moved = 0;
      var failed = 0;
      var chain = Promise.resolve();
      legacy.forEach(function (photo, index) {
        chain = chain.then(function () {
          var url = photo && photo.url;
          var stamp = Number(photo && photo.ts) || 0;
          var legacyKey = 'camera-v1:' + stamp + ':' + String(url || '').length + ':' + String(url || '').slice(-32);
          if (!url || known.has(legacyKey)) return;
          return decodeLegacyDataUrl(url).then(function (blob) {
            return validateBlob(blob, blob.type).then(function (mime) {
              var extensionByMime = {
                'image/jpeg':'jpg',
                'image/png':'png',
                'image/webp':'webp',
                'image/gif':'gif',
                'image/avif':'avif'
              };
              var extension = extensionByMime[mime] || 'img';
              var record = createRecord(blob, 'HalDo-Kamera-' + (stamp || index + 1) + '.' + extension, mime, {
                createdAt: stamp,
                legacyKey: legacyKey,
                source: 'camera-legacy-migration'
              });
              return putRecord(record).then(function () {
                known.add(legacyKey);
                moved++;
              });
            });
          }).catch(function () {
            failed++;
          });
        });
      });
      return chain.then(function () {
        if (failed === 0 && H.Store.remove) H.Store.remove('photos_v1');
        return { moved: moved, failed: failed };
      });
    });
  }

  function open() {
    if (!H.Win || typeof H.Win.open !== 'function') {
      notify('Die HalDo-Fensterverwaltung ist noch nicht verfügbar.', 'error');
      return false;
    }
    var id = 'haldo-gallery-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    H.Win.open('🖼️ HalDo Foto-Galerie Pro', '<div class="hgal-root" id="' + id + '"><p>HalDo Galerie wird geladen …</p></div>', { w: 1200, h: 780 });
    window.setTimeout(function () {
      var root = document.getElementById(id);
      if (root && root.isConnected) mount(root);
    }, 90);
    return true;
  }

  function mount(root) {
    var state = {
      disposed: false,
      records: [],
      objectUrls: new Map(),
      selectedId: null,
      query: '',
      observer: null
    };

    root.innerHTML = [
      '<style>',
      '.hgal-root{height:100%;min-height:0;width:100%;padding:10px;color:var(--text,#eaf7ff);font:13px/1.45 system-ui,sans-serif;box-sizing:border-box;overflow:hidden;background:radial-gradient(ellipse at 80% 0%,rgba(0,210,255,.09),transparent 42%)}',
      '.hgal-root *{box-sizing:border-box}.hgal-workspace{display:grid;grid-template-columns:minmax(205px,230px) minmax(0,1fr) minmax(230px,285px);grid-template-areas:"nav main context";gap:10px;width:100%;height:100%;min-height:0;overflow:hidden}',
      '.hgal-left,.hgal-right{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;max-height:100%;overflow:auto;padding:10px;border:1px solid rgba(0,220,255,.19);border-radius:13px;background:linear-gradient(160deg,rgba(0,18,38,.78),rgba(12,14,34,.58))}',
      '.hgal-left{grid-area:nav}.hgal-main{grid-area:main;min-width:0;min-height:0;overflow:auto;padding:2px}.hgal-right{grid-area:context}',
      '.hgal-brand{display:flex;align-items:center;gap:10px;padding:3px 2px 10px;border-bottom:1px solid rgba(0,220,255,.14)}.hgal-brand-copy{display:flex;flex-direction:column;gap:3px;min-width:0}.hgal-title{font-weight:850;font-size:14px;line-height:1.3;overflow-wrap:anywhere}.hgal-sub{font-size:10px;line-height:1.45;opacity:.72}',
      '.hgal-logo{width:42px;height:42px;flex:0 0 42px;object-fit:cover;border-radius:12px;border:1px solid rgba(255,215,0,.4)}.hgal-rail-label{font-size:9px;font-weight:850;letter-spacing:.13em;opacity:.62;padding:2px 2px 0}',
      '.hgal-actions{display:flex;flex-direction:column;gap:7px;align-items:stretch}.hgal-btn{width:100%;text-align:left;border:1px solid rgba(0,220,255,.28);background:rgba(0,220,255,.08);color:inherit;border-radius:9px;padding:9px 11px;min-height:40px;cursor:pointer;font:inherit}.hgal-btn.primary{background:linear-gradient(120deg,rgba(0,180,220,.3),rgba(160,100,230,.22));border-color:rgba(0,220,255,.5)}.hgal-btn.danger{border-color:rgba(255,90,110,.4);background:rgba(255,65,90,.09)}.hgal-btn:focus-visible,.hgal-search:focus-visible{outline:2px solid rgba(0,220,255,.8);outline-offset:2px}',
      '.hgal-search{width:100%;min-width:0;min-height:40px;padding:9px 10px;border:1px solid rgba(0,220,255,.22);background:rgba(0,0,0,.22);color:inherit;border-radius:9px;font:inherit}',
      '.hgal-count{padding:9px 10px;border:1px solid rgba(0,220,255,.14);border-radius:9px;background:rgba(0,0,0,.16);font-size:10px;font-weight:750}',
      '.hgal-status{padding:9px 10px;border-radius:9px;background:rgba(0,0,0,.2);font-size:10px;line-height:1.45;min-height:38px;overflow-wrap:anywhere}.hgal-status.error{color:#ffb5bc;border:1px solid rgba(255,90,110,.35)}.hgal-privacy{margin-top:auto;padding-top:8px;border-top:1px solid rgba(0,220,255,.12);font-size:9px;line-height:1.5;opacity:.65}',
      '.hgal-main-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 2px 9px;border-bottom:1px solid rgba(0,220,255,.13);margin-bottom:9px}.hgal-main-head strong{font-size:12px}.hgal-main-head span{font-size:10px;opacity:.65}',
      '.hgal-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;align-content:start}.hgal-card{display:flex;flex-direction:column;gap:6px;min-width:0;text-align:left;padding:7px;border:1px solid rgba(0,220,255,.16);background:rgba(255,255,255,.035);border-radius:11px;color:inherit;cursor:pointer}.hgal-card:hover,.hgal-card:focus-visible{border-color:rgba(0,220,255,.68);outline:2px solid rgba(0,220,255,.22)}',
      '.hgal-thumb{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:7px;background:#071426}.hgal-name{font-size:11px;overflow-wrap:anywhere}.hgal-meta{font-size:9px;opacity:.62}',
      '.hgal-empty{padding:42px 14px;text-align:center;border:1px dashed rgba(0,220,255,.25);border-radius:12px;opacity:.8}.hgal-detail-heading{font-size:9px;font-weight:850;letter-spacing:.13em;opacity:.62;padding:2px 2px 8px;border-bottom:1px solid rgba(0,220,255,.13)}.hgal-detail-empty{display:flex;flex:1;min-height:180px;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px;text-align:center;border:1px dashed rgba(0,220,255,.2);border-radius:11px;opacity:.7}.hgal-detail-empty[hidden]{display:none}',
      '.hgal-detail{display:flex;flex-direction:column;gap:12px;min-width:0;padding:10px;border:1px solid rgba(0,220,255,.22);border-radius:12px;background:rgba(0,18,38,.68)}.hgal-detail[hidden]{display:none}.hgal-detail img{width:100%;height:auto;max-height:min(46vh,390px);object-fit:contain;background:#020b16;border-radius:8px}.hgal-detail-side{display:flex;flex-direction:column;gap:9px;min-width:0}.hgal-detail-side h3{margin:0;overflow-wrap:anywhere;font-size:12px}.hgal-small{font-size:10px;line-height:1.45;opacity:.7}',
      '@media(max-width:900px){.hgal-workspace{grid-template-columns:minmax(180px,205px) minmax(0,1fr);grid-template-areas:"nav main" "context context";grid-template-rows:minmax(0,1fr) minmax(190px,auto);overflow:auto}.hgal-right{display:grid;grid-template-columns:minmax(150px,.8fr) minmax(0,1fr);align-items:start}.hgal-detail-heading{grid-column:1/-1}.hgal-detail-empty,.hgal-detail{min-width:0}.hgal-main{overflow:visible}}',
      '@media(max-width:620px){.hgal-root{height:auto;min-height:100%;overflow:visible;padding:8px}.hgal-workspace{display:flex;flex-direction:column;align-items:stretch;height:auto;min-height:0;grid-template-columns:none;grid-template-areas:none;grid-template-rows:none;overflow:visible}.hgal-workspace>.hgal-left,.hgal-workspace>.hgal-main,.hgal-workspace>.hgal-right{width:100%;max-width:none;min-width:0;flex:0 0 auto;align-self:stretch}.hgal-left{max-height:190px}.hgal-main{min-height:260px;overflow:visible}.hgal-right{display:flex}.hgal-detail img{max-height:260px}.hgal-search{min-width:0}}',
      '</style>',
      '<div class="hgal-workspace" data-hgal-workspace>',
      '<aside class="hgal-left" data-hgal-area="navigation" aria-label="Galerienavigation">',
      '<div class="hgal-brand"><img class="hgal-logo" src="./logo.png" alt="HalDo"><div class="hgal-brand-copy"><div class="hgal-title">HalDo Foto-Galerie Pro</div><div class="hgal-sub">Deine lokale Bildbibliothek</div></div></div>',
      '<div class="hgal-rail-label">BIBLIOTHEK</div>',
      '<div class="hgal-actions"><button type="button" class="hgal-btn primary" data-hgal-action="import">＋ Bilder importieren</button><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple data-hgal-file hidden><button type="button" class="hgal-btn" data-hgal-action="refresh">↻ Aktualisieren</button></div>',
      '<input type="search" class="hgal-search" data-hgal-search placeholder="Bilder und Dateinamen suchen …" aria-label="Bilder suchen">',
      '<div class="hgal-count" data-hgal-count>0 Bilder</div>',
      '<div class="hgal-status" data-hgal-status role="status" aria-live="polite">Öffne lokale Bilddatenbank …</div>',
      '<div class="hgal-privacy">Datenschutz: Bilder bleiben in der IndexedDB dieses Browsers auf diesem Gerät. Es gibt keinen Upload und keine Cloud-Synchronisierung. Unterstützt werden JPEG, PNG, WebP, GIF und AVIF bis 20 MB pro Datei.</div>',
      '</aside>',
      '<main class="hgal-main" data-hgal-area="library" aria-label="Gespeicherte Bilder">',
      '<div class="hgal-main-head"><strong>DEINE BILDSAMMLUNG</strong><span>Lokale Originale · keine Cloud</span></div>',
      '<div class="hgal-grid" data-hgal-grid><div class="hgal-empty">Die Galerie wird geladen …</div></div>',
      '</main>',
      '<aside class="hgal-right" data-hgal-area="details" aria-label="Bildvorschau und Details">',
      '<div class="hgal-detail-heading">VORSCHAU & BILDDATEN</div>',
      '<div class="hgal-detail-empty" data-hgal-empty-detail><strong>Wähle ein Bild aus</strong><span>Vorschau, Dateiinformationen und Aktionen erscheinen hier.</span></div>',
      '<section class="hgal-detail" data-hgal-detail hidden aria-label="Bildvorschau"><img data-hgal-preview alt=""><div class="hgal-detail-side"><h3 data-hgal-name></h3><div class="hgal-small" data-hgal-meta></div><div class="hgal-actions"><button type="button" class="hgal-btn primary" data-hgal-action="download">Bild herunterladen</button><button type="button" class="hgal-btn danger" data-hgal-action="delete">Bild löschen</button><button type="button" class="hgal-btn" data-hgal-action="close">Vorschau schließen</button></div></div></section>',
      '</aside>',
      '</div>'
    ].join('');

    var grid = root.querySelector('[data-hgal-grid]');
    var status = root.querySelector('[data-hgal-status]');
    var fileInput = root.querySelector('[data-hgal-file]');
    var searchInput = root.querySelector('[data-hgal-search]');
    var detail = root.querySelector('[data-hgal-detail]');
    var preview = root.querySelector('[data-hgal-preview]');
    var emptyDetail = root.querySelector('[data-hgal-empty-detail]');

    function setStatus(message, isError) {
      if (!status) return;
      status.textContent = message;
      status.className = 'hgal-status' + (isError ? ' error' : '');
    }

    function revokeUrls() {
      state.objectUrls.forEach(function (url) { try { URL.revokeObjectURL(url); } catch (_) {} });
      state.objectUrls.clear();
      if (preview) preview.removeAttribute('src');
    }

    function getUrl(record) {
      if (!state.objectUrls.has(record.id)) {
        state.objectUrls.set(record.id, URL.createObjectURL(record.blob));
      }
      return state.objectUrls.get(record.id);
    }

    function formatBytes(size) {
      if (size < 1024) return size + ' B';
      if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
      return (size / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function formatDate(ts) {
      try { return new Date(ts).toLocaleString('de-DE'); } catch (_) { return 'Datum unbekannt'; }
    }

    function selectedRecord() {
      return state.records.find(function (record) { return record.id === state.selectedId; }) || null;
    }

    function renderDetail() {
      var record = selectedRecord();
      if (!record) {
        state.selectedId = null;
        detail.hidden = true;
        emptyDetail.hidden = false;
        preview.removeAttribute('src');
        return;
      }
      detail.hidden = false;
      emptyDetail.hidden = true;
      preview.src = getUrl(record);
      preview.alt = record.alt || record.name;
      root.querySelector('[data-hgal-name]').textContent = record.name;
      root.querySelector('[data-hgal-meta]').textContent =
        record.type + ' · ' + formatBytes(record.size) + ' · ' + formatDate(record.createdAt) +
        (record.source === 'camera-legacy-migration' ? ' · aus HalDo Camera übernommen' : '');
    }

    function render() {
      revokeUrls();
      grid.replaceChildren();
      var q = String(state.query || '').trim().toLocaleLowerCase();
      var filtered = state.records.filter(function (record) {
        return !q || (record.name + ' ' + record.alt + ' ' + record.type).toLocaleLowerCase().indexOf(q) !== -1;
      });
      if (!filtered.length) {
        var empty = document.createElement('div');
        empty.className = 'hgal-empty';
        empty.textContent = state.records.length ?
          'Keine Bilder passen zur Suche.' :
          'Noch keine Bilder vorhanden. Importiere Bilder oder öffne HalDo Camera und nimm ein Foto auf.';
        grid.appendChild(empty);
      } else {
        filtered.forEach(function (record) {
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'hgal-card';
          button.setAttribute('data-hgal-open', record.id);
          var image = document.createElement('img');
          image.className = 'hgal-thumb';
          image.loading = 'lazy';
          image.alt = record.alt || record.name;
          image.src = getUrl(record);
          var name = document.createElement('span');
          name.className = 'hgal-name';
          name.textContent = record.name;
          var meta = document.createElement('span');
          meta.className = 'hgal-meta';
          meta.textContent = formatBytes(record.size) + ' · ' + formatDate(record.createdAt);
          button.appendChild(image);
          button.appendChild(name);
          button.appendChild(meta);
          grid.appendChild(button);
        });
      }
      root.querySelector('[data-hgal-count]').textContent =
        state.records.length + ' Bilder · ' + filtered.length + ' angezeigt';
      renderDetail();
    }

    function loadAndRender(message) {
      setStatus(message || 'Lade gespeicherte Bilder …');
      return migrateLegacyCameraPhotos().then(function (migration) {
        return getAllRecords().then(function (records) {
          state.records = records;
          render();
          if (migration.moved) setStatus(migration.moved + ' ältere Kamera-Fotos übernommen · ' + records.length + ' Bilder insgesamt.');
          else if (migration.failed) setStatus(migration.failed + ' ältere Kamera-Fotos konnten nicht sicher übernommen werden; Originaldaten bleiben erhalten.', true);
          else setStatus(records.length + ' Bilder lokal gespeichert.');
        });
      }).catch(function (error) {
        setStatus('Galerie konnte nicht geladen werden: ' + (error && error.message || error), true);
        grid.textContent = 'Die lokale Bilddatenbank ist nicht verfügbar.';
      });
    }

    function importFiles(files) {
      var list = Array.prototype.slice.call(files || []);
      if (!list.length) return Promise.resolve();
      var imported = 0;
      var errors = [];
      var chain = Promise.resolve();
      list.forEach(function (file) {
        chain = chain.then(function () {
          return importBlob(file, file.name, { source: 'file-import' }).then(function () {
            imported++;
          }).catch(function (error) {
            errors.push(file.name + ': ' + (error && error.message || error));
          });
        });
      });
      return chain.then(function () {
        return loadAndRender(
          imported + ' Bilder importiert' + (errors.length ? ' · ' + errors.length + ' Datei(en) abgewiesen' : '') + '.'
        ).then(function () {
          if (errors.length) setStatus(errors.join(' | '), true);
          else setStatus(imported + ' Bilder erfolgreich lokal gespeichert.');
        });
      });
    }

    function downloadSelected() {
      var record = selectedRecord();
      if (!record) return;
      var url = getUrl(record);
      var anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = safeFileName(record.name);
      anchor.hidden = true;
      root.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }

    function removeSelected() {
      var record = selectedRecord();
      if (!record) return;
      var confirmed = window.confirm('Soll dieses Bild dauerhaft aus der lokalen HalDo-Galerie gelöscht werden?');
      if (!confirmed) return;
      deleteRecord(record.id).then(function () {
        state.records = state.records.filter(function (item) { return item.id !== record.id; });
        state.selectedId = null;
        render();
        setStatus('Bild wurde aus der lokalen Galerie gelöscht.');
      }).catch(function (error) {
        setStatus('Bild konnte nicht gelöscht werden: ' + (error && error.message || error), true);
      });
    }

    root.addEventListener('click', function (event) {
      var button = event.target.closest('[data-hgal-action]');
      if (button) {
        var action = button.getAttribute('data-hgal-action');
        if (action === 'import') fileInput.click();
        if (action === 'refresh') loadAndRender();
        if (action === 'download') downloadSelected();
        if (action === 'delete') removeSelected();
        if (action === 'close') {
          state.selectedId = null;
          renderDetail();
        }
        return;
      }
      var card = event.target.closest('[data-hgal-open]');
      if (card) {
        state.selectedId = card.getAttribute('data-hgal-open');
        renderDetail();
      }
    });
    fileInput.addEventListener('change', function () {
      var files = fileInput.files;
      importFiles(files).then(function () { fileInput.value = ''; });
    });
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value || '';
      render();
    });
    root.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && state.selectedId) {
        state.selectedId = null;
        renderDetail();
      }
    });

    state.observer = new MutationObserver(function () {
      if (!root.isConnected) cleanup();
    });
    state.observer.observe(document.body, { childList: true, subtree: true });

    function cleanup() {
      if (state.disposed) return;
      state.disposed = true;
      if (state.observer) state.observer.disconnect();
      revokeUrls();
    }

    loadAndRender();
  }

  H.Gallery = {
    version: '1.0.0',
    open: open,
    list: getAllRecords,
    importBlob: importBlob,
    limits: { maxFileBytes: MAX_FILE_BYTES, allowedMimeTypes: ALLOWED_MIME.slice() }
  };
  H.HaldoGalleryV1 = true;

  if (H.Registry && Array.isArray(H.Registry.featured) &&
      !H.Registry.featured.some(function (item) { return item && item.id === 'gallery'; })) {
    H.Registry.featured.push({ id: 'gallery', n: 'HalDo Foto-Galerie Pro', i: '🖼️' });
  }

  var previousCapabilityReport = H.getCapabilityReport;
  H.getCapabilityReport = function () {
    var report = typeof previousCapabilityReport === 'function' ? previousCapabilityReport() : {};
    report.gallery = {
      status: 'partial',
      storage: 'local IndexedDB; no cloud sync',
      formats: ALLOWED_MIME.slice(),
      maxFileBytes: MAX_FILE_BYTES,
      actions: ['import', 'search', 'preview', 'download', 'delete'],
      legacyCameraMigration: true
    };
    return report;
  };

  console.info('[HalDo Gallery] Foto-Galerie Pro registriert · lokale IndexedDB · 5 Bildformate · Kamera-Altbestand wird sicher übernommen.');
})();

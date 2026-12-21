/* HalDo QR Studio + QR Sticker — local browser-only QR generation.
   Renderer: qrcode-generator 2.0.4, bundled locally under MIT license.
   Existing A–Z IDs qr and qr-sticker are preserved; no new Registry IDs. */
(function () {
  'use strict';

  var H = window.HalDo;
  var VERSION = '1.0.0';
  if (!H || !H.Win || H.__haldoQrApps) {
    if (H && !H.__haldoQrApps) console.error('[HalDo QR] HalDo Window API is not available.');
    return;
  }
  H.__haldoQrApps = true;

  var qrLibraryPromise = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char];
    });
  }

  function ensureQrLibrary() {
    if (qrLibraryPromise) return qrLibraryPromise;
    qrLibraryPromise = Promise.resolve().then(function () {
      var generator = window.qrcode;
      if (typeof generator !== 'function') {
        throw new Error('Die lokale QR-Bibliothek ist nicht geladen. Bitte HalDo neu laden.');
      }
      if (generator.stringToBytesFuncs && generator.stringToBytesFuncs['UTF-8']) {
        generator.stringToBytes = generator.stringToBytesFuncs['UTF-8'];
      }
      return {
        toCanvas:function (canvas, text, options, callback) {
          try {
            var qr = generator(0, options && options.errorCorrectionLevel || 'M');
            qr.addData(String(text == null ? '' : text), 'Byte');
            qr.make();
            var moduleCount = qr.getModuleCount();
            var margin = Number(options && options.margin);
            if (!Number.isFinite(margin) || margin < 0) margin = 4;
            var targetWidth = Number(options && options.width) || 280;
            var scale = Math.max(2, Math.floor(targetWidth / (moduleCount + margin * 2)));
            var side = (moduleCount + margin * 2) * scale;
            canvas.width = side;
            canvas.height = side;
            var context = canvas.getContext('2d');
            if (!context) throw new Error('Canvas ist in diesem Browser nicht verfügbar.');
            context.fillStyle = options && options.color && options.color.light || '#ffffff';
            context.fillRect(0, 0, side, side);
            context.fillStyle = options && options.color && options.color.dark || '#000000';
            for (var row = 0; row < moduleCount; row += 1) {
              for (var column = 0; column < moduleCount; column += 1) {
                if (qr.isDark(row, column)) {
                  context.fillRect((column + margin) * scale, (row + margin) * scale, scale, scale);
                }
              }
            }
            callback(null, canvas);
          } catch (error) {
            callback(error);
          }
        }
      };
    }).catch(function (error) {
      qrLibraryPromise = null;
      throw error;
    });
    return qrLibraryPromise;
  }

  function openWindow(appId, title, width, height, mount) {
    var id = 'hdqr-' + appId + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    H.Win.open(title, '<div class="hdqr-root" data-qr-app="' + esc(appId) + '" id="' + esc(id) + '"></div>', { w:width, h:height });
    window.setTimeout(function () {
      var root = document.getElementById(id);
      if (root && root.isConnected) mount(root);
    }, 80);
  }

  var CSS = '<style>' +
    '.hdqr-root{height:100%;overflow:auto;padding:14px;color:var(--text,#eaf6ff);font-family:inherit;box-sizing:border-box}' +
    '.hdqr-root *{box-sizing:border-box}' +
    '.hdqr-hero{padding:15px;border:1px solid var(--border,rgba(0,229,255,.22));border-radius:15px;background:linear-gradient(135deg,rgba(0,229,255,.12),rgba(120,85,220,.08));margin-bottom:12px}' +
    '.hdqr-muted{font-size:12px;line-height:1.5;color:var(--muted,#9fb2c8)}' +
    '.hdqr-card{padding:13px;border:1px solid var(--border,rgba(0,229,255,.2));border-radius:13px;background:rgba(10,25,48,.55);margin-bottom:10px}' +
    '.hdqr-field{width:100%;min-width:0;padding:10px 11px;border:1px solid var(--border,rgba(0,229,255,.24));border-radius:9px;background:rgba(0,15,32,.65);color:var(--text,#eaf6ff);font:inherit}' +
    '.hdqr-label{display:block;font-size:11px;font-weight:700;color:var(--muted,#9fb2c8);margin:0 0 5px}' +
    '.hdqr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}' +
    '.hdqr-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.hdqr-btn{padding:9px 12px;border:1px solid var(--border,rgba(0,229,255,.28));border-radius:9px;color:var(--text,#eaf6ff);background:rgba(0,150,220,.12);font:inherit;font-size:12px;font-weight:700;cursor:pointer}' +
    '.hdqr-btn.primary{background:linear-gradient(135deg,#00d5ed,#62a8ff);border-color:transparent;color:#00121c}' +
    '.hdqr-btn:disabled{opacity:.45;cursor:not-allowed}' +
    '.hdqr-root button:focus-visible,.hdqr-root input:focus-visible,.hdqr-root select:focus-visible,.hdqr-root textarea:focus-visible{outline:3px solid #ffe066;outline-offset:3px;box-shadow:0 0 0 2px rgba(0,0,0,.78)}' +
    '.hdqr-alert{padding:10px;border-radius:9px;border:1px solid rgba(255,185,70,.3);background:rgba(255,185,70,.08);font-size:12px;line-height:1.5}' +
    '.hdqr-result{display:grid;place-items:center;gap:9px;padding:15px;text-align:center}' +
    '.hdqr-canvas-wrap{display:inline-grid;place-items:center;background:#fff;border-radius:12px;padding:12px;max-width:100%}' +
    '.hdqr-canvas-wrap canvas{display:block;max-width:100%;height:auto}' +
    '.hdqr-sticker-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}' +
    '.hdqr-sticker{background:#fff;color:#0c1724;border:1px dashed #6d7e91;border-radius:10px;padding:12px;text-align:center;break-inside:avoid}' +
    '.hdqr-sticker strong{display:block;font-size:13px;margin-bottom:8px;overflow-wrap:anywhere}' +
    '.hdqr-sticker canvas{display:block;width:100%;max-width:220px;height:auto;margin:auto}' +
    '.hdqr-sticker small{display:block;color:#405165;font-size:10px;overflow-wrap:anywhere;margin-top:7px}' +
    '.hdqr-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}' +
    '@media(max-width:520px){.hdqr-grid,.hdqr-sticker-grid{grid-template-columns:1fr}.hdqr-root{padding:9px}}' +
    '@media print{body *{visibility:hidden!important}.hdqr-print-area,.hdqr-print-area *{visibility:visible!important}.hdqr-print-area{position:absolute!important;left:0!important;top:0!important;width:100%!important;padding:8mm!important;background:#fff!important}.hdqr-sticker-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8mm!important}.hdqr-sticker{border:1px dashed #777!important;break-inside:avoid!important}.hdqr-root [data-qr-hide-print]{display:none!important}}' +
    '</style>';

  function valueOf(root, name) {
    var element = root.querySelector('[data-qr-field="' + name + '"]');
    return element ? String(element.value || '').trim() : '';
  }

  function escapeWifi(value) {
    var text = String(value);
    if (/[\r\n\x00-\x1f\x7f]/.test(text)) throw new Error('SSID und WLAN-Passwort dürfen keine Steuerzeichen oder Zeilenumbrüche enthalten.');
    return text.replace(/[\\;,:"]/g, function (char) { return '\\' + char; });
  }

  function escapeVCard(value) {
    return String(value || '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  }

  function validatePayload(payload) {
    var text = String(payload == null ? '' : payload);
    if (!text) throw new Error('Der QR-Inhalt ist leer.');
    if (typeof TextEncoder !== 'function') throw new Error('UTF-8-Prüfung wird von diesem Browser nicht unterstützt.');
    if (new TextEncoder().encode(text).byteLength > 2048) {
      throw new Error('Der QR-Inhalt überschreitet das lokale Limit von 2.048 UTF-8-Bytes.');
    }
    return text;
  }

  function buildPayload(type, root) {
    if (type === 'text') {
      var text = valueOf(root, 'text');
      if (!text) throw new Error('Bitte einen Text eingeben.');
      return text;
    }
    if (type === 'url') {
      var urlText = valueOf(root, 'url');
      if (!urlText) throw new Error('Bitte eine URL eingeben.');
      var parsed = new URL(urlText);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Nur HTTP- und HTTPS-Adressen sind erlaubt.');
      if (parsed.username || parsed.password) throw new Error('URLs mit eingebetteten Zugangsdaten sind nicht erlaubt.');
      return parsed.toString();
    }
    if (type === 'wifi') {
      var ssid = valueOf(root, 'ssid');
      var password = valueOf(root, 'password');
      var encryption = valueOf(root, 'encryption');
      if (!ssid) throw new Error('Bitte den WLAN-Namen (SSID) eingeben.');
      if (encryption !== 'nopass' && !password) throw new Error('Bitte das WLAN-Passwort eingeben oder „Offen“ wählen.');
      return 'WIFI:T:' + encryption + ';S:' + escapeWifi(ssid) + ';P:' + escapeWifi(password) +
        ';H:' + (root.querySelector('[data-qr-field="hidden"]').checked ? 'true' : 'false') + ';;';
    }
    if (type === 'contact') {
      var first = valueOf(root, 'first');
      var last = valueOf(root, 'last');
      var phone = valueOf(root, 'phone');
      var email = valueOf(root, 'email');
      if (!first && !last && !phone && !email) throw new Error('Bitte mindestens Name, Telefon oder E-Mail eingeben.');
      return 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:' + escapeVCard(last) + ';' + escapeVCard(first) +
        '\r\nFN:' + escapeVCard([first,last].filter(Boolean).join(' ')) +
        (phone ? '\r\nTEL;TYPE=CELL:' + escapeVCard(phone) : '') +
        (email ? '\r\nEMAIL:' + escapeVCard(email) : '') +
        '\r\nEND:VCARD';
    }
    if (type === 'email') {
      var mail = valueOf(root, 'email');
      var parts = mail.split('@');
      if (parts.length !== 2 || parts[0].length > 64 || mail.length > 254 ||
          !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(parts[0]) ||
          !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(parts[1]) ||
          parts[0].startsWith('.') || parts[0].endsWith('.') || parts[0].includes('..')) {
        throw new Error('Bitte eine gültige E-Mail-Adresse eingeben.');
      }
      var subject = valueOf(root, 'subject');
      var body = valueOf(root, 'body');
      return 'mailto:' + encodeURIComponent(parts[0]) + '@' + parts[1] + (subject || body ? '?' + [
        subject ? 'subject=' + encodeURIComponent(subject) : '',
        body ? 'body=' + encodeURIComponent(body) : ''
      ].filter(Boolean).join('&') : '');
    }
    if (type === 'sms') {
      var number = valueOf(root, 'phone');
      var message = valueOf(root, 'body');
      if (!/^\+?[0-9][0-9 ().-]{2,24}$/.test(number)) {
        throw new Error('Bitte eine gültige SMS-Rufnummer mit Ziffern eingeben.');
      }
      if (/[\r\n\x00-\x1f\x7f]/.test(number + message)) {
        throw new Error('SMS-Rufnummer und Nachricht dürfen keine Steuerzeichen oder Zeilenumbrüche enthalten.');
      }
      return 'SMSTO:' + number.replace(/[ ().-]/g, '') + ':' + message;
    }
    if (type === 'geo') {
      var latitude = valueOf(root, 'latitude');
      var longitude = valueOf(root, 'longitude');
      if (!latitude || !longitude) throw new Error('Bitte Breitengrad und Längengrad eingeben.');
      var lat = Number(latitude);
      var lng = Number(longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw new Error('Bitte gültige Koordinaten eingeben (Breite −90 bis 90, Länge −180 bis 180).');
      }
      return 'geo:' + lat + ',' + lng;
    }
    throw new Error('Dieser QR-Typ ist nicht verfügbar.');
  }

  function generateCanvas(payload, canvas, width) {
    return ensureQrLibrary().then(function (library) {
      return new Promise(function (resolve, reject) {
        library.toCanvas(canvas, payload, {
          width:width || 280,
          margin:2,
          errorCorrectionLevel:'M',
          color:{ dark:'#07111f', light:'#ffffff' }
        }, function (error) {
          if (error) reject(error);
          else resolve(canvas);
        });
      });
    });
  }

  function downloadCanvas(canvas, filename) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) { reject(new Error('PNG-Datei konnte nicht erstellt werden.')); return; }
        var url = URL.createObjectURL(blob);
        var anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        window.setTimeout(function () { URL.revokeObjectURL(url); resolve(); }, 1000);
      }, 'image/png');
    });
  }

  /* ------------------------------ QR STUDIO ------------------------------ */
  var QR_TYPES = [
    { id:'text',label:'Text',icon:'📝' },
    { id:'url',label:'Webadresse',icon:'🔗' },
    { id:'wifi',label:'WLAN-Zugang',icon:'📶' },
    { id:'contact',label:'Kontakt (vCard)',icon:'👤' },
    { id:'email',label:'E-Mail',icon:'✉️' },
    { id:'sms',label:'SMS',icon:'💬' },
    { id:'geo',label:'Standort',icon:'📍' }
  ];

  function openQrStudio() {
    openWindow('qr','HalDo QR Studio Pro',720,760,mountQrStudio);
  }

  function mountQrStudio(root) {
    var type = 'url';
    var canvasToken = 0;
    root.innerHTML = CSS +
      '<div class="hdqr-hero"><strong style="font-size:18px">📱 HalDo QR Studio Pro</strong><div class="hdqr-muted">QR-Codes für URLs, WLAN, Kontakte, E-Mail, SMS, Standorte und Text erzeugen.</div></div>' +
      '<div class="hdqr-card"><label class="hdqr-label" for="qr-type">QR-Typ</label><select class="hdqr-field" id="qr-type" data-qr-type>' +
        QR_TYPES.map(function (item) { return '<option value="' + item.id + '">' + item.icon + ' ' + item.label + '</option>'; }).join('') +
      '</select><div data-qr-fields style="margin-top:12px"></div><div class="hdqr-row" style="margin-top:12px"><button type="button" class="hdqr-btn primary" data-qr-generate>QR-Code erstellen</button><button type="button" class="hdqr-btn" data-qr-clear>Leeren</button></div></div>' +
      '<div class="hdqr-card" data-qr-output role="status" aria-live="polite" aria-atomic="true"><div class="hdqr-muted">Der QR-Code erscheint nach der Erstellung.</div></div>' +
      '<div class="hdqr-alert">Datenschutz: Der Inhalt wird nur im Browser an den QR-Renderer übergeben. Er wird nicht an einen QR-Erzeugungsdienst hochgeladen. WLAN-Passwörter sind im fertigen QR-Code enthalten – teile solche Codes nur mit den vorgesehenen Personen.</div>';

    var fields = root.querySelector('[data-qr-fields]');
    var output = root.querySelector('[data-qr-output]');

    function renderFields() {
      var fieldMap = {
        text:[['text','Text oder Notiz','textarea']],
        url:[['url','https://example.com','url']],
        wifi:[['ssid','WLAN-Name (SSID)','text'],['password','WLAN-Passwort','password'],['encryption','Verschlüsselung','select'],['hidden','Verstecktes Netzwerk','checkbox']],
        contact:[['first','Vorname','text'],['last','Nachname','text'],['phone','Telefon','tel'],['email','E-Mail','email']],
        email:[['email','Empfänger-Adresse','email'],['subject','Betreff','text'],['body','Nachricht','textarea']],
        sms:[['phone','Telefonnummer','tel'],['body','Nachricht','textarea']],
        geo:[['latitude','Breitengrad','number'],['longitude','Längengrad','number']]
      };
      fields.innerHTML = (fieldMap[type] || []).map(function (field) {
        if (field[2] === 'checkbox') return '<label class="hdqr-row hdqr-muted"><input data-qr-field="' + field[0] + '" type="checkbox"> Verstecktes WLAN</label>';
        if (field[2] === 'select') return '<label class="hdqr-label">Sicherheit<select class="hdqr-field" data-qr-field="' + field[0] + '"><option value="WPA">WPA / WPA2 / WPA3</option><option value="WEP">WEP</option><option value="nopass">Offenes Netzwerk</option></select></label>';
        if (field[2] === 'textarea') return '<label class="hdqr-label">' + esc(field[1]) + '<textarea class="hdqr-field" rows="3" data-qr-field="' + field[0] + '" placeholder="' + esc(field[1]) + '"></textarea></label>';
        return '<label class="hdqr-label">' + esc(field[1]) + '<input class="hdqr-field" type="' + esc(field[2]) + '" data-qr-field="' + field[0] + '" placeholder="' + esc(field[1]) + '" step="any"></label>';
      }).join('<div style="height:9px"></div>');
    }

    async function generate() {
      var token = ++canvasToken;
      output.innerHTML = '<div class="hdqr-muted">QR-Code wird erstellt …</div>';
      try {
        var payload = validatePayload(buildPayload(type, root));
        var canvas = document.createElement('canvas');
        await generateCanvas(payload, canvas, 280);
        if (token !== canvasToken || !root.isConnected) return;
        output.innerHTML = '<div class="hdqr-result"><div class="hdqr-canvas-wrap"></div><div class="hdqr-muted" data-qr-preview></div><div class="hdqr-actions"><button class="hdqr-btn primary" type="button" data-qr-download>PNG speichern</button><button class="hdqr-btn" type="button" data-qr-copy>Inhalt kopieren</button></div></div>';
        var selectedType = QR_TYPES.find(function (item) { return item.id === type; });
        canvas.setAttribute('role','img');
        canvas.setAttribute('aria-label','QR-Code: ' + (selectedType ? selectedType.label : 'Inhalt'));
        output.querySelector('.hdqr-canvas-wrap').appendChild(canvas);
        output.querySelector('[data-qr-preview]').textContent =
          type === 'wifi' ? 'WLAN-Zugangsdaten sind codiert.' : payload.length > 140 ? payload.slice(0,137) + '…' : payload;
        output.querySelector('[data-qr-download]').addEventListener('click', function () {
          downloadCanvas(canvas, 'haldo-qr-' + Date.now() + '.png').catch(function (error) { output.querySelector('[data-qr-preview]').textContent = error.message; });
        });
        output.querySelector('[data-qr-copy]').addEventListener('click', function () {
          var preview = output.querySelector('[data-qr-preview]');
          if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
            preview.textContent = 'Kopieren wird von diesem Browser oder Berechtigungsprofil nicht unterstützt.';
            return;
          }
          navigator.clipboard.writeText(payload).then(function () {
            preview.textContent = 'QR-Inhalt wurde in die Zwischenablage kopiert.';
          }).catch(function () {
            preview.textContent = 'Kopieren wurde vom Browser nicht freigegeben.';
          });
        });
      } catch (error) {
        output.innerHTML = '<div class="hdqr-alert" role="alert">' + esc(error.message || String(error)) + '</div>';
      }
    }

    root.querySelector('[data-qr-type]').addEventListener('change', function (event) {
      type = event.target.value;
      renderFields();
      output.innerHTML = '<div class="hdqr-muted">Felder ausgefüllt und QR-Code erstellen.</div>';
    });
    root.querySelector('[data-qr-generate]').addEventListener('click', generate);
    root.querySelector('[data-qr-clear]').addEventListener('click', function () {
      root.querySelectorAll('[data-qr-field]').forEach(function (field) {
        if (field.type === 'checkbox') field.checked = false;
        else field.value = '';
      });
      output.innerHTML = '<div class="hdqr-muted">Eingaben wurden geleert.</div>';
    });
    renderFields();
  }

  /* ----------------------------- QR STICKERS ----------------------------- */
  function openQrStickers() {
    openWindow('qr-sticker','HalDo QR Sticker Pro',800,760,mountQrStickers);
  }

  function mountQrStickers(root) {
    root.innerHTML = CSS +
      '<div class="hdqr-hero"><strong style="font-size:18px">🏷️ HalDo QR Sticker Pro</strong><div class="hdqr-muted">Eine druckfertige Seite mit mehreren QR-Aufklebern erstellen.</div></div>' +
      '<div class="hdqr-card" data-qr-hide-print><label class="hdqr-label" for="qr-sticker-input">Ein Aufkleber pro Zeile · Format: Titel | Inhalt</label>' +
        '<textarea class="hdqr-field" id="qr-sticker-input" data-qr-sticker-input rows="7" placeholder="WLAN Gäste | WIFI:T:WPA;S:Gäste;P:Passwort;;&#10;Website | https://example.com&#10;Inventar | HALDO-INV-0001"></textarea>' +
        '<p class="hdqr-muted" style="margin-top:7px">Maximal 12 Aufkleber. Inhalt bleibt lokal im Browser. Jeder Aufkleber erhält einen eigenen QR-Code.</p>' +
        '<div class="hdqr-actions"><button type="button" class="hdqr-btn primary" data-qr-sticker-generate>Sticker erstellen</button><button type="button" class="hdqr-btn" data-qr-sticker-print disabled>Drucken</button></div>' +
        '<div class="hdqr-muted" data-qr-sticker-status role="status" aria-live="polite" aria-atomic="true" style="margin-top:8px"></div></div>' +
      '<div class="hdqr-print-area" data-qr-sticker-output><div class="hdqr-muted">Noch keine Sticker erstellt.</div></div>' +
      '<p class="hdqr-muted" data-qr-hide-print>Der QR-Renderer wird einmalig aus einer fest versionierten Bibliothek geladen. Der QR-Inhalt wird nicht an einen Drittanbieter-QR-Dienst gesendet.</p>';

    var input = root.querySelector('[data-qr-sticker-input]');
    var output = root.querySelector('[data-qr-sticker-output]');
    var status = root.querySelector('[data-qr-sticker-status]');
    var printButton = root.querySelector('[data-qr-sticker-print]');
    var generationToken = 0;

    root.querySelector('[data-qr-sticker-generate]').addEventListener('click', async function () {
      var token = ++generationToken;
      var entries;
      try {
        var lines = input.value.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
        entries = lines.map(function (line) {
          var split = line.indexOf('|');
          if (split < 1) throw new Error('Jede Zeile muss das Format „Titel | Inhalt“ haben.');
          var title = line.slice(0, split).trim();
          var payload = line.slice(split + 1).trim();
          if (!title || !payload) throw new Error('Titel und QR-Inhalt dürfen nicht leer sein.');
          if (title.length > 120) throw new Error('Sticker-Titel dürfen maximal 120 Zeichen lang sein.');
          return { title:title, payload:validatePayload(payload) };
        });
      } catch (error) {
        status.textContent = error.message || 'Sticker-Eingaben sind ungültig.';
        printButton.disabled = true;
        output.textContent = 'Bitte Eingaben korrigieren.';
        return;
      }

      if (!entries.length) {
        status.textContent = 'Bitte mindestens eine Zeile mit „Titel | Inhalt“ eingeben.';
        printButton.disabled = true;
        return;
      }
      if (entries.length > 12) {
        status.textContent = 'Maximal 12 Sticker pro Seite sind erlaubt.';
        printButton.disabled = true;
        return;
      }

      status.textContent = 'Sticker werden erstellt …';
      printButton.disabled = true;
      output.innerHTML = '<div class="hdqr-muted">Sticker werden vorbereitet …</div>';
      try {
        await ensureQrLibrary();
        if (token !== generationToken || !root.isConnected) return;
        output.innerHTML = '<div class="hdqr-sticker-grid" data-qr-sticker-grid></div>';
        var grid = output.querySelector('[data-qr-sticker-grid]');
        for (var index = 0; index < entries.length; index += 1) {
          var entry = entries[index];
          var card = document.createElement('article');
          card.className = 'hdqr-sticker';
          card.setAttribute('data-qr-sticker-card','');
          card.innerHTML = '<strong data-qr-sticker-title></strong><canvas data-qr-sticker-canvas></canvas><small data-qr-sticker-value></small>';
          card.querySelector('[data-qr-sticker-title]').textContent = entry.title;
          card.querySelector('[data-qr-sticker-value]').textContent = entry.payload.length > 110 ? entry.payload.slice(0,107) + '…' : entry.payload;
          var stickerCanvas = card.querySelector('canvas');
          stickerCanvas.setAttribute('role','img');
          stickerCanvas.setAttribute('aria-label','QR-Code für Sticker ' + entry.title);
          grid.appendChild(card);
          await generateCanvas(entry.payload, stickerCanvas, 220);
          if (token !== generationToken || !root.isConnected) return;
        }
        printButton.disabled = false;
        status.textContent = entries.length + ' Sticker erfolgreich erstellt.';
      } catch (error) {
        output.textContent = error.message || String(error);
        status.textContent = 'Sticker konnten nicht erstellt werden.';
      }
    });

    printButton.addEventListener('click', function () {
      if (!printButton.disabled) window.print();
    });
  }

  H.qr = { open:openQrStudio, version:VERSION };
  H['qr-sticker'] = { open:openQrStickers, version:VERSION };
  H.QRApps = {
    version:VERSION,
    appIds:['qr','qr-sticker'],
    escapeVCardField:function (value) { return escapeVCard(value); },
    status:function () {
      return this.appIds.map(function (id) { return { id:id, ready:!!(H[id] && typeof H[id].open === 'function') }; });
    }
  };
  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    H.AppVoice.command('haldo-open-qr-studio',['öffne qr generator','starte qr studio'],function(){H.qr.open();return 'HalDo QR Studio Pro wird geöffnet.';});
    H.AppVoice.command('haldo-open-qr-sticker',['öffne qr sticker','starte qr sticker'],function(){H['qr-sticker'].open();return 'HalDo QR Sticker Pro wird geöffnet.';});
  }
  console.info('[HalDo QR] QR Studio Pro und QR Sticker Pro registriert.');
})();

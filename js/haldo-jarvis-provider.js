/* HalDo Jarvis Provider Client — same-origin v1 contract.
 * No provider secrets, third-party URLs, or chat history are stored in the browser.
 * A server-side proxy must be deployed before this client can connect.
 */
(function (global) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (H.JarvisProvider) return;

  var ENDPOINT_META = 'haldo-jarvis-provider-endpoint';
  var CSRF_META = 'haldo-csrf-token';
  var ROUTE = './api/haldo/jarvis/v1';
  var HEALTH_TIMEOUT_MS = 4500;
  var CHAT_TIMEOUT_MS = 20000;
  var last = {
    endpointKey: '',
    state: 'not-configured',
    checkedAt: null,
    message: 'Kein sicherer KI-Server ist konfiguriert.'
  };

  function timestamp() { return new Date().toISOString(); }
  function stateResult(ok, status, message) {
    return {ok:!!ok, status:status, state:status, message:message};
  }
  function resolveEndpoint() {
    try {
      if (!global.document || !global.document.querySelector || !global.location || !global.URL) {
        return {state:'error', message:'Die Browser-Umgebung unterstützt die Provider-Konfiguration nicht.'};
      }
      var meta = global.document.querySelector('meta[name="' + ENDPOINT_META + '"]');
      var raw = meta ? String(meta.getAttribute('content') || '').trim() : '';
      if (!raw) return {state:'not-configured', message:'Kein sicherer KI-Server ist konfiguriert.'};
      if (raw !== ROUTE) return {state:'error', message:'Die Provider-Route entspricht nicht dem freigegebenen same-origin Vertrag.'};
      var actual = new global.URL(raw, global.document.baseURI);
      var expected = new global.URL(ROUTE, global.document.baseURI);
      var localHttp = global.location.protocol === 'http:' &&
        (global.location.hostname === 'localhost' ||
         global.location.hostname === '127.0.0.1' ||
         global.location.hostname === '[::1]' ||
         global.location.hostname === '::1');
      if (global.location.protocol !== 'https:' && !localHttp) {
        return {state:'error', message:'Der Provider benötigt HTTPS.'};
      }
      if (actual.origin !== global.location.origin ||
          actual.pathname !== expected.pathname ||
          actual.search || actual.hash || actual.username || actual.password) {
        return {state:'error', message:'Die Provider-Route muss exakt same-origin und ohne URL-Zusätze sein.'};
      }
      return {state:'configured', baseUrl:actual.href.replace(/\/+$/, '')};
    } catch (_) {
      return {state:'error', message:'Die Provider-Konfiguration ist ungültig.'};
    }
  }

  function mark(endpointKey, state, message) {
    last = {endpointKey:endpointKey || '', state:state, checkedAt:timestamp(), message:message};
    return getStatus();
  }
  function getStatus() {
    var config = resolveEndpoint();
    if (config.state === 'not-configured') {
      return {state:'not-configured', checkedAt:null, message:config.message, contractVersion:1};
    }
    if (config.state === 'error') {
      return {state:'error', checkedAt:null, message:config.message, contractVersion:1};
    }
    if (last.endpointKey !== config.baseUrl) {
      return {state:'configured-untested', checkedAt:null,
        message:'Sicherer same-origin Endpunkt ist eingetragen; Verbindung wurde noch nicht geprüft.',
        contractVersion:1};
    }
    return {state:last.state, checkedAt:last.checkedAt, message:last.message, contractVersion:1};
  }

  function fetchWithTimeout(url, init, timeoutMs) {
    if (typeof global.fetch !== 'function' || typeof global.AbortController !== 'function') {
      return Promise.reject({kind:'unsupported'});
    }
    var controller = new global.AbortController();
    var timedOut = false;
    var timer = global.setTimeout(function () {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    var request;
    try {
      request = global.fetch(url, Object.assign({}, init, {signal:controller.signal}));
    } catch (_) {
      global.clearTimeout(timer);
      return Promise.reject({kind:'network'});
    }
    return Promise.resolve(request).then(function (response) {
      global.clearTimeout(timer);
      return response;
    }, function (error) {
      global.clearTimeout(timer);
      if (timedOut || (error && error.name === 'AbortError')) throw {kind:'timeout'};
      throw {kind:'network'};
    });
  }

  function readJson(response) {
    var type = '';
    try { type = String(response.headers.get('content-type') || ''); } catch (_) {}
    if (!/(?:application\/json|\+json)(?:\s*;|$)/i.test(type) || !response || typeof response.json !== 'function') {
      return Promise.reject({kind:'invalid-response'});
    }
    return Promise.resolve().then(function () { return response.json(); })
      .then(function (data) { return data; }, function () { throw {kind:'invalid-response'}; });
  }

  function probe() {
    var config = resolveEndpoint();
    if (config.state === 'not-configured') return Promise.resolve(stateResult(false, 'not-configured', config.message));
    if (config.state === 'error') {
      mark('', 'error', config.message);
      return Promise.resolve(stateResult(false, 'error', config.message));
    }
    mark(config.baseUrl, 'checking', 'Verbindung wird geprüft …');
    return fetchWithTimeout(config.baseUrl + '/health', {
      method:'GET',
      headers:{'Accept':'application/json', 'X-HalDo-Request':'jarvis-provider-v1'},
      credentials:'same-origin',
      cache:'no-store',
      redirect:'error',
      referrerPolicy:'no-referrer'
    }, HEALTH_TIMEOUT_MS).then(function (response) {
      if (!response || !response.ok) {
        if (response && response.status === 503) {
          return readJson(response).then(function (data) {
            if (data && data.status === 'not_configured' &&
                data.service === 'haldo-jarvis-provider' &&
                data.apiVersion === 1 && data.code === 'backend_not_configured') {
              var notReady = 'Der HalDo-KI-Server ist noch nicht eingerichtet. Es wurde nichts an einen KI-Anbieter gesendet.';
              mark(config.baseUrl, 'not-configured', notReady);
              return stateResult(false, 'not-configured', notReady);
            }
            mark(config.baseUrl, 'error', 'Der HalDo-KI-Server hat die Statusprüfung abgelehnt.');
            return stateResult(false, 'error', 'Der HalDo-KI-Server hat die Statusprüfung abgelehnt.');
          }, function () {
            mark(config.baseUrl, 'error', 'Der HalDo-KI-Server hat eine ungültige Statusantwort geliefert.');
            return stateResult(false, 'error', 'Ungültige JSON-Statusantwort vom KI-Server.');
          });
        }
        var next = response && response.status === 404 ? 'unreachable' : 'error';
        var message = next === 'unreachable'
          ? 'Der HalDo-KI-Server-Endpunkt wurde nicht gefunden.'
          : 'Der HalDo-KI-Server hat die Statusprüfung abgelehnt.';
        mark(config.baseUrl, next, message);
        return stateResult(false, next, message);
      }
      return readJson(response).then(function (data) {
        if (!data || data.status !== 'ok' || data.service !== 'haldo-jarvis-provider' || data.apiVersion !== 1) {
          mark(config.baseUrl, 'error', 'Der KI-Server hat eine ungültige oder inkompatible Statusantwort geliefert.');
          return stateResult(false, 'error', 'Ungültige oder inkompatible Statusantwort.');
        }
        mark(config.baseUrl, 'reachable', 'Der HalDo-KI-Server ist erreichbar.');
        return stateResult(true, 'reachable', 'Der HalDo-KI-Server ist erreichbar.');
      }, function () {
        mark(config.baseUrl, 'error', 'Der KI-Server hat kein gültiges JSON-Statusformat geliefert.');
        return stateResult(false, 'error', 'Ungültiges JSON-Statusformat.');
      });
    }).catch(function (error) {
      var timeout = error && error.kind === 'timeout';
      var unsupported = error && error.kind === 'unsupported';
      var state = unsupported ? 'error' : 'unreachable';
      var message = unsupported ? 'Dieser Browser unterstützt keine sichere Anfrage-Abbruchsteuerung.' :
        timeout ? 'Zeitüberschreitung bei der Verbindung zum KI-Server.' :
        'Der HalDo-KI-Server ist derzeit nicht erreichbar.';
      mark(config.baseUrl, state, message);
      return stateResult(false, state, message);
    });
  }

  function validateMessages(messages) {
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12) return null;
    var total = 0;
    var out = [];
    var hasUser = false;
    for (var i = 0; i < messages.length; i++) {
      var item = messages[i];
      if (!item || (item.role !== 'user' && item.role !== 'assistant') ||
          typeof item.content !== 'string') return null;
      var content = item.content.trim();
      if (!content || content.length > 8000) return null;
      total += content.length;
      if (total > 20000) return null;
      if (item.role === 'user') hasUser = true;
      out.push({role:item.role, content:content});
    }
    return hasUser ? out : null;
  }

  function csrfToken() {
    try {
      var meta = global.document.querySelector('meta[name="' + CSRF_META + '"]');
      var token = meta ? String(meta.getAttribute('content') || '').trim() : '';
      return /^[A-Za-z0-9._~-]{16,512}$/.test(token) ? token : '';
    } catch (_) { return ''; }
  }

  function chat(messages) {
    var config = resolveEndpoint();
    if (config.state === 'not-configured') {
      return Promise.resolve(stateResult(false, 'not-configured', config.message));
    }
    if (config.state === 'error') {
      mark('', 'error', config.message);
      return Promise.resolve(stateResult(false, 'error', config.message));
    }
    var safeMessages = validateMessages(messages);
    if (!safeMessages) return Promise.resolve(stateResult(false, 'invalid-request',
      'Die Anfrage ist ungültig oder überschreitet die erlaubte Größe.'));
    var csrf = csrfToken();
    if (!csrf) return Promise.resolve(stateResult(false, 'not-authenticated',
      'Keine gültige HalDo-Sitzung oder CSRF-Freigabe vorhanden. Es wurde nichts gesendet.'));

    mark(config.baseUrl, 'checking', 'KI-Anfrage wird sicher übertragen …');
    return fetchWithTimeout(config.baseUrl + '/chat', {
      method:'POST',
      headers:{
        'Accept':'application/json',
        'Content-Type':'application/json',
        'X-HalDo-Request':'jarvis-provider-v1',
        'X-CSRF-Token':csrf
      },
      credentials:'same-origin',
      cache:'no-store',
      redirect:'error',
      referrerPolicy:'no-referrer',
      body:JSON.stringify({apiVersion:1, messages:safeMessages})
    }, CHAT_TIMEOUT_MS).then(function (response) {
      if (!response || !response.ok) {
        var code = response ? response.status : 0;
        if (code === 401 || code === 403) {
          mark(config.baseUrl, 'reachable', 'Server erreichbar; Anmeldung oder Anfragefreigabe fehlt.');
          return stateResult(false, 'not-authorized', 'Der Server hat die Sitzung oder Anfragefreigabe abgewiesen.');
        }
        if (code === 429) {
          mark(config.baseUrl, 'reachable', 'Server erreichbar; Anfrage-Limit erreicht.');
          return stateResult(false, 'rate-limited', 'Zu viele Anfragen. Bitte später erneut versuchen.');
        }
        if (code === 404) {
          mark(config.baseUrl, 'unreachable', 'Der Chat-Endpunkt des HalDo-KI-Servers wurde nicht gefunden.');
          return stateResult(false, 'unreachable', 'Der Chat-Endpunkt ist nicht verfügbar.');
        }
        if (code === 503) {
          return readJson(response).then(function (data) {
            if (data && data.ok === false && data.code === 'backend_not_configured') {
              var notReady = 'Der HalDo-KI-Server ist noch nicht eingerichtet. Es wurde nichts an einen KI-Anbieter gesendet.';
              mark(config.baseUrl, 'not-configured', notReady);
              return stateResult(false, 'not-configured', notReady);
            }
            mark(config.baseUrl, 'error', 'Der KI-Server konnte die Anfrage nicht verarbeiten.');
            return stateResult(false, 'server-error', 'Der KI-Dienst ist momentan gestört.');
          }, function () {
            mark(config.baseUrl, 'error', 'Der KI-Server konnte die Anfrage nicht verarbeiten.');
            return stateResult(false, 'server-error', 'Der KI-Dienst ist momentan gestört.');
          });
        }
        mark(config.baseUrl, 'error', 'Der KI-Server konnte die Anfrage nicht verarbeiten.');
        return stateResult(false, code >= 500 ? 'server-error' : 'request-rejected',
          code >= 500 ? 'Der KI-Dienst ist momentan gestört.' : 'Der KI-Server hat die Anfrage abgelehnt.');
      }
      return readJson(response).then(function (data) {
        var reply = data && typeof data.reply === 'string' ? data.reply.trim() : '';
        if (!data || data.ok !== true || !reply || reply.length > 12000) {
          mark(config.baseUrl, 'error', 'Der KI-Server hat eine ungültige Antwort geliefert.');
          return stateResult(false, 'invalid-response', 'Ungültiges Antwortformat vom KI-Server.');
        }
        mark(config.baseUrl, 'reachable', 'Der HalDo-KI-Server ist erreichbar.');
        return {ok:true, status:'completed', message:'Antwort empfangen.', reply:reply};
      }, function () {
        mark(config.baseUrl, 'error', 'Der KI-Server hat kein gültiges JSON-Antwortformat geliefert.');
        return stateResult(false, 'invalid-response', 'Ungültiges JSON-Antwortformat vom KI-Server.');
      });
    }).catch(function (error) {
      var timeout = error && error.kind === 'timeout';
      var unsupported = error && error.kind === 'unsupported';
      var state = unsupported ? 'error' : 'unreachable';
      var message = unsupported ? 'Dieser Browser unterstützt keine sichere Anfrage-Abbruchsteuerung.' :
        timeout ? 'Zeitüberschreitung bei der KI-Anfrage.' :
        'Der HalDo-KI-Server ist während der Anfrage nicht erreichbar.';
      mark(config.baseUrl, state, message);
      return stateResult(false, timeout ? 'timeout' : unsupported ? 'unsupported' : 'unreachable', message);
    });
  }

  H.JarvisProvider = Object.freeze({
    contractVersion:1,
    status:getStatus,
    probe:probe,
    chat:chat
  });
})(window);

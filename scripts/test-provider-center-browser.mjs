import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const STORAGE_KEY = 'haldo_haldo_api_keys_v1';
const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.webp':'image/webp',
  '.svg':'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.resolve(ROOT, '.' + pathname);
    if (!file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const stat = await fs.stat(file);
    if (!stat.isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type':MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
let page;
let BASE_URL;
let passed = 0;
const pageErrors = [];
const apiRequests = [];
const pass = label => {
  passed += 1;
  console.log('PASS ' + label);
};

async function dismissWelcome(targetPage) {
  await targetPage.waitForTimeout(350);
  const welcome = targetPage.locator('#haldo-v161-welcome');
  if (await welcome.count()) {
    const button = welcome.locator('.h161-button').first();
    if (await button.count()) {
      await button.click({ timeout:10000 });
      await welcome.waitFor({ state:'detached', timeout:10000 });
    }
  }
}

async function reloadShell() {
  await page.goto(BASE_URL + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => !!(
    window.HalDo &&
    window.HalDo.ApiKeys &&
    typeof window.HalDo.ApiKeys.open === 'function'
  ), null, { timeout:30000 });
  await dismissWelcome(page);
}

async function openProviderCenter() {
  await page.evaluate(() => window.HalDo.ApiKeys.open());
  const root = page.locator('#ak-root');
  await root.waitFor({ state:'visible', timeout:10000 });
  await page.waitForFunction(() => {
    const node = document.querySelector('#ak-root');
    return !!(node && node.querySelector('[data-legacy-key-clean], [data-legacy-key-warning]'));
  }, null, { timeout:7000 });
  return root;
}

async function seedLegacy(raw) {
  await page.evaluate(({ key, value }) => {
    window.localStorage.setItem(key, value);
  }, { key:STORAGE_KEY, value:raw });
}

async function installWriteCounter() {
  await page.evaluate(target => {
    const nativeSetItem = Storage.prototype.setItem;
    window.__haldoProviderKeyWrites = 0;
    window.__haldoNativeSetItem = nativeSetItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === target) window.__haldoProviderKeyWrites += 1;
      return nativeSetItem.call(this, key, value);
    };
  }, STORAGE_KEY);
}

async function setConfirm(result) {
  await page.evaluate(value => {
    window.__haldoConfirmCalls = 0;
    window.confirm = function () {
      window.__haldoConfirmCalls += 1;
      return value;
    };
  }, result);
}

async function readLegacyRaw() {
  return page.evaluate(key => window.localStorage.getItem(key), STORAGE_KEY);
}

try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  BASE_URL = 'http://127.0.0.1:' + address.port;
  browser = await chromium.launch({ headless:true });
  page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => {
    try {
      const url = new URL(request.url());
      if (url.origin === BASE_URL && url.pathname.startsWith('/api/haldo/')) {
        apiRequests.push(url.pathname);
      }
    } catch {}
  });

  // Clean state: opening the manager is read-only and exposes no secret-entry/export UI.
  await reloadShell();
  await page.evaluate(key => window.localStorage.removeItem(key), STORAGE_KEY);
  await installWriteCounter();
  let root = await openProviderCenter();
  let state = await root.evaluate(node => ({
    text:node.textContent || '',
    inputs:node.querySelectorAll('input,textarea,select').length,
    downloads:node.querySelectorAll('[download],button[data-export]').length,
    removeButtons:node.querySelectorAll('[data-remove-legacy-keys]').length
  }));
  assert.match(state.text, /Keine alten lokalen Provider-Key-Einträge gefunden/);
  assert.match(state.text, /Bitte hier keine Provider-API-Schlüssel eingeben/);
  assert.equal(state.inputs, 0);
  assert.equal(state.downloads, 0);
  assert.equal(state.removeButtons, 0);
  assert.equal(await page.evaluate(() => window.__haldoProviderKeyWrites), 0);
  pass('Leerer Legacy-Zustand bleibt read-only; es gibt keine Schlüssel-Eingabefelder, Exportsteuerung oder Speicheränderung.');

  // Valid legacy records: the UI may show provider labels, never secret values.
  await reloadShell();
  const validRaw = JSON.stringify({
    openai:'synthetic-openai-secret-do-not-render',
    gemini:'synthetic-gemini-secret-do-not-render',
    unknown_provider:'synthetic-unknown-secret-do-not-render',
    empty:'',
    disabled:false
  });
  await seedLegacy(validRaw);
  await installWriteCounter();
  root = await openProviderCenter();
  state = await root.evaluate(node => ({
    text:node.textContent || '',
    inputs:node.querySelectorAll('input,textarea,select').length,
    downloads:node.querySelectorAll('[download],button[data-export]').length
  }));
  assert.match(state.text, /Alte lokale Schlüsselkopien gefunden: 3/);
  assert.match(state.text, /OpenAI/);
  assert.match(state.text, /Google Gemini/);
  assert.match(state.text, /Unbekannter Provider/);
  for (const secret of [
    'synthetic-openai-secret-do-not-render',
    'synthetic-gemini-secret-do-not-render',
    'synthetic-unknown-secret-do-not-render'
  ]) assert.equal(state.text.includes(secret), false, 'Legacy secret must never be rendered.');
  assert.equal(state.inputs, 0);
  assert.equal(state.downloads, 0);
  assert.equal(await page.evaluate(() => window.__haldoProviderKeyWrites), 0);
  await setConfirm(false);
  await root.locator('[data-remove-legacy-keys]').click();
  assert.equal(await readLegacyRaw(), validRaw, 'Declining deletion must preserve the exact legacy record.');
  assert.equal(await page.evaluate(() => window.__haldoConfirmCalls), 1);
  assert.match(await root.textContent(), /Alte lokale Schlüsselkopien gefunden: 3/);
  await setConfirm(true);
  await root.locator('[data-remove-legacy-keys]').click();
  await root.locator('[data-legacy-key-clean]').waitFor({ state:'visible', timeout:5000 });
  assert.equal(await readLegacyRaw(), '{}');
  assert.equal(await page.evaluate(() => window.__haldoProviderKeyWrites), 1);
  assert.equal((await root.textContent()).includes('synthetic-openai-secret-do-not-render'), false);
  pass('Legacy-Geheimnisse werden nur als Providernamen angezeigt; Abbruch erhält sie, bestätigte lokale Bereinigung schreibt ausschließlich einen leeren Datensatz.');

  // Malformed legacy JSON must not be interpreted as an empty/clean store.
  await reloadShell();
  const malformedRaw = '{"openai":"synthetic-malformed-secret';
  await seedLegacy(malformedRaw);
  root = await openProviderCenter();
  state = await root.textContent();
  assert.match(state, /beschädigt oder hat kein gültiges Schlüssel-Listenformat/);
  assert.match(state, /Unlesbaren Alt-Key-Eintrag überschreiben/);
  assert.equal(state.includes('synthetic-malformed-secret'), false);
  await setConfirm(false);
  await root.locator('[data-remove-legacy-keys]').click();
  assert.equal(await readLegacyRaw(), malformedRaw);
  await setConfirm(true);
  await root.locator('[data-remove-legacy-keys]').click();
  await root.locator('[data-legacy-key-clean]').waitFor({ state:'visible', timeout:5000 });
  assert.equal(await readLegacyRaw(), '{}');
  pass('Beschädigtes Legacy-JSON wird als nicht verifizierbar behandelt und nur nach ausdrücklicher Bestätigung überschrieben.');

  // A denied storage read is not a clean/empty result.
  await reloadShell();
  const inaccessibleRaw = JSON.stringify({ openai:'synthetic-inaccessible-secret' });
  await seedLegacy(inaccessibleRaw);
  await page.evaluate(target => {
    const nativeGetItem = Storage.prototype.getItem;
    window.__haldoNativeGetItem = nativeGetItem;
    Storage.prototype.getItem = function (key) {
      if (key === target) throw new DOMException('Synthetic storage access denied', 'SecurityError');
      return nativeGetItem.call(this, key);
    };
  }, STORAGE_KEY);
  root = await openProviderCenter();
  state = await root.textContent();
  assert.match(state, /Der Browser-Speicher ließ sich nicht auslesen/);
  assert.match(state, /nicht verifizierbar/);
  assert.equal(state.includes('synthetic-inaccessible-secret'), false);
  await page.evaluate(() => {
    Storage.prototype.getItem = window.__haldoNativeGetItem;
    window.confirm = () => true;
  });
  await root.locator('[data-remove-legacy-keys]').click();
  await root.locator('[data-legacy-key-clean]').waitFor({ state:'visible', timeout:5000 });
  assert.equal(await readLegacyRaw(), '{}');
  pass('Verweigerter localStorage-Lesezugriff wird nicht als leer bestätigt; die ausdrücklich bestätigte Überschreibung bleibt überprüfbar.');

  // QuotaExceeded must preserve the last confirmed legacy bytes and visible warning.
  await reloadShell();
  const quotaRaw = JSON.stringify({ openai:'synthetic-quota-secret' });
  await seedLegacy(quotaRaw);
  await page.evaluate(target => {
    const nativeSetItem = Storage.prototype.setItem;
    window.__haldoNativeQuotaSetItem = nativeSetItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === target) throw new DOMException('Synthetic quota exceeded', 'QuotaExceededError');
      return nativeSetItem.call(this, key, value);
    };
  }, STORAGE_KEY);
  root = await openProviderCenter();
  assert.match(await root.textContent(), /Alte lokale Schlüsselkopien gefunden: 1/);
  await setConfirm(true);
  await root.locator('[data-remove-legacy-keys]').click();
  await page.waitForFunction(() => {
    const node = document.getElementById('toasts');
    return !!(node && /konnte nicht entfernt werden/i.test(node.textContent || ''));
  }, null, { timeout:7000 });
  assert.equal(await readLegacyRaw(), quotaRaw, 'QuotaExceeded must preserve the prior legacy record.');
  await page.evaluate(() => {
    Storage.prototype.setItem = window.__haldoNativeQuotaSetItem;
  });
  await root.locator('[data-legacy-key-warning]').waitFor({ state:'visible', timeout:3000 });
  assert.equal(await root.locator('[data-legacy-key-clean]').count(), 0);
  pass('QuotaExceededError meldet den Löschfehler sichtbar und erhält den bisherigen Legacy-Datensatz unverändert.');

  assert.deepEqual(apiRequests, [], 'The legacy Provider Center must never call a provider/API route.');
  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  pass('Kein Provider-/Backend-Netzaufruf und keine ungefangenen JavaScript-Seitenfehler während der gesamten Provider-Center-Regressionssuite.');
  console.log('HalDo Provider Center legacy security Chromium: ' + passed + '/' + passed + ' checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

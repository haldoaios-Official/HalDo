import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const root = process.cwd();
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    const stat = await fs.stat(file);
    if (!stat.isFile()) return res.writeHead(404).end();
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': ext === '.html' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') failures.push(message.text()); });
  await page.goto('http://127.0.0.1:' + address.port + '/scripts/fixtures/medical-vault-migration.html');
  await page.waitForFunction(() => !!window.HalDo?.MedicalVaultMigration);

  const keys = {
    lab: 'test-key-labor-0001',
    meds: 'test-key-meds-0001',
    target: 'test-key-target-0001'
  };
  const initial = await page.evaluate(async (keys) => {
    const H = window.HalDo;
    const encoder = new TextEncoder();
    const b64 = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
    window.makeLegacy = async (storageKey, pass, records) => {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const material = await crypto.subtle.importKey('raw', encoder.encode(pass), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
        material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
      );
      const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(records)));
      const envelope = JSON.stringify({
        format: 'haldo-aes-gcm-v1', kdf: 'PBKDF2-SHA-256', iterations: 310000,
        salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data))
      });
      localStorage.setItem(storageKey, envelope);
      return envelope;
    };
    const lab = [{ id: 'h167-lab-e2e-001', name: 'Hb', value: '13.2', unit: 'g/dL', date: '2026-11-20' }];
    const meds = [{ id: 'h167-med-e2e-001', medication: 'Testpraeparat', dose: 'laut Verordnung' }];
    const labCipher = await window.makeLegacy('haldo_v167_laborwerte_vault', keys.lab, lab);
    const medsCipher = await window.makeLegacy('haldo_v167_medication_vault', keys.meds, meds);
    return {
      labCipher, medsCipher, sourceCount: lab.length + meds.length,
      secure: window.isSecureContext, targetUnlocked: H.DataVault.isUnlocked()
    };
  }, keys);

  assert.equal(initial.secure, true);
  assert.equal(initial.targetUnlocked, false, 'Target DataVault must start locked and absent.');
  assert.equal(initial.sourceCount, 2);

  // The migration app stays visible while the destination is absent or locked.
  await page.evaluate(() => window.HalDo['medical-vault-migration-pro'].open());
  await page.locator('#h183-open-target').waitFor({ state: 'visible' });
  await page.locator('#h183-open-target').click();
  const targetPassphrase = page.locator('[data-vault-auth] input[name="passphrase"]');
  await targetPassphrase.waitFor({ state: 'visible' });
  await targetPassphrase.fill(keys.target);
  await page.locator('[data-vault-auth] button[type="submit"]').click();
  await page.waitForFunction(() => window.HalDo.DataVault.isUnlocked(), null, { timeout: 30000 });

  // Exercise the migration assistant UI, including its preview and confirmation.
  await page.locator('#h183-lab-pass').fill(keys.lab);
  await page.locator('#h183-med-pass').fill(keys.meds);
  await page.locator('#h183-inspect').click();
  await page.waitForFunction(() => {
    const report = document.querySelector('#h183-report');
    return report && report.textContent.includes('Prüfung erfolgreich');
  });
  const previewText = await page.locator('#h183-report').textContent();
  assert.match(previewText, /Quell-Datensätze: 2/);
  assert.match(previewText, /Neu zu übertragen: 2/);
  assert.equal(await page.locator('#h183-lab-pass').inputValue(), '');
  assert.equal(await page.locator('#h183-med-pass').inputValue(), '');
  assert.equal(await page.locator('#h183-migrate').isDisabled(), false);

  await page.locator('#h183-lab-pass').fill(keys.lab);
  await page.locator('#h183-med-pass').fill(keys.meds);
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('#h183-migrate').click();
  await page.waitForFunction(() => {
    const report = document.querySelector('#h183-report');
    return report && report.textContent.includes('Migration abgeschlossen.');
  }, null, { timeout: 30000 });
  const completionText = await page.locator('#h183-report').textContent();
  assert.match(completionText, /Neu importiert: 2/);
  assert.match(completionText, /Rücklese-geprüft: 2/);

  const stored = await page.evaluate(async (baseline) => {
    const H = window.HalDo;
    const ids = await H.DataVault.list();
    const payloads = [];
    for (const item of ids) payloads.push(await H.DataVault.get(item.id));
    return {
      count: ids.length,
      sourceUnchanged:
        localStorage.getItem('haldo_v167_laborwerte_vault') === baseline.labCipher &&
        localStorage.getItem('haldo_v167_medication_vault') === baseline.medsCipher,
      payloads
    };
  }, initial);
  assert.equal(stored.count, 2);
  assert.equal(stored.sourceUnchanged, true);
  assert.equal(stored.payloads.filter((item) => item?.migration?.format === 'haldo-medical-vault-migration-v1').length, 2);

  const retry = await page.evaluate((keys) => window.HalDo.MedicalVaultMigration.inspect({
    'laborwerte-pro': keys.lab,
    'medikamentenplan-pro': keys.meds
  }), keys);
  assert.equal(retry.alreadyImported, 2);
  assert.equal(retry.newRecords, 0);

  const conflict = await page.evaluate(async (keys) => {
    await window.makeLegacy('haldo_v167_laborwerte_vault', keys.lab, [{
      id: 'h167-lab-e2e-001', name: 'Hb', value: 'changed-after-import', unit: 'g/dL', date: '2026-11-20'
    }]);
    return window.HalDo.MedicalVaultMigration.inspect({
      'laborwerte-pro': keys.lab,
      'medikamentenplan-pro': keys.meds
    });
  }, keys);
  assert.equal(conflict.conflicts, 1);
  assert.equal(conflict.canMigrate, false);
  assert.equal(await page.evaluate(async () => (await window.HalDo.DataVault.list()).length), 2);

  assert.deepEqual(failures, []);
  console.log('PASS  v183 real-browser E2E: AES-GCM v167 localStorage → v180 IndexedDB; destination read-back, unchanged source ciphertext, idempotent retry and conflict stop.');
} catch (error) {
  throw error;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server.listening) await new Promise((resolve) => server.close(resolve));
}

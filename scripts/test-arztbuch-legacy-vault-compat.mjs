import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const VAULT_KEY = 'v154_arztbuch_encrypted_vault';
const STORAGE_KEY = 'haldo_' + VAULT_KEY;
const PASSPHRASE = 'HalDo legacy compatibility 2026!';
const LEGACY_NOTE_COUNT = 2200;
const LEGACY_NOTE_BODY = 'L'.repeat(1000);
const UPDATED_TITLE = 'Legacy record edited after migration';
const IMPORTED_TITLE = 'Legacy backup imported and edited';

const MIME = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg',
  '.webp':'image/webp',
  '.glb':'model/gltf-binary'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const routePath = pathname.startsWith('/apps/') ? '/HalDo' + pathname : pathname;
    const file = path.resolve(ROOT, '.' + routePath);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const stat = await fs.stat(file);
    if (!stat.isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

function toBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

let browser;
try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  browser = await chromium.launch({ headless:true });
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  page.setDefaultTimeout(20000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:' + port + '/index.html', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(
    () => !!(window.HalDo && window.HalDo.Arztbuch && typeof window.HalDo.Arztbuch.open === 'function'),
    null,
    { timeout:30000 }
  );

  const welcome = page.locator('#haldo-v161-welcome .h161-button');
  if (await welcome.count()) {
    await welcome.waitFor({ state:'visible', timeout:10000 });
    await welcome.click();
    await page.locator('#haldo-v161-welcome').waitFor({ state:'detached', timeout:10000 });
  }

  // Construct a genuine V1 envelope using the exact PBKDF2/AES-GCM parameters
  // used by the earlier Arztbuch. V1 had no 100/500-record limit and no 2 MiB cap.
  const legacy = await page.evaluate(async ({storageKey, passphrase, count, noteBody}) => {
    const data = {
      appointments:[],
      medications:[],
      allergies:[],
      labs:[],
      notes:[]
    };
    for (let i = 0; i < count; i++) {
      data.notes.push({
        id:'legacy-note-' + String(i).padStart(5, '0'),
        createdAt:new Date(Date.UTC(2024, 0, 1, 0, 0, i % 60) + i * 1000).toISOString(),
        title:'Legacy note ' + i,
        details:noteBody
      });
    }
    const encoder = new TextEncoder();
    const plain = encoder.encode(JSON.stringify(data));
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const material = await crypto.subtle.importKey(
      'raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']
    );
    const key = await crypto.subtle.deriveKey(
      { name:'PBKDF2', salt, iterations:210000, hash:'SHA-256' },
      material,
      { name:'AES-GCM', length:256 },
      false,
      ['encrypt','decrypt']
    );
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name:'AES-GCM', iv }, key, plain));
    const envelope = {
      v:1,
      algorithm:'AES-GCM-256',
      kdf:'PBKDF2-SHA-256',
      iterations:210000,
      salt:toBase64(salt),
      iv:toBase64(iv),
      cipher:toBase64(cipher),
      updatedAt:'2024-01-01T00:00:00.000Z'
    };
    const backupJson = JSON.stringify(envelope);
    localStorage.setItem(storageKey, backupJson);
    return {
      backupJson,
      plainBytes:plain.byteLength,
      cipherBytes:cipher.byteLength,
      backupChars:backupJson.length,
      originalNotes:count
    };

    function toBase64(bytes) {
      let binary = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
      }
      return btoa(binary);
    }
  }, {
    storageKey:STORAGE_KEY,
    passphrase:PASSPHRASE,
    count:LEGACY_NOTE_COUNT,
    noteBody:LEGACY_NOTE_BODY
  });

  assert.ok(legacy.plainBytes > 2 * 1024 * 1024,
    'Legacy plaintext fixture must exceed the previous 2 MiB cap; got ' + legacy.plainBytes);
  assert.ok(legacy.cipherBytes > 2 * 1024 * 1024,
    'Legacy ciphertext fixture must exceed the previous 2 MiB cap; got ' + legacy.cipherBytes);
  assert.ok(legacy.backupChars > 3 * 1024 * 1024,
    'Legacy backup fixture must exceed the previous 3 MiB file cap; got ' + legacy.backupChars);

  await page.evaluate(() => window.HalDo.Arztbuch.open());
  const root = page.locator('.hdp154-root').last();
  await root.locator('[data-ab-unlock-form]').waitFor({ state:'visible' });
  await root.locator('[data-ab-unlock-form] input[name="pass"]').fill(PASSPHRASE);
  await root.locator('[data-ab-unlock-form] button[type="submit"]').click();
  await root.locator('[data-ab-tab="notes"]').waitFor({ state:'visible', timeout:30000 });
  await root.getByText('Notizen: ' + LEGACY_NOTE_COUNT, { exact:false }).waitFor({ state:'visible' });

  await root.locator('[data-ab-tab="notes"]').click();
  assert.equal(await root.locator('.hdp154-record').count(), LEGACY_NOTE_COUNT,
    'Every legacy note must remain visible after unlock');

  // A record edit must be possible and durable for a grandfathered >2 MiB V1 vault.
  await root.locator('.hdp154-record').first().locator('[data-ab-edit]').click();
  const editForm = root.locator('[data-ab-form]');
  await editForm.locator('input[name="title"]').fill(UPDATED_TITLE);
  await editForm.locator('button[type="submit"]').click();
  await root.getByText(UPDATED_TITLE, { exact:true }).waitFor({ state:'visible', timeout:30000 });

  const migrated = await page.evaluate(async ({storageKey, passphrase}) => {
    const raw = localStorage.getItem(storageKey);
    if (!raw) throw new Error('Migrated vault is missing from storage.');
    const stored = JSON.parse(raw);
    const decode = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
    const material = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']
    );
    const key = await crypto.subtle.deriveKey(
      { name:'PBKDF2', salt:decode(stored.salt), iterations:stored.iterations, hash:'SHA-256' },
      material,
      { name:'AES-GCM', length:256 },
      false,
      ['decrypt']
    );
    const plain = await crypto.subtle.decrypt(
      { name:'AES-GCM', iv:decode(stored.iv) },
      key,
      decode(stored.cipher)
    );
    const data = JSON.parse(new TextDecoder().decode(plain));
    return {
      notes:data.notes.length,
      hasVitals:Array.isArray(data.vitals),
      hasCare:Array.isArray(data.care),
      hasPatients:Array.isArray(data.patients),
      hasCases:Array.isArray(data.cases),
      hasDocuments:Array.isArray(data.documents),
      hasReferrals:Array.isArray(data.referrals),
      hasConsents:Array.isArray(data.consents),
      hasVaccinations:Array.isArray(data.vaccinations),
      containsEditedTitle:data.notes.some((item) => item.title === 'Legacy record edited after migration'),
      plainBytes:plain.byteLength,
      containsPlaintext:raw.includes('Legacy record edited after migration') || raw.includes('L'.repeat(200))
    };
  }, { storageKey:STORAGE_KEY, passphrase:PASSPHRASE });

  assert.equal(migrated.notes, LEGACY_NOTE_COUNT);
  assert.equal(migrated.hasVitals, true, 'Legacy V1 records must receive the new empty vitals category additively.');
  assert.equal(migrated.hasCare, true, 'Legacy V1 records must receive the new empty care category additively.');
  assert.equal(migrated.hasPatients, true, 'Legacy V1 records must receive the new empty patients category additively.');
  assert.equal(migrated.hasCases, true, 'Legacy V1 records must receive the new empty cases category additively.');
  assert.equal(migrated.hasDocuments, true, 'Legacy V1 records must receive the documents category additively.');
  assert.equal(migrated.hasReferrals, true, 'Legacy V1 records must receive the referrals category additively.');
  assert.equal(migrated.hasConsents, true, 'Legacy V1 records must receive the consents category additively.');
  assert.equal(migrated.hasVaccinations, true, 'Legacy V1 records must receive the vaccinations category additively.');
  assert.equal(migrated.containsEditedTitle, true);
  assert.ok(migrated.plainBytes > 2 * 1024 * 1024);
  assert.equal(migrated.containsPlaintext, false, 'Migrated medical information must remain encrypted at rest.');

  // Lock/unlock must retain the full large record set.
  await root.locator('[data-ab-tab="overview"]').click();
  await root.locator('[data-ab-lock]').click();
  await root.locator('[data-ab-unlock-form]').waitFor({ state:'visible' });
  await root.locator('[data-ab-unlock-form] input[name="pass"]').fill(PASSPHRASE);
  await root.locator('[data-ab-unlock-form] button[type="submit"]').click();
  await root.locator('[data-ab-tab="notes"]').waitFor({ state:'visible', timeout:30000 });
  await root.locator('[data-ab-tab="notes"]').click();
  assert.equal(await root.locator('.hdp154-record').count(), LEGACY_NOTE_COUNT);
  await root.getByText(UPDATED_TITLE, { exact:true }).waitFor({ state:'visible' });

  // Import the original pre-limit backup (>3 MiB), then make a write to verify it
  // can be opened and migrated instead of being silently rejected or truncated.
  await root.locator('[data-ab-tab="overview"]').click();
  await root.locator('[data-ab-lock]').click();
  await root.locator('[data-ab-unlock-form]').waitFor({ state:'visible' });
  await root.locator('[data-ab-import-pass]').fill(PASSPHRASE);
  page.once('dialog', (dialog) => dialog.accept());
  await root.locator('[data-ab-import]').setInputFiles({
    name:'haldo-arztbuch-legacy-v1-backup.json',
    mimeType:'application/json',
    buffer:Buffer.from(legacy.backupJson)
  });
  await root.getByText(
    'Verschlüsselte Sicherung übernommen. Entsperre sie mit der ursprünglichen Passphrase.',
    { exact:true }
  ).waitFor({ state:'visible', timeout:30000 });
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY), legacy.backupJson,
    'The original legacy backup envelope must be imported unchanged.');

  await root.locator('[data-ab-unlock-form] input[name="pass"]').fill(PASSPHRASE);
  await root.locator('[data-ab-unlock-form] button[type="submit"]').click();
  await root.locator('[data-ab-tab="notes"]').waitFor({ state:'visible', timeout:30000 });
  await root.locator('[data-ab-tab="notes"]').click();
  assert.equal(await root.locator('.hdp154-record').count(), LEGACY_NOTE_COUNT);
  await root.locator('.hdp154-record').first().locator('[data-ab-edit]').click();
  const importedEdit = root.locator('[data-ab-form]');
  await importedEdit.locator('input[name="title"]').fill(IMPORTED_TITLE);
  await importedEdit.locator('button[type="submit"]').click();
  await root.getByText(IMPORTED_TITLE, { exact:true }).waitFor({ state:'visible', timeout:30000 });

  assert.deepEqual(pageErrors, [], 'Browser page errors: ' + pageErrors.join(' | '));
  console.log('PASS Legacy V1 vaults above 100 records per category and 500 total records remain readable.');
  console.log('PASS Legacy V1 encrypted payloads above 2 MiB can be unlocked and edited.');
  console.log('PASS Legacy V1 backups above 3 MiB can be imported without truncation.');
  console.log('PASS Existing notes survive lock/unlock and additive vitals/care/patients/cases/documents/referrals/consents/vaccinations migration.');
  console.log('PASS Medical data remains encrypted at rest after migration and edit.');
  console.log('HalDo Arztbuch legacy-vault compatibility: 5/5 checks passed.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

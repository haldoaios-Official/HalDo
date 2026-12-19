import assert from 'node:assert/strict';
import { readFile, access, stat } from 'node:fs/promises';
import { spawnSync, execFileSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const atRoot = (...parts) => path.join(root, ...parts);

const workerSource = await readFile(atRoot('worker/index.js'), 'utf8');
const workerModule = await import(
  'data:text/javascript;base64,' + Buffer.from(workerSource, 'utf8').toString('base64')
);
const worker = workerModule.default;
assert.equal(typeof worker?.fetch, 'function', 'Worker muss einen fetch-Handler exportieren.');

const assetRequests = [];
const env = {
  ASSETS: {
    async fetch(request) {
      assetRequests.push(request.url);
      return new Response('HALDO_STATIC_ASSET', {
        status: 200,
        headers: { 'Content-Type': 'text/plain' }
      });
    }
  }
};

async function call(pathname, method = 'GET', body, headers = {}) {
  const request = new Request('https://haldo-test.example' + pathname, {
    method,
    body: body === undefined ? undefined : body,
    headers
  });
  return { request, response: await worker.fetch(request, env) };
}

// Static content is served only through the ASSETS binding.
{
  const { response } = await call('/');
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'HALDO_STATIC_ASSET');
  assert.deepEqual(assetRequests, ['https://haldo-test.example/']);
}

// The health endpoint cannot claim a configured/healthy backend.
{
  const { response } = await call('/api/haldo/jarvis/v1/health');
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    status: 'not_configured',
    service: 'haldo-jarvis-provider',
    apiVersion: 1,
    code: 'backend_not_configured'
  });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(response.headers.get('set-cookie'), null);
}

// Chat is fail-closed and must not consume or forward submitted content.
{
  const body = JSON.stringify({ messages: [{ role: 'user', content: 'private test prompt' }] });
  const own = await call('/api/haldo/jarvis/v1/chat', 'POST', body, {
    'Content-Type': 'application/json',
    Origin: 'https://haldo-test.example'
  });
  assert.equal(own.response.status, 503);
  assert.deepEqual(await own.response.json(), {
    ok: false,
    code: 'backend_not_configured'
  });
  assert.equal(own.request.bodyUsed, false, 'Request-Body darf ohne Backend-Freigabe nicht gelesen werden.');

  const foreign = await call('/api/haldo/jarvis/v1/chat', 'POST', body, {
    'Content-Type': 'application/json',
    Origin: 'https://attacker.example'
  });
  assert.equal(foreign.response.status, 403);
  assert.deepEqual(await foreign.response.json(), { ok: false, code: 'origin_rejected' });
  assert.equal(foreign.request.bodyUsed, false);

  const missingOrigin = await call('/api/haldo/jarvis/v1/chat', 'POST', body, {
    'Content-Type': 'application/json'
  });
  assert.equal(missingOrigin.response.status, 403);
  assert.deepEqual(await missingOrigin.response.json(), { ok: false, code: 'origin_rejected' });
  assert.equal(missingOrigin.request.bodyUsed, false);
  assert.equal(assetRequests.length, 1, 'API-Anfragen dürfen nicht an Static Assets weitergereicht werden.');
}

// Music provider routes expose an explicit but fail-closed server boundary.
{
  const health = await call('/api/haldo/music/v1/health');
  assert.equal(health.response.status, 503);
  assert.deepEqual(await health.response.json(), {
    status: 'not_configured',
    service: 'haldo-music-provider',
    apiVersion: 1,
    code: 'backend_not_configured'
  });
  assert.equal(health.response.headers.get('cache-control'), 'no-store');
  assert.equal(health.response.headers.get('retry-after'), '60');

  const body = JSON.stringify({
    prompt: 'private music test prompt',
    lyrics: 'private lyric text',
    language: 'ku-kmr'
  });
  for (const route of ['/lyrics', '/songs']) {
    const own = await call('/api/haldo/music/v1' + route, 'POST', body, {
      'Content-Type': 'application/json',
      Origin: 'https://haldo-test.example'
    });
    assert.equal(own.response.status, 503, route + ' must not claim a provider exists.');
    assert.deepEqual(await own.response.json(), {
      ok: false,
      code: 'backend_not_configured'
    });
    assert.equal(own.request.bodyUsed, false,
      route + ' request body must stay unread until authenticated sessions and CSRF exist.');

    const foreign = await call('/api/haldo/music/v1' + route, 'POST', body, {
      'Content-Type': 'application/json',
      Origin: 'https://attacker.example'
    });
    assert.equal(foreign.response.status, 403);
    assert.deepEqual(await foreign.response.json(), { ok: false, code: 'origin_rejected' });
    assert.equal(foreign.request.bodyUsed, false);

    const originless = await call('/api/haldo/music/v1' + route, 'POST', body, {
      'Content-Type': 'application/json'
    });
    assert.equal(originless.response.status, 403);
    assert.deepEqual(await originless.response.json(), { ok: false, code: 'origin_rejected' });
    assert.equal(originless.request.bodyUsed, false);
  }
  assert.equal(assetRequests.length, 1, 'Music API requests must never fall through to static assets.');
}
// Unsupported methods, unknown APIs, and missing assets fail explicitly.
{
  const healthMethod = await call('/api/haldo/jarvis/v1/health', 'POST', '{}');
  assert.equal(healthMethod.response.status, 405);
  assert.equal(healthMethod.response.headers.get('allow'), 'GET');

  const chatMethod = await call('/api/haldo/jarvis/v1/chat', 'GET');
  assert.equal(chatMethod.response.status, 405);
  assert.equal(chatMethod.response.headers.get('allow'), 'POST');

  const musicHealthMethod = await call('/api/haldo/music/v1/health', 'POST', '{}');
  assert.equal(musicHealthMethod.response.status, 405);
  assert.equal(musicHealthMethod.response.headers.get('allow'), 'GET');

  const musicLyricsMethod = await call('/api/haldo/music/v1/lyrics', 'GET');
  assert.equal(musicLyricsMethod.response.status, 405);
  assert.equal(musicLyricsMethod.response.headers.get('allow'), 'POST');

  const musicSongsMethod = await call('/api/haldo/music/v1/songs', 'GET');
  assert.equal(musicSongsMethod.response.status, 405);
  assert.equal(musicSongsMethod.response.headers.get('allow'), 'POST');

  const unknown = await call('/api/not-a-route');
  assert.equal(unknown.response.status, 404);

  assert.equal((await worker.fetch(new Request('https://haldo-test.example/'), {})).status, 503);
}

// Wrangler and public-asset filtering must match the current main tree.
{
  const config = JSON.parse(await readFile(atRoot('wrangler.jsonc'), 'utf8'));
  assert.equal(config.name, 'haldo-ai-os');
  assert.equal(config.main, 'worker/index.js');
  assert.equal(config.assets.directory, '.');
  assert.equal(config.assets.binding, 'ASSETS');
  assert.deepEqual(config.assets.run_worker_first, ['/api/*']);

  const ignorePath = atRoot('.assetsignore');
  const ignoredFixtures = [
    '.assetsignore',
    '.gitignore',
    '.github/workflows/validate-cloudflare-worker.yml',
    'worker/index.js',
    'wrangler.jsonc',
    'docs/CLOUDFLARE_WORKER_BACKEND_FOUNDATION.md',
    'database/arztbuch-schema-v1.sql',
    'migrations/0001_identity_sessions.sql',
    'scripts/test-identity-schema.py',
    'scripts/test-cloudflare-worker.mjs'
  ];
  const publicFixtures = [
    'index.html',
    'js/haldo-jarvis-provider.js',
    'HalDo/apps/jarvis/haldo-jarvis.js',
    'HalDo/apps/shared/haldo-assistant-core.js',
    'HalDo/apps/music-studio-pro/music-studio-pro.js',
    'HalDo/apps/music-studio-pro/workers/music-studio-portability-worker.js',
    'HalDo/apps/video-studio-pro/video-studio-pro.js',
    'scripts/zip-js-opfs-worker.mjs',
    'logo.png',
    'models/adult_male/skull.glb',
    'models/adult_male/adult_female/skull.glb'
  ];

  const checkIgnore = paths => {
    const result = spawnSync('git', [
      '-c', 'core.excludesFile=' + ignorePath,
      'check-ignore', '--no-index', '--stdin'
    ], {
      cwd: root,
      input: paths.join('\n') + '\n',
      encoding: 'utf8'
    });
    assert.equal(result.error, undefined, 'git check-ignore muss ausführbar sein.');
    assert.ok(result.status === 0 || result.status === 1, result.stderr || 'git check-ignore failed');
    return new Set(result.stdout.split(/\r?\n/).filter(Boolean));
  };

  const ignored = checkIgnore(ignoredFixtures);
  for (const assetPath of ignoredFixtures) {
    assert.ok(ignored.has(assetPath), 'Interne Datei darf nicht öffentlich sein: ' + assetPath);
  }

  const accidentallyIgnored = checkIgnore(publicFixtures);
  assert.deepEqual([...accidentallyIgnored], [], 'Benötigte HalDo-Runtime-Assets müssen erhalten bleiben.');

  for (const assetPath of publicFixtures) {
    await access(atRoot(assetPath));
  }
  await access(atRoot('migrations/0001_identity_sessions.sql'));
  await access(atRoot('scripts/test-identity-schema.py'));

  const html = await readFile(atRoot('index.html'), 'utf8');
  assert.match(html, /js\/haldo-jarvis-provider\.js/);
  assert.doesNotMatch(html, /<meta\s+name=["']haldo-jarvis-provider-endpoint["']/i);
  assert.doesNotMatch(html, /<meta\s+name=["']haldo-csrf-token["']/i);

  const localScriptPaths = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
    .map(match => match[1])
    .filter(src => !/^(?:https?:)?\/\//i.test(src));
  for (const src of localScriptPaths) {
    await access(atRoot(src.replace(/^\.\//, '').replace(/^\//, '')));
  }

  const tracked = execFileSync('git', ['ls-files', '-z'], {
    cwd: root,
    encoding: 'utf8'
  }).split('\0').filter(Boolean);
  const ignoredTracked = checkIgnore(tracked);
  const publicAssets = tracked.filter(file => !ignoredTracked.has(file));
  assert.ok(publicAssets.length < 20000,
    'Der Asset-Bestand muss unter dem Cloudflare-Free-Limit von 20.000 Dateien liegen.');

  const oversized = [];
  for (const file of publicAssets) {
    const details = await stat(atRoot(file));
    if (details.size > 25 * 1024 * 1024) oversized.push({ file, size: details.size });
  }
  assert.deepEqual(oversized, [], 'Kein einzelnes Static Asset darf 25 MiB überschreiten.');
}

console.log('PASS Worker health/chat remain fail-closed; request bodies are never read.');
console.log('PASS Foreign and origin-less chat requests are rejected before body processing.');
console.log('PASS Music health, Lyrics and Song routes remain fail-closed; prompts and lyrics are never read.');
console.log('PASS Foreign and origin-less Music requests are rejected before body processing.');
console.log('PASS API paths do not fall through to static assets.');
console.log('PASS .assetsignore excludes SQL, Python, migrations, tests and build internals.');
console.log('PASS Canonical HalDo Jarvis, Anatomy, Music and Video runtime assets remain public.');
console.log('PASS Public asset count and per-file size remain within Cloudflare limits.');
console.log('HalDo Cloudflare Worker: 7/7 contract groups passed.');

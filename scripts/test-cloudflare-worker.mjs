import assert from 'node:assert/strict';
import { readFile, access, stat } from 'node:fs/promises';
import { spawnSync, execFileSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { webcrypto } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const atRoot = (...parts) => path.join(root, ...parts);

const workerSource = await readFile(atRoot('worker/index.js'), 'utf8');
const workerModule = await import(pathToFileURL(atRoot('worker/index.js')).href);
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
// Music song submission requires a real active session and the matching CSRF token.
// These checks occur before the Worker consumes the song prompt or lyrics.
{
  const sessionToken = Buffer.alloc(32, 17).toString('base64url');
  const csrfToken = Buffer.alloc(32, 29).toString('base64url');
  const tokenHash = new Uint8Array(await webcrypto.subtle.digest(
    'SHA-256', Buffer.from(sessionToken, 'utf8')
  ));
  const csrfHash = new Uint8Array(await webcrypto.subtle.digest(
    'SHA-256', Buffer.from(csrfToken, 'utf8')
  ));
  const dbCalls = [];
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            async first() {
              dbCalls.push({ sql, values });
              assert.ok(sql.includes('FROM sessions AS s'));
              if (!Buffer.from(values[0]).equals(Buffer.from(tokenHash))) return null;
              return {
                session_id: 'session-music-1',
                user_id: 'music-user-1',
                csrf_token_hash: csrfHash
              };
            }
          };
        }
      };
    }
  };

  async function musicRequest({ cookie, csrf, origin = 'https://haldo-test.example' } = {}) {
    const headers = {
      Origin: origin,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'worker-auth-test-key-001'
    };
    if (cookie !== undefined) headers.Cookie = cookie;
    if (csrf !== undefined) headers['X-HalDo-CSRF'] = csrf;
    const request = new Request('https://haldo-test.example/api/haldo/music/v1/songs', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tenantId: 'tenant-1',
        providerConnectionId: 'provider-1',
        song: { prompt: 'private prompt', lyrics: 'private lyrics', durationSeconds: 60 }
      })
    });
    const response = await worker.fetch(request, {
      ASSETS: env.ASSETS,
      DB: db
    });
    return { request, response };
  }

  const missingSession = await musicRequest({ csrf: csrfToken });
  assert.equal(missingSession.response.status, 401);
  assert.deepEqual(await missingSession.response.json(), {
    ok: false, code: 'authentication_required'
  });
  assert.equal(missingSession.request.bodyUsed, false);

  const malformedCsrf = await musicRequest({
    cookie: '__Host-haldo_session=' + sessionToken,
    csrf: 'short'
  });
  assert.equal(malformedCsrf.response.status, 403);
  assert.deepEqual(await malformedCsrf.response.json(), {
    ok: false, code: 'csrf_rejected'
  });
  assert.equal(malformedCsrf.request.bodyUsed, false);

  const mismatchedCsrf = await musicRequest({
    cookie: '__Host-haldo_session=' + sessionToken,
    csrf: Buffer.alloc(32, 30).toString('base64url')
  });
  assert.equal(mismatchedCsrf.response.status, 403);
  assert.equal(mismatchedCsrf.request.bodyUsed, false);

  const foreignOrigin = await musicRequest({
    cookie: '__Host-haldo_session=' + sessionToken,
    csrf: csrfToken,
    origin: 'https://attacker.example'
  });
  assert.equal(foreignOrigin.response.status, 403);
  assert.deepEqual(await foreignOrigin.response.json(), {
    ok: false, code: 'origin_rejected'
  });
  assert.equal(foreignOrigin.request.bodyUsed, false);

  const validSessionButUnconfiguredProvider = await musicRequest({
    cookie: '__Host-haldo_session=' + sessionToken,
    csrf: csrfToken
  });
  assert.equal(validSessionButUnconfiguredProvider.response.status, 503);
  assert.deepEqual(await validSessionButUnconfiguredProvider.response.json(), {
    ok: false, code: 'backend_not_configured'
  });
  assert.equal(validSessionButUnconfiguredProvider.request.bodyUsed, false,
    'Missing Queue/R2/model/key configuration must stop before reading song prompts.');
  assert.ok(dbCalls.length >= 3, 'Active sessions should be checked in D1 before CSRF acceptance.');
  assert.equal(assetRequests.length, 1, 'Music job POST must not fall through to static assets.');
}

// Video generation exposes a fail-closed boundary; prompts and reference media
// must remain unread until session, CSRF, private storage and provider policy exist.
{
  const health = await call('/api/haldo/video/v1/health');
  assert.equal(health.response.status, 503);
  assert.deepEqual(await health.response.json(), {
    status: 'not_configured',
    service: 'haldo-video-provider',
    apiVersion: 1,
    code: 'backend_not_configured'
  });
  assert.equal(health.response.headers.get('cache-control'), 'no-store');
  assert.equal(health.response.headers.get('retry-after'), '60');

  const body = JSON.stringify({
    mode: 'image-to-video',
    prompt: 'private video prompt',
    referenceImage: 'private reference image'
  });
  const own = await call('/api/haldo/video/v1/generate', 'POST', body, {
    'Content-Type': 'application/json',
    Origin: 'https://haldo-test.example'
  });
  assert.equal(own.response.status, 503);
  assert.deepEqual(await own.response.json(), {
    ok: false,
    code: 'backend_not_configured'
  });
  assert.equal(own.request.bodyUsed, false,
    'Video prompts and reference media must not be read before authenticated provider policy exists.');

  const foreign = await call('/api/haldo/video/v1/generate', 'POST', body, {
    'Content-Type': 'application/json',
    Origin: 'https://attacker.example'
  });
  assert.equal(foreign.response.status, 403);
  assert.deepEqual(await foreign.response.json(), { ok: false, code: 'origin_rejected' });
  assert.equal(foreign.request.bodyUsed, false);

  const originless = await call('/api/haldo/video/v1/generate', 'POST', body, {
    'Content-Type': 'application/json'
  });
  assert.equal(originless.response.status, 403);
  assert.deepEqual(await originless.response.json(), { ok: false, code: 'origin_rejected' });
  assert.equal(originless.request.bodyUsed, false);

  for (const route of ['/jobs/test-job', '/jobs/test-job/result']) {
    const status = await call('/api/haldo/video/v1' + route, 'GET', undefined, {
      Origin: 'https://haldo-test.example'
    });
    assert.equal(status.response.status, 503, 'Video jobs must stay unavailable without a persistent authenticated job store.');
    assert.deepEqual(await status.response.json(), {
      ok: false,
      code: 'backend_not_configured'
    });
    assert.equal(status.response.headers.get('cache-control'), 'no-store');
  }

  const foreignJob = await call('/api/haldo/video/v1/jobs/test-job', 'GET', undefined, {
    Origin: 'https://attacker.example'
  });
  assert.equal(foreignJob.response.status, 403);
  assert.equal(assetRequests.length, 1, 'Video API requests must never fall through to static assets.');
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

// The account context route performs request-time session and tenant checks
// against the D1 contract. The fake binding exercises the Worker boundary only;
// it is not a substitute for provisioning and testing a real D1 database.
{
  const validToken = Buffer.alloc(32, 7).toString('base64url');
  const validTokenHash = new Uint8Array(await crypto.subtle.digest(
    'SHA-256', new TextEncoder().encode(validToken)
  ));
  const now = Date.now();

  function fakeD1(session, memberships = [], shouldFail = false) {
    const calls = [];
    return {
      calls,
      prepare(sql) {
        if (shouldFail) throw new Error('synthetic_d1_failure');
        return {
          bind(...values) {
            return {
              async run() {
                calls.push({ sql, values });
                if (sql.startsWith('UPDATE sessions SET revoked_at_ms')) {
                  const [revokedAt, sessionId, userId, expiresAfter] = values;
                  if (!session || session.id !== sessionId || session.userId !== userId ||
                      session.revokedAt !== null || session.expiresAt <= expiresAfter) {
                    return { meta: { changes: 0 } };
                  }
                  session.revokedAt = revokedAt;
                  return { meta: { changes: 1 } };
                }
                throw new Error('unexpected_d1_run');
              },
              async first() {
                calls.push({ sql, values });
                if (sql.includes('FROM sessions AS s')) {
                  assert.ok(sql.includes('s.revoked_at_ms IS NULL'));
                  assert.ok(sql.includes('s.expires_at_ms > ?'));
                  assert.ok(sql.includes("u.account_status = 'active'"));
                  if (!session || !Buffer.from(values[0]).equals(Buffer.from(session.tokenHash)) ||
                      session.revokedAt !== null || session.expiresAt <= values[1] ||
                      session.accountStatus !== 'active') return null;
                  return { session_id: session.id, user_id: session.userId, csrf_token_hash: session.csrfTokenHash };
                }
                if (sql.includes('FROM tenant_memberships AS m')) {
                  assert.ok(sql.includes("m.membership_status = 'active'"));
                  assert.ok(sql.includes("t.tenant_status = 'active'"));
                  const [tenantId, userId] = values;
                  const row = memberships.find(item =>
                    item.tenantId === tenantId &&
                    item.userId === userId &&
                    item.membershipStatus === 'active' &&
                    item.tenantStatus === 'active'
                  );
                  return row ? {
                    tenant_id: row.tenantId,
                    tenant_type: row.tenantType,
                    display_name: row.displayName,
                    member_role: row.role
                  } : null;
                }
                throw new Error('unexpected_d1_query');
              }
            };
          }
        };
      }
    };
  }

  async function accountCall(pathname, options = {}) {
    const headers = {};
    if (options.cookie !== undefined) headers.Cookie = options.cookie;
    if (options.csrf !== undefined) headers['X-HalDo-CSRF'] = options.csrf;
    if (options.origin !== null) headers.Origin = options.origin || 'https://haldo-test.example';
    const request = new Request('https://haldo-test.example' + pathname, {
      method: options.method || 'GET',
      headers
    });
    const runtimeEnv = { ASSETS: env.ASSETS };
    if (options.db !== undefined) runtimeEnv.DB = options.db;
    return { request, response: await worker.fetch(request, runtimeEnv) };
  }

  const validCsrfToken = Buffer.alloc(32, 8).toString('base64url');
  const validCsrfHash = new Uint8Array(await crypto.subtle.digest(
    'SHA-256', new TextEncoder().encode(validCsrfToken)
  ));
  const session = {
    id: 'session-u1',
    userId: 'user-1',
    tokenHash: validTokenHash,
    csrfTokenHash: validCsrfHash,
    expiresAt: now + 60_000,
    revokedAt: null,
    accountStatus: 'active'
  };
  const membershipRows = [
    {
      tenantId: 'tenant-one', userId: 'user-1', tenantType: 'personal',
      displayName: 'Private Workspace', role: 'owner',
      membershipStatus: 'active', tenantStatus: 'active'
    },
    {
      tenantId: 'tenant-two', userId: 'user-2', tenantType: 'organization',
      displayName: 'Other User Workspace', role: 'owner',
      membershipStatus: 'active', tenantStatus: 'active'
    }
  ];
  const validDb = fakeD1(session, membershipRows);
  const cookie = '__Host-haldo_session=' + validToken;

  const unconfigured = await accountCall('/api/haldo/account/v1/tenants/tenant-one');
  assert.equal(unconfigured.response.status, 503);
  assert.deepEqual(await unconfigured.response.json(), {
    ok: false, code: 'backend_not_configured'
  });

  const wrongOrigin = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: validDb, cookie, origin: 'https://attacker.example'
  });
  assert.equal(wrongOrigin.response.status, 403);
  const noOrigin = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: validDb, cookie, origin: null
  });
  assert.equal(noOrigin.response.status, 403);
  assert.equal(validDb.calls.length, 0, 'Foreign/origin-less requests must be rejected before D1 access.');

  const missingCookie = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: validDb
  });
  assert.equal(missingCookie.response.status, 401);
  const malformedCookie = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: validDb, cookie: '__Host-haldo_session=invalid'
  });
  assert.equal(malformedCookie.response.status, 401);
  const duplicateCookie = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: validDb, cookie: cookie + '; ' + cookie
  });
  assert.equal(duplicateCookie.response.status, 401);

  const ownTenant = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: validDb, cookie
  });
  assert.equal(ownTenant.response.status, 200);
  assert.deepEqual(await ownTenant.response.json(), {
    ok: true,
    tenant: {
      id: 'tenant-one',
      type: 'personal',
      name: 'Private Workspace',
      role: 'owner'
    }
  });
  assert.equal(ownTenant.request.bodyUsed, false);
  assert.equal(ownTenant.response.headers.get('cache-control'), 'no-store');
  assert.equal(ownTenant.response.headers.get('access-control-allow-origin'), null);
  assert.equal(ownTenant.response.headers.get('set-cookie'), null);
  const membershipCall = validDb.calls.find(call => call.sql.includes('FROM tenant_memberships AS m'));
  assert.deepEqual(membershipCall.values, ['tenant-one', 'user-1'],
    'Tenant lookup must use the user ID from the authenticated D1 session.');

  const otherTenant = await accountCall('/api/haldo/account/v1/tenants/tenant-two', {
    db: validDb, cookie
  });
  assert.equal(otherTenant.response.status, 404,
    'A tenant ID supplied by the client must not grant access to another user\'s tenant.');
  const inactiveTenantDb = fakeD1(session, [{
    ...membershipRows[0], tenantStatus: 'suspended'
  }]);
  assert.equal((await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: inactiveTenantDb, cookie
  })).response.status, 404);
  const inactiveMembershipDb = fakeD1(session, [{
    ...membershipRows[0], membershipStatus: 'revoked'
  }]);
  assert.equal((await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: inactiveMembershipDb, cookie
  })).response.status, 404);

  for (const invalidSession of [
    { ...session, expiresAt: Date.now() - 1 },
    { ...session, revokedAt: Date.now() },
    { ...session, accountStatus: 'suspended' }
  ]) {
    const invalidDb = fakeD1(invalidSession, membershipRows);
    const denied = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
      db: invalidDb, cookie
    });
    assert.equal(denied.response.status, 401);
  }

  const unavailableDb = {
    prepare() { throw new Error('synthetic_d1_failure'); }
  };
  const unavailable = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: unavailableDb, cookie
  });
  assert.equal(unavailable.response.status, 503);
  assert.deepEqual(await unavailable.response.json(), {
    ok: false, code: 'backend_unavailable'
  });


  // Logout revokes only the authenticated session after a server-verified CSRF token.
  {
    const logoutSession = { ...session, revokedAt: null };
    const logoutDb = fakeD1(logoutSession, []);
    const logout = await accountCall('/api/haldo/account/v1/session/logout', {
      db: logoutDb, cookie, csrf: validCsrfToken, method: 'POST'
    });
    assert.equal(logout.response.status, 200);
    assert.deepEqual(await logout.response.json(), {
      ok: true, code: 'session_revoked'
    });
    assert.equal(logout.request.bodyUsed, false);
    assert.equal(logout.response.headers.get('cache-control'), 'no-store');
    assert.equal(logout.response.headers.get('set-cookie'),
      '__Host-haldo_session=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
    const revokeCall = logoutDb.calls.find(call => call.sql.startsWith('UPDATE sessions SET revoked_at_ms'));
    assert.ok(revokeCall, 'Logout must issue a server-side session revocation.');
    assert.deepEqual(revokeCall.values.slice(1, 3), ['session-u1', 'user-1'],
      'Logout can revoke only the session and user derived from the authenticated D1 session.');
    assert.equal(logoutSession.revokedAt, revokeCall.values[0]);

    const afterLogout = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
      db: logoutDb, cookie
    });
    assert.equal(afterLogout.response.status, 401,
      'The revoked bearer cookie must no longer authorize tenant access.');
    assert.equal(logoutDb.calls.filter(call => call.sql.includes('FROM tenant_memberships AS m')).length, 0);
  }

  for (const invalidCsrf of [undefined, 'not-a-token', Buffer.alloc(32, 9).toString('base64url')]) {
    const candidate = { ...session, revokedAt: null };
    const db = fakeD1(candidate, []);
    const denied = await accountCall('/api/haldo/account/v1/session/logout', {
      db, cookie, csrf: invalidCsrf, method: 'POST'
    });
    assert.equal(denied.response.status, 403);
    assert.equal(db.calls.some(call => call.sql.startsWith('UPDATE sessions SET revoked_at_ms')), false,
      'Missing, malformed or mismatched CSRF tokens must not revoke a session.');
    assert.equal(candidate.revokedAt, null);
  }

  const foreignLogoutDb = fakeD1({ ...session, revokedAt: null }, []);
  const foreignLogout = await accountCall('/api/haldo/account/v1/session/logout', {
    db: foreignLogoutDb, cookie, csrf: validCsrfToken, method: 'POST',
    origin: 'https://attacker.example'
  });
  assert.equal(foreignLogout.response.status, 403);
  assert.equal(foreignLogoutDb.calls.length, 0);

  const noOriginLogoutDb = fakeD1({ ...session, revokedAt: null }, []);
  const noOriginLogout = await accountCall('/api/haldo/account/v1/session/logout', {
    db: noOriginLogoutDb, cookie, csrf: validCsrfToken, method: 'POST', origin: null
  });
  assert.equal(noOriginLogout.response.status, 403);
  assert.equal(noOriginLogoutDb.calls.length, 0);

  const missingLogoutSession = await accountCall('/api/haldo/account/v1/session/logout', {
    db: fakeD1(null, []), csrf: validCsrfToken, method: 'POST'
  });
  assert.equal(missingLogoutSession.response.status, 401);

  const logoutMethod = await accountCall('/api/haldo/account/v1/session/logout', {
    db: fakeD1({ ...session, revokedAt: null }, []), cookie, csrf: validCsrfToken, method: 'GET'
  });
  assert.equal(logoutMethod.response.status, 405);
  assert.equal(logoutMethod.response.headers.get('allow'), 'POST');

  const backendLogout = await accountCall('/api/haldo/account/v1/session/logout', {
    db: { prepare() { throw new Error('synthetic_d1_failure'); } },
    cookie, csrf: validCsrfToken, method: 'POST'
  });
  assert.equal(backendLogout.response.status, 503);

  const wrongMethod = await accountCall('/api/haldo/account/v1/tenants/tenant-one', {
    db: validDb, cookie, method: 'POST'
  });
  assert.equal(wrongMethod.response.status, 405);
  assert.equal(wrongMethod.response.headers.get('allow'), 'GET');
  assert.equal((await accountCall('/api/haldo/account/v1/tenants/tenant-one/extra', {
    db: validDb, cookie
  })).response.status, 404);
  assert.equal(assetRequests.length, 1,
    'Account API requests must never fall through to public static assets.');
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

console.log('PASS Account tenant context authenticates hashed sessions and enforces active D1 membership.');
console.log('PASS Logout requires the stored CSRF hash, revokes only the authenticated session, and expires the host-only cookie.');
console.log('PASS Missing, malformed, mismatched and cross-origin logout requests cannot revoke sessions.');
console.log('PASS Cross-tenant, expired, revoked, inactive and origin-less account requests fail closed.');
console.log('PASS Worker health/chat remain fail-closed; request bodies are never read.');
console.log('PASS Foreign and origin-less chat requests are rejected before body processing.');
console.log('PASS Music health, Lyrics and Song routes remain fail-closed; prompts and lyrics are never read.');
console.log('PASS Foreign and origin-less Music requests are rejected before body processing.');
console.log('PASS API paths do not fall through to static assets.');
console.log('PASS .assetsignore excludes SQL, Python, migrations, tests and build internals.');
console.log('PASS Canonical HalDo Jarvis, Anatomy, Music and Video runtime assets remain public.');
console.log('PASS Public asset count and per-file size remain within Cloudflare limits.');
console.log('HalDo Cloudflare Worker: 8/8 contract groups passed.');

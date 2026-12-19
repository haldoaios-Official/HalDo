# HalDo Cloudflare Worker – Backend foundation and public asset boundary

**Snapshot:** 17.12.2026  
**Base:** main after PR #281, commit b64cf484c0607bd8f5785e79930b2d4bdfaa8ae1  
**Status:** Worker scaffold exists in the repository. This change hardens its asset boundary and adds CI validation. It does not activate a backend or deploy the site.

## 1. What is actually present

The current repository already contains:

- **worker/index.js**: Cloudflare Worker entrypoint.
- **wrangler.jsonc**: Workers Static Assets configuration with the ASSETS binding and Worker-first routing for /api/*.
- **.assetsignore**: public-asset filter.
- **scripts/test-cloudflare-worker.mjs**: local Worker contract test.

The Worker delegates non-API requests to env.ASSETS.fetch(). The Jarvis and Music routes deliberately fail closed:

- GET /api/haldo/jarvis/v1/health returns HTTP 503 with not_configured.
- POST /api/haldo/jarvis/v1/chat requires an exact same-origin Origin header and otherwise returns 403. Even with the correct origin, it returns 503 and does not read the request body.
- GET /api/haldo/music/v1/health returns HTTP 503 with service=haldo-music-provider and not_configured.
- POST /api/haldo/music/v1/lyrics and /api/haldo/music/v1/songs require an exact same-origin Origin header and otherwise return 403. Even with the correct origin, each returns HTTP 503 and does not read the request body.
- Unsupported methods return 405. Unknown API routes return 404. API requests never fall through to static assets.

The Music routes define a stable, fail-closed boundary for a future Lyrics/Audio backend. They do not authenticate a user, validate CSRF, issue sessions, call ACE-Step or any other provider, or mount window.HalDoServices.music. The browser Song Studio therefore remains disabled for provider generation until the complete authenticated backend and provider adapter are deployed and verified.

The current index.html loads js/haldo-jarvis-provider.js, but has no provider endpoint or CSRF meta tags. The client therefore remains not-configured and does not contact a provider. No login, server-side session, CSRF-token issuer/validator, D1 binding, provider call or production Worker deployment is implemented by this scaffold.

## 2. Asset boundary correction

The static-assets directory is the repository root. The prior .assetsignore excluded documentation, GitHub metadata, the Worker source, local tooling and old page snapshots, but it did not exclude the Arztbuch SQL schema at database/arztbuch-schema-v1.sql.

The updated filter additionally excludes:

- SQL schema and migration files (*.sql, migrations/);
- Python source and bytecode (*.py, *.pyc, __pycache__/, .pytest_cache/);
- local database files (*.db, *.sqlite, *.sqlite3);
- private key/certificate file extensions;
- the .assetsignore and .gitignore control files themselves.

The filter deliberately does not exclude the whole scripts/ directory. HalDo still uses runtime worker files there, including scripts/zip-js-opfs-worker.mjs. Music Studio's portability worker is under its canonical app path HalDo/apps/music-studio-pro/workers/. Canonical Music and Video modules are under HalDo/apps/; old root-level paths are not valid for the current main tree.

The test checks both sides of this boundary using Git's ignore matcher: internal/schema/test files must be excluded, while required Jarvis, Anatomy, Music, Video and ZIP runtime files must remain available. It also checks every local script referenced by index.html.

## 3. Asset-size and count gate

Cloudflare documents .assetsignore as using the same pattern format as .gitignore:
https://developers.cloudflare.com/workers/static-assets/binding/

Current Cloudflare limits document 20,000 static asset files per Worker version on Workers Free, 100,000 on Workers Paid, and 25 MiB per individual static asset:
https://developers.cloudflare.com/workers/platform/limits/

The CI test computes the actually non-ignored tracked asset list, checks the count against the Free limit, and rejects any individual public asset over 25 MiB. It also runs Wrangler in --dry-run mode to validate the real asset manifest without deploying.

## 4. What is intentionally not done

- No changes to the current GitHub Pages URL or DNS.
- No production or workers.dev deployment.
- No deployment workflow that could publish automatically.
- No Cloudflare account, token or provider secret is added to the repository.
- No user login, identity/session implementation, CSRF lifecycle, rate-limit or backend provider is enabled.
- No D1 migration is applied.

Any future provider key must be stored as a Cloudflare Worker Secret, not as browser data or plaintext Wrangler vars:
https://developers.cloudflare.com/workers/configuration/secrets/

## 5. Required gates before real Jarvis backend traffic

1. Decide and verify the canonical Worker hostname and the deliberate GitHub Pages-to-Worker origin migration; do not silently redirect the existing public site.
2. Implement server-side identity and short-lived sessions with logout/revocation.
3. Issue and validate session-bound CSRF tokens and validate Origin on state-changing requests.
4. Add rate limits, bounded request/message sizes, provider/model allowlists and timeout/error handling.
5. Store provider keys only in Cloudflare Worker Secrets.
6. Test session expiry, logout, CSRF failures, foreign origins, replay, rate limits, upstream failures, and absence of secrets in browser responses/logs.
7. Deploy only after explicit account-secret setup, reviewed asset manifest, preview validation and deliberate operator approval.

**Release statement:** The Worker remains a fail-closed scaffold. Passing its route and asset tests is not proof of an authenticated Jarvis backend or a live Cloudflare deployment.

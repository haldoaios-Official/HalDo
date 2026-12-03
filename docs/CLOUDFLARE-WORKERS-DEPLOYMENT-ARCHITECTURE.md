# HalDo AI OS – Cloudflare Workers + Static Assets

**Decision:** Cloudflare Workers + Static Assets is the approved target platform for the first same-origin HalDo backend.  
**Current state:** Repository scaffold and local contract tests only. No Cloudflare account credentials, deployment, custom domain, user login, session store, or provider secret is configured.  
**Branch:** `work/jarvis-secure-approval-phase2-20261203` (PR #57, Draft).  
**Rule:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

## Why this architecture

The current production page is published as a GitHub Pages project site. GitHub Pages serves static files; it cannot execute the server-side route required by the Jarvis same-origin API contract. A Worker can serve the HalDo static files and process selected `/api/*` requests under one origin. The `ASSETS` binding serves files while `run_worker_first` makes the Worker handle API routes first.

Official documentation:
- [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Static Assets configuration and bindings](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Cloudflare GitHub Actions deployment](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)

## Repository implementation

- `wrangler.jsonc`: Worker entrypoint, compatibility date, root static-asset directory and `/api/*` Worker-first routing.
- `.assetsignore`: keeps repository metadata, development documentation, Worker source, old page snapshots, and test harnesses out of public static assets. Runtime scripts and the `models/` directory are intentionally retained.
- `worker/index.js`: delegates normal site requests to `env.ASSETS.fetch(request)`. It owns API paths and never sends them to static files.
- `scripts/test-cloudflare-worker.mjs`: local Node contract tests; no Cloudflare credentials or network calls required.
- `.github/workflows/validate-cloudflare-worker.yml`: PR-only contract validation, including a Wrangler v4 `deploy --dry-run` bundle check; it does not deploy.

## Fail-closed behavior now

The Worker skeleton returns:
- `503 backend_not_configured` for Jarvis health until all server controls are implemented and configured;
- `503 backend_not_configured` for chat without reading the request body or contacting a provider;
- `403 origin_rejected` for chat POST requests without an exact same-origin `Origin` header; rejected request bodies are not read;
- `405` for unsupported methods and `404` for unknown API routes;
- static assets only for non-API paths.

The page does not receive endpoint or CSRF meta tags. Jarvis therefore continues to report `not-configured` and makes no provider request. **This scaffold is not a login, not a session service, not an AI backend, and not a production deployment.**

API responses carry `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `X-Frame-Options: DENY`. The Worker does not add permissive CORS headers or cookies.

## Asset scope

The repository tree at the scaffold's parent commit contained 793 files, approximately 56.5 MiB. The largest files are local anatomy assets (largest approximately 8.5 MiB), below the 25 MiB per-file limit currently documented for a Workers static asset. The `models/` directory must remain deployable for the anatomy application. The site also uses runtime Web Worker files under `scripts/`, so the deployment ignore list excludes only test/profile/audit harnesses there rather than the whole directory.

Older snapshot pages are excluded from deployment to avoid serving multiple obsolete copies of the large main HTML. Existing working assets are not removed from Git.

## Important origin migration

The current URL `https://haldoaios-official.github.io/HalDo/` is controlled by GitHub Pages, not by the HalDo Cloudflare account. A Cloudflare Worker cannot attach an API route to the `github.io` origin.

The first Worker deployment will therefore use its Cloudflare `workers.dev` hostname unless a HalDo-owned custom domain is configured. That gives the Worker-hosted site and API one same-origin URL. The existing GitHub Pages site remains available and unchanged until the Worker deployment is verified and a deliberate domain/canonical-URL migration is approved. No DNS, GitHub Pages settings, or redirects are changed by this PR.

## Deployment prerequisites (not configured by this change)

1. A Cloudflare account and account ID.
2. A narrowly scoped Cloudflare API token with the Workers deployment permissions required by Wrangler.
3. GitHub Actions repository secrets named `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, configured by the repository owner.
4. An explicit production deployment approval. `.github/workflows/deploy-cloudflare-workers.yml` is manual-only, accepts deployment only from `main` after the `yes` confirmation, and requires the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The validation workflow does not deploy.
5. A later custom-domain decision, if the public HalDo URL should move away from the existing GitHub Pages address.

Never commit account tokens, API tokens, provider keys, session secrets, or `.dev.vars` files. Cloudflare plaintext `vars` are configuration, not secret storage; sensitive values must be Cloudflare Worker Secrets or an appropriate Secrets Store binding.

## Next implementation gates

### Gate 1 — Worker/static deployment
Verify Wrangler configuration, asset manifest, static routes, model availability, MIME types, cache headers, Worker-first API routing, 404 behavior, and no broken local script/model paths on a deployed preview. No AI provider is enabled.

### D1 migration baseline

The first schema-only migration is now present at [`migrations/0001_identity_sessions.sql`](../migrations/0001_identity_sessions.sql). Its tables cover HalDo users, WebAuthn credentials/challenges, hashed session metadata, one-time recovery-code hashes, and hashed rate-limit subjects. It deliberately contains no provider secrets, patient health records, biometric templates or sensor media.

`scripts/test-identity-schema.py` exercises the schema, foreign keys, uniqueness, expiry constraints and one-time challenge/recovery-code transitions against an in-memory SQLite database. This is a local SQLite contract test, **not** a D1 apply/deploy test. There is still no D1 database ID, `d1_databases` binding or D1 migration application in this branch. Before provisioning D1, validate the migration with Wrangler locally and then against a separate staging database; Cloudflare records applied migration files in its D1 migration table. See the [D1 migrations guide](https://developers.cloudflare.com/d1/reference/migrations/).

### Gate 2 — Identity and sessions
The passkey-first proposal and its data/session/security model are documented in [`docs/HALDO-IDENTITY-AND-SESSION-ARCHITECTURE.md`](./HALDO-IDENTITY-AND-SESSION-ARCHITECTURE.md). It remains a proposal until the canonical HalDo origin/RP-ID and Cloudflare D1 database are configured. A real login requires server-issued sessions, hashed session identifiers, Secure/HttpOnly/SameSite cookies, expiry, logout/revocation, CSRF rotation and Origin validation. Local browser labels and local profiles are not authenticated identity. Account recovery and email verification require a separately selected and configured delivery service.

### Gate 3 — Jarvis provider proxy
Store provider keys only as Worker secrets. Implement a strict provider/model allowlist, server-side prompt policy, request-size limits, per-user rate/concurrency limits, upstream timeout, response-size limits, generic errors, privacy-conscious logs, and no prompt persistence by default.

### Gate 4 — End-to-end evidence
Test missing/expired sessions, logout, CSRF missing/invalid/replay, wrong Origin, oversized payload, invalid roles, abuse/rate-limit, upstream 401/403/429/5xx, timeout, malformed JSON, redirect, missing secret, secret redaction, and static-site regressions.

## Not done yet

- No Worker has been deployed.
- No Cloudflare API token/account ID is configured in GitHub.
- No custom domain has been confirmed or connected.
- No user account/login or server-side session exists yet.
- No provider key is set in Cloudflare.
- No live API route or provider connection is enabled.
- No changes have been made to `main` or to the current GitHub Pages deployment.

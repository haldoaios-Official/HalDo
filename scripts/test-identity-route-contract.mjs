import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const contract = await readFile("docs/HALDO_IDENTITY_ROUTE_CONTRACT.md", "utf8");
const worker = await readFile("worker/index.js", "utf8");
const workerTests = await readFile("scripts/test-cloudflare-worker.mjs", "utf8");
const verification = await readFile("worker/email-verification.mjs", "utf8");
const identitySchema = await readFile("migrations/0009_personal_tenant_per_owner.sql", "utf8");
const d1Integration = await readFile("scripts/auth-identity-d1-smoke.mjs", "utf8");
const workflow = await readFile(".github/workflows/validate-cloudflare-worker.yml", "utf8");

assert.match(contract, /^# HalDo Account Identity – Route- und Datenflussvertrag$/m);
for (const required of [
  "/register",
  "/email/verify",
  "/email/resend",
  "/login",
  "/session/logout",
  "/tenants/{tenantId}",
  "__Host-haldo_session",
  "__Host-haldo_csrf",
  "X-HalDo-CSRF",
  "HALDO_IDENTITY_ENABLED=true",
  "HALDO_AUTH_RATE_LIMIT_SECRET",
  "HALDO_IDENTITY_DESTINATION_HASH_KEY",
  "IDENTITY_EMAIL_DELIVERY",
  "Dummy-Verify-Pfad",
  "atomar",
  "no-store",
  "Stable PR Gate"
]) {
  assert.ok(contract.includes(required), "Identity route contract is missing: " + required);
}

const absentRouteMatch = workerTests.match(
  /const unimplementedIdentityRoutes = \[([\s\S]*?)\];/
);
assert.ok(absentRouteMatch, "Worker regression suite must keep unimplemented identity routes explicit.");
const absentRoutes = [...absentRouteMatch[1].matchAll(/\['([^']+)',\s*'([^']+)'\]/g)]
  .map(match => match[2] + " " + match[1]);
for (const route of [
  "POST /register",
  "POST /login",
  "POST /email/verify",
  "POST /email/resend",
  "GET /session/csrf",
  "POST /password/recovery",
  "POST /passkeys/login"
]) {
  assert.ok(absentRoutes.includes(route), "Unimplemented route must remain absent: " + route);
}
assert.match(workerTests, /unavailable\.response\.status, 404/);
assert.match(workerTests, /d1CallsBeforeUnsupportedRoutes/);
assert.match(workerTests, /assetRequests\.length, 1/);

assert.doesNotMatch(worker, /identity-api\.mjs|createIdentityApi/,
  "The route specification stage must not wire an unreviewed identity handler into production Worker routing.");
assert.match(worker, /function getCsrfCookie\(request\)/,
  "The existing logout route must parse the dedicated host-only CSRF cookie.");
assert.match(worker, /constantTimeBytesEqual\(headerBytes, cookieBytes\)/,
  "Logout must require the CSRF header to match the CSRF cookie.");
assert.ok(worker.includes("__Host-haldo_csrf=; Path=/; Max-Age=0; Secure; SameSite=Lax"),
  "Logout must clear the readable CSRF cookie with its host-only attributes.");
assert.ok(verification.includes("CREATE_PERSONAL_TENANT_SQL"));
assert.ok(verification.includes("DB.prepare(CREATE_PERSONAL_TENANT_SQL).bind("));
assert.ok(verification.includes("isOneChange(results[2])"));
assert.ok(identitySchema.includes("idx_tenants_one_personal_per_owner"));
assert.ok(d1Integration.includes("exactly one personal tenant"));
assert.ok(d1Integration.includes("personal tenant must have its active owner membership"));
assert.ok(d1Integration.includes("tenantProvisioningFailureRolledBack"));
assert.ok(d1Integration.includes("tenantProvisioningRetrySucceeded"));
assert.doesNotMatch(worker, /HALDO_IDENTITY_ENABLED/,
  "The Worker must not advertise an activation switch before the route implementation and full test suite exist.");

assert.equal(
  (workflow.match(/^\s+- 'scripts\/test-identity-route-contract\.mjs'$/gm) || []).length,
  1,
  "The route-contract guard must be wired into the Cloudflare pull-request path filter."
);
assert.equal(
  (workflow.match(/^\s+- 'docs\/HALDO_IDENTITY_ROUTE_CONTRACT\.md'$/gm) || []).length,
  1,
  "Changes to the route contract must trigger the Cloudflare Worker workflow."
);
assert.match(workflow, /pull_request:[\s\S]*?paths:/);
assert.match(workflow, /Test HalDo account identity route and fail-closed contract[\s\S]*?node scripts\/test-identity-route-contract\.mjs/);

console.log("PASS canonical account route and data-flow contract covers registration, verification, login, sessions and tenant access.");
console.log("PASS CSRF cookie/header/DB-hash contract and no-store requirements are explicit.");
console.log("PASS email delivery, secret and feature-flag prerequisites are explicit and fail-closed.");
console.log("PASS registration, login, resend, recovery and passkey routes remain absent from production Worker routing.");
console.log("PASS existing Worker tests verify absent routes do not read D1 or set cookies.");
console.log("PASS the route-contract guard is wired into the Cloudflare pull-request workflow.");

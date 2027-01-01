import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const configPath = path.join(root, ".wrangler-d1-identity-integration.jsonc");
const isWindows = process.platform === "win32";
const command = isWindows ? "npx.cmd" : "npx";
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const config = {
  $schema: "node_modules/wrangler/config-schema.json",
  name: "haldo-identity-d1-integration",
  main: "scripts/auth-identity-d1-smoke.mjs",
  compatibility_date: "2026-12-17",
  rules: [{
    type: "CompiledWasm",
    globs: ["**/*.wasm"]
  }],
  d1_databases: [{
    binding: "DB",
    database_name: "haldo-identity-d1-integration",
    database_id: "00000000-0000-4000-8000-000000000002",
    migrations_dir: "migrations"
  }]
};

function runWrangler(args, label) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
    shell: isWindows,
    timeout: 180_000,
    maxBuffer: 8 * 1024 * 1024
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      label + " failed with exit " + result.status + ": " +
      (result.error?.message || result.stderr || result.stdout || "no output")
    );
  }
  return result.stdout || "";
}

async function findFreePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

function parseJson(text, label) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(label + " returned non-JSON: " + text.slice(0, 1200));
  }
}

const port = await findFreePort();
const baseUrl = "http://127.0.0.1:" + port;
let child = null;
let logs = "";
let startupError = null;
const keepTail = chunk => { logs = (logs + chunk.toString()).slice(-12_000); };

try {
  writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n", "utf8");
  runWrangler([
    "--yes", "wrangler@4.177.0", "d1", "migrations", "apply",
    "haldo-identity-d1-integration", "--local", "--config", configPath
  ], "local D1 migration application");

  child = spawn(command, [
    "--yes", "wrangler@4.177.0", "dev", "--local",
    "--config", configPath,
    "--ip", "127.0.0.1",
    "--port", String(port),
    "--log-level", "error"
  ], {
    cwd: root,
    windowsHide: true,
    detached: !isWindows,
    shell: isWindows,
    stdio: ["ignore", "pipe", "pipe"]
  });
  child.stdout.on("data", keepTail);
  child.stderr.on("data", keepTail);
  child.on("error", error => { startupError = error; });

  const deadline = Date.now() + 120_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (startupError) throw new Error("Wrangler failed to start: " + startupError.message + "\n" + logs);
    if (child.exitCode !== null) throw new Error("Wrangler exited before local D1 was ready.\n" + logs);
    try {
      const response = await fetch(baseUrl + "/health");
      if (response.ok) {
        const data = parseJson(await response.text(), "local D1 health route");
        if (data.service === "haldo-identity-d1-integration" && data.localDatabase === true) {
          ready = true;
          break;
        }
      }
    } catch {}
    await delay(350);
  }
  assert(ready, "Timed out waiting for the local D1 Worker.\n" + logs);

  const response = await fetch(baseUrl + "/run", { method: "POST" });
  const result = parseJson(await response.text(), "local D1 integration route");
  assert.equal(response.status, 200, JSON.stringify(result));
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.deepEqual(result.rateLimit, {
    burstRequests: 20,
    allowed: 5,
    blocked: 15,
    blockedBeforeBoundary: true,
    reopenedAtBoundary: true,
    resetAttemptCount: 1
  });
  assert.deepEqual(result.identity, {
    pendingSessionRejected: true,
    concurrentVerificationSuccesses: 1,
    concurrentVerificationRejections: 1,
    replayRejected: true,
    expiredChallengeRejected: true,
    accountActivated: true,
    exactlyOnePersonalTenant: true,
    personalTenantOwnerMembership: true,
    duplicatePersonalTenantRejected: true,
    tenantProvisioningFailureRolledBack: true,
    tenantProvisioningRetrySucceeded: true,
    existingPersonalTenantDoesNotPartiallyActivate: true,
    sessionStoredAsHashes: true,
    sessionCookiePolicyVerified: true,
    challengeSchemaHasNoRawEmailOrToken: true
  });
  assert.deepEqual(result.identityRoutes, {
    registrationCreatesPendingHashOnlyAccount: true,
    shortPasswordRejectedBeforeAccountCreation: true,
    duplicateRegistrationDoesNotCreateSecondAccount: true,
    registrationDeliveryAndResendCooldownVerified: true,
    missingDeliveryBindingFailsBeforeAccountCreation: true,
    verificationActivatesAndCreatesPersonalTenant: true,
    verificationReplayRejected: true,
    loginIssuesSessionAndCsrfCookiesAsHashes: true,
    wrongAndUnknownAccountLoginUseGenericRejection: true,
    deliveryFailureRemainsPendingAndGeneric: true,
    oversizedBodyRejectedBeforeD1: true,
    foreignOriginRejectedBeforeBodyAndD1: true
  });

  console.log("PASS local Wrangler D1 applies the repository migrations without remote database access.");
  console.log("PASS concurrent fixed-window rate-limit burst: exactly 5/20 allowed; lockout lasts to the boundary.");
  console.log("PASS concurrent email verification: exactly one success; replay and expiry are rejected.");
  console.log("PASS personal tenant, active owner membership, duplicate prevention, rollback and retry.");
  console.log("PASS sessions are denied before verification and stored only as token hashes after activation.");
  console.log("PASS gated register, email verify/resend and login routes against local D1 and a fake mail binding.");
  console.log("PASS pending/duplicate registration, delivery failure, resend cooldown and one-time verification.");
  console.log("PASS login cookie/CSRF hashes, dummy-verify rejection and bounded/origin-protected requests.");
  console.log("PASS identity D1 integration completed against the real local D1 binding.");
} finally {
  if (child?.pid && child.exitCode === null) {
    try {
      if (isWindows) child.kill();
      else process.kill(-child.pid, "SIGTERM");
    } catch {
      try { child.kill(); } catch {}
    }
  }
  try { rmSync(configPath, { force: true }); } catch {}
}

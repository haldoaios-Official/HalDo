import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const port = Number(process.env.HALDO_ARGON2_TEST_PORT || 8798);
const baseUrl = "http://127.0.0.1:" + port;
const command = process.platform === "win32" ? "npx.cmd" : "npx";
const args = [
  "--yes", "wrangler@4.177.0", "dev", "--local",
  "--config", path.join("scripts", "auth-argon2-workerd-smoke.wrangler.jsonc"),
  "--ip", "127.0.0.1", "--port", String(port), "--log-level", "error"
];

const child = spawn(command, args, {
  cwd: root,
  windowsHide: true,
  detached: process.platform !== "win32",
  shell: process.platform === "win32",
  stdio: ["ignore", "pipe", "pipe"]
});

let logs = "";
let startupError = null;
const keepTail = chunk => { logs = (logs + chunk.toString()).slice(-8000); };
child.stdout.on("data", keepTail);
child.stderr.on("data", keepTail);
child.on("error", error => { startupError = error; });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitForWorker() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (startupError) throw new Error("Wrangler failed to start: " + startupError.message + "\n" + logs);
    if (child.exitCode !== null) throw new Error("Wrangler workerd exited early.\n" + logs);
    try {
      const response = await fetch(baseUrl + "/health");
      if (response.ok) {
        const text = await response.text();
        let data;
        try { data = JSON.parse(text); } catch {}
        if (data?.service === "haldo-argon2id-workerd-smoke") return;
      }
    } catch {}
    await delay(350);
  }
  throw new Error("Timed out waiting for local workerd smoke route.\n" + logs);
}

try {
  await waitForWorker();
  const response = await fetch(baseUrl + "/smoke", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "HalDo workerd integration smoke 🔐" })
  });
  const responseText = await response.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error(
      "Local workerd returned non-JSON HTTP " + response.status +
      ":\n" + responseText.slice(0, 3000) +
      "\nWrangler logs:\n" + logs
    );
  }
  assert.equal(response.status, 200, JSON.stringify(result));
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.algorithm, "argon2id");
  assert.equal(result.policy.memoryKiB, 19456);
  assert.equal(result.policy.timeCost, 2);
  assert.equal(result.policy.parallelism, 1);
  assert.equal(result.validPasswordAccepted, true);
  assert.equal(result.wrongPasswordRejected, true);
  assert.ok(Number.isFinite(result.hashWallTimeMs) && result.hashWallTimeMs > 0);
  console.log("PASS Argon2id hash and verify execute in Cloudflare's local workerd runtime.");
  console.log("ARGON2_WORKER_HASH_WALL_MS=" + result.hashWallTimeMs);
} finally {
  if (child.pid && child.exitCode === null) {
    try {
      if (process.platform === "win32") child.kill();
      else process.kill(-child.pid, "SIGTERM");
    } catch {
      try { child.kill(); } catch {}
    }
  }
}

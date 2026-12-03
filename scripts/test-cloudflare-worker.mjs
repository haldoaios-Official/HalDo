import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { constants } from "node:fs";
import { Buffer } from "node:buffer";

const root = new URL("../", import.meta.url);
const workerSource = await readFile(new URL("../worker/index.js", import.meta.url), "utf8");
const workerModule = await import(
  "data:text/javascript;base64," + Buffer.from(workerSource, "utf8").toString("base64")
);
const worker = workerModule.default;

assert.equal(typeof worker?.fetch, "function", "Worker muss einen fetch-Handler exportieren.");

const calls = [];
const env = {
  ASSETS: {
    async fetch(request) {
      calls.push(request.url);
      return new Response("HALDO_STATIC_ASSET", {
        status: 200,
        headers: { "Content-Type": "text/plain" }
      });
    }
  }
};

async function call(path, method = "GET", body) {
  return worker.fetch(new Request("https://haldo-test.example" + path, {
    method,
    body: body === undefined ? undefined : body,
    headers: body === undefined ? {} : { "Content-Type": "application/json" }
  }), env);
}

// A normal site request must be delegated to the Static Assets binding.
{
  const response = await call("/");
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "HALDO_STATIC_ASSET");
  assert.deepEqual(calls, ["https://haldo-test.example/"]);
}

// Health must never pretend that an unconfigured backend is healthy.
{
  const response = await call("/api/haldo/jarvis/v1/health");
  const payload = await response.json();
  assert.equal(response.status, 503);
  assert.equal(payload.status, "not_configured");
  assert.equal(payload.service, "haldo-jarvis-provider");
  assert.equal(payload.apiVersion, 1);
  assert.notEqual(payload.status, "ok");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("access-control-allow-origin"), null);
  assert.equal(response.headers.get("set-cookie"), null);
}

// Chat is fail-closed and must not consume or forward user content.
{
  const request = new Request("https://haldo-test.example/api/haldo/jarvis/v1/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Origin": "https://haldo-test.example" },
    body: JSON.stringify({ apiVersion: 1, messages: [{ role: "user", content: "private test" }] })
  });
  const response = await worker.fetch(request, env);
  const payload = await response.json();
  assert.equal(response.status, 503);
  assert.deepEqual(payload, { ok: false, code: "backend_not_configured" });
  assert.equal(request.bodyUsed, false, "Die geschützte Chat-Anfrage darf vor Backend-Freigabe nicht gelesen werden.");
  assert.equal(calls.length, 1, "API-Aufrufe dürfen nicht an Static Assets weitergereicht werden.");

  const wrongOriginRequest = new Request("https://haldo-test.example/api/haldo/jarvis/v1/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Origin": "https://attacker.example" },
    body: JSON.stringify({ apiVersion: 1, messages: [{ role: "user", content: "cross-origin test" }] })
  });
  const wrongOrigin = await worker.fetch(wrongOriginRequest, env);
  assert.equal(wrongOrigin.status, 403);
  assert.deepEqual(await wrongOrigin.json(), { ok: false, code: "origin_rejected" });
  assert.equal(wrongOriginRequest.bodyUsed, false, "Cross-origin request bodies must be rejected unread.");

  const noOriginRequest = new Request("https://haldo-test.example/api/haldo/jarvis/v1/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiVersion: 1, messages: [{ role: "user", content: "missing origin test" }] })
  });
  const noOrigin = await worker.fetch(noOriginRequest, env);
  assert.equal(noOrigin.status, 403);
  assert.deepEqual(await noOrigin.json(), { ok: false, code: "origin_rejected" });
  assert.equal(noOriginRequest.bodyUsed, false, "Origin-less request bodies must be rejected unread.");
}

// Methods, unknown API routes, and absent asset bindings fail explicitly.
{
  const healthMethod = await call("/api/haldo/jarvis/v1/health", "POST", "{}");
  assert.equal(healthMethod.status, 405);
  assert.equal(healthMethod.headers.get("allow"), "GET");

  const chatMethod = await call("/api/haldo/jarvis/v1/chat", "GET");
  assert.equal(chatMethod.status, 405);
  assert.equal(chatMethod.headers.get("allow"), "POST");

  const unknown = await call("/api/not-a-route");
  assert.equal(unknown.status, 404);

  const noAssets = await worker.fetch(new Request("https://haldo-test.example/"), {});
  assert.equal(noAssets.status, 503);
}

// Wrangler settings and asset exclusions are checked without network access.
{
  const configText = await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const config = JSON.parse(configText);
  assert.equal(config.name, "haldo-ai-os");
  assert.equal(config.main, "worker/index.js");
  assert.equal(config.assets.directory, ".");
  assert.equal(config.assets.binding, "ASSETS");
  assert.deepEqual(config.assets.run_worker_first, ["/api/*"]);

  const ignore = await readFile(new URL("../.assetsignore", import.meta.url), "utf8");
  assert.match(ignore, /(^|\n)docs\//);
  assert.match(ignore, /(^|\n)worker\//);
  assert.match(ignore, /(^|\n)HalDo-main\//);
  assert.doesNotMatch(ignore, /(^|\n)scripts\/($|\n)/);
  assert.match(ignore, /scripts\/test-\*\.mjs/);
  assert.match(ignore, /scripts\/profile-\*\.mjs/);

  // Keep the 3D anatomy files and runtime Web Workers available as public assets.
  const requiredRuntimeAssets = [
    "logo.png",
    "models/adult_male/skull.glb",
    "models/adult_male/adult_female/skull.glb",
    "scripts/music-studio-portability-worker.js",
    "scripts/zip-js-opfs-worker.mjs",
    "music-studio-pro.js",
    "video-studio-pro.js"
  ];
  for (const assetPath of requiredRuntimeAssets) {
    await access(new URL("../" + assetPath, import.meta.url), constants.R_OK);
  }

  // Production deployment is manual-only, main-only, and explicitly confirmed.
  const deployWorkflow = await readFile(new URL("../.github/workflows/deploy-cloudflare-workers.yml", import.meta.url), "utf8");
  assert.match(deployWorkflow, /^on:\s*\n\s+workflow_dispatch:/m);
  assert.match(deployWorkflow, /github\.ref == 'refs\/heads\/main'/);
  assert.match(deployWorkflow, /inputs\.confirm_production_deploy == 'yes'/);
  assert.match(deployWorkflow, /CLOUDFLARE_API_TOKEN/);
  assert.match(deployWorkflow, /CLOUDFLARE_ACCOUNT_ID/);
  assert.doesNotMatch(deployWorkflow, /^\s{2}(push|pull_request):/m);

  // The main page's local script references must exist in the checkout.
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const scriptPaths = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
    .map(match => match[1])
    .filter(path => !/^https?:\/\//i.test(path));
  for (const scriptPath of scriptPaths) {
    await access(new URL("../" + scriptPath.replace(/^\.\//, ""), import.meta.url), constants.R_OK);
  }
}

console.log("PASS Cloudflare Worker routes fail closed until backend configuration exists.");
console.log("PASS Static site requests are delegated to the Assets binding.");
console.log("PASS API requests cannot fall through to static assets or expose chat content.");
console.log("PASS Chat rejects missing or cross-origin Origin headers before reading request bodies.");
console.log("PASS Wrangler asset routing and required HalDo runtime assets are present.");
console.log("HalDo Cloudflare Worker: 4/4 test groups passed.");

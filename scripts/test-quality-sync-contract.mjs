import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const contract = JSON.parse(readFileSync(resolve(here, "../docs/haldo-quality-sync.openapi.json"), "utf8"));

assert.equal(contract.openapi, "3.1.0");
assert.equal(contract.info.version, "1.0.0");
assert.equal(contract["x-haldo-contract-status"], "proposed-not-deployed");
assert.ok(contract.servers[0].url.endsWith("example.invalid"), "The server URL must remain an explicit placeholder");
assert.deepEqual(contract.security, [{ BearerAuth: [] }]);
assert.equal(contract.components.securitySchemes.BearerAuth.scheme, "bearer");
assert.equal(contract.components.securitySchemes.BearerAuth.bearerFormat, "JWT");

const paths = contract.paths;
for (const path of [
  "/v1/me",
  "/v1/projects/{projectId}/quality",
  "/v1/apps/{appId}/evidence",
  "/v1/apps/{appId}/evidence/{evidenceId}/revisions",
  "/v1/sync/batch",
  "/v1/sync/operations/{operationId}"
]) assert.ok(paths[path], `Missing endpoint: ${path}`);

assert.ok(paths["/v1/sync/batch"].post.parameters.some(p => p.$ref === "#/components/parameters/IdempotencyKey"));
assert.ok(paths["/v1/sync/batch"].post.responses["409"], "Conflicts must be explicit");
assert.ok(paths["/v1/apps/{appId}/evidence"].post.responses["413"], "Payload size limits must be explicit");
assert.ok(paths["/v1/apps/{appId}/evidence"].post.responses["422"], "Domain validation must be explicit");

const schemas = contract.components.schemas;
assert.deepEqual(schemas.Result.enum, ["passed", "failed", "blocked"]);
assert.ok(schemas.EvidenceCreate.required.includes("criterionId"));
assert.equal(schemas.EvidenceCreate.additionalProperties, false);
assert.equal(schemas.SyncBatch.properties.items.maxItems, 100);
assert.equal(schemas.EvidenceCreate.properties.notes.maxLength, 2000);
assert.match(schemas.EvidenceCreate.properties.notes.description, /patient.*health.*diagnosis.*medication.*laboratory/i);
assert.ok(schemas.EvidenceRevisionCreate.required.includes("expectedRevision"));
assert.ok(schemas.SyncReceipt.properties.status.enum.includes("conflict"));
assert.ok(schemas.SyncReceipt.properties.status.enum.includes("duplicate"));

const rules = contract["x-haldo-authorization-rules"];
assert.equal(rules.default, "deny");
assert.match(rules.projectIsolation, /server-side/i);
assert.match(rules.immutableEvidence, /append revisions/i);
assert.match(rules.atomicBatch, /not partially mutate/i);
assert.match(rules.privacy, /patient records/i);

const serialized = JSON.stringify(contract).toLowerCase();
for (const forbidden of ["service_role_key", "github_pat_", "ghp_", "client_secret"]) {
  assert.ok(!serialized.includes(forbidden), `Contract must not embed secrets: ${forbidden}`);
}

console.log("HalDo Quality Sync API contract: structural, authorization and privacy assertions passed.");

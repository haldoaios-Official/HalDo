import assert from "node:assert/strict";
import Argon2id from "../vendor/argon2id-wasm-v2.2.0.mjs";
import {
  createPasswordHasher,
  isManagedPasswordHash,
  PASSWORD_HASHING_POLICY
} from "../worker/password-hashing-core.mjs";

const initializationCalls = [];
const service = createPasswordHasher(Argon2id, async () => initializationCalls.push("ready"));
const { hashPassword, verifyPassword } = service;

const knownVector = await Argon2id.hash("password", "somesalt", 1, 65536, 2, 32);
assert.equal(knownVector, "09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7");
assert.deepEqual(PASSWORD_HASHING_POLICY, {
  algorithm:"argon2id", version:19, memoryKiB:19456, timeCost:2,
  parallelism:1, hashLength:32, saltEntropyBits:128, maxPasswordBytes:1024
});

const password = "HalDo Testpasswort – nicht für ein echtes Konto 🔐";
const start = performance.now();
const first = await hashPassword(password);
const hashElapsedMs = performance.now() - start;
assert.match(first, /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]{30}\$[A-Za-z0-9+/]{43}$/);
assert.equal(isManagedPasswordHash(first), true);
assert.equal(await verifyPassword(password, first), true);
assert.equal(await verifyPassword(password + "!", first), false);

const second = await hashPassword(password);
assert.notEqual(first, second, "Every hash must use a distinct salt.");
assert.equal(await verifyPassword(password, second), true);
assert.equal(await verifyPassword(password, first.replace("m=19456","m=999999999")), false);
assert.equal(await verifyPassword(password, first.replace("t=2","t=999999999")), false);
assert.equal(await verifyPassword(password, first.replace("p=1","p=999999999")), false);
assert.equal(await verifyPassword(password, first.replace("v=19","v=16")), false);
assert.equal(await verifyPassword(password, first.replace("argon2id","argon2i")), false);
assert.equal(await verifyPassword(password, "$argon2id$v=19$m=19456,t=2,p=1$bad$bad"), false);
assert.equal(await verifyPassword("", first), false);
assert.equal(await verifyPassword("x".repeat(1025), first), false);
await assert.rejects(() => hashPassword(""), /password_input_invalid/);
await assert.rejects(() => hashPassword("x".repeat(1025)), /password_input_too_large/);
assert.equal(initializationCalls.length, 1, "Runtime initialization must be shared across calls.");

console.log("PASS upstream Argon2id known-answer vector.");
console.log("PASS PHC output uses m=19456,t=2,p=1, fresh 128-bit salt and 32-byte tag.");
console.log("PASS valid/invalid passwords and malformed or attacker-controlled PHC costs.");
console.log("PASS runtime initialization is performed once.");
console.log("ARGON2_NODE_HASH_ELAPSED_MS=" + hashElapsedMs.toFixed(2));

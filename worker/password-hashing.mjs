/*
 * HalDo Account Identity — Cloudflare Workerd Argon2id adapter.
 * Import .wasm as a CompiledWasm module; never compile base64 Wasm bytes at runtime.
 */
import Argon2id, { initWasm } from "../vendor/argon2id-wasm-v2.2.0.mjs";
import compiledArgon2Wasm from "../vendor/argon2id-wasm-v2.2.0.wasm";
import { createPasswordHasher, PASSWORD_HASHING_POLICY, isManagedPasswordHash } from "./password-hashing-core.mjs";

const service = createPasswordHasher(Argon2id, () => initWasm(compiledArgon2Wasm));

export { PASSWORD_HASHING_POLICY, isManagedPasswordHash };
export const hashPassword = service.hashPassword;
export const verifyPassword = service.verifyPassword;

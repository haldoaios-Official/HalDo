# Vendored Argon2id-WASM dependency

HalDo vendors the generated single-file module from `@rabbit-company/argon2id` 2.2.0.

- Upstream project: https://github.com/Rabbit-Company/Argon2id-WASM
- Upstream release: `v2.2.0`
- Exact upstream commit: `ae40a342f96a1590a1b580e9f4d6969769770000`
- Generated source artifact: `module/argon2id.js`
- Upstream JavaScript blob SHA: `ee8e3ac41d9c83c126d1fa1b083f75119ac41250`
- Upstream Wasm blob SHA: `2fbaa94b598a60e83d2d70e50ea8c5d35d109233`
- Wasm size: 40,822 bytes
- License: MIT; dependency license texts included in `THIRD_PARTY_LICENSES.txt`.

The vendored JavaScript is pinned to the generated upstream output with one minimal export addition: `__wbg_init` is exposed as `initWasm`. The Wasm bytes are also stored as the original binary file `argon2id-wasm-v2.2.0.wasm` so Cloudflare can import it as a precompiled `CompiledWasm` module.

Cloudflare Workers disallow compiling Wasm bytes at runtime. The Workerd adapter must call `initWasm(compiledArgon2Wasm)` before any hash or verify operation. Do not remove the static compiled-Wasm import or fall back to the base64 `WebAssembly.instantiate` path in Cloudflare.

HalDo-specific password policy, random salt generation, PHC cost bounds and verification input limits live in `worker/password-hashing-core.mjs`; the production Worker adapter is `worker/password-hashing.mjs`.

The upstream Rust source identifies RustCrypto `argon2` 0.6.0 with the `zeroize` feature, plus `zeroize` and `wasm-bindgen`. Corresponding Apache-2.0 and MIT license texts are included alongside the original upstream MIT license.

Do not update this file by floating tag or unreviewed package upgrade. Any upgrade requires a new pinned commit, license/dependency review, known-answer tests, malformed-PHC tests and a fresh Cloudflare `workerd` smoke run.

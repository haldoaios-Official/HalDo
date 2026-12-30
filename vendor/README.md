# Vendored Argon2id-WASM dependency

HalDo vendors the generated single-file module from `@rabbit-company/argon2id` 2.2.0.

- Upstream project: https://github.com/Rabbit-Company/Argon2id-WASM
- Upstream release: `v2.2.0`
- Exact upstream commit: `ae40a342f96a1590a1b580e9f4d6969769770000`
- Source artifact: `module/argon2id.js`
- Upstream blob SHA: `ee8e3ac41d9c83c126d1fa1b083f75119ac41250`
- Package license: MIT (included in `THIRD_PARTY_LICENSES.txt`)
- The upstream module embeds its WebAssembly bytes as base64; HalDo does not fetch code or WASM from a third-party host at runtime.

The generated module is kept unmodified. HalDo-specific password policy, salt generation, PHC cost bounds and verification input limits live in `worker/password-hashing.mjs`.

The upstream Rust source identifies RustCrypto `argon2` 0.6.0 with the `zeroize` feature, plus the `zeroize` and `wasm-bindgen` crates. The corresponding Apache-2.0 and MIT license texts are included alongside the original upstream MIT license.

Do not update this file by floating tag or unreviewed package upgrade. Any upgrade requires a new pinned commit, license/dependency review, known-answer tests, malformed-PHC tests and a fresh Cloudflare `workerd` smoke run.

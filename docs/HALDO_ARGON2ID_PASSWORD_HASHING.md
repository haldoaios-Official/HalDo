# HalDo Argon2id password hashing

## Status

Prototype foundation only. This module is not yet connected to registration, login, reset, session issuance or production D1. No user passwords are processed by a deployed HalDo endpoint.

## Pinned implementation

- `@rabbit-company/argon2id` 2.2.0
- Upstream repository: https://github.com/Rabbit-Company/Argon2id-WASM
- Exact source commit: `ae40a342f96a1590a1b580e9f4d6969769770000`
- Generated JavaScript module and exact original Wasm binary are vendored; no runtime network download or npm dependency.
- MIT and RustCrypto dependency license texts are included under `vendor/THIRD_PARTY_LICENSES.txt`.

The generated upstream JavaScript receives one minimal named export, `initWasm`, so the HalDo adapter can initialize it with the statically imported compiled Wasm module. Cloudflare Workers disallow runtime Wasm code generation from byte arrays; therefore production Worker code must use the `CompiledWasm` module rule and pass the imported `WebAssembly.Module` into `initWasm`. No fallback to dynamic base64 Wasm compilation is permitted in the Worker adapter.

The upstream Rust source uses RustCrypto Argon2 0.6.0 with the `zeroize` feature. The upstream implementation wipes message, salt and Argon2 working memory in its WebAssembly code and compares digests through its verification helper. These are upstream implementation claims, not a substitute for an independent security audit.

## HalDo profile

```text
Algorithm: Argon2id
Version:   19 (0x13)
Memory:    19,456 KiB (19 MiB)
Passes:    2
Lanes:     1
Salt:      16 random bytes (128 bits of entropy), encoded for PHC
Tag:       32 bytes
Input cap: 1,024 UTF-8 bytes
```

This meets the OWASP baseline profile. HalDo generates a fresh salt for every password. The complete PHC string is intended to be stored in `user_credentials.password_hash`; plaintext passwords must never be stored or logged.

Verification accepts only the exact current PHC tuple `m=19456,t=2,p=1`, version 19, a correctly sized salt field and a 32-byte tag. Any other version, parameter tuple or malformed encoding is rejected before the Argon2 routine is called. No current accounts have legacy hashes, so future cost changes must add explicit, reviewed legacy verification rules instead of accepting arbitrary stored costs.

## Tests

- `scripts/test-password-hashing.mjs`: upstream known-answer vector, PHC format, independent salts, positive/negative verification and untrusted parameter rejection.
- `scripts/test-argon2-workerd.mjs`: starts a local Wrangler `workerd` Worker and executes a real hash plus positive/negative verification using statically compiled Wasm.
- The local smoke test reports `performance.now()` elapsed wall time only. Cloudflare explicitly states that Wrangler local development does not enforce configured CPU limits and that local timers advance regardless of I/O. Therefore a local 46 ms result is not a CPU-time result and cannot establish whether the operation fits a 10 ms Free-plan request. See https://developers.cloudflare.com/workers/wrangler/configuration/ and https://developers.cloudflare.com/workers/runtime-apis/performance/.

## Production activation gates

1. Confirm the actual Cloudflare plan and CPU allowance. Current Cloudflare documentation states 10 ms CPU per HTTP request on Free and 30 seconds default on Paid (configurable up to 5 minutes). CPU limits are enforced only on Cloudflare's deployed network, not during local development. A production staging run must record real CPU time and wall time in Worker invocation logs or profiling before the profile is approved.
2. Run an isolated staging benchmark and concurrency/load test with the real production account plan. This requires explicit deployment approval and confirmation of any plan cost; the currently published Workers Paid starting price is $5/month.
3. Review the Argon2 WASM module and dependency licenses, reproducibility and update process.
4. Integrate with D1, rate-limit secrets, email verification, password reset, session and CSRF issuance, origin checks, abuse protections, account deletion and audit events.
5. Keep all auth routes fail-closed until the whole identity path passes end-to-end security tests.

No production secrets, database bindings, deployments, paid services or account routes are changed by this foundation.

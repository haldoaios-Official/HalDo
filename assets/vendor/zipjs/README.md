# HalDo vendored ZIP runtime

This directory contains a pinned local copy of the prebuilt browser bundle from
[`gildas-lormeau/zip.js`](https://github.com/gildas-lormeau/zip.js), tag
`v2.25.1`.

## Included bundle

- `zip-fs-native.min.js`: upstream standalone UMD browser bundle, including
  ZIP reader/writer, virtual file-system APIs, embedded worker support, and
  the JavaScript Compression Streams fallback.
- `LICENSE`: upstream BSD 3-Clause license.

The upstream distribution identifies this `-native` bundle as the self-contained
alternative to the external ESM bundle that would otherwise require sibling
`zip-web-worker.js` and `zip-module.wasm` files. It avoids a third-party CDN
request and avoids a separate WASM artifact. The UMD namespace is `window.zip`
in a page and `self.zip` in a classic dedicated worker.

## Pin and provenance

- Package: `@zip.js/zip.js@2.25.1`
- License: BSD-3-Clause
- Upstream tag: `v2.25.1`
- Upstream source file: `dist/zip-fs-native.min.js`
- Upstream Git blob SHA: `a07474037f36dda19c7361442c3dd8ac890e4924`
- Upstream license file blob SHA: `c4fd485e3d1084008e5dbdd540a05384525c9858`
- npm tarball SHA-1 (from `npm pack --dry-run --json`): `ce6921626464d509adb37ce5ff9b4c33f0ca8b88`
- npm tarball SRI: `sha512-/ZRBU5LNmnmj/4SGnvSmYe5UMavqeOg4MvfoMhAr0CRQGpRITwOJ8QD+9ppCIEkuzXJVDz0pIc8ZHCXoKCio1Q==`

The npm tarball metadata and its required source files are verified by
`scripts/check-zip-js-package.mjs` in CI. The browser test for this vendored
copy is separate and must pass before any app module imports it.

## Release gate

This bundle is **vendored for a controlled local-browser prototype only**.
It is not yet a production dependency of the Music Studio UI. The OPFS
Dedicated Worker prototype, real ZIP export/import from actual projects,
IndexedDB atomic restore/rollback, browser-abort/QuotaExceeded tests, and
fresh-browser-profile restore must all pass before adding user-facing ZIP
controls. No external CDN fallback is permitted.

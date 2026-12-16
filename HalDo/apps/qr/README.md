# HalDo QR Studio and QR Sticker

## Canonical runtime

- QR Studio: existing Registry/A–Z ID `qr`, launcher API `HalDo.qr.open()`.
- QR Sticker: existing Registry/A–Z ID `qr-sticker`, launcher API `HalDo['qr-sticker'].open()`.
- Shared renderer: local `vendor/qrcode-generator.js` (qrcode-generator 2.0.4, MIT).
- The vendor library is loaded before `haldo-qr-apps.js` by the main `index.html` shell.

## Data handling and limits

QR payloads are assembled and rendered in the browser. The QR module has no network transport API and does not upload content to a QR service. The QR Studio limits payloads to 2,048 UTF-8 bytes. WLAN fields reject control characters and line breaks; URL payloads accept only HTTP and HTTPS and reject embedded credentials. Sticker sheets accept at most 12 labels, each with a title up to 120 characters and a payload within the same 2,048-byte limit. Sticker titles and payload previews are inserted as text, not executable HTML.

A generated Wi-Fi QR code contains the supplied network credentials by design. Users must share and print those codes only for intended recipients. QR output is an image of the supplied payload, not a validation that its destination or content is safe.

The module keeps the existing `qr` and `qr-sticker` IDs. It does not change the global HalDo build version, add a new Registry ID, or create a persistent payload store.

## Verification

The dedicated Playwright regression `scripts/test-qr-apps-browser.mjs` validates the real main-shell launcher, local UTF-8 renderer, URL/Wi-Fi/contact-vCard/email/SMS/geo generation, input limits, local PNG download, sticker printing, safe text rendering, CR/LF-safe vCard properties, no external QR transport, mobile layout and browser errors. All sample payloads are synthetic. The successful Main baseline run is [49860829061](https://github.com/haldoaios-Official/HalDo/actions/runs/49860829061) on commit `c66dd0d65d4a7c553ffda98ef4defe13e424f0c8`: QR Studio 8/8 and QR Sticker 6/6. The follow-up PR [#271](https://github.com/haldoaios-Official/HalDo/pull/271) adds a dedicated vCard CR/LF security scenario. On PR head `ed829c94e702f93c1b0e67dbb1f57e298d677fca`, the full inventory run [49920048501](https://github.com/haldoaios-Official/HalDo/actions/runs/49920048501) passed 75/75 steps, including QR Studio 9/9 and QR Sticker 6/6. Both apps remain separate `partial` records; all nine release gates stay open for each.

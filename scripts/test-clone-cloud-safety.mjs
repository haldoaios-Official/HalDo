import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const html = readFileSync(new URL("../haldo-clone.html", import.meta.url), "utf8");

assert.match(html, /Lokal · Sync aus/, "The UI must report that the page is in local-only mode.");
assert.match(html, /function cloudInit\(\)[\s\S]*?setChip\("Lokal · Sync aus"/, "Startup must explicitly keep cloud sync disabled.");
assert.match(html, /localStorage\.removeItem\("haldo_v61_bin"\)/, "A stale pointer to the old remote bin must be discarded.");
assert.doesNotMatch(html, /\bCLOUD_KEY\b|\bCLOUD_BIN\b|X-Master-Key|api\.jsonbin\.io|cloudPush|cloudPull|cloudSchedule|localStorage\.getItem\("haldo_v61_bin"\)/i,
  "The legacy cloud credential, endpoint, and sync path must not return.");
assert.doesNotMatch(html, /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/,
  "No bcrypt-style credential value may remain embedded in the public page.");
assert.match(html, /localStorage\.setItem\("haldo_v61"/, "Existing local chat/settings persistence must remain.");
assert.match(html, /indexedDB\.open\("haldo_v61_db"/, "Existing local avatar-photo persistence must remain.");

// Provider calls are intentionally absent in the legacy page. A future adapter
// must use the shared authenticated same-origin contract, never browser API keys.
assert.doesNotMatch(html, /api\.groq\.com|api\.elevenlabs\.io|haldo-voice\.haldoaios\.workers\.dev|Authorization\s*:\s*["']Bearer|FIXED_VOICE_ID|FIXED_WORKER|testWorker|testEL|groqInput|elInput|workerInput/i,
  "Direct LLM/TTS endpoints, fixed voice IDs, provider key fields and legacy Worker calls must remain absent.");
assert.match(html, /KI-Chat ist in dieser Legacy-Seite nicht verbunden/, "The local chat must not pretend to generate AI answers.");
assert.match(html, /Browserstimme testen/, "Browser/device TTS must remain available as a clearly labelled local fallback.");
assert.match(html, /nicht mit einem persönlichen Voice-Clone verbunden/, "The UI must not imply that the browser voice is a verified personal clone.");
assert.match(html, /derzeit unverschlüsselt/, "The UI must disclose that local chat/settings are not encrypted.");
assert.match(html, /SpeechRecognition|webkitSpeechRecognition/, "The existing user-triggered browser dictation path must remain visible in code.");

assert.ok(html.includes("delete persisted.groqKey;") && html.includes("delete persisted.elKey;"),
  "The local settings serializer must continue removing legacy provider keys.");
assert.match(html, /k !== "groqKey" && k !== "elKey"/,
  "Legacy provider keys must be ignored when loading local settings.");

assert.match(html, /name\.textContent = nameText/, "Imported voice-profile names must be inserted as text, not HTML.");
assert.match(html, /name\.textContent = String\(q\)/, "Imported quick replies must be inserted as text, not HTML.");
assert.doesNotMatch(html, /d\.innerHTML\s*=\s*'<div class="name">\s*'\s*\+\s*(?:v\.name|q)/,
  "Stored local profile/quick-reply text must never be concatenated into HTML.");

assert.match(html, /function imageSize\(\)[\s\S]*?width: img\.naturalWidth \|\| img\.width[\s\S]*?height: img\.naturalHeight \|\| img\.height/,
  "Avatar layout and drawing must use intrinsic image dimensions to preserve source proportions.");
assert.match(html, /var r = size\.width \/ size\.height/,
  "Avatar canvas dimensions must be derived from the image's intrinsic aspect ratio.");
assert.match(html, /var imageWidth = sourceSize\.width, imageHeight = sourceSize\.height/,
  "Mouth animation must crop using the same intrinsic source dimensions.");
assert.match(html, /mouthTgt = isSpeaking \? Math\.max\(0, Math\.min\(1, audioLvl\)\) : 0/,
  "The animated mouth must not fake speaking movement when no real audio signal is available.");

const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter((match) => !/\bsrc\s*=/i.test(match[1]));
assert.ok(inlineScripts.length > 0, "The page must retain its application script.");
for (const [index, match] of inlineScripts.entries()) {
  new Script(match[2], { filename: `haldo-clone-inline-${index + 1}.js` });
}

console.log("PASS: Legacy provider calls removed; local-only behavior disclosed; photo/chat storage and safe text rendering retained; inline scripts parse.");

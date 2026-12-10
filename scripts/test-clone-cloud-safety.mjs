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


assert.match(html, /function imageSize\(\)[\s\S]*?width: img\.naturalWidth \|\| img\.width[\s\S]*?height: img\.naturalHeight \|\| img\.height/,
  "Avatar layout and drawing must use intrinsic image dimensions to preserve source proportions.");
assert.match(html, /var r = size\.width \/ size\.height/,
  "Avatar canvas dimensions must be derived from the image's intrinsic aspect ratio.");
assert.match(html, /var imageWidth = sourceSize\.width, imageHeight = sourceSize\.height/,
  "Mouth animation must crop using the same intrinsic source dimensions.");

assert.ok(html.includes("delete persisted.groqKey;") && html.includes("delete persisted.elKey;"),
  "The local settings serializer must omit both provider keys.");
assert.match(html, /k !== "groqKey" && k !== "elKey"/,
  "Legacy provider keys must be ignored when loading local settings.");
assert.match(html, /API-Schlüssel bleiben nur während dieser Sitzung im Arbeitsspeicher/,
  "The UI must explain the session-only key lifetime.");

const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter((match) => !/\bsrc\s*=/i.test(match[1]));
assert.ok(inlineScripts.length > 0, "The page must retain its application script.");
for (const [index, match] of inlineScripts.entries()) {
  new Script(match[2], { filename: `haldo-clone-inline-${index + 1}.js` });
}

console.log("PASS: Clone legacy cloud sync disabled; local persistence retained; inline scripts parse.");

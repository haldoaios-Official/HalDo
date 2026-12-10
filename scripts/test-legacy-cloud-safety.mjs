import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const avatarPages = ["ai.html","holo.html","human.html","robot.html","cyborg.html","avatar-test.html"];
const pages = [...avatarPages,"bild-studio.html"];

for (const path of pages) {
  const html = readFileSync(new URL("../" + path, import.meta.url), "utf8");
  assert.match(html, /Lokal · Sync aus/,
    path + ": the UI must clearly report local-only mode.");
  assert.doesNotMatch(html, /\bCLOUD_KEY\b|\bCLOUD_BIN(?:_NAME|_ID)?\b|X-Master-Key|api\.jsonbin\.io|cloudHeaders\s*\(/i,
    path + ": no public cloud credentials, endpoints, or headers may remain.");
  assert.doesNotMatch(html, /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/,
    path + ": no bcrypt-style credential value may remain embedded.");
  assert.match(html, /localStorage\.removeItem\(["'](?:haldo_v9_bin|haldo_bin_id)["']\)/,
    path + ": a stale legacy remote-bin pointer must be discarded.");
  if (path === "avatar-test.html") {
    assert.doesNotMatch(html, /Foto-Avatar V8\\.5 Cloud|HalDo Cloud V8\\.5|JSONBin-Fix|Jetzt mit Cloud synchronisieren|Cloud: bereit|Cloud-Status:/i,
      "avatar-test: obsolete cloud/sync wording must not advertise a disabled feature.");
    assert.match(html, /id="cloudSyncBtn"[^>]*disabled[^>]*>Cloud-Sync deaktiviert<\\/button>/,
      "avatar-test: the retained legacy sync control must be visibly disabled.");
  }
  assert.doesNotMatch(html, /fetch\s*\(\s*["'`]https:\/\/api\.jsonbin\.io/i,
    path + ": no JSONBin network request may remain.");
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\bsrc\s*=/i.test(match[1]));
  assert.ok(inlineScripts.length, path + ": application inline script must remain.");
  for (const [index, match] of inlineScripts.entries()) {
    new Script(match[2], {filename:path + "-inline-" + (index + 1) + ".js"});
  }
}

for (const path of avatarPages) {
  const html = readFileSync(new URL("../" + path, import.meta.url), "utf8");
  assert.ok(html.includes('delete persisted.groqKey;'),
    path + ": provider keys must be excluded from saved local settings.");
  if (path === "avatar-test.html") {
    assert.match(html, /k !== "groqKey"/,
      "avatar-test: legacy provider keys must be ignored when loading saved state.");
    assert.match(html, /localStorage\.setItem\("haldo_photo_v6", JSON\.stringify\(persisted\)\)/,
      "avatar-test: local photo/chat preferences must continue to be saved.");
  } else {
    assert.match(html, /k !== "groqKey"/,
      path + ": legacy provider keys must be ignored when loading saved state.");
    assert.match(html, /localStorage\.setItem\("haldo_v9_state", JSON\.stringify\(persisted\)\)/,
      path + ": local avatar/chat preferences must continue to be saved.");
  }
}

const gallery = readFileSync(new URL("../bild-studio.html", import.meta.url), "utf8");
assert.match(gallery, /DB_NAME\s*=\s*"haldo_gallery"/,
  "Bild Studio must keep the original haldo_gallery database name.");
assert.match(gallery, /DB_STORE\s*=\s*"images"/,
  "Bild Studio must keep the original images object store.");
assert.match(gallery, /indexedDB\.open\(DB_NAME\s*,\s*1\)/,
  "Bild Studio must continue opening its named local IndexedDB database.");
assert.match(gallery, /function cloudInit\(\) \{ setCloudChip\(\); return false; \}/,
  "Bild Studio startup must report local-only mode rather than a false cloud connection.");

console.log("PASS: seven legacy pages contain no exposed JSONBin credential or request.");
console.log("PASS: provider keys are removed from saved local settings; local chat/avatar data paths remain.");
console.log("PASS: Bild Studio retains its local IndexedDB gallery; all inline scripts parse.");

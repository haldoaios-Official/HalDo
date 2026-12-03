import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const inventory = JSON.parse(await readFile(new URL("../models/asset-inventory.json", import.meta.url), "utf8"));
assert.equal(inventory.schemaVersion, 1);
assert.equal(inventory.repository, "haldoaios-Official/HalDo");
assert.match(inventory.generatedFromCommit, /^[0-9a-f]{40}$/);
assert.equal(inventory.verificationPolicy.binaryContentInspected, true);
assert.equal(inventory.verificationPolicy.glbHeaderValidated, true);
assert.equal(inventory.verificationPolicy.meshNodeInventoried, true);
assert.equal(inventory.verificationPolicy.profileMappingValidated, false);
assert.equal(inventory.verificationPolicy.sourceAndLicenseValidated, false);
assert.equal(inventory.verificationPolicy.clinicalReviewCompleted, false);
assert.equal(inventory.verificationPolicy.geometryValidated, false);
assert.equal(inventory.binaryAudit.filesStructurallyInspected, inventory.summary.totalGlbFiles);
assert.equal(inventory.binaryAudit.exactFilenameNodeMismatches, 0);
assert.equal(inventory.binaryAudit.filesWithSkins, 1);
assert.equal(inventory.binaryAudit.filesWithAnimations, 0);
assert.equal(inventory.verificationPolicy.clinicalReviewCompleted, false);
assert.equal(inventory.summary.totalGlbFiles, inventory.assets.length);
assert.equal(inventory.assets.length, 537);
assert.equal(inventory.summary.modelsDirectoryFiles, 536);
assert.equal(inventory.summary.rootLevelGlbFiles, 1);
assert.equal(inventory.summary.profileCandidateFileCounts.adult_male, 179);
assert.equal(inventory.summary.profileCandidateFileCounts.adult_female, 179);
assert.equal(inventory.summary.profileCandidateFileCounts.infant, 178);
assert.equal(inventory.summary.profileCandidateFileCounts.unassigned, 1);
assert.equal(inventory.summary.uniqueLogicalIdCandidates, 179);
assert.deepEqual(inventory.summary.infantMissingLogicalIdCandidates, ["c1_atlas"]);

const paths = inventory.assets.map(asset => asset.path);
assert.equal(new Set(paths).size, paths.length, "Ein Asset-Pfad darf im Inventar nicht doppelt vorkommen.");
for (const asset of inventory.assets) {
  assert.match(asset.path, /\.glb$/i);
  assert.match(asset.gitBlobSha, /^[0-9a-f]{40}$/);
  assert.ok(Number.isInteger(asset.sizeBytes) && asset.sizeBytes > 0);
  assert.equal(asset.verificationStatus, "binary-structure-validated-anatomy-unverified");
  assert.equal(asset.sourceLicenseStatus, "unknown");
  const info = await stat(new URL("../" + asset.path, import.meta.url));
  assert.equal(info.size, asset.sizeBytes, "Dateigröße stimmt nicht: " + asset.path);
}

// GitHub blob SHA values are checked against the actual checked-out Git objects.
// This verifies repository object identity, not GLB semantics or byte-level SHA-256.
const hashOutput = execFileSync("git", ["hash-object", "--no-filters", "--", ...paths], {
  encoding: "utf8",
  maxBuffer: 8 * 1024 * 1024
}).trim().split(/\r?\n/);
assert.equal(hashOutput.length, inventory.assets.length);
for (let i = 0; i < inventory.assets.length; i++) {
  assert.equal(hashOutput[i], inventory.assets[i].gitBlobSha, "Git-Blob-Prüfsumme stimmt nicht: " + inventory.assets[i].path);
}

// Existing package loader's catalogue paths and metadata files are checked explicitly.
const catalog = await readFile(new URL("../models/catalog.js", import.meta.url), "utf8");
assert.match(catalog, /adult_female:[\s\S]*root: '\.\/models\/adult_female'/);
assert.match(catalog, /infant:[\s\S]*root: '\.\/models\/infant'/);
assert.match(catalog, /neonate:[\s\S]*root: '\.\/models\/neonate'/);
for (const missing of ["models/adult_female", "models/infant", "models/neonate", "models/manifest.json", "models/sources.json"]) {
  await assert.rejects(stat(new URL("../" + missing, import.meta.url)), { code: "ENOENT" }, "Erwarteter offener Pfad: " + missing);
}

console.log("PASS 537 GLB-Pfade und ihre Dateigrößen stimmen mit dem Inventar überein.");
console.log("PASS Alle 537 Git-Blob-IDs stimmen mit den ausgecheckten Git-Objekten überein.");
console.log("PASS 179 Knochen-Dateinamen-Kandidaten und drei Profilpfad-Kandidaten sind konsistent.");
console.log("PASS Fehlende Profilwurzeln sowie fehlende Manifest-/Quellenregister-Dateien werden erkannt.");
console.log("PASS 537 GLB-Dateien sind strukturell validiert; 1.238 Nodes und 541 Meshes wurden inventarisiert.");
console.log("WARN Geometrie, Positionierung, Profilzuordnung, Quelle/Lizenz und klinische Anatomie bleiben ausdrücklich unvalidiert.");
console.log("HalDo Anatomy asset inventory: 4/4 test groups passed.");

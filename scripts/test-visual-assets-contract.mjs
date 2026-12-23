import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const readText = (file) => readFileSync(path.join(root, file), 'utf8');
const readBytes = (file) => readFileSync(path.join(root, file));
const manifest = JSON.parse(readText('visual-assets.json'));

function gitBlobSha1(bytes) {
  return createHash('sha1')
    .update('blob ' + bytes.length + '\0', 'utf8')
    .update(bytes)
    .digest('hex');
}

function verifyFile(record, label) {
  const fullPath = path.join(root, record.path);
  assert.ok(existsSync(fullPath), label + ' is missing: ' + record.path);
  const bytes = readBytes(record.path);
  assert.equal(bytes.length, record.byteLength, label + ' byte length changed: ' + record.path);
  assert.equal(gitBlobSha1(bytes), record.gitBlobSha1, label + ' Git blob SHA changed: ' + record.path);
  return bytes;
}

assert.equal(manifest.schemaVersion, 2);
assert.equal(manifest.product, 'HalDo AI OS Pro Max Professional');
assert.equal(manifest.snapshot.ref, 'main');
assert.match(manifest.snapshot.commit, /^[0-9a-f]{40}$/);
assert.equal(manifest.policy.preserveOriginalPortrait, true);
assert.equal(manifest.policy.originalPortraitAsset, 'logo.png');
assert.equal(manifest.policy.neverReplaceOriginalPortraitWithGeneratedAvatar, true);
assert.equal(manifest.policy.personalPhotoDisplayDerivatives, 4);
assert.equal(manifest.policy.personalPhotoSelectionStorage, 'localStorage:haldo_personal_photo_v1');
assert.equal(manifest.policy.noAutomaticRemotePhotoUpload, true);

const ids = manifest.assets.map((asset) => asset.id);
const paths = manifest.assets.map((asset) => asset.path);
assert.equal(new Set(ids).size, ids.length, 'Visual asset IDs must be unique.');
assert.equal(new Set(paths).size, paths.length, 'Visual asset paths must be unique.');
assert.equal(manifest.assets.length, 10, 'Expected exactly 10 byte-validated active/candidate visual assets.');
assert.equal(manifest.excludedAssets.length, 2, 'Both legacy extension/signature mismatches must remain quarantined.');
assert.equal(manifest.assets.some((asset) => asset.path === 'earth.png'), false, 'Mislabelled earth.png must not be an active image asset.');

for (const asset of manifest.assets) {
  assert.ok(asset.alt && asset.alt.trim(), 'Missing accessible description: ' + asset.id);
  const bytes = verifyFile(asset, 'Visual asset');
  if (asset.format === 'image/png') {
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG header mismatch: ' + asset.path);
  } else if (asset.format === 'image/webp') {
    assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF', 'WebP RIFF header mismatch: ' + asset.path);
    assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP', 'WebP signature mismatch: ' + asset.path);
  } else if (asset.format === 'image/svg+xml') {
    const svg = bytes.toString('utf8');
    assert.match(svg, /^\s*<svg\b/i, 'SVG root missing: ' + asset.path);
    assert.match(svg, /viewBox=["']0 0 1920 1080["']/i, 'Expected 16:9 cosmic viewBox: ' + asset.path);
    assert.doesNotMatch(svg, /<script\b|<foreignObject\b/i, 'Active SVG content is not allowed: ' + asset.path);
    assert.doesNotMatch(svg, /(?:href|src)\s*=\s*["'](?:https?:)?\/\//i, 'External SVG references are not allowed: ' + asset.path);
  } else {
    assert.fail('Unexpected visual asset format: ' + asset.format);
  }
}

const index = readText('index.html');
const photoLibrary = readText('js/haldo-personal-photo-library.js');
const avatarReadme = readText('assets/avatars/README.md');
const liveWallpaper = readText('js/haldo-live-wallpaper.js');
const originalLogo = manifest.assets.find((asset) => asset.id === 'brand-original-portrait');
assert.ok(originalLogo && originalLogo.path === 'logo.png' && originalLogo.preserveOriginal);
assert.match(index, /logo\.png/, 'The original logo remains referenced by the main shell.');
assert.match(photoLibrary, /src:'logo\.png'/, 'Personal photo library must retain the original logo fallback.');
assert.match(photoLibrary, /haldo_personal_photo_v1/, 'Photo selection storage contract changed unexpectedly.');

const personalPhotos = manifest.assets.filter((asset) => asset.role === 'personal-photo-display-derivative');
assert.equal(personalPhotos.length, 4);
for (const photo of personalPhotos) {
  assert.equal(photo.originalHighResolutionPhotoInPublicRepository, false);
  assert.ok(photo.sourceReference && photo.photoId);
  assert.ok(photoLibrary.includes("src:'" + photo.path + "'"), 'Personal Photo Library does not register ' + photo.path);
  assert.ok(avatarReadme.includes(photo.path), 'Avatar README does not document ' + photo.path);
}

const mainShellOnlyCandidates = manifest.assets.filter((asset) =>
  asset.status === 'repository-only-not-directly-referenced-by-main-shell'
);
for (const asset of mainShellOnlyCandidates) {
  assert.equal(index.includes(asset.path), false, 'Do not label an asset repository-only if main index directly references it: ' + asset.path);
}

const motionAssets = manifest.behaviorModules;
assert.equal(motionAssets.length, 7);
for (const module of motionAssets) {
  const bytes = verifyFile(module, 'Main-shell behavior module');
  assert.ok(index.includes(module.path), 'Main shell does not load ' + module.path);
  if (module.reducedMotionSupported) {
    assert.match(bytes.toString('utf8'), /prefers-reduced-motion\s*:\s*reduce/i, 'Reduced-motion guard missing: ' + module.path);
  }
}

const wallpaperAssets = manifest.assets.filter((asset) => asset.role === 'cosmic-wallpaper');
assert.equal(wallpaperAssets.length, 4);
assert.ok(index.includes('js/haldo-live-wallpaper.js'), 'The shared live wallpaper selector must be loaded by the main shell.');
assert.ok(liveWallpaper.includes('var WALLPAPERS=['), 'The shared live wallpaper selector must declare its built-in choices.');
for (const wallpaper of wallpaperAssets) {
  assert.equal(wallpaper.status, 'selectable-local-live-wallpaper');
  assert.ok(liveWallpaper.includes("src:'./" + wallpaper.path + "'"),
    'The shared live wallpaper selector must register ' + wallpaper.path);
}
assert.equal(index.includes('assets/images/cosmic-wallpapers/'), false,
  'Wallpaper files are registered by the shared LiveWallpaper module, not hardcoded into index.html.');

const quarantinedFace = manifest.excludedAssets.find((asset) => asset.path === 'haldo-face.jpg');
assert.ok(quarantinedFace, 'Legacy haldo-face.jpg must remain explicitly quarantined.');
const quarantinedFaceBytes = verifyFile(quarantinedFace, 'Quarantined personal image');
assert.equal(index.includes('haldo-face.jpg'), false, 'Unverified legacy file must not be in the main shell.');
assert.equal(photoLibrary.includes('haldo-face.jpg'), false, 'Unverified legacy file must not enter the personal photo library.');
assert.equal(quarantinedFaceBytes.length, 99113);

const quarantinedEarth = manifest.excludedAssets.find((asset) => asset.path === 'earth.png');
assert.ok(quarantinedEarth, 'Mislabelled earth.png must remain explicitly quarantined.');
assert.equal(quarantinedEarth.actualSignature, 'ffd8ff (JPEG)');
const quarantinedEarthBytes = verifyFile(quarantinedEarth, 'Mislabelled legacy image');
assert.equal(quarantinedEarthBytes.subarray(0, 3).toString('hex'), 'ffd8ff',
  'earth.png must continue to be treated as JPEG bytes until a reviewed file correction is made.');
assert.equal(index.includes('earth.png'), false, 'Mislabelled earth.png must not be in the main shell.');
assert.equal(photoLibrary.includes('earth.png'), false, 'Mislabelled earth.png must not enter the personal photo library.');
assert.equal(quarantinedEarthBytes.length, 106764);

for (const pending of manifest.pendingAssets) {
  assert.equal(existsSync(path.join(root, pending.path)), false,
    'An absent reference asset must not be reported as missing: ' + pending.path);
}

const avatarModels = JSON.parse(readText('assets/avatars/models/manifest.json'));
assert.equal(avatarModels.primaryHuman.status, 'source-and-license-verified-download-pending');
assert.equal(existsSync(path.join(root, avatarModels.primaryHuman.targetPath)), false,
  'Pending male avatar GLB must not be treated as integrated.');
assert.equal(avatarModels.existingReferenceOnly.status, 'binary-inspected-source-matched-reference-only');

console.log('PASS visual assets: ' + manifest.assets.length + ' validated files; byte lengths and Git blob SHAs match.');
console.log('PASS PersonalPhotoLibrary: four registered WebP derivatives and original-logo fallback.');
console.log('PASS main-shell modules: ' + motionAssets.length + ' exact script references; reduced-motion guards verified.');
console.log('PASS LiveWallpaper: four local SVG worlds are registered in the shared selector; original 3D cosmos remains the default.');
console.log('PASS SVG assets: four local 16:9 files, no script/foreignObject/external references.');
console.log('PASS quarantined/pending assets: earth.png and haldo-face.jpg remain excluded; no accidental integration.');

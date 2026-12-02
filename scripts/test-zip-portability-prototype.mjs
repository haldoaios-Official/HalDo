import assert from 'node:assert/strict';
import { ZipWriter, openZip } from 'web-jszipp';

const source = Uint8Array.from({ length: 4096 }, (_, i) => (i * 31 + 7) & 0xff);
const writer = new ZipWriter({ outputAs: 'uint8array' });
await writer.add({ path: 'media/Êzîdî-音声.wav', data: source });
await writer.add({ path: 'project/manifest.json', data: JSON.stringify({formatVersion:1,assetId:'audio-001'}) });
const archive = await writer.close();

assert.ok(archive instanceof Uint8Array, 'Writer liefert ein Uint8Array.');
assert.ok(archive.byteLength > 0, 'ZIP-Archiv ist nicht leer.');
assert.deepEqual(Array.from(archive.subarray(0, 4)), [0x50, 0x4b, 0x03, 0x04], 'ZIP beginnt mit einer gültigen lokalen Datei-Signatur.');

const zip = await openZip(archive, {
  pathMode: 'strict-package',
  maxArchiveSize: 1024 * 1024,
  maxEntrySize: 16 * 1024
});
try {
  const audio = zip.get('media/Êzîdî-音声.wav');
  assert.ok(audio, 'Unicode-Medienpfad bleibt erhalten.');
  const restored = await audio.bytes();
  assert.equal(restored.byteLength, source.byteLength, 'Medienlänge bleibt exakt.');
  assert.deepEqual(restored, source, 'Audio-Nutzdaten bleiben bytegenau erhalten.');

  const manifest = zip.get('project/manifest.json');
  assert.ok(manifest, 'Manifest-Eintrag ist vorhanden.');
  assert.deepEqual(JSON.parse(await manifest.text()), {formatVersion:1,assetId:'audio-001'});
} finally {
  await zip.close();
}

await assert.rejects(
  () => openZip(Uint8Array.from([0x00,0x01,0x02,0x03,0x04]), {
    pathMode: 'strict-package',
    maxArchiveSize: 1024,
    maxEntrySize: 512
  }),
  'Beschädigte/nicht-ZIP-Daten müssen abgewiesen werden.'
);

const limited = await openZip(archive, {
  pathMode: 'strict-package',
  maxArchiveSize: 1024 * 1024,
  maxEntrySize: 512
});
try {
  await assert.rejects(
    () => limited.get('media/Êzîdî-音声.wav').bytes(),
    'Eintrag muss beim Dekomprimieren am gesetzten Größenlimit scheitern.'
  );
} finally {
  await limited.close();
}

console.log('JSZipp-Prototyp: 7 assertions passed (ZIP write/read, signature, Unicode, manifest, byte-exact audio, invalid archive, decompression cap).');

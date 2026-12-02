import assert from 'node:assert/strict';
import { ZipWriter, openZip } from 'web-jszipp';

async function buildArchive(entries) {
  const writer = new ZipWriter({ outputAs: 'uint8array', pathMode: 'unsafe' });
  for (const entry of entries) {
    await writer.add({
      path: entry.path,
      data: entry.data ?? 'fixture',
      method: 'store'
    });
  }
  return writer.close();
}

async function rejectsStrictPackage(bytes, label) {
  await assert.rejects(
    () => openZip(bytes, {
      pathMode: 'strict-package',
      maxArchiveSize: 1024 * 1024,
      maxEntrySize: 64 * 1024
    }),
    undefined,
    label
  );
}

// 1. Writer must reject exact normalized duplicates, even in unsafe path mode.
{
  const writer = new ZipWriter({ outputAs: 'uint8array', pathMode: 'unsafe' });
  await writer.add({ path: 'same.txt', data: 'first', method: 'store' });
  await assert.rejects(
    () => writer.add({ path: 'same.txt', data: 'second', method: 'store' }),
    error => error?.name === 'SecurityError',
    'Exact duplicate paths must be rejected by the writer.'
  );
  await writer.close();
}

// 2. strict-package must reject case-only path collisions.
{
  const bytes = await buildArchive([
    { path: 'Readme.txt', data: 'one' },
    { path: 'README.TXT', data: 'two' }
  ]);
  await rejectsStrictPackage(bytes, 'Case-only path collision must be rejected.');
}

// 3. strict-package must reject Unicode NFC/NFD path collisions.
{
  const nfc = 'caf\u00e9.txt';
  const nfd = 'cafe\u0301.txt';
  assert.notEqual(nfc, nfd, 'Fixture must use distinct Unicode code-point sequences.');
  const bytes = await buildArchive([
    { path: nfc, data: 'NFC' },
    { path: nfd, data: 'NFD' }
  ]);
  await rejectsStrictPackage(bytes, 'Unicode NFC/NFD path collision must be rejected.');
}

// 4. strict-package must reject a local-header size that disagrees with the Central Directory.
{
  const bytes = await buildArchive([{ path: 'payload.bin', data: 'size-check-payload' }]);
  const tampered = bytes.slice();
  const view = new DataView(tampered.buffer, tampered.byteOffset, tampered.byteLength);
  assert.equal(view.getUint32(0, true), 0x04034b50, 'Fixture must start with a local ZIP header.');
  const flags = view.getUint16(6, true);
  assert.equal(flags & 0x0008, 0, 'Fixture must not use a data descriptor for local-size cross-check.');
  const declaredLocalSize = view.getUint32(22, true);
  view.setUint32(22, declaredLocalSize + 1, true);
  await rejectsStrictPackage(tampered, 'Local/central uncompressed-size mismatch must be rejected.');
}

// 5. maxArchiveSize must reject the input before package extraction.
{
  const bytes = await buildArchive([{ path: 'payload.bin', data: 'bounded archive fixture' }]);
  assert.ok(bytes.byteLength > 1);
  await assert.rejects(
    () => openZip(bytes, {
      pathMode: 'strict-package',
      maxArchiveSize: bytes.byteLength - 1,
      maxEntrySize: 1024
    }),
    error => error instanceof RangeError,
    'Archive input size limit must be enforced.'
  );
}

console.log('JSZipp security fixture: 5 security groups passed (exact duplicates, case collisions, Unicode NFC/NFD collisions, local/central size mismatch, archive-size cap).');

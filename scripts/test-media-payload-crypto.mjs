import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';

const moduleSource = await readFile(new URL('../worker/media-payload-crypto.js', import.meta.url), 'utf8');
const module = await import('data:text/javascript;base64,' + Buffer.from(moduleSource, 'utf8').toString('base64'));

const {
  encryptMediaRequestPayload,
  decryptMediaRequestPayload,
  decryptMediaRequestPayloadJson,
  parseMediaPayloadKeyring,
  MEDIA_PAYLOAD_CRYPTO_CONTRACT
} = module;

const cryptoImpl = webcrypto;
const context = Object.freeze({
  jobId: 'job-001',
  tenantId: 'tenant-001',
  userId: 'user-001',
  appId: 'music-studio-pro',
  providerId: 'ace-step',
  capabilityId: 'music.generate'
});
const keyV1 = new Uint8Array(32).fill(11);
const keyV2 = new Uint8Array(32).fill(22);
const keyring = new Map([['v1', keyV1], ['v2', keyV2]]);
const input = {
  prompt: 'A warm Kurdish-inspired acoustic song about hope',
  lyrics: '[Verse 1]\nThe morning opens…',
  language: 'ku-kmr',
  durationSeconds: 120,
  bpm: 96
};

function cloneBytes(value) { return new Uint8Array(value); }
function mutate(value, index = 0) {
  const result = cloneBytes(value);
  result[index] ^= 0x80;
  return result;
}

const encryptedV1 = await encryptMediaRequestPayload({
  payload: input,
  context,
  keyVersion: 'v1',
  keyring,
  cryptoImpl
});
assert.equal(encryptedV1.algorithm, 'AES-256-GCM');
assert.equal(encryptedV1.wrappingAlgorithm, 'AES-KW');
assert.equal(encryptedV1.nonce.byteLength, 12);
assert.equal(encryptedV1.wrappedKey.byteLength, 40);
assert.ok(encryptedV1.ciphertext.byteLength > 16);
const restoredV1 = await decryptMediaRequestPayloadJson({
  envelope: encryptedV1,
  context,
  keyring,
  cryptoImpl
});
assert.deepEqual(restoredV1, input);

// Every encryption gets a fresh DEK and nonce, even for an identical request.
const encryptedAgain = await encryptMediaRequestPayload({
  payload: input,
  context,
  keyVersion: 'v1',
  keyring,
  cryptoImpl
});
assert.notDeepEqual(encryptedV1.nonce, encryptedAgain.nonce);
assert.notDeepEqual(encryptedV1.wrappedKey, encryptedAgain.wrappedKey);
assert.notDeepEqual(encryptedV1.ciphertext, encryptedAgain.ciphertext);

// AAD binds the ciphertext to the exact user, tenant, app, provider and job.
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: encryptedV1,
  context: { ...context, userId: 'user-002' },
  keyring,
  cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: encryptedV1,
  context: { ...context, tenantId: 'tenant-002' },
  keyring,
  cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: encryptedV1,
  context: { ...context, providerId: 'other-provider' },
  keyring,
  cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: encryptedV1,
  context: { ...context, jobId: 'job-002' },
  keyring,
  cryptoImpl
}));

// Ciphertext, nonce and wrapped key tampering are authenticated/decryption failures.
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: { ...encryptedV1, ciphertext: mutate(encryptedV1.ciphertext) },
  context, keyring, cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: { ...encryptedV1, nonce: mutate(encryptedV1.nonce) },
  context, keyring, cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: { ...encryptedV1, wrappedKey: mutate(encryptedV1.wrappedKey) },
  context, keyring, cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: { ...encryptedV1, keyVersion: 'v2' },
  context, keyring, cryptoImpl
}));

// Key rotation preserves decrypt access for retained versions while writes can use v2.
const encryptedV2 = await encryptMediaRequestPayload({
  payload: input,
  context,
  keyVersion: 'v2',
  keyring: new Map([['v1', keyV1], ['v2', keyV2]]),
  cryptoImpl
});
assert.deepEqual(await decryptMediaRequestPayloadJson({
  envelope: encryptedV2,
  context,
  keyring: new Map([['v1', keyV1], ['v2', keyV2]]),
  cryptoImpl
}), input);

// Keyring parsing accepts only versioned 256-bit base64url KEKs.
const encoded = Buffer.from(keyV1).toString('base64url');
const parsedKeyring = parseMediaPayloadKeyring(JSON.stringify({ v1: encoded }));
assert.deepEqual(parsedKeyring.get('v1'), keyV1);
assert.throws(() => parseMediaPayloadKeyring('not-json'));
assert.throws(() => parseMediaPayloadKeyring(JSON.stringify({ v1: 'short' })));
assert.throws(() => parseMediaPayloadKeyring(JSON.stringify({ 'bad version': encoded })));
assert.throws(() => parseMediaPayloadKeyring(JSON.stringify([])));

// Envelope and payload bounds are enforced before cryptographic work.
await assert.rejects(() => encryptMediaRequestPayload({
  payload: 'x'.repeat(MEDIA_PAYLOAD_CRYPTO_CONTRACT.maxPayloadBytes + 1),
  context, keyVersion: 'v1', keyring, cryptoImpl
}), RangeError);
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: { ...encryptedV1, wrappedKey: new Uint8Array(39) },
  context, keyring, cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: { ...encryptedV1, nonce: new Uint8Array(11) },
  context, keyring, cryptoImpl
}));
await assert.rejects(() => decryptMediaRequestPayload({
  envelope: { ...encryptedV1, wrappingAlgorithm: 'RSA-OAEP' },
  context, keyring, cryptoImpl
}));

console.log('PASS AES-256-GCM encrypts media prompts and lyrics with an authenticated context.');
console.log('PASS AES-KW wraps a fresh 256-bit data key in a 40-byte envelope.');
console.log('PASS Wrong user, tenant, job, provider and tampered bytes fail decryption.');
console.log('PASS Key versions support rotation without accepting unknown versions.');
console.log('PASS Keyring parser, serialized payload bounds and envelope validation are enforced.');
console.log('HalDo media payload envelope crypto: 5/5 contract groups passed.');

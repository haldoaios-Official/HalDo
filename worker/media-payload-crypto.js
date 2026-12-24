/*
 * HalDo media request envelope crypto.
 *
 * Each request uses a fresh 256-bit AES-GCM data-encryption key (DEK).
 * The DEK is wrapped with a versioned 256-bit AES-KW key-encryption key (KEK).
 * AAD binds the ciphertext to the exact job, tenant, user, app, provider and
 * capability. KEKs belong in Worker Secrets and are never stored in D1.
 */

const PAYLOAD_ALGORITHM = "AES-256-GCM";
const WRAPPING_ALGORITHM = "AES-KW";
const MAX_PAYLOAD_BYTES = 256 * 1024;
const MAX_KEYRING_VERSIONS = 16;
const KEY_VERSION_PATTERN = /^[A-Za-z0-9._-]{1,120}$/;

function requireCrypto(cryptoImpl) {
  if (!cryptoImpl || !cryptoImpl.subtle ||
      typeof cryptoImpl.getRandomValues !== "function") {
    throw new TypeError("webcrypto_unavailable");
  }
  return cryptoImpl;
}

function toBytes(value, name) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  throw new TypeError(name + "_must_be_bytes");
}

function validateKeyVersion(value) {
  if (typeof value !== "string" || !KEY_VERSION_PATTERN.test(value)) {
    throw new TypeError("media_key_version_invalid");
  }
  return value;
}

function validateContext(context) {
  if (!context || typeof context !== "object") {
    throw new TypeError("media_payload_context_required");
  }
  const keys = ["jobId", "tenantId", "userId", "appId", "providerId", "capabilityId"];
  const normalized = {};
  for (const key of keys) {
    const value = context[key];
    if (typeof value !== "string" || value.length < 1 || value.length > 200 ||
        value.includes("\u0000")) {
      throw new TypeError("media_payload_context_invalid:" + key);
    }
    normalized[key] = value;
  }
  return normalized;
}

function mediaPayloadAdditionalData(context, keyVersion) {
  const c = validateContext(context);
  const canonical = [
    "haldo-media-request-v1",
    c.jobId,
    c.tenantId,
    c.userId,
    c.appId,
    c.providerId,
    c.capabilityId,
    validateKeyVersion(keyVersion),
    PAYLOAD_ALGORITHM,
    WRAPPING_ALGORITHM
  ];
  return new TextEncoder().encode(JSON.stringify(canonical));
}

function decodeBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new TypeError("media_keyring_value_invalid");
  }
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  if (bytes.length !== 32) throw new TypeError("media_kek_must_be_256_bits");
  return bytes;
}

/*
 * Parse a JSON Worker Secret such as:
 * {"v1":"<base64url 32-byte KEK>","v2":"<base64url 32-byte KEK>"}
 * Never log or return the secret contents.
 */
export function parseMediaPayloadKeyring(serialized) {
  if (typeof serialized !== "string" || serialized.length > 4096) {
    throw new TypeError("media_keyring_secret_invalid");
  }
  let parsed;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new TypeError("media_keyring_secret_invalid_json");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError("media_keyring_secret_invalid_shape");
  }
  const entries = Object.entries(parsed);
  if (entries.length < 1 || entries.length > MAX_KEYRING_VERSIONS) {
    throw new TypeError("media_keyring_version_count_invalid");
  }
  const keyring = new Map();
  for (const [version, encoded] of entries) {
    validateKeyVersion(version);
    if (keyring.has(version)) throw new TypeError("media_keyring_duplicate_version");
    keyring.set(version, decodeBase64Url(encoded));
  }
  return keyring;
}

function getKek(keyring, version) {
  const keyVersion = validateKeyVersion(version);
  const raw = keyring instanceof Map ? keyring.get(keyVersion) : keyring?.[keyVersion];
  const bytes = toBytes(raw, "media_kek");
  if (bytes.byteLength !== 32) throw new TypeError("media_kek_must_be_256_bits");
  return bytes;
}

async function importWrappingKey(cryptoImpl, rawKek) {
  return cryptoImpl.subtle.importKey(
    "raw", rawKek, { name: WRAPPING_ALGORITHM }, false, ["wrapKey", "unwrapKey"]
  );
}

function encodePayload(payload) {
  if (typeof payload === "string") return new TextEncoder().encode(payload);
  if (payload instanceof Uint8Array || payload instanceof ArrayBuffer || ArrayBuffer.isView(payload)) {
    return toBytes(payload, "media_payload");
  }
  const serialized = JSON.stringify(payload);
  if (typeof serialized !== "string") throw new TypeError("media_payload_not_serializable");
  return new TextEncoder().encode(serialized);
}

/*
 * Returns DB-ready byte arrays. Store all returned fields without conversion.
 * The keyring must be loaded from a server-side Worker Secret, never browser input.
 */
export async function encryptMediaRequestPayload({
  payload, context, keyVersion, keyring, cryptoImpl = globalThis.crypto
}) {
  const crypt = requireCrypto(cryptoImpl);
  const version = validateKeyVersion(keyVersion);
  const plaintext = encodePayload(payload);
  if (plaintext.byteLength < 1 || plaintext.byteLength > MAX_PAYLOAD_BYTES) {
    throw new RangeError("media_payload_size_invalid");
  }

  const kek = getKek(keyring, version);
  const wrappingKey = await importWrappingKey(crypt, kek);
  const dekRaw = crypt.getRandomValues(new Uint8Array(32));
  const nonce = crypt.getRandomValues(new Uint8Array(12));
  const additionalData = mediaPayloadAdditionalData(context, version);

  try {
    const dataKey = await crypt.subtle.importKey(
      "raw", dekRaw, { name: "AES-GCM", length: 256 }, true, ["encrypt"]
    );
    const ciphertext = new Uint8Array(await crypt.subtle.encrypt(
      { name: "AES-GCM", iv: nonce, additionalData, tagLength: 128 },
      dataKey,
      plaintext
    ));
    const wrappedKey = new Uint8Array(await crypt.subtle.wrapKey(
      "raw", dataKey, wrappingKey, WRAPPING_ALGORITHM
    ));

    if (wrappedKey.byteLength !== 40 || ciphertext.byteLength <= 16) {
      throw new Error("media_payload_envelope_invalid");
    }

    return {
      algorithm: PAYLOAD_ALGORITHM,
      wrappingAlgorithm: WRAPPING_ALGORITHM,
      ciphertext,
      wrappedKey,
      nonce,
      keyVersion: version
    };
  } finally {
    dekRaw.fill(0);
  }
}

/*
 * Decrypt only after the caller has reloaded and authorized the job's immutable
 * owner/provider/capability identity from D1. AAD makes mismatched identity fail.
 */
export async function decryptMediaRequestPayload({
  envelope, context, keyring, cryptoImpl = globalThis.crypto
}) {
  const crypt = requireCrypto(cryptoImpl);
  if (!envelope || envelope.algorithm !== PAYLOAD_ALGORITHM ||
      envelope.wrappingAlgorithm !== WRAPPING_ALGORITHM) {
    throw new TypeError("media_payload_algorithm_unsupported");
  }

  const version = validateKeyVersion(envelope.keyVersion);
  const ciphertext = toBytes(envelope.ciphertext, "media_payload_ciphertext");
  const wrappedKey = toBytes(envelope.wrappedKey, "media_payload_wrapped_key");
  const nonce = toBytes(envelope.nonce, "media_payload_nonce");

  if (ciphertext.byteLength <= 16 || ciphertext.byteLength > MAX_PAYLOAD_BYTES + 16 ||
      wrappedKey.byteLength !== 40 || nonce.byteLength !== 12) {
    throw new TypeError("media_payload_envelope_size_invalid");
  }

  const kek = getKek(keyring, version);
  const wrappingKey = await importWrappingKey(crypt, kek);
  const dataKey = await crypt.subtle.unwrapKey(
    "raw",
    wrappedKey,
    wrappingKey,
    WRAPPING_ALGORITHM,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  const additionalData = mediaPayloadAdditionalData(context, version);
  const plaintext = await crypt.subtle.decrypt(
    { name: "AES-GCM", iv: nonce, additionalData, tagLength: 128 },
    dataKey,
    ciphertext
  );
  return new Uint8Array(plaintext);
}

export async function decryptMediaRequestPayloadJson(options) {
  const plaintext = await decryptMediaRequestPayload(options);
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plaintext));
  } catch {
    throw new TypeError("media_payload_json_invalid");
  } finally {
    plaintext.fill(0);
  }
}

export const MEDIA_PAYLOAD_CRYPTO_CONTRACT = Object.freeze({
  payloadAlgorithm: PAYLOAD_ALGORITHM,
  wrappingAlgorithm: WRAPPING_ALGORITHM,
  keyBytes: 32,
  wrappedKeyBytes: 40,
  nonceBytes: 12,
  tagBytes: 16,
  maxPayloadBytes: MAX_PAYLOAD_BYTES
});

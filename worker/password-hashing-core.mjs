/*
 * HalDo Account Identity — bounded Argon2id policy and password API.
 * Runtime initialization is injected so Workerd can use a statically compiled
 * WebAssembly.Module while Node tests can use the upstream standalone loader.
 */
const encoder = new TextEncoder();

export const PASSWORD_HASHING_POLICY = Object.freeze({
  algorithm: "argon2id",
  version: 19,
  memoryKiB: 19456,
  timeCost: 2,
  parallelism: 1,
  hashLength: 32,
  saltEntropyBits: 128,
  maxPasswordBytes: 1024
});

function assertPassword(password) {
  if (typeof password !== "string" || password.length === 0) {
    throw new TypeError("password_input_invalid");
  }
  const bytes = encoder.encode(password);
  const length = bytes.byteLength;
  bytes.fill(0);
  if (length > PASSWORD_HASHING_POLICY.maxPasswordBytes) {
    throw new RangeError("password_input_too_large");
  }
}

function randomSaltToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  bytes.fill(0);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function isManagedPasswordHash(encoded) {
  if (typeof encoded !== "string" || encoded.length > 256) return false;
  const parts = encoded.split("$");
  if (parts.length !== 6) return false;
  if (parts[0] !== "" || parts[1] !== "argon2id" || parts[2] !== "v=19") return false;
  if (parts[3] !== "m=19456,t=2,p=1") return false;
  if (!/^[A-Za-z0-9+/]{30}$/.test(parts[4])) return false;
  if (!/^[A-Za-z0-9+/]{43}$/.test(parts[5])) return false;
  return true;
}

export function createPasswordHasher(argon2id, initialize = async () => {}) {
  if (!argon2id || typeof argon2id.hashEncoded !== "function" ||
      typeof argon2id.verify !== "function" || typeof initialize !== "function") {
    throw new TypeError("argon2id_adapter_invalid");
  }
  let initialization;
  const ensureReady = () => {
    if (!initialization) {
      initialization = Promise.resolve().then(initialize).catch(error => {
        initialization = undefined;
        throw error;
      });
    }
    return initialization;
  };

  async function hashPassword(password) {
    assertPassword(password);
    await ensureReady();
    return argon2id.hashEncoded(
      password,
      randomSaltToken(),
      PASSWORD_HASHING_POLICY.parallelism,
      PASSWORD_HASHING_POLICY.memoryKiB,
      PASSWORD_HASHING_POLICY.timeCost,
      PASSWORD_HASHING_POLICY.hashLength
    );
  }

  async function verifyPassword(password, encoded) {
    try {
      assertPassword(password);
    } catch {
      return false;
    }
    if (!isManagedPasswordHash(encoded)) return false;
    try {
      await ensureReady();
      return await argon2id.verify(encoded, password);
    } catch {
      return false;
    }
  }

  return Object.freeze({ hashPassword, verifyPassword, isManagedPasswordHash, ensureReady });
}

import { createHash, randomBytes } from "crypto";

/**
 * Generate a new API key with a prefix for identification.
 * Returns both the plaintext key (shown once to user) and the hash (stored in DB).
 */
export function generateApiKey(): { plaintext: string; hash: string; prefix: string } {
  const raw = randomBytes(32).toString("hex");
  const prefix = `bks_${raw.slice(0, 8)}`;
  const plaintext = `bks_${raw}`;
  const hash = hashApiKey(plaintext);
  return { plaintext, hash, prefix };
}

/**
 * Hash an API key using SHA-256. Never store plaintext keys.
 */
export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

/**
 * Extract the prefix from a plaintext API key.
 */
export function getKeyPrefix(key: string): string {
  return key.slice(0, 12);
}

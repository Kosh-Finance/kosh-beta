'use client';

/**
 * Cryptographic utilities for generating member secrets and nonces.
 *
 * CRITICAL: Each circle join MUST use a fresh secret+nonce pair.
 * Reusing secrets across circles would create linkability.
 */

/**
 * Generate a cryptographically random 32-byte secret.
 * Used as the member's identity secret within a circle.
 */
export function generateSecret(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

/**
 * Generate a cryptographically random 32-byte nonce.
 * Combined with the secret to form the identity commitment:
 *   commitment = hash(secret || nonce)
 */
export function generateNonce(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

/**
 * Convert a hex string to a Uint8Array.
 */
export function hexToBytes(hex: string): Uint8Array {
  const cleaned = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Convert a Uint8Array to a hex string (with 0x prefix).
 */
export function bytesToHex(bytes: Uint8Array): string {
  return '0x' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Truncate a hex hash for display: "0xab12...ef78"
 */
export function truncateHash(hash: string, chars = 6): string {
  if (!hash || hash.length < chars * 2 + 4) return hash;
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`;
}

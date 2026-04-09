'use client';

/**
 * Private State Backup & Restore
 *
 * Exports an AES-256-GCM encrypted backup of kosh private state from
 * localStorage (not the Midnight levelPrivateStateProvider IndexedDB,
 * because that v4 API requires privateStoragePasswordProvider + accountId
 * which we don't have plumbed yet — see providers.ts TODO).
 *
 * Uses only Web Crypto API (no external crypto libraries).
 */

const PBKDF2_ITERATIONS = 310_000;
const SALT_LENGTH = 32;
const IV_LENGTH = 12;
const KEY_LENGTH = 256;

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    // Cast is needed because TS DOM lib types for BufferSource are strict
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt'],
  );
}

/**
 * Export kosh localStorage data as an encrypted base64 blob.
 */
export async function exportPrivateState(password: string): Promise<string> {
  // Collect all kosh- prefixed localStorage entries
  const allStates: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('kosh-')) {
      allStates[key] = localStorage.getItem(key) ?? '';
    }
  }

  const plaintext = new TextEncoder().encode(
    JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      states: allStates,
    }),
  );

  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const key = await deriveKey(password, salt);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plaintext as BufferSource,
  );

  // Pack: [4-byte magic] + [32-byte salt] + [12-byte iv] + [ciphertext]
  const magic = new Uint8Array([0x4b, 0x4f, 0x53, 0x48]); // "KOSH"
  const combined = new Uint8Array(
    magic.length + salt.length + iv.length + ciphertext.byteLength,
  );
  let offset = 0;
  combined.set(magic, offset); offset += magic.length;
  combined.set(salt, offset); offset += salt.length;
  combined.set(iv, offset); offset += iv.length;
  combined.set(new Uint8Array(ciphertext), offset);

  // Base64 encode — use Array.from for downlevel compatibility
  let binary = '';
  for (let i = 0; i < combined.length; i++) {
    binary += String.fromCharCode(combined[i]);
  }
  return btoa(binary);
}

/**
 * Import and restore private state from an encrypted backup blob.
 */
export async function importPrivateState(blob: string, password: string): Promise<void> {
  const binary = Uint8Array.from(atob(blob), (c) => c.charCodeAt(0));

  const magic = binary.slice(0, 4);
  if (magic[0] !== 0x4b || magic[1] !== 0x4f || magic[2] !== 0x53 || magic[3] !== 0x48) {
    throw new Error('Invalid backup file. Make sure you selected a Kosh backup.');
  }

  let offset = 4;
  const salt = binary.slice(offset, offset + SALT_LENGTH); offset += SALT_LENGTH;
  const iv = binary.slice(offset, offset + IV_LENGTH); offset += IV_LENGTH;
  const ciphertext = binary.slice(offset);

  const key = await deriveKey(password, salt);

  let plaintext: ArrayBuffer;
  try {
    plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertext as BufferSource,
    );
  } catch {
    throw new Error('Decryption failed. Check your password and try again.');
  }

  const decoded = JSON.parse(new TextDecoder().decode(plaintext)) as {
    version: number;
    states: Record<string, string>;
  };

  if (decoded.version !== 1) {
    throw new Error(`Unsupported backup version: ${decoded.version}`);
  }

  for (const [key, value] of Object.entries(decoded.states)) {
    localStorage.setItem(key, value);
  }
}

/**
 * Check if we have any state for a given circle. Used to gate UI actions.
 */
export async function hasPrivateStateForCircle(contractAddress: string): Promise<boolean> {
  // For now just check localStorage — will be replaced once Midnight SDK v4
  // private state provider is wired up.
  try {
    return localStorage.getItem(`kosh-circle-${contractAddress}`) != null;
  } catch {
    return false;
  }
}

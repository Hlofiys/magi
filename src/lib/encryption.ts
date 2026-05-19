/**
 * Simple symmetric encryption for localStorage API key persistence.
 *
 * **WARNING**: This is **basic obfuscation**, not military-grade security.
 * The passphrase is hard-coded for v1, so the encrypted data in localStorage
 * is only protected from casual inspection. A determined attacker with access
 * to the source code can decrypt it.
 *
 * Uses the Web Crypto API (PBKDF2 + AES-GCM) when available. Falls back to
 * a synchronous Base64 + XOR encoding for environments without `crypto.subtle`
 * (e.g. some SSR contexts).
 *
 * @module
 */

const DEFAULT_PASSPHRASE = 'nerv-magi-v1';
const SALT = new TextEncoder().encode('nerv-magi-static-salt');

// ── Web Crypto API (async) ────────────────────────────────────────────────

function supportsWebCrypto(): boolean {
  return (
    typeof crypto !== 'undefined' &&
    typeof crypto.subtle !== 'undefined'
  );
}

async function deriveKey(passphrase: string): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: SALT,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptWebCrypto(
  text: string,
  passphrase: string,
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase);
  const encoded = new TextEncoder().encode(text);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded,
  );

  // Prepend IV to ciphertext so we can extract it during decryption.
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);

  return bytesToBase64(combined);
}

async function decryptWebCrypto(
  encrypted: string,
  passphrase: string,
): Promise<string> {
  const combined = base64ToBytes(encrypted);
  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);
  const key = await deriveKey(passphrase);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext,
  );
  return new TextDecoder().decode(decrypted);
}

// ── Fallback: synchronous XOR + Base64 ────────────────────────────────────
// Used when Web Crypto API is unavailable.

function encryptFallback(text: string, passphrase: string): string {
  const key = deriveFallbackKey(passphrase);
  const encoded = new TextEncoder().encode(text);
  const obfuscated = new Uint8Array(encoded.length);
  for (let i = 0; i < encoded.length; i++) {
    obfuscated[i] = encoded[i] ^ key[i % key.length];
  }
  return bytesToBase64(obfuscated);
}

function decryptFallback(encrypted: string, passphrase: string): string {
  const key = deriveFallbackKey(passphrase);
  const obfuscated = base64ToBytes(encrypted);
  const decoded = new Uint8Array(obfuscated.length);
  for (let i = 0; i < obfuscated.length; i++) {
    decoded[i] = obfuscated[i] ^ key[i % key.length];
  }
  return new TextDecoder().decode(decoded);
}

function deriveFallbackKey(passphrase: string): Uint8Array {
  // Simple stretched key from passphrase
  let hash = 0;
  for (let i = 0; i < passphrase.length; i++) {
    hash = (hash * 31 + passphrase.charCodeAt(i)) & 0xffffffff;
  }
  const key = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    key[i] = (hash >> ((i % 4) * 8)) & 0xff;
    hash = (hash * 1103515245 + 12345) & 0xffffffff; // LCG
  }
  return key;
}

// ── Base64 helpers ────────────────────────────────────────────────────────

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ── Public API ────────────────────────────────────────────────────────────

/**
 * Encrypt a plaintext string.
 *
 * @param text       - The plain text to encrypt.
 * @param passphrase - Passphrase used to derive the encryption key.
 *                     Defaults to a hard-coded v1 passphrase.
 */
export async function encrypt(
  text: string,
  passphrase: string = DEFAULT_PASSPHRASE,
): Promise<string> {
  if (supportsWebCrypto()) {
    return encryptWebCrypto(text, passphrase);
  }
  return encryptFallback(text, passphrase);
}

/**
 * Decrypt a ciphertext string produced by {@link encrypt}.
 *
 * @param encrypted  - The previously encrypted string.
 * @param passphrase - The same passphrase used during encryption.
 *                     Defaults to a hard-coded v1 passphrase.
 */
export async function decrypt(
  encrypted: string,
  passphrase: string = DEFAULT_PASSPHRASE,
): Promise<string> {
  if (supportsWebCrypto()) {
    return decryptWebCrypto(encrypted, passphrase);
  }
  return decryptFallback(encrypted, passphrase);
}

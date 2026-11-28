// Shared hash helpers for MediTrail.
// The file itself is hashed in the browser before upload. Only the hex string is sent to the API.

const encoder = new TextEncoder();

export async function sha256Hex(input: ArrayBuffer | Uint8Array | string): Promise<string> {
  const bytes: ArrayBuffer =
    typeof input === "string"
      ? encoder.encode(input).buffer
      : input instanceof Uint8Array
        ? (input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength) as ArrayBuffer)
        : input;

  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashFile(file: File): Promise<string> {
  return sha256Hex(await file.arrayBuffer());
}

// Simple constant-ish comparison for demo use.
// In a Node-only context, prefer node:crypto.timingSafeEqual on fixed-length buffers.
export function hashesMatch(left: string, right: string): boolean {
  const a = left.trim().toLowerCase();
  const b = right.trim().toLowerCase();
  if (a.length !== b.length) return false;

  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function shortHash(hash: string): string {
  return hash.length > 18 ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : hash;
}

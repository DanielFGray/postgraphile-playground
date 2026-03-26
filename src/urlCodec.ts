/**
 * Encode/decode playground state into a compact URL-safe string.
 *
 * Format: JSON → deflate-raw → base64url
 * Stored in the URL hash as #encoded/<data> so it never hits the server.
 */

export interface PlaygroundState {
  migration?: string;
  preset?: string;
  query?: string;
}

/** Compress bytes with deflate-raw via CompressionStream */
async function deflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const cs = new CompressionStream("deflate-raw");
  const writer = cs.writable.getWriter();
  writer.write(data);
  writer.close();
  const chunks: Uint8Array[] = [];
  const reader = cs.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

/** Decompress deflate-raw bytes via DecompressionStream */
async function inflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  writer.write(data);
  writer.close();
  const chunks: Uint8Array[] = [];
  const reader = ds.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

/** Standard base64 → base64url */
function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** base64url → bytes */
function fromBase64Url(s: string): Uint8Array<ArrayBuffer> {
  const base64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Encode playground state into a compact URL-safe string.
 * Uses short keys (m/p/q) to minimize size.
 */
export async function encodePlayground(state: PlaygroundState): Promise<string> {
  const payload: Record<string, string> = {};
  if (state.migration) payload.m = state.migration;
  if (state.preset) payload.p = state.preset;
  if (state.query) payload.q = state.query;
  const json = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = await deflate(json);
  return toBase64Url(compressed);
}

/**
 * Decode a compact string back into playground state.
 */
export async function decodePlayground(encoded: string): Promise<PlaygroundState> {
  const compressed = fromBase64Url(encoded);
  const json = await inflate(compressed);
  const payload = JSON.parse(new TextDecoder().decode(json));
  return {
    migration: payload.m,
    preset: payload.p,
    query: payload.q,
  };
}

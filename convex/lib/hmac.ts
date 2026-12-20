const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function timingSafeEqual(a: string, b: string): boolean {
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  let difference = aBytes.length ^ bBytes.length;
  const length = Math.max(aBytes.length, bBytes.length);

  for (let i = 0; i < length; i++) {
    difference |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }

  return difference === 0;
}

export async function signPayload(
  payload: string,
  secret: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload)
  );
  return toHex(signature);
}

export async function verifySignature(
  payload: string,
  signatureHeader: string | null,
  secret: string
): Promise<boolean> {
  if (!signatureHeader || !secret) return false;
  const expected = await signPayload(payload, secret);
  return timingSafeEqual(expected, signatureHeader.trim().toLowerCase());
}

export const MAX_TIMESTAMP_SKEW_MS = 5 * 60 * 1000;

export function parseTimestamp(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return parsed < 1e12 ? parsed * 1000 : parsed;
}

export function verifyTimestamp(
  timestamp: string | null | undefined,
  now = Date.now(),
  toleranceMs = MAX_TIMESTAMP_SKEW_MS
): boolean {
  if (!timestamp) return false;

  const normalized = parseTimestamp(timestamp);
  if (normalized === null) return false;

  return Math.abs(now - normalized) <= toleranceMs;
}

export async function verifySignedRequest(
  payload: string,
  signature: string | null,
  secret: string,
  timestamp: string | null | undefined,
  now = Date.now()
): Promise<boolean> {
  if (!verifyTimestamp(timestamp, now)) return false;
  return verifySignature(payload, signature, secret);
}
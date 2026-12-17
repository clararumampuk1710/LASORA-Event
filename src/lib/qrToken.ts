import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const DEFAULT_QR_TTL_SECONDS = 24 * 60 * 60;

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("AUTH_SECRET must be configured with at least 32 bytes.");
  }
  return secret;
}

function signPayload(payload: string): Buffer {
  return createHmac("sha256", getAuthSecret()).update(payload).digest();
}

/**
 * Generates a stateless HMAC-SHA256 signed QR token for attendance.
 */
export function createQrToken(kegiatanId: string): string {
  const iat = Math.floor(Date.now() / 1000);
  const nonce = randomBytes(6).toString("hex");
  const payload = `${kegiatanId}.${iat}.${nonce}`;
  const sig = signPayload(payload).toString("base64url");
  return `qr.${Buffer.from(payload, "utf8").toString("base64url")}.${sig}`;
}

/**
 * Verifies a stateless HMAC-SHA256 signed QR token against kegiatanId and TTL.
 */
export function verifyQrToken(
  kegiatanId: string,
  token: string,
  ttlSeconds = DEFAULT_QR_TTL_SECONDS,
): boolean {
  if (!token || !kegiatanId) return false;

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "qr") return false;

  const [, encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return false;

  let payload: string;
  try {
    payload = Buffer.from(encodedPayload, "base64url").toString("utf8");
  } catch {
    return false;
  }

  const expectedSig = signPayload(payload);
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(encodedSig, "base64url");
  } catch {
    return false;
  }

  if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
    return false;
  }

  const [tokenKegiatanId, iatStr] = payload.split(".");
  if (tokenKegiatanId !== String(kegiatanId)) return false;

  const iat = Number(iatStr);
  if (!Number.isFinite(iat)) return false;

  const now = Math.floor(Date.now() / 1000);
  return now - iat <= ttlSeconds;
}

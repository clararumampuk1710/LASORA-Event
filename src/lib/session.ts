import { createHmac, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@/types/user";

export const SESSION_COOKIE_NAME = "lasora_session";
export const SESSION_TTL_SECONDS = 12 * 60 * 60;
export const REMEMBERED_SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

export interface SessionClaims {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
  rememberMe: boolean;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("AUTH_SECRET must be configured with at least 32 bytes.");
  }
  return secret;
}

function sign(payload: string): Buffer {
  return createHmac("sha256", getAuthSecret()).update(payload).digest();
}

export function createSessionToken(
  userId: string,
  role: UserRole,
  rememberMe: boolean,
): string {
  const now = Math.floor(Date.now() / 1000);
  const ttl = rememberMe ? REMEMBERED_SESSION_TTL_SECONDS : SESSION_TTL_SECONDS;
  const claims: SessionClaims = {
    sub: userId,
    role,
    iat: now,
    exp: now + ttl,
    rememberMe,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signature = sign(payload).toString("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionClaims | null {
  if (!token) return null;

  const [payload, encodedSignature, ...extra] = token.split(".");
  if (!payload || !encodedSignature || extra.length > 0) return null;

  const providedSignature = Buffer.from(encodedSignature, "base64url");
  const expectedSignature = sign(payload);
  if (
    providedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(providedSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionClaims;
    const now = Math.floor(Date.now() / 1000);
    const validRole = ["mahasiswa", "panitia", "admin"].includes(claims.role);
    const validId = typeof claims.sub === "string" && /^\d+$/.test(claims.sub);

    if (
      !validId ||
      !validRole ||
      typeof claims.iat !== "number" ||
      typeof claims.exp !== "number" ||
      typeof claims.rememberMe !== "boolean" ||
      claims.iat > now + 60 ||
      claims.exp <= now
    ) {
      return null;
    }

    return claims;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(rememberMe: boolean) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(rememberMe ? { maxAge: REMEMBERED_SESSION_TTL_SECONDS } : {}),
  };
}

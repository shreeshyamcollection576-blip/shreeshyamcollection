import crypto from "node:crypto";
import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

export const SESSION_COOKIE_NAME = "ssc_session";
export const REFRESH_COOKIE_NAME = "ssc_refresh";
export const OAUTH_STATE_COOKIE = "ssc_oauth_state";
export const PHONE_STEPUP_COOKIE = "ssc_phone_stepup";
export const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const ADMIN_ACCESS_TTL_MS = 60 * 60 * 1000; // 1 hour for Admin panel
export const CUSTOMER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
export const PHONE_STEPUP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const JWT_ISSUER = "shree-shyam-collection";
export const JWT_AUDIENCE = "shree-shyam-web";

export interface SessionJwtClaims {
  sub: string;
  iss: string;
  aud: string;
  jti: string;
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  return Buffer.from(normalized, "base64").toString("utf8");
}

function signHmacSha256(signingInput: string): string {
  const sig = crypto
    .createHmac("sha256", env.jwtSecret)
    .update(signingInput)
    .digest();
  return base64UrlEncode(sig);
}

/**
 * Generates a minimal-claim HS256 Access JWT containing ONLY sub, iss, aud, jti, iat, exp
 * (no PII such as role, email, or phone in the base64 payload).
 */
export function generateSessionToken(claims?: {
  sub: string;
  role?: string;
  ttlMs?: number;
}): string {
  const jti = crypto.randomBytes(32).toString("hex");
  if (!claims) {
    return jti;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const ttlMs = claims.ttlMs ?? ACCESS_TOKEN_TTL_MS;
  const expSec = nowSec + Math.max(60, Math.floor(ttlMs / 1000));

  const headerPart = base64UrlEncode(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  );
  const payloadPart = base64UrlEncode(
    JSON.stringify({
      sub: claims.sub,
      iss: JWT_ISSUER,
      aud: JWT_AUDIENCE,
      jti,
      iat: nowSec,
      exp: expSec,
    } satisfies SessionJwtClaims)
  );

  const signingInput = `${headerPart}.${payloadPart}`;
  const signaturePart = signHmacSha256(signingInput);
  return `${signingInput}.${signaturePart}`;
}

export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString("hex");
}

export function verifySessionJwt(rawToken: string): SessionJwtClaims | null {
  const parts = rawToken.split(".");
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;

  const expectedSig = signHmacSha256(`${headerPart}.${payloadPart}`);
  const actualBuf = Buffer.from(signaturePart);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const header = JSON.parse(base64UrlDecode(headerPart)) as {
      alg?: string;
      typ?: string;
    };
    if (header.alg !== "HS256" || header.typ !== "JWT") return null;

    const claims = JSON.parse(base64UrlDecode(payloadPart)) as SessionJwtClaims;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      !claims.sub ||
      !claims.jti ||
      claims.iss !== JWT_ISSUER ||
      claims.aud !== JWT_AUDIENCE ||
      typeof claims.exp !== "number" ||
      claims.exp <= nowSec
    ) {
      return null;
    }

    return claims;
  } catch {
    return null;
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto
    .createHmac("sha256", env.jwtSecret)
    .update(rawToken)
    .digest("hex");
}

export function buildSessionCookieOptions(expires: Date): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
    expires,
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
}

export function setSessionCookie(
  res: Response,
  rawToken: string,
  expires: Date,
  refreshToken?: string,
  refreshExpires?: Date
): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, buildSessionCookieOptions(expires));
  if (refreshToken && refreshExpires) {
    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      buildSessionCookieOptions(refreshExpires)
    );
  }
}

export function clearSessionCookie(res: Response): void {
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.isProduction,
    path: "/",
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
  res.clearCookie(SESSION_COOKIE_NAME, opts);
  res.clearCookie(REFRESH_COOKIE_NAME, opts);
}

export function signStepUpToken(userId: string, oldPhone: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + Math.floor(PHONE_STEPUP_TTL_MS / 1000);
  const headerPart = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadPart = base64UrlEncode(
    JSON.stringify({
      sub: userId,
      oldPhone,
      purpose: "phone_change",
      iss: JWT_ISSUER,
      aud: JWT_AUDIENCE,
      iat: nowSec,
      exp: expSec,
    })
  );
  const signingInput = `${headerPart}.${payloadPart}`;
  return `${signingInput}.${signHmacSha256(signingInput)}`;
}

export function verifyStepUpToken(
  token: string,
  expectedUserId: string
): { oldPhone: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;

  const expectedSig = signHmacSha256(`${headerPart}.${payloadPart}`);
  const a = Buffer.from(signaturePart);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const claims = JSON.parse(base64UrlDecode(payloadPart)) as {
      sub?: string;
      oldPhone?: string;
      purpose?: string;
      iss?: string;
      aud?: string;
      exp?: number;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      claims.sub !== expectedUserId ||
      claims.purpose !== "phone_change" ||
      claims.iss !== JWT_ISSUER ||
      claims.aud !== JWT_AUDIENCE ||
      !claims.oldPhone ||
      typeof claims.exp !== "number" ||
      claims.exp <= nowSec
    ) {
      return null;
    }
    return { oldPhone: claims.oldPhone };
  } catch {
    return null;
  }
}

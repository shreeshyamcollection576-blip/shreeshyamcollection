import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const CSRF_EXEMPT_PATHS = new Set(["/api/payments/razorpay/webhook"]);

export function enforceCsrfOrigin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!MUTATING_METHODS.has(req.method) || CSRF_EXEMPT_PATHS.has(req.path)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const allowedOrigins = new Set([
    new URL(env.clientUrl).origin,
    new URL(env.serverUrl).origin,
  ]);

  try {
    const requestOrigin = new URL(origin).origin;
    if (!allowedOrigins.has(requestOrigin)) {
      res.status(403).json({ error: "Cross-origin request rejected." });
      return;
    }
    next();
  } catch {
    res.status(403).json({ error: "Invalid request origin." });
  }
}

const ipOtpHits = new Map<string, number[]>();
const IP_OTP_WINDOW_MS = 60 * 60 * 1000;
const IP_OTP_MAX_REQUESTS = 20;

export function otpIpRateLimit(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const ip =
    (typeof req.headers["x-forwarded-for"] === "string"
      ? req.headers["x-forwarded-for"].split(",")[0]?.trim()
      : req.ip) || "unknown";
  const now = Date.now();
  const windowStart = now - IP_OTP_WINDOW_MS;
  const recent = (ipOtpHits.get(ip) ?? []).filter((ts) => ts >= windowStart);

  if (recent.length >= IP_OTP_MAX_REQUESTS) {
    res.status(429).json({
      error: "Too many OTP requests from this network. Please try again later.",
    });
    return;
  }

  recent.push(now);
  ipOtpHits.set(ip, recent);
  next();
}

export function applySecurityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  next();
}

const ipApiHits = new Map<string, number[]>();
const API_WINDOW_MS = 60 * 1000;
const API_MAX_PER_MIN = 180;

export function apiRateLimit(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const ip =
    (typeof req.headers["x-forwarded-for"] === "string"
      ? req.headers["x-forwarded-for"].split(",")[0]?.trim()
      : req.ip) || "unknown";
  const now = Date.now();
  const windowStart = now - API_WINDOW_MS;
  const recent = (ipApiHits.get(ip) ?? []).filter((ts) => ts >= windowStart);

  if (recent.length >= API_MAX_PER_MIN) {
    res.status(429).json({
      error: "Too many requests. Please slow down and try again shortly.",
    });
    return;
  }

  recent.push(now);
  ipApiHits.set(ip, recent);
  next();
}

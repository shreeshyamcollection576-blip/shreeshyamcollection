import crypto from "node:crypto";
import { env } from "../config/env.js";

export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_HOURLY_REQUESTS = 5;
export const OTP_MAX_VERIFY_ATTEMPTS = 5;

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  let national = digits;

  if (digits.length === 12 && digits.startsWith("91")) {
    national = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    national = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(national)) {
    return null;
  }

  return `+91${national}`;
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(phone: string, code: string): string {
  return crypto
    .createHmac("sha256", env.authSecret)
    .update(`${phone}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(
  phone: string,
  submittedCode: string,
  storedHash: string
): boolean {
  const candidate = hashOtpCode(phone, submittedCode.trim());
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function maskPhone(e164Phone: string): string {
  if (e164Phone.length < 6) return e164Phone;
  return `${e164Phone.slice(0, 5)}••••${e164Phone.slice(-2)}`;
}

import { normalizeIndianPhone } from "../utils/otp.js";

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export function validateSendOtpPayload(
  input: unknown
): ValidationResult<{ phone: string }> {
  const body = (input ?? {}) as { phone?: unknown };
  const rawPhone = typeof body.phone === "string" ? body.phone : "";
  const normalizedPhone = normalizeIndianPhone(rawPhone);

  if (!normalizedPhone) {
    return {
      success: false,
      error: "Please enter a valid 10-digit Indian mobile number.",
    };
  }

  return { success: true, data: { phone: normalizedPhone } };
}

export function validateVerifyOtpPayload(
  input: unknown
): ValidationResult<{ phone: string; code: string }> {
  const body = (input ?? {}) as { phone?: unknown; code?: unknown };
  const rawPhone = typeof body.phone === "string" ? body.phone : "";
  const normalizedPhone = normalizeIndianPhone(rawPhone);
  const code = typeof body.code === "string" ? body.code.trim() : "";

  if (!normalizedPhone || !/^\d{6}$/.test(code)) {
    return {
      success: false,
      error: "Please provide a valid mobile number and 6-digit OTP.",
    };
  }

  return { success: true, data: { phone: normalizedPhone, code } };
}

export function validateCustomerRegistrationPayload(
  input: unknown
): ValidationResult<{
  name: string;
  email?: string;
  subscribeNewsletter: boolean;
}> {
  const body = (input ?? {}) as {
    name?: unknown;
    email?: unknown;
    subscribeNewsletter?: unknown;
  };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const rawEmail =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (name.length < 2 || name.length > 80) {
    return {
      success: false,
      error: "Please enter your full name (2–80 characters).",
    };
  }

  if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return {
      success: false,
      error: "Please enter a valid email address.",
    };
  }

  return {
    success: true,
    data: {
      name,
      ...(rawEmail ? { email: rawEmail } : {}),
      subscribeNewsletter: Boolean(body.subscribeNewsletter),
    },
  };
}

export function validateAdminLoginPayload(
  input: unknown
): ValidationResult<{ adminId: string; password: string }> {
  const body = (input ?? {}) as { adminId?: unknown; password?: unknown };
  const adminId = typeof body.adminId === "string" ? body.adminId.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!adminId || !password) {
    return {
      success: false,
      error: "Please enter both Admin ID and Password.",
    };
  }

  return { success: true, data: { adminId, password } };
}

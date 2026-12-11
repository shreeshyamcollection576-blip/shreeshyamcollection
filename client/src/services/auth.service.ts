import { API_BASE_URL, apiRequest } from "./apiClient";

export interface AuthUser {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  image: string | null;
  role: "CUSTOMER" | "ADMIN";
}

export interface SendOtpResponse {
  ok: boolean;
  maskedPhone: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
  devOtpPreview?: string;
}

export interface VerifyOtpResponse {
  ok: boolean;
  needsRegistration: boolean;
  user: AuthUser;
}

export async function sendOtpRequest(phone: string): Promise<SendOtpResponse> {
  return apiRequest<SendOtpResponse>("/auth/send-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export async function verifyOtpRequest(
  phone: string,
  code: string
): Promise<VerifyOtpResponse> {
  return apiRequest<VerifyOtpResponse>("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
}

export async function completeRegistrationRequest(payload: {
  name: string;
  email?: string;
  subscribeNewsletter: boolean;
}): Promise<{ ok: boolean; user: AuthUser }> {
  return apiRequest<{ ok: boolean; user: AuthUser }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminLoginRequest(payload: {
  adminId: string;
  password: string;
}): Promise<{ ok: boolean; user: AuthUser }> {
  return apiRequest<{ ok: boolean; user: AuthUser }>("/auth/admin/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutRequest(): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>("/auth/logout", {
    method: "POST",
  });
}

export async function getCurrentUserRequest(): Promise<{ user: AuthUser | null }> {
  return apiRequest<{ user: AuthUser | null }>("/auth/me");
}

export async function linkPhoneSendOtpRequest(
  phone: string
): Promise<SendOtpResponse> {
  return apiRequest<SendOtpResponse>("/auth/link-phone/send-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export async function linkPhoneVerifyRequest(
  phone: string,
  code: string
): Promise<{ ok: boolean; user: AuthUser }> {
  return apiRequest<{ ok: boolean; user: AuthUser }>(
    "/auth/link-phone/verify",
    {
      method: "POST",
      body: JSON.stringify({ phone, code }),
    }
  );
}

export async function sendSensitiveOtpRequest(): Promise<SendOtpResponse> {
  return apiRequest<SendOtpResponse>("/auth/sensitive-otp/send", {
    method: "POST",
  });
}

export async function changePhoneSendOldOtpRequest(): Promise<SendOtpResponse> {
  return apiRequest<SendOtpResponse>("/auth/change-phone/send-old-otp", {
    method: "POST",
  });
}

export async function changePhoneVerifyOldRequest(
  code: string
): Promise<{ ok: boolean; maskedOldPhone: string; expiresInSeconds: number }> {
  return apiRequest("/auth/change-phone/verify-old", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export async function changePhoneSendNewOtpRequest(
  newPhone: string
): Promise<SendOtpResponse> {
  return apiRequest<SendOtpResponse>("/auth/change-phone/send-new-otp", {
    method: "POST",
    body: JSON.stringify({ newPhone }),
  });
}

export async function changePhoneVerifyNewRequest(
  newPhone: string,
  code: string
): Promise<{ ok: boolean; user: AuthUser; revokedOtherSessions: number }> {
  return apiRequest("/auth/change-phone/verify-new", {
    method: "POST",
    body: JSON.stringify({ newPhone, code }),
  });
}

export interface ActiveSessionRow {
  id: string;
  userAgent: string;
  createdAt: string;
  expires: string;
  isCurrent: boolean;
}

export async function listActiveSessionsRequest(): Promise<{
  ok: boolean;
  sessions: ActiveSessionRow[];
}> {
  return apiRequest("/auth/sessions");
}

export async function logoutAllSessionsRequest(
  keepCurrent = true
): Promise<{ ok: boolean; revokedCount: number }> {
  return apiRequest("/auth/logout-all", {
    method: "POST",
    body: JSON.stringify({ keepCurrent }),
  });
}

export async function deleteMyAccountRequest(): Promise<{ ok: boolean }> {
  return apiRequest("/auth/account", { method: "DELETE" });
}

export function getGoogleLoginUrl(redirectTo: string): string {
  return `${API_BASE_URL}/auth/google?redirect=${encodeURIComponent(
    redirectTo
  )}`;
}

export function getGoogleLinkUrl(redirectTo = "/account"): string {
  return `${API_BASE_URL}/auth/google?mode=link&redirect=${encodeURIComponent(
    redirectTo
  )}`;
}

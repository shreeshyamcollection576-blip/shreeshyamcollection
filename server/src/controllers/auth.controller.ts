import crypto from "node:crypto";
import type { Request, Response } from "express";
import { UserRole } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import type { AuthenticatedRequest } from "../types/auth.types.js";
import {
  clearSessionCookie,
  OAUTH_STATE_COOKIE,
  PHONE_STEPUP_COOKIE,
  PHONE_STEPUP_TTL_MS,
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  verifyStepUpToken,
} from "../utils/session.js";
import {
  validateAdminLoginPayload,
  validateCustomerRegistrationPayload,
  validateSendOtpPayload,
  validateVerifyOtpPayload,
} from "../validators/auth.validator.js";
import {
  authenticateSingleAdmin,
  completeCustomerRegistration,
  completePhoneChangeWithOtp,
  createCustomerSessionRecord,
  deleteCustomerAccount,
  HttpError,
  linkCustomerGoogleAccount,
  linkCustomerPhoneWithOtp,
  listUserActiveSessions,
  revokeAllUserSessions,
  revokeSessionByToken,
  sendCustomerOtp,
  sendNewPhoneChangeOtp,
  sendOldPhoneChangeOtp,
  sendSensitiveOtpForUser,
  verifyCustomerOtp,
  verifyOldPhoneChangeOtp,
} from "../services/auth.service.js";
import { normalizeIndianPhone } from "../utils/otp.js";

function handleControllerError(res: Response, error: unknown, fallback: string) {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message, ...(error.extra ?? {}) });
    return;
  }
  console.error("[Auth Controller Error]", error);
  res.status(500).json({ error: fallback });
}

function sanitizeClientRedirect(target: unknown): string {
  if (typeof target !== "string" || !target.startsWith("/") || target.startsWith("//")) {
    return "/account";
  }
  return target;
}

export async function sendOtpHandler(req: Request, res: Response): Promise<void> {
  const parsed = validateSendOtpPayload(req.body);
  if (!parsed.success || !parsed.data) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const result = await sendCustomerOtp(parsed.data.phone);
    res.json(result);
  } catch (error) {
    handleControllerError(res, error, "Unable to send OTP right now.");
  }
}

export async function verifyOtpHandler(req: Request, res: Response): Promise<void> {
  const parsed = validateVerifyOtpPayload(req.body);
  if (!parsed.success || !parsed.data) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const result = await verifyCustomerOtp(parsed.data.phone, parsed.data.code);
    setSessionCookie(
      res,
      result.session.rawToken,
      result.session.expires,
      result.session.refreshToken,
      result.session.refreshExpires
    );
    res.json({
      ok: true,
      needsRegistration: result.needsRegistration,
      user: result.user,
    });
  } catch (error) {
    handleControllerError(res, error, "Unable to verify OTP right now.");
  }
}

export async function registerCustomerHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Please verify your mobile number first." });
    return;
  }

  const parsed = validateCustomerRegistrationPayload(req.body);
  if (!parsed.success || !parsed.data) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const user = await completeCustomerRegistration(req.user.id, parsed.data);
    res.json({ ok: true, user });
  } catch (error) {
    handleControllerError(res, error, "Unable to complete registration right now.");
  }
}

export async function adminLoginHandler(req: Request, res: Response): Promise<void> {
  const parsed = validateAdminLoginPayload(req.body);
  if (!parsed.success || !parsed.data) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const result = await authenticateSingleAdmin(
      parsed.data.adminId,
      parsed.data.password
    );
    setSessionCookie(
      res,
      result.session.rawToken,
      result.session.expires,
      result.session.refreshToken,
      result.session.refreshExpires
    );
    res.json({ ok: true, user: result.user });
  } catch (error) {
    handleControllerError(res, error, "Unable to sign in to Admin panel.");
  }
}

export function googleOAuthStartHandler(
  req: AuthenticatedRequest,
  res: Response
): void {
  const redirectTo = sanitizeClientRedirect(req.query.redirect);
  const isLinkMode = req.query.mode === "link";
  const linkUserId = isLinkMode && req.user ? req.user.id : null;

  if (!env.googleClientId || !env.googleClientSecret) {
    res.redirect(`${env.clientUrl}/login?error=google_not_configured`);
    return;
  }

  const state = crypto.randomBytes(24).toString("hex");
  const payload = JSON.stringify({ state, redirectTo, linkUserId });

  res.cookie(OAUTH_STATE_COOKIE, payload, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
    maxAge: 600_000,
  });

  const callbackUrl = `${env.serverUrl}/api/auth/callback`;
  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", env.googleClientId);
  googleAuthUrl.searchParams.set("redirect_uri", callbackUrl);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("state", state);
  googleAuthUrl.searchParams.set("prompt", "select_account");

  res.redirect(googleAuthUrl.toString());
}

export async function googleOAuthCallbackHandler(
  req: Request,
  res: Response
): Promise<void> {
  const code = typeof req.query.code === "string" ? req.query.code : null;
  const returnedState =
    typeof req.query.state === "string" ? req.query.state : null;

  const rawStateCookie = req.cookies?.[OAUTH_STATE_COOKIE] as string | undefined;
  res.clearCookie(OAUTH_STATE_COOKIE, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
  });

  let parsedState: {
    state: string;
    redirectTo: string;
    linkUserId?: string | null;
  } | null = null;
  if (rawStateCookie) {
    try {
      parsedState = JSON.parse(rawStateCookie) as {
        state: string;
        redirectTo: string;
        linkUserId?: string | null;
      };
    } catch {
      parsedState = null;
    }
  }

  if (
    !code ||
    !returnedState ||
    !parsedState ||
    parsedState.state !== returnedState
  ) {
    res.redirect(`${env.clientUrl}/login?error=oauth_state`);
    return;
  }

  if (!env.googleClientId || !env.googleClientSecret) {
    res.redirect(`${env.clientUrl}/login?error=google_not_configured`);
    return;
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.googleClientId,
        client_secret: env.googleClientSecret,
        redirect_uri: `${env.serverUrl}/api/auth/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      res.redirect(`${env.clientUrl}/login?error=oauth_token`);
      return;
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
      token_type?: string;
      scope?: string;
      id_token?: string;
    };

    if (!tokenJson.access_token) {
      res.redirect(`${env.clientUrl}/login?error=oauth_token`);
      return;
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );

    if (!profileRes.ok) {
      res.redirect(`${env.clientUrl}/login?error=oauth_profile`);
      return;
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.sub || !profile.email || !profile.email_verified) {
      res.redirect(`${env.clientUrl}/login?error=email_unverified`);
      return;
    }

    if (tokenJson.id_token) {
      try {
        const idParts = tokenJson.id_token.split(".");
        if (idParts.length === 3 && idParts[1]) {
          const claims = JSON.parse(
            Buffer.from(
              idParts[1].replace(/-/g, "+").replace(/_/g, "/"),
              "base64"
            ).toString("utf8")
          ) as { aud?: string; email_verified?: boolean };
          if (claims.aud !== env.googleClientId || !claims.email_verified) {
            res.redirect(`${env.clientUrl}/login?error=oauth_token`);
            return;
          }
        }
      } catch {
        res.redirect(`${env.clientUrl}/login?error=oauth_token`);
        return;
      }
    }

    if (parsedState.linkUserId && tokenJson.access_token) {
      try {
        await linkCustomerGoogleAccount(
          parsedState.linkUserId,
          {
            sub: profile.sub,
            email: profile.email,
            name: profile.name,
            picture: profile.picture,
          },
          {
            access_token: tokenJson.access_token,
            expires_in: tokenJson.expires_in,
            token_type: tokenJson.token_type,
            scope: tokenJson.scope,
            id_token: tokenJson.id_token,
          }
        );
        res.redirect(`${env.clientUrl}/account?linked=google`);
        return;
      } catch (err) {
        const msg = err instanceof HttpError ? err.message : "Could not link Google account.";
        res.redirect(`${env.clientUrl}/account?error=${encodeURIComponent(msg)}`);
        return;
      }
    }

    const normalizedEmail = profile.email.toLowerCase();
    const existingAccount = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: "google",
          providerAccountId: profile.sub,
        },
      },
      include: { user: true },
    });

    let user = existingAccount?.user ?? null;
    if (!user) {
      user = await prisma.user.upsert({
        where: { email: normalizedEmail },
        update: {
          emailVerified: new Date(),
          googleId: profile.sub,
          name: profile.name ?? undefined,
          image: profile.picture ?? undefined,
        },
        create: {
          email: normalizedEmail,
          emailVerified: new Date(),
          googleId: profile.sub,
          name: profile.name ?? "Valued Guest",
          image: profile.picture ?? null,
          role: UserRole.CUSTOMER,
        },
      });

      await prisma.account.create({
        data: {
          userId: user.id,
          type: "oauth",
          provider: "google",
          providerAccountId: profile.sub,
          access_token: tokenJson.access_token,
          expires_at: tokenJson.expires_in
            ? Math.floor(Date.now() / 1000) + tokenJson.expires_in
            : null,
          token_type: tokenJson.token_type ?? null,
          scope: tokenJson.scope ?? null,
          id_token: tokenJson.id_token ?? null,
        },
      });
    }

    if (!user.isActive) {
      res.redirect(`${env.clientUrl}/login?error=disabled`);
      return;
    }

    if (user.role === UserRole.ADMIN) {
      res.redirect(`${env.clientUrl}/admin/login?error=use_password`);
      return;
    }

    const session = await createCustomerSessionRecord(
      user.id,
      req.headers["user-agent"]
    );
    setSessionCookie(
      res,
      session.rawToken,
      session.expires,
      session.refreshToken,
      session.refreshExpires
    );

    const safeTarget = sanitizeClientRedirect(parsedState.redirectTo);
    res.redirect(`${env.clientUrl}${safeTarget}`);
  } catch (error) {
    console.error("[Google Callback Error]", error);
    res.redirect(`${env.clientUrl}/login?error=oauth_failed`);
  }
}

export function getMeHandler(req: AuthenticatedRequest, res: Response): void {
  res.json({ user: req.user ?? null });
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  if (rawToken || rawRefresh) {
    await revokeSessionByToken(rawToken, rawRefresh);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
}

export async function linkPhoneSendOtpHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const normalized = normalizeIndianPhone(String(req.body?.phone ?? ""));
  if (!normalized) {
    res.status(400).json({ error: "Enter a valid 10-digit Indian mobile number." });
    return;
  }
  try {
    const result = await sendCustomerOtp(normalized);
    res.json(result);
  } catch (error) {
    handleControllerError(res, error, "Unable to send OTP.");
  }
}

export async function linkPhoneVerifyHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const normalized = normalizeIndianPhone(String(req.body?.phone ?? ""));
  const code = String(req.body?.code ?? "").trim();
  if (!normalized || !/^\d{6}$/.test(code)) {
    res.status(400).json({ error: "Valid phone number and 6-digit OTP are required." });
    return;
  }
  try {
    const user = await linkCustomerPhoneWithOtp(req.user.id, normalized, code);
    res.json({ ok: true, user });
  } catch (error) {
    handleControllerError(res, error, "Unable to verify and link phone.");
  }
}

export async function sendSensitiveOtpHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  try {
    const result = await sendSensitiveOtpForUser(req.user.id);
    res.json(result);
  } catch (error) {
    handleControllerError(res, error, "Unable to send security OTP.");
  }
}

export async function changePhoneSendOldOtpHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  try {
    const result = await sendOldPhoneChangeOtp(req.user.id);
    res.json(result);
  } catch (error) {
    handleControllerError(res, error, "Unable to send verification OTP.");
  }
}

export async function changePhoneVerifyOldHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const code = String(req.body?.code ?? "").trim();
  if (!/^\d{6}$/.test(code)) {
    res.status(400).json({ error: "Enter the 6-digit OTP sent to your old number." });
    return;
  }
  try {
    const { stepUpToken, maskedOldPhone } = await verifyOldPhoneChangeOtp(
      req.user.id,
      code
    );
    res.cookie(PHONE_STEPUP_COOKIE, stepUpToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: env.isProduction,
      path: "/",
      maxAge: PHONE_STEPUP_TTL_MS,
    });
    res.json({ ok: true, maskedOldPhone, expiresInSeconds: 600 });
  } catch (error) {
    handleControllerError(res, error, "Could not verify old mobile OTP.");
  }
}

export async function changePhoneSendNewOtpHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const stepUpRaw = req.cookies?.[PHONE_STEPUP_COOKIE] as string | undefined;
  if (!stepUpRaw || !verifyStepUpToken(stepUpRaw, req.user.id)) {
    res.status(403).json({
      error: "Please verify your old mobile number first (10-minute security window expired).",
    });
    return;
  }

  const normalized = normalizeIndianPhone(String(req.body?.newPhone ?? ""));
  if (!normalized) {
    res.status(400).json({ error: "Enter a valid 10-digit Indian mobile number." });
    return;
  }
  try {
    const result = await sendNewPhoneChangeOtp(req.user.id, normalized);
    res.json(result);
  } catch (error) {
    handleControllerError(res, error, "Unable to send OTP to new number.");
  }
}

export async function changePhoneVerifyNewHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const stepUpRaw = req.cookies?.[PHONE_STEPUP_COOKIE] as string | undefined;
  if (!stepUpRaw || !verifyStepUpToken(stepUpRaw, req.user.id)) {
    res.status(403).json({
      error: "Security verification expired. Please re-verify your old mobile number.",
    });
    return;
  }

  const normalized = normalizeIndianPhone(String(req.body?.newPhone ?? ""));
  const code = String(req.body?.code ?? "").trim();
  if (!normalized || !/^\d{6}$/.test(code)) {
    res.status(400).json({ error: "Valid new mobile number and 6-digit OTP are required." });
    return;
  }

  try {
    const currentRawToken = req.cookies?.[SESSION_COOKIE_NAME] as
      | string
      | undefined;
    const result = await completePhoneChangeWithOtp(
      req.user.id,
      normalized,
      code,
      currentRawToken
    );
    res.clearCookie(PHONE_STEPUP_COOKIE, { path: "/" });
    res.json({ ok: true, ...result });
  } catch (error) {
    handleControllerError(res, error, "Could not update mobile number.");
  }
}

export async function listSessionsHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const currentRawToken = req.cookies?.[SESSION_COOKIE_NAME] as
    | string
    | undefined;
  const sessions = await listUserActiveSessions(req.user.id, currentRawToken);
  res.json({ ok: true, sessions });
}

export async function logoutAllHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const keepCurrent = Boolean(req.body?.keepCurrent);
  const currentRawToken = req.cookies?.[SESSION_COOKIE_NAME] as
    | string
    | undefined;
  const result = await revokeAllUserSessions(
    req.user.id,
    keepCurrent ? currentRawToken : undefined
  );
  if (!keepCurrent) {
    clearSessionCookie(res);
  }
  res.json({ ok: true, ...result });
}

export async function deleteAccountHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  try {
    const result = await deleteCustomerAccount(req.user.id);
    clearSessionCookie(res);
    res.json({ ok: true, ...result });
  } catch (error) {
    handleControllerError(res, error, "Unable to delete account.");
  }
}

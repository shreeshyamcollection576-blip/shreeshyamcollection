import { Prisma, UserRole } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import type { AuthUserSummary } from "../types/auth.types.js";
import {
  ACCESS_TOKEN_TTL_MS,
  ADMIN_ACCESS_TTL_MS,
  ADMIN_SESSION_TTL_MS,
  CUSTOMER_SESSION_TTL_MS,
  generateRefreshToken,
  generateSessionToken,
  hashSessionToken,
  signStepUpToken,
  verifySessionJwt,
} from "../utils/session.js";
import {
  generateSixDigitOtp,
  hashOtpCode,
  maskPhone,
  OTP_MAX_HOURLY_REQUESTS,
  OTP_MAX_VERIFY_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MS,
  verifyOtpHash,
} from "../utils/otp.js";
import {
  ADMIN_ACCOUNT_EMAIL,
  verifyHardcodedAdminCredentials,
} from "../utils/adminCredentials.js";
import { sendOtpSms } from "./sms.service.js";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public extra?: Record<string, unknown>
  ) {
    super(message);
  }
}

export interface ResolvedSessionResult {
  user: AuthUserSummary | null;
  rotated?: {
    rawToken: string;
    expires: Date;
    refreshToken: string;
    refreshExpires: Date;
  } | null;
  reuseDetected?: boolean;
}

export async function getSessionUserByToken(
  rawToken: string
): Promise<AuthUserSummary | null> {
  if (!rawToken) return null;
  let jwtClaims = null;
  if (rawToken.includes(".")) {
    jwtClaims = verifySessionJwt(rawToken);
    if (!jwtClaims) return null;
  }

  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { sessionToken: tokenHash },
    include: { user: true },
  });

  if (!session) return null;

  if (session.expires < new Date()) {
    await prisma.session
      .delete({ where: { id: session.id } })
      .catch(() => undefined);
    return null;
  }

  if (!session.user.isActive) return null;

  if (jwtClaims && jwtClaims.sub !== session.user.id) {
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    phone: session.user.phone,
    image: session.user.image,
    role: session.user.role,
  };
}

const ROTATION_GRACE_MS = 15_000;
const recentRefreshRotations = new Map<
  string,
  {
    rotatedAt: number;
    result: ResolvedSessionResult;
  }
>();
const inFlightRefreshRotations = new Map<
  string,
  Promise<ResolvedSessionResult>
>();

async function performRefreshRotation(
  refreshHash: string
): Promise<ResolvedSessionResult> {
  // Re-check 15s grace cache inside coalesced runner
  const cachedRotation = recentRefreshRotations.get(refreshHash);
  if (
    cachedRotation &&
    Date.now() - cachedRotation.rotatedAt <= ROTATION_GRACE_MS
  ) {
    return cachedRotation.result;
  }

  // Detect replayed / stolen previously-rotated refresh token
  const reusedSession = await prisma.session.findFirst({
    where: { previousRefreshHash: refreshHash },
    select: { userId: true },
  });
  if (reusedSession) {
    await prisma.session.deleteMany({ where: { userId: reusedSession.userId } });
    await prisma.adminAuditLog.create({
      data: {
        adminEmail: reusedSession.userId,
        action: "REFRESH_REUSE_REVOKED",
        entity: "Session",
        entityId: reusedSession.userId,
        summary:
          "Refresh token reuse detected; all sessions for this user were terminated.",
      },
    });
    return { user: null, rotated: null, reuseDetected: true };
  }

  const activeSession = await prisma.session.findFirst({
    where: { refreshTokenHash: refreshHash },
    include: { user: true },
  });

  if (!activeSession) return { user: null, rotated: null };

  if (activeSession.expires < new Date()) {
    await prisma.session
      .delete({ where: { id: activeSession.id } })
      .catch(() => undefined);
    return { user: null, rotated: null };
  }

  if (!activeSession.user.isActive) return { user: null, rotated: null };

  const accessTtlMs =
    activeSession.user.role === UserRole.ADMIN
      ? ADMIN_ACCESS_TTL_MS
      : ACCESS_TOKEN_TTL_MS;

  // Rotate Access JWT (1h for Admin, 15m for Customer) & Refresh Token cleanly
  const newAccessJwt = generateSessionToken({
    sub: activeSession.user.id,
    ttlMs: accessTtlMs,
  });
  const newAccessExpires = new Date(Date.now() + accessTtlMs);
  const newRefreshRaw = generateRefreshToken();
  const newRefreshHash = hashSessionToken(newRefreshRaw);

  await prisma.session.update({
    where: { id: activeSession.id },
    data: {
      sessionToken: hashSessionToken(newAccessJwt),
      previousRefreshHash: refreshHash,
      refreshTokenHash: newRefreshHash,
    },
  });

  const resolved: ResolvedSessionResult = {
    user: {
      id: activeSession.user.id,
      name: activeSession.user.name,
      email: activeSession.user.email,
      phone: activeSession.user.phone,
      image: activeSession.user.image,
      role: activeSession.user.role,
    },
    rotated: {
      rawToken: newAccessJwt,
      expires: newAccessExpires,
      refreshToken: newRefreshRaw,
      refreshExpires: activeSession.expires,
    },
  };

  recentRefreshRotations.set(refreshHash, {
    rotatedAt: Date.now(),
    result: resolved,
  });

  return resolved;
}

export async function resolveOrRotateSession(
  rawAccessToken?: string,
  rawRefreshToken?: string
): Promise<ResolvedSessionResult> {
  if (rawAccessToken) {
    const user = await getSessionUserByToken(rawAccessToken);
    if (user) {
      return { user, rotated: null };
    }
  }

  if (!rawRefreshToken) {
    return { user: null, rotated: null };
  }

  const refreshHash = hashSessionToken(rawRefreshToken);

  const cachedRotation = recentRefreshRotations.get(refreshHash);
  if (cachedRotation) {
    if (Date.now() - cachedRotation.rotatedAt <= ROTATION_GRACE_MS) {
      return cachedRotation.result;
    }
    recentRefreshRotations.delete(refreshHash);
  }

  const inFlight = inFlightRefreshRotations.get(refreshHash);
  if (inFlight) {
    return inFlight;
  }

  const promise = performRefreshRotation(refreshHash).finally(() => {
    inFlightRefreshRotations.delete(refreshHash);
  });
  inFlightRefreshRotations.set(refreshHash, promise);
  return promise;
}

export async function createCustomerSessionRecord(
  userId: string,
  userAgent?: string
) {
  const rawToken = generateSessionToken({
    sub: userId,
    ttlMs: ACCESS_TOKEN_TTL_MS,
  });
  const expires = new Date(Date.now() + ACCESS_TOKEN_TTL_MS);
  const refreshToken = generateRefreshToken();
  const refreshExpires = new Date(Date.now() + CUSTOMER_SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      sessionToken: hashSessionToken(rawToken),
      refreshTokenHash: hashSessionToken(refreshToken),
      userId,
      userAgent: userAgent?.slice(0, 180) ?? null,
      expires: refreshExpires,
    },
  });

  return { rawToken, expires, refreshToken, refreshExpires };
}

export async function revokeSessionByToken(
  rawToken?: string,
  rawRefreshToken?: string
): Promise<void> {
  const hashes = [
    rawToken ? hashSessionToken(rawToken) : null,
    rawRefreshToken ? hashSessionToken(rawRefreshToken) : null,
  ].filter(Boolean) as string[];

  if (hashes.length === 0) return;

  await prisma.session
    .deleteMany({
      where: {
        OR: [
          { sessionToken: { in: hashes } },
          { refreshTokenHash: { in: hashes } },
          { previousRefreshHash: { in: hashes } },
        ],
      },
    })
    .catch(() => undefined);
}

export async function sendCustomerOtp(normalizedPhone: string) {
  const now = new Date();
  const latestOtp = await prisma.otpVerification.findFirst({
    where: { phone: normalizedPhone },
    orderBy: { createdAt: "desc" },
  });

  if (latestOtp) {
    const secondsSinceLast = Math.floor(
      (now.getTime() - latestOtp.createdAt.getTime()) / 1000
    );
    if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
      const retryAfterSeconds = OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLast;
      throw new HttpError(
        429,
        `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
        { retryAfterSeconds }
      );
    }
  }

  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const hourlyCount = await prisma.otpVerification.count({
    where: {
      phone: normalizedPhone,
      createdAt: { gte: oneHourAgo },
    },
  });

  if (hourlyCount >= OTP_MAX_HOURLY_REQUESTS) {
    throw new HttpError(
      429,
      "Too many OTP requests for this number. Please try again after an hour."
    );
  }

  const code = generateSixDigitOtp();
  const codeHash = hashOtpCode(normalizedPhone, code);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  await prisma.otpVerification.create({
    data: {
      phone: normalizedPhone,
      codeHash,
      expiresAt,
    },
  });

  const smsResult = await sendOtpSms(normalizedPhone, code);

  return {
    ok: true,
    maskedPhone: maskPhone(normalizedPhone),
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    ...(smsResult.devOtpPreview
      ? { devOtpPreview: smsResult.devOtpPreview }
      : {}),
  };
}

export async function verifyAndConsumeOtp(
  normalizedPhone: string,
  code: string
) {
  const otpRecord = await prisma.otpVerification.findFirst({
    where: {
      phone: normalizedPhone,
      verifiedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    throw new HttpError(400, "No active OTP found. Please request a new OTP.");
  }

  if (otpRecord.expiresAt < new Date()) {
    throw new HttpError(400, "This OTP has expired. Please request a new one.");
  }

  if (otpRecord.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
    throw new HttpError(
      429,
      "Maximum verification attempts exceeded. Please request a new OTP."
    );
  }

  const isMatch = verifyOtpHash(normalizedPhone, code, otpRecord.codeHash);
  if (!isMatch) {
    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    const remaining = OTP_MAX_VERIFY_ATTEMPTS - (otpRecord.attempts + 1);
    throw new HttpError(
      400,
      remaining > 0
        ? `Incorrect OTP. ${remaining} attempt(s) remaining.`
        : "Incorrect OTP. Maximum attempts reached; request a new code."
    );
  }

  await prisma.otpVerification.update({
    where: { id: otpRecord.id },
    data: { verifiedAt: new Date() },
  });
}

export async function verifyCustomerOtp(normalizedPhone: string, code: string) {
  await verifyAndConsumeOtp(normalizedPhone, code);

  const user = await prisma.user.upsert({
    where: { phone: normalizedPhone },
    update: { phoneVerified: new Date() },
    create: {
      phone: normalizedPhone,
      phoneVerified: new Date(),
      role: UserRole.CUSTOMER,
    },
  });

  if (!user.isActive) {
    throw new HttpError(
      403,
      "This account is disabled. Please contact support."
    );
  }

  if (user.role === UserRole.ADMIN) {
    throw new HttpError(
      403,
      "Admin must sign in using ID and Password at /admin/login."
    );
  }

  const session = await createCustomerSessionRecord(user.id);

  return {
    session,
    needsRegistration: !user.name,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      image: user.image,
      role: user.role,
    },
  };
}

export async function completeCustomerRegistration(
  userId: string,
  payload: { name: string; email?: string; subscribeNewsletter: boolean }
) {
  if (payload.email) {
    const existingWithEmail = await prisma.user.findUnique({
      where: { email: payload.email },
      select: { id: true },
    });
    if (existingWithEmail && existingWithEmail.id !== userId) {
      throw new HttpError(
        409,
        "This email is already linked to another account. Please sign in with Google or use another email."
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      name: payload.name,
      ...(payload.email ? { email: payload.email } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
      role: true,
    },
  });

  if (payload.subscribeNewsletter && payload.email) {
    await prisma.newsletterSubscriber.upsert({
      where: { email: payload.email },
      update: { isSubscribed: true },
      create: {
        email: payload.email,
        isSubscribed: true,
        source: "registration",
      },
    });
  }

  return updated;
}

export async function authenticateSingleAdmin(
  adminId: string,
  password: string
) {
  const isValid = verifyHardcodedAdminCredentials(adminId, password);
  if (!isValid) {
    throw new HttpError(401, "Invalid Admin ID or Password.");
  }

  const refreshExpires = new Date(Date.now() + ADMIN_SESSION_TTL_MS);
  const accessExpires = new Date(Date.now() + ADMIN_ACCESS_TTL_MS);

  const adminUser = await prisma.$transaction(async (tx) => {
    const admin = await tx.user.upsert({
      where: { email: ADMIN_ACCOUNT_EMAIL },
      update: {
        role: UserRole.ADMIN,
        isActive: true,
        name: "Shree Shyam Admin",
      },
      create: {
        email: ADMIN_ACCOUNT_EMAIL,
        emailVerified: new Date(),
        name: "Shree Shyam Admin",
        role: UserRole.ADMIN,
        isActive: true,
      },
    });

    const rawToken = generateSessionToken({
      sub: admin.id,
      ttlMs: ADMIN_ACCESS_TTL_MS,
    });
    const refreshToken = generateRefreshToken();

    // Enforce exclusive single-person session: revoke all previous admin sessions
    await tx.session.deleteMany({
      where: { userId: admin.id },
    });

    await tx.session.create({
      data: {
        sessionToken: hashSessionToken(rawToken),
        refreshTokenHash: hashSessionToken(refreshToken),
        userId: admin.id,
        expires: refreshExpires,
      },
    });

    return { admin, rawToken, refreshToken };
  });

  return {
    session: {
      rawToken: adminUser.rawToken,
      expires: accessExpires,
      refreshToken: adminUser.refreshToken,
      refreshExpires,
    },
    user: {
      id: adminUser.admin.id,
      name: adminUser.admin.name,
      email: adminUser.admin.email,
      phone: adminUser.admin.phone,
      image: adminUser.admin.image,
      role: adminUser.admin.role,
    },
  };
}

async function mergeCustomerRecords(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  targetUserId: string,
  sourceUserId: string
) {
  await tx.order.updateMany({
    where: { userId: sourceUserId },
    data: { userId: targetUserId },
  });
  await tx.address.updateMany({
    where: { userId: sourceUserId },
    data: { userId: targetUserId },
  });
  await tx.activityLog.updateMany({
    where: { userId: sourceUserId },
    data: { userId: targetUserId },
  });
  // Avoid unique constraint collisions for wishlist & reviews
  const existingWishlist = await tx.wishlistItem.findMany({
    where: { userId: targetUserId },
    select: { productId: true },
  });
  const ownedWishIds = existingWishlist.map((w) => w.productId);
  await tx.wishlistItem.updateMany({
    where: {
      userId: sourceUserId,
      ...(ownedWishIds.length > 0 ? { productId: { notIn: ownedWishIds } } : {}),
    },
    data: { userId: targetUserId },
  });
  await tx.wishlistItem.deleteMany({ where: { userId: sourceUserId } });
  await tx.user.delete({ where: { id: sourceUserId } });
}

export async function linkCustomerPhoneWithOtp(
  userId: string,
  normalizedPhone: string,
  code: string
) {
  const currentUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!currentUser) throw new HttpError(404, "Account not found.");

  if (currentUser.phone) {
    throw new HttpError(
      400,
      "Use the 2-step Change Mobile flow to replace your existing verified number."
    );
  }

  const existingOwner = await prisma.user.findUnique({
    where: { phone: normalizedPhone },
    select: { id: true },
  });
  if (existingOwner && existingOwner.id !== userId) {
    throw new HttpError(
      409,
      "This mobile number is already registered to another account."
    );
  }

  await verifyAndConsumeOtp(normalizedPhone, code);

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { phone: normalizedPhone, phoneVerified: new Date() },
      select: { id: true, name: true, email: true, phone: true, image: true, role: true },
    });

    await prisma.adminAuditLog.create({
      data: {
        adminEmail: currentUser.email ?? currentUser.id,
        action: "LINK_PHONE",
        entity: "User",
        entityId: userId,
        summary: `Customer linked verified phone ${maskPhone(normalizedPhone)}`,
      },
    });

    return updated;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new HttpError(
        409,
        "This mobile number was just claimed by another account."
      );
    }
    throw err;
  }
}

export async function sendOldPhoneChangeOtp(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  if (!user?.phone) {
    throw new HttpError(
      400,
      "No current mobile number on account. Use Add Mobile Number instead."
    );
  }
  return sendCustomerOtp(user.phone);
}

export async function verifyOldPhoneChangeOtp(userId: string, code: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  if (!user?.phone) {
    throw new HttpError(400, "No current mobile number on account.");
  }
  await verifyAndConsumeOtp(user.phone, code);
  const stepUpToken = signStepUpToken(userId, user.phone);
  return { stepUpToken, maskedOldPhone: maskPhone(user.phone) };
}

export async function sendNewPhoneChangeOtp(
  userId: string,
  normalizedNewPhone: string
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  if (!user?.phone) {
    throw new HttpError(400, "No current mobile number on account.");
  }
  if (user.phone === normalizedNewPhone) {
    throw new HttpError(400, "New mobile number must be different from your current number.");
  }
  const existingOwner = await prisma.user.findUnique({
    where: { phone: normalizedNewPhone },
    select: { id: true },
  });
  if (existingOwner && existingOwner.id !== userId) {
    throw new HttpError(
      409,
      "This mobile number is already registered with another account."
    );
  }
  return sendCustomerOtp(normalizedNewPhone);
}

export async function completePhoneChangeWithOtp(
  userId: string,
  normalizedNewPhone: string,
  newOtpCode: string,
  currentRawSessionToken?: string
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, phone: true, email: true },
  });
  if (!user?.phone) {
    throw new HttpError(400, "No current mobile number on account.");
  }
  if (user.phone === normalizedNewPhone) {
    throw new HttpError(400, "New mobile number must be different.");
  }

  const existingOwner = await prisma.user.findUnique({
    where: { phone: normalizedNewPhone },
    select: { id: true },
  });
  if (existingOwner && existingOwner.id !== userId) {
    throw new HttpError(
      409,
      "This mobile number is already registered with another account."
    );
  }

  await verifyAndConsumeOtp(normalizedNewPhone, newOtpCode);

  const currentHash = currentRawSessionToken
    ? hashSessionToken(currentRawSessionToken)
    : null;
  const oldPhoneMasked = maskPhone(user.phone);
  const newPhoneMasked = maskPhone(normalizedNewPhone);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { phone: normalizedNewPhone, phoneVerified: new Date() },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          role: true,
        },
      });

      const revoked = await tx.session.deleteMany({
        where: {
          userId,
          ...(currentHash ? { sessionToken: { not: currentHash } } : {}),
        },
      });

      await tx.adminAuditLog.create({
        data: {
          adminEmail: user.email ?? userId,
          action: "PHONE_CHANGED",
          entity: "User",
          entityId: userId,
          summary: `Phone changed (${oldPhoneMasked} -> ${newPhoneMasked}); ${revoked.count} other session(s) signed out`,
        },
      });

      return { user: updated, revokedOtherSessions: revoked.count };
    });

    console.info(
      `[Shree Shyam Security] Notify old phone ${oldPhoneMasked} & email ${
        user.email ?? "none"
      }: Mobile number updated to ${newPhoneMasked}.`
    );

    return result;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new HttpError(
        409,
        "This mobile number was just claimed by another account."
      );
    }
    throw err;
  }
}

export async function listUserActiveSessions(
  userId: string,
  currentRawToken?: string
) {
  const currentHash = currentRawToken ? hashSessionToken(currentRawToken) : null;
  const rows = await prisma.session.findMany({
    where: { userId, expires: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      sessionToken: true,
      userAgent: true,
      createdAt: true,
      expires: true,
    },
  });

  return rows.map((s) => ({
    id: s.id,
    userAgent: s.userAgent ?? "Web Browser",
    createdAt: s.createdAt,
    expires: s.expires,
    isCurrent: Boolean(currentHash && s.sessionToken === currentHash),
  }));
}

export async function revokeAllUserSessions(
  userId: string,
  keepCurrentRawToken?: string
) {
  const keepHash = keepCurrentRawToken
    ? hashSessionToken(keepCurrentRawToken)
    : null;
  const res = await prisma.session.deleteMany({
    where: {
      userId,
      ...(keepHash ? { sessionToken: { not: keepHash } } : {}),
    },
  });
  return { revokedCount: res.count };
}

export async function deleteCustomerAccount(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, email: true, phone: true },
  });
  if (!user) throw new HttpError(404, "Account not found.");
  if (user.role === UserRole.ADMIN) {
    throw new HttpError(403, "Admin account cannot be self-deleted.");
  }

  // Retain tax/order records anonymized by deleting PII and revoking sessions
  await prisma.$transaction(async (tx) => {
    await tx.session.deleteMany({ where: { userId } });
    await tx.address.deleteMany({ where: { userId } });
    await tx.wishlistItem.deleteMany({ where: { userId } });
    await tx.activityLog.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.user.update({
      where: { id: userId },
      data: {
        name: "Deleted Customer",
        email: null,
        phone: null,
        googleId: null,
        image: null,
        isActive: false,
      },
    });
    await tx.adminAuditLog.create({
      data: {
        adminEmail: user.email ?? maskPhone(user.phone ?? userId),
        action: "ACCOUNT_DELETED",
        entity: "User",
        entityId: userId,
        summary: `Customer deleted/anonymized account per DPDP request`,
      },
    });
  });

  return { deleted: true };
}

export async function linkCustomerGoogleAccount(
  userId: string,
  profile: { sub: string; email: string; name?: string; picture?: string },
  tokenJson: {
    access_token: string;
    expires_in?: number;
    token_type?: string;
    scope?: string;
    id_token?: string;
  }
) {
  const normalizedEmail = profile.email.toLowerCase();
  const currentUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!currentUser) throw new HttpError(404, "Account not found.");

  const existingGoogleAccount = await prisma.account.findUnique({
    where: {
      provider_providerAccountId: {
        provider: "google",
        providerAccountId: profile.sub,
      },
    },
  });
  if (existingGoogleAccount && existingGoogleAccount.userId !== userId) {
    throw new HttpError(
      409,
      "This Google account is already linked to a different profile."
    );
  }

  const existingEmailOwner = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingEmailOwner && existingEmailOwner.id !== userId) {
    if (
      existingEmailOwner.role === UserRole.ADMIN ||
      existingEmailOwner.phone
    ) {
      throw new HttpError(
        409,
        "This email is already linked to another mobile/admin account."
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existingEmailOwner.id },
        data: { email: null, googleId: null },
      });
      await mergeCustomerRecords(tx, userId, existingEmailOwner.id);
    });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      email: normalizedEmail,
      emailVerified: new Date(),
      googleId: profile.sub,
      name: currentUser.name ?? profile.name ?? undefined,
      image: currentUser.image ?? profile.picture ?? undefined,
    },
  });

  if (!existingGoogleAccount) {
    await prisma.account.create({
      data: {
        userId,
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
}

export async function sendSensitiveOtpForUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  if (!user?.phone) {
    throw new HttpError(
      400,
      "Please verify a mobile number on your account first."
    );
  }
  return sendCustomerOtp(user.phone);
}

export async function verifySensitiveOtpForUser(userId: string, code: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });
  if (!user?.phone) {
    return false;
  }
  if (!/^\d{6}$/.test(code.trim())) {
    throw new HttpError(
      400,
      "Enter the 6-digit OTP sent to your registered mobile number."
    );
  }
  await verifyAndConsumeOtp(user.phone, code.trim());
  return true;
}

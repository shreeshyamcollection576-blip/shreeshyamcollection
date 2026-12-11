import type { NextFunction, Response } from "express";
import { UserRole } from "../generated/prisma/client.js";
import type { AuthenticatedRequest } from "../types/auth.types.js";
import {
  clearSessionCookie,
  REFRESH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  setSessionCookie,
} from "../utils/session.js";
import { resolveOrRotateSession } from "../services/auth.service.js";

async function authenticateRequest(
  req: AuthenticatedRequest,
  res: Response
) {
  const rawAccess = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const resolved = await resolveOrRotateSession(rawAccess, rawRefresh);

  if (resolved.reuseDetected) {
    clearSessionCookie(res);
    return null;
  }

  if (resolved.rotated) {
    setSessionCookie(
      res,
      resolved.rotated.rawToken,
      resolved.rotated.expires,
      resolved.rotated.refreshToken,
      resolved.rotated.refreshExpires
    );
  }

  return resolved.user;
}

export async function attachSessionUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    req.user = (await authenticateRequest(req, res)) ?? undefined;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await authenticateRequest(req, res);
    if (!user) {
      res.status(401).json({ error: "Session expired or invalid." });
      return;
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireAuth(req, res, async () => {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      res.status(403).json({ error: "Admin privileges required." });
      return;
    }
    next();
  });
}

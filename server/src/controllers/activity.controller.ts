import type { Response } from "express";
import { ActivityAction } from "../generated/prisma/client.js";
import type { AuthenticatedRequest } from "../types/auth.types.js";
import {
  getCustomerInsights,
  recordCustomerActivity,
} from "../services/activity.service.js";

export async function recordActivityHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.json({ ok: true, tracked: false });
    return;
  }

  const productId =
    typeof req.body?.productId === "string" ? req.body.productId : "";
  const actionRaw =
    typeof req.body?.action === "string" ? req.body.action.toUpperCase() : "";

  if (
    !productId ||
    !Object.values(ActivityAction).includes(actionRaw as ActivityAction)
  ) {
    res.status(400).json({ error: "Valid productId and action are required." });
    return;
  }

  await recordCustomerActivity(req.user.id, productId, actionRaw as ActivityAction);
  res.json({ ok: true, tracked: true });
}

export async function getAccountInsightsHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const insights = await getCustomerInsights(req.user.id);
  res.json({ ok: true, ...insights });
}

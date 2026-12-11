import { Router } from "express";
import {
  attachSessionUser,
  requireAuth,
} from "../middleware/auth.middleware.js";
import {
  getAccountInsightsHandler,
  recordActivityHandler,
} from "../controllers/activity.controller.js";

const router = Router();

router.post("/activity", attachSessionUser, recordActivityHandler);
router.get("/account/insights", requireAuth, getAccountInsightsHandler);

export default router;

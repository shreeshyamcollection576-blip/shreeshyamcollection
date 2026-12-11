import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import catalogRoutes from "./catalog.routes.js";
import orderRoutes from "./order.routes.js";
import activityRoutes from "./activity.routes.js";
import adminRoutes from "./admin.routes.js";
import { razorpayWebhookHandler } from "../controllers/order.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.use(healthRoutes);
router.use("/auth", authRoutes);
router.use(catalogRoutes);
router.use(activityRoutes);
router.use("/orders", orderRoutes);
router.post("/payments/razorpay/webhook", razorpayWebhookHandler);
router.use("/admin", requireAdmin, adminRoutes);

export default router;

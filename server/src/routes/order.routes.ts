import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  createOrderHandler,
  deleteMyAddressHandler,
  getMyOrdersHandler,
  getOrderByNumberHandler,
  updateMyAddressHandler,
} from "../controllers/order.controller.js";

const router = Router();

router.get("/my", requireAuth, getMyOrdersHandler);
router.patch("/addresses/:id", requireAuth, updateMyAddressHandler);
router.delete("/addresses/:id", requireAuth, deleteMyAddressHandler);
router.post("/", requireAuth, createOrderHandler);
router.get("/:orderNumber", requireAuth, getOrderByNumberHandler);

export default router;

import type { Response } from "express";
import type { AuthenticatedRequest } from "../types/auth.types.js";
import {
  deleteCustomerAddressWithOtp,
  getOrderByNumber,
  listCustomerOrdersAndAddresses,
  placeCustomerOrder,
  processRazorpayWebhook,
  updateCustomerAddressWithOtp,
} from "../services/order.service.js";

export async function createOrderHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ error: "Please sign in to place your order." });
    return;
  }

  try {
    const body = req.body ?? {};
    const idempotencyKey =
      typeof req.headers["idempotency-key"] === "string"
        ? req.headers["idempotency-key"]
        : body.idempotencyKey
        ? String(body.idempotencyKey)
        : undefined;
    const paymentChoice = body.paymentChoice === "UPI" ? "UPI" : "COD";
    const order = await placeCustomerOrder({
      userId: req.user.id,
      idempotencyKey,
      address: body.address ?? {},
      paymentChoice,
      upiId: body.upiId ? String(body.upiId) : undefined,
      razorpayOrderId: body.razorpayOrderId
        ? String(body.razorpayOrderId)
        : undefined,
      razorpayPaymentId: body.razorpayPaymentId
        ? String(body.razorpayPaymentId)
        : undefined,
      razorpaySignature: body.razorpaySignature
        ? String(body.razorpaySignature)
        : undefined,
      paymentFailed: Boolean(body.paymentFailed),
      couponCode: body.couponCode ? String(body.couponCode) : undefined,
      notes: body.notes ? String(body.notes) : undefined,
      items: Array.isArray(body.items) ? body.items : [],
    });

    res.status(201).json({ ok: true, order });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not place order.";
    res.status(400).json({ error: message });
  }
}

export async function getMyOrdersHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const data = await listCustomerOrdersAndAddresses(req.user.id);
  res.json({ ok: true, ...data });
}

export async function updateMyAddressHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const addressId = typeof req.params.id === "string" ? req.params.id : "";
  try {
    const body = req.body ?? {};
    const address = await updateCustomerAddressWithOtp(
      req.user.id,
      addressId,
      body.address ?? body,
      body.otpCode ? String(body.otpCode) : undefined
    );
    res.json({ ok: true, address });
  } catch (error) {
    const status =
      typeof (error as { status?: number })?.status === "number"
        ? (error as { status: number }).status
        : 400;
    const message =
      error instanceof Error ? error.message : "Could not update address.";
    res.status(status).json({ error: message });
  }
}

export async function deleteMyAddressHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const addressId = typeof req.params.id === "string" ? req.params.id : "";
  try {
    const otpCode =
      typeof req.body?.otpCode === "string"
        ? req.body.otpCode
        : typeof req.query.otpCode === "string"
        ? req.query.otpCode
        : undefined;
    const result = await deleteCustomerAddressWithOtp(
      req.user.id,
      addressId,
      otpCode
    );
    res.json({ ok: true, ...result });
  } catch (error) {
    const status =
      typeof (error as { status?: number })?.status === "number"
        ? (error as { status: number }).status
        : 400;
    const message =
      error instanceof Error ? error.message : "Could not delete address.";
    res.status(status).json({ error: message });
  }
}

export async function getOrderByNumberHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const orderNumber =
    typeof req.params.orderNumber === "string" ? req.params.orderNumber : "";
  const order = await getOrderByNumber(orderNumber, {
    id: req.user.id,
    role: req.user.role,
  });
  if (!order) {
    res.status(404).json({ error: "Order not found." });
    return;
  }
  res.json({ ok: true, order });
}

export async function razorpayWebhookHandler(
  req: AuthenticatedRequest,
  res: Response
) {
  const sig =
    typeof req.headers["x-razorpay-signature"] === "string"
      ? req.headers["x-razorpay-signature"]
      : "";
  if (!sig) {
    res.status(400).json({ error: "Missing Razorpay webhook signature." });
    return;
  }
  try {
    const rawBody = JSON.stringify(req.body ?? {});
    const result = await processRazorpayWebhook(rawBody, sig);
    res.json({ ok: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid webhook signature.";
    res.status(401).json({ error: message });
  }
}

import crypto from "node:crypto";
import {
  ActivityAction,
  DiscountType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { rupeesToPaise } from "../utils/money.js";
import { verifySensitiveOtpForUser } from "./auth.service.js";

export interface CheckoutAddressInput {
  fullName: string;
  phone: string;
  email?: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface CheckoutOrderItemInput {
  productId: string;
  variantId?: string;
  size: string;
  colorName: string;
  quantity: number;
}

export interface PlaceOrderInput {
  userId?: string;
  idempotencyKey?: string;
  address: CheckoutAddressInput;
  paymentChoice: "UPI" | "COD";
  upiId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  paymentFailed?: boolean;
  couponCode?: string;
  notes?: string;
  items: CheckoutOrderItemInput[];
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  return phone.trim();
}

export async function placeCustomerOrder(input: PlaceOrderInput) {
  if (!input.userId) {
    throw new Error("Please sign in before placing an order.");
  }
  if (!input.items || input.items.length === 0) {
    throw new Error("Your shopping bag is empty.");
  }

  const addr = input.address;
  if (
    !addr.fullName?.trim() ||
    !addr.phone?.trim() ||
    !addr.line1?.trim() ||
    !addr.city?.trim() ||
    !addr.state?.trim() ||
    !addr.pincode?.trim()
  ) {
    throw new Error(
      "Full name, phone, address line, city, state, and pincode are required."
    );
  }

  const normalizedPhone = normalizePhone(addr.phone);
  const cleanEmail = addr.email?.trim().toLowerCase() || null;
  const resolvedUserId = input.userId;

  const cleanIdempotencyKey = input.idempotencyKey?.trim() || null;
  if (cleanIdempotencyKey) {
    const existingDuplicate = await prisma.order.findFirst({
      where: { userId: resolvedUserId, idempotencyKey: cleanIdempotencyKey },
      include: { items: true, payments: true },
    });
    if (existingDuplicate) {
      return existingDuplicate;
    }
  }

  const settings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });
  const freeShippingPaise = settings?.freeShippingPaise ?? rupeesToPaise(999);
  const codEnabled = settings?.codEnabled ?? true;

  if (input.paymentChoice === "COD" && !codEnabled) {
    throw new Error("Cash on Delivery is currently disabled by store settings.");
  }

  const resolvedLines: Array<{
    productId: string;
    variantId: string | null;
    productTitle: string;
    sku: string;
    size: string;
    colorName: string;
    imageUrl: string | null;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }> = [];

  for (const item of input.items) {
    const qty = Math.max(1, Math.min(20, Math.round(Number(item.quantity) || 1)));
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: item.productId }, { slug: item.productId }],
        isActive: true,
      },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
        variants: {
          where: { isActive: true },
          include: { inventory: true },
        },
      },
    });

    if (!product) {
      throw new Error("One of the products in your bag is no longer available.");
    }

    const matchedVariant =
      product.variants.find((v) => v.id === item.variantId) ??
      product.variants.find(
        (v) =>
          v.size.toLowerCase() === item.size.toLowerCase() &&
          v.colorName.toLowerCase() === item.colorName.toLowerCase()
      ) ??
      product.variants[0];

    const unitPricePaise =
      matchedVariant?.priceOverridePaise ?? product.basePricePaise;

    resolvedLines.push({
      productId: product.id,
      variantId: matchedVariant?.id ?? null,
      productTitle: product.title,
      sku: matchedVariant?.sku ?? product.slug.toUpperCase(),
      size: item.size || matchedVariant?.size || "Free Size",
      colorName: item.colorName || matchedVariant?.colorName || "Classic",
      imageUrl: product.images[0]?.url ?? null,
      unitPricePaise,
      quantity: qty,
      lineTotalPaise: unitPricePaise * qty,
    });
  }

  const subtotalPaise = resolvedLines.reduce((acc, l) => acc + l.lineTotalPaise, 0);

  let discountPaise = 0;
  let couponId: string | null = null;
  let appliedCouponCode: string | null = null;

  if (input.couponCode?.trim()) {
    const code = input.couponCode.trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (coupon && coupon.isActive && subtotalPaise >= coupon.minOrderPaise) {
      if (coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit) {
        if (coupon.discountType === DiscountType.PERCENTAGE) {
          discountPaise = Math.round((subtotalPaise * coupon.discountValue) / 100);
          if (coupon.maxDiscountPaise) {
            discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
          }
        } else {
          discountPaise = rupeesToPaise(coupon.discountValue);
        }
        discountPaise = Math.min(discountPaise, subtotalPaise);
        couponId = coupon.id;
        appliedCouponCode = coupon.code;
      }
    }
  }

  const netMerchandise = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise =
    netMerchandise >= freeShippingPaise ? 0 : rupeesToPaise(99);
  const totalPaise = netMerchandise + shippingPaise;

  const isUpi = input.paymentChoice === "UPI";
  const paymentMethod = isUpi ? PaymentMethod.RAZORPAY : PaymentMethod.COD;

  let isVerifiedPaid = false;
  if (
    isUpi &&
    !input.paymentFailed &&
    input.razorpayOrderId &&
    input.razorpayPaymentId &&
    input.razorpaySignature &&
    env.razorpayKeySecret
  ) {
    const expectedSig = crypto
      .createHmac("sha256", env.razorpayKeySecret)
      .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
      .digest("hex");
    const a = Buffer.from(input.razorpaySignature, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    isVerifiedPaid = a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  const orderStatus = input.paymentFailed
    ? OrderStatus.CANCELLED
    : isVerifiedPaid
    ? OrderStatus.CONFIRMED
    : OrderStatus.PENDING;

  const paymentStatus = input.paymentFailed
    ? PaymentStatus.FAILED
    : isVerifiedPaid
    ? PaymentStatus.CAPTURED
    : PaymentStatus.CREATED;

  const orderNumber = `SSC-${new Date().getFullYear()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  const addressSnapshot = {
    fullName: addr.fullName.trim(),
    phone: normalizedPhone,
    email: cleanEmail,
    line1: addr.line1.trim(),
    line2: addr.line2?.trim() || "",
    landmark: addr.landmark?.trim() || "",
    city: addr.city.trim(),
    state: addr.state.trim(),
    pincode: addr.pincode.trim(),
  };

  const createdOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: resolvedUserId,
        idempotencyKey: cleanIdempotencyKey,
        addressSnapshot,
        status: orderStatus,
        paymentMethod,
        subtotalPaise,
        discountPaise,
        shippingPaise,
        totalPaise,
        couponId,
        couponCode: appliedCouponCode,
        notes: input.notes?.trim() || null,
        items: {
          create: resolvedLines.map((line) => ({
            variantId: line.variantId,
            productTitle: line.productTitle,
            sku: line.sku,
            size: line.size,
            colorName: line.colorName,
            imageUrl: line.imageUrl,
            unitPricePaise: line.unitPricePaise,
            quantity: line.quantity,
            lineTotalPaise: line.lineTotalPaise,
          })),
        },
        payments: {
          create: {
            provider: paymentMethod,
            razorpayOrderId: input.razorpayOrderId ?? null,
            razorpayPaymentId: input.razorpayPaymentId ?? null,
            razorpaySignature: input.razorpaySignature ?? null,
            amountPaise: totalPaise,
            currency: "INR",
            status: paymentStatus,
            metadata: {
              paymentModeLabel: isUpi ? "UPI" : "COD",
              upiId: isUpi ? input.upiId?.trim() || "UPI Checkout" : null,
            },
          },
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    for (const line of resolvedLines) {
      await tx.activityLog.create({
        data: {
          userId: resolvedUserId,
          productId: line.productId,
          action: ActivityAction.PURCHASED,
        },
      });
      if (line.variantId) {
        const inv = await tx.inventory.findUnique({
          where: { variantId: line.variantId },
        });
        if (inv) {
          await tx.inventory.update({
            where: { variantId: line.variantId },
            data: { stockQty: Math.max(0, inv.stockQty - line.quantity) },
          });
        }
      }
    }

    if (couponId) {
      await tx.coupon.update({
        where: { id: couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    // Backfill customer profile name/phone if missing & persist shipping address
    const customer = await tx.user.findUnique({
      where: { id: resolvedUserId },
      select: { name: true, phone: true },
    });
    if (customer && (!customer.name || customer.name === "Valued Guest")) {
      await tx.user.update({
        where: { id: resolvedUserId },
        data: { name: addr.fullName.trim() },
      });
    }
    if (customer && !customer.phone) {
      const phoneTaken = await tx.user.findUnique({
        where: { phone: normalizedPhone },
        select: { id: true },
      });
      if (!phoneTaken) {
        await tx.user.update({
          where: { id: resolvedUserId },
          data: { phone: normalizedPhone },
        });
      }
    }

    const existingAddr = await tx.address.findFirst({
      where: {
        userId: resolvedUserId,
        line1: addr.line1.trim(),
        pincode: addr.pincode.trim(),
      },
    });
    if (!existingAddr) {
      await tx.address.create({
        data: {
          userId: resolvedUserId,
          fullName: addr.fullName.trim(),
          phone: normalizedPhone,
          line1: addr.line1.trim(),
          line2: addr.line2?.trim() || null,
          landmark: addr.landmark?.trim() || null,
          city: addr.city.trim(),
          state: addr.state.trim(),
          pincode: addr.pincode.trim(),
          isDefault: true,
        },
      });
    }

    return order;
  });

  return createdOrder;
}

export async function listCustomerOrdersAndAddresses(userId: string) {
  const [rawOrders, addresses] = await Promise.all([
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: {
            variant: {
              select: {
                product: { select: { slug: true } },
              },
            },
          },
        },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const orders = rawOrders.map((o) => ({
    ...o,
    items: o.items.map((it) => ({
      ...it,
      productSlug: it.variant?.product?.slug ?? undefined,
    })),
  }));

  return { orders, addresses };
}

export async function updateCustomerAddressWithOtp(
  userId: string,
  addressId: string,
  input: Partial<CheckoutAddressInput>,
  otpCode?: string
) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
  if (!existing) throw new Error("Saved address not found.");

  await verifySensitiveOtpForUser(userId, otpCode ?? "");

  return prisma.address.update({
    where: { id: addressId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
      ...(input.phone !== undefined ? { phone: normalizePhone(input.phone) } : {}),
      ...(input.line1 !== undefined ? { line1: input.line1.trim() } : {}),
      ...(input.line2 !== undefined ? { line2: input.line2?.trim() || null } : {}),
      ...(input.landmark !== undefined
        ? { landmark: input.landmark?.trim() || null }
        : {}),
      ...(input.city !== undefined ? { city: input.city.trim() } : {}),
      ...(input.state !== undefined ? { state: input.state.trim() } : {}),
      ...(input.pincode !== undefined ? { pincode: input.pincode.trim() } : {}),
    },
  });
}

export async function deleteCustomerAddressWithOtp(
  userId: string,
  addressId: string,
  otpCode?: string
) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
  if (!existing) throw new Error("Saved address not found.");

  await verifySensitiveOtpForUser(userId, otpCode ?? "");
  await prisma.address.delete({ where: { id: addressId } });
  return { deleted: true };
}

export async function getOrderByNumber(
  orderNumber: string,
  requester: { id: string; role: UserRole }
) {
  return prisma.order.findFirst({
    where: {
      orderNumber,
      ...(requester.role === UserRole.ADMIN ? {} : { userId: requester.id }),
    },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

export async function processRazorpayWebhook(
  rawBody: string,
  signatureHeader: string
) {
  const secret = env.razorpayWebhookSecret || env.razorpayKeySecret;
  if (!secret) {
    throw new Error("Razorpay webhook secret is not configured.");
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(signatureHeader, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error("Invalid Razorpay webhook signature.");
  }

  const event = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          status?: string;
        };
      };
    };
  };

  const razorpayOrderId = event.payload?.payment?.entity?.order_id;
  const razorpayPaymentId = event.payload?.payment?.entity?.id;
  if (!razorpayOrderId) return { handled: false };

  const paymentRow = await prisma.payment.findUnique({
    where: { razorpayOrderId },
  });
  if (!paymentRow) return { handled: false };

  if (event.event === "payment.captured") {
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: paymentRow.id },
        data: {
          status: PaymentStatus.CAPTURED,
          ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
        },
      }),
      prisma.order.update({
        where: { id: paymentRow.orderId },
        data: { status: OrderStatus.CONFIRMED },
      }),
    ]);
    return { handled: true, status: "CAPTURED" };
  }

  if (event.event === "payment.failed") {
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: paymentRow.id },
        data: { status: PaymentStatus.FAILED },
      }),
      prisma.order.update({
        where: { id: paymentRow.orderId },
        data: { status: OrderStatus.CANCELLED },
      }),
    ]);
    return { handled: true, status: "FAILED" };
  }

  return { handled: false };
}

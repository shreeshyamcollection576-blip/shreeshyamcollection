"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Banknote,
  MapPin,
  PackageCheck,
  Phone,
  Plus,
  Search,
  Smartphone,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import {
  adminApi,
  type AdminCouponRow,
  type AdminCustomerRow,
  type AdminOrderRow,
  type AdminReviewRow,
  type AdminSubscriberRow,
} from "@/services/admin.service";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURN_REQUESTED",
  "REFUNDED",
];

export function AdminCouponsSubscribersPanel({
  coupons,
  subscribers,
  onRefresh,
  onNotify,
}: {
  coupons: AdminCouponRow[];
  subscribers: AdminSubscriberRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FLAT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrderRupees, setMinOrderRupees] = useState(1499);
  const [description, setDescription] = useState("");

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createCoupon({
        code,
        discountType,
        discountValue,
        minOrderRupees,
        description,
      });
      setCode("");
      setDescription("");
      onNotify(`Created coupon ${code.toUpperCase()}`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", true);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="card-surface p-5 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-espresso">
          Coupons &amp; Festive Offers
        </h3>

        <form onSubmit={createCoupon} className="grid grid-cols-2 gap-2.5 text-xs">
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code (e.g. FESTIVE15)"
            className="px-3 py-2 rounded-xl border border-hairline uppercase"
          />
          <select
            value={discountType}
            onChange={(e) =>
              setDiscountType(e.target.value as "PERCENTAGE" | "FLAT")
            }
            className="px-3 py-2 rounded-xl border border-hairline"
          >
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FLAT">Flat Discount (₹)</option>
          </select>
          <input
            type="number"
            required
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(Number(e.target.value))}
            placeholder="Value"
            className="px-3 py-2 rounded-xl border border-hairline"
          />
          <input
            type="number"
            min={0}
            value={minOrderRupees}
            onChange={(e) => setMinOrderRupees(Number(e.target.value))}
            placeholder="Min Order (₹)"
            className="px-3 py-2 rounded-xl border border-hairline"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Offer description"
            className="col-span-2 px-3 py-2 rounded-xl border border-hairline"
          />
          <button
            type="submit"
            className="col-span-2 py-2.5 rounded-xl btn-burgundy font-semibold uppercase inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Create Coupon
          </button>
        </form>

        <div className="divide-y divide-hairline">
          {coupons.map((c) => (
            <div key={c.id} className="py-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-sm text-burgundy">{c.code}</p>
                <p className="text-xs text-muted">
                  {c.discountType === "PERCENTAGE"
                    ? `${c.discountValue}% OFF`
                    : `₹${c.discountValue} OFF`}{" "}
                  · Min ₹{Math.round(c.minOrderPaise / 100)} · Used {c.usedCount}x
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.updateCoupon(c.id, { isActive: !c.isActive });
                    await onRefresh();
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                    c.isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-muted"
                  }`}
                >
                  {c.isActive ? "Active" : "Paused"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.deleteCoupon(c.id);
                    onNotify(`Deleted coupon ${c.code}`);
                    await onRefresh();
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Newsletter Subscribers */}
      <div className="card-surface p-5 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-espresso">
          Royal Circle Subscribers ({subscribers.length})
        </h3>
        {subscribers.length === 0 ? (
          <p className="text-xs text-muted">No newsletter subscribers yet.</p>
        ) : (
          <div className="divide-y divide-hairline max-h-[380px] overflow-y-auto">
            {subscribers.map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-espresso">
                  {s.phone || s.email}
                </span>
                <span className="text-muted">
                  {s.source} · {new Date(s.createdAt).toLocaleDateString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminOrdersCustomersPanel({
  orders,
  customers,
  reviews,
  onRefresh,
  onNotify,
}: {
  orders: AdminOrderRow[];
  customers: AdminCustomerRow[];
  reviews: AdminReviewRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  const filteredOrders = orders.filter((o) => {
    const matchesStatus =
      statusFilter === "ALL" || o.status === statusFilter;
    const addr = o.addressSnapshot;
    const haystack = [
      o.orderNumber,
      addr?.fullName,
      addr?.phone,
      addr?.city,
      addr?.pincode,
      o.user.name,
      o.user.phone,
      o.user.email,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const matchesQuery =
      !query.trim() || haystack.includes(query.trim().toLowerCase());
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Orders & Dispatch */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-semibold text-espresso">
              Orders &amp; Dispatch ({filteredOrders.length})
            </h3>
            <p className="text-xs text-muted">
              Full customer name, delivery address, UPI / COD payment mode, and dispatch tracking.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order #, name, phone, city..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-hairline text-xs bg-white"
            />
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  statusFilter === st
                    ? "bg-burgundy text-white border-burgundy"
                    : "bg-white text-espresso border-hairline hover:bg-ivory"
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="rounded-xl bg-ivory border border-hairline p-6 text-center space-y-1">
            <p className="text-sm font-semibold text-espresso">
              No matching customer orders yet
            </p>
            <p className="text-xs text-muted">
              When a shopper places an order at /checkout with their name, delivery address, and UPI or COD, it appears here immediately.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((o) => (
              <OrderDispatchCard
                key={o.id}
                order={o}
                onRefresh={onRefresh}
                onNotify={onNotify}
              />
            ))}
          </div>
        )}
      </div>

      {/* Customers & Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-5 space-y-3">
          <h3 className="font-serif text-lg font-semibold text-espresso">
            Registered Accounts ({customers.length})
          </h3>
          <div className="divide-y divide-hairline max-h-[300px] overflow-y-auto">
            {customers.map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-espresso">
                    {u.name ?? u.email ?? u.phone ?? "Customer"}
                  </p>
                  <p className="text-muted">
                    {u.email ?? u.phone} · {u.role}
                  </p>
                </div>
                <span className="text-muted">
                  {u._count.orders} orders · {u._count.wishlist} saved
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h3 className="font-serif text-lg font-semibold text-espresso">
            Customer Reviews Moderation ({reviews.length})
          </h3>
          {reviews.length === 0 ? (
            <p className="text-xs text-muted">No product reviews submitted yet.</p>
          ) : (
            <div className="divide-y divide-hairline max-h-[300px] overflow-y-auto">
              {reviews.map((r) => (
                <div key={r.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-espresso">
                      {r.product.title} · ★ {r.rating}/5
                    </p>
                    <p className="text-muted line-clamp-2">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateReview(r.id, !r.isApproved);
                      await onRefresh();
                    }}
                    className={`px-2 py-1 rounded text-[10px] font-bold uppercase shrink-0 ${
                      r.isApproved
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-muted"
                    }`}
                  >
                    {r.isApproved ? "Approved" : "Hidden"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function OrderDispatchCard({
  order,
  onRefresh,
  onNotify,
}: {
  order: AdminOrderRow;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [status, setStatus] = useState(order.status);
  const [courierName, setCourierName] = useState(order.courierName ?? "");
  const [trackingNumber, setTrackingNumber] = useState(
    order.trackingNumber ?? ""
  );
  const [saving, setSaving] = useState(false);

  const addr = order.addressSnapshot ?? {};
  const customerName =
    addr.fullName ?? order.user.name ?? order.user.email ?? "Customer";
  const customerPhone = addr.phone ?? order.user.phone ?? "—";
  const payment = order.payments?.[0];
  const paymentLabel =
    payment?.metadata?.paymentModeLabel ??
    (order.paymentMethod === "COD" ? "COD" : "UPI");
  const isUpi = paymentLabel === "UPI" || order.paymentMethod === "RAZORPAY";
  const upiId = payment?.metadata?.upiId;

  const saveDispatch = async () => {
    setSaving(true);
    try {
      await adminApi.updateOrder(order.id, {
        status,
        courierName: courierName.trim() || null,
        trackingNumber: trackingNumber.trim() || null,
      });
      onNotify(`Saved order #${order.orderNumber} (${status})`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Update failed", true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-hairline bg-ivory/60 p-4 sm:p-5 space-y-4">
      {/* Top Strip: Order ID, Date, Payment Method Pill, Total */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-serif text-base font-bold text-espresso">
            #{order.orderNumber}
          </span>
          <span className="text-xs text-muted">
            {new Date(order.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
              isUpi
                ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                : "bg-amber-50 text-amber-800 border border-amber-200"
            }`}
          >
            {isUpi ? (
              <Smartphone className="w-3 h-3" />
            ) : (
              <Banknote className="w-3 h-3" />
            )}
            {isUpi ? "Paid via UPI" : "Cash on Delivery (COD)"}
          </span>
          {payment?.status && (
            <span className="px-2 py-0.5 rounded bg-white border border-hairline text-[10px] font-semibold text-muted uppercase">
              Pay: {payment.status}
            </span>
          )}
        </div>

        <div className="text-left sm:text-right tabular-nums">
          <span className="text-xs text-muted mr-2">Order Total:</span>
          <span className="text-lg font-bold text-burgundy">
            ₹{Math.round(order.totalPaise / 100).toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      {/* Customer & Delivery Address + Ordered Items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        <div className="lg:col-span-5 rounded-xl bg-white border border-hairline p-3.5 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-burgundy flex items-center gap-1.5">
            <UserIcon className="w-3.5 h-3.5" />
            Customer &amp; Delivery Address
          </p>
          <p className="font-bold text-sm text-espresso">{customerName}</p>
          <p className="text-espresso inline-flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-muted" />
            {customerPhone}
            {addr.email || order.user.email ? (
              <span className="text-muted">· {addr.email ?? order.user.email}</span>
            ) : null}
          </p>
          <div className="pt-1 flex items-start gap-1.5 text-ink/90 leading-relaxed">
            <MapPin className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
            <div>
              <p>
                {addr.line1 ?? "Address not recorded"}
                {addr.line2 ? `, ${addr.line2}` : ""}
              </p>
              {addr.landmark && (
                <p className="text-muted">Landmark: {addr.landmark}</p>
              )}
              {(addr.city || addr.state || addr.pincode) && (
                <p className="font-semibold text-espresso">
                  {[addr.city, addr.state].filter(Boolean).join(", ")}
                  {addr.pincode ? ` - ${addr.pincode}` : ""}
                </p>
              )}
            </div>
          </div>
          {upiId && (
            <p className="text-[11px] text-indigo-700 pt-1">
              UPI Reference: <strong>{upiId}</strong>
            </p>
          )}
          {order.notes && (
            <p className="text-[11px] text-muted pt-1">Note: {order.notes}</p>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl bg-white border border-hairline p-3.5 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-burgundy flex items-center gap-1.5">
            <PackageCheck className="w-3.5 h-3.5" />
            Items Ordered ({order.items.length})
          </p>
          <div className="divide-y divide-hairline">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="py-2 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.imageUrl && (
                    <div className="relative w-9 h-11 rounded overflow-hidden bg-ivory border border-hairline shrink-0">
                      <Image
                        src={item.imageUrl}
                        alt={item.productTitle}
                        fill
                        unoptimized
                        className="object-cover object-top"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-espresso truncate">
                      {item.productTitle}
                    </p>
                    <p className="text-[11px] text-muted">
                      {item.colorName} · Size {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-espresso tabular-nums shrink-0">
                  ₹{Math.round(item.lineTotalPaise / 100).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted tabular-nums">
            <span>
              Subtotal: ₹{Math.round(order.subtotalPaise / 100).toLocaleString("en-IN")}
              {order.discountPaise > 0 && (
                <span className="text-emerald-700 ml-2">
                  · Discount ({order.couponCode}): -₹
                  {Math.round(order.discountPaise / 100).toLocaleString("en-IN")}
                </span>
              )}
              <span className="ml-2">
                · Shipping:{" "}
                {order.shippingPaise === 0
                  ? "FREE"
                  : `₹${Math.round(order.shippingPaise / 100)}`}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Dispatch Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1 text-xs">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-hairline bg-white font-semibold text-espresso"
        >
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <input
          value={courierName}
          onChange={(e) => setCourierName(e.target.value)}
          placeholder="Courier Partner (e.g. Delhivery / BlueDart)"
          className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white"
        />
        <input
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          placeholder="Tracking / AWB Number"
          className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => void saveDispatch()}
          className="px-4 py-2 rounded-xl btn-burgundy font-semibold uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-60"
        >
          {saving ? "Saving..." : "Update Order"}
        </button>
      </div>
    </div>
  );
}

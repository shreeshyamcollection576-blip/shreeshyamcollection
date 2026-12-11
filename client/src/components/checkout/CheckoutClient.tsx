"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Tag,
} from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import { apiRequest } from "@/services/apiClient";
import type { AuthUser } from "@/services/auth.service";
import type { CustomerSavedAddress } from "@/lib/server-auth";

interface PlacedOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  couponCode: string | null;
  addressSnapshot: {
    fullName: string;
    phone: string;
    email?: string | null;
    line1: string;
    line2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: Array<{
    id: string;
    productTitle: string;
    size: string;
    colorName: string;
    quantity: number;
    lineTotalPaise: number;
  }>;
  payments: Array<{
    status: string;
    metadata?: { paymentModeLabel?: string; upiId?: string | null } | null;
  }>;
}

export function CheckoutClient({
  user,
  savedAddresses = [],
}: {
  user: AuthUser;
  savedAddresses?: CustomerSavedAddress[];
}) {
  const { cart, cartSubtotal, clearCart, cms } = useStorefront();
  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [fullName, setFullName] = useState(
    defaultAddr?.fullName ?? user.name ?? ""
  );
  const [phone, setPhone] = useState(defaultAddr?.phone ?? user.phone ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [line1, setLine1] = useState(defaultAddr?.line1 ?? "");
  const [line2, setLine2] = useState(defaultAddr?.line2 ?? "");
  const [landmark, setLandmark] = useState(defaultAddr?.landmark ?? "");
  const [city, setCity] = useState(defaultAddr?.city ?? "");
  const [state, setState] = useState(defaultAddr?.state ?? "");
  const [pincode, setPincode] = useState(defaultAddr?.pincode ?? "");
  const [paymentChoice, setPaymentChoice] = useState<"UPI" | "COD">("UPI");
  const [upiId, setUpiId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderSummary | null>(
    null
  );
  const idempotencyKeyRef = useRef<string | null>(null);

  const freeShippingRupees = Math.max(
    0,
    Math.round((cms.settings.freeShippingPaise || 99900) / 100)
  );
  const estimatedShipping =
    cartSubtotal >= freeShippingRupees || cartSubtotal === 0 ? 0 : 99;

  if (placedOrder) {
    const payLabel =
      placedOrder.payments[0]?.metadata?.paymentModeLabel ??
      (placedOrder.paymentMethod === "COD" ? "COD" : "UPI");

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="card-surface p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-burgundy">
                Order Placed Successfully
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso mt-0.5">
                Thank you, {placedOrder.addressSnapshot.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-muted mt-1">
                Order Number:{" "}
                <strong className="text-espresso">{placedOrder.orderNumber}</strong>{" "}
                · Payment Mode:{" "}
                <strong className="text-burgundy">{payLabel}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-ivory rounded-xl p-4 border border-hairline text-xs">
            <div className="space-y-1">
              <p className="font-bold uppercase tracking-wider text-muted">
                Delivery Address
              </p>
              <p className="font-semibold text-espresso">
                {placedOrder.addressSnapshot.fullName}
              </p>
              <p className="text-espresso">
                {placedOrder.addressSnapshot.line1}
                {placedOrder.addressSnapshot.line2
                  ? `, ${placedOrder.addressSnapshot.line2}`
                  : ""}
              </p>
              {placedOrder.addressSnapshot.landmark && (
                <p className="text-muted">
                  Near {placedOrder.addressSnapshot.landmark}
                </p>
              )}
              <p className="text-espresso">
                {placedOrder.addressSnapshot.city},{" "}
                {placedOrder.addressSnapshot.state} -{" "}
                {placedOrder.addressSnapshot.pincode}
              </p>
              <p className="text-muted pt-1">
                Phone: {placedOrder.addressSnapshot.phone}
              </p>
            </div>

            <div className="space-y-1">
              <p className="font-bold uppercase tracking-wider text-muted">
                Payment Summary
              </p>
              <p className="text-espresso">
                Method:{" "}
                <strong>
                  {payLabel === "UPI" ? "UPI / Instant Pay" : "Cash on Delivery (COD)"}
                </strong>
              </p>
              {placedOrder.payments[0]?.metadata?.upiId && (
                <p className="text-muted">
                  UPI ID: {placedOrder.payments[0].metadata.upiId}
                </p>
              )}
              <p className="text-espresso pt-1">
                Total Payable:{" "}
                <strong className="text-base text-burgundy">
                  ₹{Math.round(placedOrder.totalPaise / 100).toLocaleString("en-IN")}
                </strong>
              </p>
              {placedOrder.couponCode && (
                <p className="text-emerald-700 font-medium">
                  Coupon {placedOrder.couponCode} applied!
                </p>
              )}
            </div>
          </div>

          <div className="divide-y divide-hairline text-xs">
            {placedOrder.items.map((it) => (
              <div key={it.id} className="py-2.5 flex justify-between gap-3">
                <div>
                  <p className="font-semibold text-espresso">{it.productTitle}</p>
                  <p className="text-muted">
                    {it.colorName} · Size {it.size} · Qty {it.quantity}
                  </p>
                </div>
                <span className="font-bold text-espresso tabular-nums">
                  ₹{Math.round(it.lineTotalPaise / 100).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/account"
              className="px-6 py-3 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider"
            >
              View My Orders
            </Link>
            <Link
              href="/products"
              className="px-5 py-3 rounded-xl border border-hairline bg-white text-espresso text-xs font-semibold uppercase tracking-wider hover:bg-ivory"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-espresso">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-muted">
          Add a saree, kurti, suit set, or lehenga to your bag to proceed to checkout.
        </p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider"
        >
          Explore Collections
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `ord-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      }
      const res = await apiRequest<{ ok: boolean; order: PlacedOrderSummary }>(
        "/orders",
        {
          method: "POST",
          headers: {
            "Idempotency-Key": idempotencyKeyRef.current,
          },
          body: JSON.stringify({
            address: {
              fullName,
              phone,
              email,
              line1,
              line2,
              landmark,
              city,
              state,
              pincode,
            },
            paymentChoice,
            upiId: paymentChoice === "UPI" ? upiId : undefined,
            couponCode: couponCode.trim() || undefined,
            notes: notes.trim() || undefined,
            items: cart.map((item) => ({
              productId: item.product.slug || item.product.id,
              size: item.selectedSize,
              colorName: item.selectedColor,
              quantity: item.quantity,
            })),
          }),
        }
      );

      idempotencyKeyRef.current = null;
      clearCart();
      setPlacedOrder(res.order);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete checkout."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <Link
        href="/products"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-espresso hover:text-burgundy mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Continue Shopping
      </Link>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Delivery Address & Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          <div className="card-surface p-6 space-y-4">
            <h1 className="font-serif text-xl font-semibold text-espresso inline-flex items-center gap-2">
              <MapPin className="w-5 h-5 text-burgundy" />
              Customer &amp; Delivery Address
            </h1>

            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.fullName);
                      setPhone(addr.phone);
                      setLine1(addr.line1);
                      setLine2(addr.line2 ?? "");
                      setLandmark(addr.landmark ?? "");
                      setCity(addr.city);
                      setState(addr.state);
                      setPincode(addr.pincode);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-hairline bg-ivory hover:border-burgundy text-left text-[11px] cursor-pointer"
                  >
                    <strong className="text-espresso">{addr.fullName}</strong> ·{" "}
                    {addr.city} ({addr.pincode})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-espresso mb-1">
                  Full Name *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-espresso mb-1">
                  Mobile Number *
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-espresso mb-1">
                  Email (Optional for invoice)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-espresso mb-1">
                  House / Flat No., Building &amp; Street *
                </label>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="e.g. B-42, Johari Enclave, MI Road"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-espresso mb-1">
                  Colony / Area (Optional)
                </label>
                <input
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Area / Sector"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-espresso mb-1">
                  Landmark (Optional)
                </label>
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near City Palace Gate"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-espresso mb-1">
                  City *
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Jaipur"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-espresso mb-1">
                    State *
                  </label>
                  <input
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Rajasthan"
                    className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-espresso mb-1">
                    Pincode *
                  </label>
                  <input
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="302003"
                    className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method Selection: UPI vs COD */}
          <div className="card-surface p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-espresso">
              Select Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setPaymentChoice("UPI")}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  paymentChoice === "UPI"
                    ? "border-burgundy bg-burgundy/5"
                    : "border-hairline bg-white hover:border-espresso/40"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-espresso text-sm">
                  <Smartphone className="w-4 h-4 text-burgundy" />
                  Pay via UPI
                </div>
                <p className="text-muted mt-1">
                  GPay, PhonePe, Paytm or any BHIM UPI ID
                </p>
              </button>

              {cms.settings.codEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentChoice("COD")}
                  className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    paymentChoice === "COD"
                      ? "border-burgundy bg-burgundy/5"
                      : "border-hairline bg-white hover:border-espresso/40"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-espresso text-sm">
                    <Banknote className="w-4 h-4 text-burgundy" />
                    Cash on Delivery (COD)
                  </div>
                  <p className="text-muted mt-1">
                    Pay in cash or UPI at your doorstep
                  </p>
                </button>
              )}
            </div>

            {paymentChoice === "UPI" && (
              <div className="text-xs">
                <label className="block font-semibold text-espresso mb-1">
                  UPI ID (Optional — e.g. name@okicici)
                </label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                  className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
                />
              </div>
            )}

            <div className="text-xs">
              <label className="block font-semibold text-espresso mb-1">
                Order / Tailoring Note (Optional)
              </label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any delivery instruction or gift note"
                className="w-full px-3 py-2.5 rounded-xl border border-hairline bg-white"
              />
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 card-surface p-6 space-y-5 sticky top-24">
          <h2 className="font-serif text-xl font-semibold text-espresso">
            Order Summary ({cart.length})
          </h2>

          <div className="divide-y divide-hairline max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}`}
                className="py-3 flex gap-3"
              >
                <div className="relative w-14 h-18 rounded-lg overflow-hidden bg-ivory border border-hairline shrink-0">
                  <Image
                    src={item.product.image}
                    alt={item.product.name}
                    fill
                    unoptimized
                    className="object-cover object-top"
                  />
                </div>
                <div className="flex-1 min-w-0 text-xs">
                  <p className="font-semibold text-espresso line-clamp-1">
                    {item.product.name}
                  </p>
                  <p className="text-muted mt-0.5">
                    {item.selectedColor} · {item.selectedSize} · Qty {item.quantity}
                  </p>
                  <p className="font-bold text-espresso mt-1 tabular-nums">
                    ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Tag className="w-4 h-4 text-burgundy shrink-0" />
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Coupon code (try SHYAM10)"
              className="flex-1 px-3 py-2 rounded-xl border border-hairline uppercase bg-white"
            />
          </div>

          <div className="space-y-2 border-t border-hairline pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Bag Subtotal</span>
              <span className="font-semibold text-espresso tabular-nums">
                ₹{cartSubtotal.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Insured Delivery</span>
              <span className="font-semibold text-espresso">
                {estimatedShipping === 0 ? "FREE" : `₹${estimatedShipping}`}
              </span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-hairline">
              <span className="font-bold text-espresso">Estimated Total</span>
              <span className="font-bold text-burgundy tabular-nums">
                ₹{(cartSubtotal + estimatedShipping).toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-[0.15em] cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? "Placing Order..."
              : `Place Order (${paymentChoice})`}
          </button>

          <p className="text-[11px] text-muted flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            100% Authentic Shree Shyam Couture · Encrypted Checkout
          </p>
        </div>
      </form>
    </div>
  );
}

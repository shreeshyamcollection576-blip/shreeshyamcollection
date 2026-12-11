"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CheckCircle2,
  Heart,
  Laptop,
  Link2,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  Truck,
} from "lucide-react";
import {
  changePhoneSendNewOtpRequest,
  changePhoneSendOldOtpRequest,
  changePhoneVerifyNewRequest,
  changePhoneVerifyOldRequest,
  deleteMyAccountRequest,
  getGoogleLinkUrl,
  linkPhoneSendOtpRequest,
  linkPhoneVerifyRequest,
  listActiveSessionsRequest,
  logoutAllSessionsRequest,
  sendSensitiveOtpRequest,
  type ActiveSessionRow,
  type AuthUser,
} from "@/services/auth.service";
import { apiRequest, ApiError } from "@/services/apiClient";
import type {
  CustomerOrderRecord,
  CustomerSavedAddress,
} from "@/lib/server-auth";
import type { Product } from "@/types/storefront";
import { useStorefront } from "@/context/StorefrontContext";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { ProductCard } from "@/components/product/ProductCard";

export function AccountDashboardClient({
  user,
  orders,
  addresses: initialAddresses,
  recentlyViewed,
  recommendations,
  allProducts,
  linkedBanner,
  urlError,
}: {
  user: AuthUser;
  orders: CustomerOrderRecord[];
  addresses: CustomerSavedAddress[];
  recentlyViewed: Product[];
  recommendations: Product[];
  allProducts: Product[];
  linkedBanner?: string | null;
  urlError?: string | null;
}) {
  const router = useRouter();
  const { cart, wishlistIds, addToCart, setIsCartOpen, refreshUser } =
    useStorefront();

  const [addresses, setAddresses] = useState(initialAddresses);
  const [notice, setNotice] = useState<string | null>(linkedBanner ?? null);
  const [errMsg, setErrMsg] = useState<string | null>(urlError ?? null);

  // Phone Link (first-time) or 2-OTP Phone Change State
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [changeStep, setChangeStep] = useState<
    "idle" | "old_otp" | "new_phone" | "new_otp"
  >("idle");
  const [oldOtpCode, setOldOtpCode] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtpCode, setPhoneOtpCode] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [linkingPhone, setLinkingPhone] = useState(false);

  // Active Sessions & Account Deletion State
  const [sessions, setSessions] = useState<ActiveSessionRow[]>([]);
  const [sessionsBusy, setSessionsBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    listActiveSessionsRequest()
      .then((res) => {
        if (active) setSessions(res.sessions ?? []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Sensitive Address OTP State
  const [pendingDeleteAddrId, setPendingDeleteAddrId] = useState<string | null>(
    null
  );
  const [addrOtpCode, setAddrOtpCode] = useState("");
  const [addrDevHint, setAddrDevHint] = useState<string | null>(null);
  const [addrBusy, setAddrBusy] = useState(false);

  const wishlistedProducts = allProducts.filter((p) =>
    wishlistIds.includes(p.id)
  );

  const handleSendLinkPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setLinkingPhone(true);
    try {
      const res = await linkPhoneSendOtpRequest(newPhone);
      setPhoneOtpSent(true);
      setDevOtpHint(res.devOtpPreview ?? null);
      setNotice(`OTP sent to ${res.maskedPhone}`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Could not send OTP.");
    } finally {
      setLinkingPhone(false);
    }
  };

  const handleVerifyLinkPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setLinkingPhone(true);
    try {
      await linkPhoneVerifyRequest(newPhone, phoneOtpCode);
      await refreshUser();
      setShowPhoneForm(false);
      setPhoneOtpSent(false);
      setPhoneOtpCode("");
      setNewPhone("");
      setNotice(
        "Mobile number verified & linked cleanly to your account."
      );
      router.refresh();
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Invalid OTP.");
    } finally {
      setLinkingPhone(false);
    }
  };

  const handleStart2OtpChange = async () => {
    setErrMsg(null);
    setLinkingPhone(true);
    try {
      const res = await changePhoneSendOldOtpRequest();
      setDevOtpHint(res.devOtpPreview ?? null);
      setChangeStep("old_otp");
      setShowPhoneForm(true);
      setNotice(`Step 1/2: OTP sent to your current mobile ${res.maskedPhone}`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Could not send OTP.");
    } finally {
      setLinkingPhone(false);
    }
  };

  const handleVerifyOldOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setLinkingPhone(true);
    try {
      await changePhoneVerifyOldRequest(oldOtpCode);
      setOldOtpCode("");
      setDevOtpHint(null);
      setChangeStep("new_phone");
      setNotice("Old mobile verified (10-min security window active). Now enter your new number.");
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Invalid OTP.");
    } finally {
      setLinkingPhone(false);
    }
  };

  const handleSendNewChangeOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setLinkingPhone(true);
    try {
      const res = await changePhoneSendNewOtpRequest(newPhone);
      setDevOtpHint(res.devOtpPreview ?? null);
      setChangeStep("new_otp");
      setNotice(`Step 2/2: OTP sent to new mobile ${res.maskedPhone}`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Could not send OTP.");
    } finally {
      setLinkingPhone(false);
    }
  };

  const handleVerifyNewChangeOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg(null);
    setLinkingPhone(true);
    try {
      const res = await changePhoneVerifyNewRequest(newPhone, phoneOtpCode);
      await refreshUser();
      const sessRes = await listActiveSessionsRequest().catch(() => null);
      if (sessRes) setSessions(sessRes.sessions);
      setShowPhoneForm(false);
      setChangeStep("idle");
      setPhoneOtpCode("");
      setNewPhone("");
      setNotice(
        `Mobile updated! ${res.revokedOtherSessions} other device session(s) were signed out for security.`
      );
      router.refresh();
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Invalid OTP.");
    } finally {
      setLinkingPhone(false);
    }
  };

  const startProtectedAddressDelete = async (addrId: string) => {
    setErrMsg(null);
    setAddrBusy(true);
    try {
      if (!user.phone) {
        // Google-only user without phone yet: delete directly cleanly
        await apiRequest(`/orders/addresses/${addrId}`, { method: "DELETE" });
        setAddresses((prev) => prev.filter((a) => a.id !== addrId));
        setNotice("Address removed.");
        return;
      }
      const res = await sendSensitiveOtpRequest();
      setPendingDeleteAddrId(addrId);
      setAddrDevHint(res.devOtpPreview ?? null);
      setNotice(
        `Security OTP sent to ${res.maskedPhone} to confirm address removal.`
      );
    } catch (err) {
      setErrMsg(
        err instanceof ApiError ? err.message : "Could not send security OTP."
      );
    } finally {
      setAddrBusy(false);
    }
  };

  const confirmProtectedAddressDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingDeleteAddrId) return;
    setErrMsg(null);
    setAddrBusy(true);
    try {
      await apiRequest(`/orders/addresses/${pendingDeleteAddrId}`, {
        method: "DELETE",
        body: JSON.stringify({ otpCode: addrOtpCode }),
      });
      setAddresses((prev) => prev.filter((a) => a.id !== pendingDeleteAddrId));
      setPendingDeleteAddrId(null);
      setAddrOtpCode("");
      setNotice("Saved address deleted after OTP verification.");
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : "Invalid security OTP.");
    } finally {
      setAddrBusy(false);
    }
  };

  const handleBuyAgain = (item: CustomerOrderRecord["items"][number]) => {
    const matched =
      allProducts.find(
        (p) => p.slug === item.productSlug || p.name === item.productTitle
      ) ?? null;

    const productToAdd: Product = matched ?? {
      id: item.id,
      slug: item.productSlug ?? item.id,
      name: item.productTitle,
      category: "sarees",
      fabric: "Heritage Weave",
      price: Math.round((item.unitPricePaise ?? item.lineTotalPaise) / 100 / item.quantity),
      mrp: Math.round((item.unitPricePaise ?? item.lineTotalPaise) / 100 / item.quantity),
      image: item.imageUrl ?? "/images/prod-saree-burgundy.jpg",
      swatches: [{ name: item.colorName, hex: "#641E32" }],
      sizes: [item.size],
      rating: 4.9,
      reviewCount: 1,
    };

    addToCart(productToAdd, item.size, item.colorName, false);
    router.push("/checkout");
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Status Banners */}
      {notice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errMsg && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {errMsg}
        </div>
      )}

      {/* Profile Header & Account Linking ("Same Banda, Do Tareeke" + Recovery) */}
      <div className="bg-white rounded-2xl border border-hairline p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-burgundy">
              MY BOUTIQUE PROFILE
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso mt-1">
              Namaste, {user.name ?? "Valued Guest"}
            </h1>
            <p className="text-xs sm:text-sm text-muted mt-1">
              {user.email ? `Email: ${user.email}` : "Email not linked"} ·{" "}
              {user.phone ? `Phone: ${user.phone}` : "Phone not linked"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/products"
              className="px-4 py-2 rounded-lg btn-burgundy text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Shop Collection
            </Link>
            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="px-4 py-2 rounded-lg bg-espresso text-champagne text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Panel
              </Link>
            )}
            <LogoutButton redirectTo="/" />
          </div>
        </div>

        {/* Account Linking & SIM/Phone Recovery Bar */}
        <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {!user.email ? (
              <a
                href={getGoogleLinkUrl("/account")}
                className="px-3.5 py-2 rounded-xl border border-hairline bg-ivory hover:border-burgundy font-semibold text-espresso inline-flex items-center gap-2"
              >
                <Link2 className="w-3.5 h-3.5 text-burgundy" />
                Link Google Account (Add Email &amp; Recovery)
              </a>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-semibold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Google / Email Linked ({user.email})
              </span>
            )}

            <button
              type="button"
              disabled={linkingPhone}
              onClick={() => {
                if (user.phone) {
                  if (showPhoneForm) {
                    setShowPhoneForm(false);
                    setChangeStep("idle");
                  } else {
                    void handleStart2OtpChange();
                  }
                } else {
                  setShowPhoneForm(!showPhoneForm);
                  setPhoneOtpSent(false);
                  setErrMsg(null);
                }
              }}
              className="px-3.5 py-2 rounded-xl border border-hairline bg-ivory hover:border-burgundy font-semibold text-espresso inline-flex items-center gap-2 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5 text-burgundy" />
              {user.phone ? "Change Mobile (2-OTP)" : "Add Mobile Number (OTP)"}
            </button>
          </div>
          <span className="text-[11px] text-muted">
            Linking both keeps all orders unified across Mobile OTP &amp; Google Sign-In.
          </span>
        </div>

        {/* Inline OTP Form: First-time Add Phone OR 2-OTP Change Phone */}
        {showPhoneForm && (
          <div className="p-4 rounded-xl bg-ivory border border-hairline space-y-3 text-xs max-w-md">
            {user.phone ? (
              <>
                <p className="font-semibold text-espresso">
                  {changeStep === "old_otp" && "Step 1/2: Verify Old Mobile OTP"}
                  {changeStep === "new_phone" && "Step 2/2: Enter New Mobile Number"}
                  {changeStep === "new_otp" && "Step 2/2: Verify New Mobile OTP"}
                </p>
                {devOtpHint && (
                  <p className="text-burgundy font-mono font-bold">
                    Dev OTP: {devOtpHint}
                  </p>
                )}
                {changeStep === "old_otp" && (
                  <form onSubmit={handleVerifyOldOtp} className="flex gap-2">
                    <input
                      required
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={oldOtpCode}
                      onChange={(e) =>
                        setOldOtpCode(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="Old 6-digit OTP"
                      className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white tracking-widest"
                    />
                    <button
                      type="submit"
                      disabled={linkingPhone || oldOtpCode.length !== 6}
                      className="px-4 py-2 rounded-xl btn-burgundy font-semibold uppercase"
                    >
                      Verify Old
                    </button>
                  </form>
                )}
                {changeStep === "new_phone" && (
                  <form onSubmit={handleSendNewChangeOtp} className="flex gap-2">
                    <input
                      required
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="New 10-digit Indian mobile"
                      className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white"
                    />
                    <button
                      type="submit"
                      disabled={linkingPhone}
                      className="px-4 py-2 rounded-xl btn-burgundy font-semibold uppercase"
                    >
                      Send New OTP
                    </button>
                  </form>
                )}
                {changeStep === "new_otp" && (
                  <form onSubmit={handleVerifyNewChangeOtp} className="flex gap-2">
                    <input
                      required
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={phoneOtpCode}
                      onChange={(e) =>
                        setPhoneOtpCode(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="New 6-digit OTP"
                      className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white tracking-widest"
                    />
                    <button
                      type="submit"
                      disabled={linkingPhone || phoneOtpCode.length !== 6}
                      className="px-4 py-2 rounded-xl btn-burgundy font-semibold uppercase"
                    >
                      Update Phone
                    </button>
                  </form>
                )}
              </>
            ) : (
              <>
                <p className="font-semibold text-espresso">
                  Link Mobile Number to Your Account
                </p>
                {!phoneOtpSent ? (
                  <form onSubmit={handleSendLinkPhoneOtp} className="flex gap-2">
                    <input
                      required
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="10-digit Indian mobile"
                      className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white"
                    />
                    <button
                      type="submit"
                      disabled={linkingPhone}
                      className="px-4 py-2 rounded-xl btn-burgundy font-semibold uppercase"
                    >
                      {linkingPhone ? "Sending..." : "Send OTP"}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyLinkPhone} className="space-y-2">
                    {devOtpHint && (
                      <p className="text-burgundy font-mono font-bold">
                        Dev OTP: {devOtpHint}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input
                        required
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={phoneOtpCode}
                        onChange={(e) =>
                          setPhoneOtpCode(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="6-digit OTP"
                        className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white tracking-widest"
                      />
                      <button
                        type="submit"
                        disabled={linkingPhone || phoneOtpCode.length !== 6}
                        className="px-4 py-2 rounded-xl btn-burgundy font-semibold uppercase"
                      >
                        {linkingPhone ? "Linking..." : "Verify & Link"}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Summary Cards: Orders, Addresses, Cart, Wishlist */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-hairline p-4 flex items-center gap-3">
          <Package className="w-5 h-5 text-burgundy shrink-0" />
          <div>
            <p className="text-[11px] uppercase text-muted font-semibold">Orders</p>
            <p className="font-serif text-xl font-bold text-espresso">{orders.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-hairline p-4 flex items-center gap-3">
          <MapPin className="w-5 h-5 text-burgundy shrink-0" />
          <div>
            <p className="text-[11px] uppercase text-muted font-semibold">Addresses</p>
            <p className="font-serif text-xl font-bold text-espresso">{addresses.length}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="bg-white rounded-2xl border border-hairline p-4 flex items-center gap-3 text-left hover:border-burgundy cursor-pointer"
        >
          <ShoppingBag className="w-5 h-5 text-burgundy shrink-0" />
          <div>
            <p className="text-[11px] uppercase text-muted font-semibold">Active Bag</p>
            <p className="font-serif text-xl font-bold text-espresso">
              {cart.reduce((s, c) => s + c.quantity, 0)} items
            </p>
          </div>
        </button>
        <div className="bg-white rounded-2xl border border-hairline p-4 flex items-center gap-3">
          <Heart className="w-5 h-5 text-burgundy shrink-0" />
          <div>
            <p className="text-[11px] uppercase text-muted font-semibold">Wishlist</p>
            <p className="font-serif text-xl font-bold text-espresso">
              {wishlistedProducts.length} saved
            </p>
          </div>
        </div>
      </div>

      {/* My Orders + Buy Again */}
      <div className="bg-white rounded-2xl border border-hairline p-6 space-y-5">
        <div>
          <h2 className="font-serif text-xl font-semibold text-espresso">
            Past Orders &amp; Live Status ({orders.length})
          </h2>
          <p className="text-xs text-muted">
            Re-order any piece in 1 click with Buy Again.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-xl bg-ivory border border-hairline p-8 text-center space-y-3">
            <p className="text-sm font-medium text-espresso">
              No previous orders on this account yet.
            </p>
            <Link
              href="/products"
              className="inline-flex px-5 py-2.5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider"
            >
              Browse Ethnic Couture
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const payMode =
                order.payments?.[0]?.metadata?.paymentModeLabel ??
                (order.paymentMethod === "COD" ? "COD" : "UPI");
              const isUpi = payMode === "UPI" || order.paymentMethod === "RAZORPAY";
              const addr = order.addressSnapshot;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-hairline bg-ivory/50 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-sm font-bold text-espresso">
                        #{order.orderNumber}
                      </span>
                      <span className="text-muted">
                        {new Date(order.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-burgundy text-white text-[10px] font-bold uppercase">
                        {order.status}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          isUpi
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {isUpi ? (
                          <Smartphone className="w-3 h-3" />
                        ) : (
                          <Banknote className="w-3 h-3" />
                        )}
                        {isUpi ? "UPI" : "COD"}
                      </span>
                    </div>
                    <span className="text-base font-bold text-burgundy tabular-nums">
                      ₹{Math.round(order.totalPaise / 100).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="divide-y divide-hairline">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.imageUrl && (
                            <div className="relative w-10 h-12 rounded-lg overflow-hidden bg-white border border-hairline shrink-0">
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
                            <p className="text-muted">
                              {item.colorName} · Size {item.size} · Qty{" "}
                              {item.quantity}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-bold text-espresso tabular-nums">
                            ₹
                            {Math.round(item.lineTotalPaise / 100).toLocaleString(
                              "en-IN"
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleBuyAgain(item)}
                            className="px-3 py-1.5 rounded-lg border border-burgundy text-burgundy hover:bg-burgundy hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Buy Again
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-hairline text-xs text-muted">
                    {addr && (
                      <p className="inline-flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-espresso">{addr.fullName}</strong>:{" "}
                          {[addr.line1, addr.city, addr.state, addr.pincode]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </p>
                    )}
                    {order.trackingNumber && (
                      <p className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <Truck className="w-3.5 h-3.5" />
                        {order.courierName ?? "Courier"}: {order.trackingNumber}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved Delivery Addresses (OTP Protected Removal) */}
      {addresses.length > 0 && (
        <div className="bg-white rounded-2xl border border-hairline p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-espresso">
              Saved Delivery Addresses ({addresses.length})
            </h2>
            {user.phone && (
              <span className="text-[11px] text-muted">
                Protected by Mobile OTP verification
              </span>
            )}
          </div>

          {pendingDeleteAddrId && (
            <form
              onSubmit={confirmProtectedAddressDelete}
              className="p-4 rounded-xl bg-ivory border border-burgundy/30 space-y-2 text-xs max-w-md"
            >
              <p className="font-semibold text-espresso">
                Enter 6-digit security OTP to confirm removing this address:
              </p>
              {addrDevHint && (
                <p className="text-burgundy font-mono font-bold">
                  Dev OTP: {addrDevHint}
                </p>
              )}
              <div className="flex gap-2">
                <input
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={addrOtpCode}
                  onChange={(e) =>
                    setAddrOtpCode(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="6-digit OTP"
                  className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-white tracking-widest"
                />
                <button
                  type="submit"
                  disabled={addrBusy || addrOtpCode.length !== 6}
                  className="px-4 py-2 rounded-xl btn-burgundy font-semibold uppercase"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDeleteAddrId(null)}
                  className="px-3 py-2 rounded-xl border border-hairline bg-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-xl border border-hairline bg-ivory/60 p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="font-bold text-sm text-espresso">{addr.fullName}</p>
                  <p className="text-muted">{addr.phone}</p>
                  <p className="text-espresso">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ""}
                  </p>
                  {addr.landmark && (
                    <p className="text-muted">Near {addr.landmark}</p>
                  )}
                  <p className="font-semibold text-espresso">
                    {addr.city}, {addr.state} - {addr.pincode}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={addrBusy}
                  onClick={() => void startProtectedAddressDelete(addr.id)}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Remove address (OTP protected)"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Wishlist */}
      {wishlistedProducts.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-espresso">
            Your Saved Wishlist ({wishlistedProducts.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {wishlistedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Recently Viewed Products */}
      {recentlyViewed.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-espresso">
            Recently Viewed Styles
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {recentlyViewed.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Recommendations Based on Activity */}
      {recommendations.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-burgundy" />
            <h2 className="font-serif text-xl font-semibold text-espresso">
              Recommended For You
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {recommendations.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Active Sessions & DPDP Privacy Controls */}
      <div className="bg-white rounded-2xl border border-hairline p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-espresso inline-flex items-center gap-2">
              <Laptop className="w-4 h-4 text-burgundy" />
              Active Devices &amp; Privacy ({sessions.length})
            </h2>
            <p className="text-xs text-muted">
              Manage signed-in sessions or request account deletion per DPDP Act.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {sessions.length > 1 && (
              <button
                type="button"
                disabled={sessionsBusy}
                onClick={async () => {
                  setSessionsBusy(true);
                  try {
                    const res = await logoutAllSessionsRequest(true);
                    const next = await listActiveSessionsRequest();
                    setSessions(next.sessions);
                    setNotice(
                      `Signed out ${res.revokedCount} other device session(s).`
                    );
                  } finally {
                    setSessionsBusy(false);
                  }
                }}
                className="px-3.5 py-2 rounded-xl border border-hairline bg-ivory hover:border-burgundy text-xs font-semibold text-espresso cursor-pointer"
              >
                Sign Out Other Devices
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(!confirmDeleteOpen)}
              className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
            >
              Delete Account
            </button>
          </div>
        </div>

        {confirmDeleteOpen && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs space-y-2">
            <p className="font-semibold text-red-800">
              Are you sure? This will remove your personal details (name, phone, email, addresses, wishlist) and sign you out permanently.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={sessionsBusy}
                onClick={async () => {
                  setSessionsBusy(true);
                  try {
                    await deleteMyAccountRequest();
                    await refreshUser();
                    router.push("/");
                    router.refresh();
                  } catch (err) {
                    setErrMsg(
                      err instanceof ApiError
                        ? err.message
                        : "Could not delete account."
                    );
                  } finally {
                    setSessionsBusy(false);
                  }
                }}
                className="px-4 py-1.5 rounded-lg bg-red-700 text-white font-semibold"
              >
                Confirm Permanent Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-hairline"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {sessions.length > 0 && (
          <div className="divide-y divide-hairline text-xs">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="py-2 flex items-center justify-between gap-2"
              >
                <span className="text-espresso truncate">{s.userAgent}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                    s.isCurrent
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-muted"
                  }`}
                >
                  {s.isCurrent ? "This Device" : "Active"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

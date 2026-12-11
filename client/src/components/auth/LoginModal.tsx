"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Phone, ShieldCheck, Sparkles, X } from "lucide-react";
import { ApiError } from "@/services/apiClient";
import {
  completeRegistrationRequest,
  getGoogleLoginUrl,
  sendOtpRequest,
  verifyOtpRequest,
} from "@/services/auth.service";
import { useStorefront } from "@/context/StorefrontContext";

type Step = "phone" | "otp" | "register";

export function LoginModal() {
  const router = useRouter();
  const {
    isLoginModalOpen,
    loginReturnPath,
    closeLoginModal,
    refreshUser,
  } = useStorefront();

  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subscribeNewsletter, setSubscribeNewsletter] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!isLoginModalOpen) return null;

  const returnUrl =
    loginReturnPath ??
    (typeof window !== "undefined" ? window.location.pathname : "/");

  const resetAndClose = () => {
    setStep("phone");
    setOtp("");
    setError(null);
    closeLoginModal();
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await sendOtpRequest(phone);
      setMaskedPhone(data.maskedPhone ?? phone);
      setDevOtpPreview(data.devOtpPreview ?? null);
      setCooldown(data.resendCooldownSeconds ?? 60);
      setStep("otp");
    } catch (err) {
      if (err instanceof ApiError) {
        const retry = err.data?.retryAfterSeconds;
        if (typeof retry === "number") setCooldown(retry);
        setError(err.message);
      } else {
        setError("Network error while connecting to API server.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await verifyOtpRequest(phone, otp);
      await refreshUser();
      if (data.needsRegistration) {
        setStep("register");
        return;
      }
      resetAndClose();
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await completeRegistrationRequest({
        name: fullName,
        email: email.trim() || undefined,
        subscribeNewsletter,
      });
      await refreshUser();
      resetAndClose();
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to save profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-espresso/60 backdrop-blur-xs"
        onClick={resetAndClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-hairline shadow-2xl overflow-hidden">
        <div className="px-6 py-5 bg-burgundy text-white flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-champagne text-[10px] font-bold uppercase tracking-[0.22em] mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              SIGN IN TO CONTINUE PURCHASE
            </div>
            <h2 className="font-serif text-xl font-semibold">
              {step === "phone" && "Quick Sign In"}
              {step === "otp" && "Verify Mobile OTP"}
              {step === "register" && "Complete Your Profile"}
            </h2>
            <p className="text-xs text-white/80 mt-0.5">
              {step === "phone" &&
                "Sign in once to save your bag, orders & stay logged in."}
              {step === "otp" && `6-digit code sent to ${maskedPhone}`}
              {step === "register" &&
                "One quick step so we can link your orders & address."}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close login modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs font-medium">
              {error}
            </div>
          )}

          {step === "phone" && (
            <>
              <form onSubmit={handleSendOtp} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-espresso mb-1.5">
                    Mobile Number (India)
                  </label>
                  <div className="flex rounded-xl border border-hairline bg-ivory/40 focus-within:border-burgundy focus-within:bg-white overflow-hidden">
                    <span className="px-3.5 py-2.5 text-sm font-semibold text-espresso bg-ivory border-r border-hairline">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      className="flex-1 px-3.5 py-2.5 text-sm text-espresso bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  {loading ? "Sending OTP..." : "Continue with Mobile Number"}
                </button>
              </form>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-hairline w-full" />
                <span className="px-3 bg-white text-[10px] font-semibold uppercase tracking-widest text-muted">
                  OR
                </span>
                <div className="border-t border-hairline w-full" />
              </div>

              <a
                href={getGoogleLoginUrl(returnUrl)}
                className="w-full py-3 px-4 rounded-xl border border-hairline bg-white hover:bg-ivory/60 text-espresso text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                Continue with Google
              </a>
            </>
          )}

          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {devOtpPreview && (
                <div className="p-2.5 rounded-xl bg-champagne/20 border border-champagne text-espresso text-xs">
                  <strong>Dev OTP:</strong>{" "}
                  <span className="font-mono font-bold text-burgundy">
                    {devOtpPreview}
                  </span>
                </div>
              )}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="w-full px-4 py-3 text-center text-xl font-bold tracking-[0.5em] rounded-xl border border-hairline bg-ivory/40 text-espresso"
              />
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-[0.14em]"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>
              <div className="flex items-center justify-between text-xs text-muted">
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtp("");
                    setError(null);
                  }}
                  className="hover:text-burgundy underline"
                >
                  Change number
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => void handleSendOtp()}
                  className="font-semibold text-burgundy disabled:text-muted"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                </button>
              </div>
            </form>
          )}

          {step === "register" && (
            <form onSubmit={handleCompleteRegistration} className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs text-success bg-success/10 border border-success/20 rounded-xl p-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Mobile verified! Enter your name to finish.
              </div>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your Full Name *"
                className="w-full px-3.5 py-2.5 rounded-xl border border-hairline text-sm"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-hairline text-sm"
              />
              <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={subscribeNewsletter}
                  onChange={(e) => setSubscribeNewsletter(e.target.checked)}
                  className="accent-burgundy"
                />
                Send festive drops &amp; SHYAM10 offers
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-[0.14em]"
              >
                {loading ? "Saving..." : "Save & Stay on Product"}
              </button>
            </form>
          )}

          <p className="text-[11px] text-muted flex items-center justify-center gap-1.5 pt-1 border-t border-hairline">
            <ShieldCheck className="w-3.5 h-3.5 text-success" />
            Stays logged in across purchases · Return right back here
          </p>
        </div>
      </div>
    </div>
  );
}

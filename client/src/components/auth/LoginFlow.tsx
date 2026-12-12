"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ApiError } from "@/services/apiClient";
import {
  completeRegistrationRequest,
  getGoogleLoginUrl,
  sendOtpRequest,
  verifyOtpRequest,
} from "@/services/auth.service";
import { useStorefront } from "@/context/StorefrontContext";

type AuthStep = "phone" | "otp" | "register";

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env.",
  oauth_state: "Google sign-in session expired. Please try again.",
  oauth_token: "Could not complete Google authentication. Please try again.",
  oauth_profile: "Could not read your Google profile.",
  email_unverified: "Your Google account email must be verified.",
  disabled: "Your account is currently disabled. Please contact support.",
  oauth_failed: "Google Sign-In failed. Please try again.",
};

export function LoginFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, authLoaded, refreshUser } = useStorefront();

  const redirectTo = searchParams.get("redirect") ?? "/account";
  const urlError = searchParams.get("error");

  const [step, setStep] = useState<AuthStep>("phone");
  const [phone, setPhone] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subscribeNewsletter, setSubscribeNewsletter] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError ? ERROR_MESSAGES[urlError] ?? "Authentication failed." : null
  );

  useEffect(() => {
    if (!authLoaded || !currentUser || urlError) return;
    if (!redirectTo.startsWith("/") || redirectTo.startsWith("//")) return;
    try {
      const loopKey = `ssc_redirect_guard_${redirectTo}`;
      const lastRedirect = Number(window.sessionStorage.getItem(loopKey) ?? "0");
      if (Date.now() - lastRedirect < 4000) return;
      window.sessionStorage.setItem(loopKey, String(Date.now()));
    } catch {
      // Ignore sessionStorage failures
    }
    router.replace(redirectTo);
  }, [authLoaded, currentUser, redirectTo, router, urlError]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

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
      router.push(redirectTo);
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
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to save profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-2xl border border-hairline shadow-xl overflow-hidden">
      <div className="px-7 py-6 border-b border-champagne/30 bg-burgundy text-white">
        <div className="flex items-center gap-2 text-champagne text-[11px] font-bold uppercase tracking-[0.22em] mb-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          SHREE SHYAM COLLECTION
        </div>
        <h1 className="font-serif text-2xl font-semibold">
          {step === "phone" && "Welcome Back"}
          {step === "otp" && "Verify Mobile OTP"}
          {step === "register" && "Complete Your Profile"}
        </h1>
        <p className="text-xs text-white/80 mt-1">
          {step === "phone" && "Sign in to discover your favourite styles."}
          {step === "otp" && `Enter the 6-digit code sent to ${maskedPhone}`}
          {step === "register" &&
            "Just one quick step to personalize your boutique experience."}
        </p>
      </div>

      <div className="p-7 space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs font-medium leading-relaxed">
            {error}
          </div>
        )}

        {step === "phone" && (
          <>
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="mobile-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-espresso mb-1.5"
                >
                  Mobile Number (India)
                </label>
                <div className="flex items-center rounded-xl border border-hairline bg-ivory/40 focus-within:border-burgundy focus-within:bg-white transition-colors overflow-hidden">
                  <span className="px-3.5 py-3 text-sm font-semibold text-espresso bg-ivory border-r border-hairline select-none">
                    +91
                  </span>
                  <input
                    id="mobile-input"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98765 43210"
                    className="w-full px-3.5 py-3 text-sm text-espresso placeholder:text-muted/60 focus:outline-none bg-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl btn-burgundy disabled:opacity-60 text-xs font-semibold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                {loading ? "Sending OTP..." : "Continue with Mobile Number"}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-hairline" />
              <span className="px-3 text-[11px] uppercase tracking-wider text-muted">
                Or continue with
              </span>
              <div className="flex-grow border-t border-hairline" />
            </div>

            <a
              href={getGoogleLoginUrl(redirectTo)}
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
              <div className="p-3 rounded-xl bg-champagne/20 border border-champagne text-espresso text-xs">
                <strong>Dev Mode Preview:</strong> Your OTP is{" "}
                <span className="font-mono font-bold text-burgundy">
                  {devOtpPreview}
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="otp-input"
                className="block text-xs font-semibold uppercase tracking-wider text-espresso mb-1.5"
              >
                Enter 6-Digit OTP
              </label>
              <input
                id="otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="w-full px-4 py-3 text-center text-xl font-bold tracking-[0.5em] rounded-xl border border-hairline bg-ivory/40 text-espresso focus:outline-none focus:border-burgundy focus:bg-white tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-3.5 rounded-xl bg-burgundy hover:bg-burgundy-hover disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-[0.15em] transition-colors cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setOtp("");
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-muted hover:text-espresso"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change number
              </button>

              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => handleSendOtp()}
                className="font-semibold text-burgundy disabled:text-muted hover:underline"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        )}

        {step === "register" && (
          <form onSubmit={handleCompleteRegistration} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-semibold uppercase tracking-wider text-espresso mb-1.5"
              >
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ananya Sharma"
                className="w-full px-4 py-3 rounded-xl border border-hairline bg-ivory/40 text-sm text-espresso focus:outline-none focus:border-burgundy focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold uppercase tracking-wider text-espresso mb-1.5"
              >
                Email Address (Optional, for order receipts)
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ananya@example.com"
                className="w-full px-4 py-3 rounded-xl border border-hairline bg-ivory/40 text-sm text-espresso focus:outline-none focus:border-burgundy focus:bg-white"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={subscribeNewsletter}
                onChange={(e) => setSubscribeNewsletter(e.target.checked)}
                className="mt-0.5 accent-burgundy"
              />
              <span>
                Send me early access to new sarees, bridal weaves, and festive
                offers.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-burgundy hover:bg-burgundy-hover disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {loading ? "Saving Profile..." : "Complete Registration"}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-hairline flex items-center justify-center text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-success" />
            Secure authentication for your shopping account
          </span>
        </div>
      </div>
    </div>
  );
}

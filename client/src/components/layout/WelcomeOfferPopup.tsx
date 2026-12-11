"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Copy, X } from "lucide-react";
import { subscribePhoneOfferRequest } from "@/services/catalog.service";
import { useStorefront } from "@/context/StorefrontContext";

const POPUP_STORAGE_KEY = "ssc_welcome_popup_v1";
const SKIP_PATH_PREFIXES = ["/admin", "/login", "/checkout", "/account"];

export function WelcomeOfferPopup() {
  const pathname = usePathname();
  const { authLoaded, currentUser, isLoginModalOpen } = useStorefront();

  const [isOpen, setIsOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shouldSkipRoute = SKIP_PATH_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  useEffect(() => {
    if (!authLoaded || shouldSkipRoute || isLoginModalOpen || currentUser) {
      return;
    }

    try {
      const seen = window.localStorage.getItem(POPUP_STORAGE_KEY);
      if (seen) return;
    } catch {
      return;
    }

    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [authLoaded, currentUser, isLoginModalOpen, shouldSkipRoute]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    try {
      if (!window.localStorage.getItem(POPUP_STORAGE_KEY)) {
        window.localStorage.setItem(POPUP_STORAGE_KEY, "dismissed");
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digits = phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await subscribePhoneOfferRequest(digits, "welcome_popup");
      const code = res.couponCode || "SHYAM10";
      setCouponCode(code);
      try {
        window.localStorage.setItem(POPUP_STORAGE_KEY, `claimed:${code}`);
      } catch {
        // Ignore storage failures
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to claim right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!couponCode) return;
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (!isOpen || shouldSkipRoute) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-offer-heading"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-[410px] rounded-md bg-white px-7 py-9 shadow-2xl border border-hairline/70 text-espresso animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-Right Close */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close welcome offer popup"
          className="absolute top-3.5 right-3.5 p-1.5 text-espresso/80 hover:text-burgundy transition-colors cursor-pointer"
        >
          <X className="w-5 h-5 stroke-[2.25]" />
        </button>

        {/* Heritage Crown & Lotus Crest Emblem */}
        <div className="flex justify-center mb-2">
          <svg
            viewBox="0 0 84 68"
            className="w-16 h-14"
            fill="none"
            aria-hidden="true"
          >
            {/* Three royal crown finials */}
            <path
              d="M27 22L22 10L34 17L42 7L50 17L62 10L57 22Z"
              fill="#D5AD72"
              stroke="#292321"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="22" cy="9" r="1.8" fill="#641E32" />
            <circle cx="42" cy="6" r="2" fill="#641E32" />
            <circle cx="62" cy="9" r="1.8" fill="#641E32" />
            {/* Heritage boutique medallion */}
            <path
              d="M42 26C31 26 24 34 24 44C24 53 32 60 42 60C52 60 60 53 60 44C60 34 53 26 42 26Z"
              fill="#FAF8F4"
              stroke="#292321"
              strokeWidth="1.4"
            />
            <path
              d="M42 30C34 30 28.5 36 28.5 44C28.5 50.5 34.5 56 42 56C49.5 56 55.5 50.5 55.5 44C55.5 36 50 30 42 30Z"
              stroke="#D5AD72"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <text
              x="42"
              y="47"
              textAnchor="middle"
              fill="#641E32"
              fontSize="11"
              fontWeight="700"
              fontFamily="Georgia, serif"
              letterSpacing="1"
            >
              SSC
            </text>
          </svg>
        </div>

        {/* Brand Editorial Heading */}
        <h2
          id="welcome-offer-heading"
          className="font-serif text-center text-[32px] sm:text-[36px] leading-tight font-medium text-[#9A2229] tracking-tight"
        >
          Step into Heritage
        </h2>

        <p className="mt-2.5 text-center text-xs sm:text-[13px] font-bold uppercase tracking-[0.14em] text-espresso leading-snug">
          GET ADDITIONAL 10% OFF
          <br />
          ON YOUR FIRST PURCHASE
        </p>

        <p className="mt-3 text-center text-[13px] text-espresso/80">
          And early access to private festive sales
        </p>

        {!couponCode ? (
          <form onSubmit={handleClaim} className="mt-6 space-y-3">
            <div className="flex items-stretch rounded-md border border-neutral-300 focus-within:border-[#932029] overflow-hidden bg-white">
              <span className="bg-neutral-200/80 border-r border-neutral-300 px-3.5 flex items-center text-sm font-medium text-espresso select-none">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="Enter Your Phone Number"
                aria-label="Enter Your Phone Number"
                className="flex-1 px-3.5 py-3 text-sm text-espresso placeholder:text-neutral-400 focus:outline-none"
                required
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 text-center font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#932029] hover:bg-[#641E32] disabled:opacity-60 text-white py-3.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
            >
              {submitting ? "UNLOCKING..." : "CLAIM NOW"}
            </button>
          </form>
        ) : (
          <div className="mt-6 rounded-md border border-champagne/70 bg-[#FAF8F4] p-4 text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-burgundy">
              Welcome Gift Unlocked
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="px-4 py-2 rounded border border-dashed border-[#932029] bg-white font-mono text-base font-bold tracking-widest text-espresso">
                {couponCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded bg-espresso hover:bg-burgundy text-white px-3 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-espresso/75">
              Apply code <strong className="font-semibold">{couponCode}</strong>{" "}
              at checkout for extra 10% off your first order.
            </p>
            <Link
              href="/products"
              onClick={handleClose}
              className="inline-block w-full rounded-md bg-[#932029] hover:bg-[#641E32] text-white py-3 text-xs font-bold uppercase tracking-[0.16em] transition-colors"
            >
              SHOP NOW
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

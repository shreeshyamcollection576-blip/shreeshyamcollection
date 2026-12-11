"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { subscribeNewsletterRequest } from "@/services/catalog.service";
import { ApiError } from "@/services/apiClient";
import { useStorefront } from "@/context/StorefrontContext";

export function NewsletterSection({
  headline,
  subcopy,
}: {
  headline?: string;
  subcopy?: string;
} = {}) {
  const { cms } = useStorefront();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await subscribeNewsletterRequest(email.trim(), "homepage");
      setSubmitted(true);
      setEmail("");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to subscribe right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="newsletter"
      className="bg-burgundy text-ivory border-t border-champagne/30 py-14 lg:py-20"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-champagne/20 border border-champagne/45 text-champagne text-[11px] font-bold uppercase tracking-[0.22em]">
          <Sparkles className="w-3.5 h-3.5" />
          THE ROYAL CIRCLE
        </span>

        <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white tracking-tight">
          {headline ?? cms.settings.newsletterHeadline}
        </h2>

        <p className="text-xs sm:text-sm text-ivory/85 max-w-xl mx-auto leading-relaxed">
          {subcopy ?? cms.settings.newsletterSubcopy}
        </p>

        {error && (
          <p className="text-xs text-champagne font-medium">{error}</p>
        )}

        {submitted ? (
          <div className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-champagne/50 text-champagne text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Thank you for joining! Use code{" "}
            <span className="font-bold text-white">SHYAM10</span> at checkout.
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5 pt-2"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-3 rounded-xl bg-white text-espresso text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-champagne"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-champagne hover:bg-champagne-light disabled:opacity-70 text-espresso text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer shrink-0"
            >
              {loading ? "Saving..." : "Subscribe"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

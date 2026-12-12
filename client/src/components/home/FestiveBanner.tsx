"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import type { CmsBannerItem } from "@/types/cms";

export function FestiveBanner({ banner }: { banner?: CmsBannerItem }) {
  const { cms, setActiveCategoryFilter } = useStorefront();
  const active = banner ?? cms.banners.FESTIVE_BANNER[0];

  if (!active) return null;

  return (
    <section
      id="festive-collection"
      className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20"
    >
      <div className="relative rounded-2xl overflow-hidden border border-champagne/40 bg-burgundy text-ivory min-h-[270px] sm:min-h-[320px] flex items-center shadow-[0_14px_36px_-12px_rgba(100,30,50,0.38)]">
        <Image
          src={active.imageUrl}
          alt={active.title}
          fill
          unoptimized
          className="object-cover object-top"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-espresso/95 via-espresso/75 to-espresso/25"
          aria-hidden="true"
        />

        <div className="relative z-10 p-8 sm:p-12 lg:p-14 max-w-2xl space-y-4">
          {active.badge && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-champagne/20 border border-champagne/50 text-champagne text-[11px] font-bold uppercase tracking-[0.22em]">
              <Sparkles className="w-3.5 h-3.5" />
              {active.badge}
            </span>
          )}
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white leading-tight">
            {active.title}
          </h2>
          {active.subtitle && (
            <p className="text-xs sm:text-sm text-ivory/85 leading-relaxed max-w-lg">
              {active.subtitle}
            </p>
          )}
          <div className="flex flex-wrap gap-3.5 pt-2">
            {active.ctaLabel && (
              <Link
                href={active.ctaHref ?? "#trending-collections"}
                onClick={() => setActiveCategoryFilter("lehengas")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-champagne hover:bg-champagne-light text-espresso text-xs font-bold uppercase tracking-[0.14em] transition-all duration-300 hover:-translate-y-0.5 shadow-sm"
              >
                {active.ctaLabel}
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            {active.secondaryLabel && (
              <Link
                href={active.secondaryHref ?? "#trending-collections"}
                onClick={() => setActiveCategoryFilter("festive-sale")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-champagne/60 text-ivory hover:bg-white/10 text-xs font-semibold uppercase tracking-[0.14em] transition-all duration-300"
              >
                {active.secondaryLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

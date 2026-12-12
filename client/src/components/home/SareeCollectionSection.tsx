"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MOCK_PRODUCTS } from "@/data/mockCatalog";
import { useStorefront } from "@/context/StorefrontContext";
import { ProductCard } from "@/components/product/ProductCard";
import type { Product } from "@/types/storefront";
import type { CmsBannerItem } from "@/types/cms";

export function SareeCollectionSection({
  products = MOCK_PRODUCTS,
  spotlight,
}: {
  products?: Product[];
  spotlight?: CmsBannerItem;
}) {
  const { cms, setActiveCategoryFilter } = useStorefront();
  const active = spotlight ?? cms.banners.SAREE_SPOTLIGHT[0];
  const sarees = products.filter((p) => p.category === "sarees").slice(0, 3);

  return (
    <section
      id="saree-collection"
      className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pb-14 lg:pb-20"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {/* Compact Heading on Phone Mode (avoids duplicate stacked banner under FestiveBanner) */}
        <div className="flex lg:hidden items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-burgundy">
              {active?.badge ?? "SAREE COLLECTION"}
            </p>
            <h2 className="font-serif text-xl font-semibold text-espresso">
              {active?.title ?? "Six Yards of Pure Heritage"}
            </h2>
          </div>
          <Link
            href={active?.ctaHref ?? "#trending-collections"}
            onClick={() => setActiveCategoryFilter("sarees")}
            className="text-[11px] font-semibold uppercase tracking-wider text-burgundy hover:underline shrink-0"
          >
            View All &rarr;
          </Link>
        </div>

        <div className="hidden lg:flex lg:col-span-4 relative rounded-2xl overflow-hidden bg-espresso text-ivory min-h-[340px] flex-col justify-end border border-champagne/30 shadow-[0_12px_30px_-10px_rgba(41,35,33,0.22)]">
          <Image
            src={active?.imageUrl ?? "/images/split-heritage.jpg"}
            alt={active?.title ?? "Saree Collection"}
            fill
            unoptimized
            className="object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/55 to-transparent"
            aria-hidden="true"
          />
          <div className="relative z-10 p-8 space-y-3.5">
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.24em] text-champagne">
              {active?.badge ?? "SAREE COLLECTION"}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white leading-snug">
              {active?.title ?? "Six Yards of Pure Heritage"}
            </h2>
            <p className="text-xs sm:text-sm text-ivory/80 leading-relaxed">
              {active?.subtitle ??
                "From royal Banarasi Katan and Kanjeevaram temple borders to light Chanderi tissue weaves."}
            </p>
            <Link
              href={active?.ctaHref ?? "#trending-collections"}
              onClick={() => setActiveCategoryFilter("sarees")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-champagne text-champagne hover:bg-champagne hover:text-espresso text-xs font-semibold uppercase tracking-wider transition-all duration-300"
            >
              {active?.ctaLabel ?? "Explore All Sarees"}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
          {sarees.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

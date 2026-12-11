"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MOCK_PRODUCTS } from "@/data/mockCatalog";
import { useStorefront } from "@/context/StorefrontContext";
import { ProductCard } from "@/components/product/ProductCard";
import type { Product } from "@/types/storefront";
import type { CmsBannerItem } from "@/types/cms";

export function KurtiCollectionSection({
  products = MOCK_PRODUCTS,
  spotlight,
}: {
  products?: Product[];
  spotlight?: CmsBannerItem;
}) {
  const { cms, setActiveCategoryFilter } = useStorefront();
  const active = spotlight ?? cms.banners.KURTI_SPOTLIGHT[0];
  const kurtisAndSuits = products
    .filter((p) => p.category === "kurtis" || p.category === "suit-sets")
    .slice(0, 3);

  return (
    <section
      id="kurti-collection"
      className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pb-14 lg:pb-20"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        <div className="lg:col-span-8 order-2 lg:order-1 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
          {kurtisAndSuits.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="lg:col-span-4 order-1 lg:order-2 relative rounded-2xl overflow-hidden bg-champagne-light text-espresso min-h-[340px] flex flex-col justify-end border border-hairline shadow-[0_10px_28px_-10px_rgba(41,35,33,0.12)]">
          <Image
            src={active?.imageUrl ?? "/images/split-everyday-clean.jpg"}
            alt={active?.title ?? "Kurti & Suit Set Collection"}
            fill
            unoptimized
            className="object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-ivory via-ivory/75 to-transparent"
            aria-hidden="true"
          />
          <div className="relative z-10 p-8 space-y-3.5">
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.24em] text-burgundy">
              {active?.badge ?? "KURTI & SUIT COLLECTION"}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso leading-snug">
              {active?.title ?? "Everyday Grace, Jaipur Craft"}
            </h2>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              {active?.subtitle ??
                "Breathable Lucknowi Chikankari kurtis and gota patti Chanderi suit sets crafted for all-day comfort."}
            </p>
            <Link
              href={active?.ctaHref ?? "#trending-collections"}
              onClick={() => setActiveCategoryFilter("kurtis")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider"
            >
              {active?.ctaLabel ?? "Shop Kurti Collection"}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

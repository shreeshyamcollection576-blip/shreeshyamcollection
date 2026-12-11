"use client";

import Image from "next/image";
import Link from "next/link";
import { CATEGORY_TILES } from "@/data/mockCatalog";
import { useStorefront } from "@/context/StorefrontContext";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { CategoryTile } from "@/types/storefront";

export function CategoryShowcase({
  categories = CATEGORY_TILES,
}: {
  categories?: CategoryTile[];
}) {
  const { setActiveCategoryFilter } = useStorefront();

  return (
    <section
      id="categories"
      className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20"
    >
      <SectionHeader
        eyebrow="SHOP BY CATEGORY"
        title="Curated Ladies Ethnic Wear"
        actionLabel="Explore all"
        actionHref="#trending-collections"
        onActionClick={() => setActiveCategoryFilter("all")}
      />

      {/* Horizontal rail on mobile, clean 6-column aligned grid on desktop */}
      <div className="flex lg:grid lg:grid-cols-6 gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2">
        {categories.map((tile) => (
          <Link
            key={tile.id}
            href={tile.href}
            onClick={() => setActiveCategoryFilter(tile.slug)}
            className="group relative min-w-[160px] sm:min-w-[185px] lg:min-w-0 aspect-[3/4] rounded-2xl overflow-hidden border border-hairline bg-espresso shadow-[0_8px_24px_-8px_rgba(41,35,33,0.18)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl shrink-0"
          >
            <Image
              src={tile.image}
              alt={tile.title}
              fill
              unoptimized
              className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-espresso/90 via-espresso/20 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-3 bottom-3.5 text-center">
              <p className="font-serif text-base font-semibold text-white">
                {tile.title}
              </p>
              <p className="text-[10px] tracking-wider uppercase text-champagne mt-0.5 mb-2.5">
                {tile.itemCount}
              </p>
              <span className="inline-block px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white text-espresso group-hover:bg-champagne transition-colors">
                Shop Now
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

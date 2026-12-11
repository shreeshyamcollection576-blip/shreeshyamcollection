"use client";

import { useMemo } from "react";
import { MOCK_PRODUCTS } from "@/data/mockCatalog";
import { useStorefront } from "@/context/StorefrontContext";
import { CategorySlug, Product } from "@/types/storefront";
import { ProductCard } from "@/components/product/ProductCard";

const FILTER_TABS: { slug: CategorySlug; label: string }[] = [
  { slug: "all", label: "All Trending" },
  { slug: "new-in", label: "New In" },
  { slug: "sarees", label: "Sarees" },
  { slug: "kurtis", label: "Kurtis" },
  { slug: "suit-sets", label: "Suit Sets" },
  { slug: "lehengas", label: "Lehengas" },
  { slug: "co-ord-sets", label: "Co-ord Sets" },
  { slug: "accessories", label: "Accessories" },
];

export function TrendingCollectionsSection({
  products = MOCK_PRODUCTS,
}: {
  products?: Product[];
}) {
  const { activeCategoryFilter, setActiveCategoryFilter } = useStorefront();

  const filteredProducts = useMemo(() => {
    if (
      activeCategoryFilter === "all" ||
      activeCategoryFilter === "festive-sale"
    ) {
      return products.slice(0, 8);
    }
    if (activeCategoryFilter === "new-in") {
      return products.filter((p) => p.isNew);
    }
    return products.filter((p) => p.category === activeCategoryFilter);
  }, [activeCategoryFilter, products]);

  return (
    <section
      id="trending-collections"
      className="bg-white/80 border-y border-hairline py-14 lg:py-20"
    >
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-9">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.26em] text-burgundy mb-1.5">
              <span className="w-4 h-px bg-champagne" />
              TRENDING COLLECTIONS
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso tracking-tight">
              Explore Signature Styles
            </h2>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {FILTER_TABS.map((tab) => {
              const isActive = activeCategoryFilter === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => setActiveCategoryFilter(tab.slug)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 border cursor-pointer ${
                    isActive
                      ? "bg-burgundy text-white border-burgundy shadow-sm"
                      : "bg-white text-espresso border-hairline hover:border-burgundy/60 hover:text-burgundy"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

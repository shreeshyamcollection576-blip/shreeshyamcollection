"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, X, ArrowRight } from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import { MOCK_PRODUCTS } from "@/data/mockCatalog";
import { fetchProductsFromApi } from "@/services/catalog.service";
import type { Product } from "@/types/storefront";

const QUICK_TAGS = [
  "Banarasi Silk",
  "Chikankari Kurti",
  "Suit Set",
  "Pastel Lehenga",
  "Co-ord Set",
  "Kundan Choker",
];

export function SearchOverlay() {
  const {
    isSearchOpen,
    setIsSearchOpen,
    addToCart,
    setActiveCategoryFilter,
  } = useStorefront();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>(MOCK_PRODUCTS.slice(0, 4));

  useEffect(() => {
    if (!isSearchOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      const q = query.trim();
      const fetched = await fetchProductsFromApi(q || undefined);
      if (active) {
        setResults(fetched.slice(0, 4));
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, isSearchOpen]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col">
      <div
        className="fixed inset-0 bg-espresso/60 backdrop-blur-xs"
        onClick={() => setIsSearchOpen(false)}
        aria-hidden="true"
      />
      <div className="relative z-10 bg-white border-b border-hairline shadow-2xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3 border-b-2 border-burgundy pb-3">
            <Search className="w-5 h-5 text-burgundy shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Banarasi sarees, Lucknowi kurtis, suit sets, lehengas, co-ords..."
              className="w-full text-base sm:text-lg text-espresso placeholder:text-muted/70 focus:outline-none bg-transparent"
            />
            <button
              type="button"
              onClick={() => setIsSearchOpen(false)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-muted hover:text-espresso hover:bg-ivory"
              aria-label="Close search"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted mr-1">
              Popular:
            </span>
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="text-xs px-3 py-1 rounded-full bg-ivory border border-hairline text-espresso hover:border-burgundy hover:text-burgundy transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                {query.trim()
                  ? `Showing ${results.length} matching pieces`
                  : "Curated Recommendations"}
              </p>
              <Link
                href="/#trending-collections"
                onClick={() => {
                  setActiveCategoryFilter("all");
                  setIsSearchOpen(false);
                }}
                className="text-xs font-semibold text-burgundy inline-flex items-center gap-1 hover:underline"
              >
                Browse Full Catalogue
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {results.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">
                No pieces matched &ldquo;{query}&rdquo;. Try searching for{" "}
                <button
                  type="button"
                  onClick={() => setQuery("Silk")}
                  className="text-burgundy font-semibold underline"
                >
                  Silk
                </button>{" "}
                or{" "}
                <button
                  type="button"
                  onClick={() => setQuery("Lehenga")}
                  className="text-burgundy font-semibold underline"
                >
                  Lehenga
                </button>
                .
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {results.map((item) => (
                  <div
                    key={item.id}
                    className="flex sm:flex-col gap-3 p-2.5 rounded-xl border border-hairline bg-ivory/40 hover:border-champagne transition-colors"
                  >
                    <div className="relative w-20 sm:w-full aspect-[3/4] rounded-lg overflow-hidden shrink-0 bg-ivory">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        unoptimized
                        className="object-cover object-top"
                      />
                    </div>
                    <div className="flex flex-col justify-between flex-1">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-muted">
                          {item.fabric}
                        </p>
                        <h4 className="text-sm font-medium text-espresso line-clamp-2 mt-0.5">
                          {item.name}
                        </h4>
                        <p className="text-sm font-bold text-burgundy tabular-nums mt-1">
                          ₹{item.price.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(item);
                          setIsSearchOpen(false);
                        }}
                        className="mt-2 w-full py-1.5 px-3 rounded-lg btn-burgundy text-xs font-semibold"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

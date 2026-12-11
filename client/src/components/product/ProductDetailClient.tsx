"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import { apiRequest } from "@/services/apiClient";
import type { ProductDetailPayload } from "@/services/catalog.service";
import { MOCK_PRODUCTS } from "@/data/mockCatalog";
import type { Product } from "@/types/storefront";
import { ProductCard } from "@/components/product/ProductCard";

const DETAIL_FALLBACK_GALLERY: Record<string, string[]> = {
  sarees: [
    "/images/hero-royal-drape-2026.jpg",
    "/images/split-heritage.jpg",
    "/images/prod-saree-ivory.jpg",
  ],
  kurtis: [
    "/images/hero-handloom-2026.jpg",
    "/images/split-everyday-clean.jpg",
    "/images/prod-kurti-ivory.jpg",
  ],
  "suit-sets": [
    "/images/split-everyday-clean.jpg",
    "/images/hero-handloom-2026.jpg",
    "/images/prod-kurta-anarkali.jpg",
  ],
  lehengas: [
    "/images/hero-festive-edit-2026.jpg",
    "/images/festive-banner.jpg",
    "/images/cat-lehengas.jpg",
  ],
  "co-ord-sets": [
    "/images/cat-co-ord-sets.jpg",
    "/images/split-everyday-clean.jpg",
  ],
  accessories: [
    "/images/cat-accessories.jpg",
    "/images/hero-festive-edit-2026.jpg",
  ],
};

export function ProductDetailClient({
  product,
  recommendedProducts = [],
}: {
  product: ProductDetailPayload;
  recommendedProducts?: Product[];
}) {
  const router = useRouter();
  const {
    currentUser,
    wishlistIds,
    toggleWishlist,
    addToCart,
    openLoginModal,
    cms,
  } = useStorefront();

  useEffect(() => {
    if (!currentUser) return;
    void apiRequest("/activity", {
      method: "POST",
      body: JSON.stringify({
        productId: product.slug || product.id,
        action: "VIEWED",
      }),
    }).catch(() => undefined);
  }, [currentUser, product.id, product.slug]);
  const baseImages =
    product.images && product.images.length > 0
      ? product.images
      : (product.galleryImages ?? [product.image]).map((url, idx) => ({
          id: `${product.id}-img-${idx}`,
          url,
          altText: product.name,
          isPrimary: idx === 0,
        }));

  const fallbackPool =
    DETAIL_FALLBACK_GALLERY[product.category] ?? [
      "/images/hero-royal-drape-2026.jpg",
      "/images/split-heritage.jpg",
    ];
  const existingUrls = new Set(baseImages.map((img) => img.url));
  const extraFallbackImages =
    baseImages.length >= 2
      ? []
      : fallbackPool
          .filter((url) => !existingUrls.has(url))
          .slice(0, 2)
          .map((url, idx) => ({
            id: `${product.id}-fallback-${idx}`,
            url,
            altText: `${product.name} — Alternate Look ${idx + 1}`,
            isPrimary: false,
          }));
  const galleryImages = [...baseImages, ...extraFallbackImages];
  const reviews = product.reviews ?? [];
  const variants = product.variants ?? [];

  const [selectedColor, setSelectedColor] = useState(
    product.swatches?.[0]?.name ?? "Default"
  );
  const [selectedSize, setSelectedSize] = useState(
    product.sizes?.[0] ?? "Free Size"
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const resolvedRecommendations =
    recommendedProducts.length > 0
      ? recommendedProducts
      : MOCK_PRODUCTS.filter((p) => p.slug !== product.slug).slice(0, 8);

  const safeIndex =
    galleryImages.length > 0 ? activeIndex % galleryImages.length : 0;

  const handlePrevImage = () => {
    if (galleryImages.length <= 1) return;
    setActiveIndex(
      (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
    );
  };

  const handleNextImage = () => {
    if (galleryImages.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % galleryImages.length);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (galleryImages.length <= 1) return;
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (galleryImages.length <= 1 || !touchStartRef.current) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) handleNextImage();
      else handlePrevImage();
    }
  };

  const isWishlisted = wishlistIds.includes(product.id);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const matchedVariant = variants.find(
    (v) => v.size === selectedSize && v.colorName === selectedColor
  );
  const totalStock = matchedVariant
    ? matchedVariant.stockQty
    : variants.reduce((acc, v) => acc + v.stockQty, 0);

  const freeShippingRupees = Math.round(
    (cms.settings.freeShippingPaise || 99900) / 100
  );

  return (
    <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8">
      <div className="mb-4 flex items-center gap-2 text-xs text-muted">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-espresso hover:text-burgundy font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Collections
        </Link>
        <span>/</span>
        <span className="capitalize">{product.category.replace("-", " ")}</span>
        <span>/</span>
        <span className="text-espresso truncate">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Compact Interactive Slider Gallery (Proportion-matched to details) */}
        <div className="lg:col-span-5 max-w-[360px] sm:max-w-[380px] w-full mx-auto lg:mx-0 space-y-2.5">
          <div
            className="relative h-[340px] sm:h-[390px] lg:h-[420px] w-full rounded-2xl overflow-hidden bg-white border border-hairline shadow-sm touch-pan-y select-none group"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translate3d(-${safeIndex * 100}%, 0, 0)` }}
            >
              {galleryImages.map((img, idx) => (
                <div
                  key={img.id || `${product.id}-slide-${idx}`}
                  className="relative w-full h-full shrink-0"
                >
                  <Image
                    src={img.url}
                    alt={img.altText ?? product.name}
                    fill
                    unoptimized
                    priority={idx === 0}
                    className="object-cover object-top"
                  />
                </div>
              ))}
            </div>

            {product.badge && (
              <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-burgundy text-white text-[11px] font-bold uppercase tracking-wider shadow-sm">
                {product.badge}
              </span>
            )}

            {/* Desktop Left / Right Slide Arrows (Mobile uses swipe + dots) */}
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label="Previous product image"
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-burgundy hover:text-white text-espresso shadow-md items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next product image"
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-burgundy hover:text-white text-espresso shadow-md items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Bottom Indicator Dots */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-black/40 backdrop-blur-xs px-2.5 py-1.5">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={`dot-${img.id}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === safeIndex
                          ? "w-5 bg-champagne"
                          : "w-1.5 bg-white/60 hover:bg-white"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {galleryImages.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`relative h-16 sm:h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    safeIndex === idx
                      ? "border-burgundy ring-1 ring-burgundy"
                      : "border-hairline opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.altText ?? product.name}
                    fill
                    unoptimized
                    className="object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Details */}
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-2 border-b border-hairline pb-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-burgundy">
                {product.fabric}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-espresso">
                <Star className="w-4 h-4 fill-champagne text-champagne" />
                {product.rating} ({product.reviewCount} reviews)
              </span>
            </div>

            <h1 className="font-serif text-2xl sm:text-4xl font-semibold text-espresso leading-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 pt-2 tabular-nums">
              <span className="text-2xl sm:text-3xl font-bold text-espresso">
                ₹{product.price.toLocaleString("en-IN")}
              </span>
              {product.mrp > product.price && (
                <>
                  <span className="text-base text-muted line-through">
                    ₹{product.mrp.toLocaleString("en-IN")}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-burgundy/10 text-burgundy text-xs font-bold">
                    {discountPct}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-muted">Inclusive of all taxes</p>
          </div>

          {/* Colour Selector */}
          {product.swatches.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-espresso">
                Colour: <span className="text-burgundy">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.swatches.map((swatch, idx) => {
                  const active = selectedColor === swatch.name;
                  return (
                    <button
                      key={swatch.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(swatch.name);
                        if (galleryImages.length > 1) {
                          setActiveIndex(idx % galleryImages.length);
                        }
                      }}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                        active
                          ? "border-burgundy bg-burgundy/5 text-espresso ring-1 ring-burgundy"
                          : "border-hairline bg-white text-muted hover:border-espresso"
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-hairline"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      {swatch.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-espresso">
                Select Size: <span className="text-burgundy">{selectedSize}</span>
              </p>
              <span className="text-xs text-muted">
                {totalStock > 0 ? `${totalStock} in stock` : "Made to order"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[3.25rem] px-4 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      active
                        ? "bg-burgundy text-white border-burgundy"
                        : "bg-white text-espresso border-hairline hover:border-burgundy"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => addToCart(product, selectedSize, selectedColor)}
              className="flex-1 min-w-[140px] py-3.5 px-5 rounded-xl border border-burgundy text-burgundy hover:bg-burgundy/5 text-xs font-semibold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Bag
            </button>
            <button
              type="button"
              onClick={() => {
                addToCart(product, selectedSize, selectedColor, false);
                if (currentUser) {
                  router.push("/checkout");
                } else {
                  openLoginModal();
                }
              }}
              className="flex-1 min-w-[140px] py-3.5 px-5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              Buy Now
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                isWishlisted
                  ? "bg-burgundy text-white border-burgundy"
                  : "bg-white text-espresso border-hairline hover:border-burgundy"
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-5 h-5 ${isWishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Description & Care */}
          <div className="card-surface p-5 space-y-3 text-sm text-ink/85 leading-relaxed">
            <h2 className="font-serif text-base font-semibold text-espresso">
              Craftsmanship &amp; Details
            </h2>
            <p>{product.description}</p>
            {product.careInstructions && (
              <p className="text-xs text-muted pt-1">
                <strong className="text-espresso">Care:</strong>{" "}
                {product.careInstructions}
              </p>
            )}
          </div>

          {/* Boutique Guarantees */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-hairline">
              <Truck className="w-4 h-4 text-burgundy shrink-0" />
              <span>Free shipping ₹{freeShippingRupees}+</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-hairline">
              <RotateCcw className="w-4 h-4 text-burgundy shrink-0" />
              <span>7-Day Easy Exchanges</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-hairline">
              <ShieldCheck className="w-4 h-4 text-burgundy shrink-0" />
              <span>Authentic Quality Check</span>
            </div>
          </div>

          {/* Reviews */}
          {reviews.length > 0 && (
            <div className="pt-4 space-y-3">
              <h2 className="font-serif text-lg font-semibold text-espresso">
                Customer Reviews
              </h2>
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="card-surface p-4 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-espresso inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 text-burgundy" />
                      {rev.userName}
                    </span>
                    <span className="text-champagne-dark font-bold">
                      ★ {rev.rating}/5
                    </span>
                  </div>
                  {rev.title && (
                    <p className="font-semibold text-espresso">{rev.title}</p>
                  )}
                  <p className="text-muted leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommended Other Products Section */}
      {resolvedRecommendations.length > 0 && (
        <section className="mt-12 sm:mt-14 pt-8 sm:pt-10 border-t border-hairline">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-burgundy">
                Curated For You
              </p>
              <h2 className="font-serif text-xl sm:text-3xl font-semibold text-espresso mt-1">
                Recommended Styles For You
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-burgundy hover:underline shrink-0"
            >
              View All &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {resolvedRecommendations.map((rec) => (
              <ProductCard key={rec.id} product={rec} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

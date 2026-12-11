"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Star, Zap } from "lucide-react";
import { Product } from "@/types/storefront";
import { useStorefront } from "@/context/StorefrontContext";

interface ProductCardProps {
  product: Product;
}

const FALLBACK_SECOND_BY_CATEGORY: Record<string, string[]> = {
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

export function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();
  const { currentUser, wishlistIds, toggleWishlist, addToCart, openLoginModal } =
    useStorefront();
  const [selectedColor, setSelectedColor] = useState(
    product.swatches[0]?.name ?? "Default"
  );
  const [selectedSize, setSelectedSize] = useState(
    product.sizes[0] ?? "Free Size"
  );
  const [activeSlide, setActiveSlide] = useState(0);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);

  const gallery = useMemo(() => {
    const base =
      product.galleryImages && product.galleryImages.length >= 2
        ? product.galleryImages
        : product.hoverImage
        ? [product.image, product.hoverImage]
        : [
            product.image,
            (
              FALLBACK_SECOND_BY_CATEGORY[product.category] ?? [
                "/images/hero-royal-drape-2026.jpg",
                "/images/split-heritage.jpg",
              ]
            ).find((url) => url !== product.image) ??
              "/images/split-heritage.jpg",
          ];
    return Array.from(new Set(base.filter(Boolean))).slice(0, 4);
  }, [product.category, product.galleryImages, product.hoverImage, product.image]);

  const hasMultipleImages = gallery.length > 1;
  const safeSlide = activeSlide % gallery.length;

  const isWishlisted = wishlistIds.includes(product.id);
  const discountPct = Math.round(
    ((product.mrp - product.price) / product.mrp) * 100
  );

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultipleImages) return;
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    didSwipeRef.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultipleImages || !touchStartRef.current) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) {
      didSwipeRef.current = true;
      if (dx < 0) {
        setActiveSlide((prev) => (prev + 1) % gallery.length);
      } else {
        setActiveSlide((prev) => (prev - 1 + gallery.length) % gallery.length);
      }
    }
  };

  const handleAdd = () => {
    addToCart(product, selectedSize, selectedColor);
  };

  const handleBuyNow = () => {
    addToCart(product, selectedSize, selectedColor, false);
    if (currentUser) {
      router.push("/checkout");
    } else {
      openLoginModal();
    }
  };

  return (
    <article className="group card-surface overflow-hidden flex flex-col">
      {/* 3:4 Portrait Dual-Image Container (Hover on Desktop + Swipe on Mobile) */}
      <div
        className="relative aspect-[3/4] overflow-hidden bg-ivory touch-pan-y"
        onMouseEnter={() => {
          if (hasMultipleImages) setActiveSlide(1);
        }}
        onMouseLeave={() => {
          if (hasMultipleImages) setActiveSlide(0);
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Link
          href={`/products/${product.slug}`}
          onClick={(e) => {
            if (didSwipeRef.current) {
              e.preventDefault();
              didSwipeRef.current = false;
            }
          }}
          className="block w-full h-full"
        >
          <div
            className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translate3d(-${safeSlide * 100}%, 0, 0)` }}
          >
            {gallery.map((imgUrl, idx) => (
              <div
                key={`${product.id}-img-${idx}`}
                className="relative w-full h-full shrink-0"
              >
                <Image
                  src={imgUrl}
                  alt={
                    idx === 0
                      ? product.name
                      : `${product.name} — alternate look ${idx + 1}`
                  }
                  fill
                  unoptimized
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
              </div>
            ))}
          </div>
        </Link>

        {/* Single Clean Top-Left Badge */}
        {product.badge && (
          <span
            className={`absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wider uppercase shadow-xs ${
              product.badge === "NEW"
                ? "bg-champagne text-espresso"
                : "bg-burgundy text-white"
            }`}
          >
            {product.badge}
          </span>
        )}

        {/* Top-Right Wishlist Toggle */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          className={`absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shadow-sm transition-all duration-200 cursor-pointer ${
            isWishlisted
              ? "bg-burgundy text-white scale-105"
              : "bg-white/95 text-espresso hover:text-burgundy hover:scale-105"
          }`}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>

        {/* Minimal Slide Indicator Dots (Touch swipe on mobile / Hover swap on desktop) */}
        {hasMultipleImages && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-black/25 backdrop-blur-xs px-2 py-1">
            {gallery.map((_, idx) => (
              <button
                key={`${product.id}-dot-${idx}`}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveSlide(idx);
                }}
                aria-label={`View image ${idx + 1} of ${product.name}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === safeSlide
                    ? "w-3.5 bg-champagne"
                    : "w-1.5 bg-white/65 hover:bg-white"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Compact Responsive Card Metadata */}
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
        <div className="space-y-1 sm:space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[9px] sm:text-[11px] font-semibold uppercase tracking-wider text-muted truncate">
              {product.fabric}
            </span>
            <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-[11px] font-semibold text-espresso shrink-0">
              <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-champagne text-champagne" />
              {product.rating}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="block group-hover:text-burgundy transition-colors"
          >
            <h3 className="text-[11px] sm:text-sm font-medium text-espresso leading-snug line-clamp-2 min-h-[1.95rem] sm:min-h-[2.45rem] group-hover:text-burgundy">
              {product.name}
            </h3>
          </Link>

          <div className="pt-0.5 flex flex-wrap items-baseline gap-1.5 sm:gap-2 tabular-nums">
            <span className="text-xs sm:text-base font-bold text-espresso">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-[10px] sm:text-xs text-muted line-through">
                  ₹{product.mrp.toLocaleString("en-IN")}
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-burgundy">
                  {discountPct}% OFF
                </span>
              </>
            )}
          </div>

          {/* Colour Swatches & Inline Size Selector Side-by-Side */}
          <div className="pt-1 flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              {product.swatches.map((swatch, idx) => {
                const isActive = selectedColor === swatch.name;
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => {
                      setSelectedColor(swatch.name);
                      if (hasMultipleImages) {
                        setActiveSlide(idx % gallery.length);
                      }
                    }}
                    title={swatch.name}
                    aria-label={`Select colour ${swatch.name}`}
                    className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border transition-transform cursor-pointer ${
                      isActive
                        ? "ring-2 ring-burgundy ring-offset-1 scale-110 border-white"
                        : "border-hairline hover:scale-110"
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>

            {product.sizes.length > 0 && (
              <div
                className="flex items-center gap-1 flex-wrap justify-end"
                role="group"
                aria-label="Select size"
              >
                {product.sizes.map((size) => {
                  const lower = size.toLowerCase();
                  const shortLabel = lower.includes("free")
                    ? "Free"
                    : lower.includes("one")
                    ? "1 Size"
                    : size;
                  const isSizeSelected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      title={size}
                      aria-pressed={isSizeSelected}
                      className={`px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-semibold border transition-colors cursor-pointer ${
                        isSizeSelected
                          ? "bg-burgundy text-white border-burgundy"
                          : "bg-ivory text-espresso/80 border-hairline hover:border-burgundy"
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Compact Mobile Bag Icon + Single-Line Buy Now CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleAdd}
            title="Add to Bag"
            aria-label={`Add ${product.name} to bag`}
            className="w-8 h-8 sm:w-auto sm:h-9 sm:px-3.5 rounded-full sm:rounded-xl border border-burgundy text-burgundy hover:bg-burgundy/5 text-[11px] font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add</span>
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            className="flex-1 h-8 sm:h-9 px-2.5 rounded-xl btn-burgundy text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.06em] sm:tracking-[0.08em] whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import type { CmsBannerItem } from "@/types/cms";

interface TiltState {
  rotateX: number;
  rotateY: number;
  glowX: number;
  glowY: number;
  active: boolean;
}

const INITIAL_TILT: TiltState = {
  rotateX: 0,
  rotateY: 0,
  glowX: 50,
  glowY: 30,
  active: false,
};

export function HeroCarousel({ slides: propSlides }: { slides?: CmsBannerItem[] }) {
  const { cms } = useStorefront();
  const slides =
    propSlides && propSlides.length > 0 ? propSlides : cms.banners.HERO_SLIDE;

  const [current, setCurrent] = useState(0);
  const [tilt, setTilt] = useState<TiltState>(INITIAL_TILT);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const total = slides.length;
  const safeIndex = current % total;
  const slide = slides[safeIndex];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const yRatio = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateY: (xRatio - 0.5) * 14,
      rotateX: (0.5 - yRatio) * 12,
      glowX: Math.round(xRatio * 100),
      glowY: Math.round(yRatio * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt(INITIAL_TILT);
  };

  // Determine symmetric offset in [-floor(total/2), +floor(total/2)] for 3D Runway Deck
  const getDeckOffset = (idx: number) => {
    let diff = (idx - safeIndex + total) % total;
    if (diff > Math.floor(total / 2)) {
      diff -= total;
    }
    return diff;
  };

  return (
    <section className="relative w-full overflow-hidden bg-[#1D1514] text-ivory border-b border-champagne/25">
      {/* Ambient Royal Aurora Glows */}
      <div
        className="pointer-events-none absolute -top-28 -left-20 w-[420px] h-[420px] rounded-full bg-burgundy/40 blur-[110px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-10 w-[480px] h-[480px] rounded-full bg-champagne/20 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(rgba(213, 173, 114, 0.35) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Couture Typography Column (Desktop only — mobile shows clean card deck) */}
          <div className="hidden lg:block lg:col-span-5 space-y-5 lg:space-y-6 order-2 lg:order-1">
            {slide.badge && (
              <div
                key={`badge-${slide.id}`}
                className="hero-slide-reveal inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-champagne/45 bg-white/5 backdrop-blur-md text-champagne text-[11px] font-bold tracking-[0.22em] uppercase"
              >
                <Sparkles className="w-3.5 h-3.5 text-champagne animate-pulse" />
                <span>{slide.badge}</span>
              </div>
            )}

            <h1
              key={`title-${slide.id}`}
              className="hero-slide-reveal font-serif text-3xl sm:text-5xl lg:text-[52px] font-semibold leading-[1.09] tracking-tight text-ivory"
            >
              {slide.title}
            </h1>

            {slide.subtitle && (
              <p
                key={`sub-${slide.id}`}
                className="hero-slide-reveal text-sm sm:text-base text-ivory/75 leading-relaxed max-w-lg"
              >
                {slide.subtitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              {slide.ctaLabel && (
                <Link
                  href={slide.ctaHref ?? "#new-arrivals"}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-champagne hover:bg-[#e2be87] text-espresso text-xs font-bold uppercase tracking-[0.16em] shadow-[0_12px_28px_-8px_rgba(213,173,114,0.5)] transition-all duration-300 hover:-translate-y-0.5"
                >
                  <span>{slide.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
              {slide.secondaryLabel && (
                <Link
                  href={slide.secondaryHref ?? "#saree-collection"}
                  className="px-6 py-3.5 rounded-full border border-ivory/30 bg-white/5 hover:bg-white/15 backdrop-blur-xs text-ivory text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-300"
                >
                  {slide.secondaryLabel}
                </Link>
              )}
            </div>

            {/* Interactive Runway Selector Strip */}
            <div className="pt-4 border-t border-white/10 space-y-4">
              {total > 1 && (
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setCurrent(idx)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold tracking-[0.16em] transition-all cursor-pointer ${
                          idx === safeIndex
                            ? "bg-burgundy text-ivory border border-champagne/50 shadow-sm"
                            : "bg-white/5 text-ivory/60 hover:text-ivory border border-white/10"
                        }`}
                        aria-label={`Select Look ${idx + 1}: ${s.title}`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrent((prev) => (prev - 1 + total) % total)
                      }
                      className="w-9 h-9 rounded-full border border-white/20 bg-white/5 hover:bg-champagne hover:text-espresso hover:border-champagne text-ivory flex items-center justify-center transition-colors cursor-pointer"
                      aria-label="Previous hero look"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrent((prev) => (prev + 1) % total)}
                      className="w-9 h-9 rounded-full border border-white/20 bg-white/5 hover:bg-champagne hover:text-espresso hover:border-champagne text-ivory flex items-center justify-center transition-colors cursor-pointer"
                      aria-label="Next hero look"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-5 text-[11px] uppercase tracking-[0.18em] text-champagne/80 font-medium">
                <span>2026 Heritage Lookbook</span>
                <span className="w-1 h-1 rounded-full bg-champagne" />
                <span>Pure Silk &amp; Handloom Craft</span>
              </div>
            </div>
          </div>

          {/* Right 3D Kinetic Runway Deck */}
          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col items-center">
            <div
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              onTouchStart={(e) => {
                if (total <= 1) return;
                const t = e.touches[0];
                if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                if (total <= 1 || !touchStartRef.current) return;
                const t = e.changedTouches[0];
                if (!t) return;
                const dx = t.clientX - touchStartRef.current.x;
                const dy = t.clientY - touchStartRef.current.y;
                touchStartRef.current = null;
                if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) {
                  if (dx < 0) {
                    setCurrent((prev) => (prev + 1) % total);
                  } else {
                    setCurrent((prev) => (prev - 1 + total) % total);
                  }
                }
              }}
              className="relative w-full max-w-[620px] h-[390px] sm:h-[470px] lg:h-[520px] flex items-center justify-center touch-pan-y"
              style={{ perspective: "1400px" }}
            >
              {/* Floating Orbital Halo Behind Deck */}
              <div
                className="pointer-events-none absolute w-[320px] sm:w-[400px] h-[320px] sm:h-[400px] rounded-full border border-champagne/25 hero-orbit-back"
                aria-hidden="true"
              />

              {/* 3D Card Stack */}
              <div
                className={`relative w-full h-full flex items-center justify-center transition-transform duration-300 ease-out ${
                  tilt.active ? "" : "hero-float-3d"
                }`}
                style={{
                  transformStyle: "preserve-3d",
                  transform: tilt.active
                    ? `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`
                    : undefined,
                }}
              >
                {slides.map((item, idx) => {
                  const offset = getDeckOffset(idx);
                  const isCenter = offset === 0;
                  const clamped = Math.max(-2, Math.min(2, offset));

                  const translateX = clamped * 128;
                  const translateY = Math.abs(clamped) * 14;
                  const translateZ = isCenter ? 60 : -Math.abs(clamped) * 85;
                  const rotateY = clamped * -18;
                  const rotateZ = clamped * 4.5;
                  const scale = isCenter ? 1 : Math.max(0.76, 1 - Math.abs(clamped) * 0.14);
                  const opacity = Math.abs(offset) > 1 ? 0 : isCenter ? 1 : 0.72;
                  const zIndex = 30 - Math.abs(clamped) * 10;

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (!isCenter) setCurrent(idx);
                      }}
                      role={isCenter ? undefined : "button"}
                      tabIndex={isCenter ? undefined : 0}
                      onKeyDown={(e) => {
                        if (!isCenter && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          setCurrent(idx);
                        }
                      }}
                      aria-label={isCenter ? undefined : `Preview look: ${item.title}`}
                      className={`absolute w-[265px] sm:w-[320px] lg:w-[345px] aspect-[3/4] rounded-[26px] overflow-hidden border transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isCenter
                          ? "border-champagne/80 shadow-[0_32px_70px_-18px_rgba(0,0,0,0.8)]"
                          : "border-white/20 shadow-[0_22px_45px_-16px_rgba(0,0,0,0.65)] cursor-pointer hover:opacity-95"
                      }`}
                      style={{
                        zIndex,
                        opacity,
                        transformStyle: "preserve-3d",
                        transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
                      }}
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.title}
                        fill
                        priority={idx === 0}
                        unoptimized
                        className="object-cover object-top transition-transform duration-700"
                        style={{
                          transform:
                            isCenter && tilt.active
                              ? `scale(1.06) translate3d(${-tilt.rotateY * 0.4}px, ${tilt.rotateX * 0.4}px, 0)`
                              : "scale(1.01)",
                        }}
                      />

                      {/* Dynamic Silk Sheen on Center Card */}
                      {isCenter && (
                        <div
                          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                          style={{
                            background: `radial-gradient(circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(255, 240, 210, 0.25), transparent 55%)`,
                          }}
                          aria-hidden="true"
                        />
                      )}

                      <div
                        className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#1D1514]/90 via-[#1D1514]/35 to-transparent"
                        aria-hidden="true"
                      />

                      {/* Floating Top Tag on Active Card */}
                      {isCenter && (
                        <div className="hero-badge-float absolute top-4 left-4 rounded-full border border-white/30 bg-[#1D1514]/70 backdrop-blur-md px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-champagne">
                          Look {String(idx + 1).padStart(2, "0")} · 2026 Edit
                        </div>
                      )}

                      {/* Bottom Caption + Mobile Quick Shop CTA */}
                      <div className="absolute bottom-4 left-4 right-4 text-ivory flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-serif text-sm sm:text-base font-medium leading-snug line-clamp-1">
                            {item.title}
                          </p>
                          {!isCenter && (
                            <p className="text-[10px] uppercase tracking-[0.18em] text-champagne mt-0.5">
                              Tap to view look
                            </p>
                          )}
                        </div>
                        {isCenter && item.ctaLabel && (
                          <Link
                            href={item.ctaHref ?? "#new-arrivals"}
                            className="lg:hidden shrink-0 inline-flex items-center gap-1 rounded-full bg-champagne text-espresso px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider shadow-md"
                          >
                            Shop <ArrowRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Minimal Mobile Dots Under Card */}
            {total > 1 && (
              <div className="mt-3 flex lg:hidden items-center justify-center gap-2">
                {slides.map((s, idx) => (
                  <button
                    key={`m-dot-${s.id}`}
                    type="button"
                    onClick={() => setCurrent(idx)}
                    aria-label={`View slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex
                        ? "w-6 bg-champagne"
                        : "w-1.5 bg-white/35 hover:bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

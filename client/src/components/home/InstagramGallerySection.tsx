"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useStorefront } from "@/context/StorefrontContext";
import type { CmsBannerItem } from "@/types/cms";

function InstagramGlyph({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export function InstagramGallerySection({
  tiles,
  instagramHandle,
}: {
  tiles?: CmsBannerItem[];
  instagramHandle?: string;
}) {
  const { cms } = useStorefront();
  const activeTiles =
    tiles && tiles.length > 0 ? tiles : cms.banners.INSTAGRAM_TILE;
  const handle = instagramHandle ?? cms.settings.instagramHandle;

  return (
    <section
      id="instagram-gallery"
      className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pb-14 lg:pb-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-2">
        <div className="flex-1">
          <SectionHeader eyebrow="STYLE DIARIES" title="Spotted in Shree Shyam" />
        </div>
        <Link
          href="#newsletter"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-burgundy hover:underline mb-8"
        >
          <InstagramGlyph className="w-4 h-4" />
          {handle}
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {activeTiles.map((post) => (
          <Link
            key={post.id}
            href={post.ctaHref ?? "#trending-collections"}
            className="group relative aspect-square rounded-2xl overflow-hidden border border-hairline bg-white shadow-[0_6px_20px_-8px_rgba(41,35,33,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
          >
            <Image
              src={post.imageUrl}
              alt={post.title}
              fill
              unoptimized
              className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-espresso/75 opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-3.5 flex flex-col justify-between text-white">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-champagne">
                  {post.badge ?? "Lookbook"}
                </span>
                <InstagramGlyph className="w-3.5 h-3.5 text-white" />
              </div>
              <p className="text-xs leading-snug line-clamp-2">{post.title}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

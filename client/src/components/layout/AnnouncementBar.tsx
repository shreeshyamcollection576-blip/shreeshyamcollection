"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, Truck, RotateCcw } from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";
import type { CmsAnnouncement } from "@/types/cms";

export function AnnouncementBar({
  announcements,
}: {
  announcements?: CmsAnnouncement[];
}) {
  const { cms } = useStorefront();
  const items =
    announcements && announcements.length > 0
      ? announcements
      : cms.announcements;

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) return null;

  const safeIndex = activeIndex % items.length;
  const icons = [Truck, RotateCcw, Sparkles];

  return (
    <div className="bg-espresso text-ivory border-b border-champagne/20">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-center lg:justify-between text-[11px] sm:text-xs font-medium tracking-wider">
        {/* Desktop 3-up trust/promo strip */}
        {items.slice(0, 3).map((ann, idx) => {
          const Icon = icons[idx % icons.length];
          const isLast = idx === Math.min(items.length, 3) - 1;
          const content = (
            <span className="inline-flex items-center gap-2">
              <Icon className="w-3.5 h-3.5 text-champagne" />
              <span>{ann.text}</span>
            </span>
          );
          return (
            <div
              key={ann.id}
              className={`hidden lg:flex items-center gap-2 ${
                isLast ? "text-champagne" : ""
              }`}
            >
              {ann.linkUrl ? (
                <Link href={ann.linkUrl} className="hover:underline">
                  {content}
                </Link>
              ) : (
                content
              )}
            </div>
          );
        })}

        {/* Mobile/Tablet rotating single announcement */}
        <div className="lg:hidden flex items-center gap-2 text-center truncate">
          <Sparkles className="w-3.5 h-3.5 text-champagne shrink-0" />
          {items[safeIndex].linkUrl ? (
            <Link href={items[safeIndex].linkUrl} className="truncate hover:underline">
              {items[safeIndex].text}
            </Link>
          ) : (
            <span className="truncate">{items[safeIndex].text}</span>
          )}
        </div>
      </div>
    </div>
  );
}

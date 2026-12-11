"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { NavItem } from "@/types/storefront";
import { useStorefront } from "@/context/StorefrontContext";

interface MegaMenuProps {
  item: NavItem;
  onClose: () => void;
}

export function MegaMenu({ item, onClose }: MegaMenuProps) {
  const { setActiveCategoryFilter } = useStorefront();

  if (!item.megaMenu) return null;

  const handleLinkClick = () => {
    setActiveCategoryFilter(item.slug);
    onClose();
  };

  return (
    <div
      className="absolute left-0 right-0 top-full bg-white border-b border-hairline shadow-xl z-40"
      onMouseLeave={onClose}
    >
      <div className="max-w-[1680px] mx-auto px-6 lg:px-8 py-8 grid grid-cols-12 gap-8">
        <div className="col-span-7 grid grid-cols-2 gap-8">
          {item.megaMenu.columns.map((col) => (
            <div key={col.heading}>
              <h4 className="font-serif text-sm font-semibold uppercase tracking-wider text-burgundy mb-3 pb-2 border-b border-hairline">
                {col.heading}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      onClick={handleLinkClick}
                      className="text-sm text-ink/85 hover:text-burgundy hover:translate-x-1 transition-all inline-flex items-center gap-1.5"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="col-span-5">
          <Link
            href={item.megaMenu.featured.href}
            onClick={handleLinkClick}
            className="group flex items-stretch rounded-xl overflow-hidden bg-ivory border border-hairline hover:border-champagne transition-colors"
          >
            <div className="relative w-40 shrink-0 aspect-[3/4] overflow-hidden">
              <Image
                src={item.megaMenu.featured.image}
                alt={item.megaMenu.featured.title}
                fill
                unoptimized
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="p-5 flex flex-col justify-between">
              <div>
                <span className="inline-block text-[10px] font-bold tracking-[0.2em] uppercase px-2.5 py-1 rounded-full bg-burgundy text-white mb-3">
                  {item.megaMenu.featured.badge}
                </span>
                <h5 className="font-serif text-lg font-semibold text-espresso mb-1.5">
                  {item.megaMenu.featured.title}
                </h5>
                <p className="text-xs text-muted leading-relaxed">
                  {item.megaMenu.featured.subtitle}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-burgundy mt-4">
                Explore Collection
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

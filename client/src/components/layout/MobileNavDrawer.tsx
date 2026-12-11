"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Heart, User, X } from "lucide-react";
import { mapCmsNavItems } from "@/lib/cms-helpers";
import type { NavItem } from "@/types/storefront";
import { useStorefront } from "@/context/StorefrontContext";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function MobileNavDrawer({
  navItems: propNavItems,
  brandName,
  brandSubname,
}: {
  navItems?: NavItem[];
  brandName?: string;
  brandSubname?: string;
}) {
  const {
    cms,
    isMobileNavOpen,
    setIsMobileNavOpen,
    setActiveCategoryFilter,
    wishlistIds,
  } = useStorefront();
  const [expandedSlug, setExpandedSlug] = useState<string | null>("sarees");

  if (!isMobileNavOpen) return null;

  const navItems = propNavItems ?? mapCmsNavItems(cms.navigation);

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      <div
        className="fixed inset-0 bg-espresso/55 backdrop-blur-xs"
        onClick={() => setIsMobileNavOpen(false)}
        aria-hidden="true"
      />
      <aside
        className="relative w-[86%] max-w-sm bg-white h-full flex flex-col shadow-2xl z-10 overflow-hidden"
        aria-label="Mobile Navigation"
      >
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between bg-ivory/60">
          <BrandLogo
            compact
            brandName={brandName ?? cms.settings.brandName}
            brandSubname={brandSubname ?? cms.settings.brandSubname}
          />
          <button
            type="button"
            onClick={() => setIsMobileNavOpen(false)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-espresso hover:bg-hairline/50"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-hairline">
          {navItems.map((item) => {
            const hasSub = Boolean(item.megaMenu);
            const isExpanded = expandedSlug === item.slug;

            return (
              <div key={item.slug} className="py-3">
                <div className="flex items-center justify-between">
                  <Link
                    href={item.href}
                    onClick={() => {
                      setActiveCategoryFilter(item.slug);
                      setIsMobileNavOpen(false);
                    }}
                    className={`text-sm font-semibold tracking-wider uppercase py-1 ${
                      item.highlight ? "text-burgundy" : "text-espresso"
                    }`}
                  >
                    {item.label}
                  </Link>
                  {hasSub && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSlug(isExpanded ? null : item.slug)
                      }
                      className="w-9 h-9 flex items-center justify-center text-muted"
                      aria-label={`Toggle ${item.label} submenu`}
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          isExpanded ? "rotate-180 text-burgundy" : ""
                        }`}
                      />
                    </button>
                  )}
                </div>

                {hasSub && isExpanded && item.megaMenu && (
                  <div className="mt-2 pl-3 space-y-3 border-l-2 border-champagne/60">
                    {item.megaMenu.columns.map((col) => (
                      <div key={col.heading}>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-1.5">
                          {col.heading}
                        </p>
                        <ul className="space-y-1.5">
                          {col.links.map((link) => (
                            <li key={link.label}>
                              <Link
                                href={link.href}
                                onClick={() => {
                                  setActiveCategoryFilter(item.slug);
                                  setIsMobileNavOpen(false);
                                }}
                                className="block text-sm text-ink/85 py-0.5 hover:text-burgundy"
                              >
                                {link.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-5 bg-ivory border-t border-hairline grid grid-cols-2 gap-3">
          <Link
            href="/account"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-hairline bg-white text-xs font-semibold text-espresso"
          >
            <User className="w-4 h-4 text-burgundy" />
            Login / Account
          </Link>
          <Link
            href="/#trending-collections"
            onClick={() => setIsMobileNavOpen(false)}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-hairline bg-white text-xs font-semibold text-espresso"
          >
            <Heart className="w-4 h-4 text-burgundy" />
            Wishlist ({wishlistIds.length})
          </Link>
        </div>
      </aside>
    </div>
  );
}

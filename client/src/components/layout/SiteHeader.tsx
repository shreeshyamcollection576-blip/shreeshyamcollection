"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { mapCmsNavItems } from "@/lib/cms-helpers";
import type { PublicCmsPayload } from "@/types/cms";
import { useStorefront } from "@/context/StorefrontContext";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { MegaMenu } from "@/components/layout/MegaMenu";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { LoginModal } from "@/components/auth/LoginModal";

const emptySubscribe = () => () => {};

export function SiteHeader({ initialCms }: { initialCms?: PublicCmsPayload }) {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const {
    cms: contextCms,
    currentUser,
    cartCount,
    wishlistIds,
    activeCategoryFilter,
    setActiveCategoryFilter,
    setIsCartOpen,
    setIsSearchOpen,
    setIsMobileNavOpen,
  } = useStorefront();

  const hydratedUser = isHydrated ? currentUser : null;
  const hydratedCartCount = isHydrated ? cartCount : 0;
  const hydratedWishlistCount = isHydrated ? wishlistIds.length : 0;

  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const cms = initialCms ?? contextCms;
  const navItems = mapCmsNavItems(cms.navigation);

  const activeMegaItem = navItems.find(
    (item) => item.slug === hoveredSlug && item.megaMenu
  );

  return (
    <>
      <AnnouncementBar announcements={cms.announcements} />
      <header
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-hairline shadow-xs"
        onMouseLeave={() => setHoveredSlug(null)}
      >
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[74px] flex items-center justify-between gap-4">
          {/* Mobile Menu Button */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(true)}
              className="w-10 h-10 -ml-2 rounded-lg flex items-center justify-center text-espresso hover:bg-ivory"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Brand Logo */}
          <div className="shrink-0">
            <BrandLogo
              brandName={cms.settings.brandName}
              brandSubname={cms.settings.brandSubname}
            />
          </div>

          {/* Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-4 xl:gap-6"
            aria-label="Main Navigation"
          >
            {navItems.map((item) => {
              const isSelected = activeCategoryFilter === item.slug;
              return (
                <div
                  key={item.slug}
                  onMouseEnter={() =>
                    setHoveredSlug(item.megaMenu ? item.slug : null)
                  }
                >
                  <Link
                    href={item.href}
                    onClick={() => {
                      setActiveCategoryFilter(item.slug);
                      setHoveredSlug(null);
                    }}
                    className={`relative py-2 text-[11px] xl:text-xs font-semibold tracking-[0.1em] uppercase transition-colors whitespace-nowrap ${
                      item.highlight
                        ? "text-burgundy hover:text-burgundy-hover"
                        : isSelected
                        ? "text-burgundy"
                        : "text-espresso hover:text-burgundy"
                    }`}
                  >
                    {item.label}
                    <span
                      className={`absolute left-0 right-0 -bottom-0.5 h-0.5 bg-burgundy transition-transform origin-left ${
                        isSelected || hoveredSlug === item.slug
                          ? "scale-x-100"
                          : "scale-x-0"
                      }`}
                    />
                  </Link>
                </div>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="w-10 h-10 rounded-full flex items-center justify-center text-espresso hover:text-burgundy hover:bg-ivory transition-colors"
              aria-label="Search products"
            >
              <Search className="w-[19px] h-[19px]" />
            </button>

            <Link
              href={hydratedUser ? "/account" : "/login"}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 h-10 rounded-full text-espresso hover:text-burgundy hover:bg-ivory transition-colors"
              aria-label="Account and Login"
            >
              <span className="relative">
                <User className="w-[19px] h-[19px]" />
                {hydratedUser && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-white" />
                )}
              </span>
              {hydratedUser?.name && (
                <span className="text-xs font-semibold text-espresso max-w-[80px] truncate">
                  {hydratedUser.name.split(" ")[0]}
                </span>
              )}
            </Link>

            <Link
              href="/#trending-collections"
              className="relative hidden sm:flex w-10 h-10 rounded-full items-center justify-center text-espresso hover:text-burgundy hover:bg-ivory transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-[19px] h-[19px]" />
              {hydratedWishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-champagne text-espresso text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {hydratedWishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative w-10 h-10 rounded-full flex items-center justify-center text-espresso hover:text-burgundy hover:bg-ivory transition-colors"
              aria-label="Open Shopping Bag"
            >
              <ShoppingBag className="w-[19px] h-[19px]" />
              <span className="absolute top-1.5 right-1 min-w-4 h-4 px-1 rounded-full bg-burgundy text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {hydratedCartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Dropdown */}
        {activeMegaItem && (
          <MegaMenu
            item={activeMegaItem}
            onClose={() => setHoveredSlug(null)}
          />
        )}
      </header>

      <MobileNavDrawer
        navItems={navItems}
        brandName={cms.settings.brandName}
        brandSubname={cms.settings.brandSubname}
      />
      <SearchOverlay />
      <CartDrawer />
      <LoginModal />
    </>
  );
}

"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CartItem, CategorySlug, Product } from "@/types/storefront";
import type { PublicCmsPayload } from "@/types/cms";
import { DEFAULT_CMS } from "@/data/defaultCms";
import { fetchCmsFromApi } from "@/services/catalog.service";
import { getCurrentUserRequest, type AuthUser } from "@/services/auth.service";
import { apiRequest } from "@/services/apiClient";

const CART_STORAGE_KEY = "ssc_cart_v1";
const WISHLIST_STORAGE_KEY = "ssc_wishlist_v1";

interface StorefrontContextValue {
  cms: PublicCmsPayload;
  refreshCms: () => Promise<void>;
  currentUser: AuthUser | null;
  authLoaded: boolean;
  refreshUser: () => Promise<AuthUser | null>;
  cart: CartItem[];
  wishlistIds: string[];
  isCartOpen: boolean;
  isSearchOpen: boolean;
  isMobileNavOpen: boolean;
  isLoginModalOpen: boolean;
  loginReturnPath: string | null;
  activeCategoryFilter: CategorySlug;
  cartCount: number;
  cartSubtotal: number;
  setIsCartOpen: (open: boolean) => void;
  setIsSearchOpen: (open: boolean) => void;
  setIsMobileNavOpen: (open: boolean) => void;
  openLoginModal: (returnPath?: string) => void;
  closeLoginModal: () => void;
  setActiveCategoryFilter: (slug: CategorySlug) => void;
  addToCart: (
    product: Product,
    size?: string,
    color?: string,
    openDrawer?: boolean
  ) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  updateCartQty: (
    productId: string,
    size: string,
    color: string,
    delta: number
  ) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cms, setCms] = useState<PublicCmsPayload>(DEFAULT_CMS);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginReturnPath, setLoginReturnPath] = useState<string | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] =
    useState<CategorySlug>("all");

  const openLoginModal = useCallback((returnPath?: string) => {
    setLoginReturnPath(
      returnPath ??
        (typeof window !== "undefined" ? window.location.pathname : "/")
    );
    setIsLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setIsLoginModalOpen(false);
  }, []);

  const refreshCms = useCallback(async () => {
    const live = await fetchCmsFromApi();
    setCms(live);
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await getCurrentUserRequest();
      setCurrentUser(res.user);
      setAuthLoaded(true);
      return res.user;
    } catch {
      setCurrentUser(null);
      setAuthLoaded(true);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    void fetchCmsFromApi().then((live) => {
      if (active) setCms(live);
    });

    void getCurrentUserRequest()
      .then((res) => {
        if (active) {
          setCurrentUser(res.user);
          setAuthLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setCurrentUser(null);
          setAuthLoaded(true);
        }
      });

    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const rawCart = window.localStorage.getItem(CART_STORAGE_KEY);
        if (rawCart) {
          const parsed = JSON.parse(rawCart) as CartItem[];
          if (Array.isArray(parsed)) setCart(parsed);
        }
        const rawWishlist = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
        if (rawWishlist) {
          const parsedW = JSON.parse(rawWishlist) as string[];
          if (Array.isArray(parsedW)) setWishlistIds(parsedW);
        }
      } catch {
        // Ignore malformed localStorage
      } finally {
        setStorageReady(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(
        WISHLIST_STORAGE_KEY,
        JSON.stringify(wishlistIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds, storageReady]);

  const addToCart = (
    product: Product,
    size?: string,
    color?: string,
    openDrawer = true
  ) => {
    const selectedSize = size ?? product.sizes[0] ?? "Free Size";
    const selectedColor = color ?? product.swatches[0]?.name ?? "Default";

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.selectedSize === selectedSize &&
          item.selectedColor === selectedColor
      );

      if (existingIndex > -1) {
        return prev.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...prev,
        { product, quantity: 1, selectedSize, selectedColor },
      ];
    });

    if (openDrawer) {
      setIsCartOpen(true);
    }

    if (currentUser) {
      void apiRequest("/activity", {
        method: "POST",
        body: JSON.stringify({
          productId: product.slug || product.id,
          action: "ADDED_TO_CART",
        }),
      }).catch(() => undefined);
    }
  };

  const removeFromCart = (productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(
            item.product.id === productId &&
            item.selectedSize === size &&
            item.selectedColor === color
          )
      )
    );
  };

  const updateCartQty = (
    productId: string,
    size: string,
    color: string,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (
            item.product.id === productId &&
            item.selectedSize === size &&
            item.selectedColor === color
          ) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [cart]
  );

  const value: StorefrontContextValue = {
    cms,
    refreshCms,
    currentUser,
    authLoaded,
    refreshUser,
    cart,
    wishlistIds,
    isCartOpen,
    isSearchOpen,
    isMobileNavOpen,
    isLoginModalOpen,
    loginReturnPath,
    activeCategoryFilter,
    cartCount,
    cartSubtotal,
    setIsCartOpen,
    setIsSearchOpen,
    setIsMobileNavOpen,
    openLoginModal,
    closeLoginModal,
    setActiveCategoryFilter,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    toggleWishlist,
  };

  return (
    <StorefrontContext.Provider value={value}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used inside StorefrontProvider");
  }
  return ctx;
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, Trash2, X, ShieldCheck } from "lucide-react";
import { useStorefront } from "@/context/StorefrontContext";

export function CartDrawer() {
  const router = useRouter();
  const {
    cms,
    currentUser,
    cart,
    isCartOpen,
    setIsCartOpen,
    openLoginModal,
    cartCount,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
  } = useStorefront();

  if (!isCartOpen) return null;

  const freeShippingThreshold = Math.max(
    0,
    Math.round((cms.settings.freeShippingPaise || 99900) / 100)
  );
  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - cartSubtotal
  );
  const progressPct =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((cartSubtotal / freeShippingThreshold) * 100))
      : 100;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-espresso/55 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      <aside
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
        aria-label="Shopping Cart"
      >
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-ivory/70">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-burgundy" />
            <h2 className="font-serif text-lg font-semibold text-espresso">
              Your Shopping Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-muted hover:text-espresso hover:bg-hairline/40"
            aria-label="Close shopping bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="px-6 py-3 bg-ivory/40 border-b border-hairline">
          <p className="text-xs text-espresso font-medium mb-1.5">
            {remainingForFreeShipping === 0
              ? "You've unlocked Complimentary Insured Shipping!"
              : `Add ₹${remainingForFreeShipping.toLocaleString("en-IN")} more for Free Shipping`}
          </p>
          <div className="h-1.5 w-full rounded-full bg-hairline overflow-hidden">
            <div
              className="h-full bg-burgundy transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-hairline">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-ivory flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-burgundy" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-espresso mb-1">
                Your bag is currently empty
              </h3>
              <p className="text-sm text-muted max-w-xs mb-6">
                Explore handwoven Banarasi sarees, festive lehengas, and
                tailored kurta sets.
              </p>
              <Link
                href="#trending"
                onClick={() => setIsCartOpen(false)}
                className="px-6 py-2.5 rounded-lg bg-burgundy text-white text-xs font-semibold uppercase tracking-wider hover:bg-burgundy-hover transition-colors"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.product.id}-${item.selectedSize}-${item.selectedColor}`}
                className="py-4 flex gap-4"
              >
                <div className="relative w-20 aspect-[3/4] rounded-lg overflow-hidden bg-ivory shrink-0 border border-hairline">
                  <Image
                    src={item.product.image}
                    alt={item.product.name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-medium text-espresso leading-snug line-clamp-2">
                        {item.product.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(
                            item.product.id,
                            item.selectedSize,
                            item.selectedColor
                          )
                        }
                        className="text-muted hover:text-danger p-1"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      {item.selectedColor} · {item.selectedSize}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-hairline rounded-lg bg-ivory/40">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(
                            item.product.id,
                            item.selectedSize,
                            item.selectedColor,
                            -1
                          )
                        }
                        className="w-7 h-7 flex items-center justify-center text-espresso hover:text-burgundy"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(
                            item.product.id,
                            item.selectedSize,
                            item.selectedColor,
                            1
                          )
                        }
                        className="w-7 h-7 flex items-center justify-center text-espresso hover:text-burgundy"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-espresso tabular-nums">
                      ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Subtotal */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-hairline bg-ivory/60 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Subtotal</span>
              <span className="text-lg font-bold text-espresso tabular-nums">
                ₹{cartSubtotal.toLocaleString("en-IN")}
              </span>
            </div>
            <p className="text-[11px] text-muted flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
              Taxes included. Razorpay UPI, Cards & COD available at checkout.
            </p>
            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                if (currentUser) {
                  router.push("/checkout");
                } else {
                  openLoginModal();
                }
              }}
              className="block text-center w-full py-3.5 rounded-lg bg-burgundy hover:bg-burgundy-hover text-white text-xs font-semibold uppercase tracking-[0.15em] transition-colors shadow-sm cursor-pointer"
            >
              {currentUser ? "Proceed to Checkout" : "Login & Checkout"}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

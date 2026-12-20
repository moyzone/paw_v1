"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "./CartProvider";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function CartDrawer() {
  const { cart, drawerOpen, closeDrawer, updateQuantity, removeItem, mutating } = useCart();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  const progressPct = Math.min(100, Math.round((cart.subtotalInr / 799) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart"
        className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-theme flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={20} />
            <h2 className="text-lg font-bold">
              Your Cart{" "}
              <span className="text-sm font-normal text-secondary">
                ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="p-2 rounded-full hover:bg-gray-100 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Free shipping progress */}
        {cart.items.length > 0 && (
          <div className="px-6 py-3 bg-gray-50 border-b border-theme">
            <div className="flex items-center gap-2 text-xs font-medium mb-1.5">
              <Truck size={15} className="text-accent shrink-0" />
              {cart.freeShippingRemainingInr > 0 ? (
                <span>
                  Add <strong>{formatInr(cart.freeShippingRemainingInr)}</strong> more for{" "}
                  <strong>FREE shipping</strong>
                </span>
              ) : (
                <span className="text-green-700 font-semibold">
                  You unlocked FREE pan-India shipping!
                </span>
              )}
            </div>
            <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-black transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <ShoppingBag size={28} className="text-secondary" />
              </div>
              <p className="text-lg font-bold mb-1">Your cart is empty</p>
              <p className="text-sm text-secondary mb-6 max-w-xs">
                Explore our natural dog and cat shampoos crafted with our Pure Paw Promise.
              </p>
              <Link
                href="/Products"
                onClick={closeDrawer}
                className="px-6 py-2.5 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90 transition"
              >
                Shop Products
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {cart.items.map((item) => {
                const maxQty = Math.min(item.stock, 10);
                return (
                  <div key={item.productId} className="py-4 flex gap-4">
                    <Link
                      href={`/Products/${item.slug}`}
                      onClick={closeDrawer}
                      className="w-20 h-20 rounded-xl border border-theme bg-white flex items-center justify-center p-2 shrink-0"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-auto object-contain"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/Products/${item.slug}`}
                          onClick={closeDrawer}
                          className="font-semibold text-sm hover:underline truncate"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-secondary hover:text-red-600 p-1 cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <p className="text-xs text-secondary mt-0.5">{item.volume}</p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        {/* Quantity stepper */}
                        <div className="inline-flex items-center border border-theme rounded-full">
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 hover:bg-gray-100 rounded-l-full cursor-pointer disabled:opacity-40"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={mutating || item.quantity >= maxQty}
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 hover:bg-gray-100 rounded-r-full cursor-pointer disabled:opacity-40"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        {/* Line price */}
                        <div className="text-right">
                          <p className="text-sm font-bold">{formatInr(item.lineTotalInr)}</p>
                          {item.lineMrpInr > item.lineTotalInr && (
                            <p className="text-[11px] text-secondary line-through">
                              {formatInr(item.lineMrpInr)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.items.length > 0 && (
          <div className="px-6 py-5 border-t border-theme bg-gray-50 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-secondary">Subtotal</span>
                <span className="font-semibold">{formatInr(cart.subtotalInr)}</span>
              </div>
              {cart.savingsInr > 0 && (
                <div className="flex justify-between text-green-700 text-xs font-medium">
                  <span>You Save</span>
                  <span>-{formatInr(cart.savingsInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs">
                <span className="text-secondary">Shipping</span>
                <span className={cart.shippingInr === 0 ? "text-green-700 font-semibold" : ""}>
                  {cart.shippingInr === 0 ? "FREE" : formatInr(cart.shippingInr)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-theme">
                <span>Total</span>
                <span>{formatInr(cart.totalInr)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90 transition"
              >
                Proceed to Checkout <ArrowRight size={16} />
              </Link>
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="w-full text-center py-2.5 rounded-full border border-theme bg-white text-xs font-semibold hover:bg-gray-100 transition"
              >
                View Full Cart
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

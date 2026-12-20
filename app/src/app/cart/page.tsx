"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useCart } from "../Components/CartProvider";
import { useAuth } from "../Components/AuthProvider";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function CartPage() {
  const { cart, loading, mutating, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();

  const progressPct = Math.min(100, Math.round((cart.subtotalInr / 799) * 100));

  return (
    <div className="min-h-[calc(100vh-140px)] bg-theme-gradient py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <Link
              href="/Products"
              className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-accent mb-2"
            >
              <ArrowLeft size={15} /> Continue Shopping
            </Link>
            <h1 className="text-3xl font-bold">
              Shopping Cart{" "}
              <span className="text-lg font-normal text-secondary">
                ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"})
              </span>
            </h1>
          </div>

          {cart.items.length > 0 && (
            <button
              type="button"
              disabled={mutating}
              onClick={clearCart}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-theme bg-white text-xs font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
            >
              <Trash2 size={14} /> Clear Cart
            </button>
          )}
        </div>

        {loading ? (
          <div className="bg-white border border-theme rounded-2xl p-12 text-center text-secondary">
            Loading your cart...
          </div>
        ) : cart.items.length === 0 ? (
          <div className="bg-white border border-theme rounded-2xl p-14 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <ShoppingBag size={28} className="text-secondary" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
            <p className="text-secondary text-sm max-w-md mx-auto mb-6">
              Add Pawthentic natural dog or cat shampoos to your cart to get started.
            </p>
            <Link
              href="/Products"
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-accent text-white font-semibold text-sm hover:opacity-90 transition"
            >
              Browse Products <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            {/* Cart Items Column */}
            <div className="lg:col-span-2 space-y-4">
              {/* Free shipping bar */}
              <div className="bg-white border border-theme rounded-2xl p-4">
                <div className="flex items-center gap-2 text-sm mb-2">
                  <Truck size={18} className="text-accent shrink-0" />
                  {cart.freeShippingRemainingInr > 0 ? (
                    <span>
                      Add <strong>{formatInr(cart.freeShippingRemainingInr)}</strong> more to
                      get <strong>FREE pan-India shipping</strong>
                    </span>
                  ) : (
                    <span className="text-green-700 font-semibold">
                      Awesome! Your order qualifies for FREE pan-India shipping.
                    </span>
                  )}
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-black transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Item Cards */}
              <div className="bg-white border border-theme rounded-2xl divide-y divide-gray-100 overflow-hidden">
                {cart.items.map((item) => {
                  const maxQty = Math.min(item.stock, 10);
                  return (
                    <div key={item.productId} className="p-5 sm:p-6 flex gap-4 sm:gap-6">
                      <Link
                        href={`/Products/${item.slug}`}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-theme bg-white flex items-center justify-center p-2 shrink-0"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-auto object-contain"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                              {item.category === "DOG" ? "DOG CARE" : "CAT CARE"} ·{" "}
                              {item.volume}
                            </span>
                            <Link
                              href={`/Products/${item.slug}`}
                              className="block text-base sm:text-lg font-bold hover:underline truncate"
                            >
                              {item.name}
                            </Link>
                            <p className="text-xs text-secondary mt-0.5">
                              {formatInr(item.priceInr)} each
                              {item.mrpInr > item.priceInr && (
                                <span className="ml-1.5 line-through">
                                  {formatInr(item.mrpInr)}
                                </span>
                              )}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => removeItem(item.productId)}
                            aria-label={`Remove ${item.name}`}
                            className="p-2 rounded-lg text-secondary hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-4">
                          <div className="inline-flex items-center border border-theme rounded-full">
                            <button
                              type="button"
                              disabled={mutating}
                              onClick={() =>
                                updateQuantity(item.productId, item.quantity - 1)
                              }
                              aria-label="Decrease quantity"
                              className="p-2 hover:bg-gray-100 rounded-l-full cursor-pointer disabled:opacity-40"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-9 text-center text-sm font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={mutating || item.quantity >= maxQty}
                              onClick={() =>
                                updateQuantity(item.productId, item.quantity + 1)
                              }
                              aria-label="Increase quantity"
                              className="p-2 hover:bg-gray-100 rounded-r-full cursor-pointer disabled:opacity-40"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <div className="text-right">
                            <p className="text-lg font-extrabold">
                              {formatInr(item.lineTotalInr)}
                            </p>
                            {item.lineMrpInr > item.lineTotalInr && (
                              <p className="text-xs text-secondary line-through">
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
            </div>

            {/* Order Summary Column */}
            <aside className="bg-white border border-theme rounded-2xl p-6 sticky top-24 space-y-5">
              <h2 className="text-xl font-bold">Order Summary</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-secondary">
                    MRP Total ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"})
                  </span>
                  <span>{formatInr(cart.mrpTotalInr)}</span>
                </div>

                {cart.savingsInr > 0 && (
                  <div className="flex justify-between text-green-700 font-medium">
                    <span>Product Discount</span>
                    <span>-{formatInr(cart.savingsInr)}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-secondary">Shipping</span>
                  <span className={cart.shippingInr === 0 ? "text-green-700 font-semibold" : ""}>
                    {cart.shippingInr === 0 ? "FREE" : formatInr(cart.shippingInr)}
                  </span>
                </div>

                <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-theme">
                  <span>Total Payable</span>
                  <span>{formatInr(cart.totalInr)}</span>
                </div>
                <p className="text-xs text-secondary">Inclusive of all taxes</p>
              </div>

              <Link
                href="/checkout"
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full bg-accent text-white font-semibold hover:opacity-90 transition"
              >
                Proceed to Checkout <ArrowRight size={17} />
              </Link>

              {!user && (
                <div className="p-3.5 rounded-xl bg-gray-50 border border-theme text-xs text-secondary">
                  <Link
                    href="/login?next=/cart"
                    className="font-semibold text-accent underline underline-offset-2"
                  >
                    Sign in
                  </Link>{" "}
                  to sync this cart to your account and use your saved shipping addresses.
                </div>
              )}

              <div className="pt-3 border-t border-theme flex items-center gap-2 text-xs text-secondary">
                <ShieldCheck size={16} className="text-accent shrink-0" />
                <span>100% authentic products shipped directly from Pawthentic.</span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import type { StoreProduct } from "@/lib/products";
import { useCart } from "../Components/CartProvider";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getDiscountPercent(mrp: number, price: number): number {
  if (mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

interface ProductsClientProps {
  products: StoreProduct[];
}

export default function ProductsClient({ products }: ProductsClientProps) {
  const { addItem, mutating } = useCart();
  const [category, setCategory] = useState<"ALL" | "DOG" | "CAT">("ALL");

  const filteredProducts =
    category === "ALL"
      ? products
      : products.filter((product) => product.category === category);

  return (
    <main className="bg-theme-gradient text-[var(--text-primary)] overflow-hidden">
      {/* HEADER */}
      <section className="py-20 text-center px-6 max-w-6xl mx-auto">
        <motion.h1
          className="text-4xl md:text-5xl font-extrabold text-accent mb-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          Our <span className="text-accent-light">Products</span>
        </motion.h1>
        <motion.p
          className="text-secondary max-w-3xl mx-auto text-lg mb-8"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          Discover our premium range of natural pet shampoos, carefully formulated for different pet needs. Order directly from Pawthentic with our Pure Paw Promise.
        </motion.p>

        {/* Category Filter */}
        <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-white border border-theme shadow-xs">
          {(
            [
              { key: "ALL", label: "All Products" },
              { key: "DOG", label: "Dog Care" },
              { key: "CAT", label: "Cat Care" },
            ] as const
          ).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setCategory(key)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                category === key
                  ? "bg-accent text-white"
                  : "text-secondary hover:text-black"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* PRODUCTS GRID */}
      <section className="pb-16 px-6 max-w-6xl mx-auto">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-theme">
            <p className="text-lg font-semibold mb-1">No products available right now</p>
            <p className="text-sm text-secondary">Check back soon for new arrivals.</p>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-3">
            {filteredProducts.map((product, i) => {
              const discount = getDiscountPercent(product.mrpInr, product.priceInr);
              return (
                <motion.div
                  key={product.id}
                  className="bg-[var(--background)] rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all border border-theme flex flex-col group"
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                >
                  {/* Product Image */}
                  <Link
                    href={`/Products/${product.slug}`}
                    className="relative h-72 bg-white flex items-center justify-center overflow-hidden p-4"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-auto object-contain group-hover:scale-105 transition-transform"
                    />
                    {discount > 0 && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 text-xs font-bold bg-black text-white rounded-full">
                        {discount}% OFF
                      </span>
                    )}
                    {product.stock === 0 ? (
                      <span className="absolute top-3 right-3 px-2.5 py-1 text-xs font-semibold bg-red-600 text-white rounded-full">
                        Out of Stock
                      </span>
                    ) : product.stock <= 10 ? (
                      <span className="absolute top-3 right-3 px-2.5 py-1 text-xs font-semibold bg-amber-100 text-amber-900 rounded-full">
                        Only {product.stock} left
                      </span>
                    ) : null}
                  </Link>

                  {/* Product Info */}
                  <div className="p-8 flex-1 flex flex-col">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-accent uppercase tracking-wider">
                        {product.category === "DOG" ? "DOG CARE" : "CAT CARE"}
                      </span>
                      <span className="text-xs font-medium text-secondary">
                        {product.volume}
                      </span>
                    </div>

                    <h3 className="text-2xl font-bold mb-2">{product.name}</h3>
                    <p className="text-sm text-accent-light font-semibold mb-4">
                      {product.tagline}
                    </p>
                    <p className="text-secondary text-sm flex-1 mb-5">
                      {product.description}
                    </p>

                    {/* Key Benefits */}
                    <div className="mb-6">
                      <h4 className="font-semibold text-accent mb-3 text-sm">Key Benefits:</h4>
                      <ul className="space-y-2">
                        {product.benefits.slice(0, 3).map((benefit, idx) => (
                          <li key={idx} className="text-secondary text-sm flex items-center gap-2">
                            <span className="text-accent">✓</span> {benefit}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Price Block */}
                    <div className="flex items-baseline gap-2.5 mb-5 pt-4 border-t border-theme">
                      <span className="text-2xl font-extrabold text-accent">
                        {formatInr(product.priceInr)}
                      </span>
                      {product.mrpInr > product.priceInr && (
                        <span className="text-sm text-secondary line-through">
                          {formatInr(product.mrpInr)}
                        </span>
                      )}
                      <span className="text-xs text-secondary ml-auto">Incl. taxes</span>
                    </div>

                    {/* CTA Buttons */}
                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        disabled={product.stock <= 0 || mutating}
                        onClick={() => addItem(product, 1, { openDrawer: true })}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-accent hover:opacity-90 text-white font-semibold px-4 py-3 rounded-full text-sm transition disabled:opacity-40 cursor-pointer"
                      >
                        <ShoppingCart size={16} />
                        {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
                      </button>
                      <Link
                        href={`/Products/${product.slug}`}
                        className="inline-flex items-center justify-center border border-theme text-black hover:bg-black hover:text-white font-semibold px-4 py-3 rounded-full text-sm transition"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* INGREDIENTS HIGHLIGHT */}
      <section className="py-20 bg-[var(--background)] border-t border-theme px-6">
        <motion.h2
          className="text-3xl md:text-4xl font-bold text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          Natural <span className="text-accent">Ingredients</span> You Can Trust
        </motion.h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
          {[
            { name: "Oatmeal", emoji: "🌾", benefit: "Soothes & protects sensitive skin" },
            { name: "Aloe Vera", emoji: "🌿", benefit: "Healing & anti-inflammatory" },
            { name: "Coconut Oil", emoji: "🥥", benefit: "Deep moisturizing & conditioning" },
            { name: "Almond", emoji: "🫘", benefit: "Antioxidant & nourishing" },
          ].map(({ name, emoji, benefit }, i) => (
            <motion.div
              key={name}
              className="p-6 bg-[var(--gradient-end)] rounded-xl text-center border border-theme hover:shadow-md transition-shadow"
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              <div className="text-4xl mb-3">{emoji}</div>
              <h3 className="font-bold text-accent mb-2">{name}</h3>
              <p className="text-secondary text-sm">{benefit}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* WHY OUR PRODUCTS */}
      <section className="py-20 px-6 max-w-5xl mx-auto text-center">
        <motion.h2
          className="text-3xl md:text-4xl font-bold mb-8"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          Why Choose <span className="text-accent">Pawthentic Products?</span>
        </motion.h2>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: "🔬",
              title: "Scientifically Formulated",
              desc: "Each product combines natural ingredients with proven science for maximum effectiveness.",
            },
            {
              icon: "✅",
              title: "Dermatologist Tested",
              desc: "Safe, gentle, and tested by professionals to ensure they're perfect for sensitive skin.",
            },
            {
              icon: "🌍",
              title: "Eco-Conscious",
              desc: "We're committed to sustainable sourcing and environmentally responsible practices.",
            },
          ].map(({ icon, title, desc }, i) => (
            <motion.div
              key={title}
              className="p-8 bg-[var(--background)] rounded-2xl border border-theme hover:shadow-lg transition-shadow"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.2 }}
            >
              <div className="text-5xl mb-4">{icon}</div>
              <h3 className="text-xl font-bold text-accent mb-3">{title}</h3>
              <p className="text-secondary">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="py-20 bg-accent-gradient text-white text-center">
        <motion.h2
          className="text-3xl md:text-4xl font-bold mb-6"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          Give Your Pets the Pawthentic Experience
        </motion.h2>
        <motion.p
          className="text-white/90 max-w-2xl mx-auto mb-8"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          Shop directly from Pawthentic for fresh batches and our Pure Paw Promise — guaranteed.
        </motion.p>
        <Link
          href="/ContactUs"
          className="inline-block bg-white text-black font-semibold px-8 py-3 rounded-full shadow-lg hover:bg-gray-200 transition-transform transform hover:scale-105"
        >
          Have Questions? Contact Us
        </Link>
      </section>
    </main>
  );
}

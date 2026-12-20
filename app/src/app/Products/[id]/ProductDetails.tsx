"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Droplet,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Truck,
} from "lucide-react";
import type { StoreProduct } from "@/lib/products";
import { useCart } from "../../Components/CartProvider";

interface MetaPixelWindow {
  fbq?: (event: string, action: string, params?: Record<string, unknown>) => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getDiscountPercent(mrp: number, price: number): number {
  if (mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

interface ProductDetailsProps {
  product: StoreProduct | null;
  relatedProducts: StoreProduct[];
}

export default function ProductDetails({
  product,
  relatedProducts,
}: ProductDetailsProps) {
  const router = useRouter();
  const { addItem, mutating } = useCart();
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product || typeof window === "undefined") return;
    const pixelWindow = window as unknown as MetaPixelWindow;
    if (pixelWindow.fbq) {
      pixelWindow.fbq("track", "ViewContent", {
        content_name: product.name,
        content_ids: [product.sku],
        content_type: "product",
        value: product.priceInr,
        currency: "INR",
      });
    }
  }, [product]);

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-theme-gradient">
        <div className="text-center px-4">
          <h1 className="text-4xl font-bold text-accent mb-4">Product Not Found</h1>
          <p className="text-secondary mb-8">
            The product you&apos;re looking for doesn&apos;t exist or is currently unavailable.
          </p>
          <Link
            href="/Products"
            className="inline-block bg-accent hover:opacity-90 text-white font-semibold px-8 py-3 rounded-full transition"
          >
            Back to Products
          </Link>
        </div>
      </div>
    );
  }

  const maxQty = Math.min(product.stock, 10);
  const inStock = product.stock > 0;
  const discount = getDiscountPercent(product.mrpInr, product.priceInr);
  const lineTotal = product.priceInr * quantity;

  // Product Schema for SEO with live INR pricing & stock status
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    image: product.image.startsWith("http")
      ? product.image
      : `https://getpawthentic.com${product.image}`,
    description: product.description,
    brand: {
      "@type": "Brand",
      name: "Pawthentic",
    },
    offers: {
      "@type": "Offer",
      url: `https://getpawthentic.com/Products/${product.slug}`,
      priceCurrency: "INR",
      price: product.priceInr,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  const handleActionClick = async (action: "cart" | "buy") => {
    if (!inStock) return;
    if (typeof window !== "undefined") {
      const pixelWindow = window as unknown as MetaPixelWindow;
      if (pixelWindow.fbq) {
        pixelWindow.fbq("track", "AddToCart", {
          content_name: product.name,
          content_ids: [product.sku],
          content_type: "product",
          value: lineTotal,
          currency: "INR",
        });
      }
    }

    if (action === "cart") {
      await addItem(product, quantity, { openDrawer: true });
    } else {
      await addItem(product, quantity, { openDrawer: false });
      router.push("/checkout");
    }
  };

  return (
    <main className="bg-theme-gradient text-[var(--text-primary)] overflow-hidden">
      {/* Product SEO Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />

      {/* BREADCRUMB */}
      <section className="py-6 px-6 border-b border-theme">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-secondary text-sm">
          <Link href="/Products" className="hover:text-accent transition">
            Products
          </Link>
          <span>/</span>
          <span className="text-accent font-semibold">{product.name}</span>
        </div>
      </section>

      {/* PRODUCT HERO */}
      <section className="py-16 px-6 max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-start">
          {/* Product Image */}
          <motion.div
            className="flex justify-center"
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="relative w-full h-[420px] bg-white rounded-2xl flex items-center justify-center shadow-lg overflow-hidden border border-theme p-6">
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-auto object-contain"
              />
              {discount > 0 && (
                <span className="absolute top-4 left-4 px-3 py-1 text-xs font-bold bg-black text-white rounded-full">
                  SAVE {discount}%
                </span>
              )}
            </div>
          </motion.div>

          {/* Product Info */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-bold text-accent uppercase tracking-wider px-2.5 py-1 rounded-full bg-gray-100">
                {product.category === "DOG" ? "DOG CARE" : "CAT CARE"}
              </span>
              <span className="text-xs font-medium text-secondary">
                {product.volume} · SKU: {product.sku}
              </span>
            </div>

            <h1 className="text-4xl md:text-5xl font-bold mt-2 mb-3">{product.name}</h1>
            <p className="text-lg text-accent-light font-semibold mb-5">{product.tagline}</p>

            {/* Price & Stock Block */}
            <div className="p-5 rounded-2xl bg-white border border-theme mb-6">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-extrabold text-accent">
                  {formatInr(product.priceInr)}
                </span>
                {product.mrpInr > product.priceInr && (
                  <>
                    <span className="text-lg text-secondary line-through">
                      {formatInr(product.mrpInr)}
                    </span>
                    <span className="text-sm font-bold text-green-700">
                      Save {formatInr(product.mrpInr - product.priceInr)} ({discount}% off)
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-secondary mt-1">Inclusive of all taxes</p>

              <div className="mt-3 pt-3 border-t border-theme flex items-center justify-between text-sm">
                {inStock ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-green-700">
                    <CheckCircle2 size={16} />
                    {product.stock <= 10
                      ? `In Stock — Only ${product.stock} left`
                      : "In Stock — Ready to Ship"}
                  </span>
                ) : (
                  <span className="font-semibold text-red-600">Currently Out of Stock</span>
                )}
                <span className="inline-flex items-center gap-1.5 text-xs text-secondary">
                  <Truck size={15} /> Pan-India Delivery
                </span>
              </div>
            </div>

            {/* Description */}
            <p className="text-secondary text-base leading-relaxed mb-6">{product.description}</p>

            {/* Quantity + Direct Buy Buttons */}
            <div className="space-y-4 mb-6">
              {inStock && (
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold">Quantity:</span>
                  <div className="inline-flex items-center border border-theme rounded-full bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="p-2.5 text-accent disabled:opacity-30 cursor-pointer"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-10 text-center font-semibold text-sm">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      disabled={quantity >= maxQty}
                      aria-label="Increase quantity"
                      className="p-2.5 text-accent disabled:opacity-30 cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <span className="text-sm text-secondary">
                    Subtotal: <strong className="text-accent">{formatInr(lineTotal)}</strong>
                  </span>
                </div>
              )}

              <div className="flex gap-3 flex-wrap">
                <button
                  type="button"
                  disabled={!inStock || mutating}
                  onClick={() => handleActionClick("cart")}
                  className="flex-1 min-w-[170px] flex items-center justify-center gap-2 bg-accent hover:opacity-90 text-white font-semibold px-6 py-3.5 rounded-full transition disabled:opacity-40 cursor-pointer"
                >
                  <ShoppingCart size={19} />
                  {inStock ? "Add to Cart" : "Out of Stock"}
                </button>
                <button
                  type="button"
                  disabled={!inStock || mutating}
                  onClick={() => handleActionClick("buy")}
                  className="flex-1 min-w-[170px] flex items-center justify-center gap-2 border-2 border-black text-black hover:bg-black hover:text-white font-semibold px-6 py-3.5 rounded-full transition disabled:opacity-40 cursor-pointer"
                >
                  <ShoppingBag size={19} />
                  Buy Now
                </button>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: "✓", text: "Dermatologist Tested" },
                { icon: "🌿", text: "100% Natural" },
                { icon: "✓", text: "Pet Safe pH" },
                { icon: "⭐", text: "Direct from Pawthentic" },
              ].map(({ icon, text }, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 p-3 bg-[var(--background)] rounded-xl border border-theme"
                >
                  <span className="text-lg text-accent">{icon}</span>
                  <span className="text-sm font-semibold">{text}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* KEY BENEFITS */}
      <section className="py-20 px-6 bg-[var(--background)] border-t border-theme">
        <div className="max-w-6xl mx-auto">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-12 text-center"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            Key <span className="text-accent">Benefits</span>
          </motion.h2>

          <div className="grid md:grid-cols-2 gap-6">
            {product.benefits.map((benefit, i) => (
              <motion.div
                key={i}
                className="p-6 bg-[var(--gradient-end)] rounded-xl border border-theme flex items-start gap-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
              >
                <div className="p-3 bg-accent rounded-full flex-shrink-0">
                  <Droplet className="w-6 h-6 text-white" />
                </div>
                <p className="text-secondary">{benefit}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* INGREDIENTS */}
      <section className="py-20 px-6 max-w-6xl mx-auto">
        <motion.h2
          className="text-3xl md:text-4xl font-bold mb-12 text-center"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          Carefully Selected <span className="text-accent">Ingredients</span>
        </motion.h2>

        <div className="grid md:grid-cols-2 gap-8">
          {product.ingredients.map((ingredient, i) => (
            <motion.div
              key={i}
              className="p-8 bg-[var(--background)] rounded-2xl border border-theme hover:shadow-lg transition-shadow"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              <div className="flex items-center gap-4">
                <div className="p-4 bg-accent rounded-full flex-shrink-0">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{ingredient}</h3>
                  <p className="text-secondary text-sm">Premium quality, naturally sourced</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW TO USE */}
      <section className="py-20 px-6 bg-[var(--background)] border-t border-theme">
        <div className="max-w-4xl mx-auto">
          <motion.h2
            className="text-3xl md:text-4xl font-bold mb-12 text-center"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            How to <span className="text-accent">Use</span>
          </motion.h2>

          <div className="space-y-6">
            {[
              {
                step: "1",
                title: "Wet Your Pet's Coat",
                desc: "Rinse your pet's fur with lukewarm water, ensuring all areas are thoroughly wet.",
              },
              {
                step: "2",
                title: "Apply Shampoo",
                desc: "Apply a generous amount of Pawthentic shampoo, working it into a rich lather.",
              },
              {
                step: "3",
                title: "Massage Gently",
                desc: "Massage thoroughly, paying special attention to problem areas. Leave for 2-3 minutes.",
              },
              {
                step: "4",
                title: "Rinse Thoroughly",
                desc: "Rinse completely with clean water until no shampoo residue remains.",
              },
              {
                step: "5",
                title: "Dry & Enjoy",
                desc: "Pat dry with a towel and enjoy a freshly groomed, healthy-looking coat!",
              },
            ].map(({ step, title, desc }, i) => (
              <motion.div
                key={i}
                className="flex gap-6 p-6 bg-[var(--gradient-end)] rounded-xl border border-theme"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
              >
                <div className="p-4 bg-accent text-white rounded-full font-bold text-2xl flex-shrink-0 flex items-center justify-center h-16 w-16">
                  {step}
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-2">{title}</h3>
                  <p className="text-secondary">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="py-20 bg-accent-gradient text-white text-center px-6">
        <motion.h2
          className="text-3xl md:text-4xl font-bold mb-4"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          Ready to Get {product.name}?
        </motion.h2>
        <motion.p
          className="text-white/90 max-w-2xl mx-auto mb-8"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          Order direct from Pawthentic for {formatInr(product.priceInr)} ({product.volume}) — backed by our Pure Paw Promise.
        </motion.p>
        <div className="flex gap-4 justify-center flex-wrap">
          <button
            type="button"
            disabled={!inStock}
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              handleActionClick("buy");
            }}
            className="inline-block bg-white text-black font-semibold px-8 py-3 rounded-full shadow-lg hover:bg-gray-200 transition-transform transform hover:scale-105 disabled:opacity-50 cursor-pointer"
          >
            {inStock ? `Buy Now — ${formatInr(product.priceInr)}` : "Out of Stock"}
          </button>
        </div>
      </section>

      {/* RELATED PRODUCTS */}
      <section className="py-20 px-6 max-w-6xl mx-auto">
        <motion.h2
          className="text-3xl md:text-4xl font-bold mb-12 text-center"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          You Might Also Like
        </motion.h2>

        {relatedProducts.length > 0 && (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 mb-12">
            {relatedProducts.map((rel) => (
              <Link
                key={rel.id}
                href={`/Products/${rel.slug}`}
                className="bg-white rounded-2xl border border-theme p-6 hover:shadow-lg transition flex flex-col"
              >
                <div className="h-48 flex items-center justify-center mb-4">
                  <img
                    src={rel.image}
                    alt={rel.name}
                    className="h-full w-auto object-contain"
                  />
                </div>
                <span className="text-xs font-bold text-accent uppercase">
                  {rel.category === "DOG" ? "DOG CARE" : "CAT CARE"} · {rel.volume}
                </span>
                <h3 className="text-lg font-bold mt-1">{rel.name}</h3>
                <p className="text-sm text-secondary mt-1 line-clamp-2 flex-1">
                  {rel.tagline}
                </p>
                <div className="flex items-baseline gap-2 mt-4">
                  <span className="text-xl font-extrabold text-accent">
                    {formatInr(rel.priceInr)}
                  </span>
                  {rel.mrpInr > rel.priceInr && (
                    <span className="text-xs text-secondary line-through">
                      {formatInr(rel.mrpInr)}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="text-center">
          <Link
            href="/Products"
            className="inline-block border border-theme text-black hover:bg-black hover:text-white font-semibold px-8 py-3 rounded-full transition"
          >
            Explore All Products
          </Link>
        </div>
      </section>
    </main>
  );
}

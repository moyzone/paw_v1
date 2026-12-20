"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { StoreProduct } from "@/lib/products";

interface ProductStats {
  total: number;
  active: number;
  lowStock: number;
  outOfStock: number;
}

interface AdminProductsClientProps {
  initialProducts: StoreProduct[];
  initialStats: ProductStats;
}

interface ProductFormState {
  name: string;
  slug: string;
  sku: string;
  category: "DOG" | "CAT";
  volume: string;
  priceInr: string;
  mrpInr: string;
  stock: string;
  image: string;
  tagline: string;
  description: string;
  benefitsText: string;
  ingredientsText: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: string;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  slug: "",
  sku: "",
  category: "DOG",
  volume: "200 ml",
  priceInr: "499",
  mrpInr: "599",
  stock: "50",
  image: "/images/pawthentic_indie_bottle.png",
  tagline: "",
  description: "",
  benefitsText: "",
  ingredientsText: "",
  featured: false,
  isActive: true,
  sortOrder: "0",
};

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getDiscountPercent(mrp: number, price: number): number {
  if (mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function AdminProductsClient({
  initialProducts,
  initialStats,
}: AdminProductsClientProps) {
  const [products, setProducts] = useState<StoreProduct[]>(initialProducts);
  const [stats, setStats] = useState<ProductStats>(initialStats);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "DOG" | "CAT">("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "hidden" | "low_stock" | "out_of_stock"
  >("all");
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchProducts = useCallback(
    async (
      nextSearch = search,
      nextCategory = categoryFilter,
      nextStatus = statusFilter
    ) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nextSearch.trim()) params.set("search", nextSearch.trim());
        if (nextCategory !== "ALL") params.set("category", nextCategory);
        if (nextStatus !== "all") params.set("status", nextStatus);

        const res = await fetch(`/api/admin/products?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setBanner({ type: "err", text: data.error || "Failed to load products." });
          return;
        }
        setProducts(data.products || []);
        if (data.stats) setStats(data.stats);
      } catch {
        setBanner({ type: "err", text: "Network error while loading products." });
      } finally {
        setLoading(false);
      }
    },
    [search, categoryFilter, statusFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(search, categoryFilter, statusFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, categoryFilter, statusFilter, fetchProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      sortOrder: String(stats.total + 1),
    });
    setSlugTouched(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: StoreProduct) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      category: product.category,
      volume: product.volume,
      priceInr: String(product.priceInr),
      mrpInr: String(product.mrpInr),
      stock: String(product.stock),
      image: product.image,
      tagline: product.tagline,
      description: product.description,
      benefitsText: product.benefits.join("\n"),
      ingredientsText: product.ingredients.join("\n"),
      featured: product.featured,
      isActive: product.isActive,
      sortOrder: String(product.sortOrder),
    });
    setSlugTouched(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const benefits = splitLines(form.benefitsText);
    const ingredients = splitLines(form.ingredientsText);
    if (benefits.length === 0) {
      setFormError("Please add at least one product benefit (one per line).");
      return;
    }
    if (ingredients.length === 0) {
      setFormError("Please add at least one ingredient (one per line).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        sku: form.sku,
        category: form.category,
        volume: form.volume,
        priceInr: Number(form.priceInr),
        mrpInr: Number(form.mrpInr),
        stock: Number(form.stock),
        image: form.image,
        tagline: form.tagline,
        description: form.description,
        benefits,
        ingredients,
        featured: form.featured,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      };

      const endpoint = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : "/api/admin/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not save product.");
        return;
      }

      setModalOpen(false);
      setEditingProduct(null);
      setBanner({
        type: "ok",
        text: editingProduct
          ? `Updated ${data.product.name}.`
          : `Created ${data.product.name}.`,
      });
      await fetchProducts();
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    product: StoreProduct,
    patch: Record<string, unknown>,
    successMsg: string
  ) => {
    setBanner(null);
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error || "Update failed." });
      return;
    }
    setBanner({ type: "ok", text: successMsg });
    await fetchProducts();
  };

  const handleDelete = async (product: StoreProduct) => {
    const confirmed = window.confirm(
      `Delete "${product.name}" (${product.sku}) permanently? Consider hiding it instead if it may be referenced by orders later.`
    );
    if (!confirmed) return;

    setBanner(null);
    const res = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error || "Could not delete product." });
      return;
    }
    setBanner({ type: "ok", text: `Deleted ${product.name}.` });
    await fetchProducts();
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Product Catalog</h1>
          <p className="text-sm text-secondary mt-1">
            Manage INR pricing, MRP, inventory counts, and storefront visibility.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchProducts()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-theme bg-white text-sm font-medium hover:bg-gray-50 transition cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-semibold hover:opacity-90 transition cursor-pointer"
          >
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Total Products</span>
            <Package size={16} />
          </div>
          <p className="text-3xl font-bold mt-2">{stats.total}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Active on Store</span>
            <CheckCircle2 size={16} />
          </div>
          <p className="text-3xl font-bold mt-2 text-green-700">{stats.active}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Low Stock (&le;10)</span>
            <AlertTriangle size={16} />
          </div>
          <p className="text-3xl font-bold mt-2 text-amber-600">{stats.lowStock}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Out of Stock</span>
            <EyeOff size={16} />
          </div>
          <p className="text-3xl font-bold mt-2 text-red-600">{stats.outOfStock}</p>
        </div>
      </div>

      {banner && (
        <div
          className={`mb-5 p-3.5 rounded-xl text-sm border flex items-center justify-between ${
            banner.type === "ok"
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <span>{banner.text}</span>
          <button
            onClick={() => setBanner(null)}
            className="ml-4 hover:opacity-70 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-theme rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or slug..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as "ALL" | "DOG" | "CAT")}
          className="px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
        >
          <option value="ALL">All Categories</option>
          <option value="DOG">Dog Care</option>
          <option value="CAT">Cat Care</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as "all" | "active" | "hidden" | "low_stock" | "out_of_stock"
            )
          }
          className="px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white border border-theme rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-theme bg-gray-50 text-xs uppercase tracking-wider text-secondary">
                <th className="py-3.5 px-4 font-semibold">Product</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Price (INR)</th>
                <th className="py-3.5 px-4 font-semibold">Stock</th>
                <th className="py-3.5 px-4 font-semibold">Visibility</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-secondary">
                    No products match the current filter.
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const discount = getDiscountPercent(product.mrpInr, product.priceInr);
                  return (
                    <tr key={product.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-xl bg-white border border-theme flex items-center justify-center p-1 shrink-0 overflow-hidden">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-full w-auto object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold truncate">{product.name}</p>
                              <Link
                                href={`/Products/${product.slug}`}
                                target="_blank"
                                title="View on storefront"
                                className="text-secondary hover:text-black"
                              >
                                <ExternalLink size={13} />
                              </Link>
                            </div>
                            <p className="text-xs text-secondary truncate">
                              {product.sku} · {product.volume} · /{product.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">
                            {product.category === "DOG" ? "Dog Care" : "Cat Care"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickPatch(
                                product,
                                { featured: !product.featured },
                                product.featured
                                  ? `Removed ${product.name} from Featured.`
                                  : `Marked ${product.name} as Featured.`
                              )
                            }
                            title={
                              product.featured
                                ? "Featured on Home (click to unfeature)"
                                : "Click to feature on Home"
                            }
                            className={`p-1 rounded-lg transition cursor-pointer ${
                              product.featured
                                ? "text-amber-500 hover:bg-amber-50"
                                : "text-gray-300 hover:text-gray-500"
                            }`}
                          >
                            <Star
                              size={16}
                              fill={product.featured ? "currentColor" : "none"}
                            />
                          </button>
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <p className="font-bold text-base">{formatInr(product.priceInr)}</p>
                        {product.mrpInr > product.priceInr && (
                          <p className="text-xs text-secondary">
                            <span className="line-through">{formatInr(product.mrpInr)}</span>{" "}
                            <span className="text-green-700 font-semibold">
                              ({discount}% off)
                            </span>
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 border border-theme rounded-lg bg-white p-1">
                          <button
                            type="button"
                            disabled={product.stock <= 0}
                            onClick={() =>
                              handleQuickPatch(
                                product,
                                { stock: Math.max(0, product.stock - 1) },
                                `Updated stock for ${product.name} to ${Math.max(
                                  0,
                                  product.stock - 1
                                )}.`
                              )
                            }
                            className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                            title="Decrease stock by 1"
                          >
                            <Minus size={13} />
                          </button>
                          <span
                            className={`min-w-[36px] text-center text-xs font-bold px-1.5 py-0.5 rounded ${
                              product.stock === 0
                                ? "bg-red-100 text-red-700"
                                : product.stock <= 10
                                ? "bg-amber-100 text-amber-800"
                                : "bg-green-100 text-green-800"
                            }`}
                          >
                            {product.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickPatch(
                                product,
                                { stock: product.stock + 1 },
                                `Updated stock for ${product.name} to ${product.stock + 1}.`
                              )
                            }
                            className="p-1 rounded hover:bg-gray-100 cursor-pointer"
                            title="Increase stock by 1"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickPatch(
                              product,
                              { isActive: !product.isActive },
                              product.isActive
                                ? `Hid ${product.name} from storefront.`
                                : `Published ${product.name} to storefront.`
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                            product.isActive
                              ? "bg-green-100 text-green-800 hover:bg-green-200"
                              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                          }`}
                        >
                          {product.isActive ? <Eye size={12} /> : <EyeOff size={12} />}
                          {product.isActive ? "Active" : "Hidden"}
                        </button>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            title="Edit product"
                            className="p-2 rounded-lg border border-theme hover:bg-gray-100 transition cursor-pointer"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(product)}
                            title="Delete product"
                            className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-theme max-w-2xl w-full p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="text-xs text-secondary">
                  Changes update live on the storefront immediately.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: nextName,
                        slug: slugTouched ? prev.slug : slugify(nextName),
                      }));
                    }}
                    placeholder="Indie Dog Shampoo"
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">URL Slug</label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm({ ...form, slug: e.target.value.toLowerCase() });
                    }}
                    placeholder="indie-dog-shampoo"
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-medium mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="PAW-INDIE-200"
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as "DOG" | "CAT" })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
                  >
                    <option value="DOG">Dog Care</option>
                    <option value="CAT">Cat Care</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Volume / Pack Size</label>
                  <input
                    type="text"
                    required
                    value={form.volume}
                    onChange={(e) => setForm({ ...form, volume: e.target.value })}
                    placeholder="200 ml"
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-medium mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.priceInr}
                    onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.mrpInr}
                    onChange={(e) => setForm({ ...form, mrpInr: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Stock Qty</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Sort Order</label>
                  <input
                    type="number"
                    min={0}
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium mb-1">
                    Image Path or URL (e.g. /images/pawthentic_indie_bottle.png)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
                {form.image && (
                  <div className="w-12 h-12 rounded-xl border border-theme bg-white flex items-center justify-center p-1 mt-5 shrink-0">
                    <img
                      src={form.image}
                      alt="Preview"
                      className="h-full w-auto object-contain"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Tagline</label>
                <input
                  type="text"
                  required
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Key Benefits <span className="text-secondary">(one per line)</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.benefitsText}
                    onChange={(e) => setForm({ ...form, benefitsText: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Ingredients <span className="text-secondary">(one per line)</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.ingredientsText}
                    onChange={(e) => setForm({ ...form, ingredientsText: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active (visible on storefront)
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  Featured on Home page
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-theme">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-theme text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-black text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                    ? "Save Changes"
                    : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

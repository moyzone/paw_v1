import type { Product } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface StoreProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: "DOG" | "CAT";
  tagline: string;
  description: string;
  benefits: string[];
  ingredients: string[];
  image: string;
  volume: string;
  priceInr: number;
  mrpInr: number;
  stock: number;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim() !== "");
}

export function serializeProduct(product: Product): StoreProduct {
  return {
    id: product.id,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    category: product.category,
    tagline: product.tagline,
    description: product.description,
    benefits: toStringArray(product.benefits),
    ingredients: toStringArray(product.ingredients),
    image: product.image,
    volume: product.volume,
    priceInr: product.priceInr,
    mrpInr: product.mrpInr,
    stock: product.stock,
    featured: product.featured,
    isActive: product.isActive,
    sortOrder: product.sortOrder,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function getDiscountPercent(mrpInr: number, priceInr: number): number {
  if (mrpInr <= priceInr || mrpInr <= 0) return 0;
  return Math.round(((mrpInr - priceInr) / mrpInr) * 100);
}

export async function getActiveProducts(category?: "DOG" | "CAT"): Promise<StoreProduct[]> {
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(category ? { category } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return rows.map(serializeProduct);
}

export async function getFeaturedProductsFromDb(): Promise<StoreProduct[]> {
  const rows = await prisma.product.findMany({
    where: { isActive: true, featured: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return rows.map(serializeProduct);
}

export async function getProductBySlug(slugOrId: string): Promise<StoreProduct | null> {
  const row = await prisma.product.findFirst({
    where: {
      isActive: true,
      OR: [{ slug: slugOrId }, { id: slugOrId }],
    },
  });

  return row ? serializeProduct(row) : null;
}

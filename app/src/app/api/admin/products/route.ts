import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { Prisma, ProductCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { serializeProduct } from "@/lib/products";
import { adminCreateProductSchema } from "@/lib/validators";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (user.role !== "ADMIN") {
    return {
      error: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }),
    };
  }
  return { user };
}

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const categoryParam = searchParams.get("category")?.toUpperCase();
    const statusParam = searchParams.get("status")?.toLowerCase();

    const where: Prisma.ProductWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { slug: { contains: search } },
        { sku: { contains: search } },
        { tagline: { contains: search } },
      ];
    }

    if (categoryParam === "DOG" || categoryParam === "CAT") {
      where.category = categoryParam as ProductCategory;
    }

    if (statusParam === "active") {
      where.isActive = true;
    } else if (statusParam === "hidden") {
      where.isActive = false;
    } else if (statusParam === "low_stock") {
      where.stock = { gt: 0, lte: 10 };
    } else if (statusParam === "out_of_stock") {
      where.stock = 0;
    }

    const [products, total, active, lowStock, outOfStock] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { stock: { gt: 0, lte: 10 } } }),
      prisma.product.count({ where: { stock: 0 } }),
    ]);

    return NextResponse.json({
      products: products.map(serializeProduct),
      stats: { total, active, lowStock, outOfStock },
    });
  } catch (error) {
    console.error("Admin list products error:", error);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = adminCreateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const existing = await prisma.product.findFirst({
      where: {
        OR: [{ slug: parsed.data.slug }, { sku: parsed.data.sku }],
      },
    });

    if (existing) {
      const conflictField = existing.slug === parsed.data.slug ? "slug" : "SKU";
      return NextResponse.json(
        { error: `A product with this ${conflictField} already exists.` },
        { status: 409 }
      );
    }

    const created = await prisma.product.create({
      data: {
        slug: parsed.data.slug,
        sku: parsed.data.sku,
        name: parsed.data.name,
        category: parsed.data.category,
        tagline: parsed.data.tagline,
        description: parsed.data.description,
        benefits: parsed.data.benefits,
        ingredients: parsed.data.ingredients,
        image: parsed.data.image,
        volume: parsed.data.volume,
        priceInr: parsed.data.priceInr,
        mrpInr: parsed.data.mrpInr,
        stock: parsed.data.stock,
        featured: parsed.data.featured,
        isActive: parsed.data.isActive,
        sortOrder: parsed.data.sortOrder,
      },
    });

    revalidatePath("/");
    revalidatePath("/Products");
    revalidatePath(`/Products/${created.slug}`);

    return NextResponse.json({ product: serializeProduct(created) }, { status: 201 });
  } catch (error) {
    console.error("Admin create product error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}

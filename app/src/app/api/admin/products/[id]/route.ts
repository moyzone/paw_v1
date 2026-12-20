import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { serializeProduct } from "@/lib/products";
import { adminUpdateProductSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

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

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = adminUpdateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product update" },
        { status: 400 }
      );
    }

    const nextPrice = parsed.data.priceInr ?? existing.priceInr;
    const nextMrp = parsed.data.mrpInr ?? existing.mrpInr;
    if (nextMrp < nextPrice) {
      return NextResponse.json(
        { error: "MRP must be greater than or equal to the selling price." },
        { status: 400 }
      );
    }

    if (parsed.data.slug && parsed.data.slug !== existing.slug) {
      const dupSlug = await prisma.product.findUnique({ where: { slug: parsed.data.slug } });
      if (dupSlug) {
        return NextResponse.json(
          { error: "Another product already uses this slug." },
          { status: 409 }
        );
      }
    }

    if (parsed.data.sku && parsed.data.sku !== existing.sku) {
      const dupSku = await prisma.product.findUnique({ where: { sku: parsed.data.sku } });
      if (dupSku) {
        return NextResponse.json(
          { error: "Another product already uses this SKU." },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: parsed.data,
    });

    revalidatePath("/");
    revalidatePath("/Products");
    revalidatePath(`/Products/${existing.slug}`);
    revalidatePath(`/Products/${updated.slug}`);

    return NextResponse.json({ product: serializeProduct(updated) });
  } catch (error) {
    console.error("Admin update product error:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await prisma.product.delete({ where: { id } });

    revalidatePath("/");
    revalidatePath("/Products");
    revalidatePath(`/Products/${existing.slug}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin delete product error:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}

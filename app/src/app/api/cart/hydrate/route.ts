import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildCartSummary, MAX_QTY_PER_ITEM, type CartItemDTO } from "@/lib/cart";
import { cartBatchInputSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = cartBatchInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cart items" },
        { status: 400 }
      );
    }

    const incoming = parsed.data.items;
    if (incoming.length === 0) {
      return NextResponse.json({ cart: buildCartSummary([]) });
    }

    const productIds = incoming.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true, stock: { gt: 0 } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    const hydrated: CartItemDTO[] = [];
    for (const item of incoming) {
      const product = productMap.get(item.productId);
      if (!product) continue;

      const qty = Math.min(item.quantity, product.stock, MAX_QTY_PER_ITEM);
      hydrated.push({
        productId: product.id,
        slug: product.slug,
        sku: product.sku,
        name: product.name,
        volume: product.volume,
        image: product.image,
        category: product.category,
        priceInr: product.priceInr,
        mrpInr: product.mrpInr,
        stock: product.stock,
        quantity: qty,
        lineTotalInr: product.priceInr * qty,
        lineMrpInr: product.mrpInr * qty,
      });
    }

    return NextResponse.json({ cart: buildCartSummary(hydrated) });
  } catch (error) {
    console.error("Hydrate cart error:", error);
    return NextResponse.json({ error: "Failed to refresh cart" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getUserCartSummary, MAX_QTY_PER_ITEM } from "@/lib/cart";
import { cartBatchInputSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
    if (incoming.length > 0) {
      const productIds = incoming.map((i) => i.productId);
      const products = await prisma.product.findMany({
        where: { id: { in: productIds }, isActive: true, stock: { gt: 0 } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      for (const item of incoming) {
        const product = productMap.get(item.productId);
        if (!product) continue;

        const existing = await prisma.cartItem.findUnique({
          where: { userId_productId: { userId: user.id, productId: product.id } },
        });
        const maxAllowed = Math.min(product.stock, MAX_QTY_PER_ITEM);
        const nextQty = Math.min((existing?.quantity ?? 0) + item.quantity, maxAllowed);

        await prisma.cartItem.upsert({
          where: { userId_productId: { userId: user.id, productId: product.id } },
          update: { quantity: nextQty },
          create: {
            userId: user.id,
            productId: product.id,
            quantity: nextQty,
          },
        });
      }
    }

    const cart = await getUserCartSummary(user.id);
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Merge cart error:", error);
    return NextResponse.json({ error: "Failed to merge cart" }, { status: 500 });
  }
}

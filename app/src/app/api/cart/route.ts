import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getUserCartSummary, MAX_QTY_PER_ITEM } from "@/lib/cart";
import { cartItemInputSchema, cartUpdateInputSchema } from "@/lib/validators";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const cart = await getUserCartSummary(user.id);
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Get cart error:", error);
    return NextResponse.json({ error: "Failed to load cart" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = cartItemInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cart item" },
        { status: 400 }
      );
    }

    const { productId, quantity } = parsed.data;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) {
      return NextResponse.json({ error: "Product not found or unavailable" }, { status: 404 });
    }
    if (product.stock <= 0) {
      return NextResponse.json({ error: "This product is currently out of stock" }, { status: 400 });
    }

    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });

    const maxAllowed = Math.min(product.stock, MAX_QTY_PER_ITEM);
    const nextQty = Math.min((existing?.quantity ?? 0) + quantity, maxAllowed);

    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: user.id, productId } },
      update: { quantity: nextQty },
      create: {
        userId: user.id,
        productId,
        quantity: nextQty,
      },
    });

    const cart = await getUserCartSummary(user.id);
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Add to cart error:", error);
    return NextResponse.json({ error: "Failed to add item to cart" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = cartUpdateInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cart update" },
        { status: 400 }
      );
    }

    const { productId, quantity } = parsed.data;

    if (quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      });
      const cart = await getUserCartSummary(user.id);
      return NextResponse.json({ cart });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive || product.stock <= 0) {
      await prisma.cartItem.deleteMany({ where: { userId: user.id, productId } });
      const cart = await getUserCartSummary(user.id);
      return NextResponse.json(
        { error: "Product is no longer available", cart },
        { status: 400 }
      );
    }

    const clampedQty = Math.min(quantity, product.stock, MAX_QTY_PER_ITEM);

    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: user.id, productId } },
      update: { quantity: clampedQty },
      create: { userId: user.id, productId, quantity: clampedQty },
    });

    const cart = await getUserCartSummary(user.id);
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Update cart error:", error);
    return NextResponse.json({ error: "Failed to update cart" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    if (productId) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      });
    } else {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id },
      });
    }

    const cart = await getUserCartSummary(user.id);
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Delete cart error:", error);
    return NextResponse.json({ error: "Failed to clear cart" }, { status: 500 });
  }
}

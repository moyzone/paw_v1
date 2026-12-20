import { prisma } from "@/lib/prisma";
import { BUSINESS_INFO } from "@/lib/businessInfo";

export const FREE_SHIPPING_THRESHOLD_INR = BUSINESS_INFO.freeShippingThresholdInr;
export const STANDARD_SHIPPING_FEE_INR = BUSINESS_INFO.shippingFeeInr;
export const MAX_QTY_PER_ITEM = 10;

export interface CartItemDTO {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  volume: string;
  image: string;
  category: "DOG" | "CAT";
  priceInr: number;
  mrpInr: number;
  stock: number;
  quantity: number;
  lineTotalInr: number;
  lineMrpInr: number;
}

export interface CartSummary {
  items: CartItemDTO[];
  itemCount: number;
  subtotalInr: number;
  mrpTotalInr: number;
  savingsInr: number;
  shippingInr: number;
  totalInr: number;
  freeShippingRemainingInr: number;
}

export function buildCartSummary(items: CartItemDTO[]): CartSummary {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalInr = items.reduce((sum, item) => sum + item.lineTotalInr, 0);
  const mrpTotalInr = items.reduce((sum, item) => sum + item.lineMrpInr, 0);
  const savingsInr = Math.max(0, mrpTotalInr - subtotalInr);
  const shippingInr =
    subtotalInr === 0 || subtotalInr >= FREE_SHIPPING_THRESHOLD_INR
      ? 0
      : STANDARD_SHIPPING_FEE_INR;
  const totalInr = subtotalInr + shippingInr;
  const freeShippingRemainingInr = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - subtotalInr);

  return {
    items,
    itemCount,
    subtotalInr,
    mrpTotalInr,
    savingsInr,
    shippingInr,
    totalInr,
    freeShippingRemainingInr,
  };
}

export async function getUserCartSummary(userId: string): Promise<CartSummary> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { createdAt: "asc" },
  });

  const validItems: CartItemDTO[] = [];
  const staleIds: string[] = [];

  for (const row of rows) {
    if (!row.product || !row.product.isActive || row.product.stock <= 0) {
      staleIds.push(row.id);
      continue;
    }

    const clampedQty = Math.min(row.quantity, row.product.stock, MAX_QTY_PER_ITEM);
    if (clampedQty !== row.quantity) {
      await prisma.cartItem.update({
        where: { id: row.id },
        data: { quantity: clampedQty },
      });
    }

    validItems.push({
      productId: row.product.id,
      slug: row.product.slug,
      sku: row.product.sku,
      name: row.product.name,
      volume: row.product.volume,
      image: row.product.image,
      category: row.product.category,
      priceInr: row.product.priceInr,
      mrpInr: row.product.mrpInr,
      stock: row.product.stock,
      quantity: clampedQty,
      lineTotalInr: row.product.priceInr * clampedQty,
      lineMrpInr: row.product.mrpInr * clampedQty,
    });
  }

  if (staleIds.length > 0) {
    await prisma.cartItem.deleteMany({
      where: { id: { in: staleIds } },
    });
  }

  return buildCartSummary(validItems);
}

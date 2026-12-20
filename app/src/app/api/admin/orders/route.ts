import { NextResponse } from "next/server";
import type { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { serializeOrder } from "@/lib/orders";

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

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>([
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
]);

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const statusParam = searchParams.get("status")?.toUpperCase() as OrderStatus | undefined;
    const paymentParam = searchParams.get("payment")?.toUpperCase() as PaymentStatus | undefined;
    const alertsOnly = searchParams.get("alerts") === "true";

    const where: Prisma.OrderWhereInput = {};

    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { customerName: { contains: search } },
        { customerEmail: { contains: search } },
        { customerPhone: { contains: search } },
        { razorpayOrderId: { contains: search } },
        { razorpayPaymentId: { contains: search } },
        { trackingNumber: { contains: search } },
        {
          paymentTransactions: {
            some: {
              OR: [
                { razorpayPaymentId: { contains: search } },
                { razorpayRefundId: { contains: search } },
              ],
            },
          },
        },
      ];
    }

    if (statusParam && VALID_ORDER_STATUSES.has(statusParam)) {
      where.orderStatus = statusParam;
    }

    if (paymentParam && VALID_PAYMENT_STATUSES.has(paymentParam)) {
      where.paymentStatus = paymentParam;
    }

    if (alertsOnly) {
      where.AND = [
        {
          OR: [{ hasDuplicateAlert: true }, { paymentStatus: "FAILED" }],
        },
      ];
    }

    const [orders, paidOrders, paidAgg, toFulfill, shippedOrDelivered, duplicateAlerts, failedPayments] =
      await Promise.all([
        prisma.order.findMany({
          where,
          include: {
            items: true,
            paymentTransactions: { orderBy: { createdAt: "desc" } },
          },
          orderBy: { createdAt: "desc" },
          take: 200,
        }),
        prisma.order.count({ where: { paymentStatus: "PAID" } }),
        prisma.order.aggregate({
          where: { paymentStatus: "PAID" },
          _sum: { totalInr: true },
        }),
        prisma.order.count({
          where: {
            paymentStatus: "PAID",
            orderStatus: { in: ["CONFIRMED", "PACKED"] },
          },
        }),
        prisma.order.count({
          where: {
            paymentStatus: "PAID",
            orderStatus: { in: ["SHIPPED", "DELIVERED"] },
          },
        }),
        prisma.order.count({ where: { hasDuplicateAlert: true } }),
        prisma.order.count({ where: { paymentStatus: "FAILED" } }),
      ]);

    return NextResponse.json({
      orders: orders.map(serializeOrder),
      stats: {
        paidOrders,
        revenueInr: paidAgg._sum.totalInr ?? 0,
        toFulfill,
        shippedOrDelivered,
        duplicateAlerts,
        failedPayments,
      },
    });
  } catch (error) {
    console.error("Admin list orders error:", error);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

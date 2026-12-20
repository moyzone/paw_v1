import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { serializeOrder } from "@/lib/orders";
import AdminOrdersClient from "./AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    redirect("/login?next=/admin/orders");
  }

  const [
    orders,
    paidOrders,
    paidAgg,
    toFulfill,
    shippedOrDelivered,
    duplicateAlerts,
    failedPayments,
  ] = await Promise.all([
    prisma.order.findMany({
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

  return (
    <AdminOrdersClient
      initialOrders={orders.map(serializeOrder)}
      initialStats={{
        paidOrders,
        revenueInr: paidAgg._sum.totalInr ?? 0,
        toFulfill,
        shippedOrDelivered,
        duplicateAlerts,
        failedPayments,
      }}
    />
  );
}

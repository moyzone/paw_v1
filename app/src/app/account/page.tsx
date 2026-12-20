import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { serializeOrder } from "@/lib/orders";
import AccountClient from "./AccountClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/account");
  }

  const [addresses, orders] = await Promise.all([
    prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    }),
    prisma.order.findMany({
      where: {
        userId: user.id,
        paymentStatus: { in: ["PAID", "REFUNDED"] },
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const serializedAddresses = addresses.map((addr) => ({
    ...addr,
    createdAt: addr.createdAt.toISOString(),
    updatedAt: addr.updatedAt.toISOString(),
  }));

  return (
    <AccountClient
      initialUser={user}
      initialAddresses={serializedAddresses}
      initialOrders={orders.map(serializeOrder)}
    />
  );
}

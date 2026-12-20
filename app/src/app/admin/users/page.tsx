import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, sanitizeUser } from "@/lib/auth";
import AdminUsersClient from "./AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    redirect("/login?next=/admin/users");
  }

  const [users, totalCount, activeCount, adminCount, customerCount] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { addresses: true, sessions: true },
        },
      },
    }),
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
  ]);

  const serializedUsers = users.map((u) => ({
    ...sanitizeUser(u),
    addressCount: u._count.addresses,
    activeSessionCount: u._count.sessions,
  }));

  return (
    <AdminUsersClient
      currentAdminId={currentUser.id}
      initialUsers={serializedUsers}
      initialStats={{
        total: totalCount,
        active: activeCount,
        suspended: totalCount - activeCount,
        admins: adminCount,
        customers: customerCount,
      }}
    />
  );
}

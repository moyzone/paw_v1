import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AdminSidebar from "./AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=/admin/users");
  }

  if (user.role !== "ADMIN") {
    redirect("/account");
  }

  return (
    <div className="min-h-screen bg-[#f6f6f6] flex flex-col md:flex-row">
      <AdminSidebar adminUser={user} />
      <div className="flex-1 min-w-0 p-6 md:p-8">{children}</div>
    </div>
  );
}

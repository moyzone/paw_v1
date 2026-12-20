"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  LogOut,
  Package,
  Shield,
  ShoppingBag,
  Users,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";
import { useAuth } from "../Components/AuthProvider";

interface AdminSidebarProps {
  adminUser: AuthUser;
}

export default function AdminSidebar({ adminUser }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="w-full md:w-64 bg-black text-white flex flex-col justify-between shrink-0">
      <div>
        <div className="px-6 py-5 border-b border-white/15 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white text-black flex items-center justify-center font-bold">
            <Shield size={18} />
          </div>
          <div>
            <p className="font-bold text-sm tracking-wide">PAWTHENTIC</p>
            <p className="text-[11px] text-white/60">Admin Dashboard</p>
          </div>
        </div>

        <nav className="p-4 space-y-1.5">
          <Link
            href="/admin/users"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname.startsWith("/admin/users")
                ? "bg-white text-black"
                : "text-white/80 hover:bg-white/10"
            }`}
          >
            <Users size={18} />
            <span>Users</span>
          </Link>

          <Link
            href="/admin/products"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname.startsWith("/admin/products")
                ? "bg-white text-black"
                : "text-white/80 hover:bg-white/10"
            }`}
          >
            <Package size={18} />
            <span>Products</span>
          </Link>

          <Link
            href="/admin/orders"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
              pathname.startsWith("/admin/orders")
                ? "bg-white text-black"
                : "text-white/80 hover:bg-white/10"
            }`}
          >
            <ShoppingBag size={18} />
            <span>Orders</span>
          </Link>
        </nav>
      </div>

      <div className="p-4 border-t border-white/15 space-y-3">
        <div className="px-2">
          <p className="text-sm font-semibold truncate">{adminUser.name}</p>
          <p className="text-xs text-white/60 truncate">{adminUser.email}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/10 transition"
          >
            <ArrowLeft size={14} /> Back to Storefront
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-red-300 hover:bg-red-500/20 transition text-left cursor-pointer"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}

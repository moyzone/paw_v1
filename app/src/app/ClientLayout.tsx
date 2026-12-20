"use client";

import { usePathname } from "next/navigation";
import Navbar from "./Components/Navbar";
import Footer from "./Components/Footer";
import { AuthProvider } from "./Components/AuthProvider";
import { CartProvider } from "./Components/CartProvider";
import CartDrawer from "./Components/CartDrawer";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Normalize trailing slashes (e.g., /AboutUs/ -> /AboutUs) for exact route matching
  const cleanPath = pathname?.replace(/\/$/, "") || "/";
  const normalizedPath = cleanPath === "" ? "/" : cleanPath;

  const isAdminRoute =
    normalizedPath === "/admin" || normalizedPath.startsWith("/admin/");

  const showLayout =
    !isAdminRoute &&
    (normalizedPath === "/AboutUs" ||
      normalizedPath === "/gallery" ||
      normalizedPath === "/ContactUs" ||
      normalizedPath === "/" ||
      normalizedPath === "/Products" ||
      normalizedPath.startsWith("/Products/") ||
      normalizedPath === "/cart" ||
      normalizedPath === "/checkout" ||
      normalizedPath === "/orders" ||
      normalizedPath.startsWith("/orders/") ||
      normalizedPath === "/privacy-policy" ||
      normalizedPath === "/terms-and-conditions" ||
      normalizedPath === "/shipping-policy" ||
      normalizedPath === "/refund-policy" ||
      normalizedPath === "/login" ||
      normalizedPath === "/signup" ||
      normalizedPath === "/forgot-password" ||
      normalizedPath === "/reset-password" ||
      normalizedPath === "/account" ||
      normalizedPath.startsWith("/account/"));

  return (
    <AuthProvider>
      <CartProvider>
        {showLayout && <Navbar />}
        <main>{children}</main>
        {showLayout && <Footer />}
        {showLayout && <CartDrawer />}
      </CartProvider>
    </AuthProvider>
  );
}

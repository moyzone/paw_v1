"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, LogOut, Menu, Shield, ShoppingCart, User, X } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

const Navbar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { cart, openDrawer } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const linkClass = (path: string) =>
    `block px-4 py-2 rounded-md text-sm font-medium transition-colors ${
      pathname === path
        ? "bg-accent text-white"
        : "text-[var(--text-primary)] hover:text-accent"
    }`;

  const handleLogout = async () => {
    setMenuOpen(false);
    setIsOpen(false);
    await logout();
    router.push("/");
    router.refresh();
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  const badgeCount = cart.itemCount > 99 ? "99+" : cart.itemCount;

  return (
    <nav className="bg-[var(--background)] border-b border-theme sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* LOGO + BRAND */}
        <Link href="/" className="flex items-center gap-2 group">
          <img
            src="/images/only_logo_no_bg.png?v=2"
            alt="Pawthentic Logo"
            className="w-auto h-8 object-contain"
          />
          <img
            src="/images/only_text_no_bg.png?v=2"
            alt="Pawthentic"
            className="w-auto h-6 object-contain"
          />
        </Link>

        {/* DESKTOP LINKS + CART + AUTH */}
        <div className="hidden md:flex items-center space-x-2">
          <Link href="/" className={linkClass("/")}>
            Home
          </Link>
          <Link href="/AboutUs" className={linkClass("/AboutUs")}>
            About Us
          </Link>
          <Link href="/Products" className={linkClass("/Products")}>
            Products
          </Link>
          <Link href="/ContactUs" className={linkClass("/ContactUs")}>
            Contact
          </Link>

          <div className="h-5 w-px bg-[var(--border-color)] mx-2" />

          {/* CART BUTTON */}
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping cart (${cart.itemCount} items)`}
            className="relative flex items-center gap-1.5 px-3 py-2 rounded-full border border-theme hover:bg-gray-50 transition text-sm font-medium cursor-pointer"
          >
            <ShoppingCart size={18} />
            <span>Cart</span>
            {cart.itemCount > 0 && (
              <span className="ml-0.5 min-w-[20px] h-5 px-1.5 rounded-full bg-black text-white text-[11px] font-bold flex items-center justify-center">
                {badgeCount}
              </span>
            )}
          </button>

          {loading ? (
            <div className="w-24 h-8 rounded-full bg-gray-100 animate-pulse" />
          ) : user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-theme hover:bg-gray-50 transition text-sm font-medium cursor-pointer"
                aria-expanded={menuOpen}
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center">
                    {initials}
                  </span>
                )}
                <span className="max-w-[120px] truncate">{user.name.split(" ")[0]}</span>
                <ChevronDown size={15} className="text-secondary" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-theme rounded-xl shadow-lg py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-theme">
                    <p className="text-sm font-semibold truncate">{user.name}</p>
                    <p className="text-xs text-secondary truncate">{user.email}</p>
                    {user.role === "ADMIN" && (
                      <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 text-[11px] font-semibold bg-black text-white rounded-full">
                        <Shield size={11} /> Admin
                      </span>
                    )}
                  </div>

                  <div className="py-1">
                    <Link
                      href="/account"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-gray-50 transition"
                    >
                      <User size={16} /> My Account
                    </Link>
                    <Link
                      href="/cart"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-gray-50 transition"
                    >
                      <ShoppingCart size={16} /> My Cart ({cart.itemCount})
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin/users"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-gray-50 transition"
                      >
                        <Shield size={16} /> Admin Dashboard
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-theme pt-1">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition text-left cursor-pointer"
                    >
                      <LogOut size={16} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  pathname === "/login"
                    ? "bg-gray-100 text-black"
                    : "text-[var(--text-primary)] hover:bg-gray-100"
                }`}
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 rounded-full text-sm font-semibold bg-accent text-white hover:opacity-90 transition"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* MOBILE RIGHT CONTROLS: CART + MENU TOGGLE */}
        <div className="md:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping cart (${cart.itemCount} items)`}
            className="relative p-2 rounded-full border border-theme hover:bg-gray-50 transition cursor-pointer"
          >
            <ShoppingCart size={20} />
            {cart.itemCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-black text-white text-[10px] font-bold flex items-center justify-center">
                {badgeCount}
              </span>
            )}
          </button>

          <button
            className="text-accent focus:outline-none p-1"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle navigation menu"
          >
            {isOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      {isOpen && (
        <div className="md:hidden bg-[var(--background)] border-t border-theme">
          <div className="flex flex-col space-y-1 px-3 py-3">
            {[
              { name: "Home", path: "/" },
              { name: "About Us", path: "/AboutUs" },
              { name: "Products", path: "/Products" },
              { name: "Contact", path: "/ContactUs" },
              { name: `Cart (${cart.itemCount})`, path: "/cart" },
            ].map(({ name, path }) => (
              <Link
                key={path}
                href={path}
                className={linkClass(path)}
                onClick={() => setIsOpen(false)}
              >
                {name}
              </Link>
            ))}

            <div className="border-t border-theme my-2 pt-2">
              {user ? (
                <>
                  <div className="px-4 py-2">
                    <p className="text-sm font-semibold">{user.name}</p>
                    <p className="text-xs text-secondary">{user.email}</p>
                  </div>
                  <Link
                    href="/account"
                    className={linkClass("/account")}
                    onClick={() => setIsOpen(false)}
                  >
                    My Account
                  </Link>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin/users"
                      className={linkClass("/admin/users")}
                      onClick={() => setIsOpen(false)}
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 transition"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 px-2 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setIsOpen(false)}
                    className="text-center px-4 py-2 rounded-full border border-theme text-sm font-medium"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setIsOpen(false)}
                    className="text-center px-4 py-2 rounded-full bg-accent text-white text-sm font-semibold"
                  >
                    Create Account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

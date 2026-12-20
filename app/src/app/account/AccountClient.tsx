"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Lock,
  LogOut,
  MapPin,
  Package,
  Plus,
  Shield,
  Trash2,
  Truck,
  User as UserIcon,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";
import { getOrderStatusLabel, resolveTrackingUrl } from "@/lib/couriers";
import type { OrderDTO } from "@/lib/orders";
import { useAuth } from "../Components/AuthProvider";

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

interface AccountClientProps {
  initialUser: AuthUser;
  initialAddresses: SavedAddress[];
  initialOrders: OrderDTO[];
}

const EMPTY_ADDRESS = {
  label: "Home",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

export default function AccountClient({
  initialUser,
  initialAddresses,
  initialOrders,
}: AccountClientProps) {
  const router = useRouter();
  const { setUser, logout } = useAuth();

  const [tab, setTab] = useState<"orders" | "profile" | "addresses" | "security">("orders");
  const [profile, setProfile] = useState(initialUser);
  const [addresses, setAddresses] = useState<SavedAddress[]>(initialAddresses);

  // Profile form
  const [name, setName] = useState(initialUser.name);
  const [phone, setPhone] = useState(initialUser.phone || "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Address form
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressMsg, setAddressMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "Could not update profile." });
        return;
      }
      setProfile(data.user);
      setUser(data.user);
      setProfileMsg({ type: "ok", text: "Profile updated successfully." });
    } catch {
      setProfileMsg({ type: "err", text: "Network error. Please try again." });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({ type: "err", text: "New passwords do not match." });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: profile.hasPassword ? currentPassword : undefined,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordMsg({ type: "err", text: data.error || "Failed to update password." });
        return;
      }
      setProfile((prev) => ({ ...prev, hasPassword: true }));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordMsg({ type: "ok", text: data.message || "Password updated." });
    } catch {
      setPasswordMsg({ type: "err", text: "Network error. Please try again." });
    } finally {
      setPasswordSaving(false);
    }
  };

  const openNewAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS,
      fullName: profile.name,
      phone: profile.phone || "",
      isDefault: addresses.length === 0,
    });
    setAddressMsg(null);
    setShowAddressForm(true);
  };

  const openEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || "",
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    });
    setAddressMsg(null);
    setShowAddressForm(true);
  };

  const reloadAddresses = async () => {
    const res = await fetch("/api/account/addresses", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAddresses(data.addresses || []);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressMsg(null);
    setAddressSaving(true);

    try {
      const endpoint = editingAddressId
        ? `/api/account/addresses/${editingAddressId}`
        : "/api/account/addresses";
      const method = editingAddressId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addressForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddressMsg({ type: "err", text: data.error || "Failed to save address." });
        return;
      }
      await reloadAddresses();
      setShowAddressForm(false);
      setEditingAddressId(null);
      setAddressMsg({ type: "ok", text: "Address saved." });
    } catch {
      setAddressMsg({ type: "err", text: "Network error. Please try again." });
    } finally {
      setAddressSaving(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) {
      await reloadAddresses();
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    if (res.ok) {
      await reloadAddresses();
    }
  };

  const handleSignOut = async () => {
    await logout();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-[calc(100vh-140px)] bg-theme-gradient py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="bg-white border border-theme rounded-2xl p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-14 h-14 rounded-full object-cover border border-theme"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-accent text-white flex items-center justify-center text-xl font-bold">
                {profile.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">{profile.name}</h1>
                {profile.role === "ADMIN" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold bg-black text-white rounded-full">
                    <Shield size={12} /> Admin
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary">{profile.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {profile.role === "ADMIN" && (
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black text-white text-sm font-semibold hover:opacity-90 transition"
              >
                <Shield size={16} /> Admin Dashboard
              </Link>
            )}
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-theme text-sm font-medium hover:bg-gray-50 transition cursor-pointer"
            >
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid md:grid-cols-4 gap-6">
          {/* Sidebar Nav */}
          <aside className="bg-white border border-theme rounded-2xl p-3 h-fit space-y-1">
            <button
              onClick={() => setTab("orders")}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                tab === "orders" ? "bg-accent text-white" : "hover:bg-gray-100"
              }`}
            >
              <Package size={17} /> My Orders ({initialOrders.length})
            </button>
            <button
              onClick={() => setTab("profile")}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                tab === "profile" ? "bg-accent text-white" : "hover:bg-gray-100"
              }`}
            >
              <UserIcon size={17} /> Profile
            </button>
            <button
              onClick={() => setTab("addresses")}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                tab === "addresses" ? "bg-accent text-white" : "hover:bg-gray-100"
              }`}
            >
              <MapPin size={17} /> Saved Addresses
            </button>
            <button
              onClick={() => setTab("security")}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                tab === "security" ? "bg-accent text-white" : "hover:bg-gray-100"
              }`}
            >
              <Lock size={17} /> Security
            </button>
          </aside>

          {/* Content Panel */}
          <div className="md:col-span-3 bg-white border border-theme rounded-2xl p-6 sm:p-8">
            {tab === "orders" && (
              <div>
                <h2 className="text-xl font-bold mb-1">My Orders</h2>
                <p className="text-sm text-secondary mb-6">
                  Track your Pawthentic orders and view payment receipts.
                </p>

                {initialOrders.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-theme rounded-xl">
                    <Package size={32} className="mx-auto text-secondary mb-3" />
                    <p className="font-medium mb-1">No orders yet</p>
                    <p className="text-sm text-secondary mb-4">
                      Once you place an order, you can track its shipping status here.
                    </p>
                    <Link
                      href="/Products"
                      className="inline-block px-5 py-2.5 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90"
                    >
                      Shop Products
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {initialOrders.map((order) => {
                      const liveTrackUrl = resolveTrackingUrl(
                        order.courierName,
                        order.trackingNumber,
                        order.trackingUrl
                      );
                      return (
                        <div
                          key={order.id}
                          className="p-5 rounded-xl border border-theme hover:border-black/40 transition"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-theme">
                            <div>
                              <p className="font-bold text-sm">{order.orderNumber}</p>
                              <p className="text-xs text-secondary">
                                Placed on {new Date(order.createdAt).toLocaleDateString("en-IN")} ·{" "}
                                {order.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                  order.orderStatus === "DELIVERED"
                                    ? "bg-green-100 text-green-800"
                                    : order.orderStatus === "SHIPPED"
                                    ? "bg-amber-100 text-amber-900"
                                    : order.orderStatus === "PACKED"
                                    ? "bg-indigo-100 text-indigo-800"
                                    : order.orderStatus === "CANCELLED"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-blue-100 text-blue-800"
                                }`}
                              >
                                {getOrderStatusLabel(order.orderStatus)}
                              </span>
                              <span className="font-extrabold text-sm">
                                ₹{order.totalInr.toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>

                          <div className="py-3 text-xs text-secondary space-y-1">
                            {order.items.map((item) => (
                              <p key={item.id}>
                                {item.name} ({item.volume}) × {item.quantity}
                              </p>
                            ))}
                            {order.trackingNumber && (
                              <p className="pt-1.5 text-black font-medium flex items-center gap-1.5">
                                <Truck size={14} />
                                {order.courierName || "Courier"} — Tracking ID:{" "}
                                <strong>{order.trackingNumber}</strong>
                              </p>
                            )}
                          </div>

                          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                            {liveTrackUrl && (
                              <a
                                href={liveTrackUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-black text-white text-xs font-semibold hover:opacity-90 transition"
                              >
                                Track Live on {order.courierName || "Courier"}{" "}
                                <ExternalLink size={12} />
                              </a>
                            )}
                            <Link
                              href={`/orders/${encodeURIComponent(order.orderNumber)}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                            >
                              View Receipt &amp; Details <ExternalLink size={13} />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === "profile" && (
              <div>
                <h2 className="text-xl font-bold mb-1">Profile Information</h2>
                <p className="text-sm text-secondary mb-6">
                  Keep your contact details up to date for delivery updates.
                </p>

                {profileMsg && (
                  <div
                    className={`mb-5 p-3.5 rounded-xl text-sm border ${
                      profileMsg.type === "ok"
                        ? "bg-green-50 border-green-200 text-green-800"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    {profileMsg.text}
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Email Address</label>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="w-full px-4 py-2.5 rounded-xl border border-theme bg-gray-50 text-secondary text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-theme focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 rounded-xl border border-theme focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
                    >
                      {profileSaving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>

                <div className="mt-8 pt-6 border-t border-theme flex flex-wrap gap-3 text-xs text-secondary">
                  <span className="px-3 py-1 rounded-full bg-gray-100">
                    Sign-in methods:{" "}
                    {[
                      profile.hasPassword ? "Email & Password" : null,
                      profile.hasGoogle ? "Google" : null,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-gray-100">
                    Member since {new Date(profile.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
              </div>
            )}

            {tab === "addresses" && (
              <div>
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-xl font-bold mb-1">Saved Shipping Addresses</h2>
                    <p className="text-sm text-secondary">
                      Used for faster direct checkout across India.
                    </p>
                  </div>
                  {!showAddressForm && (
                    <button
                      onClick={openNewAddress}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90 transition cursor-pointer"
                    >
                      <Plus size={16} /> Add Address
                    </button>
                  )}
                </div>

                {addressMsg && (
                  <div
                    className={`mb-5 p-3.5 rounded-xl text-sm border ${
                      addressMsg.type === "ok"
                        ? "bg-green-50 border-green-200 text-green-800"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    {addressMsg.text}
                  </div>
                )}

                {showAddressForm && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="mb-8 p-5 rounded-xl border border-theme bg-gray-50 space-y-4"
                  >
                    <h3 className="font-semibold text-base">
                      {editingAddressId ? "Edit Address" : "New Shipping Address"}
                    </h3>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1">Label</label>
                        <input
                          type="text"
                          required
                          value={addressForm.label}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, label: e.target.value })
                          }
                          placeholder="Home / Office"
                          className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Recipient Name</label>
                        <input
                          type="text"
                          required
                          value={addressForm.fullName}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, fullName: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1">Phone Number</label>
                        <input
                          type="tel"
                          required
                          value={addressForm.phone}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, phone: e.target.value })
                          }
                          placeholder="9876543210"
                          className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">6-Digit PIN Code</label>
                        <input
                          type="text"
                          required
                          pattern="\d{6}"
                          maxLength={6}
                          value={addressForm.pincode}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, pincode: e.target.value })
                          }
                          placeholder="560001"
                          className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Address Line 1 (House / Flat / Street)
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.line1}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, line1: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Address Line 2 / Landmark (optional)
                      </label>
                      <input
                        type="text"
                        value={addressForm.line2}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, line2: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1">City</label>
                        <input
                          type="text"
                          required
                          value={addressForm.city}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, city: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">State</label>
                        <input
                          type="text"
                          required
                          value={addressForm.state}
                          onChange={(e) =>
                            setAddressForm({ ...addressForm, state: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-lg border border-theme bg-white text-sm"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, isDefault: e.target.checked })
                        }
                        className="rounded"
                      />
                      Set as default shipping address
                    </label>

                    <div className="flex gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={addressSaving}
                        className="px-5 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        {addressSaving ? "Saving..." : "Save Address"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddressForm(false);
                          setEditingAddressId(null);
                        }}
                        className="px-5 py-2 rounded-xl border border-theme bg-white text-sm font-medium hover:bg-gray-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {addresses.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-theme rounded-xl">
                    <MapPin size={32} className="mx-auto text-secondary mb-3" />
                    <p className="font-medium mb-1">No addresses saved yet</p>
                    <p className="text-sm text-secondary mb-4">
                      Add a delivery address to speed up your Pawthentic orders.
                    </p>
                    {!showAddressForm && (
                      <button
                        onClick={openNewAddress}
                        className="px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold cursor-pointer"
                      >
                        Add Your First Address
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`p-5 rounded-xl border ${
                          addr.isDefault ? "border-black bg-gray-50/70" : "border-theme"
                        } flex flex-col justify-between gap-4`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gray-200">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-black">
                                <CheckCircle2 size={14} /> Default
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-sm">{addr.fullName}</p>
                          <p className="text-sm text-secondary mt-1">
                            {addr.line1}
                            {addr.line2 ? `, ${addr.line2}` : ""}
                          </p>
                          <p className="text-sm text-secondary">
                            {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                          <p className="text-xs text-secondary mt-1.5">Phone: {addr.phone}</p>
                        </div>

                        <div className="flex items-center gap-3 pt-2 border-t border-theme text-xs font-medium">
                          {!addr.isDefault && (
                            <button
                              onClick={() => handleSetDefaultAddress(addr.id)}
                              className="hover:underline cursor-pointer"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            onClick={() => openEditAddress(addr)}
                            className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="inline-flex items-center gap-1 text-red-600 hover:underline ml-auto cursor-pointer"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "security" && (
              <div>
                <h2 className="text-xl font-bold mb-1">Password &amp; Security</h2>
                <p className="text-sm text-secondary mb-6">
                  {profile.hasPassword
                    ? "Update your password to keep your account secure."
                    : "You signed up with Google. You can optionally set a password to also sign in with email."}
                </p>

                {passwordMsg && (
                  <div
                    className={`mb-5 p-3.5 rounded-xl text-sm border ${
                      passwordMsg.type === "ok"
                        ? "bg-green-50 border-green-200 text-green-800"
                        : "bg-red-50 border-red-200 text-red-700"
                    }`}
                  >
                    {passwordMsg.text}
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
                  {profile.hasPassword && (
                    <div>
                      <label className="block text-sm font-medium mb-1.5">
                        Current Password
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-theme focus:outline-none focus:ring-2 focus:ring-black text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium mb-1.5">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 chars, letters & numbers"
                      className="w-full px-4 py-2.5 rounded-xl border border-theme focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-theme focus:outline-none focus:ring-2 focus:ring-black text-sm"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
                    >
                      {passwordSaving
                        ? "Updating..."
                        : profile.hasPassword
                        ? "Update Password"
                        : "Set Password"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

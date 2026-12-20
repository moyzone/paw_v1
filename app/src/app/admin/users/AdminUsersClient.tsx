"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";

export interface AdminUserRow extends AuthUser {
  addressCount: number;
  activeSessionCount: number;
}

interface UserStats {
  total: number;
  active: number;
  suspended: number;
  admins: number;
  customers: number;
}

interface AdminUsersClientProps {
  currentAdminId: string;
  initialUsers: AdminUserRow[];
  initialStats: UserStats;
}

export default function AdminUsersClient({
  currentAdminId,
  initialUsers,
  initialStats,
}: AdminUsersClientProps) {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [stats, setStats] = useState<UserStats>(initialStats);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "CUSTOMER" | "ADMIN">("ALL");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "CUSTOMER" as "CUSTOMER" | "ADMIN",
    isActive: true,
  });
  const [createSaving, setCreateSaving] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit modal state
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    role: "CUSTOMER" as "CUSTOMER" | "ADMIN",
    isActive: true,
    password: "",
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const fetchUsers = useCallback(
    async (
      nextSearch = search,
      nextRole = roleFilter,
      nextStatus = statusFilter
    ) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nextSearch.trim()) params.set("search", nextSearch.trim());
        if (nextRole !== "ALL") params.set("role", nextRole);
        if (nextStatus !== "all") params.set("status", nextStatus);

        const res = await fetch(`/api/admin/users?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setBanner({ type: "err", text: data.error || "Failed to load users." });
          return;
        }
        setUsers(data.users || []);
        if (data.stats) setStats(data.stats);
      } catch {
        setBanner({ type: "err", text: "Network error while loading users." });
      } finally {
        setLoading(false);
      }
    },
    [search, roleFilter, statusFilter]
  );

  // Debounced search/filter refetch
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers(search, roleFilter, statusFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, roleFilter, statusFilter, fetchUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSaving(true);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...createForm,
          phone: createForm.phone || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Could not create user.");
        return;
      }

      setShowCreateModal(false);
      setCreateForm({
        name: "",
        email: "",
        phone: "",
        password: "",
        role: "CUSTOMER",
        isActive: true,
      });
      setBanner({ type: "ok", text: `Created user ${data.user.email}.` });
      await fetchUsers();
    } catch {
      setCreateError("Network error. Please try again.");
    } finally {
      setCreateSaving(false);
    }
  };

  const openEditModal = (u: AdminUserRow) => {
    setEditingUser(u);
    setEditForm({
      name: u.name,
      phone: u.phone || "",
      role: u.role,
      isActive: u.isActive,
      password: "",
    });
    setEditError(null);
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditError(null);
    setEditSaving(true);

    try {
      const payload: Record<string, unknown> = {
        name: editForm.name,
        phone: editForm.phone,
        role: editForm.role,
        isActive: editForm.isActive,
      };
      if (editForm.password.trim()) {
        payload.password = editForm.password;
      }

      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Failed to update user.");
        return;
      }

      setEditingUser(null);
      setBanner({ type: "ok", text: `Updated ${data.user.email}.` });
      await fetchUsers();
    } catch {
      setEditError("Network error. Please try again.");
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleActive = async (u: AdminUserRow) => {
    setBanner(null);
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error || "Action failed." });
      return;
    }
    setBanner({
      type: "ok",
      text: u.isActive
        ? `Suspended ${u.email} and revoked active sessions.`
        : `Reactivated ${u.email}.`,
    });
    await fetchUsers();
  };

  const handleDeleteUser = async (u: AdminUserRow) => {
    const confirmed = window.confirm(
      `Delete ${u.name} (${u.email}) permanently? This also removes their saved addresses and sessions.`
    );
    if (!confirmed) return;

    setBanner(null);
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: data.error || "Could not delete user." });
      return;
    }
    setBanner({ type: "ok", text: `Deleted ${u.email}.` });
    await fetchUsers();
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">User Management</h1>
          <p className="text-sm text-secondary mt-1">
            Manage customer accounts, admin permissions, and account status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchUsers()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-theme bg-white text-sm font-medium hover:bg-gray-50 transition cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={() => {
              setCreateError(null);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-semibold hover:opacity-90 transition cursor-pointer"
          >
            <Plus size={16} /> Add User
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Total Users</span>
            <Users size={16} />
          </div>
          <p className="text-3xl font-bold mt-2">{stats.total}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Active</span>
            <UserCheck size={16} />
          </div>
          <p className="text-3xl font-bold mt-2 text-green-700">{stats.active}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Customers</span>
            <Users size={16} />
          </div>
          <p className="text-3xl font-bold mt-2">{stats.customers}</p>
        </div>
        <div className="bg-white border border-theme rounded-2xl p-5">
          <div className="flex items-center justify-between text-secondary text-xs font-medium uppercase">
            <span>Admins</span>
            <Shield size={16} />
          </div>
          <p className="text-3xl font-bold mt-2">{stats.admins}</p>
        </div>
      </div>

      {banner && (
        <div
          className={`mb-5 p-3.5 rounded-xl text-sm border flex items-center justify-between ${
            banner.type === "ok"
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <span>{banner.text}</span>
          <button
            onClick={() => setBanner(null)}
            className="ml-4 hover:opacity-70 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-theme rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-theme text-sm focus:outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as "ALL" | "CUSTOMER" | "ADMIN")}
          className="px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
        >
          <option value="ALL">All Roles</option>
          <option value="CUSTOMER">Customers</option>
          <option value="ADMIN">Admins</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "suspended")
          }
          className="px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-theme rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-theme bg-gray-50 text-xs uppercase tracking-wider text-secondary">
                <th className="py-3.5 px-4 font-semibold">User</th>
                <th className="py-3.5 px-4 font-semibold">Role</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold">Auth</th>
                <th className="py-3.5 px-4 font-semibold">Joined</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-secondary">
                    No users match the current filter.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentAdminId;
                  return (
                    <tr key={u.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          {u.avatarUrl ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.name}
                              className="w-9 h-9 rounded-full object-cover border border-theme"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-black text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold truncate">
                              {u.name}{" "}
                              {isSelf && (
                                <span className="text-[11px] font-normal text-secondary">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-secondary truncate">{u.email}</p>
                            {u.phone && (
                              <p className="text-xs text-secondary">{u.phone}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            u.role === "ADMIN"
                              ? "bg-black text-white"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {u.role === "ADMIN" && <Shield size={11} />}
                          {u.role}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                            <CheckCircle2 size={12} /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                            <Ban size={12} /> Suspended
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-xs text-secondary">
                        <div className="flex flex-wrap gap-1">
                          {u.hasPassword && (
                            <span className="px-2 py-0.5 rounded bg-gray-100">Email</span>
                          )}
                          {u.hasGoogle && (
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                              Google
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px]">
                          {u.addressCount} addr · {u.activeSessionCount} sess
                        </p>
                      </td>

                      <td className="py-4 px-4 text-xs text-secondary whitespace-nowrap">
                        <p>{new Date(u.createdAt).toLocaleDateString("en-IN")}</p>
                        {u.lastLoginAt && (
                          <p className="text-[11px] mt-0.5">
                            Last: {new Date(u.lastLoginAt).toLocaleDateString("en-IN")}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(u)}
                            title="Edit user"
                            className="p-2 rounded-lg border border-theme hover:bg-gray-100 transition cursor-pointer"
                          >
                            <Edit3 size={15} />
                          </button>

                          {!isSelf && (
                            <>
                              <button
                                onClick={() => handleToggleActive(u)}
                                title={u.isActive ? "Suspend user" : "Activate user"}
                                className={`p-2 rounded-lg border transition cursor-pointer ${
                                  u.isActive
                                    ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                    : "border-green-200 text-green-700 hover:bg-green-50"
                                }`}
                              >
                                {u.isActive ? (
                                  <Ban size={15} />
                                ) : (
                                  <CheckCircle2 size={15} />
                                )}
                              </button>

                              <button
                                onClick={() => handleDeleteUser(u)}
                                title="Delete user"
                                className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition cursor-pointer"
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-theme max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Add New User</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {createError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone (optional)</label>
                <input
                  type="tel"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  placeholder="Min 8 chars, letters & numbers"
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Role</label>
                  <select
                    value={createForm.role}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        role: e.target.value as "CUSTOMER" | "ADMIN",
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-theme bg-white text-sm"
                  >
                    <option value="CUSTOMER">Customer</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={createForm.isActive}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, isActive: e.target.checked })
                      }
                    />
                    Active account
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-theme text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSaving}
                  className="px-5 py-2 rounded-xl bg-black text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {createSaving ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-theme max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold">Edit User</h2>
                <p className="text-xs text-secondary">{editingUser.email}</p>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone</label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Role</label>
                  <select
                    value={editForm.role}
                    disabled={editingUser.id === currentAdminId}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        role: e.target.value as "CUSTOMER" | "ADMIN",
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-theme bg-white text-sm disabled:bg-gray-100"
                  >
                    <option value="CUSTOMER">Customer</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={editingUser.id === currentAdminId}
                      checked={editForm.isActive}
                      onChange={(e) =>
                        setEditForm({ ...editForm, isActive: e.target.checked })
                      }
                    />
                    Active
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Reset Password <span className="text-secondary">(leave blank to keep)</span>
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Optional new password"
                  className="w-full px-3.5 py-2 rounded-xl border border-theme text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-xl border border-theme text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2 rounded-xl bg-black text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {editSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
